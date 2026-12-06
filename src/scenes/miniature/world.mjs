import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { makePost } from "./post.mjs";

const C = {
  teal: "#178f99",
  yellow: "#efb52a",
  ink: "#142e41",
  paper: "#e8d8b7",
  red: "#d95642",
  green: "#73a552",
  blue: "#4f91c7",
  metal: "#748797",
};
const smooth = (x) => {
  x = T.MathUtils.clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};
const v = (a) => new T.Vector3(...a);
const rng = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};

// All architecture and props are original procedural geometry, not demo meshes.
class Builder {
  constructor(root) {
    this.root = root;
    this.batches = new Map();
    this.materials = new Map();
    this.textures = [];
    this.anim = [];
    this.controls = [];
    this.targets = {};
    this.screens = [];
  }
  mat(color, metal = 0) {
    const key = color + ":" + metal;
    if (!this.materials.has(key)) {
      const m = new T.MeshStandardMaterial({
        color,
        roughness: metal ? 0.36 : 0.78,
        metalness: metal,
      });
      m.onBeforeCompile = (s) => {
        s.vertexShader = "varying vec3 miniaturePosition;\n" + s.vertexShader;
        s.vertexShader = s.vertexShader.replace(
          "#include <worldpos_vertex>",
          "#include <worldpos_vertex>\nminiaturePosition=(modelMatrix*vec4(transformed,1.)).xyz;",
        );
        s.fragmentShader =
          "varying vec3 miniaturePosition;\n" + s.fragmentShader;
        s.fragmentShader = s.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\nfloat grain=fract(sin(dot(floor(miniaturePosition*90.),vec3(12.98,78.23,45.16)))*43758.5453);diffuseColor.rgb*=.94+.10*grain;",
        );
      };
      this.materials.set(key, m);
    }
    return this.materials.get(key);
  }
  add(geometry, color, metal = 0) {
    const key = color + ":" + metal;
    this.mat(color, metal);
    if (!this.batches.has(key)) this.batches.set(key, []);
    this.batches.get(key).push(geometry);
  }
  box(x, y, z, w, h, d, color, metal = 0) {
    const g = new T.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    this.add(g, color, metal);
  }
  cyl(x, y, z, r, h, color, segments = 16) {
    const g = new T.CylinderGeometry(r, r, h, segments);
    g.translate(x, y, z);
    this.add(g, color);
  }
  sphere(x, y, z, r, color) {
    const g = new T.SphereGeometry(r, 12, 8);
    g.translate(x, y, z);
    this.add(g, color);
  }
  line(points, r, color) {
    const g = new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map(v)),
      24,
      r,
      6,
      false,
    );
    this.add(g, color);
  }
  moving(geometry, color, position) {
    const m = new T.Mesh(geometry, this.mat(color));
    m.position.copy(v(position));
    m.castShadow = true;
    m.receiveShadow = true;
    this.root.add(m);
    return m;
  }
  target(name, x, y, z, span = 10) {
    this.targets[name] = { p: [x, y, z], span };
  }
  finish() {
    for (const [key, geos] of this.batches) {
      const mesh = new T.Mesh(mergeGeometries(geos), this.materials.get(key));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.root.add(mesh);
      geos.forEach((g) => g.dispose());
    }
    this.batches.clear();
  }
  sign(text, x, y, z, w = 6, h = 1.2, bg = C.ink, fg = "#fff4d7", rx = 0) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = Math.round((1024 * h) / w);
    const q = c.getContext("2d");
    q.fillStyle = bg;
    q.fillRect(0, 0, c.width, c.height);
    q.strokeStyle = fg;
    q.lineWidth = 4;
    q.strokeRect(9, 9, c.width - 18, c.height - 18);
    q.fillStyle = fg;
    q.textAlign = "center";
    q.textBaseline = "middle";
    q.font = `700 ${Math.min(c.height * 0.53, (900 / Math.max(4, text.length)) * 1.6)}px "Be Vietnam Pro",sans-serif`;
    q.fillText(text, 512, c.height / 2, 960);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    this.textures.push(tex);
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({
        map: tex,
        roughness: 0.8,
        side: T.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.rotation.x = rx;
    this.root.add(m);
    return m;
  }
  screen(x, y, z, w = 4, h = 2.3, quality = 1, role = "programme") {
    this.box(x, y, z - 0.1, w + 0.24, h + 0.24, 0.22, C.ink, 0.2);
    this.box(x, y - h / 2 - 0.5, z - 0.12, 0.12, 0.8, 0.15, C.metal, 0.4);
    this.box(x, y - h / 2 - 0.9, z - 0.02, w * 0.4, 0.12, 0.65, C.ink);
    const c = document.createElement("canvas");
    c.width = 384;
    c.height = 216;
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.minFilter = T.LinearFilter;
    const material = new T.MeshBasicMaterial({ map: tex });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), material);
    m.position.set(x, y, z + 0.025);
    this.root.add(m);
    this.textures.push(tex);
    this.screens.push({
      c,
      q: c.getContext("2d"),
      tex,
      quality,
      role,
      mesh: m,
      timeOffset: 0,
    });
    return m;
  }
  table(x, z, w = 6, d = 3, y = 2.3) {
    this.box(x, y, z, w, 0.25, d, "#b77d48");
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        this.box(
          x + a * (w / 2 - 0.25),
          y / 2,
          z + b * (d / 2 - 0.25),
          0.18,
          y,
          0.18,
          C.ink,
          0.3,
        );
  }
  rack(x, z, color = C.ink, tag = "") {
    this.box(x, 2.45, z, 2.1, 4.8, 1.8, color, 0.15);
    for (let j = 0; j < 9; j++) {
      this.box(x, 0.45 + j * 0.48, z + 1, 1.82, 0.36, 0.14, "#354e60", 0.3);
      for (let k = 0; k < 8; k++)
        this.box(
          x - 0.62 + k * 0.15,
          0.45 + j * 0.48,
          z + 1.09,
          0.06,
          0.16,
          0.03,
          "#0b1c26",
        );
      for (let k = 0; k < 3; k++)
        this.sphere(
          x + 0.58 + k * 0.12,
          0.45 + j * 0.48,
          z + 1.1,
          0.032,
          k === 2 ? C.yellow : "#52dcbd",
        );
    }
    this.line(
      [
        [x - 0.7, 4.6, z - 0.9],
        [x - 0.7, 5.2, z - 1.2],
        [x + 1, 5.3, z - 1.3],
      ],
      0.06,
      C.yellow,
    );
    if (tag) this.sign(tag, x, 5.35, z + 1.02, 2.5, 0.55);
  }
  tree(x, z, s = 1) {
    this.cyl(x, s * 1.2, z, 0.16 * s, 2.4 * s, "#66533c");
    for (let i = 0; i < 3; i++)
      this.sphere(
        x + (i - 1) * 0.55 * s,
        2.8 * s + (i % 2) * 0.5 * s,
        z + (i % 2) * 0.35 * s,
        1.3 * s,
        ["#4c8546", "#6b9e4a", "#2e7351"][i],
      );
  }
  person(x, z, color = C.teal, scale = 1) {
    const g = new T.Group();
    g.position.set(x, 0.15, z);
    g.scale.setScalar(scale);
    g.userData.legs = [];
    g.userData.shoes = [];
    this.root.add(g);
    const mesh = (geo, c, p) => {
      const m = new T.Mesh(geo, this.mat(c));
      m.position.set(...p);
      m.castShadow = true;
      g.add(m);
      return m;
    };
    mesh(new T.CylinderGeometry(0.36, 0.43, 1.05, 12), color, [0, 1.55, 0]);
    mesh(new T.SphereGeometry(0.32, 16, 12), "#dfac84", [0, 2.35, 0]);
    mesh(new T.SphereGeometry(0.34, 16, 8), "#352e2c", [0, 2.5, -0.06]);
    for (const a of [-1, 1]) {
      g.userData.legs.push(
        mesh(new T.CylinderGeometry(0.13, 0.15, 1, 10), "#293c4b", [
          a * 0.2,
          0.55,
          0,
        ]),
      );
      g.userData.shoes.push(
        mesh(new T.BoxGeometry(0.34, 0.17, 0.55), "#1a252d", [
          a * 0.2,
          0.12,
          0.12,
        ]),
      );
      const arm = new T.Group();
      arm.position.set(a * 0.42, 1.95, 0);
      const upper = new T.Mesh(
        new T.CapsuleGeometry(0.13, 0.55, 3, 8),
        this.mat(color),
      );
      upper.position.y = -0.36;
      arm.add(upper);
      const hand = new T.Mesh(
        new T.SphereGeometry(0.13, 10, 8),
        this.mat("#dfac84"),
      );
      hand.position.y = -0.76;
      arm.add(hand);
      g.add(arm);
      if (a === 1) g.userData.arm = arm;
      else g.userData.leftArm = arm;
    }
    mesh(new T.SphereGeometry(0.035, 8, 6), C.ink, [-0.11, 2.36, 0.293]);
    mesh(new T.SphereGeometry(0.035, 8, 6), C.ink, [0.11, 2.36, 0.293]);
    this.anim.push((t) => {
      g.rotation.y = (g.userData.yaw ?? 0) + 0.07 * Math.sin(t * 0.9);
      g.userData.arm.rotation.x = -0.38 - 0.16 * Math.sin(t * 1.4);
    });
    return g;
  }
  plant(x, z) {
    this.cyl(x, 0.4, z, 0.45, 0.8, "#be704b");
    for (let k = 0; k < 5; k++)
      this.line(
        [
          [x, 0.6, z],
          [x + Math.sin(k * 2) * 0.4, 1.5, z + Math.cos(k * 2) * 0.4],
          [x + Math.sin(k * 2) * 0.7, 1.8, z + Math.cos(k * 2) * 0.7],
        ],
        0.09,
        C.green,
      );
  }
  packetPath(points, color = C.yellow, count = 6, speed = 0.13) {
    this.line(points, 0.055, "#324e57");
    const curve = new T.CatmullRomCurve3(points.map(v));
    for (let i = 0; i < count; i++) {
      const m = this.moving(
        new T.BoxGeometry(0.32, 0.22, 0.5),
        color,
        points[0],
      );
      this.anim.push((t) => {
        const u = (t * speed + i / count) % 1;
        m.position.copy(curve.getPoint(u));
        m.quaternion.setFromUnitVectors(
          new T.Vector3(0, 0, 1),
          curve.getTangent(u),
        );
      });
    }
  }
}

