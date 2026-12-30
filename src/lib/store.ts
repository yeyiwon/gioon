"use client";
import { useSyncExternalStore } from "react";
import type { BirthInput, JasiRule } from "./saju/calc";
import type { Element } from "./saju/constants";
import type { CharmKind } from "./fortune/items";
import type { SockSpec } from "./fortune/daily";
import type { Relation } from "./fortune/compat";

export interface Profile {
  name: string;
  gender: "female" | "male" | "none";
  birth: BirthInput;
  createdAt: number;
}

export type MotionPref = "auto" | "reduced" | "static";

export interface DayRecord {
  /** 오늘 처음 연 시각 */
  openedAt: number;
  need: Element;
  pillarKo: string;
  sock: SockSpec;
  charm: CharmKind;
  boxOpened?: boolean;
  mood?: Mood;
  sticker?: Sticker;
  /** 내가 쓴 일기 */
  diary?: string;
}
export type Mood = "sunny" | "breeze" | "cloud" | "rain" | "storm";
export type Sticker = "star" | "clover" | "heart" | "ribbon";

export interface Friend {
  id: string;
  name: string;
  relation: Relation;
  /** 예전에 저장한 인물에는 없다 */
  gender?: Profile["gender"];
  birth: BirthInput;
  /** 마지막으로 명반을 본 시각. 최근 본 순서로 보여 준다 */
  seenAt?: number;
  /** 내가 직접 적은 실제 일. 해석과 섞지 않는다 */
  notes?: { id: string; date: string; text: string }[];
}

export const LIFE_AREAS = ["일·학교", "돈", "사랑", "사람", "배움", "창작", "이동·변화", "몸과 마음"] as const;
export type LifeArea = (typeof LIFE_AREAS)[number];
export interface LifeEvent {
  id: string;
  year: number;
  /** 1~12, 기억나지 않으면 null */
  month: number | null;
  area: LifeArea;
  text: string;
}

/** 저장해 둔 상담 답변 */
export interface SavedAnswer {
  id: string;
  date: string;
  /** 답에 나온 인물의 id */
  people: string[];
  question: string;
  title: string;
  lines: string[];
  basis: string[];
}

export interface AppState {
  v: 1;
  profile: Profile | null;
  /** 궁합을 본 지인 (이 기기에만 저장) */
  friends?: Friend[];
  /** 인생 타임라인에 내가 적은 실제 사건 */
  events?: LifeEvent[];
  saved?: SavedAnswer[];
  settings: { motion: MotionPref; jasi: JasiRule; notify: boolean; notifyTime: string };
  days: Record<string, DayRecord>;
}

const KEY = "gioon:v1";
const initial: AppState = {
  v: 1,
  profile: null,
  settings: { motion: "auto", jasi: "split", notify: false, notifyTime: "08:00" },
  days: {},
};

let state: AppState = initial;
let loaded = false;
const listeners = new Set<() => void>();
/** 마지막 저장이 실패했는지 (저장 공간 부족, 비공개 창 등) */
let failed = false;
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => failed, () => false);

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed?.v === 1) state = { ...initial, ...parsed, settings: { ...initial.settings, ...parsed.settings } };
    }
  } catch {
    // 손상된 저장값은 무시하고 새로 시작
  }
}

export function getState() {
  load();
  return state;
}

export function setState(fn: (s: AppState) => AppState) {
  load();
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    failed = false;
  } catch {
    // 화면은 계속 동작하되, 기록이 남지 않는다는 것을 알린다
    failed = true;
  }
  listeners.forEach((l) => l());
}

export function resetAll() {
  try {
    // 위치와 날씨 캐시까지 이 앱이 남긴 것을 모두 지운다
    for (const s of [localStorage, sessionStorage]) for (const k of Object.keys(s)) if (k.startsWith("gioon:")) s.removeItem(k);
  } catch {}
  state = initial;
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      loaded = false;
      load();
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAppState<T>(sel: (s: AppState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => sel(getState()),
    () => sel(initial),
  );
}

export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
