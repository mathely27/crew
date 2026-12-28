import { buildAgent } from "/agents.js";
import * as T from "/three.js";
const stage = document.querySelector("#stage"),
  scene = new T.Scene();
const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
stage.append(renderer.domElement);
const camera = new T.OrthographicCamera(-6, 6, 5, -5, 0.1, 80);
camera.position.set(0, 12, 17);
camera.lookAt(0, 0, 0);
const studio = document.createElement("canvas");
studio.width = 1024;
studio.height = 512;
const ctx = studio.getContext("2d");
ctx.fillStyle = "#181819";
ctx.fillRect(0, 0, 1024, 512);
for (const [x, y, w, h, c] of [
  [0, 10, 1024, 100, "#eeeeee"],
  [70, 120, 200, 200, "#ffffff"],
  [310, 140, 35, 340, "#ffeacc"],
  [560, 80, 210, 150, "white"],
  [900, 80, 45, 300, "white"],
  [0, 330, 1024, 30, "#818181"],
]) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}
const env = new T.CanvasTexture(studio);
env.mapping = T.EquirectangularReflectionMapping;
env.colorSpace = T.SRGBColorSpace;
scene.environment = env;
scene.add(new T.HemisphereLight(0xffffff, 0x484849, 1.2));
const metal = (color, roughness = 0.27, metalness = 0.88) =>
  new T.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    envMapIntensity: 1.65,
  });
const chrome = metal(0xdddddf, 0.19),
  black = metal(0x353536, 0.34),
  rubber = metal(0x171718, 0.58, 0.2);
const neon = new T.MeshBasicMaterial({ color: 0xffe1a0 });
function mesh(parent, geo, mat, y = 0) {
  const m = new T.Mesh(geo, mat);
  m.position.y = y;
  parent.add(m);
  return m;
}
const ring = (g, r, t, y, m) => {
  const o = mesh(g, new T.TorusGeometry(r, t, 10, 84), m, y);
  o.rotation.x = Math.PI / 2;
  return o;
};
const disk = (g, r, h, y, m) =>
  mesh(g, new T.CylinderGeometry(r, r, h, 72), m, y);
const key = new T.DirectionalLight(0xffffff, 2.25);
key.position.set(-3, 7, 5);
scene.add(key);
const rim = new T.DirectionalLight(0xfff8e3, 2.6);
rim.position.set(2, 4, -6);
scene.add(rim);
const root = new T.Group();
scene.add(root);
const halo = document.createElement("canvas");
halo.width = halo.height = 128;
const h = halo.getContext("2d"),
  grad = h.createRadialGradient(64, 64, 0, 64, 64, 64);