function neighborhood(b, seed = 613) {
  const r = rng(seed);
  b.box(0, -0.3, 0, 350, 0.5, 350, "#7f9a62");
  // Roads continue out of the image; there is no floating diorama edge or blank backdrop.
  for (let i = -3; i <= 3; i++) {
    b.box(i * 44, -0.01, 0, 7, 0.12, 310, "#48555a");
    b.box(0, 0.01, i * 44, 310, 0.1, 7, "#48555a");
    for (let j = -20; j < 20; j++) {
      b.box(i * 44, 0.075, j * 7, 0.13, 0.02, 2.7, "#e7d49e");
      b.box(j * 7, 0.08, i * 44, 2.7, 0.02, 0.13, "#e7d49e");
    }
  }
  for (let ix = -3; ix < 3; ix++)
    for (let iz = -3; iz < 3; iz++) {
      const x = ix * 44 + 22,
        z = iz * 44 + 22;
      b.box(x, 0.08, z, 35, 0.3, 35, "#c2bfa9");
      for (let k = 0; k < 4; k++) {
        const bx = x + (k % 2 ? 8 : -8),
          bz = z + (k < 2 ? 8 : -8);
        if (Math.abs(bx) < 25 && Math.abs(bz) < 23) continue;
        const h =
          Math.abs(bx) < 40 && Math.abs(bz) < 40
            ? 4.5
            : 4 + Math.floor(r() * 5) * 2.5;
        const col = ["#d9ad80", "#d7c6a1", "#9caeac", "#be8b71", "#d9ba6c"][
          Math.floor(r() * 5)
        ];
        b.box(bx, h / 2 + 0.25, bz, 12, h, 12, col);
        b.box(bx, h + 0.35, bz, 12.7, 0.3, 12.7, "#bab9a9");
        for (let a = -1; a <= 1; a++)
          for (let y = 1; y < h / 2.7; y++) {
            b.box(
              bx + a * 3,
              1 + y * 2.5,
              bz + 6.03,
              1.65,
              1.45,
              0.1,
              "#4d788b",
              0.35,
            );
            b.box(
              bx + 6.03,
              1 + y * 2.5,
              bz + a * 3,
              0.1,
              1.45,
              1.65,
              "#5a8192",
              0.35,
            );
            b.box(
              bx + a * 3,
              1 + y * 2.5 - 0.8,
              bz + 6.2,
              1.9,
              0.13,
              0.4,
              "#e4d9bb",
            );
          }
        b.box(bx - 2, h + 0.95, bz - 2, 2.5, 1.1, 2, "#75878d", 0.25);
        for (let a = 0; a < 5; a++)
          b.box(
            bx - 2.8 + a * 0.35,
            h + 1.54,
            bz - 2,
            0.12,
            0.05,
            1.6,
            "#253a48",
          );
        b.cyl(bx + 3, h + 1.1, bz - 2, 0.25, 1.5, "#a0a7a1");
        if (k % 2 === 0) {
          b.box(
            bx,
            2.7,
            bz + 6.8,
            9,
            0.25,
            1.9,
            [C.teal, C.yellow, C.red][k % 3],
          );
          b.box(bx, 1.3, bz + 6.1, 4.5, 2.3, 0.15, "#334c51");
        }
      }
      for (let k = 0; k < 3; k++) {
        const tx = x - 15 + k * 13,
          tz = z + 15;
        if (Math.abs(tx) < 19 && Math.abs(tz) < 17) continue;
        b.tree(tx, tz, 0.7 + r() * 0.4);
      }
    }
  for (let j = 0; j < 24; j++) {
    const x = ((j % 6) - 3) * 22,
      z = (Math.floor(j / 6) - 2) * 44 + 3.9;
    if (Math.abs(x) < 22 && Math.abs(z) < 18) continue;
    b.cyl(x, 2.4, z, 0.075, 4.8, "#40535b");
    b.box(x, 4.8, z + 0.4, 0.8, 0.16, 1.2, "#d7d4bd");
  }
  for (let i = 0; i < 10; i++) {
    const car = new T.Group();
    const x = (i % 2 ? 44 : -44) + ((i % 3) - 1) * 1.8,
      z = i * 15 - 70;
    car.position.set(x, 0.5, z);
    b.root.add(car);
    const body = new T.Mesh(
      new T.BoxGeometry(1.8, 0.75, 3.6),
      b.mat([C.teal, C.yellow, C.paper, C.red][i % 4]),
    );
    car.add(body);
    const roof = new T.Mesh(
      new T.BoxGeometry(1.5, 0.6, 1.7),
      b.mat("#527784", 0.3),
    );
    roof.position.set(0, 0.6, -0.2);
    car.add(roof);
    for (const a of [-1, 1])
      for (const q of [-1, 1]) {
        const wheel = new T.Mesh(
          new T.CylinderGeometry(0.33, 0.33, 0.22, 12),
          b.mat("#253039"),
        );
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(a * 0.94, -0.2, q * 1.1);
        car.add(wheel);
      }
    b.anim.push((t) => {
      car.position.z = (((Math.floor(t * 8) / 8) * 2.6 + i * 15) % 190) - 95;
    });
  }
}

