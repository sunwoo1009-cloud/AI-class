// 붕어빵 가게 메뉴 그림 6개를 오려 낸다 (2026-12-07, 사용자가 준 클레이 그림).
//
// 원본 design/bungeo-*-source.png — 밝은 크림 바탕(일부는 바탕 안에 한 톤 진한 네모)과 옅은 그림자.
// 그림마다
//   1) 모서리에서 잰 바탕색과 TOL 넘게 다른 곳을 '그림'으로 본다(옅은 그림자·바탕 안 네모는 바탕).
//      가장자리에서 '그림이 아닌 곳'으로 번져 바탕을 정한다 — 갈색 테두리에 막혀 반죽 안으로는 못 들어간다.
//      (이웃 색 차이로 번지면 매끈한 클레이 음영을 타고 그림 안까지 번져서 쓰지 않는다.)
//   2) 가장 큰 덩어리가 간식이다. 붕어빵 둘은 그 밖의 큰 덩어리(클레이 김)도 따로 남긴다.
//   3) 간식 안쪽 구멍은 채우고, 가장자리 1px 을 반투명으로 풀어 계단을 줄인다.
//   4) 메뉴판용: 간식만 정사각형 가운데에 두고 ICON px 로 줄인다 → public/images/bungeo/<이름>.png
//      기법 화면용(붕어빵 둘): 간식+김이 다 들어가는 같은 상자로 간식·김을 따로 → <이름>-fish.png, <이름>-steam.png
// 사용: node tools/bungeo-menu.mjs [바탕색과의 허용 차이=40]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const TOL = Number(process.argv[2] ?? 40);
const PEEL = Number(process.argv[3] ?? 45);
const PEEL_STEPS = 14;
const ICON = 256;
const SCENE_H = 420;
const OUT = 'public/images/bungeo';
mkdirSync(OUT, { recursive: true });

const JOBS = [
  { name: 'bun-pizza' },
  { name: 'bun-red' },
  { name: 'egg-bread' },
  { name: 'odeng' },
  { name: 'taiyaki-cream', steam: true },
  { name: 'taiyaki-red', steam: true },
];