grad.addColorStop(0, "#fff0d9");
grad.addColorStop(0.3, "#f2da9b55");
grad.addColorStop(1, "#f2da9b00");
h.fillStyle = grad;
h.fillRect(0, 0, 128, 128);
const tex = new T.CanvasTexture(halo);
function glow(parent, size, y) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  s.scale.setScalar(size);
  s.position.y = y;
  parent.add(s);
  return s;
}
const hub=document.createElement("div")
hub.className="crystal-hub"
hub.setAttribute("aria-hidden","true")
stage.append(hub)
const centerPoint=new T.Vector3()
const nodes = [
  [-2.25, 0, -3.55],
  [2.25, 0, -3.55],
  [4.45, 0, 0],
  [2.25, 0, 4],
  [-2.25, 0, 4],
  [-4.45, 0, 0],
  [0, 0, 0],
].map((xyz, i) => {
  const core = i === 6,
    g = new T.Group();
  root.add(g);
  g.position.set(...xyz);
  const scale = core ? 1.02 : 0.91;
  g.scale.setScalar(scale);
  disk(g, 1.08, 0.21, -0.38, rubber);
  disk(g, 1.05, 0.12, -0.23, chrome);
  disk(g, 0.96, 0.18, -0.13, black);
  ring(g, 0.94, 0.024, -0.09, neon);
  const beacon = ring(
    g,
    1.13,
    0.034,
    0.1,
    new T.MeshBasicMaterial({ color: 0xffe7a2, transparent: true }),
  );
  beacon.visible = false;
  disk(g, 1.04, 0.12, 0.04, chrome);
  disk(g, 1, 0.09, 0.14, black);
  ring(g, 0.78, 0.038, 0.21, chrome);
  disk(g, 0.72, 0.08, 0.2, rubber);
  const rotor = new T.Group();
  g.add(rotor);
  const tooth = new T.BoxGeometry(0.032, 0.038, 0.112);
  for (let n = 0; n < 60; n++) {
    const angle = (n * Math.PI) / 30;
    const m = mesh(rotor, tooth, n % 5 ? chrome : neon, 0.205);
    m.position.x = 0.895 * Math.sin(angle);
    m.position.z = 0.895 * Math.cos(angle);
    m.rotation.y = angle;
  }
  const globe = new T.Group();
  g.add(globe);
  globe.position.y = 0.72;
  let head;
  if (core) {
    mesh(globe, new T.SphereGeometry(0.53, 48, 32), core ? neon : chrome);
    for (let j = -2; j <= 2; j++)
      ring(
        globe,
        Math.sqrt(0.55 ** 2 - (j * 0.19) ** 2),
        0.029,
        j * 0.19,
        core ? black : rubber,
      );
    ring(globe, 0.57, 0.035, 0, neon);
  } else head = buildAgent(globe, i, metal, chrome, rubber);
  const bloom = glow(g, core ? 3.4 : 2, 0.76);
  const light = new T.PointLight(0xffe8ac, 2, 4);
  light.position.y = 1.48;
  g.add(light);
  let label;
  if (!core) {
    label = document.createElement("button");
    label.className = "label";
    label.textContent = ["Maya", "Arjun", "Leah", "Kabir", "Sara", "Rohan"][i];
    label.onpointerdown = (e) => {
      if (e.button === 0) window.openAgent(i);
    };
    label.onclick = (e) => {
      if (!e.detail) window.openAgent(i);
    };
    stage.append(label);
  }
  return { g, head, globe, rotor, bloom, light, label, beacon };
});
const cables = [];
for (let i = 0; i < 6; i++) {
  const a = nodes[i].g.position,
    b = nodes[6].g.position;
  for (let j = -1; j <= 1; j++) {
    const side = new T.Vector3(a.z - b.z, 0, b.x - a.x)
      .normalize()
      .multiplyScalar(j * 0.22);
    const curve = new T.CatmullRomCurve3([
      a.clone(),
      a
        .clone()
        .lerp(b, 0.34)
        .add(side)
        .add(new T.Vector3(0.32, -0.32, 0.4)),
      a
        .clone()
        .lerp(b, 0.7)
        .add(side)
        .add(new T.Vector3(-0.23, -0.32, -0.15)),
      b.clone(),
    ]);
    const wire = mesh(
      root,
      new T.TubeGeometry(curve, 56, j === 0 ? 0.045 : 0.078, 10, false),
      j === 0 ? neon.clone() : chrome,
    );
    if (!j) {
      const ball = mesh(root, new T.SphereGeometry(0.09, 12, 12), neon);
      glow(ball, 1, 0);
      const route = mesh(
        root,
        new T.TubeGeometry(curve, 56, 0.085, 10, false),
        new T.MeshBasicMaterial({
          color: 0xfff1c1,
          transparent: true,
          opacity: 0.8,
        }),
      );
      route.position.y = 0.09;
      ball.material = new T.MeshBasicMaterial({ color: 0xffffff });
      cables.push({ ball, curve, wire, route });
    }
  }
}
for (let i = 0; i < 3; i++)
  ring(root, 4.65 + i * 0.32, 0.008, -0.55, metal(0x838385));
const grid = new T.GridHelper(22, 32, 0x828284, 0x636365);
grid.position.y = -0.64;
grid.material.transparent = true;
grid.material.opacity = 0.27;
root.add(grid);
const ray = new T.Raycaster(),
  pointer = new T.Vector2(9, 9);
let hover = -1,
  dx = 0,
  dy = 0;
