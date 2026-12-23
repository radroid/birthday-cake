import { useEffect, useRef, useState } from "react";
import { breath } from "../lib/breath";
export function Microphone({ finish }: { finish: () => void }) {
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
    });
    function fail() {
      if (closed) return;
      end();
      setBusy(false);
      setHint("Try the mic again or tap to blow out the candles.");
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
          setHint("Blow gently into your microphone!");
        }
        if (
          detect(
            elapsed,
            Math.sqrt(samples.reduce((v, x) => v + x * x, 0) / samples.length),
          )
        ) {
          end();
          finish();
        } else frame = requestAnimationFrame(sample);
      }
      sample();
    } catch {
      fail();
    }
  }

  return (
    <>
      <p role="status">{hint || "Use your mic to blow out the candles."}</p>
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
        {busy ? "Turn off microphone" : "Use microphone to blow"}
      </button>
      <button
        className="plain"
        onClick={() => {
          stop.current();
          finish();
        }}
      >
        Tap to blow out the candles
      </button>
      <small>Sound is never recorded or sent.</small>
    </>
  );
}
