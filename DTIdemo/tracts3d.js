import * as THREE from './vendor/three.module.min.js';
// Streamline viewer, on-demand rendering. Segment colour from geometry: R = left-right, G = front-back, B = up-down.
export async function loadTracts(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const dv = new DataView(buf); const nS = dv.getUint32(0, true), nP = dv.getUint32(4, true);
  let off = 8; const lens = new Uint16Array(buf, off, nS); off += nS * 2; off += (4 - off % 4) % 4;
  const q = new Int16Array(buf, off, nP * 3); off += nP * 6; const flags = new Uint8Array(buf, off, nS);
  const pos = new Float32Array(nP * 3); for (let i = 0; i < q.length; i++) pos[i] = q[i] / 1000;
  return { nS, nP, lens, pos, flags };
}
function segs(T, keepEvery) {
  const idx = []; let p = 0; const P = T.pos;
  for (let s = 0; s < T.nS; s++) { const L = T.lens[s]; if (s % keepEvery === 0) for (let i = 0; i < L - 1; i++) idx.push(p + i); p += L; }
  const pos = new Float32Array(idx.length * 6), col = new Float32Array(idx.length * 6);
  idx.forEach((i, k) => {
    const a = i * 3, b = a + 3; let dx = Math.abs(P[b] - P[a]), dy = Math.abs(P[b + 1] - P[a + 1]), dz = Math.abs(P[b + 2] - P[a + 2]);
    const mx = Math.max(dx, dy, dz) || 1; const c = [dx / mx, dy / mx, dz / mx];
    for (let j = 0; j < 3; j++) { pos[k * 6 + j] = P[a + j]; pos[k * 6 + 3 + j] = P[b + j]; col[k * 6 + j] = c[j]; col[k * 6 + 3 + j] = c[j]; }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
export function makeTractView(canvas, T) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
  const mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false });
  const lines = new THREE.LineSegments(segs(T, 3), mat); lines.geometry.computeBoundingSphere();
  const R = lines.geometry.boundingSphere.radius; lines.position.copy(lines.geometry.boundingSphere.center).multiplyScalar(-1);
  const pivot = new THREE.Group(); pivot.add(lines); scene.add(pivot);
  let yaw = 0.6, pitch = -1.15, dist = R * 3.4, drag = false, lx = 0, ly = 0, queued = false;
  function draw() { queued = false; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); pivot.rotation.set(pitch, 0, 0); pivot.rotateZ(yaw); cam.position.set(0, 0, dist / Math.min(1, cam.aspect)); cam.lookAt(0, 0, 0); renderer.render(scene, cam); }
  const req = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  canvas.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!drag) return; yaw += (e.clientX - lx) * 0.008; pitch += (e.clientY - ly) * 0.008; lx = e.clientX; ly = e.clientY; req(); });
  canvas.addEventListener('pointerup', () => { drag = false; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); dist *= Math.exp(e.deltaY * 0.001); req(); }, { passive: false });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(req).observe(canvas);
  req();
  return { redraw: req, turn(dy) { yaw += dy; req(); }, dispose() { renderer.dispose(); } };
}
