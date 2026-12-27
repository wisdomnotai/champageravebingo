import "server-only";

import { createHash, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";
import { createAdminClient } from "./supabase/admin";

export const PLAYER_LIMIT = 50;
export const MINIMUM_PLAYERS = 2;
export const PLAYER_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
export const POINTS_PER_SQUARE = 10;
export const POINTS_PER_LINE = 30;
export const FIRST_LINE_BONUS = 100;

export type RoomGame = {
  id: string;
  title: string;
  room_code: string;
  board_size: number;
  status: string;
  expires_at: string | null;
  game_type?: string;
};

export function hashCredential(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function safeHashEqual(a: string, b: string) {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function getRoom(roomCode: string) {
  const normalized = roomCode.toUpperCase();
  if (!/^[A-F0-9]{8}$/.test(normalized)) return null;
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("games")
    .select("id, title, room_code, board_size, status, expires_at, game_type")
    .eq("room_code", normalized)
    .maybeSingle();
  return data as RoomGame | null;
}

export async function authorizeHost(request: NextRequest, roomCode: string) {
  const normalized = roomCode.toUpperCase();
  const token = request.cookies.get(`crb_host_${normalized}`)?.value;
  if (!token || !/^[0-9a-f]{64}$/i.test(token)) return null;

  const supabase = createAdminClient();
  const { data } = await supabase
    .from("games")
    .select("id, title, room_code, board_size, status, expires_at, game_type, host_token_hash")
    .eq("room_code", normalized)
    .maybeSingle();
  if (
    !data ||
    (data.expires_at && new Date(data.expires_at).getTime() <= Date.now()) ||
    !safeHashEqual(hashCredential(token), data.host_token_hash)
  ) return null;
  return data as RoomGame & { host_token_hash: string };
}

export async function authorizePlayer(request: NextRequest, roomCode: string) {
  const token = request.cookies.get(`crb_player_${roomCode.toUpperCase()}`)?.value;
  if (!token || !/^[0-9a-f]{64}$/i.test(token)) return null;

  const supabase = createAdminClient();
  const { data: session } = await supabase
    .from("player_sessions")
    .select("player_id, token_hash, expires_at, revoked_at")
    .eq("token_hash", hashCredential(token))
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (!session) return null;

  const { data: player } = await supabase
    .from("players")
    .select("id, game_id, display_name, status")
    .eq("id", session.player_id)
    .eq("status", "active")
    .maybeSingle();
  if (!player) return null;
  return { token, tokenHash: hashCredential(token), player };
}

export function credentialMatches(rawToken: string, expectedHash: string) {
  return safeHashEqual(hashCredential(rawToken), expectedHash);
}