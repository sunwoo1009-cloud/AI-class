import { useShop } from '../lib/shop';

/**
 * 도장 — 동그란 테두리 안 붕어빵, 젤라또 가게 테마면 아이스크림 콘 (2026-11-29).
 * 옷장 도장 수 · 홈 도장 수에 같이 쓴다.
 */
export function StampIcon({ size = 20 }: { size?: number }) {
  const shop = useShop();
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="10.5" fill="none" stroke="var(--stamp-ink)" strokeWidth="2" />
      {shop === 'gelato' ? (
        <g fill="var(--stamp-ink)">
          <path d="M8 11 C6.6 7.6 9.2 5 12 5.2 C14.8 5 17.4 7.6 16 11 C14.6 12 9.4 12 8 11 Z" />
          <path d="M8.8 12 H15.2 L12.5 19 H11.5 Z" />
        </g>
      ) : (
        <>
          <ellipse cx="11" cy="12.5" rx="5.5" ry="4" fill="var(--stamp-ink)" />
          <path d="M15.5 12.5 L19 9.5 L19 15.5 Z" fill="var(--stamp-ink)" />
        </>
      )}
    </svg>
  );
}
