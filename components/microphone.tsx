import { useEffect, useRef, useState } from "react";
import { breath } from "../lib/breath";
type Sound = ReturnType<ReturnType<typeof breath>>;
export function Microphone({
  idle,
  news,
  hear,
  putOut,
}: {
  idle: string;
  /** What just happened to the candles; it replaces the instructions. */
  news: string;
  /** Called for every sound level. Returns true when the mic can stop. */
  hear: (sound: Sound) => boolean;
  putOut: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");
  const stop = useRef(() => {});
  useEffect(() => {
    function reset() {
      stop.current();
      setBusy(false);
      setHint("");
    }
    window.addEventListener("pagehide", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      stop.current();
      window.removeEventListener("pagehide", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, []);
  async function listen() {
    let closed = false,
      frame = 0,
      timer = 0,
      stream: MediaStream | undefined,
      context: AudioContext | undefined;
    const release = (s?: MediaStream) =>
      s?.getTracks().forEach((t) => t.stop());
    const end = (stop.current = () => {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      release(stream);
      if (context) void context.close().catch(() => {});
      hear({ strength: 0, sustained: false });
    });
    function fail() {
      if (closed) return;
      end();
      setBusy(false);
      setHint("The mic is off. Swipe instead, or let us put them out.");
    }
    setBusy(true);
    setHint("Waiting for microphone permission…");
    timer = window.setTimeout(fail, 25000);
    try {
      const ctx = (context = new AudioContext());
      const ready = ctx.resume();
      ready.catch(fail);
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          noiseSuppression: false,
          echoCancellation: false,
          autoGainControl: false,
        },
      });
      if (closed) return release(stream);
      await ready;
      if (closed) return;
      const meter = ctx.createAnalyser();
      meter.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(meter);
      const samples = new Float32Array(meter.fftSize);
      const detect = breath(),
        start = performance.now();
      setHint("Listening to the room…");
      let prompted = false;
      function sample() {
        meter.getFloatTimeDomainData(samples);
        const elapsed = performance.now() - start;
        if (!prompted && elapsed >= 600) {
          prompted = true;
          setHint("Blow gently into your mic!");
        }
        const sound = detect(
          elapsed,
          Math.sqrt(samples.reduce((v, x) => v + x * x, 0) / samples.length),
        );
        if (sound.sustained) {
          clearTimeout(timer);
          timer = window.setTimeout(fail, 25000);
        }
        if (hear(sound)) end();
        else frame = requestAnimationFrame(sample);
      }
      sample();
    } catch {
      fail();
    }
  }

  return (
    <>
      <p role="status">{news || hint || idle}</p>
      <button
        onClick={
          busy
            ? () => {
                stop.current();
                setBusy(false);
                setHint("");
              }
            : listen
        }
      >
        {busy ? "Turn off microphone" : "Blow with your mic"}
      </button>
      <button
        className="plain"
        onClick={() => {
          stop.current();
          putOut();
        }}
      >
        Put them out for me
      </button>
      <small>Sound is never recorded or sent.</small>
    </>
  );
}
