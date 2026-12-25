export const DEFAULT_GROUPS = [
  "Wichtel",
  "Zwerge",
  "Riesenhöhle",
  "Riesenwald",
  "Leitung",
  "Raum- und Hauspflege",
] as const;

export const LANDS = ["Zwergenland", "Riesenland"] as const;
export type Land = (typeof LANDS)[number];

export const DAYS = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"] as const;
export type Day = (typeof DAYS)[number];

export interface GroupDto {
  id: number;
  bezeichnung: string;
  land: string | null;
  kibizHours: number;
  kibizMinutes: number;
}

export interface TimeBlock {
  start: string;
  end: string;
}

export interface DaySchedule {
  block1: TimeBlock;
  block2: TimeBlock;
}

export type WeekSchedule = Record<Day, DaySchedule>;

export interface AzubiDaySchedule {
  schule: boolean;
  schuleHours: number;
  schuleMinutes: number;
  block1: TimeBlock;
  block2: TimeBlock;
}

export type AzubiWeekSchedule = Record<Day, AzubiDaySchedule>;

export interface Employee {
  id: string;
  name: string;
  weeklyHours: number;
  weeklyMinutes: number;
  group: string;
  groupId?: number;
  isAzubi: boolean;
  schedule: WeekSchedule;
  azubiSchedule: AzubiWeekSchedule;
}

export interface EmployeeInfoInput {
  name: string;
  weeklyHours: number;
  weeklyMinutes: number;
  group: string;
  groupId?: number;
  isAzubi: boolean;
}

export interface ArchivSummary {
  id: number;
  name: string;
  erstelltAm: string;
  mitarbeiterAnzahl: number;
}

export interface ArchivDetail {
  id: number;
  name: string;
  erstelltAm: string;
  gruppen: GroupDto[];
  mitarbeiter: Employee[];
}

export interface PrintConfig {
  mode: "overall" | "land" | "group" | "person";
  land?: string;
  groupName?: string;
  employeeId?: string;
}

export interface PrintJobItem {
  key: string;
  mode: "overall" | "land" | "group" | "person";
  label: string;
  categoryLabel: string;
  land?: string;
  groupName?: string;
  employeeId?: string;
  copies: number;
}

export interface DienstplanFileData {
  version: 1;
  exportedAt: string;
  groups: GroupDto[];
  employees: Employee[];
}

export function emptyDay(): DaySchedule {
  return { block1: { start: "", end: "" }, block2: { start: "", end: "" } };
}

export function emptySchedule(): WeekSchedule {
  return Object.fromEntries(DAYS.map((d) => [d, emptyDay()])) as WeekSchedule;
}

export function emptyAzubiDay(): AzubiDaySchedule {
  return { schule: false, schuleHours: 0, schuleMinutes: 0, block1: { start: "", end: "" }, block2: { start: "", end: "" } };
}

export function emptyAzubiSchedule(): AzubiWeekSchedule {
  return Object.fromEntries(DAYS.map((d) => [d, emptyAzubiDay()])) as AzubiWeekSchedule;
}

export function timeToMinutes(t: string): number {
  if (!t) return 0;
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function blockMinutes(b: TimeBlock): number {
  const s = timeToMinutes(b.start);
  const e = timeToMinutes(b.end);
  return e > s ? e - s : 0;
}

export function dayTotalMinutes(d: DaySchedule): number {
  return blockMinutes(d.block1) + blockMinutes(d.block2);
}

export function azubiDayMinutes(d: AzubiDaySchedule): number {
  if (d.schule) return d.schuleHours * 60 + d.schuleMinutes;
  return blockMinutes(d.block1) + blockMinutes(d.block2);
}

export function fmtMinutes(m: number): string {
  const sign = m < 0 ? "-" : "";
  const abs = Math.abs(m);
  const h = Math.floor(abs / 60);
  const min = abs % 60;
  return `${sign}${h}h ${String(min).padStart(2, "0")}m`;
}

export function hasLongBlock(d: DaySchedule): boolean {
  return blockMinutes(d.block1) > 360 || blockMinutes(d.block2) > 360;
}

export function fmtDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
