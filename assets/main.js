/* FXEA — minimal site JS
 * 1. Mobile hamburger navigation
 * 2. Contact form: client-side validation + Formspree submission with feedback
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

  /* ---------- Contact form (Formspree) ---------- */
  var form = document.getElementById("demo-form");
  if (!form) return;

  var status = form.querySelector(".form-status");
  var submitBtn = form.querySelector("button[type='submit']");

  // Localized messages live in data-* attributes so each language page
  // can supply its own copy; fall back to English when absent.
  function msg(key, fallback) {
    return form.dataset[key] || fallback;
  }

  function showStatus(variant, message) {
    status.hidden = false;
    status.dataset.variant = variant;
    status.textContent = message;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    // Native validation (required, email format, minlength)
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // Honeypot: bots fill hidden fields; pretend success and stop
    var gotcha = form.querySelector("#_gotcha");
    if (gotcha && gotcha.value) {
      form.reset();
      return;
    }

    var action = form.getAttribute("action") || "";
    if (action.indexOf("YOUR_FORM_ID") !== -1) {
      showStatus(
        "error",
        msg(
          "msgUnconfigured",
          "Form endpoint is not configured yet. Replace YOUR_FORM_ID in the form action with your Formspree form ID."
        )
      );
      return;
    }

    submitBtn.disabled = true;
    showStatus("info", msg("msgSending", "Sending your request..."));

    fetch(action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    })
      .then(function (res) {
        if (res.ok) {
          // Read _next URL from the hidden input; fall back to <form> action domain default
          var nextInput = form.querySelector('input[name="_next"]');
          var nextUrl = nextInput && nextInput.value ? nextInput.value : "";
          form.reset();
          showStatus(
            "success",
            msg(
              "msgSuccess",
              "Thank you. Your demo request has been sent — our team will reply within one business day."
            )
          );
          // Localized thank-you page redirect (works across JS fetch + fallback native POST)
          if (nextUrl) {
            setTimeout(function () { window.location.href = nextUrl; }, 1500);
          }
        } else {
          return res.json().catch(function () { return null; }).then(function (data) {
            var fallback = msg(
              "msgGeneric",
              "Something went wrong while sending. Please try again, or email us directly."
            );
            var msgText =
              data && data.errors && data.errors.length
                ? data.errors.map(function (err) { return err.message; }).join(", ")
                : fallback;
            showStatus("error", msgText);
          });
        }
      })
      .catch(function () {
        showStatus(
          "error",
          msg("msgNetwork", "Network error — please check your connection and try again.")
        );
      })
      .finally(function () {
        submitBtn.disabled = false;
      });
  });
})();
