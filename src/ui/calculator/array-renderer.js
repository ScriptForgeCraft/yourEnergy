import { camera, panelRows } from './array-geometry.js';

const tau = Math.PI * 2;
const quad = (fn, x, y, w, h) => [fn(x, y), fn(x + w, y), fn(x + w, y + h), fn(x, y + h)];

// Orthographic architectural rendering. Faces of the convex building are
// culled by the camera direction. Panels are drawn back to front by row.
export function renderArray(context, model, view, width, height) {
  const ctx = context;
  const { deckWidth: W, depth: D, z: H, regional, elevated, slope, tilt, azimuth, grouped } = model;
  const { heading, elevation } = view;
  const project = camera(heading, elevation);
  const front = -H / 2;
  const half = W / 2,
    dy = D / 2;
  const extent = Math.max(W, D, H, 2);
  const foot = front - (regional ? 0.04 : Math.min(3.1, extent * 0.24));
  const lift = regional ? 0.025 : elevated ? 0.18 : 0.115;
  const roof = (x, y, h = 0) => [x, y * Math.cos(slope), y * Math.sin(slope) + h];
  const floor = (x, y) => [x, y, foot];
  const deck = quad(roof, -half, -model.deckDepth / 2, W, model.deckDepth);
  const base = quad(floor, -half, -dy, W, D);
  const bounds = [...deck, ...base];
  const high = elevated ? model.l * Math.sin((tilt * Math.PI) / 180) : 0;
  bounds.push(...deck.map(([x, y, z]) => [x, y, z + lift + high]));
  const projected = bounds.map(project);
  const min = (index) => Math.min(...projected.map((p) => p[index]));
  const max = (index) => Math.max(...projected.map((p) => p[index]));
  const scale =
    Math.min(
      (width - 28) / Math.max(0.1, max(0) - min(0)),
      (height - 26) / Math.max(0.1, max(1) - min(1)),
      (Math.min(width, height) * 2.25) / extent
    ) *
    0.94 *
    view.zoom;
  const centerX = width / 2 - ((min(0) + max(0)) * scale) / 2;
  const centerY = height / 2 - ((min(1) + max(1)) * scale) / 2;
  const screen = (p) => {
    const [x, y] = project(p);
    return [centerX + x * scale, centerY + y * scale];
  };
  ctx.clearRect(0, 0, width, height);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const path = (points, closed) => {
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const [x, y] = screen(points[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    if (closed) ctx.closePath();
  };
  const poly = (points, color, stroke, line = 0.6) => {
    path(points, true);
    ctx.fillStyle = color;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = line;
      ctx.stroke();
    }
  };
  const line = (a, b, color, weight = 1) => {
    path([a, b], false);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  };
  const paint = (a, b, ...stops) => {
    const [x, y] = screen(a),
      [u, v] = screen(b);
    const fill = ctx.createLinearGradient(x, y, u, v);
    stops.forEach((col, i) => fill.addColorStop(i / (stops.length - 1), col));
    return fill;
  };
  const [, , north] = project([0, 1, 0]);
  const [, , east] = project([1, 0, 0]);
  const [, , normal] = project([0, -Math.sin(slope), Math.cos(slope)]);
  const shadow = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
  shadow.addColorStop(0, 'rgba(28,49,59,.29)');
  shadow.addColorStop(0.58, 'rgba(40,60,64,.13)');
  shadow.addColorStop(1, 'rgba(50,63,72,0)');
  ctx.save();
  const shadowCenter = screen(floor(0.04 * W, 0.03 * D));
  ctx.translate(...shadowCenter);
  ctx.scale(
    Math.max(1, (max(0) - min(0)) * scale * 0.62),
    Math.max(1, (max(1) - min(1)) * scale * 0.39)
  );
  ctx.fillStyle = shadow;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();

  function drawBuilding() {
    ctx.save();
    ctx.shadowColor = 'rgba(19,42,57,.28)';
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 6;
    ctx.shadowBlur = 16;
    poly(base, '#879499');
    ctx.restore();
    // A cutaway plinth, windows, recessed timber entrance and roof fascia.
    const wall = (left, right, bright, entrance) => {
      const [ax, ay] = left;
      const [bx, by] = right;
      const edge = (t, z) => [ax + (bx - ax) * t, ay + (by - ay) * t, z];
      const a = edge(0, foot),
        b = edge(1, foot);
      poly(
        [a, b, right, left],
        paint(
          a,
          right,
          ...(bright ? ['#c8c5b9', '#fffdf3', '#e1ded2'] : ['#9babb2', '#d3dbdc', '#a7b3b9'])
        ),
        '#879194'
      );
      const h = front - foot;
      const windowPoint = (x, y) => edge(x, foot + y * h);
      poly(quad(windowPoint, 0, 0, 1, 0.085), '#76848a');
      if (h * scale > 16 && !grouped) {
        const bays = entrance ? 4 : 3;
        for (let i = 0; i < bays; i++) {
          const x = 0.055 + (0.9 * i) / bays,
            w = 0.77 / bays;
          if (i === 0 && entrance) {
            poly(quad(windowPoint, x, 0.085, w, 0.74), '#9a623b');
            for (let j = 0; j < 10; j++)
              line(
                windowPoint(x + (w * j) / 10, 0.1),
                windowPoint(x + (w * j) / 10, 0.815),
                '#d9a46c',
                0.7
              );
            poly(quad(windowPoint, x + w * 0.24, 0.085, w * 0.53, 0.63), '#404443');
            continue;
          }
          const s = entrance ? 0.185 : 0.33;
          poly(quad(windowPoint, x, s, w, 0.76 - s), '#3e515a');
          poly(
            quad(windowPoint, x + 0.008, s + 0.03, w - 0.016, 0.69 - s),
            paint(windowPoint(x, 0.73), windowPoint(x + w, 0.19), '#233c4a', '#75909d', '#c0d0d4')
          );
          line(windowPoint(x + w / 2, s), windowPoint(x + w / 2, 0.74), '#324a56', 1.1);
          line(windowPoint(x, s), windowPoint(x + w, s), '#eff3f2', 1.1);
        }
      }
      const inset = (p) => [p[0], p[1], p[2] - h * 0.1];
      poly([left, right, inset(right), inset(left)], '#566572');
      line(left, right, '#182d3b', 1.35);
    };
    if (north < 0) wall(deck[0], deck[1], true, true);
    else wall(deck[2], deck[3], false, false);
    if (east > 0) wall(deck[1], deck[2], false, false);
    else wall(deck[3], deck[0], true, false);

    if (normal <= 0) return;
    poly(
      deck,
      paint(
        deck[0],
        deck[2],
        elevated ? '#a3adb0' : '#596573',
        elevated ? '#e6e5de' : '#83909b',
        elevated ? '#c7cdd0' : '#647281'
      ),
      '#344654',
      1
    );
    const seams = Math.min(54, Math.max(5, Math.round(W / (elevated ? 2 : 0.52))));
    for (let j = 1; j < seams; j++) {
      const x = (W * j) / seams - half;
      line(roof(x, -model.deckDepth / 2), roof(x, model.deckDepth / 2), 'rgba(20,35,49,.26)', 1);
      line(
        roof(x + 0.028, -model.deckDepth / 2),
        roof(x + 0.028, model.deckDepth / 2),
        'rgba(255,255,255,.29)',
        0.65
      );
    }
    for (let i = 0; i < 4; i++) line(deck[i], deck[(i + 1) % 4], '#e2e7e6', 1.05);
  }
  if (!regional) drawBuilding();
  const rows = panelRows(model);
  if (north > 0) rows.reverse();
  if (normal > 0 || regional) {
    // Narrow contact shadows on the receiving roof plane.
    if (!regional) {
      ctx.save();
      path(deck, true);
      ctx.clip();
      for (const row of rows) {
        const y = row.y * Math.cos(slope) + row.z * Math.sin(slope);
        const w = row.n * model.w;
        const len = row.panelLength * (elevated ? Math.cos(row.angle) : 1);
        poly(
          quad(roof, -w / 2 + 0.06, y - 0.065, w + 0.035, len + 0.08 + high * 0.28),
          'rgba(13,30,40,.36)'
        );
      }
      ctx.restore();
    }
    for (const row of rows) drawRow(row);
  }

  function drawRow(row) {
    const { angle: a, panelWidth: w, panelLength: l, n } = row;
    const c = Math.cos(a),
      s = Math.sin(a);
    const [, , facing] = project([0, -s, c]);
    const total = n * model.w;
    const first = -total / 2;
    const point = (x, v, h = 0) => [x, row.y + v * c - h * s, row.z + lift + v * s + h * c];
    const size = grouped ? 1 : n;
    const frame = model.thickness;
    const rails = grouped ? [] : [l * 0.19, l * 0.81];
    for (const rail of rails) {
      line(point(first + 0.06, rail, -0.04), point(-first - 0.06, rail, -0.04), '#485962', 2.8);
      if (elevated) {
        for (let j = 0; j < n; j++) {
          const x = first + (j + 0.5) * w;
          const support = point(x, rail, -0.035);
          line([x, support[1], 0], support, '#3f4e59', 2.5);
          line([x, support[1], 0], point(x, l * 0.15, -0.035), '#98a4af', 1.1);
        }
      }
    }
    for (let k = 0; k < size; k++) {
      const j = east > 0 ? k : size - 1 - k;
      const x = first + j * w;
      const inset = grouped ? 0 : 0.012;
      const plane = (u, v, h = 0) =>
        point(x + inset + u * (w - inset * 2), inset + v * (l - inset * 2), h);
      const face = quad(plane, 0, 0, 1, 1);
      const lower = quad((u, v) => plane(u, v, -frame), 0, 0, 1, 1);
      if (facing <= 0) {
        poly(lower, '#c7d0d1', '#344957');
        line(lower[0], lower[2], '#6d7981');
        continue;
      }
      for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4;
        poly([face[i], face[next], lower[next], lower[i]], i === 0 ? '#243942' : '#7c939f');
      }
      const glass = paint(face[3], face[1], '#496477', '#152d42', '#0f2135', '#21384a');
      poly(face, glass, '#e0edf0', grouped ? 0.7 : 1.15);
      if (facing > 0.08) {
        const columns = grouped ? Math.min(n, 40) : w * scale > 18 ? 6 : 2;
        const cells = grouped ? 1 : l * scale > 48 ? 24 : 6;
        ctx.beginPath();
        const segment = (from, to) => {
          ctx.moveTo(...screen(from));
          ctx.lineTo(...screen(to));
        };
        for (let t = 1; t < columns; t++) segment(plane(t / columns, 0), plane(t / columns, 1));
        for (let t = 1; t < cells; t++) segment(plane(0, t / cells), plane(1, t / cells));
        ctx.strokeStyle = grouped ? 'rgba(230,240,247,.65)' : 'rgba(166,198,215,.48)';
        ctx.lineWidth = 0.5;
        ctx.stroke();
        if (!grouped) {
          line(plane(0, 0.5), plane(1, 0.5), 'rgba(233,237,238,.78)', 0.95);
          poly(
            [plane(0, 0.78), plane(0.44, 1), plane(1, 1), plane(1, 0.92), plane(0, 0.6)],
            'rgba(200,224,243,.09)'
          );
        }
      }
    }
  }
  if (azimuth !== null) drawCompass(ctx, heading, azimuth, width);
}

function drawCompass(ctx, heading, azimuth, width) {
  ctx.save();
  ctx.translate(width - 27, 26);
  ctx.fillStyle = 'rgba(255,255,255,.93)';
  ctx.strokeStyle = '#cbd6da';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, tau);
  ctx.fill();
  ctx.stroke();
  const a = ((heading + 180 - azimuth) * Math.PI) / 180;
  ctx.rotate(a);
  for (const col of ['#aa6400', '#8295a1']) {
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(4, 0);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.rotate(Math.PI);
  }
  ctx.translate(0, -14.6);
  ctx.rotate(-a);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 9px system-ui';
  ctx.fillStyle = '#182b36';
  ctx.fillText('N', 0, 0);
  ctx.restore();
}
