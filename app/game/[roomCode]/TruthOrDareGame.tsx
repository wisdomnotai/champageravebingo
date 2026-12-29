"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Flame, Eye, LoaderCircle, RotateCcw, SkipForward } from "lucide-react";
import { RoomPageShell } from "../../../components/multiplayer/RoomPageShell";
import { useRoomRealtime } from "../../../components/multiplayer/use-room-realtime";
import { burstFromElement, prefersReducedMotion } from "../../lib/motion";

type Play = {
  game: { id: string; title: string };
  players: { id: string; display_name: string; avatar?: string }[];
  state: { spinId?: number; turn?: string; phase?: "idle" | "choose" | "card"; card?: { kind: string; text: string } };
  role: "host" | "player";
  me: string | null;
};

const hand = "font-[family-name:var(--font-hand)]";
const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

export default function TruthOrDareGame({ roomCode }: { roomCode: string }) {
  const [data, setData] = useState<Play | null>(null);
  const [error, setError] = useState("");
  const [spinning, setSpinning] = useState(false);
  const bottle = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const seen = useRef<number | null>(null);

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
  useEffect(() => () => { gsap.killTweensOf(bottle.current); }, []);

  const players = data?.players ?? [];
  const n = players.length || 1;
  const seg = 360 / n;
  const spinId = data?.state.spinId ?? 0;
  const phase = data?.state.phase ?? "idle";
  const current = players.find((p) => p.id === data?.state.turn);
  const mine = Boolean(data && data.me && data.me === data.state.turn);
  const canChoose = phase === "choose" && !spinning && (mine || data?.role === "host");

  // Everyone's bottle spins to the same player when the spin number changes
  useEffect(() => {
    if (!data) return;
    const idx = players.findIndex((p) => p.id === data.state.turn);
    const first = seen.current === null;
    if (!first && seen.current === spinId) return;
    seen.current = spinId;
    if (idx < 0) return;
    const land = idx * seg;
    const extra = ((land - (turn.current % 360)) + 360) % 360;
    const quick = first || prefersReducedMotion();
    turn.current += (quick ? 0 : 1440) + extra;
    if (quick) { gsap.set(bottle.current, { rotation: turn.current }); return; }
    setSpinning(true);
    gsap.to(bottle.current, { rotation: turn.current, duration: 3.6, ease: "power4.out", onComplete: () => { setSpinning(false); buzz(60); } });
  }, [spinId]); // eslint-disable-line react-hooks/exhaustive-deps

  // The card flips in when it arrives
  useEffect(() => {
    if (phase !== "card" || !card.current) return;
    buzz(40);
    if (prefersReducedMotion()) return;
    gsap.fromTo(card.current, { rotationY: 90, scale: 0.7, autoAlpha: 0 }, { rotationY: 0, scale: 1, autoAlpha: 1, duration: 0.6, ease: "back.out(1.6)", transformPerspective: 800 });
    burstFromElement(card.current, 26);
  }, [phase, data?.state.card?.text]);

  const act = async (action: "spin" | "choose" | "reset", kind?: "truth" | "dare") => {
    setError("");
    try {
      const res = await fetch(`/api/games/${roomCode}/play`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, kind }) });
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
          {error ? <p role="alert" className="text-[#FF8CA3]">{error}</p> : <LoaderCircle className="animate-spin text-[#FFD84D]" />}
        </div>
      </RoomPageShell>
    );
  }

  const status =
    spinning ? "round and round…"
    : phase === "idle" ? "ready when you are"
    : phase === "choose" ? (mine ? "your turn! pick one" : `${current?.display_name ?? "Someone"} is choosing…`)
    : `${current?.display_name ?? "Someone"}, you’re up!`;

  return (
    <RoomPageShell narrow>
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#FF9F5A] px-4 py-1.5 text-xs font-black uppercase tracking-widest text-[#170B3B]"><Flame size={14} aria-hidden="true" />Truth or dare</span>
        <h1 className="mt-3 text-[clamp(2rem,8vw,3.5rem)] font-extrabold leading-[0.95] tracking-[-0.03em]">{data.game.title}</h1>
        <p aria-live="polite" className={`${hand} mt-2 -rotate-1 text-3xl text-[#FFD84D]`}>{status}</p>
      </div>

      <div className="relative mx-auto mt-6 aspect-square w-full max-w-[20rem] sm:max-w-sm">
        <div className="absolute inset-[14%] rounded-full border-4 border-dashed border-white/20" />
        {players.map((p, i) => (
          <span key={p.id} className="absolute inset-0 flex justify-center" style={{ transform: `rotate(${i * seg}deg)` }}>
            <span className={`flex h-[4.25rem] w-[4.25rem] flex-col items-center justify-start transition-transform duration-300 ${p.id === data.state.turn && !spinning ? "scale-125" : ""}`}>
              <span className={`flex h-12 w-12 items-center justify-center rounded-full text-2xl ${p.id === data.state.turn && !spinning ? "bg-[#FF3D81] ring-4 ring-[#FFD84D]" : "bg-[#FFD84D]"}`}>{p.avatar ?? "🙂"}</span>
              <span className="mt-0.5 max-w-full truncate text-[11px] font-extrabold">{p.display_name}</span>
            </span>
          </span>
        ))}
        <div ref={bottle} className="absolute inset-0">
          <div className="absolute bottom-1/2 left-1/2 h-[30%] w-5 -translate-x-1/2 rounded-full bg-gradient-to-t from-[#3DFF9A] to-[#7B5CFF] shadow-lg" />
          <div className="absolute bottom-[calc(50%+30%)] left-1/2 h-6 w-7 -translate-x-1/2 bg-[#FF3D81] [clip-path:polygon(50%_0,0_100%,100%_100%)]" />
        </div>
        <div className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[#FBF4E6] bg-[#170B3B]" />
      </div>

      <div className="mx-auto mt-6 min-h-[11rem] max-w-sm text-center">
        {phase === "card" && data.state.card && (
          <div ref={card} className={`sticker rounded-3xl p-6 text-[#170B3B] ${data.state.card.kind === "dare" ? "bg-[#FF9F5A]" : "bg-[#FFD84D]"}`}>
            <p className="flex items-center justify-center gap-2 text-xs font-black uppercase tracking-[0.22em]">
              {data.state.card.kind === "dare" ? <Flame size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}{data.state.card.kind}
            </p>
            <p className="mt-2 text-2xl font-extrabold leading-tight">{data.state.card.text}</p>
          </div>
        )}
        {canChoose && (
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => void act("choose", "truth")} className="game-btn flex min-h-20 flex-col items-center justify-center gap-1 rounded-3xl bg-[#FFD84D] text-xl font-extrabold text-[#170B3B]"><Eye size={26} aria-hidden="true" />TRUTH</button>
            <button type="button" onClick={() => void act("choose", "dare")} className="game-btn flex min-h-20 flex-col items-center justify-center gap-1 rounded-3xl bg-[#FF3D81] text-xl font-extrabold text-[#170B3B]"><Flame size={26} aria-hidden="true" />DARE</button>
          </div>
        )}
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/25 bg-red-400/10 p-3 text-center text-sm text-red-100">{error}</p>}

      {data.role === "host" ? (
        <div className="mx-auto mt-4 grid max-w-sm gap-3">
          <button type="button" onClick={() => void act("spin")} disabled={spinning || phase === "choose"}
            className="game-btn flex min-h-14 items-center justify-center gap-2 rounded-full bg-[#3DFF9A] text-lg font-extrabold text-[#170B3B] disabled:opacity-50">
            <SkipForward size={20} aria-hidden="true" />{phase === "idle" ? "Spin the bottle!" : "Next player"}
          </button>
          <button type="button" onClick={() => void act("reset")} disabled={spinning}
            className="flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-white/25 text-sm font-bold disabled:opacity-50"><RotateCcw size={16} aria-hidden="true" />Start over</button>
        </div>
      ) : <p className="mt-4 text-center text-sm text-[#B7AAD6]">The host spins the bottle. Watch the screen!</p>}
    </RoomPageShell>
  );
}