// 젤라또 콘 그림에서 콘만 오려 낸다 (2026-11-30, 젤라또 테마의 자기 거리두기 그림).
//
// 원본 design/gelato-cone-source.png 은 연분홍 바탕 + 왼쪽 아래 옅은 그림자.
// 아이스크림이 바탕과 같은 분홍 계열이라 '이웃 색 따라 번지기'(cutout.mjs)는 아이스크림까지 지웠다.
// 대신 색의 진하기(채도 = 가장 큰 채널 − 가장 작은 채널)로 가른다.
//   바탕 ≈ 28~30, 그림자 ≈ 40, 아이스크림 ≈ 60 이상, 콘 ≈ 90 이상.
// LOW 아래는 투명, HIGH 위는 불투명, 그 사이는 반투명(가장자리 부드럽게).
// 그다음 가장 큰 덩어리만 남기고 안쪽 구멍(밝은 반사광)은 채운다.
// 사용: node tools/gelato-cone.mjs [LOW=50] [HIGH=60]  (44 면 왼쪽 아래 그림자가 거뭇하게 남았다)
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const LOW = Number(process.argv[2] ?? 50);
const HIGH = Number(process.argv[3] ?? 60);
const img = decodePng(readFileSync('design/gelato-cone-source.png'));
const { width: W, height: H, px } = img;

const chroma = (p) => {
  const a = p * 4;
  return Math.max(px[a], px[a + 1], px[a + 2]) - Math.min(px[a], px[a + 1], px[a + 2]);
};

// 1) 진한 곳 = 물체 후보
const solid = new Uint8Array(W * H);
for (let p = 0; p < W * H; p++) solid[p] = chroma(p) >= LOW ? 1 : 0;

// 2) 가장 큰 덩어리
const lab = new Int32Array(W * H).fill(-1);
let best = -1, bestSize = 0, id = 0;
const nbs = (p) => {
  const x = p % W, y = (p / W) | 0, r = [];
  if (x > 0) r.push(p - 1);
  if (x < W - 1) r.push(p + 1);
  if (y > 0) r.push(p - W);
  if (y < H - 1) r.push(p + W);
  return r;
};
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

// 3) 바깥과 이어진 곳만 배경 — 안쪽 구멍(반사광)은 물체로 채운다
const outside = new Uint8Array(W * H);
const st = [];
const seed = (p) => { if (lab[p] !== best && !outside[p]) { outside[p] = 1; st.push(p); } };
for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
while (st.length) {
  const p = st.pop();
  for (const q of nbs(p)) if (lab[q] !== best && !outside[q]) { outside[q] = 1; st.push(q); }
}

// 4) 알파 — 안쪽은 불투명, 바깥 경계 근처는 진하기에 따라 반투명
const out = Buffer.alloc(W * H * 4);
for (let p = 0; p < W * H; p++) {
  const a = p * 4;
  out[a] = px[a];
  out[a + 1] = px[a + 1];
  out[a + 2] = px[a + 2];
  let alpha;
  if (!outside[p]) alpha = 255;
  else {
    // 덩어리에 바로 붙은 바깥 픽셀만 진하기로 살짝 남긴다 (계단 줄이기)
    const touches = nbs(p).some((q) => !outside[q]);
    const c = chroma(p);
    alpha = touches && c > LOW - 8 ? Math.round(Math.min(1, (c - (LOW - 8)) / (HIGH - LOW + 8)) * 255) : 0;
  }
  out[a + 3] = alpha;
}
writeFileSync('public/images/gelato/cone.png', encodePng(out, W, H));
console.log(`남긴 덩어리 ${bestSize}px / 전체 ${W * H}px`);
