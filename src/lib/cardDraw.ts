import { cardColor, type Card } from "./cards";
import type { Element } from "./saju/constants";

export type Ratio = "4:5" | "9:16";
export const SIZE: Record<Ratio, [number, number]> = { "4:5": [1080, 1350], "9:16": [1080, 1920] };
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif';
const HAN = '"Songti SC", "AppleMyungjo", "Noto Serif KR", "Nanum Myeongjo", serif';
const INK = "#111216";

const font = (px: number, w = 700) => `${w} ${px}px ${FONT}`;

/** 낱말 단위로 줄을 나누고, 마지막 줄에 한 낱말만 남지 않게 폭을 줄여 고른다 */
function wrap(x: CanvasRenderingContext2D, text: string, width: number) {
  const fill = (w: number) => {
    const out: string[] = [];
    let line = "";
    for (const word of text.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && x.measureText(next).width > w) {
        out.push(line);
        line = word;
      } else line = next;
    }
    return [...out, line];
  };
  const base = fill(width);
  let best = base;
  for (let w = width; w > width * 0.6; w -= 12) {
    const t = fill(w);
    if (t.length > base.length) break;
    best = t;
  }
  return best;
}
function block(x: CanvasRenderingContext2D, text: string, left: number, top: number, width: number, px: number, weight: number, lh: number) {
  x.font = font(px, weight);
  const lines = wrap(x, text, width);
  lines.forEach((l, i) => x.fillText(l, left, top + px + i * px * lh));
  return top + lines.length * px * lh;
}

export interface DrawOpts {
  ratio: Ratio;
  /** 기본은 null. 사용자가 켰을 때만 들어온다 */
  name: string | null;
  spirit: CanvasImageSource | null;
  shapes: Record<Element, string>;
  index: number;
  total: number;
}

export function drawCard(cv: HTMLCanvasElement, card: Card, o: DrawOpts) {
  const [W, H] = SIZE[o.ratio];
  cv.width = W;
  cv.height = H;
  const x = cv.getContext("2d")!;
  const col = cardColor(card.element);
  const L = 84;
  // 스토리와 릴스는 위아래에 앱 버튼이 겹치므로 글을 안쪽에만 둔다
  const top = o.ratio === "9:16" ? 270 : 84;
  const bottom = o.ratio === "9:16" ? H - 360 : H - 84;
  const shape = (cx: number, cy: number, size: number, e = card.element, fill = cardColor(e).color, alpha = 1) => {
    x.save();
    x.translate(cx - size / 2, cy - size / 2);
    x.scale(size / 200, size / 200);
    x.globalAlpha = alpha;
    x.fillStyle = fill;
    x.fill(new Path2D(o.shapes[e]));
    x.restore();
  };
  const spirit = (cx: number, base: number, h: number) => {
    if (!o.spirit) return;
    const s = o.spirit as HTMLImageElement;
    const w = (h * s.width) / s.height;
    x.drawImage(s, cx - w / 2, base - h, w, h);
  };

  x.fillStyle = card.art.kind === "crop" ? col.soft : "#ffffff";
  x.fillRect(0, 0, W, H);

  // 그림
  const mid = bottom - (bottom - top) * 0.27;
  if (card.art.kind === "spirit") {
    shape(W / 2, bottom - 250, 860, card.element, col.color, 0.42);
    spirit(W / 2, bottom + 30, 700);
  } else if (card.art.kind === "crop") {
    shape(W * 0.8, bottom - 120, 1100, card.element, col.color, 0.55);
    spirit(W * 0.7, bottom + 190, 1000);
  } else if (card.art.kind === "glyph") {
    shape(W * 0.68, mid, 760, card.element, col.soft);
    x.fillStyle = col.color;
    x.font = `700 560px ${HAN}`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(card.art.glyph, W * 0.68, mid);
    x.textBaseline = "alphabetic";
    x.textAlign = "left";
    spirit(200, bottom - 30, 330);
  }

  // 글
  x.fillStyle = col.ink;
  let y = block(x, card.title, L, top, W - L * 2, 38, 800, 1.3) + 22;
  x.fillStyle = INK;
  y = block(x, card.head, L, y, W - L * 2, card.head.length > 24 ? 72 : 88, 800, 1.2) + 34;
  for (const l of card.lines) y = block(x, l, L, y, W - L * 2, 40, 600, 1.42) + 14;

  if (card.art.kind === "rows") {
    const rows = card.art.rows;
    const from = Math.max(y + 60, bottom - 90 - rows.length * (rows.length > 3 ? 118 : 190));
    const step = (bottom - 90 - from) / rows.length;
    x.fillStyle = "#e6e8ee";
    x.fillRect(L + 15, from + step / 2, 6, step * (rows.length - 1));
    rows.forEach((r, i) => {
      const cy = from + step * (i + 0.5);
      if (r.on) shape(L + 18, cy, 92);
      else {
        x.fillStyle = INK;
        x.beginPath();
        x.arc(L + 18, cy, 14, 0, Math.PI * 2);
        x.fill();
      }
      x.fillStyle = r.on ? col.ink : "#6b6f7b";
      x.font = font(34, 800);
      x.fillText(r.label, L + 100, cy - 12);
      x.fillStyle = INK;
      x.font = font(44, 800);
      x.fillText(r.text, L + 100, cy + 42);
    });
  }
  if (card.art.kind === "months") {
    const ms = card.art.months;
    const cw = (W - L * 2) / 6;
    const gy = bottom - 90 - 2 * 200;
    x.fillStyle = "#6b6f7b";
    x.font = font(32, 700);
    x.fillText("달마다의 업무 흐름", L, gy - 30);
    ms.forEach((u, i) => {
      const cx = L + cw * (i % 6) + cw / 2;
      const cy = gy + 70 + Math.floor(i / 6) * 200;
      const fill = { push: col.color, both: col.color, care: INK, calm: "#e6e8ee" }[u.tone];
      shape(cx, cy, 124, card.element, fill, u.tone === "both" ? 0.45 : 1);
      x.fillStyle = "#3a3d47";
      x.font = font(28, 700);
      x.textAlign = "center";
      x.fillText(u.label.replace("이듬해 ", ""), cx, cy + 98);
      x.textAlign = "left";
    });
    x.fillStyle = "#6b6f7b";
    x.font = font(28, 600);
    x.fillText("색 힘이 실림 · 옅은 색 엇갈림 · 검정 살필 때 · 회색 잔잔함", L, bottom - 46);
  }

  // 바닥글
  x.fillStyle = INK;
  x.font = font(30, 800);
  x.fillText(o.name ? `${o.name} · GIOON` : "GIOON", L, bottom + (o.ratio === "4:5" ? 34 : 60));
  x.font = font(26, 600);
  x.fillStyle = "#6b6f7b";
  x.textAlign = "right";
  x.fillText(`전통 명리학의 상징적 해석 · ${o.index + 1}/${o.total}`, W - L, bottom + (o.ratio === "4:5" ? 34 : 60));
  x.textAlign = "left";
}
export const loadCardFonts = (text: string) => Promise.all([600, 700, 800].map((w) => document.fonts.load(font(40, w), text)));
