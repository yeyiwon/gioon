"use client";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ELEMENT_INFO, type Element } from "@/lib/saju/constants";
import { useFortune, useChart, haptic } from "@/lib/hooks";
import { getState, setState } from "@/lib/store";
import { CHARM_KO, SOCK_PATTERN_KO } from "@/lib/fortune/items";
import { CharacterSlot, GiftSlot, Swatch } from "../Slots3D";
import { CharmArt } from "../ItemArt";
import { IconChevron } from "../icons";
import { useEnv } from "../env";
import { WeatherChip } from "../Weather";
import { FlowSection, flowCss } from "../Flow";
import { dayFlow, weekFlow } from "@/lib/fortune/flow";

// 개발 중 오행별 3D 확인용: ?el=fire (프로덕션 빌드에선 무시)
const devElement = () =>
  process.env.NODE_ENV !== "production" ? (new URLSearchParams(window.location.search).get("el") as Element | null) : null;

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const ROLE_KO = { main: "메인", sub: "보조", point: "포인트" } as const;
/** 검은 글자가 흰 글자보다 잘 읽히는 색인지 (WCAG 상대 휘도, 두 대비가 같아지는 0.18 기준) */
const isLight = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18;
};

export default function Today({ date }: { date: string }) {
  const f = useFortune(date);
  const c = useChart();
  const { go } = useEnv();
  const [detail, setDetail] = useState(false);
  const [openAt, setOpenAt] = useState<number | null>(() => (getState().days[date]?.boxOpened ? 1 : null));
  const [toast, setToast] = useState<string | null>(null);

  const views = useMemo(() => {
    if (!c) return [];
    const [y, m, day] = date.split("-").map(Number);
    const at = (n: number) => {
      const t = new Date(Date.UTC(y, m - 1, day + n));
      return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
    };
    return [
      { id: "today", label: "오늘", flow: dayFlow(c.chart, c.analysis, at(0)) },
      { id: "tomorrow", label: "내일", flow: dayFlow(c.chart, c.analysis, at(1)) },
      { id: "week", label: "이번 주", flow: weekFlow(c.chart, at(0)) },
      { id: "next", label: "다음 주", flow: weekFlow(c.chart, at(7)) },
    ];
  }, [c, date]);

  // 오늘 기록 생성 (수집함 자동 저장) · 프로필이 바뀌면 오늘 스냅샷만 갱신
  useEffect(() => {
    if (!f) return;
    const prev = getState().days[date];
    if (prev) {
      if (prev.need !== f.need || JSON.stringify(prev.sock) !== JSON.stringify(f.items.sock) || prev.charm !== f.charm)
        setState((s) => ({ ...s, days: { ...s.days, [date]: { ...prev, need: f.need, pillarKo: f.pillarKo, sock: f.items.sock, charm: f.charm } } }));
      return;
    }
    setState((s) => ({
      ...s,
      days: { ...s.days, [date]: { openedAt: Date.now(), need: f.need, pillarKo: f.pillarKo, sock: f.items.sock, charm: f.charm } },
    }));
  }, [date, f]);

  if (!f || !c) return null;
  const el = ELEMENT_INFO[f.need];
  const d = new Date(date + "T00:00:00");
  const sock = f.items.sock;

  const openBox = () => {
    if (openAt) return;
    haptic(14);
    setOpenAt(performance.now());
    setState((s) => ({ ...s, days: { ...s.days, [date]: { ...s.days[date], boxOpened: true } } }));
    window.setTimeout(() => {
      setToast("수집함에 담았어요");
      window.setTimeout(() => setToast(null), 1600);
    }, 1700);
  };

  const copyHex = async (hex: string) => {
    haptic(8);
    try {
      await navigator.clipboard.writeText(hex);
      setToast(`${hex} 복사했어요`);
    } catch {
      setToast(hex);
    }
    window.setTimeout(() => setToast(null), 1600);
  };

  // 이미 연 상자도 개봉 장면을 다시 볼 수 있게 (기록은 그대로)
  const replayBox = () => {
    haptic(10);
    setOpenAt(null);
    window.setTimeout(() => {
      setOpenAt(performance.now());
      }, 450);
  };

  return (
    <div className="screen today">
      <style>{css + flowCss}</style>
      <header className="topbar">
        <p className="td-date">
          <b>
            {d.getMonth() + 1}월 {d.getDate()}일 {WEEK[d.getDay()]}요일
          </b>
          <span>
            {f.pillarKo}일 <span className="han">{f.pillar.stem}{f.pillar.branch}</span>
          </span>
        </p>
        <WeatherChip />
      </header>

      <div className="today-grid">
        <div className="td-first">
          <CharacterSlot element={devElement() ?? f.need} word={f.keyword} className="td-stage" onTap={() => haptic()} />
          <h1>
            <span className="sr">{f.keyword}. </span>
            {f.headline}
          </h1>
        </div>

        <div className="today-body">
          <section className="td-read">
            <p className="td-lead">
              {f.flow}
              {f.guiin && " 천을귀인이 드는 날이기도 해요."}
            </p>
            <button className="more" aria-expanded={detail} onClick={() => setDetail(!detail)}>
              {detail ? "풀이 접기" : "왜 이런 날인가요"}
              <IconChevron dir={detail ? "up" : "down"} size={16} />
            </button>
            <div className="fold" data-open={detail}>
              <div className="td-detail">
                <dl className="defs">
                  <div>
                    <dt>오늘 일진</dt>
                    <dd>
                      {f.pillarKo}({f.pillar.stem}
                      {f.pillar.branch})
                    </dd>
                  </div>
                  <div>
                    <dt>내 일간과의 관계</dt>
                    <dd>
                      천간 {f.tenGod}, 지지 {f.branchTenGod}
                    </dd>
                  </div>
                  <div>
                    <dt>합과 충</dt>
                    <dd>{[...f.harmony.map((h) => `${h} 합`), ...f.clash.map((h) => `${h} 충`)].join(", ") || "없음"}</dd>
                  </div>
                  {f.basis.map((b) => (
                    <div key={b.label}>
                      <dt>{b.label}</dt>
                      <dd>{b.effect}</dd>
                    </div>
                  ))}
                </dl>
                {f.detail.map((t) => (
                  <p key={t}>{t}</p>
                ))}
                <p className="meta">일진과 내 사주의 관계(십신, 합충, 희용신)를 정해진 규칙으로 읽었어요. 근거 없는 점수나 확률은 만들지 않아요.</p>
              </div>
            </div>
          </section>

          <section className="dodont">
            <div data-kind="do">
              <h2>하면 좋은 것</h2>
              <ul>
                {f.dos.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div data-kind="dont">
              <h2>조심할 것</h2>
              <ul>
                {f.donts.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="section td-luck">
            <h2 className="section-title">행운색</h2>
            <div className="lc-band">
              {f.colors.map((col) => (
                <button
                  key={col.role}
                  style={{ background: col.swatch.hex, color: isLight(col.swatch.hex) ? "#111216" : "#ffffff" }}
                  onClick={() => copyHex(col.swatch.hex)}
                  aria-label={`${col.swatch.name} ${col.swatch.hex.replace("#", "")} 복사, ${ROLE_KO[col.role]} 컬러`}
                >
                  <b>{col.swatch.name}</b>
                  <small>{col.swatch.hex.slice(1)}</small>
                </button>
              ))}
            </div>
            <button className="td-need" data-el={f.need} onClick={() => go("chart")}>
              <span className="han" aria-hidden>
                {el.hanja}
              </span>
              <span>
                <b>오늘 필요한 기운은 {el.ko}</b>
                {f.needReason}
              </span>
              <IconChevron size={16} />
            </button>
            <details className="lc-how">
              <summary>색은 이렇게 써 보세요</summary>
              <dl className="defs">
                {f.colors.map((col) => (
                  <div key={col.role}>
                    <dt>{ROLE_KO[col.role]}</dt>
                    <dd>
                      {col.swatch.name}
                      <small>
                        {col.reason}. {col.use}
                      </small>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="meta">색을 누르면 코드를 복사해요. 행운색은 전통 상징을 빌린 즐길 거리예요.</p>
            </details>
          </section>

          <FlowSection title="분야별 흐름" views={views} />
          <button className="more" onClick={() => go("chart", "ask")}>
            궁금한 것을 사주로 물어보기
            <IconChevron size={16} />
          </button>

          <section className="section">
            <h2 className="section-title">오늘의 양말과 소품</h2>
            <GiftSlot spec={sock} ribbon="#ff5fa2" box="#fbfbfd" openAt={openAt} onTap={openBox} className="gift-3d" />
            {openAt ? (
              <div className="sock-name">
                <p>
                  {sock.base.name} {SOCK_PATTERN_KO[sock.pattern]} 양말
                </p>
                <span className="meta">메인 컬러가 들어간 양말이면 무엇이든 좋아요</span>
                <button className="btn-text" onClick={replayBox}>
                  다시 열기
                </button>
              </div>
            ) : (
              <button className="btn btn-primary gift-cta" onClick={getState().days[date]?.boxOpened ? undefined : openBox} disabled={!!getState().days[date]?.boxOpened}>
                {getState().days[date]?.boxOpened ? "상자를 여는 중" : "상자 열고 양말 확인하기"}
              </button>
            )}
            <dl className="defs td-items">
              <div>
                <dt>숫자</dt>
                <dd>{f.items.numbers.join(", ")}</dd>
              </div>
              <div>
                <dt>음식</dt>
                <dd>
                  {f.items.food}, {f.items.drink}
                </dd>
              </div>
              <div>
                <dt>옷</dt>
                <dd>
                  <Swatch c={f.items.outfit.swatch.hex} /> {f.items.outfit.name}
                </dd>
              </div>
              <div>
                <dt>소품</dt>
                <dd>{f.items.accessory}</dd>
              </div>
              <div>
                <dt>작은 행동</dt>
                <dd>{f.items.ritual}</dd>
              </div>
              <div>
                <dt>부적</dt>
                <dd>
                  <CharmArt kind={f.charm} size={22} /> {CHARM_KO[f.charm]}
                </dd>
              </div>
            </dl>
          </section>
          <p className="meta td-note">전통 명리학에 따른 상징적 해석이에요. 과학적 예측이 아니에요.</p>
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div className="toast" role="status" initial={{ opacity: 0, y: 12, x: "-50%" }} animate={{ opacity: 1, y: 0, x: "-50%" }} exit={{ opacity: 0, y: 8, x: "-50%" }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>


    </div>
  );
}

const css = `
.td-date { margin: 0; display: flex; align-items: baseline; gap: 8px; font-size: 15px; }
.td-date b { font-weight: 700; }
.td-date > span { font-size: 13px; color: var(--ink-3); white-space: nowrap; }
.td-stage { height: clamp(340px, 54dvh, 480px); margin: -8px calc(var(--gutter) * -1) 0; }
.td-first h1 { margin: 6px 0 0; text-align: center; font-size: 21px; line-height: 1.4; font-weight: 600; letter-spacing: -0.04em; text-wrap: balance; }
.td-read { margin-top: 22px; }
.td-lead { margin: 0; font-size: 17px; line-height: 1.7; color: var(--ink-2); text-wrap: pretty; }
.td-detail > p { margin: 14px 0 0; font-size: 16px; line-height: 1.7; color: var(--ink-2); }
.td-detail > p.meta { font-size: 13px; line-height: 20px; color: var(--ink-3); }
.dodont { display: grid; grid-template-columns: 1fr 1fr; margin: 16px calc(var(--gutter) * -1) 0; padding: 22px var(--gutter) 24px; background: linear-gradient(90deg, var(--cobalt-soft) 50%, var(--surface) 50%); }
.dodont > div + div { padding-left: 20px; }
.dodont > div:first-child { padding-right: 16px; }
.dodont h2 { margin: 0; font-size: 17px; font-weight: 700; letter-spacing: -0.035em; }
.dodont [data-kind="do"] h2 { color: var(--cobalt); }
.dodont ul { list-style: none; margin: 10px 0 0; padding: 0; }
.dodont li { padding: 6px 0; font-size: 16px; line-height: 1.45; letter-spacing: -0.02em; font-weight: 500; }
.dodont [data-kind="dont"] li { color: var(--ink-2); }
.lc-band { display: grid; grid-template-columns: 5fr 3fr 3fr; height: 148px; margin: 16px calc(var(--gutter) * -1) 0; border-block: 1px solid var(--line); }
.lc-band button { position: relative; display: flex; flex-direction: column; align-items: flex-start; justify-content: flex-end; min-width: 0; padding: 14px 10px 12px 12px; text-align: left; transition: filter var(--t-press) var(--ease); }
.lc-band button:first-child { padding-left: var(--gutter); }
.lc-band button:active { filter: brightness(0.94); }
.lc-band b { font-size: 15px; line-height: 1.25; font-weight: 700; letter-spacing: -0.035em; }
.lc-band button:first-child b { font-size: 24px; letter-spacing: -0.05em; }
.lc-band small { margin-top: 2px; font-size: 12px; font-variant-numeric: tabular-nums; }
.td-need { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 16px; width: 100%; padding: 18px 0; text-align: left; }
.td-need .han { font-size: 52px; line-height: 1; color: var(--tile-c); }
.td-need > span:nth-child(2) { font-size: 14px; line-height: 1.6; color: var(--ink-2); }
.td-need b { display: block; margin-bottom: 2px; font-size: 17px; font-weight: 700; letter-spacing: -0.035em; color: var(--ink); }
.lc-how summary { display: flex; align-items: center; min-height: 44px; font-size: 15px; font-weight: 600; color: var(--cobalt); cursor: pointer; }
.toast { position: fixed; left: 50%; bottom: calc(var(--nav-h) + var(--nav-gap) + 14px); z-index: 45; background: var(--ink); color: #fff; font-weight: 600; font-size: 14px; padding: 10px 16px; border-radius: 12px; }
.gift-3d { height: 260px; margin: 0 calc(var(--gutter) * -1); }
.sock-name { display: grid; justify-items: center; text-align: center; }
.sock-name p { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: -0.035em; }
.gift-cta { width: 100%; }
.td-items { margin-top: 20px; }
.td-note { margin: 48px 0 0; }
@media (min-width: 900px) {
  .today-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 72px; align-items: start; }
  .td-first { position: sticky; top: 16px; }
  .td-stage { height: 560px; margin: 0; }
  .dodont, .lc-band { margin-inline: 0; }
}
`;
