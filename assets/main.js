/* NovaBridge Tech — minimal site JS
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

  /* ---------- Contact form (Formspree) ---------- */
  var form = document.getElementById("demo-form");
  if (!form) return;

  var status = form.querySelector(".form-status");
  var submitBtn = form.querySelector("button[type='submit']");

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
        "Form endpoint is not configured yet. Replace YOUR_FORM_ID in the form action with your Formspree form ID."
      );
      return;
    }

    submitBtn.disabled = true;
    showStatus("info", "Sending your request...");

    fetch(action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    })
      .then(function (res) {
        if (res.ok) {
          form.reset();
          showStatus(
            "success",
            "Thank you. Your demo request has been sent — our team will reply within one business day."
          );
        } else {
          return res.json().catch(function () { return null; }).then(function (data) {
            var msg =
              data && data.errors && data.errors.length
                ? data.errors.map(function (err) { return err.message; }).join(", ")
                : "Something went wrong while sending. Please try again, or email us directly.";
            showStatus("error", msg);
          });
        }
      })
      .catch(function () {
        showStatus(
          "error",
          "Network error — please check your connection and try again."
        );
      })
      .finally(function () {
        submitBtn.disabled = false;
      });
  });
})();
