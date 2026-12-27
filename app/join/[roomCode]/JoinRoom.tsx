"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ArrowRight, Flame, Hash, LoaderCircle, Ticket, Users, Zap, type LucideIcon } from "lucide-react";
import { PartyCard, RoomPageShell } from "../../../components/multiplayer/RoomPageShell";
import { burst, prefersReducedMotion } from "../../lib/motion";

type GameType = "bingo" | "raffle" | "quiz" | "truth_or_dare";
type RoomInfo = {
  game: { title: string; roomCode: string; status: string; gameType: GameType };
  players: { id: string }[];
  playerLimit: number;
};

const AVATARS = ["🦁", "🐯", "🦊", "🐼", "🐸", "🦄", "🐙", "🦖", "🐵", "🐧", "🦉", "🐲"];
const TYPES: Record<GameType, { label: string; Icon: LucideIcon; color: string }> = {
  bingo: { label: "Bingo", Icon: Hash, color: "#8F6BFF" },
  raffle: { label: "Raffle draw", Icon: Ticket, color: "#F3D9A0" },
  quiz: { label: "Quiz battle", Icon: Zap, color: "#FF5A7E" },
  truth_or_dare: { label: "Truth or dare", Icon: Flame, color: "#FF9F5A" },
};

export default function JoinRoom({ roomCode }: { roomCode: string }) {
  const router = useRouter();
  const [room, setRoom] = useState<RoomInfo | null>(null);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/games/${encodeURIComponent(roomCode)}`, { cache: "no-store" })
      .then(async (res) => {
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || "We couldn’t find that room.");
        if (active) setRoom(result);
      })
      .catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "Unable to load this room."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [roomCode]);

  const pickAvatar = (a: string, el: HTMLElement) => {
    setAvatar(a);
    if (!prefersReducedMotion())
      gsap.fromTo(el, { scale: 1.4, rotation: -12 }, { scale: 1, rotation: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setJoining(true);
    try {
      const res = await fetch(`/api/games/${encodeURIComponent(roomCode)}/players`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: name, avatar }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Unable to join this room.");
      burst({ x: window.innerWidth / 2, y: window.innerHeight / 2, count: 60, spread: 360, power: 380 });
      window.setTimeout(() => router.push(result.redirectTo), prefersReducedMotion() ? 0 : 650);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error. Please try again.");
      setJoining(false);
    }
  };

  const type = room ? TYPES[room.game.gameType] ?? TYPES.bingo : null;
  const blocked = room && (room.game.status !== "waiting" ? "This game has already started." :
    room.players.length >= room.playerLimit ? "This room is full. Ask the host to make space." : "");

  return (
    <RoomPageShell narrow>
      <div className="mx-auto mb-7 max-w-xl text-center">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F3D9A0]">You’re invited</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">Pull up, your crew is waiting.</h1>
      </div>
      <PartyCard className="mx-auto max-w-xl">
        {loading ? <div className="flex justify-center py-8"><LoaderCircle className="animate-spin text-[#F3D9A0]" /></div>
        : !room ? <div role="alert" className="text-center"><p className="font-bold text-[#FF8CA3]">{error}</p><p className="mt-2 text-sm text-[#B7AAD6]">Check the link or ask the host for a new one.</p></div>
        : <>
          <div className="mb-6 flex items-center gap-4 border-b border-white/10 pb-5">
            {type && <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-[#1B0E38]" style={{ background: type.color }}><type.Icon size={26} aria-hidden="true" /></span>}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-widest text-[#B7AAD6]">{type?.label}</p>
              <h2 className="truncate text-2xl font-extrabold text-[#F3D9A0]">{room.game.title}</h2>
            </div>
            <span className="shrink-0 rounded-xl bg-[#1B0E38] px-3 py-2 text-sm font-black tracking-[0.16em] text-[#F3D9A0]">{room.game.roomCode}</span>
          </div>
          {blocked ? <p role="status" className="rounded-2xl border border-[#FF5A7E]/25 bg-[#FF5A7E]/10 p-4 text-sm text-[#FFB5C4]">{blocked}</p> : (
            <form onSubmit={submit}>
              <p className="mb-2 text-sm font-bold">Pick your character</p>
              <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label="Avatar">
                {AVATARS.map((a) => (
                  <button key={a} type="button" role="radio" aria-checked={avatar === a} onClick={(e) => pickAvatar(a, e.currentTarget)}
                    className={`flex aspect-square items-center justify-center rounded-2xl text-2xl transition-colors sm:text-3xl ${avatar === a ? "bg-[#F3D9A0] ring-2 ring-[#FBF4E6]" : "bg-[#1B0E38] hover:bg-[#1B0E38]/60"}`}>{a}</button>
                ))}
              </div>
              <label htmlFor="display-name" className="mb-2 mt-6 block text-sm font-bold">What should we call you?</label>
              <input id="display-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={32} autoComplete="nickname" required placeholder="Your name"
                className="min-h-14 w-full rounded-2xl border border-white/15 bg-[#1B0E38] px-4 text-base text-white outline-none placeholder:text-white/35 focus:border-[#F3D9A0] focus:ring-4 focus:ring-[#F3D9A0]/10" />
              {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/25 bg-red-400/10 p-3 text-sm text-red-100">{error}</p>}
              <button type="submit" disabled={joining || !name.trim()}
                className="mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#FF5A7E] font-extrabold text-[#1B0E38] transition-transform hover:bg-[#F3D9A0] active:scale-95 disabled:opacity-50">
                {joining ? <LoaderCircle size={18} className="animate-spin" /> : <ArrowRight size={18} />} Join {avatar}
              </button>
              <p className="mt-4 flex items-center justify-center gap-2 text-xs text-[#B7AAD6]"><Users size={14} />{room.players.length} / {room.playerLimit} players in the room</p>
            </form>
          )}
        </>}
      </PartyCard>
    </RoomPageShell>
  );
}