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
        col.nodes.forEach(function (node) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "wa-cascader__option";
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
            if (node.children && node.children.length) {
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
    }

    function place() {
      var r = host.getBoundingClientRect();
      panel.style.top = Math.round(r.bottom + 4) + "px";
      panel.style.left = Math.round(r.left) + "px";
      panel.style.width = "";
      var pw = panel.offsetWidth || 0;
      var maxLeft = Math.max(8, window.innerWidth - pw - 8);
      if (parseFloat(panel.style.left) > maxLeft) {
        panel.style.left = Math.round(maxLeft) + "px";
      }
      if (window.WA_OVERLAY_SCROLLBAR && typeof WA_OVERLAY_SCROLLBAR.refresh === "function") {
        Array.prototype.forEach.call(panel.querySelectorAll(".wa-cascader__col"), function (col) {
          WA_OVERLAY_SCROLLBAR.refresh(col);
        });
      }
    }

    function setOpen(open) {
      if (open) {
        if (openApi && openApi !== api) openApi.setOpen(false);
        if (window.WA_COMBO && typeof WA_COMBO.closeAll === "function") WA_COMBO.closeAll();
        if (window.WA_MULTI && typeof WA_MULTI.closeAll === "function") WA_MULTI.closeAll();
        if (window.WA_DROPDOWN && typeof WA_DROPDOWN.closeAll === "function") WA_DROPDOWN.closeAll();
        openApi = api;
        activePath = values.slice();
        renderPanel();
      } else if (openApi === api) {
        openApi = null;
      }
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
      panel.hidden = !open;
      host.classList.toggle("is-open", open);
      if (open) place();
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
      setOpen(panel.hidden);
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
