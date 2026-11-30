#!/usr/bin/env node
/* =========================================================================
   ui-interaction-skill · HTML canvas → MP4
   页面约定（见 showcase/douyin/）：
     window.__ready      = true 后开始逐帧
     window.__duration   = 秒数（可被 --duration 覆盖）
     window.__renderAt(t) 在 canvas 上画出第 t 秒
   渲染器用 CDP 逐帧截图，再用 ffmpeg 编码 H.264。

   用法：
     node scripts/reel.mjs --in showcase/douyin/index.html --out showcase/douyin/douyin-showcase.mp4
     node scripts/reel.mjs --in ... --out ... --audio showcase/douyin/assets/bed.wav
     node scripts/reel.mjs --in ... --out ... --duration 10 --fps 24 --silent
   ========================================================================= */

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parse(argv) {
  const out = {
    width: 1080,
    height: 1920,
    fps: 30,
    quality: 92,
    keepFrames: false,
    silent: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--in') out.in = argv[++i];
    else if (arg === '--out') out.out = argv[++i];
    else if (arg === '--width') out.width = parseInt(argv[++i], 10) || 1080;
    else if (arg === '--height') out.height = parseInt(argv[++i], 10) || 1920;
    else if (arg === '--fps') out.fps = parseInt(argv[++i], 10) || 30;
    else if (arg === '--duration') out.duration = parseFloat(argv[++i]) || null;
    else if (arg === '--quality') out.quality = parseInt(argv[++i], 10) || 92;
    else if (arg === '--audio') out.audio = argv[++i];
    else if (arg === '--voice') out.voice = argv[++i];
    else if (arg === '--from') out.from = parseFloat(argv[++i]) || 0;
    else if (arg === '--to') out.to = parseFloat(argv[++i]);
    else if (arg === '--stills') out.stills = argv[++i];
    else if (arg === '--stills-dir') out.stillsDir = argv[++i];
    else if (arg === '--contact-sheet') out.contactSheet = true;
    else if (arg === '--silent') out.silent = true;
    else if (arg === '--keep-frames') out.keepFrames = true;
    else if (arg === '--chrome') out.chrome = argv[++i];
    else if (arg === '--port') out.port = parseInt(argv[++i], 10) || 9555;
    else if (arg === '--help' || arg === '-h') out.help = true;
  }
  return out;
}

function findChrome(explicit) {
  const candidates = [
    explicit,
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p)) || null;
}

function findFfmpeg() {
  const explicit = process.env.FFMPEG_PATH;
  if (explicit && existsSync(explicit)) return explicit;
  const result = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
  if (result.status === 0) return 'ffmpeg';
  return null;
}

async function waitForChrome(base, timeout) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try {
      const res = await fetch(base + '/json/version');
      if (res.ok) return true;
    } catch (err) { /* retry */ }
    await sleep(150);
  }
  return false;
}

