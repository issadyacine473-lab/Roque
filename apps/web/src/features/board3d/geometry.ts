import type { PieceType } from '@roque/chess-core';
import { SIGNATURE } from '@roque/ui/pieces';
import { ExtrudeGeometry, type BufferGeometry, type Path } from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

const loader = new SVGLoader();

/** Flat artwork to solid: y up, origin at the centre of the base, depth centred. */
export function solid(d: string, { scale, centre, bottom, depth, bevel, segments, hole }: { scale: number; centre: number; bottom: number; depth: number; bevel: number; segments: number; hole?: string }): BufferGeometry {
  const read = (path: string) => loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`).paths.flatMap((p) => p.toShapes());
  const shapes = read(d);
  if (hole) for (const cut of read(hole)) shapes.at(-1)!.holes.push(cut as Path);
  const geometry = new ExtrudeGeometry(shapes, { depth: depth / scale, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelOffset: -bevel * 0.8, bevelSegments: segments, curveSegments: segments * 4 });
  geometry.translate(-centre, -bottom, -depth / scale / 2);
  geometry.scale(scale, -scale, scale);
  // The vertical mirror turned every face inside out.
  const index = geometry.getAttribute('position');
  for (const name of ['position', 'normal', 'uv']) {
    const attribute = geometry.getAttribute(name);
    const size = attribute.itemSize;
    for (let i = 0; i < index.count; i += 3) for (let k = 0; k < size; k++) {
      const a = attribute.array[(i + 1) * size + k]!;
      attribute.array[(i + 1) * size + k] = attribute.array[(i + 2) * size + k]!;
      attribute.array[(i + 2) * size + k] = a;
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

export interface PieceSolid { body: BufferGeometry; foot: BufferGeometry }
const cache = new Map<string, PieceSolid>();

/** Signature pieces at board scale: one square is one unit. */
export function pieceSolid(type: PieceType, detail: number): PieceSolid {
  const key = `${type}${detail}`;
  const held = cache.get(key);
  if (held) return held;
  const art = SIGNATURE[type];
  const common = { scale: 1.24 / 90, centre: 45, bottom: 83, segments: detail };
  const made = { body: solid(art.body, { ...common, depth: 0.2, bevel: 2.4, hole: art.slot }), foot: solid(art.foot, { ...common, depth: 0.32, bevel: 2.4 }) };
  cache.set(key, made);
  return made;
}
