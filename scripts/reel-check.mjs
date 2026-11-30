#!/usr/bin/env node
/* =========================================================================
   ui-interaction-skill · 视频交付检查
   在成片后跑：分辨率 / 帧率 / 时长 / 编码 / 响度 / 黑帧 / 定格 / 静音。

   用法：
     node scripts/reel-check.mjs --in showcase/douyin/douyin-showcase.mp4
     node scripts/reel-check.mjs --in ... --json
   ========================================================================= */

import { existsSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

function parse(argv) {
  const out = {
    width: 1080,
    height: 1920,
    fps: 30,
    minDuration: 29.8,
    maxDuration: 30.2,
    minLufs: -16,
    maxLufs: -13,
    maxPeak: -1,
    json: false,
    quiet: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--in') out.in = argv[++i];
    else if (arg === '--width') out.width = parseInt(argv[++i], 10) || 1080;
    else if (arg === '--height') out.height = parseInt(argv[++i], 10) || 1920;
    else if (arg === '--fps') out.fps = parseFloat(argv[++i]) || 30;
    else if (arg === '--min-duration') out.minDuration = parseFloat(argv[++i]) || 29.8;
    else if (arg === '--max-duration') out.maxDuration = parseFloat(argv[++i]) || 30.2;
    else if (arg === '--min-lufs') out.minLufs = parseFloat(argv[++i]);
    else if (arg === '--max-lufs') out.maxLufs = parseFloat(argv[++i]);
    else if (arg === '--max-peak') out.maxPeak = parseFloat(argv[++i]);
    else if (arg === '--json') out.json = true;
    else if (arg === '--quiet') out.quiet = true;
    else if (arg === '--help' || arg === '-h') out.help = true;
  }
  return out;
}

function findTool(name) {
  const result = spawnSync(name, ['-version'], { encoding: 'utf8' });
  return result.status === 0 ? name : null;
}

function findFfprobe(ffmpegPath) {
  const direct = findTool('ffprobe');
  if (direct) return direct;
  if (ffmpegPath && ffmpegPath !== 'ffmpeg') {
    const candidate = resolve(dirname(ffmpegPath), process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe');
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

function fpsOf(value) {
  if (!value || !value.includes('/')) return parseFloat(value) || 0;
  const [a, b] = value.split('/').map(Number);
  return b ? a / b : 0;
}

function run(cmd, args, timeout) {
  return spawnSync(cmd, args, {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    timeout: timeout || 180000,
  });
}

function parseIntervals(text, prefix) {
  const out = [];
  const re = new RegExp(prefix + '_start:\\s*([\\d.]+)[\\s\\S]{0,200}?' + prefix + '_end:\\s*([\\d.]+)', 'g');
  let match;
  while ((match = re.exec(text)) !== null) {
    out.push({ start: parseFloat(match[1]), end: parseFloat(match[2]) });
  }
  return out;
}

function main() {
  const args = parse(process.argv.slice(2));
  if (args.help || !args.in) {
    console.log(
      [
        '视频交付检查',
        '',
        '用法：node scripts/reel-check.mjs --in <mp4> [选项]',
        '',
        '  --width 1080 --height 1920 --fps 30',
        '  --min-duration 29.8 --max-duration 30.2',
        '  --min-lufs -16 --max-lufs -13 --max-peak -1',
        '  --json / --quiet',
      ].join('\n')
    );
    process.exitCode = args.help ? 0 : 1;
    return;
  }

  const input = resolve(process.cwd(), args.in);
  if (!existsSync(input)) {
    console.error('[reel-check] 文件不存在：' + args.in);
    process.exitCode = 1;
    return;
  }

  const ffmpeg = findTool('ffmpeg') || process.env.FFMPEG_PATH || null;
  const ffprobe = findFfprobe(ffmpeg);
  if (!ffmpeg || !ffprobe) {
    console.error('[reel-check] 需要 ffmpeg / ffprobe；设置 FFMPEG_PATH');
    process.exitCode = 1;
    return;
  }

  const checks = [];
  const add = (level, label, detail) => checks.push({ level, label, detail });
  const ok = (label, detail) => add('ok', label, detail);
  const warn = (label, detail) => add('warn', label, detail);
  const fail = (label, detail) => add('fail', label, detail);

  const probe = run(ffprobe, [
    '-v', 'error',
    '-show_entries', 'format=duration,size,bit_rate',
    '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,channels,sample_rate',
    '-of', 'json',
    input,
  ]);
  if (probe.status !== 0) {
    console.error('[reel-check] ffprobe 失败：' + (probe.stderr || '').split('\n')[0]);
    process.exitCode = 1;
    return;
  }
  const info = JSON.parse(probe.stdout);
  const video = (info.streams || []).find((s) => s.codec_type === 'video');
  const audio = (info.streams || []).find((s) => s.codec_type === 'audio');
  const duration = parseFloat(info.format && info.format.duration) || 0;
  const size = parseInt(info.format && info.format.size, 10) || statSync(input).size;

  if (!video) fail('视频流', '缺少 video stream');
  else {
    if (video.codec_name === 'h264') ok('视频编码', 'h264');
    else fail('视频编码', video.codec_name + '（期望 h264）');
    if (video.width === args.width && video.height === args.height) ok('分辨率', video.width + '×' + video.height);
    else fail('分辨率', video.width + '×' + video.height + '（期望 ' + args.width + '×' + args.height + '）');
    const fps = fpsOf(video.r_frame_rate);
    if (Math.abs(fps - args.fps) < 0.05) ok('帧率', fps.toFixed(0) + 'fps');
    else fail('帧率', fps.toFixed(2) + 'fps（期望 ' + args.fps + '）');
  }

  if (!audio) fail('音频流', '缺少 audio stream');
  else {
    if (audio.codec_name === 'aac') ok('音频编码', 'aac');
    else fail('音频编码', audio.codec_name + '（期望 aac）');
    if (Number(audio.channels) === 2) ok('声道', 'stereo');
    else warn('声道', String(audio.channels));
    if (Number(audio.sample_rate) === 44100) ok('采样率', '44.1kHz');
    else warn('采样率', String(audio.sample_rate));
  }

  if (duration >= args.minDuration && duration <= args.maxDuration) ok('时长', duration.toFixed(3) + 's');
  else fail('时长', duration.toFixed(3) + 's（期望 ' + args.minDuration + '–' + args.maxDuration + 's）');

  if (size > 1024 * 1024) ok('体积', (size / 1024 / 1024).toFixed(1) + ' MB');
  else warn('体积', (size / 1024 / 1024).toFixed(1) + ' MB');

  const loud = run(ffmpeg, [
    '-hide_banner', '-nostats', '-i', input,
    '-af', 'ebur128=peak=true', '-f', 'null', '-',
  ]);
  const loudText = (loud.stderr || '') + (loud.stdout || '');
  const lufsMatches = Array.from(loudText.matchAll(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/g));
  const peakMatches = Array.from(loudText.matchAll(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/g));
  const lufs = lufsMatches.length ? parseFloat(lufsMatches[lufsMatches.length - 1][1]) : null;
  const peak = peakMatches.length ? parseFloat(peakMatches[peakMatches.length - 1][1]) : null;
  if (lufs == null) warn('响度', '未能解析 ebur128');
  else if (lufs < args.minLufs || lufs > args.maxLufs) fail('响度', lufs.toFixed(1) + ' LUFS（期望 ' + args.minLufs + '…' + args.maxLufs + '）');
  else ok('响度', lufs.toFixed(1) + ' LUFS');
  if (peak == null) warn('真峰值', '未能解析 ebur128');
  else if (peak > args.maxPeak) fail('真峰值', peak.toFixed(1) + ' dBFS（期望 ≤ ' + args.maxPeak + '）');
  else ok('真峰值', peak.toFixed(1) + ' dBFS');

  const black = run(ffmpeg, [
    '-hide_banner', '-i', input,
    '-vf', 'blackdetect=d=0.04:pix_th=0.10', '-an', '-f', 'null', '-',
  ]);
  const blackText = (black.stderr || '') + (black.stdout || '');
  const blackSegs = Array.from(blackText.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g))
    .map((m) => ({ start: parseFloat(m[1]), end: parseFloat(m[2]), duration: parseFloat(m[3]) }))
    .filter((s) => s.start < duration - 1.2);
  if (!blackSegs.length) ok('黑帧', '无（结尾 1.2s 淡出除外）');
  else fail('黑帧', blackSegs.map((s) => s.start.toFixed(2) + '–' + s.end.toFixed(2) + 's').join(', '));

  const freeze = run(ffmpeg, [
    '-hide_banner', '-i', input,
    '-vf', 'freezedetect=n=0.003:d=0.8', '-an', '-f', 'null', '-',
  ]);
  const freezeText = (freeze.stderr || '') + (freeze.stdout || '');
  const freezeSegs = parseIntervals(freezeText, 'freeze')
    .filter((s) => s.end - s.start >= 0.8);
  if (!freezeSegs.length) {
    ok('定格', '无 ≥0.8s 定格');
  } else {
    const long = freezeSegs.filter((s) => s.end - s.start >= 1.5);
    const label = freezeSegs.map((s) => s.start.toFixed(2) + '–' + s.end.toFixed(2) + 's').join(', ');
    if (long.length) warn('定格', label + '（≥1.5s，需人工确认是否故意）');
    else warn('定格', label + '（短定格）');
  }

  const silence = run(ffmpeg, [
    '-hide_banner', '-i', input,
    '-af', 'silencedetect=n=-45dB:d=0.8', '-f', 'null', '-',
  ]);
  const silenceText = (silence.stderr || '') + (silence.stdout || '');
  const silenceSegs = Array.from(silenceText.matchAll(/silence_start:\s*([\d.]+)[\s\S]{0,160}?silence_end:\s*([\d.]+)/g))
    .map((m) => ({ start: parseFloat(m[1]), end: parseFloat(m[2]) }))
    .filter((s) => s.end - s.start >= 0.8);
  if (!silenceSegs.length) ok('静音', '无 ≥0.8s 静音');
  else warn('静音', silenceSegs.map((s) => s.start.toFixed(2) + '–' + s.end.toFixed(2) + 's').join(', '));

  const stats = checks.reduce((acc, c) => {
    acc[c.level] = (acc[c.level] || 0) + 1;
    return acc;
  }, { ok: 0, warn: 0, fail: 0 });

  if (args.json) {
    console.log(JSON.stringify({ input: args.in, duration, size, stats, checks }, null, 2));
  } else {
    if (!args.quiet) {
      for (const c of checks) {
        const mark = c.level === 'ok' ? '✓' : c.level === 'warn' ? '!' : '✗';
        console.log(mark + ' ' + c.label + (c.detail ? ' · ' + c.detail : ''));
      }
    }
    console.log('[reel-check] ' + (stats.fail ? '✗ FAIL' : stats.warn ? '! PASS（有警告）' : '✓ PASS') +
      ' · ok ' + stats.ok + ' / warn ' + stats.warn + ' / fail ' + stats.fail);
  }
  if (stats.fail) process.exitCode = 1;
}

main();
