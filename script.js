(function () {
  "use strict";

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("menu-principal");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      nav.classList.toggle("open", !expanded);
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("open");
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("open");
        toggle.focus();
      }
    });
  }

  var copyBtn = document.getElementById("copy-email-btn");
  var feedback = document.getElementById("copy-feedback");

  if (copyBtn && feedback) {
    copyBtn.addEventListener("click", function () {
      var email = copyBtn.getAttribute("data-email") || "joseadson017@gmail.com";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(
          function () {
            feedback.textContent = "E-mail copiado: " + email;
          },
          function () {
            feedback.textContent = "Contato: " + email;
          }
        );
      } else {
        feedback.textContent = "Contato: " + email;
      }
    });
  }
})();
