import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as Controls } from 'three-stdlib';
import { COLOURS, PLACES, type PlaceId } from './places';

export interface SceneProps { dark: boolean; compact: boolean; still: boolean; running: boolean; selected: PlaceId | null; onSelect: (id: PlaceId) => void; onLost: () => void }

type V3 = [number, number, number];
type XZ = [number, number];
const ROADS = [-6, -2, 2, 6];
// North is -z. Each landmark takes one block beside its stop.
const AT: Record<PlaceId, XZ> = { dau: [-0.1, -8], market: [-4, 0], hau: [4.1, 4] };
const LEGS: { colour: string; path: XZ[] }[] = [
  { colour: COLOURS.silver, path: [[2, -8], [2, -2]] },
  { colour: COLOURS.purple, path: [[2, -2], [2, 4]] },
  { colour: COLOURS.red, path: [[-10, 2], [-4, 2]] },
];

function Box({ at, size, color, shadow = true }: { at: V3; size: V3; color: string; shadow?: boolean }) {
  return <mesh position={at} castShadow={shadow} receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} /></mesh>;
}

function Tree({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <Box at={[0, 0.2, 0]} size={[0.12, 0.4, 0.12]} color="#78350F" />
      <mesh position={[0, 0.65, 0]} castShadow><icosahedronGeometry args={[0.36, 0]} /><meshStandardMaterial color="#047857" flatShading /></mesh>
    </group>
  );
}

/** A pitched roof: a three-sided prism laid on its side. */
function Gable({ at, width, length, rise, color }: { at: V3; width: number; length: number; rise: number; color: string }) {
  return (
    <group position={at} scale={[width / 1.732, rise / 1.5, 1]}>
      <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[1, 1, length, 3]} /><meshStandardMaterial color={color} flatShading /></mesh>
    </group>
  );
}

function Terminal() {
  return (
    <group>
      <Box at={[0, 0.06, 0]} size={[3, 0.08, 3]} color="#9CA3AF" />
      {[-1.25, 0, 1.25].flatMap((x) => [-1.25, -0.45].map((z) => <Box key={`${x}${z}`} at={[x, 0.55, z]} size={[0.1, 1, 0.1]} color="#4B5563" />))}
      <Box at={[0, 1.12, -0.85]} size={[2.9, 0.14, 1.25]} color="#047857" />
      <Box at={[0, 1.24, -0.85]} size={[2.9, 0.1, 0.5]} color="#FBBF24" />
      {[[-0.95, '#F9FAFB'], [0, '#FBBF24'], [0.95, '#A7F3D0']].map(([x, c]) => (
        <group key={x} position={[x as number, 0, 0.55]}>
          <Box at={[0, 0.48, 0]} size={[0.55, 0.62, 1.5]} color={c as string} />
          <Box at={[0, 0.6, 0]} size={[0.57, 0.2, 1.3]} color="#1F2937" shadow={false} />
          {[-0.5, 0.5].map((z) => <Box key={z} at={[0, 0.17, z]} size={[0.62, 0.22, 0.24]} color="#111827" />)}
        </group>
      ))}
    </group>
  );
}

function Market() {
  return (
    <group>
      <Box at={[0, 0.06, 0]} size={[3, 0.08, 3]} color="#D6D3D1" />
      <Box at={[0, 0.55, -0.55]} size={[2.7, 0.9, 1.6]} color="#FEF3C7" />
      {[-0.9, 0, 0.9].map((x) => <Gable key={x} at={[x, 1, -0.55]} width={0.9} length={1.75} rise={0.6} color="#B45309" />)}
      {[-0.9, 0, 0.9].map((x) => <Box key={x} at={[x, 0.38, 0.27]} size={[0.5, 0.55, 0.06]} color="#78350F" shadow={false} />)}
      {[-1.05, -0.35, 0.35, 1.05].map((x, i) => (
        <group key={x} position={[x, 0, 0.95]}>
          <Box at={[0, 0.28, 0]} size={[0.52, 0.34, 0.46]} color="#92400E" />
          {[-0.12, 0.12].map((dx) => <Box key={dx} at={[dx, 0.52, 0]} size={[0.2, 0.14, 0.3]} color={i % 2 ? '#F97316' : '#22C55E'} shadow={false} />)}
          <mesh position={[0, 0.9, 0.05]} rotation={[0.25, 0, 0]} castShadow><boxGeometry args={[0.62, 0.06, 0.7]} /><meshStandardMaterial color={['#DC2626', '#FBBF24', '#047857', '#2563EB'][i]} /></mesh>
        </group>
      ))}
    </group>
  );
}

