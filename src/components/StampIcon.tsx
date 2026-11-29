/** 붕어빵 도장 — 동그란 테두리 안 붕어빵 (옷장 도장 수 · 홈 도장 수에 같이 쓴다) */
export function StampIcon({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="10.5" fill="none" stroke="var(--stamp-ink)" strokeWidth="2" />
      <ellipse cx="11" cy="12.5" rx="5.5" ry="4" fill="var(--stamp-ink)" />
      <path d="M15.5 12.5 L19 9.5 L19 15.5 Z" fill="var(--stamp-ink)" />
    </svg>
  );
}
