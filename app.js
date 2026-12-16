(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const form = $("#visitForm");
  const merchant = $("#merchant");
  const edcMandiri = $("#edcMandiri");
  const midGroup = $("#midGroup");
  const mid = $("#mid");
  const chips = [...document.querySelectorAll("#bankChips input")];
  const chkNone = $("#chkNone");
  const chkLainnya = $("#chkLainnya");
  const otherGroup = $("#otherGroup");
  const otherBank = $("#otherBank");
  const segRadios = [...document.querySelectorAll('input[name="segment"]')];
  const keterangan = $("#keterangan");
  const fotoInput = $("#foto");
  const dropzone = $("#dropzone");
  const preview = $("#preview");
  const previewImg = $("#previewImg");
  const chkVisible = $("#chkVisible");
  const btnSubmit = $("#btnSubmit");
  const modal = $("#confirmModal");
  const toastEl = $("#toast");

  // ---------- Header info ----------
  const todayKey = new Date().toISOString().slice(0, 10);
  $("#today").textContent = new Date().toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  // Jumlah kunjungan diambil dari Spreadsheet = jumlah merchant per mall hari ini (semua petugas).
  // Cache lokal hanya untuk tampilan awal sambil menunggu data terbaru.
  let stats = (() => {
    const c = store.get("kim_stats", null);
    return c && c.date === todayKey ? c : null;
  })();
  const getCounts = () => (stats && stats.malls) || {};
  const renderCount = () => {
    $("#countToday").textContent = !currentMall ? 0 : (stats ? (getCounts()[currentMall] || 0) : "…");
  };
  function applyStats(st) {
    if (!st || !st.malls) return;
    stats = st;
    store.set("kim_stats", st);
    renderCount();
    if (!mallPicker.hidden) renderMallGrid();
  }
  let statsBusy = false;
  async function fetchStats() {
    const url = (window.APP_CONFIG || {}).SCRIPT_URL || "";
    if (statsBusy || !/^https:\/\/script\.google\.com\//.test(url)) return;
    statsBusy = true;
    try {
      const res = await fetch(url + "?stats=1");
      const out = await res.json();
      if (out.ok) applyStats(out.stats);
    } catch {} finally { statsBusy = false; }
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) fetchStats(); });

  // ---------- Pilih Mall ----------
  const MALLS = ((window.APP_CONFIG || {}).MALLS || []).map((m) => String(m).trim()).filter(Boolean);
  const mallPicker = $("#mallPicker");
  let currentMall = "";

  const initials = (name) => {
    const w = name.split(/\s+/).filter(Boolean);
    if (w.length === 1) return w[0].slice(0, 3);
    return (w[0][0] + (/^\d+$/.test(w[1]) ? w[1] : w[1][0])).slice(0, 3);
  };

  function renderMallGrid() {
    const last = store.get("kim_last_mall", "");
    const counts = getCounts();
    $("#mallGrid").innerHTML = MALLS.map((m) => `
      <button type="button" class="mall-card${m === last ? " last" : ""}" data-mall="${escapeHtml(m)}">
        <span class="ini">${escapeHtml(initials(m))}</span>
        <span>
          <span class="nm">${escapeHtml(m)}</span><br />
          <span class="ct">${!stats ? "Memuat..." : counts[m] ? counts[m] + " merchant hari ini" : "Belum ada kunjungan"}</span>
        </span>
      </button>`).join("");
  }

  const mallReport = $("#mallReport");
  const views = { picker: mallPicker, report: mallReport, form: form };
  function showView(name) {
    Object.keys(views).forEach((k) => { views[k].hidden = k !== name; });
    window.scrollTo({ top: 0 });
  }

  function showPicker() {
    currentMall = "";
    renderMallGrid();
    showView("picker");
    $("#heroTitle").textContent = "Pilih Lokasi Mall";
    $("#heroSub").textContent = "Pilih mall tempat kunjungan hari ini";
    $("#countWrap").hidden = $("#countDot").hidden = true;
    document.title = "Kanvasing Mall — Form Hasil Kunjungan";
    history.replaceState(null, "", location.pathname);
  }

  function setMall(m) {
    currentMall = m;
    store.set("kim_last_mall", m);
    $("#mallName").textContent = m;
    $("#rpMall").textContent = m;
    $("#heroTitle").textContent = m;
    $("#countWrap").hidden = $("#countDot").hidden = false;
    renderCount();
  }

  function selectMall(m) {
    if (!MALLS.includes(m)) return showPicker();
    setMall(m);
    showReport();
  }

  // ---------- Report per mall ----------
  let report = null, rpFilter = "non", rpBusy = false;

  function showReport() {
    $("#heroSub").textContent = "Report hasil kanvasing";
    document.title = "Report " + currentMall + " — Kanvasing Mall";
    history.replaceState(null, "", "?mall=" + encodeURIComponent(currentMall));
    const cached = store.get("kim_report_" + currentMall, null);
    renderReport(cached && cached.mall === currentMall ? cached : null);
    showView("report");
    loadReport();
  }

  function showForm() {
    $("#heroSub").textContent = "Form pengisian hasil kunjungan tenant";
    document.title = "Kanvasing " + currentMall + " — Form Hasil Kunjungan";
    history.replaceState(null, "", "?mall=" + encodeURIComponent(currentMall) + "&view=form");
    showView("form");
    fetchStats();
  }

  async function loadReport() {
    const url = (window.APP_CONFIG || {}).SCRIPT_URL || "";
    if (!/^https:\/\/script\.google\.com\//.test(url)) {
      $("#rpSub").textContent = "URL Apps Script belum diatur di config.js";
      return;
    }
    if (rpBusy) return;
    rpBusy = true;
    const mall = currentMall;
    $("#btnRefresh").classList.add("spin");
    try {
      const res = await fetch(url + "?report=" + encodeURIComponent(mall));
      const out = await res.json();
      if (!out.ok) throw new Error(out.error);
      store.set("kim_report_" + mall, out.report);
      if (currentMall === mall) renderReport(out.report);
    } catch (e) {
      if (currentMall === mall) $("#rpSub").textContent = "Gagal memuat data. Ketuk ↻ untuk coba lagi.";
    } finally {
      rpBusy = false;
      $("#btnRefresh").classList.remove("spin");
    }
  }

  function renderReport(r) {
    report = r;
    if (!r) {
      ["#stTotal", "#stYes", "#stNo"].forEach((s) => ($(s).textContent = "–"));
      ["#stTotalNote", "#stYesNote", "#stNoNote"].forEach((s) => ($(s).innerHTML = "&nbsp;"));
      $("#rpSub").textContent = "Memuat data...";
      $("#shareFill").style.width = "0%";
      $("#sharePct").textContent = "0%";
      $("#merchantList").innerHTML = '<li class="empty">Memuat...</li>';
      return;
    }
    const pct = (a) => (r.total ? Math.round((a / r.total) * 100) : 0);
    $("#stTotal").textContent = r.total;
    $("#stTotalNote").textContent = `${r.today} merchant dikunjungi hari ini`;
    $("#stYes").textContent = r.mandiri;
    $("#stYesNote").textContent = `${pct(r.mandiri)}% • hari ini ${r.mandiriToday}`;
    $("#stNo").textContent = r.non;
    $("#stNoNote").textContent = `${pct(r.non)}% • hari ini ${r.nonToday}`;
    $("#shareFill").style.width = pct(r.mandiri) + "%";
    $("#sharePct").textContent = pct(r.mandiri) + "%";
    $("#tabNon").textContent = r.non;
    $("#tabAda").textContent = r.mandiri;
    $("#tabAll").textContent = r.total;
    $("#rpSub").textContent = "Total merchant unik yang sudah dikunjungi • diperbarui " +
      new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    renderList();
  }

  function renderList() {
    const list = (report && report.merchants || []).filter((m) =>
      rpFilter === "all" ? true : rpFilter === "ada" ? m.edc === "Ya" : m.edc !== "Ya");
    $("#merchantList").innerHTML = list.length ? list.map((m) => `
      <li>
        <div>
          <div class="mn">${escapeHtml(m.name)}${m.segment && m.segment !== "-" ? ` <span class="seg-tag">${escapeHtml(m.segment)}</span>` : ""}</div>
          <div class="mm">${m.edc === "Ya" && m.mid ? "MID " + escapeHtml(m.mid) + " • " : ""}Bank lain: ${escapeHtml(m.lain || "-")}${m.ket ? "<br />📝 " + escapeHtml(m.ket) : ""}<br />${escapeHtml(m.time)}</div>
        </div>
        <div>${m.today ? '<span class="tag new">Baru</span>' : ""}<span class="tag ${m.edc === "Ya" ? "ada" : "non"}">${m.edc === "Ya" ? "Mandiri" : "Belum"}</span></div>
      </li>`).join("") : '<li class="empty">Belum ada data</li>';
  }

  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x === t));
    rpFilter = t.dataset.filter;
    renderList();
  }));
  $("#btnRefresh").addEventListener("click", loadReport);
  $("#btnGoForm").addEventListener("click", showForm);
  $("#btnReportBack").addEventListener("click", showPicker);
  $("#btnShowReport").addEventListener("click", showReport);

  $("#mallGrid").addEventListener("click", (e) => {
    const b = e.target.closest(".mall-card");
    if (b) selectMall(b.dataset.mall);
  });
  $("#btnChangeMall").addEventListener("click", () => {
    const dirty = merchant.value.trim() || edcMandiri.value || photo;
    if (dirty && !confirm("Data yang sedang diisi akan dikosongkan. Ganti mall?")) return;
    resetForm();
    showPicker();
  });

  // ---------- Conditional fields ----------
  edcMandiri.addEventListener("change", () => {
    const ada = edcMandiri.value === "Ya";
    midGroup.hidden = !ada;
    if (ada) setTimeout(() => mid.focus(), 50);
    else { mid.value = ""; setError("mid", ""); }
    setError("edcMandiri", "");
  });

  segRadios.forEach((r) => r.addEventListener("change", () => setError("segment", "")));
  keterangan.addEventListener("input", () => { $("#ketCount").textContent = keterangan.value.length; });

  mid.addEventListener("input", () => {
    mid.value = mid.value.replace(/\D/g, "");
    setError("mid", "");
  });

  merchant.addEventListener("input", () => setError("merchant", ""));
  merchant.addEventListener("blur", () => {
    merchant.value = merchant.value.replace(/\s+/g, " ").trim();
    if (merchant.value.length >= 2) checkField("merchant");
  });
  mid.addEventListener("blur", () => {
    if (mid.value.length >= 5) checkField("mid");
  });

  // ---------- Cek data ganda (MID sama / nama sama di mall yang sama) ----------
  async function checkDuplicate(q) {
    const url = (window.APP_CONFIG || {}).SCRIPT_URL || "";
    if (!/^https:\/\/script\.google\.com\//.test(url)) return null;
    const qs = new URLSearchParams({ check: 1, mall: currentMall, merchant: q.merchant || "", mid: q.mid || "" });
    const res = await fetch(url + "?" + qs);
    const out = await res.json();
    return out.ok && out.duplicate ? out : null;
  }

  async function checkField(field) {
    const val = field === "mid" ? mid.value : merchant.value;
    try {
      const dup = await checkDuplicate(field === "mid" ? { mid: val } : { merchant: val });
      const now = field === "mid" ? mid.value : merchant.value;
      if (dup && now === val) setError(dup.field, "⚠️ " + dup.error);
    } catch { /* offline: server tetap mengecek saat submit */ }
  }

  chips.forEach((c) => c.addEventListener("change", () => {
    if (c === chkNone && c.checked) {
      chips.forEach((o) => { if (o !== chkNone) o.checked = false; });
    } else if (c !== chkNone && c.checked) {
      chkNone.checked = false;
    }
    otherGroup.hidden = !chkLainnya.checked;
    if (!chkLainnya.checked) otherBank.value = "";
    else setTimeout(() => otherBank.focus(), 50);
    setError("edcLain", "");
  }));
  otherBank.addEventListener("input", () => setError("edcLain", ""));

  // ---------- Foto ----------
  let photo = null; // { dataUrl, w, h, sizeKB }
  const MAX_SIDE = 1600, QUALITY = 0.82;

  async function compressImage(file) {
    const img = await new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const i = new Image();
      i.onload = () => { URL.revokeObjectURL(url); res(i); };
      i.onerror = () => { URL.revokeObjectURL(url); rej(new Error("File bukan gambar yang valid.")); };
      i.src = url;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = cv.toDataURL("image/jpeg", QUALITY);
    return { dataUrl, w, h, sizeKB: Math.round((dataUrl.length * 3) / 4 / 1024) };
  }

  async function handleFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { setError("foto", "File harus berupa gambar."); return; }
    const title = dropzone.querySelector(".dz-title");
    title.textContent = "Memproses foto...";
    try {
      photo = await compressImage(file);
      previewImg.src = photo.dataUrl;
      $("#previewInfo").textContent = `${photo.w}×${photo.h} • ${photo.sizeKB} KB`;
      preview.hidden = false;
      dropzone.hidden = true;
      chkVisible.checked = false;
      setError("foto", "");
    } catch (err) {
      setError("foto", err.message);
    } finally {
      title.textContent = "Ambil / Pilih Foto";
      fotoInput.value = "";
    }
  }

  function clearPhoto() {
    photo = null;
    previewImg.removeAttribute("src");
    preview.hidden = true;
    dropzone.hidden = false;
    chkVisible.checked = false;
  }

  fotoInput.addEventListener("change", () => handleFile(fotoInput.files[0]));
  $("#btnRemoveFoto").addEventListener("click", clearPhoto);
  chkVisible.addEventListener("change", () => setError("foto", ""));
  ["dragenter", "dragover"].forEach((t) => dropzone.addEventListener(t, (e) => {
    e.preventDefault(); dropzone.classList.add("drag");
  }));
  ["dragleave", "drop"].forEach((t) => dropzone.addEventListener(t, (e) => {
    e.preventDefault(); dropzone.classList.remove("drag");
  }));
  dropzone.addEventListener("drop", (e) => handleFile(e.dataTransfer.files[0]));

  // ---------- Validation ----------
  function setError(field, msg) {
    const el = $("#err-" + field);
    if (el) el.textContent = msg;
    const section = (field === "mid") ? $('[data-field="edcMandiri"]') : $(`[data-field="${field}"]`);
    if (section) section.classList.toggle("has-error", !!section.querySelector(".error:not(:empty)"));
  }

  function collect() {
    const banks = chips.filter((c) => c.checked && c !== chkLainnya).map((c) => c.value);
    if (chkLainnya.checked && otherBank.value.trim()) {
      banks.push(...otherBank.value.split(",").map((s) => s.trim()).filter(Boolean));
    }
    return {
      mall: currentMall,
      merchant: merchant.value.replace(/\s+/g, " ").trim(),
      edcMandiri: edcMandiri.value,
      segment: (segRadios.find((r) => r.checked) || {}).value || "",
      mid: edcMandiri.value === "Ya" ? mid.value.trim() : "",
      edcLain: banks.join(", "),
      keterangan: keterangan.value.replace(/[ \t]+/g, " ").trim()
    };
  }

  function validate(d) {
    let first = null;
    const fail = (f, msg, el) => { setError(f, msg); if (!first) first = el; };

    if (!d.mall) { showPicker(); toast("Pilih mall terlebih dahulu", "err"); return false; }
    if (d.merchant.length < 2) fail("merchant", "Nama merchant wajib diisi.", merchant);
    if (!d.segment) fail("segment", "Pilih segment merchant.", segRadios[0]);
    if (!d.edcMandiri) fail("edcMandiri", "Pilih Ya atau Tidak.", edcMandiri);
    if (d.edcMandiri === "Ya" && !/^\d{5,20}$/.test(d.mid))
      fail("mid", "MID wajib diisi (angka, minimal 5 digit).", mid);
    if (!chips.some((c) => c.checked))
      fail("edcLain", "Pilih minimal satu, atau pilih \"Tidak ada\".", chips[0]);
    else if (chkLainnya.checked && !otherBank.value.trim())
      fail("edcLain", "Sebutkan nama bank lainnya.", otherBank);
    if (!photo) fail("foto", "Foto merchant wajib diunggah.", dropzone);
    else if (!chkVisible.checked)
      fail("foto", "Centang konfirmasi bahwa nama toko terlihat di foto.", chkVisible);

    if (first) {
      first.scrollIntoView({ behavior: "smooth", block: "center" });
      if (first.focus) setTimeout(() => first.focus({ preventScroll: true }), 250);
    }
    return !first;
  }

  // ---------- Submit flow ----------
  let pending = null;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (btnSubmit.disabled) return;
    const d = collect();
    if (!validate(d)) return;

    setLoading(true, "Mengecek data...");
    let dup = null;
    try { dup = await checkDuplicate(d); } catch { /* server tetap mengecek saat kirim */ }
    setLoading(false);
    if (dup) return showDuplicate(dup);

    pending = d;
    $("#confirmImg").src = photo.dataUrl;
    $("#confirmList").innerHTML = [
      ["Mall", d.mall],
      ["Merchant", d.merchant],
      ["Segment", d.segment],
      ["Mandiri", d.edcMandiri],
      ...(d.mid ? [["MID", d.mid]] : []),
      ["Bank Lain", d.edcLain],
      ...(d.keterangan ? [["Keterangan", d.keterangan]] : [])
    ].map(([k, v]) => `<dt>${k}</dt><dd>${escapeHtml(v)}</dd>`).join("");
    modal.hidden = false;
  });

  $("#btnEdit").addEventListener("click", () => { modal.hidden = true; });
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });

  $("#btnConfirm").addEventListener("click", async () => {
    modal.hidden = true;
    if (!pending) return;
    await send(pending);
  });

  async function send(d) {
    const url = (window.APP_CONFIG || {}).SCRIPT_URL || "";
    if (!/^https:\/\/script\.google\.com\//.test(url)) {
      toast("URL Apps Script belum diatur di config.js", "err");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        // text/plain menghindari CORS preflight di Apps Script
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          ...d,
          photo: photo.dataUrl.split(",")[1], // base64 JPEG
          device: navigator.userAgent
        })
      });
      const out = await res.json();
      if (out.duplicate) { showDuplicate(out); return; }
      if (!out.ok) throw new Error(out.error || "Gagal menyimpan");

      if (out.stats) applyStats(out.stats); else fetchStats();
      store.set("kim_report_" + d.mall, null); // report dimuat ulang saat dibuka

      toast(`Tersimpan ✓  ${d.merchant} — ${d.mall}`, "ok");
      resetForm();
    } catch (err) {
      toast("Gagal mengirim: " + (err.message || "periksa koneksi"), "err");
    } finally {
      setLoading(false);
      pending = null;
    }
  }

  function resetForm() {
    form.reset();
    midGroup.hidden = true;
    otherGroup.hidden = true;
    clearPhoto();
    $("#ketCount").textContent = 0;
    ["merchant", "segment", "edcMandiri", "mid", "edcLain", "foto"].forEach((f) => setError(f, ""));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setLoading(on, text) {
    btnSubmit.disabled = on;
    btnSubmit.classList.toggle("loading", on);
    btnSubmit.querySelector(".btn-text").textContent = on ? (text || "Mengunggah...") : "Submit";
  }

  function showDuplicate(dup) {
    const field = dup.field === "mid" ? "mid" : "merchant";
    setError(field, "⚠️ " + dup.error);
    const el = field === "mid" ? mid : merchant;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => el.focus({ preventScroll: true }), 250);
    toast("Ditolak: data sudah ada", "err");
  }

  let toastTimer;
  function toast(msg, type = "") {
    toastEl.textContent = msg;
    toastEl.className = "toast show " + type;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toastEl.className = "toast " + type), 3200);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // ---------- Start ----------
  const qp = new URLSearchParams(location.search);
  const fromUrl = (qp.get("mall") || "").toUpperCase();
  if (MALLS.includes(fromUrl)) {
    setMall(fromUrl);
    if (qp.get("view") === "form") showForm(); else showReport();
  } else showPicker();
  fetchStats();
})();
