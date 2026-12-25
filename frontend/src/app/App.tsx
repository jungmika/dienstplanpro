import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Clock, X } from "lucide-react";
import { useDienstplanStore } from "../hooks/useDienstplanStore";
import { DEFAULT_GROUPS, Employee, EmployeeInfoInput, PrintJobItem } from "../types/dienstplan";
import { subscribePopoutClosed } from "../utils/syncChannel";
import { AddEmployeeModal } from "./components/dienstplan/AddEmployeeModal";
import { ConfirmDialog } from "./components/dienstplan/ConfirmDialog";
import { EmployeeInfoCard } from "./components/dienstplan/EmployeeInfoCard";
import { EmployeeScheduleSection } from "./components/dienstplan/EmployeeScheduleSection";
import { FileMenuDropdown } from "./components/dienstplan/FileMenuDropdown";
import { GroupOverview } from "./components/dienstplan/GroupOverview";
import { GroupStatsCard } from "./components/dienstplan/GroupStatsCard";
import { OverallOverview } from "./components/dienstplan/OverallOverview";
import { PopoutView } from "./components/dienstplan/PopoutView";
import { PrintModal } from "./components/dienstplan/PrintModal";
import { PrintView } from "./components/dienstplan/PrintView";
import { Sidebar } from "./components/dienstplan/Sidebar";

function makePopoutKey(mode: "overall" | "group" | "land" | "person", target?: string): string {
  return mode === "overall" ? "overall" : `${mode}:${target ?? ""}`;
}

function applyLandscapePrintStyle() {
  const styleId = "dienstplan-print-page-style";
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = "@page { size: A4 landscape; margin: 8mm; }";
}

export default function App() {
  const params = new URLSearchParams(window.location.search);
  if (params.has("popout")) {
    return <PopoutView />;
  }

  return <MainApp />;
}