async function main() {
  const args = parse(process.argv.slice(2));
  if (args.help || !args.in || (!args.out && !args.stills)) {
    console.log(
      [
        'HTML canvas → MP4',
        '',
        '用法：node scripts/reel.mjs --in <html> --out <mp4> [选项]',
        '',
        '  --width 1080 --height 1920   画布/视口尺寸',
        '  --fps 30                     帧率',
        '  --duration 30                覆盖页面 window.__duration',
        '  --audio <wav|mp3>            混入音轨；默认静音',
        '  --voice <wav|mp3>            人声；与 --audio 一起时自动 duck bed',
        '  --from 7.5 --to 22.5         只渲染一段样片',
        '  --stills "1.8,9.8,18.6"      只渲染关键帧 PNG（不编码视频）',
        '  --stills-dir <dir>           关键帧输出目录（默认 showcase/douyin/stills）',
        '  --contact-sheet              关键帧拼成 4×2 联系图',
        '  --silent                     忽略 --audio',
        '  --quality 92                 JPEG 帧质量',
        '  --keep-frames                保留临时帧目录',
        '  --chrome <path> --port 9555',
        '',
        '页面需暴露 window.__ready / window.__renderAt(t) / window.__duration。',
      ].join('\n')
    );
    process.exitCode = args.help ? 0 : 1;
    return;
  }

  if (typeof WebSocket === 'undefined') {
    console.error('[reel] 需要 Node 22+（global WebSocket）');
    process.exitCode = 1;
    return;
  }

  const chrome = findChrome(args.chrome);
  if (!chrome) {
    console.error('[reel] 没找到 Chrome/Edge；设置 CHROME_PATH');
    process.exitCode = 1;
    return;
  }
  const ffmpeg = findFfmpeg();
  if (!ffmpeg) {
    console.error('[reel] 没找到 ffmpeg；设置 FFMPEG_PATH 或安装 ffmpeg');
    process.exitCode = 1;
    return;
  }

  const input = resolve(process.cwd(), args.in);
  if (!existsSync(input)) {
    console.error('[reel] 输入不存在：' + args.in);
    process.exitCode = 1;
    return;
  }
  const output = args.out ? resolve(process.cwd(), args.out) : null;
  if (output) mkdirSync(dirname(output), { recursive: true });

  const framesDir = resolve(tmpdir(), 'motion-reel-' + process.pid);
  rmSync(framesDir, { recursive: true, force: true });
  mkdirSync(framesDir, { recursive: true });

  const profile = resolve(tmpdir(), 'motion-reel-profile-' + process.pid);
  rmSync(profile, { recursive: true, force: true });
  const port = args.port || 9555;
  const child = spawn(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--remote-debugging-port=' + port,
    '--user-data-dir=' + profile,
    'about:blank',
  ], { stdio: 'ignore' });

  const base = 'http://127.0.0.1:' + port;
  if (!(await waitForChrome(base, 15000))) {
    child.kill();
    console.error('[reel] Chrome 启动超时');
    process.exitCode = 1;
    return;
  }

  const targetUrl = pathToFileURL(input).href + '?render=1';
  const target = await (await fetch(base + '/json/new?' + encodeURIComponent(targetUrl), { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  };
  await new Promise((r) => { ws.onopen = r; });
  const send = (method, params = {}) => new Promise((res) => {
    const i = ++id;
    pending.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const evaluate = async (expression) => {
    const out = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (out.result && out.result.exceptionDetails) {
      throw new Error(out.result.exceptionDetails.text || 'Runtime.evaluate failed');
    }
    return out.result.result.value;
  };

  try {
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: args.width,
      height: args.height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send('Page.navigate', { url: targetUrl });

    let ready = false;
    for (let i = 0; i < 200; i += 1) {
      try {
        ready = await evaluate('window.__ready === true');
      } catch (err) { ready = false; }
      if (ready) break;
      await sleep(100);
    }
    if (!ready) throw new Error('页面未就绪（window.__ready 未变成 true）');

    const duration = args.duration || (await evaluate('window.__duration')) || 30;

    if (args.stills) {
      const times = String(args.stills)
        .split(',')
        .map((value) => parseFloat(value.trim()))
        .filter((value) => Number.isFinite(value));
      if (!times.length) throw new Error('--stills 需要逗号分隔的时间点，例如 1.8,9.8,18.6');
      const stillsDir = resolve(process.cwd(), args.stillsDir || 'showcase/douyin/stills');
      mkdirSync(stillsDir, { recursive: true });
      for (let i = 0; i < times.length; i += 1) {
        const t = Math.max(0, Math.min(duration, times[i]));
        await evaluate('window.__renderAt(' + t + ')');
        const shot = await send('Page.captureScreenshot', {
          format: 'png',
          captureBeyondViewport: false,
        });
        const file = join(stillsDir, 'still-' + String(i + 1).padStart(2, '0') + '.png');
        writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
        console.log('[reel] still ' + t + 's → ' + file);
      }
      if (args.contactSheet) {
        const sheet = join(stillsDir, 'contact-sheet.png');
        const result = spawnSync(ffmpeg, [
          '-y', '-framerate', '1',
          '-i', join(stillsDir, 'still-%02d.png'),
          '-vf', 'scale=540:960,tile=4x2:padding=12:margin=12',
          '-frames:v', '1', '-update', '1', sheet,
        ], { stdio: 'inherit' });
        if (result.status === 0) console.log('[reel] contact sheet → ' + sheet);
        else console.warn('[reel] 联系图生成失败；关键帧已保留');
      }
      rmSync(framesDir, { recursive: true, force: true });
      return;
    }

    const from = Math.max(0, Math.min(duration, args.from == null ? 0 : args.from));
    const to = Math.max(from, Math.min(duration, args.to == null ? duration : args.to));
    const span = Math.max(1 / args.fps, to - from);
    const total = Math.max(1, Math.round(span * args.fps));
    console.log(
      '[reel] ' + args.width + '×' + args.height + ' · ' +
      (from > 0 || to < duration ? from + '–' + to + 's' : duration + 's') +
      ' · ' + args.fps + 'fps · ' + total + ' frames'
    );

    for (let i = 0; i < total; i += 1) {
      const t = from + i / args.fps;
      await evaluate('window.__renderAt(' + t + ')');
      const shot = await send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: args.quality,
        captureBeyondViewport: false,
      });
      const file = framesDir + '/frame-' + String(i + 1).padStart(5, '0') + '.jpg';
      writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
      if (i % 30 === 0 || i === total - 1) {
        process.stdout.write('\r[reel] frame ' + (i + 1) + ' / ' + total);
      }
    }
    process.stdout.write('\n');

    const ffArgs = [
      '-y',
      '-framerate', String(args.fps),
      '-i', framesDir + '/frame-%05d.jpg',
    ];
    const audio = !args.silent && args.audio ? resolve(process.cwd(), args.audio) : null;
    const voice = !args.silent && args.voice ? resolve(process.cwd(), args.voice) : null;
    const hasAudio = !!audio && existsSync(audio);
    const hasVoice = !!voice && existsSync(voice);
    if (audio && !hasAudio) console.warn('[reel] 音轨不存在，跳过：' + args.audio);
    if (voice && !hasVoice) console.warn('[reel] 人声不存在，跳过：' + args.voice);
    if (hasAudio) {
      if (from > 0) ffArgs.push('-ss', String(from));
      ffArgs.push('-i', audio);
    }
    if (hasVoice) {
      if (from > 0) ffArgs.push('-ss', String(from));
      ffArgs.push('-i', voice);
    }
    if (hasAudio && hasVoice) {
      ffArgs.push(
        '-filter_complex',
        '[1:a]volume=0.55[bed];[2:a]volume=1.0,asplit=2[vo1][vo2];[bed][vo1]sidechaincompress=threshold=0.03:ratio=6:attack=10:release=250[bedduck];[bedduck][vo2]amix=inputs=2:duration=first:dropout_transition=0[a]',
        '-map', '0:v', '-map', '[a]',
        '-c:a', 'aac', '-b:a', '160k', '-ar', '44100',
        '-shortest'
      );
    } else if (hasVoice) {
      ffArgs.push('-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-shortest');
    } else if (hasAudio) {
      ffArgs.push('-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-shortest');
    }
    ffArgs.push(
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '20',
      '-pix_fmt', 'yuv420p',
      '-profile:v', 'high',
      '-level', '4.2',
      '-movflags', '+faststart',
      '-r', String(args.fps),
      output
    );

    console.log('[reel] ffmpeg encode…');
    const encoded = spawnSync(ffmpeg, ffArgs, { stdio: 'inherit' });
    if (encoded.status !== 0) {
      throw new Error('ffmpeg 编码失败；帧保留在 ' + framesDir);
    }
    const size = statSync(output).size;
    console.log('[reel] ✓ ' + args.out + ' · ' + (size / 1024 / 1024).toFixed(1) + ' MB');
    if (!args.keepFrames) rmSync(framesDir, { recursive: true, force: true });
    else console.log('[reel] frames kept: ' + framesDir);
  } finally {
    ws.close();
    if (process.platform === 'win32') {
      spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
    await sleep(500);
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    } catch (err) { /* noop */ }
    await fetch(base + '/json/close/' + target.id).catch(() => {});
  }
}

main();
