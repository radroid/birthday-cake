import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Look, Stage } from "../scene/stage";

/** How long to wait for the 3D cake, in ms, before showing the drawn one. */
const patience = 12_000;

/**
 * Loads the 3D scene into `host`. The drawn cake only takes over ("flat") when
 * the scene cannot run or takes too long, and then it stays, so nobody sees
 * one cake turn into another.
 */
export function useStage(
  look: Look,
  playable: boolean,
  events: {
    onLeft?: (left: number, centreOnly: boolean) => void;
    onOut?: () => void;
    onParty?: () => void;
  } = {},
) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage>(undefined);
  const flat = useRef(false);
  const [mode, setMode] = useState<"loading" | "live" | "flat">("loading");
  const { flavour, count, digits, name } = look;

  function goFlat() {
    flat.current = true;
    stage.current?.dispose();
    stage.current = undefined;
    setMode("flat");
  }
  const onLeft = useEffectEvent((left: number, centreOnly: boolean) =>
    events.onLeft?.(left, centreOnly),
  );
  const onOut = useEffectEvent(() => events.onOut?.());
  const onParty = useEffectEvent(() => events.onParty?.());
  const start = useEffectEvent(
    async (box: HTMLElement, wanted: () => boolean) => {
      try {
        const { createStage } = await import("../scene/stage");
        if (!wanted() || flat.current) return;
        const ready = await createStage(box, {
          look,
          playable,
          open: !playable,
          still: matchMedia("(prefers-reduced-motion: reduce)").matches,
          onLeft,
          onOut,
          onParty,
          onLost: goFlat,
        });
        if (!wanted() || flat.current) return ready.dispose();
        stage.current = ready;
        setMode("live");
      } catch {
        if (wanted()) goFlat();
      }
    },
  );
  const giveUp = useEffectEvent(() => {
    if (mode === "loading") goFlat();
  });
  useEffect(() => {
    let here = true,
      timer = 0;
    // Time in another app does not count.
    function wait() {
      clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(giveUp, patience);
    }
    wait();
    document.addEventListener("visibilitychange", wait);
    if (host.current) void start(host.current, () => here);
    return () => {
      here = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wait);
      stage.current?.dispose();
      stage.current = undefined;
    };
  }, []);
  useEffect(() => {
    stage.current?.dress({ flavour, count, digits, name });
  }, [mode, flavour, count, digits, name]);
  return { host, stage, mode, goFlat };
}
