import type { SessionSnapshot } from "./barovia";

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

export type DriveFileFilter = "all" | "ledgers" | "notes";

const DRIVE_FILES_API = "https://www.googleapis.com/drive/v3/files";
const DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3/files";

export class DriveAuthExpiredError extends Error {
  constructor(message = "Google Drive session expired. Please sign in again.") {
    super(message);
    this.name = "DriveAuthExpiredError";
  }
}

async function handleDriveError(res: Response): Promise<never> {
  if (res.status === 401) {
    throw new DriveAuthExpiredError();
  }
  let detail = `Google Drive error (${res.status})`;
  try {
    const body = (await res.json()) as {
      error?: { message?: string };
    };
    if (body?.error?.message) {
      detail = body.error.message;
    }
  } catch {
    // Ignore JSON parsing failure on non-JSON error responses
  }
  throw new Error(detail);
}

function escapeDriveQuery(term: string): string {
  return term.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

export async function listDriveFiles(
  accessToken: string,
  filter: DriveFileFilter,
  searchQuery: string
): Promise<DriveFileItem[]> {
  const clauses: string[] = ["trashed = false"];

  if (filter === "ledgers") {
    clauses.push(
      "(mimeType = 'application/json' or name contains '.json')"
    );
  } else if (filter === "notes") {
    clauses.push(
      "(mimeType = 'application/vnd.google-apps.document' or mimeType = 'text/plain' or mimeType = 'text/markdown')"
    );
  } else {
    clauses.push(
      "(mimeType = 'application/json' or mimeType = 'application/vnd.google-apps.document' or mimeType = 'text/plain' or mimeType = 'text/markdown' or name contains '.json')"
    );
  }

  const trimmed = searchQuery.trim();
  if (trimmed) {
    clauses.push(`name contains '${escapeDriveQuery(trimmed)}'`);
  }

  const params = new URLSearchParams({
    q: clauses.join(" and "),
    pageSize: "25",
    orderBy: "modifiedTime desc",
    fields: "files(id,name,mimeType,modifiedTime,size,webViewLink)",
  });

  const res = await fetch(`${DRIVE_FILES_API}?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    await handleDriveError(res);
  }

  const data = (await res.json()) as { files?: DriveFileItem[] };
  return Array.isArray(data.files) ? data.files : [];
}

export async function readDriveFileText(
  accessToken: string,
  file: DriveFileItem
): Promise<string> {
  const isGoogleDoc =
    file.mimeType === "application/vnd.google-apps.document";
  const url = isGoogleDoc
    ? `${DRIVE_FILES_API}/${encodeURIComponent(file.id)}/export?mimeType=text%2Fplain`
    : `${DRIVE_FILES_API}/${encodeURIComponent(file.id)}?alt=media`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    await handleDriveError(res);
  }

  return await res.text();
}

function buildMultipartBody(
  metadata: Record<string, string>,
  content: string,
  boundary: string
): string {
  return [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify(metadata),
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    content,
    `--${boundary}--`,
  ].join("\r\n");
}

export async function createDriveLedgerFile(
  accessToken: string,
  fileName: string,
  snapshot: SessionSnapshot
): Promise<DriveFileItem> {
  const normalizedName = fileName.trim().endsWith(".json")
    ? fileName.trim()
    : `${fileName.trim() || "barovia-ledger"}.json`;

  const boundary = `barovia_boundary_${Date.now()}`;
  const body = buildMultipartBody(
    {
      name: normalizedName,
      mimeType: "application/json",
    },
    JSON.stringify(snapshot, null, 2),
    boundary
  );

  const res = await fetch(
    `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id,name,mimeType,modifiedTime,webViewLink`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );

  if (!res.ok) {
    await handleDriveError(res);
  }

  return (await res.json()) as DriveFileItem;
}

export async function updateDriveLedgerFile(
  accessToken: string,
  fileId: string,
  fileName: string,
  snapshot: SessionSnapshot
): Promise<DriveFileItem> {
  const normalizedName = fileName.trim().endsWith(".json")
    ? fileName.trim()
    : `${fileName.trim() || "barovia-ledger"}.json`;

  const boundary = `barovia_boundary_${Date.now()}`;
  const body = buildMultipartBody(
    {
      name: normalizedName,
      mimeType: "application/json",
    },
    JSON.stringify(snapshot, null, 2),
    boundary
  );

  const res = await fetch(
    `${DRIVE_UPLOAD_API}/${encodeURIComponent(fileId)}?uploadType=multipart&fields=id,name,mimeType,modifiedTime,webViewLink`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );

  if (!res.ok) {
    await handleDriveError(res);
  }

  return (await res.json()) as DriveFileItem;
}

export async function deleteDriveFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(`${DRIVE_FILES_API}/${encodeURIComponent(fileId)}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    await handleDriveError(res);
  }
}

export function describeDriveFileType(file: DriveFileItem): string {
  if (file.mimeType === "application/vnd.google-apps.document") {
    return "Google Doc";
  }
  if (file.mimeType === "application/json" || file.name.endsWith(".json")) {
    return "Ledger JSON";
  }
  if (file.mimeType === "text/markdown" || file.name.endsWith(".md")) {
    return "Markdown";
  }
  return "Text Note";
}
