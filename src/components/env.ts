"use client";
import { createContext, useContext } from "react";
import type { Quality } from "@/three/common";

/** 하단 메뉴는 앞의 다섯. 수집함과 설정은 '나'에서 들어간다 */
export type Screen = "today" | "chart" | "ties" | "flow" | "me" | "shelf" | "settings";

export interface Env {
  /** null = 3D를 쓰지 않음(정적 대체 화면) */
  quality: Quality | null;
  /** tab: 그 화면에서 바로 열 보기 */
  go: (s: Screen, tab?: string) => void;
  screen: Screen;
}
export const EnvCtx = createContext<Env>({ quality: null, go: () => {}, screen: "today" });
export const useEnv = () => useContext(EnvCtx);
