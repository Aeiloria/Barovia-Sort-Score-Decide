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
  "Vistani Manusa tasque and time-travel Mistways in Ravenloft",
  "Tarokka High Deck symbolism for Madam Eva readings",
  "Barovia 351 BC wedding night timeline and Tatyana's reincarnations",
  "Darkon and Azalin Rex border shifts into Barovia",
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
      className="border border-[#E2E6EC] bg-white p-6 sm:p-7"
    >
      <div>
        <h2 className="text-2xl font-semibold text-[#111418]">
          Ravenloft &amp; Manusa Lore Brief
        </h2>
        <p className="mt-1 text-sm text-[#525B68]">
          Run web-grounded lore lookups on Ravenloft domains, Vistani tasques,
          Tarokka symbolism, and Manusa time-travel hooks.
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
          placeholder="e.g., How do the Manusa Vistani navigate Mistways across centuries?"
          aria-label="Ravenloft lore research topic"
          className="min-h-[42px] flex-1 border border-[#D4DAE3] bg-white px-3.5 py-2 text-sm text-[#111418] placeholder-[#8A93A2] focus:border-[#9A5B13] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isResearching}
          className="min-h-[42px] bg-[#111418] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#252B36] disabled:opacity-60 whitespace-nowrap shrink-0"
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
            className="border border-[#E2E6EC] bg-[#F7F8FA] px-2.5 py-1 text-left text-xs text-[#454D59] transition-colors hover:border-[#9A5B13] hover:bg-white hover:text-[#111418] disabled:opacity-50"
          >
            {item}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
        >
          {errorMsg}
        </div>
      )}

      {brief && (
        <div className="mt-6 border-t border-[#ECEFF4] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-semibold text-[#111418]">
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
              className="inline-flex items-center gap-1 border border-[#D4DAE3] bg-white px-2.5 py-1 text-xs font-medium text-[#111418] transition-colors hover:border-[#111418] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Append to Context</span>
            </button>
          </div>

          {copiedMsg && (
            <p className="mt-2 text-xs font-medium text-emerald-700">
              {copiedMsg}
            </p>
          )}

          <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#37404D]">
            {brief.summary}
          </div>

          {brief.sources.length > 0 && (
            <div className="mt-4 border-t border-[#ECEFF4] pt-3">
              <p className="text-xs font-semibold text-[#5E6775]">
                Cited Sources
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
                {brief.sources.map((src) => (
                  <li key={src.url}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#9A5B13] underline underline-offset-4 hover:text-[#6B3D08]"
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
