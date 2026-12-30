"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CONTROLS, ELEMENT_INFO, GENERATES, STEM_KO, TEN_GOD_PLAIN, type Element } from "@/lib/saju/constants";
import { elementShare } from "@/lib/share";
import { pillarLabel } from "@/lib/saju/detail";
import { leadStars, type MajorStar, type PalaceName, type ZiweiChart } from "@/lib/ziwei/chart";
import { STAR_TEXT } from "@/lib/ziwei/stars";
import { josa } from "@/lib/fortune/daily";
import { compatibility, pairMonths, RELATION_KO, TONE_KO, type Line, type MonthTone, type Relation } from "@/lib/fortune/compat";
import { haptic, useChart, usePerson, useToday } from "@/lib/hooks";
import { setState, useAppState, type Friend } from "@/lib/store";
import { Sheet } from "../Sheet";
import { IconChevron } from "../icons";
import { useEnv } from "../env";
import { STEP_COPY, StepFields, useDraftCheck, type Draft } from "../ProfileForm";
import { useZiwei } from "../Ziwei";
import { PairSlot } from "../Slots3D";
import { ElementWheel, wheelCss } from "../ElementWheel";
import { Face, FaceAdd } from "../Face";
import { ToneLine, toneCss } from "../Flow";

const WAVE: Record<MonthTone, "push" | "care" | "both" | "calm"> = { gather: "push", move: "care", mixed: "both", calm: "calm" };

const emptyFriend = (): Draft => ({
  name: "",
  gender: "none",
  // 지인은 출생지를 모르는 경우가 많아 기본값을 '모름'으로
  birth: { calendar: "solar", leapMonth: false, year: 0, month: 1, day: 1, hour: null, minute: null, regionId: "unknown" },
});

const RELATIONS = Object.keys(RELATION_KO) as Relation[];
/** 관계마다 먼저 보는 궁. 가족은 누구인지에 따라 갈려 집안 전체를 뜻하는 전택궁으로 본다 */
const LENS: Record<Relation, { palace: PalaceName; topic: "love" | "people" | "work" }> = {
  partner: { palace: "부부궁", topic: "love" }, crush: { palace: "부부궁", topic: "love" }, friend: { palace: "교우궁", topic: "people" },
  family: { palace: "전택궁", topic: "people" }, coworker: { palace: "교우궁", topic: "people" }, business: { palace: "교우궁", topic: "work" },
};
const updateFriend = (id: string, fn: (f: Friend) => Friend) => setState((s) => ({ ...s, friends: s.friends?.map((f) => (f.id === id ? fn(f) : f)) }));
const day = (t: number) => `${new Date(t + 9 * 36e5).getUTCMonth() + 1}.${new Date(t + 9 * 36e5).getUTCDate()}`;

