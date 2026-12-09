/**
 * 级联选择：.wa-field[data-wa-cascader]
 * 选项：同节点内 script[type="application/json"]，或 data-wa-cascader-options JSON；
 * 也可 WA_CASCADER.setOptions(el, tree) 由页级脚本注入（橱窗演示推荐）。
 * 值：data-wa-cascader-value='["east","hangzhou","xihu"]'；同步到 input[data-wa-cascader-input]。
 *
 *   WA_CASCADER.bind()
 *   WA_CASCADER.setOptions(elOrSelector, options)
 *   WA_CASCADER.closeAll()
 */
(function () {
  "use strict";

  var openApi = null;
  var instances = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  var uid = 0;

  function parseJson(raw, fallback) {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function readOptions(host) {
    var script = host.querySelector('script[type="application/json"]');
    if (script) return parseJson(script.textContent, []);
    return parseJson(host.getAttribute("data-wa-cascader-options"), []);
  }

  function findPath(options, values) {
    var path = [];
    var list = options;
    var i;
    for (i = 0; i < values.length; i += 1) {
      var hit = null;
      var j;
      for (j = 0; j < list.length; j += 1) {
        if (String(list[j].value) === String(values[i])) {
          hit = list[j];
          break;
        }
      }
      if (!hit) break;
      path.push(hit);
      list = hit.children || [];
    }
    return path;
  }

  function enhance(host) {
    if (!host || host.dataset.waCascaderReady === "1") return;
    var sbCleanups = [];
    host.dataset.waCascaderReady = "1";
    host.classList.add("wa-field--cascader");

    var options = readOptions(host);
    var values = parseJson(host.getAttribute("data-wa-cascader-value"), []);
    var placeholder = host.getAttribute("data-placeholder") || "请选择";
    var hidden =
      host.querySelector("[data-wa-cascader-input]") ||
      (function () {
        var inp = document.createElement("input");
        inp.type = "hidden";
        inp.setAttribute("data-wa-cascader-input", "");
        if (host.getAttribute("name")) inp.name = host.getAttribute("name");
        host.appendChild(inp);
        return inp;
      })();

    var trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "wa-cascader__trigger";
    trigger.setAttribute("aria-haspopup", "true");
    trigger.setAttribute("aria-expanded", "false");
    if (host.id) trigger.setAttribute("aria-labelledby", host.id + "-label");

    var valueEl = document.createElement("span");
    valueEl.className = "wa-cascader__value";
    trigger.appendChild(valueEl);

    var trail = document.createElement("span");
    trail.className = "wa-cascader__trail";
    trail.innerHTML =
      '<button type="button" class="wa-cascader__clear" aria-label="清空" hidden><i class="fa-regular fa-circle-xmark" aria-hidden="true"></i></button>' +
      '<i class="fa-solid fa-chevron-down wa-cascader__chevron" aria-hidden="true"></i>';
    var clearBtn = trail.querySelector(".wa-cascader__clear");

    var panel = document.createElement("div");
    panel.className = "wa-cascader__panel";
    panel.hidden = true;

    var activePath = values.slice();
    var focusLevel = 0;
    var focusIndex = -1;

    function syncHidden() {
      hidden.value = values.join(",");
      host.setAttribute("data-wa-cascader-value", JSON.stringify(values));
    }

    function syncLabel() {
      var path = findPath(options, values);
      if (!path.length) {
        valueEl.textContent = placeholder;
        valueEl.classList.add("is-placeholder");
        clearBtn.hidden = true;
      } else {
        valueEl.textContent = path
          .map(function (n) {
            return n.label;
          })
          .join(" / ");
        valueEl.classList.remove("is-placeholder");
        clearBtn.hidden = false;
      }
      syncHidden();
    }

    function renderPanel() {
      sbCleanups.forEach(function (fn) {
        try {
          fn();
        } catch (e) {}
      });
      sbCleanups = [];
      panel.innerHTML = "";
      var columns = [];
      var list = options;
      var depth = 0;
      var maxDepth = Math.max(activePath.length + 1, 1);
      while (list && list.length && depth < maxDepth) {
        columns.push({ level: depth, nodes: list });
        var key = activePath[depth];
        var next = null;
        if (key != null) {
          var k;
          for (k = 0; k < list.length; k += 1) {
            if (String(list[k].value) === String(key)) {
              next = list[k].children || [];
              break;
            }
          }
        }
        list = next;
        depth += 1;
        if (!next || !next.length) break;
      }

      columns.forEach(function (col) {
        var colEl = document.createElement("div");
        colEl.className = "wa-cascader__col";
        col.nodes.forEach(function (node, idx) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "wa-cascader__option";
          btn.id = "wa-cascader-opt-" + col.level + "-" + idx + "-" + (++uid);
          var selected = String(activePath[col.level]) === String(node.value);
          btn.classList.toggle("is-active", selected);
          btn.setAttribute("aria-selected", selected ? "true" : "false");
          var label = document.createElement("span");
          label.textContent = node.label;
          btn.appendChild(label);
          if (node.children && node.children.length) {
            var chev = document.createElement("i");
            chev.className = "fa-solid fa-chevron-right";
            chev.setAttribute("aria-hidden", "true");
            btn.appendChild(chev);
          }
          btn.addEventListener("click", function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            activePath = activePath.slice(0, col.level);
            activePath.push(node.value);
            focusLevel = col.level;
            focusIndex = col.nodes.indexOf(node);
            if (node.children && node.children.length) {
              focusLevel = col.level + 1;
              focusIndex = -1;
              renderPanel();
              place();
              return;
            }
            values = activePath.slice();
            syncLabel();
            setOpen(false);
            host.dispatchEvent(
              new CustomEvent("wa-cascader-change", {
                bubbles: true,
                detail: { values: values.slice(), path: findPath(options, values) },
              })
            );
          });
          colEl.appendChild(btn);
        });
        panel.appendChild(colEl);
        if (window.WA_OVERLAY_SCROLLBAR && typeof WA_OVERLAY_SCROLLBAR.bind === "function") {
          /* host=panel，滑块不进列滚动盒，避免拖动时跟着内容上移 */
          sbCleanups.push(WA_OVERLAY_SCROLLBAR.bind(colEl, panel));
        }
      });
      applyCascaderHighlight();
    }

    function applyCascaderHighlight() {
      var cols = panel.querySelectorAll(".wa-cascader__col");
      Array.prototype.forEach.call(panel.querySelectorAll(".wa-cascader__option"), function (b) {
        b.classList.remove("is-keyboard-active");
      });
      if (panel.hidden || !cols.length) {
        trigger.removeAttribute("aria-activedescendant");
        return;
      }
      if (focusLevel >= cols.length) focusLevel = cols.length - 1;
      var btns = cols[focusLevel].querySelectorAll(".wa-cascader__option");
      if (!btns.length) {
        trigger.removeAttribute("aria-activedescendant");
        return;
      }
      if (focusIndex < 0 || focusIndex >= btns.length) focusIndex = 0;
      var btn = btns[focusIndex];
      btn.classList.add("is-keyboard-active");
      if (btn.id) trigger.setAttribute("aria-activedescendant", btn.id);
      else trigger.removeAttribute("aria-activedescendant");
      if (btn.scrollIntoView) btn.scrollIntoView({ block: "nearest" });
    }

    function setCascaderHighlight(level, index) {
      focusLevel = level;
      focusIndex = index;
      applyCascaderHighlight();
    }

    function focusBtn() {
      var cols = panel.querySelectorAll(".wa-cascader__col");
      if (focusLevel >= cols.length) return null;
      var btns = cols[focusLevel].querySelectorAll(".wa-cascader__option");
      return focusIndex >= 0 && focusIndex < btns.length ? btns[focusIndex] : null;
    }

    function activeIndexInCol(level) {
      var cols = panel.querySelectorAll(".wa-cascader__col");
      if (level >= cols.length) return -1;
      var btns = cols[level].querySelectorAll(".wa-cascader__option");
      for (var i = 0; i < btns.length; i += 1) {
        if (btns[i].getAttribute("aria-selected") === "true") return i;
      }
      return -1;
    }

    function place() {
      var r = host.getBoundingClientRect();
      var gap = 4;
      var maxH = 220;
      var spaceBelow = window.innerHeight - r.bottom - gap;
      var spaceAbove = r.top - gap;
      var openUp = spaceBelow < 120 && spaceAbove > spaceBelow;
      var availH = Math.min(maxH, Math.max(120, openUp ? spaceAbove : spaceBelow));
      panel.style.left = Math.round(r.left) + "px";
      panel.style.width = "";
      var pw = panel.offsetWidth || 0;
      var maxLeft = Math.max(8, window.innerWidth - pw - 8);
      if (parseFloat(panel.style.left) > maxLeft) {
        panel.style.left = Math.round(maxLeft) + "px";
      }
      var cols = panel.querySelectorAll(".wa-cascader__col");
      Array.prototype.forEach.call(cols, function (col) {
        col.style.maxHeight = availH + "px";
      });
      if (openUp) {
        panel.style.top = "auto";
        panel.style.bottom = Math.round(window.innerHeight - r.top + gap) + "px";
      } else {
        panel.style.bottom = "auto";
        panel.style.top = Math.round(r.bottom + gap) + "px";
      }
      if (window.WA_OVERLAY_SCROLLBAR && typeof WA_OVERLAY_SCROLLBAR.refresh === "function") {
        Array.prototype.forEach.call(cols, function (col) {
          WA_OVERLAY_SCROLLBAR.refresh(col);
        });
      }
    }

    function setOpen(open, focusOnOpen) {
      if (open) {
        if (openApi && openApi !== api) openApi.setOpen(false);
        if (window.WA_COMBO && typeof WA_COMBO.closeAll === "function") WA_COMBO.closeAll();
        if (window.WA_MULTI && typeof WA_MULTI.closeAll === "function") WA_MULTI.closeAll();
        if (window.WA_DROPDOWN && typeof WA_DROPDOWN.closeAll === "function") WA_DROPDOWN.closeAll();
        openApi = api;
        activePath = values.slice();
        focusLevel = 0;
        focusIndex = -1;
        renderPanel();
      } else if (openApi === api) {
        openApi = null;
      }
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
      panel.hidden = !open;
      host.classList.toggle("is-open", open);
      if (open) {
        place();
        if (focusOnOpen !== false) {
          focusIndex = activeIndexInCol(0);
          applyCascaderHighlight();
        } else {
          focusIndex = -1;
          trigger.removeAttribute("aria-activedescendant");
        }
      } else {
        trigger.removeAttribute("aria-activedescendant");
        Array.prototype.forEach.call(panel.querySelectorAll(".wa-cascader__option"), function (b) {
          b.classList.remove("is-keyboard-active");
        });
      }
    }

    function setOptions(next) {
      options = Array.isArray(next) ? next : [];
      try {
        host.setAttribute("data-wa-cascader-options", JSON.stringify(options));
      } catch (e) {}
      if (!panel.hidden) {
        activePath = values.slice();
        renderPanel();
        place();
      }
      syncLabel();
    }

    var api = {
      setOpen: setOpen,
      place: place,
      isOpen: function () {
        return !panel.hidden;
      },
      contains: function (node) {
        return host.contains(node) || panel.contains(node);
      },
      setOptions: setOptions,
    };
    if (instances) instances.set(host, api);
    else host._waCascader = api;

    trigger.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      setOpen(panel.hidden, false);
    });
    trigger.addEventListener("keydown", function (ev) {
      var key = ev.key;
      if (key === "Escape") return;
      if (panel.hidden) {
        if (key === "ArrowDown" || key === "ArrowUp" || key === "Enter" || key === " ") {
          ev.preventDefault();
          setOpen(true);
        }
        return;
      }
      var cols = panel.querySelectorAll(".wa-cascader__col");
      if (!cols.length) return;
      if (key === "ArrowDown" || key === "ArrowUp") {
        ev.preventDefault();
        var btns = cols[focusLevel].querySelectorAll(".wa-cascader__option");
        if (!btns.length) return;
        var next = focusIndex < 0
          ? (key === "ArrowDown" ? 0 : btns.length - 1)
          : (focusIndex + (key === "ArrowDown" ? 1 : -1) + btns.length) % btns.length;
        setCascaderHighlight(focusLevel, next);
      } else if (key === "ArrowRight") {
        ev.preventDefault();
        var cur = focusBtn();
        if (cur && cur.querySelector(".fa-chevron-right")) cur.click();
      } else if (key === "ArrowLeft") {
        ev.preventDefault();
        if (focusLevel > 0) {
          var lv = focusLevel - 1;
          setCascaderHighlight(lv, activeIndexInCol(lv));
        }
      } else if (key === "Enter" || key === " ") {
        ev.preventDefault();
        var target = focusBtn();
        if (target) target.click();
      }
    });
    clearBtn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      values = [];
      activePath = [];
      syncLabel();
      setOpen(false);
      host.dispatchEvent(
        new CustomEvent("wa-cascader-change", { bubbles: true, detail: { values: [], path: [] } })
      );
    });
    panel.addEventListener("click", function (ev) {
      ev.stopPropagation();
    });

    host.innerHTML = "";
    host.appendChild(hidden);
    host.appendChild(trigger);
    host.appendChild(trail);
    document.body.appendChild(panel);
    syncLabel();

    var form = host.closest("form");
    if (form) {
      form.addEventListener("reset", function () {
        window.setTimeout(function () {
          values = parseJson(host.getAttribute("data-wa-cascader-default"), []);
          syncLabel();
        }, 0);
      });
    }
  }

  function closeAll() {
    if (openApi) openApi.setOpen(false);
  }

  function bind(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll("[data-wa-cascader]").forEach(enhance);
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

  function setOptions(el, options) {
    var host = typeof el === "string" ? document.querySelector(el) : el;
    if (!host) return null;
    try {
      host.setAttribute("data-wa-cascader-options", JSON.stringify(options || []));
    } catch (e) {}
    var api = instances ? instances.get(host) : host._waCascader;
    if (api && typeof api.setOptions === "function") {
      api.setOptions(options || []);
      return api;
    }
    enhance(host);
    api = instances ? instances.get(host) : host._waCascader;
    if (api && typeof api.setOptions === "function") api.setOptions(options || []);
    return api || null;
  }

  window.WA_CASCADER = { bind: bind, closeAll: closeAll, setOptions: setOptions };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bind();
    });
  } else {
    bind();
  }
})();
