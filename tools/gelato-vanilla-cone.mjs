// 바닐라 콘 그림에서 콘만 오려 낸다 (2026-11-30, 젤라또 테마의 느린 호흡 그림).
//
// 원본 design/gelato-vanilla-cone-source.png (949×1658) — 연분홍 바탕 + 왼쪽 옅은 그림자.
// 크림색 아이스크림은 바탕만큼 연해서 채도(gelato-cone.mjs 방식)로는 갈리지 않는다.
// 대신 '초록 − 파랑' 으로 가른다:
//   분홍 바탕 ≈ −2~+3, 바탕 위 그림자 ≈ +7, 바닐라 ≈ +25~+40, 콘 ≈ +60 이상, 초코칩 ≈ +20.
// LOW 아래는 투명, HIGH 위는 불투명, 사이는 반투명. 가장 큰 덩어리만, 안쪽 구멍(반사광)은 채운다.
// 마지막으로 1/SCALE 로 줄인다 (화면에는 세로 200px 쯤으로 보인다).
// 사용: node tools/gelato-vanilla-cone.mjs [LOW=12] [HIGH=20] [SCALE=4]
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const LOW = Number(process.argv[2] ?? 12);
const HIGH = Number(process.argv[3] ?? 20);
const SCALE = Number(process.argv[4] ?? 4);
const { width: W, height: H, px } = decodePng(readFileSync('design/gelato-vanilla-cone-source.png'));

const score = (p) => px[p * 4 + 1] - px[p * 4 + 2];
const nbs = (p) => {
  const x = p % W, y = (p / W) | 0, r = [];
  if (x > 0) r.push(p - 1);
  if (x < W - 1) r.push(p + 1);
  if (y > 0) r.push(p - W);
  if (y < H - 1) r.push(p + W);
  return r;
};

// 1) 물체 후보 → 가장 큰 덩어리
const solid = new Uint8Array(W * H);
for (let p = 0; p < W * H; p++) solid[p] = score(p) >= LOW ? 1 : 0;
const lab = new Int32Array(W * H).fill(-1);
let best = -1, bestSize = 0, id = 0;
for (let p0 = 0; p0 < W * H; p0++) {
  if (!solid[p0] || lab[p0] >= 0) continue;
  let size = 0;
  const st = [p0];
  lab[p0] = id;
  while (st.length) {
    const p = st.pop();
    size++;
    for (const q of nbs(p)) if (solid[q] && lab[q] < 0) { lab[q] = id; st.push(q); }
  }
  if (size > bestSize) { bestSize = size; best = id; }
  id++;
}

// 2) 바깥과 이어진 곳만 배경
const outside = new Uint8Array(W * H);
const st = [];
const seed = (p) => { if (lab[p] !== best && !outside[p]) { outside[p] = 1; st.push(p); } };
for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
while (st.length) {
  const p = st.pop();
  for (const q of nbs(p)) if (lab[q] !== best && !outside[q]) { outside[q] = 1; st.push(q); }
}

// 3) 알파 — 경계 바로 바깥 픽셀은 점수에 따라 반투명
const alpha = new Uint8Array(W * H);
let minX = W, minY = H, maxX = 0, maxY = 0;
for (let p = 0; p < W * H; p++) {
  let a = 255;
  if (outside[p]) {
    const s = score(p);
    a = nbs(p).some((q) => !outside[q]) && s > LOW - 6
      ? Math.round(Math.min(1, (s - (LOW - 6)) / (HIGH - LOW + 6)) * 255)
      : 0;
  }
  alpha[p] = a;
  if (a) {
    const x = p % W, y = (p / W) | 0;
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
}

// 4) 물체만 남게 잘라 1/SCALE 로 (알파 곱해서 평균)
const cw = maxX - minX + 1, ch = maxY - minY + 1;
const ow = Math.ceil(cw / SCALE), oh = Math.ceil(ch / SCALE);
const out = Buffer.alloc(ow * oh * 4);
for (let y = 0; y < oh; y++)
  for (let x = 0; x < ow; x++) {
    let r = 0, g = 0, b = 0, al = 0, n = 0;
    for (let dy = 0; dy < SCALE; dy++)
      for (let dx = 0; dx < SCALE; dx++) {
        const sx = minX + x * SCALE + dx, sy = minY + y * SCALE + dy;
        n++;
        if (sx > maxX || sy > maxY) continue;
        const p = sy * W + sx, w = alpha[p];
        r += px[p * 4] * w; g += px[p * 4 + 1] * w; b += px[p * 4 + 2] * w; al += w;
      }
    const d = (y * ow + x) * 4;
    if (al) { out[d] = r / al; out[d + 1] = g / al; out[d + 2] = b / al; }
    out[d + 3] = al / n;
  }
writeFileSync('public/images/gelato/cone-vanilla.png', encodePng(out, ow, oh));
console.log(`${ow}x${oh} (원본에서 ${cw}x${ch} 부분)`);
