/**
 * 表单校验：form[data-wa-validate]（及 #kit-form / #tool-form）
 * 项上 data-validate="required|email|otp"、data-error="…"
 * 日期范围另可用 data-error-range（结束早于开始）
 * 支持：文本 / 下拉 / 多选 / 级联 / OTP / 文件 / 日期范围 / 输入组合。
 *
 *   WA_FORM.bindValidate() / WA_FORM.bindDateRanges()
 */
(function () {
  "use strict";

  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var RANGE_ORDER_MSG = "结束日期不能早于开始日期";

  function flash(type, text) {
    if (typeof window.WA_FLASH === "function") {
      window.WA_FLASH(type, text);
      return;
    }
    if (window.WA_MESSAGE && typeof window.WA_MESSAGE[type] === "function") {
      window.WA_MESSAGE[type](text);
      return;
    }
    if (window.WA_TOAST && typeof window.WA_TOAST[type] === "function") {
      window.WA_TOAST[type](text);
    }
  }

  function setItemError(item, msg) {
    if (!item) return;
    var err = item.querySelector(".wa-field__error");
    item.classList.toggle("is-error", !!msg);
    if (err) err.textContent = msg || "";
  }

  function clearErrors(form) {
    if (!form) return;
    form.querySelectorAll(".wa-form-item.is-error").forEach(function (item) {
      setItemError(item, "");
    });
  }

  function isBad(rule, value) {
    if (rule === "required") return !value;
    if (rule === "email") return !value || !emailRe.test(value);
    if (rule === "otp") return !value || String(value).replace(/\D/g, "").length < 6;
    return false;
  }

  function controlValue(el) {
    if (!el) return "";
    if (el.type === "file") {
      return el.files && el.files.length ? String(el.files.length) : "";
    }
    if (el.tagName === "SELECT" && el.multiple) {
      return Array.prototype.filter
        .call(el.options, function (opt) {
          return opt.selected && opt.value;
        })
        .map(function (opt) {
          return opt.value;
        })
        .join(",");
    }
    return String(el.value || "").trim();
  }

  function resolveControls(item) {
    if (!item) return [];
    var otpHidden = item.querySelector("[data-wa-otp-input]");
    if (otpHidden || item.querySelector("[data-wa-otp]")) {
      return otpHidden ? [otpHidden] : [];
    }
    var cascaderHost = item.querySelector("[data-wa-cascader]");
    if (cascaderHost) {
      var cascaderInput =
        cascaderHost.querySelector("[data-wa-cascader-input], input[type='hidden']") || cascaderHost;
      return [cascaderInput];
    }
    var file = item.querySelector("input[type='file']");
    if (file) return [file];
    var range = item.querySelector(".wa-date-range");
    if (range) {
      return Array.prototype.slice.call(range.querySelectorAll("input[type='date']"));
    }
    var group = item.querySelector(".wa-input-group");
    if (group) {
      return Array.prototype.slice.call(
        group.querySelectorAll("input.wa-field__input, input[data-wa-field-input]")
      );
    }
    var multi = item.querySelector("select[multiple]");
    if (multi) return [multi];
    var single = item.querySelector("input:not([type='hidden']):not([type='file']), textarea, select");
    if (single) return [single];
    var hidden = item.querySelector("input[type='hidden']");
    return hidden ? [hidden] : [];
  }

  function resolveValue(item, controls) {
    if (!controls || !controls.length) return "";
    if (item.querySelector(".wa-date-range") || item.querySelector(".wa-input-group")) {
      var i;
      for (i = 0; i < controls.length; i += 1) {
        if (!controlValue(controls[i])) return "";
      }
      return controls
        .map(function (el) {
          return controlValue(el);
        })
        .join("|");
    }
    var host = item.querySelector("[data-wa-cascader]");
    if (host && controls[0] === host) {
      try {
        var arr = JSON.parse(host.getAttribute("data-wa-cascader-value") || "[]");
        return Array.isArray(arr) && arr.length ? arr.join(",") : "";
      } catch (err) {
        return "";
      }
    }
    return controlValue(controls[0]);
  }

  function resolveFocusControl(item, controls) {
    if (!controls || !controls.length) return null;
    var host = item.querySelector("[data-wa-cascader]");
    if (host) {
      return host.querySelector(".wa-cascader__trigger") || host;
    }
    var multiField = item.querySelector(".wa-field--multi");
    if (multiField) {
      return multiField.querySelector(".wa-multi__trigger") || controls[0];
    }
    var comboField = item.querySelector(".wa-field--select");
    if (comboField && window.WA_COMBO && typeof window.WA_COMBO.focusTarget === "function") {
      return window.WA_COMBO.focusTarget(comboField) || controls[0];
    }
    var dropzone = item.querySelector(".wa-dropzone");
    if (dropzone) return dropzone;
    var otp = item.querySelector("[data-wa-otp]");
    if (otp) {
      var cells = otp.querySelectorAll(".wa-otp__cell");
      var j;
      for (j = 0; j < cells.length; j += 1) {
        if (!String(cells[j].value || "").replace(/\D/g, "")) return cells[j];
      }
      return cells[0] || controls[0];
    }
    if (item.querySelector(".wa-date-range, .wa-input-group")) {
      var k;
      for (k = 0; k < controls.length; k += 1) {
        if (!controlValue(controls[k])) return controls[k];
      }
    }
    return controls[0];
  }

  function dateRangeInputs(range) {
    if (!range) return [];
    return Array.prototype.slice.call(range.querySelectorAll("input[type='date']"));
  }

  function syncDateRangeLimits(range) {
    var inputs = dateRangeInputs(range);
    if (inputs.length < 2) return;
    var start = inputs[0];
    var end = inputs[1];
    var sv = String(start.value || "").trim();
    var ev = String(end.value || "").trim();
    if (sv) end.setAttribute("min", sv);
    else end.removeAttribute("min");
    if (ev) start.setAttribute("max", ev);
    else start.removeAttribute("max");
  }

  /** 结束早于开始时抬高结束日；并同步 min/max 供原生选择器约束 */
  function enforceDateRangeOrder(range) {
    var inputs = dateRangeInputs(range);
    if (inputs.length < 2) return false;
    var start = inputs[0];
    var end = inputs[1];
    var sv = String(start.value || "").trim();
    var ev = String(end.value || "").trim();
    var changed = false;
    if (sv && ev && ev < sv) {
      end.value = sv;
      changed = true;
    }
    syncDateRangeLimits(range);
    return changed;
  }

  function bindDateRange(range) {
    if (!range || range.getAttribute("data-wa-date-range-bound") === "1") return;
    range.setAttribute("data-wa-date-range-bound", "1");
    var inputs = dateRangeInputs(range);
    if (inputs.length < 2) return;
    syncDateRangeLimits(range);
    function onEdit() {
      enforceDateRangeOrder(range);
    }
    inputs.forEach(function (input) {
      input.addEventListener("change", onEdit);
      input.addEventListener("input", onEdit);
    });
  }

  function bindDateRanges(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll(".wa-date-range").forEach(bindDateRange);
  }

  function validate(form) {
    var ok = true;
    var firstBad = null;
    if (!form) return { ok: true, firstBad: null };
    form.querySelectorAll(".wa-form-item[data-validate]").forEach(function (item) {
      var controls = resolveControls(item);
      if (!controls.length) return;
      var rule = item.getAttribute("data-validate");
      var message = item.getAttribute("data-error") || "请检查该项";
      var value = resolveValue(item, controls);
      var bad = isBad(rule, value);
      var focusCtrl = null;
      var range = item.querySelector(".wa-date-range");
      if (!bad && range && controls.length >= 2) {
        var startVal = controlValue(controls[0]);
        var endVal = controlValue(controls[1]);
        if (startVal && endVal && endVal < startVal) {
          bad = true;
          message = item.getAttribute("data-error-range") || RANGE_ORDER_MSG;
          focusCtrl = controls[1];
        }
      }
      setItemError(item, bad ? message : "");
      if (bad) {
        ok = false;
        if (!firstBad) firstBad = focusCtrl || resolveFocusControl(item, controls);
      }
    });
    return { ok: ok, firstBad: firstBad };
  }

  function resolveFocusEl(field) {
    if (!field) return null;
    if (field.classList && field.classList.contains("wa-dropzone")) return field;
    if (window.WA_COMBO && typeof window.WA_COMBO.focusTarget === "function") {
      var combo = field.closest ? field.closest(".wa-field--select") : null;
      if (combo) return window.WA_COMBO.focusTarget(combo) || field;
    }
    return field;
  }

  function focusValidatedField(form, field) {
    if (!form || !field) return;
    var focusEl = resolveFocusEl(field);
    form.__waSuppressFocusClear = focusEl;
    try {
      if (focusEl && typeof focusEl.focus === "function") focusEl.focus();
    } catch (err) {}
  }

  function bindForm(form) {
    if (!form || form.getAttribute("data-wa-form-bound") === "1") return;
    form.setAttribute("data-wa-form-bound", "1");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var result = validate(form);
      if (!result.ok) {
        flash("warning", "请完善标红的表单项");
        if (result.firstBad) focusValidatedField(form, result.firstBad);
        return;
      }
      if (form.getAttribute("data-wa-validate-demo") === "1" || form.id === "kit-form" || form.id === "tool-form") {
        flash("success", "提交成功");
      }
    });

    form.addEventListener("reset", function () {
      window.setTimeout(function () {
        clearErrors(form);
        if (window.WA_MESSAGE && typeof window.WA_MESSAGE.clear === "function") {
          window.WA_MESSAGE.clear();
        }
        form.querySelectorAll("select[data-wa-combo]").forEach(function (select) {
          select.dispatchEvent(new Event("change", { bubbles: true }));
        });
        form.querySelectorAll("select[data-wa-multi]").forEach(function (select) {
          select.dispatchEvent(new Event("change", { bubbles: true }));
        });
        form.querySelectorAll('input[type="file"]').forEach(function (input) {
          input.value = "";
          input.dispatchEvent(new Event("wa-dropzone-clear"));
          input.dispatchEvent(new Event("change", { bubbles: true }));
        });
        form.querySelectorAll("input.wa-slider__input[type='range']").forEach(function (input) {
          if (window.WA_SLIDER && typeof window.WA_SLIDER.sync === "function") {
            window.WA_SLIDER.sync(input);
          } else {
            input.dispatchEvent(new Event("input", { bubbles: true }));
          }
        });
        form.querySelectorAll(".wa-dropzone").forEach(function (zone) {
          zone.classList.remove("is-filled");
        });
        form.querySelectorAll(".wa-dropzone-list").forEach(function (list) {
          list.innerHTML = "";
          list.hidden = true;
        });
        flash("info", "已重置");
      }, 0);
    });

    function clearItemErrorOnEdit(e) {
      var t = e.target;
      if (!t || !t.matches) return;
      if (!t.matches("input, textarea, select")) return;
      var item = t.closest(".wa-form-item");
      if (item && item.classList.contains("is-error")) setItemError(item, "");
    }

    form.addEventListener("input", clearItemErrorOnEdit);
    form.addEventListener("change", clearItemErrorOnEdit);
    form.addEventListener("wa-cascader-change", function (e) {
      var item = e.target && e.target.closest ? e.target.closest(".wa-form-item") : null;
      if (item && item.classList.contains("is-error")) setItemError(item, "");
    });

    form.addEventListener("focusin", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (
        !t.closest(
          "input, textarea, select, .wa-combo__trigger, .wa-combo__clear, .wa-multi__trigger, .wa-cascader__trigger, .wa-dropzone, .wa-otp__cell"
        )
      ) {
        return;
      }
      var item = t.closest(".wa-form-item");
      if (!item) return;
      var suppress = form.__waSuppressFocusClear;
      if (suppress) {
        var skip =
          t === suppress ||
          suppress === t ||
          (suppress.contains && suppress.contains(t));
        if (!skip && suppress.id && t.id === suppress.id) skip = true;
        if (skip) {
          form.__waSuppressFocusClear = null;
          return;
        }
        form.__waSuppressFocusClear = null;
      }
      if (item.classList.contains("is-error")) setItemError(item, "");
    });
  }

  function bindValidate(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var forms = [];
    if (scope.matches && scope.matches("form")) forms.push(scope);
    scope
      .querySelectorAll("form[data-wa-validate], form#kit-form, form#tool-form, form#project-form")
      .forEach(function (f) {
        forms.push(f);
      });
    forms.forEach(bindForm);
  }

  window.WA_FORM = {
    bindValidate: bindValidate,
    bindDateRanges: bindDateRanges,
    validate: validate,
    clearErrors: clearErrors,
    setItemError: setItemError,
    focusValidatedField: focusValidatedField,
    enforceDateRangeOrder: enforceDateRangeOrder,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bindDateRanges();
      bindValidate();
    });
  } else {
    bindDateRanges();
    bindValidate();
  }
})();
