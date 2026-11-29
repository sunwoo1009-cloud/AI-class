import { describe, expect, it } from 'vitest';
import { shouldGoBack, swipeAxis } from './swipeBack';

describe('왼쪽 끝에서 밀어 뒤로 가기', () => {
  it('처음 움직인 방향으로 가로·세로를 정한다', () => {
    expect(swipeAxis(5, 3)).toBeNull();
    expect(swipeAxis(20, 4)).toBe('h');
    expect(swipeAxis(6, 18)).toBe('v');
  });

  it('80px 넘게 밀면 뒤로', () => {
    expect(shouldGoBack('h', 90, 600)).toBe(true);
    expect(shouldGoBack('h', 60, 600)).toBe(false);
  });

  it('짧아도 빠르게 튕기면 뒤로', () => {
    expect(shouldGoBack('h', 45, 50)).toBe(true);
    expect(shouldGoBack('h', 20, 10)).toBe(false);
  });

  it('세로로 움직였거나 왼쪽으로 밀면 아무것도 하지 않는다', () => {
    expect(shouldGoBack('v', 120, 300)).toBe(false);
    expect(shouldGoBack('h', -100, 300)).toBe(false);
    expect(shouldGoBack(null, 100, 300)).toBe(false);
  });
});
