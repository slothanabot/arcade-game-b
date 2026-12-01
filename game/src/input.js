// Keyboard, mouse and touch input. One object owns every key and pointer
// state; the world reads it once per frame, never event handlers directly.
import { VIEW_W, VIEW_H } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const pointer = { x: VIEW_W / 2, y: VIEW_H - 140, active: false, down: false };

  function code(e) {
    return e.code || e.key;
  }

  function onKeyDown(e) {
    const c = code(e);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c)) e.preventDefault();
    if (!keys.has(c)) pressed.add(c);
    keys.add(c);
  }

  function onKeyUp(e) {
    keys.delete(code(e));
  }

  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((e.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  function onPointerDown(e) {
    const p = toGame(e);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    pointer.down = true;
    pressed.add('Pointer');
  }

  function onPointerMove(e) {
    if (!pointer.down) return;
    const p = toGame(e);
    pointer.x = p.x;
    pointer.y = p.y;
  }

  function onPointerUp() {
    pointer.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    isDown(...codes) {
      return codes.some((c) => keys.has(c));
    },
    wasPressed(...codes) {
      return codes.some((c) => pressed.has(c));
    },
    get pointer() {
      return pointer;
    },
    get moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
    get firing() {
      return keys.has('Space') || keys.has('KeyZ') || pointer.down;
    },
    endFrame() {
      pressed.clear();
    },
  };
}