function room(
  b,
  { w = 27, d = 22, wall = "#ccad86", floor = "#bfb399", title = "" } = {},
) {
  b.box(0, 0.2, 0, w + 1, 0.65, d + 1, "#757f76");
  b.box(0, 0.58, 0, w, 0.12, d, floor);
  for (let x = -w / 2; x < w / 2; x += 1.5)
    b.box(x, 0.66, 0, 0.028, 0.015, d, "#a79e8b");
  b.box(0, 3, -d / 2, w, 4.8, 0.35, wall);
  b.box(-w / 2, 2.5, -2, 0.35, 3.8, d - 4, wall);
  for (let x = -w / 2 + 2; x < w / 2 - 1; x += 4) {
    b.box(x, 3.7, -d / 2 + 0.22, 2.6, 1.8, 0.15, "#739daf", 0.3);
    b.box(x, 3.7, -d / 2 + 0.34, 0.08, 1.8, 0.09, "#eee4ce");
    b.box(x, 3.7, -d / 2 + 0.34, 2.6, 0.08, 0.09, "#eee4ce");
  }
  b.box(0, 5.5, -d / 2, w + 0.5, 0.4, 0.65, "#eee5cd");
  if (title) b.sign(title, 0, 5.1, -d / 2 + 0.5, Math.min(w - 3, 15), 1.4);
  for (const x of [-w / 2 + 1, w / 2 - 1]) {
    b.plant(x, d / 2 - 1);
    b.box(x, 2.6, -d / 2 + 2, 0.18, 4, 0.18, C.ink);
    b.box(x, 4.7, -d / 2 + 2, 2.2, 0.18, 1.1, "#f8e5af");
  }
  // Outside context: paving, rail, cycle rack and hedges.
  b.box(0, 0.15, d / 2 + 3, w + 7, 0.3, 4, "#c6c5b3");
  for (let x = -w / 2; x < w / 2; x += 3)
    b.box(x, 0.35, d / 2 + 3, 0.04, 0.03, 4, "#8f9b8f");
  for (let x = -w / 2 - 4; x < w / 2 + 5; x += 5) {
    b.tree(x, d / 2 + 7, 0.75);
    b.box(x, 0.6, -d / 2 - 3, 3, 0.8, 1.2, "#59834b");
  }
}

function broadcast(b) {
  room(b, {
    wall: "#daac7e",
    floor: "#bd9c71",
    title: "TRƯỜNG QUAY · ĐANG PHÁT",
  });
  b.box(-5, 1.1, -2, 8, 0.9, 6, "#b5754c");
  for (let k = 0; k < 14; k++)
    b.box(
      -9 + k * 0.6,
      3.2,
      -5.5,
      0.3,
      4.8,
      0.5,
      k % 2 ? "#a75448" : "#ba6450",
    );
  const actor = b.person(-5, -2, C.yellow, 1.2);
  actor.position.y = 1.6;
  b.anim.push((t) => {
    actor.userData.arm.rotation.z = -0.4 - 0.4 * Math.sin(t * 0.8);
  });
  b.table(5, 3, 8, 4);
  b.screen(4.5, 4.25, 2.2, 4.8, 2.7);
  const operator = b.person(7, 5.65, C.teal, 1.4);
  operator.userData.yaw = Math.PI;
  b.box(7, 2.6, 4.1, 2.3, 0.22, 1.3, "#303944");
  for (let i = 0; i < 8; i++)
    b.box(6.2 + i * 0.21, 2.74, 4.2, 0.12, 0.04, 0.25, "#8b9690");
  const button = b.moving(
    new T.CylinderGeometry(0.35, 0.35, 0.16, 24),
    C.red,
    [7.3, 2.85, 4.45],
  );
  b.sign("LIVE", 6.5, 2.735, 3.65, 0.9, 0.32, C.ink, "#fff", -Math.PI / 2);
  b.anim.push((t) => {
    const press = 1 - smooth(Math.abs(t - 1.35) / 0.32);
    button.position.y = 2.85 - 0.09 * press;
    operator.userData.leftArm.rotation.x = -1.9 + press * 0.32;
    operator.userData.leftArm.rotation.z = -0.1;
  });
  b.box(8, 2.8, 2.3, 0.8, 0.7, 0.6, C.paper);
  b.cyl(8, 3.18, 2.3, 0.27, 0.05, "#644531");
  b.line(
    [
      [7.1, 2.5, 4],
      [8.4, 2.6, 4.6],
      [8.5, 2.5, 2.7],
    ],
    0.025,
    C.ink,
  );
  for (let i = 0; i < 3; i++)
    b.box(2.5, 2.5 + i * 0.08, 3.4, 1.4, 0.05, 1, "#e0cba0");
  // Camera on tripod, optical view points towards the performer.
  b.box(-3, 3.3, 4, 1.5, 1, 2.1, C.ink, 0.3);
  b.cyl(-3, 1.65, 4, 0.12, 3.2, C.metal);
  for (const q of [0, 2.1, 4.2])
    b.line(
      [
        [-3, 2.5, 4],
        [-3 + Math.sin(q) * 1.1, 0.7, 4 + Math.cos(q) * 1.1],
      ],
      0.07,
      C.ink,
    );
  const lens = new T.CylinderGeometry(0.42, 0.5, 0.65, 24);
  lens.rotateX(Math.PI / 2);
  lens.translate(-3, 3.3, 2.7);
  b.add(lens, "#456a77", 0.5);
  b.cyl(-5, 2.3, -0.3, 0.045, 2.5, C.ink);
  b.sphere(-5, 3.6, -0.3, 0.2, C.ink);
  b.line(
    [
      [-5, 1, -0.3],
      [-3, 0.8, 0],
      [2, 0.8, 2],
    ],
    0.04,
    "#2e3333",
  );
  for (let i = 0; i < 4; i++) {
    b.box(10, 1.2 + i * 0.8, -7.5, 4, 0.1, 2, C.paper);
    for (let j = 0; j < 6; j++)
      b.box(
        8.6 + j * 0.48,
        1.5 + i * 0.8,
        -7.5,
        0.32,
        0.6,
        0.9,
        [C.blue, C.red, C.yellow, C.teal][(i + j) % 4],
      );
  }
  for (const x of [-10, 1]) {
    b.cyl(x, 2.5, -3, 0.06, 4, C.ink);
    b.box(x, 4.8, -3, 2.2, 0.8, 0.6, "#f3e4b4");
  }
  b.target("studio", 0, 2, 0, 23);
  b.target("button", 7, 2.9, 4.5, 5.5);
  b.target("camera", -3, 3, 3, 8);
  b.target("viewer", 4, 3, 2, 12);
  b.target("campus", 0, 2, -2, 43);
  b.packetPath(
    [
      [7, 2.7, 1],
      [10, 1, 0],
      [13, 0.9, -5],
      [18, 1, -12],
    ],
    C.yellow,
    5,
    0.1,
  );
}

