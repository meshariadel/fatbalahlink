// Job application form.
// SCRIPT_URL: the Google Apps Script web app. It saves each application in the Google Sheet, then emails it.
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxAnxAc3gXvkcyjgdKNI-PeaQZcfZYztt1aT4MxKtervPvw7ZI8GMtXUhN8X4NWSFjM/exec";
const INBOX = "fatbalah@z-d-z.com";
const SUBJECT = "طلب وظيفة";

(function () {
  const form = document.getElementById("joinForm");
  const status = document.getElementById("formStatus");
  const button = form.querySelector("button[type=submit]");
  const label = button.querySelector("span");
  const L = (ar, en) => (document.documentElement.lang === "en" ? en : ar);
  const latin = s => s.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));

  const checks = {
    role: v => v ? "" : L("اكتب الوظيفة اللي تبي تقدم عليها", "Enter the role you are applying for"),
    name: v => v.length >= 2 ? "" : L("اكتب اسمك", "Enter your name"),
    phone: v => /^\+?\d{9,15}$/.test(latin(v).replace(/[\s()-]/g, "")) ? "" : L("اكتب رقم جوال صحيح، مثل 05xxxxxxxx", "Enter a valid mobile number, like 05xxxxxxxx"),
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : L("اكتب إيميل صحيح، مثل name@example.com", "Enter a valid email, like name@example.com"),
    nationality: v => v ? "" : L("اكتب جنسيتك", "Enter your nationality"),
    employed: v => v ? "" : L("اختر نعم أو لا", "Choose yes or no"),
    salary: v => v ? "" : L("اكتب الراتب اللي تتوقعه", "Enter the salary you expect"),
    experience: v => v ? "" : L("اكتب لنا عن خبرتك، ولو كانت بسيطة", "Tell us about your experience, even if it is brief"),
    message: v => v ? "" : L("اكتب رسالتك", "Write your message")
  };

  const read = () => {
    const d = new FormData(form), out = {};
    for (const k of [...Object.keys(checks), "city", "age", "gender"]) out[k] = String(d.get(k) || "").trim();
    out.phone = latin(out.phone);
    out.age = latin(out.age);
    out.salary = latin(out.salary);
    return out;
  };

  const LABELS = { role: "الوظيفة", name: "الاسم", phone: "الجوال", email: "الإيميل", nationality: "الجنسية", city: "المدينة", age: "العمر", gender: "الجنس", employed: "موظف حاليًا", salary: "الراتب المتوقع", experience: "الخبرة", message: "الرسالة" };
  const filled = data => Object.keys(LABELS).filter(k => data[k]);

  function send(data, signal) {
    const honey = form.elements._honey.value;
    // text/plain keeps this a simple request: Apps Script does not answer CORS preflights
    return fetch(SCRIPT_URL, { method: "POST", signal, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...data, _honey: honey }) });
  }

  function show(key, msg) {
    document.getElementById(key + "Err").textContent = msg;
    form.querySelectorAll(`[name=${key}]`).forEach(el => {
      if (msg) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
    });
  }

  form.addEventListener("input", e => { if (checks[e.target.name]) show(e.target.name, ""); });
  document.addEventListener("langchange", () => Object.keys(checks).forEach(k => show(k, "")));

  function report(ok, lines, data) {
    status.className = "status" + (ok ? " ok" : "");
    status.replaceChildren(...lines.map(t => Object.assign(document.createElement("p"), { textContent: t })));
    if (data) {
      const body = filled(data).map(k => `${LABELS[k]}: ${data[k]}`).join("\n");
      const p = document.createElement("p"), a = document.createElement("a");
      a.href = `mailto:${INBOX}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(body)}`;
      a.textContent = L("أرسل الطلب من إيميلك", "Send it from your own email");
      p.append(a);
      status.append(p);
    }
    status.hidden = false;
    status.focus();
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (button.disabled) return;
    const data = read();
    let first = null;
    for (const k of Object.keys(checks)) {
      const msg = checks[k](data[k]);
      show(k, msg);
      if (msg && !first) first = form.querySelector(`[name=${k}]`);
    }
    if (first) { first.focus(); return; }

    const idle = label.textContent;
    button.disabled = true;
    label.textContent = L("جاري الإرسال...", "Sending...");
    status.hidden = true;
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 30000);
    try {
      const res = await send(data, stop.signal);
      const out = await res.json();
      if (!res.ok || String(out.success) !== "true") throw new Error(out.message || res.status);
      form.reset();
      form.hidden = true;
      report(true, [L("وصلنا طلبك!", "We got your application!"), L("بنراجعه ونتواصل معك على الجوال أو الإيميل.", "We will review it and contact you by phone or email.")]);
    } catch (err) {
      console.error("Application not sent:", err);
      report(false, [L("ما انرسل طلبك. بياناتك باقية في الفورم، جرّب مرة ثانية.", "Your application was not sent. Your details are still in the form, so try again.")], data);
    } finally {
      clearTimeout(timer);
      button.disabled = false;
      label.textContent = idle;
    }
  });
})();
