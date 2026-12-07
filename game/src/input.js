// The Last Light — input: mouse (click / right-click / hover) + keyboard.
// Converts page pixels to canvas pixels and hands events to main.js.

export function createInput(canvas, handlers) {
  let hover = { x: -1, y: -1 };

  function toCanvas(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('mousemove', (e) => {
    hover = toCanvas(e);
    handlers.onHover(hover.x, hover.y);
  });
  canvas.addEventListener('mouseleave', () => {
    hover = { x: -1, y: -1 };
    handlers.onHover(-1, -1);
  });

  canvas.addEventListener('mousedown', (e) => {
    const p = toCanvas(e);
    handlers.onPress(p.x, p.y);
    if (e.button === 0) handlers.onClick(p.x, p.y);
    else if (e.button === 2) handlers.onRightClick(p.x, p.y);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') handlers.onKey('mute');
    else if (e.key === 'h' || e.key === 'H') handlers.onKey('help');
    else if (e.key === ' ') { handlers.onKey('hotspots'); e.preventDefault(); }
    else if (e.key === 'Escape') handlers.onKey('escape');
    else if (e.key === 'l' || e.key === 'L') handlers.onKey('verb');
  });

  return {
    hover: () => hover,
  };
}