function capture(b) {
  room(b, { title: "THU NHẬN · ÁNH SÁNG → DỮ LIỆU", wall: "#c4b59a" });
  b.table(-5, 1, 12, 7, 1.4);
  b.box(-7, 3, 0, 4, 2.7, 4, C.ink, 0.3);
  const l = new T.CylinderGeometry(1.3, 1.3, 2.4, 32);
  l.rotateX(Math.PI / 2);
  l.translate(-7, 3, 2.6);
  b.add(l, "#4f7685", 0.6);
  for (let j = 0; j < 4; j++) {
    const tor = new T.TorusGeometry(1.32, 0.055, 8, 40);
    tor.translate(-7, 3, 1.8 + j * 0.45);
    b.add(tor, "#bec9b9", 0.5);
  }
  b.sign("CAMERA", -7, 4.7, 0.5, 4, 0.75);
  b.box(-1, 2.7, 1, 2.7, 2.1, 0.3, "#277f68", 0.4);
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 5; j++)
      b.box(
        -2 + i * 0.32,
        2 + j * 0.32,
        1.19,
        0.19,
        0.2,
        0.035,
        [C.red, C.green, C.blue][(i + j) % 3],
      );
  b.sign("CẢM BIẾN", -1, 4.2, 1.1, 3, 0.65);
  b.packetPath(
    [
      [-7, 3, 3.4],
      [-7, 3, 0.3],
      [-4, 3, 0],
      [-1, 3, 1],
    ],
    C.yellow,
    7,
    0.09,
  );
  b.table(6, 3, 7, 5, 1.5);
  b.cyl(4, 2.5, 3, 0.07, 2, C.metal);
  b.cyl(4, 3.7, 3, 0.38, 1.2, C.ink);
  for (let i = 0; i < 7; i++)
    b.cyl(4, 3.24 + i * 0.15, 3, 0.4, 0.035, "#adb5b1");
  b.box(8, 2.3, 3, 2.2, 1.2, 2, C.teal, 0.25);
  b.sign("ADC", 8, 2.5, 4.05, 1.7, 0.55);
  b.packetPath(
    [
      [4, 3.6, 3],
      [5.5, 2.3, 3.2],
      [8, 2.7, 3.2],
      [10, 1.4, 0],
    ],
    C.blue,
    7,
    0.1,
  );
  b.screen(5, 3.5, -6, 6, 3.4, 1, "samples");
  b.sign("HÌNH + TIẾNG · CHUNG MỐC THỜI GIAN", 5, 5.65, -5.9, 8, 0.65);
  for (let k = 0; k < 8; k++) {
    const x = -9 + k * 1.2;
    const frame = b.moving(new T.BoxGeometry(1, 0.12, 1.4), C.ink, [x, 1.8, 7]);
    b.anim.push((t) => {
      frame.position.x = -10 + ((k * 1.2 + t * 1.5) % 10);
    });
    b.sign(String(k + 1).padStart(2, "0"), x, 2.25, 7.7, 0.85, 0.55);
  }
  for (let i = 0; i < 16; i++) {
    const sample = b.moving(new T.BoxGeometry(0.15, 1, 0.15), C.blue, [
      2 + i * 0.52,
      1,
      8.8,
    ]);
    b.anim.push((t) => {
      sample.scale.y = 0.15 + Math.abs(Math.sin(i * 0.65 - t * 2)) * 0.9;
      sample.position.y = 0.8 + sample.scale.y / 2;
    });
  }
  b.table(10.5, 7, 4, 3, 1.1);
  b.box(10.5, 2, 7, 3, 1.6, 2.5, C.ink, 0.3);
  for (let k = 0; k < 7; k++) {
    b.box(10.5, 1.45 + k * 0.2, 8.3, 2.7, 0.12, 0.08, "#7b9297", 0.3);
    b.sphere(11.65, 1.45 + k * 0.2, 8.37, 0.035, C.yellow);
  }
  b.sign("DỮ LIỆU THÔ", 10.5, 3.5, 7.6, 4.5, 0.7);
  for (let k = 0; k < 14; k++)
    b.box(
      8.6 + (k % 2) * 0.42,
      1.4 + Math.floor(k / 2) * 0.22,
      7.8,
      0.35,
      0.18,
      0.4,
      C.yellow,
    );
  b.target("lens", -7, 3, 1.5, 10);
  b.target("microphone", 4, 3, 3, 7.5);
  b.target("adc", 7, 2.6, 3, 8);
  b.target("frames", -4, 1.8, 7, 11);
  b.target("raw", 10.5, 2, 7, 7);
  b.target("uplink", 7, 3, -6, 12);
}

function processing(b, chapter) {
  room(b, {
    w: 32,
    d: 25,
    title:
      chapter === 2
        ? "ENCODER · MÃ HÓA HÌNH VÀ TIẾNG"
        : chapter === 4
          ? "INGEST · TIẾP NHẬN VÀ GIÁM SÁT"
          : "TRANSCODING · CÙNG NỘI DUNG, NHIỀU MỨC",
    floor: "#bdc3b2",
    wall: "#b3c9c3",
  });
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 5; i++)
      b.rack(
        -12 + i * 4.7,
        -8 + j * 5.5,
        i % 2 ? C.ink : "#345967",
        j === 0 && chapter === 5
          ? ["SOURCE", "1080p", "720p", "480p", "ĐẦU RA"][i]
          : "",
      );
  for (let j = 0; j < 6; j++) {
    b.box(-1, 0.76, 7 - j * 2, 28, 0.05, 0.8, "#ded7a9");
    b.box(-1, 0.8, 7 - j * 2, 0.12, 0.03, 0.8, C.yellow);
  }
  b.table(4, 7, 14, 3, 1.8);
  if (chapter === 5) {
    b.screen(-0.5, 3.8, 6.4, 4.5, 2.53, 1);
    b.screen(4.5, 3.25, 6.4, 3.2, 1.8, 0.55);
    b.screen(9, 3.3, 6.4, 1.15, 2, 0.22);
  } else {
    b.screen(2, 3.3, 6.4, 4.1, 2.3, 1, "dashboard");
    b.screen(7, 3.3, 6.4, 4.1, 2.3, 1, "samples");
    b.table(-9, 7, 6, 3, 1.8);
    b.screen(-8.8, 3.4, 6.2, 3.8, 2.14);
  }
  b.person(5, 9.4, C.teal, 1.3);
  b.box(4, 2, 7.6, 6, 0.16, 0.9, "#38545b");
  for (let i = 0; i < 7; i++) {
    const h = 0.6 + Math.sin(i * 0.9) ** 2 * 1.4;
    const bar = b.moving(
      new T.BoxGeometry(0.32, h, 0.3),
      i === 4 ? C.yellow : C.teal,
      [-10 + i * 0.55, 1.7 + h / 2, 7.4],
    );
    b.controls.push((t, shot, u) => {
      const scale =
        shot.action === "warn"
          ? 1 - u * 0.7
          : shot.action === "recover"
            ? 0.3 + u * 0.7
            : 1;
      bar.scale.y = scale;
      bar.position.y = 1.7 + (h * scale) / 2;
    });
  }
  b.sign(
    chapter === 5
      ? "TV · MÁY TÍNH · ĐIỆN THOẠI"
      : "TÍN HIỆU · BITRATE · ÂM THANH",
    5,
    5.4,
    6.2,
    10,
    0.9,
  );
  b.sign(
    chapter === 4
      ? "INGEST · XÁC THỰC → CHUYỂN TIẾP"
      : chapter === 5
        ? "CÙNG NỘI DUNG · KHÁC BITRATE"
        : "H.264   H.265   AV1",
    -5,
    5.4,
    -1,
    11,
    0.85,
  );
  if (chapter === 2) b.sign("AAC", 12, 5.3, -2, 3, 0.7);
  b.packetPath(
    [
      [-15, 1, 4],
      [-11, 1.4, 1],
      [-6, 3, 0],
      [1, 1.4, 0],
      [12, 2, -2],
    ],
    C.yellow,
    12,
    0.08,
  );
  for (let k = 0; k < 12; k++) {
    const m = b.moving(
      new T.BoxGeometry(0.8, 0.65, 0.8),
      C.yellow,
      [-12, 1.5, 2],
    );
    b.anim.push((t) => {
      const u = (t * 0.12 + k / 12) % 1;
      const shrink = 1 - 0.64 * smooth((u - 0.3) / 0.35);
      m.position.set(
        -13 + u * 25,
        1.5 + (k % 3) * 0.1,
        2 + Math.sin(u * Math.PI) * 0.3,
      );
      m.scale.set(shrink, shrink, shrink);
    });
  }
  for (let i = 0; i < 4; i++) {
    b.box(-15.7, 1.4 + i * 0.9, -8, 0.2, 0.65, 2.2, "#9bafa8");
    b.box(15.3, 1.4 + i * 0.9, -8, 0.2, 0.65, 2.2, "#9bafa8");
  }
  for (let j = 0; j < 3; j++) {
    b.line(
      [
        [-13, 5.5, -8 + j * 4],
        [12, 5.5, -8 + j * 4],
      ],
      0.13,
      j === 1 ? C.yellow : C.teal,
    );
  }
  b.box(12, 2.2, 6, 2.2, 2.7, 1.4, C.ink, 0.3);
  b.sign("KHÓA", 12, 3, 6.76, 1.7, 0.6);
  const key = b.moving(
    new T.BoxGeometry(0.6, 0.12, 1.2),
    C.yellow,
    [12, 2.5, 7.4],
  );
  b.anim.push((t) => {
    key.position.z = 7.4 - 0.3 * smooth((Math.sin(t * 0.7) + 1) / 2);
  });
  b.target("encoder", -5, 2.5, -1.5, 16);
  b.target("console", 4.5, 3.3, 6.2, 14);
  b.target("preview", -8.8, 3.4, 6.2, 10);
  b.target("codecs", -5, 5, -1, 16);
  b.target("audio", 12, 3, -2, 10);
  b.target("uplink", 10, 3, -5, 13);
  b.target("raw", -12, 2, 1, 10);
  b.target("ingest", -7, 2.5, -4, 20);
  b.target("operator", 5, 2.5, 8, 12);
  b.target("key", 12, 2.7, 7, 7);
  b.target("health", 2, 3.3, 6.4, 9);
  b.target("renditions", 0, 3, -6, 29);
  b.target("source", -12, 3, -8, 11);
  b.target("high", -7.3, 3, -8, 9);
  b.target("medium", -2.6, 3, -8, 9);
  b.target("low", 2.1, 3, -8, 9);
  b.target("devices", 4, 3.4, 6.3, 15);
  // Three screens show the same complete programme, with different raster density.
  if (chapter === 5) {
    b.screen(-12, 3.6, -6.85, 3.4, 1.9, 1);
    for (let i = 0; i < 3; i++) {
      b.screen(-7.3 + i * 4.7, 3.6, -6.85, 3.4, 1.9, [1, 0.55, 0.22][i]);
      b.sign(["1080p", "720p", "480p"][i], -7.3 + i * 4.7, 5.7, -6.8, 3.5, 0.7);
      b.packetPath(
        [
          [-12, 5.5, -8],
          [-10, 6.8, -9 - i * 0.4],
          [-7.3 + i * 4.7, 6.8, -9 - i * 0.4],
          [-7.3 + i * 4.7, 5.3, -8],
        ],
        [C.blue, C.yellow, C.teal][i],
        8 - i * 2,
        0.07,
      );
    }
  }
}

