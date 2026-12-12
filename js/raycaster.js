// raycaster.js — pseudo-3D rendering engine (DOOM-style raycaster on Canvas 2D).
// Everything is drawn procedurally: pastel candy walls, grassy checkered floor,
// smiling sun, drifting clouds, fluffy rainbow enemies and glowing stars.

const Raycaster = (() => {
  // Internal render resolution (scaled up to the display canvas).
  const RW = 480;
  const RH = 270;
  const HORIZON = RH >> 1;
  const FOV = Math.PI / 3; // 60°

  const RAINBOW_COLORS = [
    [255, 154, 162], // pastel red
    [255, 190, 120], // pastel orange
    [255, 233, 138], // pastel yellow
    [164, 224, 140], // pastel green
    [150, 205, 255], // pastel blue
    [214, 176, 255], // pastel purple
  ];

  let bufferCanvas, bufferCtx, imageData, buf;
  let zBuffer;
  let textures = [];
  let skyRows = [];
  let world = null;

  // Per-level visual theme. Fields:
  //   skyTop / skyBottom — gradient endpoints of the sky (RGB arrays)
  //   floorA / floorB    — the two checkered floor colors (RGB arrays)
  //   floorHaze          — distant-floor haze color (RGB array)
  //   textures           — per-tile texture indices; tile t (1-based) uses
  //                        textures[(t - 1) % textures.length]
  const DEFAULT_THEME = {
    skyTop: [108, 176, 240],
    skyBottom: [255, 226, 240],
    floorA: [126, 200, 84],
    floorB: [146, 214, 100],
    floorHaze: [205, 236, 195],
    textures: [0, 1, 2, 3, 4],
  };
  let theme = DEFAULT_THEME;

  // Sky decoration state
  const SUN_AZ = -2.2;
  const CLOUDS = [
    { az: 0.5, speed: 0.020, yOff: 30, scale: 1.0 },
    { az: 1.9, speed: 0.014, yOff: 52, scale: 1.25 },
    { az: 3.1, speed: 0.024, yOff: 38, scale: 0.85 },
    { az: 4.4, speed: 0.017, yOff: 60, scale: 1.1 },
    { az: 5.6, speed: 0.021, yOff: 44, scale: 0.95 },
  ];

  // ---------------------------------------------------------------- textures

  function makeTexture(draw) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    draw(g);
    const id = g.getImageData(0, 0, 64, 64);
    return { w: 64, h: 64, data: id.data };
  }

  function addShade(g, color) {
    const grad = g.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, 'rgba(255,255,255,0.10)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0)');
    grad.addColorStop(1, color);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }

  function buildTextures() {
    // 0: pink candy stripes with sprinkle dots
    textures[0] = makeTexture((g) => {
      g.fillStyle = '#fff5f8';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#ffb3d1';
      for (let i = 0; i < 8; i += 2) g.fillRect(i * 8, 0, 8, 64);
      g.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 1; i < 8; i += 2) {
        for (let y = 8; y < 64; y += 16) {
          g.beginPath();
          g.arc(i * 8 + 4, y, 1.8, 0, Math.PI * 2);
          g.fill();
        }
      }
      addShade(g, 'rgba(150,50,100,0.20)');
    });

    // 1: cloudy sky-blue wall
    textures[1] = makeTexture((g) => {
      g.fillStyle = '#bfe3ff';
      g.fillRect(0, 0, 64, 64);
      const puff = (x, y, r, col) => {
        g.fillStyle = col;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      };
      const clusters = [[16, 20], [44, 44]];
      for (const [cx, cy] of clusters) {
        puff(cx - 8, cy + 3, 9, '#a3d2f5');
        puff(cx + 8, cy + 3, 9, '#a3d2f5');
        puff(cx, cy - 4, 11, '#a3d2f5');
        puff(cx - 8, cy, 9, '#ffffff');
        puff(cx + 8, cy, 9, '#ffffff');
        puff(cx, cy - 7, 11, '#ffffff');
      }
      addShade(g, 'rgba(40,80,140,0.18)');
    });

    // 2: mint & cream stripes with little stars
    textures[2] = makeTexture((g) => {
      g.fillStyle = '#fffbe6';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#b8f2d8';
      for (let i = 0; i < 8; i += 2) g.fillRect(i * 8, 0, 8, 64);
      g.fillStyle = '#ffe98a';
      const star = (x, y, r) => {
        g.beginPath();
        for (let k = 0; k < 10; k++) {
          const rr = k % 2 === 0 ? r : r * 0.45;
          const a = (Math.PI / 5) * k - Math.PI / 2;
          const px = x + Math.cos(a) * rr;
          const py = y + Math.sin(a) * rr;
          if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.fill();
      };
      star(12, 14, 3); star(44, 34, 3); star(20, 50, 2.5); star(52, 8, 2.5);
      addShade(g, 'rgba(40,120,90,0.18)');
    });

    // 4: lemonade — sunny yellow stripes with white fizz dots
    textures[4] = makeTexture((g) => {
      g.fillStyle = '#fffbe0';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#ffe98a';
      for (let i = 0; i < 8; i += 2) g.fillRect(i * 8, 0, 8, 64);
      g.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 1; i < 8; i += 2) {
        for (let y = 6; y < 64; y += 14) {
          g.beginPath();
          g.arc(i * 8 + 4 + ((y / 14) % 2 === 0 ? 2 : -2), y, 2.2, 0, Math.PI * 2);
          g.fill();
        }
      }
      addShade(g, 'rgba(160,120,20,0.18)');
    });

    // 3: lavender stripes with dots
    textures[3] = makeTexture((g) => {
      g.fillStyle = '#fdfaff';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#d9c7ff';
      for (let i = 1; i < 8; i += 2) g.fillRect(i * 8, 0, 8, 64);
      g.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 8; i += 2) {
        for (let y = 10; y < 64; y += 18) {
          g.beginPath();
          g.arc(i * 8 + 4, y, 2, 0, Math.PI * 2);
          g.fill();
        }
      }
      addShade(g, 'rgba(90,60,150,0.18)');
    });

    // 5: twinkle twilight — deep violet wall sprinkled with gold stars
    textures[5] = makeTexture((g) => {
      g.fillStyle = '#6b5ca8';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#8d7ec9';
      for (let i = 0; i < 8; i += 2) g.fillRect(i * 8, 0, 8, 64);
      const star = (x, y, r, col) => {
        g.fillStyle = col;
        g.beginPath();
        for (let k = 0; k < 10; k++) {
          const rr = k % 2 === 0 ? r : r * 0.45;
          const a = (Math.PI / 5) * k - Math.PI / 2;
          const px = x + Math.cos(a) * rr;
          const py = y + Math.sin(a) * rr;
          if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.fill();
      };
      star(14, 16, 3.4, '#ffe98a');
      star(46, 40, 3.4, '#ffe98a');
      star(30, 54, 2.6, '#fff5f8');
      star(54, 10, 2.6, '#fff5f8');
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (const [x, y] of [[8, 40], [24, 30], [40, 18], [58, 52], [18, 58], [36, 6]]) {
        g.beginPath();
        g.arc(x, y, 1.2, 0, Math.PI * 2);
        g.fill();
      }
      addShade(g, 'rgba(40,25,90,0.22)');
    });

    // 6: moonlit dream — midnight-blue wall with a crescent moon
    textures[6] = makeTexture((g) => {
      g.fillStyle = '#4a5fa8';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#5f74c0';
      for (let i = 1; i < 8; i += 2) g.fillRect(i * 8, 0, 8, 64);
      // Crescent: a warm moon disc with the wall color biting into it.
      g.fillStyle = '#fff8dc';
      g.beginPath();
      g.arc(40, 24, 12, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#5f74c0';
      g.beginPath();
      g.arc(46, 20, 10, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.8)';
      for (const [x, y] of [[12, 14], [20, 44], [44, 52], [56, 40], [10, 56], [30, 8]]) {
        g.beginPath();
        g.arc(x, y, 1.3, 0, Math.PI * 2);
        g.fill();
      }
      addShade(g, 'rgba(20,30,80,0.22)');
    });
  }

  // -------------------------------------------------------------------- sky

  function buildSkyRows() {
    // Gradient from the theme's sky top down to its soft horizon color.
    const top = theme.skyTop;
    const bottom = theme.skyBottom;
    skyRows = [];
    for (let y = 0; y <= HORIZON; y++) {
      const t = y / HORIZON;
      skyRows.push([
        Math.round(top[0] + (bottom[0] - top[0]) * t),
        Math.round(top[1] + (bottom[1] - top[1]) * t),
        Math.round(top[2] + (bottom[2] - top[2]) * t),
      ]);
    }
  }

  function normalizeAngle(a) {
    const TAU = Math.PI * 2;
    a = a % TAU;
    if (a > Math.PI) a -= TAU;
    if (a < -Math.PI) a += TAU;
    return a;
  }

  function blendPixel(idx, r, g, b, a) {
    if (a <= 0) return;
    if (a > 1) a = 1;
    const i4 = idx * 4;
    buf[i4] = buf[i4] * (1 - a) + r * a;
    buf[i4 + 1] = buf[i4 + 1] * (1 - a) + g * a;
    buf[i4 + 2] = buf[i4 + 2] * (1 - a) + b * a;
  }

  function drawSun(px, py, angle) {
    const rel = normalizeAngle(SUN_AZ - angle);
    if (Math.abs(rel) > FOV * 0.9) return;
    const sx = RW / 2 + (rel / (FOV / 2)) * (RW / 2);
    const sy = HORIZON - 62;
    const r = 20;
    const x0 = Math.max(0, Math.floor(sx - r * 2.6));
    const x1 = Math.min(RW - 1, Math.ceil(sx + r * 2.6));
    for (let x = x0; x <= x1; x++) {
      for (let y = 0; y < Math.min(HORIZON, sy + r * 2.6); y++) {
        const dx = x - sx;
        const dy = y - sy;
        const d = Math.sqrt(dx * dx + dy * dy);
        const idx = y * RW + x;
        if (d <= r) {
          // Sun body with a warm gradient and a happy face.
          const t = d / r;
          let cr = 255, cg = 242 - 30 * t, cb = 160 - 60 * t;
          const eyeL = Math.sqrt((x - (sx - 7)) * (x - (sx - 7)) + (y - (sy - 4)) * (y - (sy - 4)));
          const eyeR = Math.sqrt((x - (sx + 7)) * (x - (sx + 7)) + (y - (sy - 4)) * (y - (sy - 4)));
          if (eyeL < 2.3 || eyeR < 2.3) {
            cr = 224; cg = 130; cb = 40;
          } else {
            const mdx = x - sx, mdy = y - (sy + 1);
            const md = Math.sqrt(mdx * mdx + mdy * mdy);
            if (mdy > 1 && Math.abs(md - 8.5) < 1.7) {
              cr = 232; cg = 112; cb = 58;
            }
          }
          buf[idx * 4] = cr;
          buf[idx * 4 + 1] = cg;
          buf[idx * 4 + 2] = cb;
          buf[idx * 4 + 3] = 255;
        } else if (d < r * 2.4) {
          const a = (1 - (d - r) / (r * 1.4)) * 0.4;
          blendPixel(idx, 255, 243, 176, a);
        }
      }
    }
  }

  function drawClouds(time, angle) {
    for (let i = 0; i < CLOUDS.length; i++) {
      const cl = CLOUDS[i];
      const rel = normalizeAngle(cl.az + time * cl.speed - angle);
      if (Math.abs(rel) > FOV * 0.85) continue;
      const cx = RW / 2 + (rel / (FOV / 2)) * (RW / 2);
      const cy = HORIZON - cl.yOff;
      const s = cl.scale;
      const blobs = [
        [0, 0, 16], [-15, 4, 11], [15, 4, 11], [0, -8, 12],
      ];
      const x0 = Math.max(0, Math.floor(cx - 34 * s));
      const x1 = Math.min(RW - 1, Math.ceil(cx + 34 * s));
      const y0 = Math.max(0, Math.floor(cy - 24 * s));
      const y1 = Math.min(HORIZON, Math.ceil(cy + 18 * s));
      for (let x = x0; x <= x1; x++) {
        for (let y = y0; y <= y1; y++) {
          let best = 0;
          for (const [bx, by, br] of blobs) {
            const dx = (x - (cx + bx * s)) / (br * s * 1.25);
            const dy = (y - (cy + by * s)) / (br * s * 0.75);
            const e = dx * dx + dy * dy;
            if (e < 1) {
              const a = Math.min(1, (1 - e) * 3) * 0.92;
              if (a > best) best = a;
            }
          }
          if (best > 0) blendPixel(y * RW + x, 255, 255, 255, best);
        }
      }
    }
  }

  // ------------------------------------------------------------------ floor

  function drawFloor(px, py, dirX, dirY, planeX, planeY) {
    const grassA = theme.floorA;
    const grassB = theme.floorB;
    const haze = theme.floorHaze;
    // Ray directions at the left and right screen edges.
    const ray0X = dirX - planeX;
    const ray0Y = dirY - planeY;
    const ray1X = dirX + planeX;
    const ray1Y = dirY + planeY;

    for (let y = HORIZON + 1; y < RH; y++) {
      const rowDist = (0.5 * RH) / (y - HORIZON);
      const stepX = (rowDist * (ray1X - ray0X)) / RW;
      const stepY = (rowDist * (ray1Y - ray0Y)) / RW;
      let fx = px + rowDist * ray0X;
      let fy = py + rowDist * ray0Y;
      const fog = Math.min(1, rowDist / 16);
      const rowBase = y * RW;
      for (let x = 0; x < RW; x++) {
        const cx = Math.floor(fx);
        const cy = Math.floor(fy);
        const g = (cx + cy) & 1 ? grassA : grassB;
        const r = g[0] + (haze[0] - g[0]) * fog;
        const gg = g[1] + (haze[1] - g[1]) * fog;
        const b = g[2] + (haze[2] - g[2]) * fog;
        const i4 = (rowBase + x) * 4;
        buf[i4] = r;
        buf[i4 + 1] = gg;
        buf[i4 + 2] = b;
        buf[i4 + 3] = 255;
        fx += stepX;
        fy += stepY;
      }
    }
  }

  // ------------------------------------------------------------------ walls

  function tileAt(mx, my) {
    if (mx < 0 || my < 0 || mx >= world.w || my >= world.h) return 1;
    return world.grid[my][mx];
  }

  function drawWalls(px, py, dirX, dirY, planeX, planeY) {
    for (let x = 0; x < RW; x++) {
      const cameraX = (2 * x) / RW - 1;
      const rayDirX = dirX + planeX * cameraX;
      const rayDirY = dirY + planeY * cameraX;

      let mapX = Math.floor(px);
      let mapY = Math.floor(py);
      const deltaX = Math.abs(rayDirX) < 1e-9 ? 1e9 : Math.abs(1 / rayDirX);
      const deltaY = Math.abs(rayDirY) < 1e-9 ? 1e9 : Math.abs(1 / rayDirY);

      let stepX, stepY, sideX, sideY;
      if (rayDirX < 0) {
        stepX = -1;
        sideX = (px - mapX) * deltaX;
      } else {
        stepX = 1;
        sideX = (mapX + 1 - px) * deltaX;
      }
      if (rayDirY < 0) {
        stepY = -1;
        sideY = (py - mapY) * deltaY;
      } else {
        stepY = 1;
        sideY = (mapY + 1 - py) * deltaY;
      }

      let side = 0;
      let tile = 0;
      let steps = 0;
      while (steps++ < 80) {
        if (sideX < sideY) {
          mapX += stepX;
          sideX += deltaX;
          side = 0;
        } else {
          mapY += stepY;
          sideY += deltaY;
          side = 1;
        }
        tile = tileAt(mapX, mapY);
        if (tile > 0) break;
      }
      if (tile <= 0) {
        zBuffer[x] = 1e9;
        continue;
      }

      let perpWallDist;
      if (side === 0) perpWallDist = (mapX - px + (1 - stepX) / 2) / rayDirX;
      else perpWallDist = (mapY - py + (1 - stepY) / 2) / rayDirY;
      if (perpWallDist < 0.01) perpWallDist = 0.01;
      zBuffer[x] = perpWallDist;

      const lineHeight = Math.floor(RH / perpWallDist);
      let drawStart = Math.floor(-lineHeight / 2 + HORIZON);
      let drawEnd = Math.floor(lineHeight / 2 + HORIZON);
      const clipStart = Math.max(0, drawStart);
      const clipEnd = Math.min(RH - 1, drawEnd);

      let wallX;
      if (side === 0) wallX = py + perpWallDist * rayDirY;
      else wallX = px + perpWallDist * rayDirX;
      wallX -= Math.floor(wallX);

      const texIndex = theme.textures[(tile - 1) % theme.textures.length];
      const tex = textures[texIndex];
      let texX = Math.floor(wallX * tex.w);
      if ((side === 0 && rayDirX > 0) || (side === 1 && rayDirY < 0)) {
        texX = tex.w - texX - 1;
      }

      let shade = 1.25 - perpWallDist * 0.055;
      if (shade > 1) shade = 1;
      if (shade < 0.4) shade = 0.4;
      if (side === 1) shade *= 0.85;

      const texStep = tex.h / lineHeight;
      let texPos = (clipStart - HORIZON + lineHeight / 2) * texStep;
      for (let y = clipStart; y <= clipEnd; y++) {
        let texY = Math.floor(texPos);
        if (texY < 0) texY = 0;
        if (texY >= tex.h) texY = tex.h - 1;
        texPos += texStep;
        const t4 = (texY * tex.w + texX) * 4;
        const i4 = (y * RW + x) * 4;
        buf[i4] = tex.data[t4] * shade;
        buf[i4 + 1] = tex.data[t4 + 1] * shade;
        buf[i4 + 2] = tex.data[t4 + 2] * shade;
        buf[i4 + 3] = 255;
      }
    }
  }

  // ---------------------------------------------------------------- sprites

  function spriteTransform(sx, sy, px, py, dirX, dirY, planeX, planeY) {
    const relX = sx - px;
    const relY = sy - py;
    const invDet = 1 / (planeX * dirY - dirX * planeY);
    return {
      tx: invDet * (dirY * relX - dirX * relY),
      ty: invDet * (-planeY * relX + planeX * relY),
    };
  }

  function drawRainbowSprite(cx, cyBase, size, time, phase, depth) {
    const Ro = size * 0.44;          // arch outer radius
    const bw = Ro / 6.5;             // band width (6 bands + margin)
    const x0 = Math.max(0, Math.floor(cx - Ro * 1.5));
    const x1 = Math.min(RW - 1, Math.ceil(cx + Ro * 1.5));
    const y0 = Math.max(0, Math.floor(cyBase - Ro * 1.3));
    const y1 = Math.min(RH - 1, Math.ceil(cyBase + Ro * 0.7));

    const puffs = [
      [cx - Ro * 0.95, cyBase - Ro * 0.02, Ro * 0.30],
      [cx + Ro * 0.95, cyBase - Ro * 0.02, Ro * 0.30],
      [cx - Ro * 0.45, cyBase + Ro * 0.12, Ro * 0.26],
      [cx + Ro * 0.45, cyBase + Ro * 0.12, Ro * 0.26],
      [cx, cyBase + Ro * 0.10, Ro * 0.36],
    ];

    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        if (depth >= zBuffer[px]) continue; // hidden behind a wall
        const dx = px - cx;
        const dy = py - cyBase;
        const r = Math.sqrt(dx * dx + dy * dy);
        const ang = Math.atan2(dy, dx);
        const wob = Math.sin(ang * 3 + time * 2.6 + phase) * size * 0.014;
        const rr = r + wob;

        let drawn = false;
        // Arch bands (upper half only).
        if (dy <= size * 0.02 && rr <= Ro && rr >= Ro - 6.5 * bw) {
          const band = Math.min(5, Math.max(0, Math.floor((Ro - rr) / bw)));
          const c = RAINBOW_COLORS[band];
          blendPixel(py * RW + px, c[0], c[1], c[2], 1);
          drawn = true;
        }
        if (!drawn) {
          // Fluffy cloud puffs at the base.
          let bestA = 0;
          for (const [pxx, pyy, pr] of puffs) {
            const ddx = px - pxx;
            const ddy = py - pyy;
            const d = Math.sqrt(ddx * ddx + ddy * ddy);
            if (d < pr) {
              const a = Math.min(1, (pr - d) / (pr * 0.35)) * 0.96;
              if (a > bestA) bestA = a;
            }
          }
          if (bestA > 0) {
            blendPixel(py * RW + px, 255, 255, 255, bestA);
            drawn = true;
          }
        }
        if (!drawn) {
          // Cute little face on the middle puff.
          const eyeL = Math.sqrt((px - (cx - Ro * 0.14)) ** 2 + (py - (cyBase + Ro * 0.02)) ** 2);
          const eyeR = Math.sqrt((px - (cx + Ro * 0.14)) ** 2 + (py - (cyBase + Ro * 0.02)) ** 2);
          const er = Math.max(1, Ro * 0.055);
          if (eyeL < er || eyeR < er) {
            blendPixel(py * RW + px, 122, 74, 138, 0.95);
          } else {
            const mdx = px - cx, mdy = py - (cyBase + Ro * 0.06);
            const md = Math.sqrt(mdx * mdx + mdy * mdy);
            if (mdy > 0 && Math.abs(md - Ro * 0.15) < Math.max(0.8, Ro * 0.045)) {
              blendPixel(py * RW + px, 122, 74, 138, 0.9);
            }
          }
        }
      }
    }
  }

  function drawStarSprite(cx, cy, size, time, rot, depth) {
    const R = Math.max(2, size * 0.5);
    const G = R * 2.3;
    const x0 = Math.max(0, Math.floor(cx - G));
    const x1 = Math.min(RW - 1, Math.ceil(cx + G));
    const y0 = Math.max(0, Math.floor(cy - G));
    const y1 = Math.min(RH - 1, Math.ceil(cy + G));
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        if (depth >= zBuffer[px]) continue; // hidden behind a wall
        const dx = px - cx;
        const dy = py - cy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > G) continue;
        const th = Math.atan2(dy, dx) + rot + time * 4;
        const lobe = 0.6 + 0.4 * Math.cos(5 * th);
        const starR = R * lobe;
        const idx = py * RW + px;
        if (d <= starR) {
          const t = d / starR;
          const cr = 255;
          const cg = 249 - 30 * t;
          const cb = 200 - 90 * t;
          const a = Math.min(1, (starR - d) / Math.max(0.8, R * 0.18));
          blendPixel(idx, cr, cg, cb, a);
        } else {
          const a = (1 - (d - starR) / (G - starR)) * 0.5;
          blendPixel(idx, 255, 233, 138, a);
        }
      }
    }
  }

  // The player's unicorn, seen from behind by the third-person chase camera:
  // white body, rainbow tail, little ears and a spiral horn. (cx, feetY) is
  // the point where the hooves meet the floor; size is the full height in px.
  function drawUnicornSprite(cx, feetY, size, time, depth, walk, moving) {
    const x0 = Math.max(0, Math.floor(cx - size * 0.5));
    const x1 = Math.min(RW - 1, Math.ceil(cx + size * 0.5));
    const y0 = Math.max(0, Math.floor(feetY - size * 1.06));
    const y1 = Math.min(RH - 1, Math.ceil(feetY + size * 0.06));

    const headCY = feetY - size * 0.74;
    const headR = size * 0.15;
    const bodyCY = feetY - size * 0.40;
    const hornBaseY = headCY - headR * 0.72;
    const hornTipY = feetY - size;
    const tailTop = feetY - size * 0.50;
    const tailBot = feetY - size * 0.16;
    const sway = (moving ? Math.sin(walk || 0) : 0) * size * 0.035;

    // Soft-edged ellipse test: returns 0 outside, 1 well inside.
    const ellipseA = (px, py, ecx, ecy, rx, ry) => {
      const dx = (px - ecx) / rx;
      const dy = (py - ecy) / ry;
      const q = Math.sqrt(dx * dx + dy * dy);
      return Math.max(0, Math.min(1, (1 - q) / 0.18));
    };

    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        if (depth >= zBuffer[px]) continue; // hidden behind a wall
        const idx = py * RW + px;
        let drawn = false;

        // Spiral horn: tapered cone with gold/cream stripes, tip on top.
        if (!drawn && py >= hornTipY && py <= hornBaseY + size * 0.02) {
          const t = (hornBaseY - py) / Math.max(1, hornBaseY - hornTipY);
          const halfW = size * (0.006 + 0.032 * (1 - t));
          if (Math.abs(px - cx) <= halfW) {
            const band = Math.floor((py - hornTipY) / Math.max(2, size * 0.05)) % 2;
            const c = band === 0 ? [255, 214, 130] : [255, 249, 224];
            blendPixel(idx, c[0], c[1], c[2], 1);
            drawn = true;
          }
        }

        // Ears: two little white triangles-ish puffs above the head.
        if (!drawn) {
          const earL = ellipseA(px, py, cx - size * 0.105, headCY - headR * 0.82, size * 0.038, size * 0.062);
          const earR = ellipseA(px, py, cx + size * 0.105, headCY - headR * 0.82, size * 0.038, size * 0.062);
          const ear = Math.max(earL, earR);
          if (ear > 0) {
            blendPixel(idx, 250, 247, 252, ear);
            drawn = true;
          }
        }

        // Head (back of it): soft white ball.
        if (!drawn) {
          const a = ellipseA(px, py, cx, headCY, headR * 1.04, headR);
          if (a > 0) {
            blendPixel(idx, 250, 247, 252, a);
            drawn = true;
          }
        }

        // Mane: pastel purple puff under the head with pink side tufts.
        if (!drawn) {
          const main = ellipseA(px, py, cx, headCY + headR * 0.92, size * 0.10, size * 0.055);
          const tuftL = ellipseA(px, py, cx - size * 0.095, headCY + headR * 0.55, size * 0.05, size * 0.05);
          const tuftR = ellipseA(px, py, cx + size * 0.095, headCY + headR * 0.55, size * 0.05, size * 0.05);
          if (main > 0) {
            blendPixel(idx, 214, 176, 255, main);
            drawn = true;
          } else {
            const tuft = Math.max(tuftL, tuftR);
            if (tuft > 0) {
              blendPixel(idx, 255, 178, 190, tuft);
              drawn = true;
            }
          }
        }

        // Rainbow tail: six wavy strands hanging down the back.
        if (!drawn && py >= tailTop && py <= tailBot) {
          const fall = (py - tailTop) / (tailBot - tailTop);
          const spread = 1 + fall * 0.7;
          const wave = Math.sin(fall * 7 + time * 3.2) * size * 0.026;
          for (let i = 0; i < 6; i++) {
            const strandX = cx + (i - 2.5) * size * 0.038 * spread + wave
              + Math.sin(fall * 9 + time * 3.6 + i * 1.3) * size * 0.010;
            const d = Math.abs(px - strandX);
            if (d <= size * 0.017) {
              const c = RAINBOW_COLORS[i];
              const a = Math.min(1, (size * 0.017 - d) / Math.max(0.6, size * 0.006)) * 0.95;
              blendPixel(idx, c[0], c[1], c[2], a);
              drawn = true;
              break;
            }
          }
        }

        // Hind legs with little purple hooves.
        if (!drawn) {
          const legL = ellipseA(px, py, cx - size * 0.115 - sway, feetY - size * 0.105, size * 0.048, size * 0.105);
          const legR = ellipseA(px, py, cx + size * 0.115 + sway, feetY - size * 0.105, size * 0.048, size * 0.105);
          const leg = Math.max(legL, legR);
          if (leg > 0) {
            if (py > feetY - size * 0.035) {
              blendPixel(idx, 205, 170, 240, leg); // hoof
            } else {
              blendPixel(idx, 246, 242, 250, leg);
            }
            drawn = true;
          }
        }

        // Body: round white rear with a lavender shade along the bottom.
        if (!drawn) {
          const a = ellipseA(px, py, cx, bodyCY, size * 0.27, size * 0.245);
          if (a > 0) {
            if (py > bodyCY + size * 0.13) {
              blendPixel(idx, 231, 224, 240, a);
            } else {
              blendPixel(idx, 250, 247, 252, a);
            }
            drawn = true;
          }
        }

        // Soft ground shadow so the unicorn doesn't look like it floats.
        if (!drawn) {
          const a = ellipseA(px, py, cx, feetY - size * 0.012, size * 0.26, size * 0.055) * 0.16;
          if (a > 0.01) {
            blendPixel(idx, 40, 60, 30, a);
            drawn = true;
          }
        }
      }
    }
  }

  function drawTrailBlob(cx, cy, radius, alpha) {
    const x0 = Math.max(0, Math.floor(cx - radius * 2));
    const x1 = Math.min(RW - 1, Math.ceil(cx + radius * 2));
    const y0 = Math.max(0, Math.floor(cy - radius * 2));
    const y1 = Math.min(RH - 1, Math.ceil(cy + radius * 2));
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const dx = px - cx;
        const dy = py - cy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > radius * 2) continue;
        const a = alpha * Math.max(0, 1 - d / (radius * 2));
        if (a > 0.02) blendPixel(py * RW + px, 255, 243, 160, a);
      }
    }
  }

  // -------------------------------------------------------------- main draw

  function render(player, sprites, time) {
    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    const planeLen = Math.tan(FOV / 2);
    const planeX = -dirY * planeLen;
    const planeY = dirX * planeLen;

    // Sky gradient rows.
    for (let y = 0; y <= HORIZON; y++) {
      const c = skyRows[y];
      const rowBase = y * RW;
      for (let x = 0; x < RW; x++) {
        const i4 = (rowBase + x) * 4;
        buf[i4] = c[0];
        buf[i4 + 1] = c[1];
        buf[i4 + 2] = c[2];
        buf[i4 + 3] = 255;
      }
    }
    drawSun(player.x, player.y, player.angle);
    drawClouds(time, player.angle);

    // Grassy checkered floor.
    drawFloor(player.x, player.y, dirX, dirY, planeX, planeY);

    // Candy walls with depth shading.
    drawWalls(player.x, player.y, dirX, dirY, planeX, planeY);

    // Sprites (rainbows and stars), far to near.
    const list = [];
    for (const s of sprites) {
      const t = spriteTransform(s.x, s.y, player.x, player.y, dirX, dirY, planeX, planeY);
      if (t.ty > 0.15) list.push({ s, t });
    }
    list.sort((a, b) => b.t.ty - a.t.ty);

    for (const { s, t } of list) {
      const screenX = (RW / 2) * (1 + t.tx / t.ty);
      if (screenX < -RW || screenX > RW * 2) continue;

      if (s.kind === 'rainbow') {
        const z = 0.32 + Math.sin(time * 1.7 + s.phase) * 0.06;
        const screenY = HORIZON + (0.5 - z) * (RH / t.ty);
        const size = (RH / t.ty) * 0.85;
        if (screenX > -size * 2 && screenX < RW + size * 2) {
          drawRainbowSprite(screenX, screenY + size * 0.18, size, time, s.phase, t.ty);
        }
      } else if (s.kind === 'star') {
        const screenY = HORIZON; // stars fly at eye level
        // Cap the size so a point-blank star doesn't flash over the whole view.
        const size = Math.min(44, Math.max(5, (RH / t.ty) * 0.13));
        // Trail blobs first (behind the star).
        if (s.trail) {
          for (let i = 0; i < s.trail.length; i++) {
            const tp = s.trail[s.trail.length - 1 - i];
            const tt = spriteTransform(tp.x, tp.y, player.x, player.y, dirX, dirY, planeX, planeY);
            if (tt.ty <= 0.15) continue;
            const tsx = (RW / 2) * (1 + tt.tx / tt.ty);
            const tsy = HORIZON;
            const tcol = Math.round(tsx);
            if (tcol < 0 || tcol >= RW || tt.ty >= zBuffer[tcol]) continue;
            drawTrailBlob(tsx, tsy, Math.max(1, (RH / tt.ty) * 0.03), 0.3 * (1 - i / (s.trail.length + 1)));
          }
        }
        const col = Math.round(screenX);
        if (col >= 0 && col < RW && t.ty < zBuffer[col]) {
          drawStarSprite(screenX, screenY, size, time, s.rot || 0, t.ty);
        }
      } else if (s.kind === 'unicorn') {
        // The player themself, drawn by the chase camera: hooves on the floor.
        const feetY = HORIZON + 0.5 * (RH / t.ty);
        const size = (RH / t.ty) * 0.8;
        if (screenX > -size && screenX < RW + size) {
          drawUnicornSprite(screenX, feetY, size, time, t.ty, s.walk, s.moving);
        }
      }
    }

    bufferCtx.putImageData(imageData, 0, 0);
  }

  // World-space point → screen position (for overlays like particles).
  // z is world height: 0 = floor, 0.5 = eye level, 1 = ceiling.
  function project(wx, wy, z, player) {
    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    const planeLen = Math.tan(FOV / 2);
    const planeX = -dirY * planeLen;
    const planeY = dirX * planeLen;
    const t = spriteTransform(wx, wy, player.x, player.y, dirX, dirY, planeX, planeY);
    if (t.ty <= 0.1) return null;
    return {
      x: (RW / 2) * (1 + t.tx / t.ty),
      y: HORIZON + (0.5 - z) * (RH / t.ty),
      depth: t.ty,
    };
  }

  function init(canvas, worldRef, themeRef) {
    theme = themeRef || DEFAULT_THEME;
    world = worldRef;
    bufferCanvas = document.createElement('canvas');
    bufferCanvas.width = RW;
    bufferCanvas.height = RH;
    bufferCtx = bufferCanvas.getContext('2d');
    imageData = bufferCtx.createImageData(RW, RH);
    buf = imageData.data;
    zBuffer = new Float32Array(RW);
    buildTextures();
    buildSkyRows();
  }

  // Swap in a new level's map + visual theme (textures are shared and stay).
  function setWorld(worldRef, themeRef) {
    world = worldRef;
    theme = themeRef || DEFAULT_THEME;
    buildSkyRows();
  }

  return {
    WIDTH: RW,
    HEIGHT: RH,
    init,
    setWorld,
    render,
    project,
    getBuffer: () => bufferCanvas,
  };
})();