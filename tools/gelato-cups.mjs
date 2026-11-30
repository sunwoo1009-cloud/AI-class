// 젤라또 컵 그림 6개를 한 장에서 잘라 낸다 (2026-11-30, 반응 메뉴판 그림).
//
// 원본 design/gelato-cups-source.png — 3×2 칸, 어두운 바탕에 빛 번짐.
// 칸마다
//   1) 칸 가장자리에서 시작해 '이웃끼리 색이 완만하게 이어지는 곳'을 배경으로 번진다.
//      빛 번짐은 부드럽게 이어지므로 지워지고, 컵 윤곽에서 색이 뚝 바뀌는 곳에서 멈춘다.
//   2) 가장 큰 덩어리만 남긴다 (스푼·토핑은 컵에 붙어 있다).
//   3) 가장자리 1px 을 반투명으로 풀어 계단을 줄이고, 둘레의 빛 번짐 색을 걷어 낸다.
//   4) 컵만 남게 잘라 정사각형 가운데 두고 절반 크기로 줄인다.
// 사용: node tools/gelato-cups.mjs [이웃 허용 차이=6]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const TOL = Number(process.argv[2] ?? 6);
const TOL_FOR = { yogurt: Number(process.argv[3] ?? 3) };
const src = decodePng(readFileSync('design/gelato-cups-source.png'));
const { width: SW, px: S } = src;
const NAMES = ['vanilla', 'strawberry', 'choco', 'peach', 'yogurt', 'matcha'];
const CELL = 512;
const OUT = 'public/images/gelato';
mkdirSync(OUT, { recursive: true });

NAMES.forEach((name, n) => {
  const ox = (n % 3) * CELL;
  const oy = Math.floor(n / 3) * CELL;
  const W = CELL, H = CELL;
  const px = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const s = ((oy + y) * SW + ox + x) * 4, d = (y * W + x) * 4;
      px[d] = S[s]; px[d + 1] = S[s + 1]; px[d + 2] = S[s + 2]; px[d + 3] = 255;
    }
  const at = (p) => p * 4;
  // 흰 요거트는 둘레의 흰 빛 번짐과 색이 가까워서 더 엄격하게 (6 이면 컵까지 지워졌다)
  const tol = TOL_FOR[name] ?? TOL;
  const close = (a, b) =>
    Math.abs(px[a] - px[b]) <= tol && Math.abs(px[a + 1] - px[b + 1]) <= tol && Math.abs(px[a + 2] - px[b + 2]) <= tol;

  // 1) 번지기
  const bg = new Uint8Array(W * H);
  const st = [];
  const seed = (p) => { if (!bg[p]) { bg[p] = 1; st.push(p); } };
  for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
  while (st.length) {
    const p = st.pop(), x = p % W, y = (p / W) | 0, a = at(p);
    for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) {
      if (q >= 0 && !bg[q] && close(a, at(q))) { bg[q] = 1; st.push(q); }
    }
  }

  // 2) 가장 큰 덩어리
  const lab = new Int32Array(W * H).fill(-1);
  let best = -1, bestSize = 0, id = 0;
  for (let p0 = 0; p0 < W * H; p0++) {
    if (bg[p0] || lab[p0] >= 0) continue;
    let size = 0; const s2 = [p0]; lab[p0] = id;
    while (s2.length) {
      const p = s2.pop(); size++;
      const x = p % W, y = (p / W) | 0;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) {
        if (q >= 0 && !bg[q] && lab[q] < 0) { lab[q] = id; s2.push(q); }
      }
    }
    if (size > bestSize) { bestSize = size; best = id; }
    id++;
  }
  const keep = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) keep[p] = lab[p] === best ? 1 : 0;
  // 안쪽 구멍(토핑 사이 등)은 채운다 — 바깥과 이어진 배경만 지운다
  const out = new Uint8Array(W * H);
  const s3 = [];
  const seedOut = (p) => { if (!keep[p] && !out[p]) { out[p] = 1; s3.push(p); } };
  for (let x = 0; x < W; x++) { seedOut(x); seedOut((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { seedOut(y * W); seedOut(y * W + W - 1); }
  while (s3.length) {
    const p = s3.pop(), x = p % W, y = (p / W) | 0;
    for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) {
      if (q >= 0 && !keep[q] && !out[q]) { out[q] = 1; s3.push(q); }
    }
  }

  // 3) 둘레 2px 은 걷고(빛 번짐이 묻은 테), 그다음 1px 은 반투명
  const inside = (p) => !out[p];
  const dist = new Uint8Array(W * H); // 바깥까지 거리 (최대 3)
  for (let p = 0; p < W * H; p++) {
    if (!inside(p)) continue;
    const x = p % W, y = (p / W) | 0;
    let d = 4;
    for (let r = 1; r <= 3 && d === 4; r++) {
      for (let dy = -r; dy <= r && d === 4; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H || out[yy * W + xx]) { d = r; break; }
        }
    }
    dist[p] = d;
  }
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let p = 0; p < W * H; p++) {
    const a = at(p);
    const d = inside(p) ? dist[p] : 0;
    px[a + 3] = d <= 1 ? 0 : d === 2 ? 110 : 255;
    if (px[a + 3]) {
      const x = p % W, y = (p / W) | 0;
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }

  // 4) 정사각형 가운데로 잘라 절반으로 (알파 곱해서 평균)
  const side = Math.max(maxX - minX, maxY - minY) + 9;
  const half = Math.ceil(side / 2);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const x0 = Math.round(cx - side / 2), y0 = Math.round(cy - side / 2);
  const o = new Uint8ClampedArray(half * half * 4);
  for (let y = 0; y < half; y++)
    for (let x = 0; x < half; x++) {
      let r = 0, g = 0, b = 0, al = 0;
      for (let k = 0; k < 4; k++) {
        const sx = x0 + x * 2 + (k & 1), sy = y0 + y * 2 + (k >> 1);
        if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
        const a = (sy * W + sx) * 4, w = px[a + 3];
        r += px[a] * w; g += px[a + 1] * w; b += px[a + 2] * w; al += w;
      }
      const d = (y * half + x) * 4;
      if (al) { o[d] = r / al; o[d + 1] = g / al; o[d + 2] = b / al; }
      o[d + 3] = al / 4;
    }
  writeFileSync(`${OUT}/${name}.png`, encodePng(Buffer.from(o.buffer), half, half));
  console.log(name, `${half}x${half}`, 'kept', bestSize);
});
