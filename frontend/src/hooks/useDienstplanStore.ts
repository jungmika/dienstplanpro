import { useCallback, useEffect, useRef, useState } from "react";
import {
  AzubiWeekSchedule,
  DienstplanFileData,
  Employee,
  EmployeeInfoInput,
  GroupDto,
  WeekSchedule,
  emptyAzubiSchedule,
  emptySchedule,
} from "../types/dienstplan";
import {
  DEFAULT_FILE_NAME,
  loadFromLocalStorage,
  openJsonFile,
  saveJsonFile,
  saveJsonFileAs,
  saveToLocalStorage,
} from "../utils/localStorageStore";
import { notifyDataUpdated } from "../utils/syncChannel";

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `emp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function toErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function useDienstplanStore() {
  const initialRef = useRef<{ groups: GroupDto[]; employees: Employee[] } | null>(null);
  if (initialRef.current === null) {
    initialRef.current = loadFromLocalStorage();
  }

  const [groups, setGroups] = useState<GroupDto[]>(initialRef.current.groups);
  const [employees, setEmployees] = useState<Employee[]>(initialRef.current.employees);
  const [fileName, setFileName] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileHandleRef = useRef<FileSystemFileHandle | null>(null);
  const groupsRef = useRef(groups);
  const employeesRef = useRef(employees);

  useEffect(() => {
    groupsRef.current = groups;
  }, [groups]);

  useEffect(() => {
    employeesRef.current = employees;
  }, [employees]);

  const persistLocal = useCallback((nextGroups: GroupDto[], nextEmployees: Employee[], markDirty = true) => {
    setGroups(nextGroups);
    setEmployees(nextEmployees);
    groupsRef.current = nextGroups;
    employeesRef.current = nextEmployees;
    saveToLocalStorage(nextGroups, nextEmployees);
    if (markDirty) {
      setHasUnsavedChanges(true);
    }
    notifyDataUpdated();
  }, []);

  const addEmployee = useCallback(
    async (input: EmployeeInfoInput): Promise<Employee | null> => {
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        setError("Name darf nicht leer sein.");
        return null;
      }
      setError(null);
      const groupDto = groupsRef.current.find((g) => g.bezeichnung === input.group);
      const created: Employee = {
        id: createId(),
        name: trimmedName,
        weeklyHours: Math.max(0, input.weeklyHours),
        weeklyMinutes: Math.max(0, Math.min(59, input.weeklyMinutes)),
        group: input.group,
        groupId: groupDto?.id,
        isAzubi: Boolean(input.isAzubi),
        schedule: emptySchedule(),
        azubiSchedule: emptyAzubiSchedule(),
      };
      persistLocal(groupsRef.current, [...employeesRef.current, created]);
      return created;
    },
    [persistLocal]
  );

  const updateEmployeeInfo = useCallback(
    async (id: string, input: EmployeeInfoInput): Promise<Employee | null> => {
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        setError("Name darf nicht leer sein.");
        return null;
      }
      setError(null);
      const groupDto = groupsRef.current.find((g) => g.bezeichnung === input.group);
      let updatedEmployee: Employee | null = null;
      const nextEmployees = employeesRef.current.map((e) => {
        if (e.id !== id) return e;
        updatedEmployee = {
          ...e,
          name: trimmedName,
          weeklyHours: Math.max(0, input.weeklyHours),
          weeklyMinutes: Math.max(0, Math.min(59, input.weeklyMinutes)),
          group: input.group,
          groupId: groupDto?.id,
          isAzubi: Boolean(input.isAzubi),
        };
        return updatedEmployee;
      });
      if (updatedEmployee) {
        persistLocal(groupsRef.current, nextEmployees);
      }
      return updatedEmployee;
    },
    [persistLocal]
  );

  const saveSchedule = useCallback(
    async (id: string, schedule: WeekSchedule): Promise<Employee | null> => {
      setError(null);
      let updatedEmployee: Employee | null = null;
      const nextEmployees = employeesRef.current.map((e) => {
        if (e.id !== id) return e;
        updatedEmployee = { ...e, schedule };
        return updatedEmployee;
      });
      if (updatedEmployee) {
        persistLocal(groupsRef.current, nextEmployees);
      }
      return updatedEmployee;
    },
    [persistLocal]
  );

  const saveAzubiSchedule = useCallback(
    async (id: string, azubiSchedule: AzubiWeekSchedule): Promise<Employee | null> => {
      setError(null);
      let updatedEmployee: Employee | null = null;
      const nextEmployees = employeesRef.current.map((e) => {
        if (e.id !== id) return e;
        updatedEmployee = { ...e, azubiSchedule };
        return updatedEmployee;
      });
      if (updatedEmployee) {
        persistLocal(groupsRef.current, nextEmployees);
      }
      return updatedEmployee;
    },
    [persistLocal]
  );

  const removeEmployee = useCallback(
    async (id: string): Promise<boolean> => {
      setError(null);
      const nextEmployees = employeesRef.current.filter((e) => e.id !== id);
      persistLocal(groupsRef.current, nextEmployees);
      return true;
    },
    [persistLocal]
  );

  const updateGroupKibiz = useCallback(
    async (id: number, kibizHours: number, kibizMinutes: number): Promise<GroupDto | null> => {
      setError(null);
      let updatedGroup: GroupDto | null = null;
      const nextGroups = groupsRef.current.map((g) => {
        if (g.id !== id) return g;
        updatedGroup = {
          ...g,
          kibizHours: Math.max(0, kibizHours),
          kibizMinutes: Math.max(0, Math.min(59, kibizMinutes)),
        };
        return updatedGroup;
      });
      if (updatedGroup) {
        persistLocal(nextGroups, employeesRef.current);
      }
      return updatedGroup;
    },
    [persistLocal]
  );

  const openFromFile = useCallback(async (): Promise<boolean> => {
    setError(null);
    try {
      const result = await openJsonFile();
      if (!result) return false;
      fileHandleRef.current = result.handle;
      setFileName(result.fileName);
      setHasUnsavedChanges(false);
      persistLocal(result.data.groups, result.data.employees, false);
      return true;
    } catch (err) {
      setError(toErrorMessage(err, "Datei konnte nicht geöffnet werden."));
      return false;
    }
  }, [persistLocal]);

  const buildFileData = useCallback(
    (): DienstplanFileData => ({
      version: 1,
      exportedAt: new Date().toISOString(),
      groups: groupsRef.current,
      employees: employeesRef.current,
    }),
    []
  );

  const saveToFile = useCallback(async (): Promise<boolean> => {
    setError(null);
    try {
      const result = await saveJsonFile(
        buildFileData(),
        fileHandleRef.current,
        fileName ?? DEFAULT_FILE_NAME
      );
      if (!result) return false;
      fileHandleRef.current = result.handle;
      setFileName(result.fileName);
      setHasUnsavedChanges(false);
      return true;
    } catch (err) {
      setError(toErrorMessage(err, "Datei konnte nicht gespeichert werden."));
      return false;
    }
  }, [buildFileData, fileName]);

  const saveAsFile = useCallback(async (): Promise<boolean> => {
    setError(null);
    try {
      const result = await saveJsonFileAs(buildFileData(), fileName ?? DEFAULT_FILE_NAME);
      if (!result) return false;
      fileHandleRef.current = result.handle;
      setFileName(result.fileName);
      setHasUnsavedChanges(false);
      return true;
    } catch (err) {
      setError(toErrorMessage(err, "Datei konnte nicht gespeichert werden."));
      return false;
    }
  }, [buildFileData, fileName]);

  const clearError = useCallback(() => setError(null), []);

  return {
    groups,
    employees,
    fileName,
    hasUnsavedChanges,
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
  };
}
