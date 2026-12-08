import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { ADD_LOCATIONS, VISTANI_TASQUES } from "../lib/barovia";

interface LocationsAtlasProps {
  onLoadScenario: (scenarioId: string) => void;
  onAddLeadLine: (line: string) => void;
  onAppendContext: (snippet: string) => void;
}

export function BaroviaLocationsAtlas({
  onLoadScenario,
  onAddLeadLine,
  onAppendContext,
}: LocationsAtlasProps) {
  const [selectedId, setSelectedId] = useState<string>("annas-asylum");
  const [feedback, setFeedback] = useState<string | null>(null);

  const baroviaLocations = useMemo(
    () => ADD_LOCATIONS.filter((loc) => loc.zoomLevel === 1),
    []
  );

  const selectedLocation =
    baroviaLocations.find((loc) => loc.id === selectedId) ??
    baroviaLocations[0];

  return (
    <div className="border border-[#DDD3C2] bg-[#FFFDF9] p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#8C1D2F]">
            AD&amp;D 1e/2e Primary Resource · 5e Usable as Local Reference Map Only
          </p>
          <h3 className="mt-1 font-display text-2xl font-semibold text-[#221A14]">
            Barovia Locations Atlas — Anna&apos;s Asylum, I6 &amp; Expanded Core
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#5A4C3E]">
            Built on AD&amp;D Ravenloft canon—including Anna&apos;s Asylum where
            Anna (Tatyana) was imprisoned and met Jander Sunstar, Castle
            Ravenloft (I6), Immol, and Teufeldorf. The 5e layout may serve for
            local road spacing, but it is not our canon map.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onLoadScenario("annas-asylum-jander");
              setFeedback(
                "Loaded Anna's Asylum (Anna / Tatyana & Jander Sunstar) scenario."
              );
            }}
            className="min-h-[38px] bg-[#2C2119] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF9] transition-colors hover:bg-[#3F3025] whitespace-nowrap"
          >
            Load Anna&apos;s Asylum Scenario
          </button>
        </div>
      </div>

      {feedback && (
        <p className="mt-3 text-xs font-medium text-[#1E634D]">{feedback}</p>
      )}

      {/* Interactive AD&D Barovia Location Selector */}
      <div className="mt-5 border-t border-[#EAE2D4] pt-5">
        <div
          className="flex flex-wrap items-center gap-1 border border-[#DDD3C2] bg-[#F7F2EA] p-1"
          role="tablist"
          aria-label="AD&D Barovia locations"
        >
          {baroviaLocations.map((loc) => {
            const active = loc.id === selectedLocation.id;
            return (
              <button
                key={loc.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedId(loc.id)}
                className={`px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#FFFDF9] font-semibold text-[#8C1D2F] shadow-[0_1px_2px_rgba(34,26,20,0.08)]"
                    : "text-[#5A4C3E] hover:text-[#221A14]"
                }`}
              >
                {loc.name}
              </button>
            );
          })}
        </div>

        <div className="mt-4 bg-[#F7F2EA] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5B4B]">
                <span className="font-semibold text-[#8C1D2F]">
                  {selectedLocation.sourceRef}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedLocation.region}</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#221A14]">
                  {selectedLocation.keyFigures}
                </span>
              </div>
              <h4 className="mt-1.5 font-display text-xl font-semibold text-[#221A14]">
                {selectedLocation.name}
              </h4>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onAddLeadLine(selectedLocation.hookPrompt);
                  setFeedback(
                    `Added "${selectedLocation.name}" hook to Leads queue.`
                  );
                }}
                className="inline-flex items-center gap-1 border border-[#CFC3AF] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#221A14] transition-colors hover:border-[#2C2119] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add to Leads</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAppendContext(
                    `${selectedLocation.name} (${selectedLocation.sourceRef} · ${selectedLocation.keyFigures}): ${selectedLocation.summary}`
                  );
                  setFeedback(
                    `Appended "${selectedLocation.name}" to Session Context.`
                  );
                }}
                className="border border-[#CFC3AF] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#5A4C3E] transition-colors hover:border-[#8C5319] hover:text-[#8C5319] whitespace-nowrap"
              >
                Append to Context
              </button>
            </div>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-[#463A2E]">
            {selectedLocation.summary}
          </p>
        </div>
      </div>
    </div>
  );
}

