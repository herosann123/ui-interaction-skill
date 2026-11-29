# 完整案例 · Moss 移动端浏览链路

> 同一份动态、同一组人、同一个详情内容；只改手势、语义、层级与性能。
> 在线试玩：https://herosann123.github.io/ui-interaction-skill/cases/moss-mobile/

## 改造前

![Before · desktop](screenshots/before-desktop.png)

**体检结果：42 项**（P0 1 / P1 21 / P2 20）

| 级别 | 代表问题 |
|---|---|
| P0 | 有大量动效，但没有 `prefers-reduced-motion` 降级 |
| P1 | 11 处 `div onclick`、自绘 modal、`touchmove + preventDefault`、无 `touch-action` / `pointercancel`、`transition: width` / `max-height`、默认 `opacity: 0` 的渐入、无 label 输入、`outline: none` |
| P2 | 30px backdrop blur、`transition: all`、`setInterval` 轮播、`max-height` 手风琴、`will-change: all`、`100vh`、13px 输入 |

## 改造后

![After · desktop](screenshots/after-desktop.png)

**体检结果：0 项**

- 列表 → 详情：`push/pop` 380ms，滚动归零，焦点回到来源卡片
- 左缘右滑返回：Pointer Events + `pan-y` + `pointercancel` + 速度阈值
- 下拉刷新：被动 touch 监听，不抢滚动；`aria-busy` 与成功状态
- 故事轨道：CSS scroll-snap，不再用 `setInterval` 自动翻页
- 通知行：滑动露出「已读 / 删除」，`touch-action` 与 `pointercancel` 由库处理
- 弹层：原生 `<dialog>` 底部抽屉，焦点陷阱、Esc、滚动锁免费获得
- 视觉：design-core editorial（奶油底、衬线标题、苔绿 accent）

## 手机端

| Before | After |
|---|---|
| ![Before · mobile](screenshots/before-mobile.png) | ![After · mobile](screenshots/after-mobile.png) |

详情页（390px）：

![After · detail](screenshots/after-detail-mobile.png)

## 具体改了什么

| # | 改造前 | 改造后 | 模式 / 规则 |
|---|---|---|---|
| 1 | 整个卡片 `div onclick`，详情用自绘 modal | `<a>` 打开详情 + 原生 `<dialog>` 评论抽屉 | a11y/clickable-div · a11y/custom-dialog |
| 2 | 关闭 modal 后焦点丢失、没有 Esc | 关闭后焦点回到来源卡片；Esc 关闭详情 | 焦点管理 |
| 3 | 手写 drag 关闭，没有 `touch-action` | `pan-y` + `pointercancel` + 速度阈值 | mobile/no-touch-action · mobile/no-pointercancel |
| 4 | `setInterval` 轮播 + 宽度进度动画 | CSS `scroll-snap` 横向轨道 | modern/custom-carousel · perf/interval-animation |
| 5 | `touchmove + preventDefault` 抢滚动 | 被动 touch 监听 + 52px 下拉阈值 | mobile/touch-hijack |
| 6 | div modal / click-outside 弹层 | 原生 `<dialog>` 底部抽屉 | a11y/custom-dialog · modern/custom-popover |
| 7 | 无 label 输入、13px、无焦点环 | label + 16px + `:focus-visible` | a11y/input-label · mobile/input-font-zoom |
| 8 | 30px blur / `transition: all` / `100vh` / 无降级 | 14–16px / transform + opacity / `100dvh` / reduced-motion | perf/blur-heavy · perf/layout-animation · a11y/reduced-motion |

## 为什么不是“重做一遍”

- 动态文案、作者、时间、点赞/评论数、通知内容全部保留。
- 只把不可访问 / 抢滚动的控件换成原生控件，把视觉套进 editorial tokens。
- 不新增营销区块、不编造评分，也不把移动端做成桌面页缩小版。

## 复现

```bash
node scripts/audit.mjs cases/moss-mobile/before.html
node scripts/audit.mjs cases/moss-mobile/after.html
node scripts/smoke.mjs --viewports 390,768,1280
node scripts/screenshot.mjs --in cases/moss-mobile/after.html --out cases/moss-mobile/screenshots/after-desktop.png --width 1280 --height 900
node scripts/screenshot.mjs --url "file:///$(pwd)/cases/moss-mobile/after.html#post-p1" --out cases/moss-mobile/screenshots/after-detail-mobile.png --width 390 --height 844 --mobile
```

快捷键：打开 `index.html` 后按 `1` Before · `2` After · `3` Split · `D` 390px · `N` 改动说明。

## 验收

- after 体检 0 项
- 390/768/1280 + reduced-motion 烟测通过
- 键盘可打开/关闭详情、点赞、收藏、评论、搜索
- Before / After 使用同一份动态与详情文案
- 左缘右滑、下拉刷新、snap 轨道、滑动行都可实际操作
