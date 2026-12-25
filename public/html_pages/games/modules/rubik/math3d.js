/* ============================================================================
   GamesApp — Rubik 3D Math & Affine Texture Projection
   Extracted verbatim from public/html_pages/rubik_matrix.html
   ============================================================================ */
((App) => {
  'use strict';

  const ISO_COS = Math.cos(Math.PI / 6); // 0.866025
  const ISO_SIN = 0.5;
  const DIAG_H = [1 / Math.sqrt(2), 0, -1 / Math.sqrt(2)];
  const CAM_DIR = [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)];

  const FACE_NORMALS = [
    [ 0,  1,  0], // 0: U (+Y)
    [ 0, -1,  0], // 1: D (-Y)
    [-1,  0,  0], // 2: L (-X)
    [ 1,  0,  0], // 3: R (+X)
    [ 0,  0,  1], // 4: F (+Z)
    [ 0,  0, -1]  // 5: B (-Z)
  ];

  // Esquinas locales de cada cara (en sentido horario visto desde fuera)
  const FACE_QUADS = [
    [[-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]],
    [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [-0.5, -0.5, -0.5]],
    [[-0.5, 0.5, -0.5], [-0.5, 0.5, 0.5], [-0.5, -0.5, 0.5], [-0.5, -0.5, -0.5]],
    [[0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5]],
    [[-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5]],
    [[0.5, 0.5, -0.5], [-0.5, 0.5, -0.5], [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5]]
  ];

  function mulMat(A, B) {
    const R = [[0,0,0],[0,0,0],[0,0,0]];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        R[i][j] = A[i][0]*B[0][j] + A[i][1]*B[1][j] + A[i][2]*B[2][j];
      }
    }
    return R;
  }

  function rotAxisMat(ux, uy, uz, angle) {
    const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
    return [
      [t*ux*ux + c,    t*ux*uy - s*uz, t*ux*uz + s*uy],
      [t*ux*uy + s*uz, t*uy*uy + c,    t*uy*uz - s*ux],
      [t*ux*uz - s*uy, t*uy*uz + s*ux, t*uz*uz + c]
    ];
  }

  function applyMatVec(M, v) {
    return [
      M[0][0]*v[0] + M[0][1]*v[1] + M[0][2]*v[2],
      M[1][0]*v[0] + M[1][1]*v[1] + M[1][2]*v[2],
      M[2][0]*v[0] + M[2][1]*v[1] + M[2][2]*v[2]
    ];
  }

  function orthonormalizeMat(M) {
    const c0 = [M[0][0], M[1][0], M[2][0]];
    const c1 = [M[0][1], M[1][1], M[2][1]];
    const c2 = [M[0][2], M[1][2], M[2][2]];
    const norm = (v) => {
      const n = Math.hypot(v[0], v[1], v[2]) || 1;
      return [v[0] / n, v[1] / n, v[2] / n];
    };
    const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
    const subScale = (a, b, s) => [a[0] - s*b[0], a[1] - s*b[1], a[2] - s*b[2]];
    const cross = (a, b) => [
      a[1]*b[2] - a[2]*b[1],
      a[2]*b[0] - a[0]*b[2],
      a[0]*b[1] - a[1]*b[0]
    ];
    const u0 = norm(c0);
    const u1 = norm(subScale(c1, u0, dot(c1, u0)));
    let u2Raw = subScale(c2, u0, dot(c2, u0));
    u2Raw = subScale(u2Raw, u1, dot(u2Raw, u1));
    let u2 = norm(u2Raw);
    if (dot(cross(u0, u1), u2) < 0) {
      u2 = [-u2[0], -u2[1], -u2[2]];
    }
    return [
      [u0[0], u1[0], u2[0]],
      [u0[1], u1[1], u2[1]],
      [u0[2], u1[2], u2[2]]
    ];
  }

  function snapMat(M) {
    return orthonormalizeMat(M);
  }


  function matToAxisAngle(R) {
    // R is a 3x3 proper rotation matrix (det = +1)
    const tr = R[0][0] + R[1][1] + R[2][2];
    const cosTheta = Math.max(-1, Math.min(1, (tr - 1) * 0.5));
    const angle = Math.acos(cosTheta);
    if (angle < 1e-4) {
      return { axis: [0, 1, 0], angle: 0 };
    }
    if (Math.abs(Math.PI - angle) < 1e-3) {
      // Near 180 degrees: extract axis from diagonal
      const xx = Math.max(0, (R[0][0] + 1) * 0.5);
      const yy = Math.max(0, (R[1][1] + 1) * 0.5);
      const zz = Math.max(0, (R[2][2] + 1) * 0.5);
      let ax = [Math.sqrt(xx), Math.sqrt(yy), Math.sqrt(zz)];
      if (ax[0] >= ax[1] && ax[0] >= ax[2]) {
        if (R[0][1] < 0) ax[1] = -ax[1];
        if (R[0][2] < 0) ax[2] = -ax[2];
      } else if (ax[1] >= ax[0] && ax[1] >= ax[2]) {
        if (R[0][1] < 0) ax[0] = -ax[0];
        if (R[1][2] < 0) ax[2] = -ax[2];
      } else {
        if (R[0][2] < 0) ax[0] = -ax[0];
        if (R[1][2] < 0) ax[1] = -ax[1];
      }
      const n = Math.hypot(ax[0], ax[1], ax[2]) || 1;
      return { axis: [ax[0] / n, ax[1] / n, ax[2] / n], angle };
    }
    const sinTheta = Math.sin(angle);
    const rx = (R[2][1] - R[1][2]) / (2 * sinTheta);
    const ry = (R[0][2] - R[2][0]) / (2 * sinTheta);
    const rz = (R[1][0] - R[0][1]) / (2 * sinTheta);
    const n = Math.hypot(rx, ry, rz) || 1;
    return { axis: [rx / n, ry / n, rz / n], angle };
  }


  function rotateVec90(v, axis, dir) {
    const [x, y, z] = v;
    if (axis === 0) return [x, -dir * z, dir * y];
    if (axis === 1) return [dir * z, y, -dir * x];
    return [-dir * y, dir * x, z];
  }

  function normalToFaceId(n) {
    const rx = Math.round(n[0]), ry = Math.round(n[1]), rz = Math.round(n[2]);
    if (ry ===  1) return 0;
    if (ry === -1) return 1;
    if (rx === -1) return 2;
    if (rx ===  1) return 3;
    if (rz ===  1) return 4;
    return 5;
  }

  function projectIso(v, scale, cx, cy) {
    const sx = (v[0] - v[2]) * ISO_COS * scale + cx;
    const sy = ((v[0] + v[2]) * ISO_SIN - v[1]) * scale + cy;
    const depth = v[0] + v[1] + v[2];
    return { x: sx, y: sy, depth };
  }

  function drawTexturedQuad(ctx, img, p0, p1, p2, p3, shade) {
    // Dibuja cuadrilátero dividido en 2 triángulos con mapeo afín exacto
    const w = img.width;
    const h = img.height;

    function drawTri(x0, y0, x1, y1, x2, y2, u0, v0, u1, v1, u2, v2) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.clip();

      const denom = (u0 * (v1 - v2) + u1 * (v2 - v0) + u2 * (v0 - v1));
      if (Math.abs(denom) > 1e-6) {
        const m11 = (x0 * (v1 - v2) + x1 * (v2 - v0) + x2 * (v0 - v1)) / denom;
        const m12 = (y0 * (v1 - v2) + y1 * (v2 - v0) + y2 * (v0 - v1)) / denom;
        const m21 = (x0 * (u2 - u1) + x1 * (u0 - u2) + x2 * (u1 - u0)) / denom;
        const m22 = (y0 * (u2 - u1) + y1 * (u0 - u2) + y2 * (u1 - u0)) / denom;
        const dx = (x0 * (u1 * v2 - u2 * v1) + x1 * (u2 * v0 - u0 * v2) + x2 * (u0 * v1 - u1 * v0)) / denom;
        const dy = (y0 * (u1 * v2 - u2 * v1) + y1 * (u2 * v0 - u0 * v2) + y2 * (u0 * v1 - u1 * v0)) / denom;
        ctx.transform(m11, m12, m21, m22, dx, dy);
        ctx.drawImage(img, 0, 0);
      }
      ctx.restore();
    }

    drawTri(p0.x, p0.y, p1.x, p1.y, p2.x, p2.y, 0, 0, w, 0, w, h);
    drawTri(p0.x, p0.y, p2.x, p2.y, p3.x, p3.y, 0, 0, w, h, 0, h);

    // Sombreado direccional suave para distinguir volumen 3D
    if (shade > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fillStyle = `rgba(10, 12, 20, ${shade})`;
      ctx.fill();
      ctx.restore();
    }
  }

  function pointInQuad(px, py, pts) {
    // Expande ligeramente el cuadrilátero hacia su centro para facilitar el clic
    const cx = (pts[0].x + pts[1].x + pts[2].x + pts[3].x) / 4;
    const cy = (pts[0].y + pts[1].y + pts[2].y + pts[3].y) / 4;
    const pad = 4;
    const expPts = pts.map(p => {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const len = Math.hypot(dx, dy) || 1;
      return { x: p.x + (dx / len) * pad, y: p.y + (dy / len) * pad };
    });

    let pos = 0, neg = 0;
    for (let i = 0; i < 4; i++) {
      const a = expPts[i];
      const b = expPts[(i + 1) % 4];
      const cross = (px - a.x) * (b.y - a.y) - (py - a.y) * (b.x - a.x);
      if (cross > 0) pos++;
      else if (cross < 0) neg++;
    }
    return pos === 0 || neg === 0;
  }


  App.games.rubik = App.games.rubik || {};
  App.games.rubik.math3d = {
    ISO_COS,
    ISO_SIN,
    DIAG_H,
    CAM_DIR,
    FACE_NORMALS,
    FACE_QUADS,
    mulMat,
    rotAxisMat,
    applyMatVec,
    orthonormalizeMat,
    snapMat,
    matToAxisAngle,
    rotateVec90,
    normalToFaceId,
    projectIso,
    drawTexturedQuad,
    pointInQuad
  };
})(window.GamesApp);
