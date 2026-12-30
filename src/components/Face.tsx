"use client";
import { usePerson } from "@/lib/hooks";
import { MascotArt } from "./ItemArt";

/** 한 사람을 그 사람 일간의 정령 얼굴로 보여 주는 단추. id가 null이면 나 */
export function Face({ id, name, on, onPick }: { id: string | null; name: string; on?: boolean; onPick: () => void }) {
  const e = usePerson(id)?.analysis.dayElement;
  return (
    <button className="face" data-el={e} aria-pressed={on} onClick={onPick}>
      <i>{e && <MascotArt element={e} size={48} />}</i>
      <span>{name}</span>
    </button>
  );
}
export const FaceAdd = ({ onPick }: { onPick: () => void }) => (
  <button className="face face-add" onClick={onPick}>
    <i>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
        <path d="M12 5v14M5 12h14" />
      </svg>
    </i>
    <span>사람 더하기</span>
  </button>
);
