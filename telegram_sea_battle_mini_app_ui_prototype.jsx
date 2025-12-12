import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Copy,
  Send,
  Waves,
  Sparkles,
  RefreshCcw,
  Ship as ShipIcon,
  Swords,
  RotateCw,
  Shield,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// ------------------------------------------------------------
// Sea Battle (Battleship) — UI prototype
// ✅ Ukrainian UI
// ✅ Playful design (less serious)
// ✅ Real ship set: 4x1, 3x2, 2x3, 1x4
// ✅ Touch-friendly drag & drop ship placement (custom pointer drag)
// ✅ Battle has 2 separate screens: "Моє поле" and "Поле ворога"
//    - auto switches: your turn -> enemy field, enemy turn -> my field
// ✅ Simple sprite-like ships (CSS segments + portholes)
// ❗ No Firebase yet (local demo opponent)
// ------------------------------------------------------------

const UA = {
  appTitle: "Морський Бій",
  subtitle: "Mini App · веселий прототип",

  homeTitle: "Меню",
  createGame: "Створити гру",
  joinGame: "Приєднатися",
  inviteFriend: "Запросити друга",
  gameCode: "Код гри",
  enterCode: "Введи код…",
  start: "Почати",
  back: "Назад",
  ready: "Готово",
  continue: "Далі",
  reset: "Скинути",

  lobbyTitle: "Лобі",
  waiting: "Очікуємо суперника…",
  linkHint: "Надішли другу лінк — він відкриє гру і приєднається.",

  placeShips: "Розстановка кораблів",
  placementHint:
    "Перетягни кораблики на сітку. Натисни ↻ щоб повернути. Потрібно розмістити всі.",
  rotate: "Повернути",
  random: "Рандом",

  battleTitle: "Бій!",
  myField: "Моє поле",
  enemyField: "Поле ворога",
  yourTurn: "Твій хід — стріляй!",
  enemyTurn: "Хід ворога…",
  tapHint: "Тапай по клітинках, щоб стріляти",

  win: "Перемога 🎉",
  lose: "Поразка 😵",
  playAgain: "Ще раз",

  telegramDetected: "Telegram ✓",
  telegramMissing: "Web режим",

  shipsLeft: "Залишилось",
  placed: "Розміщено",
};

const GRID = 10;

const SHIP_SET = [
  { len: 4, count: 1 },
  { len: 3, count: 2 },
  { len: 2, count: 3 },
  { len: 1, count: 4 },
];

function makeEmptyGrid() {
  // 0 empty, 2 miss, 3 hit — ships are drawn from ship placements, not from grid value
  return Array.from({ length: GRID }, () => Array.from({ length: GRID }, () => 0));
}

function gridKey(x, y) {
  return `${x}:${y}`;
}

function randomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return s;
}

function copyToClipboard(text) {
  try {
    navigator.clipboard?.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function useTelegram() {
  const [tg, setTg] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const w = typeof window !== "undefined" ? window : null;
    const t = w?.Telegram?.WebApp;
    if (t) {
      try {
        t.ready();
        setTg(t);
        setUser(t.initDataUnsafe?.user ?? null);
        t.expand?.();
      } catch {
        setTg(t);
      }
    }
  }, []);

  return { tg, user };
}

function makeShips() {
  // Each ship has id, len, placed, dir, cells
  let i = 0;
  const ships = [];
  for (const s of SHIP_SET) {
    for (let c = 0; c < s.count; c++) {
      ships.push({ id: `ship_${s.len}_${i++}`, len: s.len, placed: false, dir: "h", cells: [] });
    }
  }
  return ships;
}

function cellsForPlacement(anchorX, anchorY, len, dir) {
  const cells = [];
  for (let i = 0; i < len; i++) {
    const x = dir === "h" ? anchorX + i : anchorX;
    const y = dir === "v" ? anchorY + i : anchorY;
    cells.push([x, y]);
  }
  return cells;
}

function withinBounds(cells) {
  return cells.every(([x, y]) => x >= 0 && x < GRID && y >= 0 && y < GRID);
}

function neighborsWithDiagonals(x, y) {
  const out = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) continue;
      out.push([nx, ny]);
    }
  }
  return out;
}

function forbiddenSetFromShips(ships, ignoreShipId) {
  // forbidden = occupied + 1-cell neighborhood (including diagonals)
  const ignoreCells = new Set();
  if (ignoreShipId) {
    const sh = ships.find((s) => s.id === ignoreShipId);
    if (sh?.placed) for (const [x, y] of sh.cells) ignoreCells.add(gridKey(x, y));
  }

  const forbidden = new Set();
  for (const sh of ships) {
    if (!sh.placed) continue;
    for (const [x, y] of sh.cells) {
      // when moving a ship, allow it to pass over its own previous footprint
      if (ignoreCells.has(gridKey(x, y))) continue;
      for (const [nx, ny] of neighborsWithDiagonals(x, y)) {
        forbidden.add(gridKey(nx, ny));
      }
    }
  }

  return { forbidden, ignoreCells };
}

