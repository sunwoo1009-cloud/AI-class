import * as THREE from 'three';
import type { Equipped } from '../avatar/Avatar';

/**
 * 3D 아바타 (2026-11-27) — 사용자가 준 참고 이미지(클레이 인형 느낌의 3D 캐릭터)를 따른다.
 * 큰 머리 · 선으로 그은 눈과 눈썹 · 작은 코 · 큰 귀 · 볼 홍조 · 짧은 몸 · 통 넓은 바지 · 둥근 신발.
 *
 * 규칙은 2D 아바타(src/avatar/Avatar.tsx)와 같다:
 * - 아무것도 안 입힌 부분은 실루엣 한 색이다. 피부를 입혀야 얼굴이 보인다.
 * - 헤어를 안 샀으면 기본 웨이브 모양을 실루엣 색으로.
 * - 색은 2D 와 같은 값을 쓴다 (옷장 썸네일은 여전히 2D 라서 맞춰 둔다).
 *
 * 단위: 바닥 y=0, 키 약 1.9. 앞은 +z.
 */

export const SILHOUETTE = '#574b45';

const SKIN: Record<string, string> = {
  'skin-1': '#fde3cf',
  'skin-2': '#f3c9a3',
  'skin-3': '#d79f6e',
  'skin-4': '#8f5b3b',
};
const HAIR = '#6b4430';
const TOP_COLOR: Record<string, string> = {
  'top-vest': '#fbfaf6',
  'top-shirt': '#cfe0f2',
  'top-cardigan': '#d9bf9a',
  'top-hoodie': '#f3cd4b',
  'top-coat': '#c79a63',
};
const BOTTOM_COLOR: Record<string, string> = {
  'bottom-slacks': '#4a4a52',
  'bottom-jeans': '#4f77a8',
  'bottom-chino': '#d8c39a',
};
const SHOE_COLOR: Record<string, string> = {
  'shoes-sneakers': '#f5f2ec',
  'shoes-dress': '#2b2b2e',
  'shoes-loafer': '#7a4a2c',
};
const INK = '#3a2a22';

/** 머리 */
const HEAD_Y = 1.36;
const HEAD_R = 0.42;
/** 어깨 높이 · 몸통 */
const SHOULDER_Y = 0.98;

/* ------------------------------------------------------------------ */

/**
 * 클레이 표면 요철 (2026-11-27 "질감도 클레이 같이") — 손으로 빚은 듯한 얕은 눌림과 아주 고운 알갱이.
 * 캔버스로 한 번 만들어 모든 재질이 같이 쓴다(bump map).
 */
