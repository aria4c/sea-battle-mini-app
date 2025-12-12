import { useEffect, useState, useRef } from 'react';
import { subscribeToGame } from '../services/gameService';
import { isFirebaseReady } from '../lib/firebase';

export function useGameState(gameCode, currentUserId) {
  const [gameData, setGameData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const unsubscribeRef = useRef(null);

  useEffect(() => {
    if (!gameCode) {
      setGameData(null);
      setLoading(false);
      return;
    }

    if (!isFirebaseReady()) {
      setError('Firebase is not configured. Please set up your Firebase credentials in .env.local');
      setGameData(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    unsubscribeRef.current = subscribeToGame(gameCode, (data) => {
      if (data === null) {
        setError('Game not found');
        setGameData(null);
      } else {
        console.log('Game state updated:', {
          status: data.status,
          player1: data.player1?.userId,
          player2: data.player2?.userId,
          currentUserId
        });
        setGameData(data);
        setError(null);
      }
      setLoading(false);
    });

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [gameCode]);

  // Determine which player the current user is
  const isPlayer1 = gameData?.player1?.userId === currentUserId;
  const isPlayer2 = gameData?.player2?.userId === currentUserId;
  const myPlayer = isPlayer1 ? 'player1' : isPlayer2 ? 'player2' : null;
  const opponentPlayer = isPlayer1 ? 'player2' : isPlayer2 ? 'player1' : null;
  
  const myData = myPlayer ? gameData?.[myPlayer] : null;
  const opponentData = opponentPlayer ? gameData?.[opponentPlayer] : null;
  const isMyTurn = gameData?.turn === myPlayer;

  return {
    gameData,
    loading,
    error,
    isPlayer1,
    isPlayer2,
    myPlayer,
    opponentPlayer,
    myData,
    opponentData,
    isMyTurn,
  };
}

