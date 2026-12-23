import {
  AdditiveBlending,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  NormalBlending,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type Blending,
} from "three";

/** Many camera-facing quads in one draw call. */
function sprites(
  count: number,
  plane: PlaneGeometry,
  attributes: Record<string, number>,
  vertexShader: string,
  fragmentShader: string,
  blending: Blending,
) {
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.getAttribute("position"));
  geometry.setAttribute("uv", plane.getAttribute("uv"));
  geometry.instanceCount = count;
  const data: Record<string, InstancedBufferAttribute> = {};
  for (const [name, size] of Object.entries(attributes)) {
    data[name] = new InstancedBufferAttribute(
      new Float32Array(count * size),
      size,
    );
    geometry.setAttribute(name, data[name]);
  }
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, data, material };
}

export function flameSprites(count: number) {
  const plane = new PlaneGeometry(1, 1);
  const { mesh, data, material } = sprites(
    count,
    plane,
    { at: 3, burn: 4 },
    `
    attribute vec3 at;
    attribute vec4 burn;
    varying vec2 spot;
    varying vec4 fire;
    void main() {
      spot = uv;
      fire = burn;
      vec4 seen = viewMatrix * vec4(at, 1.0);
      seen.xy += (uv - vec2(0.5, 0.3)) * 1.7;
      gl_Position = projectionMatrix * seen;
    }`,
    `
    uniform float time;
    varying vec2 spot;
    varying vec4 fire;
    float tongue(vec2 p, float width, float height) {
      float y = clamp(p.y / height, 0.0, 1.0);
      float edge = width * pow(y + 0.06, 0.42) * pow(1.0 - y, 0.78) * 1.7;
      float inside = 1.0 - smoothstep(edge * 0.35, edge + 0.004, abs(p.x));
      return inside * smoothstep(-0.012, 0.02, p.y) * step(p.y, height);
    }
    void main() {
      float heat = fire.x;
      if (heat <= 0.0) discard;
      vec2 lean = fire.yz;
      vec2 p = (spot - vec2(0.5, 0.3)) * 1.7;
      float rise = max(p.y, 0.0) / 0.4;
      float shiver = sin(time * 13.0 + fire.w * 9.0 + rise * 4.0) * 0.012
        + sin(time * 23.0 + fire.w * 5.0) * 0.007;
      p.x -= lean.x * 0.34 * rise * (0.6 + rise * 0.4) + shiver * rise;
      float height = 0.4 * (0.3 + 0.7 * heat)
        * (1.0 - 0.32 * min(1.0, length(lean)))
        * (1.0 + 0.05 * sin(time * 9.0 + fire.w * 7.0));
      float body = tongue(p, 0.062 * (0.55 + 0.45 * heat), height);
      float core = tongue(p - vec2(0.0, 0.012), 0.036 * (0.5 + 0.5 * heat), height * 0.62);
      float tip = clamp(p.y / height, 0.0, 1.0);
      vec3 colour = mix(vec3(1.0, 0.72, 0.2), vec3(1.0, 0.36, 0.06), tip) * body;
      colour = mix(colour, vec3(1.0, 0.95, 0.74), core);
      colour += vec3(0.1, 0.25, 0.9) * body * (1.0 - smoothstep(0.0, 0.07, p.y)) * 0.7;
      float far = length(p - vec2(0.0, height * 0.42));
      colour += vec3(1.0, 0.5, 0.14) * heat
        * (0.34 * exp(-far * far * 26.0) + 0.09 * exp(-far * far * 7.0))
        * (1.0 - smoothstep(0.4, 0.5, max(abs(spot.x - 0.5), abs(spot.y - 0.5))));
      gl_FragColor = vec4(colour, 1.0);
    }`,
    AdditiveBlending,
  );
  mesh.renderOrder = 3;
  return {
    mesh,
    set(i: number, at: Vector3, heat: number, x: number, z: number) {
      at.toArray(data.at.array, i * 3);
      data.burn.setXYZW(i, heat, x, z, i * 1.7);
    },
    show(time: number) {
      material.uniforms.time.value = time;
      data.at.needsUpdate = data.burn.needsUpdate = true;
    },
  };
}

