/**
 * 颜色选择器（自 card-canvas color-picker 移植）
 * 宿主：.wa-field[data-wa-color]
 * 可选：data-wa-color-gradient（允许渐变）、data-wa-color-value（初始色）
 *
 *   WA_COLOR.bind()
 *   WA_COLOR.mount(host, opts)
 *   WA_COLOR.refresh()
 */
(function () {
  "use strict";

function clampNum(v, min, max) {
  if (Number.isNaN(v)) return min;
  if (min != null && v < min) return min;
  if (max != null && v > max) return max;
  return v;
}

function hexByte(n) {
  return clampNum(Math.round(n), 0, 255).toString(16).padStart(2, "0");
}

function colorToHex(c) {
  return "#" + [c.r, c.g, c.b].map(hexByte).join("");
}

function colorToCss(c) {
  if (c.a <= 0) return "transparent";
  if (c.a >= 0.999) return colorToHex(c);
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${Math.round(c.a * 100) / 100})`;
}

function parseCssColor(raw) {
  if (!raw) return { r: 0, g: 0, b: 0, a: 1, transparent: true };
  const v = String(raw).trim();
  if (v === "transparent") return { r: 0, g: 0, b: 0, a: 0, transparent: true };
  if (v.startsWith("#")) {
    let h = v.slice(1);
    if (h.length === 3 || h.length === 4) {
      h = h
        .split("")
        .map((c) => c + c)
        .join("");
    }
    if (h.length === 6 || h.length === 8) {
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
        a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
        transparent: false,
      };
    }
  }
  let m = v.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (m) {
    return {
      r: +m[1],
      g: +m[2],
      b: +m[3],
      a: m[4] == null ? 1 : +m[4],
      transparent: false,
    };
  }
  m = v.match(/^color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/i);
  if (m) {
    return {
      r: Math.round(clampNum(+m[1], 0, 1) * 255),
      g: Math.round(clampNum(+m[2], 0, 1) * 255),
      b: Math.round(clampNum(+m[3], 0, 1) * 255),
      a: m[4] == null ? 1 : clampNum(+m[4], 0, 1),
      transparent: false,
    };
  }
  return { r: 0, g: 0, b: 0, a: 1, transparent: false };
}

function rgbToHsv(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return { h, s, v };
}

function hsvToRgb(h, s, v) {
  h = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

function splitCssList(str) {
  const parts = [];
  let cur = "";
  let depth = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      parts.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function parseLinearGradient(css) {
  if (!css || css === "none") return null;
  const m = String(css).match(/linear-gradient\(\s*(.+)\s*\)/i);
  if (!m) return null;
  const parts = splitCssList(m[1]);
  if (parts.length < 2) return null;
  let angle = 180;
  let start = 0;
  if (/deg$/i.test(parts[0]) || /^to\s/i.test(parts[0])) {
    const a = parts[0].trim();
    if (/deg$/i.test(a)) angle = parseFloat(a) || 0;
    else if (/to\s+top$/i.test(a)) angle = 0;
    else if (/to\s+right$/i.test(a)) angle = 90;
    else if (/to\s+bottom$/i.test(a)) angle = 180;
    else if (/to\s+left$/i.test(a)) angle = 270;
    start = 1;
  }
  const stops = [];
  for (let i = start; i < parts.length; i++) {
    const sm = parts[i].match(/^(.*?)(?:\s+(-?[\d.]+)%)?\s*$/);
    if (!sm) continue;
    const col = parseCssColor(sm[1].trim());
    const pos = sm[2] != null ? parseFloat(sm[2]) : stops.length === 0 ? 0 : 100;
    stops.push({
      hex: colorToHex(col).slice(1).toUpperCase(),
      a: Math.round(col.a * 100),
      position: Number.isNaN(pos) ? 0 : pos,
    });
  }
  if (stops.length < 2) {
    return {
      angle,
      stops: [
        { hex: "FFFFFF", a: 100, position: 0 },
        { hex: "6C5CE7", a: 100, position: 100 },
      ],
    };
  }
  return { angle, stops };
}

function composeLinearGradient(angle, stops) {
  const body = stops
    .map((st) => {
      const c = parseCssColor("#" + st.hex);
      c.a = (st.a == null ? 100 : st.a) / 100;
      return `${colorToCss(c)} ${Math.round(st.position)}%`;
    })
    .join(", ");
  return `linear-gradient(${Math.round(angle)}deg, ${body})`;
}

/** 色条预览固定 90deg，按色标位置铺开；角度只影响真正输出的渐变 */
function composeStripPreview(stops) {
  return composeLinearGradient(90, stops);
}


const fields = [];

function faIcon(iconClass) {
  return `<i class="${iconClass}" aria-hidden="true"></i>`;
}

const FA_REG = "fa-regular";
const FA_SOLID = "fa-solid";
const FA_DICE = `${FA_SOLID} fa-dice`;
const FA_SWAP = `${FA_SOLID} fa-right-left`;
const FA_EYEDROPPER = `${FA_SOLID} fa-eye-dropper`;
const FA_CLOSE = `${FA_SOLID} fa-xmark`;

let popover = null;
let ui = null;
const state = {
  open: false,
  allowGradient: false,
  mode: "solid",
  h: 0,
  s: 0,
  v: 1,
  a: 100,
  angle: 135,
  stops: [
    { hex: "FFFFFF", a: 100, position: 0 },
    { hex: "6C5CE7", a: 100, position: 100 },
  ],
  activeStop: 0,
  anchor: null,
  onChange: null,
  format: "hex",
};

function el(tag, cls, attrs) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (attrs) {
    Object.keys(attrs).forEach((k) => {
      if (k === "text") node.textContent = attrs[k];
      else if (k === "html") node.innerHTML = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
  }
  return node;
}

function getStopColor() {
  if (state.mode === "gradient") {
    const st = state.stops[state.activeStop] || state.stops[0];
    const c = parseCssColor("#" + st.hex);
    c.a = (st.a ?? 100) / 100;
    return c;
  }
  const rgb = hsvToRgb(state.h, state.s, state.v);
  return { ...rgb, a: state.a / 100 };
}

function setFromColor(c) {
  const hsv = rgbToHsv(c.r, c.g, c.b);
  state.h = hsv.h;
  state.s = hsv.s;
  state.v = hsv.v;
  state.a = Math.round((c.a ?? 1) * 100);
  if (state.mode === "gradient") {
    const st = state.stops[state.activeStop];
    if (st) {
      st.hex = colorToHex(c).slice(1).toUpperCase();
      st.a = state.a;
    }
  }
}

function currentSolidCss() {
  return colorToCss(getStopColor());
}

function currentGradientCss() {
  return composeLinearGradient(state.angle, state.stops);
}

function emit() {
  if (!state.onChange) return;
  if (state.mode === "gradient" && state.allowGradient) {
    state.onChange({ mode: "gradient", value: currentGradientCss() });
  } else {
    state.onChange({ mode: "solid", value: currentSolidCss() });
  }
  syncFieldPreview();
}

function setSwatch(swatch, input, value, isGradient) {
  if (isGradient) {
    swatch.style.backgroundImage = value;
    swatch.style.backgroundColor = "transparent";
    input.value = value;
    return;
  }
  if (!value || value === "transparent") {
    swatch.style.backgroundImage =
      "linear-gradient(45deg,#ccc 25%,transparent 25%),linear-gradient(-45deg,#ccc 25%,transparent 25%)";
    swatch.style.backgroundSize = "8px 8px";
    swatch.style.backgroundColor = "#eee";
  } else {
    swatch.style.backgroundImage = "none";
    swatch.style.backgroundColor = value;
  }
  input.value = value;
}

function syncFieldPreview() {
  if (!state.anchor) return;
  const { swatch, input } = state.anchor;
  if (state.mode === "gradient" && state.allowGradient) {
    setSwatch(swatch, input, currentGradientCss(), true);
  } else {
    setSwatch(swatch, input, currentSolidCss(), false);
  }
}

function syncPopover() {
  if (!ui) return;
  const c = getStopColor();
  const hueHex = colorToHex(hsvToRgb(state.h, 1, 1));
  const solidHex = colorToHex(c);
  ui.root.style.setProperty("--ve-sv-hue", hueHex);
  ui.root.style.setProperty("--ve-sv-x", state.s * 100 + "%");
  ui.root.style.setProperty("--ve-sv-y", (1 - state.v) * 100 + "%");
  ui.root.style.setProperty("--ve-sv-color", solidHex);
  ui.segSolid.classList.toggle("active", state.mode === "solid");
  ui.segGrad.classList.toggle("active", state.mode === "gradient");
  ui.segWrap.style.display = state.allowGradient ? "" : "none";
  ui.gradWrap.style.display = state.allowGradient && state.mode === "gradient" ? "" : "none";
  ui.angleRange.value = String(Math.round(state.angle));
  ui.angleVal.textContent = Math.round(state.angle) + "°";
  ui.root.style.setProperty("--ve-grad-preview", composeStripPreview(state.stops));
  if (ui.swapBtn) ui.swapBtn.disabled = state.stops.length < 2;
  ui.root.style.setProperty(
    "--ve-alpha-grad",
    `linear-gradient(90deg, rgba(${c.r},${c.g},${c.b},0), ${colorToCss({ r: c.r, g: c.g, b: c.b, a: 1 })})`
  );
  ui.hueThumb.style.left = (state.h / 360) * 100 + "%";
  ui.hueThumb.style.background = hueHex;
  ui.alphaThumb.style.left = state.a + "%";
  ui.alphaThumb.style.background = colorToCss(c);
  ui.hueRange.value = String(Math.round(state.h));
  ui.alphaRange.value = String(state.a);
  if (ui.fmtBtn) ui.fmtBtn.firstChild.textContent = state.format.toUpperCase();
  if (state.format === "hex") {
    ui.hexInput.style.display = "";
    ui.rgbRow.style.display = "none";
    ui.hexInput.value = solidHex;
  } else {
    ui.hexInput.style.display = "none";
    ui.rgbRow.style.display = "flex";
    ui.rInput.value = String(c.r);
    ui.gInput.value = String(c.g);
    ui.bInput.value = String(c.b);
  }
  ui.stopLayer.innerHTML = "";
  state.stops.forEach((st, idx) => {
    const btn = el("button", "wa-color-cp-stop" + (idx === state.activeStop ? " active" : ""), {
      type: "button",
    });
    btn.style.left = st.position + "%";
    const sc = parseCssColor("#" + st.hex);
    sc.a = (st.a ?? 100) / 100;
    btn.style.setProperty("--stop-color", colorToCss(sc));
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      state.activeStop = idx;
      setFromColor(sc);
      syncPopover();
    });
    btn.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      state.activeStop = idx;
      setFromColor(parseCssColor("#" + st.hex));
      state.a = st.a ?? 100;
      const move = (ev) => {
        const rect = ui.gradTrack.getBoundingClientRect();
        const p = clampNum(((ev.clientX - rect.left) / rect.width) * 100, 0, 100);
        st.position = p;
        state.stops.sort((a, b) => a.position - b.position);
        state.activeStop = state.stops.indexOf(st);
        syncPopover();
        emit();
      };
      const up = () => {
        document.removeEventListener("pointermove", move);
        document.removeEventListener("pointerup", up);
      };
      document.addEventListener("pointermove", move);
      document.addEventListener("pointerup", up);
      syncPopover();
    });
    ui.stopLayer.appendChild(btn);
  });
}

function positionPopover(anchorEl) {
  if (!popover || !anchorEl) return;
  const r = anchorEl.getBoundingClientRect();
  const gap = 4;
  const w = popover.offsetWidth || 280;
  const h = popover.offsetHeight || 420;
  /* 默认锚点下方；空间不足再翻到上方，并与触发区左对齐 */
  let left = r.left;
  if (left + w > window.innerWidth - 12) left = Math.max(8, r.right - w);
  if (left < 8) left = 8;
  let top = r.bottom + gap;
  if (top + h > window.innerHeight - 12) {
    const above = r.top - h - gap;
    top = above >= 12 ? above : Math.max(12, window.innerHeight - h - 12);
  }
  popover.style.left = Math.round(left) + "px";
  popover.style.top = Math.round(top) + "px";
}

function closePopover() {
  state.open = false;
  state.onChange = null;
  state.anchor = null;
  popover?.classList.remove("open");
}

function openPopover(anchorEl, opts) {
  ensurePopover();
  state.allowGradient = !!opts.allowGradient;
  state.onChange = opts.onChange;
  state.anchor = anchorEl;
  const initial = opts.initial || { mode: "solid", value: "#ffffff" };
  if (initial.mode === "gradient" && state.allowGradient) {
    state.mode = "gradient";
    const g =
      parseLinearGradient(initial.value) || {
        angle: 135,
        stops: [
          { hex: "FFFFFF", a: 100, position: 0 },
          { hex: "6C5CE7", a: 100, position: 100 },
        ],
      };
    state.angle = g.angle;
    state.stops = g.stops.map((s) => ({ ...s }));
    state.activeStop = 0;
    const c0 = parseCssColor("#" + state.stops[0].hex);
    c0.a = state.stops[0].a / 100;
    setFromColor(c0);
  } else {
    state.mode = "solid";
    setFromColor(parseCssColor(initial.value));
  }
  state.open = true;
  popover.classList.add("open");
  syncPopover();
  /* 先显示再量高，避免首帧高度为 0 导致位置偏移；锚点用整行输入框 */
  requestAnimationFrame(function () {
    positionPopover(anchorEl.row || anchorEl.swatch);
  });
}

function ensurePopover() {
  if (popover) return;
  const root = el("div", "wa-color-cp");
  const hd = el("div", "wa-color-cp-hd");
  hd.appendChild(el("div", "wa-color-cp-title", { text: "颜色选择器" }));
  const closeBtn = el("button", "wa-color-cp-close", {
    type: "button",
    html: faIcon(FA_CLOSE),
    "aria-label": "关闭",
  });
  closeBtn.addEventListener("click", closePopover);
  hd.appendChild(closeBtn);

  const body = el("div", "wa-color-cp-body");
  const segWrap = el("div", "wa-color-cp-seg");
  const segSolid = el("button", "wa-color-cp-seg-btn active", { type: "button", text: "实色" });
  const segGrad = el("button", "wa-color-cp-seg-btn", { type: "button", text: "渐变" });
  segSolid.addEventListener("click", () => {
    state.mode = "solid";
    syncPopover();
    emit();
  });
  segGrad.addEventListener("click", () => {
    if (!state.allowGradient) return;
    state.mode = "gradient";
    const cur = getStopColor();
    state.stops[0].hex = colorToHex(cur).slice(1).toUpperCase();
    state.stops[0].a = Math.round(cur.a * 100);
    syncPopover();
    emit();
  });
  segWrap.append(segSolid, segGrad);

  const gradWrap = el("div", "wa-color-cp-grad-wrap");
  const gradBar = el("div", "wa-color-cp-grad-bar");
  const angle = el("div", "wa-color-cp-angle");
  const angleRange = el("input", "wa-color-cp-angle-range");
  angleRange.type = "range";
  angleRange.min = "0";
  angleRange.max = "360";
  angleRange.step = "1";
  const angleVal = el("span", "wa-color-cp-angle-val", { text: "135°" });
  angleRange.addEventListener("input", () => {
    state.angle = parseFloat(angleRange.value) || 0;
    syncPopover();
    emit();
  });
  angle.append(angleRange, angleVal);
  const randomAngleBtn = el("button", "wa-color-cp-grad-act", {
    type: "button",
    html: faIcon(FA_DICE),
    title: "随机角度",
    "aria-label": "随机角度",
  });
  randomAngleBtn.addEventListener("click", () => {
    state.angle = Math.floor(Math.random() * 360);
    syncPopover();
    emit();
  });
  const swapBtn = el("button", "wa-color-cp-grad-act", {
    type: "button",
    html: faIcon(FA_SWAP),
    title: "调转渐变位置",
    "aria-label": "调转渐变位置",
  });
  swapBtn.addEventListener("click", () => {
    state.stops = state.stops
      .map((st) => ({ hex: st.hex, a: st.a, position: 100 - st.position }))
      .reverse();
    state.activeStop = state.stops.length - 1 - state.activeStop;
    syncPopover();
    emit();
  });
  gradBar.append(angle, randomAngleBtn, swapBtn);
  const strip = el("div", "wa-color-cp-strip");
  const gradTrack = el("div", "wa-color-cp-track");
  const stopLayer = el("div", "wa-color-cp-stops");
  strip.append(gradTrack, stopLayer);
  strip.addEventListener("click", (e) => {
    if (e.target.closest(".wa-color-cp-stop")) return;
    if (e.target !== strip && e.target !== gradTrack && e.target !== stopLayer) return;
    const rect = gradTrack.getBoundingClientRect();
    const p = clampNum(((e.clientX - rect.left) / rect.width) * 100, 0, 100);
    const cur = getStopColor();
    state.stops.push({
      hex: colorToHex(cur).slice(1).toUpperCase(),
      a: Math.round(cur.a * 100),
      position: p,
    });
    state.stops.sort((a, b) => a.position - b.position);
    state.activeStop = state.stops.findIndex((st) => Math.abs(st.position - p) < 0.01);
    if (state.activeStop < 0) state.activeStop = 0;
    syncPopover();
    emit();
  });
  gradWrap.append(gradBar, strip);

  const sv = el("div", "wa-color-cp-sv");
  const svThumb = el("div", "wa-color-cp-sv-thumb");
  sv.appendChild(svThumb);
  const pickSv = (ev) => {
    const rect = sv.getBoundingClientRect();
    state.s = clampNum((ev.clientX - rect.left) / rect.width, 0, 1);
    state.v = clampNum(1 - (ev.clientY - rect.top) / rect.height, 0, 1);
    if (state.mode === "gradient") {
      const st = state.stops[state.activeStop];
      if (st) {
        const rgb = hsvToRgb(state.h, state.s, state.v);
        st.hex = colorToHex(rgb).slice(1).toUpperCase();
        st.a = state.a;
      }
    }
    syncPopover();
    emit();
  };
  sv.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    pickSv(e);
    const move = (ev) => pickSv(ev);
    const up = () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
  });

  const sliders = el("div", "wa-color-cp-sliders");
  const eye = el("button", "wa-color-cp-eye", {
    type: "button",
    html: faIcon(FA_EYEDROPPER),
    title: "屏幕取色",
    "aria-label": "屏幕取色",
  });
  if (typeof window.EyeDropper !== "function") eye.disabled = true;
  eye.addEventListener("click", () => {
    if (typeof window.EyeDropper !== "function") return;
    const dropper = new window.EyeDropper();
    dropper
      .open()
      .then((res) => {
        setFromColor(parseCssColor(res.sRGBHex));
        syncPopover();
        emit();
      })
      .catch(() => {});
  });

  function makeSlider(kind) {
    const wrap = el("div", "wa-color-cp-slider");
    const track = el("div", "wa-color-cp-slider-track " + kind);
    const thumb = el("div", "wa-color-cp-slider-thumb");
    const range = el("input", "wa-color-cp-slider-native");
    range.type = "range";
    range.min = "0";
    range.max = kind === "hue" ? "360" : "100";
    range.step = "1";
    range.addEventListener("input", () => {
      if (kind === "hue") {
        state.h = parseFloat(range.value) || 0;
        if (state.mode === "gradient") {
          const st = state.stops[state.activeStop];
          if (st) {
            const rgb = hsvToRgb(state.h, state.s, state.v);
            st.hex = colorToHex(rgb).slice(1).toUpperCase();
          }
        }
      } else {
        state.a = parseFloat(range.value) || 0;
        if (state.mode === "gradient") {
          const st = state.stops[state.activeStop];
          if (st) st.a = state.a;
        }
      }
      syncPopover();
      emit();
    });
    wrap.append(track, thumb, range);
    return { wrap, thumb, range };
  }

  const hue = makeSlider("hue");
  const alpha = makeSlider("alpha");
  const stack = el("div", "wa-color-cp-slider-stack");
  stack.append(hue.wrap, alpha.wrap);
  sliders.append(eye, stack);

  const formatRow = el("div", "wa-color-cp-format");
  const fmtBtn = el("button", "wa-color-cp-fmt-btn", { type: "button" });
  fmtBtn.appendChild(document.createTextNode("HEX"));
  const fmtChev = el("span", "wa-color-cp-fmt-chev");
  fmtChev.innerHTML = faIcon(`${FA_SOLID} fa-chevron-down`);
  fmtBtn.appendChild(fmtChev);
  fmtBtn.addEventListener("click", () => {
    state.format = state.format === "hex" ? "rgb" : "hex";
    syncPopover();
  });
  const hexInput = el("input", "wa-color-cp-val");
  hexInput.type = "text";
  hexInput.addEventListener("change", () => {
    setFromColor(parseCssColor(hexInput.value.trim()));
    syncPopover();
    emit();
  });
  const rgbRow = el("div", "wa-color-cp-vals");
  rgbRow.style.display = "none";
  function rgbField(label) {
    const inp = el("input", null);
    inp.inputMode = "numeric";
    rgbRow.appendChild(inp);
    rgbRow.appendChild(el("span", null, { text: label }));
    return inp;
  }
  const rInput = rgbField("R");
  const gInput = rgbField("G");
  const bInput = rgbField("B");
  function commitRgb() {
    const c = {
      r: clampNum(parseInt(rInput.value, 10) || 0, 0, 255),
      g: clampNum(parseInt(gInput.value, 10) || 0, 0, 255),
      b: clampNum(parseInt(bInput.value, 10) || 0, 0, 255),
      a: state.a / 100,
    };
    setFromColor(c);
    syncPopover();
    emit();
  }
  rInput.addEventListener("change", commitRgb);
  gInput.addEventListener("change", commitRgb);
  bInput.addEventListener("change", commitRgb);
  formatRow.append(fmtBtn, hexInput, rgbRow);

  const hueRange = hue.range;
  const alphaRange = alpha.range;

  body.append(segWrap, gradWrap, sv, sliders, formatRow);
  root.append(hd, body);
  document.body.appendChild(root);
  popover = root;
  ui = {
    root,
    segWrap,
    segSolid,
    segGrad,
    gradWrap,
    gradTrack,
    angleRange,
    angleVal,
    swapBtn,
    stopLayer,
    hueRange,
    alphaRange,
    hueThumb: hue.thumb,
    alphaThumb: alpha.thumb,
    hexInput,
    fmtBtn,
    rgbRow,
    rInput,
    gInput,
    bInput,
  };

  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!state.open) return;
      const t = e.target;
      if (
        t?.closest?.(".wa-color-cp") ||
        t?.closest?.(".wa-color-swatch") ||
        t?.closest?.(".wa-color-row")
      ) {
        return;
      }
      closePopover();
    },
    true
  );

  function repositionIfOpen() {
    if (!state.open || !state.anchor) return;
    positionPopover(state.anchor.row || state.anchor.host || state.anchor.swatch);
  }
  window.addEventListener("resize", repositionIfOpen);
  window.addEventListener("scroll", repositionIfOpen, true);
}

/**
 * @param {HTMLElement} host .wa-field 容器
 * @param {{ allowGradient?: boolean, getValue: () => {mode,value}, onChange: (p) => void }} opts
 */
function mountColorField(host, opts) {
  if (!host) return;
  /* 已挂过且内容还在 → 跳过；内容被清空（例如面板重建）时允许重新挂载 */
  if (host.dataset.waColorBound && host.firstElementChild) return;
  host.dataset.waColorBound = "1";
  host.innerHTML = "";
  const row = el("div", "wa-color-row");
  const swatch = el("button", "wa-color-swatch", { type: "button" });
  const hexInput = el("input", "wa-color-hex");
  const anchor = { host: host, row: host, swatch: swatch, input: hexInput };

  function refresh() {
    const v = opts.getValue();
  if (v.mode === "gradient" && opts.allowGradient) {
      setSwatch(swatch, hexInput, v.value, true);
    } else {
      setSwatch(swatch, hexInput, v.value, false);
    }
  }

  swatch.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    openPopover(anchor, {
      allowGradient: !!opts.allowGradient,
      initial: opts.getValue(),
      onChange: (payload) => {
        opts.onChange(payload);
        refresh();
      },
    });
  });

  hexInput.addEventListener("change", () => {
    const v = hexInput.value.trim();
    if (/linear-gradient\(/i.test(v) && opts.allowGradient) {
      opts.onChange({ mode: "gradient", value: v });
    } else {
      opts.onChange({ mode: "solid", value: colorToCss(parseCssColor(v)) });
    }
    refresh();
  });

  row.append(swatch, hexInput);
  host.appendChild(row);
  fields.push({ host, refresh, opts });
  refresh();
}

function refreshAllColorFields() {
  fields.forEach((f) => f.refresh());
}

  function readInitial(host) {
    var raw = host.getAttribute("data-wa-color-value") || host.getAttribute("value") || "#13c7c2";
    if (/linear-gradient\(/i.test(raw)) return { mode: "gradient", value: raw };
    return { mode: "solid", value: raw };
  }

  function mountHost(host) {
    if (!host) return;
    var allowGradient = host.hasAttribute("data-wa-color-gradient");
    var current = readInitial(host);
    mountColorField(host, {
      allowGradient: allowGradient,
      getValue: function () {
        return current;
      },
      onChange: function (payload) {
        current = payload;
        host.setAttribute("data-wa-color-value", payload.value);
        host.dispatchEvent(
          new CustomEvent("wa-color-change", { bubbles: true, detail: payload })
        );
      },
    });
  }

  function bind(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll("[data-wa-color]").forEach(mountHost);
  }

  window.WA_COLOR = {
    bind: bind,
    mount: mountColorField,
    refresh: refreshAllColorFields,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bind();
    });
  } else {
    bind();
  }
})();
