import React, { useMemo, useState } from "react";
import {
  ArrowDownUp,
  Check,
  ChevronDown,
  ChevronUp,
  Search,
} from "lucide-react";
import {
  ALL_BUCKETS,
  type BaroviaPreset,
  type BucketName,
  formatPct,
  type RankedBaroviaOption,
  type ScoringWeights,
  verdictTone,
} from "../lib/barovia";

type ViewMode = "cards" | "matrix";
type SortColumn =
  | "weightedScore"
  | "storyLeverage"
  | "perilRisk"
  | "resourceCost"
  | "moralFallout"
  | "duskMistTrap";

interface LeadLedgerProps {
  activePreset: BaroviaPreset;
  normalizedWeights: ScoringWeights;
  rankedOptions: RankedBaroviaOption[];
  selectedBucket: "All" | BucketName;
  onSelectBucket: (bucket: "All" | BucketName) => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  chosenIds: string[];
  onToggleChosen: (id: string) => void;
  isLoading: boolean;
  onRunInitialTriage: () => void;
}

const AXIS_ROWS: Array<{
  key: "storyLeverage" | "perilRisk" | "resourceCost" | "moralFallout";
  label: string;
  weightKey: keyof ScoringWeights;
  inverted: boolean;
}> = [
  {
    key: "storyLeverage",
    label: "Story & Relic Leverage",
    weightKey: "storyLeverage",
    inverted: false,
  },
  {
    key: "perilRisk",
    label: "Peril & Mist Risk",
    weightKey: "safetyBonus",
    inverted: true,
  },
  {
    key: "resourceCost",
    label: "Resource Cost",
    weightKey: "resourceEfficiency",
    inverted: true,
  },
  {
    key: "moralFallout",
    label: "Moral & Faction Fallout",
    weightKey: "cleanFallout",
    inverted: true,
  },
];

function gateLabel(prob: number): { word: string; toneClass: string } {
  if (prob >= 0.65) return { word: "Likely", toneClass: "text-rose-300" };
  if (prob >= 0.4) return { word: "Uncertain", toneClass: "text-[#E2B472]" };
  return { word: "Low", toneClass: "text-emerald-300" };
}

function positiveGateLabel(prob: number): { word: string; toneClass: string } {
  if (prob >= 0.65) return { word: "Strong", toneClass: "text-emerald-300" };
  if (prob >= 0.4) return { word: "Moderate", toneClass: "text-[#E2B472]" };
  return { word: "Low", toneClass: "text-[#9AA3B2]" };
}