function University() {
  return (
    <group>
      <Box at={[0, 0.06, 0]} size={[3.1, 0.08, 3.1]} color="#86EFAC" />
      <Box at={[0, 0.8, -0.75]} size={[2.9, 1.45, 0.95]} color="#FFFBEB" />
      {[0.55, 1.05].map((y) => <Box key={y} at={[0, y, -0.26]} size={[2.7, 0.2, 0.04]} color="#065F46" shadow={false} />)}
      <Box at={[0, 1.58, -0.75]} size={[3, 0.12, 1.05]} color="#991B1B" />
      <Box at={[0, 1.35, -0.6]} size={[0.8, 2.6, 0.8]} color="#FEF3C7" />
      <mesh position={[0, 3.05, -0.6]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.65, 0.8, 4]} /><meshStandardMaterial color="#991B1B" flatShading /></mesh>
      <mesh position={[0, 2.2, -0.18]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.22, 0.22, 0.05, 20]} /><meshStandardMaterial color="#FFFFFF" /></mesh>
      {[-0.55, -0.2, 0.2, 0.55].map((x) => <mesh key={x} position={[x, 0.55, 0.05]} castShadow><cylinderGeometry args={[0.07, 0.07, 0.95, 10]} /><meshStandardMaterial color="#FFFFFF" /></mesh>)}
      <Box at={[0, 1.1, -0.05]} size={[1.45, 0.14, 0.4]} color="#FFFFFF" />
      {[-1.2, -0.7, 0.7, 1.2].map((x) => <Tree key={x} x={x} z={0.7} />)}
      <Box at={[0, 0.11, 0.75]} size={[0.5, 0.03, 1.4]} color="#E7E5E4" shadow={false} />
    </group>
  );
}

function Buildings({ compact }: { compact: boolean }) {
  // Deterministic layout; the landmark blocks are left clear.
  const { blocks, parks } = useMemo(() => {
    const blocks: { x: number; z: number; w: number; h: number; tone: number }[] = [];
    const parks: XZ[] = [];
    const taken = ['0,-8', '-4,0', '4,4'];
    [-8, -4, 0, 4, 8].forEach((x, i) => [-8, -4, 0, 4, 8].forEach((z, j) => {
      if (taken.includes(`${x},${z}`)) return;
      const seed = (i * 7 + j * 13) % 11;
      if (seed === 0 || seed === 5) return void parks.push([x, z]);
      const n = compact || seed % 3 === 0 ? [[0, 0, 1.9]] : [[-0.65, -0.65, 1], [0.65, -0.65, 1], [-0.65, 0.65, 1], [0.65, 0.65, 1]];
      // Buildings south of the center or beside the routes stay low so they do not hide them.
      n.forEach(([dx, dz, w], k) => blocks.push({ x: x + dx, z: z + dz, w, h: (0.45 + ((seed + k * 3) % 5) * 0.22) * (z > 4 || x === 0 || x === 4 ? 0.55 : 1), tone: (seed + k) % 4 }));
    }));
    return { blocks, parks };
  }, [compact]);
  return (
    <>
      {blocks.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <Box at={[0, b.h / 2, 0]} size={[b.w, b.h, b.w]} color={['#F9FAFB', '#D1FAE5', '#FDE68A', '#E5E7EB'][b.tone]} shadow={!compact} />
          <Box at={[0, b.h + 0.04, 0]} size={[b.w * 0.7, 0.08, b.w * 0.7]} color="#94A3B8" shadow={false} />
          {!compact && Array.from({ length: Math.floor(b.h / 0.34) }, (_, f) => <Box key={f} at={[0, 0.24 + f * 0.34, 0]} size={[b.w + 0.02, 0.1, b.w + 0.02]} color="#475569" shadow={false} />)}
        </group>
      ))}
      {parks.map(([x, z]) => (
        <group key={`${x},${z}`}>
          <Box at={[x, 0.03, z]} size={[2.8, 0.06, 2.8]} color="#34D399" />
          {[[-0.7, -0.5], [0.6, 0.6], [0.7, -0.7], [-0.5, 0.7]].map(([a, c]) => <Tree key={`${a},${c}`} x={x + a} z={z + c} s={1.1} />)}
        </group>
      ))}
    </>
  );
}

