// Low-poly cast, all flat-shaded. "Owner" = the user from yt/me (black curtain-fringe hair falling over the brows,
// fair skin, straight dark brows, narrow eyes, slim face, navy suit, white shirt, black tie). "Mascot" = the
// NoOcher app icon come alive (black rounded cube, white ring on the face, white eyes, blue glow when it helps).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { staticFile } from "remotion";

/** the user's white "nocher" wordmark (me/logo_white_transparent.png), printed on the back of the jacket */
let logoP: Promise<THREE.Texture> | null = null;
let logoTex: THREE.Texture | null = null;
export const ownerLogo = () => (logoP ??= new THREE.TextureLoader().loadAsync(staticFile("nocher/logo_white.png")).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; logoTex = t; return t; }));

const mat = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.75, metalness: 0, ...o });
const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number] = [0, 0, 0]) => {
  const x = new THREE.Mesh(geo, m); x.position.set(...p); x.castShadow = true; x.receiveShadow = true; return x;
};
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

export type OwnerExpr = "calm" | "worried" | "shock" | "angry" | "plead" | "joy" | "sad" | "awe";
export type MascotExpr = "calm" | "deadpan" | "guilty" | "happy";

const SKIN = "#f1d2bd", HAIR = "#1d1b22", SUIT = "#1e2742", SUIT_D = "#141a2e";

/** look options; the defaults are the user (navy suit, curtain fringe, Nocher logo + pin, seated) */
export type OwnerOpts = { standing?: boolean; hoodie?: boolean; shortHair?: boolean; branded?: boolean; skin?: string; hair?: string; cloth?: string; clothDark?: string };

