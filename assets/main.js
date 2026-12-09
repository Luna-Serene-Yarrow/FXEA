/* FXEA — minimal site JS
 * 1. Mobile hamburger navigation
 * 2. Header language picker
 * 联系表单走原生 HTML 提交（Cloudflare Worker），此处不拦截。
 * No frameworks, no dependencies.
 */
(function () {
  "use strict";

  /* ---------- Mobile navigation ---------- */
  var nav = document.querySelector(".nav");
  var toggle = document.querySelector(".nav-toggle");

  function closeNav() {
    nav.classList.remove("nav-open");
    toggle.setAttribute("aria-expanded", "false");
  }

  if (nav && toggle) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    // Close after tapping a link (mobile)
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeNav();
    });

    // Close on Escape
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("nav-open")) {
        closeNav();
        toggle.focus();
      }
    });
  }

  /* ---------- Header language picker ----------
   * 复用页脚已有的语言链接，避免在每个页面重复维护一份语言列表。
   * 没有语言导航的页面（如 404）会自动跳过。 */
  var navInner = document.querySelector(".nav-inner");
  var footerLang = document.querySelector(".lang-switch");

  if (navInner && footerLang) {
    var currentLang = footerLang.querySelector('[aria-current="true"]');
    var picker = document.createElement("div");
    picker.className = "lang-picker";

    var langBtn = document.createElement("button");
    langBtn.type = "button";
    langBtn.className = "lang-btn";
    langBtn.setAttribute("aria-expanded", "false");
    langBtn.setAttribute("aria-label", footerLang.getAttribute("aria-label") || "Language");
    langBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>' +
      '<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>' +
      '<span>' + (currentLang ? currentLang.textContent : "EN") + "</span>" +
      '<svg class="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

    var langMenu = document.createElement("div");
    langMenu.className = "lang-menu";
    langMenu.hidden = true;
    Array.prototype.forEach.call(footerLang.querySelectorAll("a"), function (a) {
      langMenu.appendChild(a.cloneNode(true));
    });

    picker.appendChild(langBtn);
    picker.appendChild(langMenu);
    navInner.insertBefore(picker, document.querySelector(".nav-toggle"));

    function closeLangMenu() {
      langMenu.hidden = true;
      langBtn.setAttribute("aria-expanded", "false");
    }

    langBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = langMenu.hidden;
      langMenu.hidden = !open;
      langBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    document.addEventListener("click", function (e) {
      if (!langMenu.hidden && !picker.contains(e.target)) closeLangMenu();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !langMenu.hidden) {
        closeLangMenu();
        langBtn.focus();
      }
    });

    if (toggle) {
      toggle.addEventListener("click", closeLangMenu);
    }
  }

  /* ---------- 联系表单 ----------
   * 使用原生 HTML 表单提交到 Cloudflare Worker（action + method="POST"），
   * 由 Worker 处理成功后 302 跳转到 _next 指定的 thank-you.html。
   * 这里不做 fetch 拦截，避免与原生提交冲突。 */
})();
