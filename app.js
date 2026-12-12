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
  const renderCount = () => {
    const c = store.get("kim_count", {});
    $("#countToday").textContent = c[todayKey] || 0;
  };
  renderCount();

  // ---------- Conditional fields ----------
  edcMandiri.addEventListener("change", () => {
    const ada = edcMandiri.value === "Ada";
    midGroup.hidden = !ada;
    if (ada) setTimeout(() => mid.focus(), 50);
    else { mid.value = ""; setError("mid", ""); }
    setError("edcMandiri", "");
  });

  mid.addEventListener("input", () => {
    mid.value = mid.value.replace(/\D/g, "");
    setError("mid", "");
  });

  merchant.addEventListener("input", () => setError("merchant", ""));
  merchant.addEventListener("blur", () => {
    merchant.value = merchant.value.replace(/\s+/g, " ").trim();
  });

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

  // ---------- Validation ----------
  function setError(field, msg) {
    const el = $("#err-" + field);
    if (el) el.textContent = msg;
    const section = (field === "mid") ? $('[data-field="edcMandiri"]') : $(`[data-field="${field}"]`);
    if (section) section.classList.toggle("has-error", !!msg || !!section.querySelector(".error:not(:empty)"));
  }

  function collect() {
    const banks = chips.filter((c) => c.checked && c !== chkLainnya).map((c) => c.value);
    if (chkLainnya.checked && otherBank.value.trim()) {
      banks.push(...otherBank.value.split(",").map((s) => s.trim()).filter(Boolean));
    }
    return {
      merchant: merchant.value.replace(/\s+/g, " ").trim(),
      edcMandiri: edcMandiri.value,
      mid: edcMandiri.value === "Ada" ? mid.value.trim() : "",
      edcLain: banks.join(", ")
    };
  }

  function validate(d) {
    let first = null;
    const fail = (f, msg, el) => { setError(f, msg); if (!first) first = el; };

    if (d.merchant.length < 2) fail("merchant", "Nama merchant wajib diisi.", merchant);
    if (!d.edcMandiri) fail("edcMandiri", "Pilih status EDC Mandiri.", edcMandiri);
    if (d.edcMandiri === "Ada" && !/^\d{5,20}$/.test(d.mid))
      fail("mid", "MID wajib diisi (angka, minimal 5 digit).", mid);
    const anyChip = chips.some((c) => c.checked);
    if (!anyChip) fail("edcLain", "Pilih minimal satu, atau pilih \"Tidak ada\".", chips[0]);
    else if (chkLainnya.checked && !otherBank.value.trim())
      fail("edcLain", "Sebutkan nama bank lainnya.", otherBank);

    if (first) {
      first.scrollIntoView({ behavior: "smooth", block: "center" });
      if (first.focus) setTimeout(() => first.focus({ preventScroll: true }), 250);
    }
    return !first;
  }

  // ---------- Submit flow ----------
  let pending = null;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = collect();
    if (!validate(d)) return;
    pending = d;
    $("#confirmList").innerHTML = [
      ["Merchant", d.merchant],
      ["EDC Mandiri", d.edcMandiri],
      ...(d.mid ? [["MID", d.mid]] : []),
      ["EDC Bank Lain", d.edcLain]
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
        body: JSON.stringify({ ...d, device: navigator.userAgent })
      });
      const out = await res.json();
      if (!out.ok) throw new Error(out.error || "Gagal menyimpan");

      const c = store.get("kim_count", {});
      c[todayKey] = (c[todayKey] || 0) + 1;
      store.set("kim_count", { [todayKey]: c[todayKey] });
      renderCount();

      toast(`Tersimpan ✓  ${d.merchant}`, "ok");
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
    ["merchant", "edcMandiri", "mid", "edcLain"].forEach((f) => setError(f, ""));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setLoading(on) {
    btnSubmit.disabled = on;
    btnSubmit.classList.toggle("loading", on);
    btnSubmit.querySelector(".btn-text").textContent = on ? "Mengirim..." : "Submit";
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
})();
