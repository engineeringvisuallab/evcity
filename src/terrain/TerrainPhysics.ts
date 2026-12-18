import type RAPIER from '@dimforge/rapier3d-compat';
import { Config } from '../core/Config';
import type { Bus } from '../core/EventBus';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import { PhysicsConfig } from '../physics/PhysicsConfig';
import type { FloatingOrigin } from '../world/FloatingOrigin';
import { chunkKey, chunkOriginX, chunkOriginZ, distanceToChunk, worldToChunkCoord } from '../world/WorldGrid';
import { terrainTrianglesWithHoles, type TunnelHoles } from '../rail/RailTunnel';
import { gameIsUp } from '../core/GameState';

interface ChunkInfo {
  cx: number;
  cz: number;
  n: number;
  heights: Float32Array;
}

const COLLIDER_MS = 3; // ms per call the ground colliders may use once the game is up (at least one is always built)

/**
 * Rapier heightfield colliders for terrain. Only chunks within `activeRadius` (300 m) of the player
 * have a collider; they are removed again when the player moves away.
 * Body positions are floating-origin LOCAL coordinates (PhysicsWorld shifts them on origin:shift).
 * A chunk a railway tunnel / box passes through (LOD0, i.e. every chunk near the player) gets a TRIMESH of the very same grid instead, minus the
 * triangles that cut through the tunnel: a heightfield has no holes, so the earth would close the tunnel mouth for cars and people.
 * RailPhysics adds the floor, walls, roof and portals; the hill above a deep tunnel is untouched (its triangles stay).
 */
export class TerrainPhysics {
  private chunks = new Map<string, ChunkInfo>();
  private active = new Map<string, RAPIER.RigidBody>();
  private timer = 1;

  constructor(
    private physics: PhysicsWorld,
    private origin: FloatingOrigin,
    bus: Bus,
    private holes: TunnelHoles | null = null,
  ) {
    bus.on('chunk:loaded', (e) => {
      this.chunks.set(e.key, { cx: e.cx, cz: e.cz, n: e.vertsPerSide, heights: e.heights });
      this.remove(e.key); // LOD may have changed -> rebuild from the new heights on next sync
      this.timer = 1;
    });
    bus.on('chunk:unloaded', (e) => {
      this.chunks.delete(e.key);
      this.remove(e.key);
    });
  }

  /** True if the ground collider under world position (x, z) exists (the player waits for this before falling). */
  hasColliderAt(x: number, z: number): boolean {
    const { cx, cz } = worldToChunkCoord(x, z);
    return this.active.has(chunkKey(cx, cz));
  }

  get activeCount(): number {
    return this.active.size;
  }

  /** Call every frame with the player's WORLD position. Work is throttled to 5 Hz. */
  update(dt: number, px: number, pz: number): void {
    this.timer += dt;
    if (this.timer < 0.2) return;
    this.timer = 0;

    const r = PhysicsConfig.activeRadius;
    // 2026-12-17: the colliders (heightfield / tunnel trimesh) used to be built ALL in this one call: at speed many chunks come due together = a hitch every 0.2 s.
    // Now the nearest are built first and, once the game is up, only for ~COLLIDER_MS per call; the rest follows on the next frames (timer stays at 0.2 = run again).
    let todo: { key: string; info: ChunkInfo; d: number }[] | null = null;
    for (const [key, info] of this.chunks) {
      const d = distanceToChunk(px, pz, info.cx, info.cz);
      const has = this.active.has(key);
      if (!has && d <= r) (todo ??= []).push({ key, info, d });
      else if (has && d > r + 64) this.remove(key); // hysteresis
    }
    if (!todo) return;
    todo.sort((a, b) => a.d - b.d);
    const timed = gameIsUp();
    const t0 = performance.now();
    for (let i = 0; i < todo.length; i++) {
      this.create(todo[i].key, todo[i].info);
      if (timed && i + 1 < todo.length && performance.now() - t0 > COLLIDER_MS) {
        this.timer = 0.2; // more to build: come back next frame
        break;
      }
    }
  }

  private create(key: string, info: ChunkInfo): void {
    const R = this.physics.RAPIER;
    const n = info.n;
    const S = Config.world.chunkSize;
    const vn = n + 1;

    // Rapier stores heightfields column-major: index = row + col * (nrows + 1), rows run along z, columns along x.
    const colMajor = new Float32Array(vn * vn);
    for (let iz = 0; iz < vn; iz++) {
      for (let ix = 0; ix < vn; ix++) colMajor[iz + ix * vn] = info.heights[iz * vn + ix];
    }

    const cxw = chunkOriginX(info.cx) + S / 2;
    const czw = chunkOriginZ(info.cz) + S / 2;
    const body = this.physics.world.createRigidBody(
      R.RigidBodyDesc.fixed().setTranslation(cxw - this.origin.origin.x, 0, czw - this.origin.origin.z),
    );
    const kept = this.holes && !this.holes.empty && n === Config.lod.vertsPerSide[0] ? terrainTrianglesWithHoles(this.holes, chunkOriginX(info.cx), chunkOriginZ(info.cz), S / n, n, info.heights) : null;
    if (kept) {
      const step = S / n;
      const verts = new Float32Array(vn * vn * 3);
      for (let iz = 0; iz < vn; iz++) {
        for (let ix = 0; ix < vn; ix++) {
          const k = (iz * vn + ix) * 3;
          verts[k] = -S / 2 + ix * step;
          verts[k + 1] = info.heights[iz * vn + ix];
          verts[k + 2] = -S / 2 + iz * step;
        }
      }
      this.physics.world.createCollider(R.ColliderDesc.trimesh(verts, kept, R.TriMeshFlags.FIX_INTERNAL_EDGES), body);
    } else {
      this.physics.world.createCollider(R.ColliderDesc.heightfield(n, n, colMajor, { x: S, y: 1, z: S }), body);
    }
    this.active.set(key, body);
  }

  private remove(key: string): void {
    const body = this.active.get(key);
    if (!body) return;
    this.physics.world.removeRigidBody(body);
    this.active.delete(key);
  }
}
