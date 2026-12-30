"use client";
import { useId, useState } from "react";
import { haptic } from "@/lib/hooks";

/** 제목과 한 줄 요약만 보이다가, 누르면 자리에서 펼쳐진다 */
export function Disclosure({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="disc">
      <h3>
        <button aria-expanded={open} aria-controls={id} onClick={() => { haptic(6); setOpen(!open); }}>
          <b>{title}</b>
          {sub && <span>{sub}</span>}
          <i aria-hidden data-on={open} />
        </button>
      </h3>
      <div id={id} className="fold" data-open={open}>
        <div>
          <div className="disc-body">{children}</div>
        </div>
      </div>
    </div>
  );
}