stage.onpointermove = (e) => {
  const r = stage.getBoundingClientRect();
  dx = (e.clientX - r.left) / r.width - 0.5;
  dy = (e.clientY - r.top) / r.height - 0.5;
  pointer.set(dx * 2, -dy * 2);
};
stage.onpointerleave = () => {
  dx = dy = 0;
  pointer.set(9, 9);
};
renderer.domElement.onpointerdown = (e) => {
  stage.onpointermove(e);
  ray.setFromCamera(pointer, camera);
  const selected = nodes.findIndex(
    (n) => n.label && ray.intersectObject(n.g, true).length,
  );
  if (selected >= 0) window.openAgent(selected);
};
new ResizeObserver(() => {
  if (stage.clientWidth)
    renderer.setSize(stage.clientWidth, stage.clientHeight);
}).observe(stage);
const reduced = matchMedia("(prefers-reduced-motion:reduce)");
let view;
function syncFlow(flow) {
  nodes.forEach(({ label }, i) => {
    if (!label) return;
    const l = flow?.steps.find((x) => x.id === i);
    if (l) {
      label.dataset.step = l.status;
      label.title = l.assignment;
      label.setAttribute(
        "aria-label",
        l.name + " · " + l.status + " · " + l.assignment,
      );
    } else {
      delete label.dataset.step;
      label.removeAttribute("title");
      label.removeAttribute("aria-label");
    }
  });
  view = flow;
}
// Project a concentric dotted-ring 3D funnel behind the agent network.
function makeVortex() {
  const vortex = new T.Group();
  vortex.position.set(0, -0.75, -0.4);
  scene.add(vortex);

  const RINGS = 24;
  const SEGS = 128;
  const radiusAt = (t) => 0.55 + 4.95 * Math.pow(t, 2.35);
  const yAt = (t) => -3.35 + 4.35 * t;
  const fadeAt = (t) => Math.pow(t, 0.78) * (1 - 0.32 * Math.pow(t, 3));

  // Faint concentric ring lines
  const linePos = new Float32Array(RINGS * SEGS * 2 * 3);
  const lineAlpha = new Float32Array(RINGS * SEGS * 2);
  let lp = 0,
    la = 0;
  for (let r = 0; r < RINGS; r++) {
    const t = r / (RINGS - 1);
    const rad = radiusAt(t);
    const y = yAt(t);
    const a = fadeAt(t) * 0.22;
    for (let s = 0; s < SEGS; s++) {
      const a0 = (s / SEGS) * Math.PI * 2;
      const a1 = ((s + 1) / SEGS) * Math.PI * 2;
      linePos[lp++] = Math.cos(a0) * rad;
      linePos[lp++] = y;
      linePos[lp++] = Math.sin(a0) * rad;
      lineAlpha[la++] = a;
      linePos[lp++] = Math.cos(a1) * rad;
      linePos[lp++] = y;
      linePos[lp++] = Math.sin(a1) * rad;
      lineAlpha[la++] = a;
    }
  }
  const lineGeo = new T.BufferGeometry();
  lineGeo.setAttribute("position", new T.BufferAttribute(linePos, 3));
  lineGeo.setAttribute("aAlpha", new T.BufferAttribute(lineAlpha, 1));
  const uniforms = {
    time: { value: 0 },
    strength: { value: 1 },
    ratio: { value: renderer.getPixelRatio() },
  };
  const lineMat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute float aAlpha;
      varying float vAlpha;
      void main() {
        vAlpha = aAlpha;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float strength;
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(0.76, 0.84, 0.96, vAlpha * strength);
      }`,
  });
  const rings = new T.LineSegments(lineGeo, lineMat);
  rings.frustumCulled = false;
  rings.renderOrder = -11;
  vortex.add(rings);

  // Orbital dots strictly along each concentric ring
  const DOTS = 5600;
  const dummyPos = new Float32Array(DOTS * 3);
  const aRing = new Float32Array(DOTS);
  const aAngle = new Float32Array(DOTS);
  const aSeed = new Float32Array(DOTS);
  for (let i = 0; i < DOTS; i++) {
    const r = i % RINGS;
    aRing[i] = r / (RINGS - 1);
    aAngle[i] =
      Math.random() * Math.PI * 2 + 0.16 * Math.sin(i * 1.73 + r * 0.9);
    aSeed[i] = Math.random();
  }
  const dotGeo = new T.BufferGeometry();
  dotGeo.setAttribute("position", new T.BufferAttribute(dummyPos, 3));
  dotGeo.setAttribute("aRing", new T.BufferAttribute(aRing, 1));
  dotGeo.setAttribute("aAngle", new T.BufferAttribute(aAngle, 1));
  dotGeo.setAttribute("aSeed", new T.BufferAttribute(aSeed, 1));
  const dotMat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float time, strength, ratio;
      attribute float aRing, aAngle, aSeed;
      varying float vAlpha, vBright;
      void main() {
        float t = aRing;
        float rad = 0.55 + 4.95 * pow(t, 2.35);
        float y = -3.35 + 4.35 * t;
        float speed = 0.14 + (1.0 - t) * 0.28;
        float ang = aAngle + time * speed;
        vec3 p = vec3(cos(ang) * rad, y, sin(ang) * rad);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float node = smoothstep(0.84, 1.0, aSeed);
        gl_PointSize = ratio * (1.05 + aSeed * 1.55 + node * 1.8) * (0.65 + 0.35 * t);
        float ringFade = pow(t, 0.78) * (1.0 - 0.22 * pow(t, 3.0));
        float front = 0.55 + 0.45 * sin(ang);
        vAlpha = strength * ringFade * (0.28 + 0.72 * pow(aSeed, 2.2)) * (0.65 + 0.35 * front);
        vBright = 0.35 + 0.65 * aSeed;
      }`,
    fragmentShader: `
      varying float vAlpha, vBright;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float mask = 1.0 - smoothstep(0.14, 0.5, d);
        vec3 col = mix(vec3(0.70, 0.80, 0.96), vec3(1.0, 1.0, 1.0), vBright);
        gl_FragColor = vec4(col, vAlpha * mask);
      }`,
  });
  const cloud = new T.Points(dotGeo, dotMat);
  cloud.frustumCulled = false;
  cloud.renderOrder = -10;
  vortex.add(cloud);

  return (t, focus, live) => {
    uniforms.time.value = t;
    uniforms.strength.value +=
      ((focus ? 0 : live ? 0.58 : 0.95) - uniforms.strength.value) * 0.1;
    vortex.visible = uniforms.strength.value > 0.01;
    vortex.rotation.y = root.rotation.y * 0.25;
  };
}
const updateVortex=makeVortex()
function frame(ms) {
  requestAnimationFrame(frame);
  if (!stage.clientWidth || document.hidden) return;
  const t = reduced.matches ? 0 : ms / 1000;
  const flow = stage.flow;
  if (view !== flow) syncFlow(flow);
  const live = flow?.running;
  const seconds = live ? (ms - flow.started) / 1000 : 0;
  const planning = live && flow.active == null;
  const receiving = live && !planning && seconds < 1.8;
  root.rotation.y +=
    ((reduced.matches ? 0 : dx * 0.25 + Math.min(0.19, scrollY * 0.0004)) -
      root.rotation.y) *
    0.055;
  root.rotation.x += (dy * 0.1 - root.rotation.x) * 0.05;
  const focus = Number(stage.dataset.focus),
    target = nodes[focus];
  const center = target
    ? target.g.getWorldPosition(new T.Vector3())
    : new T.Vector3();
  const ease = reduced.matches ? 1 : 0.105;
  camera.zoom += ((target ? 2.86 : 1) - camera.zoom) * ease;
  camera.position.lerp(
    center.add(new T.Vector3(0, 12 + (target ? 1.18 : 0), 17)),
    ease,
  );
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  ray.setFromCamera(pointer, camera);
  hover = nodes.findIndex(
    (n) => n.label && ray.intersectObject(n.g, true).length,
  );
  const pointed = nodes.findIndex((n) => n.label?.matches(":hover"));
  const preview =
    target || live
      ? -1
      : stage.dataset.preview !== undefined
        ? Number(stage.dataset.preview)
        : pointed >= 0
          ? pointed
          : hover;
  renderer.domElement.style.cursor = hover >= 0 ? "pointer" : "default";
  nodes.forEach(({ g, head, globe, rotor, bloom, light, label }, i) => {
    const transmitting = live && (flow.active === i || (planning && i === 6));
    const beacon = nodes[i].beacon;
    beacon.visible = Boolean(
      transmitting || (receiving && flow.from.includes(i)),
    );
    beacon.scale.setScalar(1 + 0.08 * Math.sin(5 * t));
    beacon.material.opacity = 0.78 + 0.21 * Math.cos(5 * t);
    const on =
      i === focus ||
      i === preview ||
      i === hover ||
      Number(stage.dataset.active) === i ||
      label?.matches(":hover");
    if (head) {
      globe.position.y +=
        ((on ? 1.33 : 1.07) + 0.045 * Math.sin(t * 2 + i) - globe.position.y) *
        0.12;
      globe.rotation.y +=
        ((focus === i ? -0.06 : -g.position.x * 0.075) - globe.rotation.y) *
        0.09;
      head.userData.blink(t);
      head.userData.wave(
        focus === i && !reduced.matches
          ? (ms - Number(stage.dataset.greeting)) / 1000
          : 0,
      );
      head.rotation.y = 0.1 * Math.sin(t + i) + dx * 0.55;
      head.rotation.x = dy * 0.36 + 0.04 * Math.sin(t * 1.6 + i);
      rotor.rotation.y = t * (transmitting ? 1.25 : 0.19);
    } else {
      globe.position.y +=
        ((on ? 1.18 : 0.79) + 0.08 * Math.sin(t * 2 + i) - globe.position.y) *
        0.095;
      globe.rotation.z = 0.45 * Math.sin(t + i);
      globe.rotation.x = t * 0.55 + i;
      rotor.rotation.y = t * 0.24 * (i % 2 ? -1 : 1);
    }
    bloom.material.opacity =
      preview === i ? 0.56 : on ? 0.33 : i === 6 ? 0.43 : 0.055;
    light.intensity = transmitting ? 2.7 + Math.sin(5 * t) : on ? 1.6 : 0.32;
    if (label) {
      const p = g.getWorldPosition(new T.Vector3());
      p.y += i < 2 ? 2.72 : -1.54;
      p.project(camera);
      label.style.left = Math.max(12, Math.min(88, 50 + p.x * 50)) + "%";
      label.style.top = Math.max(6, Math.min(94, 50 - p.y * 50)) + "%";
      label.classList.toggle("active", !!on);
    }
  });
  cables.forEach(({ ball, curve, wire, route }, i) => {
    const active = live && flow.active === i;
    const sender = receiving && flow.from.includes(i);
    const linked = sender || active || preview === i;
    wire.material.color.setHex(
      (!live && preview < 0) || linked ? 0xffe1a0 : 0x49494b,
    );
    route.visible = !!linked;
    route.material.opacity = sender ? 0.85 : 0.62 + 0.25 * Math.sin(t * 6);
    // One inbound transfer per prior contribution, then the hub dispatches the brief.
    // Subsequent outbound pulses are triggered by new model output.
    let u = -1;
    if (sender && seconds < 0.9) u = seconds / 0.9;
    if (active && receiving) {
      const delay = flow.from.length ? 0.9 : 0;
      if (seconds >= delay) u = 1 - (seconds - delay) / (1.8 - delay);
    } else if (active && ms - flow.pulse < 800) u = (ms - flow.pulse) / 800;
    if (preview === i) u = (t * 1.2) % 1;
    ball.visible = !reduced.matches && u >= 0 && u <= 1;
    if (ball.visible) {
      ball.position.copy(curve.getPointAt(0.13 + 0.74 * u));
      ball.position.y += 0.34;
      ball.scale.setScalar(1.8);
    }
  });
  nodes[6].globe.getWorldPosition(centerPoint).project(camera)
  hub.style.left=(50+centerPoint.x*50)+"%"
  hub.style.top=(50-centerPoint.y*50)+"%"
  hub.classList.toggle("relaying",!!receiving)
  updateVortex(t,Boolean(target),live)
  renderer.render(scene, camera);
}
frame(0);
import("/crystal.js").then(({mountCrystal})=>{
  const dispose=mountCrystal(hub,{preset:'plasma',color:'#ffe19a',size:.66,particleCount:4800,fill:.54,hoverStrength:.8})
  if(dispose) nodes[6].globe.visible=false
}).catch(e=>console.warn("Using the mechanical hub",e))

