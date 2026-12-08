/**
 * 滑块（原生 range）：
 * - 单值：[data-wa-slider] 内 .wa-slider__input；--wa-slider-pct 驱动已选轨段
 * - 区间：[data-wa-slider-range] / .wa-slider--range 双拇指；--wa-slider-from / --wa-slider-to
 * 悬停/拖动显示数值气泡。可选常显数值：.wa-slider-head / .wa-slider-row；后缀 data-wa-slider-suffix。
 *
 *   WA_SLIDER.bind()
 */
(function () {
  "use strict";

  function ensureTip(zone) {
    var tip = zone.querySelector(".wa-slider__tip");
    if (tip) return tip;
    tip = document.createElement("span");
    tip.className = "wa-slider__tip";
    tip.setAttribute("aria-hidden", "true");
    tip.hidden = true;
    zone.insertBefore(tip, zone.firstChild);
    return tip;
  }

  function findValueEl(zone) {
    if (!zone) return null;
    var el = zone.querySelector("[data-wa-slider-value], .wa-slider__value");
    if (el) return el;
    var row = zone.closest(".wa-slider-row");
    if (row) {
      el = row.querySelector("[data-wa-slider-value], .wa-slider__value");
      if (el) return el;
    }
    var item = zone.closest(".wa-form-item");
    if (item) {
      el = item.querySelector(".wa-slider-head [data-wa-slider-value], .wa-slider-head .wa-slider__value");
      if (el) return el;
      return item.querySelector("[data-wa-slider-value], .wa-slider__value");
    }
    return null;
  }

  function syncValueLabel(zone, text) {
    var label = findValueEl(zone);
    if (!label) return;
    var suffix = label.getAttribute("data-suffix");
    if (suffix == null) {
      suffix = zone.getAttribute("data-wa-slider-suffix");
      if (suffix == null) suffix = "";
    }
    label.textContent = String(text) + suffix;
  }

  function findBoundsRoot(zone) {
    if (!zone) return null;
    var next = zone.nextElementSibling;
    if (next && next.classList.contains("wa-slider__bounds")) return next;
    var item = zone.closest(".wa-form-item");
    if (item) return item.querySelector(".wa-slider__bounds");
    return zone.querySelector(".wa-slider__bounds");
  }

  function syncBounds(zone, min, max) {
    var root = findBoundsRoot(zone);
    if (!root) return;
    var minEl = root.querySelector("[data-wa-slider-min], .wa-slider__bound--min");
    var maxEl = root.querySelector("[data-wa-slider-max], .wa-slider__bound--max");
    if (minEl) minEl.textContent = String(min);
    if (maxEl) maxEl.textContent = String(max);
  }

  function parseBounds(input) {
    var min = Number(input.min);
    var max = Number(input.max);
    if (!isFinite(min)) min = 0;
    if (!isFinite(max)) max = 100;
    var val = Number(input.value);
    if (!isFinite(val)) val = min;
    return { min: min, max: max, val: val };
  }

  function ratioOf(input) {
    var b = parseBounds(input);
    return b.max === b.min ? 0 : (b.val - b.min) / (b.max - b.min);
  }

  function isRangeZone(zone) {
    return !!(
      zone &&
      (zone.hasAttribute("data-wa-slider-range") || zone.classList.contains("wa-slider--range"))
    );
  }

  function sync(input) {
    if (!input) return;
    var zone = input.closest("[data-wa-slider], [data-wa-slider-range], .wa-slider");
    if (isRangeZone(zone)) {
      syncRange(zone, input);
      return;
    }
    var b = parseBounds(input);
    var ratio = b.max === b.min ? 0 : (b.val - b.min) / (b.max - b.min);
    var pct = ratio * 100;
    input.style.setProperty("--wa-slider-pct", pct + "%");
    input.setAttribute("aria-valuenow", String(b.val));
    input.setAttribute("aria-valuemin", String(b.min));
    input.setAttribute("aria-valuemax", String(b.max));

    if (!zone) return;
    zone.style.setProperty("--wa-slider-pct", pct + "%");
    zone.style.setProperty("--wa-slider-ratio", String(ratio));
    var tip = ensureTip(zone);
    tip.textContent = String(b.val);
    syncValueLabel(zone, b.val);
    syncBounds(zone, b.min, b.max);
  }

  function syncRange(zone, activeInput) {
    if (!zone) return;
    var minInput = zone.querySelector(".wa-slider__input--min, input[type='range']:first-of-type");
    var maxInput = zone.querySelector(".wa-slider__input--max, input[type='range']:last-of-type");
    if (!minInput || !maxInput) return;

    var lo = parseBounds(minInput);
    var hi = parseBounds(maxInput);
    var minV = Math.min(lo.val, hi.val);
    var maxV = Math.max(lo.val, hi.val);

    if (activeInput === minInput && lo.val > hi.val) {
      minInput.value = String(hi.val);
      minV = hi.val;
      maxV = hi.val;
    } else if (activeInput === maxInput && hi.val < lo.val) {
      maxInput.value = String(lo.val);
      minV = lo.val;
      maxV = lo.val;
    } else {
      if (Number(minInput.value) !== minV) minInput.value = String(minV);
      if (Number(maxInput.value) !== maxV) maxInput.value = String(maxV);
    }

    lo = parseBounds(minInput);
    hi = parseBounds(maxInput);
    var span = lo.max - lo.min;
    var fromPct = span === 0 ? 0 : ((lo.val - lo.min) / span) * 100;
    var toPct = span === 0 ? 100 : ((hi.val - hi.min) / span) * 100;

    zone.style.setProperty("--wa-slider-from", fromPct + "%");
    zone.style.setProperty("--wa-slider-to", toPct + "%");

    minInput.setAttribute("aria-valuenow", String(lo.val));
    minInput.setAttribute("aria-valuemin", String(lo.min));
    minInput.setAttribute("aria-valuemax", String(hi.val));
    maxInput.setAttribute("aria-valuenow", String(hi.val));
    maxInput.setAttribute("aria-valuemin", String(lo.val));
    maxInput.setAttribute("aria-valuemax", String(hi.max));

    var tipSource = activeInput || maxInput;
    var tipVal = parseBounds(tipSource).val;
    zone.style.setProperty("--wa-slider-ratio", String(ratioOf(tipSource)));
    var tip = ensureTip(zone);
    tip.textContent = String(tipVal);
    syncValueLabel(zone, lo.val + " – " + hi.val);
    syncBounds(zone, lo.min, hi.max);
  }

  function showTip(zone) {
    if (!zone) return;
    var tip = ensureTip(zone);
    tip.hidden = false;
    zone.classList.add("is-tip");
  }

  function hideTip(zone) {
    if (!zone) return;
    if (zone.classList.contains("is-dragging")) return;
    var tip = zone.querySelector(".wa-slider__tip");
    if (tip) tip.hidden = true;
    zone.classList.remove("is-tip");
  }

  function raiseThumb(zone, input) {
    if (!zone || !input) return;
    zone.querySelectorAll(".wa-slider__input").forEach(function (el) {
      el.classList.toggle("is-active", el === input);
    });
  }

  function bindInputEvents(input, zone, onSync) {
    input.addEventListener("input", function () {
      onSync(input);
      showTip(zone);
    });
    input.addEventListener("change", function () {
      onSync(input);
    });
    input.addEventListener("pointerdown", function () {
      if (zone) zone.classList.add("is-dragging");
      raiseThumb(zone, input);
      onSync(input);
      showTip(zone);
    });
    input.addEventListener("pointerup", function () {
      if (zone) zone.classList.remove("is-dragging");
      if (!(zone && zone.matches(":hover"))) hideTip(zone);
    });
    input.addEventListener("pointercancel", function () {
      if (zone) zone.classList.remove("is-dragging");
      hideTip(zone);
    });
    input.addEventListener("mouseenter", function () {
      raiseThumb(zone, input);
      onSync(input);
      showTip(zone);
    });
    input.addEventListener("mouseleave", function () {
      hideTip(zone);
    });
    input.addEventListener("focus", function () {
      raiseThumb(zone, input);
      onSync(input);
      showTip(zone);
    });
    input.addEventListener("blur", function () {
      if (zone) zone.classList.remove("is-dragging");
      hideTip(zone);
    });
  }

  function bindInput(input) {
    if (!input || input.getAttribute("data-wa-slider-bound") === "1") return;
    var zone = input.closest("[data-wa-slider], [data-wa-slider-range], .wa-slider") || input.parentElement;
    if (isRangeZone(zone)) return;

    input.setAttribute("data-wa-slider-bound", "1");
    if (zone && !zone.classList.contains("wa-slider")) {
      zone.classList.add("wa-slider");
    }
    sync(input);
    bindInputEvents(input, zone, function () {
      sync(input);
    });
  }

  function bindRangeZone(zone) {
    if (!zone || zone.getAttribute("data-wa-slider-range-bound") === "1") return;
    zone.setAttribute("data-wa-slider-range-bound", "1");
    if (!zone.classList.contains("wa-slider")) zone.classList.add("wa-slider");
    if (!zone.classList.contains("wa-slider--range")) zone.classList.add("wa-slider--range");

    var minInput = zone.querySelector(".wa-slider__input--min, input[type='range']:first-of-type");
    var maxInput = zone.querySelector(".wa-slider__input--max, input[type='range']:last-of-type");
    if (!minInput || !maxInput) return;

    minInput.classList.add("wa-slider__input", "wa-slider__input--min");
    maxInput.classList.add("wa-slider__input", "wa-slider__input--max");
    minInput.setAttribute("data-wa-slider-bound", "1");
    maxInput.setAttribute("data-wa-slider-bound", "1");

    syncRange(zone, maxInput);

    function onSync(active) {
      syncRange(zone, active);
    }

    bindInputEvents(minInput, zone, onSync);
    bindInputEvents(maxInput, zone, onSync);
  }

  function bindZone(zone) {
    if (!zone) return;
    if (isRangeZone(zone)) {
      bindRangeZone(zone);
      return;
    }
    var input = zone.querySelector(".wa-slider__input, input[type='range']");
    bindInput(input);
  }

  function bind(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll("[data-wa-slider-range], .wa-slider--range").forEach(bindRangeZone);
    scope.querySelectorAll("[data-wa-slider]").forEach(function (zone) {
      if (isRangeZone(zone)) return;
      bindZone(zone);
    });
    scope.querySelectorAll("input.wa-slider__input[type='range']").forEach(bindInput);
  }

  window.WA_SLIDER = { bind: bind, sync: sync };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bind();
    });
  } else {
    bind();
  }
})();
