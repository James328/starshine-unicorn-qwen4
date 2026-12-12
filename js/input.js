// input.js — player controls: keyboard, mouse (pointer lock), and touch.
// Exposes a per-frame "poll" that main.js consumes each tick.

const Input = (() => {
  const keys = Object.create(null);
  let shootQueue = 0;
  let lookDX = 0;        // accumulated horizontal look (radians, pre-scaled)
  let stickX = 0;        // virtual joystick axes (-1..1)
  let stickY = 0;

  let canvas = null;
  let running = () => true;
  let onToggleMute = null;
  let onRestart = null;
  let onToggleCamera = null;

  const isTouchDevice = () =>
    'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;

  function init(opts) {
    canvas = opts.canvas;
    running = opts.isRunning || (() => true);
    onToggleMute = opts.onToggleMute;
    onRestart = opts.onRestart;
    onToggleCamera = opts.onToggleCamera;

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', () => {
      for (const k of Object.keys(keys)) keys[k] = false;
    });

    // Mouse look + click to shoot (desktop).
    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (!running()) return;
      if (document.pointerLockElement !== canvas) {
        canvas.requestPointerLock();
      } else {
        shootQueue++;
      }
    });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === canvas) {
        lookDX += e.movementX * 0.0022; // low sensitivity, per the README
      }
    });

    if (isTouchDevice()) setupTouch();
  }

  function onKeyDown(e) {
    if (e.repeat) {
      if (e.code === 'Space') e.preventDefault();
      return;
    }
    keys[e.code] = true;

    if (e.code === 'Space') {
      e.preventDefault();
      if (running()) shootQueue++;
    } else if (e.code === 'KeyM') {
      if (onToggleMute) onToggleMute();
    } else if (e.code === 'KeyR') {
      if (onRestart) onRestart();
    } else if (e.code === 'KeyV') {
      if (onToggleCamera) onToggleCamera();
    } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown' ||
               e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    keys[e.code] = false;
  }

  // ------------------------------------------------------------- touch UI

  function setupTouch() {
    const controls = document.getElementById('touch-controls');
    const stickZone = document.getElementById('touch-stick-zone');
    const stick = document.getElementById('touch-stick');
    const lookZone = document.getElementById('touch-look-zone');
    const shootBtn = document.getElementById('touch-shoot');
    if (!controls || !stickZone || !stick || !lookZone || !shootBtn) return;

    controls.classList.remove('hidden');

    // Virtual joystick: drag inside the zone to walk/strafe.
    const RADIUS = 44;
    let stickTouchId = null;

    const stickCenter = () => {
      const r = stickZone.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };

    stickZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      stickTouchId = t.identifier;
      moveStick(t);
    }, { passive: false });

    stickZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === stickTouchId) moveStick(t);
      }
    }, { passive: false });

    const endStick = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === stickTouchId) {
          stickTouchId = null;
          stickX = 0;
          stickY = 0;
          stick.style.transform = 'translate(0px, 0px)';
        }
      }
    };
    stickZone.addEventListener('touchend', endStick);
    stickZone.addEventListener('touchcancel', endStick);

    function moveStick(t) {
      const c = stickCenter();
      let dx = t.clientX - c.x;
      let dy = t.clientY - c.y;
      const d = Math.hypot(dx, dy);
      if (d > RADIUS) {
        dx = (dx / d) * RADIUS;
        dy = (dy / d) * RADIUS;
      }
      stick.style.transform = `translate(${dx}px, ${dy}px)`;
      stickX = dx / RADIUS;
      stickY = -dy / RADIUS; // up = forward
    }

    // Right side drag = look around.
    let lookTouchId = null;
    let lastLookX = 0;

    lookZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      lookTouchId = t.identifier;
      lastLookX = t.clientX;
    }, { passive: false });

    lookZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) {
          lookDX += (t.clientX - lastLookX) * 0.006;
          lastLookX = t.clientX;
        }
      }
    }, { passive: false });

    const endLook = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) lookTouchId = null;
      }
    };
    lookZone.addEventListener('touchend', endLook);
    lookZone.addEventListener('touchcancel', endLook);

    // Big star button = shoot.
    shootBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (running()) shootQueue++;
    }, { passive: false });
    shootBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (running()) shootQueue++;
    });

    // Optional camera button: swaps between horn view and chase camera.
    const camBtn = document.getElementById('touch-camera');
    if (camBtn && onToggleCamera) {
      camBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        onToggleCamera();
      }, { passive: false });
      camBtn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        onToggleCamera();
      });
    }
  }

  // -------------------------------------------------------------- per-frame

  // Returns this frame's control state and clears one-shot accumulators.
  function poll() {
    let moveX = 0; // strafe: -1 left .. +1 right
    let moveY = 0; // forward: -1 back .. +1 forward
    let turn = 0;  // keyboard turn: -1 left .. +1 right

    if (keys['KeyW'] || keys['ArrowUp']) moveY += 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveY -= 1;
    if (keys['KeyA']) moveX -= 1;
    if (keys['KeyD']) moveX += 1;
    if (keys['ArrowLeft']) turn -= 1;
    if (keys['ArrowRight']) turn += 1;

    // Blend in the virtual joystick.
    if (stickX || stickY) {
      moveX += stickX;
      moveY += stickY;
    }

    const out = {
      moveX: Math.max(-1, Math.min(1, moveX)),
      moveY: Math.max(-1, Math.min(1, moveY)),
      turn,
      lookDX,
      shots: shootQueue,
    };
    lookDX = 0;
    shootQueue = 0;
    return out;
  }

  function releasePointerLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  return { init, poll, releasePointerLock, isTouchDevice };
})();