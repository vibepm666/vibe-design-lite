/**
 * 自动完成 / 提及（橱窗级）
 * - [data-wa-autocomplete]：输入过滤建议，点选填入
 * - [data-wa-mention]：输入 @ 弹出人选，插入 @名称
 * 选项：data-wa-*-options JSON 数组，或 WA_AUTOCOMPLETE.setOptions / WA_MENTION.setOptions
 * 空态与单选/多选共用 .wa-combo__empty（fa-solid fa-inbox +「暂无数据」）
 */
(function () {
  "use strict";

  var openApi = null;

  function parseOptions(raw) {
    if (!raw) return [];
    try {
      var data = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      return data
        .map(function (item) {
          if (item == null) return "";
          if (typeof item === "string") return item;
          if (typeof item === "object" && item.label != null) return String(item.label);
          return String(item);
        })
        .filter(Boolean);
    } catch (err) {
      return [];
    }
  }

  function fieldBox(host) {
    return host.classList.contains("wa-field") ? host : host.querySelector(".wa-field") || host;
  }

  function placePanel(panel, list, anchor) {
    if (!panel || !anchor) return;
    var rect = anchor.getBoundingClientRect();
    var gap = 4;
    var maxH = 220;
    var spaceBelow = window.innerHeight - rect.bottom - gap;
    var spaceAbove = rect.top - gap;
    var openUp = spaceBelow < 120 && spaceAbove > spaceBelow;
    panel.style.width = Math.max(rect.width, 160) + "px";
    panel.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8)) + "px";
    if (openUp) {
      panel.style.top = "auto";
      panel.style.bottom = window.innerHeight - rect.top + gap + "px";
      panel.style.maxHeight = Math.min(maxH, Math.max(120, spaceAbove)) + "px";
    } else {
      panel.style.bottom = "auto";
      panel.style.top = rect.bottom + gap + "px";
      panel.style.maxHeight = Math.min(maxH, Math.max(120, spaceBelow)) + "px";
    }
    if (list && window.WA_OVERLAY_SCROLLBAR && typeof WA_OVERLAY_SCROLLBAR.refresh === "function") {
      WA_OVERLAY_SCROLLBAR.refresh(list);
    }
  }

  function closeOpen() {
    if (!openApi) return;
    openApi.close();
    openApi = null;
  }

  /** 面板结构对齐 combo：panel + .wa-combo__empty + list */
  function createDropdown() {
    var panel = document.createElement("div");
    panel.className = "wa-suggest-panel";
    panel.hidden = true;

    var emptyEl = document.createElement("div");
    emptyEl.className = "wa-combo__empty";
    emptyEl.innerHTML =
      '<i class="fa-solid fa-inbox wa-combo__empty-icon" aria-hidden="true"></i>' +
      '<span class="wa-combo__empty-text">暂无数据</span>';
    emptyEl.hidden = true;
    emptyEl.setAttribute("role", "status");
    panel.appendChild(emptyEl);

    var list = document.createElement("ul");
    list.className = "wa-suggest-list";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-hidden", "true");
    panel.appendChild(list);

    document.body.appendChild(panel);
    if (window.WA_OVERLAY_SCROLLBAR && typeof WA_OVERLAY_SCROLLBAR.bind === "function") {
      WA_OVERLAY_SCROLLBAR.bind(list, panel);
    }
    return { panel: panel, list: list, emptyEl: emptyEl };
  }

  function renderOptions(drop, items, activeIndex, onPick) {
    var list = drop.list;
    var emptyEl = drop.emptyEl;
    list.innerHTML = "";
    if (!items.length) {
      emptyEl.hidden = false;
      list.hidden = true;
      list.setAttribute("aria-hidden", "true");
      return;
    }
    emptyEl.hidden = true;
    list.hidden = false;
    list.setAttribute("aria-hidden", "false");
    items.forEach(function (label, i) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wa-combo__option";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", i === activeIndex ? "true" : "false");
      btn.textContent = label;
      btn.addEventListener("mousedown", function (e) {
        e.preventDefault();
        e.stopPropagation();
      });
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        onPick(label);
      });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  function enhanceAutocomplete(host) {
    if (!host || host.dataset.waAutocompleteReady === "1") return;
    host.dataset.waAutocompleteReady = "1";

    var field = fieldBox(host);
    var input =
      host.matches && host.matches("input")
        ? host
        : host.querySelector("input.wa-field__input, input[data-wa-field-input], input");
    if (!input) return;

    var options = parseOptions(
      host.getAttribute("data-wa-autocomplete-options") ||
        field.getAttribute("data-wa-autocomplete-options")
    );
    var drop = createDropdown();
    var active = -1;
    var filtered = [];
    var picking = false;

    function isOpen() {
      return !drop.panel.hidden;
    }

    function close() {
      drop.panel.hidden = true;
      drop.emptyEl.hidden = true;
      drop.list.hidden = true;
      drop.list.setAttribute("aria-hidden", "true");
      drop.list.innerHTML = "";
      active = -1;
      if (openApi && openApi.host === host) openApi = null;
    }

    function open() {
      if (!(openApi && openApi.host === host)) {
        closeOpen();
        openApi = {
          host: host,
          close: close,
          place: function () {
            placePanel(drop.panel, drop.list, field);
          },
        };
      }
      drop.panel.hidden = false;
      placePanel(drop.panel, drop.list, field);
    }

    function refresh() {
      if (picking) return;
      var q = String(input.value || "").trim().toLowerCase();
      filtered = !q
        ? options.slice()
        : options.filter(function (item) {
            return String(item).toLowerCase().indexOf(q) !== -1;
          });
      active = q && filtered.length ? 0 : -1;
      open();
      renderOptions(drop, filtered, active, pick);
      placePanel(drop.panel, drop.list, field);
    }

    function pick(label) {
      picking = true;
      input.value = label;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      close();
      picking = false;
      input.focus();
    }

    function move(delta) {
      if (!isOpen() || !filtered.length) return;
      active = active < 0
        ? (delta > 0 ? 0 : filtered.length - 1)
        : (active + delta + filtered.length) % filtered.length;
      renderOptions(drop, filtered, active, pick);
      var sel = drop.list.querySelector('.wa-combo__option[aria-selected="true"]');
      if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: "nearest" });
    }

    input.addEventListener("input", refresh);
    input.addEventListener("focus", refresh);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        if (!isOpen()) refresh();
        else move(1);
        e.preventDefault();
      } else if (e.key === "ArrowUp") {
        if (isOpen()) {
          move(-1);
          e.preventDefault();
        }
      } else if (e.key === "Enter" && isOpen() && active >= 0 && filtered[active]) {
        pick(filtered[active]);
        e.preventDefault();
      } else if (e.key === "Escape" && isOpen()) {
        close();
        e.preventDefault();
      }
    });

    host._waAutocomplete = {
      setOptions: function (items) {
        options = Array.isArray(items)
          ? items
              .map(function (item) {
                return item == null ? "" : String(item);
              })
              .filter(Boolean)
          : [];
        host.setAttribute("data-wa-autocomplete-options", JSON.stringify(options));
      },
      close: close,
    };
  }

  function mentionQuery(value, caret) {
    var left = String(value || "").slice(0, caret == null ? String(value || "").length : caret);
    var at = left.lastIndexOf("@");
    if (at < 0) return null;
    if (at > 0) {
      var prev = left.charAt(at - 1);
      if (prev && !/\s/.test(prev)) return null;
    }
    var fragment = left.slice(at + 1);
    if (/[\s\n]/.test(fragment)) return null;
    return { start: at, query: fragment };
  }

  function enhanceMention(host) {
    if (!host || host.dataset.waMentionReady === "1") return;
    host.dataset.waMentionReady = "1";

    var field = fieldBox(host);
    var input =
      host.matches("input,textarea")
        ? host
        : host.querySelector("input.wa-field__input, textarea, input[data-wa-field-input]");
    if (!input) return;

    var options = parseOptions(
      host.getAttribute("data-wa-mention-options") ||
        field.getAttribute("data-wa-mention-options")
    );
    var drop = createDropdown();
    var active = -1;
    var filtered = [];
    var token = null;

    function isOpen() {
      return !drop.panel.hidden;
    }

    function close() {
      drop.panel.hidden = true;
      drop.emptyEl.hidden = true;
      drop.list.hidden = true;
      drop.list.setAttribute("aria-hidden", "true");
      drop.list.innerHTML = "";
      active = -1;
      token = null;
      if (openApi && openApi.host === host) openApi = null;
    }

    function open() {
      if (!(openApi && openApi.host === host)) {
        closeOpen();
        openApi = {
          host: host,
          close: close,
          place: function () {
            placePanel(drop.panel, drop.list, field);
          },
        };
      }
      drop.panel.hidden = false;
      placePanel(drop.panel, drop.list, field);
    }

    function refresh() {
      var caret = input.selectionStart != null ? input.selectionStart : String(input.value || "").length;
      token = mentionQuery(input.value, caret);
      if (!token) {
        close();
        return;
      }
      var q = String(token.query || "").toLowerCase();
      filtered = !q
        ? options.slice()
        : options.filter(function (item) {
            return String(item).toLowerCase().indexOf(q) !== -1;
          });
      active = q && filtered.length ? 0 : -1;
      open();
      renderOptions(drop, filtered, active, pick);
      placePanel(drop.panel, drop.list, field);
    }

    function pick(label) {
      if (!token) {
        var caret = input.selectionStart != null ? input.selectionStart : String(input.value || "").length;
        token = mentionQuery(input.value, caret);
      }
      if (!token) return;
      var value = String(input.value || "");
      var before = value.slice(0, token.start);
      var after = value.slice(token.start + 1 + String(token.query || "").length);
      var insert = "@" + label + " ";
      input.value = before + insert + after;
      var next = (before + insert).length;
      input.setSelectionRange(next, next);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      close();
      input.focus();
    }

    function move(delta) {
      if (!isOpen() || !filtered.length) return;
      active = active < 0
        ? (delta > 0 ? 0 : filtered.length - 1)
        : (active + delta + filtered.length) % filtered.length;
      renderOptions(drop, filtered, active, pick);
      var sel = drop.list.querySelector('.wa-combo__option[aria-selected="true"]');
      if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: "nearest" });
    }

    input.addEventListener("input", refresh);
    input.addEventListener("click", refresh);
    input.addEventListener("keyup", function (e) {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "Home" || e.key === "End") {
        refresh();
      }
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" && isOpen()) {
        move(1);
        e.preventDefault();
      } else if (e.key === "ArrowUp" && isOpen()) {
        move(-1);
        e.preventDefault();
      } else if (e.key === "Enter" && isOpen() && active >= 0 && filtered[active]) {
        pick(filtered[active]);
        e.preventDefault();
      } else if (e.key === "Escape" && isOpen()) {
        close();
        e.preventDefault();
      }
    });

    host._waMention = {
      setOptions: function (items) {
        options = Array.isArray(items) ? items.map(String) : [];
        host.setAttribute("data-wa-mention-options", JSON.stringify(options));
      },
      close: close,
    };
  }

  function bindAutocomplete(scopeRoot) {
    var scope = scopeRoot && scopeRoot.querySelectorAll ? scopeRoot : document;
    scope.querySelectorAll("[data-wa-autocomplete]").forEach(enhanceAutocomplete);
  }

  function bindMention(scopeRoot) {
    var scope = scopeRoot && scopeRoot.querySelectorAll ? scopeRoot : document;
    scope.querySelectorAll("[data-wa-mention]").forEach(enhanceMention);
  }

  function bind(scopeRoot) {
    bindAutocomplete(scopeRoot);
    bindMention(scopeRoot);
  }

  document.addEventListener("mousedown", function (e) {
    if (!openApi) return;
    var t = e.target;
    if (openApi.host && openApi.host.contains && openApi.host.contains(t)) return;
    if (t && t.closest && t.closest(".wa-suggest-panel")) return;
    closeOpen();
  });

  window.addEventListener("resize", function () {
    if (openApi && openApi.place) openApi.place();
  });
  window.addEventListener(
    "scroll",
    function () {
      if (openApi && openApi.place) openApi.place();
    },
    true
  );

  window.WA_AUTOCOMPLETE = {
    bind: bindAutocomplete,
    setOptions: function (host, items) {
      if (!host) return;
      if (!host._waAutocomplete) enhanceAutocomplete(host);
      if (host._waAutocomplete) host._waAutocomplete.setOptions(items);
    },
  };

  window.WA_MENTION = {
    bind: bindMention,
    setOptions: function (host, items) {
      if (!host) return;
      if (!host._waMention) enhanceMention(host);
      if (host._waMention) host._waMention.setOptions(items);
    },
  };

  window.WA_SUGGEST = { bind: bind };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }
})();
