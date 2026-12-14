// The WebGL layer of the walkout intro, loaded only when the intro plays. One mesh, one shader: a
// dark relief surface, rough as raw data, settles flat into the hero's mown night pitch as the
// camera rises to the gantry. On the second beat the four stages of the form board light along the
// halfway line, left to right. All text stays in the HTML above; this canvas is decoration only.
import {
  Color, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer,
} from 'three';

const BG = '#070a12';
// The hero floor's stripes (hero-stage.css), already laid over the ground colour.
const STRIPE_LIGHT = '#1a3d31';
const STRIPE_DARK = '#0e2a20';
const RED = '#df0007';
// The shader works in the same sRGB values as the CSS, so the ground meets the page exactly: colours
// go in as written (Color converts to linear; this undoes it) and come out unconverted.
const srgb = (hex) => new Color(hex).convertLinearToSRGB();

const vertexShader = /* glsl */ `
  uniform float uSettle;
  uniform float uTime;
  varying vec2 vUv;
  varying float vHeight;
  varying vec3 vWorld;

  // Value noise, smoothed, three octaves: cheap enough for a phone.
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float relief(vec2 p) {
    return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 - 2.1) * 0.15;
  }

  void main() {
    vUv = uv;
    vec3 p = position;
    float h = relief(p.xy * 0.32 + vec2(uTime * 0.05, -uTime * 0.08));
    vHeight = h;
    p.z = (h - 0.35) * 2.4 * (1.0 - uSettle);
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uSettle;
  uniform float uPips;
  uniform vec3 uBg;
  uniform vec3 uStripeLight;
  uniform vec3 uStripeDark;
  uniform vec3 uRed;
  uniform vec4 uStages;
  uniform vec3 uCamera;
  varying vec2 vUv;
  varying float vHeight;
  varying vec3 vWorld;

  void main() {
    // Faceted light from two floodlights, from the surface's own slope.
    vec3 normal = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    float lightA = max(dot(normal, normalize(vec3(-0.6, 0.9, 0.4))), 0.0);
    float lightB = max(dot(normal, normalize(vec3(0.7, 0.8, 0.2))), 0.0);
    vec3 relief = vec3(0.055, 0.082, 0.149) * (0.35 + 0.65 * lightA) + vec3(0.03, 0.04, 0.07) * lightB;

    // Contour hairlines, as on an elevation map, fading as the ground settles.
    float bands = vHeight * 14.0;
    float contour = 1.0 - smoothstep(0.0, fwidth(bands) * 1.4, abs(fract(bands) - 0.5));
    relief += vec3(0.85, 0.9, 1.0) * contour * 0.12 * (1.0 - uSettle);

    // The pitch: mown stripes and the halfway line.
    float stripe = step(0.5, fract(vUv.x * 11.0));
    // Kept a shade under the hero's floor: a night pitch, not a lit one, so the hand-off is quiet.
    vec3 pitch = mix(uBg, mix(uStripeDark, uStripeLight, stripe), 0.78);
    float halfway = 1.0 - smoothstep(0.0, fwidth(vUv.y) * 1.5, abs(vUv.y - 0.62));
    pitch += vec3(0.16) * halfway;
    vec3 color = mix(relief, pitch, smoothstep(0.35, 1.0, uSettle));

    // The form board's stages, on the halfway line: white, and red for the last, the front foot.
    for (int i = 0; i < 4; i++) {
      float lit = clamp(uPips - float(i), 0.0, 1.0);
      vec2 at = vec2(uStages[i], 0.62);
      float d = length((vUv - at) * vec2(1.6, 1.0));
      float mark = (1.0 - smoothstep(0.004, 0.009, d)) + (1.0 - smoothstep(0.0, 0.035, d)) * 0.25;
      vec3 tint = i == 3 ? uRed : vec3(1.0);
      color += tint * mark * lit;
    }

    // Night falls off into the ground colour with distance, and at the far edge.
    float dist = length(vWorld - uCamera);
    float fog = smoothstep(7.0, 19.0, dist);
    float edge = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.75, vUv.y) * smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    color = mix(uBg, color, (1.0 - fog) * edge);
    gl_FragColor = vec4(color, 1.0);
  }
`;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const lerp = (a, b, t) => a + (b - a) * t;

// Starts the scene on `canvas`, timed from `startedAt` (performance.now() when the intro mounted)
// so it stays in step with the HTML beats however long three.js took to load. `beats` are the
// HTML steps' start times in ms; `stages` the form board's x positions (0-100). Returns a function
// that stops and frees everything, or null when WebGL cannot start (the CSS intro then stands alone).
export function startWalkoutScene(canvas, { startedAt, beats, stages }) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(BG, 1);

  const scene = new Scene();
  const camera = new PerspectiveCamera(48, 1, 0.1, 60);
  const geometry = new PlaneGeometry(22, 16, 110, 80);
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uSettle: { value: 0 },
      uPips: { value: 0 },
      uTime: { value: 0 },
      uBg: { value: srgb(BG) },
      uStripeLight: { value: srgb(STRIPE_LIGHT) },
      uStripeDark: { value: srgb(STRIPE_DARK) },
      uRed: { value: srgb(RED) },
      // Across the middle half of the pitch, as the board spreads them across its width.
      uStages: { value: [0, 1, 2, 3].map((i) => (stages[i] === undefined ? -1 : 0.25 + (stages[i] / 100) * 0.5)) },
      uCamera: { value: camera.position },
    },
  });
  const ground = new Mesh(geometry, material);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const resize = () => {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // A narrow screen pulls back, so the pitch still fills it.
    camera.fov = camera.aspect < 0.8 ? 62 : 48;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  const [, second = 720, third = 1400] = beats;
  const frame = () => {
    const elapsed = performance.now() - startedAt;
    // The ground settles from the second beat to just after the name lands.
    const settle = ease(clamp01((elapsed - second) / (third + 700 - second)));
    material.uniforms.uSettle.value = settle;
    material.uniforms.uTime.value = elapsed / 1000;
    // The four stages light one after another over 600 ms from the second beat.
    material.uniforms.uPips.value = clamp01((elapsed - second - 120) / 600) * 4;
    // Low across the rough ground, rising to the gantry: the hero floor is seen 26 degrees down.
    camera.position.set(0, lerp(1.1, 4.4, settle), lerp(7.2, 8.6, settle));
    camera.lookAt(0, lerp(0.4, -0.6, settle), lerp(-1.5, -1.0, settle));
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(frame);

  return () => {
    renderer.setAnimationLoop(null);
    window.removeEventListener('resize', resize);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
