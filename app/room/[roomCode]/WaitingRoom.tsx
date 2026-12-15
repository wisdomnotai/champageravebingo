"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle, Radio, Users } from "lucide-react";
import { PartyCard, RoomPageShell } from "../../../components/multiplayer/RoomPageShell";
import { AnimatedRow } from "../../../components/multiplayer/AnimatedRow";
import { useRoomRealtime } from "../../../components/multiplayer/use-room-realtime";

type WaitingData = {
  game: { id: string; title: string; roomCode: string; boardSize: number; status: string };
  players: { id: string; display_name: string; joined_at: string }[];
  player: { id: string; displayName: string };
};

export default function WaitingRoom({ roomCode }: { roomCode: string }) {
  const router = useRouter();
  const [data, setData] = useState<WaitingData | null>(null);
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const countdownStarted = useRef(false);

  const refresh = useCallback(async () => {
    try {
      const [publicResponse, meResponse] = await Promise.all([
        fetch(`/api/games/${roomCode}`, { cache: "no-store" }),
        fetch(`/api/games/${roomCode}/me`, { cache: "no-store" }),
      ]);
      if (meResponse.status === 401) { setRemoved(true); return; }
      const [publicResult, meResult] = await Promise.all([publicResponse.json(), meResponse.json()]);
      if (!publicResponse.ok || !meResponse.ok) throw new Error(publicResult.error || meResult.error || "Unable to load the waiting room.");
      setRemoved(false);
      setError("");
      setData({ ...publicResult, player: meResult.player });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to connect. Retrying when the room updates.");
    }
  }, [roomCode]);

  const connected = useRoomRealtime(data?.game.id ?? null, refresh);
  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);
  useEffect(() => {
    if (data?.game.status !== "in_progress" || countdownStarted.current) return;
    countdownStarted.current = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.replace(`/game/${roomCode}`);
      return;
    }
    let remaining = 3;
    let interval: number | undefined;
    const startTimer = window.setTimeout(() => {
      setCountdown(remaining);
      interval = window.setInterval(() => {
        remaining -= 1;
        setCountdown(remaining);
        if (remaining <= 0) {
          if (interval) window.clearInterval(interval);
          router.replace(`/game/${roomCode}`);
        }
      }, 650);
    }, 0);
    return () => {
      window.clearTimeout(startTimer);
      if (interval) window.clearInterval(interval);
    };
  }, [data?.game.status, roomCode, router]);

  if (removed) return <RoomPageShell narrow><PartyCard className="text-center"><div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FF5A7E]/15 text-[#FF8CA3]"><CheckCircle2/></div><h1 className="text-2xl font-extrabold">You’ve left the room</h1><p className="mt-2 text-sm text-[#D9CFF0]">The host removed your player session, so this game is no longer available to you.</p><Link href={`/join/${roomCode}`} className="mt-6 inline-flex min-h-12 items-center rounded-full bg-[#F3D9A0] px-6 font-bold text-[#1B0E38]">Return to invite</Link></PartyCard></RoomPageShell>;
  if (!data) return <RoomPageShell narrow><PartyCard>{error ? <p role="alert" className="text-center text-[#FF8CA3]">{error}</p> : <div className="flex justify-center py-16"><LoaderCircle className="animate-spin text-[#F3D9A0]"/></div>}</PartyCard></RoomPageShell>;

  return <RoomPageShell>
    {countdown !== null && <div role="status" aria-live="assertive" className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#1B0E38]/95 px-6 text-center backdrop-blur-md"><p className="text-sm font-black uppercase tracking-[0.25em] text-[#F3D9A0]">Game starting</p><p key={countdown} className="mt-3 text-8xl font-black text-[#FF5A7E]" aria-label={countdown <= 0 ? "Go" : String(countdown)}>{countdown <= 0 ? "GO!" : countdown}</p><p className="mt-3 text-lg text-[#D9CFF0]">Get your bingo card ready.</p></div>}
    <div className="mb-7 text-center"><p className="text-xs font-black uppercase tracking-[0.2em] text-[#F3D9A0]">You’re in, {data.player.displayName}</p><h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">The crew is gathering.</h1><p className="mt-3 text-[#D9CFF0]">{data.game.title}</p></div>
    {error && <p role="alert" className="mb-4 rounded-xl border border-red-300/25 bg-red-400/10 p-3 text-sm text-red-100">{error}</p>}
    <div className="grid gap-5 lg:grid-cols-[1fr_0.75fr]">
      <PartyCard><div className="mb-5 flex items-center justify-between"><div><h2 className="text-2xl font-extrabold">Players</h2><p className="mt-1 text-sm text-[#B7AAD6]">Your friends appear here as they join.</p></div><div className="flex items-center gap-2 rounded-xl bg-[#1B0E38] px-3 py-2 text-[#F3D9A0]"><Users size={17}/><b>{data.players.length}</b></div></div>
        {data.players.length === 0 ? <p className="py-10 text-center text-sm text-[#B7AAD6]">You’re the first one here. Invite the group!</p> : <ul className="space-y-2">{data.players.map((player) => <AnimatedRow key={player.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#1B0E38]/65 p-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#8F6BFF]/30 font-black text-[#D9CFF0]">{player.display_name.slice(0, 2).toUpperCase()}</span><span className="font-bold">{player.display_name}</span>{player.id === data.player.id && <span className="ml-auto text-xs font-bold text-[#F3D9A0]">YOU</span>}</AnimatedRow>)}</ul>}
      </PartyCard>
      <PartyCard className="flex flex-col items-center justify-center text-center"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F3D9A0]/10 text-[#F3D9A0]"><Radio size={28}/></span><h2 className="mt-4 text-2xl font-extrabold">Waiting for the host</h2><p className="mt-2 max-w-xs text-sm leading-6 text-[#B7AAD6]">The game will start automatically when the host is ready. Keep this page open.</p><div className="mt-5 flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-xs text-[#D9CFF0]"><span className={`h-2 w-2 rounded-full ${connected ? "animate-pulse bg-emerald-300" : "bg-amber-300"}`}/>{connected ? "Connected live" : "Reconnecting"}</div><p className="mt-4 text-xs text-[#B7AAD6]">Room code <span className="ml-1 font-black tracking-widest text-[#F3D9A0]">{data.game.roomCode}</span></p></PartyCard>
    </div>
  </RoomPageShell>;
}
