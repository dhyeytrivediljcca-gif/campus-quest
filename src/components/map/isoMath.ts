export interface Point2D {
  x: number;
  y: number;
}

/**
 * Architectural 3D axonometric/isometric projection:
 * Preserves left/right/top/bottom orientation from the architectural floor plan
 * while giving crisp 3D depth, visible extruded walls, steps, and ambient shadows.
 */
export const ARCH_SCALE_X = 42;
export const ARCH_SCALE_Y = 29;
export const ARCH_SKEW_X = -6.5;
export const ARCH_ORIGIN_X = 104;
export const ARCH_ORIGIN_Y = 106;

export function isoProject(gx: number, gy: number, z = 0): Point2D {
  return {
    x: ARCH_ORIGIN_X + gx * ARCH_SCALE_X + gy * ARCH_SKEW_X,
    y: ARCH_ORIGIN_Y + gy * ARCH_SCALE_Y - z,
  };
}

/**
 * Exact inverse projection from SVG viewBox coordinates (z = 0) back to logical grid (gx, gy).
 */
export function svgToGrid(sx: number, sy: number): { gx: number; gy: number } {
  const gy = (sy - ARCH_ORIGIN_Y) / ARCH_SCALE_Y;
  const gx = (sx - ARCH_ORIGIN_X - gy * ARCH_SKEW_X) / ARCH_SCALE_X;
  return {
    gx: Number(gx.toFixed(2)),
    gy: Number(gy.toFixed(2)),
  };
}

export function polygonPoints(pts: Point2D[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}