for (const job of JOBS) {
  const { width: W, height: H, px } = decodePng(readFileSync(`design/bungeo-${job.name}-source.png`));
  const N = W * H;
  const nbs = (p) => {
    const x = p % W, y = (p / W) | 0, r = [];
    if (x > 0) r.push(p - 1);
    if (x < W - 1) r.push(p + 1);
    if (y > 0) r.push(p - W);
    if (y < H - 1) r.push(p + W);
    return r;
  };
  const ref = [0, 1, 2].map((c) => px[(2 * W + 2) * 4 + c]);
  const solid = new Uint8Array(N);
  for (let p = 0; p < N; p++)
    solid[p] = [0, 1, 2].some((c) => Math.abs(px[p * 4 + c] - ref[c]) > TOL) ? 1 : 0;

  // 1) 가장자리에서 그림이 아닌 곳으로 번지기
  const bg = new Uint8Array(N);
  const st = [];
  const seed = (x, y) => { const p = y * W + x; if (!bg[p] && !solid[p]) { bg[p] = 1; st.push(p); } };
  for (let x = 0; x < W; x++) { seed(x, 0); seed(x, H - 1); }
  for (let y = 0; y < H; y++) { seed(0, y); seed(W - 1, y); }
  while (st.length) {
    const p = st.pop();
    for (const q of nbs(p)) if (!bg[q] && !solid[q]) { bg[q] = 1; st.push(q); }
  }

  // 1-2) 둘레의 그림자 띠 벗기기 — 바탕과 맞닿은 칸 중 바탕색과 PEEL 이하로만 다른 칸을 바탕으로.
  //      진짜 테두리는 진한 갈색이라 남고, 옅은 그림자 띠만 한 겹씩 벗겨진다.
  //      연회색 클레이 김은 바탕과 차이가 작아 같이 벗겨지므로, 간식(가장 큰 덩어리 근처)에만 적용하려고
  //      벗기는 조건에 '어두운 정도'를 쓴다: 밝기가 바탕보다 PEEL 미만으로만 어두운 칸.
  const lum = (p) => (px[p * 4] * 3 + px[p * 4 + 1] * 6 + px[p * 4 + 2]) / 10;
  const refLum = (ref[0] * 3 + ref[1] * 6 + ref[2]) / 10;
  for (let it = 0; it < PEEL_STEPS; it++) {
    const drop = [];
    for (let p = 0; p < N; p++)
      if (!bg[p] && refLum - lum(p) < PEEL && nbs(p).some((q) => bg[q])) drop.push(p);
    if (!drop.length) break;
    for (const p of drop) bg[p] = 1;
  }

  // 2) 덩어리 나누기
  const lab = new Int32Array(N).fill(-1);
  const sizes = [];
  for (let p0 = 0; p0 < N; p0++) {
    if (bg[p0] || lab[p0] >= 0) continue;
    const id = sizes.length;
    let size = 0;
    const s2 = [p0];
    lab[p0] = id;
    while (s2.length) {
      const p = s2.pop();
      size++;
      for (const q of nbs(p)) if (!bg[q] && lab[q] < 0) { lab[q] = id; s2.push(q); }
    }
    sizes.push(size);
  }
  const main = sizes.indexOf(Math.max(...sizes));
  // 김: 간식의 1% 보다 큰 다른 덩어리들
  const steamIds = new Set(
    job.steam ? sizes.map((s, i) => (i !== main && s > sizes[main] * 0.01 ? i : -1)).filter((i) => i >= 0) : [],
  );

  const fill = (pred) => {
    const keep = new Uint8Array(N);
    for (let p = 0; p < N; p++) keep[p] = pred(lab[p]) ? 1 : 0;
    // 안쪽 구멍은 채운다 — 바깥과 이어진 빈칸만 비운다
    const out = new Uint8Array(N);
    const s3 = [];
    const so = (p) => { if (!keep[p] && !out[p]) { out[p] = 1; s3.push(p); } };
    for (let x = 0; x < W; x++) { so(x); so((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { so(y * W); so(y * W + W - 1); }
    while (s3.length) { const p = s3.pop(); for (const q of nbs(p)) so(q); }
    // 알파: 안 = 255, 바깥과 맞닿은 가장자리 1px = 128
    const a = new Uint8Array(N);
    for (let p = 0; p < N; p++) {
      if (out[p]) continue;
      a[p] = nbs(p).some((q) => out[q]) ? 128 : 255;
    }
    return a;
  };

  const bbox = (a) => {
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let p = 0; p < N; p++) if (a[p]) {
      const x = p % W, y = (p / W) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return { x0, y0, x1, y1 };
  };

  // 상자(box)를 잘라 outW×outH 캔버스 가운데에 scale 배로 줄여 넣는다 (면적 평균, 알파 곱해서)
  const render = (a, box, outW, outH, scale) => {
    const o = new Float64Array(outW * outH * 4);
    const bw = box.x1 - box.x0 + 1, bh = box.y1 - box.y0 + 1;
    const offX = (outW - bw * scale) / 2, offY = (outH - bh * scale) / 2;
    const cnt = new Float64Array(outW * outH);
    for (let y = box.y0; y <= box.y1; y++)
      for (let x = box.x0; x <= box.x1; x++) {
        const ox = Math.floor(offX + (x - box.x0 + 0.5) * scale);
        const oy = Math.floor(offY + (y - box.y0 + 0.5) * scale);
        if (ox < 0 || oy < 0 || ox >= outW || oy >= outH) continue;
        const d = oy * outW + ox, p = y * W + x, al = a[p] / 255;
        o[d * 4] += px[p * 4] * al;
        o[d * 4 + 1] += px[p * 4 + 1] * al;
        o[d * 4 + 2] += px[p * 4 + 2] * al;
        o[d * 4 + 3] += al;
        cnt[d]++;
      }
    const res = Buffer.alloc(outW * outH * 4);
    for (let d = 0; d < outW * outH; d++) {
      if (!cnt[d] || !o[d * 4 + 3]) continue;
      const al = o[d * 4 + 3];
      res[d * 4] = Math.round(o[d * 4] / al);
      res[d * 4 + 1] = Math.round(o[d * 4 + 1] / al);
      res[d * 4 + 2] = Math.round(o[d * 4 + 2] / al);
      res[d * 4 + 3] = Math.round((al / cnt[d]) * 255);
    }
    return res;
  };

  // 4-1) 메뉴판용 — 간식만, 정사각형
  const food = fill((id) => id === main);
  const fb = bbox(food);
  const side = Math.max(fb.x1 - fb.x0 + 1, fb.y1 - fb.y0 + 1);
  writeFileSync(`${OUT}/${job.name}.png`, encodePng(render(food, fb, ICON, ICON, (ICON * 0.96) / side), ICON, ICON));
  console.log(job.name, 'food', fb, 'blobs', sizes.length);

  // 4-2) 기법 화면용 — 간식과 김을 같은 상자로
  if (job.steam) {
    const steam = fill((id) => steamIds.has(id));
    const both = new Uint8Array(N);
    for (let p = 0; p < N; p++) both[p] = Math.max(food[p], steam[p]);
    const box = bbox(both);
    const bw = box.x1 - box.x0 + 1, bh = box.y1 - box.y0 + 1;
    const scale = SCENE_H / bh;
    const outW = Math.round(bw * scale);
    writeFileSync(`${OUT}/${job.name}-fish.png`, encodePng(render(food, box, outW, SCENE_H, scale), outW, SCENE_H));
    writeFileSync(`${OUT}/${job.name}-steam.png`, encodePng(render(steam, box, outW, SCENE_H, scale), outW, SCENE_H));
    console.log(job.name, 'scene', outW, 'x', SCENE_H, 'steam blobs', steamIds.size, 'fish box', fb, 'all box', box);
  }
}
