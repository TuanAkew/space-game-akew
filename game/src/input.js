// Keyboard and mouse: thrust with WASD/arrows, brake, scan, dock, choose.
export function makeInput(canvas, onAction) {
  const input = { up: false, down: false, left: false, right: false, brake: false };
  const keys = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'brake', ShiftRight: 'brake', KeyB: 'brake',
  };
  addEventListener('keydown', (e) => {
    if (keys[e.code]) { input[keys[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Space') { onAction('scan'); e.preventDefault(); }
    if (e.code === 'KeyE' || e.code === 'Enter') onAction('dock');
    if (e.code === 'Escape') onAction('undock');
    if (e.code === 'KeyR') onAction('restart');
    const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7'].indexOf(e.code);
    if (digit >= 0) onAction('choose', digit);
  });
  addEventListener('keyup', (e) => { if (keys[e.code]) input[keys[e.code]] = false; });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    onAction('click', { x: ((e.clientX - rect.left) / rect.width) * 1280, y: ((e.clientY - rect.top) / rect.height) * 720 });
  });
  return input;
}
