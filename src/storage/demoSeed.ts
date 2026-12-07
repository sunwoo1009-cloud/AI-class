import type { CheckIn, JournalEntry, Settings, WeeklySessionCount } from '../types';

/**
 * 발표용 예시 기록 (2026-12-07) — `?screens=<화면>&demo=1` 로 열면 이 기록을 보여준다.
 *
 * 브라우저 저장소(localStorage)는 읽지도 쓰지도 않고, 탭이 살아 있는 동안 메모리에만 둔다
 * (store.ts 의 read/write 가 데모일 때 여기로 간다). 그래서 발표 화면을 열어도 내 진짜 기록은 그대로다.
 * 내용은 tools/gen-seed.mjs 의 샘플과 같다 — 최근 7일에 7.2 자원 제안 카드 조건 셋이 모두 걸리고,
 * 돌아보기에서 하강폭이 커진 것으로 보이게 했다.
 */
export function demoSeed(keys: {
  schemaVersion: string;
  settings: string;
  checkIns: string;
  journal: string;
  weeklySessions: string;
  stamps: string;
}): Record<string, unknown> {
  const now = new Date();
  const daysAgo = (d: number, hour = 16, min = 10) => {
    const t = new Date(now);
    t.setDate(t.getDate() - d);
    t.setHours(hour, min, 0, 0);
    return t;
  };
  const ymd = (t: Date) =>
    `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

  let n = 0;
  const ci = (
    d: number,
    reactions: CheckIn['reactions'],
    sudsPre: number,
    techniques: CheckIn['techniques'],
    hour = 16,
    extra: Partial<CheckIn> = {},
  ): CheckIn => ({
    id: `demo-${++n}`,
    timestamp: daysAgo(d, hour).toISOString(),
    reactions,
    sudsPre,
    techniques,
    ruminationSafetyFlag: false,
    externalResourceOffered: false,
    readiness: 'ready',
    ...extra,
  });

  const checkIns: CheckIn[] = [
    // 최근 7일 — 주간 요약 + 자원 제안 카드(7.2) 조건 1·2·3 모두
    ci(0, ['intrusion'], 8, [{ id: 'slow_breathing', sudsPost: 5 }], 11),
    ci(0, ['anger'], 6, [{ id: 'self_distancing', sudsPost: 3 }], 15),
    ci(
      1,
      ['intrusion', 'rumination'],
      9,
      [
        { id: 'slow_breathing', sudsPost: 9 },
        { id: 'containment', sudsPost: 8 },
      ],
      17,
      { externalResourceOffered: true },
    ),
    ci(2, ['anger'], 7, [{ id: 'slow_breathing', sudsPost: 7 }]),
    ci(3, ['heaviness'], 5, [{ id: 'compassion', sudsPost: 3 }]),
    ci(4, ['hyperarousal'], 6, [{ id: 'slow_breathing', sudsPost: 3 }], 14),
    ci(5, ['numbness'], 4, [{ id: 'grounding', sudsPost: 2 }]),
    ci(6, ['hyperarousal'], 3, []),

    // 8~28일 전
    ci(9, ['anger'], 6, [{ id: 'self_distancing', sudsPost: 3 }]),
    ci(10, ['hyperarousal'], 7, [{ id: 'slow_breathing', sudsPost: 3 }], 13),
    ci(12, ['rumination'], 7, [{ id: 'detachment', sudsPost: 4 }]),
    ci(15, ['heaviness'], 5, [{ id: 'compassion', sudsPost: 2 }]),
    ci(17, ['intrusion'], 7, [{ id: 'containment', sudsPost: 4 }], 11),
    ci(19, ['intrusion'], 8, [{ id: 'slow_breathing', sudsPost: 5 }]),
    ci(23, ['numbness'], 6, [{ id: 'grounding', sudsPost: 4 }]),
    ci(26, ['anger'], 5, [{ id: 'self_distancing', sudsPost: 2 }]),

    // 29~56일 전 — 하강폭을 작게 둬서 요즘 조절이 늘어난 것으로 보이게
    ci(30, ['hyperarousal'], 7, [{ id: 'slow_breathing', sudsPost: 6 }]),
    ci(34, ['anger'], 6, [{ id: 'self_distancing', sudsPost: 5 }]),
    ci(38, ['intrusion'], 8, [{ id: 'slow_breathing', sudsPost: 7 }]),
    ci(43, ['heaviness'], 6, [{ id: 'compassion', sudsPost: 5 }]),
    ci(48, ['rumination'], 5, [{ id: 'detachment', sudsPost: 4 }]),
    ci(53, ['numbness'], 7, [{ id: 'grounding', sudsPost: 6 }]),
  ];

  // 주의 월요일
  const weekStart = (d: number) => {
    const t = daysAgo(d);
    const dow = t.getDay();
    t.setDate(t.getDate() + (dow === 0 ? -6 : 1 - dow));
    return ymd(t);
  };
  // 최근 4주는 24회, 그 전은 17회 — 돌아보기의 비귀인 문구 조건
  const weeklySessions: WeeklySessionCount[] = Array.from({ length: 8 }, (_, w) => ({
    weekStart: weekStart(w * 7),
    sessions: w < 4 ? 24 : 17,
  }));

  const entry = (d: number, drain: string, response: string, feel: string): JournalEntry => {
    const at = daysAgo(d, 19, 40).toISOString();
    return {
      id: `demo-journal-${d}`,
      date: ymd(daysAgo(d)),
      answers: [
        { promptId: 'drain', text: drain },
        { promptId: 'response', text: response },
        { promptId: 'let_go', text: feel },
      ],
      createdAt: at,
      updatedAt: at,
    };
  };
  const journal: JournalEntry[] = [
    entry(1, '오후에 회기가 세 개 연달아 있어서 쉴 틈이 없었다.', '어깨가 굳고 숨이 얕아졌다.', '지치고 조금 무거웠다.'),
    entry(3, '기록 마감이 겹쳐서 회기 사이에 정리를 못 했다.', '머리가 멍하고 집중이 잘 안 됐다.', '답답했다.'),
    entry(6, '수퍼비전에서 사례를 나눴다.', '긴장이 조금 풀렸다.', '가벼워졌다.'),
  ];

  const settings: Settings = { displayName: '슈붕파', onboardedAt: daysAgo(60, 9).toISOString() };

  return {
    [keys.schemaVersion]: 1,
    [keys.settings]: settings,
    [keys.checkIns]: checkIns,
    [keys.weeklySessions]: weeklySessions,
    [keys.journal]: journal,
    [keys.stamps]: 64,
  };
}