export function GryphonHillBrief({
  onLoadScenario,
  onAddLeadLine,
  onAppendContext,
}: LocationsAtlasProps) {
  const [selectedId, setSelectedId] = useState<string>("gryphon-hill-i10");
  const [feedback, setFeedback] = useState<string | null>(null);

  const externalLocations = useMemo(
    () => ADD_LOCATIONS.filter((loc) => loc.zoomLevel === 2),
    []
  );

  const selectedLocation =
    externalLocations.find((loc) => loc.id === selectedId) ??
    externalLocations[0];

  return (
    <div className="border border-[#DDD3C2] bg-[#FFFDF9] p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#214F7A]">
            AD&amp;D External Demiplanes &amp; Core · Outside Barovia
          </p>
          <h3 className="mt-1 font-display text-2xl font-semibold text-[#221A14]">
            Gryphon Hill, The Contraption &amp; AD&amp;D Core Locations
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onLoadScenario("gryphon-hill-merge");
              setFeedback("Loaded Gryphon Hill scenario into Triage Controls.");
            }}
            className="min-h-[38px] bg-[#2C2119] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF9] transition-colors hover:bg-[#3F3025] whitespace-nowrap"
          >
            Load Gryphon Hill Scenario
          </button>
          <button
            type="button"
            onClick={() => {
              onLoadScenario("core-crossroads");
              setFeedback("Loaded AD&D Core Passes scenario into Triage Controls.");
            }}
            className="min-h-[38px] border border-[#CFC3AF] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#221A14] transition-colors hover:border-[#2C2119] whitespace-nowrap"
          >
            Load Core Passes
          </button>
        </div>
      </div>

      {feedback && (
        <p className="mt-3 text-xs font-medium text-[#1E634D]">{feedback}</p>
      )}

      {/* Gryphon Hill Core Anchors */}
      <div className="mt-5 grid grid-cols-1 gap-6 border-t border-[#EAE2D4] pt-5 md:grid-cols-3">
        <div>
          <p className="text-xs font-semibold text-[#221A14]">
            External from Barovia (I10)
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5A4C3E]">
            Gryphon Hill stands outside Barovia above Mordentshire—an external
            Ravenloft focal point from AD&amp;D <em>I10</em>, never part of the
            5e Barovia valley map.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#221A14]">
            The Contraption &amp; Demiplane Merge
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5A4C3E]">
            Activation of the Contraption fractured the Mist boundary and drew
            two demiplanes into a strained merge, destabilizing roads, memories,
            and curses across both realms.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#221A14]">
            The Alchemist — Strahd&apos;s Light Side
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5A4C3E]">
            Encountered at Gryphon Hill during the merge: the Alchemist embodies
            Strahd von Zarovich&apos;s separated light side—distinct in demeanor,
            yet tethered to the curse gripping Barovia.
          </p>
        </div>
      </div>

      {/* Interactive AD&D External Locations Directory */}
      <div className="mt-6 border-t border-[#EAE2D4] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#221A14]">
            External AD&amp;D Demiplanes &amp; Core Locations
          </span>
          <span className="font-mono text-[11px] tabular-nums text-[#786959]">
            {externalLocations.length} indexed sites
          </span>
        </div>

        <div
          className="mt-3 flex flex-wrap items-center gap-1 border border-[#DDD3C2] bg-[#F7F2EA] p-1"
          role="tablist"
          aria-label="External AD&D Ravenloft locations"
        >
          {externalLocations.map((loc) => {
            const active = loc.id === selectedLocation.id;
            return (
              <button
                key={loc.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedId(loc.id)}
                className={`px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#FFFDF9] font-semibold text-[#214F7A] shadow-[0_1px_2px_rgba(34,26,20,0.08)]"
                    : "text-[#5A4C3E] hover:text-[#221A14]"
                }`}
              >
                {loc.name}
              </button>
            );
          })}
        </div>

        <div className="mt-4 bg-[#F7F2EA] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5B4B]">
                <span className="font-semibold text-[#214F7A]">
                  {selectedLocation.sourceRef}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedLocation.region}</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#221A14]">
                  {selectedLocation.keyFigures}
                </span>
              </div>
              <h4 className="mt-1.5 font-display text-xl font-semibold text-[#221A14]">
                {selectedLocation.name}
              </h4>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onAddLeadLine(selectedLocation.hookPrompt);
                  setFeedback(
                    `Added "${selectedLocation.name}" hook to Leads queue.`
                  );
                }}
                className="inline-flex items-center gap-1 border border-[#CFC3AF] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#221A14] transition-colors hover:border-[#2C2119] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add to Leads</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAppendContext(
                    `${selectedLocation.name} (${selectedLocation.sourceRef} · ${selectedLocation.keyFigures}): ${selectedLocation.summary}`
                  );
                  setFeedback(
                    `Appended "${selectedLocation.name}" to Session Context.`
                  );
                }}
                className="border border-[#CFC3AF] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#5A4C3E] transition-colors hover:border-[#8C5319] hover:text-[#8C5319] whitespace-nowrap"
              >
                Append to Context
              </button>
            </div>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-[#463A2E]">
            {selectedLocation.summary}
          </p>
        </div>
      </div>
    </div>
  );
}

interface VistaniTasquesBriefProps {
  onLoadScenario: (scenarioId: string) => void;
  onAppendContext: (snippet: string) => void;
}

