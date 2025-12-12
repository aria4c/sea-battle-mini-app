import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Badge } from "./components/ui/badge";
import { Input } from "./components/ui/input";
import { Separator } from "./components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./components/ui/tabs";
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
import { useTelegram } from "./hooks/useTelegram";
import { useGameState } from "./hooks/useGameState";
import {
  createGame,
  joinGame,
  updatePlayerShips,
  markPlayerReady,
  makeShot,
} from "./services/gameService";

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
  connected: "Суперник підключився!",
  connecting: "Підключення…",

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
  error: "Помилка",
  gameNotFound: "Гру не знайдено",
  gameFull: "Гра вже заповнена",
};

const GRID = 10;

const SHIP_SET = [
  { len: 4, count: 1 },
  { len: 3, count: 2 },
  { len: 2, count: 3 },
  { len: 1, count: 4 },
];

function makeEmptyGrid() {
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

function makeShips() {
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
  const ignoreCells = new Set();
  if (ignoreShipId) {
    const sh = ships.find((s) => s.id === ignoreShipId);
    if (sh?.placed) for (const [x, y] of sh.cells) ignoreCells.add(gridKey(x, y));
  }

  const forbidden = new Set();
  for (const sh of ships) {
    if (!sh.placed) continue;
    for (const [x, y] of sh.cells) {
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

function ShipSprite({ len, dir = "h", tiny }) {
  const blocks = Array.from({ length: len }, (_, i) => i);
  const size = tiny ? "h-6" : "h-8";
  const w = tiny ? "w-6" : "w-8";
  return (
    <div className={`inline-flex ${dir === "h" ? "flex-row" : "flex-col"} gap-1`}>
      {blocks.map((i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: i * 0.05, duration: 0.2 }}
          className={`${w} ${size} rounded-xl border border-white/15 bg-gradient-to-b from-amber-200/40 to-amber-500/25 shadow-sm shadow-black/20 relative`}
        >
          <div className="absolute inset-0 rounded-xl" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }} />
          <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-900/35 border border-white/10" />
        </motion.div>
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
    <motion.button
      disabled={disabled}
      style={{ width: sizePx, height: sizePx }}
      className={`${base} ${bg} ${disabled ? "opacity-75" : "hover:bg-white/15"} ${hi}`}
      onPointerDown={onPointerDown}
      onPointerEnter={onPointerEnter}
      onClick={onClick}
      aria-label="cell"
      whileHover={!disabled ? { scale: 1.05 } : undefined}
      whileTap={!disabled ? { scale: 0.95 } : undefined}
      animate={state === 3 ? { scale: [1, 1.1, 1] } : undefined}
      transition={{ duration: 0.2 }}
    >
      <div className="relative h-full w-full">
        {overlay}
        {state === 2 ? (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute inset-0 grid place-items-center text-[10px] opacity-70"
          >
            •
          </motion.span>
        ) : null}
        {state === 3 ? (
          <motion.span
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200 }}
            className="absolute inset-0 grid place-items-center text-[11px]"
          >
            ✷
          </motion.span>
        ) : null}
      </div>
    </motion.button>
  );
}

function ShipCellOverlay({ segment }) {
  const common =
    "absolute inset-0 m-[2px] rounded-lg border border-white/15 bg-gradient-to-b from-amber-200/45 to-amber-500/25 shadow-sm shadow-black/20";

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

  const idx = ship.cells.findIndex(([cx, cy]) => cx === x && cy === y);
  if (idx === -1) return null;
  if (idx === 0) return { segment: "start" };
  if (idx === ship.len - 1) return { segment: "end" };
  return { segment: "mid" };
}

function buildShipLookup(ships) {
  const map = new Map();
  for (const sh of ships || []) {
    if (!sh.placed) continue;
    for (const [x, y] of sh.cells || []) map.set(gridKey(x, y), sh);
  }
  return map;
}

function Board({
  shotsGrid,
  ships,
  mode,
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
  
  // Generate persistent userId (use Telegram ID if available, otherwise generate unique ID)
  const [userId] = useState(() => {
    if (user?.id) {
      return user.id.toString();
    }
    // Use sessionStorage so each browser tab gets a unique ID (for testing)
    // This allows testing with multiple tabs on the same machine
    const stored = sessionStorage.getItem('sea_battle_user_id');
    if (stored) {
      return stored;
    }
    const newId = `guest_${Math.random().toString(36).substr(2, 9)}_${Date.now()}`;
    sessionStorage.setItem('sea_battle_user_id', newId);
    return newId;
  });
  
  const userName = user?.first_name || user?.username || "Гравець";

  const [screen, setScreen] = useState("home");
  const [mode, setMode] = useState("create");
  // Get gameCode from URL hash if available, otherwise use state
  const getGameCodeFromHash = () => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash;
      const m = hash.match(/game=([A-Z0-9]{4,10})/i);
      return m?.[1]?.toUpperCase() || "";
    }
    return "";
  };

  const [gameCode, setGameCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Placement
  const [ships, setShips] = useState(() => makeShips());
  const [paletteDir, setPaletteDir] = useState("h");
  const [activeDrag, setActiveDrag] = useState(null);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
  const [hoverAnchor, setHoverAnchor] = useState(null);
  const [hoverCells, setHoverCells] = useState(null);
  const [hoverValid, setHoverValid] = useState(false);

  const activeDragRef = useRef(null);
  const hoverAnchorRef = useRef(null);
  useEffect(() => {
    activeDragRef.current = activeDrag;
  }, [activeDrag]);
  useEffect(() => {
    hoverAnchorRef.current = hoverAnchor;
  }, [hoverAnchor]);

  // Use Firebase game state
  const {
    gameData,
    loading: gameLoading,
    error: gameError,
    isPlayer1,
    isPlayer2,
    myPlayer,
    opponentPlayer,
    myData,
    opponentData,
    isMyTurn,
  } = useGameState(gameCode, userId);

  // Sync ships from Firebase
  useEffect(() => {
    if (myData?.ships && Array.isArray(myData.ships) && myData.ships.length > 0) {
      setShips(myData.ships);
    }
  }, [myData?.ships]);

  // Track if we've attempted to auto-join to prevent multiple attempts
  const autoJoinAttemptedRef = useRef(new Set());
  const hasCheckedHashRef = useRef(false);

  // Auto-join from URL hash - check on mount and when hash changes
  useEffect(() => {
    if (!userId) return; // Wait for userId to be set
    
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const m = hash.match(/game=([A-Z0-9]{4,10})/i);
    if (m?.[1]) {
      const c = m[1].toUpperCase();
      
      // Check if we've already attempted to join this game code
      if (autoJoinAttemptedRef.current.has(c)) {
        return; // Already attempted
      }
      
      // Only auto-join if we're on home screen OR if we haven't checked the hash yet (initial load)
      if (screen === "home" || !hasCheckedHashRef.current) {
        hasCheckedHashRef.current = true;
        autoJoinAttemptedRef.current.add(c);
        
        // Call startJoin function which handles everything properly
        console.log("Auto-join: Detected game code in URL, joining:", c);
        setJoinCode(c);
        // Use the same logic as startJoin but without the button click
        (async () => {
          try {
            setLoading(true);
            setError(null);
            setMode("join");
            setGameCode(c);
            console.log("Auto-join: Joining game with code:", c, "userId:", userId);
            await joinGame(userId, c, userName);
            console.log("Auto-join: Game joined successfully");
            setScreen("lobby");
          } catch (err) {
            console.error("Auto-join: Error joining game:", err);
            // If error is "Game is full" or "already player", it's expected
            if (err.message && (
                err.message.includes("Game is full") ||
                err.message.includes("already player"))) {
              console.log("Auto-join: Already in game or game full - this is expected");
              setMode("join");
              setGameCode(c);
              setScreen("lobby");
            } else {
              setError(err?.message || UA.gameNotFound);
              setGameCode("");
              // Remove from attempted set so user can retry
              autoJoinAttemptedRef.current.delete(c);
            }
          } finally {
            setLoading(false);
          }
        })();
      }
    } else {
      hasCheckedHashRef.current = true; // Mark as checked even if no game code
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, screen]); // Run when userId is available or screen changes

  // Reset auto-join flag when going back to home
  useEffect(() => {
    if (screen === "home") {
      autoJoinAttemptedRef.current.clear();
      hasCheckedHashRef.current = false;
    }
  }, [screen]);

  // Auto-advance screens based on game state
  useEffect(() => {
    if (!gameData) return;

    console.log("Game state check:", {
      status: gameData.status,
      screen,
      isPlayer1,
      isPlayer2,
      hasOpponent: !!opponentData,
      player1: gameData.player1?.userId,
      player2: gameData.player2?.userId,
      currentUserId: userId
    });

    if (gameData.status === "waiting" && screen === "lobby") {
      // Stay in lobby - waiting for opponent
    } else if (gameData.status === "placing" && screen === "lobby" && (isPlayer1 || isPlayer2)) {
      console.log("Advancing to place screen");
      setScreen("place");
    } else if (gameData.status === "battle" && screen === "place") {
      console.log("Advancing to battle screen");
      setScreen("battle");
    } else if (gameData.status === "finished" && screen === "battle") {
      console.log("Advancing to result screen");
      setScreen("result");
    }
  }, [gameData?.status, screen, isPlayer1, isPlayer2, opponentData, userId]);

  // Battle state from Firebase
  const myShotsGrid = useMemo(() => {
    if (!opponentData?.shotsGrid) return makeEmptyGrid();
    return opponentData.shotsGrid;
  }, [opponentData?.shotsGrid]);

  const enemyShotsGrid = useMemo(() => {
    if (!myData?.shotsGrid) return makeEmptyGrid();
    return myData.shotsGrid;
  }, [myData?.shotsGrid]);

  const turn = useMemo(() => {
    if (!gameData) return "you";
    return isMyTurn ? "you" : "enemy";
  }, [gameData, isMyTurn]);

  const winner = useMemo(() => {
    if (!gameData || gameData.status !== "finished") return null;
    return gameData.winner === userId ? "you" : "enemy";
  }, [gameData, userId]);

  const [battleTab, setBattleTab] = useState("enemy");
  
  // Auto-switch to enemy field when it's your turn, but allow manual switching
  useEffect(() => {
    if (screen === "battle" && isMyTurn) {
      setBattleTab("enemy");
    } else if (screen === "battle" && !isMyTurn) {
      setBattleTab("my");
    }
  }, [isMyTurn, screen]);

  // Pointer tracking
  useEffect(() => {
    function onMove(e) {
      if (!activeDrag) return;
      setDragPos({ x: e.clientX, y: e.clientY });
    }
    function onUp(e) {
      if (!activeDrag) return;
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
    setError(null);
  }

  async function startCreate() {
    console.log("startCreate called", { loading, userId });
    try {
      setLoading(true);
      setError(null);
      const c = randomCode();
      setMode("create");
      setGameCode(c);
      // Update URL hash so game code is always available
      if (typeof window !== "undefined") {
        window.location.hash = `game=${c}`;
      }
      console.log("Creating game with code:", c, "userId:", userId);
      await createGame(userId, c, userName);
      console.log("Game created successfully");
      setScreen("lobby");
    } catch (err) {
      console.error("Error creating game:", err);
      setError(err.message || UA.error);
    } finally {
      setLoading(false);
    }
  }

  async function startJoin() {
    console.log("startJoin called", { loading, joinCode, userId });
    try {
      setLoading(true);
      setError(null);
      const c = joinCode.trim().toUpperCase();
      if (!c) {
        console.log("No join code provided");
        setLoading(false);
        return;
      }
      setMode("join");
      setGameCode(c);
      // Update URL hash so game code is always available
      if (typeof window !== "undefined") {
        window.location.hash = `game=${c}`;
      }
      console.log("Joining game with code:", c, "userId:", userId);
      await joinGame(userId, c, userName);
      console.log("Game joined successfully");
      setScreen("lobby");
    } catch (err) {
      console.error("Error joining game:", err);
      setError(err.message || UA.gameNotFound);
      setGameCode("");
    } finally {
      setLoading(false);
    }
  }

  function invite() {
    const code = gameCode || getGameCodeFromHash();
    if (!code) return;
    const text = "Запрошую тебе в Морський Бій 🛟🇺🇦";
    const base = typeof window !== "undefined" ? window.location.origin + window.location.pathname : "";
    const url = `${base}#game=${code}`;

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
    if (!sh || sh.placed) return;
    setActiveDrag({ shipId, len: sh.len, dir: paletteDir, from: "palette" });
  }

  function startDragFromBoard(e, x, y) {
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
      const valid = placementValidWithGap(cells, next, sh.id);
      if (!valid) return prev;

      sh.placed = true;
      sh.dir = dir;
      sh.cells = cells;

      // Sync to Firebase
      if (gameCode && (isPlayer1 || isPlayer2)) {
        updatePlayerShips(gameCode, userId, next).catch((err) => {
          console.error("Failed to update ships:", err);
        });
      }

      return next;
    });
  }

  function randomizePlacement() {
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

    // Sync to Firebase
    if (gameCode && (isPlayer1 || isPlayer2)) {
      updatePlayerShips(gameCode, userId, placed).catch((err) => {
        console.error("Failed to update ships:", err);
      });
    }
  }

  async function markReady() {
    try {
      setLoading(true);
      await markPlayerReady(gameCode, userId);
    } catch (err) {
      setError(err.message || UA.error);
    } finally {
      setLoading(false);
    }
  }

  async function shootEnemy(x, y) {
    if (!isMyTurn || !gameCode) return;
    try {
      await makeShot(gameCode, userId, x, y);
    } catch (err) {
      setError(err.message || UA.error);
    }
  }

  const totalShips = useMemo(() => makeShips().length, []);
  const placedCount = useMemo(() => ships.filter((s) => s.placed).length, [ships]);
  const allPlaced = placedCount === totalShips;
  const myReady = myData?.ready || false;
  const opponentReady = opponentData?.ready || false;
  const bothReady = myReady && opponentReady;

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

  const link = useMemo(() => {
    const base = typeof window !== "undefined" ? window.location.origin + window.location.pathname : "";
    const code = gameCode || getGameCodeFromHash();
    return `${base}#game=${code || ""}`;
  }, [gameCode]);

  return (
    <div className={`min-h-screen ${funBg} bg-slate-950 text-slate-50`}>
      <div className="mx-auto w-full max-w-md px-4 py-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Waves className="h-5 w-5 opacity-90" />
                <h1 className="text-xl font-semibold tracking-tight">{UA.appTitle}</h1>
                <Sparkles className="h-4 w-4 opacity-70" />
              </div>
              <p className="mt-1 text-xs text-slate-200/80">{UA.subtitle}</p>
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                <Badge className="bg-white/10 text-slate-100 border border-white/10">
                  {tg ? UA.telegramDetected : UA.telegramMissing}
                </Badge>
                {user?.first_name ? (
                  <Badge className="bg-white/10 text-slate-100 border border-white/10">
                    {user.first_name}
                    {user.username ? ` (@${user.username})` : ""}
                  </Badge>
                ) : null}
              </div>
            </div>

            <motion.div
              whileHover={{ scale: 1.1, rotate: 180 }}
              whileTap={{ scale: 0.9 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <Button
                className="bg-white/10 hover:bg-white/15 border border-white/10"
                size="icon"
                onClick={resetAll}
                aria-label="reset"
              >
                <RefreshCcw className="h-4 w-4" />
              </Button>
            </motion.div>
          </div>

          <div className="mt-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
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
                {error && (
                  <div className="mb-4 rounded-lg bg-rose-500/20 border border-rose-400/30 p-3 text-sm text-rose-100">
                    {error}
                  </div>
                )}

                {screen === "home" ? (
                  <div className="space-y-4">
                    <Tabs value={mode} onValueChange={(v) => setMode(v)}>
                      <TabsList className="grid grid-cols-2 bg-white/10 border border-white/10">
                        <TabsTrigger value="create">{UA.createGame}</TabsTrigger>
                        <TabsTrigger value="join">{UA.joinGame}</TabsTrigger>
                      </TabsList>

                      <TabsContent value="create" className="mt-4 space-y-3">
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                          className="rounded-2xl border border-white/10 bg-black/15 p-3"
                        >
                          <p className="text-sm text-slate-100/90">
                            Хочеш швидкий матч? Створи гру і запроси друга.
                          </p>
                        </motion.div>
                        <Button 
                          className="w-full" 
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log("Create button clicked");
                            startCreate();
                          }} 
                          disabled={loading}
                        >
                          {loading ? UA.connecting : UA.createGame}
                        </Button>
                      </TabsContent>

                      <TabsContent value="join" className="mt-4 space-y-3">
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                          className="space-y-2"
                        >
                          <label className="text-xs text-slate-200/80">{UA.gameCode}</label>
                          <Input
                            value={joinCode}
                            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                            placeholder={UA.enterCode}
                            className="bg-white/10 border-white/15"
                          />
                        </motion.div>
                        <Button 
                          className="w-full" 
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log("Join button clicked", { joinCode });
                            startJoin();
                          }} 
                          disabled={!joinCode.trim() || loading}
                        >
                          {loading ? UA.connecting : UA.start}
                        </Button>
                      </TabsContent>
                    </Tabs>
                  </div>
                ) : null}

                {screen === "lobby" ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-4"
                  >
                    <div className="rounded-2xl border border-white/10 bg-black/15 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-200/80">{UA.gameCode}</p>
                          <motion.p
                            initial={{ scale: 0.8 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 200 }}
                            className="mt-0.5 text-lg font-semibold tracking-widest"
                          >
                            {gameCode || getGameCodeFromHash() || "—"}
                          </motion.p>
                        </div>
                        <div className="flex gap-2">
                          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                            <Button
                              className="bg-white/10 hover:bg-white/15 border border-white/10"
                              size="icon"
                              onClick={() => copyToClipboard(link)}
                              aria-label="copy"
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                          </motion.div>
                          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                            <Button
                              className="bg-white/10 hover:bg-white/15 border border-white/10"
                              size="icon"
                              onClick={invite}
                              aria-label="invite"
                            >
                              <Send className="h-4 w-4" />
                            </Button>
                          </motion.div>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-slate-200/80 break-all">{link}</p>
                      <p className="mt-2 text-xs text-slate-200/70">{UA.linkHint}</p>
                    </div>

                    <div className="text-sm text-slate-100/90">
                      {gameLoading ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-amber-300/80 animate-pulse" />
                          {UA.connecting}
                        </span>
                      ) : opponentData ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-emerald-300/80" />
                          {UA.connected}
                        </span>
                      ) : gameData?.status === "placing" ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-blue-300/80 animate-pulse" />
                          Готово до гри! Натисніть "Готовий"
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-emerald-300/80" />
                          {UA.waiting}
                        </span>
                      )}
                    </div>

                    <Separator className="bg-white/10" />

                    <div className="flex gap-2">
                      <Button
                        className="flex-1 bg-white/10 hover:bg-white/15 border border-white/10"
                        onClick={() => setScreen("home")}
                      >
                        {UA.back}
                      </Button>
                      {opponentData ? (
                        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="flex-1">
                          <Button className="w-full" onClick={() => setScreen("place")} disabled={loading}>
                            {UA.ready}
                          </Button>
                        </motion.div>
                      ) : (
                        <Button className="flex-1" disabled>
                          {UA.waiting}
                        </Button>
                      )}
                    </div>
                  </motion.div>
                ) : null}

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
                                setPaletteDir((d) => (d === "h" ? "v" : "h"));
                              }
                            }}
                            aria-label="rotate"
                            title={UA.rotate}
                          >
                            <RotateCw className="h-4 w-4" />
                          </Button>
                          <Button
                            className="bg-white/10 hover:bg-white/15 border border-white/10"
                            onClick={randomizePlacement}
                          >
                            {UA.random}
                          </Button>
                        </div>
                      </div>
                    </div>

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
                    </div>

                    <div
                      className="rounded-2xl border border-white/10 bg-black/10 p-3"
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
                        className="flex-1 bg-white/10 hover:bg-white/15 border border-white/10"
                        onClick={() => setScreen("lobby")}
                      >
                        {UA.back}
                      </Button>
                      <Button
                        className="flex-1"
                        onClick={markReady}
                        disabled={!allPlaced || loading || myReady}
                      >
                        {myReady ? "Очікуємо суперника…" : bothReady ? UA.continue : UA.ready}
                      </Button>
                    </div>
                  </div>
                ) : null}

                {screen === "battle" ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <motion.div
                        animate={turn === "you" ? { scale: [1, 1.05, 1] } : undefined}
                        transition={{ duration: 0.5, repeat: turn === "you" ? Infinity : 0, repeatDelay: 1 }}
                      >
                        <Badge className={`${turnBadge} border`}>{turn === "you" ? UA.yourTurn : UA.enemyTurn}</Badge>
                      </motion.div>
                      <div className="text-xs text-slate-200/80">{UA.tapHint}</div>
                    </div>

                    <Tabs value={battleTab} onValueChange={setBattleTab}>
                      <TabsList className="grid grid-cols-2 bg-white/10 border border-white/10">
                        <TabsTrigger value="my">{UA.myField}</TabsTrigger>
                        <TabsTrigger value="enemy">{UA.enemyField}</TabsTrigger>
                      </TabsList>

                      <AnimatePresence mode="wait">
                        {battleTab === "my" && (
                          <TabsContent value="my" className="mt-3" key="my">
                            <motion.div
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 20 }}
                              transition={{ duration: 0.2 }}
                              className="rounded-2xl border border-white/10 bg-black/10 p-3"
                            >
                              <Board
                                shotsGrid={myShotsGrid}
                                ships={ships}
                                mode="battle_my"
                                cellSize={30}
                                disabled={true}
                              />
                            </motion.div>
                          </TabsContent>
                        )}
                        {battleTab === "enemy" && (
                          <TabsContent value="enemy" className="mt-3" key="enemy">
                            <motion.div
                              initial={{ opacity: 0, x: 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: -20 }}
                              transition={{ duration: 0.2 }}
                              className="rounded-2xl border border-white/10 bg-black/10 p-3"
                            >
                              <Board
                                shotsGrid={enemyShotsGrid}
                                ships={[]}
                                mode="battle_enemy"
                                cellSize={30}
                                disabled={!isMyTurn}
                                onCellTap={shootEnemy}
                              />
                            </motion.div>
                          </TabsContent>
                        )}
                      </AnimatePresence>
                    </Tabs>
                  </div>
                ) : null}

                {screen === "result" ? (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-white/10 bg-black/15 p-4">
                      <p className="text-lg font-semibold">{winner === "you" ? UA.win : UA.lose}</p>
                      <p className="mt-1 text-sm text-slate-100/90">
                        {winner === "you"
                          ? "Ти потопив(ла) всі кораблі суперника!"
                          : "Ворог потопив усі твої кораблі…"}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button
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
            </motion.div>

            <div className="mt-4 text-center text-[11px] text-slate-200/60">
              Підказка: у Telegram можна підлаштувати кнопку "Назад" і тему через Telegram.WebApp API.
            </div>
          </div>
        </motion.div>
      </div>

      <FloatingDragGhost active={activeDrag} pos={dragPos} />
    </div>
  );
}