function placementValidWithGap(cells, ships, ignoreShipId) {
  if (!withinBounds(cells)) return false;
  const { forbidden, ignoreCells } = forbiddenSetFromShips(ships, ignoreShipId);
  for (const [x, y] of cells) {
    const k = gridKey(x, y);
    if (ignoreCells.has(k)) continue;
    if (forbidden.has(k)) return false;
  }
  return true;
}

function occupiedSet(ships) {
  const set = new Set();
  for (const sh of ships) {
    if (!sh.placed) continue;
    for (const [x, y] of sh.cells) set.add(gridKey(x, y));
  }
  return set;
}

function intersectsAny(cells, occ, ignoreShipId, ships) {
  // ignoreShipId is used when moving an already placed ship
  const ignore = new Set();
  if (ignoreShipId) {
    const sh = ships.find((s) => s.id === ignoreShipId);
    if (sh?.placed) for (const [x, y] of sh.cells) ignore.add(gridKey(x, y));
  }

  for (const [x, y] of cells) {
    const k = gridKey(x, y);
    if (ignore.has(k)) continue;
    if (occ.has(k)) return true;
  }
  return false;
}

function ShipSprite({ len, dir = "h", tiny }) {
  // Simple “sprite” via div blocks + portholes
  const blocks = Array.from({ length: len }, (_, i) => i);
  const size = tiny ? "h-6" : "h-8";
  const w = tiny ? "w-6" : "w-8";
  return (
    <div className={`inline-flex ${dir === "h" ? "flex-row" : "flex-col"} gap-1`}>
      {blocks.map((i) => (
        <div
          key={i}
          className={`${w} ${size} rounded-xl border border-white/15 bg-gradient-to-b from-amber-200/40 to-amber-500/25 shadow-sm shadow-black/20 relative`}
        >
          <div className="absolute inset-0 rounded-xl" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }} />
          <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-900/35 border border-white/10" />
        </div>
      ))}
    </div>
  );
}

function CellButton({
  sizePx,
  overlay,
  state,
  onPointerDown,
  onPointerEnter,
  onClick,
  disabled,
  highlight,
}) {
  // state: 0 empty, 2 miss, 3 hit
  const base =
    "rounded-xl border transition active:scale-[0.98] select-none touch-none";
  const bg =
    state === 2
      ? "bg-cyan-300/10 border-cyan-200/20"
      : state === 3
      ? "bg-rose-300/15 border-rose-200/25"
      : "bg-white/10 border-white/15";

  const hi = highlight ? "ring-2 ring-emerald-300/40" : "";

  return (
    <button
      disabled={disabled}
      style={{ width: sizePx, height: sizePx }}
      className={`${base} ${bg} ${disabled ? "opacity-75" : "hover:bg-white/15"} ${hi}`}
      onPointerDown={onPointerDown}
      onPointerEnter={onPointerEnter}
      onClick={onClick}
      aria-label="cell"
    >
      <div className="relative h-full w-full">
        {overlay}
        {state === 2 ? <span className="absolute inset-0 grid place-items-center text-[10px] opacity-70">•</span> : null}
        {state === 3 ? <span className="absolute inset-0 grid place-items-center text-[11px]">✷</span> : null}
      </div>
    </button>
  );
}

function ShipCellOverlay({ segment }) {
  // segment: start|mid|end|solo, dir: h|v
  // We draw a “sprite” segment that looks like a ship piece
  const common =
    "absolute inset-0 m-[2px] rounded-lg border border-white/15 bg-gradient-to-b from-amber-200/45 to-amber-500/25 shadow-sm shadow-black/20";

  // Make ends a bit more rounded for sprite feel
  const endRound =
    segment === "solo"
      ? "rounded-[14px]"
      : segment === "start" || segment === "end"
      ? "rounded-[14px]"
      : "rounded-lg";

  return (
    <div className={`${common} ${endRound}`}>
      <div className="absolute inset-0 rounded-[inherit]" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }} />
      <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-900/35 border border-white/10" />
    </div>
  );
}

function computeSegmentForCell(ship, x, y) {
  if (!ship?.placed) return null;
  if (ship.len === 1) return { segment: "solo" };

  // Determine index in ship
  const idx = ship.cells.findIndex(([cx, cy]) => cx === x && cy === y);
  if (idx === -1) return null;
  if (idx === 0) return { segment: "start" };
  if (idx === ship.len - 1) return { segment: "end" };
  return { segment: "mid" };
}

