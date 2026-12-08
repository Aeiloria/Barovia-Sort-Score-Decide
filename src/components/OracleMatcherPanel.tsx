import React, { useMemo, useRef, useState } from "react";
import { ImagePlus, Plus, Search, X } from "lucide-react";
import type { EvaluatedLeadDraft } from "../lib/barovia";
import {
  type LoreCategory,
  ORACLE_CORPUS,
  type OracleCorpusEntry,
} from "../lib/oracleCorpus";

interface OracleMatcherPanelProps {
  activeDrafts: EvaluatedLeadDraft[];
  onAddLeadLine: (line: string) => void;
  onAppendContext: (snippet: string) => void;
}

interface RankedMatchItem {
  id: string;
  zoomLabel: string;
  title: string;
  category: LoreCategory | "Active Lead";
  subtitle: string;
  summary: string;
  hookPrompt: string;
  similarity: number;
}

const SAMPLE_QUERIES = [
  "Anna's Asylum in Barovia where Anna (Tatyana) was imprisoned and met Jander Sunstar",
  "Gryphon Hill Contraption merging two demiplanes and meeting the Alchemist",
  "Zarovan Tarot reading by Matriarch Madam Eva on Strahd's curse",
  "Crossing southern AD&D Barovia past Immol and Teufeldorf toward Forlorn or Invidia",
];

const CATEGORY_FILTERS: Array<"All" | LoreCategory | "Active Lead"> = [
  "All",
  "Barovia & Curse",
  "Gryphon Hill & Demiplanes",
  "Vistani Tasques & Home",
  "Zarovan & Tarot",
  "Manusa & Time Travel",
  "Active Lead",
];

function categoryGlassTone(cat: LoreCategory | "Active Lead"): {
  text: string;
  bar: string;
} {
  switch (cat) {
    case "Barovia & Curse":
      return { text: "text-[#8C1D2F]", bar: "bg-[#8F2233]" };
    case "Gryphon Hill & Demiplanes":
      return { text: "text-[#214F7A]", bar: "bg-[#245685]" };
    case "Vistani Tasques & Home":
      return { text: "text-[#1E634D]", bar: "bg-[#236B54]" };
    case "Zarovan & Tarot":
      return { text: "text-[#8F5312]", bar: "bg-[#C27D21]" };
    case "Manusa & Time Travel":
      return { text: "text-[#5D306B]", bar: "bg-[#663775]" };
    case "Active Lead":
      return { text: "text-[#8C5319]", bar: "bg-[#8C5319]" };
  }
}

