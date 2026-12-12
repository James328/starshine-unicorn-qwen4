# Starshine Unicorn 🦄⭐

> Built for my daughter to play. Experimental game built with OpenCode (via OpenChamber). Local machine is an HP Z2 Tower G9 workstation (Intel Core i9-14900K, 128 GB RAM, NVIDIA RTX A4500 Ada, Linux), running the local Qwen4-35B-A3B model (unsloth GGUF) behind a LiteLLM router — "Local coder" for the heavy lifting, "Local fast" for quick tasks.

## Starshine Unicorn gameplay

A cozy, cartoonish DOOM-style shooter where a unicorn shoots stars at rainbows!

## 🎮 How to Play

- **WASD or Arrow Keys** — Move and turn
- **Mouse** — Look around (move to turn; low sensitivity)
- **Space or Left Click** — Shoot a star
- **V** — Switch between horn view and the third-person chase camera
- **M** — Toggle sound on/off
- **R** — Restart the level
- **Level chips** — Pick a level from the title screen (or press **Next level ▶** after a win)

## 🌈 Game Features

- **Unicorn Hero**: See your cute unicorn up close with a glowing spiral horn
- **Rainbow Enemies**: Fluffy rainbows float toward you and can be popped with stars
- **Star Shooting**: Shoot glowing stars from your unicorn's horn
- **Four Themed Levels**: 🍬 Candy Garden · ☁️ Cloud Meadow · 🍋 Lemon Drop Grove · 🌙 Twinkle Twilight — each with its own map, sky, floor and wall colors, and more (and faster) rainbows to pop
- **Win Condition**: Pop every rainbow in a level to win, then move on to the next!
- **High Scores**: Your best time and pop accuracy per level are saved in Local Storage and shown as 🏆 badges
- **Sound Effects**: Gentle chiptune sounds using Web Audio API, plus a soft lullaby loop that plays while you play (M mutes everything)
- **Responsive Design**: Works on both desktop and mobile (with touch support)
- **No Losing**: If a rainbow catches you, it gives you a sparkly hug and floats away — only hugs, no game-overs 💖

## 🧱 Game Elements

- **Walls**: Pastel candy-stripe, cloud, mint, lavender, lemonade, starry-twilight and moonlit walls (remapped per level)
- **Floor**: Soft checkered grassy floor that changes color with each level's theme
- **Sky**: Gradient sky with a smiling sun and drifting clouds, tinted per level
- **Rainbows**: Wobbling, fluffy rainbow enemies that move toward you
- **Stars**: Glowing projectiles shot from your horn, with sparkle trails

## 📸 Screenshots

| | |
|---|---|
| ![Candy Garden](screenshots/level1-candy.png) | ![Third-person chase camera](screenshots/level1-thirdperson.png) |
| **Candy Garden 🍬** — horn view | **Chase camera** — the unicorn from behind (V key) |
| ![Cloud Meadow](screenshots/level2-cloud.png) | ![Lemon Drop Grove](screenshots/level3-lemon.png) |
| **Cloud Meadow ☁️** | **Lemon Drop Grove 🍋** |
| ![Twinkle Twilight](screenshots/level4-twilight.png) | ![Mid-stride](screenshots/level1-thirdperson-walk.png) |
| **Twinkle Twilight 🌙** — dusk sky and starry walls | **Mid-stride** — legs and tail sway while walking |

## 🛠️ Technical Details

This game is built with:

- **Vanilla JavaScript** — No frameworks or dependencies
- **Canvas 2D API** — For rendering the pseudo-3D world (a 480×270 framebuffer scaled to fit)
- **Web Audio API** — For sound effects (all synthesized, no audio files)
- **HTML5 Local Storage** — For saving best times and accuracy per level

## 🚀 Running the Game

1. Clone or download this repository
2. Open `index.html` in your browser, or:
3. Run `npm start` to start a local development server

## 📁 Project Structure

```
starshine-unicorn/
├── index.html          # Main game page
├── css/style.css       # Game styling
├── js/
│   ├── main.js         # Game logic, levels, loop, high scores
│   ├── raycaster.js    # Pseudo-3D rendering engine (themeable)
│   ├── input.js        # Player controls
│   └── sound.js        # Audio effects
├── server.js           # Tiny zero-dependency dev server
├── package.json        # npm start / dev / check
├── screenshots/        # README screenshots
└── README.md           # This file
```

## 🎨 Design Philosophy

- **Cozy & Friendly**: Pastel colors, soft shapes, and lighthearted gameplay
- **Child-Friendly**: No scary elements, gentle sounds, simple mechanics
- **Simple Mechanics**: Easy to learn, fun to master

## 🎵 Sound Design

All sounds are generated with the Web Audio API:

- **Star shooting**: Gentle boing sound
- **Rainbow popping**: Soft pop sound
- **Win screen**: Happy jingle with multiple notes
- **Mute toggle**: Visual feedback

## 🧪 Development

To run syntax checks:

```
npm run check
```

To start the development server:

```
npm run dev   # or: npm start
```

## 🌟 Future Ideas

- ~~Add particle effects for rainbow pops~~ ✅ done
- ~~Add more levels with different themes~~ ✅ done (4 levels)
- ~~Include a high score system~~ ✅ done (best time + accuracy per level)
- ~~Add mobile touch controls for better tablet play~~ ✅ done
- Implement power-ups and special abilities
- ~~Add a true over-the-shoulder third-person camera~~ ✅ done (chase camera on the V key — the unicorn appears in the world and the camera follows behind)
- More levels, enemies, and weather effects

---

Made with ❤️ and 🌈 for young adventurers!