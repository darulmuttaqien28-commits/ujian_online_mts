/**
 * ============================================================================
 * KODE SISTEM : SYS-MTsNY-2026-MOD02-BACKUP
 * NAMA FILE   : backup_engine.js
 * PERAN       : MESIN TRI-BACKUP OTOMATIS (DRIVE, CLOUD, GITHUB), TARIK DATA
 *               MANUAL (FORCE PULL), & EKSPOR/RESTORE DATABASE PORTAL
 * INSTANSI    : MTs NURUL YAQIN TANJUNG ATAP
 * ============================================================================
 * CATATAN SISTEM:
 * - Logika modul ini dikunci dan terhubung langsung ke window.PORTAL_CONFIG
 *   pada file data_portal.js (SYS-MTsNY-2026-MOD01-DATA).
 * - Letakkan file ini dalam satu folder yang sama dengan index.html dan
 *   data_portal.js.
 * ============================================================================
 */

window.TriBackupEngine = (function () {
  "use strict";

  const ENGINE_META = {
    SYSTEM_SIGNATURE: "SYS-MTsNY-2026-V4-LOCKED",
    MODULE_CODE: "MOD02-TRI-BACKUP-ENGINE",
    VERSION: "2.0.0"
  };

  const LOCAL_KEYS = {
    REKAP: "MTs_NY_REKAP_NILAI",
    JADWAL: "MTs_NY_JADWAL_UJIAN_V1",
    ATTEMPTS: "MTs_NY_ATTEMPT_LOCK_V1",
    BACKUP_LOGS: "MTs_NY_TRI_BACKUP_LOGS_V1"
  };

  function getConfig() {
    return window.PORTAL_CONFIG || {};
  }

  function getServerCfg() {
    return (getConfig().server) || {};
  }

  function getStorageJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function setStorageJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function logBackupEvent(channel, status, detail) {
    const logs = getStorageJSON(LOCAL_KEYS.BACKUP_LOGS, []);
    logs.unshift({
      waktu: new Date().toLocaleString("id-ID"),
      timestamp: Date.now(),
      channel: channel,
      status: status,
      detail: detail
    });
    setStorageJSON(LOCAL_KEYS.BACKUP_LOGS, logs.slice(0, 150));
    return logs;
  }

  function getBackupLogs() {
    return getStorageJSON(LOCAL_KEYS.BACKUP_LOGS, []);
  }

  function clearBackupLogs() {
    setStorageJSON(LOCAL_KEYS.BACKUP_LOGS, []);
  }

  async function postChannel(url, bodyObj, channelName) {
    if (!url || !String(url).trim()) {
      logBackupEvent(channelName, "SKIPPED", "Endpoint belum dikonfigurasi di data_portal.js");
      return { ok: false, skipped: true, channel: channelName, reason: "Endpoint kosong" };
    }
    try {
      await fetch(url.trim(), {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(bodyObj)
      });
      logBackupEvent(channelName, "SUCCESS", `Terkirim (${bodyObj.action || "sync"})`);
      return { ok: true, channel: channelName };
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      logBackupEvent(channelName, "ERROR", msg);
      return { ok: false, channel: channelName, reason: msg };
    }
  }

  /**
   * 1. TRI-BACKUP OTOMATIS (DRIVE UTAMA + CLOUD/DRIVE CADANGAN + GITHUB BRIDGE)
   */
  async function dispatchTriBackup(payload, options) {
    const opts = options || {};
    const srv = getServerCfg();
    const cfg = getConfig();

    const envelope = Object.assign({}, payload, {
      systemSignature: ENGINE_META.SYSTEM_SIGNATURE,
      moduleCode: ENGINE_META.MODULE_CODE,
      madrasah: (cfg.madrasah && cfg.madrasah.namaSekolah) || "MTs Nurul Yaqin",
      tahunPelajaran: (cfg.madrasah && cfg.madrasah.tahunPelajaran) || "2026 / 2027",
      backupTimestamp: new Date().toISOString()
    });

    const tasks = [];

    // Jalur 1: Google Drive Utama (kecuali jika sudah dikirim oleh pemanggil utama)
    if (!opts.skipPrimary) {
      tasks.push(postChannel(srv.primaryAppsScriptUrl, envelope, "1. Google Drive Utama"));
    }

    // Jalur 2: Google Drive Cadangan / Cloud Mirror
    const mirrorEnvelope = Object.assign({}, envelope, {
      action: envelope.action === "simpanNilai" ? "mirrorBackupNilai" : "mirrorBackupSnapshot",
      mirrorTarget: "CLOUD_SECONDARY_DRIVE"
    });
    tasks.push(postChannel(srv.secondaryDriveMirrorUrl, mirrorEnvelope, "2. Cloud / Drive Cadangan"));

    // Jalur 3: GitHub Auto-Commit Bridge
    const githubEnvelope = Object.assign({}, envelope, {
      action: "githubCommitBackup",
      repoInfo: srv.githubRepoInfo || {}
    });
    tasks.push(postChannel(srv.githubBackupBridgeUrl, githubEnvelope, "3. Repositori GitHub"));

    const results = await Promise.all(tasks);
    return {
      signature: ENGINE_META.SYSTEM_SIGNATURE,
      timestamp: envelope.backupTimestamp,
      results: results
    };
  }

  /**
   * 2. SINKRONISASI SNAPSHOT PENUH KE 3 JALUR (DARI KONSOL ADMIN)
   */
  async function pushFullSnapshotToAll() {
    const bundle = buildExportBundle();
    const snapshotPayload = {
      action: "fullSnapshotBackup",
      totalRekap: bundle.summary.totalRekap,
      totalJadwal: bundle.summary.totalJadwal,
      totalKunciNis: bundle.summary.totalKunciNis,
      snapshot: bundle
    };
    return await dispatchTriBackup(snapshotPayload, { skipPrimary: false });
  }

  /**
   * 3. TARIK DATA MANUAL (FORCE PULL DARI DRIVE UTAMA, CLOUD MIRROR, & LOKAL)
   */
  async function pullAllRemoteData(normalizeFn) {
    const srv = getServerCfg();
    const sources = [
      { name: "Google Drive Utama", url: srv.primaryAppsScriptUrl },
      { name: "Cloud / Drive Cadangan", url: srv.secondaryDriveMirrorUrl }
    ];

    let pulledRecords = [];
    const sourceStatus = [];

    for (const src of sources) {
      if (!src.url || !String(src.url).trim()) {
        sourceStatus.push({ source: src.name, ok: false, count: 0, note: "URL belum diisi" });
        continue;
      }
      try {
        const pullUrl = `${src.url.trim()}?action=rekap&rekap=1&mode=nilai&pullAll=1&_t=${Date.now()}`;
        const res = await fetch(pullUrl);
        const data = await res.json();
        const rawList = Array.isArray(data)
          ? data
          : (data.nilai || data.rekap || data.data || data.hasil || []);

        if (Array.isArray(rawList)) {
          const normalized = typeof normalizeFn === "function"
            ? rawList.map(normalizeFn)
            : rawList;
          pulledRecords = pulledRecords.concat(normalized);
          sourceStatus.push({ source: src.name, ok: true, count: normalized.length, note: "Berhasil ditarik" });
          logBackupEvent(`Tarik Manual (${src.name})`, "SUCCESS", `${normalized.length} baris ditarik`);
        } else {
          sourceStatus.push({ source: src.name, ok: false, count: 0, note: "Format respon tidak dikenali" });
        }
      } catch (err) {
        const msg = err && err.message ? err.message : String(err);
        sourceStatus.push({ source: src.name, ok: false, count: 0, note: msg });
        logBackupEvent(`Tarik Manual (${src.name})`, "ERROR", msg);
      }
    }

    // Gabungkan dengan cadangan lokal yang sudah tersimpan
    const localList = getStorageJSON(LOCAL_KEYS.REKAP, []);
    const localNorm = typeof normalizeFn === "function" ? localList.map(normalizeFn) : localList;
    const mergedRaw = pulledRecords.concat(localNorm);

    // Deduplikasi cerdas berdasarkan NIS + Nama + Mapel + Nilai
    const uniqueMap = new Map();
    mergedRaw.forEach(item => {
      const nis = String(item.nis || "").toLowerCase().trim();
      const nama = String(item.nama || "").toLowerCase().trim();
      const mapel = String(item.mapel || "").toLowerCase().trim();
      const nilai = Number(item.nilai || 0);
      const key = `${nis}|${nama}|${mapel}|${nilai}`;
      if (nama && nama !== "-" && !uniqueMap.has(key)) {
        uniqueMap.set(key, item);
      }
    });

    const finalRecords = Array.from(uniqueMap.values());
    setStorageJSON(LOCAL_KEYS.REKAP, finalRecords.slice(0, 2000));

    return {
      records: finalRecords,
      sourceStatus: sourceStatus,
      totalUnique: finalRecords.length
    };
  }

  /**
   * 4. PEMBENTUKAN PAKET EKSPOR DATABASE LENGKAP (.JSON & .CSV)
   */
  function buildExportBundle() {
    const cfg = getConfig();
    const rekap = getStorageJSON(LOCAL_KEYS.REKAP, []);
    const jadwal = getStorageJSON(LOCAL_KEYS.JADWAL, {});
    const attempts = getStorageJSON(LOCAL_KEYS.ATTEMPTS, {});

    return {
      meta: {
        systemSignature: ENGINE_META.SYSTEM_SIGNATURE,
        moduleCode: ENGINE_META.MODULE_CODE,
        exportedAt: new Date().toISOString(),
        exportedAtLocal: new Date().toLocaleString("id-ID"),
        madrasah: (cfg.madrasah && cfg.madrasah.namaSekolah) || "MTs Nurul Yaqin",
        tahunPelajaran: (cfg.madrasah && cfg.madrasah.tahunPelajaran) || "2026 / 2027"
      },
      summary: {
        totalRekap: rekap.length,
        totalJadwal: Object.keys(jadwal).length,
        totalKunciNis: Object.keys(attempts).length
      },
      data: {
        rekapNilai: rekap,
        jadwalUjian: jadwal,
        kunciPercobaanNis: attempts
      }
    };
  }

  function downloadBackupJSON() {
    const bundle = buildExportBundle();
    const jsonStr = JSON.stringify(bundle, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
    const tgl = new Date().toISOString().slice(0, 10);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `BACKUP-LENGKAP-PORTAL-MTsNY-${tgl}.json`;
    a.click();
    logBackupEvent("Ekspor File JSON", "SUCCESS", `Unduh ${bundle.summary.totalRekap} rekap, ${bundle.summary.totalJadwal} jadwal`);
    return bundle;
  }

  function downloadBackupCSV(recordsInput) {
    const rows = Array.isArray(recordsInput) ? recordsInput : getStorageJSON(LOCAL_KEYS.REKAP, []);
    const headers = ["No", "NIS", "Nama Siswa", "Kelas", "Mata Pelajaran", "Benar", "Salah", "Nilai", "Pelanggaran", "Waktu", "Guru Pengampu", "Rincian Jawaban"];
    const escapeCSV = (val) => `"${String(val === undefined || val === null ? "" : val).replace(/"/g, '""')}"`;

    const lines = [headers.join(",")];
    rows.forEach((r, idx) => {
      lines.push([
        idx + 1,
        escapeCSV(r.nis || "-"),
        escapeCSV(r.nama || "-"),
        escapeCSV(r.kelas || "-"),
        escapeCSV(r.mapel || "-"),
        escapeCSV(r.benar !== undefined ? r.benar : "-"),
        escapeCSV(r.salah !== undefined ? r.salah : "-"),
        escapeCSV(r.nilai !== undefined ? r.nilai : 0),
        escapeCSV(r.pelanggaran !== undefined ? r.pelanggaran : 0),
        escapeCSV(r.waktu || "-"),
        escapeCSV(r.guru || "-"),
        escapeCSV(r.jawaban || "-")
      ].join(","));
    });

    const csvContent = "﻿" + lines.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8" });
    const tgl = new Date().toISOString().slice(0, 10);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `BACKUP-REKAP-NILAI-MTsNY-${tgl}.csv`;
    a.click();
    logBackupEvent("Ekspor File CSV", "SUCCESS", `Unduh ${rows.length} baris nilai`);
    return rows.length;
  }

  /**
   * 5. PEMULIHAN DATA (RESTORE DARI FILE CADANGAN .JSON GITHUB / CLOUD / LOKAL)
   */
  function restoreFromBundleObject(parsedObj, mergeMode) {
    if (!parsedObj || typeof parsedObj !== "object") {
      throw new Error("Struktur file cadangan tidak valid.");
    }

    // Validasi tanda tangan sistem agar tidak salah unggah file sembarangan
    const sig = parsedObj.meta && parsedObj.meta.systemSignature;
    if (sig && sig !== ENGINE_META.SYSTEM_SIGNATURE) {
      throw new Error(`Tanda tangan sistem tidak cocok (${sig}). Pastikan file berasal dari Portal MTs Nurul Yaqin.`);
    }

    const payloadData = parsedObj.data || parsedObj;
    const incomingRekap = Array.isArray(payloadData.rekapNilai) ? payloadData.rekapNilai : [];
    const incomingJadwal = (payloadData.jadwalUjian && typeof payloadData.jadwalUjian === "object") ? payloadData.jadwalUjian : {};
    const incomingAttempts = (payloadData.kunciPercobaanNis && typeof payloadData.kunciPercobaanNis === "object") ? payloadData.kunciPercobaanNis : {};

    if (mergeMode === "REPLACE") {
      setStorageJSON(LOCAL_KEYS.REKAP, incomingRekap);
      setStorageJSON(LOCAL_KEYS.JADWAL, incomingJadwal);
      setStorageJSON(LOCAL_KEYS.ATTEMPTS, incomingAttempts);
    } else {
      // Mode MERGE (Gabung tanpa menghapus data baru yang sudah ada)
      const curRekap = getStorageJSON(LOCAL_KEYS.REKAP, []);
      const combined = incomingRekap.concat(curRekap);
      const mapRekap = new Map();
      combined.forEach(it => {
        const k = `${String(it.nis || "").toLowerCase()}|${String(it.nama || "").toLowerCase()}|${String(it.mapel || "").toLowerCase()}|${Number(it.nilai || 0)}`;
        if (it.nama && !mapRekap.has(k)) mapRekap.set(k, it);
      });
      setStorageJSON(LOCAL_KEYS.REKAP, Array.from(mapRekap.values()).slice(0, 2000));

      const curJadwal = getStorageJSON(LOCAL_KEYS.JADWAL, {});
      setStorageJSON(LOCAL_KEYS.JADWAL, Object.assign({}, curJadwal, incomingJadwal));

      const curAttempts = getStorageJSON(LOCAL_KEYS.ATTEMPTS, {});
      setStorageJSON(LOCAL_KEYS.ATTEMPTS, Object.assign({}, curAttempts, incomingAttempts));
    }

    const summaryAfter = buildExportBundle().summary;
    logBackupEvent("Restore Database", "SUCCESS", `Mode ${mergeMode || "MERGE"} -> Total ${summaryAfter.totalRekap} nilai, ${summaryAfter.totalJadwal} jadwal`);
    return summaryAfter;
  }

  return {
    ENGINE_META,
    LOCAL_KEYS,
    dispatchTriBackup,
    pushFullSnapshotToAll,
    pullAllRemoteData,
    buildExportBundle,
    downloadBackupJSON,
    downloadBackupCSV,
    restoreFromBundleObject,
    getBackupLogs,
    clearBackupLogs
  };
})();
