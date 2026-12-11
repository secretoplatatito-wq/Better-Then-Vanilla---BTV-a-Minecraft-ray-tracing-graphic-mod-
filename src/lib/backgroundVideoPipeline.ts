import { CustomHomescreenMedia } from '../generators/homescreenMedia';
import {
  BackgroundStudioConfig,
  StudioExportPlan,
  buildFrameIndexOrder,
  buildFrameTimestamps,
  buildStudioAsepriteMetadata,
  computeAtlasPlan,
  createStandaloneBackgroundZip,
} from './backgroundStudioEngine';
import type {
  BackgroundWorkerError,
  BackgroundWorkerProgress,
  BackgroundWorkerRequest,
  BackgroundWorkerResult,
  WorkerAtlasTask,
} from '../workers/backgroundExportWorker';

export interface StudioExportOutput {
  plan: StudioExportPlan;
  previewFramesUrls: string[];
  originalPreviewUrls: string[];
  atlases: {
    fileName: string;
    metaFileName: string;
    metaJson: string;
    pngBytes: Uint8Array;
  }[];
  frameSequence: { fileName: string; pngBytes: Uint8Array }[];
  homescreenMedia: CustomHomescreenMedia;
  standaloneZipBlob: Blob;
}

function drawAlignedFrame(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  destW: number,
  destH: number,
  fitMode: 'cover' | 'contain',
  position: 'center' | 'top' | 'bottom',
) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, destW, destH);

  const scale =
    fitMode === 'cover'
      ? Math.max(destW / srcW, destH / srcH)
      : Math.min(destW / srcW, destH / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const dx = (destW - drawW) / 2;
  const dy =
    position === 'top'
      ? 0
      : position === 'bottom'
        ? destH - drawH
        : (destH - drawH) / 2;
  ctx.drawImage(source, dx, dy, drawW, drawH);
}

async function canvasElementToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to encode canvas PNG.'));
    }, 'image/png');
  });
  return new Uint8Array(await blob.arrayBuffer());
}

function seekVideoTo(video: HTMLVideoElement, targetSec: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Cancelled by user.'));
      return;
    }
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('Video frame seek failed.'));
    };
    const onAbort = () => {
      cleanup();
      reject(new Error('Cancelled by user.'));
    };
    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
      signal?.removeEventListener('abort', onAbort);
    };
    video.addEventListener('seeked', onSeeked, { once: true });
    video.addEventListener('error', onError, { once: true });
    signal?.addEventListener('abort', onAbort, { once: true });
    video.currentTime = targetSec;
  });
}

async function encodeInWorker(
  bitmaps: ImageBitmap[],
  frameWidth: number,
  frameHeight: number,
  atlasTasks: WorkerAtlasTask[],
  includeFrameSequence: boolean,
  onProgress: (pct: number, label: string) => void,
  signal?: AbortSignal,
): Promise<{
  atlasPngBuffers: { fileName: string; buffer: ArrayBuffer }[];
  framePngBuffers: { fileName: string; buffer: ArrayBuffer }[];
}> {
  const worker = new Worker(new URL('../workers/backgroundExportWorker.ts', import.meta.url), {
    type: 'module',
  });
  const jobId = Date.now();

  return new Promise((resolve, reject) => {
    const abortHandler = () => {
      worker.postMessage({ type: 'cancel', jobId });
      worker.terminate();
      reject(new Error('Cancelled by user.'));
    };
    signal?.addEventListener('abort', abortHandler, { once: true });

    worker.onmessage = (
      ev: MessageEvent<BackgroundWorkerProgress | BackgroundWorkerResult | BackgroundWorkerError>,
    ) => {
      const data = ev.data;
      if (data.type === 'progress') {
        onProgress(35 + Math.round(data.percent * 0.6), data.label);
      } else if (data.type === 'done') {
        signal?.removeEventListener('abort', abortHandler);
        worker.terminate();
        resolve({
          atlasPngBuffers: data.atlasPngBuffers,
          framePngBuffers: data.framePngBuffers,
        });
      } else if (data.type === 'error') {
        signal?.removeEventListener('abort', abortHandler);
        worker.terminate();
        reject(new Error(data.message));
      }
    };

    worker.onerror = (ev) => {
      signal?.removeEventListener('abort', abortHandler);
      worker.terminate();
      reject(new Error(ev.message || 'Background encoding worker encountered an error.'));
    };

    const req: BackgroundWorkerRequest = {
      type: 'assemble',
      jobId,
      frames: bitmaps,
      frameWidth,
      frameHeight,
      atlases: atlasTasks,
      includeFrameSequence,
    };
    worker.postMessage(req, bitmaps);
  });
}

