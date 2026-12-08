// 캘린더 연동 화면 3단계 툴팁의 예시 그림 (2026-12-08, 사용자가 준 휴대폰 캡처).
// 달력: 맨 위 머리줄(이름 동그라미)은 빼고 요일~8일이 있는 주까지만. 둘 다 반으로 줄인다.
// 사용: node tools/calendar-example.mjs <달력 캡처> <일정 캡처>
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

function cropHalf(file, y0, y1, out) {
  const { width: W, height: H, px } = decodePng(readFileSync(file));
  const top = y0, bot = Math.min(y1, H);
  const w = W >> 1, h = (bot - top) >> 1;
  const o = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let c = 0; c < 4; c++) {
        let s = 0;
        for (let dy = 0; dy < 2; dy++)
          for (let dx = 0; dx < 2; dx++) s += px[((top + y * 2 + dy) * W + x * 2 + dx) * 4 + c];
        o[(y * w + x) * 4 + c] = Math.round(s / 4);
      }
  writeFileSync(out, encodePng(o, w, h));
  console.log(out, w, 'x', h);
}
cropHalf(process.argv[2], 330, 1066, 'public/images/calendar/example-month.png');
cropHalf(process.argv[3], 0, 962, 'public/images/calendar/example-event.png');
