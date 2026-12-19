import { BAND_MAP, EXERCISE_MAP, X3_BANDS, getExercisesByType } from '../data/x3Protocol';
import { BandId, ExerciseId, ExerciseLogEntry, WorkoutSession, WorkoutType } from '../types/x3';

export const DEFAULT_SPREADSHEET_TITLE = 'X3 Bar Workout Tracker';
export const DEFAULT_SHEET_TAB = 'Workouts';

const HEADER_ROW = [
  'Session ID',
  'Date',
  'Workout Type',
  'Status',
  'Locked At',
  'Exercise ID',
  'Exercise Name',
  'Band Color',
  'Full Reps',
  'Partial Reps',
  'Updated At',
];

export interface ConnectedSpreadsheet {
  spreadsheetId: string;
  title: string;
  sheetTabName: string;
  spreadsheetUrl: string;
}

export class SheetsAuthError extends Error {
  constructor(message = 'Your Google session expired. Please sign in again.') {
    super(message);
    this.name = 'SheetsAuthError';
  }
}

async function googleFetch(url: string, accessToken: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    throw new SheetsAuthError();
  }

  return res;
}

export function parseSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match?.[1]) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

function escapeSheetName(tabName: string): string {
  const safe = tabName.replace(/'/g, "''");
  return `'${safe}'`;
}

/**
 * Finds an existing "X3 Bar Workout Tracker" spreadsheet created by this app
 * using the narrow drive.file scope so iPhone and desktop connect to the same Sheet.
 */
export async function findAppSpreadsheet(
  accessToken: string
): Promise<ConnectedSpreadsheet | null> {
  const query = encodeURIComponent(
    `name = '${DEFAULT_SPREADSHEET_TITLE}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&orderBy=modifiedTime%20desc&pageSize=1`;
  const res = await googleFetch(url, accessToken);
  if (!res.ok) {
    return null;
  }
  const data = (await res.json()) as { files?: Array<{ id: string; name: string }> };
  const file = data.files?.[0];
  if (!file?.id) return null;
  return getSpreadsheetMetadata(accessToken, file.id);
}

/**
 * Fetches spreadsheet metadata to discover the actual tab name (never hardcoding Sheet1).
 */
export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<ConnectedSpreadsheet> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`;

  const res = await googleFetch(url, accessToken);
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Could not open Google Sheet (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  };

  const tabTitles = (data.sheets ?? [])
    .map((s) => s.properties?.title)
    .filter((t): t is string => Boolean(t));

  const preferredTab =
    tabTitles.find((t) => t.toLowerCase() === DEFAULT_SHEET_TAB.toLowerCase()) ??
    tabTitles[0] ??
    DEFAULT_SHEET_TAB;

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || DEFAULT_SPREADSHEET_TITLE,
    sheetTabName: preferredTab,
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
  };
}

/**
 * Creates a brand-new formatted "X3 Bar Workout Tracker" spreadsheet with a Workouts tab.
 */
export async function createWorkoutSpreadsheet(
  accessToken: string
): Promise<ConnectedSpreadsheet> {
  const createRes = await googleFetch(
    'https://sheets.googleapis.com/v4/spreadsheets',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        properties: {
          title: DEFAULT_SPREADSHEET_TITLE,
        },
        sheets: [
          {
            properties: {
              title: DEFAULT_SHEET_TAB,
              gridProperties: {
                frozenRowCount: 1,
              },
            },
          },
        ],
      }),
    }
  );

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Failed to create Google Sheet (${createRes.status}): ${errText}`);
  }

  const created = (await createRes.json()) as {
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
  };

  const sheet: ConnectedSpreadsheet = {
    spreadsheetId: created.spreadsheetId,
    title: created.properties?.title || DEFAULT_SPREADSHEET_TITLE,
    sheetTabName: DEFAULT_SHEET_TAB,
    spreadsheetUrl:
      created.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${created.spreadsheetId}/edit`,
  };

  // Write the clean header row
  await writeAllSessionsToSheet(accessToken, sheet, []);
  return sheet;
}

function normalizeBandId(raw: string): BandId {
  const lower = (raw || '').trim().toLowerCase();
  if (lower in BAND_MAP) return lower as BandId;
  const byName = X3_BANDS.find(
    (b) =>
      b.name.toLowerCase() === lower ||
      b.shortName.toLowerCase() === lower ||
      (lower === 'ultra light' && b.id === 'ultra-light') ||
      (lower === 'elite' && b.id === 'elite')
  );
  return byName?.id ?? 'white';
}

function createEmptyEntryMap(): Record<ExerciseId, ExerciseLogEntry> {
  const entries = {} as Record<ExerciseId, ExerciseLogEntry>;
  for (const type of ['push', 'pull'] as WorkoutType[]) {
    for (const ex of getExercisesByType(type)) {
      entries[ex.id] = {
        exerciseId: ex.id,
        bandId: 'white',
        reps: 0,
        partialReps: 0,
      };
    }
  }
  return entries;
}

/**
 * Loads all real workout sessions from the connected Google Sheet.
 */
export async function loadSessionsFromSheet(
  accessToken: string,
  sheet: ConnectedSpreadsheet
): Promise<WorkoutSession[]> {
  const range = encodeURIComponent(`${escapeSheetName(sheet.sheetTabName)}!A1:K2000`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    sheet.spreadsheetId
  )}/values/${range}`;

  const res = await googleFetch(url, accessToken);
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to read Google Sheet (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { values?: string[][] };
  const rows = data.values ?? [];
  if (rows.length <= 1) return [];

  const sessionMap = new Map<string, WorkoutSession>();

  // Skip header row (index 0) if first cell looks like our header
  const startIndex = rows[0]?.[0]?.toLowerCase() === 'session id' ? 1 : 0;

  for (let i = startIndex; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 9) continue;

    const [
      rawSessionId,
      rawDate,
      rawWorkoutType,
      rawStatus,
      rawLockedAt,
      rawExerciseId,
      _exerciseName,
      rawBand,
      rawReps,
      rawPartials,
      rawUpdatedAt,
    ] = row;

    const date = (rawDate || '').trim();
    const workoutType: WorkoutType =
      (rawWorkoutType || '').trim().toLowerCase() === 'pull' ? 'pull' : 'push';
    const exerciseId = (rawExerciseId || '').trim() as ExerciseId;

    if (!date || !(exerciseId in EXERCISE_MAP)) continue;

    const sessionKey = (rawSessionId || '').trim() || `x3-${workoutType}-${date}`;
    const locked = (rawStatus || '').trim().toLowerCase() === 'locked';
    const reps = Math.max(0, parseInt(rawReps || '0', 10) || 0);
    const partialReps = Math.max(0, parseInt(rawPartials || '0', 10) || 0);
    const bandId = normalizeBandId(rawBand || '');

    let session = sessionMap.get(sessionKey);
    if (!session) {
      session = {
        id: sessionKey,
        date,
        workoutType,
        locked,
        lockedAt: rawLockedAt?.trim() || undefined,
        updatedAt: rawUpdatedAt?.trim() || new Date().toISOString(),
        entries: createEmptyEntryMap(),
      };
      sessionMap.set(sessionKey, session);
    }

    session.entries[exerciseId] = {
      exerciseId,
      bandId,
      reps,
      partialReps,
    };
  }

  return Array.from(sessionMap.values()).sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Persists all sessions cleanly to the connected Google Sheet (clear + atomic values update).
 * Always called ONLY after explicit user confirmation in the UI.
 */
export async function writeAllSessionsToSheet(
  accessToken: string,
  sheet: ConnectedSpreadsheet,
  sessions: WorkoutSession[]
): Promise<void> {
  const escapedTab = escapeSheetName(sheet.sheetTabName);
  const clearRange = encodeURIComponent(`${escapedTab}!A1:K5000`);

  const clearRes = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      sheet.spreadsheetId
    )}/values/${clearRange}:clear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({}),
    }
  );

  if (!clearRes.ok) {
    const errText = await clearRes.text();
    throw new Error(`Failed to clear sheet range (${clearRes.status}): ${errText}`);
  }

  const sortedSessions = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
  const rows: (string | number)[][] = [HEADER_ROW];

  for (const session of sortedSessions) {
    const exercises = getExercisesByType(session.workoutType);
    for (const ex of exercises) {
      const entry = session.entries[ex.id];
      if (!entry || entry.reps <= 0) continue;
      rows.push([
        session.id,
        session.date,
        session.workoutType === 'push' ? 'Push' : 'Pull',
        session.locked ? 'Locked' : 'Draft',
        session.lockedAt ?? '',
        ex.id,
        ex.name,
        BAND_MAP[entry.bandId]?.name ?? entry.bandId,
        entry.reps,
        entry.partialReps,
        session.updatedAt,
      ]);
    }
  }

  const writeRange = encodeURIComponent(`${escapedTab}!A1:K${rows.length}`);
  const writeRes = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      sheet.spreadsheetId
    )}/values/${writeRange}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: `${escapedTab}!A1:K${rows.length}`,
        majorDimension: 'ROWS',
        values: rows,
      }),
    }
  );

  if (!writeRes.ok) {
    const errText = await writeRes.text();
    throw new Error(`Failed to write rows to Google Sheet (${writeRes.status}): ${errText}`);
  }
}

