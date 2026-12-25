import {
  AzubiDaySchedule,
  AzubiWeekSchedule,
  DAYS,
  DienstplanFileData,
  DaySchedule,
  Employee,
  GroupDto,
  WeekSchedule,
  emptyAzubiDay,
  emptyDay,
} from "../types/dienstplan";

export const STORAGE_KEY = "dienstplan-pro-data-v1";
export const DEFAULT_FILE_NAME = "dienstplan.json";

const HANDLE_DB_NAME = "dienstplan-pro-handles";
const HANDLE_STORE_NAME = "handles";
const ACTIVE_HANDLE_KEY = "active-file";

const GROUP_ORDER = [
  "Wichtel",
  "Zwerge",
  "Riesenhöhle",
  "Riesenwald",
  "Leitung",
  "Raum- und Hauspflege",
];

function defaultLandForGroup(name: string): string | null {
  if (name === "Wichtel" || name === "Zwerge") return "Zwergenland";
  if (name === "Riesenhöhle" || name === "Riesenwald") return "Riesenland";
  return null;
}

export function createDefaultGroups(): GroupDto[] {
  return GROUP_ORDER.map((bezeichnung, idx) => ({
    id: idx + 1,
    bezeichnung,
    land: defaultLandForGroup(bezeichnung),
    kibizHours: 0,
    kibizMinutes: 0,
  }));
}

function normalizeGroupName(name: string): string {
  const trimmed = name.trim();
  return trimmed === "Risenhöhle" ? "Riesenhöhle" : trimmed;
}

function normalizeSchedule(raw: unknown): WeekSchedule {
  const src = (raw && typeof raw === "object" ? raw : {}) as Record<string, Partial<DaySchedule>>;
  const out = {} as WeekSchedule;
  for (const day of DAYS) {
    const d = src[day];
    out[day] = {
      block1: {
        start: typeof d?.block1?.start === "string" ? d.block1.start : "",
        end: typeof d?.block1?.end === "string" ? d.block1.end : "",
      },
      block2: {
        start: typeof d?.block2?.start === "string" ? d.block2.start : "",
        end: typeof d?.block2?.end === "string" ? d.block2.end : "",
      },
    };
    if (!out[day].block1) out[day] = emptyDay();
  }
  return out;
}

function normalizeAzubiSchedule(raw: unknown): AzubiWeekSchedule {
  const src = (raw && typeof raw === "object" ? raw : {}) as Record<string, Partial<AzubiDaySchedule>>;
  const out = {} as AzubiWeekSchedule;
  for (const day of DAYS) {
    const d = src[day];
    if (!d || typeof d !== "object") {
      out[day] = emptyAzubiDay();
      continue;
    }
    out[day] = {
      schule: Boolean(d.schule),
      schuleHours: Number.isFinite(Number(d.schuleHours)) ? Math.max(0, Number(d.schuleHours)) : 0,
      schuleMinutes: Number.isFinite(Number(d.schuleMinutes)) ? Math.max(0, Math.min(59, Number(d.schuleMinutes))) : 0,
      block1: {
        start: typeof d.block1?.start === "string" ? d.block1.start : "",
        end: typeof d.block1?.end === "string" ? d.block1.end : "",
      },
      block2: {
        start: typeof d.block2?.start === "string" ? d.block2.start : "",
        end: typeof d.block2?.end === "string" ? d.block2.end : "",
      },
    };
  }
  return out;
}

