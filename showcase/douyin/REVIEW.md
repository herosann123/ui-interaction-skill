# REVIEW · 30s Douyin Showcase

> 分级检查：关键帧 → 15–25s 样片 → 全片。  
> 反馈格式：`时间 + 现在的问题 + 想要的变化 + 哪些保持不变`。

## v1 返修记录

| # | 时间 | 问题 | 修复 | 保持 |
|---|---|---|---|---|
| 1 | 0:03–0:07.5 | `42` 与「项可定位的问题」重叠 | 标签右移到 `x=424`，数字与说明分层 | 字号、颜色、计数节奏 |
| 2 | 0:07.5–0:12.5 | `BEFORE 42 项` 压到手机顶栏 | 标签上移到 `y=410/438`，手机 `y=520` 不动 | 扫描线位置、手机尺寸 |
| 3 | 0:17.5–0:22.5 | 标题碰到「MOSS · 真实案例」chip | 标题从 80px 降到 68px，chip 保持右上 | 手机位置、手势节奏 |
| 4 | 0:22.5–0:26.5 | 方向条用截图太杂，文字叠在一起 | 改成 9 个真实的 token 色卡（WARM/INK/…/SOFT） | 4 张气质卡、标题 |
| 5 | 0:26.5–0:30 | 案例卡标签在收尾时仍可见 | 给标签补 `globalAlpha`；`text/chip` 改为乘父级 alpha | 案例卡、收尾文案 |
| 6 | 0:10.5 | 成功对勾压住手机顶栏 | 移到手机右上外侧 `(846,610)`，半径 48 | 扫描线、42→0 |
| 7 | 0:03.05–0:03.10 | 切到 Audit 时有两帧全黑 | `sceneAudit` 的 `ctx.save()` 漏了 `restore()`，`globalAlpha` 残留为 0；补 restore | 其余场景、音频、时间线 |
| 8 | 全片 | 背景/面板长时间静止，像定格 | 背景色块缓慢漂移、动态 grain、光扫；手机/卡片加 idle 动势 | 版式、颜色、信息层级 |
| 9 | 全片音频 | 初版 VO 混音只有 -22.6 LUFS，侧链压缩把人声也压低了 | 去掉 sidechain，bed 固定 35%，整体 +1.08；最终 -15.7 LUFS / -1.8 dBTP | 旁白文本、画面、时间线 |

## 关键帧检查

先看 6 张：Hook / Audit / Compare / Motion / Flow / Design / Delivery（7 张）。

检查项：

- 主标题是否一眼读懂；手机上字号是否够大
- 人物/手机/标题/标签是否重叠
- 界面截图是否看得清
- 配图是帮助理解还是纯装饰
- 文字是否在安全区

命令：

```bash
node scripts/reel.mjs \
  --in showcase/douyin/index.html \
  --stills "1.8,5.6,9.8,13.4,18.6,24.2,27.5" \
  --stills-dir showcase/douyin/stills
```

## 样片检查

先出 15–25s，检查动态：

- 字幕/大字是否跟上节奏
- 重点动效是否踩在对应的词/事件上
- 镜头切换是否连贯
- 有没有一闪而过的素材、黑帧或突然定格
- 背景音乐是否压住人声（当前有 AI 旁白，bed 已降到 35%）

命令：

```bash
node scripts/reel.mjs \
  --in showcase/douyin/index.html \
  --from 7.5 --to 22.5 \
  --out showcase/douyin/sample-7.5-22.5.mp4 \
  --silent
```

## 全片检查

```bash
node scripts/reel.mjs \
  --in showcase/douyin/index.html \
  --out showcase/douyin/douyin-showcase.mp4 \
  --audio showcase/douyin/assets/bed.wav

node scripts/reel-check.mjs \
  --in showcase/douyin/douyin-showcase.mp4
```

## 验收清单

- [x] 1080×1920 / 30fps / 30.0s / H.264 + AAC
- [x] 7 个场景；每个场景一个主要事件
- [x] 42 / 0 / 36 / 23 与真实 audit 一致
- [x] 关键帧无重叠；标题在安全区
- [x] 无意外黑帧 / 定格（`reel-check`；blackdetect 已收紧到 0.04s，可抓单帧黑）
- [x] 音频无削波；loudness 目标 -16…-13 LUFS
- [x] `check` / `smoke` 全绿
- [x] AI 中文旁白（Google Translate TTS zh-CN，已固化到 `assets/voice.m4a`）

## 下一步

1. 真人重录：录一条 30s `voice.wav`，`node showcase/douyin/voice.mjs --reuse` 即可替换 AI 声。
2. 把 Flow 场景换成真实录屏（CDP screencast），而不是截图位移。
3. 把 `design.md` / `captions.srt` 接到构建流程，生成一条时间线，减少代码与文档的重复。
