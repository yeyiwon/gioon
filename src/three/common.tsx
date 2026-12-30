"use client";
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as THREE from "three";
import { sparkleTexture } from "./geo";
import { squash, type Touch3D } from "./interact";

export interface Quality {
  motion: "full" | "reduced";
  tier: "high" | "low";
}
export const QualityCtx = createContext<Quality>({ motion: "full", tier: "high" });
export const useQuality = () => useContext(QualityCtx);

/** 정령의 조명 상자: 큰 천장 소프트박스, 왼쪽의 긴 창, 오른쪽의 좁은 띠, 물에서 올라오는 빛 */
function softboxes() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#aeb4c4");
  const panel = (w: number, h: number, power: number, at: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel(5, 3.4, 5.5, [0.6, 6, 2.2]);
  panel(1.7, 4.6, 6.5, [-5, 2.6, 3.4]);
  panel(0.7, 5, 4.5, [5.4, 1.6, 1.4]);
  panel(9, 9, 1.5, [0, -5, 0]);
  return scene;
}

/**
 * 반사용 환경맵. View마다 큐브 카메라를 돌리지 않고, 캔버스마다 한 번만 PMREM으로 구워 공유한다.
 * 정령이 있는 장면은 소프트박스, 양말 상자는 원래 쓰던 방 조명을 쓴다
 */
export const StudioCtx = createContext(false);
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
function getEnvTex(gl: THREE.WebGLRenderer, studio: boolean) {
  let t = envCache.get(gl);
  if (!t) {
    const pm = new THREE.PMREMGenerator(gl);
    t = pm.fromScene(studio ? softboxes() : new RoomEnvironment(), studio ? 0.015 : 0.04).texture;
    pm.dispose();
    envCache.set(gl, t);
  }
  return t;
}
/** 금속·유리처럼 반사가 중요한 재질은 이 텍스처를 envMap으로 직접 받아 강도를 따로 조절한다 */
export function useEnvTex() {
  const gl = useThree((s) => s.gl);
  const studio = useContext(StudioCtx);
  return useMemo(() => getEnvTex(gl, studio), [gl, studio]);
}
function StudioEnv() {
  const scene = useThree((s) => s.scene);
  const tex = useEnvTex();
  useEffect(() => {
    scene.environment = tex;
    scene.environmentIntensity = 0.5;
    return () => {
      scene.environment = null;
    };
  }, [scene, tex]);
  return null;
}

/** 아침 창가의 스튜디오 조명. 오행별로 색온도만 바꾼다 */
export function Rig({ warm = "#ffffff", cool = "#dfe8ff", shadow = true, shadowY = -0.62, shadowColor = "#40465a", scale = 4 }: { warm?: string; cool?: string; shadow?: boolean; shadowY?: number; shadowColor?: string; scale?: number }) {
  const { tier } = useQuality();
  return (
    <>
      <hemisphereLight args={["#ffffff", "#c9ccd8", 0.45]} />
      <directionalLight position={[2.5, 4, 3]} intensity={1.9} color={warm} />
      <directionalLight position={[-3, 2, -2.5]} intensity={2.2} color={cool} />
      <StudioEnv />
      {shadow && (
        <ContactShadows
          position={[0, shadowY, 0]}
          opacity={0.38}
          scale={scale}
          blur={2.6}
          far={2}
          resolution={tier === "high" ? 256 : 128}
          frames={tier === "high" ? Infinity : 1}
          color={shadowColor}
        />
      )}
    </>
  );
}

/**
 * 손가락 드래그 회전 + 관성 + 탭했을 때 눌렸다 튀어 오르는 탄성.
 * idle: 가만히 있을 때 아주 느린 회전 속도(rad/s)
 */
