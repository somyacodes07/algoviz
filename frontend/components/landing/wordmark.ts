// Sample the landing typeface once. The mask is only a source of destinations:
// every visible square still belongs to the same field as the bars and graph.
export const wordWidth = 1024;
export const wordHeight = 224;

export function wordmarkPoints(count: number) {
  const canvas = document.createElement('canvas');
  canvas.width = wordWidth;
  canvas.height = wordHeight;
  const ctx = canvas.getContext('2d')!;
  const text = 'AlgoViz';
  ctx.font = '900 220px Inter, system-ui, sans-serif';
  const metrics = ctx.measureText(text);
  const width = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
  const height = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
  ctx.scale((wordWidth - 8) / width, (wordHeight - 8) / height);
  ctx.fillText(text, metrics.actualBoundingBoxLeft + 4, metrics.actualBoundingBoxAscent + 4);

  const pixels = ctx.getImageData(0, 0, wordWidth, wordHeight).data;
  const filled: number[] = [];
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] > 128) filled.push(i / 4);
  }

  // Random order preserves the entire silhouette when rendering fewer points.
  const points = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const pixel = filled[Math.floor(Math.random() * filled.length)];
    points[i * 3] = (pixel % wordWidth + 0.5) / wordWidth - 0.5;
    points[i * 3 + 1] = (wordHeight / 2 - Math.floor(pixel / wordWidth) - 0.5) / wordWidth;
  }
  return points;
}
