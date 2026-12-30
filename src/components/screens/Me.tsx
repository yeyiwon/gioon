"use client";
import { ELEMENT_INFO } from "@/lib/saju/constants";
import { useAppState } from "@/lib/store";
import { useChart } from "@/lib/hooks";
import { CharacterSlot } from "../Slots3D";
import { timeLabel } from "../ProfileForm";
import { Face, FaceAdd } from "../Face";
import { SockArt } from "../ItemArt";
import { useEnv } from "../env";
import { IconChevron } from "../icons";

/** 나: 정령과 프로필, 그리고 수집함·분석·설정으로 가는 길 */
export default function Me() {
  const { go } = useEnv();
  const c = useChart();
  const profile = useAppState((s) => s.profile)!;
  const days = useAppState((s) => s.days);
  const saved = useAppState((s) => s.saved);
  const friends = useAppState((s) => s.friends) ?? [];
  const opened = Object.entries(days).filter(([, d]) => d.openedAt > 0).sort(([x], [y]) => y.localeCompare(x)).map(([, d]) => d);
  const b = profile.birth;
  const e = c?.analysis.dayElement;
  return (
    <div className="screen me">
      <style>{css}</style>
      <header className="me-head">
        <h1>{profile.name || "나"}</h1>
        <button className="btn-text" onClick={() => go("settings", "profile")}>
          프로필 수정
        </button>
      </header>
      <p className="me-birth">
        {b.calendar === "lunar" ? "음력 " : ""}
        {b.year}년 {b.month}월 {b.day}일, {timeLabel(b)}
      </p>
      {c && e && (
        <>
          <CharacterSlot element={e} className="me-3d" />
          <p className="me-look">
            {ELEMENT_INFO[e].mascot}
            <span>{ELEMENT_INFO[e].ko}의 정령</span>
          </p>
        </>
      )}
      <section className="me-people">
        <h2 className="section-title">등록한 사람</h2>
        <div className="faces">
          <Face id={null} name="나" onPick={() => go("chart")} />
          {friends.map((f) => (
            <Face key={f.id} id={f.id} name={f.name || "이름 없음"} onPick={() => go("chart", `who:${f.id}`)} />
          ))}
          <FaceAdd onPick={() => go("ties", "new")} />
        </div>
      </section>

      <nav aria-label="나의 메뉴">
        <button className="me-row me-shelf" onClick={() => go("shelf")}>
          <span>
            수집함
            <small>{opened.length ? `양말 ${opened.length}켤레, 만난 정령 ${new Set(opened.map((d) => d.need)).size}가지` : "오늘의 상자를 열면 채워져요"}</small>
          </span>
          <IconChevron size={16} />
          {opened.length > 0 && (
            <i aria-hidden>
              {opened.slice(0, 4).map((d, k) => (
                <SockArt key={k} spec={d.sock} size={62} shadow={false} />
              ))}
            </i>
          )}
        </button>
        <button className="me-row" onClick={() => go("chart", "insight")}>
          <span>
            분석과 공유 카드
            <small>성격, 관계, 일, 돈을 근거와 함께 봐요</small>
          </span>
          <IconChevron size={16} />
        </button>
        <button className="me-row" onClick={() => go("chart", "ask")}>
          <span>
            저장한 분석
            <small>{saved?.length ? `${saved[0].question}${saved.length > 1 ? ` 외 ${saved.length - 1}개` : ""}` : "상담에서 저장한 답이 여기에 모여요"}</small>
          </span>
          <IconChevron size={16} />
        </button>
        <button className="me-row" onClick={() => go("settings")}>
          <span>
            설정
            <small>프로필 수정, 데이터 내보내기와 지우기</small>
          </span>
          <IconChevron size={16} />
        </button>
      </nav>
      <p className="meta">이름과 생년월일, 기록은 이 기기에만 저장돼요.</p>
    </div>
  );
}

const css = `
.me-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 6px; }
.me-head h1 { margin: 0; font-size: clamp(30px, 9.4vw, 40px); line-height: 1.15; font-weight: 700; letter-spacing: -0.055em; overflow-wrap: anywhere; }
.me-head .btn-text { flex: none; }
.me-birth { margin: 2px 0 0; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.me-3d { height: clamp(220px, 34dvh, 300px); margin: 0 calc(var(--gutter) * -1); }
.me-look { margin: 0 0 24px; text-align: center; font-size: 18px; font-weight: 700; letter-spacing: -0.03em; }
.me-look span { display: block; font-size: 13px; font-weight: 400; letter-spacing: 0; color: var(--ink-3); }
.me-people { margin-top: 8px; }
.me-people .faces { padding-top: 14px; }
.me nav { margin-top: 26px; }
.me-row { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 0 12px; width: 100%; min-height: 76px; text-align: left; border-top: 1px solid var(--line); transition: transform var(--t-press) var(--ease); }
.me-row:active { transform: scale(0.985); }
.me-row > svg { color: var(--ink-3); }
.me-row > span { min-width: 0; font-size: 19px; font-weight: 700; letter-spacing: -0.04em; }
.me-row small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; line-height: 20px; font-weight: 400; letter-spacing: -0.01em; color: var(--ink-3); }
.me-shelf { margin: 0 calc(var(--gutter) * -1); width: calc(100% + var(--gutter) * 2); padding: 20px var(--gutter); border-top: 0; background: var(--surface); }
.me-shelf + .me-row { border-top: 0; }
.me-shelf > i { grid-column: 1 / -1; display: flex; gap: 14px; margin-top: 16px; }
.me > .meta { margin: 18px 0 0; }
@media (min-width: 900px) { .me { max-width: 640px; } .me-3d { margin: 0; } }
`;