function transport(b) {
  b.box(0, 0.2, 0, 35, 0.6, 27, "#b4b59b");
  b.box(-10, 3, -3, 11, 6, 13, "#c79670");
  b.box(10, 4, -5, 11, 8, 14, "#a8bec3");
  for (const x of [-10, 10])
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++)
        b.box(
          x - 3 + i * 3,
          1.5 + j * 2,
          -(x < 0 ? -3.55 : -2.1),
          1.8,
          1.3,
          0.1,
          "#527b8b",
          0.4,
        );
  b.sign("STUDIO · UPLINK", -10, 5, 3.6, 9, 1.1);
  b.sign("INGEST", 10, 7.2, 2.13, 8, 1.3);
  for (const x of [-10, 10]) {
    b.box(x, 0.7, 5, 12, 0.3, 2, "#b7aa90");
    b.box(x, 1.7, 3.7, 2.1, 3.1, 0.2, "#27444d");
    b.box(x + 3, 6.2, -3, 2, 1.1, 2, C.metal, 0.3);
    b.cyl(x - 3, 6.5, -3, 0.2, 2, C.metal);
  }
  for (let k = 0; k < 4; k++) {
    b.box(-2 + k * 1.6, 0.7, 4, 1.2, 0.5, 9, "#68797a");
    b.line(
      [
        [-12, 2, 4],
        [-6, 1.5, 6],
        [-2, 1.3, 5 + k],
        [7, 1.5, 6],
        [12, 2, 3],
      ],
      0.08,
      [C.teal, C.blue, C.yellow, C.red][k],
    );
  }
  b.packetPath(
    [
      [-11, 2, 4],
      [-6, 1.4, 6],
      [0, 1.3, 5],
      [6, 1.4, 6],
      [11, 2, 3],
    ],
    C.yellow,
    10,
    0.055,
  );
  b.table(0, -5, 8, 4, 1.5);
  b.box(0, 2.2, -5, 5.5, 1.1, 3, C.ink, 0.4);
  for (let i = 0; i < 9; i++)
    b.box(-2 + i * 0.5, 2.3, -3.45, 0.3, 0.35, 0.04, "#5ab49e");
  b.sign("RTMP  ·  RTMPS  ·  SRT", 0, 4, -4, 12, 0.9);
  b.box(2.8, 2.1, 7, 2.4, 1.4, 1.6, C.teal, 0.5);
  b.sign("RTMPS + TLS", 2.8, 2.4, 7.85, 3.3, 0.7);
  b.cyl(2.8, 3.2, 7, 0.4, 0.9, C.yellow);
  b.sign("SRT · TRUYỀN LẠI", -2, 2.7, 11, 7, 0.7);
  for (let i = 0; i < 4; i++) {
    b.box(-6 + i * 2.5, 1.2, 10, 1.5, 0.9, 1.5, "#7c948b");
    b.sign(String(i + 1), -6 + i * 2.5, 1.6, 10.8, 1, 0.6);
  }
  const retry = b.moving(new T.BoxGeometry(0.9, 0.6, 1.1), C.red, [0, 1.9, 9]);
  b.controls.push((t, shot, u) => {
    const recover = shot.action === "recover";
    const q = recover ? u : shot.action === "loss" ? 1 - u : 0.5;
    retry.position.set(
      -1 + 3 * q,
      1.8 + Math.sin(q * Math.PI) * 1.5,
      10 - 3 * q,
    );
  });
  for (let i = 0; i < 8; i++) b.tree(-18 + i * 5, 16, 0.8);
  b.person(-4, 3, C.teal);
  b.person(11, 4, C.yellow);
  b.target("uplink", -10, 3, 3, 18);
  b.target("receiver", 10, 4, 1, 18);
  b.target("rtmp", -1, 2, 4, 18);
  b.target("tls", 2.8, 2.6, 7, 9);
  b.target("srt", -1, 1.8, 10, 16);
  b.target("retry", 1, 2.5, 9, 13);
  b.target("protocols", 0, 3, -4, 18);
}

function packaging(b) {
  room(b, {
    w: 33,
    d: 25,
    title: "HLS · MEDIA SEGMENTS + PLAYLIST",
    wall: "#d7bf8f",
  });
  b.table(-1, 0, 25, 5, 1.5);
  b.box(-7, 2.7, 0, 5, 2, 4, C.teal, 0.3);
  b.sign("HLS", -7, 3.3, 2.15, 3, 0.85);
  for (let i = 0; i < 16; i++) {
    const roller = new T.CylinderGeometry(0.18, 0.18, 3.8, 12);
    roller.rotateX(Math.PI / 2);
    roller.translate(-10 + i * 1.4, 1.8, 0);
    b.add(roller, "#6e7c7b", 0.4);
  }
  for (let i = 0; i < 6; i++) {
    const x = -2 + i * 2.3;
    b.box(x, 2.15, 0, 1.9, 0.12, 2.6, C.ink);
    b.screen(x, 3.1, 0.5, 1.65, 0.93);
    b.screens.at(-1).timeOffset = i * 2;
    b.sign(`00:${String(i * 2).padStart(2, "0")}`, x, 2.5, 1.7, 1.8, 0.45);
  }
  b.box(-7, 3.4, 2.7, 0.08, 2.7, 4.8, "#d3b570");
  b.sign("THỜI GIAN →", 4, 1.9, 2.65, 9, 0.6);
  b.box(-8, 2, -7, 6, 2, 3, "#9c977d");
  b.sign("M3U8", -8, 4.8, -5.4, 5, 1);
  for (let i = 0; i < 5; i++)
    b.sign(
      `segment_${String(i + 1).padStart(3, "0")}.ts`,
      -8,
      4.05 - i * 0.52,
      -5.38,
      5,
      0.45,
      C.paper,
      C.ink,
    );
  b.screen(9, 4, -6, 6.5, 3.65);
  b.sign("HTTP → PLAYER", 9, 6.6, -5.8, 8, 0.8);
  b.person(-12, 4, C.teal);
  b.packetPath(
    [
      [-7, 3, -5],
      [0, 1.2, -5],
      [8, 1.2, -5],
      [9, 3, -5],
    ],
    C.yellow,
    7,
    0.1,
  );
  for (let j = 0; j < 4; j++)
    b.box(
      8 + j * 0.8,
      1,
      7,
      0.6,
      0.6,
      2.5,
      [C.teal, C.blue, C.yellow, C.green][j],
    );
  b.sign("BUFFER", 9, 2.4, 8.3, 6, 0.8);
  b.target("packager", -5, 2.5, 0, 20);
  b.target("segments", 4, 2.7, 0.6, 20);
  b.target("playlist", -8, 3.6, -5, 12);
  b.target("screen", 9, 4, -6, 12);
  b.target("buffer", 9, 1.5, 7, 12);
  b.target("renditions", 5, 2.5, 2, 18);
}

