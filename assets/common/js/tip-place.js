/**
 * Tip / Tooltip 贴边自动摆放（轻量）
 * - .wa-tip[data-tip]：优先上方，不够则下方；水平按可用空间选左/中/右箭头
 * - .wa-tooltip：同上（改 --below / --arrow-*）
 * - data-wa-tip-static：锁定手写 class，不自动改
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

  function approxTipWidth(el) {
    var text = el.getAttribute("data-tip") || "";
    return Math.min(Math.max(text.length * 13 + 28, 96), Math.max(120, window.innerWidth - EDGE * 2));
  }

  function measureTooltipBubble(el) {
    var bubble = el.querySelector(".wa-tooltip__bubble");
    if (!bubble) return { w: 160, h: EST_H };
    var rect = bubble.getBoundingClientRect();
    if (rect.width > 1 && rect.height > 1) {
      return { w: rect.width, h: rect.height };
    }
    var text = (bubble.textContent || "").replace(/\s+/g, " ").trim();
    return { w: Math.min(Math.max(text.length * 13 + 40, 120), window.innerWidth - EDGE * 2), h: EST_H };
  }

  function pickVertical(host, h) {
    var need = h + GAP + EDGE;
    var above = host.top;
    var below = window.innerHeight - host.bottom;
    if (above >= need) return "above";
    if (below >= need) return "below";
    return above >= below ? "above" : "below";
  }

  function pickArrow(host, w) {
    var cx = host.left + host.width / 2;
    var roomL = cx - EDGE;
    var roomR = window.innerWidth - EDGE - cx;
    var half = w / 2;
    if (half <= roomL && half <= roomR) return "center";
    /* 左侧空间更紧 → 箭头靠左，气泡向右伸 */
    if (roomR >= roomL) return "left";
    return "right";
  }

  function clearTipPlace(el) {
    el.classList.remove("wa-tip--above", "wa-tip--below", "wa-tip--arrow-left", "wa-tip--arrow-right");
  }

  function clearTooltipPlace(el) {
    el.classList.remove("wa-tooltip--below", "wa-tooltip--arrow-left", "wa-tooltip--arrow-right");
  }

  function placeTip(el) {
    if (!el || el.hasAttribute("data-wa-tip-static")) return;
    if (el.classList.contains("wa-tip--left") || el.classList.contains("wa-tip--right")) return;

    var host = el.getBoundingClientRect();
    var w = approxTipWidth(el);
    var vert = pickVertical(host, EST_H);
    var arrow = pickArrow(host, w);

    clearTipPlace(el);
    el.classList.add(vert === "above" ? "wa-tip--above" : "wa-tip--below");
    if (arrow === "left") el.classList.add("wa-tip--arrow-left");
    if (arrow === "right") el.classList.add("wa-tip--arrow-right");
  }

  function placeTooltip(el) {
    if (!el || el.hasAttribute("data-wa-tip-static")) return;

    var host = el.getBoundingClientRect();
    var size = measureTooltipBubble(el);
    var vert = pickVertical(host, size.h);
    var arrow = pickArrow(host, size.w);

    clearTooltipPlace(el);
    if (vert === "below") el.classList.add("wa-tooltip--below");
    if (arrow === "left") el.classList.add("wa-tooltip--arrow-left");
    if (arrow === "right") el.classList.add("wa-tooltip--arrow-right");
  }

  function place(el) {
    if (!el || !el.classList) return;
    if (el.classList.contains("wa-tooltip")) placeTooltip(el);
    else if (el.classList.contains("wa-tip") && el.hasAttribute("data-tip")) placeTip(el);
  }

  function onEnter(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var el = t.closest(".wa-tip[data-tip], .wa-tooltip");
    if (!el) return;
    if (ev.type === "mouseover") {
      var from = ev.relatedTarget;
      if (from && el.contains(from)) return;
    }
    place(el);
  }

  var bound = false;

  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener("mouseover", onEnter, true);
    document.addEventListener("focusin", onEnter, true);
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
