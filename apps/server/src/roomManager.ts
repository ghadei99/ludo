import { applyAction, applyAuthoritativeRoll, createGame, currentPlayer } from "@natural-ludo/game-engine";
import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { MemoryRollStore } from "./persistence/memoryRollStore.js";
import { ROLL_ENTROPY_SOURCE, type DiceRollRecord, type RollStore } from "./persistence/rollStore.js";
import type { CommandResult, Room, Seat } from "./protocol.js";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode(): string {
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  }
  return code;
}

function generateToken(): string {
  return randomBytes(24).toString("base64url");
}

function publicError(code: string, error: string): CommandResult {
  return { ok: false, code, error };
}

export function toSnapshot(room: Room, playerId: string, rolls: RollStore = new MemoryRollStore()) {
  const you = room.seats.find((seat) => seat.playerId === playerId);
  if (!you) {
    throw new Error("Seat not found for snapshot");
  }
  return {
    code: room.code,
    hostPlayerId: room.hostPlayerId,
    maxPlayers: room.maxPlayers,
    seats: room.seats.map(({ playerToken: _token, ...seat }) => seat),
    status: room.status,
    game: room.game,
    revision: room.revision,
    you: { playerId: you.playerId, displayName: you.displayName, color: you.color, connected: you.connected },
    playerToken: you.playerToken,
    rolls: room.game ? rolls.listByGame(room.game.gameId) : [],
  };
}

export class RoomManager {
  constructor(private readonly rolls: RollStore = new MemoryRollStore()) {}

  snapshot(room: Room, playerId: string) {
    return toSnapshot(room, playerId, this.rolls);
  }

  private readonly rooms = new Map<string, Room>();

  get(code: string): Room | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  createRoom(input: { displayName: string; maxPlayers: number }): CommandResult {
    const maxPlayers = input.maxPlayers;
    if (maxPlayers < 2 || maxPlayers > 4) {
      return publicError("UNSUPPORTED_PLAYER_COUNT", "This client supports 2–4 players until 5/6-player geometry is finalized.");
    }
    let code = generateCode();
    while (this.rooms.has(code)) {
      code = generateCode();
    }
    const seat: Seat = {
      playerId: randomUUID(),
      playerToken: generateToken(),
      displayName: input.displayName.trim() || "Player",
      color: "",
      connected: true,
    };
    const room: Room = {
      code,
      hostPlayerId: seat.playerId,
      maxPlayers,
      seats: [seat],
      status: "WAITING",
      game: null,
      revision: 1,
    };
    this.assignColors(room);
    this.rooms.set(code, room);
    return { ok: true, room, events: [], you: seat };
  }

  joinRoom(input: { code: string; displayName: string; playerToken?: string }): CommandResult {
    const room = this.get(input.code);
    if (!room) {
      return publicError("ROOM_NOT_FOUND", "No room uses that code.");
    }
    if (input.playerToken) {
      return this.rejoinRoom({ code: input.code, playerToken: input.playerToken });
    }
    if (room.status !== "WAITING") {
      return publicError("GAME_ALREADY_STARTED", "This game has already started. Rejoin with your player token.");
    }
    if (room.seats.length >= room.maxPlayers) {
      return publicError("ROOM_FULL", "This room is full.");
    }
    const seat: Seat = {
      playerId: randomUUID(),
      playerToken: generateToken(),
      displayName: input.displayName.trim() || `Player ${room.seats.length + 1}`,
      color: "",
      connected: true,
    };
    room.seats.push(seat);
    this.assignColors(room);
    room.revision += 1;
    return { ok: true, room, events: [], you: seat };
  }

  rejoinRoom(input: { code: string; playerToken: string }): CommandResult {
    const room = this.get(input.code);
    if (!room) {
      return publicError("ROOM_NOT_FOUND", "No room uses that code.");
    }
    const seat = room.seats.find((item) => item.playerToken === input.playerToken);
    if (!seat) {
      return publicError("UNKNOWN_PLAYER", "This device is not seated in the room. A new player was not created.");
    }
    seat.connected = true;
    room.revision += 1;
    return { ok: true, room, events: [], you: seat };
  }

  markDisconnected(code: string, playerId: string): void {
    const room = this.get(code);
    if (!room) {
      return;
    }
    const seat = room.seats.find((item) => item.playerId === playerId);
    if (!seat) {
      return;
    }
    seat.connected = false;
    room.revision += 1;
  }

