/**
 * Board Renderer
 * --------------
 * Builds the physical board (floor, frame, 64 tiles) and owns every visual
 * highlight overlay: hover, selection, legal-move dots, capture rings,
 * last-move tint and the check glow tile. The 64 tile meshes are the
 * raycast targets for picking squares.
 */

import * as THREE from "three";
import type { Square } from "chess.js";
import {
  BOARD_HALF,
  BOARD_TOP_Y,
  COLORS,
  indexToSquare,
  SQUARE_SIZE,
  squareToWorld,
} from "./constants";

export interface LegalTarget {
  square: Square;
  capture: boolean;
}

export class BoardRenderer {
  /** Root group added to the scene (floor + frame + tiles + highlights). */
  readonly group = new THREE.Group();
  /** Only the tile meshes — raycast against these to pick a square. */
  readonly tiles = new THREE.Group();

  private highlights = new THREE.Group();
  private hoverMesh: THREE.Mesh;
  private selectMesh: THREE.Mesh;
  private checkMesh: THREE.Mesh;
  private lastFromMesh: THREE.Mesh;
  private lastToMesh: THREE.Mesh;
  private legalGroup = new THREE.Group();

  // Shared geometry/material disposal tracking.
  private disposables: (THREE.BufferGeometry | THREE.Material)[] = [];

  constructor() {
    this.buildFloor();
    this.buildFrame();
    this.buildTiles();

    this.group.add(this.tiles);
    this.group.add(this.highlights);
    this.highlights.add(this.legalGroup);

    // Reusable single-instance highlight meshes.
    this.hoverMesh = this.makeTileOverlay(COLORS.hover, 0.16);
    this.selectMesh = this.makeTileOverlay(COLORS.select, 0.5);
    this.checkMesh = this.makeTileOverlay(COLORS.check, 0.55);
    this.lastFromMesh = this.makeTileOverlay(COLORS.lastMove, 0.28);
    this.lastToMesh = this.makeTileOverlay(COLORS.lastMove, 0.28);

    for (const m of [this.hoverMesh, this.selectMesh, this.checkMesh, this.lastFromMesh, this.lastToMesh]) {
      m.visible = false;
      this.highlights.add(m);
    }
  }

  // --- Construction -----------------------------------------------------

  private buildFloor(): void {
    const geo = new THREE.PlaneGeometry(220, 220);
    const mat = new THREE.MeshStandardMaterial({
      color: COLORS.floor,
      metalness: 0.7,
      roughness: 0.35,
    });
    const floor = new THREE.Mesh(geo, mat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.55;
    floor.receiveShadow = true;
    this.group.add(floor);
    this.disposables.push(geo, mat);
  }

  private buildFrame(): void {
    const outer = BOARD_HALF * 2 + 1.6;
    const geo = new THREE.BoxGeometry(outer, 0.6, outer);
    const mat = new THREE.MeshStandardMaterial({
      color: COLORS.frame,
      metalness: 0.4,
      roughness: 0.45,
    });
    const frame = new THREE.Mesh(geo, mat);
    // Keep the frame's top (here y = -0.12) BELOW the tile tops (y = 0).
    // If both surfaces sat at y = 0 they would be coplanar and z-fight,
    // making the whole board flicker as the camera/pieces move.
    frame.position.y = -0.42; // top at -0.12, a clean recessed border
    frame.castShadow = true;
    frame.receiveShadow = true;
    this.group.add(frame);
    this.disposables.push(geo, mat);
  }

  private buildTiles(): void {
    const tileGeo = new THREE.BoxGeometry(SQUARE_SIZE, 0.5, SQUARE_SIZE);
    const lightMat = new THREE.MeshStandardMaterial({
      color: COLORS.lightTile,
      metalness: 0.05,
      roughness: 0.55,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: COLORS.darkTile,
      metalness: 0.2,
      roughness: 0.4,
    });
    this.disposables.push(tileGeo, lightMat, darkMat);

    for (let file = 0; file < 8; file++) {
      for (let rank = 0; rank < 8; rank++) {
        const square = indexToSquare(file, rank);
        const isLight = (file + rank) % 2 === 1;
        const tile = new THREE.Mesh(tileGeo, isLight ? lightMat : darkMat);
        const pos = squareToWorld(square);
        tile.position.set(pos.x, -0.25, pos.z); // top surface at y=0
        tile.receiveShadow = true;
        tile.userData.square = square; // picked up by the raycaster
        this.tiles.add(tile);
      }
    }
  }

  /** A flat translucent quad that we move under a square to highlight it.
   *  polygonOffset pulls it slightly toward the camera in depth so it never
   *  z-fights with the tile surface it sits on. */
  private makeTileOverlay(color: number, opacity: number): THREE.Mesh {
    const geo = new THREE.PlaneGeometry(SQUARE_SIZE * 0.96, SQUARE_SIZE * 0.96);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    this.disposables.push(geo, mat);
    return mesh;
  }

  private place(mesh: THREE.Mesh, square: Square | null, y: number): void {
    if (!square) {
      mesh.visible = false;
      return;
    }
    const p = squareToWorld(square);
    mesh.position.set(p.x, BOARD_TOP_Y + y, p.z);
    mesh.visible = true;
  }

  // --- Public highlight API --------------------------------------------

  setHover(square: Square | null): void {
    this.place(this.hoverMesh, square, 0.012);
  }

  setSelection(square: Square | null): void {
    this.place(this.selectMesh, square, 0.014);
  }

  setCheck(square: Square | null): void {
    this.place(this.checkMesh, square, 0.016);
  }

  setLastMove(from: Square | null, to: Square | null): void {
    this.place(this.lastFromMesh, from, 0.01);
    this.place(this.lastToMesh, to, 0.01);
  }

  /** Show dots on empty legal targets and rings on capturable squares. */
  setLegalTargets(targets: LegalTarget[]): void {
    this.clearLegalTargets();
    for (const t of targets) {
      const pos = squareToWorld(t.square);
      const mesh = t.capture ? this.makeCaptureRing() : this.makeMoveDot();
      mesh.position.set(pos.x, BOARD_TOP_Y + 0.03, pos.z);
      this.legalGroup.add(mesh);
    }
  }

  clearLegalTargets(): void {
    for (const child of [...this.legalGroup.children]) {
      this.legalGroup.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
    }
  }

  private makeMoveDot(): THREE.Mesh {
    const geo = new THREE.CircleGeometry(SQUARE_SIZE * 0.18, 28);
    const mat = new THREE.MeshBasicMaterial({
      color: COLORS.legal,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  private makeCaptureRing(): THREE.Mesh {
    const geo = new THREE.RingGeometry(SQUARE_SIZE * 0.34, SQUARE_SIZE * 0.44, 32);
    const mat = new THREE.MeshBasicMaterial({
      color: COLORS.capture,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  dispose(): void {
    this.clearLegalTargets();
    for (const d of this.disposables) d.dispose();
  }
}
