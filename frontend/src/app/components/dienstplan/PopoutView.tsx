import { useCallback, useEffect, useState } from "react";
import { Clock, Minimize2, Printer } from "lucide-react";
import { Employee, GroupDto, PrintJobItem } from "../../../types/dienstplan";
import { STORAGE_KEY, loadFromLocalStorage } from "../../../utils/localStorageStore";
import { notifyPopoutClosed, subscribeDataUpdated } from "../../../utils/syncChannel";
import { EmployeeScheduleSection } from "./EmployeeScheduleSection";
import { GroupOverview } from "./GroupOverview";
import { OverallOverview } from "./OverallOverview";
import { PrintView } from "./PrintView";

export function PopoutView() {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get("popout") ?? "overall";
  const name = params.get("name") ?? "";
  const personId = params.get("id") ?? "";
  const popoutKey =
    params.get("popoutKey") ??
    (mode === "group"
      ? `group:${name}`
      : mode === "land"
        ? `land:${name}`
        : mode === "person"
          ? `person:${personId}`
          : "overall");

  const [groups, setGroups] = useState<GroupDto[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const loadData = useCallback(() => {
    const data = loadFromLocalStorage();
    setGroups(data.groups);
    setEmployees(data.employees);
  }, []);

  useEffect(() => {
    loadData();
    const unsubChannel = subscribeDataUpdated(loadData);
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        loadData();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      unsubChannel();
      window.removeEventListener("storage", onStorage);
    };
  }, [loadData]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      notifyPopoutClosed(popoutKey);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [popoutKey]);

  const selectedPerson = mode === "person" ? employees.find((e) => e.id === personId) : undefined;

  const title =
    mode === "group"
      ? `Gruppenübersicht · ${name}`
      : mode === "land"
        ? `Übersicht · ${name}`
        : mode === "person"
          ? `Dienstplan · ${selectedPerson?.name ?? "Mitarbeiter"}`
          : "Gesamtübersicht";

  useEffect(() => {
    document.title = `${title} – Dienstplan`;
  }, [title]);

  const printJobs: PrintJobItem[] = [
    mode === "group"
      ? { key: popoutKey, mode: "group", label: name, categoryLabel: "Gruppe", groupName: name, copies: 1 }
      : mode === "land"
        ? { key: popoutKey, mode: "land", label: name, categoryLabel: "Land", land: name, copies: 1 }
        : mode === "person"
          ? {
              key: popoutKey,
              mode: "person",
              label: selectedPerson?.name ?? "Mitarbeiter",
              categoryLabel: "Person",
              employeeId: personId,
              copies: 1,
            }
          : { key: popoutKey, mode: "overall", label: "Gesamtübersicht", categoryLabel: "Gesamt", copies: 1 },
  ];

  function handlePrint() {
    const styleId = "dienstplan-print-page-style";
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = "@page { size: A4 landscape; margin: 8mm; }";
    window.print();
  }

  function handleClose() {
    notifyPopoutClosed(popoutKey);
    window.close();
  }

  const noopSave = async () => null;

  return (
    <>
      <div className="no-print min-h-screen w-full flex flex-col bg-background font-[Inter,sans-serif]">
        <header className="sticky top-0 z-20 flex items-center justify-between px-5 py-3 border-b border-border bg-card shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
              <Clock size={14} className="text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm tracking-wide">{title}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-border rounded text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <Printer size={12} /> Drucken
            </button>
            <button
              onClick={handleClose}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-primary/40 bg-primary/10 rounded text-xs font-medium text-primary hover:bg-primary/15 transition-colors"
              title="Fenster schließen"
            >
              <Minimize2 size={12} /> Einklappen
            </button>
          </div>
        </header>

        <main className="flex-1 p-4">
          {mode === "person" ? (
            selectedPerson ? (
              <div className="flex flex-col gap-4">
                <div className="bg-card border border-border rounded-lg p-4 flex flex-wrap gap-6 text-sm">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Name</div>
                    <div className="font-medium mt-0.5">{selectedPerson.name}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Gruppe</div>
                    <div className="font-medium mt-0.5">{selectedPerson.group}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Wochenstunden</div>
                    <div className="font-mono font-medium mt-0.5">
                      {selectedPerson.weeklyHours}h {String(selectedPerson.weeklyMinutes).padStart(2, "0")}m
                    </div>
                  </div>
                </div>
                <EmployeeScheduleSection
                  employee={selectedPerson}
                  isSaving={false}
                  readOnly={true}
                  onSaveSchedule={noopSave}
                  onSaveAzubiSchedule={noopSave}
                />
              </div>
            ) : (
              <div className="bg-card border border-border rounded-lg p-6 text-sm text-muted-foreground italic">
                Dieser Mitarbeiter ist nicht mehr vorhanden.
              </div>
            )
          ) : mode === "group" ? (
            <div className="bg-card border border-border rounded-lg p-4">
              <GroupOverview employees={employees} groupName={name} />
            </div>
          ) : (
            <div className="bg-card border border-border rounded-lg p-4">
              <OverallOverview
                employees={employees}
                groups={groups}
                initialFilter={mode === "land" ? name : "ALL"}
                hideFilter={mode === "land"}
                title={title}
              />
            </div>
          )}
        </main>
      </div>

      <PrintView jobs={printJobs} groups={groups} employees={employees} />
    </>
  );
}
