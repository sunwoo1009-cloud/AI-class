import { useShop } from '../lib/shop';
import { TAIYAKI_BODY, TAIYAKI_TAIL } from '../screens/menu/FoodIcon';

/** 아이스크림 콘 윤곽 (viewBox 0 0 64 48) — 젤라또 가게 테마의 쿠폰 도장 */
export const CONE_SCOOP = 'M19 22 C14 12 22 3 32 4 C42 3 50 12 45 22 C41 25 23 25 19 22 Z';
export const CONE_BODY = 'M21 24 H43 L33.5 46 H30.5 Z';

/**
 * 쿠폰 도장 한 개의 모양 (2026-11-29) — 가게 테마에 따라 붕어빵 또는 아이스크림 콘.
 * 감싸는 <svg viewBox="0 0 64 48"> 는 부르는 쪽에 있다 (눌러 찍는 움직임이 svg 에 걸려 있다).
 */
export function StampPaths() {
  const shop = useShop();
  if (shop === 'gelato') {
    return (
      <>
        <path d={CONE_SCOOP} />
        <path d={CONE_BODY} />
      </>
    );
  }
  return (
    <>
      <path d={TAIYAKI_TAIL} />
      <path d={TAIYAKI_BODY} />
      <circle className="stamp-eye" cx="14" cy="19" r="3.4" />
    </>
  );
}
