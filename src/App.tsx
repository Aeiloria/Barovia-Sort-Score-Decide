import React, { useEffect, useMemo, useState } from "react";
import { CalibrationRail } from "./components/CalibrationRail";
import { RoseWindowMedallion } from "./components/CathedralTracery";
import {
  BaroviaLocationsAtlas,
  GryphonHillBrief,
  VistaniTasquesBrief,
} from "./components/CosmologyAtlasCard";
import { GoogleDrivePanel } from "./components/GoogleDrivePanel";
import { LeadLedger } from "./components/LeadLedger";
import { LoreResearchPanel } from "./components/LoreResearchPanel";
import { OracleMatcherPanel } from "./components/OracleMatcherPanel";
import { QuickCheckPanel } from "./components/QuickCheckPanel";
import { SessionModal } from "./components/SessionModal";
import { ZoomSectionHeader } from "./components/ZoomSectionHeader";
import {
  BAROVIA_PRESETS,
  type BucketName,
  CAMPAIGN_PHASES,
  type CampaignPhaseId,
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
  ZOOM_LEVELS,
  type ZoomLevelId,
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
  const [activeZoom, setActiveZoom] = useState<ZoomLevelId>("all");
  const [campaignPhase, setCampaignPhase] = useState<CampaignPhaseId>(
    INITIAL_SCENARIO.recommendedPhase
  );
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
      if (
        parsed.campaignPhase &&
        CAMPAIGN_PHASES.some((p) => p.id === parsed.campaignPhase)
      ) {
        setCampaignPhase(parsed.campaignPhase);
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
          campaignPhase,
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
    campaignPhase,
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

  const activePhase =
    CAMPAIGN_PHASES.find((p) => p.id === campaignPhase) ?? CAMPAIGN_PHASES[1];

  const snapshot: SessionSnapshot = useMemo(
    () => ({
      version: 2,
      exportedAt: new Date().toISOString(),
      presetId,
      campaignPhase,
      weights,
      contextNotes,
      rawEntriesText,
      drafts,
      chosenIds,
      quickChecks,
    }),
    [
      presetId,
      campaignPhase,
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
    setCampaignPhase(found.recommendedPhase);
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
    if (
      next.campaignPhase &&
      CAMPAIGN_PHASES.some((p) => p.id === next.campaignPhase)
    ) {
      setCampaignPhase(next.campaignPhase);
    }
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
    setCampaignPhase(INITIAL_SCENARIO.recommendedPhase);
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

  function handleJumpToZoom(
    e: React.MouseEvent<HTMLAnchorElement>,
    target: Exclude<ZoomLevelId, "all">
  ) {
    e.preventDefault();
    if (activeZoom !== "all" && activeZoom !== target) {
      setActiveZoom(target);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    document
      .getElementById(`zoom-${target}`)
      ?.scrollIntoView({ behavior: "smooth" });
  }

  const showBarovia = activeZoom === "all" || activeZoom === "barovia";
  const showDemiplanes = activeZoom === "all" || activeZoom === "demiplanes";
  const showMists = activeZoom === "all" || activeZoom === "mists";
  const showArchive = activeZoom === "all" || activeZoom === "archive";

  return (
    <div className="min-h-screen cathedral-canvas text-[#221A14] selection:bg-[#8C5319]/15 selection:text-[#542F0A]">
      {/* Leaded Stained-Glass Clerestory Ribbon (León Cathedral motif) */}
      <div className="stained-glass-ribbon w-full" aria-hidden="true" />

      {/* Strict 3-Zone Top Bar Contract — Ordered by Zoom-Out Level */}
      <header className="border-b border-[#DDD3C2] bg-[#FFFDF9]/95 backdrop-blur-[2px]">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-8 px-4 py-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="font-display text-2xl font-semibold tracking-tight text-[#221A14] whitespace-nowrap shrink-0"
          >
            Barovia Ledger
          </a>

          <nav
            aria-label="Zoom-out level navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A4C3E]"
          >
            {ZOOM_LEVELS.map((level) => (
              <a
                key={level.id}
                href={`#zoom-${level.id}`}
                onClick={(e) => handleJumpToZoom(e, level.id)}
                className="transition-colors hover:text-[#221A14] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                {level.shortLabel}
              </a>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsSessionOpen(true)}
              className="min-h-[40px] border border-[#CFC3AF] bg-[#FFFDF9] px-4 py-2 text-xs font-semibold text-[#221A14] transition-colors hover:border-[#8C5319] hover:bg-[#F7F2EA] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5319]"
            >
              Import / Export
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace with Dynamic Phase-Driven Stained Glass Refraction Overlay */}
      <main
        id="top"
        className="relative isolate overflow-x-clip mx-auto max-w-[1380px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10"
      >
        {/* Clerestory Stained Glass Refraction Overlay (underlay prism shafts) */}
        <div
          aria-hidden="true"
          className="stained-glass-refraction pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 ease-out"
          style={{ opacity: activePhase.refractionOpacity }}
        />

        {/* Delicate Stained Glass Surface Refraction Glaze */}
        <div
          aria-hidden="true"
          className="stained-glass-glaze pointer-events-none absolute inset-0 z-20 transition-opacity duration-500 ease-out"
          style={{ opacity: activePhase.glazeOpacity }}
        />

        <div className="relative z-10">
          {/* Editorial Cathedral Header */}
          <div className="flex flex-wrap items-center justify-between gap-6 border-b border-[#DDD3C2] pb-6">
            <div className="flex items-center gap-5 max-w-2xl">
              <RoseWindowMedallion className="hidden sm:block h-16 w-16 shrink-0" />
              <div>
                <h1 className="text-4xl font-semibold tracking-tight text-[#221A14] sm:text-5xl">
                  Sort, Score &amp; Decide
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#5A4C3E] sm:text-base">
                  Built on AD&amp;D (1e/2e) Ravenloft as primary canon (5e as
                  local reference map only), organized by zoom-out level: Barovia
                  &amp; Anna&apos;s Asylum, outward to Gryphon Hill &amp; Core
                  demiplanes, to the Vistani tasques and Zarovan Tarot beyond the
                  Mists.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5B4B]">
              <span className="font-semibold text-[#221A14]">
                {activePreset.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${activePhase.accentText}`}>
                {activePhase.label}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {rankedOptions.length} evaluated
              </span>
              {chosenIds.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold tabular-nums text-[#8C5319]">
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

          {/* Cosmological Zoom-Out Scale & Campaign Phase Refraction Controls */}
          <div className="mt-6 border border-[#DDD3C2] bg-[#FFFDF9] divide-y divide-[#EAE2D4]">
            <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3">
              <div className="text-xs text-[#5A4C3E]">
                <span className="font-semibold text-[#221A14]">
                  Zoom-Out Scale
                </span>
                <span className="mx-2 text-[#CFC3AF]" aria-hidden="true">
                  /
                </span>
                <span>
                  Local Curse → External Demiplanes → Beyond the Mists → Table
                  Archive
                </span>
              </div>

              <div
                className="flex flex-wrap items-center gap-1 border border-[#DDD3C2] bg-[#F7F2EA] p-1"
                role="tablist"
                aria-label="Filter sections by zoom-out level"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeZoom === "all"}
                  onClick={() => setActiveZoom("all")}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeZoom === "all"
                      ? "bg-[#FFFDF9] font-semibold text-[#8C5319] shadow-[0_1px_2px_rgba(34,26,20,0.08)]"
                      : "text-[#5A4C3E] hover:text-[#221A14]"
                  }`}
                >
                  All Levels
                </button>
                {ZOOM_LEVELS.map((level) => {
                  const isSelected = activeZoom === level.id;
                  return (
                    <button
                      key={level.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveZoom(level.id)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isSelected
                          ? `bg-[#FFFDF9] font-semibold ${level.accentText} shadow-[0_1px_2px_rgba(34,26,20,0.08)]`
                          : "text-[#5A4C3E] hover:text-[#221A14]"
                      }`}
                    >
                      <span className="mr-1 font-mono tabular-nums opacity-75">
                        {level.step}
                      </span>
                      {level.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A4C3E]">
                <span className="font-semibold text-[#221A14]">
                  Campaign Phase
                </span>
                <span className="text-[#CFC3AF]" aria-hidden="true">
                  /
                </span>
                <span>{activePhase.description}</span>
                <span className="text-[#CFC3AF]" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums text-[#786959]">
                  Refraction {Math.round(activePhase.refractionOpacity * 100)}%
                </span>
              </div>

              <div
                className="flex flex-wrap items-center gap-1 border border-[#DDD3C2] bg-[#F7F2EA] p-1"
                role="tablist"
                aria-label="Select campaign phase"
              >
                {CAMPAIGN_PHASES.map((phase) => {
                  const isSelected = campaignPhase === phase.id;
                  return (
                    <button
                      key={phase.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setCampaignPhase(phase.id)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isSelected
                          ? `bg-[#FFFDF9] font-semibold ${phase.accentText} shadow-[0_1px_2px_rgba(34,26,20,0.08)]`
                          : "text-[#5A4C3E] hover:text-[#221A14]"
                      }`}
                    >
                      {phase.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

        {/* Two-Column Campaign Ledger Grid */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-6">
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

          <div className="space-y-12 lg:col-span-8">
            {/* ZOOM 01: BAROVIA — PRIMARY DEMIPLANE OF DREAD & STRAHD'S CURSE */}
            {showBarovia && (
              <section id="zoom-barovia" className="space-y-6 scroll-mt-6">
                <ZoomSectionHeader meta={ZOOM_LEVELS[0]} />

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

                <BaroviaLocationsAtlas
                  onLoadScenario={handleLoadScenario}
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
              </section>
            )}

            {/* ZOOM 02: EXTERNAL DEMIPLANES — GRYPHON HILL, THE CONTRAPTION & THE ALCHEMIST */}
            {showDemiplanes && (
              <section id="zoom-demiplanes" className="space-y-6 scroll-mt-6">
                <ZoomSectionHeader meta={ZOOM_LEVELS[1]} />

                <GryphonHillBrief
                  onLoadScenario={handleLoadScenario}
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

                <LoreResearchPanel
                  contextNotes={contextNotes}
                  onAppendContext={(snippet) =>
                    setContextNotes((prev) =>
                      prev.trim() ? `${prev.trim()}\n\n${snippet}` : snippet
                    )
                  }
                />
              </section>
            )}

            {/* ZOOM 03: BEYOND THE DEMIPLANES — VISTANI TRAVELERS, THREE TASQUES & ZAROVAN TAROT */}
            {showMists && (
              <section id="zoom-mists" className="space-y-6 scroll-mt-6">
                <ZoomSectionHeader meta={ZOOM_LEVELS[2]} />

                <VistaniTasquesBrief
                  onLoadScenario={handleLoadScenario}
                  onAppendContext={(snippet) =>
                    setContextNotes((prev) =>
                      prev.trim() ? `${prev.trim()}\n\n${snippet}` : snippet
                    )
                  }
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
              </section>
            )}

            {/* ZOOM 04: OUT-OF-WORLD — TABLE & GOOGLE DRIVE ARCHIVE */}
            {showArchive && (
              <section id="zoom-archive" className="space-y-6 scroll-mt-6">
                <ZoomSectionHeader meta={ZOOM_LEVELS[3]} />

                <GoogleDrivePanel
                  snapshot={snapshot}
                  onImportSnapshot={handleImportSnapshot}
                  onImportContextText={(text) => setContextNotes(text)}
                  onImportLeadLines={(linesText) => setRawEntriesText(linesText)}
                />
              </section>
            )}
          </div>
        </div>
        </div>
      </main>

      {/* Quiet Cathedral Footer */}
      <footer className="mt-16 border-t border-[#DDD3C2] bg-[#FFFDF9]">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-[#6B5B4B] sm:px-6 lg:px-8">
          <span>Barovia Campaign Ledger · Saved automatically in browser</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setIsSessionOpen(true)}
              className="transition-colors hover:text-[#221A14]"
            >
              Export Snapshot
            </button>
            <button
              type="button"
              onClick={handleResetSession}
              className="transition-colors hover:text-[#221A14]"
            >
              Reset Session
            </button>
          </div>
        </div>
        <div className="stained-glass-hairline w-full opacity-70" aria-hidden="true" />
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
