import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 20, strokeWidth: number | string = 1.8): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
});

/** 하단 메뉴 다섯: 24칸 안에서 그림 영역을 모두 17칸으로, 선은 1.6으로 맞춘다 */
export const IconToday = ({ size, strokeWidth, ...p }: P) => (
  <svg {...base(size, strokeWidth)} {...p}>
    <circle cx="12" cy="12" r="4.2" />
    <path d="M12 3.5v1.7M12 18.8v1.7M3.5 12h1.7M18.8 12h1.7M6 6l1.2 1.2M16.8 16.8L18 18M6 18l1.2-1.2M16.8 7.2L18 6" />
  </svg>
);
export const IconChart = ({ size, strokeWidth, ...p }: P) => (
  <svg {...base(size, strokeWidth)} {...p}>
    <rect x="3.7" y="3.7" width="16.6" height="16.6" rx="3.4" />
    <rect x="8.7" y="8.7" width="6.6" height="6.6" rx="1" />
    <path d="M12 3.7v5M12 15.3v5M3.7 12h5M15.3 12h5" />
  </svg>
);
export const IconTies = ({ size, strokeWidth, ...p }: P) => (
  <svg {...base(size, strokeWidth)} {...p}>
    <circle cx="8.9" cy="12" r="5.4" />
    <circle cx="15.1" cy="12" r="5.4" />
  </svg>
);
export const IconFlow = ({ size, strokeWidth, ...p }: P) => (
  <svg {...base(size, strokeWidth)} {...p}>
    <path d="M3.5 7.4c2.8-2.6 5.7-2.6 8.5 0s5.7 2.6 8.5 0M3.5 12.4c2.8-2.6 5.7-2.6 8.5 0s5.7 2.6 8.5 0M3.5 17.4c2.8-2.6 5.7-2.6 8.5 0s5.7 2.6 8.5 0" />
  </svg>
);
export const IconMe = ({ size, strokeWidth, ...p }: P) => (
  <svg {...base(size, strokeWidth)} {...p}>
    <circle cx="12" cy="8" r="4.2" />
    <path d="M4.2 20.2c.7-4 3.8-6 7.8-6s7.1 2 7.8 6" />
  </svg>
);
export const IconChevron = ({ size, dir = "right", ...p }: P & { dir?: "left" | "right" | "down" | "up" }) => {
  const r = { right: 0, down: 90, left: 180, up: 270 }[dir];
  return (
    <svg {...base(size)} {...p} style={{ transform: `rotate(${r}deg)`, ...p.style }}>
      <path d="M9.5 6l6 6-6 6" />
    </svg>
  );
};
export const IconClose = ({ size, strokeWidth, ...p }: P) => (
  <svg {...base(size, strokeWidth)} {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
export const IconInfo = ({ size, strokeWidth, ...p }: P) => (
  <svg {...base(size, strokeWidth)} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5" />
    <circle cx="12" cy="8" r="0.6" fill="currentColor" />
  </svg>
);
export const IconCompass = ({ size, deg, ...p }: P & { deg: number | null }) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="12" r="9" />
    {deg === null ? (
      <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
    ) : (
      <g transform={`rotate(${deg} 12 12)`}>
        <path d="M12 4.5l2.2 7.5h-4.4z" fill="currentColor" stroke="none" />
        <path d="M12 19.5l-2.2-7.5h4.4z" />
      </g>
    )}
  </svg>
);
