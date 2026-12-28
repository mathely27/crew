import * as T from "/three.js";

// Each suit shares the same mechanical chassis, with different faceplates and sensors.
export function buildAgent(parent, id, metal, chrome, rubber) {
  const shells = [0xffe5ac, 0xb5a17a, 0xf3efda, 0xf5d879, 0xdcc08a, 0xc5c1b7];
  const enamel = metal(shells[id], 0.38, 0.16);
  const glass = metal(0x151516, 0.14, 0.62);
  const glow = new T.MeshBasicMaterial({ color: 0xfffafa });
  const body = new T.Group(),
    head = new T.Group();
  parent.add(body);
  body.add(head);
  head.position.y = 0.27;
  function oval(group, material, x, y, z, w, h, d, box = 0.7) {
    const geometry = new T.SphereGeometry(1, 36, 24),
      pos = geometry.attributes.position;
    const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), box);
    for (let i = 0; i < pos.count; i++)
      pos.setXYZ(i, f(pos.getX(i)), f(pos.getY(i)), f(pos.getZ(i)));
    geometry.computeVertexNormals();
    const obj = new T.Mesh(geometry, material);
    group.add(obj);
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    return obj;
  }
  function rod(group, mat, x, y, z, r, len, horizontal = false) {
    const obj = new T.Mesh(new T.CylinderGeometry(r, r, len, 32), mat);
    group.add(obj);
    obj.position.set(x, y, z);
    if (horizontal) obj.rotation.z = Math.PI / 2;
    return obj;
  }
  oval(body, rubber, 0, -0.54, 0, 0.67, 0.29, 0.4);
  oval(body, enamel, 0, -0.52, 0.13, 0.56, 0.25, 0.35);
  oval(body, glass, 0, -0.54, 0.463, 0.23, 0.085, 0.042, 0.35);
  for (let j = 0; j < 3; j++)
    oval(
      body,
      j === 0 ? glow : chrome,
      -0.115 + j * 0.115,
      -0.535,
      0.504,
      0.033,
      0.026,
      0.015,
    );
  for (let j = 0; j < 4; j++)
    rod(body, j % 2 ? chrome : rubber, 0, -0.36 + 0.065 * j, 0, 0.32, 0.064);
  for (const s of [-1, 1]) {
    oval(
      body,
      enamel,
      s * 0.62,
      -0.54,
      0,
      0.223,
      0.245,
      0.35,
      0.66,
    ).rotation.z = s * 0.42;
    oval(body, rubber, s * 0.71, -0.65, 0.17, 0.135, 0.14, 0.2);
  }
  oval(head, enamel, 0, 0.04, 0, 0.57, 0.56, 0.535, id === 1 ? 0.56 : 0.78);
  oval(head, rubber, 0, -0.055, 0.209, 0.56, 0.41, 0.411, 0.64);
  oval(head, glass, 0, -0.01, 0.281, 0.535, 0.325, 0.388, 0.61);
  // Keep the face on the surface of the curved visor.
  const eyes = [];
  const blush = new T.MeshBasicMaterial({ color: 0xf6c88c });
  const ink = new T.MeshBasicMaterial({ color: 0x26231c });
  const milk = new T.MeshBasicMaterial({ color: 0xfffbeb });
  for (const side of [-1, 1]) {
    const eye = new T.Group();
    eye.position.set(side * 0.21, 0.036, 0.664);
    head.add(eye);
    eyes.push(eye);
    oval(eye, milk, 0, 0, 0, 0.084, 0.111, 0.034, 1);
    oval(eye, ink, -side * 0.009, 0.001, 0.03, 0.052, 0.076, 0.022, 1);
    oval(eye, milk, -0.022, 0.033, 0.052, 0.019, 0.023, 0.008, 1);
    oval(head, blush, side * 0.335, -0.098, 0.64, 0.061, 0.026, 0.018, 1);
  }
  const smile = new T.QuadraticBezierCurve3(
    new T.Vector3(-0.091, -0.077, 0.682),
    new T.Vector3(0, -0.201, 0.68),
    new T.Vector3(0.091, -0.077, 0.682),
  );
  head.add(new T.Mesh(new T.TubeGeometry(smile, 24, 0.017, 8, false), milk));
  head.userData.blink = (t) => {
    const cycle = (t + id * 0.8) % (3.4 + id * 0.16);
    const open = Math.min(1, Math.abs(cycle - 0.18) * 11);
    for (const eye of eyes) eye.scale.y = 0.07 + 0.93 * open;
  };
  head.scale.setScalar(1.075);
  for (const s of [-1, 1]) {
    for (const [m, r, x] of [
      [rubber, 0.247, 0.54],
      [chrome, 0.214, 0.59],
      [enamel, 0.181, 0.63],
      [rubber, 0.119, 0.667],
      [glow, 0.055, 0.701],
    ])
      rod(head, m, s * x, 0, 0, r, 0.074, true);
    if (id === 4 || s === (id % 2 ? 1 : -1)) {
      rod(head, chrome, s * 0.588, 0.33, -0.05, 0.022, id === 4 ? 0.61 : 0.79);
      rod(head, glow, s * 0.588, id === 4 ? 0.65 : 0.74, -0.05, 0.032, 0.07);
    }
  }
  if (id === 1 || id === 3 || id === 5) {
    oval(head, enamel, 0, 0.39, 0.15, 0.575, 0.203, 0.54, 0.63);
    oval(head, rubber, 0, 0.34, 0.558, 0.36, 0.038, 0.11, 0.5);
  }
  if (id === 2 || id === 5)
    for (const s of [-1, 1]) {
      oval(head, enamel, 0.365 * s, 0.5, 0, 0.169, 0.176, 0.126, 1);
      oval(head, blush, 0.365 * s, 0.51, 0.1, 0.103, 0.109, 0.04, 1);
    }
  if (id === 4) {
    for (const s of [-1, 1])
      oval(
        head,
        blush,
        -0.34 + s * 0.11,
        0.46,
        0.31,
        0.145,
        0.113,
        0.063,
      ).rotation.z = s * 0.35;
    oval(head, milk, -0.34, 0.46, 0.39, 0.063, 0.063, 0.042, 1);
  }
  // A shoulder linkage lifts the forearm, then the wrist waves independently.
  const arm = new T.Group(),
    elbow = new T.Group(),
    wrist = new T.Group();
  body.add(arm);
  arm.position.set(0.66, -0.54, 0.12);
  arm.add(elbow);
  elbow.position.set(0.44, 0, 0.06);
  elbow.add(wrist);
  wrist.position.set(0, 0.54, 0);
  rod(arm, chrome, 0.21, 0, 0.03, 0.087, 0.44, true);
  oval(arm, enamel, 0.24, 0, 0.03, 0.16, 0.12, 0.135);
  oval(elbow, rubber, 0, 0, 0, 0.15, 0.15, 0.15, 1);
  oval(elbow, chrome, 0, 0, 0.13, 0.079, 0.079, 0.034);
  rod(elbow, chrome, 0, 0.28, 0, 0.088, 0.5);
  oval(elbow, enamel, 0, 0.26, 0, 0.141, 0.19, 0.132);
  rod(elbow, rubber, 0, 0.49, 0, 0.112, 0.075);
  oval(wrist, enamel, 0, 0.153, 0, 0.196, 0.178, 0.094, 0.5);
  oval(wrist, rubber, 0, 0.148, 0.091, 0.125, 0.095, 0.025, 0.55);
  oval(wrist, glow, 0, 0.15, 0.12, 0.069, 0.021, 0.012);
  for (let j = 0; j < 4; j++) {
    const finger = new T.Group();
    wrist.add(finger);
    finger.position.set((j - 1.5) * 0.095, 0.294, 0);
    finger.rotation.z = (1.5 - j) * 0.125;
    const length = [0.21, 0.255, 0.23, 0.17][j];
    rod(finger, rubber, 0, length * 0.5, 0, 0.033, length);
    oval(finger, enamel, 0, length * 0.25, 0, 0.043, length * 0.23, 0.05, 0.6);
    oval(
      finger,
      enamel,
      0,
      length * 0.84,
      0.009,
      0.043,
      length * 0.24,
      0.05,
      0.65,
    );
  }
  oval(wrist, enamel, -0.212, 0.16, 0.045, 0.059, 0.126, 0.057).rotation.z =
    0.67;
  const smooth = (x) => {
    x = Math.min(1, Math.max(0, x));
    return x * x * (3 - 2 * x);
  };
  head.userData.wave = (age) => {
    const lift =
      smooth((age - 0.18) / 0.52) * (1 - smooth((age - 2.65) / 0.56));
    arm.visible = lift > 0.001;
    arm.scale.setScalar(Math.max(0.001, lift));
    arm.rotation.z = -(1 - lift) * 1.05;
    const sway = Math.sin((age - 0.67) * 9) * lift;
    elbow.rotation.z = 0.1 * sway;
    wrist.rotation.z = 0.42 * sway - 0.08;
    head.rotation.z = 0.1 * lift;
  };
  body.rotation.x = -0.29;
  return head;
}
