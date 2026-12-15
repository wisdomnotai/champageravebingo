"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, PartyPopper, Users } from "lucide-react";
import { PartyCard, RoomPageShell } from "../../../components/multiplayer/RoomPageShell";

type RoomInfo = { game: { title: string; roomCode: string; boardSize: number; status: string }; players: { id: string }[]; playerLimit: number };

export default function JoinRoom({ roomCode }: { roomCode: string }) {
  const router = useRouter();
  const [room, setRoom] = useState<RoomInfo | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/games/${encodeURIComponent(roomCode)}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "We couldn’t find that room.");
        if (active) setRoom(result);
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load this room."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [roomCode]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setJoining(true);
    try {
      const response = await fetch(`/api/games/${encodeURIComponent(roomCode)}/players`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: name }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to join this room.");
      router.push(result.redirectTo);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Network error. Please try again.");
    } finally { setJoining(false); }
  };

  return <RoomPageShell narrow>
    <div className="mx-auto mb-7 max-w-xl text-center"><div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F3D9A0] text-[#1B0E38]"><PartyPopper size={30}/></div><p className="text-xs font-black uppercase tracking-[0.2em] text-[#F3D9A0]">You’re invited</p><h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">Your people are waiting.</h1><p className="mt-3 text-[#D9CFF0]">Join the year-in-review party and see which memories make the card.</p></div>
    <PartyCard>
      {loading ? <div className="flex justify-center py-8"><LoaderCircle className="animate-spin text-[#F3D9A0]"/></div> : error && !room ? <div role="alert" className="text-center"><p className="font-bold text-[#FF8CA3]">{error}</p><p className="mt-2 text-sm text-[#B7AAD6]">Check the invitation link or ask the host for a new one.</p></div> : room ? <>
        <div className="mb-6 flex items-center justify-between gap-3 border-b border-white/10 pb-5"><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-widest text-[#B7AAD6]">Game room</p><h2 className="mt-1 truncate text-2xl font-extrabold text-[#F3D9A0]">{room.game.title}</h2><p className="mt-1 text-sm text-[#D9CFF0]">{room.game.boardSize} × {room.game.boardSize} bingo</p></div><span className="shrink-0 rounded-xl bg-[#1B0E38] px-3 py-2 text-sm font-black tracking-[0.16em] text-[#F3D9A0]">{room.game.roomCode}</span></div>
        {room.game.status !== "waiting" ? <div role="status" className="rounded-2xl border border-[#FF5A7E]/25 bg-[#FF5A7E]/10 p-4 text-sm text-[#FFB5C4]">This game has already started and is not accepting new players.</div> : room.players.length >= room.playerLimit ? <div role="status" className="rounded-2xl border border-[#FF5A7E]/25 bg-[#FF5A7E]/10 p-4 text-sm text-[#FFB5C4]">This room is full. Ask the host if they can make space.</div> : <form onSubmit={submit}>
          <label htmlFor="display-name" className="mb-2 block text-sm font-bold">What should we call you?</label><input id="display-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={32} autoComplete="nickname" required placeholder="Your name" className="min-h-14 w-full rounded-2xl border border-white/15 bg-[#1B0E38] px-4 text-base text-white outline-none placeholder:text-white/35 focus:border-[#F3D9A0] focus:ring-4 focus:ring-[#F3D9A0]/10"/><div className="mt-2 flex justify-between text-xs text-[#B7AAD6]"><span>1–32 characters. No account needed.</span><span>{name.length}/32</span></div>
          {error && <p role="alert" className="mt-4 rounded-xl border border-red-300/25 bg-red-400/10 p-3 text-sm text-red-100">{error}</p>}
          <button type="submit" disabled={joining || !name.trim()} className="mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#FF5A7E] px-6 py-4 font-extrabold text-[#1B0E38] transition hover:bg-[#F3D9A0] disabled:cursor-not-allowed disabled:opacity-50">{joining ? <LoaderCircle size={18} className="animate-spin"/> : <ArrowRight size={18}/>} Join game</button>
          <p className="mt-4 flex items-center justify-center gap-2 text-xs text-[#B7AAD6]"><Users size={14}/>{room.players.length} / {room.playerLimit} players in the room</p>
        </form>}
      </> : null}
    </PartyCard>
  </RoomPageShell>;
}
