import { useSyncExternalStore } from 'react';
import { loadShopRaw, saveShopRaw } from '../storage/store';

/**
 * 가게 테마 (2026-11-29, 명세 8.9) — 붕어빵 가게 · 젤라또 가게.
 *
 * 테마가 바꾸는 것: 색(tokens.css 의 [data-shop='gelato']), 화면 바탕 그림,
 * 인트로·홈 말풍선 문구, 홈 배경, 반응 메뉴판 품목, 쿠폰 이름과 도장 그림.
 * 기록·분기 규칙·기법에는 아무 영향이 없다 (표시만 바뀐다).
 *
 * 앱은 설정에서 고른 값을 저장한다. 발표용 모음은 저장하지 않고 지금 보는 화면만 바꾼다.
 */
export type Shop = 'bungeo' | 'gelato';

export const SHOPS: { id: Shop; label: string }[] = [
  { id: 'gelato', label: '젤라또 가게' },
  { id: 'bungeo', label: '붕어빵 가게' },
];

export function isShop(v: unknown): v is Shop {
  return v === 'bungeo' || v === 'gelato';
}

let current: Shop = (() => {
  const raw = loadShopRaw();
  return isShop(raw) ? raw : 'bungeo';
})();
const subs = new Set<() => void>();

function apply(): void {
  if (typeof document !== 'undefined') document.documentElement.dataset.shop = current;
}
apply();

export function getShop(): Shop {
  return current;
}

/** 테마를 바꾼다. persist=false 면 저장하지 않는다 (발표용 모음). */
export function setShop(next: Shop, { persist = true }: { persist?: boolean } = {}): void {
  if (persist) saveShopRaw(next);
  if (next === current) return;
  current = next;
  apply();
  subs.forEach((fn) => fn());
}

function subscribe(fn: () => void): () => void {
  subs.add(fn);
  return () => subs.delete(fn);
}

export function useShop(): Shop {
  return useSyncExternalStore(subscribe, getShop, getShop);
}

/** 테마마다 다른 짧은 말 */
export const SHOP_TEXT: Record<
  Shop,
  { intro: [string, string]; bubble: string; coupon: string; stamp: string }
> = {
  bungeo: {
    intro: ['어! 붕어빵 냄새다.', '집 가는 길에 하나 사갈까?'],
    bubble: '맛있는 냄새! 먹을까?',
    coupon: '붕어빵 쿠폰',
    stamp: '붕어빵 도장',
  },
  gelato: {
    intro: ['어! 젤라또 먹고 싶은데', '집 가는 길에 하나 사갈까?'],
    bubble: '맛있겠다! 먹을까?',
    coupon: '젤라또 쿠폰',
    stamp: '젤라또 도장',
  },
};
