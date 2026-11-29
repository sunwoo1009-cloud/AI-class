/**
 * 왼쪽 끝에서 오른쪽으로 밀어 뒤로 가기 (2026-11-29, 사용자 요청 — 아이폰 쓰는 사람들을 위해).
 *
 * 홈 화면에 추가해 쓰면(standalone) 아이폰에는 브라우저의 뒤로 가기 몸짓이 없다.
 * 화면마다 따로 만들지 않고, 지금 화면 왼쪽 위의 뒤로 가기 버튼(.back-btn)을 대신 눌러 준다 —
 * 그래서 버튼과 똑같이 움직인다(기법 안에서는 한 단계 뒤로, 메뉴 화면에서는 앞 화면으로).
 * 뒤로 가기 버튼이 없는 화면(홈 등)이나 아래 시트가 열려 있을 때는 아무것도 하지 않는다.
 *
 * - 시작은 화면 왼쪽 끝 EDGE px 안에서만 (가운데에서 미는 쿠폰 넘기기·아바타 돌리기와 겹치지 않게)
 * - 세로로 먼저 움직이면(스크롤) 취소
 * - 오른쪽으로 TRIGGER px 넘게 밀거나, 빠르게 튕기면 뒤로
 * - 미는 동안 왼쪽에 ‹ 동그라미가 따라 나온다
 */
const EDGE = 28;
const TRIGGER = 80;
const FLICK_SPEED = 0.6; // px/ms

/** 처음 10px 움직인 방향으로 가로 몸짓인지 세로(스크롤)인지 정한다. 아직 모르면 null */
export function swipeAxis(dx: number, dy: number): 'h' | 'v' | null {
  if (Math.abs(dx) <= 10 && Math.abs(dy) <= 10) return null;
  return Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
}

/** 놓았을 때 뒤로 갈까 — 충분히 밀었거나, 짧아도 빠르게 튕겼으면 */
export function shouldGoBack(axis: 'h' | 'v' | null, dx: number, ms: number): boolean {
  if (axis !== 'h') return false;
  return dx >= TRIGGER || (dx > 30 && dx / Math.max(1, ms) > FLICK_SPEED);
}

function visibleBackButton(): HTMLButtonElement | null {
  if (document.querySelector('.bsheet-wrap')) return null;
  const all = document.querySelectorAll<HTMLButtonElement>('.back-btn');
  for (const b of all) {
    if (b.disabled) continue;
    const r = b.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) return b;
  }
  return null;
}

/** 옆으로 넘긴 가로 목록(옷장 종류 탭 등) 안에서 시작했으면 목록을 되돌리는 몸짓으로 본다 */
function insideScrolledRow(t: EventTarget | null): boolean {
  for (let el = t instanceof Element ? t : null; el && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && el.scrollLeft > 0) return true;
  }
  return false;
}

export function installSwipeBack(): void {
  if (typeof window === 'undefined' || !('ontouchstart' in window)) return;

  let target: HTMLButtonElement | null = null;
  let startX = 0;
  let startY = 0;
  let startT = 0;
  let dx = 0;
  let decided: 'h' | 'v' | null = null;

  const hint = document.createElement('div');
  hint.className = 'swipe-back-hint';
  hint.setAttribute('aria-hidden', 'true');
  hint.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M15 5 L8 12 L15 19" /></svg>';
  document.body.appendChild(hint);

  const show = (p: number) => {
    hint.style.opacity = String(Math.min(1, p * 1.4));
    hint.style.transform = `translate(${-44 + 64 * Math.min(1, p)}px, -50%) scale(${0.7 + 0.3 * Math.min(1, p)})`;
    hint.classList.toggle('is-ready', p >= 1);
  };
  const hide = () => {
    hint.style.opacity = '0';
    hint.style.transform = 'translate(-44px, -50%) scale(0.7)';
    hint.classList.remove('is-ready');
  };
  hide();

  window.addEventListener(
    'touchstart',
    (e) => {
      target = null;
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      if (t.clientX > EDGE) return;
      if (insideScrolledRow(e.target)) return;
      target = visibleBackButton();
      if (!target) return;
      startX = t.clientX;
      startY = t.clientY;
      startT = performance.now();
      dx = 0;
      decided = null;
      hint.style.top = `${t.clientY}px`;
    },
    { passive: true },
  );

  window.addEventListener(
    'touchmove',
    (e) => {
      if (!target) return;
      const t = e.touches[0];
      dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (!decided) decided = swipeAxis(dx, dy);
      if (decided === 'v') {
        target = null;
        hide();
        return;
      }
      if (decided === 'h') show(Math.max(0, dx) / TRIGGER);
    },
    { passive: true },
  );

  const end = () => {
    if (!target) return;
    const go = shouldGoBack(decided, dx, performance.now() - startT);
    const btn = target;
    target = null;
    hide();
    if (go && btn.isConnected) btn.click();
  };
  window.addEventListener('touchend', end, { passive: true });
  window.addEventListener('touchcancel', () => {
    target = null;
    hide();
  });
}
