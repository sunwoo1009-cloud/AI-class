import type { FoodIconId } from '../../types';

/**
 * 메뉴판 띠에 올라가는 간식 그림.
 *
 * 납작한 평면 일러스트라 글자 크기로 줄여도 형태가 남는다.
 * 품목 이름이 바로 아래에 적히므로 그림은 읽어줄 필요가 없다 (aria-hidden).
 */
export function FoodIcon({
  kind,
  className = 'strip-icon',
}: {
  kind: FoodIconId;
  className?: string;
}) {
  const photo = GELATO_PHOTO[kind];
  return (
    <svg
      className={className}
      viewBox="0 0 64 48"
      aria-hidden="true"
      focusable="false"
    >
      {photo ? (
        // 젤라또 컵은 사용자가 준 클레이 그림 (2026-11-30). 정사각형 그림을 칸 가운데에.
        <image
          href={`${import.meta.env.BASE_URL}images/gelato/${photo}.png`}
          x="6"
          y="-2"
          width="52"
          height="52"
          preserveAspectRatio="xMidYMid meet"
        />
      ) : (
        shape(kind)
      )}
    </svg>
  );
}

/**
 * 젤라또 컵 그림 파일 (public/images/gelato/*.png).
 * 원본 design/gelato-cups-source.png 에서 tools/gelato-cups.mjs 로 잘라 냈다.
 */
const GELATO_PHOTO: Partial<Record<FoodIconId, string>> = {
  gelatoVanilla: 'vanilla',
  gelatoStrawberry: 'strawberry',
  gelatoChoco: 'choco',
  gelatoPeach: 'peach',
  gelatoYogurt: 'yogurt',
  gelatoMatcha: 'matcha',
};

/** 붕어빵 윤곽. 메뉴판 그림과 마무리 화면 도장이 같은 모양을 쓴다. */
export const TAIYAKI_TAIL = 'M43 10 L62 3 L57 24 L62 45 L43 38 Z';
export const TAIYAKI_BODY =
  'M45 11 C36 2 16 2 8 12 C2 20 2 28 8 36 C16 46 36 46 45 37 Z';

/** 붕어빵 — 속 색깔만 바꿔 팥/슈크림을 구분한다 */
function taiyaki(filling: string) {
  return (
    <>
      <path
        d={TAIYAKI_TAIL}
        fill="#d9a95f"
        stroke="#6b5133"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d={TAIYAKI_BODY}
        fill="#d9a95f"
        stroke="#6b5133"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <ellipse cx="28" cy="24" rx="13" ry="8" fill={filling} />
      <circle cx="14" cy="19" r="2.6" fill="#6b5133" />
      <path
        d="M20 37 l3 5 M28 38 l3 5 M36 36 l3 5"
        stroke="#b8863f"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </>
  );
}

/** 호빵 — 위에 찍힌 점 색으로 팥/피자를 구분한다 */
function bun(dot: string) {
  return (
    <>
      <circle
        cx="32"
        cy="25"
        r="19"
        fill="#f6efe2"
        stroke="#6b5133"
        strokeWidth="2"
      />
      <rect
        x="9"
        y="39"
        width="46"
        height="6"
        rx="3"
        fill="#eae1cf"
        stroke="#6b5133"
        strokeWidth="2"
      />
      <ellipse cx="32" cy="19" rx="9" ry="5.5" fill={dot} />
    </>
  );
}

/**
 * 젤라또 한 컵 (2026-11-29, 젤라또 가게 테마) — 종이컵에 몽글한 한 덩이, 스푼 하나.
 * 덩이 색과 위에 얹은 작은 장식(과일 조각·칩)으로 맛을 구분한다.
 */
function gelato(scoop: string, shade: string, bits?: string) {
  const line = { stroke: '#6b5133', strokeWidth: 2, strokeLinejoin: 'round' as const };
  return (
    <>
      <path d="M44 4 L39 20" stroke="#6b5133" strokeWidth="5" strokeLinecap="round" />
      <path d="M44 4 L39 20" stroke="#efe3cf" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M14 25 C12 15 20 8 28 11 C32 5 42 6 45 13 C52 13 54 21 50 25 Z"
        fill={scoop}
        {...line}
      />
      <path d="M20 21 C24 18 28 19 31 21 M35 17 C38 15 42 16 44 19" stroke={shade} strokeWidth="2" strokeLinecap="round" fill="none" />
      {bits ? (
        <g fill={bits}>
          <circle cx="24" cy="15" r="1.8" />
          <circle cx="37" cy="12" r="1.6" />
          <circle cx="44" cy="20" r="1.6" />
        </g>
      ) : null}
      <path d="M12 25 H52 L47 45 H17 Z" fill="#f4a7b9" {...line} />
      <path d="M14.5 32 H49.5" stroke="#fbe4ea" strokeWidth="2.4" />
    </>
  );
}

