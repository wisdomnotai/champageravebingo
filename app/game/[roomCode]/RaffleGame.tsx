"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { LoaderCircle, RotateCcw, Ticket, Trophy } from "lucide-react";
import { RoomPageShell } from "../../../components/multiplayer/RoomPageShell";
import { useRoomRealtime } from "../../../components/multiplayer/use-room-realtime";
import { burstFromElement, partyPoppers, prefersReducedMotion } from "../../lib/motion";

type Winner = { playerId: string; name: string; avatar: string; prize: string | null };
type Play = {
  game: { id: string; title: string; roomCode: string };
  players: { id: string; display_name: string; avatar?: string }[];
  state: { winners?: Winner[]; spinId?: number; lastWinnerId?: string };
  role: "host" | "player";
};

const hand = "font-[family-name:var(--font-hand)]";
const COLORS = ["#FF5A7E", "#F3D9A0", "#8F6BFF", "#4ADE80"];

export default function RaffleGame({ roomCode }: { roomCode: string }) {
  const [data, setData] = useState<Play | null>(null);
  const [error, setError] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [shown, setShown] = useState<Winner | null>(null);
  const wheel = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const seen = useRef<number | null>(null);
  const winnerCard = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/games/${roomCode}/play`, { cache: "no-store" });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Unable to load the game.");
      setError("");
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to connect.");
    }
  }, [roomCode]);

  useRoomRealtime(data?.game.id ?? null, refresh);
  useEffect(() => { const t = window.setTimeout(() => { void refresh(); }, 0); return () => window.clearTimeout(t); }, [refresh]);
  useEffect(() => () => { gsap.killTweensOf(wheel.current); }, []);

  const players = data?.players ?? [];
  const n = players.length || 1;
  const seg = 360 / n;
  const spinId = data?.state.spinId ?? 0;
  const winners = data?.state.winners ?? [];

  // Every phone animates the same spin when the spin number changes
  useEffect(() => {
    if (!data) return;
    const idx = players.findIndex((p) => p.id === data.state.lastWinnerId);
    const last = winners.find((w) => w.playerId === data.state.lastWinnerId) ?? null;
    const first = seen.current === null;
    if (!first && seen.current === spinId) return;
    seen.current = spinId;
    if (idx < 0 || !last) { setShown(null); return; }
    const land = 360 - (idx * seg + seg / 2);
    const extra = ((land - (turn.current % 360)) + 360) % 360;
    turn.current += (first || prefersReducedMotion() ? 0 : 1800) + extra;
    if (first || prefersReducedMotion()) { gsap.set(wheel.current, { rotation: turn.current }); setShown(last); return; }
    setShown(null);
    setSpinning(true);
    gsap.to(wheel.current, {
      rotation: turn.current, duration: 5, ease: "power4.out",
      onComplete: () => {
        setSpinning(false);
        setShown(last);
        partyPoppers();
        requestAnimationFrame(() => {
          if (!winnerCard.current) return;
          gsap.fromTo(winnerCard.current, { scale: 0.6, rotation: -6, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: 0.6, ease: "back.out(2)" });
          burstFromElement(winnerCard.current, 40);
        });
      },
    });
  }, [spinId]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (action: "spin" | "reset") => {
    setError("");
    try {
      const res = await fetch(`/api/games/${roomCode}/play`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Something went wrong.");
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  };

  if (!data) {
    return (
      <RoomPageShell narrow>
        <div className="flex justify-center py-24">
          {error ? <p role="alert" className="text-[#FF8CA3]">{error}</p> : <LoaderCircle className="animate-spin text-[#F3D9A0]" />}
        </div>
      </RoomPageShell>
    );
  }

  const gradient = players.length
    ? `conic-gradient(${players.map((_, i) => `${COLORS[i % COLORS.length]} ${i * seg}deg ${(i + 1) * seg}deg`).join(",")})`
    : "#24124A";
  const left = players.length - winners.length;

  return (
    <RoomPageShell narrow>
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#F3D9A0] px-4 py-1.5 text-xs font-black uppercase tracking-widest text-[#1B0E38]"><Ticket size={14} aria-hidden="true" />Raffle draw</span>
        <h1 className="mt-4 text-[clamp(2.25rem,8vw,4rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">{data.game.title}</h1>
        <p className={`${hand} mt-2 -rotate-1 text-2xl text-[#D9CFF0]`}>{spinning ? "round and round…" : shown ? "we have a winner!" : "who’s the lucky one?"}</p>
      </div>

      <div className="relative mx-auto mt-8 aspect-square w-full max-w-[22rem] sm:max-w-md">
        <div className="absolute inset-0 translate-y-3 rounded-full bg-black/40 blur-md" />
        <div ref={wheel} className="absolute inset-0 rounded-full border-[6px] border-[#FBF4E6] shadow-2xl" style={{ background: gradient }}>
          {players.map((p, i) => (
            <span key={p.id} className="absolute inset-0 flex flex-col items-center pt-3 text-[#1B0E38]" style={{ transform: `rotate(${i * seg + seg / 2}deg)` }}>
              <span className="text-2xl sm:text-3xl">{p.avatar ?? "🙂"}</span>
              <span className="max-w-[5.5rem] truncate text-xs font-extrabold sm:text-sm">{p.display_name}</span>
            </span>
          ))}
        </div>
        <div className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-[#FBF4E6] bg-[#1B0E38] text-[#F3D9A0]"><Ticket size={26} aria-hidden="true" /></div>
        <div className="absolute -top-3 left-1/2 h-10 w-8 -translate-x-1/2 bg-[#FF5A7E] [clip-path:polygon(0_0,100%_0,50%_100%)]" />
      </div>

      <div className="mt-8 min-h-[9rem] text-center">
        {shown && !spinning && (
          <div ref={winnerCard} className="mx-auto max-w-sm rounded-3xl bg-[#FBF4E6] p-5 text-[#1B0E38] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
            <p className="flex items-center justify-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-[#1B0E38]/60"><Trophy size={14} aria-hidden="true" />Winner</p>
            <p className="mt-1 text-4xl font-extrabold">{shown.avatar} {shown.name}</p>
            {shown.prize && <p className={`${hand} text-2xl text-[#FF5A7E]`}>wins {shown.prize}</p>}
          </div>
        )}
      </div>

      {error && <p role="alert" className="mb-4 rounded-xl border border-red-300/25 bg-red-400/10 p-3 text-center text-sm text-red-100">{error}</p>}

      {data.role === "host" ? (
        <div className="mx-auto grid max-w-sm gap-3">
          <button type="button" onClick={() => void act("spin")} disabled={spinning || left < 1}
            className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-[#FF5A7E] font-extrabold text-[#1B0E38] transition-transform hover:bg-[#F3D9A0] active:scale-95 disabled:opacity-50">
            <Ticket size={18} aria-hidden="true" />{spinning ? "Spinning…" : left < 1 ? "Everyone has won" : "Spin the wheel!"}
          </button>
          <button type="button" onClick={() => void act("reset")} disabled={spinning}
            className="flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-white/25 font-bold disabled:opacity-50"><RotateCcw size={16} aria-hidden="true" />Reset winners</button>
        </div>
      ) : <p className="text-center text-sm text-[#B7AAD6]">The host spins the wheel. Watch the screen!</p>}

      {winners.length > 0 && (
        <ol className="mx-auto mt-8 max-w-sm space-y-2">
          {winners.map((w, i) => (
            <li key={w.playerId} className="flex items-center gap-3 rounded-2xl bg-[#24124A] px-4 py-3">
              <span className="text-sm font-black text-[#F3D9A0]">#{i + 1}</span>
              <span className="text-2xl">{w.avatar}</span>
              <span className="min-w-0 flex-1 truncate font-bold">{w.name}</span>
              {w.prize && <span className="truncate text-xs text-[#B7AAD6]">{w.prize}</span>}
            </li>
          ))}
        </ol>
      )}
    </RoomPageShell>
  );
}