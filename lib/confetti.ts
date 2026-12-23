export interface Vector {
  x: number;
  y: number;
  z: number;
}
type Air = (x: number, y: number, z: number, out: Vector) => void;
const gravity = 9.8,
  /** Flat paper sinks at sqrt(gravity / broadside), about 1.5 units a second. */
  broadside = 4.4,
  edgeOn = 0.16;

/**
 * Paper as flat plates: air pushes hard on the face and hardly on the edge, and
 * pushes ahead of the middle, which is what makes real confetti flutter.
 */
export function confetti(size: number, random: () => number) {
  const position = new Float32Array(size * 3).fill(-100);
  const rotation = new Float32Array(size * 4);
  const velocity = new Float32Array(size * 3);
  const spin = new Float32Array(size * 3);
  const curl = new Float32Array(size);
  const state = new Uint8Array(size);
  const hidden = 0,
    flying = 1,
    landed = 2;
  const air: Vector = { x: 0, y: 0, z: 0 };
  let next = 0;
  for (let i = 0; i < size; i++) rotation[i * 4 + 3] = 1;
  const wide = () => random() * 2 - 1;

  function rotate(i: number, x: number, y: number, z: number) {
    const q = i * 4;
    const [qx, qy, qz, qw] = rotation.subarray(q, q + 4);
    const nx = qx + 0.5 * (x * qw + y * qz - z * qy),
      ny = qy + 0.5 * (y * qw + z * qx - x * qz),
      nz = qz + 0.5 * (z * qw + x * qy - y * qx),
      nw = qw - 0.5 * (x * qx + y * qy + z * qz);
    const length = Math.hypot(nx, ny, nz, nw);
    rotation[q] = nx / length;
    rotation[q + 1] = ny / length;
    rotation[q + 2] = nz / length;
    rotation[q + 3] = nw / length;
  }
  return {
    position,
    rotation,
    /** Throws `count` pieces from a point; `spread` scatters start and speed. */
    burst(count: number, from: Vector, push: Vector, spread: number) {
      const force = Math.hypot(push.x, push.y, push.z);
      for (let n = 0; n < count; n++) {
        const i = next++ % size,
          p = i * 3;
        const kick = 0.45 + random() * 0.75;
        position[p] = from.x + wide() * spread;
        position[p + 1] = from.y + wide() * spread * 0.4;
        position[p + 2] = from.z + wide() * spread;
        velocity[p] = push.x * kick + wide() * force * 0.24;
        velocity[p + 1] = push.y * kick + wide() * force * 0.12;
        velocity[p + 2] = push.z * kick + wide() * force * 0.24;
        for (let k = 0; k < 3; k++) spin[p + k] = wide() * 9;
        rotate(i, wide() * 3, wide() * 3, wide() * 3);
        curl[i] = wide() * 0.6;
        state[i] = flying;
      }
    },
    step(dt: number, wind: Air) {
      for (let i = 0; i < size; i++) {
        if (state[i] === hidden) continue;
        const p = i * 3,
          q = i * 4;
        const x = rotation[q],
          y = rotation[q + 1],
          z = rotation[q + 2],
          w = rotation[q + 3];
        // The paper's normal and its long side in world space.
        const nx = 2 * (x * z + w * y),
          ny = 2 * (y * z - w * x),
          nz = 1 - 2 * (x * x + y * y);
        air.x = air.y = air.z = 0;
        wind(position[p], position[p + 1], position[p + 2], air);
        if (state[i] === landed) {
          if (Math.hypot(air.x, air.z) < 1.6) {
            const up = ny < 0 ? -1 : 1,
              ease = Math.min(1, dt * 10);
            rotate(i, -nz * up * ease, 0, nx * up * ease);
            continue;
          }
          state[i] = flying;
          velocity[p + 1] = 1.2 + random();
        }
        const rx = velocity[p] - air.x,
          ry = velocity[p + 1] - air.y,
          rz = velocity[p + 2] - air.z;
        const speed = Math.hypot(rx, ry, rz);
        const face = rx * nx + ry * ny + rz * nz;
        const tx = rx - face * nx,
          ty = ry - face * ny,
          tz = rz - face * nz;
        const keepFace = face / (1 + broadside * speed * dt),
          keepEdge = 1 / (1 + edgeOn * speed * dt);
        velocity[p] = air.x + tx * keepEdge + nx * keepFace;
        velocity[p + 1] = air.y + ty * keepEdge + ny * keepFace - gravity * dt;
        velocity[p + 2] = air.z + tz * keepEdge + nz * keepFace;

        const lift = Math.max(-14, Math.min(14, face)) * 5.5;
        const ax = 1 - 2 * (y * y + z * z),
          ay = 2 * (x * y + w * z),
          az = 2 * (x * z - w * y);
        const roll = curl[i] * face * speed * 6;
        const damp = 1 / (1 + 3.2 * dt);
        spin[p] =
          (spin[p] + (lift * (ny * tz - nz * ty) + roll * ax) * dt) * damp;
        spin[p + 1] =
          (spin[p + 1] + (lift * (nz * tx - nx * tz) + roll * ay) * dt) * damp;
        spin[p + 2] =
          (spin[p + 2] + (lift * (nx * ty - ny * tx) + roll * az) * dt) * damp;
        const fastest =
          22 / Math.max(22, Math.hypot(spin[p], spin[p + 1], spin[p + 2]));
        for (let k = 0; k < 3; k++) {
          spin[p + k] *= fastest;
          position[p + k] += velocity[p + k] * dt;
        }
        rotate(i, spin[p] * dt, spin[p + 1] * dt, spin[p + 2] * dt);
        if (position[p + 1] > 0.012 || velocity[p + 1] > 0) continue;
        position[p + 1] = 0.006 + (i % 8) * 0.002;
        velocity.fill(0, p, p + 3);
        spin.fill(0, p, p + 3);
        state[i] = landed;
      }
    },
  };
}
