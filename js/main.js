// main.js — Starshine Unicorn game logic and loop.
// A cozy DOOM-style shooter: you are a unicorn, shooting stars from your horn
// to pop six fluffy rainbows floating around a candy garden. 🦄⭐🌈

(() => {
  // ------------------------------------------------------------------- DOM
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const startScreen = document.getElementById('start-screen');
  const winScreen = document.getElementById('win-screen');
  const hud = document.getElementById('hud');
  const startButton = document.getElementById('start-button');
  const againButton = document.getElementById('again-button');
  const winStats = document.getElementById('win-stats');
  const trackerEl = document.getElementById('rainbow-tracker');
  const starsShotsEl = document.getElementById('stars-shots');
  const timerEl = document.getElementById('timer');
  const muteIndicator = document.getElementById('mute-indicator');
  const toastEl = document.getElementById('toast');
  const levelChipsEl = document.getElementById('level-chips');
  const winBestEl = document.getElementById('win-best');
  const nextButton = document.getElementById('next-button');

  // ------------------------------------------------------------------- map
  // Tile characters: # candy wall · 1 cloud wall · 2 mint wall · 3 lavender
  // wall · 4 lemonade wall · . grass. Each level remaps tiles to wall
  // textures through its `textures` array (tile t uses textures[t - 1]).

  const CHAR_TO_TILE = { '#': 1, '.': 0, '1': 2, '2': 3, '3': 4, '4': 5 };

  const LEVELS = [
    {
      name: 'Candy Garden',
      emoji: '🍬',
      mapRows: [
        '########################',
        '#......................#',
        '#.11................11.#',
        '#.11................11.#',
        '#......................#',
        '#...2222........2222...#',
        '#...2..............2...#',
        '#...2..............2...#',
        '#...2222........2222...#',
        '#......................#',
        '#..3................3..#',
        '#.....3333....3333.....#',
        '#.....3..........3.....#',
        '#.....3..........3.....#',
        '#.....3333....3333.....#',
        '#..3................3..#',
        '#.22................22.#',
        '#......................#',
        '#...1111........1111...#',
        '#...1..............1...#',
        '#...1111........1111...#',
        '#......................#',
        '#..........22..........#',
        '########################',
      ],
      textures: [0, 1, 2, 3, 4],
      sky: { top: [108, 176, 240], bottom: [255, 226, 240] },
      floor: { a: [126, 200, 84], b: [146, 214, 100], haze: [205, 236, 195] },
      start: { x: 12, y: 12, angle: -Math.PI / 2 },
      spots: [
        [4.5, 1.5], [19.5, 1.5],
        [1.5, 11.5], [22.5, 11.5],
        [4.5, 21.5], [19.5, 21.5],
      ],
      speed: 0.45,
    },
    {
      name: 'Cloud Meadow',
      emoji: '☁️',
      mapRows: [
        '########################',
        '#......................#',
        '#..222............222..#',
        '#..222............222..#',
        '#......................#',
        '#...333333....333333...#',
        '#......................#',
        '#.2..................2.#',
        '#.2..................2.#',
        '#......................#',
        '#.....2222....2222.....#',
        '#......................#',
        '#......................#',
        '#.....2222....2222.....#',
        '#......................#',
        '#.2..................2.#',
        '#.2..................2.#',
        '#......................#',
        '#...333333....333333...#',
        '#......................#',
        '#..222............222..#',
        '#..222............222..#',
        '#......................#',
        '########################',
      ],
      textures: [0, 1, 1, 2, 2],
      sky: { top: [167, 139, 250], bottom: [255, 214, 232] },
      floor: { a: [110, 205, 170], b: [134, 222, 190], haze: [206, 240, 228] },
      start: { x: 12, y: 12, angle: -Math.PI / 2 },
      spots: [
        [2.5, 2.5], [21.5, 2.5],
        [2.5, 21.5], [21.5, 21.5],
        [12, 1.5], [12, 22.5], [1.5, 12],
      ],
      speed: 0.55,
    },
    {
      name: 'Lemon Drop Grove',
      emoji: '🍋',
      mapRows: [
        '########################',
        '#......................#',
        '#.11................11.#',
        '#......................#',
        '#...4444..4444..4444...#',
        '#......................#',
        '#......................#',
        '#..22..............22..#',
        '#......................#',
        '#......................#',
        '#......................#',
        '#...1111..1111..1111...#',
        '#......................#',
        '#......................#',
        '#..22..............22..#',
        '#......................#',
        '#......................#',
        '#...4444..4444..4444...#',
        '#......................#',
        '#.11................11.#',
        '#......................#',
        '#......................#',
        '#......................#',
        '########################',
      ],
      textures: [0, 0, 1, 3, 4],
      sky: { top: [96, 205, 235], bottom: [255, 244, 180] },
      floor: { a: [148, 208, 88], b: [170, 226, 110], haze: [226, 245, 190] },
      start: { x: 12, y: 12, angle: -Math.PI / 2 },
      spots: [
        [1.5, 1.5], [22.5, 1.5],
        [1.5, 22.5], [22.5, 22.5],
        [12, 1.5], [12, 22.5],
        [6.5, 12],
      ],
      speed: 0.65,
    },
    {
      name: 'Twinkle Twilight',
      emoji: '🌙',
      mapRows: [
        '########################',
        '#......................#',
        '#...11....22....11.....#',
        '#...11....22....11.....#',
        '#......................#',
        '#..2222..........3333..#',
        '#......................#',
        '#......................#',
        '#....3333....2222......#',
        '#......................#',
        '#......................#',
        '#......1111....4444....#',
        '#......................#',
        '#......................#',
        '#....4444....3333......#',
        '#......................#',
        '#......................#',
        '#..3333..........2222..#',
        '#......................#',
        '#.....11....22....11...#',
        '#.....11....22....11...#',
        '#......................#',
        '#......................#',
        '########################',
      ],
      textures: [5, 6, 5, 6, 3],
      sky: { top: [86, 92, 178], bottom: [255, 186, 208] },
      floor: { a: [92, 160, 140], b: [112, 182, 160], haze: [186, 224, 208] },
      start: { x: 12, y: 12, angle: -Math.PI / 2 },
      spots: [
        [2.5, 2.5], [21.5, 2.5],
        [2.5, 21.5], [21.5, 21.5],
        [12, 2.5], [12, 21.5], [2.5, 12], [21.5, 12],
      ],
      speed: 0.6,
    },
  ];

  function levelTheme(level) {
    return {
      skyTop: level.sky.top,
      skyBottom: level.sky.bottom,
      floorA: level.floor.a,
      floorB: level.floor.b,
      floorHaze: level.floor.haze,
      textures: level.textures,
    };
  }

  function buildWorld(level) {
    const grid = level.mapRows.map((row) =>
      row.split('').map((ch) => CHAR_TO_TILE[ch] != null ? CHAR_TO_TILE[ch] : 0)
    );
    return { grid, w: grid[0].length, h: grid.length };
  }

  let world = buildWorld(LEVELS[0]);
  Raycaster.init(canvas, world, levelTheme(LEVELS[0]));

  // ----------------------------------------------------------- game state
  const RAINBOW_COLORS = ['#ff9aa2', '#ffbe78', '#ffe98a', '#a4e08c', '#96cdff', '#d6b0ff'];

  let state = 'start'; // 'start' | 'playing' | 'won'
  let currentLevel = 0;   // level being played
  let selectedLevel = 0;  // level highlighted on the start screen
  let player = { x: LEVELS[0].start.x, y: LEVELS[0].start.y, angle: LEVELS[0].start.angle };
  let thirdPerson = false; // V key: chase camera behind the unicorn
  let rainbows = [];
  let stars = [];
  let particles = [];
  let shotsFired = 0;
  let poppedCount = 0;
  let elapsed = 0;
  let time = 0;
  let shootCooldown = 0;
  let recoil = 0;
  let walkPhase = 0;
  let moving = false;
  let toastTimer = null;

  let cssW = 320;
  let cssH = 180;

  // ---------------------------------------------------------------- helpers

  function solidAt(x, y) {
    const row = world.grid[Math.floor(y)];
    if (!row) return true;
    const t = row[Math.floor(x)];
    return t === undefined || t > 0;
  }

  function collides(x, y, r) {
    return solidAt(x - r, y - r) || solidAt(x + r, y - r) ||
           solidAt(x - r, y + r) || solidAt(x + r, y + r);
  }

  function resetGame() {
    const level = LEVELS[currentLevel];
    world = buildWorld(level);
    Raycaster.setWorld(world, levelTheme(level));
    player = { x: level.start.x, y: level.start.y, angle: level.start.angle };
    rainbows = level.spots.map(([x, y], i) => ({
      x, y,
      phase: Math.random() * Math.PI * 2,
      speed: level.speed + (i % 3) * 0.08,
      alive: true,
    }));
    stars = [];
    particles = [];
    shotsFired = 0;
    poppedCount = 0;
    elapsed = 0;
    shootCooldown = 0;
    recoil = 0;
    walkPhase = 0;
    buildPips();
    updateHud(true);
  }

  function buildPips() {
    trackerEl.innerHTML = '';
    const count = LEVELS[currentLevel].spots.length;
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'rainbow-pip';
      span.textContent = '🌈';
      trackerEl.appendChild(span);
    }
  }

  function refreshPips() {
    const pips = trackerEl.children;
    for (let i = 0; i < pips.length; i++) {
      pips[i].classList.toggle('popped', i < poppedCount);
    }
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 1900);
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  // ---------------------------------------------------------- high scores
  // Best time (and best accuracy) per level, kept in Local Storage.
  // Everything is wrapped in try/catch: private browsing or locked-down
  // file:// contexts simply don't persist scores — the game still plays.

  const SCORE_KEY = 'starshine-unicorn-scores-v1';

  function loadScores() {
    try {
      const raw = localStorage.getItem(SCORE_KEY);
      const data = raw ? JSON.parse(raw) : null;
      return data && typeof data === 'object' && data.levels && typeof data.levels === 'object'
        ? data.levels
        : {};
    } catch (e) {
      return {};
    }
  }

  function saveScores() {
    try {
      localStorage.setItem(SCORE_KEY, JSON.stringify({ levels: scores }));
    } catch (e) { /* ignore — scores just won't persist */ }
  }

  let scores = loadScores();

  // Records a finished run. Returns true when it beat the best time.
  function recordScore(levelIndex, timeSec, accuracy) {
    const key = String(levelIndex);
    const prev = scores[key];
    const isNewBest = !prev || timeSec < prev.time;
    scores[key] = {
      time: isNewBest ? timeSec : prev.time,
      accuracy: Math.max(accuracy, prev ? prev.accuracy || 0 : 0),
    };
    saveScores();
    return isNewBest;
  }

  // -------------------------------------------------------------- effects

  function spawnBurst(x, y, z, count, colors, spread = 2.6) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.6 + Math.random() * spread;
      particles.push({
        x, y, z,
        vx: Math.cos(a) * sp * 0.5,
        vy: Math.sin(a) * sp * 0.5,
        vz: 0.6 + Math.random() * 1.8,
        life: 0.7 + Math.random() * 0.5,
        maxLife: 1.2,
        size: 2 + Math.random() * 3.5,
        color: colors[(Math.random() * colors.length) | 0],
      });
    }
  }

  function popRainbow(r) {
    r.alive = false;
    poppedCount++;
    spawnBurst(r.x, r.y, 0.35, 34, RAINBOW_COLORS.concat('#ffffff', '#fff3a0'));
    Sound.pop();
    refreshPips();
    if (poppedCount >= rainbows.length) {
      winGame();
    } else {
      const left = rainbows.length - poppedCount;
      toast(`Popped! ${left} rainbow${left === 1 ? '' : 's'} to go! 🌈`);
    }
  }

  function hugRainbow(r) {
    // A rainbow that reaches you gives you a sparkly hug, then floats away
    // to a far-off spot. No losing in this garden — only hugs!
    spawnBurst(player.x, player.y, 0.5, 16, ['#ffffff', '#ffd6ea', '#fff3a0'], 1.6);
    Sound.hug();
    toast('A rainbow gave you a hug! 💖');
    // Teleport somewhere far from the player.
    const spots = LEVELS[currentLevel].spots;
    for (let tries = 0; tries < 40; tries++) {
      const [sx, sy] = spots[(Math.random() * spots.length) | 0];
      const jx = sx + (Math.random() - 0.5) * 1.2;
      const jy = sy + (Math.random() - 0.5) * 1.2;
      const d = Math.hypot(jx - player.x, jy - player.y);
      if (d > 7 && !solidAt(jx, jy)) {
        r.x = jx;
        r.y = jy;
        r.phase = Math.random() * Math.PI * 2;
        return;
      }
    }
    // Last resort: the first open spot near an edge, however close.
    const candidates = [
      [2.5, 2.5], [world.w - 2.5, 2.5], [2.5, world.h - 2.5], [world.w - 2.5, world.h - 2.5],
      [world.w / 2, 1.5], [world.w / 2, world.h - 1.5], [1.5, world.h / 2], [world.w - 1.5, world.h / 2],
    ];
    for (const [cx, cy] of candidates) {
      if (!solidAt(cx, cy)) {
        r.x = cx;
        r.y = cy;
        return;
      }
    }
  }

  function fireStar() {
    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    stars.push({
      x: player.x + dirX * 0.4,
      y: player.y + dirY * 0.4,
      vx: dirX * 7,
      vy: dirY * 7,
      rot: Math.random() * Math.PI * 2,
      trail: [],
      life: 3,
      trailTimer: 0,
    });
    shotsFired++;
    recoil = 1;
    Sound.shoot();
    updateHud();
  }

  function winGame() {
    state = 'won';
    Sound.stopMusic(); // the win jingle gets the stage
    Sound.win();
    Input.releasePointerLock();
    // Celebratory confetti floating around the player.
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 1 + Math.random() * 2.5;
      spawnBurst(
        player.x + Math.cos(a) * d,
        player.y + Math.sin(a) * d,
        0.3 + Math.random() * 0.5,
        14, RAINBOW_COLORS.concat('#ffffff')
      );
    }
    const acc = shotsFired > 0 ? Math.round((poppedCount / shotsFired) * 100) : 100;
    const isNewBest = recordScore(currentLevel, elapsed, acc);
    winStats.textContent = `Time: ${formatTime(elapsed)} · Stars shot: ${shotsFired} · Pop accuracy: ${acc}%`;
    const best = scores[String(currentLevel)];
    winBestEl.textContent = isNewBest
      ? `🏆 New best time for ${LEVELS[currentLevel].name}!`
      : (best ? `Best time here: ${formatTime(best.time)}` : '');
    winBestEl.classList.toggle('hidden', !winBestEl.textContent);
    nextButton.classList.toggle('hidden', currentLevel + 1 >= LEVELS.length);
    winScreen.classList.remove('hidden');
    hud.classList.add('hidden');
  }

  // ---------------------------------------------------------------- update

  function update(dt) {
    elapsed += dt;
    const ctrl = Input.poll();

    // --- player turn & move ---
    player.angle += ctrl.turn * 2.3 * dt + ctrl.lookDX;
    let mx = ctrl.moveX;
    let my = ctrl.moveY;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    moving = len > 0.15;

    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    const speed = 2.7;
    const vx = (dirX * my - dirY * mx) * speed;
    const vy = (dirY * my + dirX * mx) * speed;
    if (!collides(player.x + vx * dt, player.y, 0.28)) player.x += vx * dt;
    if (!collides(player.x, player.y + vy * dt, 0.28)) player.y += vy * dt;
    if (moving) walkPhase += dt * 9;

    // --- shooting ---
    shootCooldown -= dt;
    if (ctrl.shots > 0 && shootCooldown <= 0 && stars.length < 8) {
      fireStar();
      shootCooldown = 0.22;
    }
    recoil = Math.max(0, recoil - dt * 4);

    // --- stars ---
    for (let i = stars.length - 1; i >= 0; i--) {
      const s = stars[i];
      s.trailTimer -= dt;
      if (s.trailTimer <= 0) {
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 7) s.trail.shift();
        s.trailTimer = 0.035;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;

      let dead = s.life <= 0;
      if (!dead && solidAt(s.x, s.y)) {
        spawnBurst(s.x - s.vx * dt, s.y - s.vy * dt, 0.5, 7, ['#fff3a0', '#ffffff'], 1.2);
        Sound.tink();
        dead = true;
      }
      if (!dead) {
        for (const r of rainbows) {
          if (!r.alive) continue;
          const dx = s.x - r.x;
          const dy = s.y - r.y;
          if (dx * dx + dy * dy < 0.55 * 0.55) {
            popRainbow(r);
            dead = true;
            break;
          }
        }
      }
      if (dead) stars.splice(i, 1);
    }

    // --- rainbows float toward you ---
    for (const r of rainbows) {
      if (!r.alive) continue;
      const dx = player.x - r.x;
      const dy = player.y - r.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.85) {
        hugRainbow(r);
        continue;
      }
      let ang = Math.atan2(dy, dx) + Math.sin(time * 1.3 + r.phase) * 0.55;
      const tryAngles = [ang, ang + 0.7, ang - 0.7, ang + 1.5, ang - 1.5, ang + Math.PI];
      for (const ta of tryAngles) {
        const nx = r.x + Math.cos(ta) * r.speed * dt;
        const ny = r.y + Math.sin(ta) * r.speed * dt;
        if (!collides(nx, ny, 0.25)) {
          r.x = nx;
          r.y = ny;
          break;
        }
      }
    }

    updateHud();
  }

  function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vz -= 2.2 * dt; // gentle gravity
      if (p.z < 0.05) { p.z = 0.05; p.vz = Math.abs(p.vz) * 0.4; }
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  // ------------------------------------------------------------------- HUD

  let lastHudStars = -1;
  let lastHudTime = '';
  function updateHud(force) {
    if (force || shotsFired !== lastHudStars) {
      starsShotsEl.textContent = shotsFired;
      lastHudStars = shotsFired;
    }
    const t = formatTime(elapsed);
    if (force || t !== lastHudTime) {
      timerEl.textContent = t;
      lastHudTime = t;
    }
  }

  // ------------------------------------------------------------------ draw

  function resize() {
    const ww = window.innerWidth;
    const wh = window.innerHeight;
    let w = ww;
    let h = (ww * 9) / 16;
    if (h > wh) {
      h = wh;
      w = (wh * 16) / 9;
    }
    cssW = Math.max(1, Math.floor(w));
    cssH = Math.max(1, Math.floor(h));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawParticles(cam) {
    const s = cssW / Raycaster.WIDTH;
    for (const p of particles) {
      const pr = Raycaster.project(p.x, p.y, p.z, cam || player);
      if (!pr) continue;
      const a = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(pr.x * s, pr.y * s, Math.max(1, p.size * s * a), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // The unicorn view model: back of a cute head with a big spiral horn,
  // bobbing as you walk and glowing when a star is fired.
  function drawUnicornViewModel() {
    const s = cssH / 270;
    const cx = cssW / 2;
    const bob = Math.sin(walkPhase) * (moving ? 6 : 1.6) * s;
    const kick = recoil * 16 * s;
    const baseY = cssH + 26 * s + bob + kick;

    // Mane puffs peeking from behind.
    const mane = [
      [cx - 74 * s, baseY - 2 * s, 26 * s, '#ffb9d9'],
      [cx + 74 * s, baseY - 2 * s, 26 * s, '#d9c7ff'],
      [cx - 48 * s, baseY - 16 * s, 20 * s, '#ffe9a8'],
      [cx + 48 * s, baseY - 16 * s, 20 * s, '#b8f2d8'],
    ];
    for (const [x, y, r, col] of mane) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ears.
    const ear = (side) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(cx + side * 30 * s, baseY - 34 * s);
      ctx.quadraticCurveTo(cx + side * 44 * s, baseY - 74 * s, cx + side * 52 * s, baseY - 30 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffc2dd';
      ctx.beginPath();
      ctx.moveTo(cx + side * 36 * s, baseY - 38 * s);
      ctx.quadraticCurveTo(cx + side * 45 * s, baseY - 62 * s, cx + side * 48 * s, baseY - 36 * s);
      ctx.closePath();
      ctx.fill();
    };
    ear(-1);
    ear(1);

    // Head (back of it, mostly below the screen edge).
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 16 * s, 88 * s, 62 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(214, 176, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 30 * s, 70 * s, 40 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Horn with spiral stripes.
    const hornBaseY = baseY - 24 * s;
    const hornTipY = baseY - 168 * s;
    const hornW = 15 * s;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - hornW, hornBaseY);
    ctx.quadraticCurveTo(cx - hornW * 0.55, (hornBaseY + hornTipY) / 2, cx, hornTipY);
    ctx.quadraticCurveTo(cx + hornW * 0.55, (hornBaseY + hornTipY) / 2, cx + hornW, hornBaseY);
    ctx.closePath();
    const hornGrad = ctx.createLinearGradient(cx - hornW, 0, cx + hornW, 0);
    hornGrad.addColorStop(0, '#f7c98b');
    hornGrad.addColorStop(0.5, '#fff3d0');
    hornGrad.addColorStop(1, '#f0b96e');
    ctx.fillStyle = hornGrad;
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = 'rgba(226, 158, 92, 0.85)';
    ctx.lineWidth = 3.4 * s;
    for (let i = 0; i < 7; i++) {
      const y = hornBaseY - i * 22 * s;
      ctx.beginPath();
      ctx.moveTo(cx - hornW * 1.4, y + 9 * s);
      ctx.lineTo(cx + hornW * 1.4, y - 5 * s);
      ctx.stroke();
    }
    ctx.restore();

    // Glowing star at the horn tip (brighter right after firing).
    const glowR = (20 + recoil * 22) * s;
    const gx = cx;
    const gy = hornTipY;
    const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, glowR);
    glow.addColorStop(0, `rgba(255, 246, 190, ${0.75 + recoil * 0.25})`);
    glow.addColorStop(0.5, `rgba(255, 226, 120, ${0.35 + recoil * 0.3})`);
    glow.addColorStop(1, 'rgba(255, 226, 120, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(gx, gy, glowR, 0, Math.PI * 2);
    ctx.fill();

    if (recoil > 0.25) {
      // Little flash star right after a shot.
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(time * 5);
      ctx.fillStyle = `rgba(255, 250, 210, ${recoil})`;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const rr = k % 2 === 0 ? 14 * s * recoil + 4 * s : 6 * s * recoil + 2 * s;
        const a = (Math.PI / 5) * k - Math.PI / 2;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function draw(dt) {
    // In third person the world is rendered from a chase camera behind the
    // player, and the unicorn themself becomes a world-space sprite.
    const cam = thirdPerson ? smoothChaseCamera(dt) : player;

    // Build the sprite list (alive rainbows + in-flight stars) and render
    // the pseudo-3D world into the raycaster's buffer.
    const sprites = [];
    for (const r of rainbows) {
      if (r.alive) sprites.push({ kind: 'rainbow', x: r.x, y: r.y, phase: r.phase });
    }
    for (const s of stars) {
      sprites.push({ kind: 'star', x: s.x, y: s.y, rot: s.rot, trail: s.trail });
    }
    if (thirdPerson) {
      sprites.push({ kind: 'unicorn', x: player.x, y: player.y, walk: walkPhase, moving });
    }
    Raycaster.render(cam, sprites, time);

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(Raycaster.getBuffer(), 0, 0, cssW, cssH);
    drawParticles(cam);
    if (!thirdPerson) drawUnicornViewModel();
  }

  // ----------------------------------------------------------------- flow

  function startGame(levelIndex) {
    Sound.ensure();
    Sound.startMusic();
    Sound.uiClick();
    if (levelIndex != null) selectedLevel = levelIndex;
    currentLevel = selectedLevel;
    state = 'playing';
    startScreen.classList.add('hidden');
    winScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    toastEl.classList.add('hidden');
    resetGame();
    refreshChips();
    const level = LEVELS[currentLevel];
    toast(`Level ${currentLevel + 1}: ${level.name} ${level.emoji} — pop ${level.spots.length} rainbows!`);
  }

  function nextLevel() {
    if (currentLevel + 1 < LEVELS.length) startGame(currentLevel + 1);
  }

  function restart() {
    if (state === 'start') return;
    Sound.startMusic();
    Sound.uiClick();
    state = 'playing';
    winScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    toastEl.classList.add('hidden');
    resetGame();
    toast(`Fresh start! Pop all ${rainbows.length} rainbows! 🌈`);
  }

  function toggleMute() {
    const m = !Sound.isMuted();
    Sound.setMuted(m);
    muteIndicator.textContent = m ? '🔇' : '🔊';
    muteIndicator.classList.toggle('muted', m);
    toast(m ? 'Sound off 🔇' : 'Sound on 🔊');
  }

  // Third-person chase camera: a virtual eye sitting behind the unicorn,
  // pulled in when a wall is close behind so it never ends up inside geometry.
  const CAM_DIST = 2.1;
  function chaseCamera() {
    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    let open = 0.15; // never closer than this to the unicorn
    for (let d = 0.3; d <= CAM_DIST; d += 0.1) {
      const cx = player.x - dirX * d;
      const cy = player.y - dirY * d;
      // Treat the camera as a small point-cloud so wall corners can't clip it.
      if (solidAt(cx, cy) || solidAt(cx - 0.15, cy - 0.15) ||
          solidAt(cx + 0.15, cy - 0.15) || solidAt(cx - 0.15, cy + 0.15) ||
          solidAt(cx + 0.15, cy + 0.15)) break;
      open = d;
    }
    const dist = Math.min(CAM_DIST, open + 0.1);
    return { x: player.x - dirX * dist, y: player.y - dirY * dist, angle: player.angle };
  }

  // The chase camera eases toward its target instead of snapping, so turning
  // and toggling feel gentle. If smoothing ever cuts a corner into a wall we
  // snap to the clamped target for that frame.
  const camSmooth = { x: 0, y: 0, init: false };
  function smoothChaseCamera(dt) {
    const target = chaseCamera();
    if (!camSmooth.init) {
      camSmooth.x = target.x;
      camSmooth.y = target.y;
      camSmooth.init = true;
      return target;
    }
    const k = Math.min(1, dt * 14);
    camSmooth.x += (target.x - camSmooth.x) * k;
    camSmooth.y += (target.y - camSmooth.y) * k;
    if (solidAt(camSmooth.x, camSmooth.y)) {
      camSmooth.x = target.x;
      camSmooth.y = target.y;
    }
    return { x: camSmooth.x, y: camSmooth.y, angle: player.angle };
  }

  function toggleCamera() {
    thirdPerson = !thirdPerson;
    camSmooth.init = false;
    Sound.uiClick();
    toast(thirdPerson ? 'Chase camera! 🦄' : 'Back to horn view ⭐');
  }

  // Level picker on the start screen: one chip per level, showing its best
  // time when a score exists. Clicking a chip starts that level right away.
  function buildChips() {
    levelChipsEl.innerHTML = '';
    LEVELS.forEach((level, i) => {
      const btn = document.createElement('button');
      btn.className = 'level-chip';
      btn.type = 'button';
      const name = document.createElement('span');
      name.className = 'chip-name';
      name.textContent = `${level.emoji} ${level.name}`;
      const best = document.createElement('span');
      best.className = 'chip-best';
      const s = scores[String(i)];
      best.textContent = s ? `🏆 ${formatTime(s.time)}` : '';
      btn.appendChild(name);
      btn.appendChild(best);
      btn.addEventListener('click', () => startGame(i));
      levelChipsEl.appendChild(btn);
    });
    refreshChips();
  }

  function refreshChips() {
    const chips = levelChipsEl.children;
    for (let i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('selected', i === selectedLevel);
    }
    const level = LEVELS[selectedLevel];
    startButton.textContent = `▶ Play: ${level.name} ${level.emoji}`;
  }

  // ----------------------------------------------------------------- loop

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;

    if (state === 'playing') {
      update(dt);
    } else {
      Input.poll(); // drain queued shots/keys so they don't leak across states
      if (state === 'start') {
        // Slow showcase spin behind the title card.
        player.angle += dt * 0.12;
      }
    }
    updateEffects(dt);
    draw(dt);
    requestAnimationFrame(frame);
  }

  // -------------------------------------------------------------- wiring

  window.addEventListener('resize', resize);
  resize();
  resetGame();
  buildChips();

  Input.init({
    canvas,
    isRunning: () => state === 'playing',
    onToggleMute: toggleMute,
    onRestart: restart,
    onToggleCamera: toggleCamera,
  });

  startButton.addEventListener('click', () => startGame());
  againButton.addEventListener('click', restart);
  nextButton.addEventListener('click', nextLevel);
  muteIndicator.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMute();
  });
  muteIndicator.style.pointerEvents = 'auto';
  muteIndicator.style.cursor = 'pointer';

  // Small debug surface for the headless smoke test (harmless in browsers).
  window.UnicornDebug = {
    levels: LEVELS,
    charToTile: CHAR_TO_TILE,
    scores: () => scores,
    get state() { return state; },
    get level() { return currentLevel; },
    get popped() { return poppedCount; },
    get shots() { return shotsFired; },
    get elapsed() { return elapsed; },
    // Camera state for tests/captures: toggle or read the chase camera.
    get thirdPerson() { return thirdPerson; },
    setCamera(on) { if (on !== thirdPerson) toggleCamera(); },
    // Live positions so an automated test can aim/chase like a real player.
    entities: () => ({
      player: { x: player.x, y: player.y, angle: player.angle },
      rainbows: rainbows.filter((r) => r.alive).map((r) => ({ x: r.x, y: r.y })),
    }),
    // Put the player at an exact spot (tests need deterministic camera views).
    place(x, y, angle) {
      player.x = x; player.y = y; player.angle = angle;
    },
    // Despawn all live rainbows (tests want a clean scene for pixel checks).
    killRainbows() { for (const r of rainbows) r.alive = false; },
  };

  requestAnimationFrame(frame);
})();