  startGame(input: { code: string; playerId: string }): CommandResult {
    const room = this.get(input.code);
    if (!room) {
      return publicError("ROOM_NOT_FOUND", "No room uses that code.");
    }
    const you = room.seats.find((seat) => seat.playerId === input.playerId);
    if (!you) {
      return publicError("UNKNOWN_PLAYER", "You are not in this room.");
    }
    if (you.playerId !== room.hostPlayerId) {
      return publicError("NOT_HOST", "Only the host can start the game.");
    }
    if (room.seats.length < 2) {
      return publicError("NOT_ENOUGH_PLAYERS", "Need at least two players.");
    }
    if (room.seats.length !== room.maxPlayers) {
      return publicError("WAITING_FOR_PLAYERS", "Wait until every seat is filled.");
    }
    if (room.game) {
      return publicError("GAME_ALREADY_STARTED", "The game has already started.");
    }
    const game = createGame({
      playerCount: room.maxPlayers as 2 | 3 | 4,
      gameId: randomUUID(),
    });
    this.assignColors(room);
    room.game = game;
    room.status = "PLAYING";
    room.revision += 1;
    return { ok: true, room, events: [], you };
  }

  rollDice(input: { code: string; playerId: string }): CommandResult {
    const seated = this.requireTurn(input);
    if (!seated.ok) {
      return seated;
    }
    const { room, you } = seated;
    if (!room.game || room.game.phase !== "WAITING_FOR_ROLL") {
      return publicError("WRONG_PHASE", "It is not time to roll. Duplicate rolls are ignored.");
    }
    const applied = applyAuthoritativeRoll(room.game);
    if (!applied.ok) {
      return publicError(applied.error.code, applied.error.message);
    }
    const rolled = applied.events.find((event) => event.type === "DICE_ROLLED");
    if (!rolled || rolled.type !== "DICE_ROLLED") {
      return publicError("INVALID_DICE", "Authoritative roll produced no face.");
    }
    const record: DiceRollRecord = {
      rollId: randomUUID(),
      gameId: applied.state.gameId,
      turnNumber: rolled.turnNumber,
      playerId: you.playerId,
      result: rolled.result,
      createdAt: new Date().toISOString(),
      entropySource: ROLL_ENTROPY_SOURCE,
    };
    this.rolls.append(record);
    room.game = applied.state;
    room.status = applied.state.status === "COMPLETED" ? "COMPLETED" : "PLAYING";
    room.revision += 1;
    return { ok: true, room, events: applied.events, you };
  }

  selectGoti(input: { code: string; playerId: string; gotiId: string }): CommandResult {
    const seated = this.requireTurn(input);
    if (!seated.ok) {
      return seated;
    }
    const { room, you } = seated;
    if (!room.game || room.game.phase !== "MOVE_SELECTION") {
      return publicError("WRONG_PHASE", "It is not time to move a goti.");
    }
    const applied = applyAction(room.game, { type: "SELECT_GOTI", gotiId: input.gotiId });
    if (!applied.ok) {
      return publicError(applied.error.code, applied.error.message);
    }
    room.game = applied.state;
    room.status = applied.state.status === "COMPLETED" ? "COMPLETED" : "PLAYING";
    room.revision += 1;
    return { ok: true, room, events: applied.events, you };
  }

  private requireTurn(input: { code: string; playerId: string }): CommandResult {
    const room = this.get(input.code);
    if (!room) {
      return publicError("ROOM_NOT_FOUND", "No room uses that code.");
    }
    const you = room.seats.find((seat) => seat.playerId === input.playerId);
    if (!you) {
      return publicError("UNKNOWN_PLAYER", "You are not in this room.");
    }
    if (!room.game) {
      return publicError("GAME_NOT_STARTED", "The host has not started the game.");
    }
    const current = currentPlayer(room.game);
    if (current.color !== you.color) {
      return publicError("NOT_YOUR_TURN", "It is not your turn.");
    }
    return { ok: true, room, events: [], you };
  }

  private assignColors(room: Room): void {
    const gameColors = room.game?.players.map((player) => player.color);
    const fallback =
      room.maxPlayers === 2
        ? ["red", "yellow"]
        : room.maxPlayers === 3
          ? ["red", "green", "yellow"]
          : ["red", "green", "yellow", "blue"];
    const colors = gameColors ?? fallback;
    room.seats.forEach((seat, index) => {
      const color = colors[index];
      if (color) {
        seat.color = color;
      }
    });
  }
}
