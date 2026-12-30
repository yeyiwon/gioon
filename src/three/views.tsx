"use client";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { Canvas } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import type { Element } from "@/lib/saju/constants";
import type { SockSpec } from "@/lib/fortune/daily";
import { Burst, FitCamera, QualityCtx, StudioCtx, Rig, Spinner, useQuality, type Quality } from "./common";
import { Character } from "./character";
import { GiftBox } from "./sock";
import { kick, newTouch, type Touch3D } from "./interact";
import { Stage } from "./stage";
import { Water, type Body } from "./water";
import { invalidate, useFrame } from "@react-three/fiber";
import { Vector3, type Group } from "three";

/** 오행별 림라이트, 그림자, 물빛 */
const ELEMENT_LOOK: Record<Element, { rim: string; shadow: string; water: string }> = {
  wood: { rim: "#d8ffb0", shadow: "#2e6b12", water: "#e9f7dc" },
  fire: { rim: "#ffd0a8", shadow: "#8a2a05", water: "#ffe9dd" },
  earth: { rim: "#fff0b0", shadow: "#7a5200", water: "#fff3cf" },
  metal: { rim: "#d9d2ff", shadow: "#3a2fa0", water: "#ebe8ff" },
  water: { rim: "#bcd0ff", shadow: "#0f2a9e", water: "#dee9ff" },
};

/**
 * 가만히 있을 때는 초당 30장만 그려 발열을 줄이고, 손이 닿으면 kick()이 화면 주사율대로 이어 그린다.
 * 화면 갱신이 오래 밀리면 해상도와 반사를 차례로 낮춘다
 */