export function Spinner({
  touch,
  children,
  idle = 0.12,
  bounce = 1,
}: {
  touch: RefObject<Touch3D>;
  children: ReactNode;
  idle?: number;
  bounce?: number;
}) {
  const g = useRef<THREE.Group>(null);
  const { motion } = useQuality();
  useFrame((state, dt) => {
    const t = touch.current;
    if (!g.current || !t) return;
    const d = Math.min(dt, 0.05);
    if (!t.dragging) {
      t.yaw += t.vel;
      t.vel *= Math.pow(0.04, d); // 관성 감쇠
      if (motion === "full") t.yaw += idle * d;
    }
    g.current.rotation.y = t.yaw;
    const s = squash((performance.now() - t.tapAt) / 1000) * 0.16 * bounce;
    g.current.scale.set(1 + s * 0.6, 1 - s, 1 + s * 0.6);
    g.current.position.y = Math.max(0, -s) * 0.6;
    void state;
  });
  return <group ref={g}>{children}</group>;
}

/** 탭할 때 퍼지는 작은 별빛 (InstancedMesh 하나) */
export function Burst({ touch, color = "#fff3d6", count = 18, y = 0.2 }: { touch: RefObject<Touch3D>; color?: string; count?: number; y?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dirs = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const up = 0.4 + Math.random() * 0.9;
        return new THREE.Vector3(Math.cos(a), up, Math.sin(a)).normalize().multiplyScalar(0.9 + Math.random() * 0.6);
      }),
    [count],
  );
  const m = useMemo(() => new THREE.Object3D(), []);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: sparkleTexture(),
        color,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
      }),
    [color],
  );
  useFrame(({ camera }) => {
    const t = touch.current;
    if (!mesh.current || !t) return;
    const k = (performance.now() - t.tapAt) / 1000;
    const live = k >= 0 && k < 1.1;
    mesh.current.visible = live;
    if (!live) return;
    const e = 1 - Math.pow(1 - Math.min(k / 0.9, 1), 3);
    mat.opacity = 1 - Math.min(k / 1.1, 1);
    dirs.forEach((d, i) => {
      m.position.set(d.x * e, y + d.y * e - k * k * 0.35, d.z * e);
      m.quaternion.copy(camera.quaternion);
      const s = 0.12 * (1 - k / 1.1) * (0.6 + (i % 3) * 0.25);
      m.scale.setScalar(Math.max(s, 0.0001));
      m.updateMatrix();
      mesh.current!.setMatrixAt(i, m.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[undefined, undefined, count]} material={mat} visible={false}>
    <planeGeometry args={[1, 1]} />
  </instancedMesh>;
}

/** 등장 스케일 (start 이후 0→1, 살짝 오버슈트) */
export function useAppear(start: RefObject<number>, delay = 0.9, dur = 0.7) {
  return () => {
    if (start.current <= 0) return 1;
    const k = ((performance.now() - start.current) / 1000 - delay) / dur;
    if (k <= 0) return 0.0001;
    if (k >= 1) return 1;
    // ease-out-back
    const c = 1.5;
    const x = k - 1;
    return 1 + (c + 1) * x * x * x + c * x * x;
  };
}


/** 캔버스가 자리보다 위로 더 큰 만큼(px). 구도는 원래 자리를 기준으로 잡는다 */
export const OverCtx = createContext(0);

/** 세로로 좁은 화면에서도 물체가 잘리지 않게 카메라를 뒤로 뺀다 */
export function FitCamera({ base = 3.6, y = 0.55, target = 1.15, lookY = -0.05 }: { base?: number; y?: number; target?: number; lookY?: number }) {
  const { camera, size } = useThree();
  const over = useContext(OverCtx);
  useEffect(() => {
    const h = Math.max(size.height - over, 1);
    const aspect = size.width / h;
    const k = Math.max(1, target / aspect);
    camera.position.set(0, y * k, base * k);
    camera.lookAt(0, lookY, 0);
    if (over && camera instanceof THREE.PerspectiveCamera) {
      // 비율은 여기서만 정한다. R3F가 캔버스 전체 비율로 되돌리면 정령이 옆으로 늘어난다
      Object.assign(camera, { manual: true, aspect });
      camera.setViewOffset(size.width, h, 0, -over, size.width, size.height);
    } else camera.updateProjectionMatrix();
  }, [camera, size.width, size.height, over, base, y, target, lookY]);
  return null;
}

