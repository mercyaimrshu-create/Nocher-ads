// "3 цаг": Nocher ad, our own story in a low-poly 3D two-hander style. One three.js scene (giant phone on a
// salon counter, big Nocher screens and vanity-mirror bulbs behind), posed per frame from the voice timeline.
// Post: lens blur (thin-lens DOF, reused from haircut) -> bloom (emissives) -> neutral tone map. MSAA 4.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { LensBlur } from "../haircut/lensblur";
import { ownerLogo, Owner, Mascot } from "./cast";
import { panels, screenAfter, screenBefore } from "./ui";
import {
  CARD, LINES, MASCOT_POS, MASCOT_YAW, OWNER_POS, OWNER_YAW, REVEAL, TOTAL, blinkAt, camAt, segAt, talkAt,
} from "./shots";

export const NOCHER_FRAMES = TOTAL;
const FPS = 30;

// deterministic pseudo-random
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

class World {
  root = new THREE.Group();
  owner = new Owner();
  mascot = new Mascot();
  screen: THREE.MeshStandardMaterial;
  before: THREE.Texture; after: THREE.Texture;
  screenLight = new THREE.PointLight("#6f7dff", 2.0, 4, 1.5);
  blueLight = new THREE.PointLight("#cfdcff", 0, 2.5, 1.5);
  dust: THREE.Mesh[] = [];
  constructor() {
    const r = this.root;
    r.add(new THREE.HemisphereLight("#6a72b8", "#2a1a24", 1.1));
    const key = new THREE.DirectionalLight("#ffd2b4", 3.0);
    key.position.set(0.6, 3.4, 4.6); key.target.position.set(0, 0.4, 0.8);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    const sc = key.shadow.camera as THREE.OrthographicCamera; sc.left = -3; sc.right = 3; sc.top = 3; sc.bottom = -3; sc.near = 0.5; sc.far = 12;
    r.add(key, key.target);
    const rim = new THREE.DirectionalLight("#8a98ff", 2.2); rim.position.set(2.5, 2.2, -3.5); r.add(rim);
    const warm = new THREE.PointLight("#ff9a55", 4, 6, 1.6); warm.position.set(-2.0, 1.3, 2.0); r.add(warm);
    this.screenLight.position.set(0, 0.35, 0.2); r.add(this.screenLight);
    this.blueLight.position.set(0.74, 0.6, 1.5); r.add(this.blueLight);
    // counter + giant phone
    const counter = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: "#2a1d22", roughness: 0.55 }));
    counter.rotation.x = -Math.PI / 2; counter.position.y = -0.13; counter.receiveShadow = true; r.add(counter);
    const phone = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.13, 5.3, 3, 0.06), new THREE.MeshStandardMaterial({ color: "#0b0b0e", roughness: 0.3, metalness: 0.4 }));
    phone.position.set(0, -0.065, -1.0); phone.receiveShadow = true; r.add(phone);
    this.before = screenBefore(); this.after = screenAfter();
    this.screen = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: this.before, emissiveIntensity: 0.75, roughness: 0.25 });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.99), this.screen);
    scr.rotation.x = -Math.PI / 2; scr.position.set(0, 0.002, -1.0); scr.receiveShadow = true; r.add(scr);
    // big Nocher screens behind
    panels().forEach((t, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 4.0), new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.55 }));
      m.position.set((i - 1) * 2.8, 2.0, -4.6 - Math.abs(i - 1) * 0.3); m.rotation.y = -(i - 1) * 0.22; r.add(m);
      const m2 = m.clone(); m2.position.set((i - 1) * 2.8 + (i - 1 || 1) * 1.3, 2.4, -8.5); m2.scale.setScalar(1.2); r.add(m2);
    });
    // vanity mirror bulbs (salon) on both sides, they turn into bokeh
    const bulb = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffd7a0", emissiveIntensity: 3.2 });
    const bg = new THREE.SphereGeometry(0.07, 10, 8);
    for (const sx of [-1, 1]) {
      const cx = sx * 3.7, cz = -3.0;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.6, 0.05), new THREE.MeshStandardMaterial({ color: "#151826", roughness: 0.15, metalness: 0.6 }));
      frame.position.set(cx, 1.5, cz - 0.06); frame.rotation.y = -sx * 0.5; r.add(frame);
      for (let k = 0; k < 6; k++) for (const side of [-1, 1]) {
        const b = new THREE.Mesh(bg, bulb); const lx = side * 0.92, ly = 0.35 + k * 0.45;
        b.position.set(cx + Math.cos(sx * 0.5) * lx, ly, cz + Math.sin(sx * 0.5) * lx); r.add(b);
      }
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(bg, bulb); const lx = -0.6 + k * 0.4; b.position.set(cx + Math.cos(sx * 0.5) * lx, 2.95, cz + Math.sin(sx * 0.5) * lx); r.add(b); }
    }
    // floating dust
    const dm = new THREE.MeshBasicMaterial({ color: "#ffd9b0" }), dg = new THREE.SphereGeometry(0.006, 6, 4);
    for (let i = 0; i < 70; i++) { const d = new THREE.Mesh(dg, dm); this.dust.push(d); r.add(d); }
    // cast
    this.owner.root.position.copy(OWNER_POS); this.owner.root.rotation.y = OWNER_YAW; r.add(this.owner.root);
    this.mascot.root.position.copy(MASCOT_POS); this.mascot.root.rotation.y = MASCOT_YAW; r.add(this.mascot.root);
  }
  update(f: number) {
    const t = f / FPS, seg = segAt(f), l = seg.line, talk = talkAt(f);
    // owner head: looks at the mascot, turns to camera on "...Юу гэнээ?"
    let yaw = 0.3;
    if (seg.shot === "O_TURN") yaw = interpolate(f - seg.a, [2, 10], [0.3, -0.3], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    if (seg.shot === "O_AWE" || seg.shot === "O_MS" && l.i === 17) yaw = 0.35;
    this.owner.pose(l.oe, talk.who === "O" ? talk.amt : 0, yaw, blinkAt(f, 1), t);
    const glow = interpolate(f, [REVEAL, REVEAL + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    this.mascot.pose(l.ne, talk.who === "N" ? talk.amt : 0, blinkAt(f, 2), t, glow);
    this.blueLight.intensity = glow * 2.4;
    const after = f >= REVEAL;
    this.screen.emissiveMap = after ? this.after : this.before;
    this.screen.emissiveIntensity = after ? 0.62 : 0.75;
    this.screenLight.color.set(after ? "#e8eeff" : "#6f7dff"); this.screenLight.intensity = after ? 2.6 : 1.8;
    this.dust.forEach((d, i) => {
      const x = (rnd(i) - 0.5) * 5, z = (rnd(i + 99) - 0.5) * 5 - 0.5, y = 0.2 + ((rnd(i + 7) * 3 + t * (0.03 + rnd(i + 3) * 0.04)) % 2.8);
      d.position.set(x + 0.1 * Math.sin(t * 0.5 + i), y, z);
    });
  }
}

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.65, luminanceThreshold: 0.9, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.65 });
  const mip = b.mipmapBlurPass; const set = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => set(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene, gl, advance } = useThree();
  const world = useMemo(() => new World(), []);
  const lens = useMemo(() => new LensBlur({ maxCoC: 30, nearScale: 1.2 }), []);
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    const cam = camera as THREE.PerspectiveCamera;
    c.addPass(new RenderPass(scene, cam));
    c.addPass(new EffectPass(cam, lens.pre));
    c.addPass(new EffectPass(cam, lens.main));
    c.addPass(new EffectPass(cam, makeBloom(), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL })));
    const v = new THREE.Vector2(); gl.getSize(v); c.setSize(v.x, v.y);
    return c;
  }, [gl, scene, camera, lens]);
  useEffect(() => {
    gl.autoClear = false; gl.toneMapping = THREE.NoToneMapping;
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.background = new THREE.Color("#0a0c16"); scene.fog = new THREE.Fog("#0a0c16", 9, 22);
    return () => composer.dispose();
  }, [gl, scene, composer]);
  const sz = useMemo(() => new THREE.Vector2(), []);
  useFrame((_, delta) => {
    gl.getSize(sz);
    if (composer.inputBuffer.width !== Math.round(sz.x * gl.getPixelRatio())) composer.setSize(sz.x, sz.y);
    composer.render(delta);
  }, 1);
  const hold = useRef<number | null>(null);
  useLayoutEffect(() => { hold.current = delayRender(`nocher frame ${f}`); return () => { if (hold.current !== null) continueRender(hold.current); hold.current = null; }; }, [f]);
  useEffect(() => { advance(performance.now()); if (hold.current !== null) { continueRender(hold.current); hold.current = null; } }, [f, advance, composer]);

  world.update(f);
  const c = camAt(f), cam = camera as THREE.PerspectiveCamera;
  cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll);
  cam.fov = c.fov; cam.near = 0.05; cam.far = 60; cam.updateProjectionMatrix();
  cam.getWorldDirection(fwd);
  lens.focus = Math.max(0.2, c.focus.clone().sub(cam.position).dot(fwd));
  lens.cInf = c.blur;
  return <primitive object={world.root} dispose={null} />;
};

