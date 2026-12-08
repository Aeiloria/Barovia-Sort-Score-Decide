import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { formatPct, type QuickCheckResult } from "../lib/barovia";

interface QuickCheckPanelProps {
  contextNotes: string;
  entries: string[];
  checks: QuickCheckResult[];
  onAddCheck: (result: QuickCheckResult) => void;
  onClearChecks: () => void;
}

const SAMPLE_QUESTIONS = [
  "Is it safe to enter Anna's Asylum tonight while searching for Jander Sunstar's trail?",
  "Can we trust the Alchemist's counsel regarding Gryphon Hill's Contraption merge?",
  "Should the party make camp in Immol before crossing the Balinok pass toward Forlorn?",
  "Would bartering with the Zarovan caravan at Tser Pool draw unwanted attention from Strahd?",
];

export function QuickCheckPanel({
  contextNotes,
  entries,
  checks,
  onAddCheck,
  onClearChecks,
}: QuickCheckPanelProps) {
  const [question, setQuestion] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function runCheck(qText: string) {
    const trimmed = qText.trim();
    if (trimmed.length < 5) {
      setErrorMsg("Enter a closed-ended yes/no campaign question.");
      return;
    }

    setErrorMsg(null);
    setIsChecking(true);

    try {
      const res = await fetch("/api/quick-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          contextNotes,
          entries,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Quick check failed.");
      }
      onAddCheck(data as QuickCheckResult);
      setQuestion("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not run yes/no check."
      );
    } finally {
      setIsChecking(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runCheck(question);
  }

  return (
    <section
      id="quick-checks"
      className="border border-[#DDD3C2] bg-[#FFFDF9] p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-[#221A14]">
            Calibrated Yes / No Gate
          </h2>
          <p className="mt-1 text-sm text-[#5A4C3E]">
            Test a direct yes/no tactical question against your active session
            context and leads to get a calibrated probability reading.
          </p>
        </div>

        {checks.length > 0 && (
          <button
            type="button"
            onClick={onClearChecks}
            className="inline-flex items-center gap-1.5 text-xs text-[#786959] transition-colors hover:text-[#221A14] whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear history</span>
          </button>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-5 flex flex-col gap-3 sm:flex-row"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g., Should the party seek shelter near the Zarovan caravan before dusk?"
          aria-label="Yes or no tactical question"
          className="min-h-[42px] flex-1 border border-[#CFC3AF] bg-[#FFFDF9] px-3.5 py-2 text-sm text-[#221A14] placeholder-[#8E7F6E] focus:border-[#8C5319] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isChecking}
          className="min-h-[42px] border border-[#2C2119] bg-[#2C2119] px-5 py-2 text-sm font-medium text-[#FFFDF9] transition-colors hover:bg-[#3F3025] disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5319]"
        >
          {isChecking ? "Checking..." : "Run Check"}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {SAMPLE_QUESTIONS.map((sample) => (
          <button
            key={sample}
            type="button"
            disabled={isChecking}
            onClick={() => {
              setQuestion(sample);
              void runCheck(sample);
            }}
            className="border border-[#DDD3C2] bg-[#F7F2EA] px-2.5 py-1 text-left text-xs text-[#463A2E] transition-colors hover:border-[#8C5319] hover:bg-[#FFFDF9] hover:text-[#221A14] disabled:opacity-50"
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

      {checks.length > 0 && (
        <div className="mt-6 divide-y divide-[#EAE2D4] border-t border-[#EAE2D4]">
          {checks.map((item) => {
            const isYes = item.verdict === "Yes";
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#221A14]">
                    {item.question}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6B5B4B]">
                    <span
                      className={`font-semibold ${
                        isYes ? "text-[#1E634D]" : "text-[#8C1D2F]"
                      }`}
                    >
                      {item.verdict}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      P(yes) {formatPct(item.probability)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Confidence {formatPct(item.confidence)}
                    </span>
                  </div>
                </div>

                <div className="w-full sm:w-44 shrink-0">
                  <div className="flex justify-between font-mono text-[11px] tabular-nums text-[#786959]">
                    <span>No</span>
                    <span>Yes</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full bg-[#ECE5D8]">
                    <div
                      className={`h-full ${
                        isYes ? "bg-[#236B54]" : "bg-[#8F2233]"
                      }`}
                      style={{
                        width: `${Math.round(item.probability * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
