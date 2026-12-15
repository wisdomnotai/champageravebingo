"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Trophy } from "lucide-react";
import { PartyCard, RoomPageShell } from "../../components/multiplayer/RoomPageShell";

export default function LeaderboardLookup() {
  const [code, setCode] = useState("");
  const router = useRouter();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (/^[A-F0-9]{8}$/.test(normalized)) router.push(`/leaderboard/${normalized}`);
  };
  return <RoomPageShell narrow><div className="mb-7 text-center"><Trophy className="mx-auto mb-4 text-[#F3D9A0]" size={36}/><h1 className="text-4xl font-extrabold">Room leaderboard</h1><p className="mt-2 text-[#D9CFF0]">Enter a room code to see the live scores.</p></div><PartyCard><form onSubmit={submit}><label htmlFor="room-code" className="mb-2 block text-sm font-bold">Room code</label><input id="room-code" value={code} onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-F0-9]/g, "").slice(0, 8))} maxLength={8} required placeholder="A8BD0542" className="min-h-14 w-full rounded-2xl border border-white/15 bg-[#1B0E38] px-4 text-center text-xl font-black tracking-[0.3em] outline-none focus:border-[#F3D9A0]"/><button type="submit" disabled={code.length !== 8} className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#F3D9A0] px-6 font-extrabold text-[#1B0E38] disabled:opacity-50">See leaderboard <ArrowRight size={18}/></button></form></PartyCard></RoomPageShell>;
}
