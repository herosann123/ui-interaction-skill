# Showcase · 30s 竖屏展示片

把 ui-interaction-skill 的能力压成一条 30 秒、9:16、1080×1920 的抖音展示片。

- **在线预览**：https://herosann123.github.io/ui-interaction-skill/showcase/douyin/
- **成片（含 AI 旁白）**：`douyin/douyin-showcase.mp4`（30s / 1080×1920 / 30fps / H.264 + AAC）
- **无旁白版**：`douyin/douyin-showcase-music.mp4`
- **封面**：`douyin/cover.png`
- **分镜 / 文案 / 重跑**：`douyin/SCRIPT.md`

## 看什么

| 时间 | 场景 | 能力 |
|---|---|---|
| 0:00–0:03 | Hook | 一句话立住问题：不是不好看，是不会动 |
| 0:03–0:07.5 | Audit | 42 项、P0/P1/P2、file:line；真实问题 |
| 0:07.5–0:12.5 | Before / After | 同一份内容，扫描线擦除；42 → 0 |
| 0:12.5–0:17.5 | Motion | ripple / tilt / snap / sheet 四拍 |
| 0:17.5–0:22.5 | Mobile Flow | push / 左缘滑动返回 / 下拉刷新 |
| 0:22.5–0:26.5 | Design Core | 4 气质 + 9 方向 + 8 态 |
| 0:26.5–0:30 | Delivery | 三个案例 36/23/42 → 0；CHECK / SMOKE / AUDIT |

## 文件

```text
showcase/douyin/
├── index.html              # 播放页 + Canvas 渲染页
├── reel.js                 # 30s 时间线 / 全部画面
├── audio.mjs               # 纯合成音轨（pad + kick + hat + whoosh）
├── assets/
│   ├── bed.wav             # 音轨（渲染用，不入库）
│   ├── voice.m4a           # 已固化的 30s AI 旁白
│   ├── before-mobile.png   # 3x 截图
│   ├── after-mobile.png
│   └── after-detail-mobile.png
├── douyin-showcase.mp4     # 成片（含 AI 旁白）
├── douyin-showcase-music.mp4  # 无旁白版
├── voice.mjs               # Google TTS 旁白 + bed 混音
├── cover.png               # 封面
├── design.md               # 导演层 / 安全区 / 色彩 / 字体 / 运动 / 验收
├── SCRIPT.md               # 分镜 / 口播 / 发布文案
├── REVIEW.md               # 返修记录 / 关键帧 / 样片
└── captions.srt            # 字幕时间轴
```

## 重跑

```bash
node showcase/douyin/audio.mjs

node scripts/reel.mjs \
  --in showcase/douyin/index.html \
  --out showcase/douyin/douyin-showcase.mp4 \
  --audio showcase/douyin/assets/bed.wav
```

需要：

- Chrome / Edge（CDP）
- Node 22+（global WebSocket）
- ffmpeg（`FFMPEG_PATH` 可指定）

关键帧 / 样片 / QA：

```bash
node scripts/reel.mjs --in showcase/douyin/index.html --stills "1.8,5.6,9.8,13.4,18.6,24.2" --contact-sheet
node scripts/reel.mjs --in showcase/douyin/index.html --from 7.5 --to 22.5 --out sample.mp4 --silent
node scripts/reel-check.mjs --in showcase/douyin/douyin-showcase.mp4
```

静音版：

```bash
node scripts/reel.mjs --in showcase/douyin/index.html --out showcase/douyin/douyin-showcase-silent.mp4 --silent
```

## 为什么是 Canvas

- 同一份 `reel.js` 既能 `?preview=1` 实时预览，也能被 `scripts/reel.mjs` 逐帧调用 `__renderAt(t)`；
- 画面完全由时间决定，不依赖真实播放时钟，帧率稳定、可重跑；
- 手机截图来自真实案例的 3x 截图，文字与 UI 不是重画的假图；
- 音轨是合成的声音设计，不带版权音乐；上传抖音时可以直接换成热门音乐。

## 改的时候注意

- 关键文字保持在 `x 72–1008`、`y 160–1600`，底部 1680–1920 留给抖音 UI；
- 总时长在 `reel.js` 的 `DURATION`，场景时间在各 `scene*` 函数；
- 换品牌色改 `C` 对象，换字体改 `F`；
- 手机截图可用 `node scripts/screenshot.mjs --scale 3` 重新生成。
