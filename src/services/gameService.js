import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  runTransaction,
} from 'firebase/firestore';
import { db, isFirebaseReady } from '../lib/firebase';

/**
 * Convert ships to Firestore-compatible format (cells as objects instead of arrays)
 */
function serializeShips(ships) {
  if (!ships || !Array.isArray(ships)) return ships;
  return ships.map(ship => ({
    ...ship,
    cells: ship.cells ? ship.cells.map(([x, y]) => ({ x, y })) : []
  }));
}

/**
 * Convert ships from Firestore format back to app format (cells as arrays)
 */
function deserializeShips(ships) {
  if (!ships || !Array.isArray(ships)) return ships;
  return ships.map(ship => ({
    ...ship,
    cells: ship.cells ? ship.cells.map(cell => {
      // Handle both formats: new format {x, y} or old format [x, y]
      if (Array.isArray(cell)) {
        return cell; // Already in correct format
      } else if (cell && typeof cell === 'object' && 'x' in cell && 'y' in cell) {
        return [cell.x, cell.y]; // Convert from {x, y} to [x, y]
      }
      return cell; // Fallback
    }) : []
  }));
}

/**
 * Convert 2D shotsGrid to Firestore-compatible format (flatten to 1D)
 */
function serializeShotsGrid(grid) {
  if (!grid || !Array.isArray(grid)) return null;
  // Flatten: [row*10 + col] = value
  const flat = [];
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < (grid[y]?.length || 0); x++) {
      flat[y * 10 + x] = grid[y][x] || 0;
    }
  }
  return flat;
}

/**
 * Convert shotsGrid from Firestore format back to 2D array
 */
function deserializeShotsGrid(flat) {
  if (!flat) return null;
  if (Array.isArray(flat[0]) && Array.isArray(flat[0][0])) {
    // Already 2D array (old format)
    return flat;
  }
  // Convert from flat array to 2D
  const grid = Array.from({ length: 10 }, () => Array.from({ length: 10 }, () => 0));
  if (Array.isArray(flat)) {
    for (let i = 0; i < flat.length; i++) {
      const y = Math.floor(i / 10);
      const x = i % 10;
      if (y < 10 && x < 10) {
        grid[y][x] = flat[i] || 0;
      }
    }
  }
  return grid;
}

/**
 * Create a new game
 */