function distribution(b) {
  b.box(0, 0.2, 0, 40, 0.4, 32, "#9fae82");
  b.box(-10, 3, -7, 9, 6, 8, "#c5a17a");
  b.sign("MÁY CHỦ GỐC", -10, 5, -2.8, 8, 1.15);
  b.rack(-10, -1, C.ink);
  const points = [
    [-7, 1, 11],
    [11, 1, 6],
    [9, 1, -10],
  ];
  for (const [i, [x, , z]] of points.entries()) {
    b.box(x, 1.7, z, 4, 3.4, 3, C.teal, 0.25);
    b.sign(`EDGE ${i + 1}`, x, 3, z + 1.58, 4, 0.75);
    for (let j = 0; j < 6; j++)
      b.box(x - 1.2 + j * 0.46, 1.7, z + 1.6, 0.22, 0.65, 0.08, C.yellow);
    b.packetPath(
      [
        [-10, 2, -1],
        [0, 0.8, 0],
        [x, 1, z + 1.5],
      ],
      C.yellow,
      5,
      0.07,
    );
  }
  for (let i = 0; i < 8; i++) {
    const x = -15 + (i % 4) * 10,
      z = i < 4 ? 17 : -17;
    b.box(x, 2, z, 5, 4, 5, ["#d3b079", "#bbc5b3", "#b98e7c"][i % 3]);
    b.box(x, 4.15, z, 5.5, 0.3, 5.5, C.paper);
    b.screen(x, 2.5, z + 2.58, 2, 1.1);
    b.box(x + 1.5, 1, z + 2.6, 0.8, 1.8, 0.16, C.ink);
    b.box(x - 1.5, 3.1, z + 2.65, 0.7, 0.8, 0.13, "#4d7b88");
    b.box(x, 1.1, z + 3.3, 5.4, 0.15, 0.8, C.paper);
    b.cyl(x + 1.3, 4.7, z, 0.18, 1.1, C.metal);
    b.tree(x + 3.5, z + 2, 0.75);
    const nearest = points[i % 3];
    b.packetPath(
      [
        [nearest[0], 1, nearest[2]],
        [x, 0.8, z + 4],
        [x, 1.8, z + 2],
      ],
      C.blue,
      3,
      0.08,
    );
  }
  // Footpaths, lawns, benches and planting give the distribution district a complete setting.
  for (let i = 0; i < 5; i++) {
    b.box(-15 + i * 7.5, 0.48, 0, 1.5, 0.1, 29, "#c7bb9e");
    b.box(-13 + i * 7.5, 0.8, 11, 2.5, 0.7, 0.6, "#63844b");
    b.box(-13 + i * 7.5, 0.8, -11, 2.5, 0.7, 0.6, "#63844b");
  }
  for (const [x, z] of [
    [-15, 8],
    [3, 12],
    [14, -4],
  ]) {
    b.box(x, 0.8, z, 3, 0.2, 0.8, "#aa784a");
    for (const a of [-1, 1]) b.box(x + a, 0.5, z, 0.12, 0.6, 0.12, C.ink);
    b.cyl(x + 2, 1, z, 0.4, 1.5, "#43656b");
  }
  for (let i = 0; i < 14; i++) b.tree(-20 + i * 3, 22, 0.8);
  b.target("origin", -10, 3, -3, 17);
  b.target("edges", 2, 2, 4, 36);
  b.target("neighborhood", 0, 2, 0, 53);
  b.target("edge", 11, 2.5, 6, 12);
  b.target("homes", 3, 2, 17, 27);
}

function living(b, chapter) {
  room(b, {
    w: 29,
    d: 25,
    title:
      chapter === 10 ? "ĐỘ TRỄ · PHÁT SÓNG / TƯƠNG TÁC" : "PHÒNG NGƯỜI XEM",
    wall: "#c6cbb0",
    floor: "#c2ab82",
  });
  b.box(-7, 1.25, 5, 8, 1.25, 3.5, "#578e85");
  b.box(-7, 2.25, 6.7, 8, 1.5, 0.5, "#46766e");
  for (const x of [-10.7, -3.3]) b.box(x, 1.7, 5, 0.5, 1.6, 3.5, "#42746b");
  const viewer = b.person(-7, 4.5, C.yellow);
  viewer.position.y = 1.25;
  viewer.userData.yaw = Math.PI;
  viewer.userData.legs.forEach((m, i) => {
    m.rotation.x = -Math.PI / 2;
    m.position.set(i ? 0.2 : -0.2, 0.95, 0.4);
  });
  viewer.userData.shoes.forEach((m, i) => {
    m.position.set(i ? 0.2 : -0.2, 0.25, 0.95);
  });
  b.table(-5, 0.4, 6, 3, 1);
  b.cyl(-6, 1.5, 0.6, 0.3, 0.7, C.paper);
  b.box(-4, 1.3, 0.8, 1.1, 0.12, 1.6, C.blue);
  b.table(4, -5, 12, 3, 1);
  b.screen(3.7, 4, -5.7, 9, 5.05);
  b.sign("CÙNG MỘT BUỔI PHÁT", 3.7, 7, -5.6, 10, 0.85);
  b.table(10, 4, 5, 5, 1.6);
  b.screen(10, 3, 3.6, 3.2, 1.8, 0.55);
  b.box(11, 2.1, 5.3, 1.2, 0.15, 2, C.ink, 0.3);
  b.box(-9, 2.5, -8, 5, 4, 1.5, C.paper);
  for (let i = 0; i < 5; i++) {
    b.box(-9, 1 + i * 0.8, -7.1, 5, 0.1, 1.8, "#aa855e");
    for (let j = 0; j < 7; j++)
      b.box(
        -11 + j * 0.57,
        1.35 + i * 0.8,
        -7,
        0.3,
        0.6,
        0.8,
        [C.teal, C.yellow, C.red, C.blue][(i + j) % 4],
      );
  }
  // A physical, labelled cutaway under the television explains the player, rather than icons on empty space.
  for (let i = 0; i < 6; i++) {
    b.box(-0.5 + i * 1.4, 0.9, -1, 1.2, 0.25, 1.4, "#879287");
    const data = b.moving(new T.BoxGeometry(1.05, 0.65, 1.15), C.teal, [
      -0.5 + i * 1.4,
      1.2,
      -1,
    ]);
    b.controls.push((t, shot, u) => {
      const n =
        shot.action === "downgrade"
          ? 2 + u * 3
          : shot.action === "delay"
            ? 5.8
            : 4.5 + Math.sin(t * 0.5) * 0.8;
      data.scale.y = 0.12 + 0.88 * smooth(n - i);
      data.position.y = 1 + data.scale.y * 0.32;
    });
  }
  b.sign("BUFFER", 3, 2.4, -2.1, 6, 0.65);
  b.box(8, 1.3, -1, 2.1, 1.2, 2, C.blue, 0.3);
  b.sign("GIẢI MÃ", 8, 2.3, -0.1, 3, 0.55);
  b.packetPath(
    [
      [-1, 1.5, -1],
      [3, 1.5, -1],
      [8, 1.6, -1],
      [9, 2, -4],
      [4, 3, -5],
    ],
    C.yellow,
    8,
    0.12,
  );
  for (let i = 0; i < 3; i++) {
    b.box(-11 + i * 2.6, 1.3, 1, 2, 1.6, 1, C.ink);
    b.screen(-11 + i * 2.6, 1.35, 1.56, 1.55, 0.87, [1, 0.55, 0.22][i]);
    b.sign(["1080p", "720p", "480p"][i], -11 + i * 2.6, 2.5, 1.6, 2.5, 0.65);
    const lamp = b.moving(new T.SphereGeometry(0.12, 12, 8), C.yellow, [
      -11 + i * 2.6,
      2.1,
      1.6,
    ]);
    b.controls.push((t, shot) => {
      const sel =
        shot.action === "downgrade" ? 2 : shot.action === "upgrade" ? 0 : 1;
      lamp.visible = sel === i;
    });
  }
  b.sign("TỐC ĐỘ TẢI · BUFFER · PHÁT", 1, 3.2, 7, 13, 0.85);
  for (let i = 0; i < 7; i++) {
    const bar = b.moving(
      new T.BoxGeometry(0.55, 1, 0.3),
      i < 4 ? C.teal : C.yellow,
      [-1 + i * 0.8, 2.1, 7.1],
    );
    b.anim.push((t) => {
      bar.scale.y = 0.5 + 0.5 * Math.sin(t * 0.75 + i * 0.5) ** 2;
    });
  }
  b.target("viewer", -6, 2, 4, 16);
  b.target("screen", 3.7, 4, -5.6, 16);
  b.target("meter", 2, 2.3, 7, 17);
  b.target("buffer", 3, 1.4, -0.6, 14);
  b.target("high", -11, 1.8, 1, 7.5);
  b.target("low", -5.8, 1.8, 1, 7.5);
  b.target("selector", -8, 1.7, 1, 14);
  b.target("devices", 8, 3, -1, 23);
  b.target("playlist", -1, 1.4, -1, 9);
  b.target("decoder", 8, 1.8, -1, 10);
  b.target("console", 2, 2.3, 7, 18);
  b.target("campus", 0, 2, 0, 38);
  b.target("high", 3.7, 4, -5.6, 16);
  b.target("low", 3, 2.3, -3.4, 18);
  b.sign("M3U8", -3, 2.7, -2, 2.1, 0.55);
  if (chapter === 10) {
    for (let i = 0; i < 4; i++) {
      const x = -9 + i * 6;
      b.cyl(x, 1.1, 10, 0.8, 0.16, C.ink);
      const clock = new T.Mesh(
        new T.CircleGeometry(0.71, 32),
        new T.MeshStandardMaterial({ color: C.paper }),
      );
      clock.rotation.x = -Math.PI / 2;
      clock.position.set(x, 1.2, 10);
      b.root.add(clock);
      const hand = b.moving(new T.BoxGeometry(0.08, 0.05, 0.7), C.red, [
        x,
        1.25,
        10,
      ]);
      b.anim.push((t) => {
        hand.rotation.y = t * 0.7 - i * 0.7;
      });
      b.sign(
        ["ENCODE", "SEGMENT", "SERVER", "BUFFER"][i],
        x,
        2.1,
        11.1,
        4.6,
        0.7,
      );
    }
    b.sign("WebRTC · TƯƠNG TÁC HAI CHIỀU", 10, 5.2, 3.8, 9, 0.75);
    b.packetPath(
      [
        [10, 2.2, 5],
        [12, 1, 1],
        [9, 1, -4],
        [4, 2, -5],
      ],
      C.teal,
      4,
      0.17,
    );
    b.packetPath(
      [
        [4, 2, -5],
        [8, 1, -3],
        [11, 1, 1],
        [10, 2.2, 5],
      ],
      C.blue,
      4,
      0.17,
    );
    b.target("clocks", 0, 1.3, 10, 27);
    b.target("pipeline", 3, 1.4, -1, 20);
    b.target("neighborhood", 0, 2, 0, 42);
    b.target("call", 10, 3, 3.6, 10);
    b.target("peer", 3, 4, -5.6, 13);
  }
}

