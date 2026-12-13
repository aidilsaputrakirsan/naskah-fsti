import { useCallback, useEffect, useMemo, useState } from "react";
import type * as Y from "yjs";
import {
  acceptAllSuggestions,
  acceptSuggestion,
  rejectAllSuggestions,
  rejectSuggestion,
  resolveSuggestions,
  suggestionsMap,
  type ResolvedSuggestion
} from "@/features/trackChanges/model";
import { TrackedChangesStore } from "@/features/trackChanges/trackChangesDecorations";

function preferenceKey(projectId: string, userId: string) {
  return `naskah:track-changes:${userId}:${projectId}`;
}

function readPreference(key: string) {
  try {
    return window.localStorage.getItem(key) === "on";
  } catch {
    return false;
  }
}

/** Whether this user's own edits in this project are recorded as suggestions. */
export function useTrackChangesPreference(projectId: string, userId: string, allowed: boolean) {
  const key = preferenceKey(projectId, userId);
  const [enabled, setEnabledState] = useState(() => readPreference(key));
  useEffect(() => {
    setEnabledState(readPreference(key));
  }, [key]);
  const setEnabled = useCallback(
    (next: boolean) => {
      setEnabledState(next);
      try {
        if (next) window.localStorage.setItem(key, "on");
        else window.localStorage.removeItem(key);
      } catch {
        // Private browsing: the choice lasts for this page only.
      }
    },
    [key]
  );
  return { enabled: allowed && enabled, setEnabled };
}

export type TrackedChangesController = {
  suggestions: ResolvedSuggestion[];
  store: TrackedChangesStore;
  accept: (id: string) => void;
  reject: (id: string) => void;
  acceptAll: () => void;
  rejectAll: () => void;
};

/** Live suggestions of the open document. */
export function useTrackedChanges(ydoc: Y.Doc | null): TrackedChangesController {
  const store = useMemo(() => new TrackedChangesStore(), []);
  const [suggestions, setSuggestions] = useState<ResolvedSuggestion[]>([]);

  useEffect(() => {
    if (!ydoc) {
      setSuggestions([]);
      store.set({ text: "", suggestions: [] });
      return;
    }
    const ytext = ydoc.getText("main");
    const map = suggestionsMap(ydoc);
    const refresh = () => {
      const next = resolveSuggestions(ydoc, ytext);
      setSuggestions(next);
      store.set({ text: ytext.toString(), suggestions: next });
    };
    refresh();
    ytext.observe(refresh);
    map.observe(refresh);
    return () => {
      ytext.unobserve(refresh);
      map.unobserve(refresh);
    };
  }, [store, ydoc]);

  return {
    suggestions,
    store,
    accept: useCallback((id: string) => ydoc && acceptSuggestion(ydoc, id), [ydoc]),
    reject: useCallback((id: string) => ydoc && rejectSuggestion(ydoc, id), [ydoc]),
    acceptAll: useCallback(() => ydoc && acceptAllSuggestions(ydoc), [ydoc]),
    rejectAll: useCallback(() => ydoc && rejectAllSuggestions(ydoc), [ydoc])
  };
}
