"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, LoaderCircle, Trophy, Users } from "lucide-react";
import { PartyCard, RoomPageShell } from "../../../components/multiplayer/RoomPageShell";
import { useRoomRealtime } from "../../../components/multiplayer/use-room-realtime";

type GameData = {
  game: { id: string; title: string; roomCode: string; boardSize: number; status: string };
  player: { id: string; displayName: string };
  board: { position: number; question: string; completed: boolean }[];
  score: { score: number; completed_squares: number; completed_lines: number };
};

export default function GameBoard({ roomCode }: { roomCode: string }) {
  const [data, setData] = useState<GameData | null>(null);
  const [hostTitle, setHostTitle] = useState("");
  const [hostMode, setHostMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [marking, setMarking] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    const response = await fetch(`/api/games/${roomCode}/me`, { cache: "no-store" });
    const result = await response.json();
    if (response.status === 401) {
      const dashboard = await fetch(`/api/games/${roomCode}/dashboard`, { cache: "no-store" });
      if (dashboard.ok) {
        const host = await dashboard.json();
        setHostMode(true);
        setHostTitle(host.game.title);
        setData((current) => current && ({ ...current, game: host.game }));
        setError("");
        return;
      }
      setError(result.error || "Your player session has expired.");
      return;
    }
    if (!response.ok) throw new Error(result.error || "Unable to load your board.");
    setHostMode(false);
    setHostTitle("");
    setData(result);
    setError("");
  }, [roomCode]);

  const connected = useRoomRealtime(data?.game.id ?? null, () => { void refresh().catch((cause) => setError(cause.message)); });
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void refresh().catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load your game."); }).finally(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [refresh]);

  const mark = async (position: number) => {
    if (marking !== null || data?.board[position]?.completed) return;
    setMarking(position);
    const response = await fetch(`/api/games/${roomCode}/score`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ position }) });
    const result = await response.json();
    setMarking(null);
    if (!response.ok) { setError(result.error || "Unable to mark square."); return; }
    await refresh();
  };

  if (loading) return <RoomPageShell narrow><div className="flex justify-center py-24"><LoaderCircle className="animate-spin text-[#F3D9A0]"/></div></RoomPageShell>;
  if (hostMode) return <RoomPageShell narrow><PartyCard className="text-center"><Trophy className="mx-auto mb-4 text-[#F3D9A0]" size={34}/><h1 className="text-3xl font-extrabold">Game is live!</h1><p className="mt-2 text-[#D9CFF0]">{hostTitle}. Your players are on their cards.</p><div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row"><Link href={`/host/${roomCode}`} className="rounded-full border border-white/20 px-6 py-3 font-bold">Host dashboard</Link><Link href={`/leaderboard/${roomCode}`} className="rounded-full bg-[#F3D9A0] px-6 py-3 font-bold text-[#1B0E38]">Live leaderboard</Link></div></PartyCard></RoomPageShell>;
  if (!data) return <RoomPageShell narrow><PartyCard><p role="alert" className="text-center text-[#FF8CA3]">{error || "This game is unavailable."}</p><Link href={`/join/${roomCode}`} className="mt-4 block text-center text-[#F3D9A0]">Return to the invite</Link></PartyCard></RoomPageShell>;

  return <RoomPageShell>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[0.18em] text-[#F3D9A0]">Your card · {data.player.displayName}</p><h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">{data.game.title}</h1><p className="mt-2 text-sm text-[#D9CFF0]">Mark a square when it’s true for you.</p></div><div className="flex items-center gap-2 rounded-2xl bg-[#F3D9A0] px-4 py-3 text-[#1B0E38]"><Trophy size={18}/><span className="text-2xl font-black">{data.score.score}</span><span className="text-xs font-bold">PTS</span></div></div>
    {error && <p role="alert" className="mb-4 rounded-xl border border-red-300/25 bg-red-400/10 p-3 text-sm text-red-100">{error}</p>}
    <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
      <PartyCard className="!bg-[#F3D9A0] !text-[#1B0E38] !p-3 sm:!p-5"><div className="mb-3 flex items-center justify-between px-1"><span className="text-xs font-black tracking-widest">BINGO · {data.game.boardSize} × {data.game.boardSize}</span><span className="font-[family-name:var(--font-hand)] text-xl text-[#8F6BFF]">good luck!</span></div><div className="grid gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${data.game.boardSize}, minmax(0, 1fr))` }}>{data.board.map((square) => <button key={square.position} type="button" aria-pressed={square.completed} onClick={() => void mark(square.position)} disabled={square.completed || marking !== null || data.game.status !== "in_progress"} className={`relative flex aspect-square min-h-0 items-center justify-center rounded-lg border p-1.5 text-center text-[10px] font-bold leading-tight transition hover:-translate-y-0.5 hover:bg-[#FF5A7E]/15 disabled:cursor-default sm:p-2 sm:text-sm ${square.completed ? "border-[#FF5A7E] bg-[#FF5A7E]/20 text-[#1B0E38]" : "border-[#1B0E38]/20 bg-[#FBF4E6] text-[#1B0E38]"}`}>{marking === square.position ? <LoaderCircle className="animate-spin" size={18}/> : <>{square.question}{square.completed && <Check className="absolute right-1 top-1 text-[#FF5A7E]" size={14}/>}</>}</button>)}</div><p className="mt-3 text-center text-xs text-[#1B0E38]/65">10 points per square · 30 bonus points per completed line · first line gets +100</p></PartyCard>
      <div className="space-y-4"><PartyCard className="!p-5"><div className="flex items-center justify-between"><span className="text-sm font-bold text-[#D9CFF0]">Your progress</span><Users size={17} className="text-[#F3D9A0]"/></div><p className="mt-2 text-3xl font-black text-[#F3D9A0]">{data.score.completed_squares}<span className="text-lg text-[#B7AAD6]"> / {data.board.length}</span></p><p className="mt-1 text-xs text-[#B7AAD6]">{data.score.completed_lines} completed line{data.score.completed_lines === 1 ? "" : "s"}</p></PartyCard><PartyCard className="!p-5"><p className="text-sm text-[#B7AAD6]">Room status</p><p className="mt-1 font-extrabold capitalize text-[#F3D9A0]">{data.game.status.replaceAll("_", " ")}</p><p className="mt-2 text-xs text-[#B7AAD6]">{connected ? "Score updates are live." : "Reconnecting to live updates…"}</p><Link href={`/leaderboard/${roomCode}`} className="mt-4 flex min-h-11 items-center justify-center rounded-full bg-[#F3D9A0] px-4 text-sm font-bold text-[#1B0E38]">View leaderboard</Link></PartyCard></div>
    </div>
  </RoomPageShell>;
}
