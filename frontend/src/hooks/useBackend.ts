import { useCallback, useEffect, useState } from "react";
import {
  createArchiv,
  createMitarbeiter,
  deleteArchiv,
  deleteMitarbeiter,
  fetchArchivDetail,
  fetchArchive,
  fetchGruppen,
  fetchMitarbeiter,
  renameArchiv,
  restoreArchiv,
  saveMitarbeiterDienstplan,
  updateGruppeKibiz,
  updateMitarbeiterInfo,
} from "../api/dienstplanApi";
import {
  ArchivDetail,
  ArchivSummary,
  AzubiWeekSchedule,
  Employee,
  EmployeeInfoInput,
  GroupDto,
  WeekSchedule,
} from "../types/dienstplan";
import { notifyDataUpdated } from "../utils/syncChannel";

function toErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export function useBackend() {
  const [groups, setGroups] = useState<GroupDto[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [archives, setArchives] = useState<ArchivSummary[]>([]);
  const [activeArchive, setActiveArchive] = useState<ArchivDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [loadedGroups, loadedEmployees, loadedArchives] = await Promise.all([
        fetchGruppen(),
        fetchMitarbeiter(),
        fetchArchive(),
      ]);
      setGroups(loadedGroups);
      setEmployees(loadedEmployees);
      setArchives(loadedArchives);
    } catch (err) {
      setError(
        toErrorMessage(err, "Verbindung zum Backend fehlgeschlagen. Läuft der Server auf Port 8081?")
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const addEmployee = useCallback(
    async (input: EmployeeInfoInput): Promise<Employee | null> => {
      setIsSaving(true);
      setError(null);
      try {
        const groupId = input.groupId ?? groups.find((g) => g.bezeichnung === input.group)?.id;
        const created = await createMitarbeiter({ ...input, groupId });
        setEmployees((prev) => [...prev, created]);
        notifyDataUpdated();
        return created;
      } catch (err) {
        setError(toErrorMessage(err, "Mitarbeiter konnte nicht angelegt werden."));
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [groups]
  );

  const updateEmployeeInfo = useCallback(
    async (id: string, input: EmployeeInfoInput): Promise<Employee | null> => {
      setIsSaving(true);
      setError(null);
      try {
        const groupId = input.groupId ?? groups.find((g) => g.bezeichnung === input.group)?.id;
        const updated = await updateMitarbeiterInfo(id, { ...input, groupId });
        setEmployees((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
        notifyDataUpdated();
        return updated;
      } catch (err) {
        setError(toErrorMessage(err, "Mitarbeiterdaten konnten nicht gespeichert werden."));
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [groups]
  );

  const saveSchedule = useCallback(
    async (id: string, schedule: WeekSchedule): Promise<Employee | null> => {
      setIsSaving(true);
      setError(null);
      try {
        const updated = await saveMitarbeiterDienstplan(id, false, schedule);
        setEmployees((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
        notifyDataUpdated();
        return updated;
      } catch (err) {
        setError(toErrorMessage(err, "Dienstplan konnte nicht gespeichert werden."));
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  const saveAzubiSchedule = useCallback(
    async (id: string, azubiSchedule: AzubiWeekSchedule): Promise<Employee | null> => {
      setIsSaving(true);
      setError(null);
      try {
        const updated = await saveMitarbeiterDienstplan(id, true, azubiSchedule);
        setEmployees((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
        notifyDataUpdated();
        return updated;
      } catch (err) {
        setError(toErrorMessage(err, "Azubi-Dienstplan konnte nicht gespeichert werden."));
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  const removeEmployee = useCallback(async (id: string): Promise<boolean> => {
    setIsSaving(true);
    setError(null);
    try {
      await deleteMitarbeiter(id);
      setEmployees((prev) => prev.filter((e) => e.id !== id));
      notifyDataUpdated();
      return true;
    } catch (err) {
      setError(toErrorMessage(err, "Mitarbeiter konnte nicht entfernt werden."));
      return false;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const updateGroupKibiz = useCallback(
    async (id: number, kibizHours: number, kibizMinutes: number): Promise<GroupDto | null> => {
      setIsSaving(true);
      setError(null);
      try {
        const updated = await updateGruppeKibiz(id, kibizHours, kibizMinutes);
        setGroups((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
        notifyDataUpdated();
        return updated;
      } catch (err) {
        setError(toErrorMessage(err, "KiBiZ-Stunden konnten nicht gespeichert werden."));
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  const openArchive = useCallback(async (id: number): Promise<ArchivDetail | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const detail = await fetchArchivDetail(id);
      setActiveArchive(detail);
      return detail;
    } catch (err) {
      setError(toErrorMessage(err, "Archiv-Eintrag konnte nicht geladen werden."));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const closeArchive = useCallback(() => {
    setActiveArchive(null);
  }, []);

  const saveArchive = useCallback(async (name: string): Promise<ArchivSummary | null> => {
    setIsSaving(true);
    setError(null);
    try {
      const created = await createArchiv(name);
      setArchives((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      setError(toErrorMessage(err, "Dienstplan konnte nicht archiviert werden."));
      return null;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const renameArchiveItem = useCallback(async (id: number, name: string): Promise<ArchivSummary | null> => {
    setIsSaving(true);
    setError(null);
    try {
      const updated = await renameArchiv(id, name);
      setArchives((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setActiveArchive((prev) => (prev && prev.id === updated.id ? { ...prev, name: updated.name } : prev));
      return updated;
    } catch (err) {
      setError(toErrorMessage(err, "Archiv-Eintrag konnte nicht umbenannt werden."));
      return null;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const restoreArchiveItem = useCallback(
    async (id: number, backupCurrent: boolean, backupName?: string): Promise<boolean> => {
      setIsSaving(true);
      setError(null);
      try {
        const snapshot = await restoreArchiv(id, backupCurrent, backupName);
        setGroups(snapshot.gruppen);
        setEmployees(snapshot.mitarbeiter);
        setActiveArchive(null);
        const refreshedArchives = await fetchArchive();
        setArchives(refreshedArchives);
        notifyDataUpdated();
        return true;
      } catch (err) {
        setError(toErrorMessage(err, "Archiv-Eintrag konnte nicht wiederhergestellt werden."));
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  const deleteArchiveItem = useCallback(async (id: number): Promise<boolean> => {
    setIsSaving(true);
    setError(null);
    try {
      await deleteArchiv(id);
      setArchives((prev) => prev.filter((a) => a.id !== id));
      setActiveArchive((prev) => (prev && prev.id === id ? null : prev));
      return true;
    } catch (err) {
      setError(toErrorMessage(err, "Archiv-Eintrag konnte nicht gelöscht werden."));
      return false;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    groups,
    employees,
    archives,
    activeArchive,
    displayedGroups: activeArchive ? activeArchive.gruppen : groups,
    displayedEmployees: activeArchive ? activeArchive.mitarbeiter : employees,
    isLoading,
    isSaving,
    error,
    clearError,
    reload,
    addEmployee,
    updateEmployeeInfo,
    saveSchedule,
    saveAzubiSchedule,
    removeEmployee,
    updateGroupKibiz,
    openArchive,
    closeArchive,
    saveArchive,
    renameArchiveItem,
    restoreArchiveItem,
    deleteArchiveItem,
  };
}
