// Character turnaround: frames 0-3 = the user seated (front, side, back, 3/4); 4-7 = the user standing; 8-11 = the friend standing.
import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ownerLogo, Owner } from "./cast";

const YAW = [0, Math.PI / 2, Math.PI, Math.PI / 5];

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene, gl, advance } = useThree();
  const root = useMemo(() => {
    const g = new THREE.Group();
    g.add(new THREE.HemisphereLight("#cfd6ff", "#3a2e36", 1.4));
    const key = new THREE.DirectionalLight("#ffd2a8", 2.6); key.position.set(1.5, 2.5, 3); g.add(key);
    const fill = new THREE.DirectionalLight("#9fb0ff", 1.0); fill.position.set(-2.5, 1.5, 1.5); g.add(fill);
    const rim = new THREE.DirectionalLight("#ffffff", 1.6); rim.position.set(0, 2.5, -3); g.add(rim);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(0.9, 48), new THREE.MeshStandardMaterial({ color: "#23263a", roughness: 0.8 }));
    floor.rotation.x = -Math.PI / 2; g.add(floor);
    return g;
  }, []);
  const cast = useMemo(() => {
    const list = [new Owner(), new Owner({ standing: true }), new Owner({ standing: true, hoodie: true, shortHair: true, skin: "#e3b896", hair: "#2a201b", cloth: "#5d6577", clothDark: "#3f4555" })];
    list.forEach((o) => root.add(o.root)); return list;
  }, [root]);
  const owner = cast[Math.min(2, Math.floor(f / 4))];
  cast.forEach((o) => { o.root.visible = o === owner; });
  useEffect(() => { scene.background = new THREE.Color("#14161f"); }, [scene]);
  const hold = useRef<number | null>(null);
  useLayoutEffect(() => { hold.current = delayRender(`turn ${f}`); return () => { if (hold.current !== null) continueRender(hold.current); hold.current = null; }; }, [f]);
  useEffect(() => { advance(performance.now()); if (hold.current !== null) { continueRender(hold.current); hold.current = null; } }, [f, advance]);
  owner.pose("calm", 0, 0, 0, 0);
  owner.root.rotation.y = YAW[f % 4];
  const cam = camera as THREE.PerspectiveCamera;
  const st = f >= 4; cam.position.set(0, st ? 0.75 : 0.55, st ? 3.6 : 3.2); cam.lookAt(0, st ? 0.62 : 0.45, 0); cam.fov = 26; cam.updateProjectionMatrix();
  void gl;
  return <primitive object={root} dispose={null} />;
};


/** hold rendering until the jacket logo texture is loaded */
export const useOwnerLogo = () => {
  const [h] = React.useState(() => delayRender("owner logo"));
  const [ok, setOk] = React.useState(false);
  React.useEffect(() => { const done = () => { setOk(true); continueRender(h); }; ownerLogo().then(done, done); }, [h]);
  return ok;
};

export const OwnerTurnaround: React.FC = () => { const ok = useOwnerLogo(); return (
  <AbsoluteFill style={{ background: "#14161f" }}>
    {ok && <ThreeCanvas width={1080} height={1350} gl={{ antialias: true }} camera={{ fov: 26 }}>
      <Inner />
    </ThreeCanvas>}
  </AbsoluteFill>
); };
