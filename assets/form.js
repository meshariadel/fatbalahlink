// Jobs and suggestions forms.
// SCRIPT_URL: the Google Apps Script web app. It saves each entry in the Google Sheet, then emails it.
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxAnxAc3gXvkcyjgdKNI-PeaQZcfZYztt1aT4MxKtervPvw7ZI8GMtXUhN8X4NWSFjM/exec";
const INBOX = "fatbalah@z-d-z.com";

(function () {
  const form = document.querySelector("#joinForm, #suggestForm");
  const isJoin = form.id === "joinForm";
  const SUBJECT = isJoin ? "طلب وظيفة" : "اقتراح";
  const status = document.getElementById("formStatus");
  const button = form.querySelector("button[type=submit]");
  const label = button.querySelector("span");
  const L = (ar, en) => (document.documentElement.lang === "en" ? en : ar);
  const latin = s => s.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));

  const yesNo = v => v ? "" : L("اختر نعم أو لا", "Choose yes or no");
  const checks = isJoin ? {
    role: v => v ? "" : L("اكتب الوظيفة اللي تبي تقدم عليها", "Enter the role you are applying for"),
    name: v => v.length >= 2 ? "" : L("اكتب اسمك", "Enter your name"),
    phone: v => /^\+?\d{9,15}$/.test(latin(v).replace(/[\s()-]/g, "")) ? "" : L("اكتب رقم جوال صحيح، مثل 05xxxxxxxx", "Enter a valid mobile number, like 05xxxxxxxx"),
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : L("اكتب إيميل صحيح، مثل name@example.com", "Enter a valid email, like name@example.com"),
    nationality: v => v ? "" : L("اكتب جنسيتك", "Enter your nationality"),
    employed: yesNo,
    daily: yesNo,
    specialty: v => v ? "" : L("اكتب تخصصك", "Enter your specialty"),
    salary: v => v ? "" : L("اكتب الراتب اللي تتوقعه", "Enter the salary you expect"),
    experience: v => v ? "" : L("اكتب لنا عن خبرتك، ولو كانت بسيطة", "Tell us about your experience, even if it is brief"),
    message: v => v ? "" : L("اكتب رسالتك", "Write your message")
  } : {
    message: v => v ? "" : L("اكتب اقتراحك", "Write your suggestion")
  };

  const LABELS = isJoin
    ? { role: "الوظيفة", name: "الاسم", phone: "الجوال", email: "الإيميل", nationality: "الجنسية", city: "المدينة", age: "العمر", gender: "الجنس", employed: "موظف حاليًا", daily: "يقبل باليومية", specialty: "التخصص", salary: "الراتب المتوقع", experience: "الخبرة", message: "الرسالة" }
    : { message: "الاقتراح", name: "الاسم", contact: "الجوال أو الإيميل" };
  const filled = data => Object.keys(LABELS).filter(k => data[k]);

  const read = () => {
    const d = new FormData(form), out = {};
    for (const k of Object.keys(LABELS)) out[k] = String(d.get(k) || "").trim();
    for (const k of ["phone", "age", "salary", "contact"]) if (out[k]) out[k] = latin(out[k]);
    return out;
  };

  function show(key, msg) {
    document.getElementById(key + "Err").textContent = msg;
    form.querySelectorAll(`[name=${key}]`).forEach(el => {
      if (msg) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
    });
  }

  // CV (jobs form only)
  const cv = form.elements.cv;
  const cvFile = () => (cv && cv.files[0]) || null;
  const cvBad = () => {
    const f = cvFile();
    if (!f) return "";
    if (!/\.(pdf|docx|jpe?g|png)$/i.test(f.name)) return L("نوع الملف ما ينفع. ارفع PDF أو Word (docx) أو صورة.", "This file type is not supported. Upload a PDF, Word (docx) or image.");
    if (f.size > 5 * 1024 * 1024) return L("الملف أكبر من 5 ميجا. ارفع ملف أصغر.", "The file is over 5 MB. Upload a smaller one.");
    if (!f.size) return L("الملف فاضي. اختر ملف ثاني.", "The file is empty. Choose another one.");
    return "";
  };
  function showCv() {
    if (!cv) return;
    const f = cvFile();
    document.getElementById("cvName").textContent = f ? f.name : L("اختر ملف", "Choose a file");
    document.getElementById("cvClear").hidden = !f;
    show("cv", cvBad());
  }
  if (cv) {
    cv.addEventListener("change", showCv);
    document.getElementById("cvClear").addEventListener("click", () => { cv.value = ""; showCv(); cv.focus(); });
  }
  const base64 = file => new Promise((done, fail) => {
    const r = new FileReader();
    r.onload = () => done(r.result.slice(r.result.indexOf(",") + 1));
    r.onerror = () => fail(r.error);
    r.readAsDataURL(file);
  });

  form.addEventListener("input", e => { if (checks[e.target.name]) show(e.target.name, ""); });
  document.addEventListener("langchange", () => { Object.keys(checks).forEach(k => show(k, "")); showCv(); });

  function report(ok, lines, data) {
    status.className = "status" + (ok ? " ok" : "");
    status.replaceChildren(...lines.map(t => Object.assign(document.createElement("p"), { textContent: t })));
    if (data) {
      const body = filled(data).map(k => `${LABELS[k]}: ${data[k]}`).join("\n");
      const p = document.createElement("p"), a = document.createElement("a");
      a.href = `mailto:${INBOX}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(body)}`;
      a.textContent = L("أرسله من إيميلك", "Send it from your own email");
      p.append(a);
      if (cvFile()) p.append(L("، وأرفق السيرة الذاتية معه.", ", and attach your CV."));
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
    if (cv && cvBad()) { showCv(); first = first || cv; }
    if (first) { first.focus(); return; }

    const idle = label.textContent;
    button.disabled = true;
    label.textContent = L("جاري الإرسال...", "Sending...");
    status.hidden = true;
    const file = cvFile();
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), file ? 120000 : 30000);
    try {
      const body = { ...data, _form: isJoin ? "join" : "suggest", _honey: form.elements._honey.value };
      if (file) body.cv = { name: file.name, data: await base64(file) };
      // text/plain keeps this a simple request: Apps Script does not answer CORS preflights
      const res = await fetch(SCRIPT_URL, { method: "POST", signal: stop.signal, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
      const out = await res.json();
      if (out.error === "file") {
        show("cv", L("ما قدرنا نقرأ الملف. جرّب ملف ثاني، أو أرسل بدونه.", "We could not read the file. Try another one, or send without it."));
        cv.focus();
        return;
      }
      if (!res.ok || String(out.success) !== "true") throw new Error(out.message || res.status);
      form.reset();
      form.hidden = true;
      const lines = isJoin
        ? [L("وصلنا طلبك!", "We got your application!"), L("بنراجعه ونتواصل معك على الجوال أو الإيميل.", "We will review it and contact you by phone or email.")]
        : [L("وصلنا اقتراحك، شكرًا لك!", "We got your suggestion, thank you!")];
      if (file && out.cv !== true) lines.push(L(`بس السيرة الذاتية ما وصلت. أرسلها على ${INBOX}.`, `Your CV did not arrive, though. Please send it to ${INBOX}.`));
      report(true, lines);
    } catch (err) {
      console.error("Not sent:", err);
      report(false, [L("ما انرسل. اللي كتبته باقي في الفورم، جرّب مرة ثانية.", "It was not sent. What you wrote is still in the form, so try again.")], data);
    } finally {
      clearTimeout(timer);
      button.disabled = false;
      label.textContent = idle;
    }
  });
})();
