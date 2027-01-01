'use client';

import { fileOf, rankOf, squareAt, squareShade, type Color, type PromotionType, type Square } from '@roque/chess-core';
import { premoveTargets, reconcile, type BoardProps, type Sprite } from '@roque/ui/board';
import { PieceGlyph } from '@roque/ui/pieces';
import { THEMES, type BoardTheme, type Split, type ThemeId } from '@roque/ui/themes';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NeutralToneMapping, CanvasTexture, MathUtils, MeshPhysicalMaterial, Object3D, Plane, PMREMGenerator, Raycaster, SRGBColorSpace, Vector2, Vector3, type Group, type InstancedMesh, type Material, type PerspectiveCamera } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { IconButton } from '@/components/ui/Button';
import { useT } from '@/i18n';
import { pieceSolid } from './geometry';

type Quality = 'low' | 'medium' | 'high';
interface Props extends Omit<BoardProps, 'theme' | 'look' | 'coordinates' | 'animation' | 'autoPromote' | 'badge'> { theme: ThemeId; quality: Quality; animation: number }

const DETAIL: Record<Quality, { dpr: number; bevel: number; shadow: number }> = { low: { dpr: 1, bevel: 1, shadow: 0 }, medium: { dpr: 1.5, bevel: 3, shadow: 1024 }, high: { dpr: 2, bevel: 5, shadow: 2048 } };
const x = (sq: Square) => fileOf(sq) - 3.5;
const z = (sq: Square) => 3.5 - rankOf(sq);
const TOP = new Plane(new Vector3(0, 1, 0), 0);
const AIM = new Vector3(0, 0.1, 0);
const HOME = { distance: 18.9, polar: 0.84 };

function Environment() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const generator = new PMREMGenerator(gl);
    const target = generator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.42;
    invalidate();
    return () => { scene.environment = null; target.dispose(); generator.dispose(); };
  }, [gl, scene, invalidate]);
  return null;
}

/** Orbit with damping, rendered on demand. Turning the board glides the camera round. */
function Controls({ orientation, api, still }: { orientation: Color; api: React.RefObject<OrbitControls | null>; still: boolean }) {
  const { camera, gl, invalidate, size } = useThree();
  const goal = useRef<number | null>(null);
  const place = useCallback((azimuth: number) => {
    const fit = size.width < 520 ? 1.03 : 1;
    camera.position.setFromSphericalCoords(HOME.distance * fit, HOME.polar, azimuth);
    camera.position.add(AIM);
    camera.lookAt(AIM);
    invalidate();
  }, [camera, invalidate, size.width]);
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    Object.assign(controls, { enablePan: false, enableDamping: !still, dampingFactor: 0.12, minDistance: 11, maxDistance: 26, minPolarAngle: 0.05, maxPolarAngle: 1.35, rotateSpeed: 0.7 });
    controls.target.copy(AIM);
    const wake = () => { invalidate(); };
    const taken = () => { goal.current = null; };
    controls.addEventListener('change', wake);
    controls.addEventListener('start', taken);
    api.current = controls;
    return () => { controls.dispose(); api.current = null; };
  }, [camera, gl, invalidate, api, still]);
  const first = useRef(true);
  useEffect(() => {
    const azimuth = orientation === 'w' ? 0 : Math.PI;
    if (first.current || still) { first.current = false; place(azimuth); return; }
    goal.current = azimuth;
    invalidate();
  }, [orientation, place, invalidate, still]);
  useFrame((_, delta) => {
    const controls = api.current;
    if (!controls) return;
    if (goal.current !== null) {
      const current = controls.getAzimuthalAngle();
      let diff = goal.current - current;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      if (Math.abs(diff) < 0.004) goal.current = null;
      else {
        camera.position.applyAxisAngle(new Vector3(0, 1, 0), diff * Math.min(1, delta * 7));
        invalidate();
      }
    }
    controls.update();
  });
  return null;
}

