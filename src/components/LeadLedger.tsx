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
  bucketGlassTone,
  type BucketName,
  formatPct,
  type RankedBaroviaOption,
  type ScoringWeights,
  verdictTone,
} from "../lib/barovia";
import { LancetArchMark } from "./CathedralTracery";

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
  if (prob >= 0.65) return { word: "Likely", toneClass: "text-[#8C1D2F]" };
  if (prob >= 0.4) return { word: "Uncertain", toneClass: "text-[#8F5312]" };
  return { word: "Low", toneClass: "text-[#1E634D]" };
}

function positiveGateLabel(prob: number): { word: string; toneClass: string } {
  if (prob >= 0.65) return { word: "Strong", toneClass: "text-[#1E634D]" };
  if (prob >= 0.4) return { word: "Moderate", toneClass: "text-[#8F5312]" };
  return { word: "Low", toneClass: "text-[#786959]" };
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
      {/* Focal Anchor: Top Recommendation Brief with Stained-Glass Clerestory Hairline */}
      <div className="border border-[#DDD3C2] bg-[#FFFDF9] overflow-hidden">
        <div className="stained-glass-hairline w-full" aria-hidden="true" />
        <div className="p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B5B4B]">
            <div className="flex flex-wrap items-center gap-2">
              <LancetArchMark className="h-4 w-3.5 text-[#8C5319]" />
              <span className="font-semibold text-[#8C5319]">
                Recommended Path
              </span>
              <span aria-hidden="true">·</span>
              <span>{activePreset.name}</span>
              {topDecision && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-medium ${bucketGlassTone(topDecision.bucket).text}`}
                  >
                    {topDecision.bucket}
                  </span>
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
              <span className="font-mono text-xs tabular-nums text-[#786959]">
                Bucket confidence {formatPct(topDecision.bucketConfidence)}
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="mt-5 space-y-3 animate-pulse">
              <div className="h-8 w-2/3 bg-[#EFE9DD]" />
              <div className="h-4 w-full bg-[#F5F0E6]" />
              <div className="h-4 w-4/5 bg-[#F5F0E6]" />
              <div className="mt-5 grid grid-cols-2 gap-4 pt-4 border-t border-[#EAE2D4] sm:grid-cols-5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-10 bg-[#F5F0E6]" />
                ))}
              </div>
            </div>
          ) : topDecision ? (
            <div className="mt-4">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <h2 className="text-2xl font-semibold tracking-tight text-[#221A14] sm:text-3xl max-w-2xl">
                  {topDecision.title}
                </h2>
                <div className="text-right shrink-0">
                  <span className="font-mono text-3xl font-semibold tabular-nums text-[#8C5319]">
                    {topDecision.weightedScore.toFixed(2)}
                  </span>
                  <span className="ml-1 font-mono text-xs tabular-nums text-[#786959]">
                    / 10.00
                  </span>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#463A2E] max-w-3xl">
                {topDecision.rationale}
              </p>

              <p className="mt-3 text-xs leading-relaxed text-[#7A440E]">
                <span className="font-semibold text-[#5C3108]">Watchout: </span>
                {topDecision.watchout}
              </p>

              {/* Calibrated Yes/No Risk Gates Summary Strip */}
              <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[#EAE2D4] pt-4 sm:grid-cols-5">
                <div>
                  <span className="block text-[11px] text-[#786959]">
                    Dusk / Mist Trap
                  </span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#221A14]">
                      {formatPct(topDecision.gates.duskMistTrap.probability)}
                    </span>
                    <span
                      className={`text-xs font-medium ${gateLabel(topDecision.gates.duskMistTrap.probability).toneClass}`}
                    >
                      {gateLabel(topDecision.gates.duskMistTrap.probability).word}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="block text-[11px] text-[#786959]">
                    Prep Required
                  </span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#221A14]">
                      {formatPct(topDecision.gates.needsPrep.probability)}
                    </span>
                    <span
                      className={`text-xs font-medium ${gateLabel(topDecision.gates.needsPrep.probability).toneClass}`}
                    >
                      {gateLabel(topDecision.gates.needsPrep.probability).word}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="block text-[11px] text-[#786959]">
                    Faction Blowback
                  </span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#221A14]">
                      {formatPct(topDecision.gates.factionBlowback.probability)}
                    </span>
                    <span
                      className={`text-xs font-medium ${gateLabel(topDecision.gates.factionBlowback.probability).toneClass}`}
                    >
                      {
                        gateLabel(topDecision.gates.factionBlowback.probability)
                          .word
                      }
                    </span>
                  </div>
                </div>
                <div>
                  <span className="block text-[11px] text-[#786959]">
                    Tarokka Aligned
                  </span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#221A14]">
                      {formatPct(topDecision.gates.tarokkaAligned.probability)}
                    </span>
                    <span
                      className={`text-xs font-medium ${positiveGateLabel(topDecision.gates.tarokkaAligned.probability).toneClass}`}
                    >
                      {
                        positiveGateLabel(
                          topDecision.gates.tarokkaAligned.probability
                        ).word
                      }
                    </span>
                  </div>
                </div>
                <div>
                  <span className="block text-[11px] text-[#786959]">
                    Time Paradox
                  </span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#221A14]">
                      {topDecision.gates.temporalParadox
                        ? formatPct(
                            topDecision.gates.temporalParadox.probability
                          )
                        : "—"}
                    </span>
                    {topDecision.gates.temporalParadox && (
                      <span
                        className={`text-xs font-medium ${gateLabel(topDecision.gates.temporalParadox.probability).toneClass}`}
                      >
                        {
                          gateLabel(
                            topDecision.gates.temporalParadox.probability
                          ).word
                        }
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl">
                <h2 className="text-2xl font-semibold text-[#221A14]">
                  No leads evaluated yet
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5A4C3E]">
                  Run calibrated triage on your current Barovia leads to sort
                  each option into stained-glass campaign buckets, score all
                  four risk and leverage axes, and surface hidden Mist or
                  temporal catches.
                </p>
              </div>
              <button
                type="button"
                onClick={onRunInitialTriage}
                className="min-h-[42px] bg-[#2C2119] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] transition-colors hover:bg-[#3F3025] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5319]"
              >
                Evaluate Sample Leads
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Workspace Toolbar: Bucket Tabs + Search + View Switcher */}
      {rankedOptions.length > 0 && (
        <div id="score-matrix" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Interactive Stained-Glass Bucket Filter Controls */}
            <div
              className="flex flex-wrap items-center gap-1 border border-[#DDD3C2] bg-[#FFFDF9] p-1"
              role="tablist"
              aria-label="Filter by bucket"
            >
              {(["All", ...ALL_BUCKETS] as const).map((bucket) => {
                const isSelected = selectedBucket === bucket;
                const count = bucketCounts[bucket] ?? 0;
                const activeTone =
                  bucket === "All"
                    ? "text-[#8C5319]"
                    : bucketGlassTone(bucket).text;

                return (
                  <button
                    key={bucket}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => onSelectBucket(bucket)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5319] ${
                      isSelected
                        ? `bg-[#F2ECE1] font-semibold ${activeTone}`
                        : "text-[#5A4C3E] hover:text-[#221A14]"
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
              className="flex items-center gap-1 border border-[#DDD3C2] bg-[#FFFDF9] p-1 shrink-0"
              role="group"
              aria-label="Ledger view mode"
            >
              <button
                type="button"
                onClick={() => onChangeViewMode("cards")}
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === "cards"
                    ? "bg-[#2C2119] text-[#FFFDF9]"
                    : "text-[#5A4C3E] hover:text-[#221A14]"
                }`}
              >
                Ledger Cards
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode("matrix")}
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === "matrix"
                    ? "bg-[#2C2119] text-[#FFFDF9]"
                    : "text-[#5A4C3E] hover:text-[#221A14]"
                }`}
              >
                Score Matrix
              </button>
            </div>
          </div>

          {/* Search Filter Bar */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A7B6A]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter evaluated leads by keyword, NPC, location, or bucket..."
              aria-label="Filter evaluated leads"
              className="w-full border border-[#DDD3C2] bg-[#FFFDF9] py-2 pl-9 pr-3 text-sm text-[#221A14] placeholder-[#8E7F6E] focus:border-[#8C5319] focus:outline-none"
            />
          </div>

          {/* Filtered Empty State */}
          {filteredOptions.length === 0 ? (
            <div className="border border-[#DDD3C2] bg-[#FFFDF9] p-6 text-sm text-[#5A4C3E]">
              No leads match the current bucket or search filter.{" "}
              <button
                type="button"
                onClick={() => {
                  onSelectBucket("All");
                  setSearchQuery("");
                }}
                className="font-medium text-[#8C5319] underline underline-offset-4 hover:text-[#66390C]"
              >
                Clear filters
              </button>
            </div>
          ) : viewMode === "matrix" ? (
            /* High-Density Sortable Score Matrix Table */
            <div className="overflow-x-auto border border-[#DDD3C2] bg-[#FFFDF9]">
              <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DDD3C2] bg-[#F7F2EA] text-[#6B5B4B]">
                    <th className="py-3 pl-4 pr-3 font-medium">
                      Lead &amp; Bucket
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("weightedScore")}
                        className="inline-flex items-center gap-1 hover:text-[#221A14] whitespace-nowrap"
                      >
                        <span>Priority</span>
                        <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("storyLeverage")}
                        className="inline-flex items-center gap-1 hover:text-[#221A14] whitespace-nowrap"
                      >
                        <span>Story</span>
                        <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("perilRisk")}
                        className="inline-flex items-center gap-1 hover:text-[#221A14] whitespace-nowrap"
                      >
                        <span>Peril</span>
                        <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("resourceCost")}
                        className="inline-flex items-center gap-1 hover:text-[#221A14] whitespace-nowrap"
                      >
                        <span>Cost</span>
                        <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("moralFallout")}
                        className="inline-flex items-center gap-1 hover:text-[#221A14] whitespace-nowrap"
                      >
                        <span>Fallout</span>
                        <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("duskMistTrap")}
                        className="inline-flex items-center gap-1 hover:text-[#221A14] whitespace-nowrap"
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
                <tbody className="divide-y divide-[#EAE2D4]">
                  {filteredOptions.map((item, idx) => {
                    const tone = verdictTone(item.verdict);
                    const bTone = bucketGlassTone(item.bucket);
                    const isChosen = chosenIds.includes(item.id);
                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors hover:bg-[#FAF6EF] ${
                          isChosen ? "bg-[#FBF4E7]" : ""
                        }`}
                      >
                        <td className="py-3.5 pl-4 pr-3">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono tabular-nums text-[#8A7B6A]">
                              #{idx + 1}
                            </span>
                            <span className="font-medium text-[#221A14]">
                              {item.title}
                            </span>
                            {isChosen && (
                              <span className="text-[11px] font-semibold text-[#8C5319]">
                                · Chosen
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#786959]">
                            <span className={`font-medium ${bTone.text}`}>
                              {item.bucket}
                            </span>{" "}
                            · {formatPct(item.bucketConfidence)} confidence
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-[#8C5319]">
                          {item.weightedScore.toFixed(2)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#2E241C]">
                          {item.scores.storyLeverage.toFixed(1)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#2E241C]">
                          {item.scores.perilRisk.toFixed(1)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#2E241C]">
                          {item.scores.resourceCost.toFixed(1)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#2E241C]">
                          {item.scores.moralFallout.toFixed(1)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#5A4C3E]">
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
            /* Editorial Ranked Ledger List (Single Elevation, Sandstone Hairline Dividers) */
            <div className="border border-[#DDD3C2] bg-[#FFFDF9] divide-y divide-[#EAE2D4]">
              {filteredOptions.map((item, idx) => {
                const tone = verdictTone(item.verdict);
                const bTone = bucketGlassTone(item.bucket);
                const isExpanded = expandedId === item.id;
                const isChosen = chosenIds.includes(item.id);

                return (
                  <article
                    key={item.id}
                    className={`p-5 sm:p-6 transition-colors ${
                      isChosen ? "bg-[#FBF4E7]" : ""
                    }`}
                  >
                    {/* Clean unboxed metadata header line with stained-glass bucket tone */}
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5B4B]">
                          <span className="font-mono tabular-nums text-[#463A2E]">
                            #{idx + 1}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-medium ${bTone.text}`}>
                            {item.bucket}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${tone.text}`}>
                            {item.verdict}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[#786959]">
                            {formatPct(item.bucketConfidence)} confidence
                          </span>
                          {isChosen && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#8C5319]">
                                Chosen Path
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="mt-2 font-display text-2xl font-semibold text-[#221A14]">
                          {item.title}
                        </h3>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono text-2xl font-semibold tabular-nums text-[#8C5319]">
                          {item.weightedScore.toFixed(2)}
                        </div>
                        <div className="text-[11px] text-[#786959]">
                          Priority score
                        </div>
                      </div>
                    </div>

                    {/* 4-Axis Rubric Breakdown */}
                    <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-[#EAE2D4] py-4 sm:grid-cols-4">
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
                            <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#6B5B4B]">
                              <span className="truncate">{axis.label}</span>
                              <span className="font-mono text-xs font-semibold tabular-nums text-[#221A14]">
                                {rawVal.toFixed(1)}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1 w-full bg-[#ECE5D8]">
                              <div
                                className={`h-full ${
                                  axis.inverted && rawVal >= 7
                                    ? "bg-[#8F2233]"
                                    : !axis.inverted && rawVal >= 7
                                      ? "bg-[#236B54]"
                                      : "bg-[#C27D21]"
                                }`}
                                style={{ width: `${fillPct}%` }}
                              />
                            </div>
                            <div className="mt-1 font-mono text-[10px] tabular-nums text-[#786959]">
                              +{contrib.toFixed(2)} pts
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Rationale & Hidden Catch */}
                    <p className="mt-4 text-sm leading-relaxed text-[#463A2E]">
                      {item.rationale}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#7A440E]">
                      <span className="font-semibold text-[#5C3108]">
                        Catch:{" "}
                      </span>
                      {item.watchout}
                    </p>

                    {/* Calibrated Risk Gates & Actions Row */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 pt-2 text-xs">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[#6B5B4B]">
                        <span>
                          Dusk trap{" "}
                          <strong className="font-mono tabular-nums text-[#221A14]">
                            {formatPct(item.gates.duskMistTrap.probability)}
                          </strong>
                        </span>
                        <span>
                          Prep needed{" "}
                          <strong className="font-mono tabular-nums text-[#221A14]">
                            {formatPct(item.gates.needsPrep.probability)}
                          </strong>
                        </span>
                        <span>
                          Faction blowback{" "}
                          <strong className="font-mono tabular-nums text-[#221A14]">
                            {formatPct(item.gates.factionBlowback.probability)}
                          </strong>
                        </span>
                        <span>
                          Tarokka link{" "}
                          <strong className="font-mono tabular-nums text-[#221A14]">
                            {formatPct(item.gates.tarokkaAligned.probability)}
                          </strong>
                        </span>
                        {item.gates.temporalParadox && (
                          <span>
                            Time paradox{" "}
                            <strong className="font-mono tabular-nums text-[#221A14]">
                              {formatPct(item.gates.temporalParadox.probability)}
                            </strong>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : item.id)
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#5A4C3E] transition-colors hover:text-[#221A14] whitespace-nowrap"
                        >
                          <span>Calibration</span>
                          {isExpanded ? (
                            <ChevronUp
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <ChevronDown
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleChosen(item.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap border ${
                            isChosen
                              ? "border-[#8C5319] bg-[#8C5319]/10 text-[#66390C]"
                              : "border-[#CFC3AF] bg-[#FFFDF9] text-[#463A2E] hover:border-[#2C2119] hover:text-[#221A14]"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isChosen ? "Chosen" : "Mark Chosen"}</span>
                        </button>
                      </div>
                    </div>

                    {/* Expandable Calibrated Distribution (Stained-Glass Spectrum Bars) */}
                    {isExpanded && (
                      <div className="mt-4 border-t border-[#EAE2D4] pt-4 text-xs">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div>
                            <p className="font-semibold text-[#221A14]">
                              Calibrated Bucket Distribution
                            </p>
                            <div className="mt-2.5 space-y-2">
                              {ALL_BUCKETS.map((bName) => {
                                const p = item.bucketProbabilities[bName] ?? 0;
                                const gTone = bucketGlassTone(bName);
                                return (
                                  <div
                                    key={bName}
                                    className="flex items-center gap-3"
                                  >
                                    <span
                                      className={`w-32 shrink-0 font-medium ${gTone.text}`}
                                    >
                                      {bName}
                                    </span>
                                    <div className="h-1.5 flex-1 bg-[#ECE5D8]">
                                      <div
                                        className={`h-full ${gTone.bar}`}
                                        style={{
                                          width: `${Math.round(p * 100)}%`,
                                        }}
                                      />
                                    </div>
                                    <span className="w-10 text-right font-mono tabular-nums text-[#221A14]">
                                      {formatPct(p)}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <p className="font-semibold text-[#221A14]">
                              Original Campaign Entry
                            </p>
                            <p className="mt-2 leading-relaxed text-[#5A4C3E]">
                              {item.rawText}
                            </p>
                            <p className="mt-3 font-semibold text-[#221A14]">
                              Rubric Confidence
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono tabular-nums text-[#5A4C3E]">
                              <span>
                                Story{" "}
                                {formatPct(item.scoreConfidences.storyLeverage)}
                              </span>
                              <span>
                                Peril {formatPct(item.scoreConfidences.perilRisk)}
                              </span>
                              <span>
                                Cost{" "}
                                {formatPct(item.scoreConfidences.resourceCost)}
                              </span>
                              <span>
                                Moral{" "}
                                {formatPct(item.scoreConfidences.moralFallout)}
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
