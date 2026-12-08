/**
 * 多选下拉：select[multiple][data-wa-multi]
 * 触发区展示标签；data-wa-multi-max-tag 默认 4，超出显示 +N。
 * 输入筛选：选项≥6 默认开；data-wa-multi-filter="1" 强制开 / "0" 强制关。
 * 搜索框嵌在原选择框（标签后），无匹配显示「暂无数据」。
 *
 *   WA_MULTI.bind()
 *   WA_MULTI.closeAll()
 */
(function () {
  "use strict";

  var openApi = null;
  var FILTER_AUTO_MIN = 6;

  function placeholderOf(select) {
    return select.getAttribute("data-placeholder") || "请选择";
  }

  function maxTagOf(select) {
    var n = parseInt(select.getAttribute("data-wa-multi-max-tag") || "4", 10);
    return Number.isFinite(n) && n > 0 ? n : 2;
  }

  function selectedOptions(select) {
    return Array.prototype.filter.call(select.options, function (opt) {
      return opt.value && opt.selected;
    });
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
    var flag = select.getAttribute("data-wa-multi-filter");
    if (flag === "0") return false;
    if (flag === "1" || flag === "") return true;
    return valueOptionCount(select) >= FILTER_AUTO_MIN;
  }

  function enhance(select) {
    if (!select || select.dataset.waMultiReady === "1") return;
    select.dataset.waMultiReady = "1";

    var field = select.closest(".wa-field") || select.parentNode;
    field.classList.add("wa-field--multi");

    var wrap = document.createElement("div");
    wrap.className = "wa-multi";

    /* div：可内嵌搜索框（button 内不能放 input） */
    var trigger = document.createElement("div");
    trigger.className = "wa-multi__trigger";
    trigger.setAttribute("role", "combobox");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("tabindex", "0");
    if (select.id) {
      trigger.id = select.id;
      select.setAttribute("data-wa-multi-for", select.id);
      select.removeAttribute("id");
    }

    var tags = document.createElement("span");
    tags.className = "wa-multi__tags";
    trigger.appendChild(tags);

    var trail = document.createElement("span");
    trail.className = "wa-multi__trail";
    trail.innerHTML =
      '<button type="button" class="wa-multi__clear" aria-label="清空" aria-hidden="true" hidden><i class="fa-regular fa-circle-xmark" aria-hidden="true"></i></button>' +
      '<i class="fa-solid fa-chevron-down wa-multi__chevron" aria-hidden="true"></i>';
    var clearBtn = trail.querySelector(".wa-multi__clear");

    var panel = document.createElement("div");
    panel.className = "wa-multi__panel";
    panel.hidden = true;

    var filterable = isFilterable(select);
    var filterInput = null;
    var emptyEl = null;
    if (filterable) {
      filterInput = document.createElement("input");
      filterInput.type = "text";
      filterInput.className = "wa-multi__search";
      filterInput.setAttribute("autocomplete", "off");
      filterInput.setAttribute("aria-label", "筛选选项");
      filterInput.setAttribute("spellcheck", "false");

      emptyEl = document.createElement("div");
      emptyEl.className = "wa-multi__empty";
      emptyEl.innerHTML =
        '<i class="fa-solid fa-inbox wa-multi__empty-icon" aria-hidden="true"></i>' +
        '<span class="wa-multi__empty-text">暂无数据</span>';
      emptyEl.hidden = true;
      emptyEl.setAttribute("role", "status");
      panel.appendChild(emptyEl);
    }

    var list = document.createElement("ul");
    list.className = "wa-multi__list";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-multiselectable", "true");
    panel.appendChild(list);

    Array.prototype.forEach.call(select.options, function (opt) {
      if (!opt.value) return;
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wa-multi__option";
      btn.setAttribute("role", "option");
      btn.setAttribute("data-value", opt.value);
      btn.innerHTML =
        '<span class="wa-multi__check" aria-hidden="true"></span>' +
        '<span class="wa-multi__label"></span>';
      btn.querySelector(".wa-multi__label").textContent = opt.textContent;
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        opt.selected = !opt.selected;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        sync();
        if (filterInput) {
          try {
            filterInput.focus();
          } catch (e) {}
        }
      });
      li.appendChild(btn);
      list.appendChild(li);
    });

    function applyFilter() {
      if (!filterable) return;
      var q = String((filterInput && filterInput.value) || "")
        .trim()
        .toLowerCase();
      var visible = 0;
      Array.prototype.forEach.call(list.children, function (li) {
        if (li.tagName !== "LI") return;
        var label = li.querySelector(".wa-multi__label");
        var text = ((label && label.textContent) || "").toLowerCase();
        var show = !q || text.indexOf(q) >= 0;
        li.hidden = !show;
        if (show) visible += 1;
      });
      if (emptyEl) emptyEl.hidden = visible > 0;
      list.hidden = visible === 0;
    }

    function resetFilter() {
      if (!filterable || !filterInput) return;
      filterInput.value = "";
      applyFilter();
    }

    function syncSearchPlaceholder(hasPicked) {
      if (!filterInput) return;
      /* 有选中项时不占位「搜索」；无选中才用字段占位 */
      filterInput.placeholder = hasPicked ? "" : placeholderOf(select);
    }

    function sync() {
      var picked = selectedOptions(select);
      var maxTag = maxTagOf(select);
      tags.innerHTML = "";
      if (!picked.length) {
        if (!filterable) {
          var ph = document.createElement("span");
          ph.className = "wa-multi__placeholder";
          ph.textContent = placeholderOf(select);
          tags.appendChild(ph);
        }
      } else {
        var show = picked.slice(0, maxTag);
        show.forEach(function (opt) {
          var chip = document.createElement("span");
          chip.className = "wa-multi__tag";
          chip.innerHTML =
            '<span class="wa-multi__tag-text"></span>' +
            '<button type="button" class="wa-multi__tag-x" aria-label="移除"></button>';
          chip.querySelector(".wa-multi__tag-text").textContent = opt.textContent;
          chip.querySelector(".wa-multi__tag-x").innerHTML =
            '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
          chip.querySelector(".wa-multi__tag-x").addEventListener("click", function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            opt.selected = false;
            select.dispatchEvent(new Event("change", { bubbles: true }));
            sync();
          });
          tags.appendChild(chip);
        });
        if (picked.length > maxTag) {
          var more = document.createElement("span");
          more.className = "wa-multi__more";
          more.textContent = "+" + (picked.length - maxTag);
          tags.appendChild(more);
        }
      }
      if (filterInput) {
        tags.appendChild(filterInput);
        syncSearchPlaceholder(picked.length > 0);
      }
      Array.prototype.forEach.call(list.querySelectorAll(".wa-multi__option"), function (btn) {
        var on = Array.prototype.some.call(select.options, function (o) {
          return o.value === btn.getAttribute("data-value") && o.selected;
        });
        btn.setAttribute("aria-selected", on ? "true" : "false");
        btn.classList.toggle("is-selected", on);
      });
      var has = picked.length > 0;
      clearBtn.hidden = !has;
      clearBtn.setAttribute("aria-hidden", has ? "false" : "true");
    }

    function place() {
      var r = field.getBoundingClientRect();
      var gap = 4;
      var h = panel.offsetHeight || 280;
      var top = r.bottom + gap;
      if (top + h > window.innerHeight - 8) {
        var above = r.top - h - gap;
        if (above >= 8) top = above;
      }
      panel.style.top = Math.round(top) + "px";
      panel.style.left = Math.round(r.left) + "px";
      panel.style.width = Math.round(r.width) + "px";
      if (window.WA_OVERLAY_SCROLLBAR && typeof WA_OVERLAY_SCROLLBAR.refresh === "function") {
        WA_OVERLAY_SCROLLBAR.refresh(list);
      }
    }

    function setOpen(open) {
      if (open) {
        if (openApi && openApi !== api) openApi.setOpen(false);
        if (window.WA_COMBO && typeof WA_COMBO.closeAll === "function") WA_COMBO.closeAll();
        if (window.WA_CASCADER && typeof WA_CASCADER.closeAll === "function") WA_CASCADER.closeAll();
        if (window.WA_DROPDOWN && typeof WA_DROPDOWN.closeAll === "function") WA_DROPDOWN.closeAll();
        openApi = api;
      } else if (openApi === api) {
        openApi = null;
        resetFilter();
      }
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
      panel.hidden = !open;
      field.classList.toggle("is-open", open);
      if (open) {
        place();
        window.requestAnimationFrame(place);
        if (filterInput) {
          window.requestAnimationFrame(function () {
            try {
              filterInput.focus();
            } catch (e) {}
          });
        }
      }
    }

    var api = {
      setOpen: setOpen,
      place: place,
      isOpen: function () {
        return !panel.hidden;
      },
      contains: function (node) {
        return wrap.contains(node) || panel.contains(node);
      },
    };

    function openFromField(ev) {
      if (ev.target.closest && ev.target.closest(".wa-multi__tag-x, .wa-multi__clear")) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (panel.hidden) setOpen(true);
      else if (!filterable) setOpen(false);
      else if (filterInput) {
        try {
          filterInput.focus();
        } catch (e) {}
      }
    }

    trigger.addEventListener("click", openFromField);
    trigger.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        if (ev.target === filterInput) return;
        ev.preventDefault();
        setOpen(panel.hidden);
      }
    });
    clearBtn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      Array.prototype.forEach.call(select.options, function (opt) {
        opt.selected = false;
      });
      select.dispatchEvent(new Event("change", { bubbles: true }));
      sync();
      setOpen(false);
    });
    panel.addEventListener("click", function (ev) {
      ev.stopPropagation();
    });
    if (filterInput) {
      filterInput.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (panel.hidden) setOpen(true);
      });
      filterInput.addEventListener("focus", function () {
        if (panel.hidden) setOpen(true);
      });
      filterInput.addEventListener("input", function () {
        if (panel.hidden) setOpen(true);
        applyFilter();
      });
      filterInput.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") {
          ev.stopPropagation();
          setOpen(false);
          trigger.focus();
        } else if (ev.key === "Backspace" && !filterInput.value) {
          var picked = selectedOptions(select);
          if (picked.length) {
            picked[picked.length - 1].selected = false;
            select.dispatchEvent(new Event("change", { bubbles: true }));
            sync();
          }
        }
      });
    }

    select.classList.add("wa-multi__native");
    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);
    select.setAttribute("tabindex", "-1");
    select.setAttribute("aria-hidden", "true");
    wrap.appendChild(trigger);
    wrap.appendChild(trail);
    document.body.appendChild(panel);
    if (window.WA_OVERLAY_SCROLLBAR && typeof WA_OVERLAY_SCROLLBAR.bind === "function") {
      WA_OVERLAY_SCROLLBAR.bind(list, panel);
    }
    sync();
    select.addEventListener("change", sync);

    var form = select.closest("form");
    if (form) {
      form.addEventListener("reset", function () {
        window.setTimeout(function () {
          resetFilter();
          sync();
        }, 0);
      });
    }
  }

  function closeAll() {
    if (openApi) openApi.setOpen(false);
  }

  function bind(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll("select[multiple][data-wa-multi]").forEach(enhance);
  }

  document.addEventListener("click", closeAll);
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closeAll();
  });
  window.addEventListener("resize", function () {
    if (openApi && openApi.isOpen()) openApi.place();
  });
  window.addEventListener(
    "scroll",
    function () {
      if (openApi && openApi.isOpen()) openApi.place();
    },
    true
  );

  window.WA_MULTI = { bind: bind, closeAll: closeAll };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bind();
    });
  } else {
    bind();
  }
})();
