// Naskah FSTI: the logo intro plays once right after a user signs in.
// Signing in with Google leaves the page, so the request survives the
// redirect in sessionStorage (per tab) and is consumed on the next load.

export const INTRO_PENDING_KEY = "naskah-fsti.intro.pending";
export const INTRO_EVENT = "naskah-fsti:intro";
/** Hard stop in case the video stalls; the clip itself is 2.5 s. */
export const INTRO_MAX_MS = 4500;
export const INTRO_FADE_MS = 350;

export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Requests the intro. With `playNow` (password sign-in, no page reload) the
 * mounted intro starts at once; otherwise it plays on the next page load.
 */
export function requestIntro({ playNow = false }: { playNow?: boolean } = {}) {
  if (playNow) {
    window.dispatchEvent(new Event(INTRO_EVENT));
    return;
  }
  try {
    window.sessionStorage.setItem(INTRO_PENDING_KEY, "1");
  } catch {
    // Without storage the intro is simply skipped.
  }
}

/**
 * Reads and clears a pending request. A sign-in that failed or was cancelled
 * comes back to /signin, where the request is dropped instead of played.
 */
export function consumePendingIntro(pathname: string): boolean {
  let pending = false;
  try {
    pending = window.sessionStorage.getItem(INTRO_PENDING_KEY) === "1";
    window.sessionStorage.removeItem(INTRO_PENDING_KEY);
  } catch {
    return false;
  }
  return pending && !pathname.startsWith("/signin");
}
