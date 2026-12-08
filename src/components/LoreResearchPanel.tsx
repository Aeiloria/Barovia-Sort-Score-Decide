import React, { useState } from "react";
import { ExternalLink, Plus } from "lucide-react";

interface LoreResearchPanelProps {
  contextNotes: string;
  onAppendContext: (snippet: string) => void;
}

interface ResearchBrief {
  topic: string;
  summary: string;
  sources: Array<{ title: string; url: string }>;
  researchedAt: string;
}

const SUGGESTED_TOPICS = [
  "AD&D Vampire of the Mists: Anna's Asylum in Barovia where Anna (Tatyana) met Jander Sunstar",
  "AD&D I10 House on Gryphon Hill: the Contraption, demiplane merge, and the Alchemist (Strahd's light side)",
  "AD&D 2e Core geography: Immol, Teufeldorf, Forlorn, Mordentshire, Darkon, Invidia, and Sithicus",
  "AD&D Van Richten's Guide to the Vistani: the three tasques, Zarovan Matriarch Madam Eva, and Tarot",
];

export function LoreResearchPanel({
  contextNotes,
  onAppendContext,
}: LoreResearchPanelProps) {
  const [topic, setTopic] = useState("");
  const [brief, setBrief] = useState<ResearchBrief | null>(null);
  const [isResearching, setIsResearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  async function runResearch(overrideTopic?: string) {
    const effective = (overrideTopic ?? topic).trim();
    if (effective.length < 3) {
      setErrorMsg("Enter a Ravenloft, Vistani, Tarokka, or Manusa topic.");
      return;
    }

    setErrorMsg(null);
    setCopiedMsg(null);
    setIsResearching(true);
    try {
      const res = await fetch("/api/lore-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: effective, contextNotes }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Lore lookup failed.");
      }
      setBrief(data as ResearchBrief);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not complete lore research."
      );
    } finally {
      setIsResearching(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runResearch();
  }

  return (
    <section
      id="lore-research"
      className="border border-[#DDD3C2] bg-[#FFFDF9] p-6 sm:p-7"
    >
      <div>
        <h3 className="font-display text-2xl font-semibold text-[#221A14]">
          AD&amp;D Ravenloft &amp; External Demiplanes Lore Brief
        </h3>
        <p className="mt-1 text-sm text-[#5A4C3E]">
          Run web-grounded lore lookups using AD&amp;D 1e/2e Ravenloft as
          primary resource—covering Gryphon Hill, Anna&apos;s Asylum and Jander
          Sunstar, neighboring Core domains, and individual Vistani tasques.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-5 flex flex-col gap-3 sm:flex-row"
      >
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g., How did the Contraption on Gryphon Hill split Strahd and merge two demiplanes?"
          aria-label="Ravenloft lore research topic"
          className="min-h-[42px] flex-1 border border-[#CFC3AF] bg-[#FFFDF9] px-3.5 py-2 text-sm text-[#221A14] placeholder-[#8E7F6E] focus:border-[#8C5319] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isResearching}
          className="min-h-[42px] bg-[#2C2119] px-5 py-2 text-sm font-semibold text-[#FFFDF9] transition-colors hover:bg-[#3F3025] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {isResearching ? "Researching..." : "Research Lore"}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {SUGGESTED_TOPICS.map((item) => (
          <button
            key={item}
            type="button"
            disabled={isResearching}
            onClick={() => {
              setTopic(item);
              void runResearch(item);
            }}
            className="border border-[#DDD3C2] bg-[#F7F2EA] px-2.5 py-1 text-left text-xs text-[#463A2E] transition-colors hover:border-[#8C5319] hover:bg-[#FFFDF9] hover:text-[#221A14] disabled:opacity-50"
          >
            {item}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 border border-[#C98A92] bg-[#FAF0F1] px-3.5 py-2.5 text-xs text-[#7A1928]"
        >
          {errorMsg}
        </div>
      )}

      {brief && (
        <div className="mt-6 border-t border-[#EAE2D4] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-semibold text-[#221A14]">
              {brief.topic}
            </h3>
            <button
              type="button"
              onClick={() => {
                onAppendContext(
                  `Lore Brief (${brief.topic}): ${brief.summary.slice(0, 420)}`
                );
                setCopiedMsg("Brief appended to Session Context.");
              }}
              className="inline-flex items-center gap-1 border border-[#CFC3AF] bg-[#FFFDF9] px-2.5 py-1 text-xs font-medium text-[#221A14] transition-colors hover:border-[#221A14] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Append to Context</span>
            </button>
          </div>

          {copiedMsg && (
            <p className="mt-2 text-xs font-medium text-[#1E634D]">
              {copiedMsg}
            </p>
          )}

          <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#463A2E]">
            {brief.summary}
          </div>

          {brief.sources.length > 0 && (
            <div className="mt-4 border-t border-[#EAE2D4] pt-3">
              <p className="text-xs font-semibold text-[#6B5B4B]">
                Cited Sources
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
                {brief.sources.map((src) => (
                  <li key={src.url}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#8C5319] underline underline-offset-4 hover:text-[#66390C]"
                    >
                      <span className="max-w-[260px] truncate">{src.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
