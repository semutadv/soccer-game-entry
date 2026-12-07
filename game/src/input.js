// Golden Boot Club — keyboard and mouse input.
// Keys: WASD or arrows to move, Space/K to shoot, X/J to pass, M to mute,
// Enter to start again at full time. The mouse aims: left click shoots
// toward the click point, right click passes to the best teammate.
// The state object is plain data so world.js can consume it without DOM.

export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    // Edge-triggered actions: the game loop reads and clears them.
    shootPressed: false,
    passPressed: false,
    mouseShoot: null, // {x, y} in logical pitch coordinates, or null.
    mousePass: null,
    restartPressed: false,
    muted: false,
  };
}

const MOVE_KEYS = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

export function attachInput(input, canvas, toLogical) {
  function onKeyDown(e) {
    if (e.repeat) return;
    const dir = MOVE_KEYS[e.code];
    if (dir) {
      input[dir] = true;
      e.preventDefault();
      return;
    }
    if (e.code === 'Space' || e.code === 'KeyK') {
      input.shootPressed = true;
      e.preventDefault();
    } else if (e.code === 'KeyX' || e.code === 'KeyJ') {
      input.passPressed = true;
    } else if (e.code === 'KeyM') {
      input.muted = !input.muted;
    } else if (e.code === 'Enter') {
      input.restartPressed = true;
    }
  }

  function onKeyUp(e) {
    const dir = MOVE_KEYS[e.code];
    if (dir) input[dir] = false;
  }

  function onMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const point = toLogical(e.clientX - rect.left, e.clientY - rect.top);
    if (e.button === 0) input.mouseShoot = point;
    else if (e.button === 2) input.mousePass = point;
    e.preventDefault();
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('contextmenu', onContextMenu);

  return function detach() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('mousedown', onMouseDown);
    canvas.removeEventListener('contextmenu', onContextMenu);
  };
}

// After each update, clear the one-shot actions so they fire exactly once.
export function clearEdges(input) {
  input.shootPressed = false;
  input.passPressed = false;
  input.restartPressed = false;
}