// Non-sensitive local references (spreadsheet metadata + offline mirror of user's own real rows)
const LINKED_SHEET_PREFIX = 'x3_linked_sheet_v1_';
const OFFLINE_CACHE_PREFIX = 'x3_offline_cache_v1_';

export function loadSavedSheetPreference(uid: string): ConnectedSpreadsheet | null {
  try {
    const raw = window.localStorage.getItem(`${LINKED_SHEET_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConnectedSpreadsheet;
    return parsed?.spreadsheetId ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSheetPreference(uid: string, sheet: ConnectedSpreadsheet | null): void {
  try {
    if (!sheet) {
      window.localStorage.removeItem(`${LINKED_SHEET_PREFIX}${uid}`);
    } else {
      window.localStorage.setItem(`${LINKED_SHEET_PREFIX}${uid}`, JSON.stringify(sheet));
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadOfflineCachedSessions(uid: string): WorkoutSession[] {
  try {
    const raw = window.localStorage.getItem(`${OFFLINE_CACHE_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WorkoutSession[]) : [];
  } catch {
    return [];
  }
}

export function saveOfflineCachedSessions(uid: string, sessions: WorkoutSession[]): void {
  try {
    window.localStorage.setItem(`${OFFLINE_CACHE_PREFIX}${uid}`, JSON.stringify(sessions));
  } catch {
    // Ignore storage errors
  }
}
