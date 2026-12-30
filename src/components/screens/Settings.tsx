"use client";
import { useState } from "react";
import { getState, isoDate, resetAll, setState, useAppState } from "@/lib/store";
import { Sheet } from "../Sheet";
import { IconChevron } from "../icons";
import { useEnv } from "../env";
import { STEPS, STEP_COPY, StepFields, timeLabel, useDraftCheck, type Draft } from "../ProfileForm";

function ProfileEditor({ onDone }: { onDone: () => void }) {
  const p = getState().profile!;
  const [draft, setDraft] = useState<Draft>({ name: p.name, gender: p.gender, birth: p.birth });
  const { valid, preview } = useDraftCheck(draft);
  return (
    <div>
      {STEPS.map((s) => (
        <div key={s} style={{ marginBottom: 28 }}>
          <p className="dd-title">{STEP_COPY[s].title}</p>
          <StepFields step={s} draft={draft} set={setDraft} />
        </div>
      ))}
      {preview && <p className="meta">연 · 월 · 일 · 시 &nbsp; {preview}</p>}
      <button
        className="btn btn-primary"
        style={{ width: "100%", margin: "8px 0 16px" }}
        disabled={!valid}
        onClick={() => {
          // createdAt을 유지해 같은 사람의 지난 기록이 이어지게 한다
          setState((s) => ({ ...s, profile: { ...s.profile!, ...draft, name: draft.name.trim() } }));
          onDone();
        }}
      >
        저장하기
      </button>
    </div>
  );
}