function buildShipLookup(ships) {
  const map = new Map();
  for (const sh of ships) {
    if (!sh.placed) continue;
    for (const [x, y] of sh.cells) map.set(gridKey(x, y), sh);
  }
  return map;
}

function Board({
  shotsGrid,
  ships,
  mode, // "place" | "battle_my" | "battle_enemy"
  cellSize = 30,
  onHoverCell,
  onCellTap,
  onCellPointerDown,
  hoverCells,
  hoverValid,
  disabled,
}) {
  const lookup = useMemo(() => buildShipLookup(ships), [ships]);

  return (
    <div className="grid grid-cols-10 gap-1.5">
      {shotsGrid.map((row, y) =>
        row.map((v, x) => {
          const sh = lookup.get(gridKey(x, y));
          const seg = computeSegmentForCell(sh, x, y);

          const showShip = mode === "place" || mode === "battle_my";
          const overlay = showShip && seg ? <ShipCellOverlay segment={seg.segment} /> : null;

          const isHover = hoverCells?.some(([hx, hy]) => hx === x && hy === y);
          const highlight = isHover ? (hoverValid ? true : false) : false;
          const danger = isHover && !hoverValid;

          const overlay2 = (
            <>
              {overlay}
              {isHover ? (
                <div
                  className={`absolute inset-0 m-[1px] rounded-xl ${
                    danger ? "bg-rose-400/10 ring-2 ring-rose-300/35" : "bg-emerald-400/10 ring-2 ring-emerald-300/35"
                  }`}
                />
              ) : null}
            </>
          );

          return (
            <CellButton
              key={gridKey(x, y)}
              sizePx={cellSize}
              overlay={overlay2}
              state={v}
              disabled={disabled}
              highlight={false}
              onPointerDown={(e) => onCellPointerDown?.(e, x, y)}
              onPointerEnter={() => onHoverCell?.(x, y)}
              onClick={() => onCellTap?.(x, y)}
            />
          );
        })
      )}
    </div>
  );
}

function FloatingDragGhost({ active, pos }) {
  if (!active) return null;
  const { len, dir } = active;
  return (
    <div
      className="pointer-events-none fixed z-50"
      style={{ left: pos.x + 10, top: pos.y + 10 }}
    >
      <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur px-3 py-2 shadow-lg shadow-black/40">
        <ShipSprite len={len} dir={dir} tiny />
      </div>
    </div>
  );
}

