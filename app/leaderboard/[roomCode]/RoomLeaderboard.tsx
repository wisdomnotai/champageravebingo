"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { LoaderCircle, Radio, Trophy } from "lucide-react";
import gsap from "gsap";
import { AnimatedRow } from "../../../components/multiplayer/AnimatedRow";
import { PartyCard, RoomPageShell } from "../../../components/multiplayer/RoomPageShell";
import { useRoomRealtime } from "../../../components/multiplayer/use-room-realtime";

type Snapshot = {
  game: { id: string; title: string; roomCode: string; status: string };
  players: { id: string; display_name: string; joined_at: string }[];
  scores: { player_id: string; score: number; completed_squares: number; completed_lines: number }[];
};

const podium = ["🥇", "🥈", "🥉"];

export default function RoomLeaderboard({ roomCode }: { roomCode: string }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState("");
  const pendingRects = useRef(new Map<string, DOMRect>());
  const pendingScores = useRef(new Map<string, number>());
  const snapshotRef = useRef(snapshot);
  const refresh = useCallback(async () => {
    const response = await fetch(`/api/games/${roomCode}`, { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load leaderboard.");
    document.querySelectorAll<HTMLElement>("[data-leaderboard-player]").forEach((row) => {
      const playerId = row.dataset.leaderboardPlayer;
      if (playerId) pendingRects.current.set(playerId, row.getBoundingClientRect());
    });
    if (snapshotRef.current) {
      for (const score of snapshotRef.current.scores) pendingScores.current.set(score.player_id, score.score);
    }
    setSnapshot(result);
    setError("");
  }, [roomCode]);
  const connected = useRoomRealtime(snapshot?.game.id ?? null, () => { void refresh().catch((cause) => setError(cause.message)); });
  useEffect(() => { snapshotRef.current = snapshot; }, [snapshot]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load leaderboard."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  useLayoutEffect(() => {
    if (!snapshot) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pendingRects.current.clear();
      pendingScores.current.clear();
      return;
    }
    document.querySelectorAll<HTMLElement>("[data-leaderboard-player]").forEach((row) => {
      const playerId = row.dataset.leaderboardPlayer;
      if (!playerId) return;
      const previous = pendingRects.current.get(playerId);
      if (previous) {
        const current = row.getBoundingClientRect();
        const x = previous.left - current.left;
        const y = previous.top - current.top;
        if (x || y) gsap.fromTo(row, { x, y }, { x: 0, y: 0, duration: 0.55, ease: "power3.out", overwrite: "auto" });
      }
      const previousScore = pendingScores.current.get(playerId);
      const scoreElement = row.querySelector(".leaderboard-score");
      if (previousScore !== undefined && scoreElement) {
        const currentScore = snapshot.scores.find((item) => item.player_id === playerId)?.score;
        if (currentScore !== undefined && currentScore !== previousScore) {
          gsap.fromTo(scoreElement, { scale: 1.35, color: "#FF5A7E" }, { scale: 1, color: "#F3D9A0", duration: 0.65, ease: "elastic.out(1, 0.4)" });
        }
      }
    });
    pendingRects.current.clear();
    pendingScores.current.clear();
  }, [snapshot]);

  const rankings = useMemo(() => {
    if (!snapshot) return [];
    const scoreByPlayer = new Map(snapshot.scores.map((entry) => [entry.player_id, entry]));
    return snapshot.players.map((player) => ({ player, score: scoreByPlayer.get(player.id) ?? { score: 0, completed_squares: 0, completed_lines: 0 } }))
      .sort((a, b) => b.score.score - a.score.score || a.player.display_name.localeCompare(b.player.display_name));
  }, [snapshot]);

  if (!snapshot) return <RoomPageShell narrow><PartyCard>{error ? <p role="alert" className="text-center text-[#FF8CA3]">{error}</p> : <div className="flex justify-center py-16"><LoaderCircle className="animate-spin text-[#F3D9A0]"/></div>}</PartyCard></RoomPageShell>;

  return <RoomPageShell narrow><div className="mb-7 text-center"><Trophy className="mx-auto mb-4 text-[#F3D9A0]" size={36}/><p className="text-xs font-black uppercase tracking-[0.2em] text-[#F3D9A0]">{snapshot.game.title}</p><h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">Leaderboard</h1><p className="mt-3 inline-flex items-center gap-2 text-sm text-[#D9CFF0]"><Radio size={15} className={connected ? "text-emerald-300" : "text-amber-300"}/>{connected ? "Live scores" : "Connecting to live scores"}</p></div>
    {error && <p role="alert" className="mb-4 rounded-xl bg-red-400/10 p-3 text-sm text-red-100">{error}</p>}
    <PartyCard><div className="mb-4 flex items-center justify-between border-b border-white/10 pb-4"><h2 className="font-extrabold">Room rankings</h2><span className="text-xs font-black tracking-widest text-[#F3D9A0]">{snapshot.game.roomCode}</span></div>
      {rankings.length === 0 ? <div className="py-10 text-center"><p className="font-bold">No players yet</p><p className="mt-1 text-sm text-[#B7AAD6]">Scores will appear when the game begins.</p></div> : <ol className="space-y-2">{rankings.map(({ player, score }, index) => <AnimatedRow key={player.id} className={`leaderboard-row flex items-center gap-3 rounded-2xl border p-3 sm:p-4 ${index < 3 ? "border-[#F3D9A0]/20 bg-[#F3D9A0]/[0.06]" : "border-white/10 bg-[#1B0E38]/60"}`}><div data-leaderboard-player={player.id} className="flex min-w-0 flex-1 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8F6BFF]/25 font-black text-[#F3D9A0]">{index < 3 ? podium[index] : index + 1}</span><div className="min-w-0 flex-1"><p className="truncate font-bold">{player.display_name}</p><p className="text-xs text-[#B7AAD6]">{score.completed_squares} squares · {score.completed_lines} lines</p></div><p className="leaderboard-score text-xl font-black text-[#F3D9A0]">{score.score}<span className="ml-1 text-[10px] tracking-wide text-[#B7AAD6]">PTS</span></p></div></AnimatedRow>)}</ol>}
      {snapshot.game.status === "waiting" && <p className="mt-5 rounded-xl border border-white/10 p-3 text-center text-xs text-[#B7AAD6]">Scores are provisional until gameplay starts.</p>}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">{snapshot.game.status === "in_progress" && <Link href={`/game/${roomCode}`} className="flex min-h-12 flex-1 items-center justify-center rounded-full bg-[#F3D9A0] px-5 font-bold text-[#1B0E38]">Back to my card</Link>}<Link href={`/join/${roomCode}`} className="flex min-h-12 flex-1 items-center justify-center rounded-full border border-white/20 px-5 font-bold">Room invite</Link></div>
    </PartyCard></RoomPageShell>;
}
