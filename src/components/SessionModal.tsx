import React, { useRef, useState } from "react";
import { Download, RotateCcw, Upload, X } from "lucide-react";
import type { SessionSnapshot } from "../lib/barovia";

interface SessionModalProps {
  isOpen: boolean;
  snapshot: SessionSnapshot;
  onClose: () => void;
  onImportSnapshot: (snapshot: SessionSnapshot) => void;
  onResetSession: () => void;
}

export function SessionModal({
  isOpen,
  snapshot,
  onClose,
  onImportSnapshot,
  onResetSession,
}: SessionModalProps) {
  const [importText, setImportText] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  function handleDownloadJson() {
    const json = JSON.stringify(snapshot, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `barovia-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatusMsg("Session snapshot downloaded.");
    setErrorMsg(null);
  }

  async function handleCopyJson() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(snapshot, null, 2));
      setStatusMsg("Session JSON copied to clipboard.");
      setErrorMsg(null);
    } catch {
      setErrorMsg("Unable to copy to clipboard in this browser.");
    }
  }

  function parseAndApply(raw: string) {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const parsed = JSON.parse(raw) as Partial<SessionSnapshot>;
      if (
        !parsed ||
        typeof parsed !== "object" ||
        typeof parsed.contextNotes !== "string" ||
        typeof parsed.rawEntriesText !== "string"
      ) {
        throw new Error(
          "Invalid snapshot format. Expected Barovia Ledger JSON."
        );
      }

      onImportSnapshot({
        version: 2,
        exportedAt: parsed.exportedAt || new Date().toISOString(),
        presetId: parsed.presetId || "survival-triage",
        weights: parsed.weights || snapshot.weights,
        contextNotes: parsed.contextNotes,
        rawEntriesText: parsed.rawEntriesText,
        drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
        chosenIds: Array.isArray(parsed.chosenIds) ? parsed.chosenIds : [],
        quickChecks: Array.isArray(parsed.quickChecks)
          ? parsed.quickChecks
          : [],
      });
      setImportText("");
      setStatusMsg("Session snapshot imported.");
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not parse snapshot JSON."
      );
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        parseAndApply(reader.result);
      }
    };
    reader.readAsText(file);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-modal-title"
    >
      <div className="w-full max-w-xl border border-white/[0.12] bg-[#13161C] divide-y divide-white/[0.08]">
        <div className="flex items-center justify-between px-6 py-4">
          <h2
            id="session-modal-title"
            className="text-2xl font-semibold text-[#F3F4F6]"
          >
            Session Snapshot
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close session modal"
            className="p-1.5 text-[#9AA3B2] transition-colors hover:text-[#EAECEF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <p className="text-xs font-medium text-[#DCE1EA]">
              Export current campaign state
            </p>
            <p className="mt-1 text-xs text-[#8A93A3]">
              Saves your active preset, custom weights, session notes, evaluated
              leads, chosen paths, and yes/no checks.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex min-h-[40px] items-center gap-2 bg-[#D4A15E] px-4 py-2 text-xs font-semibold text-[#0D0F13] transition-colors hover:bg-[#E2B472] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download JSON</span>
              </button>
              <button
                type="button"
                onClick={handleCopyJson}
                className="min-h-[40px] border border-white/[0.12] bg-[#0D0F13] px-4 py-2 text-xs font-medium text-[#EAECEF] transition-colors hover:border-white/[0.25] whitespace-nowrap"
              >
                Copy JSON
              </button>
            </div>
          </div>

          <div className="border-t border-white/[0.07] pt-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#DCE1EA]">
                Import saved snapshot
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E6BA7C] hover:text-[#F3D19C]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload .json file</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
            <textarea
              rows={4}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Or paste exported Barovia Ledger JSON here..."
              className="mt-2.5 w-full border border-white/[0.1] bg-[#0D0F13] px-3 py-2 font-mono text-xs text-[#EAECEF] placeholder-[#687182] focus:border-[#D4A15E] focus:outline-none"
            />
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={!importText.trim()}
                onClick={() => parseAndApply(importText)}
                className="min-h-[38px] border border-[#D4A15E]/60 bg-[#D4A15E]/15 px-4 py-1.5 text-xs font-medium text-[#E6BA7C] transition-colors hover:bg-[#D4A15E]/25 disabled:opacity-40 whitespace-nowrap"
              >
                Import Pasted JSON
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetSession();
                  onClose();
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:text-rose-200 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Session</span>
              </button>
            </div>
          </div>

          {statusMsg && (
            <p className="text-xs text-emerald-400">{statusMsg}</p>
          )}
          {errorMsg && (
            <p role="alert" className="text-xs text-rose-300">
              {errorMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
