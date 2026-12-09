/**
 * Tip / Tooltip 贴边自动摆放（轻量）
 * - .wa-tip[data-tip] / .wa-tip > .wa-tip__bubble：优先上方，不够则下方；水平按可用空间选左/中/右箭头
 * - .wa-tooltip：同上（改 --below / --arrow-*）
 * - data-wa-tip-static：演示用锁定手写 class；仅当会裁切时临时改箭头/翻面，离开后还原
 * - .wa-tip--left / .wa-tip--right：侧向提示不参与自动
 *
 *   WA_TIP_PLACE.place(el) / WA_TIP_PLACE.bind()
 */
(function () {
  "use strict";

  var GAP = 10;
  var EDGE = 8;
  var INSET = 28;
  var EST_H = 44;
  var RESTORE = "_waTipRestore";

  function clipBounds(el) {
    var node = el.closest(".wa-kit__card, .wa-modal__body, .wa-shell-form, .wa-form") || document.documentElement;
    var r = node.getBoundingClientRect();
    return {
      left: Math.max(EDGE, r.left + EDGE),
      right: Math.min(window.innerWidth - EDGE, r.right - EDGE),
      top: Math.max(EDGE, r.top + EDGE),
      bottom: Math.min(window.innerHeight - EDGE, r.bottom - EDGE),
    };
  }

  function approxTipWidth(el) {
    var text = el.getAttribute("data-tip") || "";
    var clip = clipBounds(el);
    var maxW = Math.max(96, clip.right - clip.left);
    return Math.min(Math.max(text.length * 13 + 28, 96), maxW);
  }

  /** 测量气泡尺寸：不改 opacity，避免悬停后先显后隐闪一下 */
  function measureBubble(el, selector) {
    var bubble = el.querySelector(selector);
    var clip = clipBounds(el);
    var maxW = Math.max(96, clip.right - clip.left);
    if (!bubble) {
      return { w: Math.min(160, maxW), h: EST_H };
    }
    var prevMax = bubble.style.maxWidth;
    bubble.style.maxWidth = maxW + "px";
    var rect = bubble.getBoundingClientRect();
    var size = {
      w: rect.width > 1 ? rect.width : Math.min(Math.max((bubble.textContent || "").trim().length * 13 + 40, 120), maxW),
      h: rect.height > 1 ? rect.height : EST_H,
    };
    bubble.style.maxWidth = prevMax;
    return size;
  }

  function measureTipBubble(el) {
    if (el.querySelector(".wa-tip__bubble")) return measureBubble(el, ".wa-tip__bubble");
    return { w: approxTipWidth(el), h: EST_H };
  }

  function measureTooltipBubble(el) {
    return measureBubble(el, ".wa-tooltip__bubble");
  }

  /** 无偏好：上方够用优先上方 */
  function pickVertical(host, h, clip) {
    var need = h + GAP + EDGE;
    var above = host.top - clip.top;
    var below = clip.bottom - host.bottom;
    if (above >= need) return "above";
    if (below >= need) return "below";
    return above >= below ? "above" : "below";
  }

  /** 有手写偏好：优先保留，仅当偏好侧放不下才翻面（避免上下闪） */
  function pickVerticalPrefer(host, h, clip, prefer) {
    var need = h + GAP + EDGE;
    var above = host.top - clip.top;
    var below = clip.bottom - host.bottom;
    if (prefer === "above") {
      if (above >= need) return "above";
      if (below >= need) return "below";
      return above >= below ? "above" : "below";
    }
    if (below >= need) return "below";
    if (above >= need) return "above";
    return below >= above ? "below" : "above";
  }

  function bubbleRange(host, w, arrow) {
    var cx = host.left + host.width / 2;
    var left;
    var right;
    if (arrow === "left") {
      left = cx - INSET;
      right = left + w;
    } else if (arrow === "right") {
      right = cx + INSET;
      left = right - w;
    } else {
      left = cx - w / 2;
      right = cx + w / 2;
    }
    return { left: left, right: right };
  }

  function overflowScore(host, w, arrow, clip) {
    var range = bubbleRange(host, w, arrow);
    return Math.max(0, clip.left - range.left) + Math.max(0, range.right - clip.right);
  }

  function pickArrow(host, w, clip) {
    var cx = host.left + host.width / 2;
    var roomL = cx - clip.left;
    var roomR = clip.right - cx;
    var half = w / 2;
    if (half <= roomL && half <= roomR) return "center";
    var best = "center";
    var bestScore = overflowScore(host, w, "center", clip);
    ["left", "right"].forEach(function (arrow) {
      var score = overflowScore(host, w, arrow, clip);
      if (score < bestScore) {
        bestScore = score;
        best = arrow;
      }
    });
    return best;
  }

  function wouldOverflow(host, w, arrow, clip) {
    return overflowScore(host, w, arrow, clip) > 1;
  }

  function currentArrow(el, kind) {
    if (kind === "tooltip") {
      if (el.classList.contains("wa-tooltip--arrow-left")) return "left";
      if (el.classList.contains("wa-tooltip--arrow-right")) return "right";
      return "center";
    }
    if (el.classList.contains("wa-tip--arrow-left")) return "left";
    if (el.classList.contains("wa-tip--arrow-right")) return "right";
    return "center";
  }

  function clearTipPlace(el) {
    el.classList.remove("wa-tip--above", "wa-tip--below", "wa-tip--arrow-left", "wa-tip--arrow-right");
  }

  function clearTooltipPlace(el) {
    el.classList.remove("wa-tooltip--below", "wa-tooltip--arrow-left", "wa-tooltip--arrow-right");
  }

  function saveRestore(el) {
    if (!el[RESTORE]) {
      el[RESTORE] = el.className;
    }
  }

  function restore(el) {
    if (!el) return;
    clearShift(el);
    if (!el[RESTORE]) return;
    el.className = el[RESTORE];
    delete el[RESTORE];
  }

  function applyShift(el, host, w, arrow, clip) {
    var range = bubbleRange(host, w, arrow);
    var shift = 0;
    if (range.left < clip.left) shift += clip.left - range.left;
    if (range.right + shift > clip.right) shift -= range.right + shift - clip.right;
    el.style.setProperty("--wa-tip-shift-x", shift ? shift.toFixed(1) + "px" : "0px");
  }

  function clearShift(el) {
    if (el && el.style) el.style.removeProperty("--wa-tip-shift-x");
  }

  function applyTipArrow(el, vert, arrow, host, w, clip) {
    clearTipPlace(el);
    el.classList.add(vert === "above" ? "wa-tip--above" : "wa-tip--below");
    if (arrow === "left") el.classList.add("wa-tip--arrow-left");
    if (arrow === "right") el.classList.add("wa-tip--arrow-right");
    if (host && w && clip) applyShift(el, host, w, arrow, clip);
  }

  function applyTooltipArrow(el, vert, arrow, host, w, clip) {
    clearTooltipPlace(el);
    if (vert === "below") el.classList.add("wa-tooltip--below");
    if (arrow === "left") el.classList.add("wa-tooltip--arrow-left");
    if (arrow === "right") el.classList.add("wa-tooltip--arrow-right");
    if (host && w && clip) applyShift(el, host, w, arrow, clip);
  }

  function placeTip(el) {
    if (!el) return;
    if (el.classList.contains("wa-tip--left") || el.classList.contains("wa-tip--right")) return;

    var isStatic = el.hasAttribute("data-wa-tip-static");
    var host = el.getBoundingClientRect();
    var clip = clipBounds(el);
    var size = measureTipBubble(el);
    var preferAbove = el.classList.contains("wa-tip--above");
    var preferVert = preferAbove ? "above" : el.classList.contains("wa-tip--below") ? "below" : null;
    var vert = preferVert
      ? pickVerticalPrefer(host, size.h, clip, preferVert)
      : pickVertical(host, size.h, clip);
    var arrow = pickArrow(host, size.w, clip);

    if (isStatic) {
      var curArrow = currentArrow(el, "tip");
      var authoredVert = preferVert || "below";
      /*
       * static（橱窗/表单说明）：上下与箭头方向锁定手写 class，只做水平微调。
       * 避免贴顶时被自动翻到下方盖住输入框。
       */
      if (!el.classList.contains(authoredVert === "above" ? "wa-tip--above" : "wa-tip--below") ||
          (curArrow === "left" && !el.classList.contains("wa-tip--arrow-left")) ||
          (curArrow === "right" && !el.classList.contains("wa-tip--arrow-right")) ||
          (curArrow === "center" && (el.classList.contains("wa-tip--arrow-left") || el.classList.contains("wa-tip--arrow-right")))) {
        saveRestore(el);
        applyTipArrow(el, authoredVert, curArrow, host, size.w, clip);
      } else {
        applyShift(el, host, size.w, curArrow, clip);
      }
      return;
    }

    applyTipArrow(el, vert, arrow, host, size.w, clip);
  }

  function placeTooltip(el) {
    if (!el) return;

    var isStatic = el.hasAttribute("data-wa-tip-static");
    var host = el.getBoundingClientRect();
    var clip = clipBounds(el);
    var size = measureTooltipBubble(el);
    var preferBelow = el.classList.contains("wa-tooltip--below");
    var preferVert = preferBelow ? "below" : "above";
    var vert = pickVerticalPrefer(host, size.h, clip, preferVert);
    var arrow = pickArrow(host, size.w, clip);

    if (isStatic) {
      var curArrow = currentArrow(el, "tooltip");
      applyShift(el, host, size.w, curArrow, clip);
      return;
    }

    applyTooltipArrow(el, vert, arrow, host, size.w, clip);
  }

  function place(el) {
    if (!el || !el.classList) return;
    if (el.classList.contains("wa-tooltip")) {
      placeTooltip(el);
      return;
    }
    if (!el.classList.contains("wa-tip")) return;
    if (el.hasAttribute("data-tip") || el.querySelector(".wa-tip__bubble")) {
      placeTip(el);
    }
  }

  function findTipHost(t) {
    var el = t.closest(".wa-tip, .wa-tooltip");
    if (!el) return null;
    if (el.classList.contains("wa-tooltip")) return el;
    if (el.hasAttribute("data-tip") || el.querySelector(".wa-tip__bubble")) return el;
    return null;
  }

  function onEnter(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var el = findTipHost(t);
    if (!el) return;
    if (ev.type === "mouseover") {
      var from = ev.relatedTarget;
      if (from && el.contains(from)) return;
    }
    place(el);
  }

  function onLeave(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var el = t.closest(".wa-tip, .wa-tooltip");
    if (!el) return;
    if (ev.type === "mouseout") {
      var to = ev.relatedTarget;
      if (to && el.contains(to)) return;
    }
    if (el[RESTORE]) restore(el);
    else clearShift(el);
  }

  var bound = false;

  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener("mouseover", onEnter, true);
    document.addEventListener("focusin", onEnter, true);
    document.addEventListener("mouseout", onLeave, true);
    document.addEventListener("focusout", onLeave, true);
  }

  window.WA_TIP_PLACE = {
    place: place,
    bind: bind,
    inset: INSET,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }
})();
