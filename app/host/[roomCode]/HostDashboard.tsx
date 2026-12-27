"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { QRCodeSVG } from "qrcode.react";
import {
  Check, Copy, Flame, Hash, LoaderCircle, Mail, MessageCircle,
  Play, Ticket, Trash2, Users, Zap, type LucideIcon,
} from "lucide-react";
import { PartyCard, RoomPageShell } from "../../../components/multiplayer/RoomPageShell";
import { AnimatedRow } from "../../../components/multiplayer/AnimatedRow";
import { useRoomRealtime } from "../../../components/multiplayer/use-room-realtime";
import { partyPoppers, prefersReducedMotion, useMotion } from "../../lib/motion";

type GameType = "bingo" | "raffle" | "quiz" | "truth_or_dare";
type Player = { id: string; display_name: string; avatar?: string; joined_at: string };
type Dashboard = {
  game: { id: string; title: string; roomCode: string; boardSize: number; status: string; gameType?: GameType };
  players: Player[];
  playerLimit: number;
  minimumPlayers: number;
  inviteUrl: string;
};

const TYPES: Record<GameType, { label: string; Icon: LucideIcon; color: string; intro: string }> = {
  bingo: { label: "Bingo", Icon: Hash, color: "#8F6BFF", intro: "Players move to their bingo cards." },
  raffle: { label: "Raffle draw", Icon: Ticket, color: "#F3D9A0", intro: "You’ll spin the wheel for everyone." },
  quiz: { label: "Quiz battle", Icon: Zap, color: "#FF5A7E", intro: "The first question appears on every phone." },
  truth_or_dare: { label: "Truth or dare", Icon: Flame, color: "#FF9F5A", intro: "The first card goes to the first player." },
};

const hand = "font-[family-name:var(--font-hand)]";
const stubBtn = "flex min-h-14 w-full items-center justify-center gap-2 rounded-full px-6 font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B0E38]";

