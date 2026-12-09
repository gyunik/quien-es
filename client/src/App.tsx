import { useState } from 'react';
import { getMyId, roomService } from './roomService';
import { RoomState } from './types';
import { HomeScreen } from './components/HomeScreen';
import { WaitingRoom } from './components/WaitingRoom';
import { MatchScreen } from './components/MatchScreen';
import { RoundResultScreen } from './components/RoundResultScreen';

export function App() {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const myId = getMyId();

  const handleResult = (res?: { error?: string }) => {
    if (res?.error) {
      setError(res.error);
    } else {
      setError(null);
    }
  };

  const handleRoomState = (state: RoomState | null) => {
    setRoom(state);
    if (state) setError(null);
  };

  const handleLeave = async () => {
    if (!room) return;
    await roomService.leaveRoom(room.code);
    setRoom(null);
    setError(null);
  };

  if (!room) {
    return (
      <HomeScreen
        error={error}
        onCreateRoom={async (playerName) => {
          const res = await roomService.createRoom(playerName, handleRoomState, setError);
          handleResult(res);
        }}
        onJoinRoom={async (code, playerName) => {
          const res = await roomService.joinRoom(code, playerName, handleRoomState, setError);
          handleResult(res);
        }}
      />
    );
  }

  if (room.status === 'lobby') {
    return (
      <WaitingRoom
        room={room}
        myId={myId}
        error={error}
        onUpdateConfig={async (category, difficulty, rounds) => {
          const res = await roomService.updateConfig(room.code, category, difficulty, rounds);
          handleResult(res);
        }}
        onStartGame={async () => {
          const res = await roomService.startGame(room.code);
          handleResult(res);
        }}
        onLeaveRoom={handleLeave}
      />
    );
  }

  if (room.status === 'playing') {
    return (
      <MatchScreen
        room={room}
        myId={myId}
        error={error}
        onSubmitGuess={async (text) => {
          const res = await roomService.submitGuess(room.code, text);
          handleResult(res);
        }}
        onNextClueOrPass={async () => {
          const res = await roomService.nextClueOrPass(room.code);
          handleResult(res);
        }}
        onLeaveRoom={handleLeave}
      />
    );
  }

  return (
    <RoundResultScreen
      room={room}
      myId={myId}
      onNextRound={async () => {
        const res = await roomService.nextRound(room.code);
        handleResult(res);
      }}
      onPlayAgain={async () => {
        const res = await roomService.playAgain(room.code);
        handleResult(res);
      }}
      onBackToLobby={async () => {
        const res = await roomService.backToLobby(room.code);
        handleResult(res);
      }}
    />
  );
}

export default App;
