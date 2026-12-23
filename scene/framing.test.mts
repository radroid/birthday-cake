import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { distance, servedCake, servedMiddle } from "./framing";

test("The maker sees the whole cake, slice and plate on any screen", () => {
  const pitch = 0.42,
    slope = Math.tan((17 * Math.PI) / 180);
  for (const [width, height, hidden] of [
    [390, 371, 30],
    [360, 282, 30],
    [886, 760, 0],
    [1440, 1080, 0],
    [700, 1000, 0],
  ]) {
    const gap = height - hidden;
    const far = distance(
      servedCake,
      servedMiddle,
      pitch,
      (slope * width) / height,
      (slope * gap) / height,
    );
    const { x, y } = servedMiddle;
    const camera = new PerspectiveCamera(34, width / height);
    camera.position.set(x, y + Math.sin(pitch) * far, Math.cos(pitch) * far);
    camera.lookAt(x, y, 0);
    camera.setViewOffset(width, height, 0, hidden / 2, width, height);
    camera.updateMatrixWorld();
    let left = width,
      right = 0,
      over = height,
      under = 0;
    for (const point of servedCake) {
      const seen = new Vector3(...point).project(camera);
      left = Math.min(left, ((seen.x + 1) / 2) * width);
      right = Math.max(right, ((seen.x + 1) / 2) * width);
      over = Math.min(over, ((1 - seen.y) / 2) * height);
      under = Math.max(under, ((1 - seen.y) / 2) * height);
    }
    const edges = [left, right, over, under].map(Math.round).join(" ");
    assert.ok(
      left > -1 && right < width + 1 && over > -1 && under < gap + 1,
      `${width}x${height}: ${edges}`,
    );
    // And no further away than it has to be.
    assert.ok(right - left > width * 0.9 || under - over > gap * 0.85, edges);
  }
});
