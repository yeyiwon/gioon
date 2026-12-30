"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { SIZE, drawCard, loadCardFonts, type Ratio } from "@/lib/cardDraw";
import { buildCards } from "@/lib/cards";
import { haptic, useToday } from "@/lib/hooks";
import type { Analysis } from "@/lib/saju/analysis";
import type { Chart } from "@/lib/saju/calc";
import { stemElement } from "@/lib/saju/constants";
import type { Profile } from "@/lib/store";
import type { ZiweiResult } from "@/lib/ziwei/chart";
import { newTouch } from "@/three/interact";
import { MascotArt } from "./ItemArt";
import { Sheet } from "./Sheet";
import { IconChevron } from "./icons";
import { useEnv } from "./env";
import { SHAPES } from "./ItemArt";

const CharacterView = dynamic(() => import("@/three/views").then((m) => m.CharacterView), { ssr: false });
type Out = { id: string; title: string; url: string; file: File };

/** 분석을 카드 8장으로 만들어 저장한다. 이름은 켰을 때만 들어가고 생년월일은 넣는 방법이 없다 */
export function ShareCards(props: { chart: Chart; analysis: Analysis; profile: Profile; result: ZiweiResult | "error" | null }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button className="row card-row" onClick={() => setOpen(true)}>
        <span style={{ flex: 1, textAlign: "left" }}>
          분석 카드 만들기
          <span className="meta" style={{ display: "block" }}>이름과 생년월일 없이 8장 저장</span>
        </span>
        <IconChevron size={16} className="muted" />
      </button>
      <Sheet open={open} onClose={close} title="분석 카드">
        {open && <Maker {...props} />}
      </Sheet>
    </>
  );
}

