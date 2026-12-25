import { useEffect, useRef, useState } from "react";
import {
  candleLimit,
  clean,
  generateCakeUrl,
  nameLimit,
  noteLimit,
} from "../lib/cake-encoding";
import { flavours, menu, type Style } from "../lib/flavours";
import { Cake } from "./cake";
import { useStage } from "./use-stage";

/** Slides the menu to the chosen cake, for somebody who comes back to edit. */
function showPicked(menu: HTMLDivElement | null) {
  const card = menu?.querySelector(":checked")?.closest("label");
  if (!menu || !card) return;
  const gutter = parseFloat(getComputedStyle(menu).scrollPaddingLeft) || 0;
  menu.scrollLeft +=
    card.getBoundingClientRect().left -
    menu.getBoundingClientRect().left -
    gutter;
}

/** Previews come and go, so their links must not reach anyone who keeps them. */
const preview = () => location.hostname.startsWith("preview-");

export function Creator() {
  const [typedName, setName] = useState(""),
    [typedMessage, setMessage] = useState(""),
    [style, setStyle] = useState<Style>("strawberries"),
    [age, setAge] = useState(5);
  const [url, setUrl] = useState(""),
    [status, setStatus] = useState("");
  const name = clean(typedName),
    message = clean(typedMessage);
  const manual = useRef<HTMLInputElement>(null);
  const { host, stage, mode } = useStage(
    { flavour: style, count: age, name: name.slice(0, nameLimit) },
    false,
  );
  useEffect(() => {
    // On a phone the page's rounded top covers the foot of the scene.
    if (mode === "live" && !matchMedia("(min-width: 860px)").matches)
      stage.current?.frame(0, 30);
  }, [mode, stage]);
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
    <div className="maker">
      <div className={mode === "loading" ? "counter early" : "counter"}>
        <div ref={host} className="world" />
        {mode === "flat" && (
          <div className="drawn">
            <Cake count={age} flavour={style} />
          </div>
        )}
      </div>
      <main>
        <h1>{url ? "Ready to send!" : "Make a birthday cake"}</h1>
        {preview() && (
          <p className="testing">
            Test links only. This is a preview, so don’t send its cakes to
            anyone.
          </p>
        )}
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
            <fieldset>
              <legend>Pick a cake</legend>
              <div className="menu" ref={showPicked}>
                {menu.map(({ title, cakes }) => (
                  <div key={title} role="group" aria-label={title}>
                    <span>{title}</span>
                    {cakes.map((value) => (
                      <label key={value}>
                        <input
                          type="radio"
                          name="flavour"
                          checked={style === value}
                          onChange={() => setStyle(value)}
                        />
                        {/* A plain image: this site has no image server. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`/cakes/${value}.webp`}
                          alt=""
                          width={88}
                          height={88}
                          loading="lazy"
                          decoding="async"
                        />
                        {flavours[value].name}
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            </fieldset>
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
                value={typedName}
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
                value={typedMessage}
                onChange={(e) => setMessage(e.target.value)}
                aria-invalid={message.length > noteLimit}
              />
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
        <a className="privacy" href="/privacy/">
          Privacy
        </a>
      </main>
    </div>
  );
}