export async function runBackgroundStudioPipeline(opts: {
  sourceUrl: string;
  sourceName: string;
  config: BackgroundStudioConfig;
  onProgress: (percent: number, label: string) => void;
  signal?: AbortSignal;
}): Promise<StudioExportOutput> {
  const { sourceUrl, sourceName, config, onProgress, signal } = opts;

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.crossOrigin = 'anonymous';
  video.preload = 'auto';
  video.src = sourceUrl;

  await new Promise<void>((resolve, reject) => {
    const onLoaded = () => {
      cleanup();
      resolve();
    };
    const onErr = () => {
      cleanup();
      reject(new Error(`Unable to decode "${sourceName}". Ensure it is a valid MP4 (H.264/HEVC) or WebM video.`));
    };
    const onAbort = () => {
      cleanup();
      reject(new Error('Cancelled by user.'));
    };
    const cleanup = () => {
      video.removeEventListener('loadeddata', onLoaded);
      video.removeEventListener('error', onErr);
      signal?.removeEventListener('abort', onAbort);
    };
    video.addEventListener('loadeddata', onLoaded, { once: true });
    video.addEventListener('error', onErr, { once: true });
    signal?.addEventListener('abort', onAbort, { once: true });
  });

  const srcW = Math.max(16, video.videoWidth || 1280);
  const srcH = Math.max(16, video.videoHeight || 720);
  const duration = Number.isFinite(video.duration) && video.duration > 0.2 ? video.duration : 4;

  const plan = computeAtlasPlan(config, srcW, srcH);
  const rawTimestamps = buildFrameTimestamps(config.trimStartSec, config.trimEndSec, config.frameCount, duration);
  const timestamps =
    config.frameSampling === 'keyframe_dense' && rawTimestamps.length > 2
      ? rawTimestamps.map((t, i) => {
          const u = i / (rawTimestamps.length - 1);
          // Subtle ease-in-out S-curve keeps center focal motion denser
          const eased = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          const start = rawTimestamps[0];
          const end = rawTimestamps[rawTimestamps.length - 1];
          return Number((start + (end - start) * (0.55 * u + 0.45 * eased)).toFixed(4));
        })
      : rawTimestamps;
  const indexOrder = buildFrameIndexOrder(timestamps.length, config.frameOrder);
  const previewQuality = Math.max(0.5, Math.min(1, (config.compressionQuality ?? 90) / 100));

  const stageCanvas = document.createElement('canvas');
  stageCanvas.width = plan.frameWidth;
  stageCanvas.height = plan.frameHeight;
  const stageCtx = stageCanvas.getContext('2d');
  if (!stageCtx) throw new Error('Unable to initialize 2D frame extraction canvas.');

  const previewThumbCanvas = document.createElement('canvas');
  const thumbW = Math.min(640, plan.frameWidth);
  const thumbH = Math.max(160, Math.round((thumbW * plan.frameHeight) / plan.frameWidth));
  previewThumbCanvas.width = thumbW;
  previewThumbCanvas.height = thumbH;
  const thumbCtx = previewThumbCanvas.getContext('2d');

  const rawThumbCanvas = document.createElement('canvas');
  rawThumbCanvas.width = thumbW;
  rawThumbCanvas.height = Math.max(160, Math.round((thumbW * srcH) / srcW));
  const rawThumbCtx = rawThumbCanvas.getContext('2d');

  const capturedCanvases: HTMLCanvasElement[] = [];
  const capturedBitmaps: ImageBitmap[] = [];
  const previewFramesUrls: string[] = [];
  const originalPreviewUrls: string[] = [];

  const useWorker = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function';

  onProgress(5, `Preparing ${timestamps.length} source keyframes (${plan.frameWidth}×${plan.frameHeight})...`);

  for (let i = 0; i < timestamps.length; i++) {
    if (signal?.aborted) {
      throw new Error('Cancelled by user.');
    }
    await seekVideoTo(video, timestamps[i], signal);

    drawAlignedFrame(
      stageCtx,
      video,
      srcW,
      srcH,
      plan.frameWidth,
      plan.frameHeight,
      config.fitMode,
      config.position,
    );

    if (thumbCtx && rawThumbCtx) {
      thumbCtx.drawImage(stageCanvas, 0, 0, thumbW, thumbH);
      previewFramesUrls.push(previewThumbCanvas.toDataURL('image/webp', previewQuality));
      rawThumbCtx.drawImage(video, 0, 0, rawThumbCanvas.width, rawThumbCanvas.height);
      originalPreviewUrls.push(rawThumbCanvas.toDataURL('image/webp', previewQuality));
    }

    if (useWorker) {
      capturedBitmaps.push(await createImageBitmap(stageCanvas));
    } else {
      const clone = document.createElement('canvas');
      clone.width = plan.frameWidth;
      clone.height = plan.frameHeight;
      clone.getContext('2d')?.drawImage(stageCanvas, 0, 0);
      capturedCanvases.push(clone);
    }

    onProgress(
      5 + Math.round(((i + 1) / timestamps.length) * 30),
      `Extracted frame ${i + 1}/${timestamps.length} (${timestamps[i].toFixed(2)}s)`,
    );
  }

  const orderedFrameIndices = indexOrder;
  const atlasTasks: WorkerAtlasTask[] = plan.atlases.map((atlas) => ({
    atlasIndex: atlas.atlasIndex,
    fileName: atlas.fileName,
    cols: atlas.cols,
    rows: atlas.rows,
    width: atlas.width,
    height: atlas.height,
    startFrameOffset: atlas.startFrameIndex,
    frameIndices: orderedFrameIndices.slice(
      atlas.startFrameIndex,
      atlas.startFrameIndex + atlas.frameCount,
    ),
  }));

  let atlasPngBuffers: { fileName: string; buffer: ArrayBuffer }[] = [];
  let framePngBuffers: { fileName: string; buffer: ArrayBuffer }[] = [];

  if (useWorker) {
    const workerOut = await encodeInWorker(
      capturedBitmaps,
      plan.frameWidth,
      plan.frameHeight,
      atlasTasks,
      config.includeFrameSequence,
      onProgress,
      signal,
    );
    atlasPngBuffers = workerOut.atlasPngBuffers;
    framePngBuffers = workerOut.framePngBuffers;
  } else {
    for (const atlas of atlasTasks) {
      if (signal?.aborted) throw new Error('Cancelled by user.');
      const canvas = document.createElement('canvas');
      canvas.width = atlas.width;
      canvas.height = atlas.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable for atlas packing.');
      atlas.frameIndices.forEach((srcIdx, localIdx) => {
        const frameC = capturedCanvases[srcIdx];
        if (!frameC) return;
        const col = localIdx % atlas.cols;
        const row = Math.floor(localIdx / atlas.cols);
        ctx.drawImage(frameC, col * plan.frameWidth, row * plan.frameHeight);
      });
      const bytes = await canvasElementToPngBytes(canvas);
      atlasPngBuffers.push({ fileName: atlas.fileName, buffer: bytes.buffer as ArrayBuffer });
      onProgress(70, `Encoded sprite atlas ${atlas.atlasIndex + 1}/${atlasTasks.length}`);
    }
    if (config.includeFrameSequence) {
      for (let i = 0; i < capturedCanvases.length; i++) {
        const bytes = await canvasElementToPngBytes(capturedCanvases[i]);
        framePngBuffers.push({
          fileName: `btv_frame_${String(i + 1).padStart(4, '0')}.png`,
          buffer: bytes.buffer as ArrayBuffer,
        });
      }
    }
  }

  onProgress(96, 'Packaging multi-atlas bundle & btv-homescreen metadata...');

  const atlases = plan.atlases.map((atlasPlan, idx) => {
    const pngBytes = new Uint8Array(atlasPngBuffers[idx]?.buffer ?? new ArrayBuffer(0));
    const metaJson = buildStudioAsepriteMetadata(
      atlasPlan,
      plan.frameWidth,
      plan.frameHeight,
      plan.frameDurationMs,
      plan.effectiveFps,
    );
    const metaFileName = atlasPlan.fileName.replace(/\.png$/i, '.json');
    return {
      fileName: atlasPlan.fileName,
      metaFileName,
      metaJson,
      pngBytes,
    };
  });

  const frameSequence = framePngBuffers.map((f) => ({
    fileName: f.fileName,
    pngBytes: new Uint8Array(f.buffer),
  }));

  const extraFiles = atlases.slice(1).flatMap((extra) => [
    { path: `subpacks/animated/textures/ui/${extra.fileName}`, data: extra.pngBytes },
    { path: `subpacks/animated/textures/ui/${extra.metaFileName}`, data: extra.metaJson },
  ]);

  const homescreenMedia: CustomHomescreenMedia = {
    animatedSheetPng: atlases[0].pngBytes,
    animatedMetaJson: atlases[0].metaJson,
    frameWidth: plan.frameWidth,
    frameHeight: plan.frameHeight,
    frameCount: plan.outputFrameCount,
    cols: plan.atlases[0].cols,
    rows: plan.atlases[0].rows,
    frameDurationMs: plan.frameDurationMs,
    fps: plan.effectiveFps,
    atlasCount: atlases.length,
    warnings: plan.bedrockWarnings,
    mode: 'animated',
    extraFiles,
    sourceAnimatedName: sourceName,
  };

  const standaloneZipBlob = await createStandaloneBackgroundZip({
    atlases,
    frameSequence: config.includeFrameSequence ? frameSequence : undefined,
    frameWidth: plan.frameWidth,
    frameHeight: plan.frameHeight,
    fps: plan.effectiveFps,
    configSummary: `${config.resolutionPreset} · ${config.aspectRatio} · ${config.frameOrder} · ${plan.outputFrameCount} frames`,
  });

  onProgress(100, `Complete: ${plan.outputFrameCount} frames across ${atlases.length} atlas(es) ready.`);

  return {
    plan,
    previewFramesUrls: indexOrder.map((idx) => previewFramesUrls[idx]).filter(Boolean),
    originalPreviewUrls: indexOrder.map((idx) => originalPreviewUrls[idx]).filter(Boolean),
    atlases,
    frameSequence,
    homescreenMedia,
    standaloneZipBlob,
  };
}