function Maker({ chart, analysis, profile, result }: Parameters<typeof ShareCards>[0]) {
  const { quality } = useEnv();
  const today = useToday();
  const [ratio, setRatio] = useState<Ratio>("4:5");
  const [withName, setWithName] = useState(false);
  const [at, setAt] = useState(0);
  const [spirit, setSpirit] = useState<HTMLImageElement | null>(null);
  const [out, setOut] = useState<Out[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const touch = useRef(newTouch());
  const flat = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const de = stemElement(chart.day.stem);
  const cards = useMemo(() => {
    const z = result && result !== "error" && result.kind === "chart" ? result.z : null;
    return buildCards(chart, analysis, z, profile.gender, today);
  }, [chart, analysis, result, profile.gender, today]);

  const take = useCallback((src: string) => {
    const img = new Image();
    img.onload = () => setSpirit(img);
    img.src = src;
  }, []);
  // 3D를 쓰지 않는 환경: 평면 그림을 그대로 쓴다
  useEffect(() => {
    if (quality || !flat.current) return;
    const svg = flat.current.innerHTML.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    take(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
  }, [quality, take]);

  useEffect(() => {
    if (!spirit) return;
    let live = true;
    const urls: string[] = [];
    (async () => {
      const name = withName ? profile.name : null;
      await loadCardFonts(cards.map((c) => c.title + c.head + c.lines.join("")).join("") + (name ?? "")).catch(() => {});
      const cv = document.createElement("canvas");
      const list: Out[] = [];
      for (const [i, card] of cards.entries()) {
        drawCard(cv, card, { ratio, name, spirit, shapes: SHAPES, index: i, total: cards.length });
        const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, "image/png"));
        if (!live || !blob) return;
        const url = URL.createObjectURL(blob);
        urls.push(url);
        list.push({ id: card.id, title: card.title, url, file: new File([blob], `gioon-card-${i + 1}.png`, { type: "image/png" }) });
        setOut([...list]);
      }
    })();
    return () => {
      live = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [spirit, cards, ratio, withName, profile.name]);

  const ready = out.length === cards.length;
  const save = async (list: Out[]) => {
    haptic();
    const files = list.map((x) => x.file);
    // iPhone에서는 공유 창의 '이미지 저장'이 사진첩으로 바로 간다
    if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files })) {
      try {
        await navigator.share({ files });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    for (const x of list) {
      const a = document.createElement("a");
      a.href = x.url;
      a.download = x.file.name;
      a.click();
      await new Promise((r) => setTimeout(r, 200));
    }
    setMsg(`${list.length}장을 저장했어요`);
  };
  const [w, h] = SIZE[ratio];

  return (
    <div className="sc">
      <div className="sc-shot" aria-hidden ref={flat}>
        {quality ? !spirit && <CharacterView element={de} onShot={take} touch={touch} quality={{ ...quality, motion: "full" }} style={{ position: "absolute", inset: 0 }} /> : <MascotArt element={de} size={400} />}
      </div>
      <div className="seg" role="group" aria-label="카드 비율">
        {(["4:5", "9:16"] as Ratio[]).map((r) => (
          <button key={r} aria-pressed={ratio === r} onClick={() => setRatio(r)}>
            {ratio === r && <span className="seg-thumb" />}
            <span style={{ position: "relative" }}>{r === "4:5" ? "피드 4:5" : "스토리·릴스 9:16"}</span>
          </button>
        ))}
      </div>
      <div
        className="sc-strip"
        ref={strip}
        tabIndex={0}
        aria-label="카드 미리보기"
        onScroll={(e) => {
          const b = e.currentTarget;
          const step = (b.children[1] as HTMLElement)?.offsetLeft - (b.children[0] as HTMLElement)?.offsetLeft || 1;
          setAt(Math.max(0, Math.min(cards.length - 1, Math.round(b.scrollLeft / step))));
        }}
      >
        {cards.map((c, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <div key={c.id} style={{ aspectRatio: `${w} / ${h}` }}>{out[i] ? <img src={out[i].url} alt={`${c.title}. ${c.head}. ${c.lines.join(" ")}`} /> : <span className="meta">그리는 중</span>}</div>
        ))}
      </div>
      <p className="meta sc-at" aria-live="polite">
        {at + 1}/{cards.length} · {cards[at].title}
      </p>
      {profile.name && (
        <label className="sc-name">
          <input type="checkbox" checked={withName} onChange={(e) => setWithName(e.target.checked)} />
          <span>
            이름 넣기
            <span className="meta" style={{ display: "block" }}>생년월일과 출생 시간은 카드에 들어가지 않아요</span>
          </span>
        </label>
      )}
      <div className="sc-acts">
        <button className="btn btn-quiet" disabled={!out[at]} onClick={() => save([out[at]])}>
          이 카드 저장
        </button>
        <button className="btn btn-primary" disabled={!ready} onClick={() => save(out)}>
          8장 모두 저장
        </button>
      </div>
      <p className="meta" role="status">{msg}</p>
    </div>
  );
}

export const shareCss = `
.card-row { width: 100%; min-height: 64px; margin-bottom: 20px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); font-weight: 700; }
.sc { position: relative; display: grid; gap: 14px; }
.sc > * { min-width: 0; }
.sc-shot { position: absolute; top: 0; left: 0; width: 320px; height: 360px; opacity: 0; pointer-events: none; overflow: hidden; }
.sc-strip { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding: 4px 12% 8px; scroll-padding: 0 12%; overscroll-behavior-x: contain; }
.sc-strip::-webkit-scrollbar { display: none; }
.sc-strip > div { position: relative; flex: none; height: min(42vh, 400px); max-width: 100%; scroll-snap-align: center; border-radius: 14px; overflow: hidden; display: grid; place-items: center; background: var(--surface); box-shadow: 0 0 0 1px var(--line-2); }
.sc-strip img { width: 100%; height: 100%; display: block; }
.sc-at { text-align: center; margin: 0; }
.sc-name { display: flex; align-items: center; gap: 12px; min-height: 48px; font-weight: 700; }
.sc-name input { width: 24px; height: 24px; accent-color: var(--ink); }
.sc-acts { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
`;
