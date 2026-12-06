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
  "Should the party make camp before attempting any major encounter tonight?",
  "Does entering Vallaki right now put Ireena or our allies in immediate danger?",
  "Is there enough daylight left to scout Old Bonegrinder and retreat safely?",
  "Would bartering with the Vistani camp compromise our standing in Vallaki?",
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
      className="border border-white/[0.08] bg-[#13161C] p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-[#F3F4F6]">
            Calibrated Yes / No Gate
          </h2>
          <p className="mt-1 text-sm text-[#9AA3B2]">
            Test a direct yes/no tactical question against your active session
            context and leads to get a calibrated probability reading.
          </p>
        </div>

        {checks.length > 0 && (
          <button
            type="button"
            onClick={onClearChecks}
            className="inline-flex items-center gap-1.5 text-xs text-[#8A93A3] transition-colors hover:text-[#EAECEF] whitespace-nowrap"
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
          placeholder="e.g., Should the party rest at the Vistani camp before dusk?"
          aria-label="Yes or no tactical question"
          className="min-h-[42px] flex-1 border border-white/[0.1] bg-[#0D0F13] px-3.5 py-2 text-sm text-[#EAECEF] placeholder-[#687182] focus:border-[#D4A15E] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isChecking}
          className="min-h-[42px] border border-[#D4A15E]/60 bg-[#D4A15E]/15 px-5 py-2 text-sm font-medium text-[#E6BA7C] transition-colors hover:bg-[#D4A15E]/25 disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A15E]"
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
            className="border border-white/[0.07] bg-[#0D0F13] px-2.5 py-1 text-left text-xs text-[#9AA3B2] transition-colors hover:border-[#D4A15E]/40 hover:text-[#EAECEF] disabled:opacity-50"
          >
            {sample}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 border border-rose-500/40 bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {checks.length > 0 && (
        <div className="mt-6 divide-y divide-white/[0.06] border-t border-white/[0.07]">
          {checks.map((item) => {
            const isYes = item.verdict === "Yes";
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#EAECEF]">
                    {item.question}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8A93A3]">
                    <span
                      className={`font-semibold ${
                        isYes ? "text-emerald-400" : "text-rose-400"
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
                  <div className="flex justify-between font-mono text-[11px] tabular-nums text-[#8A93A3]">
                    <span>No</span>
                    <span>Yes</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full bg-white/[0.08]">
                    <div
                      className={`h-full ${
                        isYes ? "bg-emerald-400" : "bg-rose-400"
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
