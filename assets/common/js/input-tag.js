/**
 * 标签输入：.wa-field[data-wa-input-tag]
 * data-wa-input-tag-value="运营,投放"；回车 / 逗号添加；Backspace 删末项。
 *
 *   WA_INPUT_TAG.bind()
 */
(function () {
  "use strict";

  function splitValues(raw) {
    if (!raw) return [];
    return String(raw)
      .split(/[,，]/)
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean);
  }

  function enhance(host) {
    if (!host || host.dataset.waInputTagReady === "1") return;
    host.dataset.waInputTagReady = "1";
    host.classList.add("wa-field--tags");

    var tags = splitValues(
      host.getAttribute("data-wa-input-tag-value") || host.getAttribute("value") || ""
    );
    var placeholder = host.getAttribute("data-placeholder") || "回车添加标签";
    var hidden =
      host.querySelector("[data-wa-input-tag-input]") ||
      (function () {
        var inp = document.createElement("input");
        inp.type = "hidden";
        inp.setAttribute("data-wa-input-tag-input", "");
        if (host.getAttribute("name")) inp.name = host.getAttribute("name");
        return inp;
      })();

    var box = document.createElement("div");
    box.className = "wa-input-tag";
    var list = document.createElement("div");
    list.className = "wa-input-tag__list";
    var input = document.createElement("input");
    input.type = "text";
    input.className = "wa-input-tag__input";
    input.placeholder = placeholder;
    input.setAttribute("aria-label", placeholder);
    if (host.id) input.id = host.id;

    function syncHidden() {
      hidden.value = tags.join(",");
      host.setAttribute("data-wa-input-tag-value", tags.join(","));
    }

    function render() {
      list.innerHTML = "";
      tags.forEach(function (text, idx) {
        var chip = document.createElement("span");
        chip.className = "wa-input-tag__tag";
        chip.innerHTML =
          '<span class="wa-input-tag__text"></span>' +
          '<button type="button" class="wa-input-tag__x" aria-label="移除"></button>';
        chip.querySelector(".wa-input-tag__text").textContent = text;
        chip.querySelector(".wa-input-tag__x").innerHTML =
          '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
        chip.querySelector(".wa-input-tag__x").addEventListener("click", function (ev) {
          ev.preventDefault();
          tags.splice(idx, 1);
          render();
          emit();
          input.focus();
        });
        list.appendChild(chip);
      });
      syncHidden();
    }

    function emit() {
      host.dispatchEvent(
        new CustomEvent("wa-input-tag-change", { bubbles: true, detail: { tags: tags.slice() } })
      );
    }

    function addRaw(raw) {
      var parts = splitValues(raw);
      var changed = false;
      parts.forEach(function (p) {
        if (tags.indexOf(p) >= 0) return;
        tags.push(p);
        changed = true;
      });
      if (changed) {
        render();
        emit();
      }
    }

    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === ",") {
        ev.preventDefault();
        addRaw(input.value);
        input.value = "";
        return;
      }
      if (ev.key === "Backspace" && !input.value && tags.length) {
        tags.pop();
        render();
        emit();
      }
    });
    input.addEventListener("blur", function () {
      if (!input.value.trim()) return;
      addRaw(input.value);
      input.value = "";
    });
    host.addEventListener("click", function () {
      input.focus();
    });

    host.innerHTML = "";
    host.appendChild(hidden);
    box.appendChild(list);
    box.appendChild(input);
    host.appendChild(box);
    render();

    var form = host.closest("form");
    if (form) {
      form.addEventListener("reset", function () {
        window.setTimeout(function () {
          tags = splitValues(host.getAttribute("data-wa-input-tag-default") || "");
          render();
        }, 0);
      });
    }
  }

  function bind(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll("[data-wa-input-tag]").forEach(enhance);
  }

  window.WA_INPUT_TAG = { bind: bind };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bind();
    });
  } else {
    bind();
  }
})();
