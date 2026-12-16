/**
 * FONDS ANIMÉS DU PROFIL (14/11, refonte de la personnalisation) — un shader LÉGER pour les quatre fonds qui bougent :
 * Braise, Orage, Nébuleuse, Synthwave. Le fond en CSS (src/core/cosmetics.ts) reste dessous : c'est lui qu'on voit dans
 * les tuiles, dans les listes, et partout où le shader ne tourne pas.
 *
 * Règles de coût (aucun serveur, tout dans le navigateur) :
 *  - WebGL nu (pas de three.js, pas de bibliothèque) : un triangle plein écran et un fragment shader ;
 *  - UN SEUL canevas par hôte, en DEMI-résolution, 30 images/s sur téléphone ;
 *  - en PAUSE hors écran (IntersectionObserver) et quand l'onglet est caché ;
 *  - MESURE : si la page passe sous 50 images/s pendant les deux premières secondes, le canevas est retiré pour la
 *    session — il reste le fond CSS fixe (« un effet qui fait chuter la fluidité est simplifié »).
 */
import { AMBIANCE } from '../core/motion';
import { leger } from '../core/modeLeger';

const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
`;
const HEAD = `precision mediump float; uniform vec2 u_res; uniform float u_time; uniform vec3 u_col;${NOISE}`;
/** un fragment shader par fond : `uv` va de 0 (bas) à 1 (haut) */
const FRAG: Record<string, string> = {
  // (06/12) braise : la chaleur monte d'une source sous le tiers bas (le masque du profil estompe le bas) ; lueur large,
  // cœur ambré plus étroit, braises fines qui s'éteignent en montant ; rouge profond plutôt qu'orange criard
  braise: `${HEAD}
void main(){ vec2 uv = gl_FragCoord.xy / u_res; float t = u_time;
  float y = uv.y - 0.3;
  float n = fbm(vec2(uv.x * 2.6, uv.y * 2.0 - t * 0.18));
  float n2 = fbm(vec2(uv.x * 5.5 + 3.0, uv.y * 3.5 - t * 0.32));
  float glow = (1.0 - smoothstep(0.0, 0.85, y + (n - 0.5) * 0.25)) * (0.6 + 0.4 * n);
  vec3 col = mix(vec3(0.03, 0.012, 0.008), vec3(0.9, 0.24, 0.05), glow * glow * 0.95);
  col += vec3(1.0, 0.55, 0.14) * pow(glow, 3.0) * 0.4 * (0.7 + 0.6 * n2);
  col *= 1.0 - 0.3 * pow(abs(uv.x - 0.5) * 2.0, 2.0);
  for (int k = 0; k < 2; k++) { float L = 1.0 + float(k) * 0.7;
    vec2 g = vec2(uv.x * 16.0 * L, uv.y * 9.0 * L - t * (0.32 + 0.14 * L)); vec2 id = floor(g); vec2 f = fract(g) - 0.5; float h = hash(id + float(k) * 13.0);
    vec2 o = vec2(sin(t * 1.3 + h * 6.28) * 0.22, 0.0) + (vec2(hash(id + 1.7), hash(id + 3.1)) - 0.5) * 0.5;
    col += vec3(1.0, 0.6, 0.2) * step(0.86, h) * (1.0 - smoothstep(0.0, 0.06, length(f - o))) * (0.6 + 0.4 * sin(t * 3.0 + h * 50.0)) * (1.0 - smoothstep(0.1, 0.95, uv.y)) * 0.9; }
  gl_FragColor = vec4(col, 1.0); }`,
  // (06/12) orage : masse nuageuse froide éclairée par le haut, pluie très fine (traits courts, peu nombreux), vignette
  orage: `${HEAD}
void main(){ vec2 uv = gl_FragCoord.xy / u_res; float t = u_time;
  float c = fbm(vec2(uv.x * 2.4 + t * 0.035, uv.y * 3.0 + t * 0.02));
  float lit = smoothstep(0.15, 1.0, uv.y);
  vec3 col = mix(vec3(0.028, 0.036, 0.05), vec3(0.34, 0.4, 0.49), smoothstep(0.38, 0.95, c) * lit);
  col += vec3(0.03, 0.04, 0.06) * lit;
  vec2 r = vec2(uv.x * 70.0 + uv.y * 16.0, uv.y * 5.0 + t * 2.6); float rn = hash(vec2(floor(r.x), 3.0));
  col += vec3(0.6, 0.7, 0.8) * smoothstep(0.94, 1.0, fract(r.y + rn * 7.0)) * step(0.78, rn) * 0.07;
  col *= 1.0 - 0.3 * pow(abs(uv.x - 0.5) * 2.0, 2.0);
  float ft = fract(t / 7.0); float fl = exp(-ft * 16.0) * (0.6 + 0.4 * sin(ft * 110.0));
  col += vec3(0.55, 0.65, 0.8) * fl * 0.3 * smoothstep(0.3, 1.0, uv.y) * c;
  col = mix(col, col * (0.6 + u_col), 0.1);
  gl_FragColor = vec4(col, 1.0); }`,
  // (06/12) nébuleuse feutrée : gaz doux en trois teintes retenues, une veine de poussière sombre, étoiles fines
  nebuleuse: `${HEAD}
