# CHANGELOG · Moss 移动端浏览链路

> 每次按用户反馈修改后追加一条；修改前把当前 `after.html` 复制到 `versions/after-vN.html`。

## v1 · 2026-11-29

- 从 `mobile-feed` + `mobile-detail` 合成完整链路；design-core editorial / normal / app
- 本次范围：列表→详情 push/pop、左缘滑动返回、下拉刷新、snap 轨道、滑动行、原生抽屉、控件语义、性能与 reduced-motion
- 对照壳：`index.html`（Before / After / Split）

### 改了什么

- 手写轮播 + `setInterval` → CSS scroll-snap 原生横滑
- 自绘 div modal → 原生 `<dialog>` 底部抽屉
- `div onclick` 卡片 / 点赞 / 导航 → `<a>` / `<button>` + `aria-pressed`
- 无 `touch-action` 的拖拽 → `pan-y` + `pointercancel` + 速度阈值
- 非被动 `touchmove` 抢滚动 → 被动 `touchstart/touchmove` 下拉刷新
- `transition: all` / width / max-height → transform / opacity
- 30px blur、`100vh`、无 reduced-motion → 14–16px、`100dvh`、降级

### 验证

- before 体检 42 项（P0 1 / P1 21 / P2 20）
- after 体检 0 项
- smoke 390/768/1280 + reduced-motion 通过
- 键盘可完成详情打开/返回、点赞、收藏、评论与筛选

## 待办

- [ ] `before.html` 已换成真实内容
- [ ] `after.html` 文案 / 品牌已替换
- [ ] 右侧改动说明已更新
- [ ] 跑 `node scripts/audit.mjs cases/moss-mobile/after.html`
- [ ] 检查 reduced-motion、键盘、390px 视口
