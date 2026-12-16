"use client";

/*
  Game data layer.

  Right now everything lives in this browser's localStorage, so you can build and
  test the whole flow (host -> share link -> join -> play -> leaderboard) with two tabs.
  Friends on other devices can't see the room until this file is backed by a real
  database. Every page talks to the functions below, so swapping in Supabase, Firebase
  or your own API only means rewriting this one file.
*/

import { useEffect, useState } from "react";

export type Player = { id: string; name: string; checked: string[] };

export type Game = {
  code: string;
  title: string;
  host: string;
  hostPlayerId: string;
  moments: string[];
  players: Player[];
  createdAt: number;
};

export const DEFAULT_MOMENTS = [
  "Travelled abroad",
  "Found love",
  "Learned to code",
  "Went to a concert",
  "Tried new food",
  "Won something",
  "Threw a party",
  "Made big money",
  "Made memories",
];

const KEY = "crb:games";
const EVENT = "crb:games-changed";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I to avoid mix-ups

type Store = Record<string, Game>;

function read(): Store {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Store;
  } catch {
    return {};
  }
}

function write(store: Store) {
  window.localStorage.setItem(KEY, JSON.stringify(store));
  window.dispatchEvent(new Event(EVENT));
}

const newId = () => Math.random().toString(36).slice(2, 10);

export const normalizeCode = (value: string) =>
  value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);

function makeCode(store: Store) {
  let code = "";
  do {
    code = Array.from({ length: 5 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");
  } while (store[code]);
  return code;
}

const meKey = (code: string) => `crb:me:${code}`;

export function getGame(code: string): Game | null {
  return read()[normalizeCode(code)] ?? null;
}

export function listGames(): Game[] {
  return Object.values(read()).sort((a, b) => b.createdAt - a.createdAt);
}

export function getMyPlayerId(code: string): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(meKey(normalizeCode(code)));
}

export function createGame(input: { title: string; host: string; moments: string[] }): Game {
  const store = read();
  const code = makeCode(store);
  const hostPlayerId = newId();
  const game: Game = {
    code,
    title: input.title,
    host: input.host,
    hostPlayerId,
    moments: input.moments,
    players: [{ id: hostPlayerId, name: input.host, checked: [] }],
    createdAt: Date.now(),
  };
  store[code] = game;
  write(store);
  window.localStorage.setItem(meKey(code), hostPlayerId);
  return game;
}

/** Adds a player to a room and remembers them on this device. Returns their id, or null if the room doesn't exist. */
export function joinGame(code: string, name: string): string | null {
  const store = read();
  const game = store[normalizeCode(code)];
  if (!game) return null;
  const player: Player = { id: newId(), name, checked: [] };
  game.players.push(player);
  write(store);
  window.localStorage.setItem(meKey(game.code), player.id);
  return player.id;
}

export function toggleMoment(code: string, playerId: string, label: string) {
  const store = read();
  const player = store[normalizeCode(code)]?.players.find((p) => p.id === playerId);
  if (!player) return;
  player.checked = player.checked.includes(label)
    ? player.checked.filter((item) => item !== label)
    : [...player.checked, label];
  write(store);
}

export const ranked = (players: Player[]) =>
  [...players].sort((a, b) => b.checked.length - a.checked.length || a.name.localeCompare(b.name));

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb); // other tabs
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Live game state. `ready` is false until the browser has been read, so pages can avoid a "not found" flash. */
export function useGame(code: string) {
  const [state, setState] = useState<{ ready: boolean; game: Game | null }>({ ready: false, game: null });

  useEffect(() => {
    const sync = () => setState({ ready: true, game: getGame(code) });
    sync();
    return subscribe(sync);
  }, [code]);

  return state;
}

/** Live list of rooms on this device. */
export function useGames() {
  const [state, setState] = useState<{ ready: boolean; games: Game[] }>({ ready: false, games: [] });

  useEffect(() => {
    const sync = () => setState({ ready: true, games: listGames() });
    sync();
    return subscribe(sync);
  }, []);

  return state;
}