function campus(b) {
  const stations = [
    [broadcast, -12, -8, 0.55, "01 · STUDIO"],
    [(bb) => processing(bb, 2), 9, -9, 0.5, "02 · ENCODER"],
    [packaging, -12, 10, 0.5, "03 · HLS"],
    [(bb) => living(bb, 8), 10, 10, 0.5, "04 · PLAYER"],
  ];
  for (const [build, x, z, scale, title] of stations) {
    const g = new T.Group();
    g.position.set(x, 0.4, z);
    g.scale.setScalar(scale);
    b.root.add(g);
    const child = new Builder(g);
    build(child);
    child.finish();
    b.anim.push(...child.anim);
    b.controls.push(...child.controls);
    b.screens.push(...child.screens);
    b.textures.push(...child.textures);
    b.sign(title, x, 5, z - 7, 9, 1);
  }
  b.packetPath(
    [
      [-6, 1, -7],
      [2, 1, -7],
      [7, 1, -4],
      [0, 1, 1],
      [-6, 1, 7],
      [0, 1, 9],
      [7, 1, 9],
    ],
    C.yellow,
    12,
    0.05,
  );
  b.target("campus", 0, 2, 0, 45);
}
function credits(b) {
  campus(b);
  b.target("credits", 0, 2, 0, 37);
}