function Lines({ title, kind, list }: { title: string; kind: "good" | "care"; list: Line[] }) {
  return (
    <section className="ti-lines" data-kind={kind}>
      <h2>{title}</h2>
      <ul>
        {list.map((x) => (
          <li key={x.text}>
            {x.text}
            <small>{x.basis}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 두 일간의 오행이 만나는 방식을 문장으로 */
function elementLine(a: Element, b: Element, name: string) {
  const [x, y] = [ELEMENT_INFO[a].short, ELEMENT_INFO[b].short];
  if (a === b) return `나와 ${josa(name, "은", "는")} 둘 다 ${ELEMENT_INFO[a].short}의 기운이에요`;
  if (GENERATES[a] === b) return `내 ${josa(x, "이", "가")} ${name}의 ${josa(y, "을", "를")} 키우는 상생이에요`;
  if (GENERATES[b] === a) return `${name}의 ${josa(y, "이", "가")} 내 ${josa(x, "을", "를")} 키우는 상생이에요`;
  if (CONTROLS[a] === b) return `내 ${josa(x, "이", "가")} ${name}의 ${josa(y, "을", "를")} 다듬는 상극이에요`;
  return `${name}의 ${josa(y, "이", "가")} 내 ${josa(x, "을", "를")} 다듬는 상극이에요`;
}

function PalaceLens({ who, z, relation }: { who: string; z: ZiweiChart; relation: Relation }) {
  const { palace, topic } = LENS[relation];
  const { stars, borrowed } = leadStars(z, z.palaces.findIndex((p) => p.name === palace));
  return (
    <li>
      <b>{who}</b>
      <span>
        {stars.map((s) => STAR_TEXT[s.name as MajorStar][topic].g).join(". ")}.
        <small>
          {palace} {stars.map((s) => s.name).join("·")}
          {borrowed && " (맞은편에서 빌림)"}
        </small>
      </span>
    </li>
  );
}

function Notes({ friend }: { friend: Friend }) {
  const today = useToday();
  const [date, setDate] = useState(today);
  const [text, setText] = useState("");
  const notes = [...(friend.notes ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <section className="section cp-notes">
      <h2 className="section-title">내가 적은 실제 기록</h2>
      <p className="ti-note">있었던 일만 적어 두는 곳이에요. 위의 풀이를 바꾸지 않아요.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim() || !date) return;
          updateFriend(friend.id, (f) => ({ ...f, notes: [...(f.notes ?? []), { id: `${Date.now()}`, date, text: text.trim() }] }));
          setText("");
        }}
      >
        <input className="input" type="date" aria-label="날짜" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
        <input className="input" aria-label="있었던 일" value={text} maxLength={80} placeholder="예: 함께 전시를 봤다" onChange={(e) => setText(e.target.value)} />
        <button className="btn btn-quiet" disabled={!text.trim() || !date}>
          기록하기
        </button>
      </form>
      {notes.length > 0 && (
        <ul>
          {notes.map((n) => (
            <li key={n.id}>
              <span className="meta num">{n.date.replaceAll("-", ".")}</span>
              <span>{n.text}</span>
              <button className="btn-text" aria-label={`${n.text} 기록 지우기`} onClick={() => updateFriend(friend.id, (f) => ({ ...f, notes: f.notes?.filter((x) => x.id !== n.id) }))}>
                지우기
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Result({ friend, onEdit, onDelete, onOpenChart }: { friend: Friend; onEdit: () => void; onDelete: () => void; onOpenChart: () => void }) {
  const me = useChart();
  const them = usePerson(friend.id);
  const today = useToday();
  const [month, setMonth] = useState(0);
  /** 지우기를 묻고 있는 인물의 id. 사람을 바꾸면 저절로 닫힌다 */
  const [asking, setAsking] = useState<string | null>(null);
  const myZ = useZiwei(me?.chart, me?.profile.gender);
  const theirZ = useZiwei(them?.chart, them?.profile.gender);
  const r = useMemo(() => (me && them ? compatibility(me.chart, me.analysis, them.chart, them.analysis, friend.relation) : null), [me, them, friend.relation]);
  const months = useMemo(() => (me && them ? pairMonths(me.chart, them.chart, friend.relation, new Date(`${today}T12:00:00`).getTime()) : []), [me, them, friend.relation, today]);
  const name = friend.name || "상대";
  const chartOf = (x: typeof myZ) => (x && x !== "error" && x.kind === "chart" ? x.z : null);
  const [mz, tz] = [chartOf(myZ), chartOf(theirZ)];
  const shares = me && them ? [elementShare(me.analysis), elementShare(them.analysis)] : null;
  const manage = (
    <>
      <Notes key={friend.id} friend={friend} />
      {asking === friend.id ? (
        <div className="ti-ask">
          <p>{name}의 정보와 기록을 지울까요? 되돌릴 수 없어요.</p>
          <div className="cp-acts">
            <button className="btn" style={{ background: "#9a3a26", color: "#fff" }} onClick={onDelete}>
              지우기
            </button>
            <button className="btn btn-quiet" onClick={() => setAsking(null)}>
              취소
            </button>
          </div>
        </div>
      ) : (
        <div className="cp-acts">
          <button className="btn btn-quiet" onClick={onEdit}>
            정보 수정
          </button>
          <button className="btn btn-quiet danger" onClick={() => setAsking(friend.id)}>
            지우기
          </button>
        </div>
      )}
    </>
  );
  if (!me || !them || !r || !shares)
    return (
      <>
        <p className="secondary">생년월일을 다시 확인해 주세요. 한국 음력표에 없는 날짜일 수 있어요.</p>
        {manage}
      </>
    );
  const cur = months[month];
  const pair = [
    { who: "나", stem: me.chart.day.stem, el: r.myEl },
    { who: name, stem: them.chart.day.stem, el: r.theirEl },
  ];
  return (
    <div className="ti-grid">
      <div className="ti-first">
        <PairSlot left={r.myEl} right={r.theirEl} label={`나는 ${ELEMENT_INFO[r.myEl].ko}, ${josa(name, "은", "는")} ${ELEMENT_INFO[r.theirEl].ko}의 정령. 누르면 뛰고, 옆으로 끌면 돌아봐요`} className="ti-stage" onTap={() => haptic()} />
        <dl className="ti-pair">
          {pair.map((x, i) => (
            <div key={i} data-el={x.el}>
              <dt>{x.who}</dt>
              <dd>
                <span className="han">{x.stem}</span> {STEM_KO[x.stem]}
                {ELEMENT_INFO[x.el].ko}
              </dd>
            </div>
          ))}
        </dl>
        <h2 className="ti-type">{r.type}</h2>
        <p className="ti-sub">{elementLine(r.myEl, r.theirEl, name)}.</p>
        <label className="ti-rel">
          <select aria-label="관계" value={friend.relation} onChange={(e) => updateFriend(friend.id, (f) => ({ ...f, relation: e.target.value as Relation }))}>
            {RELATIONS.map((x) => (
              <option key={x} value={x}>
                {RELATION_KO[x]}
              </option>
            ))}
          </select>
          <IconChevron dir="down" size={16} />
          <span>사이로 읽었어요</span>
        </label>
      </div>

      <div className="ti-body">
        <section className="ti-tip">
          <h2>{RELATION_KO[friend.relation]} 사이라면</h2>
          <p>{r.tip}</p>
        </section>
        <div className="ti-two">
          <Lines title="잘 맞는 점" kind="good" list={r.synergy} />
          <Lines title="살펴볼 점" kind="care" list={r.caution} />
        </div>

        <section className="section">
          <h2 className="section-title">두 사람의 오행</h2>
          <ElementWheel shares={shares} pair={[r.myEl, r.theirEl]}>
            <b className="ti-meet">{r.myEl === r.theirEl ? "같은 기운" : GENERATES[r.myEl] === r.theirEl || GENERATES[r.theirEl] === r.myEl ? "상생" : "상극"}</b>
          </ElementWheel>
          <p className="ti-key">
            <span data-k="a">나</span>
            <span data-k="b">{name}</span>
            원의 넓이가 그 기운의 비율이에요
          </p>
        </section>

        <section className="section">
          <h2 className="section-title">마음을 대하는 방식</h2>
          <p className="ti-read">{r.theirView.text}.</p>
          {(mz || tz) && (
            <ul className="cp-lens">
              {mz && <PalaceLens who="나" z={mz} relation={friend.relation} />}
              {tz && <PalaceLens who={name} z={tz} relation={friend.relation} />}
            </ul>
          )}
          {!tz && theirZ && <p className="ti-note">{name}의 출생 시간을 몰라 자미두수는 보지 않았어요.</p>}
          <button className="more" onClick={onOpenChart}>
            {name}의 명반 보기
            <IconChevron size={16} />
          </button>
        </section>

        <section className="section">
          <h2 className="section-title">앞으로 열두 달</h2>
          <div className="ti-months" role="group" aria-label="달 고르기">
            {months.map((x, i) => (
              <button key={x.start} aria-pressed={i === month} aria-label={`${new Date(x.start + 9 * 36e5).getUTCMonth() + 1}월 ${TONE_KO[x.tone].short}, ${day(x.start)}부터 ${TONE_KO[x.tone].label}`} onClick={() => { haptic(6); setMonth(i); }}>
                {i === month && <motion.i layoutId="ti-month" transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} />}
                <b>{new Date(x.start + 9 * 36e5).getUTCMonth() + 1}월</b>
                <ToneLine t={WAVE[x.tone]} />
                <span>{TONE_KO[x.tone].short}</span>
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {cur && (
              <motion.div key={cur.start} className="ti-month" aria-live="polite" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ duration: 0.24 }}>
                <h3>
                  {TONE_KO[cur.tone].label}
                  <small>
                    {day(cur.start)}~{day(cur.end - 864e5)}
                  </small>
                </h3>
                <p>{cur.advice}</p>
                <p className="ti-note">
                  {cur.name}부터 {pillarLabel(cur.pillar)}월. 나에게 {cur.mine}({TEN_GOD_PLAIN[cur.mine].split(" · ")[1]}), {name}에게 {cur.theirs}({TEN_GOD_PLAIN[cur.theirs].split(" · ")[1]}).{" "}
                  {cur.basis.join(", ") || "두 사람의 일주와 묶이거나 부딪히는 글자가 없어요"}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {manage}
        <p className="meta" style={{ margin: "40px 0 0" }}>글자의 관계를 전통 해석으로 풀어 쓴 참고용이에요. 상대의 실제 마음이나 결혼, 이별, 연락 시기는 알 수 없어요.</p>
      </div>
    </div>
  );
}

/** 인연: 나와 다른 사람의 글자를 나란히 놓고 읽는다 */
export default function Ties({ initial }: { initial?: string }) {
  const { go } = useEnv();
  const me = useChart();
  const friends = useAppState((s) => s.friends);
  const list = friends ?? [];
  const [view, setView] = useState<string | null>(initial && initial !== "new" ? initial : null);
  /** 고치는 중인 인물 id. "new"는 새 인물 */
  const [editing, setEditing] = useState<string | null>(initial === "new" ? "new" : null);
  const [open, setOpen] = useState(initial === "new");
  const [draft, setDraft] = useState<Draft>(emptyFriend);
  const [rel, setRel] = useState<Relation>("friend");
  const { valid } = useDraftCheck(draft);
  const current = list.find((f) => f.id === view) ?? list[0] ?? null;
  if (!me) return null;

  const start = () => {
    setDraft(emptyFriend());
    setRel("friend");
    setEditing("new");
    setOpen(true);
  };
  const save = () => {
    haptic(10);
    const v = { name: draft.name.trim(), gender: draft.gender, relation: rel, birth: draft.birth };
    if (editing === "new") {
      const f: Friend = { id: `${Date.now()}`, ...v };
      setState((s) => ({ ...s, friends: [f, ...(s.friends ?? [])] }));
      setView(f.id);
    } else updateFriend(editing!, (f) => ({ ...f, ...v }));
    setOpen(false);
    window.scrollTo(0, 0);
  };

  return (
    <div className="screen ties">
      <style>{css}</style>
      <header className="topbar">
        <h1 className="h-lg" style={{ margin: 0 }}>
          인연
        </h1>
      </header>
      {current ? (
        <>
          <div className="faces" role="group" aria-label="누구와 볼지">
            {list.map((f) => (
              <Face key={f.id} id={f.id} name={f.name || "이름 없음"} on={f.id === current.id} onPick={() => { haptic(6); setView(f.id); }} />
            ))}
            <FaceAdd onPick={start} />
          </div>
          <Result
            friend={current}
            onEdit={() => {
              setDraft({ name: current.name, gender: current.gender ?? "none", birth: current.birth });
              setRel(current.relation);
              setEditing(current.id);
              setOpen(true);
            }}
            onDelete={() => {
              setState((s) => ({ ...s, friends: s.friends?.filter((f) => f.id !== current.id), saved: s.saved?.filter((x) => !x.people.includes(current.id)) }));
              setView(null);
              window.scrollTo(0, 0);
            }}
            onOpenChart={() => go("chart", `who:${current.id}`)}
          />
        </>
      ) : (
        <div className="ti-empty">
          <PairSlot left={me.analysis.dayElement} right={me.analysis.dayElement === "wood" ? "fire" : "wood"} label="나란히 선 두 정령" className="ti-stage" />
          <h2 className="ti-type">누구와의 사이가 궁금한가요</h2>
          <p className="ti-sub">상대의 생년월일을 넣으면 두 사람의 글자가 어디서 이어지고 어디서 부딪히는지 풀어 드려요. 점수는 매기지 않아요.</p>
          <button className="btn btn-primary" onClick={start}>
            사람 더하기
          </button>
          <p className="meta">입력한 정보는 이 기기에만 저장돼요.</p>
        </div>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title={editing === "new" ? "누구와 볼까요" : "정보 수정"}>
        <div className="cp-form">
          <label className="field">
            <span className="meta">이름이나 별명 (선택)</span>
            <input className="input" value={draft.name} maxLength={12} placeholder="예: 가상 구름" onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </label>
          <div className="field">
            <span className="meta">관계</span>
            <div className="chips">
              {RELATIONS.map((x) => (
                <button key={x} type="button" className="chip" aria-pressed={rel === x} onClick={() => setRel(x)}>
                  {RELATION_KO[x]}
                </button>
              ))}
            </div>
          </div>
          <StepFields step="date" draft={draft} set={setDraft} />
          {(["time", "place", "more"] as const).map((step) => (
            <div key={step} className="field">
              <span className="meta">{step === "more" ? STEP_COPY.more.title : `${STEP_COPY[step].title} (선택)`}</span>
              <StepFields step={step} draft={draft} set={setDraft} />
            </div>
          ))}
          <button className="btn btn-primary" style={{ width: "100%", margin: "8px 0 12px" }} disabled={!valid} onClick={save}>
            {editing === "new" ? "두 사람 보기" : "저장하기"}
          </button>
        </div>
      </Sheet>
    </div>
  );
}

const css = wheelCss + toneCss + `
.ti-stage { height: clamp(250px, 38dvh, 340px); margin: -10px calc(var(--gutter) * -1) 0; }
.ti-pair { display: grid; grid-template-columns: 1fr 1fr; margin: 0; text-align: center; }
.ti-pair > div { min-width: 0; padding: 0 6px; }
.ti-pair dt { font-size: 18px; font-weight: 700; letter-spacing: -0.04em; overflow-wrap: anywhere; }
.ti-pair dd { margin: 0; font-size: 14px; color: var(--ink-3); }
.ti-pair .han { font-size: 18px; color: var(--tile-c); }
.ti-type { margin: 26px 0 0; font-size: clamp(32px, 9.8vw, 44px); line-height: 1.16; font-weight: 800; letter-spacing: -0.065em; text-wrap: balance; }
.ti-sub { margin: 10px 0 0; font-size: 17px; line-height: 1.6; color: var(--ink-2); }
.ti-rel { position: relative; display: inline-flex; align-items: center; gap: 4px; min-height: 44px; margin-top: 8px; font-size: 15px; color: var(--ink-3); }
.ti-rel select { appearance: none; -webkit-appearance: none; min-height: 44px; margin: 0 -20px 0 0; padding: 0 24px 0 0; border: 0; background: none; font-size: 16px; font-weight: 600; color: var(--ink); field-sizing: content; }
.ti-rel svg { flex: none; pointer-events: none; }
.ti-rel span { margin-left: 4px; }
.ti-tip { margin-top: 22px; }
.ti-tip h2 { margin: 0; font-size: 15px; font-weight: 600; color: var(--cobalt); }
.ti-tip p { margin: 6px 0 0; font-size: clamp(21px, 6vw, 26px); line-height: 1.42; font-weight: 600; letter-spacing: -0.045em; text-wrap: pretty; }
.ti-two { margin: 28px calc(var(--gutter) * -1) 0; }
.ti-lines { padding: 26px var(--gutter) 22px; }
.ti-lines[data-kind="good"] { background: var(--cobalt-soft); }
.ti-lines[data-kind="care"] { background: var(--surface); }
.ti-lines h2 { margin: 0 0 6px; font-size: 24px; font-weight: 700; letter-spacing: -0.05em; }
.ti-lines[data-kind="good"] h2 { color: var(--cobalt); }
.ti-lines ul { list-style: none; margin: 0; padding: 0; }
.ti-lines li { padding: 10px 0; font-size: 17px; line-height: 1.5; font-weight: 600; letter-spacing: -0.03em; }
.ti-lines small, .cp-lens small { display: block; margin-top: 2px; font-size: 13px; line-height: 19px; font-weight: 400; color: #5c6270; letter-spacing: 0; }
.ti-meet { font-size: 26px; font-weight: 800; letter-spacing: -0.06em; color: var(--cobalt); white-space: nowrap; }
.ti-key { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 14px; margin: 10px 0 0; font-size: 13px; color: var(--ink-3); }
.ti-key span { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; color: var(--ink-2); }
.ti-key span::before { content: ""; width: 12px; height: 12px; border-radius: 50%; background: #cfd5e4; }
.ti-key span[data-k="b"]::before { background: none; border: 1.5px solid #6d7486; }
.ti-read { margin: 12px 0 14px; font-size: 17px; line-height: 1.65; color: var(--ink-2); }
.ti-note { margin: 8px 0 0; font-size: 14px; line-height: 21px; color: var(--ink-3); }
.cp-lens { list-style: none; margin: 0 0 6px; padding: 0; }
.cp-lens li { display: grid; grid-template-columns: 80px 1fr; gap: 12px; padding: 16px 0; border-top: 1px solid var(--line); font-size: 16px; line-height: 1.6; }
.cp-lens b { font-weight: 600; overflow-wrap: anywhere; }
.ti-months { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); margin: 14px -6px 0; }
.ti-months button { position: relative; display: grid; justify-items: center; gap: 6px; padding: 12px 0 10px; transition: transform var(--t-press) var(--ease); }
.ti-months button:active { transform: scale(0.94); }
.ti-months button > i { position: absolute; inset: 0; border-radius: 16px; background: var(--cobalt-soft); }
.ti-months button > :not(i) { position: relative; }
.ti-months b { font-size: 16px; font-weight: 600; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
.ti-months span { font-size: 12px; color: var(--ink-3); }
.ti-months button[aria-pressed="true"] :is(b, span) { color: var(--cobalt); }
.ti-months button[aria-pressed="true"] b { font-weight: 700; }
.ti-month { min-height: 170px; padding-top: 18px; }
.ti-month h3 { display: flex; align-items: baseline; gap: 10px; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.045em; }
.ti-month h3 small { font-size: 14px; font-weight: 400; letter-spacing: 0; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.ti-month p { margin: 6px 0 0; font-size: 16px; line-height: 1.65; color: var(--ink-2); }
.ti-month p.ti-note { margin-top: 8px; font-size: 14px; line-height: 21px; color: var(--ink-3); }
.ti-empty { display: grid; }
.ti-empty .ti-type { margin: 0; }
.ti-empty .btn { margin-top: 28px; }
.ti-empty .meta { text-align: center; margin: 12px 0 0; }
.cp-form { display: grid; gap: 20px; padding-top: 4px; }
.cp-notes form { display: grid; gap: 8px; margin-top: 14px; }
.cp-notes ul { list-style: none; margin: 12px 0 0; padding: 0; }
.cp-notes li { display: grid; grid-template-columns: auto 1fr auto; gap: 10px; align-items: center; overflow-wrap: anywhere; }
.cp-acts { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 8px; margin: 24px 0 0; }
.cp-acts .btn { padding: 0 8px; }
.cp-acts .danger { color: #9a3a26; }
.ti-ask { margin-top: 24px; }
.ti-ask p { margin: 0; font-weight: 600; }
@media (min-width: 900px) {
  .ti-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 72px; align-items: start; }
  .ti-first { position: sticky; top: 16px; }
  .ti-stage, .ti-two { margin-inline: 0; }
  .ti-tip { margin-top: 0; }
  .ti-empty { max-width: 560px; margin: 0 auto; }
}
`;
