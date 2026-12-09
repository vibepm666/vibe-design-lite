/**
 * 自定义下拉：增强 select[data-wa-combo]
 * 列表挂 body + fixed，避免卡片 overflow 裁切。
 * 默认选中后可清除；data-wa-combo-clear="0" 关闭。
 * 输入筛选：选项≥6 默认开；data-wa-combo-filter="1" 强制开 / "0" 强制关。
 * 搜索框嵌在原选择框内（展开时），无匹配显示「暂无数据」。
 *
 *   WA_COMBO.bind()
 *   WA_COMBO.closeAll()
 */
(function () {
  "use strict";

  var openComboApi = null;
  var comboPlaceRaf = 0;
  var FILTER_AUTO_MIN = 6;
  var uid = 0;

  function scheduleComboPlace(fn) {
    if (comboPlaceRaf) return;
    comboPlaceRaf = window.requestAnimationFrame(function () {
      comboPlaceRaf = 0;
      fn();
    });
  }

  function findClearIndex(select) {
    var i;
    var disabledEmpty = -1;
    for (i = 0; i < select.options.length; i += 1) {
      if (select.options[i].value) continue;
      if (!select.options[i].disabled) return i;
      if (disabledEmpty < 0) disabledEmpty = i;
    }
    return disabledEmpty;
  }

  function isClearable(select) {
    /* 默认开启；仅 data-wa-combo-clear="0" 关闭 */
    return select.getAttribute("data-wa-combo-clear") !== "0";
  }

  function valueOptionCount(select) {
    var n = 0;
    var i;
    for (i = 0; i < select.options.length; i += 1) {
      if (select.options[i].value) n += 1;
    }
    return n;
  }

  function isFilterable(select) {
    var flag = select.getAttribute("data-wa-combo-filter");
    if (flag === "0") return false;
    if (flag === "1" || flag === "") return true;
    return valueOptionCount(select) >= FILTER_AUTO_MIN;
  }

  function enhanceCombo(select) {
    if (!select || select.dataset.waComboReady === "1") return;
    select.dataset.waComboReady = "1";

    var field = select.closest(".wa-field") || select.parentNode;
    var combo = document.createElement("div");
    combo.className = "wa-combo";

    var control = document.createElement("div");
    control.className = "wa-combo__control";

    var filterable = isFilterable(select);
    /* 可筛选时用 div，以便在原选择框内嵌搜索 input */
    var trigger = document.createElement(filterable ? "div" : "button");
    if (!filterable) trigger.type = "button";
    trigger.className = "wa-combo__trigger";
    trigger.setAttribute("role", "combobox");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    if (filterable) trigger.setAttribute("tabindex", "0");
    var selectId = select.id;
    if (selectId) {
      trigger.id = selectId;
      select.setAttribute("data-wa-combo-for", selectId);
      select.removeAttribute("id");
    }
    if (select.getAttribute("aria-labelledby")) {
      trigger.setAttribute("aria-labelledby", select.getAttribute("aria-labelledby"));
    }
    if (select.getAttribute("aria-label")) {
      trigger.setAttribute("aria-label", select.getAttribute("aria-label"));
    }

    var valueEl = document.createElement("span");
    valueEl.className = "wa-combo__value";
    trigger.appendChild(valueEl);

    var filterInput = null;
    var emptyEl = null;
    var active = -1;
    if (filterable) {
      filterInput = document.createElement("input");
      filterInput.type = "text";
      filterInput.className = "wa-combo__search";
      filterInput.setAttribute("placeholder", "");
      filterInput.setAttribute("autocomplete", "off");
      filterInput.setAttribute("aria-label", "筛选选项");
      filterInput.setAttribute("spellcheck", "false");
      filterInput.hidden = true;
      trigger.appendChild(filterInput);
    }

    var trail = document.createElement("span");
    trail.className = "wa-combo__trail";

    var clearBtn = null;
    var clearable = isClearable(select);
    if (clearable) {
      clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "wa-combo__clear";
      clearBtn.setAttribute("aria-label", "清空");
      clearBtn.setAttribute("aria-hidden", "true");
      clearBtn.innerHTML = '<i class="fa-regular fa-circle-xmark" aria-hidden="true"></i>';
      trail.appendChild(clearBtn);
    }

    var chevron = document.createElement("i");
    chevron.className = "fa-solid fa-chevron-down wa-combo__chevron";
    chevron.setAttribute("aria-hidden", "true");
    trail.appendChild(chevron);

    var panel = document.createElement("div");
    panel.className = "wa-combo__panel";
    panel.hidden = true;

    if (filterable) {
      emptyEl = document.createElement("div");
      emptyEl.className = "wa-combo__empty";
      emptyEl.innerHTML =
        '<i class="fa-solid fa-inbox wa-combo__empty-icon" aria-hidden="true"></i>' +
        '<span class="wa-combo__empty-text">暂无数据</span>';
      emptyEl.hidden = true;
      emptyEl.setAttribute("role", "status");
      panel.appendChild(emptyEl);
    }

    var list = document.createElement("ul");
    list.className = "wa-combo__list";
    list.setAttribute("role", "listbox");
    if (selectId) {
      list.id = selectId + "-list";
      trigger.setAttribute("aria-controls", list.id);
    }
    panel.appendChild(list);

    function placeholderText() {
      var i;
      for (i = 0; i < select.options.length; i += 1) {
        if (!select.options[i].value) {
          return select.options[i].textContent || "请选择";
        }
      }
      return select.getAttribute("data-placeholder") || "请选择";
    }

    function syncClear() {
      if (!clearBtn) return;
      var show = !!select.value;
      clearBtn.classList.toggle("is-visible", show);
      clearBtn.setAttribute("aria-hidden", show ? "false" : "true");
    }

    function syncLabel() {
      var isEmpty = !select.value;
      var opt = isEmpty ? null : select.options[select.selectedIndex];
      valueEl.textContent = isEmpty ? placeholderText() : (opt && opt.textContent) || placeholderText();
      valueEl.classList.toggle("is-placeholder", isEmpty);
      Array.prototype.forEach.call(list.querySelectorAll(".wa-combo__option"), function (btn) {
        btn.setAttribute("aria-selected", btn.getAttribute("data-value") === select.value ? "true" : "false");
      });
      syncClear();
    }

    function syncFilterChrome() {
      if (!filterable || !filterInput) return;
      var typing = !!String(filterInput.value || "").trim();
      trigger.classList.toggle("is-filtering", typing);
      /* 未输入时保留原 value 文案作提示，避免换成 placeholder 导致字号跳动 */
      valueEl.hidden = false;
      valueEl.classList.toggle("is-ghost", !panel.hidden && !typing);
    }

    function applyFilter() {
      if (!filterable) return;
      var q = String((filterInput && filterInput.value) || "")
        .trim()
        .toLowerCase();
      var visible = 0;
      Array.prototype.forEach.call(list.children, function (li) {
        if (li.tagName !== "LI") return;
        var btn = li.querySelector(".wa-combo__option");
        var text = ((btn && btn.textContent) || "").toLowerCase();
        var show = !q || text.indexOf(q) >= 0;
        li.hidden = !show;
        if (show) visible += 1;
      });
      if (emptyEl) emptyEl.hidden = visible > 0;
      list.hidden = visible === 0;
      syncFilterChrome();
      resyncHighlight();
    }

    function currentVisible() {
      return Array.prototype.filter.call(list.querySelectorAll(".wa-combo__option"), function (btn) {
        return !btn.parentNode.hidden;
      });
    }

    function setHighlight(i) {
      var btns = currentVisible();
      Array.prototype.forEach.call(btns, function (b) { b.classList.remove("is-highlight"); });
      if (i >= 0 && i < btns.length) {
        active = i;
        var btn = btns[i];
        btn.classList.add("is-highlight");
        if (filterInput) {
          if (btn.id) filterInput.setAttribute("aria-activedescendant", btn.id);
          else filterInput.removeAttribute("aria-activedescendant");
        }
        if (btn.id) trigger.setAttribute("aria-activedescendant", btn.id);
        else trigger.removeAttribute("aria-activedescendant");
        if (btn.scrollIntoView) btn.scrollIntoView({ block: "nearest" });
      } else {
        active = -1;
        if (filterInput) filterInput.removeAttribute("aria-activedescendant");
        trigger.removeAttribute("aria-activedescendant");
      }
    }

    function clearHighlight() { setHighlight(-1); }

    function moveHighlight(delta) {
      var btns = currentVisible();
      if (!btns.length) return;
      var next = active < 0
        ? (delta > 0 ? 0 : btns.length - 1)
        : (active + delta + btns.length) % btns.length;
      setHighlight(next);
    }

    function pickHighlighted() {
      var btns = currentVisible();
      if (active >= 0 && active < btns.length) btns[active].click();
    }

    function resyncHighlight() {
      if (panel.hidden) { clearHighlight(); return; }
      var btns = currentVisible();
      if (!btns.length) { clearHighlight(); return; }
      var idx = -1;
      for (var i = 0; i < btns.length; i += 1) {
        if (btns[i].getAttribute("aria-selected") === "true") { idx = i; break; }
      }
      setHighlight(idx >= 0 ? idx : 0);
    }

    function resetFilter() {
      if (!filterable || !filterInput) return;
      filterInput.value = "";
      applyFilter();
    }

    Array.prototype.forEach.call(select.options, function (opt) {
      if (!opt.value) return;
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wa-combo__option";
      btn.setAttribute("role", "option");
      btn.setAttribute("data-value", opt.value);
      btn.id = selectId ? selectId + "-opt-" + list.children.length : "wa-combo-opt-" + (++uid);
      btn.textContent = opt.textContent;
      btn.addEventListener("click", function () {
        select.value = opt.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        syncLabel();
        setOpen(false);
        trigger.focus();
      });
      li.appendChild(btn);
      list.appendChild(li);
    });

    function placeList() {
      var anchor = field || trigger;
      var r = anchor.getBoundingClientRect();
      var gap = 4;
      var maxH = 220;
      var spaceBelow = window.innerHeight - r.bottom - gap;
      var spaceAbove = r.top - gap;
      var openUp = spaceBelow < 120 && spaceAbove > spaceBelow;
      panel.style.left = Math.round(r.left) + "px";
      panel.style.width = Math.round(r.width) + "px";
      if (openUp) {
        panel.style.top = "auto";
        panel.style.bottom = Math.round(window.innerHeight - r.top + gap) + "px";
        panel.style.maxHeight = Math.min(maxH, Math.max(120, spaceAbove)) + "px";
      } else {
        panel.style.bottom = "auto";
        panel.style.top = Math.round(r.bottom + gap) + "px";
        panel.style.maxHeight = Math.min(maxH, Math.max(120, spaceBelow)) + "px";
      }
      if (window.WA_OVERLAY_SCROLLBAR && typeof WA_OVERLAY_SCROLLBAR.refresh === "function") {
        WA_OVERLAY_SCROLLBAR.refresh(list);
      }
    }

    function setOpen(open, focusOnOpen) {
      if (open) {
        if (openComboApi && openComboApi !== api) openComboApi.setOpen(false);
        if (window.WA_DROPDOWN && typeof window.WA_DROPDOWN.closeAll === "function") {
          window.WA_DROPDOWN.closeAll();
        }
        if (window.WA_MULTI && typeof window.WA_MULTI.closeAll === "function") {
          window.WA_MULTI.closeAll();
        }
        if (window.WA_CASCADER && typeof window.WA_CASCADER.closeAll === "function") {
          window.WA_CASCADER.closeAll();
        }
        openComboApi = api;
        resetFilter();
      } else if (openComboApi === api) {
        openComboApi = null;
        resetFilter();
        clearHighlight();
      }
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
      panel.hidden = !open;
      if (field && field.classList) field.classList.toggle("is-open", open);
      if (filterInput) {
        /* 展开时叠透明输入框，底下仍显示原提示/选中文案，字号不变 */
        filterInput.placeholder = "";
        filterInput.hidden = !open;
        valueEl.hidden = false;
        trigger.classList.toggle("is-searching", !!open);
        if (!open) trigger.classList.remove("is-filtering");
        valueEl.classList.toggle("is-ghost", !!open);
        syncFilterChrome();
      }
      if (open) {
        placeList();
        if (filterInput) {
          window.requestAnimationFrame(function () {
            try {
              filterInput.focus();
            } catch (e) {}
          });
        }
        if (focusOnOpen !== false) resyncHighlight();
        else clearHighlight();
      }
    }

    var api = {
      setOpen: setOpen,
      place: placeList,
      isOpen: function () {
        return !panel.hidden;
      },
      trigger: trigger,
      contains: function (node) {
        return combo.contains(node) || panel.contains(node);
      },
    };

    function toggleOpen(ev) {
      if (ev.target.closest && ev.target.closest(".wa-combo__clear")) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (filterable && !panel.hidden && ev.target === filterInput) return;
      setOpen(panel.hidden, false);
    }

    trigger.addEventListener("click", toggleOpen);
    trigger.addEventListener("keydown", function (ev) {
      if (ev.target === filterInput) return;
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        ev.preventDefault();
        if (panel.hidden) {
          setOpen(true);
          setHighlight(ev.key === "ArrowDown" ? 0 : currentVisible().length - 1);
        } else {
          moveHighlight(ev.key === "ArrowDown" ? 1 : -1);
        }
        return;
      }
      if (ev.key === "Enter" || ev.key === " ") {
        if (!panel.hidden && active >= 0) {
          ev.preventDefault();
          pickHighlighted();
          return;
        }
        ev.preventDefault();
        setOpen(panel.hidden);
      }
    });
    chevron.addEventListener("click", toggleOpen);
    panel.addEventListener("click", function (ev) {
      ev.stopPropagation();
    });
    if (filterInput) {
      filterInput.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (panel.hidden) setOpen(true);
      });
      filterInput.addEventListener("input", applyFilter);
      filterInput.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
          ev.preventDefault();
          if (panel.hidden) setOpen(true);
          else moveHighlight(ev.key === "ArrowDown" ? 1 : -1);
          return;
        }
        if (ev.key === "Enter") {
          if (!panel.hidden && active >= 0) {
            ev.preventDefault();
            pickHighlighted();
          }
          return;
        }
        if (ev.key === "Escape") {
          ev.stopPropagation();
          setOpen(false);
          trigger.focus();
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("mousedown", function (ev) {
        ev.preventDefault();
      });
      clearBtn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var emptyIdx = findClearIndex(select);
        if (emptyIdx >= 0) select.selectedIndex = emptyIdx;
        else select.value = "";
        select.dispatchEvent(new Event("change", { bubbles: true }));
        syncLabel();
        setOpen(false);
        trigger.focus();
      });
    }

    select.classList.add("wa-combo__native");
    select.parentNode.insertBefore(combo, select);
    combo.appendChild(select);
    select.setAttribute("tabindex", "-1");
    select.setAttribute("aria-hidden", "true");
    control.appendChild(trigger);
    control.appendChild(trail);
    combo.appendChild(control);
    document.body.appendChild(panel);
    if (window.WA_OVERLAY_SCROLLBAR && typeof WA_OVERLAY_SCROLLBAR.bind === "function") {
      WA_OVERLAY_SCROLLBAR.bind(list, panel);
    }
    if (!select.value) {
      for (var pi = 0; pi < select.options.length; pi += 1) {
        if (!select.options[pi].value) {
          select.selectedIndex = pi;
          break;
        }
      }
    }
    syncLabel();
    select.addEventListener("change", syncLabel);
  }

  function closeAll() {
    if (openComboApi) openComboApi.setOpen(false);
  }

  /** 校验聚焦：label for 挂在 trigger 上，firstBad 仍是隐藏 select */
  function focusTarget(field) {
    if (!field) return null;
    if (field.tagName === "SELECT" && field.dataset.waComboReady === "1") {
      var cid = field.getAttribute("data-wa-combo-for");
      if (cid) {
        var byId = document.getElementById(cid);
        if (byId) return byId;
      }
      var combo = field.closest(".wa-combo");
      if (combo) {
        var tr = combo.querySelector(".wa-combo__trigger");
        if (tr) return tr;
      }
    }
    return field;
  }

  /** 按原 select id 或按钮 id 取隐藏 select（筛选脚本用） */
  function getNativeSelect(ref) {
    if (!ref) return null;
    var el = typeof ref === "string" ? document.getElementById(ref) : ref;
    if (!el) return null;
    if (el.tagName === "SELECT") return el;
    if (el.classList && el.classList.contains("wa-combo__trigger")) {
      var host = el.closest(".wa-combo");
      return host ? host.querySelector("select.wa-combo__native") : null;
    }
    return el.tagName === "SELECT" ? el : null;
  }

  function bind(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll("select[data-wa-combo]").forEach(enhanceCombo);
  }

  document.addEventListener("click", function () {
    closeAll();
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    if (!openComboApi || !openComboApi.isOpen()) return;
    var t = openComboApi.trigger;
    closeAll();
    if (t) {
      try {
        t.focus();
      } catch (e) {}
    }
  });
  window.addEventListener("resize", function () {
    scheduleComboPlace(function () {
      if (openComboApi && openComboApi.isOpen()) openComboApi.place();
    });
  });
  window.addEventListener(
    "scroll",
    function () {
      scheduleComboPlace(function () {
        if (openComboApi && openComboApi.isOpen()) openComboApi.place();
      });
    },
    true
  );

  window.WA_COMBO = {
    bind: bind,
    closeAll: closeAll,
    focusTarget: focusTarget,
    getNativeSelect: getNativeSelect,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bind();
    });
  } else {
    bind();
  }
})();