void main(){ vec2 uv = gl_FragCoord.xy / u_res; float t = u_time; vec2 p = uv * vec2(u_res.x / u_res.y, 1.0) * 2.2;
  vec2 q = vec2(fbm(p + t * 0.03), fbm(p + vec2(5.2, 1.3) - t * 0.02)); float n = fbm(p + 2.0 * q);
  vec3 col = vec3(0.018, 0.014, 0.04);
  col += u_col * 0.55 * smoothstep(0.4, 0.95, n) * q.x;
  col += vec3(0.33, 0.21, 0.74) * 0.5 * smoothstep(0.4, 0.9, fbm(p * 1.3 + q.yx * 1.7 + 3.0));
  col += vec3(0.1, 0.6, 0.68) * 0.3 * smoothstep(0.5, 1.0, q.y * n * 1.9);
  col *= 1.0 - 0.55 * smoothstep(0.55, 0.9, fbm(p * 0.8 + q * 2.4 + 9.0)) * smoothstep(0.2, 0.7, n);
  vec2 sg = p * 26.0; vec2 id = floor(sg); vec2 f = fract(sg) - 0.5; float h = hash(id);
  vec3 sc = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.92, 0.8), hash(id + 7.0));
  col += sc * step(0.94, h) * (1.0 - smoothstep(0.0, 0.09, length(f - (vec2(hash(id + 2.0), hash(id + 5.0)) - 0.5) * 0.7))) * (0.55 + 0.45 * sin(t * (1.0 + h * 3.0) + h * 40.0));
  gl_FragColor = vec4(col, 1.0); }`,
  // (grille : épaisseur des lignes constante À L'ÉCRAN, ≈ 1,5 px, quelle que soit la profondeur — `wx`, `wy`)
  // (06/12) horizon à 48 % ; soleil de 58 px (CSS) à demi enfoncé, dégradé ambre → rose, lamelles qui montent doucement ;
  // ciel indigo → prune, halo rose au ras de l'horizon. Tailles en pixels : même rendu que le CSS.
  synth: `${HEAD}