export default function App() {
  const { tg, user } = useTelegram();

  const [screen, setScreen] = useState("home"); // home | lobby | place | battle | result
  const [mode, setMode] = useState("create"); // create | join

  const [gameCode, setGameCode] = useState("");
  const [joinCode, setJoinCode] = useState("");

  // Placement
  const [ships, setShips] = useState(() => makeShips());
  const [paletteDir, setPaletteDir] = useState("h"); // default orientation for new placements
  const [activeDrag, setActiveDrag] = useState(null); // { shipId, len, dir, from: 'palette'|'board' }
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
  const [hoverAnchor, setHoverAnchor] = useState(null); // [x,y]
  const [hoverCells, setHoverCells] = useState(null);
  const [hoverValid, setHoverValid] = useState(false);

  // refs to avoid stale closures during rotation while dragging
  const activeDragRef = useRef(null);
  const hoverAnchorRef = useRef(null);
  useEffect(() => {
    activeDragRef.current = activeDrag;
  }, [activeDrag]);
  useEffect(() => {
    hoverAnchorRef.current = hoverAnchor;
  }, [hoverAnchor]);

  // Battle (demo)
  const [myShotsGrid, setMyShotsGrid] = useState(makeEmptyGrid()); // enemy shots on me (miss/hit)
  const [enemyShotsGrid, setEnemyShotsGrid] = useState(makeEmptyGrid()); // my shots on enemy (miss/hit)
  const [turn, setTurn] = useState("you");
  const [winner, setWinner] = useState(null); // you | enemy
  const [battleTab, setBattleTab] = useState("enemy"); // enemy | my

  const enemyShips = useMemo(() => {
    // demo: enemy ships with the SAME 1-cell gap rule
    const tempShips = makeShips();
    const placed = [];
    const forbidden = new Set();

    function addShipToForbidden(cells) {
      for (const [x, y] of cells) {
        for (const [nx, ny] of neighborsWithDiagonals(x, y)) {
          forbidden.add(gridKey(nx, ny));
        }
      }
    }

    function tryPlace(sh) {
      for (let attempts = 0; attempts < 1200; attempts++) {
        const dir = Math.random() < 0.5 ? "h" : "v";
        const x = Math.floor(Math.random() * GRID);
        const y = Math.floor(Math.random() * GRID);
        const cells = cellsForPlacement(x, y, sh.len, dir);
        if (!withinBounds(cells)) continue;
        if (cells.some(([cx, cy]) => forbidden.has(gridKey(cx, cy)))) continue;

        placed.push({ ...sh, placed: true, dir, cells });
        addShipToForbidden(cells);
        return true;
      }
      return false;
    }

    for (const sh of tempShips) {
      tryPlace(sh);
    }

    const cellSet = new Set();
    for (const sh of placed) for (const [x, y] of sh.cells) cellSet.add(gridKey(x, y));
    return { ships: placed, cellSet };
  }, []);

  const totalShips = useMemo(() => makeShips().length, []);
  const placedCount = useMemo(() => ships.filter((s) => s.placed).length, [ships]);
  const allPlaced = placedCount === totalShips;

  const link = useMemo(() => {
    const base = typeof window !== "undefined" ? window.location.origin + window.location.pathname : "";
    return `${base}#game=${gameCode || ""}`;
  }, [gameCode]);

  // Auto join if #game=CODE
  useEffect(() => {
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const m = hash.match(/game=([A-Z0-9]{4,10})/i);
    if (m?.[1]) {
      const c = m[1].toUpperCase();
      setMode("join");
      setJoinCode(c);
      setGameCode(c);
      setScreen("lobby");
    }
  }, []);

  // Auto switch battle view based on turn
  useEffect(() => {
    if (screen !== "battle") return;
    setBattleTab(turn === "you" ? "enemy" : "my");
  }, [turn, screen]);

  // Pointer move tracking for drag ghost
  useEffect(() => {
    function onMove(e) {
      if (!activeDrag) return;
      setDragPos({ x: e.clientX, y: e.clientY });
    }
    function onUp(e) {
      if (!activeDrag) return;
      // Drop happens via board pointer up/click logic; if released elsewhere just cancel
      // If we have hover anchor we attempt placement
      if (hoverAnchor) {
        const [ax, ay] = hoverAnchor;
        attemptPlaceAt(ax, ay, activeDrag.shipId, activeDrag.dir);
      }
      setActiveDrag(null);
      setHoverAnchor(null);
      setHoverCells(null);
      setHoverValid(false);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDrag, hoverAnchor]);

  function resetAll() {
    setScreen("home");
    setMode("create");
    setGameCode("");
    setJoinCode("");

    setShips(makeShips());
    setPaletteDir("h");
    setActiveDrag(null);
    setHoverAnchor(null);
    setHoverCells(null);
    setHoverValid(false);

    setMyShotsGrid(makeEmptyGrid());
    setEnemyShotsGrid(makeEmptyGrid());
    setTurn("you");
    setWinner(null);
    setBattleTab("enemy");
  }

  function startCreate() {
    const c = randomCode();
    setMode("create");
    setGameCode(c);
    setScreen("lobby");
  }

  function startJoin() {
    const c = joinCode.trim().toUpperCase();
    if (!c) return;
    setMode("join");
    setGameCode(c);
    setScreen("lobby");
  }

  function invite() {
    const text = "Запрошую тебе в Морський Бій 🛟🇺🇦";
    const url = link;

    if (tg?.openTelegramLink) {
      tg.openTelegramLink(
        `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`
      );
    } else {
      copyToClipboard(url);
    }
  }

  function startDragFromPalette(shipId) {
    const sh = ships.find((s) => s.id === shipId);
    if (!sh) return;
    if (sh.placed) return;
    const next = { shipId, len: sh.len, dir: paletteDir, from: "palette" };
    setActiveDrag(next);
  }

  function startDragFromBoard(e, x, y) {
    // allow picking up an already placed ship by tapping its cell
    const lookup = buildShipLookup(ships);
    const sh = lookup.get(gridKey(x, y));
    if (!sh) return;
    e.preventDefault();
    setActiveDrag({ shipId: sh.id, len: sh.len, dir: sh.dir, from: "board" });
  }

  function previewPlacement(anchorX, anchorY, shipId, dir) {
    const sh = ships.find((s) => s.id === shipId);
    if (!sh) return;

    const cells = cellsForPlacement(anchorX, anchorY, sh.len, dir);
    setHoverCells(cells);

    // ✅ 1-cell gap rule (including diagonals)
    const valid = placementValidWithGap(cells, ships, sh.id);
    setHoverValid(valid);
  }

  function updateHover(anchorX, anchorY) {
    const ad = activeDragRef.current;
    if (!ad) return;
    setHoverAnchor([anchorX, anchorY]);
    previewPlacement(anchorX, anchorY, ad.shipId, ad.dir);
  }

  function attemptPlaceAt(anchorX, anchorY, shipId, dir) {
    setShips((prev) => {
      const next = prev.map((s) => ({ ...s }));
      const sh = next.find((s) => s.id === shipId);
      if (!sh) return prev;

      const cells = cellsForPlacement(anchorX, anchorY, sh.len, dir);

      // ✅ 1-cell gap rule (including diagonals)
      const valid = placementValidWithGap(cells, next, sh.id);
      if (!valid) return prev;

      sh.placed = true;
      sh.dir = dir;
      sh.cells = cells;
      return next;
    });
  }

  function clearShip(shipId) {
    setShips((prev) =>
      prev.map((s) => (s.id === shipId ? { ...s, placed: false, cells: [] } : s))
    );
  }

  function randomizePlacement() {
    // random placement with 1-cell gap rule (including diagonals)
    const temp = makeShips();
    const placed = [];
    const forbidden = new Set();

    function addShipToForbidden(cells) {
      for (const [x, y] of cells) {
        for (const [nx, ny] of neighborsWithDiagonals(x, y)) {
          forbidden.add(gridKey(nx, ny));
        }
      }
    }

    function tryPlace(sh) {
      for (let attempts = 0; attempts < 1200; attempts++) {
        const dir = Math.random() < 0.5 ? "h" : "v";
        const x = Math.floor(Math.random() * GRID);
        const y = Math.floor(Math.random() * GRID);
        const cells = cellsForPlacement(x, y, sh.len, dir);
        if (!withinBounds(cells)) continue;
        if (cells.some(([cx, cy]) => forbidden.has(gridKey(cx, cy)))) continue;

        placed.push({ ...sh, placed: true, dir, cells });
        addShipToForbidden(cells);
        return true;
      }
      return false;
    }

    for (const sh of temp) tryPlace(sh);
    setShips(placed);
  }

  function goBattle() {
    setScreen("battle");
    setTurn("you");
    setWinner(null);
    setMyShotsGrid(makeEmptyGrid());
    setEnemyShotsGrid(makeEmptyGrid());
  }

  function countShipCells(shipsList) {
    const set = new Set();
    for (const sh of shipsList) if (sh.placed) for (const [x, y] of sh.cells) set.add(gridKey(x, y));
    return set.size;
  }

  const myShipCells = useMemo(() => {
    const set = new Set();
    for (const sh of ships) if (sh.placed) for (const [x, y] of sh.cells) set.add(gridKey(x, y));
    return set;
  }, [ships]);

  function shipByCell(shipsList, x, y) {
    return (
      shipsList.find((sh) => sh.placed && sh.cells.some(([cx, cy]) => cx === x && cy === y)) || null
    );
  }

  function isShipSunk(ship, shotsGrid) {
    if (!ship) return false;
    return ship.cells.every(([sx, sy]) => shotsGrid[sy][sx] === 3);
  }

  function markAroundShipOnGrid(grid, shipCells) {
    const next = grid.map((r) => r.slice());
    for (const [x, y] of shipCells) {
      for (const [nx, ny] of neighborsWithDiagonals(x, y)) {
        if (next[ny][nx] === 0) next[ny][nx] = 2; // miss
      }
    }
    // keep ship cells as hit
    for (const [x, y] of shipCells) next[y][x] = 3;
    return next;
  }

  function enemyMove() {
    // demo enemy: random shot on your board (miss/hit), repeats on hit
    setTimeout(() => {
      setMyShotsGrid((prev) => {
        const next = prev.map((r) => r.slice());
        const candidates = [];
        for (let y = 0; y < GRID; y++) {
          for (let x = 0; x < GRID; x++) {
            if (next[y][x] === 0) candidates.push([x, y]);
          }
        }
        if (candidates.length === 0) return prev;
        const [x, y] = candidates[Math.floor(Math.random() * candidates.length)];
        const hit = myShipCells.has(gridKey(x, y));
        next[y][x] = hit ? 3 : 2;

        // ✅ if sunk — mark around as miss (gap rule)
        if (hit) {
          const sh = shipByCell(ships, x, y);
          if (sh && isShipSunk(sh, next)) {
            const marked = markAroundShipOnGrid(next, sh.cells);
            for (let yy = 0; yy < GRID; yy++) next[yy] = marked[yy];
          }
        }

        // win check: enemy must hit all my ship cells
        const myTotal = myShipCells.size;
        let enemyHits = 0;
        for (const row of next) for (const v of row) if (v === 3) enemyHits++;
        if (enemyHits >= myTotal && myTotal > 0) {
          setWinner("enemy");
          setScreen("result");
          return next;
        }

        setTurn(hit ? "enemy" : "you");
        if (hit) enemyMove();
        return next;
      });
    }, 520);
  }

  function shootEnemy(x, y) {
    if (turn !== "you") return;

    setEnemyShotsGrid((prev) => {
      const next = prev.map((r) => r.slice());
      if (next[y][x] !== 0) return prev;

      const hit = enemyShips.cellSet.has(gridKey(x, y));
      next[y][x] = hit ? 3 : 2;

      // ✅ if sunk — mark around as miss (gap rule)
      if (hit) {
        const sh = shipByCell(enemyShips.ships, x, y);
        if (sh && isShipSunk(sh, next)) {
          const marked = markAroundShipOnGrid(next, sh.cells);
          for (let yy = 0; yy < GRID; yy++) next[yy] = marked[yy];
        }
      }

      // win check: you must hit all enemy ship cells
      const total = enemyShips.cellSet.size;
      let hits = 0;
      for (const row of next) for (const v of row) if (v === 3) hits++;
      if (hits >= total && total > 0) {
        setWinner("you");
        setScreen("result");
        return next;
      }

      setTurn(hit ? "you" : "enemy");
      if (!hit) enemyMove();
      return next;
    });
  }

  // Counts per length left
  const leftByLen = useMemo(() => {
    const out = new Map();
    for (const s of SHIP_SET) out.set(s.len, s.count);
    for (const sh of ships) {
      if (sh.placed) out.set(sh.len, (out.get(sh.len) || 0) - 1);
    }
    return out;
  }, [ships]);

  const funBg =
    "bg-[radial-gradient(circle_at_20%_10%,rgba(34,211,238,0.22),transparent_40%),radial-gradient(circle_at_80%_20%,rgba(251,191,36,0.22),transparent_40%),radial-gradient(circle_at_50%_90%,rgba(244,63,94,0.14),transparent_45%)]";

  const cardBg = "border-white/15 bg-white/10 backdrop-blur shadow-lg shadow-black/30";

  const turnBadge =
    turn === "you"
      ? "bg-emerald-400/20 text-emerald-100 border-emerald-200/20"
      : "bg-violet-400/15 text-violet-100 border-violet-200/20";

  const myTotalCells = myShipCells.size;

  return (
    <div className={`min-h-screen ${funBg} bg-slate-950 text-slate-50`}>
      <div className="mx-auto w-full max-w-md px-4 py-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Waves className="h-5 w-5 opacity-90" />
                <h1 className="text-xl font-semibold tracking-tight">{UA.appTitle}</h1>
                <Sparkles className="h-4 w-4 opacity-70" />
              </div>
              <p className="mt-1 text-xs text-slate-200/80">{UA.subtitle}</p>
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                <Badge variant="secondary" className="bg-white/10 text-slate-100 border border-white/10">
                  {tg ? UA.telegramDetected : UA.telegramMissing}
                </Badge>
                {user?.first_name ? (
                  <Badge variant="secondary" className="bg-white/10 text-slate-100 border border-white/10">
                    {user.first_name}
                    {user.username ? ` (@${user.username})` : ""}
                  </Badge>
                ) : null}
              </div>
            </div>

            <Button
              variant="secondary"
              className="bg-white/10 hover:bg-white/15 border border-white/10"
              size="icon"
              onClick={resetAll}
              aria-label="reset"
            >
              <RefreshCcw className="h-4 w-4" />
            </Button>
          </div>

          {/* Main card */}
          <div className="mt-4">
            <Card className={cardBg}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  {screen === "home" ? (
                    <ShipIcon className="h-4 w-4 opacity-90" />
                  ) : screen === "lobby" ? (
                    <Shield className="h-4 w-4 opacity-90" />
                  ) : screen === "place" ? (
                    <ShipIcon className="h-4 w-4 opacity-90" />
                  ) : screen === "battle" ? (
                    <Swords className="h-4 w-4 opacity-90" />
                  ) : (
                    <Sparkles className="h-4 w-4 opacity-90" />
                  )}

                  {screen === "home"
                    ? UA.homeTitle
                    : screen === "lobby"
                    ? UA.lobbyTitle
                    : screen === "place"
                    ? UA.placeShips
                    : screen === "battle"
                    ? UA.battleTitle
                    : winner === "you"
                    ? UA.win
                    : UA.lose}
                </CardTitle>
              </CardHeader>

              <CardContent>
                {/* HOME */}
                {screen === "home" ? (
                  <div className="space-y-4">
                    <Tabs defaultValue="create" onValueChange={(v) => setMode(v)}>
                      <TabsList className="grid grid-cols-2 bg-white/10 border border-white/10">
                        <TabsTrigger value="create">{UA.createGame}</TabsTrigger>
                        <TabsTrigger value="join">{UA.joinGame}</TabsTrigger>
                      </TabsList>

                      <TabsContent value="create" className="mt-4 space-y-3">
                        <div className="rounded-2xl border border-white/10 bg-black/15 p-3">
                          <p className="text-sm text-slate-100/90">
                            Хочеш швидкий матч? Створи гру і запроси друга.
                          </p>
                        </div>
                        <Button className="w-full" onClick={startCreate}>
                          {UA.createGame}
                        </Button>
                      </TabsContent>

                      <TabsContent value="join" className="mt-4 space-y-3">
                        <div className="space-y-2">
                          <label className="text-xs text-slate-200/80">{UA.gameCode}</label>
                          <Input
                            value={joinCode}
                            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                            placeholder={UA.enterCode}
                            className="bg-white/10 border-white/15"
                          />
                        </div>
                        <Button className="w-full" onClick={startJoin} disabled={!joinCode.trim()}>
                          {UA.start}
                        </Button>
                      </TabsContent>
                    </Tabs>
                  </div>
                ) : null}

                {/* LOBBY */}
                {screen === "lobby" ? (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-white/10 bg-black/15 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-200/80">{UA.gameCode}</p>
                          <p className="mt-0.5 text-lg font-semibold tracking-widest">{gameCode || "—"}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="secondary"
                            className="bg-white/10 hover:bg-white/15 border border-white/10"
                            size="icon"
                            onClick={() => copyToClipboard(link)}
                            aria-label="copy"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="secondary"
                            className="bg-white/10 hover:bg-white/15 border border-white/10"
                            size="icon"
                            onClick={invite}
                            aria-label="invite"
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-slate-200/80 break-all">{link}</p>
                      <p className="mt-2 text-xs text-slate-200/70">{UA.linkHint}</p>
                    </div>

                    <div className="text-sm text-slate-100/90">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-emerald-300/80" />
                        {UA.waiting}
                      </span>
                      <p className="mt-2 text-xs text-slate-200/70">
                        Для демо натисни <b>Готово</b> — одразу підемо в розстановку.
                      </p>
                    </div>

                    <Separator className="bg-white/10" />

                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        className="flex-1 bg-white/10 hover:bg-white/15 border border-white/10"
                        onClick={() => setScreen("home")}
                      >
                        {UA.back}
                      </Button>
                      <Button className="flex-1" onClick={() => setScreen("place")}>
                        {UA.ready}
                      </Button>
                    </div>
                  </div>
                ) : null}

                {/* PLACE */}
                {screen === "place" ? (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-white/10 bg-black/15 p-3">
                      <p className="text-sm text-slate-100/90">{UA.placementHint}</p>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <Badge className="bg-white/10 text-slate-100 border border-white/10">
                          {UA.placed}: <b className="ml-1">{placedCount}/{totalShips}</b>
                        </Badge>
                        <div className="flex gap-2">
                          <Button
                            variant="secondary"
                            className="bg-white/10 hover:bg-white/15 border border-white/10"
                            size="icon"
                            onClick={() => {
                              const ad = activeDragRef.current;
                              if (ad && ad.len > 1) {
                                const newDir = ad.dir === "h" ? "v" : "h";
                                setActiveDrag({ ...ad, dir: newDir });

                                const ha = hoverAnchorRef.current;
                                if (ha) {
                                  const [ax, ay] = ha;
                                  previewPlacement(ax, ay, ad.shipId, newDir);
                                }
                              } else {
                                // palette rotate when not dragging
                                setPaletteDir((d) => (d === "h" ? "v" : "h"));
                              }
                            }}
                            aria-label="rotate"
                            title={UA.rotate}
                          >
                            <RotateCw className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="secondary"
                            className="bg-white/10 hover:bg-white/15 border border-white/10"
                            onClick={randomizePlacement}
                          >
                            {UA.random}
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Palette */}
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-slate-200/80">
                          {UA.shipsLeft}: {Array.from(leftByLen.entries())
                            .sort((a, b) => b[0] - a[0])
                            .map(([len, left]) => `${len}×${left}`)
                            .join(" · ")}
                        </div>
                        <Badge className="bg-white/10 text-slate-100 border border-white/10">
                          {paletteDir === "h" ? "⇄" : "⇅"}
                        </Badge>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {ships
                          .filter((s) => !s.placed)
                          .map((s) => (
                            <button
                              key={s.id}
                              onPointerDown={() => startDragFromPalette(s.id)}
                              className="rounded-2xl border border-white/10 bg-black/10 px-3 py-2 hover:bg-white/10 active:scale-[0.98] touch-none"
                              title="Перетягни на поле"
                            >
                              <ShipSprite len={s.len} dir={paletteDir} />
                            </button>
                          ))}
                      </div>

                      {ships.filter((s) => s.placed).length ? (
                        <div className="mt-3 text-[11px] text-slate-200/70">
                          Порада: щоб пересунути корабель — натисни на нього на полі і перетягни.
                        </div>
                      ) : null}
                    </div>

                    {/* Board */}
                    <div
                      className="rounded-2xl border border-white/10 bg-black/10 p-3"
                      // ✅ Double-tap / double-click rotates ship 90° while dragging (mobile-friendly)
                      onClick={(e) => {
                        const ad = activeDragRef.current;
                        if (!ad || ad.len <= 1) return;
                        if (e.detail !== 2) return;
                        const newDir = ad.dir === "h" ? "v" : "h";
                        setActiveDrag({ ...ad, dir: newDir });
                        const ha = hoverAnchorRef.current;
                        if (ha) {
                          const [ax, ay] = ha;
                          previewPlacement(ax, ay, ad.shipId, newDir);
                        }
                      }}
                    >
                      <Board
                        shotsGrid={makeEmptyGrid()}
                        ships={ships}
                        mode="place"
                        cellSize={30}
                        disabled={false}
                        hoverCells={hoverCells}
                        hoverValid={hoverValid}
                        onHoverCell={updateHover}
                        onCellPointerDown={(e, x, y) => startDragFromBoard(e, x, y)}
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        className="flex-1 bg-white/10 hover:bg-white/15 border border-white/10"
                        onClick={() => setScreen("lobby")}
                      >
                        {UA.back}
                      </Button>
                      <Button className="flex-1" onClick={goBattle} disabled={!allPlaced}>
                        {UA.continue}
                      </Button>
                    </div>
                  </div>
                ) : null}

                {/* BATTLE */}
                {screen === "battle" ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge className={`${turnBadge} border`}>{turn === "you" ? UA.yourTurn : UA.enemyTurn}</Badge>
                      <div className="text-xs text-slate-200/80">{UA.tapHint}</div>
                    </div>

                    {/* Two separate screens */}
                    <Tabs value={battleTab} onValueChange={(v) => setBattleTab(v)}>
                      <TabsList className="grid grid-cols-2 bg-white/10 border border-white/10">
                        <TabsTrigger value="my">{UA.myField}</TabsTrigger>
                        <TabsTrigger value="enemy">{UA.enemyField}</TabsTrigger>
                      </TabsList>

                      <TabsContent value="my" className="mt-3">
                        <div className="rounded-2xl border border-white/10 bg-black/10 p-3">
                          <Board
                            shotsGrid={myShotsGrid}
                            ships={ships}
                            mode="battle_my"
                            cellSize={30}
                            disabled={true}
                          />
                        </div>
                      </TabsContent>

                      <TabsContent value="enemy" className="mt-3">
                        <div className="rounded-2xl border border-white/10 bg-black/10 p-3">
                          <Board
                            shotsGrid={enemyShotsGrid}
                            ships={[]}
                            mode="battle_enemy"
                            cellSize={30}
                            disabled={turn !== "you"}
                            onCellTap={shootEnemy}
                          />
                        </div>
                      </TabsContent>
                    </Tabs>

                    <Separator className="bg-white/10" />

                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        className="flex-1 bg-white/10 hover:bg-white/15 border border-white/10"
                        onClick={() => setScreen("place")}
                      >
                        {UA.back}
                      </Button>
                      <Button
                        className="flex-1"
                        onClick={() => {
                          setShips(makeShips());
                          setPaletteDir("h");
                          setScreen("place");
                        }}
                      >
                        {UA.reset}
                      </Button>
                    </div>
                  </div>
                ) : null}

                {/* RESULT */}
                {screen === "result" ? (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-white/10 bg-black/15 p-4">
                      <p className="text-lg font-semibold">{winner === "you" ? UA.win : UA.lose}</p>
                      <p className="mt-1 text-sm text-slate-100/90">
                        {winner === "you"
                          ? "Ти потопив(ла) всі кораблі суперника!"
                          : "Ворог потопив усі твої кораблі…"}
                      </p>
                      <p className="mt-3 text-xs text-slate-200/70">
                        У Firebase-версії тут буде реванш, статистика та історія матчів.
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        className="flex-1"
                        onClick={() => {
                          setWinner(null);
                          setMyShotsGrid(makeEmptyGrid());
                          setEnemyShotsGrid(makeEmptyGrid());
                          setTurn("you");
                          setScreen("battle");
                        }}
                      >
                        {UA.playAgain}
                      </Button>
                      <Button
                        variant="secondary"
                        className="flex-1 bg-white/10 hover:bg-white/15 border border-white/10"
                        onClick={resetAll}
                      >
                        {UA.homeTitle}
                      </Button>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <div className="mt-4 text-center text-[11px] text-slate-200/60">
              Підказка: у Telegram можна підлаштувати кнопку “Назад” і тему через Telegram.WebApp API.
            </div>
          </div>
        </motion.div>
      </div>

      {/* Drag ghost */}
      <FloatingDragGhost active={activeDrag} pos={dragPos} />
    </div>
  );
}
