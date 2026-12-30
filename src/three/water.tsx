"use client";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useQuality } from "./common";
import type { Touch3D } from "./interact";

/**
 * 정령이 서 있는 얕은 물.
 *  · 반사: 수면 아래로 뒤집은 카메라로 장면을 절반 해상도에 한 번 더 찍는다 (평면 반사)
 *  · 굴절: 파동의 기울기만큼 반사와 물밑 글자를 어긋나게 읽고, 색마다 어긋남을 조금 달리한다.
 *    두께와 굴절률을 따라가는 광선 추적이 아니라 화면 공간 근사다
 *  · 파동: 감쇠하는 고리의 합. 높이 h = A·cos(k·x)·exp(-w·x²)·exp(-c·t), x = 거리 - 속도·t
 *  · 바탕이 늘 흰색이므로 흰 바탕 위의 최종 색을 구한 뒤 투명도로 되돌린다
 */
const N = 8;
/** 물에 서는 정령은 많아야 다섯 */
const M = 5;
const SPEED = 0.95; // 월드 단위/초
const LIFE = 2.6; // 초. 이때 진폭은 처음의 2% 아래

export interface Body {
  x: number;
  z?: number;
  touch: RefObject<Touch3D>;
}

const vert = `varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const frag = `
#define N ${N}
#define M ${M}
varying vec3 vP;
uniform sampler2D uRefl, uWord;
uniform vec2 uRes;
uniform float uTime, uFoot, uHasRefl, uHasWord;
uniform vec3 uTint, uShade, uInk;
uniform vec4 uRip[N];
uniform vec4 uBody[M];

vec2 slope(vec2 p, out float crest){
  vec2 g = vec2(0.); crest = 0.;
  for(int i=0;i<N;i++){
    vec4 r = uRip[i];
    if(r.w <= 0.) continue;
    vec2 d = p - r.xy; float l = max(length(d), .001);
    float x = l - r.z*${SPEED.toFixed(2)};
    float e = r.w * exp(-x*x*22.) * exp(-r.z*1.5) / (1. + l*1.1);
    float c = cos(x*17.), s = sin(x*17.);
    g += d/l * (-17.*s - 44.*x*c) * e;
    crest += c*e;
  }
  return g;
}
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }

