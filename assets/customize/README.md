# Lite 定制组件

相对 `assets/common` 通用控件，这里放**自研封装 + 第三方上游**的定制组件。每组件一目录，可含主题皮与 `*/` 上游库。

```text
customize/
  README.md                 ← 本说明
  date-picker/              ← 定制日期（Vanilla Calendar Pro）
    date-picker.js
    wa-theme.css
    vanilla-calendar-pro/   ← 上游 js/css（升级时整文件替换）
```

后期新增组件时：在本目录下新建 `<name>/`，并在下方清单补一行。

## 清单

| 目录 | 说明 | 入口 |
|------|------|------|
| `date-picker/` | 定制日期（VCP 封装） | `data-wa-date` / `WA_DATEPICKER` |

---

## date-picker

| `data-wa-date` | 对照 / 说明 |
|----------------|-------------|
| （空） | DatePicker |
| `range` | RangePicker |
| `multiple` | 多选日（值：`YYYY-MM-DD, …`） |
| `week` | 周选择（点周数或日；值：`日起 ~ 日止`） |
| `month` | 月选择（`YYYY-MM`） |
| `year` | 年选择（`YYYY`） |
| `time` | TimePicker |
| `time-range` | TimeRange（两次选时） |
| `datetime` | DateTime |
| `datetime-range` | DateTimeRange |

页面引入顺序（相对本组件目录）：

1. `vanilla-calendar-pro/vanilla-calendar-pro.css`
2. `wa-theme.css`
3. `vanilla-calendar-pro/vanilla-calendar-pro.js`
4. `date-picker.js`

升级上游：只替换 `date-picker/vanilla-calendar-pro/` 内官方 js/css，不要动 `wa-theme.css` / `date-picker.js`。  
上游：https://vanilla-calendar.pro/ · https://github.com/uvarov-frontend/vanilla-calendar-pro · v3.4.2

**本地补丁（升级后须重打）**：官方按 `Math.ceil` 只渲 5/6 周，少一周时底部会空一截。已在上游 js 两处改为固定 **6 周**（日格 `y=6`、周数列 `d=6`），用下月 outside 日铺满；搜索原串 `y=Math.ceil(v/7)` / `d=Math.ceil((t+n)/7)` 可核对是否丢失。

### 维护备注

本组件以 **VCP 外挂封装 + `wa-theme.css` 主题皮** 交付；上表十种形态**已全部挂在** `components.html`「定制时间组件」分组。  
**功能范围收口**：不 fork 覆盖上游、**不再扩**季度 Quarter / 快捷区间侧栏 / 系统化 min·max API。  
**不是代码冻结**：已上橱窗形态上的定位、闪烁、主题皮等 bug / 观感仍可修（例如翻年 `.is-armed`、日期区 6 行占位）。

原因简述：

- 要对齐 Arco / Pro Admin 的交互与观感，补丁成本高（定位、双月、DateTime 侧栏、DTR 底栏、resize 等），文件体积也不小。
- 在 Lite「纯静态、不引 Vue/Arco」约束下，这是可落地的折中；若强对齐完整日期体系，长期更应评估成熟组件库或降对齐标准，而不是无限扩功能打磨 VCP 皮。

已知可接受边界（不作为近期功能扩展）：

- 未封装：季度选择、快捷区间侧栏、系统化 min/max 禁用日 API。
- 周选择基于 VCP 周数列 + 整周高亮，不是 Arco WeekPicker 的「周单位」标题文案。
- 双月面板宽于视口时允许右侧溢出（避免为塞进视口而把面板左推到其它字段上）。

回归时优先看：各模式打开/选定/确定、月年面板往返、周数点击、连续翻月/翻年是否闪、窗口 resize 后面板是否仍贴**当前**输入框（多实例勿串台；禁止全局 `querySelector` 抢第一个打开面板）。
