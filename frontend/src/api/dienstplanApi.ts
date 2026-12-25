import {
  ArchivDetail,
  ArchivSummary,
  AzubiWeekSchedule,
  DAYS,
  Day,
  Employee,
  EmployeeInfoInput,
  GroupDto,
  WeekSchedule,
  emptyAzubiSchedule,
  emptySchedule,
} from "../types/dienstplan";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || "/api";

const BACKEND_TO_DAY: Record<string, Day> = {
  MONDAY: "Montag",
  TUESDAY: "Dienstag",
  WEDNESDAY: "Mittwoch",
  THURSDAY: "Donnerstag",
  FRIDAY: "Freitag",
};

const DAY_TO_BACKEND: Record<Day, string> = {
  Montag: "MONDAY",
  Dienstag: "TUESDAY",
  Mittwoch: "WEDNESDAY",
  Donnerstag: "THURSDAY",
  Freitag: "FRIDAY",
};

interface BackendEintragDto {
  id: number | null;
  wochentag: string;
  azubiPlan: boolean;
  start1: string | null;
  end1: string | null;
  start2: string | null;
  end2: string | null;
  schule: boolean;
  schuleHours: number;
  schuleMinutes: number;
}

interface BackendMitarbeiterDto {
  id: number;
  name: string;
  weeklyHours: number;
  weeklyMinutes: number;
  gruppeId: number | null;
  gruppeName: string | null;
  isAzubi: boolean;
  eintraege: BackendEintragDto[];
}

interface BackendArchivDetailDto {
  id: number;
  name: string;
  erstelltAm: string;
  gruppen: GroupDto[];
  mitarbeiter: BackendMitarbeiterDto[];
}

interface BackendSnapshotDto {
  gruppen: GroupDto[];
  mitarbeiter: BackendMitarbeiterDto[];
}

function normalizeTime(value: string | null | undefined): string {
  if (!value) return "";
  return value.length >= 5 ? value.substring(0, 5) : value;
}

function mapMitarbeiterFromBackend(dto: BackendMitarbeiterDto): Employee {
  const schedule = emptySchedule();
  const azubiSchedule = emptyAzubiSchedule();

  for (const e of dto.eintraege ?? []) {
    const day = BACKEND_TO_DAY[e.wochentag];
    if (!day) continue;

    const block1 = { start: normalizeTime(e.start1), end: normalizeTime(e.end1) };
    const block2 = { start: normalizeTime(e.start2), end: normalizeTime(e.end2) };

    if (e.azubiPlan) {
      azubiSchedule[day] = {
        schule: Boolean(e.schule),
        schuleHours: e.schule ? e.schuleHours ?? 0 : 0,
        schuleMinutes: e.schule ? e.schuleMinutes ?? 0 : 0,
        block1,
        block2,
      };
    } else {
      schedule[day] = { block1, block2 };
    }
  }

  return {
    id: String(dto.id),
    name: dto.name,
    weeklyHours: dto.weeklyHours ?? 0,
    weeklyMinutes: dto.weeklyMinutes ?? 0,
    group: dto.gruppeName ?? "Wichtel",
    groupId: dto.gruppeId ?? undefined,
    isAzubi: Boolean(dto.isAzubi),
    schedule,
    azubiSchedule,
  };
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (data && typeof data.message === "string" && data.message.trim()) {
      return data.message;
    }
  } catch {
    // Ignoriere JSON-Parse-Fehler bei leeren Fehlerantworten
  }
  return `${fallback} (HTTP ${res.status})`;
}

async function requestJson<T>(path: string, init: RequestInit | undefined, fallbackError: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, fallbackError));
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export async function fetchGruppen(): Promise<GroupDto[]> {
  return requestJson<GroupDto[]>("/gruppen", undefined, "Gruppen konnten nicht geladen werden");
}

export async function updateGruppeKibiz(
  id: number,
  kibizHours: number,
  kibizMinutes: number
): Promise<GroupDto> {
  return requestJson<GroupDto>(
    `/gruppen/${encodeURIComponent(String(id))}/kibiz`,
    { method: "PUT", body: JSON.stringify({ kibizHours, kibizMinutes }) },
    "KiBiZ-Stunden konnten nicht gespeichert werden"
  );
}

export async function fetchMitarbeiter(): Promise<Employee[]> {
  const data = await requestJson<BackendMitarbeiterDto[]>(
    "/mitarbeiter",
    undefined,
    "Mitarbeiter konnten nicht geladen werden"
  );
  return data.map(mapMitarbeiterFromBackend);
}

export async function createMitarbeiter(input: EmployeeInfoInput): Promise<Employee> {
  const payload = {
    name: input.name,
    weeklyHours: input.weeklyHours,
    weeklyMinutes: input.weeklyMinutes,
    gruppeId: input.groupId ?? null,
    gruppeName: input.group,
    isAzubi: input.isAzubi,
  };
  const dto = await requestJson<BackendMitarbeiterDto>(
    "/mitarbeiter",
    { method: "POST", body: JSON.stringify(payload) },
    "Mitarbeiter konnte nicht angelegt werden"
  );
  return mapMitarbeiterFromBackend(dto);
}