void main(){ vec2 uv = gl_FragCoord.xy / u_res; float t = u_time; float hz = 0.48; vec3 col;
  if (uv.y > hz) { float sy = (uv.y - hz) / (1.0 - hz);
    col = mix(vec3(0.48, 0.11, 0.43), vec3(0.29, 0.075, 0.38), smoothstep(0.0, 0.14, sy));
    col = mix(col, vec3(0.11, 0.04, 0.23), smoothstep(0.1, 0.5, sy)); col = mix(col, vec3(0.047, 0.024, 0.125), smoothstep(0.5, 1.0, sy));
    vec2 sc = vec2(gl_FragCoord.x - u_res.x * 0.5, gl_FragCoord.y - (hz * u_res.y + 9.0)); float d = length(sc);
    float halo = exp(-d * d / 2600.0) * 0.4; col += vec3(1.0, 0.3, 0.62) * halo;
    float bands = step(0.0, sin(sc.y * 0.9 - t * 1.2) + sc.y * 0.09 + 0.9);
    vec3 sunc = mix(vec3(1.0, 0.43, 0.68), vec3(1.0, 0.88, 0.54), smoothstep(-26.0, 26.0, sc.y));
    col = mix(col, sunc, (1.0 - smoothstep(28.0, 29.0, d)) * bands);
  } else { float z = hz - uv.y; float pz = 0.12 / (z + 0.02); float px = (uv.x - 0.5) * pz * 3.0;
    float gy = fract(pz * 1.2 + t * 0.5); float gx = fract(px);
    float wx = min(0.5, 1.5 * pz * 3.0 / u_res.x); float wy = min(0.5, 1.5 * 0.144 / ((z + 0.02) * (z + 0.02)) / u_res.y);
    float line = min(1.0, (1.0 - smoothstep(0.0, wx, min(gx, 1.0 - gx))) + (1.0 - smoothstep(0.0, wy, min(gy, 1.0 - gy))));
    col = vec3(0.043, 0.016, 0.078) + u_col * line * smoothstep(0.03, 0.16, z) * (0.1 + 0.9 * smoothstep(0.0, 0.2, z)) * 0.55; }
  float edge = smoothstep(0.0, 0.45, 1.0 - abs(uv.x - 0.5) * 2.0);
  col += vec3(1.0, 0.3, 0.62) * 0.22 * exp(-abs(uv.y - hz) * 26.0) * (0.35 + 0.65 * edge);
  col += u_col * 0.24 * edge * (1.0 - smoothstep(0.0, 0.006, abs(uv.y - hz)));
  gl_FragColor = vec4(col, 1.0); }`,
};
/** les fonds qui ont un shader (les autres sont fixes, en CSS) */
export const hasBgShader = (id: string) => id in FRAG;

const OFF_KEY = 'bebou.bgshader.off';
const off = () => {
  try {
    return sessionStorage.getItem(OFF_KEY) === '1';
  } catch {
    return false;
  }
};
const hexRgb = (hex: string): [number, number, number] => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return [1, 1, 1];
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/**
 * Pose le shader du fond `id` dans `host` (un calque en `position: absolute`, qui porte déjà le fond CSS) et rend la
 * fonction qui l'arrête et libère le contexte. Rien si le fond n'a pas de shader, si WebGL manque, ou si la mesure de
 * cette session l'a écarté.
 */
export function mountBgShader(host: HTMLElement, id: string, colorHex: string): () => void {
  if (leger()) return () => {}; // (16/12) mode léger : le fond CSS fixe seulement
  let stop = startBgShader(host, id, colorHex);
  if (stop || !hasBgShader(id) || off()) return stop ?? (() => {});
  // contexte WebGL refusé au premier essai (le navigateur en libérait un autre) : UNE seconde tentative, un peu plus tard
  let cancelled = false;
  const t = window.setTimeout(() => {
    if (!cancelled) stop = startBgShader(host, id, colorHex, true);
  }, AMBIANCE.souffle / 3);
  return () => {
    cancelled = true;
    clearTimeout(t);
    stop?.();
  };
}
function startBgShader(host: HTMLElement, id: string, colorHex: string, retry = false): (() => void) | null {
  const none = null;
  if (!hasBgShader(id) || off()) return none;
  const cv = document.createElement('canvas');
  cv.className = 'bg-gl';
  cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  if (!gl) {
    if (retry) console.warn('[fond] WebGL indisponible : fond fixe', id);
    return none;
  }
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
    console.warn('[fond] shader refusé', id, gl.getShaderInfoLog(s));
    return null;
  };
  const vs = sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }');
  const fs = sh(gl.FRAGMENT_SHADER, FRAG[id]);
  const prog = gl.createProgram()!;
  if (!vs || !fs) return none;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('[fond] programme refusé', id, gl.getProgramInfoLog(prog));
    return none;
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, 'u_res'), uTime = gl.getUniformLocation(prog, 'u_time'), uCol = gl.getUniformLocation(prog, 'u_col');
  gl.uniform3fv(uCol, hexRgb(colorHex));
  host.prepend(cv);

  const phone = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  /** écart minimal entre deux images dessinées : 30 images/s sur téléphone, toutes sur ordinateur */
  const every = phone ? 1000 / 30 - 2 : 0;
  let raf = 0, visible = true, dead = false, last = 0, drawn = 0;
  // mesure : cadence de la page pendant ≈ 2 s (les premières images, qui compilent le shader, ne comptent pas)
  let probe = 0, probeFrom = 0, probeFrames = 0;
  const size = () => {
    const w = Math.max(2, Math.round(host.clientWidth / 2)), h = Math.max(2, Math.round(host.clientHeight / 2));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(uRes, cv.width, cv.height);
  };
  const stop = () => {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    io?.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cv.remove();
  };
  const frame = (now: number) => {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    if (probe < 2) {
      // (0 = attente, 1 = mesure, 2 = fini)
      if (probe === 0 && drawn > 12) ((probe = 1), (probeFrom = now), (probeFrames = 0));
      else if (probe === 1) {
        probeFrames++;
        if (now - probeFrom >= AMBIANCE.particule * 0.8) {
          probe = 2;
          if ((probeFrames * 1000) / (now - probeFrom) < 50) {
            try {
              sessionStorage.setItem(OFF_KEY, '1');
            } catch {
              /* stockage bloqué */
            }
            return stop();
          }
        }
      }
    }
    if (now - last < every) return;
    last = now;
    drawn++;
    size();
    gl.uniform1f(uTime, now / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (!dead && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const onVis = () => {
    // une pause fausserait la mesure : elle repart de zéro
    if (probe === 1) probe = 0;
    run();
  };
  const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => ((visible = es.some((e) => e.isIntersecting)), onVis())) : null;
  io?.observe(host);
  document.addEventListener('visibilitychange', onVis);
  run();
  return stop;
}
