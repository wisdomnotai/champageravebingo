"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { Flame, Hash, LoaderCircle, Ticket, Users, Zap, type LucideIcon } from "lucide-react";
import { PartyCard, RoomPageShell } from "../../../components/multiplayer/RoomPageShell";
import { AnimatedRow } from "../../../components/multiplayer/AnimatedRow";
import { useRoomRealtime } from "../../../components/multiplayer/use-room-realtime";
import { burst, partyPoppers, prefersReducedMotion, useMotion } from "../../lib/motion";

type GameType = "bingo" | "raffle" | "quiz" | "truth_or_dare";
type WaitingData = {
  game: { id: string; title: string; roomCode: string; boardSize: number; status: string; gameType?: GameType };
  players: { id: string; display_name: string; avatar?: string; joined_at: string }[];
  player: { id: string; displayName: string };
};

const hand = "font-[family-name:var(--font-hand)]";
const TYPES: Record<GameType, { label: string; Icon: LucideIcon; color: string; ready: string }> = {
  bingo: { label: "Bingo", Icon: Hash, color: "#8F6BFF", ready: "Get your bingo card ready." },
  raffle: { label: "Raffle draw", Icon: Ticket, color: "#F3D9A0", ready: "Fingers crossed." },
  quiz: { label: "Quiz battle", Icon: Zap, color: "#FF5A7E", ready: "Thumbs ready. Speed wins." },
  truth_or_dare: { label: "Truth or dare", Icon: Flame, color: "#FF9F5A", ready: "No hiding now." },
};

