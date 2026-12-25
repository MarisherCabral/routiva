import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Line2, OrbitControls as Controls } from 'three-stdlib';

export interface SceneProps { dark: boolean; compact: boolean; still: boolean; running: boolean; onSelect: (text: string) => void; onLost: () => void }

const ROADS = [-6, -2, 2, 6];
const ROUTE: [number, number][] = [[-6, 2], [-2, 2], [-2, -2], [2, -2], [2, -6], [6, -6]];
export const POIS = [
  { at: [-6, 2], name: 'Sample terminal', text: 'Sample terminal: where this demo trip begins.' },
  { at: [2, -2], name: 'Sample market', text: 'Sample market: a landmark along the demo route.' },
  { at: [6, -6], name: 'Sample university', text: 'Sample university: the demo destination.' },
] as const;

function Buildings({ compact }: { compact: boolean }) {
  // Deterministic layout: one or four buildings per block, some blocks left as parks.
  const { blocks, parks } = useMemo(() => {
    const blocks: { x: number; z: number; w: number; h: number; tone: number }[] = [];
    const parks: [number, number][] = [];
    [-8, -4, 0, 4, 8].forEach((x, i) => [-8, -4, 0, 4, 8].forEach((z, j) => {
      const seed = (i * 7 + j * 13) % 11;
      if (seed === 0 || seed === 5) return void parks.push([x, z]);
      const n = compact || seed % 3 === 0 ? [[0, 0, 1.8]] : [[-0.6, -0.6, 0.9], [0.6, -0.6, 0.9], [-0.6, 0.6, 0.9], [0.6, 0.6, 0.9]];
      n.forEach(([dx, dz, w], k) => blocks.push({ x: x + dx, z: z + dz, w, h: 0.3 + ((seed + k * 3) % 5) * 0.18, tone: (seed + k) % 3 }));
    }));
    return { blocks, parks };
  }, [compact]);
  return (
    <>
      {blocks.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2, b.z]} castShadow={!compact} receiveShadow>
          <boxGeometry args={[b.w, b.h, b.w]} />
          <meshStandardMaterial color={['#FFFFFF', '#A7F3D0', '#FEF3C7'][b.tone]} />
        </mesh>
      ))}
      {parks.map(([x, z]) => (
        <group key={`${x},${z}`} position={[x, 0, z]}>
          <mesh position={[0, 0.03, 0]} receiveShadow><boxGeometry args={[2.4, 0.06, 2.4]} /><meshStandardMaterial color="#059669" /></mesh>
          {[[-0.6, -0.4], [0.5, 0.5], [0.6, -0.6]].map(([a, c]) => (
            <mesh key={a + c} position={[a, 0.5, c]} castShadow={!compact}><coneGeometry args={[0.3, 0.8, 7]} /><meshStandardMaterial color="#065F46" /></mesh>
          ))}
        </group>
      ))}
    </>
  );
}

function Route({ still }: { still: boolean }) {
  const line = useRef<Line2>(null);
  const vehicles = useRef<THREE.Group>(null);
  const curve = useMemo(() => {
    const path = new THREE.CurvePath<THREE.Vector3>();
    const p = ROUTE.map(([x, z]) => new THREE.Vector3(x, 0.2, z));
    p.slice(1).forEach((v, i) => path.add(new THREE.LineCurve3(p[i], v)));
    return path;
  }, []);
  useFrame(({ clock }, delta) => {
    if (still) return;
    if (line.current) line.current.material.dashOffset -= delta * 1.2;
    vehicles.current?.children.forEach((v, i) => {
      const t = (clock.elapsedTime * 0.05 + i / 2) % 1;
      v.position.copy(curve.getPointAt(t));
      v.lookAt(v.position.clone().add(curve.getTangentAt(t)));
    });
  });
  const points = ROUTE.map(([x, z]) => [x, 0.14, z] as [number, number, number]);
  return (
    <>
      <Line points={points} color="#047857" lineWidth={9} />
      <Line ref={line} points={points.map(([x, , z]) => [x, 0.17, z])} color="#A7F3D0" lineWidth={3} dashed dashSize={0.45} gapSize={0.35} />
      <group ref={vehicles}>
        {[0, 1].map((i) => (
          <group key={i} position={[ROUTE[i * 3][0], 0.2, ROUTE[i * 3][1]]}>
            <mesh position={[0, 0.25, 0]} castShadow><boxGeometry args={[0.45, 0.4, 0.9]} /><meshStandardMaterial color="#F59E0B" /></mesh>
            <mesh position={[0, 0.5, -0.05]}><boxGeometry args={[0.47, 0.1, 0.75]} /><meshStandardMaterial color="#064E3B" /></mesh>
          </group>
        ))}
      </group>
    </>
  );
}

