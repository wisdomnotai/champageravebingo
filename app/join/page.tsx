"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, PartyPopper } from "lucide-react";
import { PartyCard, RoomPageShell } from "../../components/multiplayer/RoomPageShell";

export default function JoinByCodePage() {
  const [roomCode, setRoomCode] = useState("");
  const router = useRouter();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = roomCode.trim().toUpperCase();
    if (/^[A-F0-9]{8}$/.test(code)) router.push(`/join/${code}`);
  };

  return (
    <RoomPageShell narrow>
      <div className="mx-auto mb-7 max-w-xl text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F3D9A0] text-[#1B0E38]"><PartyPopper size={30}/></div>
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F3D9A0]">Join the party</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">Got a room code?</h1>
        <p className="mt-3 text-[#D9CFF0]">Enter the 8-character code your host shared with you.</p>
      </div>
      <PartyCard>
        <form onSubmit={submit}>
          <label htmlFor="join-room-code" className="mb-2 block text-sm font-bold">Room code</label>
          <div className="relative">
            <KeyRound size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#B7AAD6]"/>
            <input id="join-room-code" value={roomCode} onChange={(event) => setRoomCode(event.target.value.toUpperCase().replace(/[^A-F0-9]/g, "").slice(0, 8))} maxLength={8} required autoComplete="off" placeholder="A8BD0542" className="min-h-14 w-full rounded-2xl border border-white/15 bg-[#1B0E38] pl-12 pr-4 text-center text-xl font-black tracking-[0.3em] text-white outline-none placeholder:text-white/25 focus:border-[#F3D9A0] focus:ring-4 focus:ring-[#F3D9A0]/10"/>
          </div>
          <p className="mt-2 text-center text-xs text-[#B7AAD6]">Your room code is in the invitation from your host.</p>
          <button type="submit" disabled={roomCode.length !== 8} className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#F3D9A0] px-6 font-extrabold text-[#1B0E38] transition hover:bg-[#FF5A7E] disabled:cursor-not-allowed disabled:opacity-45">Find my game <ArrowRight size={18}/></button>
        </form>
      </PartyCard>
    </RoomPageShell>
  );
}