export class Owner {
  root = new THREE.Group();
  head = new THREE.Group();
  eyes: THREE.Mesh[] = [];
  brows: THREE.Mesh[] = [];
  mouth: THREE.Mesh;
  armL = { sh: new THREE.Group(), el: new THREE.Group() };
  armR = { sh: new THREE.Group(), el: new THREE.Group() };
  /** the normal hair pieces, and the botched haircut (hidden until setRuined) */
  hairParts: THREE.Object3D[] = [];
  ruined = new THREE.Group();
  constructor(o: OwnerOpts = {}) {
    const branded = o.branded ?? !o.hoodie;
    const skin = mat(o.skin ?? SKIN, { roughness: 0.6 }), hair = mat(o.hair ?? HAIR, { roughness: 0.32, metalness: 0.15 }), suit = mat(o.cloth ?? SUIT), suitD = mat(o.clothDark ?? SUIT_D);
    // upper body lives in its own group: raised by the leg length when standing
    const r = new THREE.Group(); this.root.add(r);
    const shoe = mat("#0d0d10", { roughness: 0.35 });
    r.add(mesh(box(0.38, 0.36, 0.22), suit, [0, 0.26, 0]));
    r.add(mesh(box(0.4, 0.1, 0.26), suitD, [0, 0.07, 0.02]));
    if (o.standing) {
      r.position.y = 0.46;
      for (const s of [-1, 1]) {
        this.root.add(mesh(box(0.14, 0.46, 0.15), suitD, [s * 0.09, 0.27, 0]));
        this.root.add(mesh(box(0.14, 0.09, 0.22), shoe, [s * 0.09, 0.045, 0.03]));
      }
    } else {
      // seated: legs straight forward on the phone, like the reference
      for (const s of [-1, 1]) {
        r.add(mesh(box(0.14, 0.12, 0.5), suitD, [s * 0.09, 0.06, 0.27]));
        r.add(mesh(box(0.13, 0.15, 0.17), shoe, [s * 0.09, 0.08, 0.57]));
      }
    }
    // shirt V, lapels, tie (flat shapes on the chest)
    const tri = (pts: number[][], m: THREE.Material, z: number) => {
      const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach((p) => sh.lineTo(p[0], p[1]));
      const x = new THREE.Mesh(new THREE.ShapeGeometry(sh), m); x.position.set(0, 0.26, z); return x;
    };
    if (!o.hoodie) {
      r.add(tri([[-0.085, 0.18], [0.085, 0.18], [0, -0.02]], mat("#f4f4f6", { roughness: 0.5 }), 0.111));
      r.add(tri([[-0.1, 0.18], [-0.085, 0.18], [0, -0.02], [-0.03, -0.06]], suitD, 0.112));
      r.add(tri([[0.1, 0.18], [0.085, 0.18], [0, -0.02], [0.03, -0.06]], suitD, 0.112));
      r.add(tri([[-0.022, 0.175], [0.022, 0.175], [0.03, 0.03], [0, -0.01], [-0.03, 0.03]], mat("#08080a", { roughness: 0.4 }), 0.113));
    } else {
      r.add(mesh(box(0.22, 0.09, 0.01), suitD, [0, 0.16, 0.112]));                       // front pocket
      for (const s of [-1, 1]) r.add(mesh(box(0.012, 0.09, 0.008), mat("#e8e8ea"), [s * 0.035, 0.37, 0.114])); // drawstrings
      const hood = mesh(new THREE.TorusGeometry(0.1, 0.035, 5, 10), suitD, [0, 0.45, -0.03]); hood.rotation.x = Math.PI / 2; r.add(hood);
    }
    r.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.08, 6), skin, [0, 0.47, 0]));
    // NoOcher: white wordmark across the jacket back + a two-pill pin (the app icon) on the left chest
    const logoMat = new THREE.MeshStandardMaterial({ color: "#ffffff", map: logoTex, roughness: 0.6, alphaTest: 0.4, visible: !!logoTex && branded, polygonOffset: true, polygonOffsetFactor: -2 });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3 * 1168 / 2368), logoMat); back.position.set(0, 0.3, -0.12); back.rotation.y = Math.PI; r.add(back);
    const pinM = mat("#f4f4f6", { roughness: 0.3, flatShading: false });
    if (branded) for (const [x, y] of [[0.112, 0.335], [0.132, 0.327]] as const) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.016, 4, 8), pinM); p.position.set(x, y, 0.114); r.add(p); }
    // arms
    for (const [arm, s] of [[this.armL, 1], [this.armR, -1]] as const) {
      arm.sh.position.set(s * 0.225, 0.41, 0);
      arm.sh.add(mesh(box(0.1, 0.21, 0.1), suit, [0, -0.1, 0]));
      arm.el.position.set(0, -0.2, 0);
      arm.el.add(mesh(box(0.09, 0.19, 0.09), suit, [0, -0.09, 0]));
      arm.el.add(mesh(new THREE.IcosahedronGeometry(0.052, 0), skin, [0, -0.21, 0]));
      arm.sh.add(arm.el); r.add(arm.sh);
    }
    // head
    const h = this.head; h.position.set(0, 0.5, 0); r.add(h);
    // slim face (photo: narrow jaw, long face)
    const FX = 0.19, FY = 0.225, FZ = 0.18, FC = 0.21;
    // unit sphere tapered below the eyes into a narrow, slightly pointed chin
    const fg = new THREE.IcosahedronGeometry(1, 2), P = fg.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i);
      if (y < 0) { const k = 1 - 0.32 * Math.min(1, -y) ** 1.3; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * (1 - 0.12 * -y)); P.setY(i, y * 1.06); }
    }
    fg.computeVertexNormals();
    const face = mesh(fg, skin, [0, FC, 0]); face.scale.set(FX, FY, FZ); h.add(face);
    /** z of the face surface at (x, y), pulled in for the flat facets, so features sit ON the skin */
    const fz = (x: number, y: number) => FZ * Math.sqrt(Math.max(0.02, 1 - (x / FX) ** 2 - ((y - FC) / FY) ** 2)) * 0.985;
    // hair: one helmet set back from the face (covers top, sides, ears, back and nape; the face shows in front),
    // volume on top, a curtain fringe parted near the middle that falls to the brows (both photos)
    const helm = mesh(new THREE.IcosahedronGeometry(1, 2), hair, [0, 0.255, -0.045]); helm.scale.set(0.212, 0.235, 0.205); h.add(helm);
    const top = mesh(new THREE.IcosahedronGeometry(1, 1), hair, [0, 0.4, -0.03]); top.scale.set(0.21, 0.11, 0.2); h.add(top);
    const nape = mesh(new THREE.IcosahedronGeometry(1, 1), hair, [0, 0.11, -0.1]); nape.scale.set(0.16, 0.1, 0.11); h.add(nape);
    this.hairParts.push(helm, top, nape);
    const slab = (x: number, y: number, rz: number, w: number, len: number, z: number) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(-0.22, 0, rz); h.add(g); this.hairParts.push(g);
      const m = mesh(box(w, len, 0.045), hair, [0, -len / 2, 0]); g.add(m);
      const tip = mesh(new THREE.ConeGeometry(w / 2, 0.05, 4), hair, [0, -len - 0.022, 0]); tip.rotation.set(Math.PI, Math.PI / 4, 0); tip.scale.z = 0.45; g.add(tip);
    };
    if (!o.shortHair) for (const sd of [-1, 1]) {
      slab(sd * 0.045, 0.385, sd * 0.42, 0.1, 0.12, 0.155);   // inner curtain, sweeps out from the part
      slab(sd * 0.115, 0.375, sd * 0.3, 0.1, 0.13, 0.135);
      slab(sd * 0.17, 0.33, sd * 0.12, 0.08, 0.16, 0.085);    // side lock over the temple and the top of the ear
    } else {
      // short spiky crop: a few tufts standing up at the hairline, forehead free
      for (const [x, z, rz] of [[-0.1, 0.12, 0.3], [-0.03, 0.15, 0.1], [0.04, 0.15, -0.1], [0.11, 0.12, -0.3]] as const) {
        const c = mesh(new THREE.ConeGeometry(0.05, 0.11, 4), hair, [x, 0.42, z]); c.rotation.set(0.5, 0, rz); h.add(c); this.hairParts.push(c);
      }
    }
    // botched haircut ("just a light trim"): buzzed stubble helmet, a bald patch on the crown, one blunt
    // half-fringe cut straight across, and a single tall tuft left standing on top
    {
      const R = this.ruined; R.visible = false; h.add(R);
      const stub = mat("#3b3338", { roughness: 0.9 });
      const sh = mesh(new THREE.IcosahedronGeometry(1, 2), stub, [0, 0.25, -0.05]); sh.scale.set(0.2, 0.222, 0.196); R.add(sh);
      const bald = mesh(new THREE.IcosahedronGeometry(1, 1), skin, [-0.07, 0.43, -0.03]); bald.scale.set(0.085, 0.035, 0.08); bald.rotation.z = 0.35; R.add(bald);
      const fr = mesh(box(0.15, 0.05, 0.05), hair, [0.065, 0.37, 0.15]); fr.rotation.set(-0.3, 0, -0.04); R.add(fr);
      const tuft = mesh(new THREE.ConeGeometry(0.045, 0.24, 4), hair, [0.05, 0.55, -0.02]); tuft.rotation.set(-0.15, 0.4, -0.28); R.add(tuft);
      const tuft2 = mesh(new THREE.ConeGeometry(0.03, 0.12, 4), hair, [0.12, 0.47, 0.03]); tuft2.rotation.set(0.1, 0, -0.7); R.add(tuft2);
    }
    for (const sd of [-1, 1]) { const e = mesh(new THREE.IcosahedronGeometry(0.04, 0), skin, [sd * 0.188, 0.17, -0.01]); e.scale.set(0.5, 1, 0.8); h.add(e); }
    // face features, each seated on the skin and turned with the surface
    const ink = mat("#121014", { roughness: 0.4 });
    for (const sd of [-1, 1]) {
      const ex = sd * 0.068, ey = 0.19;
      const e = mesh(box(0.05, 0.026, 0.01), ink, [ex, ey, fz(ex, ey) + 0.003]); e.rotation.set(0, sd * 0.38, sd * 0.06); h.add(e); this.eyes.push(e);
      const bx = sd * 0.072, by = 0.245;
      const b = mesh(box(0.07, 0.014, 0.012), mat("#1a1716"), [bx, by, fz(bx, by) + 0.004]); b.rotation.y = sd * 0.4; h.add(b); this.brows.push(b);
    }
    const nose = mesh(new THREE.ConeGeometry(0.022, 0.055, 4), skin, [0, 0.14, fz(0, 0.14) + 0.012]); nose.rotation.x = Math.PI / 2; h.add(nose);
    this.mouth = mesh(box(0.06, 0.012, 0.01), mat("#b0646a", { roughness: 0.5 }), [0, 0.08, fz(0, 0.08) + 0.002]); h.add(this.mouth);
  }
  /** swap to the botched haircut */
  setRuined(on: boolean) { this.ruined.visible = on; this.hairParts.forEach((x) => (x.visible = !on)); }
  /** pose for one frame. talk = mouth openness 0..1, headYaw rad, blink 0..1, t = seconds (idle motion) */
  pose(expr: OwnerExpr, talk: number, headYaw: number, blink: number, t: number) {
    const B = {
      calm: [0, 0, 0], worried: [0.22, 0.008, 0], shock: [0.05, 0.03, 0], angry: [-0.28, -0.01, 0],
      plead: [0.3, 0.012, 0], joy: [0.05, 0.025, 0], sad: [0.3, 0, 0], awe: [0.15, 0.025, 0],
    }[expr];
    this.brows.forEach((b, i) => { const s = i === 0 ? -1 : 1; b.rotation.z = -s * B[0]; b.position.y = 0.245 + B[1]; });
    const wide = expr === "shock" || expr === "awe" ? 1.6 : 1;
    this.eyes.forEach((e) => { e.scale.y = Math.max(0.12, wide * (1 - blink)); });
    const base = expr === "shock" || expr === "awe" ? 0.25 : expr === "joy" ? 0.3 : 0;
    const open = Math.min(1, base + talk);
    this.mouth.scale.set(expr === "joy" ? 1.25 : 1, 1 + open * 4.6, 1);
    this.head.rotation.set(-0.04 + talk * 0.05 * Math.sin(t * 9), headYaw, 0.03 * Math.sin(t * 1.3));
    // arms: [shoulder x, shoulder z, elbow x] for left (toward the mascot) and right
    const A: Record<OwnerExpr, [number, number, number, number, number, number]> = {
      calm: [-0.55, 0.12, -0.75, -0.55, -0.12, -0.75], worried: [-0.7, 0.1, -1.3, -0.7, -0.1, -1.3],
      shock: [-0.9, 0.55, -0.6, -0.9, -0.55, -0.6], angry: [-0.45, 0.6, -0.9, -0.45, -0.6, -0.9],
      plead: [-1.35, 0.2, -0.25, -0.55, -0.12, -0.75], joy: [-0.55, 0.12, -0.75, -2.9, -0.25, -0.5],
      sad: [-0.4, 0.05, -0.5, -0.4, -0.05, -0.5], awe: [-1.0, -0.15, -1.25, -1.0, 0.15, -1.25],
    };
    const a = A[expr], w = 0.04 * Math.sin(t * 2.1);
    this.armL.sh.rotation.set(a[0] + w, 0, a[1]); this.armL.el.rotation.x = a[2];
    this.armR.sh.rotation.set(a[3] - w, 0, a[4]); this.armR.el.rotation.x = a[5];
    this.root.children[0].rotation.x = 0.02 * Math.sin(t * 1.7);
  }
}

