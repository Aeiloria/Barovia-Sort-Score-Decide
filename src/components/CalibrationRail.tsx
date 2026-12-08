import React from "react";
import { RotateCcw } from "lucide-react";
import {
  BAROVIA_PRESETS,
  CAMPAIGN_SCENARIOS,
  type PresetId,
  type ScoringWeights,
  weightsDifferFromPreset,
} from "../lib/barovia";

interface CalibrationRailProps {
  presetId: PresetId;
  weights: ScoringWeights;
  normalizedWeights: ScoringWeights;
  contextNotes: string;
  rawEntriesText: string;
  isLoading: boolean;
  errorMsg: string | null;
  entryCount: number;
  onSelectPreset: (id: PresetId) => void;
  onUpdateWeight: (key: keyof ScoringWeights, value: number) => void;
  onResetWeights: () => void;
  onLoadScenario: (scenarioId: string) => void;
  onChangeContext: (val: string) => void;
  onChangeEntries: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

const SLIDER_FIELDS: Array<{
  key: keyof ScoringWeights;
  label: string;
  hint: string;
}> = [
  {
    key: "storyLeverage",
    label: "Story & Relic Leverage",
    hint: "Prophecy, relics, key allies",
  },
  {
    key: "safetyBonus",
    label: "Safety Bonus",
    hint: "Rewards lower peril & Mist risk",
  },
  {
    key: "resourceEfficiency",
    label: "Resource Efficiency",
    hint: "Rewards lower HP, slot & daylight drain",
  },
  {
    key: "cleanFallout",
    label: "Clean Fallout",
    hint: "Rewards lower faction & moral cost",
  },
];

export function CalibrationRail({
  presetId,
  weights,
  normalizedWeights,
  contextNotes,
  rawEntriesText,
  isLoading,
  errorMsg,
  entryCount,
  onSelectPreset,
  onUpdateWeight,
  onResetWeights,
  onLoadScenario,
  onChangeContext,
  onChangeEntries,
  onSubmit,
}: CalibrationRailProps) {
  const isCustomWeights = weightsDifferFromPreset(weights, presetId);
  const activePreset = BAROVIA_PRESETS[presetId];

  return (
    <aside
      id="triage-controls"
      className="border border-[#DDD3C2] bg-[#FFFDF9] divide-y divide-[#EAE2D4]"
    >
      {/* Section 1: Decision Presets */}
      <div className="p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-semibold text-[#221A14]">
            01. Decision Preset
          </h2>
          <span className="text-xs text-[#786959]">Live recalculation</span>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[#5A4C3E]">
          Switch campaign priorities at any time to re-rank leads and update
          verdict thresholds immediately.
        </p>

        <div
          className="mt-4 grid grid-cols-2 gap-1 bg-[#F2ECE1] p-1 border border-[#DDD3C2] sm:grid-cols-4"
          role="tablist"
          aria-label="Decision presets"
        >
          {(Object.keys(BAROVIA_PRESETS) as PresetId[]).map((id) => {
            const preset = BAROVIA_PRESETS[id];
            const active = id === presetId;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectPreset(id)}
                className={`px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5319] ${
                  active
                    ? "bg-[#FFFDF9] text-[#8C5319] shadow-[0_1px_2px_rgba(34,26,20,0.08)]"
                    : "text-[#5A4C3E] hover:text-[#221A14]"
                }`}
              >
                {preset.shortName}
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 text-xs leading-relaxed text-[#4F4235]">
          <p className="font-semibold text-[#221A14]">{activePreset.name}</p>
          <p className="mt-1 text-[#5A4C3E]">{activePreset.tagline}</p>
          <p className="mt-1.5 text-[#786959]">
            Best when: {activePreset.bestWhen}
          </p>
        </div>
      </div>

      {/* Section 2: Normalized Weights */}
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-[#221A14]">
            02. Weight Calibration
          </h2>
          {isCustomWeights ? (
            <button
              type="button"
              onClick={onResetWeights}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C5319] hover:text-[#66390C] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5319]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset weights</span>
            </button>
          ) : (
            <span className="font-mono text-xs tabular-nums text-[#786959]">
              Sum 1.00
            </span>
          )}
        </div>

        <div className="mt-4 space-y-4">
          {SLIDER_FIELDS.map(({ key, label, hint }) => {
            const normVal = normalizedWeights[key];
            return (
              <div key={key}>
                <div className="flex items-baseline justify-between gap-3">
                  <label
                    htmlFor={`weight-${key}`}
                    className="text-xs font-medium text-[#2E241C]"
                  >
                    {label}
                  </label>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#8C5319]">
                    {normVal.toFixed(2)}
                  </span>
                </div>
                <input
                  id={`weight-${key}`}
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={weights[key]}
                  onChange={(e) =>
                    onUpdateWeight(key, parseFloat(e.target.value))
                  }
                  className="ledger-range mt-2 w-full"
                />
                <p className="mt-1 text-[11px] text-[#786959]">{hint}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 3: Context & Leads Input */}
      <form onSubmit={onSubmit} className="p-5 sm:p-6 space-y-5">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold text-[#221A14]">
              03. Session Context &amp; Leads
            </h2>
          </div>

          <div className="mt-3">
            <span className="block text-xs text-[#786959] mb-2">
              Load sample crossroads
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CAMPAIGN_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onLoadScenario(sc.id)}
                  className="border border-[#DDD3C2] bg-[#F7F2EA] px-2.5 py-1.5 text-xs text-[#463A2E] transition-colors hover:border-[#8C5319] hover:bg-[#FFFDF9] hover:text-[#221A14] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5319]"
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="barovia-context"
            className="block text-xs font-medium text-[#2E241C]"
          >
            Session &amp; Mist Context
          </label>
          <textarea
            id="barovia-context"
            rows={4}
            value={contextNotes}
            onChange={(e) => onChangeContext(e.target.value)}
            placeholder="Time until sundown, party HP and spell slots, Mist pressure, active Tarokka clues..."
            className="mt-2 w-full border border-[#CFC3AF] bg-[#FFFDF9] px-3 py-2.5 text-sm leading-relaxed text-[#221A14] placeholder-[#8E7F6E] focus:border-[#8C5319] focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="barovia-entries"
              className="block text-xs font-medium text-[#2E241C]"
            >
              Leads, Rumors &amp; Choices (one per line)
            </label>
            <span className="font-mono text-xs tabular-nums text-[#786959]">
              {entryCount} {entryCount === 1 ? "lead" : "leads"}
            </span>
          </div>
          <textarea
            id="barovia-entries"
            rows={6}
            value={rawEntriesText}
            onChange={(e) => onChangeEntries(e.target.value)}
            placeholder="Enter one Barovia hook, location, or faction dilemma per line..."
            className="mt-2 w-full border border-[#CFC3AF] bg-[#FFFDF9] px-3 py-2.5 text-sm leading-relaxed text-[#221A14] placeholder-[#8E7F6E] focus:border-[#8C5319] focus:outline-none"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="border border-[#C98A92] bg-[#FAF0F1] px-3.5 py-2.5 text-xs leading-relaxed text-[#7A1928]"
          >
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full min-h-[44px] bg-[#2C2119] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] transition-colors hover:bg-[#3F3025] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5319]"
        >
          {isLoading ? "Evaluating Leads..." : "Evaluate Leads"}
        </button>
      </form>
    </aside>
  );
}
