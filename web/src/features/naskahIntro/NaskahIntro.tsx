import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { readStoredLocale, translate } from "@/lib/i18n";
import introMp4 from "./media/naskah-intro.mp4?url";
import introWebm from "./media/naskah-intro.webm?url";
import {
  consumePendingIntro,
  INTRO_EVENT,
  INTRO_FADE_MS,
  INTRO_MAX_MS,
  prefersReducedMotion
} from "./intro";
import "./intro.css";

type Phase = "hidden" | "playing" | "leaving";

export function NaskahIntro({ initiallyPlaying }: { initiallyPlaying: boolean }) {
  const [phase, setPhase] = useState<Phase>(initiallyPlaying ? "playing" : "hidden");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const t = (key: string) => translate(readStoredLocale(), key);

  const finish = useCallback(() => {
    setPhase((current) => (current === "playing" ? "leaving" : current));
  }, []);

  useEffect(() => {
    const start = () => {
      if (!prefersReducedMotion()) setPhase("playing");
    };
    window.addEventListener(INTRO_EVENT, start);
    return () => window.removeEventListener(INTRO_EVENT, start);
  }, []);

  useEffect(() => {
    if (phase === "playing") {
      const video = videoRef.current;
      if (video) {
        video.currentTime = 0;
        // Autoplay can be refused (power saving, policies): go straight in.
        void video.play()?.catch(finish);
      }
      const onKey = (event: KeyboardEvent) => {
        if (event.key === "Escape") finish();
      };
      window.addEventListener("keydown", onKey);
      const timer = window.setTimeout(finish, INTRO_MAX_MS);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener("keydown", onKey);
      };
    }
    if (phase === "leaving") {
      const timer = window.setTimeout(() => setPhase("hidden"), INTRO_FADE_MS);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [finish, phase]);

  if (phase === "hidden") return null;
  return (
    <div
      className="nf-intro"
      data-leaving={phase === "leaving" ? "true" : undefined}
      role="presentation"
      onClick={finish}
    >
      <video
        ref={videoRef}
        className="nf-intro-video"
        muted
        playsInline
        autoPlay
        preload="auto"
        aria-label={t("intro.label")}
        onEnded={finish}
        onError={finish}
      >
        <source src={introWebm} type="video/webm" />
        <source src={introMp4} type="video/mp4" />
      </video>
      <button type="button" className="nf-intro-skip" onClick={finish}>
        {t("intro.skip")}
      </button>
    </div>
  );
}

/** Mounts the intro beside the app so it also covers the boot screen. */
export function startNaskahIntro() {
  const playNow = consumePendingIntro(window.location.pathname) && !prefersReducedMotion();
  const host = document.createElement("div");
  host.id = "naskah-intro-root";
  document.body.appendChild(host);
  createRoot(host).render(<NaskahIntro initiallyPlaying={playNow} />);
}
