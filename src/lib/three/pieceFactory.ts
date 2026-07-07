/**
 * Piece Factory
 * -------------
 * Builds premium, geometric 3D chess pieces from primitives — LatheGeometry
 * for the turned bodies (pawn/rook/bishop/queen/king) and a beveled
 * ExtrudeGeometry silhouette for the knight. Every piece shares ONE material
 * instance so selection / check glows can be toggled by tweaking a single
 * material. All geometry is authored standing on y=0 (the tile top).
 */

import * as THREE from "three";
import type { Color, PieceSymbol } from "chess.js";
import { COLORS } from "./constants";

/** Helper: turn [r, y] pairs into Vector2 lathe points. */
function profile(points: [number, number][]): THREE.Vector2[] {
  return points.map(([r, y]) => new THREE.Vector2(r, y));
}

const LATHE_SEGMENTS = 48;

function lathe(points: [number, number][], material: THREE.Material): THREE.Mesh {
  const geo = new THREE.LatheGeometry(profile(points), LATHE_SEGMENTS);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function sphere(radius: number, y: number, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), material);
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function box(
  w: number,
  h: number,
  d: number,
  pos: [number, number, number],
  material: THREE.Material,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(...pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------------------------------------------------------------------------
// Individual piece builders. Each returns a Group standing on y = 0.
// ---------------------------------------------------------------------------

function buildPawn(m: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(
    lathe(
      [
        [0.0, 0.0], [0.46, 0.0], [0.46, 0.08], [0.34, 0.13], [0.2, 0.18],
        [0.16, 0.5], [0.24, 0.58], [0.16, 0.64], [0.0, 0.66],
      ],
      m,
    ),
  );
  g.add(sphere(0.26, 0.86, m));
  return g;
}

function buildRook(m: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(
    lathe(
      [
        [0.0, 0.0], [0.5, 0.0], [0.5, 0.1], [0.36, 0.16], [0.3, 0.7],
        [0.34, 0.86], [0.46, 0.92], [0.46, 1.06], [0.0, 1.06],
      ],
      m,
    ),
  );
  // Crenellations around the top.
  const battlements = 6;
  for (let i = 0; i < battlements; i++) {
    const a = (i / battlements) * Math.PI * 2;
    const b = box(0.14, 0.16, 0.14, [Math.cos(a) * 0.36, 1.12, Math.sin(a) * 0.36], m);
    g.add(b);
  }
  return g;
}

function buildBishop(m: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(
    lathe(
      [
        [0.0, 0.0], [0.48, 0.0], [0.48, 0.09], [0.34, 0.15], [0.18, 0.4],
        [0.14, 0.78], [0.26, 0.86], [0.18, 0.96], [0.1, 1.06], [0.0, 1.1],
      ],
      m,
    ),
  );
  g.add(sphere(0.18, 1.2, m)); // mitre orb
  g.add(sphere(0.06, 1.42, m)); // finial
  return g;
}

function buildQueen(m: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(
    lathe(
      [
        [0.0, 0.0], [0.54, 0.0], [0.54, 0.1], [0.4, 0.17], [0.22, 0.5],
        [0.18, 0.95], [0.3, 1.05], [0.4, 1.18], [0.0, 1.18],
      ],
      m,
    ),
  );
  // Crown of small spheres.
  const points = 8;
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const s = sphere(0.09, 1.34, m);
    s.position.set(Math.cos(a) * 0.32, 1.3, Math.sin(a) * 0.32);
    g.add(s);
  }
  g.add(sphere(0.13, 1.42, m)); // center jewel
  return g;
}

function buildKing(m: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(
    lathe(
      [
        [0.0, 0.0], [0.56, 0.0], [0.56, 0.1], [0.42, 0.18], [0.24, 0.55],
        [0.2, 1.0], [0.32, 1.1], [0.42, 1.24], [0.0, 1.24],
      ],
      m,
    ),
  );
  g.add(sphere(0.16, 1.36, m)); // collar orb
  // Cross on top.
  g.add(box(0.1, 0.42, 0.1, [0, 1.62, 0], m));
  g.add(box(0.28, 0.1, 0.1, [0, 1.62, 0], m));
  return g;
}

function buildKnight(m: THREE.Material, color: Color): THREE.Group {
  const g = new THREE.Group();

  // Turned pedestal base.
  g.add(
    lathe(
      [
        [0.0, 0.0], [0.5, 0.0], [0.5, 0.1], [0.36, 0.16], [0.3, 0.26], [0.34, 0.32], [0.0, 0.32],
      ],
      m,
    ),
  );

  // Stylized horse-head silhouette, extruded with beveled (rounded) edges.
  const shape = new THREE.Shape();
  shape.moveTo(-0.26, 0.0);
  shape.lineTo(0.26, 0.0);
  shape.lineTo(0.24, 0.22);
  shape.lineTo(0.32, 0.55);
  shape.lineTo(0.2, 0.64);
  shape.lineTo(0.24, 0.82);
  shape.lineTo(0.06, 0.74);
  shape.lineTo(0.0, 0.9);
  shape.lineTo(-0.14, 0.72);
  shape.lineTo(-0.34, 0.7);
  shape.lineTo(-0.4, 0.58);
  shape.lineTo(-0.2, 0.54);
  shape.lineTo(-0.1, 0.4);
  shape.lineTo(-0.22, 0.18);
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 12,
  });
  extrude.translate(0, 0, -0.17); // center thickness on Z
  extrude.computeVertexNormals();

  const head = new THREE.Mesh(extrude, m);
  head.castShadow = true;
  head.receiveShadow = true;
  head.position.y = 0.3;
  head.scale.setScalar(1.05);
  // The silhouette faces -X; rotate so it faces down-board toward the opponent.
  head.rotation.y = color === "w" ? -Math.PI / 2 : Math.PI / 2;
  g.add(head);

  return g;
}

const BUILDERS: Record<PieceSymbol, (m: THREE.Material, color: Color) => THREE.Group> = {
  p: buildPawn,
  r: buildRook,
  n: buildKnight,
  b: buildBishop,
  q: buildQueen,
  k: buildKing,
};

/**
 * Create the premium material for a piece colour. Physical material with
 * clearcoat gives glossy marble/obsidian reflections against the environment.
 */
export function createPieceMaterial(color: Color): THREE.MeshPhysicalMaterial {
  const isWhite = color === "w";
  return new THREE.MeshPhysicalMaterial({
    color: isWhite ? COLORS.whitePiece : COLORS.blackPiece,
    metalness: isWhite ? 0.1 : 0.35,
    roughness: isWhite ? 0.28 : 0.22,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
    reflectivity: 0.5,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });
}

export interface BuiltPiece {
  group: THREE.Group;
  material: THREE.MeshPhysicalMaterial;
}

/**
 * Build a complete piece (group + its single shared material). The material
 * is returned so the scene can drive selection / check glows on it.
 */
export function createPiece(type: PieceSymbol, color: Color): BuiltPiece {
  const material = createPieceMaterial(color);
  const group = BUILDERS[type](material, color);

  // Slight global scale so pieces sit comfortably within a square.
  group.scale.setScalar(0.92);
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return { group, material };
}
