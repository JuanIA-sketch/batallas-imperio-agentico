import { describe, it, expect } from 'vitest';
import {
  computeFenceRing,
  computePathPoints,
  computeVillageDressing,
  PLAZA_RADIUS,
} from '../src/Game/Logic/villageDressing.js';
import { computeHousePlacements } from '../src/Game/Logic/housePlacement.js';

/**
 * Vestido de la aldea (pedido de Charly): cercas perimetrales con
 * entradas, caminos entre casas y hacia la meseta, faroles y clutter.
 * Todo AUTORADO y validado por invariantes, igual que housePlacement.
 */

const placements = computeHousePlacements();
const well = placements.find((p) => p.assetId === 'kaykitWell');

describe('computeFenceRing', () => {
  const gaps = [
    { angle: 0.9, halfWidth: 0.2 },
    { angle: 4.04, halfWidth: 0.25 },
  ];
  const ring = computeFenceRing({
    center: { x: well.x, z: well.z },
    radius: PLAZA_RADIUS,
    segmentLength: 2.2,
    gaps,
  });

  it('cerca el perímetro: bastantes tramos, todos SOBRE el radio', () => {
    expect(ring.length).toBeGreaterThan(20);
    for (const seg of ring) {
      const dist = Math.hypot(seg.x - well.x, seg.z - well.z);
      expect(dist).toBeCloseTo(PLAZA_RADIUS, 6);
    }
  });

  it('cada tramo queda tangente al círculo (perpendicular al radio)', () => {
    for (const seg of ring) {
      const radial = Math.atan2(seg.z - well.z, seg.x - well.x);
      // rotation.y lleva el +Z local (el largo de la cerca) a la
      // dirección (sin ry, cos ry): es perpendicular al radio (cos a,
      // sin a) exactamente cuando sin(ry + a) = 0.
      expect(Math.abs(Math.sin(seg.rotation + radial))).toBeCloseTo(0, 6);
    }
  });

  it('las entradas quedan LIBRES: ningún tramo dentro de un hueco', () => {
    for (const seg of ring) {
      const angle = Math.atan2(seg.z - well.z, seg.x - well.x);
      for (const gap of gaps) {
        let delta = Math.abs(angle - gap.angle) % (Math.PI * 2);
        if (delta > Math.PI) delta = Math.PI * 2 - delta;
        expect(delta).toBeGreaterThan(gap.halfWidth);
      }
    }
  });
});

describe('computePathPoints', () => {
  it('incluye ambos extremos y respeta el espaciado', () => {
    const pts = computePathPoints({ x: 0, z: 0 }, { x: 10, z: 0 }, 1.5);
    expect(pts[0]).toEqual({ x: 0, z: 0 });
    expect(pts[pts.length - 1]).toEqual({ x: 10, z: 0 });
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      expect(d).toBeLessThanOrEqual(1.5 + 1e-9);
    }
  });
});

describe('computeVillageDressing — invariantes del conjunto', () => {
  const dressing = computeVillageDressing();

  it('trae cercas, faroles, clutter y caminos', () => {
    expect(dressing.fences.length).toBeGreaterThan(20);
    expect(dressing.lanterns.length).toBeGreaterThanOrEqual(3);
    expect(dressing.props.length).toBeGreaterThanOrEqual(6);
    expect(dressing.paths.length).toBeGreaterThanOrEqual(4);
  });

  it('la placita cercada queda FUERA de la meseta de combate (r>50)', () => {
    for (const seg of dressing.fences) {
      expect(Math.hypot(seg.x, seg.z)).toBeGreaterThan(50);
    }
  });

  it('ningún farol ni prop invade el círculo de colisión de una casa', () => {
    const items = [...dressing.lanterns, ...dressing.props];
    for (const item of items) {
      for (const house of placements) {
        const dist = Math.hypot(item.x - house.x, item.z - house.z);
        expect(dist).toBeGreaterThan(house.collisionRadius);
      }
    }
  });

  it('todo item declara assetId y escala; la colisión es opcional pero ≥0', () => {
    for (const item of [...dressing.lanterns, ...dressing.props]) {
      expect(typeof item.assetId).toBe('string');
      expect(item.scale).toBeGreaterThan(0);
      expect(item.collisionRadius).toBeGreaterThanOrEqual(0);
    }
  });

  it('hay un camino que baja hacia la meseta (termina en r≈51)', () => {
    const toMeseta = dressing.paths.find((path) => {
      const end = path[path.length - 1];
      return Math.abs(Math.hypot(end.x, end.z) - 51) < 1;
    });
    expect(toMeseta).toBeTruthy();
  });

  it('determinista: dos llamadas devuelven lo mismo', () => {
    expect(computeVillageDressing()).toEqual(dressing);
  });
});