let clayBump: THREE.CanvasTexture | null = null;
function clayTexture(): THREE.CanvasTexture | null {
  if (clayBump) return clayBump;
  if (typeof document === 'undefined') return null;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = 'rgb(128,128,128)';
  ctx.fillRect(0, 0, size, size);
  // 정해진 씨앗으로 늘 같은 무늬 (렌더마다 달라지지 않게)
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // 손가락으로 누른 듯한 넓고 얕은 눌림 — 가장자리가 이어지게 아홉 칸에 같이 그린다
  for (let i = 0; i < 70; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 10 + rnd() * 26;
    const v = rnd() < 0.5 ? 112 : 146;
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, `rgba(${v},${v},${v},0.55)`);
        g.addColorStop(1, `rgba(${v},${v},${v},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
  }
  // 고운 알갱이
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rnd() - 0.5) * 18;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  clayBump = new THREE.CanvasTexture(c);
  clayBump.wrapS = THREE.RepeatWrapping;
  clayBump.wrapT = THREE.RepeatWrapping;
  clayBump.repeat.set(2, 2);
  return clayBump;
}

/** 같이 쓰는 재질 — 아바타를 버릴 때 지우지 않는다 */
const shared = new WeakSet<THREE.Material>();
const mats = new Map<string, THREE.MeshPhysicalMaterial>();
/**
 * 클레이 질감 — 반사 없이 무르고, 가장자리에 보송한 빛(sheen)이 살짝 돈다.
 * 표면에는 손으로 빚은 요철(bump)을 얕게 준다.
 */
export function mat(color: string, rough = 0.9): THREE.MeshPhysicalMaterial {
  const key = `${color}|${rough}`;
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(color),
      roughness: rough,
      metalness: 0,
      sheen: 0.35,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color('#fff6ec'),
      bumpMap: clayTexture(),
      bumpScale: 1.4,
    });
    mats.set(key, m);
    shared.add(m);
  }
  return m;
}

function mesh(geo: THREE.BufferGeometry, color: string, rough?: number): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat(color, rough));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T {
  o.position.set(x, y, z);
  return o;
}

/** 머리 표면의 한 점 — 가로 각(yaw, 앞=0), 세로 각(pitch, 위=+) */
function onHead(yaw: number, pitch: number, lift = 0): THREE.Vector3 {
  const r = HEAD_R + lift;
  return new THREE.Vector3(
    r * Math.cos(pitch) * Math.sin(yaw),
    HEAD_Y + r * Math.sin(pitch) * 0.95,
    r * Math.cos(pitch) * Math.cos(yaw) * 0.92,
  );
}

/** 표면에 붙이고 바깥을 보게 */
function stick(o: THREE.Object3D, p: THREE.Vector3): THREE.Object3D {
  o.position.copy(p);
  const out = p.clone().sub(new THREE.Vector3(0, HEAD_Y, 0)).add(p);
  o.lookAt(out);
  return o;
}

/**
 * 매끈하게 이어지는 덩어리 (2026-11-29 "부드럽게 이어지는 형태") —
 * 옆에서 본 윤곽 [반지름, 높이] 몇 점을 곡선으로 이어 한 바퀴 돌려 깎는다.
 * 점은 아래에서 위로 적는다. 처음·끝 반지름을 0 으로 두면 끝이 둥글게 닫힌다.
 * 구·원기둥을 이어 붙이면 생기던 각진 단면과 틈이 없어진다.
 */
function lathe(profile: [number, number][], color: string, depth = 1, rough?: number): THREE.Mesh {
  const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)));
  const pts = curve
    .getPoints(Math.max(48, profile.length * 10))
    .map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
  const m = mesh(new THREE.LatheGeometry(pts, 48), color, rough);
  m.scale.set(1, 1, depth);
  return m;
}

/** 같은 색의 조금 진한 쪽 (밑창·소매단처럼 한 덩어리 안의 경계) */
function shade(color: string, dl = -0.08): string {
  return '#' + new THREE.Color(color).offsetHSL(0, 0, dl).getHexString();
}

/** 몸통 앞뒤 납작함 — 몸·골반·조끼·치마가 같은 값을 써야 겹친 면이 맞는다 */
const BODY_DEPTH = 0.8;

/* ------------------------------------------------------------------ */

function buildHead(g: THREE.Group, skin: string, hasSkin: boolean, blush: boolean) {
  const head = mesh(new THREE.SphereGeometry(HEAD_R, 48, 36), skin);
  head.scale.set(1, 0.95, 0.92);
  g.add(at(head, 0, HEAD_Y, 0));

  // 큰 귀
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.1, 24, 18), skin);
    ear.scale.set(0.55, 1, 0.8);
    g.add(at(ear, s * 0.4, HEAD_Y - 0.03, -0.02));
  }

  // 목 — 어깨로 내려가며 살짝 퍼진다
  g.add(lathe([[0, 0.95], [0.1, 0.96], [0.082, 1.0], [0.074, 1.06], [0.078, 1.12], [0, 1.14]], skin));

  if (!hasSkin) return;

  // 눈 — 짧은 가로선 (참고 이미지)
  for (const s of [-1, 1]) {
    const eye = mesh(new THREE.CapsuleGeometry(0.017, 0.05, 6, 12), INK, 0.6);
    stick(eye, onHead(s * 0.3, -0.02, -0.004));
    eye.rotateZ(Math.PI / 2);
    g.add(eye);

    const brow = mesh(new THREE.CapsuleGeometry(0.011, 0.055, 6, 12), INK, 0.6);
    stick(brow, onHead(s * 0.3, 0.16, -0.006));
    brow.rotateZ(Math.PI / 2 + s * 0.08);
    g.add(brow);

    if (blush) {
      const cheek = new THREE.Mesh(
        new THREE.CircleGeometry(0.06, 24),
        new THREE.MeshStandardMaterial({ color: '#f29a92', transparent: true, opacity: 0.45, roughness: 1 }),
      );
      stick(cheek, onHead(s * 0.47, -0.2, 0.004));
      g.add(cheek);
    }
  }

  // 작은 코
  const nose = mesh(new THREE.SphereGeometry(0.032, 16, 12), skin);
  stick(nose, onHead(0, -0.12, 0.01));
  g.add(nose);

  // 작은 입
  const mouth = mesh(new THREE.CapsuleGeometry(0.009, 0.03, 4, 8), '#8b4a3c', 0.6);
  stick(mouth, onHead(0, -0.32, -0.004));
  mouth.rotateZ(Math.PI / 2);
  g.add(mouth);
}

function buildHair(g: THREE.Group, id: string | undefined, silhouette: string) {
  const color = id ? HAIR : silhouette;
  /*
   * 머리카락 바탕 — 세 조각 (2026-11-27 "머리가 비어있어" 고침: 전에는 정수리만 얇게 덮여 옆이 맨머리였다)
   * three.js 구의 가로 각 φ: 앞(+z)이 0.5π, +x 가 π, 뒤(-z)가 1.5π, -x 가 0/2π. 세로 각 θ 는 정수리에서 0.
   *  ① 옆·뒤 껍질: 앞쪽 ±0.75 만 비우고 귀 바로 위(θ≈1.38)까지 덮는다
   *  ② 뒤통수: 뒤쪽만 목덜미(θ≈2.3)까지
   *  ③ 앞 정수리: 이마 위(θ≈1.0)까지 — 그 아래 이마는 비워 두고 앞머리가 내려온다
   */
  const R = HEAD_R + 0.03;
  const shell = (phiStart: number, phiLen: number, thetaLen: number) => {
    const m = mesh(new THREE.SphereGeometry(R, 48, 28, phiStart, phiLen, 0, thetaLen), color);
    m.scale.set(1, 0.95, 0.94);
    return at(m, 0, HEAD_Y + 0.005, -0.005);
  };
  const FRONT = Math.PI / 2;
  g.add(shell(FRONT + 0.75, Math.PI * 2 - 1.5, 1.38));
  g.add(shell(Math.PI * 1.5 - 0.95, 1.9, 2.3));
  g.add(shell(FRONT - 0.8, 1.6, 1.0));

  if (!id || id === 'hair-wave') {
    // 앞머리 — 동글동글한 덩어리가 정수리 끝에서 이마로 내려온다 (참고 이미지)
    for (let i = -3; i <= 3; i++) {
      const lump = mesh(new THREE.SphereGeometry(0.095, 20, 16), color);
      lump.scale.set(1, 0.85, 0.7);
      stick(lump, onHead(i * 0.21, 0.5 - Math.abs(i) * 0.035, 0.0));
      g.add(lump);
    }
    return;
  }
  // 앞 조각 하나 — 바탕보다 살짝 두껍게 얹어 겹치는 면이 깜빡이지 않게 (2026-11-27 앞머리)
  const bang = (phiStart: number, phiLen: number, thetaLen: number) => {
    const m = mesh(new THREE.SphereGeometry(R + 0.014, 40, 24, phiStart, phiLen, 0, thetaLen), color);
    m.scale.set(1, 0.95, 0.95);
    return at(m, 0, HEAD_Y + 0.005, -0.005);
  };

  if (id === 'hair-bob') {
    // 일자 뱅 — 눈썹 바로 위에서 가지런히 자른 앞머리
    g.add(bang(FRONT - 0.78, 1.56, 1.24));
    for (const s of [-1, 1]) {
      const side = mesh(new THREE.CapsuleGeometry(0.1, 0.32, 8, 16), color);
      g.add(at(side, s * 0.4, HEAD_Y - 0.12, -0.04));
    }
    const nape = mesh(new THREE.CapsuleGeometry(0.3, 0.12, 8, 24), color);
    nape.scale.set(1.25, 1, 0.55);
    g.add(at(nape, 0, HEAD_Y - 0.14, -0.2));
    return;
  }
  if (id === 'hair-long') {
    // 가운데 가르마 커튼 앞머리 — 가운데는 짧고 양옆으로 갈수록 내려온다
    // 양쪽 한 조각씩 — 가운데에 가르마 틈을 둔다 (조각을 여럿 겹치면 끝이 계단처럼 보였다)
    g.add(bang(FRONT + 0.07, 0.75, 1.2));
    g.add(bang(FRONT - 0.82, 0.75, 1.2));
    for (const s of [-1, 1]) {
      const side = mesh(new THREE.CapsuleGeometry(0.09, 0.62, 8, 16), color);
      g.add(at(side, s * 0.39, HEAD_Y - 0.3, -0.05));
    }
    const fall = mesh(new THREE.CapsuleGeometry(0.32, 0.55, 8, 24), color);
    fall.scale.set(1.15, 1, 0.45);
    g.add(at(fall, 0, HEAD_Y - 0.33, -0.22));
    return;
  }
  // 포니테일 — 가벼운 동글 앞머리 (웨이브보다 작고 성글게)
  for (let i = -2; i <= 2; i++) {
    const lump = mesh(new THREE.SphereGeometry(0.075, 18, 14), color);
    lump.scale.set(1.1, 0.8, 0.6);
    stick(lump, onHead(i * 0.24, 0.48 - Math.abs(i) * 0.04, 0.0));
    g.add(lump);
  }
  const tail = mesh(new THREE.CapsuleGeometry(0.1, 0.42, 8, 16), color);
  tail.rotation.x = 0.35;
  g.add(at(tail, 0, HEAD_Y - 0.08, -0.5));
  const tie = mesh(new THREE.TorusGeometry(0.075, 0.025, 10, 24), '#e07a8c');
  tie.rotation.x = Math.PI / 2 + 0.35;
  g.add(at(tie, 0, HEAD_Y + 0.15, -0.43));
}

/* ------------------------------------------------------------------ */

function buildTorso(g: THREE.Group, top: string | undefined, silhouette: string, skin: string) {
  const color = top && TOP_COLOR[top] ? TOP_COLOR[top] : silhouette;

  // 몸통 — 아랫단(살짝 말려 들어간 단) → 허리 → 가슴 → 둥근 어깨 → 목둘레가 한 윤곽으로 이어진다
  const sleeve = top === 'top-vest' ? '#fbfaf6' : color;
  g.add(
    lathe(
      [
        [0, 0.545],
        [0.2, 0.55],
        [0.238, 0.575],
        [0.24, 0.62],
        [0.232, 0.7],
        [0.238, 0.8],
        [0.226, 0.9],
        [0.19, 0.965],
        [0.125, 0.995],
        [0.085, 1.005],
        [0, 1.01],
      ],
      sleeve,
      BODY_DEPTH,
    ),
  );

  // 팔 — 살짝 벌린 A 자세. 어깨는 몸통 안에서 둥글게 솟아 나오고 팔꿈치 쪽이 살짝 가늘다.
  // 소매 끝은 한 톤 진한 단으로 접혀 있고, 그 안에서 벙어리장갑 같은 손(엄지 하나)이 나온다.
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.175, SHOULDER_Y - 0.035, 0);
    arm.rotation.z = s * 0.4;
    arm.add(
      lathe(
        [
          [0, -0.34],
          [0.062, -0.342],
          [0.074, -0.325],
          [0.07, -0.24],
          [0.074, -0.13],
          [0.084, -0.03],
          [0.07, 0.04],
          [0, 0.07],
        ],
        sleeve,
      ),
    );
    const cuff = mesh(new THREE.TorusGeometry(0.066, 0.014, 10, 28), shade(sleeve, -0.06));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.33;
    arm.add(cuff);
    const hand = mesh(new THREE.SphereGeometry(0.064, 24, 18), skin);
    hand.scale.set(0.95, 1.1, 0.82);
    hand.position.y = -0.4;
    arm.add(hand);
    const thumb = mesh(new THREE.SphereGeometry(0.026, 14, 10), skin);
    thumb.scale.set(1, 1.3, 1);
    thumb.position.set(-s * 0.03, -0.38, 0.045);
    arm.add(thumb);
    g.add(arm);
  }

  if (!top || !TOP_COLOR[top]) return;

  // 깃 — 셔츠·베스트(안의 셔츠)·코트
  const collar = (c: string) => {
    for (const s of [-1, 1]) {
      // 납작한 둥근 깃 — 상자 모서리 대신 말랑하게 (2026-11-29)
      const flap = mesh(new THREE.SphereGeometry(0.058, 20, 12), c);
      flap.scale.set(1, 0.24, 0.8);
      flap.rotation.set(0.5, s * 0.35, s * -0.5);
      g.add(at(flap, s * 0.07, 0.99, 0.13));
    }
  };

  if (top === 'top-vest') {
    // 셔츠 위에 니트 조끼 — 아래쪽을 감싸는 통
    // 셔츠 몸통을 한 겹 덮는 두툼한 조끼 — 윗단·아랫단이 둥글게 말려 몸에 붙는다 (2026-11-29)
    g.add(
      lathe(
        [
          [0.2, 0.535],
          [0.25, 0.55],
          [0.262, 0.6],
          [0.252, 0.7],
          [0.258, 0.8],
          [0.244, 0.88],
          [0.21, 0.925],
          [0.17, 0.935],
        ],
        '#f3e3bf',
        BODY_DEPTH,
        0.95,
      ),
    );
    // 아랫단 고무뜨개 — 한 톤 진한 띠
    const rib = mesh(new THREE.TorusGeometry(0.252, 0.016, 10, 48), '#e6d2a8');
    rib.rotation.x = Math.PI / 2;
    rib.scale.set(1, BODY_DEPTH, 1);
    g.add(at(rib, 0, 0.56, 0));
    collar('#ffffff');
  } else if (top === 'top-shirt') {
    collar('#e8f1fa');
    for (const y of [0.9, 0.82, 0.74]) {
      g.add(at(mesh(new THREE.SphereGeometry(0.014, 10, 8), INK), 0.02, y, 0.175));
    }
  } else if (top === 'top-cardigan') {
    const inner = mesh(new THREE.ConeGeometry(0.08, 0.2, 3), '#fbfaf6');
    inner.rotation.set(Math.PI, 0, 0);
    inner.scale.set(1, 1, 0.3);
    g.add(at(inner, 0, 0.92, 0.155));
    for (const y of [0.8, 0.7]) g.add(at(mesh(new THREE.SphereGeometry(0.018, 10, 8), '#8a6a45'), 0.03, y, 0.175));
  } else if (top === 'top-hoodie') {
    const hood = mesh(new THREE.TorusGeometry(0.15, 0.06, 14, 30), '#e3b93a');
    hood.rotation.x = Math.PI / 2 - 0.25;
    g.add(at(hood, 0, 1.0, -0.03));
    // 캥거루 주머니 — 몸통에 붙은 둥근 덧댐
    const pocket = mesh(new THREE.CapsuleGeometry(0.05, 0.16, 8, 20), '#e3b93a');
    pocket.rotation.z = Math.PI / 2;
    pocket.scale.set(1, 1, 0.32);
    g.add(at(pocket, 0, 0.66, 0.178));
  } else if (top === 'top-coat') {
    // 무릎까지 오는 코트 자락
    g.add(
      lathe(
        [
          // 치마를 같이 입어도 그 위를 덮도록 치마 윤곽보다 늘 조금 넓다
          [0.2, 0.27],
          [0.33, 0.28],
          [0.348, 0.31],
          [0.326, 0.42],
          [0.274, 0.56],
          [0.252, 0.66],
          [0.2, 0.7],
        ],
        '#c79a63',
        BODY_DEPTH,
      ),
    );
    collar('#b5864f');
    for (const y of [0.85, 0.72, 0.58]) g.add(at(mesh(new THREE.SphereGeometry(0.02, 10, 8), '#6b4a2a'), 0.04, y, 0.2));
  }
}

function buildLegs(g: THREE.Group, bottom: string | undefined, shoes: string | undefined, silhouette: string, skin: string) {
  const pants = bottom && BOTTOM_COLOR[bottom] ? BOTTOM_COLOR[bottom] : null;
  const legColor = pants ?? silhouette;
  // 골반 — 몸통 아랫단 안에서 시작해 두 다리 윗부분을 둥글게 덮는다 (치마면 치마가 덮는다)
  if (bottom !== 'bottom-skirt') {
    g.add(
      lathe(
        [
          [0, 0.46],
          [0.12, 0.465],
          [0.2, 0.5],
          [0.226, 0.56],
          [0.222, 0.63],
          [0, 0.66],
        ],
        legColor,
        BODY_DEPTH,
      ),
    );
  }
  for (const s of [-1, 1]) {
    if (bottom === 'bottom-skirt') {
      // 맨다리 — 종아리가 살짝 도톰하고 발목에서 신발로 들어간다
      const leg = lathe([[0, 0.08], [0.05, 0.09], [0.048, 0.2], [0.056, 0.32], [0.062, 0.46], [0, 0.5]], skin);
      g.add(at(leg, s * 0.1, 0, 0));
    } else {
      // 통 넓은 바지 (참고 이미지) — 밑단으로 갈수록 살짝 넓어지고 끝이 둥글게 접힌다
      const leg = lathe(
        [
          [0, 0.1],
          [0.1, 0.103],
          [0.118, 0.125],
          [0.114, 0.25],
          [0.106, 0.42],
          [0.104, 0.54],
          [0, 0.6],
        ],
        legColor,
      );
      g.add(at(leg, s * 0.11, 0, 0));
      const hem = mesh(new THREE.TorusGeometry(0.11, 0.012, 8, 32), shade(legColor, -0.05));
      hem.rotation.x = Math.PI / 2;
      g.add(at(hem, s * 0.11, 0.122, 0));
    }
    // 둥근 신발 — 앞코가 동그란 몸통 + 한 톤 진한 밑창
    const color = shoes && SHOE_COLOR[shoes] ? SHOE_COLOR[shoes] : silhouette;
    const shoe = mesh(new THREE.SphereGeometry(0.09, 28, 20), color, shoes === 'shoes-dress' ? 0.45 : 0.85);
    shoe.scale.set(1, 0.7, 1.45);
    g.add(at(shoe, s * 0.11, 0.07, 0.035));
    const sole = mesh(
      new THREE.CylinderGeometry(0.088, 0.085, 0.024, 28),
      shade(color, shoes === 'shoes-sneakers' ? -0.12 : -0.1),
    );
    sole.scale.set(1, 1, 1.45);
    g.add(at(sole, s * 0.11, 0.016, 0.035));
    if (shoes === 'shoes-sneakers') {
      // 초록 뒤축 (참고 이미지)
      const heel = mesh(new THREE.SphereGeometry(0.03, 12, 10), '#6fa36b');
      g.add(at(heel, s * 0.11, 0.08, -0.1));
    }
  }
  if (bottom === 'bottom-skirt') {
    // A 라인 치마 — 허리에서 둥글게 시작해 밑단이 살짝 말려 들어간다
    g.add(
      lathe(
        [
          [0, 0.34],
          [0.29, 0.345],
          [0.32, 0.37],
          [0.29, 0.46],
          [0.245, 0.58],
          [0.228, 0.64],
          [0, 0.67],
        ],
        '#34466e',
        BODY_DEPTH,
      ),
    );
  }
}

function buildAccessories(g: THREE.Group, eq: Equipped) {
  if (eq.glasses === 'acc-glasses') {
    for (const s of [-1, 1]) {
      const ring = mesh(new THREE.TorusGeometry(0.075, 0.011, 10, 32), '#2b2b2e', 0.4);
      stick(ring, onHead(s * 0.3, -0.02, 0.03));
      g.add(ring);
    }
    const bridge = mesh(new THREE.CapsuleGeometry(0.008, 0.06, 4, 8), '#2b2b2e', 0.4);
    stick(bridge, onHead(0, 0.0, 0.035));
    bridge.rotateZ(Math.PI / 2);
    g.add(bridge);
  }
  if (eq.neck === 'acc-tie') {
    // 2026-11-29 "짧고 아래로 갈수록 뾰족해" 고침 — 진짜 넥타이 모양:
    // 매듭 아래가 가장 좁고, 내려갈수록 넓어지다가 끝만 짧은 V 로 접힌다. 배꼽 근처까지 길게.
    const TIE = '#2f3e6b';
    const knot = mesh(new THREE.SphereGeometry(0.034, 18, 14), TIE);
    knot.scale.set(1, 0.85, 0.6);
    g.add(at(knot, 0, 0.952, 0.168));
    const outline = new THREE.Shape();
    outline.moveTo(-0.016, 0);
    outline.lineTo(0.016, 0);
    outline.lineTo(0.046, -0.25);
    outline.lineTo(0, -0.295);
    outline.lineTo(-0.046, -0.25);
    outline.closePath();
    const blade = mesh(
      new THREE.ExtrudeGeometry(outline, {
        depth: 0.008,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 3,
      }),
      TIE,
    );
    // 가슴 곡면을 따라 아래쪽이 살짝 앞으로
    blade.rotation.x = -0.07;
    g.add(at(blade, 0, 0.93, 0.176));
  }
  if (eq.neck === 'acc-scarf') {
    const wrap = mesh(new THREE.TorusGeometry(0.15, 0.055, 14, 30), '#c8524a');
    wrap.rotation.x = Math.PI / 2;
    g.add(at(wrap, 0, 1.01, 0));
    const tail = mesh(new THREE.BoxGeometry(0.09, 0.26, 0.04), '#c8524a');
    tail.rotation.z = 0.1;
    g.add(at(tail, 0.08, 0.86, 0.15));
  }
  if (eq.hat === 'acc-cap') {
    // 뒤로 쓴 볼캡 (참고 이미지) — 둥근 정수리 + 뒤로 나온 챙
    const crown = mesh(new THREE.SphereGeometry(HEAD_R + 0.055, 48, 20, 0, Math.PI * 2, 0, Math.PI * 0.42), '#4f74c4');
    crown.scale.set(1, 0.9, 0.95);
    g.add(at(crown, 0, HEAD_Y + 0.04, 0));
    // 정수리 아랫단을 둥글게 말아 칼로 자른 듯한 테두리를 없앤다 (2026-11-29)
    const capR = HEAD_R + 0.055;
    const edge = mesh(new THREE.TorusGeometry(capR * Math.sin(Math.PI * 0.42), 0.018, 10, 64), '#4f74c4');
    edge.rotation.x = Math.PI / 2;
    edge.scale.set(1, 0.95, 1);
    g.add(at(edge, 0, HEAD_Y + 0.04 + capR * Math.cos(Math.PI * 0.42) * 0.9, 0));
    const brim = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 32, 1, false, 0, Math.PI), '#3e5fa6');
    brim.rotation.y = Math.PI / 2;
    brim.scale.set(1, 1, 1.6);
    g.add(at(brim, 0, HEAD_Y + 0.17, -0.42));
    g.add(at(mesh(new THREE.SphereGeometry(0.03, 12, 10), '#3e5fa6'), 0, HEAD_Y + 0.47, 0));
  }
  if (eq.bag === 'acc-backpack') {
    const pack = mesh(new THREE.CapsuleGeometry(0.17, 0.16, 8, 20), '#45444c');
    pack.scale.set(1.1, 1, 0.6);
    g.add(at(pack, 0, 0.8, -0.24));
    // 어깨끈 — 어깨 위를 넘어 앞(몸통 안으로 숨음)에서 뒤(가방)로 걸치는 반원
    for (const s of [-1, 1]) {
      const strap = mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 24, Math.PI), '#45444c');
      strap.rotation.y = Math.PI / 2;
      g.add(at(strap, s * 0.13, 0.84, -0.06));
    }
  }
  if (eq.bag === 'acc-shoulderbag') {
    // 숄더백 (2026-11-29) — 한쪽 어깨에서 몸을 가로질러 반대쪽 허리춤으로 메는 가방.
    // 끈은 어깨 위 → 가슴 앞 대각선 → 가방 → 옆구리 → 등 뒤 대각선 → 어깨로 닫힌 고리.
    const LEATHER = '#a86f48';
    const STRAP = '#8a5a3c';
    const loop = new THREE.CatmullRomCurve3(
      [
        [-0.14, 1.0, 0.0],
        [-0.1, 0.95, 0.16],
        [0.02, 0.8, 0.207],
        [0.12, 0.66, 0.2],
        [0.2, 0.585, 0.205],
        [0.262, 0.62, 0.06],
        [0.19, 0.75, -0.15],
        [0.0, 0.88, -0.2],
        [-0.12, 0.97, -0.13],
      ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      true,
    );
    g.add(mesh(new THREE.TubeGeometry(loop, 160, 0.012, 8, true), STRAP));

    // 가방 몸체 — 모서리가 둥근 납작한 덩어리
    const w = 0.2;
    const h = 0.15;
    const r = 0.035;
    const body = new THREE.Shape();
    body.moveTo(-w / 2 + r, -h / 2);
    body.lineTo(w / 2 - r, -h / 2);
    body.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    body.lineTo(w / 2, h / 2 - r);
    body.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    body.lineTo(-w / 2 + r, h / 2);
    body.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    body.lineTo(-w / 2, -h / 2 + r);
    body.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const bag = mesh(
      new THREE.ExtrudeGeometry(body, {
        depth: 0.04,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.014,
        bevelSegments: 4,
        curveSegments: 10,
      }),
      LEATHER,
    );
    bag.rotation.y = 0.18;
    g.add(at(bag, 0.13, 0.5, 0.17));

    // 덮개 — 윗부분을 덮고 아래가 둥글게 내려온다 + 금색 잠금 단추
    const flap = new THREE.Shape();
    flap.moveTo(-w / 2, 0);
    flap.lineTo(w / 2, 0);
    flap.lineTo(w / 2, -0.04);
    flap.quadraticCurveTo(0, -0.095, -w / 2, -0.04);
    flap.closePath();
    const flapMesh = mesh(
      new THREE.ExtrudeGeometry(flap, {
        depth: 0.006,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.008,
        bevelSegments: 3,
        curveSegments: 12,
      }),
      STRAP,
    );
    flapMesh.rotation.y = 0.18;
    g.add(at(flapMesh, 0.13 + 0.06 * Math.sin(0.18), 0.5 + h / 2 + 0.004, 0.17 + 0.06 * Math.cos(0.18)));
    const clasp = mesh(new THREE.SphereGeometry(0.012, 12, 10), '#e3c27a', 0.4);
    g.add(at(clasp, 0.13 + 0.072 * Math.sin(0.18), 0.5 + h / 2 - 0.075, 0.17 + 0.072 * Math.cos(0.18)));
  }
}

/** 아이템 칸 그림용 — 피부를 안 입혔으면 실루엣 대신 연한 마네킹 색 (2D 의 mannequin 과 같다) */
const MANNEQUIN = '#ddd3c8';

/** 입힌 것대로 아바타 한 벌을 만든다. 바닥 그림자 받이는 따로(scene 쪽에서). */
export function buildAvatar(eq: Equipped, opts: { silhouette?: string; mannequin?: boolean } = {}): THREE.Group {
  const silhouette = opts.silhouette ?? SILHOUETTE;
  const g = new THREE.Group();
  const skin = eq.skin ? (SKIN[eq.skin] ?? silhouette) : opts.mannequin ? MANNEQUIN : silhouette;
  buildLegs(g, eq.bottom, eq.shoes, silhouette, skin);
  buildTorso(g, eq.top, silhouette, skin);
  buildHead(g, skin, Boolean(eq.skin), eq.skin !== 'skin-4');
  buildHair(g, eq.hair, silhouette);
  buildAccessories(g, eq);
  return g;
}

/** 다 쓴 모양을 버린다 (같이 쓰는 재질은 남긴다) */
export function disposeAvatar(g: THREE.Object3D): void {
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      const m = o.material;
      if (m instanceof THREE.Material && !shared.has(m)) m.dispose();
    }
  });
}

/* ------------------------------------------------------------------ */
/* 옷장 배경 (2026-11-27 "배경은 집에 있는 옷장 앞") — 같은 클레이 재질로 */

/**
 * 집 안 옷장 앞: 뒤로 나무 옷장(문 두 짝·손잡이·위 몰딩·받침), 벽(아래 징두리), 나무 바닥, 둥근 러그.
 * 아바타는 러그 가운데(원점)에 선다. 옷장은 돌지 않는다.
 */
export function buildRoom(): THREE.Group {
  const room = new THREE.Group();
  const flat = (geo: THREE.BufferGeometry, color: string, rough = 0.95) => {
    const m = new THREE.Mesh(geo, mat(color, rough));
    m.receiveShadow = true;
    return m;
  };

  // 벽 + 아래 징두리
  room.add(at(flat(new THREE.PlaneGeometry(12, 6), '#efe2d0'), 0, 3, -1.6));
  room.add(at(flat(new THREE.BoxGeometry(12, 0.55, 0.04), '#e2cfb6'), 0, 0.275, -1.58));
  room.add(at(flat(new THREE.BoxGeometry(12, 0.05, 0.07), '#cfb898'), 0, 0.56, -1.57));

  // 나무 바닥 — 판자 결
  const floor = flat(new THREE.PlaneGeometry(12, 8), '#c9a37c');
  floor.rotation.x = -Math.PI / 2;
  room.add(at(floor, 0, 0, 1.2));
  for (let i = -6; i <= 6; i++) {
    const seam = flat(new THREE.BoxGeometry(0.012, 0.002, 8), '#b38c64');
    room.add(at(seam, i * 0.42 + 0.1, 0.001, 1.2));
  }

  // 둥근 러그
  const rug = flat(new THREE.CylinderGeometry(0.85, 0.85, 0.025, 64), '#ead3c4');
  room.add(at(rug, 0, 0.012, 0.05));
  const rugRing = flat(new THREE.TorusGeometry(0.72, 0.03, 10, 64), '#dcbcaa');
  rugRing.rotation.x = Math.PI / 2;
  room.add(at(rugRing, 0, 0.026, 0.05));

  // 나무 옷장
  const W = 2.3;
  const H = 2.45;
  const D = 0.55;
  const Z = -1.3;
  const wood = '#b8875a';
  const door = '#c7976a';
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), mat(wood));
  body.castShadow = true;
  body.receiveShadow = true;
  room.add(at(body, 0, H / 2 + 0.08, Z));
  // 받침과 위 몰딩
  room.add(at(flat(new THREE.BoxGeometry(W + 0.06, 0.1, D + 0.04), '#a3754c'), 0, 0.05, Z));
  room.add(at(flat(new THREE.BoxGeometry(W + 0.14, 0.1, D + 0.1), '#a3754c'), 0, H + 0.13, Z));
  // 문 두 짝 — 가운데 틈, 문마다 안쪽 판
  for (const s of [-1, 1]) {
    const leaf = flat(new THREE.BoxGeometry(W / 2 - 0.08, H - 0.2, 0.04), door);
    room.add(at(leaf, s * (W / 4), H / 2 + 0.08, Z + D / 2 + 0.02));
    const panelTop = flat(new THREE.BoxGeometry(W / 2 - 0.3, 0.9, 0.02), '#cfa277');
    room.add(at(panelTop, s * (W / 4), H * 0.68, Z + D / 2 + 0.05));
    const panelBottom = flat(new THREE.BoxGeometry(W / 2 - 0.3, 0.7, 0.02), '#cfa277');
    room.add(at(panelBottom, s * (W / 4), H * 0.27, Z + D / 2 + 0.05));
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), mat('#8a5f3c', 0.7));
    knob.castShadow = true;
    room.add(at(knob, s * 0.09, H / 2 + 0.1, Z + D / 2 + 0.08));
  }
  return room;
}