export class Mascot {
  // the white app icon come alive (me/app_icon_light.png): white rounded cube, two black pills as eyes (left pill higher)
  root = new THREE.Group();
  body = new THREE.Group();
  eyes: THREE.Mesh[] = [];
  eyeMat: THREE.MeshStandardMaterial;
  constructor() {
    const black = new THREE.MeshStandardMaterial({ color: "#e3e9f5", emissive: "#f4f6fb", emissiveIntensity: 0.38, roughness: 0.45, metalness: 0.0 });
    this.root.add(this.body);
    this.body.position.y = 0.12;
    this.body.add(mesh(new RoundedBoxGeometry(0.62, 0.62, 0.62, 3, 0.13), black, [0, 0.31, 0]));
    this.eyeMat = new THREE.MeshStandardMaterial({ color: "#111111", roughness: 0.25 });
    for (let k = 0; k < 2; k++) {
      const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.11, 4, 12), this.eyeMat);
      e.scale.z = 0.25; this.body.add(e); this.eyes.push(e);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.root.add(mesh(box(0.09, 0.13, 0.09), black, [sx * 0.17, 0.065, sz * 0.15]));
    for (const s of [-1, 1]) this.body.add(mesh(new RoundedBoxGeometry(0.12, 0.08, 0.09, 1, 0.02), black, [s * 0.36, 0.28, 0.02]));
  }
  pose(expr: MascotExpr, talk: number, blink: number, t: number, glow: number) {
    this.body.scale.set(1 + talk * 0.03, 1 - talk * 0.05 + 0.012 * Math.sin(t * 2.4), 1 + talk * 0.03);
    this.body.rotation.set(0, 0, 0.02 * Math.sin(t * 1.5));
    this.eyes.forEach((e, k) => {
      const s = k === 0 ? -1 : 1;
      let x = s * 0.068, y = k === 0 ? 0.37 : 0.325, rz = 0, sx = 1, sy = 1;
      if (expr === "deadpan") { rz = Math.PI / 2; sy = 0.55; y = 0.345; x = s * 0.1; }
      else if (expr === "guilty") { rz = s * 0.55; sy = 0.8; y -= 0.025; x = s * 0.085; }
      else if (expr === "happy") { rz = -s * 0.35; sy = 0.75; y += 0.02; x = s * 0.08; }
      e.position.set(x, y, 0.312); e.rotation.z = rz;
      e.scale.set(sx, sy * Math.max(0.12, 1 - blink), 0.25);
    });
    void glow;
  }
}
