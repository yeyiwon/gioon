"use client";
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react";
import { ELEMENT_INFO, type Element } from "@/lib/saju/constants";
import { detectTier, useChart, useFortune, useMotionLevel, useToday, type GpuTier } from "@/lib/hooks";
import { useAppState, useSaveFailed } from "@/lib/store";
import { IconChart, IconFlow, IconMe, IconTies, IconToday } from "./icons";
import Onboarding from "./Onboarding";
import Today from "./screens/Today";
import MyChart from "./screens/MyChart";
import Ties from "./screens/Ties";
import FlowScreen from "./screens/Calendar";
import Me from "./screens/Me";
import Shelf from "./screens/Shelf";
import Settings from "./screens/Settings";
import type { Quality } from "@/three/common";
import { EnvCtx, type Screen } from "./env";


const SCREENS: Screen[] = ["today", "chart", "ties", "flow", "me", "shelf", "settings"];

function readHash(): Screen {
  const h = window.location.hash.slice(1).replace("calendar", "flow") as Screen; // 예전 주소도 그대로 열린다
  return SCREENS.includes(h) ? h : "today";
}
const subHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

const NAV: { id: Screen; label: string; Icon: typeof IconToday }[] = [
  { id: "today", label: "오늘", Icon: IconToday },
  { id: "chart", label: "명반", Icon: IconChart },
  { id: "ties", label: "인연", Icon: IconTies },
  { id: "flow", label: "흐름", Icon: IconFlow },
  { id: "me", label: "나", Icon: IconMe },
];

function Nav({ screen, go }: { screen: Screen; go: (s: Screen) => void }) {
  const at = NAV.findIndex((n) => n.id === screen);
  const cur = at < 0 ? NAV.length - 1 : at;
  return (
    <nav className="nav" aria-label="주요 화면">
      {NAV.map(({ id, label, Icon }, i) => (
        <button key={id} className="nav-item" aria-current={i === cur ? "page" : undefined} onClick={() => go(id)} data-nav={id}>
          <Icon size={24} strokeWidth={1.6} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

function useElementTheme(e: Element | null) {
  useEffect(() => {
    if (!e) return;
    const s = document.documentElement.style;
    const info = ELEMENT_INFO[e];
    s.setProperty("--el", info.color);
    s.setProperty("--el-ink", info.ink);
    s.setProperty("--el-soft", info.soft);
    s.setProperty("--el-on", info.on);
  }, [e]);
}

export default function GioonApp() {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const profile = useAppState((s) => s.profile);
  const screen = useSyncExternalStore(subHash, readHash, () => "today" as Screen);
  const motionLevel = useMotionLevel();
  const [tier] = useState<GpuTier>(() => (typeof window === "undefined" ? "high" : detectTier()));
  const saveFailed = useSaveFailed();
  const today = useToday();
  const fortune = useFortune(today);
  const chart = useChart();
  useElementTheme(fortune?.need ?? null);

  const [tab, setTab] = useState<string>();
  /** 메뉴에서 오른쪽으로 가면 1, 왼쪽이면 -1. 새 화면이 그 방향에서 들어온다 */
  const [dir, setDir] = useState(0);
  const go = (s: Screen, t?: string) => {
    setTab(t);
    if (s === screen) {
      window.scrollTo({ top: 0, behavior: motionLevel === "full" ? "smooth" : "auto" });
      return;
    }
    setDir(Math.sign(SCREENS.indexOf(s) - SCREENS.indexOf(screen)));
    window.location.hash = s === "today" ? "" : s;
    if (s === "today") history.replaceState(null, "", window.location.pathname);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    window.scrollTo(0, 0);
  };

  const quality: Quality | null = useMemo(
    () => (tier === "none" || motionLevel === "static" ? null : { tier, motion: motionLevel === "full" ? "full" : "reduced" }),
    [tier, motionLevel],
  );

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  if (!mounted) return <div id="app" />;

  let body: ReactNode;
  if (!profile) body = <Onboarding />;
  else
    body = (
      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.main
          key={screen}
          custom={dir}
          variants={{
            in: (d: number) => ({ opacity: 0, x: d * 22 }),
            on: { opacity: 1, x: 0 },
            out: (d: number) => ({ opacity: 0, x: d * -10, transition: { duration: 0.09 } }),
          }}
          initial="in"
          animate="on"
          exit="out"
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          {!chart && screen !== "settings" && screen !== "me" && (
            <div className="screen">
              <h1 className="h-lg">생년월일을 다시 확인해 주세요</h1>
              <p className="secondary">저장된 날짜가 한국 음력표에 없어요. 윤달 여부를 확인하고 설정에서 고쳐 주세요.</p>
              <button className="btn btn-primary" onClick={() => go("settings")}>
                설정으로 가기
              </button>
            </div>
          )}
          {screen === "today" && <Today key={today} date={today} />}
          {screen === "chart" && <MyChart initial={tab} />}
          {screen === "ties" && <Ties initial={tab} />}
          {screen === "flow" && <FlowScreen today={today} initial={tab} />}
          {screen === "me" && <Me />}
          {screen === "shelf" && <Shelf />}
          {screen === "settings" && <Settings initial={tab} />}
        </motion.main>
      </AnimatePresence>
    );

  return (
    <MotionConfig reducedMotion={motionLevel === "full" ? "never" : "always"}>
      <EnvCtx.Provider value={{ quality, go, screen }}>
        <LayoutGroup>
          <div id="app">
            {saveFailed && (
              <p className="save-failed" role="alert">
                이 브라우저에 저장하지 못했어요. 지금 적는 내용은 창을 닫으면 사라져요.
              </p>
            )}
            {body}
            {profile && <Nav screen={screen} go={go} />}
          </div>
        </LayoutGroup>
      </EnvCtx.Provider>
    </MotionConfig>
  );
}
