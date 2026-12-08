/**
 * 浮层滚动条组件
 * 隐藏原生条，在 host 上叠极细自定义滑块；悬停显示、略加粗；不占内容宽。
 *
 *   WA_OVERLAY_SCROLLBAR.bind(scrollEl, hostEl?, { axis?: "x"|"y" }) → unbind()
 *   WA_OVERLAY_SCROLLBAR.bindPanels(root?)
 *
 * 重要：滑块不得随内容一起滚。host === scrollEl 时轨道改用 position:fixed 贴可视区，
 * 并挂到 document.body（避免祖先 backdrop-filter/transform 把 fixed 收成错误包含块）；
 * 有独立 host（如级联 panel）时用 absolute 叠在 host 上。
 *
 * 默认面板：.wa-combo__list / .wa-multi__list / .wa-suggest-list / .wa-cascader__col /
 *           .wa-modal__body / .wa-app__rail-scroll / [data-wa-overlay-scroll]
 */
(function () {
  "use strict";

  var cleanups = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  var syncFns = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  /** 与级联列一致：贴滚动盒右缘内侧 */
  var EDGE_INSET = 5;

  var PANEL_SELECTOR = [
    ".wa-combo__list",
    ".wa-multi__list",
    ".wa-suggest-list",
    ".wa-cascader__col",
    ".wa-modal__body",
    ".wa-app__rail-scroll",
    "[data-wa-overlay-scroll]",
  ].join(",");

  /**
   * @param {HTMLElement | null} scrollEl
   * @param {HTMLElement | null} [hostEl]
   * @param {{ axis?: "x" | "y" }} [options]
   * @returns {() => void}
   */
  function bind(scrollEl, hostEl, options) {
    if (!scrollEl) return function () {};
    options = options || {};
    var host = hostEl || scrollEl;
    var axis = options.axis === "x" ? "x" : "y";
    var isX = axis === "x";
    /* 滑块若是滚动盒的子节点且用 absolute，会跟内容一起滚 → 拖动像反了 */
    var pinToViewport = host === scrollEl;

    if (cleanups && cleanups.has(scrollEl)) {
      try {
        cleanups.get(scrollEl)();
      } catch (e) {}
    }

    scrollEl.classList.add("wa-overlay-scroll");
    host.classList.add("wa-overlay-scroll-host");

    var sb = document.createElement("div");
    sb.className = isX ? "wa-sb wa-sb--x" : "wa-sb";
    if (pinToViewport) sb.classList.add("wa-sb--fixed");
    sb.setAttribute("aria-hidden", "true");
    var thumb = document.createElement("div");
    thumb.className = "wa-sb__thumb";
    sb.appendChild(thumb);
    /* pin 到视口时挂 body，躲开 kit 卡等 backdrop-filter 祖先对 fixed 的干扰 */
    if (pinToViewport) document.body.appendChild(sb);
    else host.appendChild(sb);

    var hideTimer = 0;
    var dragging = false;
    var hovering = false;
    var dragStart = 0;
    var dragStartScroll = 0;
    var dragMaxPos = 1;
    var dragScrollRange = 1;
    var syncing = false;
    var activePointerId = null;

    function layoutTrack() {
      var sr = scrollEl.getBoundingClientRect();

      if (pinToViewport) {
        if (isX) {
          sb.style.position = "fixed";
          sb.style.left = Math.round(sr.left + 6) + "px";
          sb.style.width = Math.max(0, Math.round(sr.width - 12)) + "px";
          sb.style.right = "auto";
          sb.style.top = "auto";
          sb.style.bottom = Math.max(0, Math.round(window.innerHeight - sr.bottom + 2)) + "px";
          sb.style.height = "";
          return;
        }
        /* 用 right 锚定右缘：加粗向左扩展；clientWidth 避免 innerWidth 偏差 */
        var viewW = document.documentElement.clientWidth || window.innerWidth;
        sb.style.position = "fixed";
        sb.style.top = Math.round(sr.top + 4) + "px";
        sb.style.height = Math.max(0, Math.round(sr.height - 8)) + "px";
        sb.style.bottom = "auto";
        sb.style.left = "auto";
        sb.style.right = Math.max(0, Math.round(viewW - sr.right + EDGE_INSET)) + "px";
        sb.style.width = "";
        return;
      }

      if (isX) {
        var hrX = host.getBoundingClientRect();
        sb.style.position = "absolute";
        sb.style.left = Math.max(0, sr.left - hrX.left + 6) + "px";
        sb.style.right = Math.max(0, hrX.right - sr.right + 6) + "px";
        sb.style.width = "auto";
        sb.style.bottom = Math.max(2, hrX.bottom - sr.bottom + 2) + "px";
        sb.style.top = "auto";
        sb.style.height = "";
        return;
      }

      var hr = host.getBoundingClientRect();
      sb.style.position = "absolute";
      sb.style.top = Math.max(0, sr.top - hr.top + 4) + "px";
      sb.style.bottom = Math.max(0, hr.bottom - sr.bottom + 4) + "px";
      sb.style.height = "auto";
      /* 级联列：right 锚定列右缘内侧，加粗同样向左 */
      sb.style.left = "auto";
      sb.style.right = Math.max(0, Math.round(hr.right - sr.right + EDGE_INSET)) + "px";
      sb.style.width = "";
    }

    function metrics() {
      if (isX) {
        var cw = scrollEl.clientWidth;
        var sw = scrollEl.scrollWidth;
        var sl = scrollEl.scrollLeft;
        var trackX = sb.clientWidth;
        var neededX = sw > cw + 1;
        var ratioX = neededX ? cw / sw : 1;
        var thumbSizeX = Math.max(24, Math.round(trackX * ratioX));
        var maxPosX = Math.max(0, trackX - thumbSizeX);
        var posX = neededX && sw > cw ? Math.round((sl / (sw - cw)) * maxPosX) : 0;
        return {
          client: cw,
          scroll: sw,
          offset: sl,
          thumbSize: thumbSizeX,
          pos: posX,
          maxPos: maxPosX,
          needed: neededX,
        };
      }
      var ch = scrollEl.clientHeight;
      var sh = scrollEl.scrollHeight;
      var st = scrollEl.scrollTop;
      var track = sb.clientHeight;
      var needed = sh > ch + 1;
      var ratio = needed ? ch / sh : 1;
      var thumbSize = Math.max(24, Math.round(track * ratio));
      var maxPos = Math.max(0, track - thumbSize);
      var pos = needed && sh > ch ? Math.round((st / (sh - ch)) * maxPos) : 0;
      return {
        client: ch,
        scroll: sh,
        offset: st,
        thumbSize: thumbSize,
        pos: pos,
        maxPos: maxPos,
        needed: needed,
      };
    }

    function applyThumb(m) {
      sb.classList.toggle("is-needed", !!m.needed);
      if (!m.needed) return;
      if (isX) {
        thumb.style.width = m.thumbSize + "px";
        thumb.style.height = "";
        thumb.style.transform = "translate3d(" + Math.round(m.pos) + "px,0,0)";
      } else {
        thumb.style.height = Math.round(m.thumbSize) + "px";
        thumb.style.width = "";
        thumb.style.transform = "translate3d(0," + Math.round(m.pos) + "px,0)";
      }
    }

    function sync() {
      if (syncing) return;
      syncing = true;
      try {
        layoutTrack();
        applyThumb(metrics());
      } finally {
        syncing = false;
      }
    }

    function show() {
      window.clearTimeout(hideTimer);
      scrollEl.classList.add("is-sb-visible");
      sb.classList.add("is-visible");
      sync();
    }

    function scheduleHide() {
      /* 悬停在当前区时保持显示；滚到顶/底停住也不藏 */
      if (dragging || hovering) return;
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(function () {
        if (dragging || hovering) return;
        scrollEl.classList.remove("is-sb-visible");
        sb.classList.remove("is-visible");
      }, 600);
    }

    function onScroll() {
      /* 内容滚动时必须重贴 fixed 轨道，否则视觉上会「往上跑」 */
      layoutTrack();
      applyThumb(metrics());
      if (dragging) return;
      show();
      scheduleHide();
    }

    function onPointerEnter() {
      hovering = true;
      show();
    }

    function onPointerMove(e) {
      if (!dragging) return;
      if (activePointerId != null && e.pointerId !== activePointerId) return;
      var delta = (isX ? e.clientX : e.clientY) - dragStart;
      var posRange = Math.max(1, dragMaxPos);
      /* 鼠标下移 → scrollTop 增大 → 拇指下移（与原生一致） */
      var next = dragStartScroll + (delta / posRange) * dragScrollRange;
      if (isX) scrollEl.scrollLeft = next;
      else scrollEl.scrollTop = next;
      layoutTrack();
      applyThumb(metrics());
    }

    function endDrag(e) {
      if (!dragging) return;
      if (e && activePointerId != null && e.pointerId !== activePointerId) return;
      dragging = false;
      activePointerId = null;
      sb.classList.remove("is-dragging");
      scrollEl.classList.remove("is-sb-dragging");
      document.removeEventListener("pointermove", onPointerMove, true);
      document.removeEventListener("pointerup", endDrag, true);
      document.removeEventListener("pointercancel", endDrag, true);
      if (e) {
        try {
          thumb.releasePointerCapture(e.pointerId);
        } catch (err) {}
      }
      scheduleHide();
    }

    thumb.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      e.stopPropagation();
      layoutTrack();
      var m = metrics();
      if (!m.needed) return;
      dragging = true;
      activePointerId = e.pointerId;
      dragStart = isX ? e.clientX : e.clientY;
      dragStartScroll = isX ? scrollEl.scrollLeft : scrollEl.scrollTop;
      dragMaxPos = Math.max(1, m.maxPos);
      dragScrollRange = Math.max(1, m.scroll - m.client);
      sb.classList.add("is-dragging");
      scrollEl.classList.add("is-sb-dragging");
      show();
      document.addEventListener("pointermove", onPointerMove, true);
      document.addEventListener("pointerup", endDrag, true);
      document.addEventListener("pointercancel", endDrag, true);
      try {
        thumb.setPointerCapture(e.pointerId);
      } catch (err) {}
    });

    sb.addEventListener("pointerdown", function (e) {
      if (e.target === thumb || dragging) return;
      layoutTrack();
      var m = metrics();
      if (!m.needed) return;
      e.preventDefault();
      e.stopPropagation();
      var rect = sb.getBoundingClientRect();
      var pointer = isX ? e.clientX - rect.left : e.clientY - rect.top;
      var aligned = pointer - m.thumbSize / 2;
      var posRange = Math.max(1, m.maxPos);
      var scrollRange = Math.max(1, m.scroll - m.client);
      var next = (Math.max(0, Math.min(posRange, aligned)) / posRange) * scrollRange;
      if (isX) scrollEl.scrollLeft = next;
      else scrollEl.scrollTop = next;
      show();
    });

    /* 按滚动区独立显隐：不监听共享 host（级联多列会一起亮） */
    function inHoverZone(node) {
      return !!(node && (scrollEl.contains(node) || sb.contains(node) || node === scrollEl || node === sb));
    }

    function onPointerLeave(e) {
      if (inHoverZone(e.relatedTarget)) return;
      hovering = false;
      scheduleHide();
    }

    function onWinChange() {
      if (sb.classList.contains("is-visible") || dragging) sync();
    }

    scrollEl.addEventListener("scroll", onScroll, { passive: true });
    scrollEl.addEventListener("pointerenter", onPointerEnter);
    scrollEl.addEventListener("pointerleave", onPointerLeave);
    sb.addEventListener("pointerenter", onPointerEnter);
    sb.addEventListener("pointerleave", onPointerLeave);
    if (pinToViewport) {
      window.addEventListener("resize", onWinChange);
      window.addEventListener("scroll", onWinChange, true);
    }

    var ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(function () {
            sync();
          })
        : null;
    if (ro) {
      ro.observe(scrollEl);
      if (host !== scrollEl) ro.observe(host);
    }

    var mo =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(function (records) {
            if (dragging || syncing) return;
            var i;
            for (i = 0; i < records.length; i += 1) {
              var rec = records[i];
              if (rec.type !== "childList") continue;
              if (rec.target === sb || (rec.target && sb.contains(rec.target))) continue;
              if (Array.prototype.some.call(rec.addedNodes || [], function (n) {
                return n === sb || (n.nodeType === 1 && n.contains && n.contains(sb));
              })) {
                continue;
              }
              sync();
              return;
            }
          })
        : null;
    if (mo) mo.observe(scrollEl, { childList: true, subtree: true });
    sync();

    function unbind() {
      window.clearTimeout(hideTimer);
      endDrag(null);
      if (ro) ro.disconnect();
      if (mo) mo.disconnect();
      scrollEl.removeEventListener("scroll", onScroll);
      scrollEl.removeEventListener("pointerenter", onPointerEnter);
      scrollEl.removeEventListener("pointerleave", onPointerLeave);
      sb.removeEventListener("pointerenter", onPointerEnter);
      sb.removeEventListener("pointerleave", onPointerLeave);
      if (pinToViewport) {
        window.removeEventListener("resize", onWinChange);
        window.removeEventListener("scroll", onWinChange, true);
      }
      if (sb.parentNode) sb.parentNode.removeChild(sb);
      scrollEl.classList.remove(
        "wa-overlay-scroll",
        "is-sb-visible",
        "is-sb-dragging",
        "wa-overlay-scroll-host"
      );
      if (host !== scrollEl && !host.querySelector(".wa-sb")) {
        host.classList.remove("wa-overlay-scroll-host", "is-sb-visible", "is-sb-dragging");
      }
      if (cleanups) cleanups.delete(scrollEl);
      if (syncFns) syncFns.delete(scrollEl);
    }

    if (cleanups) cleanups.set(scrollEl, unbind);
    if (syncFns) syncFns.set(scrollEl, sync);
    return unbind;
  }

  function bindPanels(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var nodes = scope.querySelectorAll(PANEL_SELECTOR);
    Array.prototype.forEach.call(nodes, function (el) {
      var host = null;
      if (el.classList.contains("wa-cascader__col")) {
        host = el.closest(".wa-cascader__panel") || el.parentElement;
      } else if (el.classList.contains("wa-app__rail-scroll")) {
        host = el.closest(".wa-app__rail") || el.parentElement;
      }
      bind(el, host && host !== el ? host : null);
    });
  }

  function refresh(scrollEl) {
    if (!scrollEl || !syncFns) return;
    var fn = syncFns.get(scrollEl);
    if (typeof fn === "function") fn();
  }

  window.WA_OVERLAY_SCROLLBAR = {
    bind: bind,
    bindPanels: bindPanels,
    refresh: refresh,
    PANEL_SELECTOR: PANEL_SELECTOR,
  };

  function boot() {
    bindPanels();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
