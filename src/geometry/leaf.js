// 잎의 로컬 Y축은 줄기(0)에서 끝(1)까지, X축은 잎의 너비
// 앞면과 뒷면을 각각 삼각형으로 구성해 잎의 형태 표현
export function createLeaf() {
  const v = [];
  const rings = [
    [0, 0, 0], [.19, .26, .025], [.53, .48, .075], [.81, .28, .05], [1, .015, 0]
  ];
  const points = rings.map(([y, w, z]) => [[-w / 2, y, z], [w / 2, y, z]]);
  const push = (a, b, c, reverse = false) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    for (const pt of reverse ? [c, b, a] : [a, b, c]) v.push(...pt, ...(reverse ? [-nx, -ny, -nz] : [nx, ny, nz]));
  };
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = points[i], [c, d] = points[i + 1];
    push(a, c, b);
    push(b, c, d);
    push(a, c, b, true);
    push(b, c, d, true);
  }
  return new Float32Array(v);
}