export function OracleMatcherPanel({
  activeDrafts,
  onAddLeadLine,
  onAppendContext,
}: OracleMatcherPanelProps) {
  const [query, setQuery] = useState("");
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string>("");
  const [imageMimeType, setImageMimeType] = useState<string>("image/jpeg");
  const [imageFileName, setImageFileName] = useState<string>("");

  const [categoryFilter, setCategoryFilter] = useState<
    "All" | LoreCategory | "Active Lead"
  >("All");
  const [matches, setMatches] = useState<RankedMatchItem[]>([]);
  const [isMatching, setIsMatching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allCandidates = useMemo(() => {
    const corpusItems: Array<
      Omit<RankedMatchItem, "similarity"> & { embedText: string }
    > = ORACLE_CORPUS.map((entry: OracleCorpusEntry) => ({
      id: entry.id,
      zoomLabel: `Zoom 0${entry.zoomLevel}`,
      title: entry.title,
      category: entry.category,
      subtitle: entry.subtitle,
      summary: entry.summary,
      hookPrompt: entry.hookPrompt,
      embedText: `${entry.title} (Zoom ${entry.zoomLevel} · ${entry.category} — ${entry.subtitle}): ${entry.summary}`,
    }));

    const leadItems: Array<
      Omit<RankedMatchItem, "similarity"> & { embedText: string }
    > = activeDrafts.map((lead) => ({
      id: `active-${lead.id}`,
      zoomLabel: "Zoom 01",
      title: lead.title,
      category: "Active Lead" as const,
      subtitle: `${lead.bucket} · Active session lead`,
      summary: `${lead.rationale} Watchout: ${lead.watchout}`,
      hookPrompt: lead.rawText,
      embedText: `${lead.title} (${lead.bucket}): ${lead.rawText}. ${lead.rationale}`,
    }));

    return [...corpusItems, ...leadItems];
  }, [activeDrafts]);

  const visibleMatches = useMemo(() => {
    if (categoryFilter === "All") return matches;
    return matches.filter((m) => m.category === categoryFilter);
  }, [matches, categoryFilter]);

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg("Please choose an image smaller than 4 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      setImagePreviewUrl(reader.result);
      const commaIdx = reader.result.indexOf(",");
      setImageBase64(commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : "");
      setImageMimeType(file.type || "image/jpeg");
      setImageFileName(file.name);
      setErrorMsg(null);
    };
    reader.readAsDataURL(file);
  }

  function clearImage() {
    setImagePreviewUrl(null);
    setImageBase64("");
    setImageFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function runSemanticMatch(overrideQuery?: string) {
    const effectiveQuery =
      typeof overrideQuery === "string" ? overrideQuery.trim() : query.trim();

    if (!effectiveQuery && !imageBase64) {
      setErrorMsg(
        "Enter a campaign theme, omen, or tarot description—or upload a card/map image."
      );
      return;
    }

    setErrorMsg(null);
    setAddedFeedback(null);
    setIsMatching(true);

    try {
      const res = await fetch("/api/semantic-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: effectiveQuery,
          imageBase64: imageBase64 || undefined,
          imageMimeType: imageBase64 ? imageMimeType : undefined,
          candidates: allCandidates.map((c) => ({
            id: c.id,
            text: c.embedText,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Semantic match failed.");
      }

      const candidateMap = new Map(allCandidates.map((c) => [c.id, c]));
      const ranked: RankedMatchItem[] = [];
      for (const m of (data.matches ?? []) as Array<{
        id: string;
        similarity: number;
      }>) {
        const meta = candidateMap.get(m.id);
        if (meta) {
          ranked.push({
            id: meta.id,
            zoomLabel: meta.zoomLabel,
            title: meta.title,
            category: meta.category,
            subtitle: meta.subtitle,
            summary: meta.summary,
            hookPrompt: meta.hookPrompt,
            similarity: m.similarity,
          });
        }
      }
      setMatches(ranked);
      setCategoryFilter("All");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to run semantic match."
      );
    } finally {
      setIsMatching(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runSemanticMatch();
  }

  return (
    <section
      id="oracle-matcher"
      className="border border-[#DDD3C2] bg-[#FFFDF9] p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#221A14]">
            Zarovan Tarot, Tasque &amp; Demiplane Semantic Match
          </h3>
          <p className="mt-1 text-sm text-[#5A4C3E]">
            Match an omen, Tarot spread, or uploaded card/map image across all
            three cosmological zoom levels—Barovia, Gryphon Hill, and Vistani
            tasques &amp; Zarovan lore—by cosine similarity.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#786959]">
          {allCandidates.length} indexed entries
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A7B6A]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Describe a tarot draw, Vistani omen, Ravenloft domain, or time paradox..."
              aria-label="Semantic oracle search query"
              className="min-h-[42px] w-full border border-[#CFC3AF] bg-[#FFFDF9] py-2 pl-9 pr-3 text-sm text-[#221A14] placeholder-[#8E7F6E] focus:border-[#8C5319] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[42px] items-center gap-1.5 border border-[#CFC3AF] bg-[#FFFDF9] px-3.5 py-2 text-xs font-medium text-[#463A2E] transition-colors hover:border-[#2C2119] hover:text-[#221A14] whitespace-nowrap"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              <span>{imageBase64 ? "Change Image" : "Upload Card / Map"}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageSelect}
              className="hidden"
            />

            <button
              type="submit"
              disabled={isMatching}
              className="min-h-[42px] bg-[#2C2119] px-5 py-2 text-sm font-semibold text-[#FFFDF9] transition-colors hover:bg-[#3F3025] disabled:opacity-60 whitespace-nowrap"
            >
              {isMatching ? "Matching..." : "Match Lore"}
            </button>
          </div>
        </div>

        {imagePreviewUrl && (
          <div className="flex items-center justify-between gap-3 border border-[#DDD3C2] bg-[#F7F2EA] px-3 py-2 text-xs">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={imagePreviewUrl}
                alt="Uploaded tarot or map reference"
                className="h-10 w-10 object-cover border border-[#CFC3AF] shrink-0"
              />
              <span className="truncate font-medium text-[#221A14]">
                {imageFileName}
              </span>
            </div>
            <button
              type="button"
              onClick={clearImage}
              aria-label="Remove uploaded image"
              className="p-1 text-[#786959] hover:text-[#221A14]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </form>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {SAMPLE_QUERIES.map((sample) => (
          <button
            key={sample}
            type="button"
            disabled={isMatching}
            onClick={() => {
              setQuery(sample);
              void runSemanticMatch(sample);
            }}
            className="border border-[#DDD3C2] bg-[#F7F2EA] px-2.5 py-1 text-left text-xs text-[#4F4235] transition-colors hover:border-[#8C5319] hover:bg-[#FFFDF9] hover:text-[#221A14] disabled:opacity-50"
          >
            {sample}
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

      {addedFeedback && (
        <p className="mt-3 text-xs font-medium text-[#1E634D]">
          {addedFeedback}
        </p>
      )}

      {matches.length > 0 && (
        <div className="mt-6 space-y-4 border-t border-[#EAE2D4] pt-5">
          <div
            className="flex flex-wrap items-center gap-1 border border-[#DDD3C2] bg-[#F7F2EA] p-1"
            role="tablist"
            aria-label="Filter semantic matches by category"
          >
            {CATEGORY_FILTERS.map((cat) => {
              const activeTone =
                cat === "All" ? "text-[#8C5319]" : categoryGlassTone(cat).text;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={categoryFilter === cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? `bg-[#FFFDF9] font-semibold ${activeTone} shadow-[0_1px_2px_rgba(34,26,20,0.06)]`
                      : "text-[#5A4C3E] hover:text-[#221A14]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="divide-y divide-[#EAE2D4] border border-[#DDD3C2]">
            {visibleMatches.slice(0, 6).map((item, idx) => {
              const simPct = Math.max(
                0,
                Math.min(100, Math.round(item.similarity * 100))
              );
              const tone = categoryGlassTone(item.category);
              return (
                <article key={item.id} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5B4B]">
                        <span className="font-mono tabular-nums text-[#463A2E]">
                          #{idx + 1}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-[#786959]">
                          {item.zoomLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${tone.text}`}>
                          {item.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.subtitle}</span>
                      </div>
                      <h3 className="mt-1 font-display text-xl font-semibold text-[#221A14]">
                        {item.title}
                      </h3>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono text-base font-semibold tabular-nums text-[#221A14]">
                        {item.similarity.toFixed(3)}
                      </div>
                      <div className="text-[11px] text-[#786959]">
                        Cosine ({simPct}%)
                      </div>
                    </div>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#4F4235]">
                    {item.summary}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="h-1.5 w-40 bg-[#ECE5D8]">
                      <div
                        className={`h-full ${tone.bar}`}
                        style={{ width: `${simPct}%` }}
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      {item.category !== "Active Lead" && (
                        <button
                          type="button"
                          onClick={() => {
                            onAddLeadLine(item.hookPrompt);
                            setAddedFeedback(
                              `Added "${item.title}" hook to your Leads queue.`
                            );
                          }}
                          className="inline-flex items-center gap-1 border border-[#CFC3AF] bg-[#FFFDF9] px-2.5 py-1 text-xs font-medium text-[#221A14] transition-colors hover:border-[#2C2119] whitespace-nowrap"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add to Leads</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onAppendContext(`${item.title}: ${item.summary}`);
                          setAddedFeedback(
                            `Appended "${item.title}" to Session Context.`
                          );
                        }}
                        className="border border-[#CFC3AF] bg-[#FFFDF9] px-2.5 py-1 text-xs font-medium text-[#5A4C3E] transition-colors hover:border-[#8C5319] hover:text-[#8C5319] whitespace-nowrap"
                      >
                        Append to Context
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