function normalizeData(parsed: unknown): { groups: GroupDto[]; employees: Employee[] } {
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Die Datei enthält kein gültiges Dienstplan-Format.");
  }
  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.groups) || !Array.isArray(obj.employees)) {
    throw new Error("Die Datei enthält nicht die erwarteten Felder (groups / employees).");
  }

  const groups: GroupDto[] = obj.groups.map((raw, idx) => {
    const g = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const bezeichnung = typeof g.bezeichnung === "string" ? normalizeGroupName(g.bezeichnung) : `Gruppe ${idx + 1}`;
    const land = typeof g.land === "string" ? g.land : defaultLandForGroup(bezeichnung);
    return {
      id: Number.isFinite(Number(g.id)) ? Number(g.id) : idx + 1,
      bezeichnung,
      land,
      kibizHours: Number.isFinite(Number(g.kibizHours)) ? Math.max(0, Number(g.kibizHours)) : 0,
      kibizMinutes: Number.isFinite(Number(g.kibizMinutes)) ? Math.max(0, Math.min(59, Number(g.kibizMinutes))) : 0,
    };
  });

  groups.sort((a, b) => {
    const ia = GROUP_ORDER.indexOf(a.bezeichnung);
    const ib = GROUP_ORDER.indexOf(b.bezeichnung);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.bezeichnung.localeCompare(b.bezeichnung, "de");
  });

  const employees: Employee[] = obj.employees.map((raw, idx) => {
    const e = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const group = typeof e.group === "string" ? normalizeGroupName(e.group) : groups[0]?.bezeichnung ?? "Wichtel";
    const groupDto = groups.find((g) => g.bezeichnung === group);
    return {
      id: typeof e.id === "string" && e.id.trim() ? e.id : `emp-${idx + 1}-${Date.now()}`,
      name: typeof e.name === "string" ? e.name : "Unbenannt",
      weeklyHours: Number.isFinite(Number(e.weeklyHours)) ? Math.max(0, Number(e.weeklyHours)) : 0,
      weeklyMinutes: Number.isFinite(Number(e.weeklyMinutes)) ? Math.max(0, Math.min(59, Number(e.weeklyMinutes))) : 0,
      group,
      groupId: groupDto?.id,
      isAzubi: Boolean(e.isAzubi),
      schedule: normalizeSchedule(e.schedule),
      azubiSchedule: normalizeAzubiSchedule(e.azubiSchedule),
    };
  });

  return {
    groups: groups.length > 0 ? groups : createDefaultGroups(),
    employees,
  };
}

export function parseAndNormalizeFileData(rawText: string): { groups: GroupDto[]; employees: Employee[] } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("Die ausgewählte Datei ist kein gültiges JSON.");
  }
  return normalizeData(parsed);
}

export function loadFromLocalStorage(): { groups: GroupDto[]; employees: Employee[] } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { groups: createDefaultGroups(), employees: [] };
    }
    return parseAndNormalizeFileData(raw);
  } catch {
    return { groups: createDefaultGroups(), employees: [] };
  }
}

export function saveToLocalStorage(groups: GroupDto[], employees: Employee[]): void {
  try {
    const payload: DienstplanFileData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      groups,
      employees,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Speicherlimit oder blockierter Zugriff – ignorieren, Nutzer kann per Datei sichern
  }
}

// ─── IndexedDB Persistenz für FileSystemFileHandle (Chrome / Edge / Brave) ─────

