import React, { useEffect, useMemo, useState } from "react";
import { CalibrationRail } from "./components/CalibrationRail";
import { GoogleDrivePanel } from "./components/GoogleDrivePanel";
import { LeadLedger } from "./components/LeadLedger";
import { LoreResearchPanel } from "./components/LoreResearchPanel";
import { OracleMatcherPanel } from "./components/OracleMatcherPanel";
import { QuickCheckPanel } from "./components/QuickCheckPanel";
import { SessionModal } from "./components/SessionModal";
import {
  BAROVIA_PRESETS,
  type BucketName,
  CAMPAIGN_SCENARIOS,
  computeWeightedScore,
  deriveVerdict,
  type EvaluatedLeadDraft,
  normalizeWeights,
  type PresetId,
  type QuickCheckResult,
  type RankedBaroviaOption,
  type ScoringWeights,
  type SessionSnapshot,
} from "./lib/barovia";

const STORAGE_KEY = "barovia_sort_score_decide_v2";
const INITIAL_SCENARIO = CAMPAIGN_SCENARIOS[0];

function parseEntries(raw: string): string[] {
  return raw
    .split("\n")
    .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").trim())
    .filter(Boolean);
}

export default function App() {
  const [presetId, setPresetId] = useState<PresetId>(
    INITIAL_SCENARIO.recommendedPreset
  );
  const [weights, setWeights] = useState<ScoringWeights>({
    ...BAROVIA_PRESETS[INITIAL_SCENARIO.recommendedPreset].weights,
  });
  const [contextNotes, setContextNotes] = useState<string>(
    INITIAL_SCENARIO.contextNotes
  );
  const [rawEntriesText, setRawEntriesText] = useState<string>(
    INITIAL_SCENARIO.entries.join("\n")
  );
  const [drafts, setDrafts] = useState<EvaluatedLeadDraft[]>([]);
  const [chosenIds, setChosenIds] = useState<string[]>([]);
  const [quickChecks, setQuickChecks] = useState<QuickCheckResult[]>([]);
  const [selectedBucket, setSelectedBucket] = useState<"All" | BucketName>(
    "All"
  );
  const [viewMode, setViewMode] = useState<"cards" | "matrix">("cards");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSessionOpen, setIsSessionOpen] = useState<boolean>(false);
  const [lastEvaluatedAt, setLastEvaluatedAt] = useState<string | null>(null);

  // Restore saved session state
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as Partial<SessionSnapshot> & {
        lastEvaluatedAt?: string;
      };
      if (parsed.presetId && BAROVIA_PRESETS[parsed.presetId]) {
        setPresetId(parsed.presetId);
      }
      if (parsed.weights) setWeights(parsed.weights);
      if (typeof parsed.contextNotes === "string")
        setContextNotes(parsed.contextNotes);
      if (typeof parsed.rawEntriesText === "string")
        setRawEntriesText(parsed.rawEntriesText);
      if (Array.isArray(parsed.drafts)) setDrafts(parsed.drafts);
      if (Array.isArray(parsed.chosenIds)) setChosenIds(parsed.chosenIds);
      if (Array.isArray(parsed.quickChecks)) setQuickChecks(parsed.quickChecks);
      if (typeof parsed.lastEvaluatedAt === "string")
        setLastEvaluatedAt(parsed.lastEvaluatedAt);
    } catch {
      // Ignore corrupted localStorage payload
    }
  }, []);

  // Persist session state
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 2,
          presetId,
          weights,
          contextNotes,
          rawEntriesText,
          drafts,
          chosenIds,
          quickChecks,
          lastEvaluatedAt,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    presetId,
    weights,
    contextNotes,
    rawEntriesText,
    drafts,
    chosenIds,
    quickChecks,
    lastEvaluatedAt,
  ]);

  const activePreset = BAROVIA_PRESETS[presetId];
  const normalizedWeights = useMemo(() => normalizeWeights(weights), [weights]);
  const parsedEntries = useMemo(
    () => parseEntries(rawEntriesText),
    [rawEntriesText]
  );

  // Live deterministic priority & verdict recalculation on preset or slider change
  const rankedOptions: RankedBaroviaOption[] = useMemo(() => {
    return drafts
      .map((draft) => {
        const weightedScore = computeWeightedScore(draft.scores, weights);
        const verdict = deriveVerdict(presetId, draft.scores, weightedScore);
        return {
          ...draft,
          weightedScore,
          verdict,
        };
      })
      .sort((a, b) => b.weightedScore - a.weightedScore);
  }, [drafts, weights, presetId]);

  const snapshot: SessionSnapshot = useMemo(
    () => ({
      version: 2,
      exportedAt: new Date().toISOString(),
      presetId,
      weights,
      contextNotes,
      rawEntriesText,
      drafts,
      chosenIds,
      quickChecks,
    }),
    [
      presetId,
      weights,
      contextNotes,
      rawEntriesText,
      drafts,
      chosenIds,
      quickChecks,
    ]
  );

  function handleSelectPreset(nextId: PresetId) {
    setPresetId(nextId);
    setWeights({ ...BAROVIA_PRESETS[nextId].weights });
  }

  function handleUpdateWeight(key: keyof ScoringWeights, value: number) {
    setWeights((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  function handleResetWeights() {
    setWeights({ ...BAROVIA_PRESETS[presetId].weights });
  }

  function handleLoadScenario(scenarioId: string) {
    const found = CAMPAIGN_SCENARIOS.find((s) => s.id === scenarioId);
    if (!found) return;
    setPresetId(found.recommendedPreset);
    setWeights({ ...BAROVIA_PRESETS[found.recommendedPreset].weights });
    setContextNotes(found.contextNotes);
    setRawEntriesText(found.entries.join("\n"));
    setErrorMsg(null);
  }

  async function runTriageEvaluation() {
    setErrorMsg(null);
    if (parsedEntries.length === 0) {
      setErrorMsg("Enter at least one Barovia lead, rumor, or choice per line.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contextNotes,
          entries: parsedEntries,
          presetName: activePreset.name,
          presetFocus: activePreset.promptFocus,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Failed to evaluate leads.");
      }

      if (!Array.isArray(data?.entries)) {
        throw new Error("Server returned an unexpected triage payload.");
      }

      setDrafts(data.entries as EvaluatedLeadDraft[]);
      setChosenIds([]);
      setSelectedBucket("All");
      setLastEvaluatedAt(data.evaluatedAt || new Date().toISOString());
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to evaluate Barovia leads."
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runTriageEvaluation();
  }

  function handleToggleChosen(id: string) {
    setChosenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleImportSnapshot(next: SessionSnapshot) {
    const validPreset = BAROVIA_PRESETS[next.presetId]
      ? next.presetId
      : "survival-triage";
    setPresetId(validPreset);
    setWeights(next.weights || { ...BAROVIA_PRESETS[validPreset].weights });
    setContextNotes(next.contextNotes);
    setRawEntriesText(next.rawEntriesText);
    setDrafts(next.drafts);
    setChosenIds(next.chosenIds);
    setQuickChecks(next.quickChecks);
    setSelectedBucket("All");
    setErrorMsg(null);
  }

  function handleResetSession() {
    setPresetId(INITIAL_SCENARIO.recommendedPreset);
    setWeights({
      ...BAROVIA_PRESETS[INITIAL_SCENARIO.recommendedPreset].weights,
    });
    setContextNotes(INITIAL_SCENARIO.contextNotes);
    setRawEntriesText(INITIAL_SCENARIO.entries.join("\n"));
    setDrafts([]);
    setChosenIds([]);
    setQuickChecks([]);
    setSelectedBucket("All");
    setErrorMsg(null);
    setLastEvaluatedAt(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  function handleNavScoreMatrix(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    setViewMode("matrix");
    document
      .getElementById("score-matrix")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#111418] selection:bg-[#9A5B13]/15 selection:text-[#6B3D08]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-[#E2E6EC] bg-white">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-8 px-4 py-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="font-display text-2xl font-semibold tracking-tight text-[#111418] whitespace-nowrap shrink-0"
          >
            Barovia Ledger
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525B68]"
          >
            <a
              href="#triage-controls"
              className="transition-colors hover:text-[#111418] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Triage
            </a>
            <a
              href="#score-matrix"
              onClick={handleNavScoreMatrix}
              className="transition-colors hover:text-[#111418] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Score Matrix
            </a>
            <a
              href="#oracle-matcher"
              className="transition-colors hover:text-[#111418] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Oracle Match
            </a>
            <a
              href="#lore-research"
              className="transition-colors hover:text-[#111418] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Lore Brief
            </a>
            <a
              href="#google-drive"
              className="transition-colors hover:text-[#111418] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Google Drive
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsSessionOpen(true)}
              className="min-h-[40px] border border-[#D4DAE3] bg-white px-4 py-2 text-xs font-semibold text-[#111418] transition-colors hover:border-[#111418] hover:bg-[#F7F8FA] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              Import / Export
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main
        id="top"
        className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10"
      >
        {/* Editorial Page Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-6">
          <div className="max-w-2xl">
            <h1 className="text-4xl font-semibold tracking-tight text-[#111418] sm:text-5xl">
              Sort, Score &amp; Decide
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#525B68] sm:text-base">
              Triage Barovia &amp; Ravenloft leads, Vistani Tarokka readings,
              and Manusa time-travel crossroads with calibrated rubric scoring,
              semantic oracle matching, and risk gates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E6775]">
            <span className="font-medium text-[#111418]">
              {activePreset.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {rankedOptions.length} evaluated
            </span>
            {chosenIds.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-medium tabular-nums text-[#9A5B13]">
                  {chosenIds.length} chosen
                </span>
              </>
            )}
            {lastEvaluatedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Updated{" "}
                  {new Date(lastEvaluatedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Two-Column Campaign Ledger Grid */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-4">
            <CalibrationRail
              presetId={presetId}
              weights={weights}
              normalizedWeights={normalizedWeights}
              contextNotes={contextNotes}
              rawEntriesText={rawEntriesText}
              isLoading={isLoading}
              errorMsg={errorMsg}
              entryCount={parsedEntries.length}
              onSelectPreset={handleSelectPreset}
              onUpdateWeight={handleUpdateWeight}
              onResetWeights={handleResetWeights}
              onLoadScenario={handleLoadScenario}
              onChangeContext={setContextNotes}
              onChangeEntries={setRawEntriesText}
              onSubmit={handleFormSubmit}
            />
          </div>

          <div className="space-y-8 lg:col-span-8">
            <LeadLedger
              activePreset={activePreset}
              normalizedWeights={normalizedWeights}
              rankedOptions={rankedOptions}
              selectedBucket={selectedBucket}
              onSelectBucket={setSelectedBucket}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              chosenIds={chosenIds}
              onToggleChosen={handleToggleChosen}
              isLoading={isLoading}
              onRunInitialTriage={() => void runTriageEvaluation()}
            />

            <OracleMatcherPanel
              activeDrafts={drafts}
              onAddLeadLine={(line) =>
                setRawEntriesText((prev) =>
                  prev.trim() ? `${prev.trim()}\n${line}` : line
                )
              }
              onAppendContext={(snippet) =>
                setContextNotes((prev) =>
                  prev.trim() ? `${prev.trim()}\n\n${snippet}` : snippet
                )
              }
            />

            <QuickCheckPanel
              contextNotes={contextNotes}
              entries={parsedEntries}
              checks={quickChecks}
              onAddCheck={(res) => setQuickChecks((prev) => [res, ...prev])}
              onClearChecks={() => setQuickChecks([])}
            />

            <LoreResearchPanel
              contextNotes={contextNotes}
              onAppendContext={(snippet) =>
                setContextNotes((prev) =>
                  prev.trim() ? `${prev.trim()}\n\n${snippet}` : snippet
                )
              }
            />

            <GoogleDrivePanel
              snapshot={snapshot}
              onImportSnapshot={handleImportSnapshot}
              onImportContextText={(text) => setContextNotes(text)}
              onImportLeadLines={(linesText) => setRawEntriesText(linesText)}
            />
          </div>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="mt-16 border-t border-[#E2E6EC] bg-white">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-[#5E6775] sm:px-6 lg:px-8">
          <span>Barovia Campaign Ledger · Saved automatically in browser</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setIsSessionOpen(true)}
              className="transition-colors hover:text-[#111418]"
            >
              Export Snapshot
            </button>
            <button
              type="button"
              onClick={handleResetSession}
              className="transition-colors hover:text-[#111418]"
            >
              Reset Session
            </button>
          </div>
        </div>
      </footer>

      <SessionModal
        isOpen={isSessionOpen}
        snapshot={snapshot}
        onClose={() => setIsSessionOpen(false)}
        onImportSnapshot={handleImportSnapshot}
        onResetSession={handleResetSession}
      />
    </div>
  );
}