function Pass({ label, side, stub, className = "", children }: { label: string; side: string; stub: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={`pass relative w-full ${className}`}>
      <div className="relative rounded-3xl bg-[#FBF4E6] text-[#1B0E38] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
        <div className="p-6 pb-5 sm:p-7 sm:pb-6">
          <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-[0.22em] text-[#1B0E38]/60">
            <span className="flex items-center gap-1.5"><Ticket size={14} aria-hidden="true" />{label}</span>
            <span>{side}</span>
          </div>
          {children}
        </div>
        <div className="relative h-0 border-t-2 border-dashed border-[#1B0E38]/25">
          <span aria-hidden="true" className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#1B0E38]" />
          <span aria-hidden="true" className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#1B0E38]" />
        </div>
        <div className="p-6 pt-5 sm:p-7 sm:pt-5">{stub}</div>
      </div>
    </div>
  );
}

export default function HostDashboard({ roomCode }: { roomCode: string }) {
  const router = useRouter();
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  const [busyPlayer, setBusyPlayer] = useState("");
  const [starting, setStarting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [copied, setCopied] = useState("");

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/games/${roomCode}/dashboard`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "Unable to open the private dashboard."); return; }
      setError("");
      setData(result);
    } catch {
      setError("Unable to connect to the game server. Please refresh the page.");
    }
  }, [roomCode]);

  const connected = useRoomRealtime(data?.game.id ?? null, refresh);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const inviteText = useMemo(
    () => (data ? `You’re invited to ${data.game.title} on PingoGames! Join here: ${data.inviteUrl}` : ""),
    [data]
  );
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(inviteText)}`;
  const emailUrl = `mailto:?subject=${encodeURIComponent(data ? `Join ${data.game.title}` : "Join my game")}&body=${encodeURIComponent(inviteText)}`;

  const copy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setError("Clipboard access was blocked by your browser.");
    }
  };

  const removePlayer = async (player: Player) => {
    if (!window.confirm(`Remove ${player.display_name} from this room?`)) return;
    setBusyPlayer(player.id);
    const row = document.querySelector<HTMLElement>(`[data-player-id="${player.id}"]`);
    if (row && !prefersReducedMotion()) {
      await gsap.to(row, { x: 28, autoAlpha: 0, duration: 0.22, ease: "power2.in" });
    }
    try {
      const response = await fetch(`/api/games/${roomCode}/players/${player.id}`, { method: "DELETE" });
      const result = await response.json();
      setBusyPlayer("");
      if (!response.ok) setError(result.error || "Unable to remove player.");
      else await refresh();
    } catch {
      setBusyPlayer("");
      setError("Unable to remove player. Please try again.");
    }
  };

  const type = TYPES[data?.game.gameType ?? "bingo"] ?? TYPES.bingo;
  const canStart = !!data && data.game.status === "waiting" && data.players.length >= data.minimumPlayers;

  const scope = useMotion<HTMLDivElement>(() => {
    gsap.fromTo(".pass", { y: 40, rotation: 0, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.12, ease: "back.out(1.4)" });
    gsap.fromTo(".code-tile", { scale: 0.5, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.3, stagger: 0.04, delay: 0.3, ease: "back.out(2)" });
    if (canStart) gsap.to(".start-btn", { scale: 1.04, duration: 0.6, repeat: -1, yoyo: true, ease: "sine.inOut" });
  }, [!!data, canStart]);

  const startGame = async () => {
    if (!data || data.players.length < data.minimumPlayers) return;
    if (!window.confirm(`Start the game now? ${type.intro}`)) return;
    setStarting(true);
    try {
      const response = await fetch(`/api/games/${roomCode}/start`, { method: "POST" });
      const result = await response.json();
      setStarting(false);
      if (!response.ok) { setError(result.error || "Unable to start the game."); return; }
      partyPoppers();
      window.setTimeout(() => router.push(result.redirectTo), prefersReducedMotion() ? 0 : 700);
    } catch {
      setStarting(false);
      setError("Unable to start the game. Please try again.");
    }
  };

  const completeGame = async () => {
    if (!window.confirm("End this game and publish the final scores?")) return;
    setCompleting(true);
    try {
      const response = await fetch(`/api/games/${roomCode}/complete`, { method: "POST" });
      const result = await response.json();
      setCompleting(false);
      if (!response.ok) { setError(result.error || "Unable to complete game."); return; }
      await refresh();
    } catch {
      setCompleting(false);
      setError("Unable to complete game. Please try again.");
    }
  };

  if (error && !data) {
    return (
      <RoomPageShell narrow>
        <PartyCard>
          <p role="alert" className="text-[#FF8CA3]">{error}</p>
          <button type="button" onClick={() => { setError(""); void refresh(); }}
            className="mt-5 flex min-h-12 w-full items-center justify-center rounded-full bg-[#F3D9A0] px-5 font-bold text-[#1B0E38]">
            Try again
          </button>
        </PartyCard>
      </RoomPageShell>
    );
  }

  if (!data) {
    return (
      <RoomPageShell narrow>
        <div className="flex justify-center py-24"><LoaderCircle className="animate-spin text-[#F3D9A0]" /></div>
      </RoomPageShell>
    );
  }

  const needed = data.minimumPlayers - data.players.length;
  const slots = Math.max(0, Math.max(data.minimumPlayers, 4) - data.players.length);
  const code = data.game.roomCode;

  return (
    <RoomPageShell>
      <div ref={scope}>
        <div className="mb-10 text-center">
          <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-black uppercase tracking-widest text-[#1B0E38]" style={{ background: type.color }}>
            <type.Icon size={14} aria-hidden="true" />{type.label}
          </span>
          <h1 className="mt-4 text-[clamp(2.5rem,9vw,4.5rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">
            {data.game.title}
            <span className="block text-[#F3D9A0]">is live.</span>
          </h1>
          <p className={`${hand} mt-3 -rotate-1 text-2xl text-[#D9CFF0]`}>
            {connected ? "waiting for the crew…" : "connecting…"}
          </p>
        </div>

        {error && <p role="alert" className="mb-5 rounded-xl border border-red-300/25 bg-red-400/10 p-4 text-sm text-red-100">{error}</p>}

        <div className="grid items-start gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <Pass label="Lobby pass" side={`${data.players.length} / ${data.playerLimit}`} className="lg:-rotate-[0.8deg]"
            stub={
              <>
                <button type="button" onClick={() => void startGame()} disabled={!canStart || starting}
                  className={`${stubBtn} start-btn bg-[#FF5A7E] text-[#1B0E38] hover:bg-[#F3D9A0] disabled:cursor-not-allowed disabled:bg-[#1B0E38]/10 disabled:text-[#1B0E38]/50`}>
                  {starting ? <LoaderCircle size={18} className="animate-spin" /> : <Play size={18} fill="currentColor" />}
                  {data.game.status !== "waiting" ? "Game in progress"
                    : canStart ? "Start the game!" : `Need ${needed} more player${needed === 1 ? "" : "s"}`}
                </button>
                {data.game.status === "in_progress" && (
                  <button type="button" onClick={() => void completeGame()} disabled={completing}
                    className={`${stubBtn} mt-3 border-2 border-[#1B0E38]/25 hover:border-[#1B0E38] disabled:opacity-50`}>
                    {completing && <LoaderCircle size={16} className="animate-spin" />}End game and publish scores
                  </button>
                )}
                {data.game.status === "completed" && (
                  <a href={`/leaderboard/${roomCode}`} className={`${stubBtn} mt-3 border-2 border-[#1B0E38]/25 hover:border-[#1B0E38]`}>
                    View final leaderboard
                  </a>
                )}
              </>
            }>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight">Who’s here</h2>
            <p className={`${hand} -rotate-1 text-xl text-[#1B0E38]/60`}>the more the merrier</p>

            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {data.players.map((player, i) => (
                <AnimatedRow key={player.id} className="relative">
                  <div data-player-id={player.id}
                    className={`group relative flex flex-col items-center rounded-2xl bg-[#1B0E38] p-3 pt-4 text-[#FBF4E6] shadow-lg ${i % 2 ? "rotate-[1.5deg]" : "-rotate-[1.5deg]"}`}>
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F3D9A0] text-4xl text-[#1B0E38]">
                      {player.avatar ?? player.display_name.trim().slice(0, 2).toUpperCase()}
                    </span>
                    <span className="mt-2 w-full truncate text-center text-sm font-extrabold">{player.display_name}</span>
                    <button type="button" aria-label={`Remove ${player.display_name}`} title="Remove player"
                      disabled={busyPlayer === player.id} onClick={() => void removePlayer(player)}
                      className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#FF5A7E] text-[#1B0E38] shadow-md disabled:opacity-50">
                      {busyPlayer === player.id ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    </button>
                  </div>
                </AnimatedRow>
              ))}
              {Array.from({ length: slots }).map((_, i) => (
                <li key={`slot-${i}`} aria-hidden="true"
                  className="flex min-h-[8.5rem] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#1B0E38]/25 text-[#1B0E38]/40">
                  <Users size={26} /><span className={`${hand} mt-1 text-xl`}>waiting…</span>
                </li>
              ))}
            </ul>
          </Pass>

          <Pass label="Invite pass" side="Admit all" className="lg:rotate-[0.8deg]"
            stub={
              <div className="grid gap-3">
                <a href={whatsappUrl} target="_blank" rel="noreferrer" className={`${stubBtn} bg-[#4ADE80] text-[#1B0E38] hover:brightness-95`}>
                  <MessageCircle size={18} aria-hidden="true" />Share on WhatsApp
                </a>
                <button type="button" onClick={() => void copy("link", data.inviteUrl)} aria-live="polite"
                  className={`${stubBtn} border-2 border-[#1B0E38]/25 hover:border-[#1B0E38]`}>
                  {copied === "link" ? <Check size={18} /> : <Copy size={18} />}{copied === "link" ? "Copied!" : "Copy invite link"}
                </button>
                <a href={emailUrl} className={`${stubBtn} border-2 border-[#1B0E38]/25 hover:border-[#1B0E38]`}>
                  <Mail size={18} aria-hidden="true" />Send by email
                </a>
              </div>
            }>
            <p className="mt-5 text-center text-sm font-extrabold">Room code</p>
            <button type="button" onClick={() => void copy("code", code)} aria-label={`Copy room code ${code.split("").join(" ")}`}
              className="mt-2 grid w-full grid-cols-[repeat(4,1fr)_auto_repeat(4,1fr)] items-center gap-1.5 sm:gap-2">
              {code.split("").map((c, i) => (
                <div key={i} className="contents">
                  {i === 4 && <span aria-hidden="true" className="px-0.5 text-xl font-black text-[#1B0E38]/30">–</span>}
                  <span aria-hidden="true" className="code-tile flex h-14 items-center justify-center rounded-xl bg-[#1B0E38] text-2xl font-black text-[#F3D9A0] sm:h-16 sm:text-3xl">{c}</span>
                </div>
              ))}
            </button>
            <p className="mt-2 text-center text-xs font-bold text-[#1B0E38]/55">{copied === "code" ? "Code copied!" : "Tap the code to copy it"}</p>
            <div role="img" aria-label="QR code to join the room" className="mx-auto mt-5 w-fit rounded-2xl bg-white p-3 shadow-[0_10px_25px_-12px_rgba(27,14,56,0.5)]">
              <QRCodeSVG value={data.inviteUrl} size={150} fgColor="#1B0E38" bgColor="#ffffff" />
            </div>
          </Pass>
        </div>
      </div>
    </RoomPageShell>
  );
}