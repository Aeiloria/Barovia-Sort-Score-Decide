import React, { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import {
  FileDown,
  FolderOpen,
  LogOut,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import type { SessionSnapshot } from "../lib/barovia";
import {
  clearCachedAccessToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from "../lib/googleAuth";
import {
  createDriveLedgerFile,
  deleteDriveFile,
  describeDriveFileType,
  DriveAuthExpiredError,
  type DriveFileFilter,
  type DriveFileItem,
  listDriveFiles,
  readDriveFileText,
  updateDriveLedgerFile,
} from "../lib/googleDrive";

interface GoogleDrivePanelProps {
  snapshot: SessionSnapshot;
  onImportSnapshot: (snapshot: SessionSnapshot) => void;
  onImportContextText: (text: string) => void;
  onImportLeadLines: (linesText: string) => void;
}

type PendingAction =
  | {
      kind: "overwrite";
      file: DriveFileItem;
    }
  | {
      kind: "delete";
      file: DriveFileItem;
    };

function isJsonFile(file: DriveFileItem): boolean {
  return (
    file.mimeType === "application/json" ||
    file.name.toLowerCase().endsWith(".json")
  );
}

export function GoogleDrivePanel({
  snapshot,
  onImportSnapshot,
  onImportContextText,
  onImportLeadLines,
}: GoogleDrivePanelProps) {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [filter, setFilter] = useState<DriveFileFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isFetchingFiles, setIsFetchingFiles] = useState(false);

  const [saveFileName, setSaveFileName] = useState(
    `barovia-ledger-${new Date().toISOString().slice(0, 10)}.json`
  );
  const [linkedFile, setLinkedFile] = useState<DriveFileItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isSavingNew, setIsSavingNew] = useState(false);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null
  );

  const fetchFiles = useCallback(
    async (
      activeFilter: DriveFileFilter = filter,
      activeQuery: string = searchQuery
    ) => {
      const token = getAccessToken();
      if (!token) {
        setNeedsAuth(true);
        return;
      }

      setIsFetchingFiles(true);
      setErrorMsg(null);
      try {
        const list = await listDriveFiles(token, activeFilter, activeQuery);
        setFiles(list);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          clearCachedAccessToken();
          setNeedsAuth(true);
        }
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Could not load Google Drive files."
        );
      } finally {
        setIsFetchingFiles(false);
      }
    },
    [filter, searchQuery]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser) => {
        setUser(authedUser);
        setNeedsAuth(false);
      },
      () => {
        setNeedsAuth(true);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!needsAuth && getAccessToken()) {
      void fetchFiles(filter, searchQuery);
    }
  }, [needsAuth, filter, fetchFiles, searchQuery]);

  async function handleSignIn() {
    setIsLoggingIn(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setNeedsAuth(false);
      setStatusMsg(`Connected to Google Drive as ${result.user.email || result.user.displayName}.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Google sign-in was cancelled or failed."
      );
    } finally {
      setIsLoggingIn(false);
    }
  }

  async function handleSignOut() {
    await logout();
    setUser(null);
    setNeedsAuth(true);
    setFiles([]);
    setLinkedFile(null);
    setStatusMsg(null);
    setErrorMsg(null);
  }

  async function handleSaveNew(e: React.FormEvent) {
    e.preventDefault();
    const token = getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }

    setIsSavingNew(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const created = await createDriveLedgerFile(token, saveFileName, snapshot);
      setLinkedFile(created);
      setStatusMsg(`Saved "${created.name}" to Google Drive.`);
      await fetchFiles();
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        clearCachedAccessToken();
        setNeedsAuth(true);
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to save snapshot to Google Drive."
      );
    } finally {
      setIsSavingNew(false);
    }
  }

  async function handleLoadFile(
    file: DriveFileItem,
    mode: "snapshot" | "context" | "leads"
  ) {
    const token = getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }

    setBusyId(file.id);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const content = await readDriveFileText(token, file);
      if (mode === "snapshot") {
        const parsed = JSON.parse(content) as Partial<SessionSnapshot>;
        if (
          !parsed ||
          typeof parsed !== "object" ||
          typeof parsed.contextNotes !== "string" ||
          typeof parsed.rawEntriesText !== "string"
        ) {
          throw new Error(
            `"${file.name}" is not a Barovia Ledger snapshot JSON file.`
          );
        }
        onImportSnapshot({
          version: 2,
          exportedAt: parsed.exportedAt || new Date().toISOString(),
          presetId: parsed.presetId || "survival-triage",
          campaignPhase: parsed.campaignPhase,
          weights: parsed.weights || snapshot.weights,
          contextNotes: parsed.contextNotes,
          rawEntriesText: parsed.rawEntriesText,
          drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
          chosenIds: Array.isArray(parsed.chosenIds) ? parsed.chosenIds : [],
          quickChecks: Array.isArray(parsed.quickChecks)
            ? parsed.quickChecks
            : [],
        });
        setLinkedFile(file);
        setSaveFileName(file.name);
        setStatusMsg(`Loaded ledger snapshot from "${file.name}".`);
      } else if (mode === "context") {
        const cleaned = content.trim();
        if (!cleaned) {
          throw new Error(`"${file.name}" is empty.`);
        }
        onImportContextText(cleaned);
        setStatusMsg(
          `Loaded "${file.name}" into Session & Mist Context.`
        );
      } else {
        const lines = content
          .split(/\r?\n/)
          .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").trim())
          .filter(Boolean);
        if (lines.length === 0) {
          throw new Error(`No lines found in "${file.name}".`);
        }
        onImportLeadLines(lines.slice(0, 15).join("\n"));
        setStatusMsg(
          `Imported ${Math.min(lines.length, 15)} lead(s) from "${file.name}".`
        );
      }
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        clearCachedAccessToken();
        setNeedsAuth(true);
      }
      setErrorMsg(
        err instanceof Error ? err.message : `Could not read "${file.name}".`
      );
    } finally {
      setBusyId(null);
    }
  }

  async function executeConfirmedAction() {
    if (!pendingAction) return;
    const token = getAccessToken();
    if (!token) {
      setPendingAction(null);
      setNeedsAuth(true);
      return;
    }

    const action = pendingAction;
    setPendingAction(null);
    setBusyId(action.file.id);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      if (action.kind === "overwrite") {
        const updated = await updateDriveLedgerFile(
          token,
          action.file.id,
          action.file.name,
          snapshot
        );
        setLinkedFile(updated);
        setStatusMsg(`Updated "${updated.name}" in Google Drive.`);
        await fetchFiles();
      } else if (action.kind === "delete") {
        await deleteDriveFile(token, action.file.id);
        if (linkedFile?.id === action.file.id) {
          setLinkedFile(null);
        }
        setStatusMsg(`Deleted "${action.file.name}" from Google Drive.`);
        await fetchFiles();
      }
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        clearCachedAccessToken();
        setNeedsAuth(true);
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Google Drive update failed."
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      id="google-drive"
      className="border border-[#DDD3C2] bg-[#FFFDF9] p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#221A14]">
            Google Drive Sync
          </h2>
          <p className="mt-1 text-sm text-[#5A4C3E]">
            Save and load Barovia Ledger snapshots in Google Drive, or pull
            session notes and rumor lists directly from Google Docs and text
            files.
          </p>
        </div>

        {!needsAuth && user && (
          <div className="flex items-center gap-3 text-xs text-[#5A4C3E]">
            <span className="max-w-[200px] truncate font-medium text-[#221A14]">
              {user.email || user.displayName}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 border border-[#CFC3AF] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#463A2E] transition-colors hover:border-[#221A14] hover:text-[#221A14] whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        )}
      </div>

      {needsAuth ? (
        <div className="mt-5 flex flex-col gap-4 border-t border-[#EAE2D4] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-lg text-xs leading-relaxed text-[#6B5B4B]">
            Connect your Google account to browse campaign notes, import Google
            Docs into your triage queue, and archive Barovia session ledgers to
            Drive.
          </p>

          {/* Official-style Sign in with Google button */}
          <button
            type="button"
            onClick={handleSignIn}
            disabled={isLoggingIn}
            className="inline-flex min-h-[42px] items-center justify-center gap-3 rounded border border-[#747775] bg-white px-4 py-2 text-sm font-medium text-[#1F1F1F] transition-colors hover:bg-[#F7F8FA] disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
          >
            <svg
              version="1.1"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 48 48"
              className="h-[18px] w-[18px] shrink-0"
              aria-hidden="true"
            >
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
              <path fill="none" d="M0 0h48v48H0z" />
            </svg>
            <span>
              {isLoggingIn ? "Signing in..." : "Sign in with Google"}
            </span>
          </button>
        </div>
      ) : (
        <div className="mt-5 space-y-5 border-t border-[#EAE2D4] pt-5">
          {/* Save Snapshot to Google Drive */}
          <form
            onSubmit={handleSaveNew}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label
                htmlFor="drive-save-filename"
                className="block text-xs font-medium text-[#221A14]"
              >
                Save current session snapshot to Drive
              </label>
              <input
                id="drive-save-filename"
                type="text"
                value={saveFileName}
                onChange={(e) => setSaveFileName(e.target.value)}
                placeholder="barovia-session.json"
                className="mt-1.5 min-h-[40px] w-full border border-[#CFC3AF] bg-[#FFFDF9] px-3 py-2 font-mono text-xs text-[#221A14] placeholder-[#8E7F6E] focus:border-[#8C5319] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="submit"
                disabled={isSavingNew}
                className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#2C2119] px-4 py-2 text-xs font-semibold text-[#FFFDF9] transition-colors hover:bg-[#3F3025] disabled:opacity-60 whitespace-nowrap"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isSavingNew ? "Saving..." : "Save New File"}</span>
              </button>

              {linkedFile && (
                <button
                  type="button"
                  disabled={busyId === linkedFile.id}
                  onClick={() =>
                    setPendingAction({ kind: "overwrite", file: linkedFile })
                  }
                  className="min-h-[40px] border border-[#8C5319] bg-[#8C5319]/10 px-3.5 py-2 text-xs font-semibold text-[#7A440E] transition-colors hover:bg-[#8C5319]/20 disabled:opacity-50 whitespace-nowrap"
                >
                  Update Linked File
                </button>
              )}
            </div>
          </form>

          {linkedFile && (
            <p className="text-xs text-[#6B5B4B]">
              Linked Drive file:{" "}
              <span className="font-mono font-medium text-[#221A14]">
                {linkedFile.name}
              </span>
            </p>
          )}

          {/* Filter & Search Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE2D4] pt-4">
            <div
              className="flex items-center gap-1 border border-[#DDD3C2] bg-[#F7F2EA] p-1"
              role="tablist"
              aria-label="Google Drive file filter"
            >
              {(
                [
                  { id: "all", label: "All Campaign Files" },
                  { id: "ledgers", label: "Saved Ledgers" },
                  { id: "notes", label: "Docs & Notes" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    filter === tab.id
                      ? "bg-[#FFFDF9] text-[#8C5319] shadow-[0_1px_2px_rgba(34,26,20,0.08)]"
                      : "text-[#5A4C3E] hover:text-[#221A14]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-1 items-center gap-2 min-w-[220px]">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A7B6A]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Drive files by name..."
                  aria-label="Search Google Drive files"
                  className="w-full border border-[#CFC3AF] bg-[#FFFDF9] py-1.5 pl-8 pr-3 text-xs text-[#221A14] placeholder-[#8E7F6E] focus:border-[#8C5319] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => void fetchFiles()}
                disabled={isFetchingFiles}
                aria-label="Refresh Drive files"
                className="inline-flex min-h-[34px] items-center gap-1.5 border border-[#CFC3AF] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#463A2E] transition-colors hover:border-[#221A14] hover:text-[#221A14] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isFetchingFiles ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {statusMsg && (
            <p className="text-xs font-medium text-[#1E634D]">{statusMsg}</p>
          )}
          {errorMsg && (
            <div
              role="alert"
              className="border border-[#C98A92] bg-[#FAF0F1] px-3.5 py-2.5 text-xs text-[#7A1928]"
            >
              {errorMsg}
            </div>
          )}

          {/* File List */}
          {isFetchingFiles && files.length === 0 ? (
            <div className="space-y-2 py-2 animate-pulse">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 bg-[#F2ECE1]" />
              ))}
            </div>
          ) : files.length === 0 ? (
            <div className="border border-[#EAE2D4] bg-[#F7F2EA] p-5 text-xs text-[#6B5B4B]">
              No matching Google Drive files found. Save your current ledger
              above or adjust your search filter.
            </div>
          ) : (
            <div className="divide-y divide-[#EAE2D4] border border-[#DDD3C2]">
              {files.map((file) => {
                const isJson = isJsonFile(file);
                const isBusy = busyId === file.id;
                const modifiedLabel = file.modifiedTime
                  ? new Date(file.modifiedTime).toLocaleDateString([], {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Unknown date";

                return (
                  <div
                    key={file.id}
                    className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#F7F2EA] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#221A14]">
                        {file.name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#786959]">
                        <span>{describeDriveFileType(file)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Modified {modifiedLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isJson ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleLoadFile(file, "snapshot")}
                            className="inline-flex items-center gap-1 border border-[#CFC3AF] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#221A14] transition-colors hover:border-[#221A14] disabled:opacity-50 whitespace-nowrap"
                          >
                            <FolderOpen
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Load Snapshot</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              setPendingAction({ kind: "overwrite", file })
                            }
                            className="border border-[#CFC3AF] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#8C5319] transition-colors hover:border-[#8C5319] disabled:opacity-50 whitespace-nowrap"
                          >
                            Overwrite
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleLoadFile(file, "context")}
                            className="inline-flex items-center gap-1 border border-[#CFC3AF] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#221A14] transition-colors hover:border-[#221A14] disabled:opacity-50 whitespace-nowrap"
                          >
                            <FileDown
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Use as Context</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleLoadFile(file, "leads")}
                            className="border border-[#CFC3AF] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#463A2E] transition-colors hover:border-[#221A14] hover:text-[#221A14] disabled:opacity-50 whitespace-nowrap"
                          >
                            Import as Leads
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          setPendingAction({ kind: "delete", file })
                        }
                        aria-label={`Delete ${file.name} from Google Drive`}
                        className="p-1.5 text-[#8A7B6A] transition-colors hover:text-[#8C1D2F] disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Mandatory Explicit Confirmation Dialog for Mutating / Destructive Drive Operations */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#221A14]/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-confirm-title"
        >
          <div className="w-full max-w-md border border-[#DDD3C2] bg-[#FFFDF9] shadow-lg">
            <div className="stained-glass-hairline w-full" aria-hidden="true" />
            <div className="p-6">
              <h3
                id="drive-confirm-title"
                className="font-display text-2xl font-semibold text-[#221A14]"
              >
                {pendingAction.kind === "delete"
                  ? "Delete Google Drive File?"
                  : "Overwrite Google Drive File?"}
              </h3>

              <p className="mt-2.5 text-sm leading-relaxed text-[#463A2E]">
                {pendingAction.kind === "delete" ? (
                  <>
                    Permanently delete{" "}
                    <strong className="font-semibold text-[#221A14]">
                      {pendingAction.file.name}
                    </strong>{" "}
                    from your Google Drive? This action cannot be undone.
                  </>
                ) : (
                  <>
                    Replace the contents of{" "}
                    <strong className="font-semibold text-[#221A14]">
                      {pendingAction.file.name}
                    </strong>{" "}
                    in your Google Drive with your current Barovia Ledger session?
                  </>
                )}
              </p>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  className="min-h-[40px] border border-[#CFC3AF] bg-[#FFFDF9] px-4 py-2 text-xs font-medium text-[#463A2E] transition-colors hover:border-[#221A14] hover:text-[#221A14] whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void executeConfirmedAction()}
                  className={`min-h-[40px] px-4 py-2 text-xs font-semibold text-[#FFFDF9] transition-colors whitespace-nowrap ${
                    pendingAction.kind === "delete"
                      ? "bg-[#8F2233] hover:bg-[#731A28]"
                      : "bg-[#2C2119] hover:bg-[#3F3025]"
                  }`}
                >
                  {pendingAction.kind === "delete"
                    ? "Confirm Delete"
                    : "Confirm Overwrite"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
