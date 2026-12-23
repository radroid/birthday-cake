"use client";
import { revealTiming } from "../lib/reveal";
import { useEffect, useState, useSyncExternalStore, useRef } from "react";
import { Cake } from "../components/cake";
import { Microphone } from "../components/microphone";
import {
  generateCakeUrl,
  cakeFromPath,
  nameLimit,
  noteLimit,
  candleLimit,
  styles,
  isStyle,
  type Style,
} from "../lib/cake-encoding";

function subscribe(change: () => void) {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}
function route() {
  return location.pathname + location.hash;
}
export default function Home() {
  const path = useSyncExternalStore(subscribe, route, () => "");
  return (
    <main>
      <div className="mark">✦ &nbsp; WISH CAKE &nbsp; ✦</div>
      {!path ? (
        <Cake count={5} />
      ) : path === "/" ? (
        <Creator />
      ) : (
        <Recipient key={path} path={path} />
      )}
      <a className="privacy" href="/privacy/">
        Privacy
      </a>
    </main>
  );
}
function Recipient({ path }: { path: string }) {
  const [stage, setStage] = useState<"lit" | "done" | number[]>("lit");
  const done = stage === "done";
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function finish(count: number) {
    const { delays, revealAt } = revealTiming(
      count,
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    if (!revealAt) {
      setStage("done");
      return;
    }
    setStage(delays);
    timer.current = window.setTimeout(() => setStage("done"), revealAt);
  }
  const cake = cakeFromPath(path);
  if (!cake)
    return (
      <>
        <h1>This cake link is damaged</h1>
        <p>Ask the sender to copy the whole link and send it again.</p>
        <button onClick={() => location.assign("/")}>
          Make a cake instead
        </button>
      </>
    );
  const note = cake.message.trim()
    ? cake.message
    : cake.name
      ? `Happy birthday, ${cake.name}!`
      : "Happy birthday!";
  const digitLabel = cake.age > candleLimit ? String(cake.age) : undefined;
  const flames = digitLabel?.length ?? cake.age;
  return (
    <>
      <h1>
        {done ? (
          "Wish made!"
        ) : (
          <>
            Happy birthday
            {cake.name && (
              <>
                , <bdi>{cake.name}</bdi>
              </>
            )}
            !
          </>
        )}
      </h1>
      {!done && (
        <p>
          {!cake.message.trim()
            ? "Make a wish and blow out the candles!"
            : cake.age > candleLimit
              ? `A wish for year ${cake.age}. Blow to reveal your note.`
              : `Make a wish. Put out ${cake.age} ${cake.age === 1 ? "candle" : "candles"} to reveal your note.`}
        </p>
      )}
      <Cake
        count={flames}
        flavour={cake.style}
        digits={digitLabel}
        done={done}
        delays={Array.isArray(stage) ? stage : undefined}
      />
      {done ? (
        <>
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
          <blockquote
            className={note.length > 100 ? "long" : undefined}
            dir="auto"
            tabIndex={-1}
            ref={(node) => {
              node?.focus();
            }}
          >
            <span aria-hidden="true" className="heart">
              ♥
            </span>
            {note}
          </blockquote>
          <button onClick={() => location.assign("/")}>
            Make a cake for someone
          </button>
        </>
      ) : stage === "lit" ? (
        <Microphone finish={() => finish(flames)} />
      ) : (
        <p role="status">Your wish is on its way…</p>
      )}
    </>
  );
}
function Creator() {
  const [name, setName] = useState(""),
    [message, setMessage] = useState(""),
    [style, setStyle] = useState<Style>("chocolate"),
    [age, setAge] = useState(5);
  const [url, setUrl] = useState(""),
    [status, setStatus] = useState("");
  const manual = useRef<HTMLInputElement>(null);
  const over = name.length > nameLimit || message.length > noteLimit;
  async function share(copy: boolean) {
    try {
      if (copy) {
        await navigator.clipboard.writeText(url);
        setStatus("Link copied!");
      } else {
        await navigator.share({ url });
        setStatus("");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setStatus("Select and copy the link below.");
      requestAnimationFrame(() => manual.current?.select());
    }
  }
  return (
    <>
      <h1>{url ? "Ready to send!" : "Make a birthday cake"}</h1>
      <Cake count={age} flavour={style} />
      {url ? (
        <>
          <p>
            Anyone with this link can open the cake and read what you wrote.
          </p>
          {typeof navigator.share === "function" && (
            <button onClick={() => share(false)}>Share cake</button>
          )}
          <button onClick={() => share(true)}>Copy link</button>
          <p role="status">{status}</p>
          {status.startsWith("Select") && (
            <input aria-label="Cake link" readOnly ref={manual} value={url} />
          )}
          <button
            className="plain"
            onClick={() => {
              setUrl("");
              setStatus("");
            }}
          >
            Edit cake
          </button>
        </>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            try {
              setUrl(
                location.origin +
                  generateCakeUrl({
                    name: name.trim(),
                    message: message.trim(),
                    age,
                    style,
                  }),
              );
              setStatus("");
            } catch (e) {
              if (e instanceof Error) setStatus(e.message);
            }
          }}
        >
          <small>Add a name, a note or both. Some emoji count twice.</small>
          <label>
            Birthday name{" "}
            <span>
              {name.length} / {nameLimit}
            </span>
            <input
              dir="auto"
              autoComplete="off"
              spellCheck={false}
              placeholder="Who’s it for?"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={name.length > nameLimit}
            />
          </label>
          <label>
            Birthday note{" "}
            <span>
              {message.length} / {noteLimit}
            </span>
            <textarea
              dir="auto"
              placeholder="Revealed when the candles go out…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              aria-invalid={message.length > noteLimit}
            />
          </label>
          <label className="flavour">
            Flavour
            <select
              value={style}
              onChange={(e) => {
                if (isStyle(e.target.value)) setStyle(e.target.value);
              }}
            >
              {styles.map((value) => (
                <option key={value} value={value}>
                  {value[0].toUpperCase() + value.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <div className="step">
            Candles
            <button
              type="button"
              disabled={age === 1}
              aria-label="Remove a candle"
              onClick={() => setAge(age - 1)}
            >
              −
            </button>
            <output>{age}</output>
            <button
              type="button"
              disabled={age === candleLimit}
              aria-label="Add a candle"
              onClick={() => setAge(age + 1)}
            >
              +
            </button>
          </div>
          <div role="alert">
            {over ? "Shorten the highlighted text to fit." : status}
          </div>
          <button disabled={over}>Create cake link</button>
        </form>
      )}
    </>
  );
}
