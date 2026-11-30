#!/usr/bin/env node
/* =========================================================================
   Douyin showcase · AI voiceover + mix
   用 Google Translate TTS（zh-CN）生成 7 句旁白，按场景窗口对齐，
   再与 bed 做 sidechain ducking，输出 douyin-showcase-vo.mp4。

   用法：
     node showcase/douyin/voice.mjs
     node showcase/douyin/voice.mjs --reuse     # 复用 assets/voice.wav
   ========================================================================= */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const reuse = args.includes('--reuse');
const video = resolve(ROOT, 'showcase/douyin/douyin-showcase.mp4');
const bed = resolve(ROOT, 'showcase/douyin/assets/bed.wav');
const voiceWav = resolve(ROOT, 'showcase/douyin/assets/voice.wav');
const voiceM4a = resolve(ROOT, 'showcase/douyin/assets/voice.m4a');
const out = resolve(ROOT, 'showcase/douyin/douyin-showcase-vo.mp4');
const tmp = resolve(tmpdir(), 'motion-voice-' + process.pid);

// start: ms; target: max seconds in the scene window
const LINES = [
  { text: '不是不好看，是不会动。', start: 0, target: 2.98 },
  { text: '先体检。42 项，都有行号。', start: 3030, target: 4.45 },
  { text: '同一份内容，42 项归零。', start: 7550, target: 4.9 },
  { text: '动效不是装饰，是手感的证据。', start: 12550, target: 4.8 },
  { text: '移动端是一条手势链路。', start: 17550, target: 4.85 },
  { text: '不是一套皮肤，是设计系统。', start: 22550, target: 4.0 },
  { text: '从体检到可交付。', start: 26580, target: 3.4 },
];

function run(cmd, cmdArgs, options = {}) {
  const result = spawnSync(cmd, cmdArgs, {
    encoding: options.encoding === null ? null : 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    ...options,
    stdio: options.stdio || 'pipe',
  });
  if (result.status !== 0) {
    throw new Error(cmd + ' failed: ' + String(result.stderr || result.stdout || '').slice(0, 500));
  }
  return result;
}

function probeDuration(file) {
  const result = run('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=nw=1:nk=1', file,
  ]);
  return parseFloat(result.stdout) || 0;
}

async function downloadLine(line, index) {
  const url = 'https://translate.google.com/translate_tts?ie=UTF-8&q=' +
    encodeURIComponent(line.text) + '&tl=zh-CN&client=tw-ob';
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
      'Referer': 'https://translate.google.com/',
    },
  });
  if (!res.ok) throw new Error('TTS ' + (index + 1) + ' -> HTTP ' + res.status);
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 1000) throw new Error('TTS ' + (index + 1) + ' 返回内容过小');
  const file = join(tmp, 'line-' + (index + 1) + '.mp3');
  writeFileSync(file, buffer);
  return file;
}

async function main() {
  if (!existsSync(video) || !existsSync(bed)) {
    console.error('[voice] 缺少视频或 bed：' + video + ' / ' + bed);
    process.exitCode = 1;
    return;
  }
  mkdirSync(tmp, { recursive: true });
  mkdirSync(dirname(voiceWav), { recursive: true });

  try {
    if (!reuse) {
      const files = [];
      for (let i = 0; i < LINES.length; i += 1) {
        process.stdout.write('[voice] TTS ' + (i + 1) + '/' + LINES.length + '… ');
        const file = await downloadLine(LINES[i], i);
        const duration = probeDuration(file);
        LINES[i].duration = duration;
        LINES[i].tempo = Math.min(1.35, Math.max(1, duration / LINES[i].target));
        files.push(file);
        console.log(duration.toFixed(2) + 's · atempo ' + LINES[i].tempo.toFixed(2));
      }

      const inputs = [];
      const filters = [];
      const labels = [];
      for (let i = 0; i < files.length; i += 1) {
        inputs.push('-i', files[i]);
        const line = LINES[i];
        const label = 'v' + (i + 1);
        filters.push(
          '[' + i + ':a]atempo=' + line.tempo.toFixed(4) +
          ',adelay=' + line.start + '|' + line.start + '[' + label + ']'
        );
        labels.push('[' + label + ']');
      }
      const graph = filters.join(';') + ';' + labels.join('') +
        'amix=inputs=' + labels.length + ':duration=longest:normalize=0,' +
        'apad=whole_dur=30,loudnorm=I=-16:TP=-1.5:LRA=7[a]';

      console.log('[voice] build voice.wav…');
      run('ffmpeg', [
        '-y', ...inputs,
        '-filter_complex', graph,
        '-map', '[a]', '-t', '30',
        '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', voiceWav,
      ], { stdio: 'inherit' });

      console.log('[voice] encode voice.m4a…');
      run('ffmpeg', [
        '-y', '-i', voiceWav,
        '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
        voiceM4a,
      ], { stdio: 'inherit' });
    }

    const voiceInput = existsSync(voiceWav) ? voiceWav : (existsSync(voiceM4a) ? voiceM4a : null);
    if (!voiceInput) throw new Error('缺少 ' + voiceWav + ' / ' + voiceM4a);

    console.log('[voice] mix bed + voice + video…');
    run('ffmpeg', [
      '-y',
      '-i', video,
      '-i', bed,
      '-i', voiceInput,
      '-filter_complex',
      '[1:a]volume=0.35[bed];[2:a]volume=1.0[vo];' +
      '[bed][vo]amix=inputs=2:duration=longest:normalize=0,volume=1.08,apad=whole_dur=30[a]',
      '-map', '0:v', '-map', '[a]',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100',
      '-t', '30', '-movflags', '+faststart',
      out,
    ], { stdio: 'inherit' });

    console.log('[voice] ✓ ' + out + ' · ' + (statSync(out).size / 1024 / 1024).toFixed(1) + ' MB');
    if (existsSync(voiceM4a)) {
      console.log('[voice] 旁白文件：' + voiceM4a + '（' + (statSync(voiceM4a).size / 1024).toFixed(0) + ' KB）');
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

main();