const useFonts = () => {
  const [ok, setOk] = useState(false);
  const [h] = useState(() => delayRender("nocher fonts"));
  useEffect(() => {
    const ff = new FontFace("MontserratX", `url(${staticFile("nocher/Montserrat.ttf")})`, { weight: "100 900" });
    ff.load().then((x) => { document.fonts.add(x); setOk(true); continueRender(h); }).catch(() => { setOk(true); continueRender(h); });
  }, [h]);
  return ok;
};

const Caption: React.FC = () => {
  const f = useCurrentFrame();
  const k = LINES.findIndex((l, i) => f >= l.a - 2 && f < Math.min(l.b + 10, (LINES[i + 1]?.a ?? 1e9) - 3));
  if (k < 0) return null;
  const l = LINES[k], pop = interpolate(f - (l.a - 2), [0, 4], [0.92, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{
      position: "absolute", left: 70, right: 70, top: 1190, textAlign: "center", transform: `scale(${pop})`,
      fontFamily: "MontserratX, sans-serif", fontWeight: 800, fontSize: 66, lineHeight: 1.18, color: l.who === "N" ? "#dfe8ff" : "#ffffff",
      WebkitTextStroke: "10px #000", paintOrder: "stroke fill", textShadow: "0 4px 0 #000, 0 8px 18px rgba(0,0,0,0.45)",
    }}>{l.cap}</div>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  if (f < CARD[0]) return null;
  const d = f - CARD[0];
  const bg = interpolate(d, [0, 10], [0, 0.86], { extrapolateRight: "clamp" });
  const up = (o: number) => ({ opacity: interpolate(d, [o, o + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), transform: `translateY(${interpolate(d, [o, o + 10], [26, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)` });
  return (
    <AbsoluteFill style={{ background: `rgba(5,5,8,${bg})`, alignItems: "center", justifyContent: "center", fontFamily: "MontserratX, sans-serif", color: "#fff" }}>
      <Img src={staticFile("nocher/logo_white.png")} style={{ width: 640, ...up(3) }} />
      <div style={{ fontSize: 56, fontWeight: 600, marginTop: 30, color: "#e6e6ea", ...up(9) }}>Очергүй захиалга</div>
      <div style={{ fontSize: 44, fontWeight: 500, marginTop: 40, color: "#9aa0b2", ...up(15) }}>nocher.mn</div>
    </AbsoluteFill>
  );
};


/** hold rendering until the jacket logo texture is loaded */
export const useOwnerLogo = () => {
  const [h] = React.useState(() => delayRender("owner logo"));
  const [ok, setOk] = React.useState(false);
  React.useEffect(() => { const done = () => { setOk(true); continueRender(h); }; ownerLogo().then(done, done); }, [h]);
  return ok;
};

export const NocherAd: React.FC = () => {
  const logo = useOwnerLogo();
  const fonts = useFonts();
  return (
    <AbsoluteFill style={{ background: "#0a0c16" }}>
      {fonts && logo && (
        <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 30, near: 0.05, far: 60 }}>
          <Inner />
        </ThreeCanvas>
      )}
      <Caption />
      <EndCard />
      <Audio src={staticFile("nocher/mix.wav")} />
    </AbsoluteFill>
  );
};
