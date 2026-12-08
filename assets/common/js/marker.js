/**
 * 标记选择器：.wa-markers[data-wa-marker]
 * data-wa-marker-value / data-wa-marker-default 为色值；点选互斥，选中显示勾。
 *
 *   WA_MARKER.bind()
 */
(function () {
  "use strict";

  function enhance(root) {
    if (!root || root.dataset.waMarkerReady === "1") return;
    root.dataset.waMarkerReady = "1";
    root.classList.add("wa-markers");

    var buttons = Array.prototype.slice.call(root.querySelectorAll(".wa-marker"));
    if (!buttons.length) return;

    var hidden =
      root.querySelector("[data-wa-marker-input]") ||
      (function () {
        var inp = document.createElement("input");
        inp.type = "hidden";
        inp.setAttribute("data-wa-marker-input", "");
        if (root.getAttribute("name")) inp.name = root.getAttribute("name");
        root.appendChild(inp);
        return inp;
      })();

    var current =
      root.getAttribute("data-wa-marker-value") ||
      root.getAttribute("data-wa-marker-default") ||
      (buttons[0] && buttons[0].getAttribute("data-color")) ||
      "";

    function paint() {
      buttons.forEach(function (btn) {
        var color = btn.getAttribute("data-color") || "";
        var on = color === current;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        var icon = btn.querySelector("i");
        if (on) {
          if (!icon) {
            icon = document.createElement("i");
            icon.className = "fa-solid fa-check";
            icon.setAttribute("aria-hidden", "true");
            btn.appendChild(icon);
          }
        } else if (icon) {
          icon.remove();
        }
      });
      hidden.value = current;
      root.setAttribute("data-wa-marker-value", current);
    }

    buttons.forEach(function (btn) {
      var color = btn.getAttribute("data-color") || "";
      if (color) btn.style.backgroundColor = color;
      btn.type = "button";
      btn.addEventListener("click", function () {
        current = color;
        paint();
        root.dispatchEvent(
          new CustomEvent("wa-marker-change", {
            bubbles: true,
            detail: { value: current },
          })
        );
      });
    });

    paint();

    var form = root.closest("form");
    if (form) {
      form.addEventListener("reset", function () {
        window.setTimeout(function () {
          current =
            root.getAttribute("data-wa-marker-default") ||
            (buttons[0] && buttons[0].getAttribute("data-color")) ||
            "";
          paint();
        }, 0);
      });
    }
  }

  function bind(scopeRoot) {
    var scope = scopeRoot && scopeRoot.querySelectorAll ? scopeRoot : document;
    scope.querySelectorAll("[data-wa-marker], .wa-markers").forEach(enhance);
  }

  window.WA_MARKER = { bind: bind };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bind();
    });
  } else {
    bind();
  }
})();
