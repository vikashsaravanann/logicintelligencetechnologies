"use client";

import { useEffect, useRef, useState } from "react";

export type LiquidGlassBarItem<T extends string = string> = {
  id: T;
  label: string;
};

/**
 * Floating translucent Liquid Glass Bar with specular highlight and sliding spring pill,
 * adapted from Vikash-Portfolio-main's `MAKERS.glass` onto a crisp Light Liquid Glass surface.
 */
export function LiquidGlassBar<T extends string>({
  items,
  activeId,
  onSelect,
  className = "",
}: {
  items: ReadonlyArray<LiquidGlassBarItem<T>>;
  activeId: T;
  onSelect: (id: T) => void;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number }>({ left: 5, width: 0 });

  useEffect(() => {
    const activeBtn = btnRefs.current[activeId];
    const container = containerRef.current;
    if (!activeBtn || !container) return;
    setPillStyle({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
    });
  }, [activeId, items]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={`lit-glass-bar select-none ${className}`}
    >
      {pillStyle.width > 0 ? (
        <span
          aria-hidden="true"
          className="lit-glass-pill"
          style={{
            width: `${pillStyle.width}px`,
            transform: `translateX(${pillStyle.left - 5}px)`,
          }}
        />
      ) : null}
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              btnRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(item.id)}
            className={`relative z-10 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              isActive
                ? "text-[var(--lit-navy,#0B2545)]"
                : "text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-ink,#121826)]"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