/** A simple jeepney: long hood, open-sided body, roof in the route color. */
function Jeepney({ colour }: { colour: string }) {
  return (
    <group scale={1.5}>
      <Box at={[0, 0.3, -0.12]} size={[0.48, 0.28, 0.85]} color={colour} />
      <Box at={[0, 0.5, -0.16]} size={[0.46, 0.14, 0.72]} color="#1F2937" />
      <Box at={[0, 0.62, -0.14]} size={[0.54, 0.1, 0.9]} color={colour} />
      <Box at={[0, 0.27, 0.45]} size={[0.38, 0.2, 0.32]} color="#E5E7EB" />
      {[-0.4, 0.4].flatMap((z) => [-0.26, 0.26].map((x) => (
        <mesh key={`${x}${z}`} position={[x, 0.15, z]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.12, 0.12, 0.09, 12]} /><meshStandardMaterial color="#111827" /></mesh>
      )))}
    </group>
  );
}

function Leg({ colour, path, still, phase }: { colour: string; path: XZ[]; still: boolean; phase: number }) {
  const ride = useRef<THREE.Group>(null);
  const [a, b] = [new THREE.Vector3(path[0][0], 0.1, path[0][1]), new THREE.Vector3(path[1][0], 0.1, path[1][1])];
  const heading = Math.atan2(b.x - a.x, b.z - a.z);
  useFrame(({ clock }) => {
    if (still || !ride.current) return;
    // Drive to the far end and back again.
    const t = (clock.elapsedTime * 0.09 + phase) % 2;
    ride.current.position.lerpVectors(a, b, t < 1 ? t : 2 - t);
    ride.current.rotation.y = heading + (t < 1 ? 0 : Math.PI);
  });
  const at = (y: number) => path.map(([x, z]) => [x, y, z] as V3);
  return (
    <>
      <Line points={at(0.08)} color="#1F2937" lineWidth={11} />
      <Line points={at(0.1)} color={colour} lineWidth={7} />
      <group ref={ride} position={a.clone().lerp(b, 0.5)} rotation={[0, heading, 0]}><Jeepney colour={colour} /></group>
    </>
  );
}

/** Text drawn to a texture, so labels live inside the WebGL scene. */
function Label({ text, y, size = 0.95, onClick }: { text: string; y: number; size?: number; onClick?: (e: ThreeEvent<MouseEvent>) => void }) {
  const { map, ratio } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const font = '700 40px Inter, system-ui, sans-serif';
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width) + 56;
    canvas.height = 76;
    ctx.fillStyle = '#064E3B';
    ctx.beginPath();
    ctx.roundRect(0, 0, canvas.width, 76, 38);
    ctx.fill();
    Object.assign(ctx, { font, fillStyle: '#FFFFFF', textAlign: 'center', textBaseline: 'middle' });
    ctx.fillText(text, canvas.width / 2, 40);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, ratio: canvas.width / canvas.height };
  }, [text]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <sprite position={[0, y, 0]} scale={[size * ratio, size, 1]} renderOrder={10} onClick={onClick}>
      <spriteMaterial map={map} depthTest={false} toneMapped={false} />
    </sprite>
  );
}

function Landmark({ id, label, picked, onSelect }: { id: PlaceId; label: string; picked: boolean; onSelect: (id: PlaceId) => void }) {
  const [hover, setHover] = useState(false);
  const [x, z] = AT[id];
  const pick = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onSelect(id); };
  const Model = { dau: Terminal, market: Market, hau: University }[id];
  return (
    <group position={[x, 0, z]} onClick={pick} scale={hover || picked ? 1.08 : 1}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}>
      {picked && <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.85, 2.15, 48]} /><meshBasicMaterial color="#FBBF24" /></mesh>}
      <Model />
      <Label text={label} y={id === 'hau' ? 4.1 : 2.7} onClick={pick} />
    </group>
  );
}

