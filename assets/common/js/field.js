/**
 * 通用文本输入 .wa-field
 * - 清除钮在「有内容」时标记可显示；悬停/聚焦输入区时露出（多行文本不加清除钮）
 * - 字数：.wa-field--textarea / .wa-field--count 显示「n / max」
 *   缺省：单行 DEFAULT_MAX_LENGTH=32，多行 DEFAULT_TEXTAREA_MAX=300
 * - WA_FIELD.bindClearable() / WA_FIELD.bindTextareaCount()（后者含单行限长）
 */
(function () {
  "use strict";

  /** 单行 / 未声明时的默认字数上限 */
  var DEFAULT_MAX_LENGTH = 32;
  /** 多行未声明时的默认字数上限 */
  var DEFAULT_TEXTAREA_MAX = 300;

  function syncClear(field) {
    if (!field) return;
    var input = field.querySelector("[data-wa-field-input]");
    var clearBtn = field.querySelector("[data-wa-field-clear]");
    if (!clearBtn) return;
    var hasValue = !!(input && String(input.value || "").length);
    clearBtn.classList.toggle("is-visible", hasValue);
    clearBtn.setAttribute("aria-hidden", hasValue ? "false" : "true");
  }

  function isDateInput(input) {
    if (!input) return false;
    var t = String(input.type || "").toLowerCase();
    return t === "date" || t === "datetime-local" || t === "time";
  }

  function openDatePicker(input) {
    if (!input || typeof input.showPicker !== "function") return;
    try {
      input.showPicker();
    } catch (err) {}
  }

  function bindField(field) {
    if (!field || field.getAttribute("data-wa-field-bound") === "1") return;
    if (field.classList.contains("wa-field--textarea") || field.classList.contains("wa-field--select")) {
      return;
    }
    var input = field.querySelector("[data-wa-field-input]");
    var clearBtn = field.querySelector("[data-wa-field-clear]");
    if (!input) return;
    field.setAttribute("data-wa-field-bound", "1");
    syncClear(field);
    input.addEventListener("input", function () {
      syncClear(field);
    });
    input.addEventListener("change", function () {
      syncClear(field);
    });
    input.addEventListener("focus", function () {
      syncClear(field);
    });
    input.addEventListener("blur", function () {
      window.setTimeout(function () {
        syncClear(field);
      }, 120);
    });
    if (isDateInput(input)) {
      input.addEventListener("click", function () {
        openDatePicker(input);
      });
      field.addEventListener("click", function (e) {
        if (e.target.closest("[data-wa-field-clear]")) return;
        if (e.target === input || e.target.closest(".wa-field__icon")) {
          openDatePicker(input);
        }
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("mousedown", function (e) {
        e.preventDefault();
      });
      clearBtn.addEventListener("click", function () {
        input.value = "";
        syncClear(field);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
        input.focus();
      });
    }
  }

  function bindClearable(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll(".wa-field").forEach(bindField);
  }

  function maxLengthOf(el, fallback) {
    if (!el) return 0;
    var raw =
      el.getAttribute("maxlength") ||
      el.getAttribute("data-wa-maxlength") ||
      "";
    var n = parseInt(raw, 10);
    if (n > 0) return n;
    var def = fallback == null ? DEFAULT_MAX_LENGTH : fallback;
    return def > 0 ? def : 0;
  }

  function countInputOf(field) {
    if (!field) return null;
    return (
      field.querySelector("textarea.wa-field__textarea, textarea") ||
      field.querySelector("input.wa-field__input, input[data-wa-field-input]")
    );
  }

  function syncFieldCount(field) {
    if (!field) return;
    var input = countInputOf(field);
    var countEl = field.querySelector("[data-wa-field-count]");
    if (!input || !countEl) return;
    var max = maxLengthOf(input);
    if (!max) return;
    var n = String(input.value || "").length;
    countEl.textContent = n + " / " + max;
    countEl.classList.toggle("is-limit", n >= max);
  }

  function bindFieldCount(field) {
    if (!field || field.getAttribute("data-wa-count-bound") === "1") return;
    var isTextarea = field.classList.contains("wa-field--textarea");
    var isSingle = field.classList.contains("wa-field--count");
    if (!isTextarea && !isSingle) return;
    var input = countInputOf(field);
    if (!input) return;
    var max = maxLengthOf(input, isTextarea ? DEFAULT_TEXTAREA_MAX : DEFAULT_MAX_LENGTH);
    if (!max) return;
    if (!input.getAttribute("maxlength")) {
      input.setAttribute("maxlength", String(max));
    }
    var countEl = field.querySelector("[data-wa-field-count]");
    if (!countEl) {
      countEl = document.createElement("span");
      countEl.className = "wa-field__count";
      countEl.setAttribute("data-wa-field-count", "");
      countEl.setAttribute("aria-live", "polite");
      field.appendChild(countEl);
    }
    field.setAttribute("data-wa-count-bound", "1");
    input.addEventListener("input", function () {
      syncFieldCount(field);
    });
    syncFieldCount(field);
  }

  function bindFieldCounts(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope
      .querySelectorAll(".wa-field--textarea, .wa-field--count")
      .forEach(bindFieldCount);
  }

  window.WA_FIELD = {
    DEFAULT_MAX_LENGTH: DEFAULT_MAX_LENGTH,
    DEFAULT_TEXTAREA_MAX: DEFAULT_TEXTAREA_MAX,
    bindClearable: bindClearable,
    bindTextareaCount: bindFieldCounts,
    bindFieldCount: bindFieldCounts,
    syncClear: syncClear,
    syncTextareaCount: syncFieldCount,
    syncFieldCount: syncFieldCount,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bindClearable();
      bindFieldCounts();
    });
  } else {
    bindClearable();
    bindFieldCounts();
  }
})();
