import { describe, expect, it } from 'vitest';
import { REACTIONS, menuItemFor } from '../constants';
import { SHOP_TEXT, getShop, isShop, setShop } from './shop';

describe('가게 테마 (명세 8.9)', () => {
  it('젤라또 가게 메뉴는 사용자가 정한 맛 그대로', () => {
    const names = Object.fromEntries(REACTIONS.map((r) => [r.label, menuItemFor(r, 'gelato').name]));
    expect(names).toEqual({
      과각성: '바닐라',
      '분노·짜증': '딸기',
      '침습적 장면': '초콜릿',
      멍함: '복숭아',
      무력감: '요거트',
      반추: '말차',
    });
  });

  it('붕어빵 가게 메뉴는 예전 그대로', () => {
    expect(menuItemFor(REACTIONS[0], 'bungeo').name).toBe('팥붕어빵');
  });

  it('문구', () => {
    expect(SHOP_TEXT.gelato.intro).toEqual(['어! 젤라또 먹고 싶은데', '집 가는 길에 하나 사갈까?']);
    expect(SHOP_TEXT.gelato.bubble).toBe('맛있겠다! 먹을까?');
    expect(SHOP_TEXT.gelato.coupon).toBe('젤라또 쿠폰');
  });

  it('처음 값은 붕어빵 가게, 저장 없이도 바꿀 수 있다', () => {
    expect(getShop()).toBe('bungeo');
    setShop('gelato', { persist: false });
    expect(getShop()).toBe('gelato');
    setShop('bungeo', { persist: false });
    expect(isShop('gelato')).toBe(true);
    expect(isShop('pizza')).toBe(false);
  });
});