/** Text drawn to a texture, so labels live inside the WebGL scene. */
function Label({ text }: { text: string }) {
  const { map, ratio } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const font = '600 40px Inter, system-ui, sans-serif';
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width) + 48;
    canvas.height = 72;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(0, 0, canvas.width, 72, 36);
    ctx.fill();
    Object.assign(ctx, { font, fillStyle: '#1F2937', textAlign: 'center', textBaseline: 'middle' });
    ctx.fillText(text, canvas.width / 2, 38);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, ratio: canvas.width / canvas.height };
  }, [text]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <sprite position={[0, 3.2, 0]} scale={[0.85 * ratio, 0.85, 1]} renderOrder={10}>
      <spriteMaterial map={map} depthTest={false} toneMapped={false} />
    </sprite>
  );
}

function Pin({ x, z, name, text, gold, onSelect }: { x: number; z: number; name: string; text: string; gold: boolean; onSelect: (t: string) => void }) {
  const [hover, setHover] = useState(false);
  return (
    <group position={[x, 0, z]} scale={hover ? 1.2 : 1} onClick={(e) => { e.stopPropagation(); onSelect(text); }}
      onPointerOver={() => { setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}>
      <mesh position={[0, 1.3, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.38, 1, 16]} /><meshStandardMaterial color={gold ? '#FBBF24' : '#047857'} /></mesh>
      <mesh position={[0, 2, 0]}><sphereGeometry args={[0.45, 20, 20]} /><meshStandardMaterial color={gold ? '#FBBF24' : '#047857'} /></mesh>
      <Label text={name} />
    </group>
  );
}

export default function CityScene3D({ dark, compact, still, running, onSelect, onLost }: SceneProps) {
  const controls = useRef<Controls>(null);
  const [wheelZoom, setWheelZoom] = useState(false); // off until clicked, so the page still scrolls
  const zoom = (factor: number) => {
    const c = controls.current;
    if (!c) return;
    const cam = c.object as THREE.OrthographicCamera;
    cam.zoom = THREE.MathUtils.clamp(cam.zoom * factor, 12, 80);
    cam.updateProjectionMatrix();
    c.update();
  };
  return (
    <div className="relative h-full w-full" onPointerDown={() => setWheelZoom(true)} onPointerLeave={() => setWheelZoom(false)}>
      <Canvas orthographic shadows={!compact} dpr={[1, compact ? 1.25 : 1.75]} camera={{ position: [16, 26, 16], zoom: compact ? 17 : 24.5, near: -50, far: 200 }}
        frameloop={!running ? 'never' : still ? 'demand' : 'always'}
        onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', onLost, { once: true })}
        style={{ touchAction: compact ? 'pan-y' : 'none' }} aria-label="Interactive 3D view of a sample city with a highlighted route">
        <ambientLight intensity={dark ? 0.9 : 1.6} />
        <directionalLight position={[8, 16, 4]} intensity={dark ? 1.2 : 1.6} castShadow={!compact}
          shadow-mapSize={[1024, 1024]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
        <mesh position={[0, -0.3, 0]} receiveShadow><boxGeometry args={[20, 0.6, 20]} /><meshStandardMaterial color={dark ? '#1F2937' : '#ECFDF5'} /></mesh>
        {ROADS.map((r) => (
          <group key={r}>
            <mesh position={[r, 0.02, 0]} receiveShadow><boxGeometry args={[1.1, 0.04, 20]} /><meshStandardMaterial color={dark ? '#4B5563' : '#D1D5DB'} /></mesh>
            <mesh position={[0, 0.021, r]} receiveShadow><boxGeometry args={[20, 0.04, 1.1]} /><meshStandardMaterial color={dark ? '#4B5563' : '#D1D5DB'} /></mesh>
          </group>
        ))}
        <Buildings compact={compact} />
        <Route still={still} />
        {POIS.map((p, i) => <Pin key={p.name} x={p.at[0]} z={p.at[1]} name={p.name} text={p.text} gold={i === 2} onSelect={onSelect} />)}
        <OrbitControls ref={controls} enabled={!compact} enableDamping enableZoom={wheelZoom} minZoom={12} maxZoom={80} maxPolarAngle={Math.PI / 2.4} />
      </Canvas>
      <div className="absolute bottom-3 right-3 flex gap-1">
        {!compact && <>
          <button type="button" className="btn-ghost !px-4" aria-label="Zoom in" onClick={() => zoom(1.2)}>+</button>
          <button type="button" className="btn-ghost !px-4" aria-label="Zoom out" onClick={() => zoom(1 / 1.2)}>−</button>
          <button type="button" className="btn-ghost" onClick={() => controls.current?.reset()}>Reset view</button>
        </>}
      </div>
    </div>
  );
}
