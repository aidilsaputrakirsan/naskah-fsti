import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export const UNDO_TOAST_MS = 6000;

/**
 * Bottom notice after an action that can be taken back ("Project archived ·
 * Undo"). It closes by itself after a few seconds; hovering or focusing it
 * holds it open so the Undo button never slips away under the pointer.
 */
export function UndoToast({
  message,
  undoLabel,
  closeLabel,
  busy = false,
  onUndo,
  onClose
}: {
  message: string;
  undoLabel: string;
  closeLabel: string;
  busy?: boolean;
  onUndo: () => void;
  onClose: () => void;
}) {
  const timer = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const stop = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  const start = () => {
    stop();
    timer.current = window.setTimeout(() => onCloseRef.current(), UNDO_TOAST_MS);
  };

  useEffect(() => {
    start();
    return stop;
    // A new message restarts the countdown.
  }, [message]);

  return (
    <div
      className="naskah-toast"
      role="status"
      aria-live="polite"
      onMouseEnter={stop}
      onMouseLeave={start}
      onFocus={stop}
      onBlur={start}
    >
      <span className="naskah-toast-message">{message}</span>
      <button type="button" className="naskah-toast-action" onClick={onUndo} disabled={busy}>
        {undoLabel}
      </button>
      <button type="button" className="naskah-toast-close" aria-label={closeLabel} onClick={onClose}>
        <X size={15} aria-hidden />
      </button>
    </div>
  );
}
