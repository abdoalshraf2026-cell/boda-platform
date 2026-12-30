"use client";

import { useEffect, useState } from "react";

const SPOTS = [
  "start-3 top-3",
  "end-3 top-3",
  "end-3 bottom-16",
  "start-3 bottom-16",
  "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
];

/**
 * The student's own name and email, drifting to a new corner every few seconds
 * so a crop of one spot does not take the mark out of the frame.
 */
export function Watermark({ name, email }: { name: string; email: string }) {
  const [spot, setSpot] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSpot((value) => (value + 1) % SPOTS.length), 11000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none overflow-hidden" aria-hidden="true">
      <span
        dir="ltr"
        className={`absolute max-w-[72%] truncate rounded bg-black/25 px-2 py-0.5 text-[10px] font-medium tracking-wide text-white/45 transition-all duration-1000 ease-out md:text-[11px] ${SPOTS[spot]}`}
        style={{ textShadow: "0 1px 3px rgba(0,0,0,0.9)" }}
      >
        {name} · {email}
      </span>
    </div>
  );
}
