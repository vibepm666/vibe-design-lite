/**
 * Vanilla Calendar Pro 薄封装（对齐 Pro Admin 日期控件）
 * 路径：assets/customize/date-picker/
 * 依赖：./vanilla-calendar-pro/vanilla-calendar-pro.js
 *
 *   data-wa-date                 日期 DatePicker
 *   data-wa-date="range"         日期范围 RangePicker
 *   data-wa-date="multiple"      多选日 Multiple（逗号分隔）
 *   data-wa-date="week"          周选择（点周数/日；值：日起 ~ 日止）
 *   data-wa-date="month"         月选择 Month（YYYY-MM）
 *   data-wa-date="year"          年选择 Year（YYYY）
 *   data-wa-date="time"          时间 TimePicker
 *   data-wa-date="time-range"    时间范围（单框，值：HH:mm ~ HH:mm）
 *   data-wa-date="datetime"      日期时间 DateTime
 *   data-wa-date="datetime-range" 日期时间范围
 *
 *   可选边界（HTML 或 data）：min / max / data-wa-date-min / data-wa-date-max → VCP dateMin/dateMax
 *
 *   WA_DATEPICKER.bind() / setBounds(el, { min, max }) / syncSelected(el)
 */
(function () {
  "use strict";

  var MODES = {
    date: 1,
    range: 1,
    time: 1,
    "time-range": 1,
    datetime: 1,
    "datetime-range": 1,
    multiple: 1,
    week: 1,
    month: 1,
    year: 1,
  };

  var labelsZh = {
    application: "日历",
    navigation: "日历导航",
    arrowNext: { month: "下个月", year: "下一批年份", week: "下一周" },
    arrowPrev: { month: "上个月", year: "上一批年份", week: "上一周" },
    month: "选择月份，当前：",
    months: "月份列表",
    year: "选择年份，当前：",
    years: "年份列表",
    week: "星期",
    weekNumber: "周数",
    collapse: "收起为一周",
    expand: "展开整月",
    dates: "当月日期",
    selectingTime: "选择时间",
    inputHour: "时",
    inputMinute: "分",
    rangeHour: "小时滑块",
    rangeMinute: "分钟滑块",
    btnKeeping: "切换上午/下午，当前：",
  };

  function api() {
    return window.VanillaCalendarPro || null;
  }

  function currentTheme() {
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  }

  function modeOf(el) {
    var raw = (el.getAttribute("data-wa-date") || "").trim().toLowerCase();
    if (MODES[raw]) return raw;
    return "date";
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  /** 范围两端展开为逐日列表，供 VCP 打 middle 色带 */
  function expandRangeDates(start, end) {
    if (!start) return [];
    if (!end || end === start) return [start];
    var a = new Date(start + "T00:00:00");
    var b = new Date(end + "T00:00:00");
    if (isNaN(a.getTime()) || isNaN(b.getTime())) return [start, end];
    if (b < a) {
      var tmp = a;
      a = b;
      b = tmp;
    }
    var out = [];
    for (var cur = new Date(a); cur <= b; cur.setDate(cur.getDate() + 1)) {
      out.push(
        cur.getFullYear() + "-" + pad2(cur.getMonth() + 1) + "-" + pad2(cur.getDate())
      );
    }
    return out;
  }

  function normalizeTime(str, withSeconds) {
    var m = String(str || "").trim().match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/);
    if (!m) return withSeconds ? "00:00:00" : "00:00";
    var out = pad2(+m[1]) + ":" + pad2(+m[2]);
    if (withSeconds) out += ":" + pad2(m[3] ? +m[3] : 0);
    return out;
  }

  /** 统一成 YYYY-MM-DD；过滤 undefined / 非法值，避免拼出「undefined 12:00」 */
  function toISODate(v) {
    if (v == null || v === "") return "";
    if (Object.prototype.toString.call(v) === "[object Date]") {
      if (isNaN(v.getTime())) return "";
      return v.getFullYear() + "-" + pad2(v.getMonth() + 1) + "-" + pad2(v.getDate());
    }
    var m = String(v).trim().match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : "";
  }

  function pickRangeEnds(dates) {
    var list = (dates || []).map(toISODate).filter(Boolean);
    if (!list.length) return [];
    if (list.length === 1) return [list[0]];
    list.sort();
    return [list[0], list[list.length - 1]];
  }

  /** 无选中值时禁用「确定」 */
  function setOkEnabled(btn, enabled) {
    if (!btn) return;
    btn.disabled = !enabled;
    btn.setAttribute("aria-disabled", enabled ? "false" : "true");
    btn.classList.toggle("is-disabled", !enabled);
  }

  function formatDisplay(mode, dates, timeStr) {
    var time = timeStr || "";
    if (mode === "time") return time ? normalizeTime(time, true) : "";
    if (mode === "time-range") return time;
    if (mode === "multiple") {
      var seen = {};
      var list = (dates || [])
        .map(toISODate)
        .filter(Boolean)
        .filter(function (d) {
          if (seen[d]) return false;
          seen[d] = 1;
          return true;
        })
        .sort();
      return list.join(", ");
    }
    if (mode === "week") {
      var wEnds = pickRangeEnds(dates);
      if (wEnds.length >= 2) return wEnds[0] + " ~ " + wEnds[wEnds.length - 1];
      return wEnds[0] || "";
    }
    if (mode === "month") {
      if (timeStr && typeof timeStr === "object" && timeStr.year != null) {
        return timeStr.year + "-" + pad2(Number(timeStr.month) + 1);
      }
      var mDay = toISODate((dates && dates[0]) || "");
      return mDay ? mDay.slice(0, 7) : "";
    }
    if (mode === "year") {
      if (timeStr && typeof timeStr === "object" && timeStr.year != null) {
        return String(timeStr.year);
      }
      var yDay = toISODate((dates && dates[0]) || "");
      return yDay ? yDay.slice(0, 4) : "";
    }
    var ends = pickRangeEnds(dates);
    if (!ends.length) return "";
    if (mode === "datetime") {
      return ends[0] + (time ? " " + normalizeTime(time, false) : "");
    }
    if (mode === "datetime-range") {
      var tStart =
        (timeStr && timeStr.start) ||
        (typeof timeStr === "string" ? timeStr : "") ||
        "";
      var tEnd = (timeStr && timeStr.end) || tStart;
      if (ends.length < 2) {
        return ends[0] + (tStart ? " " + normalizeTime(tStart, true) : "");
      }
      return (
        ends[0] +
        (tStart ? " " + normalizeTime(tStart, true) : "") +
        " ~ " +
        ends[1] +
        (tEnd ? " " + normalizeTime(tEnd, true) : "")
      );
    }
    if (mode === "range" || ends.length > 1) {
      return ends[0] + " ~ " + ends[ends.length - 1];
    }
    return ends[0];
  }

  function parseInitial(mode, value) {
    var v = (value || "").trim();
    var out = { dates: [], time: "", timeRange: null };
    if (!v) return out;

    if (mode === "time") {
      out.time = normalizeTime(v, true);
      out.dates = [todayISO()];
      return out;
    }
    if (mode === "time-range") {
      var parts = v.split("~").map(function (s) {
        return s.trim();
      });
      out.timeRange = {
        start: normalizeTime(parts[0] || "00:00:00", true),
        end: normalizeTime(parts[1] || parts[0] || "00:00:00", true),
      };
      out.time = out.timeRange.start;
      out.dates = [todayISO()];
      return out;
    }
    if (mode === "multiple") {
      out.dates = v
        .split(/[,，、\s]+/)
        .map(function (s) {
          return toISODate(s.trim());
        })
        .filter(Boolean);
      return out;
    }
    if (mode === "month") {
      var ym = v.match(/^(\d{4})-(\d{1,2})$/);
      if (ym) {
        out.year = Number(ym[1]);
        out.month = Number(ym[2]) - 1;
        out.dates = [ym[1] + "-" + pad2(Number(ym[2])) + "-01"];
      }
      return out;
    }
    if (mode === "year") {
      var yy = v.match(/^(\d{4})$/);
      if (yy) {
        out.year = Number(yy[1]);
        out.month = 0;
        out.dates = [yy[1] + "-01-01"];
      }
      return out;
    }
    if ((mode === "week" || mode === "range" || mode === "datetime-range") && v.indexOf("~") >= 0) {
      if (mode === "week") {
        var wSegs = v.split("~").map(function (s) {
          return s.trim();
        });
        out.dates = wSegs.map(toISODate).filter(Boolean);
        return out;
      }
    }
    if ((mode === "range" || mode === "datetime-range") && v.indexOf("~") >= 0) {
      var segs = v.split("~").map(function (s) {
        return s.trim();
      });
      out.dates = segs.map(function (s) {
        return toISODate(s);
      }).filter(Boolean);
      if (mode === "datetime-range") {
        out.timeRange = {
          start: segs[0].length > 10 ? normalizeTime(segs[0].replace(/^\S+\s+/, ""), true) : "00:00:00",
          end:
            segs[1] && segs[1].length > 10
              ? normalizeTime(segs[1].replace(/^\S+\s+/, ""), true)
              : "00:00:00",
        };
        out.time = out.timeRange.start;
      }
      return out;
    }
    var one = toISODate(v);
    if (one) out.dates = [one];
    if ((mode === "datetime" || mode === "datetime-range") && v.length > 10) {
      out.time = normalizeTime(v.slice(one ? 11 : 0), mode === "datetime-range");
    }
    return out;
  }

  function markTimeOnly(self) {
    var main = calendarRoot(self);
    if (main) main.classList.add("wa-vc--time");
  }

  /** inputMode 下 hide 后 context.mainElement 可能回落到 input，只认「本实例」日历根。
   *  禁止 querySelector 全局抢第一个打开的面板（多实例 resize 会把 A 的面板对齐到 B）。 */
  function calendarRoot(self) {
    var input = self && self.context && self.context.inputElement;
    if (input && input._waVcPopup && document.contains(input._waVcPopup)) {
      return input._waVcPopup;
    }
    var main = self && self.context && self.context.mainElement;
    if (main && main !== input && (main.getAttribute("data-vc") === "calendar" || main.classList.contains("vc"))) {
      if (input) input._waVcPopup = main;
      return main;
    }
    return null;
  }

  /** 面板左缘对齐选择框；底部不够则向上展开。
   *  不因面板过宽而左推（双月 ~560px 时左推会跑到其它控件上）；宁可右侧溢出。 */
  function alignPanelToField(self) {
    var input = self && self.context && self.context.inputElement;
    var main = calendarRoot(self);
    if (!input || !main) return;
    if (main.hasAttribute("data-vc-calendar-hidden")) return;
    input._waVcPopup = main;
    var box = input.closest(".wa-field") || input;
    var apply = function () {
      var root = calendarRoot(self) || main;
      if (!root || root === input) return;
      if (root.hasAttribute("data-vc-calendar-hidden")) return;
      var rect = box.getBoundingClientRect();
      var gap = 4;
      var panelH = root.offsetHeight || 320;
      var spaceBelow = window.innerHeight - rect.bottom;
      var spaceAbove = rect.top;
      var openUp = spaceBelow < panelH + gap && spaceAbove > spaceBelow;
      /* 始终贴字段左缘；仅避免冲出视口左边界 */
      var left = rect.left + window.scrollX;
      if (left < window.scrollX + 8) left = window.scrollX + 8;
      var top;
      if (openUp) {
        top = rect.top + window.scrollY - panelH - gap;
        if (top < window.scrollY + 8) top = window.scrollY + 8;
        root.dataset.vcPosition = "top";
      } else {
        top = rect.bottom + window.scrollY + gap;
        root.dataset.vcPosition = "bottom";
      }
      root.style.left = left + "px";
      root.style.top = top + "px";
      root.style.right = "auto";
      root.style.transform = "none";
    };
    apply();
    requestAnimationFrame(function () {
      apply();
      requestAnimationFrame(apply);
    });
  }

  /** 窗口尺寸/滚动变化时重对齐。VCP 自带 resize 会按视口左推，须在其后覆盖。 */
  var alignOpenTimer = 0;
  function realignOpenDatePanels() {
    var run = function () {
      document.querySelectorAll("[data-wa-date]").forEach(function (el) {
        var self = el._waDatepicker;
        if (!self || !self.context) return;
        /* 只用本字段缓存的面板，避免关着的实例误拿到别人打开的日历 */
        var root = el._waVcPopup;
        if (!root || !document.contains(root)) return;
        if (root.hasAttribute("data-vc-calendar-hidden")) return;
        alignPanelToField(self);
      });
    };
    run();
    requestAnimationFrame(function () {
      run();
      window.clearTimeout(alignOpenTimer);
      alignOpenTimer = window.setTimeout(run, 0);
    });
  }

  function viewType(main) {
    return (main && main.getAttribute("data-vc-type")) || "default";
  }

  function formatHeaderTitle(main) {
    if (!main) return;

    main.querySelectorAll(".vc-month, [data-vc='month']").forEach(function (monthBtn) {
      var mi = monthBtn.getAttribute("data-vc-month");
      /* 年月面板隐藏交给 CSS（data-vc-type），禁止改 display/hidden，避免返回日视图时闪一下 */
      monthBtn.style.removeProperty("display");
      monthBtn.removeAttribute("hidden");
      monthBtn.removeAttribute("aria-hidden");
      if (mi != null && mi !== "") {
        var num = pad2(Number(mi) + 1);
        if (monthBtn.textContent !== num) monthBtn.textContent = num;
      } else {
        var raw = (monthBtn.textContent || "").trim();
        var map = {
          "一月": "01", "二月": "02", "三月": "03", "四月": "04",
          "五月": "05", "六月": "06", "七月": "07", "八月": "08",
          "九月": "09", "十月": "10", "十一月": "11", "十二月": "12",
          "1": "01", "2": "02", "3": "03", "4": "04",
          "5": "05", "6": "06", "7": "07", "8": "08", "9": "09",
        };
        if (map[raw] && monthBtn.textContent !== map[raw]) monthBtn.textContent = map[raw];
        else if (/^\d$/.test(raw)) monthBtn.textContent = pad2(Number(raw));
        else {
          var mNum = raw.match(/^(\d{1,2})月$/);
          if (mNum) monthBtn.textContent = pad2(Number(mNum[1]));
        }
      }
    });
    main.querySelectorAll(".vc-year, [data-vc='year']").forEach(function (yearBtn) {
      var yi = yearBtn.getAttribute("data-vc-year");
      /* 年面板头：当前网格可见范围 xxxx ~ xxxx（比单年更合理） */
      if (viewType(main) === "year") {
        var years = [];
        main.querySelectorAll(
          ".vc-years__year, [data-vc-years-year], button[data-vc-years-year]"
        ).forEach(function (cell) {
          var y =
            cell.getAttribute("data-vc-years-year") ||
            cell.getAttribute("data-vc-year") ||
            (cell.textContent || "").trim();
          var n = Number(y);
          if (isFinite(n)) years.push(n);
        });
        if (years.length) {
          var minY = Math.min.apply(null, years);
          var maxY = Math.max.apply(null, years);
          var range = minY + " ~ " + maxY;
          if (yearBtn.textContent !== range) yearBtn.textContent = range;
          return;
        }
      }
      if (yi && yearBtn.textContent !== String(yi)) yearBtn.textContent = String(yi);
    });

    /* 月份网格：数字 locale 补「月」文案 */
    main.querySelectorAll(".vc-months__month, [data-vc-months-month], button[data-vc-months-month]").forEach(function (btn) {
      var idx = btn.getAttribute("data-vc-months-month");
      var label =
        idx != null && idx !== ""
          ? String(Number(idx) + 1) + "月"
          : /^\d{1,2}$/.test((btn.textContent || "").trim())
            ? (btn.textContent || "").trim() + "月"
            : "";
      if (label && btn.textContent !== label) btn.textContent = label;
    });

    /* 图标由 CSS mask 绘制，清空文案避免叠字 */
    main.querySelectorAll(".vc-arrow, [data-vc-arrow], .wa-vc-nav").forEach(function (btn) {
      if (btn.childNodes.length === 1 && btn.firstChild.nodeType === 3) {
        btn.textContent = "";
      } else if (!btn.querySelector("svg, i, img") && (btn.textContent || "").trim()) {
        btn.textContent = "";
      }
    });

    /* 年面板隐藏注入钮交给 CSS；清掉可能残留的 inline display */
    main.querySelectorAll(".wa-vc-nav").forEach(function (btn) {
      btn.style.removeProperty("display");
    });

    /* Arco：日一二三四五六 */
    main.querySelectorAll(".vc-week__day, [data-vc-week-day]").forEach(function (node) {
      var t = (node.textContent || "").trim();
      if (!t) return;
      var next = t.replace(/^周/, "").replace(/星期/, "");
      if (next !== t) node.textContent = next;
    });
  }

  function shiftYear(self, delta) {
    if (!self || typeof self.set !== "function") return;
    var ctx = self.context || {};
    var year = Number(ctx.selectedYear);
    var month = Number(ctx.selectedMonth);
    if (!isFinite(year)) return;
    self.set({
      selectedYear: year + delta,
      selectedMonth: isFinite(month) ? month : 0,
    });
  }

  /**
   * 注入翻年钮。self.set 换年会整棵重绘 header，旧钮销毁后丢失 :hover 会闪一下；
   * 点击前记下方向，重绘后给新钮加 is-armed，样式等同 hover，直到 mouseleave。
   */
  function makeYearBtn(self, main, delta) {
    var isPrev = delta < 0;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "wa-vc-nav " + (isPrev ? "wa-vc-nav--year-prev" : "wa-vc-nav--year-next");
    btn.setAttribute("aria-label", isPrev ? "上一年" : "下一年");
    btn.textContent = "";
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (main) main.dataset.waVcArmYear = isPrev ? "prev" : "next";
      shiftYear(self, delta);
    });
    btn.addEventListener("mouseleave", function () {
      btn.classList.remove("is-armed");
      if (main) delete main.dataset.waVcArmYear;
    });
    return btn;
  }

  function applyYearNavArm(main) {
    if (!main) return;
    var arm = main.dataset.waVcArmYear;
    var prev = main.querySelector(".wa-vc-nav--year-prev");
    var next = main.querySelector(".wa-vc-nav--year-next");
    if (prev) prev.classList.toggle("is-armed", arm === "prev");
    if (next) next.classList.toggle("is-armed", arm === "next");
  }

  /** 月份面板：在「当前列」header 左右补 «» 翻年 */
  function ensureMonthYearArrows(self, main) {
    var grid = main.querySelector(".vc-months, [data-vc='months'], .vc-years, [data-vc='years']");
    var col = grid && grid.closest(".vc-column, [data-vc='column']");
    var header =
      (col && col.querySelector(".vc-header, [data-vc='header']")) ||
      main.querySelector(".vc-header, [data-vc='header']");
    if (!header) return;
    if (!header.querySelector(".wa-vc-nav--year-prev")) {
      header.insertBefore(makeYearBtn(self, main, -1), header.firstChild);
    }
    if (!header.querySelector(".wa-vc-nav--year-next")) {
      header.appendChild(makeYearBtn(self, main, 1));
    }
    applyYearNavArm(main);
  }

  /** 双月范围进月/年视图时，标记并隐藏非当前列 */
  function syncRangeMonthYearColumns(main) {
    var type = viewType(main);
    var cols = main.querySelectorAll(".vc-column, [data-vc='column']");
    if (!cols.length) return;
    var keepSel =
      type === "year"
        ? ".vc-years, [data-vc='years']"
        : type === "month"
          ? ".vc-months, [data-vc='months']"
          : "";
    cols.forEach(function (col) {
      if (!keepSel) {
        col.classList.remove("wa-vc-column--idle");
        return;
      }
      if (col.querySelector(keepSel)) col.classList.remove("wa-vc-column--idle");
      else col.classList.add("wa-vc-column--idle");
    });
  }

  function scheduleChrome(self, options) {
    /* VCP 切年/月视图会异步重绘，单次 rAF 不够，多拍补字形与数字月 */
    [0, 16, 48, 120].forEach(function (ms) {
      setTimeout(function () {
        ensureChrome(self, options);
      }, ms);
    });
  }

  function watchViewType(self, options) {
    var main = calendarRoot(self);
    if (!main || main.dataset.waVcWatch === "1") return;
    main.dataset.waVcWatch = "1";
    var obs = new MutationObserver(function () {
      scheduleChrome(self, options);
    });
    /* 只盯视图类型，避免注入年钮时 childList 死循环 */
    obs.observe(main, {
      attributes: true,
      attributeFilter: ["data-vc-type"],
    });
  }

  function ensureChrome(self, options) {
    var main = calendarRoot(self);
    if (!main) return;
    var input = self && self.context && self.context.inputElement;
    if (input) input._waVcPopup = main;
    if (options && options.timeOnly) {
      markTimeOnly(self);
      return;
    }

    watchViewType(self, options);

    var type = viewType(main);
    var gridView = type === "year" || type === "month";
    var headers = main.querySelectorAll(".vc-header, [data-vc='header']");
    var controls = main.querySelector(".vc-controls, [data-vc='controls']");

    syncRangeMonthYearColumns(main);

    /* 年/月网格：补箭头字形；月视图官方无翻页钮，注入 «» 切年 */
    if (gridView) {
      if (type === "month") {
        ensureMonthYearArrows(self, main);
      }
      formatHeaderTitle(main);
      main.querySelectorAll(".wa-vc-datetime-side, .wa-vc-dtr-footer").forEach(function (n) {
        n.style.display = "none";
      });
      return;
    }
    main.querySelectorAll(".wa-vc-datetime-side, .wa-vc-dtr-footer").forEach(function (n) {
      n.style.display = "";
    });

    /* 左右成组：避免单月顶栏 « » 相对面板左右间距不一致 */
    function groupYearMonthNav(host) {
      if (!host) return;
      if (!host.querySelector(".wa-vc-nav--year-prev")) {
        host.insertBefore(makeYearBtn(self, main, -1), host.firstChild);
      }
      if (!host.querySelector(".wa-vc-nav--year-next")) {
        host.appendChild(makeYearBtn(self, main, 1));
      }
      var yPrev = host.querySelector(".wa-vc-nav--year-prev");
      var yNext = host.querySelector(".wa-vc-nav--year-next");
      var mPrev = host.querySelector(".vc-arrow_prev, [data-vc-arrow='prev']");
      var mNext = host.querySelector(".vc-arrow_next, [data-vc-arrow='next']");
      var left = host.querySelector(".wa-vc-nav-group--left");
      var right = host.querySelector(".wa-vc-nav-group--right");
      if (!left) {
        left = document.createElement("div");
        left.className = "wa-vc-nav-group wa-vc-nav-group--left";
        host.insertBefore(left, host.firstChild);
      }
      if (!right) {
        right = document.createElement("div");
        right.className = "wa-vc-nav-group wa-vc-nav-group--right";
        host.appendChild(right);
      }
      if (yPrev) left.appendChild(yPrev);
      if (mPrev) left.appendChild(mPrev);
      if (mNext) right.appendChild(mNext);
      if (yNext) right.appendChild(yNext);
    }

    /* 双月：月箭头在绝对层 .vc-controls；单月：挂在 header */
    if (controls) {
      groupYearMonthNav(controls);
    } else if (headers.length) {
      groupYearMonthNav(headers[0]);
    }
    applyYearNavArm(main);

    if (options && options.datetime) {
      if (!main.querySelector(".wa-vc-footer")) {
        var dtFoot = document.createElement("div");
        dtFoot.className = "wa-vc-footer";
        main.appendChild(dtFoot);
      }
      ensureDatetimeSide(self, options);
    } else if (options && options.datetimeRange) {
      ensureDatetimeRangeFooter(self, options);
    } else if (options && options.showToday) {
      if (!main.querySelector(".wa-vc-footer")) {
        var footer = document.createElement("div");
        footer.className = "wa-vc-footer";
        var todayBtn = document.createElement("button");
        todayBtn.type = "button";
        todayBtn.className = "wa-vc-footer__today";
        todayBtn.textContent = "今天";
        todayBtn.addEventListener("click", function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          if (typeof options.onToday === "function") options.onToday(self);
        });
        footer.appendChild(todayBtn);
        main.appendChild(footer);
      }
    } else {
      /* 非 DatePicker：去掉误挂的「今天」条 */
      var staleToday = main.querySelector(".wa-vc-footer__today");
      if (staleToday) {
        var staleFoot = staleToday.closest(".wa-vc-footer");
        if (staleFoot && !staleFoot.classList.contains("wa-vc-footer--datetime")) {
          staleFoot.remove();
        }
      }
    }

    formatHeaderTitle(main);
  }

  function parseHms(str) {
    var n = normalizeTime(str, true);
    var p = n.split(":");
    return { h: +p[0] || 0, m: +p[1] || 0, s: +p[2] || 0 };
  }

  function formatHms(h, m, s, withSeconds) {
    var out = pad2(h) + ":" + pad2(m);
    if (withSeconds) out += ":" + pad2(s);
    return out;
  }

  function hideNativeTime(main) {
    if (!main) return;
    main.querySelectorAll(".vc-time, [data-vc='time']").forEach(function (node) {
      node.style.display = "none";
      node.setAttribute("hidden", "hidden");
    });
  }

  function fillTimeCol(list, max) {
    list.innerHTML = "";
    for (var i = 0; i <= max; i++) {
      var li = document.createElement("li");
      li.className = "wa-time-panel__cell";
      li.setAttribute("data-value", String(i));
      li.textContent = pad2(i);
      list.appendChild(li);
    }
    /* 去掉底部 spacer：滚到底不再出现大片空白 */
  }

  var TIME_COL_TOP_GAP = 6;

  function cellOffsetInCol(col, cell) {
    return cell.getBoundingClientRect().top - col.getBoundingClientRect().top + col.scrollTop;
  }

  /** 尽量贴顶；受 maxScroll 限制，末项不会留下底部空区 */
  function scrollTimeCellToTop(col, cell, smooth) {
    if (!col || !cell) return;
    var top = Math.max(0, cellOffsetInCol(col, cell) - TIME_COL_TOP_GAP);
    var max = Math.max(0, col.scrollHeight - col.clientHeight);
    if (top > max) top = max;
    if (smooth && typeof col.scrollTo === "function") {
      col.scrollTo({ top: top, behavior: "smooth" });
    } else {
      col.scrollTop = top;
    }
  }

  function bindTimeColResize(col) {
    if (!col || col.dataset.waTimeResize === "1" || typeof ResizeObserver === "undefined") return;
    col.dataset.waTimeResize = "1";
    var ro = new ResizeObserver(function () {
      if (window.WA_OVERLAY_SCROLLBAR && typeof WA_OVERLAY_SCROLLBAR.refresh === "function") {
        WA_OVERLAY_SCROLLBAR.refresh(col);
      }
    });
    ro.observe(col);
  }

  /**
   * 绑定浮层滚动条。scrollEl 为真正 overflow 的节点；
   * hostEl 若不同（DateTime 外层壳），滑块用 absolute 贴壳，手感与 Time 面板一致。
   */
  function bindColOverlay(scrollEl, hostEl) {
    if (!scrollEl) return;
    scrollEl.querySelectorAll(".wa-time-panel__spacer").forEach(function (n) {
      n.remove();
    });
    var host = hostEl || scrollEl;
    if (window.WA_OVERLAY_SCROLLBAR && typeof WA_OVERLAY_SCROLLBAR.bind === "function") {
      WA_OVERLAY_SCROLLBAR.bind(scrollEl, host);
    }
    bindTimeColResize(scrollEl);
  }

  /** DateTime / 通用：找列内真正的滚动盒 */
  function timeColScrollEl(col) {
    if (!col) return null;
    return col.classList.contains("wa-time-panel__scroll")
      ? col
      : col.querySelector(".wa-time-panel__scroll") || col;
  }

  function refreshColOverlay(col) {
    if (window.WA_OVERLAY_SCROLLBAR && typeof WA_OVERLAY_SCROLLBAR.refresh === "function") {
      WA_OVERLAY_SCROLLBAR.refresh(col);
    }
  }

  function syncTimeColActive(col, value, picked, scrollToTop) {
    var active = null;
    col.querySelectorAll(".wa-time-panel__cell").forEach(function (cell) {
      var on = !!picked && Number(cell.getAttribute("data-value")) === value;
      cell.classList.toggle("is-active", on);
      if (on) active = cell;
    });
    if (active && scrollToTop) {
      /* 与点选一致：柔和贴顶 */
      scrollTimeCellToTop(col, active, true);
      window.setTimeout(function () {
        refreshColOverlay(col);
      }, 280);
    }
  }

  /** 截图3：DateTime = 左日历 + 右侧时分列 + 此刻/确定 */
  function ensureDatetimeSide(self, options) {
    var main = calendarRoot(self);
    if (!main || !options || !options.datetime) return;
    main.classList.add("wa-vc--datetime");
    hideNativeTime(main);

    var state = options.dtState;
    if (!state) return;

    /* 左栏：把头+日历包进同一列，右侧才能跟它等高；重绘后把散落节点收回 */
    var body = main.querySelector(".wa-vc-datetime-body");
    var left = main.querySelector(".wa-vc-datetime-main");
    if (!body) {
      body = document.createElement("div");
      body.className = "wa-vc-datetime-body";
      left = document.createElement("div");
      left.className = "wa-vc-datetime-main";
      body.appendChild(left);
      var footPlace0 = main.querySelector(".wa-vc-footer, .wa-vc-dtr-footer");
      if (footPlace0) main.insertBefore(body, footPlace0);
      else main.appendChild(body);
    }
    if (!left) {
      left = document.createElement("div");
      left.className = "wa-vc-datetime-main";
      body.insertBefore(left, body.firstChild);
    }
    Array.prototype.slice.call(main.children).forEach(function (child) {
      if (child === body) return;
      if (child.classList && (child.classList.contains("wa-vc-footer") || child.classList.contains("wa-vc-dtr-footer"))) return;
      if (child.classList && child.classList.contains("vc-controls")) return;
      if (child.getAttribute && child.getAttribute("data-vc") === "controls") return;
      if (child.classList && child.classList.contains("wa-vc-datetime-side")) return;
      left.appendChild(child);
    });

    var side = body.querySelector(".wa-vc-datetime-side") || main.querySelector(".wa-vc-datetime-side");
    /* 旧结构（滚动盒=列壳）迁成壳 + 内层 scroll，与 Time 面板滚动手感一致 */
    if (side) {
      side.querySelectorAll("[data-unit]").forEach(function (shell) {
        if (shell.querySelector(".wa-time-panel__scroll")) return;
        var list = shell.querySelector(".wa-time-panel__list");
        if (!list) return;
        shell.className = "wa-vc-datetime-side__col";
        shell.removeAttribute("data-wa-overlay-scroll");
        var scroll = document.createElement("div");
        scroll.className = "wa-time-panel__scroll";
        scroll.setAttribute("data-wa-overlay-scroll", "");
        shell.appendChild(scroll);
        scroll.appendChild(list);
        delete shell.dataset.waDateReadyBound;
      });
    }
    if (!side) {
      side = document.createElement("div");
      side.className = "wa-vc-datetime-side";
      side.innerHTML =
        '<div class="wa-vc-datetime-side__title">选择时间</div>' +
        '<div class="wa-vc-datetime-side__cols">' +
        '<div class="wa-vc-datetime-side__col" data-unit="h">' +
        '<div class="wa-time-panel__scroll" data-wa-overlay-scroll><ul class="wa-time-panel__list"></ul></div></div>' +
        '<div class="wa-vc-datetime-side__col" data-unit="m">' +
        '<div class="wa-time-panel__scroll" data-wa-overlay-scroll><ul class="wa-time-panel__list"></ul></div></div>' +
        "</div>";
      fillTimeCol(side.querySelector('[data-unit="h"] .wa-time-panel__list'), 23);
      fillTimeCol(side.querySelector('[data-unit="m"] .wa-time-panel__list'), 59);
      body.appendChild(side);
      /* host=列壳：轨道 absolute 贴壳内，勿 pin 到 body（否则拖滚动条=点外侧 → 面板被关） */
      side.querySelectorAll(".wa-vc-datetime-side__col").forEach(function (shell) {
        shell.dataset.waOverlayHost = "shell";
        bindColOverlay(timeColScrollEl(shell), shell);
      });
      window.requestAnimationFrame(function () {
        side.querySelectorAll(".wa-time-panel__scroll").forEach(refreshColOverlay);
      });
      side.addEventListener("click", function (ev) {
        var cell = ev.target.closest(".wa-time-panel__cell");
        if (!cell) return;
        var shell = cell.closest("[data-unit]");
        var scrollEl = timeColScrollEl(shell);
        var unit = shell && shell.getAttribute("data-unit");
        var v = Number(cell.getAttribute("data-value"));
        if (unit === "h") {
          state.draft.h = v;
          state.picked.h = true;
        }
        if (unit === "m") {
          state.draft.m = v;
          state.picked.m = true;
        }
        syncTimeColActive(scrollEl, v, true, false);
        scrollTimeCellToTop(scrollEl, cell, true);
        window.setTimeout(function () {
          refreshColOverlay(scrollEl);
        }, 280);
      });
    } else {
      side.querySelectorAll(".wa-vc-datetime-side__col").forEach(function (shell) {
        var scrollEl = timeColScrollEl(shell);
        /* 曾误绑 pin→body 的实例：每次 ensure 若 host 不对则重绑到列壳 */
        if (shell.dataset.waOverlayHost !== "shell") {
          shell.dataset.waDateReadyBound = "1";
          shell.dataset.waOverlayHost = "shell";
          bindColOverlay(scrollEl, shell);
        } else {
          refreshColOverlay(scrollEl);
        }
      });
    }

    var foot = main.querySelector(".wa-vc-footer");
    if (foot && !foot.classList.contains("wa-vc-footer--datetime")) {
      foot.classList.add("wa-vc-footer--datetime");
      foot.innerHTML =
        '<button type="button" class="wa-vc-footer__now">此刻</button>' +
        '<button type="button" class="wa-vc-footer__ok" disabled aria-disabled="true">确定</button>';
      foot.addEventListener("click", function (ev) {
        if (ev.target.closest(".wa-vc-footer__now")) {
          var d = new Date();
          var iso = todayISO();
          state.draft = { h: d.getHours(), m: d.getMinutes(), s: 0 };
          state.picked = { h: true, m: true };
          state.scrollPending = true;
          self.set({
            selectedDates: [iso],
            selectedYear: d.getFullYear(),
            selectedMonth: d.getMonth(),
          });
          /* set 会重绘；等布局后再柔和滚到当前时分（与点选相同） */
          window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () {
              var root = calendarRoot(self);
              var sideNow = root && root.querySelector(".wa-vc-datetime-side");
              if (!sideNow) return;
              sideNow.querySelectorAll(".wa-vc-datetime-side__col").forEach(function (shell) {
                var unit = shell.getAttribute("data-unit");
                var val = unit === "h" ? state.draft.h : state.draft.m;
                var scrollEl = timeColScrollEl(shell);
                syncTimeColActive(scrollEl, val, true, false);
                var active = scrollEl && scrollEl.querySelector(".wa-time-panel__cell.is-active");
                if (active) scrollTimeCellToTop(scrollEl, active, true);
              });
              state.scrollPending = false;
              setOkEnabled(foot.querySelector(".wa-vc-footer__ok"), true);
            });
          });
          return;
        }
        var okBtn = ev.target.closest(".wa-vc-footer__ok");
        if (okBtn) {
          if (okBtn.disabled) return;
          var dtEnds = pickRangeEnds(self.context.selectedDates || []);
          if (!dtEnds.length) return;
          var t = formatHms(state.draft.h, state.draft.m, 0, false);
          var input = self.context.inputElement;
          if (input) {
            input.value = formatDisplay("datetime", dtEnds, t);
            input.dispatchEvent(new Event("change", { bubbles: true }));
          }
          self.hide();
        }
      });
    }

    /* 重绘后只同步高亮；此刻的 smooth 滚动交给按钮回调里的 rAF */
    side.querySelectorAll(".wa-vc-datetime-side__col").forEach(function (shell) {
      var unit = shell.getAttribute("data-unit");
      var val = unit === "h" ? state.draft.h : state.draft.m;
      syncTimeColActive(timeColScrollEl(shell), val, !!state.picked[unit], false);
    });
    if (foot) {
      setOkEnabled(
        foot.querySelector(".wa-vc-footer__ok"),
        pickRangeEnds(self.context.selectedDates || []).length > 0 || !!state.scrollPending
      );
    }
  }

  /** 截图4：DateTimeRange = 双月 + 底部起止日期时间 + 确定 */
  function ensureDatetimeRangeFooter(self, options) {
    var main = calendarRoot(self);
    if (!main || !options || !options.datetimeRange) return;
    main.classList.add("wa-vc--dtr");
    hideNativeTime(main);

    var state = options.dtrState;
    if (!state) return;

    /* 去掉「今天」条，换成 dtr footer */
    var old = main.querySelector(".wa-vc-footer:not(.wa-vc-dtr-footer)");
    if (old) old.remove();

    var bar = main.querySelector(".wa-vc-dtr-footer");
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "wa-vc-dtr-footer";
      bar.innerHTML =
        '<div class="wa-vc-dtr-slot" data-slot="start">' +
        '<span class="wa-vc-dtr-slot__date" data-part="date">' +
        '<i class="fa-regular fa-calendar wa-vc-dtr-slot__icon" aria-hidden="true"></i>' +
        '<span class="wa-vc-dtr-slot__date-text">开始日期</span></span>' +
        '<button type="button" class="wa-vc-dtr-slot__time" data-part="time">00:00:00</button>' +
        "</div>" +
        '<span class="wa-vc-dtr-sep" aria-hidden="true">~</span>' +
        '<div class="wa-vc-dtr-slot" data-slot="end">' +
        '<span class="wa-vc-dtr-slot__date" data-part="date">' +
        '<i class="fa-regular fa-calendar wa-vc-dtr-slot__icon" aria-hidden="true"></i>' +
        '<span class="wa-vc-dtr-slot__date-text">结束日期</span></span>' +
        '<button type="button" class="wa-vc-dtr-slot__time" data-part="time">00:00:00</button>' +
        "</div>" +
        '<button type="button" class="wa-vc-footer__ok wa-vc-dtr-ok" disabled aria-disabled="true">确定</button>' +
        '<div class="wa-vc-dtr-pop" hidden>' +
        '<div class="wa-vc-dtr-pop__title">选择时间</div>' +
        '<div class="wa-vc-datetime-side__cols wa-vc-dtr-pop__cols">' +
        '<div class="wa-time-panel__col" data-unit="h" data-wa-overlay-scroll><ul class="wa-time-panel__list"></ul></div>' +
        '<div class="wa-time-panel__col" data-unit="m" data-wa-overlay-scroll><ul class="wa-time-panel__list"></ul></div>' +
        '<div class="wa-time-panel__col" data-unit="s" data-wa-overlay-scroll><ul class="wa-time-panel__list"></ul></div>' +
        "</div>" +
        '<div class="wa-vc-dtr-pop__footer">' +
        '<button type="button" class="wa-vc-footer__now wa-vc-dtr-pop__now">此刻</button>' +
        '<button type="button" class="wa-vc-footer__ok wa-vc-dtr-pop__ok">确定</button>' +
        "</div></div>";
      main.appendChild(bar);
      var pop = bar.querySelector(".wa-vc-dtr-pop");
      fillTimeCol(pop.querySelector('[data-unit="h"] .wa-time-panel__list'), 23);
      fillTimeCol(pop.querySelector('[data-unit="m"] .wa-time-panel__list'), 59);
      fillTimeCol(pop.querySelector('[data-unit="s"] .wa-time-panel__list'), 59);
      /* 打开弹层时再绑滚动条（host=pop），避免 fixed 轨道挡住日历点击 */

      bar.addEventListener("click", function (ev) {
        var timeBtn = ev.target.closest(".wa-vc-dtr-slot__time");
        if (timeBtn) {
          var slot = timeBtn.closest("[data-slot]");
          state.editing = slot && slot.getAttribute("data-slot");
          pop.hidden = false;
          positionDtrPop(pop, bar, slot);
          if (!pop.dataset.waOverlayBound) {
            pop.dataset.waOverlayBound = "1";
            pop.dataset.waOverlayHost = "pop";
            pop.querySelectorAll(".wa-time-panel__col").forEach(function (col) {
              bindColOverlay(col, pop);
            });
          } else {
            pop.querySelectorAll(".wa-time-panel__col").forEach(refreshColOverlay);
          }
          var draft = state.editing === "end" ? state.end : state.start;
          var picked = state.editing === "end" ? state.pickedEnd : state.pickedStart;
          pop.querySelectorAll(".wa-time-panel__col").forEach(function (col) {
            var unit = col.getAttribute("data-unit");
            var val = unit === "h" ? draft.h : unit === "m" ? draft.m : draft.s;
            syncTimeColActive(col, val, !!picked[unit], true);
          });
          return;
        }
        var cell = ev.target.closest(".wa-vc-dtr-pop .wa-time-panel__cell");
        if (cell) {
          var col = cell.closest("[data-unit]");
          var unit = col && col.getAttribute("data-unit");
          var v = Number(cell.getAttribute("data-value"));
          var draft2 = state.editing === "end" ? state.end : state.start;
          var picked2 = state.editing === "end" ? state.pickedEnd : state.pickedStart;
          if (unit === "h") {
            draft2.h = v;
            picked2.h = true;
          }
          if (unit === "m") {
            draft2.m = v;
            picked2.m = true;
          }
          if (unit === "s") {
            draft2.s = v;
            picked2.s = true;
          }
          syncTimeColActive(col, v, true, false);
          scrollTimeCellToTop(col, cell, true);
          renderDtrFooter(bar, self, state);
          return;
        }
        if (ev.target.closest(".wa-vc-dtr-pop__now")) {
          var now = new Date();
          var draftNow = state.editing === "end" ? state.end : state.start;
          var pickedNow = state.editing === "end" ? state.pickedEnd : state.pickedStart;
          draftNow.h = now.getHours();
          draftNow.m = now.getMinutes();
          draftNow.s = now.getSeconds();
          pickedNow.h = true;
          pickedNow.m = true;
          pickedNow.s = true;
          pop.querySelectorAll(".wa-time-panel__col").forEach(function (col) {
            var u = col.getAttribute("data-unit");
            var valN = u === "h" ? draftNow.h : u === "m" ? draftNow.m : draftNow.s;
            syncTimeColActive(col, valN, true, false);
            var active = col.querySelector(".wa-time-panel__cell.is-active");
            if (active) scrollTimeCellToTop(col, active, true);
          });
          renderDtrFooter(bar, self, state);
          return;
        }
        if (ev.target.closest(".wa-vc-dtr-pop__ok")) {
          pop.hidden = true;
          state.editing = null;
          renderDtrFooter(bar, self, state);
          return;
        }
        var dtrOk = ev.target.closest(".wa-vc-dtr-ok");
        if (dtrOk) {
          if (dtrOk.disabled) return;
          var ends = pickRangeEnds(self.context.selectedDates || state.dates || []);
          if (ends.length < 2 && state.dates && state.dates.length >= 2) {
            ends = pickRangeEnds(state.dates);
          }
          if (ends.length < 2) return;
          state.dates = ends.slice();
          var input = self.context.inputElement;
          if (input) {
            input.value = formatDisplay("datetime-range", ends, {
              start: formatHms(state.start.h, state.start.m, state.start.s, true),
              end: formatHms(state.end.h, state.end.m, state.end.s, true),
            });
            input.dispatchEvent(new Event("change", { bubbles: true }));
          }
          self.hide();
        }
      });
    }

    /* 旧 DOM 补分隔符 / 标题 / 此刻·确定 */
    if (!bar.querySelector(".wa-vc-dtr-sep")) {
      var endSlot = bar.querySelector('[data-slot="end"]');
      if (endSlot) {
        var sep = document.createElement("span");
        sep.className = "wa-vc-dtr-sep";
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "~";
        endSlot.parentNode.insertBefore(sep, endSlot);
      }
    }
    var existingPop = bar.querySelector(".wa-vc-dtr-pop");
    if (existingPop) {
      if (!existingPop.querySelector(".wa-vc-dtr-pop__title")) {
        var title = document.createElement("div");
        title.className = "wa-vc-dtr-pop__title";
        title.textContent = "选择时间";
        existingPop.insertBefore(title, existingPop.firstChild);
      }
      var popFoot = existingPop.querySelector(".wa-vc-dtr-pop__footer");
      if (!popFoot) {
        popFoot = document.createElement("div");
        popFoot.className = "wa-vc-dtr-pop__footer";
        popFoot.innerHTML =
          '<button type="button" class="wa-vc-footer__now wa-vc-dtr-pop__now">此刻</button>' +
          '<button type="button" class="wa-vc-footer__ok wa-vc-dtr-pop__ok">确定</button>';
        existingPop.appendChild(popFoot);
      } else if (!popFoot.querySelector(".wa-vc-dtr-pop__now")) {
        var nowBtn = document.createElement("button");
        nowBtn.type = "button";
        nowBtn.className = "wa-vc-footer__now wa-vc-dtr-pop__now";
        nowBtn.textContent = "此刻";
        popFoot.insertBefore(nowBtn, popFoot.firstChild);
      }
      /* 用 host=pop 重绑，清掉曾挂到 body 的 fixed 轨道（会挡住日历点击） */
      if (existingPop.dataset.waOverlayHost !== "pop") {
        existingPop.querySelectorAll(".wa-time-panel__col").forEach(function (col) {
          bindColOverlay(col, existingPop);
        });
        existingPop.dataset.waOverlayHost = "pop";
        existingPop.dataset.waOverlayBound = "1";
      }
    }

    renderDtrFooter(bar, self, state);
  }

  /** 时间弹层贴到当前编辑的起/止槽位上方 */
  function positionDtrPop(pop, bar, slot) {
    if (!pop || !bar) return;
    pop.classList.toggle("wa-vc-dtr-pop--end", !!(slot && slot.getAttribute("data-slot") === "end"));
    pop.style.left = "";
    pop.style.right = "";
    if (!slot) {
      pop.style.left = "12px";
      return;
    }
    var barRect = bar.getBoundingClientRect();
    var slotRect = slot.getBoundingClientRect();
    var popW = pop.offsetWidth || 180;
    var pad = 12;
    var left;
    if (slot.getAttribute("data-slot") === "end") {
      left = slotRect.right - barRect.left - popW;
    } else {
      left = slotRect.left - barRect.left;
    }
    if (left < pad) left = pad;
    var maxLeft = Math.max(pad, barRect.width - popW - pad);
    if (left > maxLeft) left = maxLeft;
    pop.style.left = left + "px";
  }

  function renderDtrFooter(bar, self, state) {
    if (!bar) return;
    var ends = pickRangeEnds(
      (self.context && self.context.selectedDates) || state.dates || []
    );
    if (ends.length >= 2) state.dates = ends.slice();
    else if (ends.length === 1) state.dates = [ends[0]];
    var startDate = ends[0] || "开始日期";
    var endDate = ends.length >= 2 ? ends[1] : "结束日期";
    var startEl = bar.querySelector('[data-slot="start"] [data-part="date"] .wa-vc-dtr-slot__date-text');
    var endEl = bar.querySelector('[data-slot="end"] [data-part="date"] .wa-vc-dtr-slot__date-text');
    var startT = bar.querySelector('[data-slot="start"] [data-part="time"]');
    var endT = bar.querySelector('[data-slot="end"] [data-part="time"]');
    if (startEl) startEl.textContent = startDate;
    if (endEl) endEl.textContent = endDate;
    if (startT) startT.textContent = formatHms(state.start.h, state.start.m, state.start.s, true);
    if (endT) endT.textContent = formatHms(state.end.h, state.end.m, state.end.s, true);
    setOkEnabled(bar.querySelector(".wa-vc-dtr-ok"), ends.length >= 2);
  }

  /** Arco / 参考：三列时分秒 + 此刻 / 确定（time / time-range） */
  function enhanceTimeOnly(el, mode) {
    el.dataset.waDateReady = "1";
    el.setAttribute("type", "text");
    el.setAttribute("autocomplete", "off");
    el.setAttribute("readonly", "readonly");
    if (!el.getAttribute("data-placeholder") && el.placeholder) {
      el.setAttribute("data-placeholder", el.placeholder);
    }

    var withSeconds = true;
    var initial = parseInitial(mode, el.value);
    var timeRangeState = initial.timeRange || { start: "00:00:00", end: "00:00:00" };
    var timeRangeStep = "start";
    var draft = parseHms(
      mode === "time-range"
        ? timeRangeState.start
        : initial.time || el.value || "00:00:00"
    );

    var panel = document.createElement("div");
    panel.className = "wa-time-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "选择时间");
    panel.hidden = true;
    panel.innerHTML =
      '<div class="wa-time-panel__cols" role="group">' +
      '<div class="wa-time-panel__col" data-unit="h" data-wa-overlay-scroll><ul class="wa-time-panel__list"></ul></div>' +
      '<div class="wa-time-panel__col" data-unit="m" data-wa-overlay-scroll><ul class="wa-time-panel__list"></ul></div>' +
      '<div class="wa-time-panel__col" data-unit="s" data-wa-overlay-scroll><ul class="wa-time-panel__list"></ul></div>' +
      "</div>" +
      '<div class="wa-time-panel__footer">' +
      '<button type="button" class="wa-time-panel__now">此刻</button>' +
      '<button type="button" class="wa-time-panel__ok" disabled aria-disabled="true">确定</button>' +
      "</div>";
    document.body.appendChild(panel);

    /* 默认不选中；点选 / 此刻后才高亮 */
    var picked = { h: false, m: false, s: false };
    var colNodes = panel.querySelectorAll(".wa-time-panel__col");

    function fillCol(unit, max) {
      var list = panel.querySelector('[data-unit="' + unit + '"] .wa-time-panel__list');
      fillTimeCol(list, max);
      list.querySelectorAll(".wa-time-panel__cell").forEach(function (li) {
        li.tabIndex = -1;
      });
    }
    fillCol("h", 23);
    fillCol("m", 59);
    fillCol("s", 59);

    function bindOverlayScroll() {
      Array.prototype.forEach.call(colNodes, function (col) {
        bindColOverlay(col);
      });
    }
    function refreshOverlayScroll() {
      Array.prototype.forEach.call(colNodes, function (col) {
        refreshColOverlay(col);
      });
    }
    bindOverlayScroll();

    function syncOkEnabled() {
      setOkEnabled(
        panel.querySelector(".wa-time-panel__ok"),
        !!(picked.h || picked.m || picked.s)
      );
    }

    function syncActive(opts) {
      opts = opts || {};
      ["h", "m", "s"].forEach(function (unit) {
        var val = unit === "h" ? draft.h : unit === "m" ? draft.m : draft.s;
        var col = panel.querySelector('[data-unit="' + unit + '"]');
        var active = null;
        col.querySelectorAll(".wa-time-panel__cell").forEach(function (cell) {
          var on = !!picked[unit] && Number(cell.getAttribute("data-value")) === val;
          cell.classList.toggle("is-active", on);
          if (on) active = cell;
        });
        if (opts.resetScroll) {
          col.scrollTop = 0;
        } else if (active && opts.scrollToTop) {
          scrollTimeCellToTop(col, active, true);
        } else if (active && opts.scrollToActive !== false) {
          var top = cellOffsetInCol(col, active);
          var max = Math.max(0, col.scrollHeight - col.clientHeight);
          if (top < col.scrollTop) col.scrollTop = top;
          else if (top + active.offsetHeight > col.scrollTop + col.clientHeight) {
            col.scrollTop = Math.min(max, top + active.offsetHeight - col.clientHeight);
          }
        }
      });
      syncOkEnabled();
      if (opts.scrollToTop) window.setTimeout(refreshOverlayScroll, 280);
      else refreshOverlayScroll();
    }

    function placePanel() {
      var box = el.closest(".wa-field") || el;
      var rect = box.getBoundingClientRect();
      var gap = 4;
      var panelH = panel.offsetHeight || 280;
      var spaceBelow = window.innerHeight - rect.bottom;
      var spaceAbove = rect.top;
      var openUp = spaceBelow < panelH + gap && spaceAbove > spaceBelow;
      panel.style.left = Math.max(8, rect.left + window.scrollX) + "px";
      if (openUp) {
        var top = rect.top + window.scrollY - panelH - gap;
        panel.style.top = Math.max(window.scrollY + 8, top) + "px";
      } else {
        panel.style.top = rect.bottom + window.scrollY + gap + "px";
      }
      refreshOverlayScroll();
    }

    function show() {
      if (mode === "time-range") {
        timeRangeStep = "start";
        draft = parseHms(timeRangeState.start);
        el.placeholder = "请选择开始时间";
      } else {
        draft = parseHms(el.value || "00:00:00");
      }
      picked = { h: false, m: false, s: false };
      panel.hidden = false;
      placePanel();
      requestAnimationFrame(function () {
        placePanel();
        syncActive({ resetScroll: true });
      });
    }

    function hide() {
      panel.hidden = true;
      refreshOverlayScroll();
    }

    function commitOk() {
      var str = formatHms(draft.h, draft.m, draft.s, withSeconds);
      if (mode === "time-range") {
        if (timeRangeStep === "start") {
          timeRangeState.start = str;
          timeRangeStep = "end";
          draft = parseHms(timeRangeState.end || str);
          el.value = timeRangeState.start + " ~ ";
          el.placeholder = "请选择结束时间";
          picked = { h: false, m: false, s: false };
          syncActive({ resetScroll: true });
          return;
        }
        timeRangeState.end = str;
        timeRangeStep = "start";
        el.value = timeRangeState.start + " ~ " + timeRangeState.end;
        if (el.getAttribute("data-placeholder")) {
          el.placeholder = el.getAttribute("data-placeholder");
        }
        el.dispatchEvent(new Event("change", { bubbles: true }));
        hide();
        return;
      }
      el.value = str;
      el.dispatchEvent(new Event("change", { bubbles: true }));
      hide();
    }

    panel.addEventListener("click", function (ev) {
      var cell = ev.target.closest(".wa-time-panel__cell");
      if (cell) {
        var col = cell.closest("[data-unit]");
        var unit = col && col.getAttribute("data-unit");
        var v = Number(cell.getAttribute("data-value"));
        if (unit === "h") {
          draft.h = v;
          picked.h = true;
        }
        if (unit === "m") {
          draft.m = v;
          picked.m = true;
        }
        if (unit === "s") {
          draft.s = v;
          picked.s = true;
        }
        syncActive({ scrollToTop: true });
        return;
      }
      if (ev.target.closest(".wa-time-panel__now")) {
        var d = new Date();
        draft = { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
        picked = { h: true, m: true, s: true };
        syncActive({ scrollToTop: true });
        return;
      }
      var timeOk = ev.target.closest(".wa-time-panel__ok");
      if (timeOk) {
        if (timeOk.disabled) return;
        commitOk();
      }
    });

    el.addEventListener("click", function (ev) {
      ev.preventDefault();
      show();
    });
    el.addEventListener("focus", function () {
      show();
    });

    document.addEventListener("mousedown", function (ev) {
      if (panel.hidden) return;
      if (panel.contains(ev.target) || el === ev.target || (el.closest(".wa-field") || el).contains(ev.target)) {
        return;
      }
      hide();
    });
    window.addEventListener("resize", function () {
      if (!panel.hidden) placePanel();
    });

    var apiObj = {
      show: show,
      hide: hide,
      set: function (patch) {
        if (patch && patch.selectedTime != null) {
          draft = parseHms(patch.selectedTime);
          if (mode === "time" && el.value) el.value = formatHms(draft.h, draft.m, draft.s, withSeconds);
        }
      },
    };
    el._waDatepicker = apiObj;
    el._waDateMode = mode;
    el._waTimePanel = panel;

    var field = el.closest(".wa-field");
    if (field && field.dataset.waDateFieldBound !== "1") {
      field.dataset.waDateFieldBound = "1";
      field.addEventListener("click", function (ev) {
        if (ev.target.closest("[data-wa-field-clear]")) return;
        if (ev.target === el) return;
        show();
      });
      var clearBtn = field.querySelector("[data-wa-field-clear]");
      if (clearBtn) {
        clearBtn.addEventListener("click", function () {
          timeRangeStep = "start";
          timeRangeState = { start: "00:00:00", end: "00:00:00" };
          draft = { h: 0, m: 0, s: 0 };
          el.value = "";
          if (el.getAttribute("data-placeholder")) {
            el.placeholder = el.getAttribute("data-placeholder");
          }
          el.dispatchEvent(new Event("change", { bubbles: true }));
          hide();
        });
      }
    }
  }

  function enhance(el) {
    if (!el || el.dataset.waDateReady === "1") return;
    var mode = modeOf(el);
    if (mode === "time" || mode === "time-range") {
      enhanceTimeOnly(el, mode);
      return;
    }

    var VCP = api();
    if (!VCP || !VCP.Calendar) {
      console.warn("[WA_DATEPICKER] 未找到 VanillaCalendarPro.Calendar，请先引入 vendor 脚本");
      return;
    }
    el.dataset.waDateReady = "1";
    el.setAttribute("type", "text");
    el.setAttribute("autocomplete", "off");
    el.setAttribute("readonly", "readonly");

    var isRange = mode === "range" || mode === "datetime-range";
    var isMulti = mode === "multiple";
    var isWeek = mode === "week";
    var isMonth = mode === "month";
    var isYear = mode === "year";
    var isDual = isRange;
    var withTime = mode === "datetime" || mode === "datetime-range";
    var timeOnly = false;
    var initial = parseInitial(mode, el.value);
    var timeRangeState = initial.timeRange || { start: "00:00", end: "00:00" };
    var timeRangeStep = "start";

    function datesFromWeekEls(dateEls) {
      return Array.prototype.map
        .call(dateEls || [], function (node) {
          return node.getAttribute("data-vc-date");
        })
        .filter(Boolean)
        .sort();
    }

    function applyWeekSelection(self, dateEls) {
      var dates = datesFromWeekEls(dateEls);
      if (!dates.length) return;
      var ends = [dates[0], dates[dates.length - 1]];
      self.set({ selectedDates: expandRangeDates(ends[0], ends[1]) });
      el.value = formatDisplay("week", ends, "");
      el.dispatchEvent(new Event("change", { bubbles: true }));
      self.hide();
    }

    var calType = isMonth ? "month" : isYear ? "year" : isDual ? "multiple" : "default";
    var datesMode = isMonth || isYear
      ? false
      : isRange || isWeek
        ? "multiple-ranged"
        : isMulti
          ? "multiple"
          : "single";

    var opts = {
      inputMode: true,
      openOnFocus: true,
      positionToInput: "left",
      /* VCP 要 months/weekdays 的 long+short；数字月避免「十二月→12」闪一下 */
      locale: {
        months: {
          short: ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"],
          long: ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"],
        },
        weekdays: {
          short: ["日", "一", "二", "三", "四", "五", "六"],
          long: ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"],
        },
      },
      firstWeekday: 0,
      selectedTheme: currentTheme(),
      themeAttrDetect: "",
      labels: labelsZh,
      type: calType,
      displayMonthsCount: isDual ? 2 : 1,
      monthsToSwitch: 1,
      /* time-only 仍用 single：VCP 在 selectionDatesMode:false 时不渲染时间条 */
      selectionDatesMode: datesMode,
      /* false：范围中间日打 middle，才能铺色带（Arco 连续选中条） */
      enableEdgeDatesOnly: false,
      /* 仅多选允许再点取消；单日/范围点选应直接落值，避免选中态与输入框脱节 */
      enableDateToggle: isMulti,
      enableWeekNumbers: isWeek,
      selectionMonthsMode: isYear || timeOnly ? false : true,
      /* 月选择仍允许点年份切换；年选择不进月格 */
      selectionYearsMode: timeOnly ? false : true,
      selectedWeekends: [0],
      onInit: function (self) {
        ensureChrome(self, chromeOpts);
      },
      onUpdate: function (self) {
        /* VCP 重绘会清掉注入年钮与箭头文案，需重装 */
        ensureChrome(self, chromeOpts);
        /* 内容变高后复测是否需要向上展开 */
        alignPanelToField(self);
      },
      onClickTitle: function (self) {
        /* 年选择已在年网格：点标题会切视图导致抖动，直接忽略 */
        if (isYear) return;
        scheduleChrome(self, chromeOpts);
      },
      onClickMonth: function (self) {
        scheduleChrome(self, chromeOpts);
        if (!isMonth) return;
        el.value = formatDisplay("month", [], {
          year: self.context.selectedYear,
          month: self.context.selectedMonth,
        });
        el.dispatchEvent(new Event("change", { bubbles: true }));
        self.hide();
      },
      onClickYear: function (self) {
        scheduleChrome(self, chromeOpts);
        if (!isYear) return;
        el.value = formatDisplay("year", [], { year: self.context.selectedYear });
        el.dispatchEvent(new Event("change", { bubbles: true }));
        self.hide();
      },
      onClickArrow: function () {
        /* 翻月由 onUpdate → ensureChrome；此处再 schedule 会叠多次重绘，按钮易闪 */
      },
      onClickWeekNumber: isWeek
        ? function (self, _num, _year, dateEls) {
            applyWeekSelection(self, dateEls);
          }
        : undefined,
      onClickDate: isWeek
        ? function (self, event) {
            var cell = event && event.target && event.target.closest("[data-vc-date]");
            if (!cell) return;
            var weekNum = cell.getAttribute("data-vc-date-week-number");
            if (weekNum == null || weekNum === "") return;
            var root = calendarRoot(self) || (self.context && self.context.mainElement);
            if (!root) return;
            var same = root.querySelectorAll(
              '[data-vc-date-week-number="' + weekNum + '"]'
            );
            applyWeekSelection(self, same);
          }
        : undefined,
      onChangeToInput: function (self) {
        var dates = self.context.selectedDates || [];
        var time = self.context.selectedTime || "";
        if (mode === "time-range") {
          var norm = normalizeTime(time, false);
          if (timeRangeStep === "start") {
            timeRangeState.start = norm;
            timeRangeStep = "end";
            el.value = timeRangeState.start + " ~ ";
            el.placeholder = "请选择结束时间";
            return;
          }
          timeRangeState.end = norm;
          timeRangeStep = "start";
          el.value = timeRangeState.start + " ~ " + timeRangeState.end;
          el.placeholder = el.getAttribute("data-placeholder") || "开始时间 ~ 结束时间";
          el.dispatchEvent(new Event("change", { bubbles: true }));
          self.hide();
          return;
        }
        /* datetime / datetime-range：等确定再写入，日历点选只刷新 chrome */
        if (mode === "datetime" || mode === "datetime-range") {
          if (mode === "datetime-range") {
            var picked = pickRangeEnds(dates);
            if (picked.length) dtrState.dates = picked;
          }
          scheduleChrome(self, chromeOpts);
          return;
        }
        /* week / month / year：由专用点击回调写值 */
        if (isWeek || isMonth || isYear) {
          scheduleChrome(self, chromeOpts);
          return;
        }
        el.value = formatDisplay(mode, dates, time);
        if (isMulti) {
          el.title = el.value || "";
        }
        /* 先收起再 change，避免业务侧 clamp 改值时面板仍开着、选中态与输入框不一致 */
        if (mode === "date" && dates.length) self.hide();
        if (mode === "time" && time) self.hide();
        if (isRange && dates.length >= 2 && mode === "range") self.hide();
        el.dispatchEvent(new Event("change", { bubbles: true }));
        /* multiple：点选切换，不自动收起；过长靠 CSS 省略 + title 悬停全文 */
      },
      onShow: function (self) {
        ensureChrome(self, chromeOpts);
        alignPanelToField(self);
        if (mode === "time-range") {
          timeRangeStep = "start";
          el.placeholder = "请选择开始时间";
        }
      },
    };

    var dtState = {
      draft: parseHms(initial.time || "00:00"),
      picked: { h: false, m: false },
    };
    var dtrState = {
      start: parseHms((initial.timeRange && initial.timeRange.start) || initial.time || "00:00:00"),
      end: parseHms((initial.timeRange && initial.timeRange.end) || "00:00:00"),
      pickedStart: { h: false, m: false, s: false },
      pickedEnd: { h: false, m: false, s: false },
      editing: "start",
      dates: pickRangeEnds(initial.dates),
    };

    var chromeOpts = {
      timeOnly: timeOnly,
      showToday: mode === "date",
      datetime: mode === "datetime",
      datetimeRange: mode === "datetime-range",
      dtState: dtState,
      dtrState: dtrState,
      onToday: function (self) {
        var iso = todayISO();
        var d = new Date();
        var patch = {
          selectedDates: isRange ? [iso] : [iso],
          selectedYear: d.getFullYear(),
          selectedMonth: d.getMonth(),
        };
        self.set(patch);
        if (mode === "date") {
          el.value = formatDisplay(mode, [iso], "");
          el.dispatchEvent(new Event("change", { bubbles: true }));
          self.hide();
        } else if (mode === "range") {
          el.value = formatDisplay(mode, [iso], "");
          el.dispatchEvent(new Event("change", { bubbles: true }));
        }
      },
    };

    /* datetime 用侧栏列，不再挂 VCP 滑块 */

    if (isMonth || isYear) {
      if (initial.year != null) opts.selectedYear = initial.year;
      if (initial.month != null) opts.selectedMonth = initial.month;
      if (initial.dates.length) opts.selectedDates = [initial.dates[0]];
    } else if (initial.dates.length) {
      opts.selectedDates =
        (isRange || isWeek) && initial.dates.length >= 2
          ? expandRangeDates(initial.dates[0], initial.dates[initial.dates.length - 1])
          : initial.dates;
    } else if (timeOnly) opts.selectedDates = [todayISO()];
    if (initial.time) opts.selectedTime = initial.time;
    else if (mode === "time-range") opts.selectedTime = timeRangeState.start;

    if (!el.getAttribute("data-placeholder") && el.placeholder) {
      el.setAttribute("data-placeholder", el.placeholder);
    }
    if (isMulti && el.value) el.title = el.value;

    var boundMin =
      el.getAttribute("data-wa-date-min") || el.getAttribute("min") || "";
    var boundMax =
      el.getAttribute("data-wa-date-max") || el.getAttribute("max") || "";
    if (boundMin) opts.dateMin = boundMin;
    if (boundMax) opts.dateMax = boundMax;

    var cal = new VCP.Calendar(el, opts);
    cal.init();
    el._waDatepicker = cal;
    el._waDateMode = mode;

    var field = el.closest(".wa-field");
    if (field && field.dataset.waDateFieldBound !== "1") {
      field.dataset.waDateFieldBound = "1";
      field.addEventListener("click", function (ev) {
        if (ev.target.closest("[data-wa-field-clear]")) return;
        if (ev.target === el) return;
        if (el._waDatepicker) el._waDatepicker.show();
      });
      var clearBtn = field.querySelector("[data-wa-field-clear]");
      if (clearBtn) {
        clearBtn.addEventListener("click", function () {
          if (!el._waDatepicker) return;
          timeRangeStep = "start";
          timeRangeState = { start: "00:00", end: "00:00" };
          /* 定制 DateTime / DateTimeRange：一并清草稿时间，避免清空后面板仍显示旧时分秒 */
          dtState.draft = { h: 0, m: 0, s: 0 };
          dtState.picked = { h: false, m: false };
          dtState.scrollPending = false;
          dtrState.start = { h: 0, m: 0, s: 0 };
          dtrState.end = { h: 0, m: 0, s: 0 };
          dtrState.pickedStart = { h: false, m: false, s: false };
          dtrState.pickedEnd = { h: false, m: false, s: false };
          dtrState.editing = null;
          dtrState.dates = [];
          var clearPatch = {
            selectedDates: timeOnly ? [todayISO()] : [],
          };
          if (timeOnly || withTime) {
            clearPatch.selectedTime = mode === "datetime-range" || mode === "time-range" ? "00:00:00" : "00:00";
          }
          el._waDatepicker.set(clearPatch);
          var popup = el._waVcPopup;
          if (popup) {
            if (mode === "datetime") {
              popup.querySelectorAll(".wa-vc-datetime-side__col").forEach(function (shell) {
                var unit = shell.getAttribute("data-unit");
                syncTimeColActive(timeColScrollEl(shell), 0, false, false);
                var scrollEl = timeColScrollEl(shell);
                if (scrollEl) scrollEl.scrollTop = 0;
              });
              var dtOk = popup.querySelector(".wa-vc-footer--datetime .wa-vc-footer__ok");
              setOkEnabled(dtOk, false);
            }
            if (mode === "datetime-range") {
              var dtrBar = popup.querySelector(".wa-vc-dtr-footer");
              var dtrPop = dtrBar && dtrBar.querySelector(".wa-vc-dtr-pop");
              if (dtrPop) dtrPop.hidden = true;
              if (dtrBar) renderDtrFooter(dtrBar, el._waDatepicker, dtrState);
            }
          }
          el.value = "";
          el.removeAttribute("title");
          if (el.getAttribute("data-placeholder")) {
            el.placeholder = el.getAttribute("data-placeholder");
          }
          el.dispatchEvent(new Event("change", { bubbles: true }));
          if (typeof el._waDatepicker.hide === "function") el._waDatepicker.hide();
        });
      }
    }
  }

  function bind(scope) {
    var root = scope && scope.querySelectorAll ? scope : document;
    root.querySelectorAll("[data-wa-date]").forEach(enhance);
  }

  /** 同步 min/max 到已挂载实例（仪表盘起止互斥等） */
  function setBounds(el, bounds) {
    if (!el || !el._waDatepicker || typeof el._waDatepicker.set !== "function") return;
    bounds = bounds || {};
    var patch = {};
    if (bounds.min != null && bounds.min !== "") {
      el.setAttribute("min", bounds.min);
      el.setAttribute("data-wa-date-min", bounds.min);
      patch.dateMin = bounds.min;
    } else if (bounds.min === "") {
      el.removeAttribute("min");
      el.removeAttribute("data-wa-date-min");
      patch.dateMin = "1970-01-01";
    }
    if (bounds.max != null && bounds.max !== "") {
      el.setAttribute("max", bounds.max);
      el.setAttribute("data-wa-date-max", bounds.max);
      patch.dateMax = bounds.max;
    } else if (bounds.max === "") {
      el.removeAttribute("max");
      el.removeAttribute("data-wa-date-max");
      patch.dateMax = "2470-12-31";
    }
    if (Object.keys(patch).length) el._waDatepicker.set(patch);
  }

  /** 按输入框当前值回写日历选中（业务 clamp 后纠偏） */
  function syncSelected(el) {
    if (!el || !el._waDatepicker || typeof el._waDatepicker.set !== "function") return;
    var mode = el._waDateMode || "date";
    if (mode !== "date" && mode !== "datetime") return;
    var initial = parseInitial(mode, el.value);
    var dates = initial.dates && initial.dates.length ? [initial.dates[0]] : [];
    var patch = { selectedDates: dates };
    if (dates[0]) {
      var d = new Date(dates[0] + "T00:00:00");
      if (!isNaN(d.getTime())) {
        patch.selectedYear = d.getFullYear();
        patch.selectedMonth = d.getMonth();
      }
    }
    el._waDatepicker.set(patch);
  }

  window.WA_DATEPICKER = {
    bind: bind,
    realign: realignOpenDatePanels,
    setBounds: setBounds,
    syncSelected: syncSelected,
  };

  window.addEventListener("resize", realignOpenDatePanels);
  window.addEventListener("scroll", realignOpenDatePanels, true);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", realignOpenDatePanels);
    window.visualViewport.addEventListener("scroll", realignOpenDatePanels);
  }

  window.addEventListener("wa-theme-change", function (ev) {
    var theme = ev.detail && ev.detail.dark ? "dark" : "light";
    document.querySelectorAll("[data-wa-date]").forEach(function (el) {
      if (el._waDatepicker && typeof el._waDatepicker.set === "function") {
        el._waDatepicker.set({ selectedTheme: theme });
      }
    });
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bind();
    });
  } else {
    bind();
  }
})();
