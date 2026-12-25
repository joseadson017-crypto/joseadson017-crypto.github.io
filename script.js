(function () {
  "use strict";

  var root = document.documentElement;
  var themeKey = "jbrito-theme";

  function applyTheme(theme) {
    if (theme === "light") {
      root.setAttribute("data-theme", "light");
    } else {
      root.removeAttribute("data-theme");
    }
    var toggleBtn = document.getElementById("theme-toggle");
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-pressed", String(theme === "light"));
    }
  }

  try {
    var saved = localStorage.getItem(themeKey);
    if (saved === "light" || saved === "dark") {
      applyTheme(saved);
    }
  } catch (e) {
    /* localStorage indisponivel */
  }

  var themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      try {
        localStorage.setItem(themeKey, next);
      } catch (e) {
        /* localStorage indisponivel */
      }
    });
  }

  /* Menu mobile acessivel */
  var navToggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("menu-principal");

  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      var expanded = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!expanded));
      nav.classList.toggle("open", !expanded);
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        navToggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("open");
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        navToggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("open");
        navToggle.focus();
      }
    });
  }

  /* Helper de tablist acessivel com roving tabindex e teclado */
  function wireTablist(selector, onActivate) {
    var tabs = Array.prototype.slice.call(document.querySelectorAll(selector));
    if (!tabs.length) {
      return;
    }

    function activate(tab, shouldFocus) {
      tabs.forEach(function (t) {
        var active = t === tab;
        t.setAttribute("aria-selected", String(active));
        t.setAttribute("tabindex", active ? "0" : "-1");
        var panelId = t.getAttribute("aria-controls");
        var panel = panelId ? document.getElementById(panelId) : null;
        if (panel) {
          panel.hidden = !active;
        }
      });
      if (shouldFocus) {
        tab.focus();
      }
      if (onActivate) {
        onActivate(tab);
      }
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        activate(tab, false);
      });
      tab.addEventListener("keydown", function (event) {
        var nextIndex = null;
        if (event.key === "ArrowRight") {
          nextIndex = (index + 1) % tabs.length;
        } else if (event.key === "ArrowLeft") {
          nextIndex = (index - 1 + tabs.length) % tabs.length;
        } else if (event.key === "Home") {
          nextIndex = 0;
        } else if (event.key === "End") {
          nextIndex = tabs.length - 1;
        }
        if (nextIndex !== null) {
          event.preventDefault();
          activate(tabs[nextIndex], true);
        }
      });
    });
  }

  /* Abas da vitrine de produtos */
  var windowUrl = document.getElementById("window-url");
  wireTablist(".showcase-tab", function (tab) {
    var target = tab.getAttribute("data-product");
    if (windowUrl && target) {
      windowUrl.textContent =
        target === "reservalab"
          ? "app.jbrito-tecnologia / reserva-lab"
          : "app.jbrito-tecnologia / gestor-flex";
    }
  });

  /* Sub-abas internas do mockup Gestor Flex */
  wireTablist(".mockup-subtab");

  /* Grade interativa do mockup Reserva Lab */
  var slotButtons = document.querySelectorAll(".slot-btn:not(:disabled)");
  var slotFeedback = document.getElementById("slot-feedback");
  slotButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      slotButtons.forEach(function (b) {
        b.classList.remove("is-selected");
        var st = b.querySelector(".slot-state");
        if (st) {
          st.textContent = "Disponível";
        }
      });
      btn.classList.add("is-selected");
      var stateEl = btn.querySelector(".slot-state");
      if (stateEl) {
        stateEl.textContent = "Pré-selecionado";
      }
      if (slotFeedback) {
        var label = btn.getAttribute("data-slot") || "Horário selecionado";
        slotFeedback.textContent =
          "Simulação concluída: " + label + " livre e sem conflito de agenda.";
      }
    });
  });

  /* Relogio ao vivo de Brasilia */
  var clockEl = document.getElementById("local-clock");
  function updateClock() {
    if (!clockEl) {
      return;
    }
    try {
      clockEl.textContent = new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Sao_Paulo",
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date());
    } catch (e) {
      clockEl.textContent = "BRT";
    }
  }
  updateClock();
  if (clockEl) {
    setInterval(updateClock, 30000);
  }

  /* Copiar e-mail */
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

  /* Imprimir resumo do curriculo */
  var printButtons = document.querySelectorAll(
    "#print-cv-btn, [data-print-trigger='true']"
  );
  printButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      window.print();
    });
  });

  /* Animacao suave ao rolar */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length > 0) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    reveals.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }
})();
