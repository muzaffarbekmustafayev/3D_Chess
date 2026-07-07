# ♛ Royal Chess 3D

A premium, browser-based **3D Chess Game** built with **Next.js (App Router) +
TypeScript + Three.js**. Two modes only — **AI vs Human** and
**Human vs Human** — with cinematic lighting, smooth piece animations, full
chess rules (via `chess.js`) and a custom **minimax + alpha-beta** AI.

---

## ✨ Features

- **3D board** — marble tiles, dark frame, glossy reflective floor, soft
  shadows, ACES tone mapping and image-based lighting (premium "arena" look).
- **Geometric premium pieces** — turned lathe bodies + a beveled extruded
  knight, each with clearcoat marble / obsidian materials.
- **Smooth animations** — gliding moves, knight leaps, capture fade-out,
  promotion pop-in, selection glow, legal-move dots, capture rings, last-move
  tint and a **red glow on a king in check**.
- **Full chess rules** — legal moves, check, checkmate, stalemate, castling,
  en passant, pawn promotion, draws (50-move / repetition / insufficient
  material) and move history. Illegal moves are impossible.
- **AI** with 3 difficulties — *Easy* (random legal), *Medium* (depth 2),
  *Hard* (depth 3) — with a "thinking" indicator and move ordering for speed.
  In AI mode you can play **White, Black or Random**.
- **Premium UI** — main menu, side panel (mode, turn, captured pieces, move
  history, restart, main menu), promotion modal and a game-over modal. Fully
  **responsive** (desktop + mobile).
- **Performance** — antialiasing, capped pixel ratio, tight shadow frustum,
  damped orbit controls and raycaster-based hover/click.

---

## 🧱 Tech stack

| Concern        | Choice                                            |
| -------------- | ------------------------------------------------- |
| Framework      | Next.js 15 (App Router)                            |
| Language       | TypeScript (strict)                               |
| 3D             | Three.js (+ OrbitControls, RoomEnvironment)       |
| Chess rules    | chess.js                                          |
| AI             | Custom minimax + alpha-beta (piece-square tables) |
| Styling        | Tailwind CSS via CDN + custom CSS                 |

---

## 📁 Project structure

```
threeChess/
├── package.json
├── next.config.mjs
├── tsconfig.json
├── README.md
└── src/
    ├── app/
    │   ├── layout.tsx            # Root layout: fonts + Tailwind CDN
    │   ├── globals.css           # Theme, gradient bg, keyframes (plain CSS)
    │   ├── page.tsx              # Main menu route
    │   └── game/
    │       ├── page.tsx          # Game route (parses mode/color/difficulty)
    │       ├── loading.tsx       # Suspense fallback
    │       └── error.tsx         # Route error boundary
    ├── components/               # UI manager (React)
    │   ├── MainMenu.tsx          # Two game-mode buttons + AI config
    │   ├── GameClient.tsx        # Gameplay controller (state + wiring)
    │   ├── SidePanel.tsx         # Mode, turn, captured, history, actions
    │   ├── MoveHistory.tsx
    │   ├── CapturedPieces.tsx
    │   ├── PromotionModal.tsx
    │   ├── GameOverModal.tsx
    │   └── ThinkingIndicator.tsx
    └── lib/
        ├── glyphs.ts             # Unicode piece glyphs + values
        ├── chess/
        │   └── chessGame.ts      # chess.js wrapper + helpers (chess logic)
        ├── ai/
        │   └── engine.ts         # AI engine (minimax + alpha-beta)
        └── three/
            ├── constants.ts      # Board geometry + coordinate helpers
            ├── sceneSetup.ts     # Renderer, camera, lights, controls
            ├── boardRenderer.ts  # Board rendering + highlight overlays
            ├── pieceFactory.ts   # Piece rendering (3D geometry)
            ├── pieceManager.ts   # Live piece meshes + square mapping
            ├── animationManager.ts
            └── chessScene.ts     # Orchestrator: scene + input + animation
```

Each major concern requested lives in its own module: **scene setup**,
**board rendering**, **piece rendering**, **chess logic**, **AI engine**,
**animation manager** and the **UI manager** (React components).

---

## 🚀 Getting started

> You manage the dependencies yourself. Install them, then run the dev server.

### 1. Install dependencies

```bash
npm install
```

This installs the runtime deps (`next`, `react`, `react-dom`, `three`,
`chess.js`) and the dev type packages (`typescript`, `@types/*`).

### 2. Run the dev server

```bash
npm run dev
```

Open **http://localhost:3000**.

### 3. Production build

```bash
npm run build
npm start
```

---

## 🎮 How to play

1. On the menu pick **AI vs Human** (then choose side + difficulty) or
   **Human vs Human**.
2. **Click a piece** to select it — legal destinations light up (green dots
   for moves, red rings for captures).
3. **Click a highlighted square** to move. Promotions open a chooser modal.
4. **Drag** anywhere on the board to orbit the camera; scroll to zoom.
5. Use **Restart** or **Menu** in the side panel any time.

---

## ⚙️ Notes

- **Tailwind via CDN**: loaded in `src/app/layout.tsx`; its theme is extended
  inline. No Tailwind build step / `tailwind.config.js` file is required.
- **AI on the main thread**: the search is deliberately capped at depth 3 with
  move ordering so it stays responsive. Bump `depth` in
  `src/lib/ai/engine.ts` (or move the search into a Web Worker) for a stronger
  but slower engine.
- The 3D module is **dynamically imported** inside an effect so Three.js never
  executes during server rendering.
```
