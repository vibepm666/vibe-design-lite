/**
 * 六位验证码：.wa-otp / [data-wa-otp] / [data-otp]
 * 布局：默认正常间距；.wa-otp--fluid 随容器拉满间距。
 * 自动跳格、退格回退、粘贴填充；可选同步到 input[data-wa-otp-input] 或 #{id}-code。
 *
 *   WA_OTP.bind()
 *   WA_OTP.read(root)
 *   WA_OTP.fill(root, digits)
 */
(function () {
  "use strict";

  function cellsOf(root) {
    return Array.prototype.slice.call(root.querySelectorAll(".wa-otp__cell"));
  }

  function syncHidden(root, value) {
    var hidden =
      root.querySelector("[data-wa-otp-input]") ||
      (root.id ? document.getElementById(root.id + "-code") : null);
    var key = root.getAttribute("data-otp") || root.getAttribute("data-wa-otp");
    if (!hidden && key) hidden = document.getElementById(key + "-code");
    if (hidden) hidden.value = value;
    root.setAttribute("data-wa-otp-value", value);
  }

  function read(root) {
    if (!root) return "";
    var cells = cellsOf(root);
    var out = "";
    var i;
    for (i = 0; i < cells.length; i += 1) {
      out += String(cells[i].value || "").replace(/\D/g, "").slice(0, 1);
    }
    syncHidden(root, out);
    return out;
  }

  function fill(root, digits) {
    if (!root) return;
    var cells = cellsOf(root);
    var chars = String(digits || "").replace(/\D/g, "").slice(0, cells.length);
    var i;
    for (i = 0; i < cells.length; i += 1) {
      cells[i].value = chars.charAt(i) || "";
    }
    read(root);
  }

  function firstEmptyIndex(cells) {
    var i;
    for (i = 0; i < cells.length; i += 1) {
      if (!String(cells[i].value || "").replace(/\D/g, "")) return i;
    }
    return cells.length - 1;
  }

  function clearFrom(cells, start) {
    var i;
    for (i = start; i < cells.length; i += 1) cells[i].value = "";
  }

  function enhance(root) {
    if (!root || root.dataset.waOtpReady === "1") return;
    root.dataset.waOtpReady = "1";
    root.classList.add("wa-otp");

    var cells = cellsOf(root);
    if (!cells.length) return;

    function focusWritable(prefer) {
      var empty = firstEmptyIndex(cells);
      var target = Math.min(prefer == null ? empty : prefer, empty);
      cells[target].focus();
      cells[target].select();
      return target;
    }

    cells.forEach(function (cell, index) {
      cell.addEventListener("input", function () {
        var empty = firstEmptyIndex(cells);
        /* 禁止跳过空位写后面的格 */
        if (index > empty) {
          cell.value = "";
          focusWritable(empty);
          return;
        }
        var v = String(cell.value || "").replace(/\D/g, "");
        if (v.length > 1) {
          fill(root, (read(root).slice(0, index) + v).slice(0, cells.length));
          focusWritable(Math.min(index + v.length, cells.length - 1));
        } else if (v) {
          cell.value = v.slice(0, 1);
          clearFrom(cells, index + 1);
          read(root);
          if (index < cells.length - 1) focusWritable(index + 1);
        } else {
          clearFrom(cells, index);
          read(root);
        }
      });

      cell.addEventListener("keydown", function (e) {
        if (e.key === "Backspace") {
          if (cell.value) {
            clearFrom(cells, index);
            read(root);
            e.preventDefault();
            return;
          }
          if (index > 0) {
            clearFrom(cells, index - 1);
            read(root);
            focusWritable(index - 1);
            e.preventDefault();
          }
          return;
        }
        if (e.key === "ArrowLeft" && index > 0) {
          focusWritable(index - 1);
          e.preventDefault();
        }
        if (e.key === "ArrowRight") {
          focusWritable(index + 1);
          e.preventDefault();
        }
      });

      cell.addEventListener("paste", function (e) {
        e.preventDefault();
        var empty = firstEmptyIndex(cells);
        if (index > empty) {
          focusWritable(empty);
          return;
        }
        var text = "";
        try {
          text = (e.clipboardData || window.clipboardData).getData("text") || "";
        } catch (err) {}
        var prefix = read(root).slice(0, index);
        fill(root, (prefix + String(text || "").replace(/\D/g, "")).slice(0, cells.length));
        focusWritable(firstEmptyIndex(cells));
      });

      cell.addEventListener("focus", function () {
        var empty = firstEmptyIndex(cells);
        if (index > empty) {
          focusWritable(empty);
          return;
        }
        cell.select();
      });

      cell.addEventListener("click", function () {
        focusWritable(index);
      });
    });

    read(root);
  }

  function bind(scopeRoot) {
    var scope = scopeRoot && scopeRoot.querySelectorAll ? scopeRoot : document;
    scope.querySelectorAll(".wa-otp, [data-wa-otp], [data-otp]").forEach(enhance);
  }

  window.WA_OTP = {
    bind: bind,
    read: read,
    fill: fill,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bind();
    });
  } else {
    bind();
  }
})();
