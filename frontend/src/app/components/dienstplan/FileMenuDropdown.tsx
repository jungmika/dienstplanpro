import { useEffect, useRef, useState } from "react";
import { ChevronDown, FileDown, FolderOpen, Printer, Save } from "lucide-react";

export function FileMenuDropdown({
  hasUnsavedChanges,
  onOpen,
  onSave,
  onSaveAs,
  onPrint,
}: {
  hasUnsavedChanges: boolean;
  onOpen: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onPrint: () => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isMac =
    typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
  const saveShortcut = isMac ? "⌘S" : "Strg+S";

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function handleAction(action: () => void) {
    setOpen(false);
    action();
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center gap-1.5 px-3 py-1.5 border rounded text-xs font-medium transition-colors ${
          open
            ? "border-primary/40 bg-muted text-foreground"
            : "border-border text-foreground hover:bg-muted"
        }`}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {hasUnsavedChanges && (
          <span
            className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0"
            title="Es gibt ungespeicherte Änderungen"
          />
        )}
        <span>Datei</span>
        <ChevronDown size={13} className={`text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-1.5 w-52 rounded-lg border border-border bg-card shadow-lg py-1 z-30"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(onOpen)}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors text-left"
          >
            <FolderOpen size={13} className="text-muted-foreground shrink-0" />
            <span>Öffnen…</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(onSave)}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-muted transition-colors text-left ${
              hasUnsavedChanges ? "text-primary font-medium" : "text-foreground"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Save size={13} className={hasUnsavedChanges ? "text-primary shrink-0" : "text-muted-foreground shrink-0"} />
              <span>Speichern</span>
            </span>
            <span className="text-[10px] font-mono text-muted-foreground">{saveShortcut}</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(onSaveAs)}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors text-left"
          >
            <FileDown size={13} className="text-muted-foreground shrink-0" />
            <span>Speichern unter…</span>
          </button>

          <div className="border-t border-border my-1" />

          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(onPrint)}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors text-left"
          >
            <Printer size={13} className="text-muted-foreground shrink-0" />
            <span>Drucken…</span>
          </button>
        </div>
      )}
    </div>
  );
}
