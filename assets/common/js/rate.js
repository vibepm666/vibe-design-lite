/**
 * 评分：[data-wa-rate]
 * data-wa-rate-value="4"；data-wa-rate-clear 允许再点清空；data-wa-rate-text 旁显文案。
 * data-wa-rate-icon="star|heart"（默认 star）；data-wa-rate-half 允许半星（点左半 / 右半）。
 *
 *   WA_RATE.bind()
 */
(function () {
  "use strict";

  var LABELS = ["未评分", "极差", "较差", "一般", "推荐", "很棒"];
  var ICONS = {
    star: { solid: "fa-solid fa-star", regular: "fa-regular fa-star", unit: "星" },
    heart: { solid: "fa-solid fa-heart", regular: "fa-regular fa-heart", unit: "心" },
  };

  function resolveIcon(host) {
    var key = (host.getAttribute("data-wa-rate-icon") || "star").toLowerCase();
    return ICONS[key] || ICONS.star;
  }

  function quantize(val, allowHalf) {
    if (!isFinite(val) || val <= 0) return 0;
    if (allowHalf) return Math.round(val * 2) / 2;
    return Math.round(val);
  }

  function scoreFromEvent(btn, n, allowHalf, e) {
    if (!allowHalf) return n;
    var rect = btn.getBoundingClientRect();
    var x = (e && typeof e.clientX === "number" ? e.clientX : rect.left + rect.width) - rect.left;
    return x * 2 < rect.width ? n - 0.5 : n;
  }

  function enhance(host) {
    if (!host || host.dataset.waRateReady === "1") return;
    host.dataset.waRateReady = "1";
    host.classList.add("wa-rate");

    var max = parseInt(host.getAttribute("data-wa-rate-max") || "5", 10) || 5;
    var allowHalf = host.hasAttribute("data-wa-rate-half");
    var value = quantize(parseFloat(host.getAttribute("data-wa-rate-value") || "0") || 0, allowHalf);
    var allowClear = host.hasAttribute("data-wa-rate-clear");
    var iconSet = resolveIcon(host);
    var iconKey = (host.getAttribute("data-wa-rate-icon") || "star").toLowerCase();
    if (iconKey === "heart") host.classList.add("wa-rate--heart");
    if (allowHalf) host.classList.add("wa-rate--half");

    var textEl = null;
    var textSel = host.getAttribute("data-wa-rate-text");
    if (textSel) textEl = document.querySelector(textSel);
    var hoverValue = null;

    var hidden =
      host.querySelector("[data-wa-rate-input]") ||
      (function () {
        var inp = document.createElement("input");
        inp.type = "hidden";
        inp.setAttribute("data-wa-rate-input", "");
        if (host.getAttribute("name")) inp.name = host.getAttribute("name");
        return inp;
      })();

    host.setAttribute("role", "radiogroup");
    if (!host.getAttribute("aria-label")) {
      host.setAttribute("aria-label", iconKey === "heart" ? "心形评分" : "评分");
    }

    function displayValue() {
      return hoverValue != null ? hoverValue : value;
    }

    function syncText() {
      if (!textEl) return;
      var idx = Math.round(displayValue());
      textEl.textContent = LABELS[idx] || LABELS[0];
    }

    function paint(btn, n, shown) {
      var full = n <= shown;
      var half = allowHalf && !full && n - 0.5 <= shown && shown < n;
      btn.classList.toggle("is-on", full);
      btn.classList.toggle("is-half", half);
      btn.setAttribute(
        "aria-checked",
        (full || half) && Math.ceil(shown) === n ? "true" : "false"
      );
    }

    function render() {
      var shown = displayValue();
      host.querySelectorAll(".wa-rate__star").forEach(function (btn) {
        paint(btn, parseInt(btn.getAttribute("data-value"), 10), shown);
      });
      hidden.value = value ? String(value) : "";
      host.setAttribute("data-wa-rate-value", String(value || 0));
      syncText();
    }

    function setValue(next) {
      next = quantize(next, allowHalf);
      if (next < 0) next = 0;
      if (next > max) next = max;
      if (allowClear && Math.abs(next - value) < 0.001) next = 0;
      value = next;
      hoverValue = null;
      render();
      host.dispatchEvent(
        new CustomEvent("wa-rate-change", { bubbles: true, detail: { value: value } })
      );
    }

    host.innerHTML = "";
    host.appendChild(hidden);
    var i;
    for (i = 1; i <= max; i += 1) {
      (function (n) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wa-rate__star";
        btn.setAttribute("data-value", String(n));
        btn.setAttribute("role", "radio");
        btn.setAttribute(
          "aria-label",
          allowHalf ? n - 0.5 + " 或 " + n + " " + iconSet.unit : n + " " + iconSet.unit
        );
        btn.innerHTML =
          '<span class="wa-rate__face wa-rate__face--empty" aria-hidden="true"><i class="' +
          iconSet.regular +
          '"></i></span>' +
          '<span class="wa-rate__face wa-rate__face--full" aria-hidden="true"><i class="' +
          iconSet.solid +
          '"></i></span>';

        btn.addEventListener("click", function (e) {
          setValue(scoreFromEvent(btn, n, allowHalf, e));
        });
        btn.addEventListener("mousemove", function (e) {
          hoverValue = scoreFromEvent(btn, n, allowHalf, e);
          render();
        });
        btn.addEventListener("mouseenter", function (e) {
          hoverValue = scoreFromEvent(btn, n, allowHalf, e);
          render();
        });
        host.appendChild(btn);
      })(i);
    }

    host.addEventListener("mouseleave", function () {
      if (hoverValue == null) return;
      hoverValue = null;
      render();
    });

    render();

    var form = host.closest("form");
    if (form) {
      form.addEventListener("reset", function () {
        window.setTimeout(function () {
          value = quantize(
            parseFloat(host.getAttribute("data-wa-rate-default") || "0") || 0,
            allowHalf
          );
          hoverValue = null;
          render();
        }, 0);
      });
    }
  }

  function bind(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll("[data-wa-rate]").forEach(enhance);
  }

  window.WA_RATE = { bind: bind };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bind();
    });
  } else {
    bind();
  }
})();
