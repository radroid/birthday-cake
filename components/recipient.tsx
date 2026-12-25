import { useEffect, useRef, useState } from "react";
import {
  cakeFromPath,
  candleLimit,
  isNewerLink,
  type CakeData,
} from "../lib/cake-encoding";
import { revealTiming } from "../lib/reveal";
import { Cake } from "./cake";
import { Microphone } from "./microphone";
import { useStage } from "./use-stage";

export function Recipient({ path }: { path: string }) {
  const cake = cakeFromPath(path);
  if (cake) return <Gift cake={cake} />;
  if (isNewerLink(path))
    return (
      <div className="damaged">
        <h1>Reload to open this cake</h1>
        <p>It was made with a newer version of this page.</p>
        <button onClick={() => location.reload()}>Reload</button>
      </div>
    );
  return (
    <div className="damaged">
      <h1>This cake link is damaged</h1>
      <p>Ask the sender to copy the whole link and send it again.</p>
      <button onClick={() => location.assign("/")}>Make a cake instead</button>
    </div>
  );
}
function Gift({ cake }: { cake: CakeData }) {
  const [phase, setPhase] = useState<"lit" | "out" | "party">("lit");
  const [delays, setDelays] = useState<number[]>();
  const [news, setNews] = useState("");
  const top = useRef<HTMLElement>(null),
    bottom = useRef<HTMLElement>(null),
    timer = useRef<number>(undefined);
  const digits = cake.age > candleLimit ? String(cake.age) : undefined;
  const count = digits?.length ?? cake.age;
  const { host, stage, mode, goFlat } = useStage(
    { flavour: cake.style, count, digits, name: cake.name },
    true,
    {
      onLeft: (left, centreOnly) =>
        setNews(
          centreOnly
            ? "Only the middle one left. Make your wish!"
            : `${left} ${left === 1 ? "candle" : "candles"} left. Drag the cake to turn it.`,
        ),
      onOut: () => setPhase("out"),
      onParty: () => setPhase("party"),
    },
  );
  const live = mode === "live",
    early = mode === "loading";
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    const above = top.current,
      below = bottom.current;
    if (!live || !above || !below) return;
    const measure = () =>
      stage.current?.frame(above.offsetHeight, below.offsetHeight);
    const watcher = new ResizeObserver(measure);
    watcher.observe(above);
    watcher.observe(below);
    return () => watcher.disconnect();
  }, [live, stage]);

  /** Puts every candle out, for anyone who cannot blow or swipe. */
  function putOut() {
    if (stage.current) return stage.current.putOut();
    goFlat();
    const timing = revealTiming(
      count,
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    setDelays(timing.delays);
    setPhase("out");
    timer.current = window.setTimeout(() => setPhase("party"), timing.revealAt);
  }
  const party = phase === "party";
  const note = cake.message.trim()
    ? cake.message
    : cake.name
      ? `Happy birthday, ${cake.name}!`
      : "Happy birthday!";
  return (
    <div
      className={early ? "gift early" : phase === "lit" ? "gift" : "gift awake"}
    >
      <div ref={host} className="world" />
      {mode === "flat" && (
        <div className="drawn">
          <Cake
            count={count}
            flavour={cake.style}
            digits={digits}
            done={party}
            delays={delays}
          />
          {party && (
            <div className="party" aria-hidden>
              {Array.from({ length: 24 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: ((i * 37) % 100) + "%",
                    animationDelay: (i % 5) * 0.1 + "s",
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}
      <header ref={top}>
        <h1
          className={
            live && phase !== "lit"
              ? "unseen"
              : cake.name.length > 18
                ? "long"
                : undefined
          }
        >
          {cake.name ? (
            <>
              Happy birthday, <bdi>{cake.name}!</bdi>
            </>
          ) : (
            "Happy birthday!"
          )}
        </h1>
      </header>
      <footer ref={bottom}>
        {phase === "lit" && (
          <Microphone
            message={news}
            say={setNews}
            idle={
              early
                ? "Lighting the candles…"
                : live
                  ? "Swipe across the candles to blow. Drag the cake to turn it."
                  : "Make a wish and blow out the candles."
            }
            hear={(sound) => {
              // The mic can outlive a switch between the scene and the drawing.
              if (stage.current) stage.current.breathe(sound.strength);
              else if (sound.sustained) {
                putOut();
                return true;
              }
              return false;
            }}
            putOut={putOut}
          />
        )}
        {phase === "out" && (
          <p role="status" className="unseen">
            The candles are out. Your note is on its way.
          </p>
        )}
        {party && (
          <>
            <blockquote
              className={note.length > 100 ? "long" : undefined}
              dir="auto"
              tabIndex={-1}
              ref={(node) => {
                node?.focus({ preventScroll: true });
              }}
            >
              {note}
            </blockquote>
            <button onClick={() => location.assign("/")}>
              Make a cake for someone
            </button>
          </>
        )}
        <a className="privacy" href="/privacy/">
          Privacy
        </a>
      </footer>
    </div>
  );
}
