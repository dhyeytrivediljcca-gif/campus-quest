export interface ClassPoint2D {
  x: number;
  y: number;
}

export const CLASS_SCALE_X = 43;
export const CLASS_SCALE_Y = 26;
export const CLASS_SKEW_X = -6;
export const CLASS_ORIGIN_X = 128;
export const CLASS_ORIGIN_Y = 64;

export function classProject(gx: number, gy: number, z = 0): ClassPoint2D {
  return {
    x: CLASS_ORIGIN_X + gx * CLASS_SCALE_X + gy * CLASS_SKEW_X,
    y: CLASS_ORIGIN_Y + gy * CLASS_SCALE_Y - z,
  };
}

export function classPolygon(pts: ClassPoint2D[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}