export async function createGame(userId, gameCode, userName) {
  if (!isFirebaseReady()) {
    throw new Error('Firebase is not configured. Please set up your Firebase credentials in .env.local');
  }
  const gameRef = doc(db, 'games', gameCode);
  
  await setDoc(gameRef, {
    player1: {
      userId,
      userName: userName || 'Player 1',
      ships: serializeShips([]),
      shotsGrid: serializeShotsGrid(null),
      ready: false,
    },
    player2: null,
    turn: 'player1',
    status: 'waiting',
    winner: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return gameRef;
}

/**
 * Join an existing game
 */
export async function joinGame(userId, gameCode, userName) {
  if (!isFirebaseReady()) {
    throw new Error('Firebase is not configured. Please set up your Firebase credentials in .env.local');
  }
  const gameRef = doc(db, 'games', gameCode);
  
  return runTransaction(db, async (transaction) => {
    const gameSnap = await transaction.get(gameRef);
    
    if (!gameSnap.exists()) {
      throw new Error('Game not found');
    }

    const gameData = gameSnap.data();
    
    // Check if user is already player1
    if (gameData.player1?.userId === userId) {
      // User is already player1, return success (no-op)
      console.log('User is already player1, no-op');
      return gameData;
    }
    
    // Check if user is already player2
    if (gameData.player2?.userId === userId) {
      // User is already player2, return success (no-op)
      console.log('User is already player2, no-op');
      return gameData;
    }
    
    // Check if game is full (and user is not already a player)
    if (gameData.player2 !== null) {
      console.log('Game is full, cannot join');
      throw new Error('Game is full');
    }

    console.log('Adding player2 to game, updating status to placing');
    transaction.update(gameRef, {
      player2: {
        userId,
        userName: userName || 'Player 2',
        ships: serializeShips([]),
        shotsGrid: serializeShotsGrid(null),
        ready: false,
      },
      status: 'placing',
      updatedAt: serverTimestamp(),
    });

    // Return updated data for consistency
    const updatedData = {
      ...gameData,
      player2: {
        userId,
        userName: userName || 'Player 2',
        ships: serializeShips([]),
        shotsGrid: serializeShotsGrid(null),
        ready: false,
      },
      status: 'placing',
    };
    
    return updatedData;
  });
}

/**
 * Update player's ship placement
 */
export async function updatePlayerShips(gameCode, playerId, ships) {
  if (!isFirebaseReady()) {
    console.warn('Firebase not configured, cannot update ships');
    return;
  }
  const gameRef = doc(db, 'games', gameCode);
  const gameSnap = await getDoc(gameRef);
  
  if (!gameSnap.exists()) {
    throw new Error('Game not found');
  }

  const gameData = gameSnap.data();
  const isPlayer1 = gameData.player1?.userId === playerId;
  const isPlayer2 = gameData.player2?.userId === playerId;

  if (!isPlayer1 && !isPlayer2) {
    throw new Error('Not a player in this game');
  }

  const field = isPlayer1 ? 'player1' : 'player2';
  
  await updateDoc(gameRef, {
    [`${field}.ships`]: serializeShips(ships),
    updatedAt: serverTimestamp(),
  });
}

/**
 * Mark player as ready
 */
export async function markPlayerReady(gameCode, playerId) {
  if (!isFirebaseReady()) {
    throw new Error('Firebase is not configured. Please set up your Firebase credentials in .env.local');
  }
  const gameRef = doc(db, 'games', gameCode);
  
  return runTransaction(db, async (transaction) => {
    const gameSnap = await transaction.get(gameRef);
    
    if (!gameSnap.exists()) {
      throw new Error('Game not found');
    }

    const gameData = gameSnap.data();
    const isPlayer1 = gameData.player1?.userId === playerId;
    const isPlayer2 = gameData.player2?.userId === playerId;

    if (!isPlayer1 && !isPlayer2) {
      throw new Error('Not a player in this game');
    }

    const field = isPlayer1 ? 'player1' : 'player2';
    const updates = {
      [`${field}.ready`]: true,
      updatedAt: serverTimestamp(),
    };

    // If both players are ready, start battle
    const p1Ready = gameData.player1?.ready || false;
    const p2Ready = gameData.player2?.ready || false;
    
    if (isPlayer1 ? p2Ready : p1Ready) {
      updates.status = 'battle';
      updates.turn = 'player1'; // Player 1 goes first
    }

    transaction.update(gameRef, updates);
  });
}

/**
 * Make a shot
 */
export async function makeShot(gameCode, playerId, x, y) {
  if (!isFirebaseReady()) {
    throw new Error('Firebase is not configured. Please set up your Firebase credentials in .env.local');
  }
  const gameRef = doc(db, 'games', gameCode);
  
  return runTransaction(db, async (transaction) => {
    const gameSnap = await transaction.get(gameRef);
    
    if (!gameSnap.exists()) {
      throw new Error('Game not found');
    }

    const gameData = gameSnap.data();
    
    if (gameData.status !== 'battle') {
      throw new Error('Game is not in battle phase');
    }

    const isPlayer1 = gameData.player1?.userId === playerId;
    const isPlayer2 = gameData.player2?.userId === playerId;

    if (!isPlayer1 && !isPlayer2) {
      throw new Error('Not a player in this game');
    }

    // Check if it's player's turn
    const currentTurn = gameData.turn;
    const isMyTurn = (isPlayer1 && currentTurn === 'player1') || (isPlayer2 && currentTurn === 'player2');
    
    if (!isMyTurn) {
      throw new Error('Not your turn');
    }

    // Get opponent's data
    const opponentField = isPlayer1 ? 'player2' : 'player1';
    const myField = isPlayer1 ? 'player1' : 'player2';
    const opponent = gameData[opponentField];
    const myData = gameData[myField];

    if (!opponent || !myData) {
      throw new Error('Opponent not found');
    }

    // Initialize shots grid if needed (deserialize if needed)
    let myShotsGrid = myData.shotsGrid 
      ? deserializeShotsGrid(myData.shotsGrid)
      : Array.from({ length: 10 }, () => Array.from({ length: 10 }, () => 0));
    
    // Check if already shot here
    if (myShotsGrid[y][x] !== 0) {
      throw new Error('Already shot here');
    }

    // Check if hit - deserialize opponent ships first
    const opponentShips = deserializeShips(opponent.ships || []);
    const opponentShipCells = new Set();
    for (const ship of opponentShips) {
      if (ship.placed && ship.cells && Array.isArray(ship.cells)) {
        for (const cell of ship.cells) {
          // Handle both array [x, y] and object {x, y} formats
          const [cx, cy] = Array.isArray(cell) ? cell : [cell.x, cell.y];
          opponentShipCells.add(`${cx}:${cy}`);
        }
      }
    }

    const hit = opponentShipCells.has(`${x}:${y}`);
    myShotsGrid[y][x] = hit ? 3 : 2; // 3 = hit, 2 = miss

    // Check if ship is sunk
    if (hit) {
      const hitShip = opponentShips.find(ship => {
        if (!ship.placed || !ship.cells || !Array.isArray(ship.cells)) return false;
        return ship.cells.some(cell => {
          const [cx, cy] = Array.isArray(cell) ? cell : [cell.x, cell.y];
          return cx === x && cy === y;
        });
      });
      
      if (hitShip && hitShip.cells) {
        const allHit = hitShip.cells.every(cell => {
          const [cx, cy] = Array.isArray(cell) ? cell : [cell.x, cell.y];
          return myShotsGrid[cy] && myShotsGrid[cy][cx] === 3;
        });
        if (allHit) {
          // Ship sunk - mark around as miss (gap rule)
          for (const cell of hitShip.cells) {
            const [cx, cy] = Array.isArray(cell) ? cell : [cell.x, cell.y];
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const nx = cx + dx;
                const ny = cy + dy;
                if (nx >= 0 && nx < 10 && ny >= 0 && ny < 10 && myShotsGrid[ny] && myShotsGrid[ny][nx] === 0) {
                  myShotsGrid[ny][nx] = 2; // miss
                }
              }
            }
          }
        }
      }
    }

    // Check win condition
    let allShipsSunk = true;
    for (const ship of opponentShips) {
      if (ship.placed && ship.cells && Array.isArray(ship.cells)) {
        const shipSunk = ship.cells.every(cell => {
          const [cx, cy] = Array.isArray(cell) ? cell : [cell.x, cell.y];
          return myShotsGrid[cy] && myShotsGrid[cy][cx] === 3;
        });
        if (!shipSunk) {
          allShipsSunk = false;
          break;
        }
      }
    }

    const updates = {
      [`${myField}.shotsGrid`]: serializeShotsGrid(myShotsGrid),
      updatedAt: serverTimestamp(),
    };

    if (allShipsSunk) {
      updates.status = 'finished';
      updates.winner = playerId;
    } else {
      // Switch turn only on miss - if hit, player gets another turn
      if (!hit) {
        updates.turn = isPlayer1 ? 'player2' : 'player1';
      }
      // If hit, don't update turn - player keeps their turn
    }

    transaction.update(gameRef, updates);
  });
}

/**
 * Subscribe to game state changes
 */
export function subscribeToGame(gameCode, callback) {
  if (!isFirebaseReady()) {
    console.warn('Firebase not configured, cannot subscribe to game');
    return () => {}; // Return no-op unsubscribe function
  }
  const gameRef = doc(db, 'games', gameCode);
  
  return onSnapshot(gameRef, (snapshot) => {
    if (snapshot.exists()) {
      const data = snapshot.data();
      // Deserialize ships for both players
      if (data.player1?.ships) {
        data.player1.ships = deserializeShips(data.player1.ships);
      }
      if (data.player2?.ships) {
        data.player2.ships = deserializeShips(data.player2.ships);
      }
      // Deserialize shotsGrid for both players
      if (data.player1?.shotsGrid) {
        data.player1.shotsGrid = deserializeShotsGrid(data.player1.shotsGrid);
      }
      if (data.player2?.shotsGrid) {
        data.player2.shotsGrid = deserializeShotsGrid(data.player2.shotsGrid);
      }
      callback(data);
    } else {
      callback(null);
    }
  });
}

// Export deserialize function for use in components
export { deserializeShips, serializeShips };