export default function Settings({ initial }: { initial?: string }) {
  const { go } = useEnv();
  const profile = useAppState((s) => s.profile);
  const [sheet, setSheet] = useState<null | "profile" | "about" | "reset">(initial === "profile" ? "profile" : null);

  return (
    <div className="screen settings">
      <style>{css}</style>
      <button className="back" onClick={() => go("me")}>
        <IconChevron dir="left" size={18} /> 나
      </button>
      <header className="topbar">
        <h1 className="h-lg" style={{ margin: 0 }}>
          설정
        </h1>
      </header>

      <section className="set-group">
        <h2 className="set-label">사주 프로필</h2>
        <button className="row set-row" onClick={() => setSheet("profile")}>
          <span style={{ flex: 1, textAlign: "left" }}>
            {profile?.name || "내 프로필"}
            <span className="meta" style={{ display: "block" }}>
              {profile?.birth.calendar === "lunar" ? "음력 " : ""}
              {profile?.birth.year}.{profile?.birth.month}.{profile?.birth.day}
              {profile ? ` · ${timeLabel(profile.birth)}` : ""}
            </span>
          </span>
          <span className="muted">수정</span>
          <IconChevron size={16} className="muted" />
        </button>
      </section>

      <section className="set-group">
        <h2 className="set-label">안내</h2>
        <button className="row set-row" onClick={() => setSheet("about")}>
          <span style={{ flex: 1, textAlign: "left" }}>사주 해석 기준 안내</span>
          <IconChevron size={16} className="muted" />
        </button>
      </section>

      <section className="set-group">
        <h2 className="set-label">데이터</h2>
        <button
          className="row set-row"
          onClick={() => {
            const url = URL.createObjectURL(new Blob([JSON.stringify(getState(), null, 2)], { type: "application/json" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `gioon-${isoDate(new Date())}.json`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          <span style={{ flex: 1, textAlign: "left" }}>
            내 데이터 내보내기
            <span className="meta" style={{ display: "block" }}>프로필, 인물, 기록이 그대로 담긴 파일이라 공유할 때 주의하세요</span>
          </span>
          <IconChevron size={16} className="muted" />
        </button>
        <button className="row set-row danger" onClick={() => setSheet("reset")}>
          <span style={{ flex: 1, textAlign: "left" }}>모든 기록 지우기</span>
        </button>
        <p className="meta">프로필과 기록은 이 기기의 브라우저에만 저장되고, 어디에도 전송되지 않아요. 날씨를 부를 때만 서울 또는 직접 허용한 위치(약 1km로 반올림)를 Open-Meteo에 보내요.</p>
      </section>

      <Sheet open={sheet === "profile"} onClose={() => setSheet(null)} title="사주 프로필 수정">
        {sheet === "profile" && <ProfileEditor onDone={() => setSheet(null)} />}
      </Sheet>

      <Sheet open={sheet === "about"} onClose={() => setSheet(null)} title="해석 기준">
        <div className="about">
          <p>GIOON의 운세는 전통 명리학의 오행 이론을 바탕으로 한 상징적인 해석이에요. 과학적으로 검증된 미래 예측이 아니니, 하루를 시작하는 작은 힌트로 즐겨 주세요.</p>
          <h3>만세력 계산</h3>
          <p>
            천문 계산 라이브러리(lunar-javascript)로 절기와 간지를 구해요. 연주는 입춘, 월주는 각 절기의 절입 시각을 기준으로 하고, 일주와 시주는 출생지 경도로 보정한 지방평균시를 써요. 음력은 한국천문연구원 기준 음력표로 바꾸고, 과거 표준시 변경과
            서머타임은 국내외 모두 출생 당시 기록을 반영해요.
          </p>
          <h3>대운</h3>
          <p>양의 해에 태어난 남성과 음의 해에 태어난 여성은 다음 절기까지, 그 반대는 지난 절기까지의 날수를 세어 3일을 1년으로 바꿔요.</p>
          <h3>오행 분포</h3>
          <p>여덟 글자의 천간과 지지에 숨은 기운(지장간)을 비율로 나누고, 태어난 달의 기운에 두 배의 무게를 둬요.</p>
          <h3>오늘 필요한 기운</h3>
          <p>
            단순히 부족한 오행을 채우지 않아요. 일간의 강약으로 찾은 반가운 기운을 바탕에 두고, 오늘 일진이 무엇을 이미 실어 오는지, 어떤 기운이 넘치는지, 나와 어떤 관계(십신·합·충)인지를 함께 따져 정해요.
          </p>
          <h3>알려진 한계</h3>
          <ul>
            <li>음력 생일은 2050년까지만 입력할 수 있어요.</li>
            <li>목록에 없는 해외 도시는 직접 고른 시차와 표준 자오선으로 계산해요.</li>
            <li>균시차(진태양시)는 적용하지 않고 평균 태양시만 써요.</li>
            <li>자시, 십이운성, 용신은 학파마다 기준이 달라요. 여기서 쓰는 기준은 나의 사주 화면 아래에 적어 두었어요.</li>
          </ul>
        </div>
      </Sheet>

      <Sheet open={sheet === "reset"} onClose={() => setSheet(null)} title="모든 기록을 지울까요">
        <p className="secondary" style={{ marginTop: 0 }}>
          사주 프로필, 저장한 인물과 기록, 인생 사건, 달력, 수집함이 모두 사라지고 처음 화면으로 돌아가요. 되돌릴 수 없어요.
        </p>
        <div style={{ display: "grid", gap: 8, margin: "16px 0" }}>
          <button
            className="btn"
            style={{ background: "#9a3a26", color: "#fff" }}
            onClick={() => {
              resetAll();
              window.location.hash = "";
            }}
          >
            지우기
          </button>
          <button className="btn btn-quiet" onClick={() => setSheet(null)}>
            취소
          </button>
        </div>
      </Sheet>
    </div>
  );
}

const css = `
.set-group { margin-top: 32px; }
.set-label { font-size: 13px; font-weight: 800; color: var(--ink-3); margin: 0 0 4px; }
.set-row { width: 100%; text-align: left; }
.set-row:active { background: var(--surface); }
.danger { color: #9a3a26; }
.radio { width: 22px; height: 22px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px var(--line-2); flex: none; transition: box-shadow var(--t-ui) var(--ease); }
.radio[data-on="true"] { box-shadow: inset 0 0 0 7px var(--ink); }
.dd-title { font-size: 13px; font-weight: 500; margin: 0 0 10px; }
.about h3 { font-size: 15px; font-weight: 800; margin: 20px 0 6px; }
.about p, .about li { color: var(--ink-2); font-size: 14px; line-height: 1.65; margin: 0 0 8px; }
.about ul { padding-left: 18px; margin: 0 0 16px; }
@media (min-width: 900px) { .settings { max-width: 640px; } }
`;
