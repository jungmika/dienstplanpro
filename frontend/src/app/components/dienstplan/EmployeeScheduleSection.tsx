import { useEffect, useState } from "react";
import { AlertTriangle, Check, ExternalLink, Minimize2, Pencil, X } from "lucide-react";
import {
  AzubiDaySchedule,
  AzubiWeekSchedule,
  DAYS,
  Day,
  Employee,
  WeekSchedule,
  azubiDayMinutes,
  dayTotalMinutes,
  fmtMinutes,
  hasLongBlock,
} from "../../../types/dienstplan";
import { ScheduleCell, TimeInput } from "./ScheduleCell";

export function EmployeeScheduleSection({
  employee,
  isSaving,
  readOnly = false,
  isPoppedOut = false,
  onTogglePopout,
  onSaveSchedule,
  onSaveAzubiSchedule,
}: {
  employee: Employee;
  isSaving: boolean;
  readOnly?: boolean;
  isPoppedOut?: boolean;
  onTogglePopout?: () => void;
  onSaveSchedule: (id: string, schedule: WeekSchedule) => Promise<Employee | null>;
  onSaveAzubiSchedule: (id: string, azubiSchedule: AzubiWeekSchedule) => Promise<Employee | null>;
}) {
  const [editingSchedule, setEditingSchedule] = useState(false);
  const [editingAzubi, setEditingAzubi] = useState(false);

  const [draft, setDraft] = useState<Employee>(employee);
  const [draftAzubi, setDraftAzubi] = useState<AzubiWeekSchedule>(employee.azubiSchedule);

  useEffect(() => {
    setDraft(employee);
    setDraftAzubi(employee.azubiSchedule);
  }, [employee]);

  useEffect(() => {
    setEditingSchedule(false);
    setEditingAzubi(false);
  }, [employee.id, readOnly]);

  const draftTargetMin = draft.weeklyHours * 60 + draft.weeklyMinutes;
  const scheduledMin = DAYS.reduce((sum, d) => sum + dayTotalMinutes(draft.schedule[d]), 0);
  const diff = scheduledMin - draftTargetMin;

  async function saveSchedule() {
    if (diff !== 0) return;
    const updated = await onSaveSchedule(employee.id, draft.schedule);
    if (updated) {
      setEditingSchedule(false);
    }
  }

  async function saveAzubi() {
    const updated = await onSaveAzubiSchedule(employee.id, draftAzubi);
    if (updated) {
      setEditingAzubi(false);
    }
  }

  function cancelSchedule() {
    setDraft(employee);
    setEditingSchedule(false);
  }

  function cancelAzubi() {
    setDraftAzubi(employee.azubiSchedule);
    setEditingAzubi(false);
  }

  function updateBlock(day: Day, block: "block1" | "block2", field: "start" | "end", val: string) {
    setDraft((prev) => ({
      ...prev,
      schedule: {
        ...prev.schedule,
        [day]: {
          ...prev.schedule[day],
          [block]: { ...prev.schedule[day][block], [field]: val },
        },
      },
    }));
  }

  function updateAzubiDay<K extends keyof AzubiDaySchedule>(day: Day, field: K, val: AzubiDaySchedule[K]) {
    setDraftAzubi((prev) => ({ ...prev, [day]: { ...prev[day], [field]: val } }));
  }

  function updateAzubiBlock(day: Day, block: "block1" | "block2", field: "start" | "end", val: string) {
    setDraftAzubi((prev) => ({
      ...prev,
      [day]: { ...prev[day], [block]: { ...prev[day][block], [field]: val } },
    }));
  }

  return (
    <div className="flex gap-4 items-start">
      {/* Main Dienstplan */}
      <div
        className={`bg-card rounded-lg border p-4 flex-1 min-w-0 transition-shadow ${
          isPoppedOut ? "border-primary/40 ring-1 ring-primary/35" : "border-border"
        }`}
      >
        <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest">
              Dienstplan
            </h3>
            {isPoppedOut && (
              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                Ausgeklappt
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onTogglePopout && (
              <button
                onClick={onTogglePopout}
                className={`flex items-center gap-1.5 px-2.5 py-1 border rounded text-[10px] uppercase tracking-wider transition-colors shrink-0 ${
                  isPoppedOut
                    ? "border-primary/40 bg-primary/10 text-primary font-medium hover:bg-primary/15"
                    : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
                title={
                  isPoppedOut
                    ? "Ausgeklapptes Fenster schließen"
                    : "Dienstplan in eigenem Fenster ausklappen"
                }
              >
                {isPoppedOut ? <Minimize2 size={11} /> : <ExternalLink size={11} />}
                {isPoppedOut ? "Einklappen" : "Ausklappen"}
              </button>
            )}
            {!readOnly && (
              <div className="flex items-center gap-3 shrink-0">
                {editingSchedule && (
                  <div
                    className={`text-xs font-mono px-2 py-1 rounded ${
                      diff === 0 ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {diff === 0
                      ? "Passt genau"
                      : diff > 0
                        ? `+${fmtMinutes(diff)} zu viel`
                        : `${fmtMinutes(Math.abs(diff))} fehlen`}
                  </div>
                )}
                {editingSchedule ? (
                  <div className="flex gap-2">
                    <button
                      onClick={saveSchedule}
                      disabled={diff !== 0 || isSaving}
                      className={`flex items-center gap-1 px-3 py-1 rounded text-xs font-medium transition-opacity ${
                        diff !== 0 || isSaving
                          ? "bg-muted text-muted-foreground cursor-not-allowed opacity-50"
                          : "bg-primary text-primary-foreground hover:opacity-90"
                      }`}
                    >
                      <Check size={12} /> Speichern
                    </button>
                    <button
                      onClick={cancelSchedule}
                      disabled={isSaving}
                      className="flex items-center gap-1 px-3 py-1 border border-border rounded text-xs text-muted-foreground hover:bg-muted transition-colors"
                    >
                      <X size={12} /> Abbrechen
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingSchedule(true)}
                    className="flex items-center gap-1 px-3 py-1 border border-border rounded text-xs text-muted-foreground hover:bg-muted transition-colors"
                  >
                    <Pencil size={12} /> Bearbeiten
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 pr-3 text-[10px] uppercase tracking-widest text-muted-foreground font-medium w-28">
                  Tag
                </th>
                <th className="text-left py-2 px-3 text-[10px] uppercase tracking-widest text-muted-foreground font-medium">
                  Dienstplan
                </th>
                <th className="text-left py-2 px-3 text-[10px] uppercase tracking-widest text-muted-foreground font-medium w-24">
                  Arbeitszeit
                </th>
              </tr>
            </thead>
            <tbody>
              {DAYS.map((day) => {
                const s = draft.schedule[day];
                const mins = dayTotalMinutes(s);
                const warn = hasLongBlock(s);
                return (
                  <tr key={day} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                    <td className="py-2.5 pr-3 text-xs font-medium">{day}</td>
                    <td className="py-2.5 px-3">
                      {editingSchedule && !readOnly ? (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-muted-foreground w-5">1.</span>
                            <TimeInput value={s.block1.start} onChange={(v) => updateBlock(day, "block1", "start", v)} />
                            <span className="text-muted-foreground text-xs">–</span>
                            <TimeInput value={s.block1.end} onChange={(v) => updateBlock(day, "block1", "end", v)} />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-muted-foreground w-5">2.</span>
                            <TimeInput value={s.block2.start} onChange={(v) => updateBlock(day, "block2", "start", v)} />
                            <span className="text-muted-foreground text-xs">–</span>
                            <TimeInput value={s.block2.end} onChange={(v) => updateBlock(day, "block2", "end", v)} />
                          </div>
                          {warn && (
                            <div className="flex items-center gap-1 text-amber-600 text-[10px]">
                              <AlertTriangle size={10} /> Block länger als 6 Stunden
                            </div>
                          )}
                        </div>
                      ) : (
                        <ScheduleCell day={s} />
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {mins > 0 ? (
                        <span className="text-xs font-mono tabular-nums">{fmtMinutes(mins)}</span>
                      ) : (
                        <span className="text-muted-foreground text-xs">–</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              <tr className="border-t border-border bg-muted/20">
                <td className="py-2 pr-3 text-xs font-semibold">Gesamt</td>
                <td />
                <td className="py-2 px-3">
                  <span
                    className={`text-xs font-mono tabular-nums font-semibold ${
                      editingSchedule && diff !== 0 ? "text-amber-600" : ""
                    }`}
                  >
                    {fmtMinutes(scheduledMin)}
                    {editingSchedule && ` / ${fmtMinutes(draftTargetMin)}`}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Azubi schedule – only shown when isAzubi */}
      {employee.isAzubi && (
        <div className="bg-card rounded-lg border border-primary/20 p-4 flex-1 min-w-0">
          <div className="flex items-center justify-between mb-3 gap-2">
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest">
                Azubi-Dienstplan
              </h3>
              <p className="text-[10px] text-muted-foreground mt-0.5">Schultagsmarkierung aktiv</p>
            </div>
            {!readOnly &&
              (editingAzubi ? (
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={saveAzubi}
                    disabled={isSaving}
                    className="flex items-center gap-1 px-3 py-1 bg-primary text-primary-foreground rounded text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    <Check size={12} /> Speichern
                  </button>
                  <button
                    onClick={cancelAzubi}
                    disabled={isSaving}
                    className="flex items-center gap-1 px-3 py-1 border border-border rounded text-xs text-muted-foreground hover:bg-muted transition-colors"
                  >
                    <X size={12} /> Abbrechen
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setEditingAzubi(true)}
                  className="flex items-center gap-1 px-3 py-1 border border-border rounded text-xs text-muted-foreground hover:bg-muted transition-colors shrink-0"
                >
                  <Pencil size={12} /> Bearbeiten
                </button>
              ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-3 text-[10px] uppercase tracking-widest text-muted-foreground font-medium w-28">
                    Tag
                  </th>
                  <th className="text-left py-2 px-3 text-[10px] uppercase tracking-widest text-muted-foreground font-medium">
                    Dienstplan
                  </th>
                  <th className="text-left py-2 px-3 text-[10px] uppercase tracking-widest text-muted-foreground font-medium w-24">
                    Arbeitszeit
                  </th>
                </tr>
              </thead>
              <tbody>
                {DAYS.map((day) => {
                  const a = draftAzubi[day];
                  const mins = azubiDayMinutes(a);
                  return (
                    <tr
                      key={day}
                      className={`border-b border-border/50 transition-colors ${
                        a.schule ? "bg-blue-50/60" : "hover:bg-muted/30"
                      }`}
                    >
                      <td className="py-2.5 pr-3 text-xs font-medium">{day}</td>
                      <td className="py-2.5 px-3">
                        {editingAzubi && !readOnly ? (
                          <div className="flex flex-col gap-1.5">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={a.schule}
                                onChange={(e) => updateAzubiDay(day, "schule", e.target.checked)}
                                className="w-3.5 h-3.5 accent-primary"
                              />
                              <span className="text-xs font-medium text-blue-700">Schule</span>
                            </label>
                            {a.schule ? (
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] text-muted-foreground">Arbeitszeit:</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={12}
                                  value={a.schuleHours}
                                  onChange={(e) => updateAzubiDay(day, "schuleHours", Number(e.target.value))}
                                  className="w-12 px-1.5 py-0.5 rounded border border-border bg-input-background text-xs text-center focus:outline-none focus:ring-1 focus:ring-ring"
                                />
                                <span className="text-[10px] text-muted-foreground">h</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={59}
                                  step={5}
                                  value={a.schuleMinutes}
                                  onChange={(e) => updateAzubiDay(day, "schuleMinutes", Number(e.target.value))}
                                  className="w-12 px-1.5 py-0.5 rounded border border-border bg-input-background text-xs text-center focus:outline-none focus:ring-1 focus:ring-ring"
                                />
                                <span className="text-[10px] text-muted-foreground">min</span>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] text-muted-foreground w-5">1.</span>
                                  <TimeInput
                                    value={a.block1.start}
                                    onChange={(v) => updateAzubiBlock(day, "block1", "start", v)}
                                  />
                                  <span className="text-muted-foreground text-xs">–</span>
                                  <TimeInput
                                    value={a.block1.end}
                                    onChange={(v) => updateAzubiBlock(day, "block1", "end", v)}
                                  />
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] text-muted-foreground w-5">2.</span>
                                  <TimeInput
                                    value={a.block2.start}
                                    onChange={(v) => updateAzubiBlock(day, "block2", "start", v)}
                                  />
                                  <span className="text-muted-foreground text-xs">–</span>
                                  <TimeInput
                                    value={a.block2.end}
                                    onChange={(v) => updateAzubiBlock(day, "block2", "end", v)}
                                  />
                                </div>
                              </>
                            )}
                          </div>
                        ) : a.schule ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                              Schule
                            </span>
                            {mins > 0 && (
                              <span className="text-[10px] text-muted-foreground font-mono">
                                {fmtMinutes(mins)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <ScheduleCell day={{ block1: a.block1, block2: a.block2 }} />
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        {mins > 0 ? (
                          <span className="text-xs font-mono tabular-nums">{fmtMinutes(mins)}</span>
                        ) : (
                          <span className="text-muted-foreground text-xs">–</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                <tr className="border-t border-border bg-muted/20">
                  <td className="py-2 pr-3 text-xs font-semibold">Gesamt</td>
                  <td />
                  <td className="py-2 px-3">
                    <span className="text-xs font-mono tabular-nums font-semibold">
                      {fmtMinutes(DAYS.reduce((s, d) => s + azubiDayMinutes(draftAzubi[d]), 0))}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
