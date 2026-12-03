'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ApiVariableName, OPERATING_SYSTEMS, OperatingSystem, defaultVariableValues } from "./apiDocsConfig";

const OS_STORAGE_KEY = "thub-api-docs-os";

type CodeVariablesContextValue = {
  values: Record<ApiVariableName, string>;
  setValue: (name: ApiVariableName, value: string) => void;
  resetValues: (names: ApiVariableName[]) => void;
  os: OperatingSystem;
  setOs: (os: OperatingSystem) => void;
};

const CodeVariablesContext = createContext<CodeVariablesContextValue | null>(null);

function isOperatingSystem(value: unknown): value is OperatingSystem {
  return OPERATING_SYSTEMS.some((os) => os.id === value);
}

function detectOs(): OperatingSystem {
  const platform = navigator.platform || navigator.userAgent;
  if (/win/i.test(platform)) return "windows";
  if (/mac/i.test(platform)) return "mac";
  return "linux";
}

function readStoredOs(): OperatingSystem | null {
  try {
    const stored = localStorage.getItem(OS_STORAGE_KEY);
    return isOperatingSystem(stored) ? stored : null;
  } catch {
    return null;
  }
}

// Lives in the API docs layout, so edits survive navigation between doc pages.
// The OS choice is also saved, so it applies on every visit.
export function CodeVariablesProvider({ children }: { children: React.ReactNode }) {
  const [values, setValues] = useState(defaultVariableValues);
  const [os, setOsState] = useState<OperatingSystem>("linux");

  // The server can't know the visitor's OS, so pick it after hydration
  useEffect(() => {
    setOsState(readStoredOs() ?? detectOs());
  }, []);

  const setOs = useCallback((next: OperatingSystem) => {
    setOsState(next);
    try {
      localStorage.setItem(OS_STORAGE_KEY, next);
    } catch {
      // Storage can be blocked; the choice still applies for this visit
    }
  }, []);

  const setValue = useCallback((name: ApiVariableName, value: string) => {
    setValues((prev) => (prev[name] === value ? prev : { ...prev, [name]: value }));
  }, []);

  const resetValues = useCallback((names: ApiVariableName[]) => {
    const defaults = defaultVariableValues();
    setValues((prev) => {
      const next = { ...prev };
      names.forEach((name) => { next[name] = defaults[name]; });
      return next;
    });
  }, []);

  const context = useMemo(
    () => ({ values, setValue, resetValues, os, setOs }),
    [values, setValue, resetValues, os, setOs]
  );

  return <CodeVariablesContext.Provider value={context}>{children}</CodeVariablesContext.Provider>;
}

export function useCodeVariables(): CodeVariablesContextValue {
  const context = useContext(CodeVariablesContext);
  if (!context) throw new Error("useCodeVariables must be used inside CodeVariablesProvider");
  return context;
}
