import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Look, Stage } from "../scene/stage";

/**
 * Loads the 3D scene into `host`. "loading" shows the drawn cake, which also
 * takes over ("flat") when the scene cannot run or someone was quicker.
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
  useEffect(() => {
    let here = true;
    if (host.current) void start(host.current, () => here);
    return () => {
      here = false;
      stage.current?.dispose();
      stage.current = undefined;
    };
  }, []);
  useEffect(() => {
    stage.current?.dress({ flavour, count, digits, name });
  }, [mode, flavour, count, digits, name]);
  return { host, stage, mode, goFlat };
}