void main(){
  vec2 uv = gl_FragCoord.xy/uRes;
  float crest; vec2 g = slope(vP.xz, crest);
  // 잔잔할 때의 아주 약한 물결. 글자에는 쓰지 않는다
  vec2 idle = .05*vec2(sin(vP.z*7.+uTime*.8)+.6*sin(vP.x*5.-uTime*.6), cos(vP.x*6.+uTime*.7)+.6*sin(vP.z*11.-uTime));
  vec2 off = vec2(g.x, -g.y);
  vec3 F = vec3(1.);

  float pool = 0., contact = 0.;
  for(int i=0;i<M;i++){
    vec4 b = uBody[i];
    if(b.w <= 0.) continue;
    vec2 q = vP.xz - b.xy;
    float lift = 1. + b.z*2.6;
    pool = max(pool, exp(-dot(q*vec2(1.05,1.5), q*vec2(1.05,1.5))*1.5));
    contact += (.50*exp(-dot(q*vec2(3.1,4.6), q*vec2(3.1,4.6))/lift) + .10*exp(-dot(q*vec2(1.5,2.2), q*vec2(1.5,2.2))/lift)) / lift;
  }
  F = mix(F, uTint, pool*.62);
  F = mix(F, uShade, min(contact, .7)*.62);

  if(uHasRefl > .5){
    float below = max(uFoot - uv.y, 0.);
    vec2 o = (off*.9 + idle*.12*(1.+below*3.)) * .05;
    float blur = .002 + below*.03;
    float a0 = ign(gl_FragCoord.xy)*6.2832;
    vec4 c = vec4(0.);
    for(int i=0;i<6;i++){
      float a = a0 + float(i)*2.39996; float rr = sqrt((float(i)+.5)/6.)*blur;
      c += texture2D(uRefl, vec2(uv.x, 1.-uv.y) + vec2(o.x,-o.y) + rr*vec2(cos(a), sin(a)*1.6));
    }
    c /= 6.;
    if(c.a > .003){
      vec3 col = c.rgb/c.a;
      #ifdef TONE_MAPPING
        col = toneMapping(col);
      #endif
      col = linearToOutputTexel(vec4(col,1.)).rgb;
      F = mix(F, col, c.a*.5*exp(-below*(uHasWord > .5 ? 7. : 4.2)));
    }
  }

  // 고리의 기울기가 만드는 명암과, 기울기에 따라 바뀌는 얇은 막의 색
  float tilt = length(g);
  float lit = dot(g, normalize(vec2(-.5,-.85)));
  vec3 film = .5 + .5*cos(6.2832*(tilt*.5 + crest*1.4 + vec3(0.,.33,.67)));
  F -= clamp(lit,0.,1.5)*.34*(1.-uTint*.55);
  F -= smoothstep(.02,.9,tilt)*.22*(1.-film);

  float edge = smoothstep(0., .10, uv.x)*smoothstep(1., .90, uv.x)*smoothstep(0.,.05,uv.y);
  F = mix(vec3(1.), F, edge);

  if(uHasWord > .5){
    vec2 o = off*.03;
    vec3 k = vec3(texture2D(uWord, uv+o*.86).a, texture2D(uWord, uv+o).a, texture2D(uWord, uv+o*1.14).a);
    F = mix(F, uInk, k);
  }
  F = clamp(F, 0., 1.);
  float al = 1. - min(F.r, min(F.g, F.b));
  gl_FragColor = al < .002 ? vec4(0.) : vec4((F - (1.-al))/al, al);
}`;

/** DOM의 글자를 같은 자리, 같은 글꼴로 그려 물밑에 놓는다. 준비되면 DOM 글자는 눈에만 숨긴다 */
function useWord(el: RefObject<HTMLElement | null> | undefined, text: string | undefined) {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(document.createElement("canvas"));
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    return t;
  }, []);
  const ready = useRef(false);
  useEffect(() => {
    const node = el?.current;
    if (!node || !text) return;
    let live = true;
    const cs = getComputedStyle(node);
    const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    document.fonts.load(font, text).then(() => {
      if (!live) return;
      const host = gl.domElement.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(node);
      const r = range.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const c = tex.image as HTMLCanvasElement;
      c.width = Math.round(size.width * dpr);
      c.height = Math.round(size.height * dpr);
      const g = c.getContext("2d")!;
      g.scale(dpr, dpr);
      g.font = font;
      if ("letterSpacing" in g) g.letterSpacing = cs.letterSpacing;
      g.textBaseline = "alphabetic";
      const m = g.measureText(text);
      // 줄 상자 가운데에 글꼴의 위아래를 맞추면 DOM의 기준선과 같다
      const base = r.top - host.top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      g.fillText(text, r.left - host.left, base);
      tex.dispose();
      tex.needsUpdate = true;
      ready.current = true;
      node.style.color = "transparent";
      invalidate();
    });
    return () => {
      live = false;
      ready.current = false;
      node.style.color = "";
    };
  }, [el, text, gl, size.width, size.height, tex, invalidate]);
  useEffect(() => () => tex.dispose(), [tex]);
  return { tex, ready };
}

/** 물 재질은 캔버스마다 하나. 버리지 않아야 화면을 오갈 때 셰이더를 다시 엮지 않는다 */
const made = new WeakMap<THREE.WebGLRenderer, THREE.ShaderMaterial>();
function waterMaterial(gl: THREE.WebGLRenderer) {
  let m = made.get(gl);
  if (!m) {
    m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uRefl: { value: null },
        uWord: { value: null },
        uRes: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uFoot: { value: 0.5 },
        uHasRefl: { value: 0 },
        uHasWord: { value: 0 },
        uTint: { value: new THREE.Vector3(1, 1, 1) },
        uShade: { value: new THREE.Vector3() },
        uInk: { value: new THREE.Vector3(0, 0, 0) },
        uRip: { value: Array.from({ length: N }, () => new THREE.Vector4()) },
        uBody: { value: Array.from({ length: M }, () => new THREE.Vector4()) },
      },
    });
    made.set(gl, m);
  }
  return m;
}

const ray = new THREE.Raycaster();
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

export function Water({ bodies, finger, tint, shade, word, wordRef }: { bodies: Body[]; finger: RefObject<Touch3D>; tint: string; shade: string; word?: string; wordRef?: RefObject<HTMLElement | null> }) {
  const { tier, motion } = useQuality();
  const mesh = useRef<THREE.Mesh>(null);
  const { tex, ready } = useWord(wordRef, word);
  const rt = useMemo(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true }), []);
  const cam = useMemo(() => new THREE.PerspectiveCamera(), []);
  const rings = useRef(Array.from({ length: N }, () => ({ x: 0, z: 0, at: -1e9, amp: 0 })));
  const next = useRef(0);
  const seen = useRef({ taps: 0, land: bodies.map(() => -1e9), dragAt: 0, foot: new THREE.Vector3() });
  const mat = waterMaterial(useThree((s) => s.gl));
  useEffect(() => () => rt.dispose(), [rt]);

  useFrame(({ gl, scene, camera, clock }) => {
    const m = mesh.current;
    if (!m) return;
    const u = (m.material as THREE.ShaderMaterial).uniforms;
    const now = performance.now();
    const add = (x: number, z: number, amp: number, at = now) => {
      rings.current[next.current] = { x, z, at, amp };
      next.current = (next.current + 1) % N;
    };
    const f = finger.current;
    const s = seen.current;
    const hit = (x: number, y: number) => {
      // 손가락 위치는 자리 기준, 카메라는 위로 더 큰 캔버스 기준이다
      const v = (camera as THREE.PerspectiveCamera).view;
      ray.setFromCamera(new THREE.Vector2(x, v ? ((y + 1) * v.fullHeight) / v.height - 1 : y), camera);
      const p = ray.ray.intersectPlane(ground, new THREE.Vector3());
      return p && p.length() < 6 ? p : null;
    };
    if (motion === "full") {
      if (f.taps !== s.taps) {
        s.taps = f.taps;
        const p = hit(f.tapX, f.tapY);
        if (p) add(p.x, p.z, 0.036);
      }
      // 손가락이 물을 가르면 지나간 자리에 작은 고리가 남는다
      if (f.dragging && Math.abs(f.vel) > 0.004 && now - s.dragAt > 110) {
        s.dragAt = now;
        const p = hit(f.px, f.py);
        if (p) add(p.x, p.z, 0.014);
      }
      // 정령이 뛰었다 내려앉는 순간
      bodies.forEach((b, i) => {
        const tap = b.touch.current.tapAt;
        if (tap > 0 && s.land[i] !== tap && now - tap > 440) {
          s.land[i] = tap;
          if (now - tap < 1200) add(b.x, b.z ?? 0, 0.07);
        }
      });
    }
    rings.current.forEach((r, i) => {
      const age = (now - r.at) / 1000;
      u.uRip.value[i].set(r.x, r.z, age, age < LIFE ? r.amp : 0);
    });
    u.uBody.value.forEach((v: THREE.Vector4, i: number) => {
      const b = bodies[i];
      if (!b) return v.set(0, 0, 0, 0);
      const t = (now - b.touch.current.tapAt) / 1000;
      v.set(b.x, (b.z ?? 0) + 0.04, t > 0 && t < 0.45 ? Math.sin((t / 0.45) * Math.PI) * 0.28 : 0, 1);
    });
    gl.getDrawingBufferSize(u.uRes.value);
    if (motion === "full") u.uTime.value = clock.elapsedTime;
    u.uFoot.value = s.foot.set(0, 0, 0.12).project(camera).y * 0.5 + 0.5;
    u.uWord.value = tex;
    u.uHasWord.value = ready.current ? 1 : 0;
    // 화면에 쓰는 sRGB 값을 그대로 섞는다
    for (const [k, c] of [["uTint", tint], ["uShade", shade]] as const) {
      const n = parseInt(c.slice(1), 16);
      u[k].value.set((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
    }

    const reflect = tier === "high";
    u.uHasRefl.value = reflect ? 1 : 0;
    if (!reflect) return;
    const w = Math.round(u.uRes.value.x / 2);
    const h = Math.round(u.uRes.value.y / 2);
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    const c = camera as THREE.PerspectiveCamera;
    cam.projectionMatrix.copy(c.projectionMatrix);
    cam.projectionMatrix.elements[9] *= -1; // 위로 치우친 화면을 거울처럼 아래로 뒤집는다
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.position.set(c.position.x, -c.position.y, c.position.z);
    cam.rotation.set(-c.rotation.x, 0, 0);
    cam.updateMatrixWorld();
    m.visible = false;
    gl.setRenderTarget(rt);
    gl.clear();
    gl.render(scene, cam);
    gl.setRenderTarget(null);
    m.visible = true;
    u.uRefl.value = rt.texture;
  });

  return (
    <mesh ref={mesh} material={mat} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
      <planeGeometry args={[14, 14]} />
    </mesh>
  );
}