function Pass({ label, side, children, className = "" }: { label: string; side: string; children: ReactNode; className?: string }) {
  return (
    <div className={`pass relative w-full ${className}`}>
      <div className="rounded-3xl bg-[#FBF4E6] p-6 text-[#1B0E38] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] sm:p-7">
        <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-[0.22em] text-[#1B0E38]/60">
          <span className="flex items-center gap-1.5"><Ticket size={14} aria-hidden="true" />{label}</span>
          <span>{side}</span>
        </div>
        {children}
      </div>
    </div>
  );
}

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

  // Game started: 3, 2, 1, GO, then move to the game
  useEffect(() => {
    if (data?.game.status !== "in_progress" || countdownStarted.current) return;
    countdownStarted.current = true;
    if (prefersReducedMotion()) { router.replace(`/game/${roomCode}`); return; }
    let remaining = 3;
    let interval: number | undefined;
    const startTimer = window.setTimeout(() => {
      setCountdown(remaining);
      interval = window.setInterval(() => {
        remaining -= 1;
        setCountdown(remaining);
        if (remaining <= 0) {
          if (interval) window.clearInterval(interval);
          partyPoppers();
          window.setTimeout(() => router.replace(`/game/${roomCode}`), 700);
        }
      }, 800);
    }, 0);
    return () => { window.clearTimeout(startTimer); if (interval) window.clearInterval(interval); };
  }, [data?.game.status, roomCode, router]);

  // Each number slams in
  useEffect(() => {
    if (countdown === null || prefersReducedMotion()) return;
    gsap.fromTo(".count-num", { scale: 2.4, autoAlpha: 0, rotation: -8 }, { scale: 1, autoAlpha: 1, rotation: 0, duration: 0.45, ease: "back.out(2)" });
    if (countdown > 0) burst({ x: window.innerWidth / 2, y: window.innerHeight / 2, count: 14, spread: 360, power: 220 });
  }, [countdown]);

  const scope = useMotion<HTMLDivElement>(() => {
    gsap.fromTo(".pass", { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.12, ease: "back.out(1.4)" });
    gsap.to(".live-dot", { scale: 1.6, opacity: 0.4, duration: 0.8, repeat: -1, yoyo: true, ease: "sine.inOut" });
  }, [!!data]);

  if (removed) {
    return (
      <RoomPageShell narrow>
        <PartyCard className="text-center">
          <h1 className="text-3xl font-extrabold">You’ve left the room</h1>
          <p className="mt-2 text-sm text-[#D9CFF0]">The host removed your player session, so this game is no longer available to you.</p>
          <Link href={`/join/${roomCode}`} className="mt-6 inline-flex min-h-12 items-center rounded-full bg-[#F3D9A0] px-6 font-bold text-[#1B0E38]">Return to invite</Link>
        </PartyCard>
      </RoomPageShell>
    );
  }

  if (!data) {
    return (
      <RoomPageShell narrow>
        <PartyCard>
          {error ? <p role="alert" className="text-center text-[#FF8CA3]">{error}</p>
            : <div className="flex justify-center py-16"><LoaderCircle className="animate-spin text-[#F3D9A0]" /></div>}
        </PartyCard>
      </RoomPageShell>
    );
  }

  const type = TYPES[data.game.gameType ?? "bingo"] ?? TYPES.bingo;
  const slots = Math.max(0, 4 - data.players.length);

  return (
    <RoomPageShell>
      {countdown !== null && (
        <div role="status" aria-live="assertive" className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#1B0E38]/95 px-6 text-center backdrop-blur-md">
          <p className="text-sm font-black uppercase tracking-[0.25em] text-[#F3D9A0]">Game starting</p>
          <p className="count-num mt-3 text-[9rem] font-black leading-none text-[#FF5A7E] sm:text-[12rem]" aria-label={countdown <= 0 ? "Go" : String(countdown)}>
            {countdown <= 0 ? "GO!" : countdown}
          </p>
          <p className={`${hand} mt-3 text-3xl text-[#D9CFF0]`}>{type.ready}</p>
        </div>
      )}

      <div ref={scope}>
        <div className="mb-10 text-center">
          <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-black uppercase tracking-widest text-[#1B0E38]" style={{ background: type.color }}>
            <type.Icon size={14} aria-hidden="true" />{type.label}
          </span>
          <h1 className="mt-4 text-[clamp(2.5rem,9vw,4.5rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">
            You’re in,
            <span className="block text-[#F3D9A0]">{data.player.displayName}!</span>
          </h1>
          <p className={`${hand} mt-3 -rotate-1 text-2xl text-[#D9CFF0]`}>{data.game.title}</p>
        </div>

        {error && <p role="alert" className="mb-4 rounded-xl border border-red-300/25 bg-red-400/10 p-3 text-sm text-red-100">{error}</p>}

        <div className="grid items-start gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <Pass label="Player pass" side={`${data.players.length} here`} className="lg:-rotate-[0.8deg]">
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight">The crew</h2>
            <p className={`${hand} -rotate-1 text-xl text-[#1B0E38]/60`}>friends show up here as they join</p>
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {data.players.map((player, i) => (
                <AnimatedRow key={player.id} className="relative">
                  <div className={`relative flex flex-col items-center rounded-2xl bg-[#1B0E38] p-3 pt-4 text-[#FBF4E6] shadow-lg ${i % 2 ? "rotate-[1.5deg]" : "-rotate-[1.5deg]"}`}>
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F3D9A0] text-4xl text-[#1B0E38]">
                      {player.avatar ?? player.display_name.trim().slice(0, 2).toUpperCase()}
                    </span>
                    <span className="mt-2 w-full truncate text-center text-sm font-extrabold">{player.display_name}</span>
                    {player.id === data.player.id && (
                      <span className="absolute -right-2 -top-2 rotate-6 rounded-full bg-[#FF5A7E] px-2.5 py-1 text-[11px] font-black text-[#1B0E38] shadow-md">YOU</span>
                    )}
                  </div>
                </AnimatedRow>
              ))}
              {Array.from({ length: slots }).map((_, i) => (
                <li key={`slot-${i}`} aria-hidden="true" className="flex min-h-[8.5rem] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#1B0E38]/25 text-[#1B0E38]/40">
                  <Users size={26} /><span className={`${hand} mt-1 text-xl`}>waiting…</span>
                </li>
              ))}
            </ul>
          </Pass>

          <Pass label="Lobby" side="Stand by" className="text-center lg:rotate-[0.8deg]">
            <span className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-full text-[#1B0E38]" style={{ background: type.color }}>
              <type.Icon size={28} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight">Waiting for the host</h2>
            <p className="mx-auto mt-2 max-w-xs text-sm font-medium leading-6 text-[#1B0E38]/70">
              The game starts on its own when the host is ready. Keep this page open.
            </p>
            <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full bg-[#1B0E38] px-4 py-2 text-xs font-bold text-[#FBF4E6]">
              <span className={`live-dot h-2 w-2 rounded-full ${connected ? "bg-emerald-300" : "bg-amber-300"}`} />
              {connected ? "Connected live" : "Reconnecting"}
            </div>
            <p className="mt-5 text-xs font-bold text-[#1B0E38]/60">
              Room code <span className="ml-1 font-black tracking-widest text-[#1B0E38]">{data.game.roomCode}</span>
            </p>
          </Pass>
        </div>
      </div>
    </RoomPageShell>
  );
}