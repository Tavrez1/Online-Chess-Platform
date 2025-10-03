import { useState } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import io from 'socket.io-client';
import { useEffect } from 'react';

const socket = io("http://localhost:8000");

function App() {
  const [game, setGame] = useState(new Chess());
  const [playerChance, setPlayerChance] = useState("white");
  const [waitLobby,setLobby] = useState(true);

  useEffect(() => {
    socket.on("chance", (chance) => {
      setPlayerChance(chance);
    });

    socket.on("gameStatus", (newGame) => {
      const updatedGame = new Chess(newGame.fen);  // recreate from FEN
      console.log("updatedGame", updatedGame);
      
      setGame(updatedGame);
    });

    socket.on("waitLobby", (msg) => {
      setLobby(msg);
    });

    socket.on("playerDisconnected",()=>{
      alert("Player disconnected")
      setLobby(true)
    })

    // Cleanup on unmount
    return () => {
      socket.off("chance");
      socket.off("gameStatus");
      socket.off("waitLobby");
      socket.off("playerDisconnected");
    };
  }, []);

  

  if(waitLobby){
    return (
      <div className='w-full h-screen flex justify-center items-center bg-gray-900 text-white'>
        <h1>Waiting for a player to join</h1>
      </div>
    );
  }

  

  function makeMove(sourceSquare, targetSquare) {
    const gameCopy = new Chess(game.fen()); // clone current state
    const move = gameCopy.move({
      from: sourceSquare,
      to: targetSquare,
      promotion: 'q', // promote to queen automatically
    });

    if (move === null) return false; // illegal move — reject it

    setGame(gameCopy); // legal move — update state
    socket.emit("move",move); // send move to server
    return true;
  }

  function onDrop(sourceSquare, targetSquare) {
    const moveIsValid = makeMove(sourceSquare, targetSquare);
    return moveIsValid;
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-600">
      <div className="w-fit">
        <Chessboard
          position={game.fen()}
          onPieceDrop={onDrop}
          boardWidth={500}
          boardOrientation={playerChance}
        />
      </div>
    </div>
  );
}

export default App;
