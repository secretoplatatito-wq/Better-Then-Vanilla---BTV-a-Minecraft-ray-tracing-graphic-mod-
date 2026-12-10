import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import {
  DEFAULT_BACKGROUND_STUDIO_CONFIG,
  buildFrameIndexOrder,
  buildFrameTimestamps,
  buildStudioAsepriteMetadata,
  computeAtlasPlan,
  createStandaloneBackgroundZip,
  inferSpriteGridCandidates,
  parsePngDimensions,
} from './backgroundStudioEngine';

test('computeAtlasPlan fits Bedrock 512p inside single 4096 atlas and splits 4K across multi-atlas parts', () => {
  const mobilePlan = computeAtlasPlan({
    ...DEFAULT_BACKGROUND_STUDIO_CONFIG,
    resolutionPreset: 'bedrock_512',
    fps: 30,
    frameCount: 48,
    maxAtlasDim: 4096,
  });

  assert.equal(mobilePlan.frameWidth, 512);
  assert.equal(mobilePlan.frameHeight, 288);
  assert.equal(mobilePlan.atlases.length, 1);
  assert.equal(mobilePlan.exceedsSingleAtlasLimit, false);
  assert.ok(mobilePlan.atlases[0].width <= 4096);
  assert.ok(mobilePlan.atlases[0].height <= 4096);

  const uhdPlan = computeAtlasPlan({
    ...DEFAULT_BACKGROUND_STUDIO_CONFIG,
    resolutionPreset: 'uhd_4k',
    fps: 120,
    frameCount: 6,
    maxAtlasDim: 4096,
  });

  assert.equal(uhdPlan.frameWidth, 3840);
  assert.equal(uhdPlan.frameHeight, 2160);
  assert.equal(uhdPlan.exceedsSingleAtlasLimit, true);
  assert.equal(uhdPlan.atlases.length, 6);
  assert.equal(uhdPlan.atlases[0].fileName, 'btv_animated_bg.png');
  assert.equal(uhdPlan.atlases[1].fileName, 'btv_animated_bg_part_02.png');
  assert.ok(
    uhdPlan.bedrockWarnings.some((w) => w.includes('20–60 Hz')),
    '120 FPS plan must emit honest Bedrock tick-rate caveat',
  );
  assert.ok(uhdPlan.vramMb > 150);
});

test('buildFrameIndexOrder handles forward, reverse, and pingpong cleanly without endpoint duplicates', () => {
  assert.deepEqual(buildFrameIndexOrder(4, 'forward'), [0, 1, 2, 3]);
  assert.deepEqual(buildFrameIndexOrder(4, 'reverse'), [3, 2, 1, 0]);
  assert.deepEqual(buildFrameIndexOrder(4, 'pingpong'), [0, 1, 2, 3, 2, 1]);

  const times = buildFrameTimestamps(1.0, 3.0, 5, 10.0);
  assert.equal(times.length, 5);
  assert.ok(times[0] >= 1.0 && times[times.length - 1] <= 3.0);
});

test('parsePngDimensions & inferSpriteGridCandidates detect built-in animated 8x10 atlas and static wallpaper safely', () => {
  const staticPath = path.join(process.cwd(), 'public/assets/btv_homescreen/btv_static_bg.png');
  const animPath = path.join(process.cwd(), 'public/assets/btv_homescreen/btv_animated_bg.png');

  const staticBytes = fs.readFileSync(staticPath);
  const staticDim = parsePngDimensions(staticBytes);
  assert.deepEqual(staticDim, { width: 1280, height: 720 });

  const staticCheck = inferSpriteGridCandidates(staticDim.width, staticDim.height);
  assert.equal(staticCheck.detectedMode, 'static');
  assert.equal(staticCheck.isLikelyStaticSingleImage, true);

  const animBytes = fs.readFileSync(animPath);
  const animDim = parsePngDimensions(animBytes);
  assert.deepEqual(animDim, { width: 4096, height: 3500 });

  const animCheck = inferSpriteGridCandidates(animDim.width, animDim.height);
  assert.equal(animCheck.detectedMode, 'animated');
  assert.ok(animCheck.gridCandidates.some((c) => c.cols === 8 && c.rows === 10));
});

test('createStandaloneBackgroundZip produces valid atlases and individual frame sequence archive', async () => {
  const plan = computeAtlasPlan({
    ...DEFAULT_BACKGROUND_STUDIO_CONFIG,
    resolutionPreset: 'hd_1080',
    fps: 60,
    frameCount: 4,
    maxAtlasDim: 4096,
  });
  const metaJson = buildStudioAsepriteMetadata(
    plan.atlases[0],
    plan.frameWidth,
    plan.frameHeight,
    plan.frameDurationMs,
    plan.effectiveFps,
  );
  const dummyPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const blob = await createStandaloneBackgroundZip({
    atlases: [
      {
        fileName: 'btv_animated_bg.png',
        metaFileName: 'btv_animated_bg.json',
        metaJson,
        pngBytes: dummyPng,
      },
    ],
    frameSequence: [
      { fileName: 'btv_frame_0001.png', pngBytes: dummyPng },
      { fileName: 'btv_frame_0002.png', pngBytes: dummyPng },
    ],
    frameWidth: plan.frameWidth,
    frameHeight: plan.frameHeight,
    fps: plan.effectiveFps,
    configSummary: '1080p test',
  });

  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  assert.ok(zip.file('atlases/btv_animated_bg.png'));
  assert.ok(zip.file('atlases/btv_animated_bg.json'));
  assert.ok(zip.file('frames/btv_frame_0001.png'));
  assert.ok(zip.file('README_STUDIO_EXPORT.md'));
});