function useTicker(on: boolean, onSlow: () => void) {
  const slow = useRef(onSlow);
  useEffect(() => {
    slow.current = onSlow;
  });
  useEffect(() => {
    if (!on) return;
    let id = 0, last = 0, drawn = 0, late = 0, n = 0;
    const tick = (t: number) => {
      if (last && t - last < 200) {
        n++;
        if (t - last > 24) late++;
        if (n === 90) {
          if (late > 45) slow.current();
          n = late = 0;
        }
      }
      last = t;
      if (t - drawn > 30) {
        drawn = t;
        invalidate();
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [on]);
}

/**
 * 3D 섬: 각 3D 영역이 자기 자리(DOM 흐름) 안에 캔버스를 갖는다.
 * 캔버스 자체는 Stage가 화면끼리 돌려 쓴다. 이미지로 내보내는 공유 카드만 own으로 따로 만든다.
 * 고정 캔버스 하나를 스크롤 위치에 맞춰 옮기던 방식은 모바일에서 한 박자 늦게 따라왔다.
 * 화면 밖이거나 탭이 숨겨지면 렌더링을 멈춘다.
 */
export function Island({ quality, studio = false, own = false, className, style, children }: { quality: Quality; studio?: boolean; own?: boolean; className?: string; style?: CSSProperties; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const deviceDpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  // 레티나에서 1배까지 떨어지면 캐릭터 가장자리가 뭉개지므로 1.5를 하한으로 둔다
  const [step, setStep] = useState(quality.tier === "low" ? 2 : 0);
  const dpr = Math.min(deviceDpr, step ? 1.5 : 2);
  const live: Quality = step > 1 ? { ...quality, tier: "low" } : quality;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "120px 0px" });
    io.observe(el);
    const vis = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);
  const shown = inView && pageVisible;
  const loop = shown ? "demand" : "never";
  useTicker(shown && quality.motion === "full", () => setStep((s) => Math.min(2, s + 1)));
  useEffect(() => {
    // demand 모드에서도 그림자·환경맵이 자리 잡을 때까지 몇 프레임은 그린다
    if (loop === "demand") kick(1000);
  }, [loop]);
  const scene = (
    <QualityCtx.Provider value={live}>
      <StudioCtx.Provider value={studio}>{children}</StudioCtx.Provider>
    </QualityCtx.Provider>
  );
  // 입력은 바깥 DOM(Frame)이 받는다. 세로 스크롤을 막지 않는다
  const canvas = (
    <Canvas frameloop={loop} dpr={dpr} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {scene}
    </Canvas>
  );
  return (
    <div ref={ref} className={className} style={style}>
      {own ? (
        canvas
      ) : (
        <Stage kind={studio ? "spirit" : "gift"} dpr={dpr} frameloop={loop} busy={canvas}>
          {scene}
        </Stage>
      )}
    </div>
  );
}

interface ViewBase {
  touch: RefObject<Touch3D>;
  quality: Quality;
  className?: string;
  style?: CSSProperties;
}

/** 오늘의 양말 언박싱 */
export function GiftView({ spec, ribbon, box, openAt, touch, quality, className, style }: ViewBase & { spec: SockSpec; ribbon: string; box: string; openAt: number | null }) {
  return (
    <Island quality={quality} className={className} style={style}>
        <PerspectiveCamera makeDefault position={[0, 0.9, 3.7]} fov={30} />
        <FitCamera base={4.1} y={0.7} target={1} lookY={0.12} />
        <Rig shadowY={-0.62} shadowColor="#5a5f70" />
        <Spinner touch={touch} idle={0} bounce={0.6}>
          <GiftBox spec={spec} openAt={openAt} ribbonColor={ribbon} boxColor={box} />
        </Spinner>
        <Burst touch={touch} color={ribbon} y={0.7} />
    </Island>
  );
}

/** 준비가 끝난 뒤 한 장을 그려 이미지로 넘긴다 (공유 카드용) */
function Shot({ onShot }: { onShot: (url: string) => void }) {
  const n = useRef(0);
  useFrame(({ gl, scene, camera }) => {
    if (++n.current !== 50) return;
    gl.render(scene, camera);
    onShot(gl.domElement.toDataURL("image/png"));
  });
  return null;
}

/** 정령 하나가 얕은 물 위에 서 있다. word를 주면 물밑에 그 글자가 비친다 */
export function CharacterView({ element, onShot, word, wordRef, low, touch, quality, className, style }: ViewBase & { element: Element; onShot?: (url: string) => void; word?: string; wordRef?: RefObject<HTMLElement | null>; low?: boolean }) {
  const tone = ELEMENT_LOOK[element];
  const bodies = useMemo(() => [{ x: 0, touch }], [touch]);
  return (
    <Island studio own={!!onShot} quality={quality} className={className} style={style}>
      <PerspectiveCamera makeDefault position={[0, 0.9, 3.2]} fov={30} />
      <FitCamera base={low ? 3.5 : 3.2} y={low ? 1.15 : 0.9} target={0.9} lookY={low ? 0.12 : 0.4} />
      <Rig warm="#ffffff" cool={tone.rim} shadow={false} />
      <Pop>
        <Character key={element} element={element} touch={touch} />
      </Pop>
      <Water bodies={bodies} finger={touch} tint={tone.water} shade={tone.shadow} word={word} wordRef={wordRef} />
      {onShot && <Shot onShot={onShot} />}
    </Island>
  );
}

const PAIR_X = 0.56;
/** 두 정령이 같은 물 위에 선다. 만진 쪽이 뛰고, 그 파동이 상대에게 닿는다 */
export function PairView({ left, right, touch, quality, className, style }: ViewBase & { left: Element; right: Element }) {
  const l = useRef(newTouch());
  const r = useRef(newTouch());
  const bodies = useMemo(() => [{ x: -PAIR_X, touch: l }, { x: PAIR_X, touch: r }], []);
  return (
    <Island studio quality={quality} className={className} style={style}>
      <PerspectiveCamera makeDefault position={[0, 1, 4]} fov={30} />
      <FitCamera base={3.9} y={1.05} target={1.55} lookY={0.46} />
      <Rig warm="#ffffff" cool="#dfe6ff" shadow={false} />
      <Split from={touch} to={bodies} />
      <group position={[-PAIR_X, 0, 0]} rotation={[0, 0.16, 0]}>
        <Character key={left} element={left} touch={l} />
      </group>
      <group position={[PAIR_X, 0, 0]} rotation={[0, -0.16, 0]}>
        <Character key={right} element={right} touch={r} />
      </group>
      <Water bodies={bodies} finger={touch} tint="#e6ecff" shade="#27325e" />
    </Island>
  );
}

const at = new Vector3();
/** 화면 하나의 입력을 손이 닿은 곳에서 가장 가까운 정령에게 넘긴다 */
function Split({ from, to }: { from: RefObject<Touch3D>; to: Body[] }) {
  const taps = useRef(0);
  useFrame(({ camera }) => {
    const f = from.current;
    const near = (x: number) => to.reduce((a, b) => (Math.abs(at.set(b.x, 0, b.z ?? 0).project(camera).x - x) < Math.abs(at.set(a.x, 0, a.z ?? 0).project(camera).x - x) ? b : a)).touch.current;
    if (f.taps !== taps.current) {
      taps.current = f.taps;
      near(f.tapX).tapAt = f.tapAt;
    }
    if (f.dragging && Math.abs(f.vel) > 0) {
      const side = near(f.px);
      side.dragging = true;
      side.yaw += f.vel;
      side.vel = f.vel;
      f.vel *= 0.6;
    } else to.forEach((b) => (b.touch.current.dragging = false));
  });
  return null;
}

/** 앱을 연 뒤 처음 만날 때만 솟아오른다. 화면을 오갈 때마다 되풀이하지 않는다 */
let greeted = false;
function Pop({ children }: { children: React.ReactNode }) {
  const g = useRef<Group>(null);
  const t0 = useRef(-1);
  const { motion } = useQuality();
  useFrame(() => {
    if (!g.current || t0.current === 0) return;
    if (t0.current < 0) {
      if (greeted || motion !== "full") {
        t0.current = 0;
        return;
      }
      greeted = true;
      t0.current = performance.now();
      kick(700);
    }
    const k = Math.min((performance.now() - t0.current) / 560, 1);
    const s = 1 - Math.exp(-7 * k) * Math.cos(11 * k);
    g.current.scale.setScalar(k === 1 ? 1 : Math.max(0.001, s));
    if (k === 1) t0.current = 0;
  });
  return <group ref={g}>{children}</group>;
}

const ORDER: Element[] = ["wood", "fire", "earth", "metal", "water"];
/** 온보딩: 다섯 정령이 같은 물에 서서 차례로 뛰고, 그 파동이 옆으로 번진다 */
export function LineupView({ touch, quality, className, style }: ViewBase) {
  const [bodies] = useState<Body[]>(() => ORDER.map((_, i) => ({ x: (i - 2) * 0.82, z: i % 2 ? -0.45 : 0.15, touch: { current: newTouch() } })));
  return (
    <Island studio quality={quality} className={className} style={style}>
      <PerspectiveCamera makeDefault position={[0, 1.1, 6]} fov={28} />
      <FitCamera base={4.6} y={1.25} target={2.1} lookY={0.34} />
      <Rig warm="#ffffff" cool="#dfe6ff" shadow={false} />
      <Split from={touch} to={bodies} />
      <Turns bodies={bodies} />
      {bodies.map((b, i) => (
        <group key={ORDER[i]} position={[b.x, 0, b.z ?? 0]} rotation={[0, (2 - i) * 0.14, 0]}>
          <Character element={ORDER[i]} touch={b.touch} scale={0.92} />
        </group>
      ))}
      <Water bodies={bodies} finger={touch} tint="#e6ecff" shade="#27325e" />
    </Island>
  );
}

/** 라인업이 한 번 차례로 뛴다. 되풀이하지 않는다 */
function Turns({ bodies }: { bodies: Body[] }) {
  const { motion } = useQuality();
  useEffect(() => {
    if (motion !== "full") return;
    const ids = bodies.map((b, i) =>
      setTimeout(() => {
        b.touch.current.tapAt = performance.now();
        kick(1600);
      }, 700 + i * 260),
    );
    return () => ids.forEach(clearTimeout);
  }, [bodies, motion]);
  return null;
}
