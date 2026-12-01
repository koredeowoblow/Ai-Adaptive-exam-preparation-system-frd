import * as React from 'react';

const DEVTOOLS_SHIFT_KEYS = new Set(['i', 'j', 'c', 'k']);
const MAC_ALT_KEYS = new Set(['i', 'j', 'c', 'u']);
const MAC_ALT_CODES = new Set(['KeyI', 'KeyJ', 'KeyC', 'KeyU']);

/**
 * Returns true if the keyboard event matches common browser DevTools,
 * element inspector, console, or view-source shortcuts across Windows/Linux/macOS.
 */
export function isInspectShortcut(e: KeyboardEvent): boolean {
  const key = (e.key || '').toLowerCase();

  // F12
  if (e.key === 'F12' || e.code === 'F12') {
    return true;
  }

  // Windows/Linux/macOS: Ctrl+Shift+I/J/C/K or Cmd+Shift+I/J/C/K
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && DEVTOOLS_SHIFT_KEYS.has(key)) {
    return true;
  }

  // macOS: Cmd+Option+I/J/C/U (Option alters e.key on macOS, so check e.code too)
  if (e.metaKey && e.altKey && (MAC_ALT_KEYS.has(key) || MAC_ALT_CODES.has(e.code))) {
    return true;
  }

  // View Source: Ctrl+U / Cmd+U
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (key === 'u' || e.code === 'KeyU')) {
    return true;
  }

  return false;
}

/**
 * App-wide anti-inspect deterrent: disables context menu (Right-Click -> Inspect)
 * and DevTools / View Source keyboard shortcuts without stopping event propagation
 * so exam proctoring hooks can still record violations.
 */
export function useInspectGuard(enabled = true) {
  React.useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isInspectShortcut(e)) {
        e.preventDefault();
      }
    };

    const handleDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'IMG' || target.closest('svg'))) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu, { capture: true });
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    document.addEventListener('dragstart', handleDragStart, { capture: true });

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, { capture: true });
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      document.removeEventListener('dragstart', handleDragStart, { capture: true });
    };
  }, [enabled]);
}
