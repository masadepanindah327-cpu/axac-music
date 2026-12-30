const fs = require('fs');
const zlib = require('zlib');
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  let c = 0xffffffff;
  for (const b of body) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((c ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
};
const light = [243, 238, 231], orange = [242, 140, 92];
const strokes = [
  [132, 384, 256, 112, 24, light], [256, 112, 380, 384, 24, light],
  [212, 384, 212, 312, 14, orange], [256, 384, 256, 272, 14, orange], [300, 384, 300, 332, 14, orange]
];
const distance = (x, y, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
module.exports = (size, file) => {
  const raw = Buffer.alloc(size * (size * 3 + 1));
  const scale = 512 / size;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      let color = [18, 16, 15];
      for (const [ax, ay, bx, by, r, c] of strokes) {
        const cover = Math.max(0, Math.min(1, (r - distance((i + 0.5) * scale, (j + 0.5) * scale, ax, ay, bx, by)) / scale + 0.5));
        if (cover) color = color.map((v, k) => Math.round(v + (c[k] - v) * cover));
      }
      raw.set(color, j * (size * 3 + 1) + 1 + i * 3);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head[8] = 8;
  head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
};
