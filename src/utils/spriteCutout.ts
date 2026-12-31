/**
 * Removes solid black (#000000) studio backdrop connected to the image edges
 * using a fast flood-fill BFS, producing true transparent PNG data URLs so the
 * 3D vegetable characters float seamlessly over both live camera feeds and
 * the bright MAGGI yellow finale screen without erasing dark eyes or pupils.
 */

const cache = new Map<string, string>();
const inflight = new Map<string, Promise<string>>();

export function getCutoutSpriteUrl(src: string): Promise<string> {
  const cached = cache.get(src);
  if (cached) return Promise.resolve(cached);

  const pending = inflight.get(src);
  if (pending) return pending;

  const task = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const targetSize = 360;
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, targetSize, targetSize);
        const imageData = ctx.getImageData(0, 0, targetSize, targetSize);
        const data = imageData.data;
        const w = targetSize;
        const h = targetSize;
        const total = w * h;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const isBackdrop = (idx: number): boolean => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          // Brightness threshold tolerant of soft studio floor shadows
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const maxC = Math.max(r, g, b);
          return lum < 40 && maxC < 50;
        };

        const enqueue = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const idx = y * w + x;
          if (visited[idx]) return;
          visited[idx] = 1;
          if (isBackdrop(idx)) {
            queue[tail++] = idx;
          }
        };

        // Seed all 4 outer edges
        for (let x = 0; x < w; x++) {
          enqueue(x, 0);
          enqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          enqueue(0, y);
          enqueue(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const p = idx * 4;
          data[p + 3] = 0;
          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) enqueue(x - 1, y);
          if (x < w - 1) enqueue(x + 1, y);
          if (y > 0) enqueue(x, y - 1);
          if (y < h - 1) enqueue(x, y + 1);
        }

        // One-pass soft feather on border pixels adjacent to removed backdrop
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            const p = idx * 4;
            if (data[p + 3] === 0) continue;
            const hasTransparentNeighbor =
              data[(idx - 1) * 4 + 3] === 0 ||
              data[(idx + 1) * 4 + 3] === 0 ||
              data[(idx - w) * 4 + 3] === 0 ||
              data[(idx + w) * 4 + 3] === 0;
            if (hasTransparentNeighbor) {
              const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
              if (lum < 86) {
                data[p + 3] = Math.min(data[p + 3], Math.round((lum / 86) * 205));
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const result = canvas.toDataURL('image/png');
        cache.set(src, result);
        resolve(result);
      } catch {
        resolve(src);
      } finally {
        inflight.delete(src);
      }
    };
    img.onerror = () => {
      inflight.delete(src);
      resolve(src);
    };
    img.src = src;
  });

  inflight.set(src, task);
  return task;
}

export function getCachedCutoutUrl(src: string): string | null {
  return cache.get(src) ?? null;
}
