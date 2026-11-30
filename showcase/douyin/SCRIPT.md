# 30 秒抖音展示片 · 分镜 / 文案 / 重跑

> 成片（含 AI 旁白）：`douyin-showcase.mp4`（1080×1920 / 30fps / 30s / H.264 + AAC）
> 无旁白版：`douyin-showcase-music.mp4` · 旁白：`assets/voice.m4a`
> 封面：`cover.png`（1080×1920）
> 设计规范：`design.md` · 返修：`REVIEW.md` · 字幕：`captions.srt`
> 关键帧 / 样片 / QA：

```bash
node scripts/reel.mjs --in showcase/douyin/index.html --stills "1.8,5.6,9.8,13.4,18.6,24.2" --contact-sheet
node scripts/reel.mjs --in showcase/douyin/index.html --from 7.5 --to 22.5 --out showcase/douyin/sample-7.5-22.5.mp4 --silent
node scripts/reel-check.mjs --in showcase/douyin/douyin-showcase.mp4
```

预览：https://herosann123.github.io/ui-interaction-skill/showcase/douyin/

## 一句话

你的页面，不是不好看，是不会动。  
从体检开始，把交互、手势、设计系统做成可交付的改版。

## 分镜

| 时间 | 场景 | 画面 | 字幕 / 文案 | 素材 |
|---|---|---|---|---|
| 0:00–0:03 | HOOK | 奶油底，三行大字逐行推入；右下露出 before 手机，红色 P0/P1 标签 | 你的页面 / 不是不好看 / 是不会动 | `assets/before-mobile.png` |
| 0:03–0:07.5 | AUDIT | 深色代码面板，6 条真实问题逐行出现；42 计数；P0 1 / P1 21 / P2 20 | 先体检，再动手 / 42 项可定位的问题 / 每条都有 file:line | `scripts/audit.mjs` 输出 |
| 0:07.5–0:12.5 | BEFORE / AFTER | 同一台手机，竖向扫描线从 before 擦到 after；42 → 0；绿色对勾 | 同一份内容 / 只改交互 | `before-mobile.png` + `after-mobile.png` |
| 0:12.5–0:17.5 | MOTION | 2×2 卡片：RIPPLE / TILT / SNAP / SHEET，四拍切换 | 动效不是装饰 / 是手感的证据 / 18 行为 · 56 模式 | Canvas 现场绘制 |
| 0:17.5–0:22.5 | MOBILE FLOW | 真实案例手机：push 详情、左缘右滑返回、下拉刷新 | 移动端不是缩小版桌面 / 是一条手势链路 | `after-mobile.png` + `after-detail-mobile.png` |
| 0:22.5–0:26.5 | DESIGN CORE | 4 套 archetype 卡片 + 9 个方向色卡 | 不是一套皮肤 / 是一套设计系统 / 4 气质 · 3 密度 · 8 态 | `design-core/tokens.css` |
| 0:26.5–0:30 | DELIVERY | 三个案例卡片：36→0 / 23→0 / 42→0；CHECK PASS / SMOKE 81 / AUDIT 0；品牌收尾 | 从体检到可交付 / ui-interaction-skill | 三个 case 的 mobile 截图 |

## 旁白（已生成 / 可重录）

> 主成片使用 **Google Translate TTS（zh-CN）** 生成的中文旁白，已固化到 `assets/voice.m4a`；渲染不依赖网络。  
> 想换真人声：录一条 30s 的 `voice.wav`，执行 `node showcase/douyin/voice.mjs --reuse`。

| 时间 | 旁白 | 原长 | 处理 |
|---|---|---|---|
| 0:00.00 | 不是不好看，是不会动。 | 3.38s | atempo 1.14 → 2.98s |
| 0:03.03 | 先体检。42 项，都有行号。 | 4.68s | atempo 1.05 → 4.45s |
| 0:07.55 | 同一份内容，42 项归零。 | 4.22s | — |
| 0:12.55 | 动效不是装饰，是手感的证据。 | 4.32s | — |
| 0:17.55 | 移动端是一条手势链路。 | 3.36s | — |
| 0:22.55 | 不是一套皮肤，是设计系统。 | 4.01s | atempo 1.00 |
| 0:26.58 | 从体检到可交付。 | 2.71s | — |

