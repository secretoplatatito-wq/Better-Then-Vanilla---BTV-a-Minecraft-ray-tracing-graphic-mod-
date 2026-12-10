/// <reference lib="webworker" />

export interface WorkerAtlasTask {
  atlasIndex: number;
  fileName: string;
  cols: number;
  rows: number;
  width: number;
  height: number;
  startFrameOffset: number;
  frameIndices: number[];
}

export interface BackgroundWorkerRequest {
  type: 'assemble';
  jobId: number;
  frames: ImageBitmap[];
  frameWidth: number;
  frameHeight: number;
  atlases: WorkerAtlasTask[];
  includeFrameSequence: boolean;
}

export interface BackgroundWorkerProgress {
  type: 'progress';
  jobId: number;
  percent: number;
  label: string;
}

export interface BackgroundWorkerResult {
  type: 'done';
  jobId: number;
  atlasPngBuffers: { fileName: string; buffer: ArrayBuffer }[];
  framePngBuffers: { fileName: string; buffer: ArrayBuffer }[];
}

export interface BackgroundWorkerError {
  type: 'error';
  jobId: number;
  message: string;
}

let activeCancelledJobId = -1;

async function canvasToArrayBuffer(canvas: OffscreenCanvas): Promise<ArrayBuffer> {
  const blob = await canvas.convertToBlob({ type: 'image/png' });
  return blob.arrayBuffer();
}

self.onmessage = async (event: MessageEvent<BackgroundWorkerRequest | { type: 'cancel'; jobId: number }>) => {
  const msg = event.data;

  if (msg.type === 'cancel') {
    activeCancelledJobId = msg.jobId;
    return;
  }

  if (msg.type !== 'assemble') return;

  const { jobId, frames, frameWidth, frameHeight, atlases, includeFrameSequence } = msg;

  try {
    if (typeof OffscreenCanvas === 'undefined') {
      throw new Error('OffscreenCanvas is unavailable in this browser worker.');
    }

    const atlasPngBuffers: { fileName: string; buffer: ArrayBuffer }[] = [];
    const framePngBuffers: { fileName: string; buffer: ArrayBuffer }[] = [];

    const totalSteps = atlases.length + (includeFrameSequence ? frames.length : 0);
    let completedSteps = 0;

    for (const atlas of atlases) {
      if (activeCancelledJobId === jobId) {
        throw new Error('Cancelled by user.');
      }

      const canvas = new OffscreenCanvas(atlas.width, atlas.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not acquire 2D worker context.');

      atlas.frameIndices.forEach((sourceIdx, localIdx) => {
        const bmp = frames[sourceIdx];
        if (!bmp) return;
        const col = localIdx % atlas.cols;
        const row = Math.floor(localIdx / atlas.cols);
        ctx.drawImage(bmp, col * frameWidth, row * frameHeight, frameWidth, frameHeight);
      });

      const buffer = await canvasToArrayBuffer(canvas);
      atlasPngBuffers.push({ fileName: atlas.fileName, buffer });
      completedSteps++;

      const progressMsg: BackgroundWorkerProgress = {
        type: 'progress',
        jobId,
        percent: Math.min(99, Math.round((completedSteps / Math.max(1, totalSteps)) * 100)),
        label: `Encoded sprite atlas ${atlas.atlasIndex + 1}/${atlases.length} (${atlas.width}×${atlas.height})`,
      };
      self.postMessage(progressMsg);
    }

    if (includeFrameSequence) {
      const fCanvas = new OffscreenCanvas(frameWidth, frameHeight);
      const fCtx = fCanvas.getContext('2d');
      if (!fCtx) throw new Error('Could not initialize frame encoder canvas.');

      for (let i = 0; i < frames.length; i++) {
        if (activeCancelledJobId === jobId) {
          throw new Error('Cancelled by user.');
        }
        fCtx.clearRect(0, 0, frameWidth, frameHeight);
        fCtx.drawImage(frames[i], 0, 0, frameWidth, frameHeight);
        const buffer = await canvasToArrayBuffer(fCanvas);
        framePngBuffers.push({
          fileName: `btv_frame_${String(i + 1).padStart(4, '0')}.png`,
          buffer,
        });
        completedSteps++;
        if (i % 4 === 0 || i === frames.length - 1) {
          const progressMsg: BackgroundWorkerProgress = {
            type: 'progress',
            jobId,
            percent: Math.min(99, Math.round((completedSteps / Math.max(1, totalSteps)) * 100)),
            label: `Exported PNG frame ${i + 1}/${frames.length}`,
          };
          self.postMessage(progressMsg);
        }
      }
    }

    const transferList: Transferable[] = [
      ...atlasPngBuffers.map((a) => a.buffer),
      ...framePngBuffers.map((f) => f.buffer),
    ];

    const doneMsg: BackgroundWorkerResult = {
      type: 'done',
      jobId,
      atlasPngBuffers,
      framePngBuffers,
    };
    self.postMessage(doneMsg, transferList);
  } catch (err) {
    const errMsg: BackgroundWorkerError = {
      type: 'error',
      jobId,
      message: err instanceof Error ? err.message : 'Background worker encoding failed.',
    };
    self.postMessage(errMsg);
  } finally {
    for (const bmp of frames) {
      try {
        bmp.close();
      } catch {
        // Ignore already closed bitmap
      }
    }
  }
};
