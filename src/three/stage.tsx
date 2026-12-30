"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import * as THREE from "three";
import { OverCtx } from "./common";
import { createRoot, extend, useFrame } from "@react-three/fiber";

/**
 * 정령 무대와 선물 상자는 캔버스를 하나씩만 만들어 앱이 켜져 있는 동안 계속 쓴다.
 * 화면마다 새로 만들면 셰이더 스무 개 남짓을 그때마다 다시 엮느라 전환 중에 멈칫한다.
 * 캔버스는 지금 화면의 자리로 옮겨 붙고, 스크롤은 여전히 DOM 흐름을 따른다
 */
interface Shared { canvas: HTMLCanvasElement; root: ReturnType<typeof createRoot> | null; store: ReturnType<ReturnType<typeof createRoot>["render"]> | null; owner: string | null }
type Kind = "spirit" | "gift";
const shared: Partial<Record<Kind, Shared>> = {};
/** 정령이 뛰어도 잘리지 않게 캔버스를 자리 위로 더 올려 둔 높이(px) */
const OVER = 64;

function open(kind: Kind): Shared {
  if (shared[kind]) return shared[kind];
  extend(THREE as unknown as Parameters<typeof extend>[0]);
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;display:block;pointer-events:none";
  return (shared[kind] = { canvas, root: null, store: null, owner: null });
}

/** 화면이 바뀌어 재질이 버려져도 엮어 둔 셰이더는 남긴다. 종류가 정해져 있어 끝없이 늘지 않는다 */
const pinned = new WeakSet<object>();
function Pin() {
  useFrame(({ gl }) => {
    for (const p of gl.info.programs ?? [])
      if (!pinned.has(p)) {
        pinned.add(p);
        p.usedTimes++;
      }
  });
  // 캔버스를 계속 쓰므로 떠나는 장면의 도형은 직접 내려놓는다. 두면 화면을 오갈 때마다 쌓인다
  const here = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const scene = here.current?.parent;
    return () => scene?.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }, []);
  return <group ref={here} />;
}

/** 먼저 차지한 쪽이 쓴다. 이미 쓰는 화면이 있으면 busy를 그린다(시트 안의 공유 카드) */
export function Stage({ kind, dpr, frameloop, children, busy }: { kind: Kind; dpr: number; frameloop: "demand" | "never"; children: ReactNode; busy: ReactNode }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [mine, setMine] = useState<boolean | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [life, setLife] = useState(0);

  useLayoutEffect(() => {
    const s = open(kind);
    if (s.owner && s.owner !== id) {
      queueMicrotask(() => setMine(false));
      return;
    }
    const el = box.current!;
    s.owner = id;
    el.append(s.canvas);
    const measure = () => {
      setMine(true);
      setSize((o) => (o.width === el.clientWidth && o.height === el.clientHeight ? o : { width: el.clientWidth, height: el.clientHeight }));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // 배경에 오래 두면 기기가 그래픽 메모리를 거둬 간다. 그때는 새로 만든다
    const lost = () => {
      s.root?.unmount();
      s.canvas.remove();
      if (shared[kind] === s) delete shared[kind];
      setLife((n) => n + 1);
    };
    s.canvas.addEventListener("webglcontextlost", lost);
    return () => {
      ro.disconnect();
      s.canvas.removeEventListener("webglcontextlost", lost);
      if (s.owner === id) s.owner = null;
    };
  }, [id, kind, life]);

  useLayoutEffect(() => {
    const s = shared[kind];
    if (!mine || !s || s.owner !== id || !size.width) return;
    // 루트는 설정과 같은 순간에 만든다. 렌더러가 없는 루트가 있으면 전역 invalidate가 멈춘다
    const root = (s.root ??= createRoot(s.canvas));
    void Promise.resolve(
      root.configure({ dpr, frameloop, size: { ...size, top: 0, left: 0 }, gl: { antialias: true, alpha: true, powerPreference: "high-performance" } }),
    ).then(() => {
      if (s.owner !== id) return;
      s.store = root.render(
        <group key={id}>
          <Pin />
          <OverCtx.Provider value={kind === "spirit" ? OVER : 0}>{children}</OverCtx.Provider>
        </group>,
      );
      // configure는 지난번에 넘긴 값과 같으면 건너뛰므로, 떠날 때 멈춘 것은 여기서 직접 푼다
      const st = s.store.getState();
      if (st.frameloop !== frameloop) {
        st.setFrameloop(frameloop);
        st.invalidate();
      }
    });
  });
  // 떠난 뒤에는 그리지 않는다
  useEffect(
    () => () => {
      const s = shared[kind];
      queueMicrotask(() => {
        if (s && !s.owner) s.store?.getState().setFrameloop("never");
      });
    },
    [kind],
  );

  return <div ref={box} style={{ position: "absolute", inset: 0, pointerEvents: "none", top: kind === "spirit" && mine !== false ? -OVER : 0 } as CSSProperties}>{mine === false && busy}</div>;
}
