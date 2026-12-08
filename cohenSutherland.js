(() => {
  const canvas = document.querySelector('#drawingCanvas');
  const ctx = canvas.getContext('2d');
  const wrap = document.querySelector('#canvasWrap');
  const showCodes = document.querySelector('#showCodes');
  const lines = [];
  let current = null;
  let bounds = { left: 0, top: 0, right: 0, bottom: 0 };
  const OUT = { TOP: 8, BOTTOM: 4, RIGHT: 2, LEFT: 1 };
  const colors = { accepted: '#22966b', clipped: '#d3a62d', rejected: '#e05e55' };

  function resize() {
    const rect = wrap.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const insetX = rect.width * .18;
    const insetY = rect.height * .18;
    bounds = { left: insetX, right: rect.width - insetX, top: insetY, bottom: rect.height - insetY };
    redraw();
  }

  function code(p) {
    let c = 0;
    if (p.y < bounds.top) c |= OUT.TOP;
    else if (p.y > bounds.bottom) c |= OUT.BOTTOM;
    if (p.x > bounds.right) c |= OUT.RIGHT;
    else if (p.x < bounds.left) c |= OUT.LEFT;
    return c;
  }

  function clip(a, b) {
    let x0 = a.x, y0 = a.y, x1 = b.x, y1 = b.y;
    let c0 = code({ x: x0, y: y0 }), c1 = code({ x: x1, y: y1 });
    const original = [c0, c1];
    let accepted = false;
    for (let i = 0; i < 12; i++) {
      if (!(c0 | c1)) { accepted = true; break; }
      if (c0 & c1) break;
      const outside = c0 || c1;
      let x, y;
      if (outside & OUT.TOP) { y = bounds.top; x = x0 + (x1 - x0) * (bounds.top - y0) / (y1 - y0); }
      else if (outside & OUT.BOTTOM) { y = bounds.bottom; x = x0 + (x1 - x0) * (bounds.bottom - y0) / (y1 - y0); }
      else if (outside & OUT.RIGHT) { x = bounds.right; y = y0 + (y1 - y0) * (bounds.right - x0) / (x1 - x0); }
      else { x = bounds.left; y = y0 + (y1 - y0) * (bounds.left - x0) / (x1 - x0); }
      if (outside === c0) { x0 = x; y0 = y; c0 = code({ x, y }); }
      else { x1 = x; y1 = y; c1 = code({ x, y }); }
    }
    return { accepted, original, a: { x: x0, y: y0 }, b: { x: x1, y: y1 }, status: accepted ? (original[0] || original[1] ? 'clipped' : 'accepted') : 'rejected' };
  }

  function drawLine(p, q, color, width, dash = []) {
    ctx.beginPath(); ctx.setLineDash(dash); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]);
  }

  function point(p, color) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.stroke();
  }

  function drawSegment(item) {
    const result = clip(item.a, item.b);
    const color = colors[result.status];
    // The source segment remains visible so rejected and clipped portions can be compared.
    drawLine(item.a, item.b, color, 1.8, result.status === 'clipped' ? [5, 4] : []);
    if (result.accepted) {
      drawLine(result.a, result.b, color, 3.2);
      if (result.status === 'clipped') {
        if (result.original[0]) point(result.a, color);
        if (result.original[1]) point(result.b, color);
      }
    }
    if (showCodes.checked) {
      label(item.a, result.original[0], -10);
      label(item.b, result.original[1], 14);
    }
  }

  function label(p, c, dy) {
    const text = c.toString(2).padStart(4, '0');
    ctx.font = '10px "DM Mono", monospace';
    const x = Math.max(3, Math.min(canvas.clientWidth - 39, p.x + 6));
    const y = Math.max(12, Math.min(canvas.clientHeight - 3, p.y + dy));
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(x - 3, y - 9, 36, 14);
    ctx.fillStyle = '#526159'; ctx.fillText(text, x, y + 1);
  }

  function redraw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(236,246,239,.48)'; ctx.fillRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
    ctx.strokeStyle = '#72a98a'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
    ctx.strokeRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top); ctx.setLineDash([]);
    lines.forEach(drawSegment);
    if (current) drawSegment(current);
    updateCounts(); updateActiveRegions();
  }

  function updateCounts() {
    const counts = { accepted: 0, clipped: 0, rejected: 0 };
    [...lines, ...(current ? [current] : [])].forEach(item => counts[clip(item.a, item.b).status]++);
    document.querySelector('#acceptedCount').textContent = counts.accepted;
    document.querySelector('#clippedCount').textContent = counts.clipped;
    document.querySelector('#rejectedCount').textContent = counts.rejected;
    const n = lines.length;
    document.querySelector('#lineCount').textContent = `${n} ${n === 1 ? 'segmento' : 'segmentos'}`;
  }

  function updateActiveRegions() {
    document.querySelectorAll('.region-cell[data-region]').forEach(el => el.classList.remove('active'));
    if (!current) return;
    [current.a, current.b].forEach(p => {
      const c = code(p); let key = '';
      if (c & OUT.TOP) key += 't'; else if (c & OUT.BOTTOM) key += 'b';
      if (c & OUT.LEFT) key += 'l'; else if (c & OUT.RIGHT) key += 'r';
      if (key) document.querySelector(`.region-cell[data-region="${key}"]`)?.classList.add('active');
    });
  }

  function position(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    const p = position(event); current = { a: p, b: p }; redraw();
  });
  canvas.addEventListener('pointermove', event => {
    if (!current) return;
    current.b = position(event); redraw();
  });
  canvas.addEventListener('pointerup', event => {
    if (!current) return;
    current.b = position(event);
    if (Math.hypot(current.b.x - current.a.x, current.b.y - current.a.y) > 3) lines.push(current);
    current = null; redraw();
  });
  canvas.addEventListener('pointercancel', () => { current = null; redraw(); });
  document.querySelector('#clearButton').addEventListener('click', () => { lines.length = 0; current = null; redraw(); });
  showCodes.addEventListener('change', redraw);
  new ResizeObserver(resize).observe(wrap);
  resize();
})();