export function LeadLedger({
  activePreset,
  normalizedWeights,
  rankedOptions,
  selectedBucket,
  onSelectBucket,
  viewMode,
  onChangeViewMode,
  chosenIds,
  onToggleChosen,
  isLoading,
  onRunInitialTriage,
}: LeadLedgerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [sortCol, setSortCol] = useState<SortColumn>("weightedScore");
  const [sortAsc, setSortAsc] = useState(false);

  const topDecision = rankedOptions[0] ?? null;

  const bucketCounts = useMemo(() => {
    const counts: Record<string, number> = { All: rankedOptions.length };
    for (const b of ALL_BUCKETS) counts[b] = 0;
    for (const opt of rankedOptions) {
      counts[opt.bucket] = (counts[opt.bucket] ?? 0) + 1;
    }
    return counts;
  }, [rankedOptions]);

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = rankedOptions.filter((opt) => {
      const matchesBucket =
        selectedBucket === "All" || opt.bucket === selectedBucket;
      if (!matchesBucket) return false;
      if (!q) return true;
      return (
        opt.title.toLowerCase().includes(q) ||
        opt.rawText.toLowerCase().includes(q) ||
        opt.rationale.toLowerCase().includes(q) ||
        opt.bucket.toLowerCase().includes(q)
      );
    });

    if (viewMode === "cards") return list;

    return [...list].sort((a, b) => {
      let aVal = 0;
      let bVal = 0;
      if (sortCol === "weightedScore") {
        aVal = a.weightedScore;
        bVal = b.weightedScore;
      } else if (sortCol === "duskMistTrap") {
        aVal = a.gates.duskMistTrap.probability;
        bVal = b.gates.duskMistTrap.probability;
      } else {
        aVal = a.scores[sortCol];
        bVal = b.scores[sortCol];
      }
      return sortAsc ? aVal - bVal : bVal - aVal;
    });
  }, [rankedOptions, selectedBucket, searchQuery, viewMode, sortCol, sortAsc]);

  function handleSort(col: SortColumn) {
    if (sortCol === col) {
      setSortAsc((prev) => !prev);
    } else {
      setSortCol(col);
      setSortAsc(false);
    }
  }

  return (
    <section className="space-y-8">
      {/* Focal Anchor: Top Recommendation Brief */}
      <div className="border border-white/[0.08] bg-[#13161C] p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#9AA3B2]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[#E6BA7C]">
              Recommended Path
            </span>
            <span aria-hidden="true">·</span>
            <span>{activePreset.name}</span>
            {topDecision && (
              <>
                <span aria-hidden="true">·</span>
                <span>{topDecision.bucket}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-semibold ${verdictTone(topDecision.verdict).text}`}
                >
                  {topDecision.verdict}
                </span>
              </>
            )}
          </div>
          {topDecision && (
            <span className="font-mono text-xs tabular-nums text-[#8A93A3]">
              Bucket confidence {formatPct(topDecision.bucketConfidence)}
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="mt-5 space-y-3 animate-pulse">
            <div className="h-8 w-2/3 bg-white/[0.06]" />
            <div className="h-4 w-full bg-white/[0.05]" />
            <div className="h-4 w-4/5 bg-white/[0.04]" />
            <div className="mt-5 grid grid-cols-2 gap-4 pt-4 border-t border-white/[0.06] sm:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-10 bg-white/[0.05]" />
              ))}
            </div>
          </div>
        ) : topDecision ? (
          <div className="mt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="text-2xl font-semibold tracking-tight text-[#F3F4F6] sm:text-3xl max-w-2xl">
                {topDecision.title}
              </h2>
              <div className="text-right shrink-0">
                <span className="font-mono text-3xl font-semibold tabular-nums text-[#E6BA7C]">
                  {topDecision.weightedScore.toFixed(2)}
                </span>
                <span className="ml-1 font-mono text-xs tabular-nums text-[#8A93A3]">
                  / 10.00
                </span>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#CBD1DC] max-w-3xl">
              {topDecision.rationale}
            </p>

            <p className="mt-3 text-xs leading-relaxed text-[#E2B472]">
              <span className="font-semibold text-[#F0C98D]">Watchout: </span>
              {topDecision.watchout}
            </p>

            {/* Calibrated Yes/No Risk Gates Summary Strip */}
            <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-white/[0.07] pt-4 sm:grid-cols-4">
              <div>
                <span className="block text-[11px] text-[#8A93A3]">
                  Dusk / Mist Trap
                </span>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#EAECEF]">
                    {formatPct(topDecision.gates.duskMistTrap.probability)}
                  </span>
                  <span
                    className={`text-xs ${gateLabel(topDecision.gates.duskMistTrap.probability).toneClass}`}
                  >
                    {gateLabel(topDecision.gates.duskMistTrap.probability).word}
                  </span>
                </div>
              </div>
              <div>
                <span className="block text-[11px] text-[#8A93A3]">
                  Prep Required
                </span>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#EAECEF]">
                    {formatPct(topDecision.gates.needsPrep.probability)}
                  </span>
                  <span
                    className={`text-xs ${gateLabel(topDecision.gates.needsPrep.probability).toneClass}`}
                  >
                    {gateLabel(topDecision.gates.needsPrep.probability).word}
                  </span>
                </div>
              </div>
              <div>
                <span className="block text-[11px] text-[#8A93A3]">
                  Faction Blowback
                </span>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#EAECEF]">
                    {formatPct(topDecision.gates.factionBlowback.probability)}
                  </span>
                  <span
                    className={`text-xs ${gateLabel(topDecision.gates.factionBlowback.probability).toneClass}`}
                  >
                    {gateLabel(topDecision.gates.factionBlowback.probability).word}
                  </span>
                </div>
              </div>
              <div>
                <span className="block text-[11px] text-[#8A93A3]">
                  Tarokka Aligned
                </span>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#EAECEF]">
                    {formatPct(topDecision.gates.tarokkaAligned.probability)}
                  </span>
                  <span
                    className={`text-xs ${positiveGateLabel(topDecision.gates.tarokkaAligned.probability).toneClass}`}
                  >
                    {
                      positiveGateLabel(
                        topDecision.gates.tarokkaAligned.probability
                      ).word
                    }
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <h2 className="text-2xl font-semibold text-[#F3F4F6]">
                No leads evaluated yet
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#9AA3B2]">
                Run calibrated triage on your current Barovia leads to sort each
                option into campaign buckets, score all four risk and leverage
                axes, and surface hidden Mist or faction catches.
              </p>
            </div>
            <button
              type="button"
              onClick={onRunInitialTriage}
              className="min-h-[42px] bg-[#D4A15E] px-5 py-2.5 text-sm font-semibold text-[#0D0F13] transition-colors hover:bg-[#E2B472] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EAECEF]"
            >
              Evaluate Sample Leads
            </button>
          </div>
        )}
      </div>

      {/* Workspace Toolbar: Bucket Tabs + Search + View Switcher */}
      {rankedOptions.length > 0 && (
        <div id="score-matrix" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Interactive Bucket Filter Controls */}
            <div
              className="flex flex-wrap items-center gap-1 border border-white/[0.08] bg-[#13161C] p-1"
              role="tablist"
              aria-label="Filter by bucket"
            >
              {(["All", ...ALL_BUCKETS] as const).map((bucket) => {
                const isSelected = selectedBucket === bucket;
                const count = bucketCounts[bucket] ?? 0;
                return (
                  <button
                    key={bucket}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => onSelectBucket(bucket)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A15E] ${
                      isSelected
                        ? "bg-[#202631] text-[#E6BA7C]"
                        : "text-[#9AA3B2] hover:text-[#EAECEF]"
                    }`}
                  >
                    {bucket}{" "}
                    <span className="ml-1 font-mono tabular-nums opacity-75">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* View Switcher */}
            <div
              className="flex items-center gap-1 border border-white/[0.08] bg-[#13161C] p-1 shrink-0"
              role="group"
              aria-label="Ledger view mode"
            >
              <button
                type="button"
                onClick={() => onChangeViewMode("cards")}
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === "cards"
                    ? "bg-[#202631] text-[#F3F4F6]"
                    : "text-[#9AA3B2] hover:text-[#EAECEF]"
                }`}
              >
                Ledger Cards
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode("matrix")}
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === "matrix"
                    ? "bg-[#202631] text-[#F3F4F6]"
                    : "text-[#9AA3B2] hover:text-[#EAECEF]"
                }`}
              >
                Score Matrix
              </button>
            </div>
          </div>

          {/* Search Filter Bar */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D8696]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter evaluated leads by keyword, NPC, location, or bucket..."
              aria-label="Filter evaluated leads"
              className="w-full border border-white/[0.08] bg-[#13161C] py-2 pl-9 pr-3 text-sm text-[#EAECEF] placeholder-[#6F7889] focus:border-[#D4A15E] focus:outline-none"
            />
          </div>

          {/* Filtered Empty State */}
          {filteredOptions.length === 0 ? (
            <div className="border border-white/[0.08] bg-[#13161C] p-6 text-sm text-[#9AA3B2]">
              No leads match the current bucket or search filter.{" "}
              <button
                type="button"
                onClick={() => {
                  onSelectBucket("All");
                  setSearchQuery("");
                }}
                className="font-medium text-[#E6BA7C] underline underline-offset-4 hover:text-[#F3D19C]"
              >
                Clear filters
              </button>
            </div>
          ) : viewMode === "matrix" ? (
            /* High-Density Sortable Score Matrix Table */
            <div className="overflow-x-auto border border-white/[0.08] bg-[#13161C]">
              <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[#8A93A3]">
                    <th className="py-3 pl-4 pr-3 font-medium">Lead &amp; Bucket</th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("weightedScore")}
                        className="inline-flex items-center gap-1 hover:text-[#EAECEF] whitespace-nowrap"
                      >
                        <span>Priority</span>
                        <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("storyLeverage")}
                        className="inline-flex items-center gap-1 hover:text-[#EAECEF] whitespace-nowrap"
                      >
                        <span>Story</span>
                        <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("perilRisk")}
                        className="inline-flex items-center gap-1 hover:text-[#EAECEF] whitespace-nowrap"
                      >
                        <span>Peril</span>
                        <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("resourceCost")}
                        className="inline-flex items-center gap-1 hover:text-[#EAECEF] whitespace-nowrap"
                      >
                        <span>Cost</span>
                        <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("moralFallout")}
                        className="inline-flex items-center gap-1 hover:text-[#EAECEF] whitespace-nowrap"
                      >
                        <span>Fallout</span>
                        <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("duskMistTrap")}
                        className="inline-flex items-center gap-1 hover:text-[#EAECEF] whitespace-nowrap"
                      >
                        <span>Dusk Trap</span>
                        <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-3 pl-3 pr-4 text-right font-medium">
                      Verdict
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredOptions.map((item, idx) => {
                    const tone = verdictTone(item.verdict);
                    const isChosen = chosenIds.includes(item.id);
                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors hover:bg-white/[0.025] ${
                          isChosen ? "bg-[#D4A15E]/[0.06]" : ""
                        }`}
                      >
                        <td className="py-3.5 pl-4 pr-3">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono tabular-nums text-[#7D8696]">
                              #{idx + 1}
                            </span>
                            <span className="font-medium text-[#EAECEF]">
                              {item.title}
                            </span>
                            {isChosen && (
                              <span className="text-[11px] font-medium text-[#E6BA7C]">
                                · Chosen
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#8A93A3]">
                            {item.bucket} · {formatPct(item.bucketConfidence)}{" "}
                            confidence
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-[#E6BA7C]">
                          {item.weightedScore.toFixed(2)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#DCE1EA]">
                          {item.scores.storyLeverage.toFixed(1)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#DCE1EA]">
                          {item.scores.perilRisk.toFixed(1)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#DCE1EA]">
                          {item.scores.resourceCost.toFixed(1)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#DCE1EA]">
                          {item.scores.moralFallout.toFixed(1)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#C2C8D4]">
                          {formatPct(item.gates.duskMistTrap.probability)}
                        </td>
                        <td
                          className={`py-3.5 pl-3 pr-4 text-right font-semibold whitespace-nowrap ${tone.text}`}
                        >
                          {item.verdict}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* Editorial Ranked Ledger List (Single Elevation, Hairline Dividers) */
            <div className="border border-white/[0.08] bg-[#13161C] divide-y divide-white/[0.07]">
              {filteredOptions.map((item, idx) => {
                const tone = verdictTone(item.verdict);
                const isExpanded = expandedId === item.id;
                const isChosen = chosenIds.includes(item.id);

                return (
                  <article
                    key={item.id}
                    className={`p-5 sm:p-6 transition-colors ${
                      isChosen ? "bg-[#D4A15E]/[0.05]" : ""
                    }`}
                  >
                    {/* Clean unboxed metadata header line */}
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA3B2]">
                          <span className="font-mono tabular-nums text-[#C2C8D4]">
                            #{idx + 1}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.bucket}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${tone.text}`}>
                            {item.verdict}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[#8A93A3]">
                            {formatPct(item.bucketConfidence)} confidence
                          </span>
                          {isChosen && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-[#E6BA7C]">
                                Chosen Path
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="mt-2 font-display text-2xl font-semibold text-[#F3F4F6]">
                          {item.title}
                        </h3>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono text-2xl font-semibold tabular-nums text-[#E6BA7C]">
                          {item.weightedScore.toFixed(2)}
                        </div>
                        <div className="text-[11px] text-[#8A93A3]">
                          Priority score
                        </div>
                      </div>
                    </div>

                    {/* 4-Axis Rubric Breakdown */}
                    <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-white/[0.06] py-4 sm:grid-cols-4">
                      {AXIS_ROWS.map((axis) => {
                        const rawVal = item.scores[axis.key];
                        const effectiveVal = axis.inverted
                          ? 11 - rawVal
                          : rawVal;
                        const contrib =
                          normalizedWeights[axis.weightKey] * effectiveVal;
                        const fillPct = Math.round((rawVal / 10) * 100);

                        return (
                          <div key={axis.key}>
                            <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#8A93A3]">
                              <span className="truncate">{axis.label}</span>
                              <span className="font-mono text-xs font-medium tabular-nums text-[#EAECEF]">
                                {rawVal.toFixed(1)}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1 w-full bg-white/[0.08]">
                              <div
                                className={`h-full ${
                                  axis.inverted && rawVal >= 7
                                    ? "bg-rose-400/80"
                                    : !axis.inverted && rawVal >= 7
                                      ? "bg-emerald-400/80"
                                      : "bg-[#D4A15E]/80"
                                }`}
                                style={{ width: `${fillPct}%` }}
                              />
                            </div>
                            <div className="mt-1 font-mono text-[10px] tabular-nums text-[#727B8C]">
                              +{contrib.toFixed(2)} pts
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Rationale & Hidden Catch */}
                    <p className="mt-4 text-sm leading-relaxed text-[#CBD1DC]">
                      {item.rationale}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#E2B472]">
                      <span className="font-semibold text-[#F0C98D]">
                        Catch:{" "}
                      </span>
                      {item.watchout}
                    </p>

                    {/* Calibrated Risk Gates & Actions Row */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 pt-2 text-xs">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[#9AA3B2]">
                        <span>
                          Dusk trap{" "}
                          <strong className="font-mono tabular-nums text-[#DCE1EA]">
                            {formatPct(item.gates.duskMistTrap.probability)}
                          </strong>
                        </span>
                        <span>
                          Prep needed{" "}
                          <strong className="font-mono tabular-nums text-[#DCE1EA]">
                            {formatPct(item.gates.needsPrep.probability)}
                          </strong>
                        </span>
                        <span>
                          Faction blowback{" "}
                          <strong className="font-mono tabular-nums text-[#DCE1EA]">
                            {formatPct(item.gates.factionBlowback.probability)}
                          </strong>
                        </span>
                        <span>
                          Tarokka link{" "}
                          <strong className="font-mono tabular-nums text-[#DCE1EA]">
                            {formatPct(item.gates.tarokkaAligned.probability)}
                          </strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : item.id)
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#9AA3B2] transition-colors hover:text-[#EAECEF] whitespace-nowrap"
                        >
                          <span>Calibration</span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleChosen(item.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap border ${
                            isChosen
                              ? "border-[#D4A15E]/60 bg-[#D4A15E]/15 text-[#E6BA7C]"
                              : "border-white/[0.1] bg-[#0D0F13] text-[#C2C8D4] hover:border-white/[0.2] hover:text-[#F3F4F6]"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isChosen ? "Chosen" : "Mark Chosen"}</span>
                        </button>
                      </div>
                    </div>

                    {/* Expandable Calibrated Distribution & Original Note */}
                    {isExpanded && (
                      <div className="mt-4 border-t border-white/[0.06] pt-4 text-xs">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div>
                            <p className="font-medium text-[#DCE1EA]">
                              Calibrated Bucket Distribution
                            </p>
                            <div className="mt-2.5 space-y-2">
                              {ALL_BUCKETS.map((bName) => {
                                const p = item.bucketProbabilities[bName] ?? 0;
                                return (
                                  <div
                                    key={bName}
                                    className="flex items-center gap-3"
                                  >
                                    <span className="w-32 shrink-0 text-[#9AA3B2]">
                                      {bName}
                                    </span>
                                    <div className="h-1 flex-1 bg-white/[0.07]">
                                      <div
                                        className="h-full bg-[#D4A15E]"
                                        style={{
                                          width: `${Math.round(p * 100)}%`,
                                        }}
                                      />
                                    </div>
                                    <span className="w-10 text-right font-mono tabular-nums text-[#DCE1EA]">
                                      {formatPct(p)}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <p className="font-medium text-[#DCE1EA]">
                              Original Campaign Entry
                            </p>
                            <p className="mt-2 leading-relaxed text-[#9AA3B2]">
                              {item.rawText}
                            </p>
                            <p className="mt-3 font-medium text-[#DCE1EA]">
                              Rubric Confidence
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono tabular-nums text-[#9AA3B2]">
                              <span>
                                Story {formatPct(item.scoreConfidences.storyLeverage)}
                              </span>
                              <span>
                                Peril {formatPct(item.scoreConfidences.perilRisk)}
                              </span>
                              <span>
                                Cost {formatPct(item.scoreConfidences.resourceCost)}
                              </span>
                              <span>
                                Moral {formatPct(item.scoreConfidences.moralFallout)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
