import { useEffect, useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { Employee, EmployeeInfoInput } from "../../../types/dienstplan";
import { ConfirmDialog } from "./ConfirmDialog";

export function EmployeeInfoCard({
  employee,
  groups,
  isSaving,
  readOnly = false,
  onUpdateInfo,
  onRemove,
}: {
  employee: Employee;
  groups: string[];
  isSaving: boolean;
  readOnly?: boolean;
  onUpdateInfo: (id: string, input: EmployeeInfoInput) => Promise<Employee | null>;
  onRemove: (id: string) => Promise<boolean>;
}) {
  const [editingInfo, setEditingInfo] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [draft, setDraft] = useState<Employee>(employee);

  useEffect(() => {
    setDraft(employee);
  }, [employee]);

  useEffect(() => {
    setEditingInfo(false);
    setShowDeleteConfirm(false);
  }, [employee.id, readOnly]);

  async function saveInfo() {
    const updated = await onUpdateInfo(employee.id, {
      name: draft.name,
      weeklyHours: draft.weeklyHours,
      weeklyMinutes: draft.weeklyMinutes,
      group: draft.group,
      isAzubi: draft.isAzubi,
    });
    if (updated) {
      setEditingInfo(false);
    }
  }

  function cancelInfo() {
    setDraft(employee);
    setEditingInfo(false);
  }

  return (
    <div className="bg-card rounded-lg border border-border p-4 h-full">
      <div className="flex items-center justify-between mb-3 gap-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest">
          Mitarbeiterdaten
        </h3>
        {!readOnly && (
          <div className="flex gap-2 shrink-0">
            {editingInfo ? (
              <>
                <button
                  onClick={saveInfo}
                  disabled={isSaving || !draft.name.trim()}
                  className="flex items-center gap-1 px-3 py-1 bg-primary text-primary-foreground rounded text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  <Check size={12} /> Speichern
                </button>
                <button
                  onClick={cancelInfo}
                  disabled={isSaving}
                  className="flex items-center gap-1 px-3 py-1 border border-border rounded text-xs text-muted-foreground hover:bg-muted transition-colors"
                >
                  <X size={12} /> Abbrechen
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditingInfo(true)}
                className="flex items-center gap-1 px-3 py-1 border border-border rounded text-xs text-muted-foreground hover:bg-muted transition-colors"
              >
                <Pencil size={12} /> Bearbeiten
              </button>
            )}
            <button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isSaving}
              className="flex items-center gap-1 px-3 py-1 border border-destructive/40 text-destructive rounded text-xs font-medium hover:bg-destructive/10 transition-colors disabled:opacity-50"
            >
              <X size={12} /> Entfernen
            </button>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">
            Name
          </label>
          {editingInfo && !readOnly ? (
            <input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="w-full px-2 py-1 rounded border border-border bg-input-background text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
          ) : (
            <span className="text-sm font-medium">{employee.name}</span>
          )}
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">
            Wochenstunden
          </label>
          {editingInfo && !readOnly ? (
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={0}
                max={99}
                value={draft.weeklyHours}
                onChange={(e) => setDraft({ ...draft, weeklyHours: Number(e.target.value) })}
                className="w-14 px-2 py-1 rounded border border-border bg-input-background text-sm text-center focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <span className="text-xs text-muted-foreground">h</span>
              <input
                type="number"
                min={0}
                max={59}
                step={5}
                value={draft.weeklyMinutes}
                onChange={(e) => setDraft({ ...draft, weeklyMinutes: Number(e.target.value) })}
                className="w-14 px-2 py-1 rounded border border-border bg-input-background text-sm text-center focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <span className="text-xs text-muted-foreground">min</span>
            </div>
          ) : (
            <span className="text-sm font-medium font-mono">
              {employee.weeklyHours}h {String(employee.weeklyMinutes).padStart(2, "0")}m
            </span>
          )}
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-1">
            Gruppe
          </label>
          {editingInfo && !readOnly ? (
            <select
              value={draft.group}
              onChange={(e) => setDraft({ ...draft, group: e.target.value })}
              className="w-full px-2 py-1 rounded border border-border bg-input-background text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          ) : (
            <span className="inline-block text-sm font-medium px-2 py-0.5 rounded bg-secondary text-secondary-foreground">
              {employee.group}
            </span>
          )}
        </div>
        <div className="flex flex-col justify-center">
          <label className="text-[10px] uppercase tracking-widest text-muted-foreground block mb-2">
            Status
          </label>
          <label
            className={`flex items-center gap-2 text-sm select-none ${
              editingInfo && !readOnly ? "cursor-pointer" : "cursor-default"
            }`}
          >
            <input
              type="checkbox"
              checked={draft.isAzubi}
              disabled={!editingInfo || readOnly}
              onChange={(e) => setDraft({ ...draft, isAzubi: e.target.checked })}
              className="w-3.5 h-3.5 accent-primary disabled:opacity-60"
            />
            <span className={draft.isAzubi ? "font-medium text-primary" : "text-muted-foreground"}>
              Azubi / SchülerIn
            </span>
          </label>
        </div>
      </div>
      {showDeleteConfirm && (
        <ConfirmDialog
          title="Mitarbeiter entfernen"
          description={`Möchtest du „${employee.name}“ und den zugehörigen Dienstplan wirklich entfernen?`}
          confirmLabel="Entfernen"
          destructive
          onCancel={() => setShowDeleteConfirm(false)}
          onConfirm={() => {
            setShowDeleteConfirm(false);
            void onRemove(employee.id);
          }}
        />
      )}
    </div>
  );
}
