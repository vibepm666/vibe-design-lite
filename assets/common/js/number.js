/**
 * 数字输入：.wa-field--number / [data-wa-number]
 * - 步进钮 [data-step]
 * - type=number 浏览器不认 maxlength，按 maxlength / data-wa-maxlength 截断位数（默认不限）
 *
 *   WA_NUMBER.bind()
 */
(function () {
  "use strict";

  function digitLimitOf(input) {
    if (!input) return 0;
    var raw =
      input.getAttribute("maxlength") ||
      input.getAttribute("data-wa-maxlength") ||
      "";
    var n = parseInt(raw, 10);
    return n > 0 ? n : 0;
  }

  function allowsDecimal(input) {
    var step = String(input.step || "").trim();
    if (!step || step === "1" || step === "any") return step === "any";
    var n = parseFloat(step);
    return Number.isFinite(n) && n % 1 !== 0;
  }

  function clampValue(input, raw) {
    var min = input.min !== "" ? parseFloat(input.min) : NaN;
    var max = input.max !== "" ? parseFloat(input.max) : NaN;
    var num = parseFloat(raw);
    if (!Number.isFinite(num)) return raw;
    if (Number.isFinite(min)) num = Math.max(min, num);
    if (Number.isFinite(max)) num = Math.min(max, num);
    return String(num);
  }

  function sanitize(input) {
    if (!input || input.disabled) return;
    var limit = digitLimitOf(input);
    var decimal = allowsDecimal(input);
    var raw = String(input.value || "");
    var cleaned = decimal
      ? raw.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1")
      : raw.replace(/\D/g, "");

    if (limit > 0) {
      if (decimal) {
        var parts = cleaned.split(".");
        var head = (parts[0] || "").slice(0, limit);
        cleaned = parts.length > 1 ? head + "." + (parts[1] || "") : head;
        var digitCount = cleaned.replace(/\D/g, "").length;
        if (digitCount > limit) {
          cleaned = cleaned.replace(/\D/g, "").slice(0, limit);
        }
      } else {
        cleaned = cleaned.slice(0, limit);
      }
    }

    if (cleaned !== raw) {
      input.value = cleaned;
    }

    if (cleaned !== "" && cleaned !== "." && cleaned !== "-") {
      var clamped = clampValue(input, cleaned);
      if (clamped !== cleaned && digitLimitOf(input) > 0) {
        var dig = String(clamped).replace(/\D/g, "");
        if (dig.length > digitLimitOf(input)) {
          clamped = dig.slice(0, digitLimitOf(input));
        }
      }
      if (clamped !== String(input.value)) {
        input.value = clamped;
      }
    }
  }

  function enhance(field) {
    if (!field || field.dataset.waNumberReady === "1") return;
    field.dataset.waNumberReady = "1";
    field.classList.add("wa-field--number");

    var input = field.querySelector('input[type="number"], input[data-wa-number-input]');
    if (!input) return;

    sanitize(input);

    input.addEventListener("input", function () {
      sanitize(input);
    });
    input.addEventListener("change", function () {
      sanitize(input);
    });
    input.addEventListener("blur", function () {
      sanitize(input);
    });
    input.addEventListener("paste", function () {
      window.setTimeout(function () {
        sanitize(input);
      }, 0);
    });

    field.querySelectorAll("[data-step]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        if (input.disabled) return;
        var stepAttr = parseFloat(btn.getAttribute("data-step") || "1");
        var step = Number.isFinite(stepAttr) && stepAttr !== 0 ? stepAttr : 1;
        var min = input.min !== "" ? parseFloat(input.min) : NaN;
        var max = input.max !== "" ? parseFloat(input.max) : NaN;
        var cur = parseFloat(input.value);
        if (!Number.isFinite(cur)) cur = Number.isFinite(min) ? min : 0;
        var next = cur + step;
        if (Number.isFinite(min)) next = Math.max(min, next);
        if (Number.isFinite(max)) next = Math.min(max, next);
        input.value = String(next);
        sanitize(input);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
  }

  function bind(scopeRoot) {
    var scope = scopeRoot && scopeRoot.querySelectorAll ? scopeRoot : document;
    scope.querySelectorAll(".wa-field--number, [data-wa-number]").forEach(enhance);
  }

  window.WA_NUMBER = { bind: bind, sanitize: sanitize };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bind();
    });
  } else {
    bind();
  }
})();