const aliases = { studio: "studio", camera: "lens", campus: "studio" };
export function createWorld(renderer, scene, camera, width, height) {
  scene.background = new T.Color("#a9c3ce");
  scene.fog = new T.Fog("#b9cbd0", 120, 330);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const pm = new T.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.32;
  const sun = new T.DirectionalLight("#fff0cf", 3.9);
  sun.position.set(-30, 60, 48);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.045;
  Object.assign(sun.shadow.camera, {
    left: -48,
    right: 48,
    top: 48,
    bottom: -48,
    near: 1,
    far: 150,
  });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  scene.add(new T.HemisphereLight("#bbd8ef", "#9b8156", 0.8));
  let b = null,
    root = null,
    current = -1;
  const post = makePost(renderer, scene, camera, width, height, {
    ssaa: 1,
    msaa: 4,
    ao: true,
    aoAmt: 0.4,
    aoRadius: 0.6,
    aoScale: 1.2,
    aoThickness: 0.5,
  });
  post.dof.aper = 1100;
  post.dof.maxCoc = 15;
  post.dof.band.mix = 0.55;
  post.dof.band.amp = 24;
  post.dof.band.w = 0.12;
  post.grade.uniforms.sat.value = 1.27;
  post.grade.uniforms.contrast.value = 0.22;
  post.bloom.strength = 0.09;
  const clear = () => {
    if (!root) return;
    scene.remove(root);
    root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
    b.materials.forEach((m) => m.dispose());
    b.textures.forEach((t) => t.dispose());
  };
  function build(ch) {
    clear();
    root = new T.Group();
    scene.add(root);
    b = new Builder(root);
    neighborhood(b, 613);
    [
      broadcast,
      capture,
      (bb) => processing(bb, 2),
      transport,
      (bb) => processing(bb, 4),
      (bb) => processing(bb, 5),
      packaging,
      distribution,
      (bb) => living(bb, 8),
      (bb) => living(bb, 9),
      (bb) => living(bb, 10),
      campus,
      credits,
    ][ch](b);
    b.finish();
    current = ch;
  }
  function paintScreen(s, t, chapter, action) {
    t += s.timeOffset;
    const q = s.q,
      w = s.c.width,
      h = s.c.height;
    const scale = chapter === 8 && action === "downgrade" ? 0.22 : s.quality;
    const sw = Math.max(24, Math.round(w * scale)),
      sh = Math.max(14, Math.round(h * scale));
    // Entire programme remains visible at every rendition; resolution changes, not spatial cropping.
    q.fillStyle = "#965b43";
    q.fillRect(0, 0, w, h);
    q.fillStyle = "#183e48";
    q.fillRect(0, h * 0.65, w, h * 0.35);
    for (let i = 0; i < 12; i++) {
      q.fillStyle = i % 2 ? "#b66a4e" : "#8b4c40";
      q.fillRect((i * w) / 12, 0, w / 20, h * 0.7);
    }
    const px = w * 0.48 + Math.sin(t * 0.7) * w * 0.06,
      py = h * 0.55;
    q.fillStyle = "#e5b52e";
    q.fillRect(px - 13, py - 24, 26, 41);
    q.fillStyle = "#dbac86";
    q.beginPath();
    q.arc(px, py - 39, 13, 0, Math.PI * 2);
    q.fill();
    q.strokeStyle = "#e3b084";
    q.lineWidth = 7;
    q.beginPath();
    q.moveTo(px + 12, py - 15);
    q.lineTo(px + 30, py - 25 - Math.sin(t * 1.8) * 15);
    q.stroke();
    q.fillStyle = "#e5dbc4";
    q.font = "bold 16px sans-serif";
    q.fillText("LIVE", 16, 25);
    q.fillStyle = "#d75143";
    q.beginPath();
    q.arc(9, 19, 4, 0, 7);
    q.fill();
    if (scale < 1) {
      const tmp = document.createElement("canvas");
      tmp.width = sw;
      tmp.height = sh;
      tmp.getContext("2d").drawImage(s.c, 0, 0, sw, sh);
      q.imageSmoothingEnabled = false;
      q.drawImage(tmp, 0, 0, sw, sh, 0, 0, w, h);
    }
    if (s.role !== "programme") {
      q.fillStyle = "#0e2835";
      q.fillRect(0, 0, w, h);
      q.font = 'bold 17px "Be Vietnam Pro",sans-serif';
      q.fillStyle = "#e8dfc2";
      q.fillText(
        s.role === "samples" ? "AUDIO · 48 kHz" : "TÍN HIỆU ĐẦU VÀO",
        15,
        29,
      );
      q.strokeStyle = "#274756";
      q.lineWidth = 1;
      for (let i = 1; i < 8; i++) {
        q.beginPath();
        q.moveTo(15, 40 + i * 20);
        q.lineTo(w - 15, 40 + i * 20);
        q.stroke();
      }
      if (s.role === "samples") {
        q.strokeStyle = "#58c8bc";
        q.lineWidth = 3;
        q.beginPath();
        for (let i = 0; i < 100; i++) {
          const x = 15 + i * 3.5,
            y = 112 + Math.sin(i * 0.35 - t * 3) * Math.sin(i * 0.08) * 43;
          if (i) q.lineTo(x, y);
          else q.moveTo(x, y);
        }
        q.stroke();
        q.fillStyle = "#ecc147";
        for (let i = 0; i < 25; i++) {
          const y =
            112 + Math.sin(i * 4 * 0.35 - t * 3) * Math.sin(i * 4 * 0.08) * 43;
          q.fillRect(15 + i * 14, y, 4, 4);
        }
      } else {
        const warn = chapter === 4 && action === "warn";
        q.fillStyle = warn ? "#de7653" : "#63d5b4";
        q.fillText(
          warn ? "CẢNH BÁO · BITRATE GIẢM" : "KẾT NỐI ỔN ĐỊNH",
          15,
          56,
        );
        for (let i = 0; i < 22; i++) {
          q.fillStyle = warn && i > 12 ? "#d49b42" : "#3da6a2";
          const bar =
            40 + Math.sin(i * 0.5 - t) * 12 - (warn && i > 12 ? 30 : 0);
          q.fillRect(17 + i * 15, 145 - bar, 10, bar);
        }
        q.fillStyle = "#eee0b5";
        q.fillText(warn ? "2.1 Mb/s" : "6.0 Mb/s", 15, 191);
        q.fillText("AUDIO  ✓", 210, 191);
      }
    }
    if (
      chapter === 10 &&
      ["reply", "receive"].includes(action) &&
      s.role === "programme"
    ) {
      q.fillStyle = "#24475c";
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 2; i++) {
        const x = 96 + i * 192;
        q.fillStyle = i ? "#e5b52e" : "#248f99";
        q.fillRect(x - 42, 103, 84, 100);
        q.fillStyle = "#dfac84";
        q.beginPath();
        q.arc(x, 77, 30, 0, Math.PI * 2);
        q.fill();
        q.fillStyle = "#40342e";
        q.beginPath();
        q.arc(x, 62, 29, Math.PI, Math.PI * 2);
        q.fill();
        q.fillStyle = "#102735";
        q.fillRect(x - 12, 77, 4, 4);
        q.fillRect(x + 8, 77, 4, 4);
        q.strokeStyle = "#aa6e53";
        q.lineWidth = 3;
        q.beginPath();
        q.arc(x, 87, 10, 0, Math.PI);
        q.stroke();
      }
      q.fillStyle = "#f4e7bf";
      q.font = "16px sans-serif";
      q.fillText("WebRTC · hai chiều", 16, 22);
    }
    if (chapter === 8 && action === "downgrade" && s.role === "programme") {
      q.fillStyle = "#17324ab0";
      q.fillRect(0, h - 28, w, 28);
      q.fillStyle = "#fff";
      q.font = "15px sans-serif";
      q.fillText("480p · tiếp tục phát", 12, h - 8);
    }
    s.tex.needsUpdate = true;
  }
  return {
    update(frame, fps, shot) {
      const worldChapter =
        shot.chapter === 11
          ? ({
              button: 0,
              studio: 0,
              camera: 1,
              encoder: 2,
              ingest: 4,
              edge: 7,
              campus: 11,
              viewer: 8,
            }[shot.subject] ?? 0)
          : shot.chapter === 0 && shot.subject === "viewer"
            ? 8
            : shot.chapter === 0 && shot.subject === "campus"
              ? 11
              : shot.chapter === 1 && shot.subject === "uplink"
                ? 3
                : shot.chapter === 10 && shot.subject === "neighborhood"
                  ? 7
                  : shot.chapter === 10 && shot.subject === "campus"
                    ? 11
                    : shot.chapter;
      if (current !== worldChapter) build(worldChapter);
      const t = frame / fps,
        u = smooth((frame - shot.from) / Math.max(1, shot.to - shot.from));
      b.anim.forEach((a) => a(t));
      b.controls.forEach((a) => a(t, shot, u));
      b.screens.forEach((s) =>
        paintScreen(s, Math.floor(t * 8) / 8, shot.chapter, shot.action),
      );
      const target =
        b.targets[shot.subject] ?? b.targets[aliases[shot.subject]];
      if (!target) throw new Error(`Thiếu dàn cảnh ${shot.id}/${shot.subject}`);
      const p = v(target.p);
      const span = target.span;
      const cu = smooth(
          (frame - (shot.cameraFrom ?? shot.from)) /
            Math.max(
              1,
              (shot.cameraTo ?? shot.to) - (shot.cameraFrom ?? shot.from),
            ),
        ),
        move = shot.cameraMove ?? shot.move;
      let az = shot.angle === -1 ? -0.33 : 0.38;
      if (move === "arc") az += (cu - 0.5) * 0.24;
      let distance = span * 1.82;
      if (move === "dolly") distance *= 1.045 - cu * 0.09;
      const pitch =
        ((move === "crane" ? 50 + (cu - 0.5) * 5 : 49) * Math.PI) / 180;
      if (move === "track") p.x += (cu - 0.5) * span * 0.08;
      // Frame the subject above the caption band, and track the actual projected focus after movement.
      const look = p.clone();
      look.y -= span * 0.055;
      camera.position.set(
        p.x + Math.sin(az) * Math.cos(pitch) * distance,
        p.y + Math.sin(pitch) * distance,
        p.z + Math.cos(az) * Math.cos(pitch) * distance,
      );
      camera.lookAt(look);
      camera.updateMatrixWorld();
      const projected = p.clone().project(camera);
      post.dof.focus = p.distanceTo(camera.position);
      post.dof.band.y = projected.y * 0.5 + 0.5;
      post.dof.band.w = span < 12 ? 0.19 : 0.12;
      post.dof.aper = span * 55;
      sun.target.position.copy(p);
      sun.position.copy(p).add(new T.Vector3(-30, 60, 48));
      sun.target.updateMatrixWorld();
      const sh = Math.max(17, span * 1.2);
      Object.assign(sun.shadow.camera, {
        left: -sh,
        right: sh,
        top: sh,
        bottom: -sh,
      });
      sun.shadow.camera.updateProjectionMatrix();
      post.composer.render();
      renderer.getContext().finish();
      if (
        !Number.isFinite(camera.position.x) ||
        Math.abs(projected.x) > 0.8 ||
        Math.abs(projected.y) > 0.8
      )
        throw new Error("Chủ thể ngoài khung");
      return {
        frame,
        shot: shot.id,
        focus: [projected.x, projected.y],
        span,
        drawCalls: renderer.info.render.calls,
      };
    },
    dispose() {
      clear();
      post.composer.dispose();
      post.dof.rt.dispose();
      post.dof.rtC.dispose();
      env.dispose();
      pm.dispose();
      scene.remove(sun, sun.target);
    },
  };
}