function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB nicht verfügbar"));
      return;
    }
    const req = indexedDB.open(HANDLE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(HANDLE_STORE_NAME)) {
        db.createObjectStore(HANDLE_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveStoredFileHandle(handle: FileSystemFileHandle): Promise<void> {
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE_NAME, "readwrite");
      tx.objectStore(HANDLE_STORE_NAME).put(handle, ACTIVE_HANDLE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignoriere IndexedDB-Fehler (z. B. Inkognito-Modus)
  }
}

export async function loadStoredFileHandle(): Promise<FileSystemFileHandle | null> {
  try {
    const db = await openHandleDb();
    const handle = await new Promise<FileSystemFileHandle | null>((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE_NAME, "readonly");
      const req = tx.objectStore(HANDLE_STORE_NAME).get(ACTIVE_HANDLE_KEY);
      req.onsuccess = () => resolve((req.result as FileSystemFileHandle | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return handle;
  } catch {
    return null;
  }
}

export async function clearStoredFileHandle(): Promise<void> {
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE_NAME, "readwrite");
      tx.objectStore(HANDLE_STORE_NAME).delete(ACTIVE_HANDLE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignoriere IndexedDB-Fehler
  }
}

// ─── File System Access API + Browser-Fallback ────────────────────────────────

type PermissionCapableHandle = FileSystemFileHandle & {
  queryPermission?: (descriptor?: { mode?: "read" | "readwrite" }) => Promise<PermissionState>;
  requestPermission?: (descriptor?: { mode?: "read" | "readwrite" }) => Promise<PermissionState>;
};

type FilePickerWindow = Window & {
  showOpenFilePicker?: (options?: {
    multiple?: boolean;
    types?: { description?: string; accept: Record<string, string[]> }[];
  }) => Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: { description?: string; accept: Record<string, string[]> }[];
  }) => Promise<FileSystemFileHandle>;
};

const JSON_FILE_TYPES = [
  {
    description: "Dienstplan-Datei (JSON)",
    accept: { "application/json": [".json"] },
  },
];

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

async function ensureWritePermission(handle: FileSystemFileHandle): Promise<boolean> {
  const permHandle = handle as PermissionCapableHandle;
  if (typeof permHandle.queryPermission === "function") {
    const current = await permHandle.queryPermission({ mode: "readwrite" });
    if (current === "granted") return true;
  }
  if (typeof permHandle.requestPermission === "function") {
    const requested = await permHandle.requestPermission({ mode: "readwrite" });
    return requested === "granted";
  }
  return true;
}

function triggerJsonDownload(content: string, fileName: string): void {
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName.endsWith(".json") ? fileName : `${fileName}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function openJsonViaInput(): Promise<{
  data: { groups: GroupDto[]; employees: Employee[] };
  fileName: string;
  handle: FileSystemFileHandle | null;
} | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";

    let settled = false;
    input.addEventListener("change", async () => {
      settled = true;
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      try {
        const text = await file.text();
        const data = parseAndNormalizeFileData(text);
        resolve({ data, fileName: file.name, handle: null });
      } catch (err) {
        reject(err);
      }
    });

    input.addEventListener("cancel", () => {
      if (!settled) resolve(null);
    });

    input.click();
  });
}

export async function openJsonFile(): Promise<{
  data: { groups: GroupDto[]; employees: Employee[] };
  fileName: string;
  handle: FileSystemFileHandle | null;
} | null> {
  const w = window as FilePickerWindow;
  if (typeof w.showOpenFilePicker === "function") {
    try {
      const [handle] = await w.showOpenFilePicker({
        multiple: false,
        types: JSON_FILE_TYPES,
      });
      const file = await handle.getFile();
      const text = await file.text();
      const data = parseAndNormalizeFileData(text);
      return { data, fileName: file.name, handle };
    } catch (err) {
      if (isAbortError(err)) return null;
      throw err;
    }
  }

  return openJsonViaInput();
}

export async function saveJsonFile(
  data: DienstplanFileData,
  handle: FileSystemFileHandle | null,
  suggestedName: string
): Promise<{ fileName: string; handle: FileSystemFileHandle | null } | null> {
  const content = JSON.stringify(data, null, 2);

  if (handle) {
    try {
      const permitted = await ensureWritePermission(handle);
      if (permitted) {
        const writable = await handle.createWritable();
        await writable.write(content);
        await writable.close();
        return { fileName: handle.name || suggestedName, handle };
      }
    } catch (err) {
      if (isAbortError(err)) return null;
      // Falls Datei verschoben/gelöscht wurde oder Rechte fehlen, auf „Speichern unter“ zurückfallen
    }
  }

  return saveJsonFileAs(data, suggestedName);
}

export async function saveJsonFileAs(
  data: DienstplanFileData,
  suggestedName: string
): Promise<{ fileName: string; handle: FileSystemFileHandle | null } | null> {
  const content = JSON.stringify(data, null, 2);
  const w = window as FilePickerWindow;
  const normalizedName = suggestedName.endsWith(".json") ? suggestedName : `${suggestedName}.json`;

  if (typeof w.showSaveFilePicker === "function") {
    try {
      const handle = await w.showSaveFilePicker({
        suggestedName: normalizedName,
        types: JSON_FILE_TYPES,
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return { fileName: handle.name || normalizedName, handle };
    } catch (err) {
      if (isAbortError(err)) return null;
      throw err;
    }
  }

  // Fallback für Browser ohne File System Access API (z. B. Firefox / Safari)
  triggerJsonDownload(content, normalizedName);
  return { fileName: normalizedName, handle: null };
}
