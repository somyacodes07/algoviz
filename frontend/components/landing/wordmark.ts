// A compact pixel alphabet. Each filled tile becomes a cluster of WebGL points.
const glyphs = [
  ['011110','110011','110011','111111','110011','110011','110011'],
  ['11','11','11','11','11','11','11'],
  ['000000','000000','011111','110011','110011','110011','011111','000011','011110'],
  ['000000','000000','011110','110011','110011','110011','011110'],
  ['11000011','11000011','11000011','11000011','01100110','01111110','00111100'],
  ['11','00','11','11','11','11','11'],
  ['000000','000000','111111','000110','001100','011000','111111'],
];

export const wordWidth = glyphs.reduce((width, rows) => width + rows[0].length + 1, -1);
export const wordHeight = Math.max(...glyphs.map(rows => rows.length));
export const density = 4;

// Interleave tiles so even the lower quality setting retains every letter.
export function wordmarkPoints() {
  const points: [number, number, number][] = [];
  for (let sample = 0; sample < density * density; sample++) {
    const cell = (sample * 7) % (density * density);
    let left = 0;
    for (const [letter, rows] of glyphs.entries()) {
      rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          if (row[x] === '0') continue;
          points.push([
            (left + x + (cell % density + 0.5) / density - wordWidth / 2) / wordWidth,
            (wordHeight / 2 - y - (Math.floor(cell / density) + 0.5) / density) / wordWidth,
            letter >= 4 ? 1 : 0, // Accent the Viz suffix.
          ]);
        }
      });
      left += rows[0].length + 1;
    }
  }
  return points;
}