export async function updateMitarbeiterInfo(id: string, input: EmployeeInfoInput): Promise<Employee> {
  const payload = {
    name: input.name,
    weeklyHours: input.weeklyHours,
    weeklyMinutes: input.weeklyMinutes,
    gruppeId: input.groupId ?? null,
    gruppeName: input.group,
    isAzubi: input.isAzubi,
  };
  const dto = await requestJson<BackendMitarbeiterDto>(
    `/mitarbeiter/${encodeURIComponent(id)}`,
    { method: "PUT", body: JSON.stringify(payload) },
    "Mitarbeiterdaten konnten nicht gespeichert werden"
  );
  return mapMitarbeiterFromBackend(dto);
}

export async function saveMitarbeiterDienstplan(
  id: string,
  azubiPlan: boolean,
  schedule: WeekSchedule | AzubiWeekSchedule
): Promise<Employee> {
  const eintraege: BackendEintragDto[] = [];

  for (const day of DAYS) {
    const wochentag = DAY_TO_BACKEND[day];
    if (azubiPlan) {
      const a = (schedule as AzubiWeekSchedule)[day];
      const hasContent = a.schule || a.block1.start || a.block1.end || a.block2.start || a.block2.end;
      if (!hasContent) continue;
      eintraege.push({
        id: null,
        wochentag,
        azubiPlan: true,
        start1: a.schule ? "" : a.block1.start,
        end1: a.schule ? "" : a.block1.end,
        start2: a.schule ? "" : a.block2.start,
        end2: a.schule ? "" : a.block2.end,
        schule: a.schule,
        schuleHours: a.schule ? a.schuleHours : 0,
        schuleMinutes: a.schule ? a.schuleMinutes : 0,
      });
    } else {
      const s = (schedule as WeekSchedule)[day];
      const hasContent = s.block1.start || s.block1.end || s.block2.start || s.block2.end;
      if (!hasContent) continue;
      eintraege.push({
        id: null,
        wochentag,
        azubiPlan: false,
        start1: s.block1.start,
        end1: s.block1.end,
        start2: s.block2.start,
        end2: s.block2.end,
        schule: false,
        schuleHours: 0,
        schuleMinutes: 0,
      });
    }
  }

  const dto = await requestJson<BackendMitarbeiterDto>(
    `/mitarbeiter/${encodeURIComponent(id)}/dienstplan`,
    { method: "PUT", body: JSON.stringify({ azubiPlan, eintraege }) },
    azubiPlan ? "Azubi-Dienstplan konnte nicht gespeichert werden" : "Dienstplan konnte nicht gespeichert werden"
  );
  return mapMitarbeiterFromBackend(dto);
}

export async function deleteMitarbeiter(id: string): Promise<void> {
  await requestJson<void>(
    `/mitarbeiter/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    "Mitarbeiter konnte nicht entfernt werden"
  );
}

// ─── Archiv API ───────────────────────────────────────────────────────────────

export async function fetchArchive(): Promise<ArchivSummary[]> {
  return requestJson<ArchivSummary[]>("/archiv", undefined, "Archiv konnte nicht geladen werden");
}

export async function fetchArchivDetail(id: number): Promise<ArchivDetail> {
  const dto = await requestJson<BackendArchivDetailDto>(
    `/archiv/${encodeURIComponent(String(id))}`,
    undefined,
    "Archiv-Eintrag konnte nicht geladen werden"
  );
  return {
    id: dto.id,
    name: dto.name,
    erstelltAm: dto.erstelltAm,
    gruppen: dto.gruppen ?? [],
    mitarbeiter: (dto.mitarbeiter ?? []).map(mapMitarbeiterFromBackend),
  };
}

export async function createArchiv(name: string): Promise<ArchivSummary> {
  return requestJson<ArchivSummary>(
    "/archiv",
    { method: "POST", body: JSON.stringify({ name }) },
    "Dienstplan konnte nicht archiviert werden"
  );
}

export async function renameArchiv(id: number, name: string): Promise<ArchivSummary> {
  return requestJson<ArchivSummary>(
    `/archiv/${encodeURIComponent(String(id))}`,
    { method: "PUT", body: JSON.stringify({ name }) },
    "Archiv-Eintrag konnte nicht umbenannt werden"
  );
}

export async function restoreArchiv(
  id: number,
  backupCurrent: boolean,
  backupName?: string
): Promise<{ gruppen: GroupDto[]; mitarbeiter: Employee[] }> {
  const dto = await requestJson<BackendSnapshotDto>(
    `/archiv/${encodeURIComponent(String(id))}/restore`,
    { method: "POST", body: JSON.stringify({ backupCurrent, backupName: backupName ?? "" }) },
    "Archiv-Eintrag konnte nicht wiederhergestellt werden"
  );
  return {
    gruppen: dto.gruppen ?? [],
    mitarbeiter: (dto.mitarbeiter ?? []).map(mapMitarbeiterFromBackend),
  };
}

export async function deleteArchiv(id: number): Promise<void> {
  await requestJson<void>(
    `/archiv/${encodeURIComponent(String(id))}`,
    { method: "DELETE" },
    "Archiv-Eintrag konnte nicht gelöscht werden"
  );
}