function MainApp() {
  const {
    groups,
    employees,
    fileName,
    hasUnsavedChanges,
    lastSavedFeedback,
    error,
    clearError,
    addEmployee,
    updateEmployeeInfo,
    saveSchedule,
    saveAzubiSchedule,
    removeEmployee,
    updateGroupKibiz,
    openFromFile,
    saveToFile,
    saveAsFile,
  } = useDienstplanStore();

  const [selectedId, setSelectedId] = useState<string>("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showUnsavedOpenConfirm, setShowUnsavedOpenConfirm] = useState(false);
  const [printJobs, setPrintJobs] = useState<PrintJobItem[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [overallLandFilter, setOverallLandFilter] = useState<string>("ALL");

  const popoutRefs = useRef<Record<string, Window | null>>({});
  const [openPopouts, setOpenPopouts] = useState<Set<string>>(new Set());

  const syncOpenPopouts = useCallback(() => {
    setOpenPopouts((prev) => {
      let changed = false;
      const next = new Set<string>();
      for (const key of prev) {
        const win = popoutRefs.current[key];
        if (win && !win.closed) {
          next.add(key);
        } else {
          delete popoutRefs.current[key];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  useEffect(() => {
    const unsub = subscribePopoutClosed((key) => {
      delete popoutRefs.current[key];
      setOpenPopouts((prev) => {
        if (!prev.has(key)) return prev;
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    });
    window.addEventListener("focus", syncOpenPopouts);
    return () => {
      unsub();
      window.removeEventListener("focus", syncOpenPopouts);
    };
  }, [syncOpenPopouts]);

  // Tastenkürzel Strg+S / Cmd+S zum schnellen Speichern in die Datei
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveToFile();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saveToFile]);

  function togglePopout(mode: "overall" | "group" | "land" | "person", target?: string) {
    const key = makePopoutKey(mode, target);
    const existing = popoutRefs.current[key];
    if (existing && !existing.closed) {
      existing.close();
      delete popoutRefs.current[key];
      setOpenPopouts((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
      return;
    }

    const params = new URLSearchParams({ popout: mode, popoutKey: key });
    if (mode === "person" && target) {
      params.set("id", target);
    } else if (target) {
      params.set("name", target);
    }
    const url = `${window.location.pathname}?${params.toString()}`;
    const width = mode === "person" ? 720 : mode === "group" ? 900 : 1280;
    const height = mode === "person" ? 640 : mode === "group" ? 560 : 720;
    const win = window.open(url, `dienstplan_${key}`, `width=${width},height=${height},menubar=no,toolbar=no`);
    if (win) {
      popoutRefs.current[key] = win;
      setOpenPopouts((prev) => {
        const next = new Set(prev);
        next.add(key);
        return next;
      });
    }
  }

  const groupNames = useMemo(
    () => (groups.length > 0 ? groups.map((g) => g.bezeichnung) : [...DEFAULT_GROUPS]),
    [groups]
  );

  const selected = employees.find((e) => e.id === selectedId) ?? employees[0];

  useEffect(() => {
    if (employees.length > 0 && !employees.some((e) => e.id === selectedId)) {
      setSelectedId(employees[0].id);
    }
  }, [employees, selectedId]);

  useEffect(() => {
    const onAfterPrint = () => setPrintJobs([]);
    window.addEventListener("afterprint", onAfterPrint);
    return () => window.removeEventListener("afterprint", onAfterPrint);
  }, []);

  async function handleAddEmployee(input: EmployeeInfoInput): Promise<Employee | null> {
    const created = await addEmployee(input);
    if (created) {
      setSelectedId(created.id);
    }
    return created;
  }

  async function handleRemoveEmployee(id: string): Promise<boolean> {
    const remaining = employees.filter((e) => e.id !== id);
    const removed = await removeEmployee(id);
    if (removed && selectedId === id) {
      setSelectedId(remaining[0]?.id ?? "");
    }
    return removed;
  }

  function toggleGroup(g: string) {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      return next;
    });
  }

  function handleOpenRequest() {
    if (hasUnsavedChanges) {
      setShowUnsavedOpenConfirm(true);
      return;
    }
    void openFromFile();
  }

  function handlePrint(jobs: PrintJobItem[]) {
    setShowPrintModal(false);
    setPrintJobs(jobs);
    applyLandscapePrintStyle();
    setTimeout(() => {
      window.print();
    }, 60);
  }

  const activeGroupName = selected?.group ?? groupNames[0] ?? "Wichtel";
  const personPoppedOut = selected ? openPopouts.has(makePopoutKey("person", selected.id)) : false;
  const groupPoppedOut = openPopouts.has(makePopoutKey("group", activeGroupName));
  const currentOverallKey =
    overallLandFilter === "ALL" ? "overall" : makePopoutKey("land", overallLandFilter);
  const overallPoppedOut = openPopouts.has(currentOverallKey);

  return (
    <>
      <div className="no-print min-h-screen w-full flex flex-col bg-background font-[Inter,sans-serif]">
        {/* Sticky top header + error banner */}
        <div className="sticky top-0 z-20 shrink-0">
          <header className="flex items-center justify-between gap-3 px-5 py-3 border-b border-border bg-card">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center shrink-0">
                <Clock size={14} className="text-primary-foreground" />
              </div>
              <span className="font-semibold text-sm tracking-wide shrink-0">Dienstplan</span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-muted-foreground border-l border-border pl-3 truncate">
                <span className="truncate">{fileName ?? "Noch nicht als Datei gesichert"}</span>
                {hasUnsavedChanges && (
                  <span
                    className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium shrink-0"
                    title="Änderungen sind lokal im Browser gespeichert, aber noch nicht in der JSON-Datei gesichert."
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                    Ungespeichert
                  </span>
                )}
                {!hasUnsavedChanges && lastSavedFeedback && (
                  <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-700 font-medium shrink-0">
                    <Check size={10} />
                    Gespeichert
                  </span>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <FileMenuDropdown
                hasUnsavedChanges={hasUnsavedChanges}
                onOpen={handleOpenRequest}
                onSave={() => void saveToFile()}
                onSaveAs={() => void saveAsFile()}
                onPrint={() => setShowPrintModal(true)}
              />
            </div>
          </header>

          {error && (
            <div className="flex items-center justify-between gap-3 px-5 py-2 bg-destructive/10 border-b border-destructive/30 text-destructive text-xs">
              <div className="flex items-center gap-2">
                <AlertTriangle size={14} />
                <span>{error}</span>
              </div>
              <button
                onClick={clearError}
                className="p-0.5 hover:bg-destructive/10 rounded transition-colors"
                aria-label="Fehlermeldung schließen"
              >
                <X size={12} />
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex flex-1">
          <Sidebar
            groups={groupNames}
            employees={employees}
            selectedId={selected?.id}
            collapsedGroups={collapsedGroups}
            onToggleGroup={toggleGroup}
            onSelectEmployee={setSelectedId}
            onOpenAddModal={() => setShowAddModal(true)}
          />

          {/* Main page-scrolling workspace */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Upper 2-row aligned grid: Cards row + Schedules row */}
            <div className="p-4 grid grid-cols-1 lg:grid-cols-11 gap-4 items-stretch shrink-0">
              {/* Row 1 Left: Mitarbeiterdaten */}
              <div className="lg:col-span-5 min-w-0">
                {selected ? (
                  <EmployeeInfoCard
                    employee={selected}
                    groups={groupNames}
                    isSaving={false}
                    onUpdateInfo={updateEmployeeInfo}
                    onRemove={handleRemoveEmployee}
                  />
                ) : (
                  <div className="bg-card rounded-lg border border-border p-6 text-sm text-muted-foreground h-full flex flex-col justify-center gap-3">
                    <p>
                      Noch keine Mitarbeiter vorhanden. Lege links über das <strong>„+“</strong>-Symbol Mitarbeiter an oder lade eine gespeicherte Dienstplan-Datei über <strong>„Öffnen“</strong>.
                    </p>
                  </div>
                )}
              </div>

              {/* Row 1 Right: Gruppenstunden (KiBiZ – nur pädagogische Gruppen) */}
              <div className="lg:col-span-6 min-w-0">
                <GroupStatsCard
                  groups={groups}
                  employees={employees}
                  isSaving={false}
                  onSaveKibiz={updateGroupKibiz}
                />
              </div>

              {/* Row 2 Left: Dienstplan (+ Azubi-Dienstplan) */}
              <div className="lg:col-span-5 min-w-0">
                {selected && (
                  <EmployeeScheduleSection
                    key={selected.id}
                    employee={selected}
                    isSaving={false}
                    isPoppedOut={personPoppedOut}
                    onTogglePopout={() => togglePopout("person", selected.id)}
                    onSaveSchedule={saveSchedule}
                    onSaveAzubiSchedule={saveAzubiSchedule}
                  />
                )}
              </div>

              {/* Row 2 Right: Gruppenübersicht (bündig auf Höhe des Dienstplans) */}
              <div className="lg:col-span-6 min-w-0">
                <div
                  className={`bg-card rounded-lg border p-4 h-full transition-shadow ${
                    groupPoppedOut ? "border-primary/40 ring-1 ring-primary/35" : "border-border"
                  }`}
                >
                  <GroupOverview
                    employees={employees}
                    groupName={activeGroupName}
                    isPoppedOut={groupPoppedOut}
                    onTogglePopout={() => togglePopout("group", activeGroupName)}
                  />
                </div>
              </div>
            </div>

            {/* Bottom row: full-width Gesamtübersicht (grows naturally with page scroll) */}
            <div
              className={`border-t bg-card p-4 transition-shadow ${
                overallPoppedOut ? "border-t-primary/40 ring-1 ring-inset ring-primary/30" : "border-border"
              }`}
            >
              <OverallOverview
                employees={employees}
                groups={groups}
                onFilterChange={setOverallLandFilter}
                isPoppedOut={(landFilter) =>
                  openPopouts.has(landFilter === "ALL" ? "overall" : makePopoutKey("land", landFilter))
                }
                onTogglePopout={(landFilter) =>
                  landFilter === "ALL" ? togglePopout("overall") : togglePopout("land", landFilter)
                }
              />
            </div>
          </div>
        </div>

        {showAddModal && (
          <AddEmployeeModal
            groups={groupNames}
            isSaving={false}
            onClose={() => setShowAddModal(false)}
            onAdd={handleAddEmployee}
          />
        )}

        {showPrintModal && (
          <PrintModal
            groups={groups}
            employees={employees}
            onClose={() => setShowPrintModal(false)}
            onPrint={handlePrint}
          />
        )}

        {showUnsavedOpenConfirm && (
          <ConfirmDialog
            title="Ungespeicherte Änderungen"
            description="Es gibt Änderungen, die noch nicht in einer Datei gesichert sind. Wenn du jetzt eine andere Datei öffnest, wird der aktuelle Stand im Browser überschrieben."
            confirmLabel="Trotzdem öffnen"
            onCancel={() => setShowUnsavedOpenConfirm(false)}
            onConfirm={() => {
              setShowUnsavedOpenConfirm(false);
              void openFromFile();
            }}
          />
        )}
      </div>

      <PrintView jobs={printJobs} groups={groups} employees={employees} />
    </>
  );
}
