// 반지름 0.5인 UV Sphere의 정점을 별도 라이브러리 없이 생성
export function createSphere(rings = 12, segments = 20) {
  const data = [];
  const pt = (theta, phi) => {
    const n = [Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi)];
    return { p: n.map(x => x * .5), n };
  };
  const push = ({ p, n }) => data.push(...p, ...n);
  for (let j = 0; j < rings; j++) {
    const t0 = j * Math.PI / rings, t1 = (j + 1) * Math.PI / rings;
    for (let i = 0; i < segments; i++) {
      const p0 = i * 2 * Math.PI / segments, p1 = (i + 1) * 2 * Math.PI / segments;
      const a = pt(t0, p0), b = pt(t1, p0), c = pt(t1, p1), d = pt(t0, p1);
      push(a);
      push(b);
      push(c);
      push(a);
      push(c);
      push(d);
    }
  }
  return new Float32Array(data);
}
