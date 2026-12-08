import React from "react";
import type { ZoomLevelMeta } from "../lib/barovia";

interface ZoomSectionHeaderProps {
  meta: ZoomLevelMeta;
}

export function ZoomSectionHeader({ meta }: ZoomSectionHeaderProps) {
  return (
    <div className="border-b border-[#DDD3C2] pb-4">
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span
          className="inline-block h-[2px] w-7 shrink-0"
          style={{ backgroundColor: meta.accentHex }}
          aria-hidden="true"
        />
        <span className={`font-semibold ${meta.accentText}`}>
          {meta.scaleTag}
        </span>
      </div>
      <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#221A14]">
        <span className="mr-2 font-mono text-lg font-medium tabular-nums text-[#786959]">
          {meta.step}.
        </span>
        {meta.title}
      </h2>
      <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#5A4C3E]">
        {meta.summary}
      </p>
    </div>
  );
}
