import { useEffect, useState } from 'react';
import { socket } from './socket';
import { RoomState } from './types';
import { HomeScreen } from './components/HomeScreen';
import { WaitingRoom } from './components/WaitingRoom';
import { MatchScreen } from './components/MatchScreen';
import { RoundResultScreen } from './components/RoundResultScreen';

export function App() {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [myId, setMyId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onConnect = () => {
      setMyId(socket.id || '');
    };

    const onRoomState = (state: RoomState) => {
      setRoom(state);
      setError(null);
    };

    socket.on('connect', onConnect);
    socket.on('room_state', onRoomState);
    if (socket.connected && socket.id) {
      setMyId(socket.id);
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('room_state', onRoomState);
    };
  }, []);

  const handleAck = (res?: { error?: string }) => {
    if (res?.error) {
      setError(res.error);
    } else {
      setError(null);
    }
  };

  const handleLeave = () => {
    if (!room) return;
    socket.emit('leave_room', { code: room.code }, () => {
      setRoom(null);
      setError(null);
    });
  };

  if (!room) {
    return (
      <HomeScreen
        error={error}
        onCreateRoom={(playerName) => socket.emit('create_room', { playerName }, handleAck)}
        onJoinRoom={(code, playerName) =>
          socket.emit('join_room', { code, playerName }, handleAck)
        }
      />
    );
  }

  if (room.status === 'lobby') {
    return (
      <WaitingRoom
        room={room}
        myId={myId}
        error={error}
        onUpdateConfig={(category, difficulty, rounds) =>
          socket.emit('update_config', { code: room.code, category, difficulty, rounds }, handleAck)
        }
        onStartGame={() => socket.emit('start_game', { code: room.code }, handleAck)}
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
        onSubmitGuess={(text) =>
          socket.emit('submit_guess', { code: room.code, text }, handleAck)
        }
        onNextClueOrPass={() =>
          socket.emit('next_clue_or_pass', { code: room.code }, handleAck)
        }
        onLeaveRoom={handleLeave}
      />
    );
  }

  return (
    <RoundResultScreen
      room={room}
      myId={myId}
      onNextRound={() => socket.emit('next_round', { code: room.code }, handleAck)}
      onPlayAgain={() => socket.emit('play_again', { code: room.code }, handleAck)}
      onBackToLobby={() => socket.emit('back_to_lobby', { code: room.code }, handleAck)}
    />
  );
}

export default App;
