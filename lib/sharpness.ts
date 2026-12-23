const smoothEnough = 24;
/**
 * Lowers the pixel ratio on phones that cannot keep up. Takes the average
 * frame in ms and returns the ratio to use. When the lowest setting does not
 * help, pixels were not the problem, so it goes back and stays there.
 */
export function sharpnessFor(start: number) {
  const steps = [start, 1.4, 1].filter((step, i) => !i || step < start);
  let step = 0,
    first = 0,
    settled = false;
  return (frame: number) => {
    if (settled) return steps[step];
    if (step === 0) first = frame;
    if (frame > smoothEnough && step < steps.length - 1) step++;
    else if (step > 0) {
      settled = true;
      if (frame > first * 0.85) step = 0;
    }
    return steps[step];
  };
}
