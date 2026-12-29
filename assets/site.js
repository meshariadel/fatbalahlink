// Language: Arabic lives in the HTML, English in data-en attributes.
(function () {
  const root = document.documentElement;
  const btn = document.querySelector(".lang");
  const texts = [...document.querySelectorAll("[data-en]")].map(el => ({ el, ar: el.textContent, en: el.dataset.en }));
  const hints = [...document.querySelectorAll("[data-en-placeholder]")].map(el => ({ el, ar: el.placeholder, en: el.dataset.enPlaceholder }));

  function setLang(lang) {
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
    texts.forEach(t => { t.el.textContent = t[lang]; });
    hints.forEach(t => { t.el.placeholder = t[lang]; });
    btn.textContent = lang === "ar" ? "English" : "العربية";
    btn.lang = lang === "ar" ? "en" : "ar";
    try { localStorage.setItem("lang", lang); } catch (e) {}
    document.dispatchEvent(new Event("langchange"));
  }

  btn.addEventListener("click", () => setLang(root.lang === "ar" ? "en" : "ar"));
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  if (saved === "en") setLang("en");

  const video = document.querySelector(".hero video");
  if (video && matchMedia("(prefers-reduced-motion: reduce)").matches) {
    video.removeAttribute("autoplay");
    video.pause();
  }
})();
