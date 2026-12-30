"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { computeChart } from "./saju/calc";
import { analyze } from "./saju/analysis";
import { computeDaily } from "./fortune/daily";
import { isoDate, useAppState, type Profile } from "./store";

/** 자정이 지나거나 앱으로 돌아왔을 때 날짜를 다시 읽는다 */
export function useToday() {
  // 서버 프리렌더에서는 날짜를 읽지 않는다 (앱은 마운트 후에만 그려짐)
  const [today, setToday] = useState(() => (typeof window === "undefined" ? "" : isoDate(new Date())));
  useEffect(() => {
    const check = () => setToday((prev) => (isoDate(new Date()) !== prev ? isoDate(new Date()) : prev));
    const id = window.setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, []);
  return today;
}

export const profileKey = (p: Profile) => `${p.createdAt}`;

const chartOf = (profile: Profile | null) => {
  const chart = profile && computeChart(profile.birth);
  return profile && chart ? { profile, chart, analysis: analyze(chart) } : null;
};

export function useChart() {
  const profile = useAppState((s) => s.profile);
  return useMemo(() => chartOf(profile), [profile]);
}

/** 저장한 인물의 사주. id가 없으면 나 */
export function usePerson(id: string | null) {
  const me = useChart();
  const friend = useAppState((s) => s.friends?.find((f) => f.id === id));
  const other = useMemo(() => (friend ? chartOf({ name: friend.name || "이름 없음", gender: friend.gender ?? "none", birth: friend.birth, createdAt: 0 }) : null), [friend]);
  return friend ? other : me;
}

export function useFortune(date: string) {
  const c = useChart();
  return useMemo(() => {
    if (!c) return null;
    const [y, m, d] = date.split("-").map(Number);
    return computeDaily(c.chart, profileKey(c.profile), y, m, d, c.analysis);
  }, [c, date]);
}

function subscribeMQ(q: string) {
  return (cb: () => void) => {
    const mq = window.matchMedia(q);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
  };
}
const reducedSub = subscribeMQ("(prefers-reduced-motion: reduce)");

/** OS의 '동작 줄이기' 설정을 따른 모션 수준 */
export function useMotionLevel(): "full" | "reduced" | "static" {
  const osReduced = useSyncExternalStore(
    reducedSub,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  // 3D 끄기 설정은 없앴다. 저사양·WebGL 미지원은 detectTier가, 움직임 줄이기는 OS 설정이 처리
  if (osReduced) return "reduced";
  return "full";
}

export type GpuTier = "high" | "low" | "none";
let tierCache: GpuTier | null = null;
export function detectTier(): GpuTier {
  if (tierCache) return tierCache;
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    if (!gl) return (tierCache = "none");
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const weak =
      (nav.hardwareConcurrency ?? 8) <= 4 ||
      (nav.deviceMemory ?? 8) <= 3 ||
      nav.connection?.saveData === true;
    tierCache = weak ? "low" : "high";
  } catch {
    tierCache = "none";
  }
  return tierCache;
}

export function haptic(ms = 8) {
  try {
    if ("vibrate" in navigator) navigator.vibrate(ms);
  } catch {}
}
