"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ELEMENT_INFO, type Element } from "@/lib/saju/constants";
import type { SockSpec } from "@/lib/fortune/daily";
import { useTouch3D } from "@/three/interact";
import { useEnv } from "./env";
import { MascotArt, GiftArt, SockArt } from "./ItemArt";

const GiftView = dynamic(() => import("@/three/views").then((m) => m.GiftView), { ssr: false });
const CharacterView = dynamic(() => import("@/three/views").then((m) => m.CharacterView), { ssr: false });
const PairView = dynamic(() => import("@/three/views").then((m) => m.PairView), { ssr: false });
const LineupView = dynamic(() => import("@/three/views").then((m) => m.LineupView), { ssr: false });

const fill: CSSProperties = { position: "absolute", inset: 0 };

function Frame({
  label,
  className,
  style,
  touchRef,
  children,
}: {
  label: string;
  className?: string;
  style?: CSSProperties;
  touchRef?: React.Ref<HTMLDivElement>;
  children: ReactNode;
}) {
  return (
    <div
      ref={touchRef}
      className={className}
      style={{ position: "relative", touchAction: "pan-y", userSelect: "none", WebkitUserSelect: "none", ...style }}
      role="button"
      tabIndex={0}
      aria-label={label}
    >
      {children}
    </div>
  );
}

/** 색을 말로만 전하기 어려운 자리의 작은 색 견본 */
export function Swatch({ c, size = 12 }: { c: string; size?: number }) {
  return <i className="swatch" aria-hidden style={{ background: c, width: size, height: size }} />;
}
/** 오행은 색만으로 말하지 않고 그 글자로 쓴다 */
export const ElGlyph = ({ el, size = 16 }: { el: Element; size?: number }) => (
  <span className="han el-glyph" data-el={el} aria-hidden style={{ fontSize: size }}>
    {ELEMENT_INFO[el].hanja}
  </span>
);

export function GiftSlot({
  spec,
  ribbon,
  box,
  openAt,
  onTap,
  className,
  style,
}: {
  spec: SockSpec;
  ribbon: string;
  box: string;
  openAt: number | null;
  onTap?: () => void;
  className?: string;
  style?: CSSProperties;
}) {
  const { quality } = useEnv();
  const { ref, touch } = useTouch3D(onTap, !!quality);
  if (!quality)
    return (
      <button className={className} style={{ ...style, display: "grid", placeItems: "center" }} onClick={onTap} aria-label="오늘의 양말">
        {openAt ? <SockArt spec={spec} size={170} /> : <GiftArt ribbon={ribbon} size={170} />}
      </button>
    );
  return (
    <Frame label={openAt ? "오늘의 양말. 옆으로 끌어 돌려 보세요" : "선물 상자. 눌러서 열어 보세요"} className={className} style={style} touchRef={ref}>
      <GiftView spec={spec} ribbon={ribbon} box={box} openAt={openAt} touch={touch} quality={quality} style={fill} />
    </Frame>
  );
}

/** 정령이 선 물. word를 주면 그 말이 물밑에 크게 비치고, 만지면 파동을 따라 굴절된다 */
export function CharacterSlot({ element, word, onTap, className, style }: { element: Element; word?: string; onTap?: () => void; className?: string; style?: CSSProperties }) {
  const { quality } = useEnv();
  const { ref, touch } = useTouch3D(onTap, !!quality);
  const wordRef = useRef<HTMLSpanElement>(null);
  const text = word && (
    <span ref={wordRef} className="stage-word" aria-hidden style={{ "--n": [...word].reduce((n, c) => n + (c === " " ? 0.3 : 1), 0) } as CSSProperties}>
      {word}
    </span>
  );
  if (!quality)
    return (
      <div className={className} style={{ position: "relative", ...style, display: "grid", placeItems: "center" }}>
        <MascotArt element={element} size={150} />
        {text}
      </div>
    );
  return (
    <Frame label="오행 정령. 누르면 뛰고, 옆으로 끌면 돌아봐요" className={className} style={style} touchRef={ref}>
      {text}
      <CharacterView element={element} word={word || undefined} wordRef={wordRef} low={!!word} touch={touch} quality={quality} style={fill} />
    </Frame>
  );
}

/** 두 사람의 정령이 같은 물에 선다 */
export function PairSlot({ left, right, label, onTap, className }: { left: Element; right: Element; label: string; onTap?: () => void; className?: string }) {
  const { quality } = useEnv();
  const { ref, touch } = useTouch3D(onTap, !!quality);
  if (!quality)
    return (
      <div className={className} style={{ display: "flex", alignItems: "center", justifyContent: "space-around" }}>
        <MascotArt element={left} size={120} />
        <MascotArt element={right} size={120} />
      </div>
    );
  return (
    <Frame label={label} className={className} touchRef={ref}>
      <PairView left={left} right={right} touch={touch} quality={quality} style={fill} />
    </Frame>
  );
}

export function LineupSlot({ className, style }: { className?: string; style?: CSSProperties }) {
  const { quality } = useEnv();
  const { ref, touch } = useTouch3D(undefined, !!quality);
  if (!quality)
    return (
      <div className={className} style={{ ...style, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 4 }}>
        {(["wood", "fire", "earth", "metal", "water"] as Element[]).map((e) => (
          <MascotArt key={e} element={e} size={64} />
        ))}
      </div>
    );
  return (
    <Frame label="다섯 오행 캐릭터. 눌러 보세요" className={className} style={style} touchRef={ref}>
      <LineupView touch={touch} quality={quality} style={fill} />
    </Frame>
  );
}

export function SockThumbSlot({ spec, className }: { spec: SockSpec; seed?: number; className?: string }) {
  const { quality } = useEnv();
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!quality) return;
    let alive = true;
    // 3D 모듈은 필요할 때만 불러온다
    import("@/three/snapshot").then((m) => alive && setSrc(m.sockThumb(spec)));
    return () => {
      alive = false;
    };
  }, [spec, quality]);
  if (!quality || !src) return <span className={className} style={{ display: "grid", placeItems: "center" }}><SockArt spec={spec} size={46} /></span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={src} alt="" draggable={false} style={{ objectFit: "contain", width: "100%", height: "100%" }} />;
}