export function VistaniTasquesBrief({
  onLoadScenario,
  onAppendContext,
}: VistaniTasquesBriefProps) {
  const [activeTasqueId, setActiveTasqueId] = useState<
    "manusa" | "kaldresh" | "boem"
  >("manusa");
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeTasque =
    VISTANI_TASQUES.find((t) => t.id === activeTasqueId) ?? VISTANI_TASQUES[0];

  return (
    <div className="border border-[#DDD3C2] bg-[#FFFDF9] p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#5D306B]">
            AD&amp;D Van Richten Canon · Unknown Forge / Home · Three Tasques
          </p>
          <h3 className="mt-1 font-display text-2xl font-semibold text-[#221A14]">
            Vistani Canon, Three Tasques &amp; Zarovan Tarot
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onLoadScenario("manusa-timeslip");
              setFeedback(
                "Loaded Zarovan & Manusa scenario into Triage Controls."
              );
            }}
            className="min-h-[38px] bg-[#2C2119] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF9] transition-colors hover:bg-[#3F3025] whitespace-nowrap"
          >
            Load Zarovan Scenario
          </button>
          <button
            type="button"
            onClick={() => {
              onAppendContext(
                `${activeTasque.name} (${activeTasque.tribes.join(", ")}): ${activeTasque.tarotNote} Canon note: The Vistani are travelers from an unknown home/forge across three tasques—never generalize them except that the Vistani know the Mists.`
              );
              setFeedback(`Appended ${activeTasque.name} notes to Context.`);
            }}
            className="inline-flex min-h-[38px] items-center gap-1 border border-[#CFC3AF] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#221A14] transition-colors hover:border-[#2C2119] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Append Tasque Notes</span>
          </button>
        </div>
      </div>

      {feedback && (
        <p className="mt-3 text-xs font-medium text-[#1E634D]">{feedback}</p>
      )}

      {/* Three Foundational Canon Pillars */}
      <div className="mt-5 grid grid-cols-1 gap-6 border-t border-[#EAE2D4] pt-5 md:grid-cols-3">
        <div>
          <p className="text-xs font-semibold text-[#221A14]">
            One Universal Truth Only
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5A4C3E]">
            Travelers from an unknown &ldquo;forge&rdquo; or home beyond the
            demiplanes. Never claim &ldquo;the Vistani do X&rdquo;—not even that
            they set up camp the same way—save for one fact:{" "}
            <strong className="font-semibold text-[#221A14]">
              the Vistani know the Mists
            </strong>
            .
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#221A14]">
            Nightly Dance &amp; Stories
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5A4C3E]">
            Many perform dances and tell stories by firelight at night, yet
            whether this nocturnal celebration is earnest custom or pure facade
            to conceal deeper aims remains unknown.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#221A14]">
            Tarot, Zarovan &amp; Madam Eva
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5A4C3E]">
            Multiple Vistani utilize Tarot / Tarokka, though never all. Tarot is
            closely tied to the{" "}
            <strong className="font-semibold text-[#221A14]">Zarovan</strong>{" "}
            and select other groups, with{" "}
            <strong className="font-semibold text-[#221A14]">Madam Eva</strong>{" "}
            serving as Matriarch of the Zarovan.
          </p>
        </div>
      </div>

      {/* Interactive Three Tasques Selector */}
      <div className="mt-6 border-t border-[#EAE2D4] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[#221A14]">
            Three Tasques &amp; Groups Within Each
          </span>

          <div
            className="flex flex-wrap items-center gap-1 border border-[#DDD3C2] bg-[#F7F2EA] p-1"
            role="tablist"
            aria-label="Vistani tasques"
          >
            {VISTANI_TASQUES.map((tasque) => {
              const active = tasque.id === activeTasque.id;
              return (
                <button
                  key={tasque.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTasqueId(tasque.id)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? `bg-[#FFFDF9] font-semibold ${tasque.accentText} shadow-[0_1px_2px_rgba(34,26,20,0.08)]`
                      : "text-[#5A4C3E] hover:text-[#221A14]"
                  }`}
                >
                  {tasque.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 bg-[#F7F2EA] p-4 sm:grid-cols-3">
          <div>
            <span className="block text-[11px] font-medium text-[#786959]">
              Groups / Tribes Within
            </span>
            <p className="mt-1 text-xs font-semibold text-[#221A14]">
              {activeTasque.tribes.join(" · ")}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#5A4C3E]">
              {activeTasque.roleFocus}
            </p>
          </div>

          <div>
            <span className="block text-[11px] font-medium text-[#786959]">
              Tarot / Tarokka Practice
            </span>
            <p className="mt-1 text-xs leading-relaxed text-[#463A2E]">
              {activeTasque.tarotNote}
            </p>
          </div>

          <div>
            <span className="block text-[11px] font-medium text-[#786959]">
              Camp &amp; Variation Note
            </span>
            <p className="mt-1 text-xs leading-relaxed text-[#463A2E]">
              {activeTasque.customsNote}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