/**
 * 젤라또 콘 (2026-11-29, 젤라또 가게 테마의 느린 호흡) — viewBox 0 0 64 106 아래쪽에 선다.
 * 딸기 핑크 한 덩이 + 와플 콘. clipId 는 화면에 둘 이상 그려도 겹치지 않게 부르는 쪽이 준다.
 */
export function gelatoConeShape(clipId: string) {
  const line = { stroke: '#6b5133', strokeWidth: 2, strokeLinejoin: 'round' as const };
  const cone = 'M13 64 H51 L33.5 103 H30.5 Z';
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <path d={cone} />
        </clipPath>
      </defs>
      <path d={cone} fill="#e8b878" {...line} />
      <g clipPath={`url(#${clipId})`} stroke="#c58f4f" strokeWidth="1.6" fill="none">
        <path d="M6 70 L40 104 M18 64 L52 98 M30 62 L60 92 M58 70 L24 104 M46 64 L12 98 M34 62 L4 92" />
      </g>
      <path
        d="M9 60 C5 44 17 30 32 31 C47 30 59 44 55 60 C52 61 51 66 47 64 C44 67 40 62 37 66 C34 62 30 67 27 64 C24 67 20 62 17 65 C14 62 12 63 9 60 Z"
        fill="#f4a7b9"
        {...line}
      />
      <ellipse cx="23" cy="42" rx="6" ry="3.4" fill="#ffffff" opacity="0.55" transform="rotate(-24 23 42)" />
      <g fill="#c94a62">
        <circle cx="38" cy="44" r="1.7" />
        <circle cx="45" cy="52" r="1.5" />
        <circle cx="29" cy="53" r="1.5" />
      </g>
    </>
  );
}

/** SVG 껍데기 없이 모양만. 다른 그림과 겹쳐 쓸 때 (호흡 화면의 김 등). */
export function foodShape(kind: FoodIconId) {
  return shape(kind);
}

function shape(kind: FoodIconId) {
  switch (kind) {
    case 'gelatoVanilla':
      return gelato('#f6e3a8', '#e2c77d', '#3b2a20');
    case 'gelatoStrawberry':
      return gelato('#f3b3c0', '#e0899c', '#c94a62');
    case 'gelatoChoco':
      return gelato('#8a5a43', '#6c4230');
    case 'gelatoPeach':
      return gelato('#f7b98f', '#e79a6c');
    case 'gelatoYogurt':
      return gelato('#fbf7f0', '#e3dccf', '#9fb6d6');
    case 'gelatoMatcha':
      return gelato('#a9bd7a', '#8aa35a');
    case 'taiyakiRed':
      return taiyaki('#7a4635');
    case 'taiyakiCream':
      return taiyaki('#eed89a');
    case 'bunRed':
      return bun('#7a4635');
    case 'bunPizza':
      return bun('#b4654a');
    case 'odeng':
      // 세로 꼬치에 어묵 두 장을 꿴 모습. 아래로 나온 막대가 손잡이다.
      return (
        <>
          <rect
            x="30"
            y="1"
            width="4"
            height="46"
            rx="2"
            fill="#9b7b52"
            stroke="#6b5133"
            strokeWidth="1.2"
          />
          <circle
            cx="32"
            cy="45"
            r="2.4"
            fill="#9b7b52"
            stroke="#6b5133"
            strokeWidth="1.2"
          />
          <path
            d="M8 7 C24 -1 40 15 56 7 L56 17 C40 25 24 9 8 17 Z"
            fill="#e0c79a"
            stroke="#6b5133"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M8 21 C24 13 40 29 56 21 L56 31 C40 39 24 23 8 31 Z"
            fill="#e0c79a"
            stroke="#6b5133"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </>
      );
    case 'eggBread':
      return (
        <>
          <rect
            x="8"
            y="14"
            width="48"
            height="30"
            rx="14"
            fill="#d9a95f"
            stroke="#6b5133"
            strokeWidth="2"
          />
          <ellipse
            cx="32"
            cy="20"
            rx="15"
            ry="10"
            fill="#fbf6ea"
            stroke="#6b5133"
            strokeWidth="1.6"
          />
          <circle cx="32" cy="20" r="5" fill="#e0b24d" />
        </>
      );
  }
}