/** Turns the view toward the chosen place. */
function Focus({ selected, controls, still }: { selected: PlaceId | null; controls: React.RefObject<Controls | null>; still: boolean }) {
  const moving = useRef(false);
  const goal = useRef(new THREE.Vector3());
  useEffect(() => {
    if (!selected) return;
    goal.current.set(AT[selected][0], 0, AT[selected][1]);
    moving.current = true;
  }, [selected]);
  useFrame(({ invalidate }) => {
    const c = controls.current;
    if (!c || !moving.current) return;
    const step = goal.current.clone().sub(c.target).multiplyScalar(still ? 1 : 0.08);
    c.target.add(step);
    c.object.position.add(step);
    c.update();
    if (c.target.distanceTo(goal.current) < 0.05) moving.current = false;
    else invalidate();
  });
  return null;
}

export default function CityScene3D({ dark, compact, still, running, selected, onSelect, onLost }: SceneProps) {
  const controls = useRef<Controls>(null);
  const [wheelZoom, setWheelZoom] = useState(false); // off until clicked, so the page still scrolls
  const [spin, setSpin] = useState(true); // a slow turn until the visitor takes over
  const zoom = (factor: number) => {
    const c = controls.current;
    if (!c) return;
    const away = c.object.position.clone().sub(c.target);
    away.setLength(THREE.MathUtils.clamp(away.length() * factor, 12, 55));
    c.object.position.copy(c.target).add(away);
    c.update();
    setSpin(false);
  };
  return (
    <div className="relative h-full w-full" onPointerDown={() => { setWheelZoom(true); setSpin(false); }} onPointerLeave={() => setWheelZoom(false)}>
      <Canvas shadows={!compact} dpr={[1, compact ? 1.25 : 1.75]} camera={{ position: compact ? [10, 25, 23] : [9, 20, 18], fov: 36 }}
        frameloop={!running ? 'never' : still ? 'demand' : 'always'}
        onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', onLost, { once: true })}
        style={{ touchAction: compact ? 'pan-y' : 'none' }} aria-label="3D model with Dau Terminal, Pampang Market and Holy Angel University">
        <hemisphereLight args={['#FFFFFF', '#6B7280', dark ? 0.8 : 1.4]} />
        <directionalLight position={[10, 18, 7]} intensity={dark ? 1.3 : 1.7} castShadow={!compact} shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-bias={-0.0005} />
        <Box at={[0, -0.45, 0]} size={[20.6, 0.9, 20.6]} color={dark ? '#14532D' : '#A7F3D0'} />
        {ROADS.map((r) => (
          <group key={r}>
            <Box at={[r, 0.02, 0]} size={[r === 2 ? 1.5 : 1, 0.05, 20.6]} color={dark ? '#4B5563' : '#9CA3AF'} shadow={false} />
            <Box at={[0, 0.021, r]} size={[20.6, 0.05, 1]} color={dark ? '#4B5563' : '#9CA3AF'} shadow={false} />
          </group>
        ))}
        <Buildings compact={compact} />
        {LEGS.map((l, i) => <Leg key={l.colour} {...l} still={still} phase={i * 0.6} />)}
        <group position={[2, 0, -2]}>
          <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.45, 0.45, 0.14, 24]} /><meshStandardMaterial color="#FBBF24" /></mesh>
          <group position={[2.6, 0, 0]}><Label text="Transfer: McArthur Highway" y={0.8} size={0.55} /></group>
        </group>
        {PLACES.map((p) => <Landmark key={p.id} id={p.id} label={p.label} picked={selected === p.id} onSelect={onSelect} />)}
        <OrbitControls ref={controls} enabled={!compact} enableDamping enableZoom={wheelZoom} autoRotate={spin && !still} autoRotateSpeed={0.35}
          minDistance={12} maxDistance={55} maxPolarAngle={Math.PI / 2.5} />
        <Focus selected={selected} controls={controls} still={still} />
      </Canvas>
      <div className="absolute bottom-3 right-3 flex gap-1">
        {!compact && <>
          <button type="button" className="btn-ghost !px-4" aria-label="Zoom in" onClick={() => zoom(1 / 1.25)}>+</button>
          <button type="button" className="btn-ghost !px-4" aria-label="Zoom out" onClick={() => zoom(1.25)}>−</button>
          <button type="button" className="btn-ghost" onClick={() => { controls.current?.reset(); setSpin(false); }}>Reset view</button>
        </>}
      </div>
    </div>
  );
}