> Google Translate TTS 是公开在线接口，可能被限制；`assets/voice.m4a` 已入库，成片不依赖它。  
> 旁白只覆盖“主张”，细节交给画面和 `captions.srt`；不要在 30s 里塞满口播。

## 重跑

```bash
# 1. 生成音轨（纯合成，30s）
node showcase/douyin/audio.mjs

# 2. 渲染成片（需要 Chrome + ffmpeg）
node scripts/reel.mjs \
  --in showcase/douyin/index.html \
  --out showcase/douyin/douyin-showcase.mp4 \
  --audio showcase/douyin/assets/bed.wav

# 静音版
node scripts/reel.mjs \
  --in showcase/douyin/index.html \
  --out showcase/douyin/douyin-showcase-silent.mp4 \
  --silent

# 3. 封面（任取一帧）
node scripts/screenshot.mjs \
  --url "file:///$(pwd)/showcase/douyin/index.html?render=1&t=2.4" \
  --out showcase/douyin/cover.png \
  --width 1080 --height 1920
```

关键帧 / 样片 / QA：

```bash
node scripts/reel.mjs --in showcase/douyin/index.html --stills "1.8,5.6,9.8,13.4,18.6,24.2" --contact-sheet
node scripts/reel.mjs --in showcase/douyin/index.html --from 7.5 --to 22.5 --out showcase/douyin/sample-7.5-22.5.mp4 --silent
node scripts/reel-check.mjs --in showcase/douyin/douyin-showcase.mp4
```

预览：

- 正常页面：`showcase/douyin/index.html`（播放 MP4）
- Canvas 实时关键帧 / 样片 / QA：

```bash
node scripts/reel.mjs --in showcase/douyin/index.html --stills "1.8,5.6,9.8,13.4,18.6,24.2" --contact-sheet
node scripts/reel.mjs --in showcase/douyin/index.html --from 7.5 --to 22.5 --out showcase/douyin/sample-7.5-22.5.mp4 --silent
node scripts/reel-check.mjs --in showcase/douyin/douyin-showcase.mp4
```

预览：`showcase/douyin/index.html?preview=1`
- 单帧：`showcase/douyin/index.html?render=1&t=9.8`

## 修改点

- 文案、字号、颜色：`showcase/douyin/reel.js` 里对应 `sceneHook` / `sceneAudit` / ...
- 时间线：`SCENES` 与各场景的 `seg(t, a, b)`；总时长 `DURATION`
- 配乐：替换 `assets/bed.wav`，或渲染时换 `--audio`；也可以直接上传静音版，在抖音里配热门音乐
- 手机截图：重新跑 `scripts/screenshot.mjs --scale 3`，覆盖 `assets/*.png`
- 安全区：关键文字保持在 `x 72–1008`、`y 160–1600`；底部 1680–1920 留给抖音 UI

## 技术栈

- Canvas 2D 时间线：同一份 `reel.js` 可实时预览，也可逐帧渲染
- CDP：每个时间点 `window.__renderAt(t)`，`Page.captureScreenshot` 取 1080×1920 JPEG
- ffmpeg：H.264 High / yuv420p / 30fps / AAC 128k / faststart
- 无第三方运行时依赖；音轨由 `audio.mjs` 用正弦、噪声与包络合成

## 发布文案

### 标题候选

1. 你的页面不是不好看，是不会动
2. 42 项体检 → 0：一条视频看懂 UI 交互改版
3. 前端别急着换皮：先体检，再改交互
4. 从体检到可交付：30 秒看完一个 UI 技能

### 正文

你的页面，不是不好看，是不会动。

一条 30 秒竖屏片，展示 ui-interaction-skill 的完整链路：
代码体检 → Before/After → 动效库 → 移动端手势 → 设计系统 → 可交付案例。

42 项 → 0，不是换一张皮，是把交互、语义和性能一起修好。

GitHub：github.com/herosann123/ui-interaction-skill

### 话题

#UI设计 #交互设计 #前端开发 #设计系统 #网页设计 #动效设计 #AI编程 #ClaudeCode #独立开发

### 封面字

你的页面
不是不好看
是不会动

### 置顶评论

想先看哪一个？体检规则 / 动效库 / 移动端手势 / 设计系统，我按顺序拆。