function Squares({ theme, shadows }: { theme: BoardTheme; shadows: boolean }) {
  const light = useRef<InstancedMesh>(null);
  const dark = useRef<InstancedMesh>(null);
  const { invalidate } = useThree();
  useEffect(() => {
    const o = new Object3D();
    const counts = [0, 0];
    for (let sq = 0; sq < 64; sq++) {
      const shade = squareShade(sq) ? 1 : 0;
      o.position.set(x(sq), -0.06, z(sq));
      o.updateMatrix();
      (shade ? light : dark).current!.setMatrixAt(counts[shade]!++, o.matrix);
    }
    light.current!.instanceMatrix.needsUpdate = dark.current!.instanceMatrix.needsUpdate = true;
    invalidate();
  }, [invalidate]);
  const { roughness, metalness } = theme.material;
  return (
    <>
      <instancedMesh ref={light} args={[undefined, undefined, 32]} receiveShadow={shadows} frustumCulled={false}><boxGeometry args={[0.994, 0.12, 0.994]} /><meshStandardMaterial color={theme.light} roughness={roughness} metalness={metalness} /></instancedMesh>
      <instancedMesh ref={dark} args={[undefined, undefined, 32]} receiveShadow={shadows} frustumCulled={false}><boxGeometry args={[0.994, 0.12, 0.994]} /><meshStandardMaterial color={theme.dark} roughness={roughness} metalness={metalness} /></instancedMesh>
      <mesh position={[0, -0.2, 0]} receiveShadow={shadows}><boxGeometry args={[9, 0.3, 9]} /><meshStandardMaterial color={theme.material.frame} roughness={0.5} metalness={metalness} /></mesh>
    </>
  );
}