const puffs = 110;
export function smokeSprites() {
  const plane = new PlaneGeometry(1, 1);
  const { mesh, data } = sprites(
    puffs,
    plane,
    { at: 3, look: 2 },
    `
    attribute vec3 at;
    attribute vec2 look;
    varying vec2 spot;
    varying float thick;
    void main() {
      spot = uv - 0.5;
      thick = look.y;
      vec4 seen = viewMatrix * vec4(at, 1.0);
      seen.xy += spot * look.x;
      gl_Position = projectionMatrix * seen;
    }`,
    `
    varying vec2 spot;
    varying float thick;
    void main() {
      float soft = max(0.0, 1.0 - dot(spot, spot) * 4.0);
      gl_FragColor = vec4(0.9, 0.87, 0.95, soft * soft * thick);
    }`,
    NormalBlending,
  );
  mesh.renderOrder = 4;
  const speed = new Float32Array(puffs * 3),
    age = new Float32Array(puffs).fill(9);
  let next = 0;
  return {
    mesh,
    puff(from: Vector3, x: number, z: number) {
      const i = next++ % puffs;
      from.toArray(data.at.array, i * 3);
      speed.set(
        [
          x + (Math.random() - 0.5) * 0.14,
          0.75 + Math.random() * 0.3,
          z + (Math.random() - 0.5) * 0.14,
        ],
        i * 3,
      );
      age[i] = 0;
    },
    step(dt: number, wind: (x: number, z: number) => { x: number; z: number }) {
      const at = data.at.array;
      for (let i = 0; i < puffs; i++) {
        age[i] += dt;
        const life = age[i] / 1.7,
          p = i * 3;
        if (life >= 1) {
          data.look.setXY(i, 0, 0);
          continue;
        }
        const pull = wind(at[p], at[p + 2]);
        const curl = Math.sin(age[i] * 5 + i) * 0.35;
        speed[p] += (pull.x * 3 + curl - speed[p]) * 3 * dt;
        speed[p + 2] += (pull.z * 3 - speed[p + 2]) * 3 * dt;
        speed[p + 1] *= 1 - 0.7 * dt;
        for (let k = 0; k < 3; k++) at[p + k] += speed[p + k] * dt;
        data.look.setXY(
          i,
          0.07 + life * 0.42,
          Math.min(1, life * 9) * (1 - life) * 0.42,
        );
      }
      data.at.needsUpdate = data.look.needsUpdate = true;
    },
  };
}

const streaks = 60;
/** Pale ribbons that travel with a gust so wind can be seen. */
export function windRibbons() {
  const plane = new PlaneGeometry(1, 1, 22, 1);
  const { mesh, data, material } = sprites(
    streaks,
    plane,
    { start: 3, way: 3, born: 2 },
    `
    attribute vec3 start;
    attribute vec3 way;
    attribute vec2 born;
    uniform float time;
    varying float along;
    varying float across;
    varying float fade;
    vec3 path(float s) {
      vec3 side = vec3(-way.y, 0.0, way.x);
      return start + vec3(way.x, 0.0, way.y) * s
        + side * sin(s * 1.5 + born.y * 6.0) * 0.17
        + vec3(0.0, sin(s * 1.1 + born.y * 11.0) * 0.12, 0.0);
    }
    void main() {
      float age = time - born.x;
      float life = age / 0.62;
      along = uv.x;
      across = uv.y - 0.5;
      fade = life < 0.0 || life > 1.0 ? 0.0 : sin(3.1416 * life) * way.z;
      float head = age * 9.0;
      float s = head - (1.0 - uv.x) * 1.5;
      vec3 here = (viewMatrix * vec4(path(s), 1.0)).xyz;
      vec3 ahead = (viewMatrix * vec4(path(s + 0.05), 1.0)).xyz;
      vec2 run = normalize(ahead.xy - here.xy + 1e-5);
      here.xy += vec2(-run.y, run.x) * across * 0.075 * sin(3.1416 * uv.x);
      gl_Position = projectionMatrix * vec4(here, 1.0);
    }`,
    `
    varying float along;
    varying float across;
    varying float fade;
    void main() {
      float soft = 1.0 - abs(across) * 2.0;
      gl_FragColor = vec4(1.0, 0.97, 0.94, soft * sin(3.1416 * along) * fade * 0.6);
    }`,
    NormalBlending,
  );
  mesh.renderOrder = 5;
  data.born.array.fill(-9);
  let next = 0;
  return {
    mesh,
    /** `at` is the middle of the jet's mouth in world space. */
    gust(
      at: Vector3,
      dx: number,
      dz: number,
      time: number,
      strength: number,
      count: number,
    ) {
      for (let n = 0; n < count; n++) {
        const i = next++ % streaks;
        const off = (Math.random() - 0.5) * 2;
        data.start.setXYZ(
          i,
          at.x - dz * off,
          at.y + (Math.random() - 0.35) * 0.75,
          at.z + dx * off,
        );
        data.way.setXYZ(i, dx, dz, Math.min(1, strength));
        data.born.setXY(i, time + Math.random() * 0.12, Math.random());
      }
      for (const attribute of Object.values(data)) attribute.needsUpdate = true;
    },
    show(time: number) {
      material.uniforms.time.value = time;
    },
  };
}
