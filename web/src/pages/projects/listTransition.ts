import { flushSync } from "react-dom";

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<unknown> };
};

/** Class that gives each table row its own transition layer while it is set. */
export const LIST_TRANSITION_CLASS = "is-list-transition";

export function prefersReducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Runs a React state update so the rows of `list` glide to their new place
 * (sort, filter, a row leaving) instead of jumping. Rows only get their own
 * view-transition layer while this runs, so page-to-page transitions stay a
 * plain cross-fade. Browsers without view transitions, and users who asked for
 * reduced motion, get the update immediately.
 */
export function updateWithListTransition(list: HTMLElement | null, update: () => void) {
  const doc = document as ViewTransitionDocument;
  if (typeof doc.startViewTransition !== "function" || prefersReducedMotion()) {
    update();
    return;
  }
  // Without a list (an empty filter) the rest of the page still transitions.
  list?.classList.add(LIST_TRANSITION_CLASS);
  try {
    const transition = doc.startViewTransition(() => flushSync(update));
    void transition.finished.finally(() => list?.classList.remove(LIST_TRANSITION_CLASS));
  } catch {
    list?.classList.remove(LIST_TRANSITION_CLASS);
    update();
  }
}