function Coordinates({ orientation }: { orientation: Color }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1152;
    const ctx = canvas.getContext('2d')!;
    const unit = 128;
    ctx.fillStyle = 'rgba(244,244,245,.62)';
    ctx.font = `500 30px ${getComputedStyle(document.body).getPropertyValue('--font-geist-mono') || 'monospace'}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (orientation === 'b') { ctx.translate(1152, 1152); ctx.rotate(Math.PI); }
    const files = orientation === 'w' ? 'abcdefgh' : 'hgfedcba';
    for (let i = 0; i < 8; i++) {
      ctx.fillText(files[i]!, 64 + unit * (i + 0.5), 1152 - 30);
      ctx.fillText(String(orientation === 'w' ? 8 - i : i + 1), 30, 64 + unit * (i + 0.5));
    }
    const made = new CanvasTexture(canvas);
    made.colorSpace = SRGBColorSpace;
    made.anisotropy = 8;
    return made;
  }, [orientation]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh rotation-x={-Math.PI / 2} position-y={-0.045}><planeGeometry args={[9, 9]} /><meshBasicMaterial map={texture} transparent toneMapped={false} /></mesh>;
}

function parseTint(css: string): { color: string; opacity: number } {
  const m = /rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/.exec(css);
  return m ? { color: `rgb(${m[1]}, ${m[2]}, ${m[3]})`, opacity: Number(m[4]) } : { color: css, opacity: 1 };
}
function Tint({ squares, css, y }: { squares: Square[]; css: string; y: number }) {
  const { color, opacity } = parseTint(css);
  return squares.map((sq) => <mesh key={sq} rotation-x={-Math.PI / 2} position={[x(sq), y, z(sq)]}><planeGeometry args={[0.994, 0.994]} /><meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false} /></mesh>);
}

function usePieceMaterials(theme: BoardTheme, quality: Quality) {
  const materials = useMemo(() => {
    const make = (color: string) => new MeshPhysicalMaterial({ color, roughness: theme.material.pieceRoughness, metalness: theme.material.pieceMetalness, clearcoat: quality === 'low' ? 0 : theme.material.clearcoat, clearcoatRoughness: 0.25 });
    const side = (split: Split) => ({ body: make(split.body), foot: make(split.foot) });
    return { w: side(theme.split.white), b: side(theme.split.black) };
  }, [theme, quality]);
  useEffect(() => () => { for (const side of Object.values(materials)) for (const m of Object.values(side)) (m as Material).dispose(); }, [materials]);
  return materials;
}

interface Drag { key: number; from: Square; at: Vector3 }

function Piece({ sprite, materials, detail, shadows, animation, drag, lifted }: { sprite: Sprite; materials: ReturnType<typeof usePieceMaterials>; detail: number; shadows: boolean; animation: number; drag: React.RefObject<Drag | null>; lifted: boolean }) {
  const group = useRef<Group>(null);
  const { invalidate, camera } = useThree();
  const solidOf = pieceSolid(sprite.piece.type, detail);
  const travel = useRef<{ x: number; z: number; at: number; hop: number } | null>(null);
  const settled = useRef<Square | null>(null);
  useEffect(() => {
    const g = group.current!;
    if (settled.current === null || animation === 0) g.position.set(x(sprite.square), 0, z(sprite.square));
    else if (settled.current !== sprite.square) travel.current = { x: g.position.x, z: g.position.z, at: performance.now(), hop: sprite.piece.type === 'n' ? 0.7 : 0.16 };
    settled.current = sprite.square;
    invalidate();
  }, [sprite.square, sprite.piece.type, animation, invalidate]);
  useEffect(() => invalidate(), [lifted, invalidate]);
  useFrame(() => {
    const g = group.current!;
    // Silhouettes stay facing the viewer, whatever the angle.
    g.rotation.y = Math.atan2(camera.position.x, camera.position.z);
    if (drag.current?.key === sprite.key) { g.position.lerp(drag.current.at, 0.6); invalidate(); return; }
    const t = travel.current;
    if (t) {
      const k = Math.min(1, (performance.now() - t.at) / (animation * 2));
      const e = 1 - (1 - k) ** 3;
      g.position.set(MathUtils.lerp(t.x, x(sprite.square), e), Math.sin(Math.PI * e) * t.hop, MathUtils.lerp(t.z, z(sprite.square), e));
      if (k === 1) travel.current = null;
      invalidate();
      return;
    }
    const goal = lifted ? 0.16 : 0;
    if (g.position.x !== x(sprite.square) || g.position.z !== z(sprite.square) || Math.abs(g.position.y - goal) > 0.003) {
      g.position.set(MathUtils.lerp(g.position.x, x(sprite.square), 0.35), MathUtils.lerp(g.position.y, goal, 0.35), MathUtils.lerp(g.position.z, z(sprite.square), 0.35));
      if (Math.hypot(g.position.x - x(sprite.square), g.position.z - z(sprite.square)) < 0.004) { g.position.x = x(sprite.square); g.position.z = z(sprite.square); }
      invalidate();
    }
  });
  const side = materials[sprite.piece.color];
  return (
    <group ref={group} userData={{ square: sprite.square }}>
      <mesh geometry={solidOf.body} material={side.body} castShadow={shadows} receiveShadow={shadows} />
      <mesh geometry={solidOf.foot} material={side.foot} castShadow={shadows} receiveShadow={shadows} />
    </group>
  );
}

/** Hands the scene to the DOM event handlers, which decide between moving a piece and turning the board. */
function Bridge({ api }: { api: React.RefObject<((clientX: number, clientY: number) => { piece: Square | null; board: Square | null; point: Vector3 | null }) | null> }) {
  const { camera, gl, scene, invalidate } = useThree();
  useEffect(() => {
    const ray = new Raycaster();
    api.current = (clientX, clientY) => {
      const rect = gl.domElement.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((clientX - rect.left) / rect.width) * 2 - 1, 1 - ((clientY - rect.top) / rect.height) * 2), camera as PerspectiveCamera);
      let piece: Square | null = null;
      for (const hit of ray.intersectObjects(scene.children, true)) {
        const sq = hit.object.parent?.userData.square as Square | undefined;
        if (sq !== undefined) { piece = sq; break; }
      }
      const point = ray.ray.intersectPlane(TOP, new Vector3());
      const inside = point && Math.abs(point.x) < 4 && Math.abs(point.z) < 4;
      invalidate();
      return { piece, board: inside ? squareAt(Math.floor(point.x + 4), 7 - Math.floor(point.z + 4)) : null, point };
    };
    return () => { api.current = null; };
  }, [api, camera, gl, scene, invalidate]);
  return null;
}

export function Board3D({ position, orientation = 'w', movable = null, onMove, lastMove, premove, onPremove, showTargets = true, animation, theme: themeId, quality, labels, shapes, className }: Props) {
  const t = useT();
  const theme: BoardTheme = THEMES[themeId];
  const detail = DETAIL[quality];
  const shadows = detail.shadow > 0;
  const materials = usePieceMaterials(theme, quality);
  const sprites = useRef<Sprite[]>([]);
  const shown = useMemo(() => (sprites.current = reconcile(sprites.current, position)), [position]);
  const controls = useRef<OrbitControls | null>(null);
  const pick = useRef<((cx: number, cy: number) => { piece: Square | null; board: Square | null; point: Vector3 | null }) | null>(null);
  const drag = useRef<Drag | null>(null);
  const press = useRef<{ x: number; y: number; was: boolean } | null>(null);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [turned, setTurned] = useState(0);

  useEffect(() => { setSelected(null); setPromotion(null); }, [position]);

  const mine = (sq: Square | null) => {
    const piece = sq === null ? null : position.at(sq);
    if (!piece || movable === null || !(movable === 'both' || movable === piece.color)) return null;
    return position.turn === piece.color ? (onMove ? 'move' : null) : movable === 'both' ? null : onPremove ? 'premove' : null;
  };
  const targets = useMemo(() => {
    if (selected === null) return [];
    return position.at(selected)?.color === position.turn
      ? [...new Set(position.legalMoves(selected).flatMap((m) => (m.castle === undefined ? [m.to] : m.to === m.from ? [m.castle] : [m.to, m.castle])))]
      : premoveTargets(position, selected);
  }, [selected, position]);

  const attempt = (from: Square, to: Square, how: 'drag' | 'click'): boolean => {
    const kind = mine(from);
    if (from === to || !kind) return false;
    if (kind === 'premove') {
      if (!premoveTargets(position, from).includes(to)) return false;
      onPremove!({ from, to, promotion: position.at(from)!.type === 'p' && (rankOf(to) === 7 || rankOf(to) === 0) ? 'q' : undefined });
      setSelected(null);
      return true;
    }
    if (position.needsPromotion(from, to)) { setPromotion({ from, to }); return true; }
    const move = position.resolve(from, to);
    if (!move) return false;
    setSelected(null);
    onMove!(move, how);
    return true;
  };

  const onDown = (event: React.PointerEvent) => {
    if (event.button !== 0 || !event.isPrimary || promotion || !pick.current) return;
    const hit = pick.current(event.clientX, event.clientY);
    // With a piece in hand, the square under the pointer wins over a tall piece standing in front of it.
    if (selected !== null) {
      const to = hit.board !== null && targets.includes(hit.board) ? hit.board : hit.piece !== null && targets.includes(hit.piece) ? hit.piece : null;
      if (to !== null && attempt(selected, to, 'click')) { event.stopPropagation(); return; }
    }
    if (premove) onPremove?.(null);
    const from = mine(hit.piece) ? hit.piece : mine(hit.board) ? hit.board : null;
    if (from === null) { setSelected(null); return; }
    // Own piece: this gesture moves it. Anything else turns the board.
    if (controls.current) controls.current.enabled = false;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    press.current = { x: event.clientX, y: event.clientY, was: selected === from };
    setSelected(from);
    const sprite = sprites.current.find((s) => s.square === from);
    if (sprite) pending.current = { key: sprite.key, from, at: new Vector3(x(from), 0.3, z(from)) };
  };
  const pending = useRef<Drag | null>(null);
  const onMovePointer = (event: React.PointerEvent) => {
    if (!press.current || !pending.current) return;
    if (!drag.current && Math.hypot(event.clientX - press.current.x, event.clientY - press.current.y) < 5) return;
    drag.current = pending.current;
    const { point } = pick.current!(event.clientX, event.clientY);
    if (point) drag.current.at.set(MathUtils.clamp(point.x, -4.6, 4.6), 0.3, MathUtils.clamp(point.z, -4.6, 4.6));
  };
  const onUp = (event: React.PointerEvent) => {
    if (controls.current) controls.current.enabled = true;
    const p = press.current;
    const d = drag.current;
    press.current = null; drag.current = null; pending.current = null;
    if (!p) return;
    if (!d) { if (p.was) setSelected(null); return; }
    const { board } = pick.current!(event.clientX, event.clientY);
    if (board === null || !attempt(d.from, board, 'drag')) { if (board !== d.from) setSelected(null); }
  };
  const choose = (type: PromotionType) => {
    const move = promotion && position.resolve(promotion.from, promotion.to, type);
    setPromotion(null); setSelected(null);
    if (move) onMove?.(move, 'click');
  };
  const checked = position.inCheck() ? [position.king(position.turn)] : [];

  return (
    <div className={`relative aspect-square w-full touch-none select-none ${className ?? ''}`} role="img" aria-label={labels.board} onPointerDownCapture={onDown} onPointerMove={onMovePointer} onPointerUp={onUp} onPointerCancel={onUp} onContextMenu={(e) => e.preventDefault()}>
      <Canvas key={quality} shadows={shadows ? 'percentage' : false} frameloop="demand" dpr={[1, detail.dpr]} camera={{ fov: 30, near: 2, far: 60 }} gl={{ antialias: true, toneMapping: NeutralToneMapping, powerPreference: 'high-performance' }}>
        <Environment />
        <directionalLight position={orientation === 'w' ? [-5, 9, 5] : [5, 9, -5]} intensity={1.75} castShadow={shadows} shadow-mapSize={[detail.shadow || 512, detail.shadow || 512]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-radius={5} />
        <Controls key={turned} orientation={orientation} api={controls} still={animation === 0} />
        <Bridge api={pick} />
        <Squares theme={theme} shadows={shadows} />
        <Coordinates orientation={orientation} />
        {lastMove && <Tint squares={[lastMove.from, lastMove.to]} css={theme.last} y={0.003} />}
        {premove && <Tint squares={[premove.from, premove.to]} css="rgb(96 146 214 / .5)" y={0.004} />}
        {selected !== null && <Tint squares={[selected]} css={theme.select} y={0.005} />}
        {checked.length > 0 && <Tint squares={checked} css="rgb(239 119 119 / .7)" y={0.006} />}
        {shapes?.map((s) => <Tint key={`${s.from}-${s.to}`} squares={s.to === undefined ? [s.from] : [s.from, s.to]} css="rgb(62 207 142 / .55)" y={0.007} />)}
        {showTargets && targets.map((sq) => (
          <mesh key={sq} rotation-x={-Math.PI / 2} position={[x(sq), 0.008, z(sq)]}>
            {position.at(sq) ? <ringGeometry args={[0.4, 0.47, 40]} /> : <circleGeometry args={[0.13, 28]} />}
            <meshBasicMaterial color="#06130d" transparent opacity={0.42} depthWrite={false} />
          </mesh>
        ))}
        {shown.map((sprite) => <Piece key={sprite.key} sprite={sprite} materials={materials} detail={detail.bevel} shadows={shadows} animation={animation} drag={drag} lifted={selected === sprite.square} />)}
      </Canvas>
      <div className="absolute right-1 top-1"><IconButton label={t.board.resetView} side="end" onClick={() => setTurned((n) => n + 1)}><RotateCcw size={16} strokeWidth={1.6} /></IconButton></div>
      {promotion && (
        <div className="absolute inset-0 grid place-items-center bg-base/40" onPointerDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) setPromotion(null); }}>
          <div role="dialog" aria-label={labels.promote} className="pop flex gap-1 rounded-lg bg-raised p-2 shadow-pop">
            {(['q', 'n', 'r', 'b'] as const).map((type) => <button key={type} type="button" aria-label={labels.pieces[type]} onClick={() => choose(type)} className="size-16 rounded-md p-1 hover:bg-hover"><PieceGlyph color={position.turn} type={type} /></button>)}
          </div>
        </div>
      )}
    </div>
  );
}
