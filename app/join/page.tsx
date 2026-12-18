"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Gamepad2, KeyRound, PartyPopper } from "lucide-react";
import { PartyCard, RoomPageShell } from "../../components/multiplayer/RoomPageShell";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3D9A0]";
const CODE_LENGTH = 8;

export default function JoinByCodePage() {
  const [roomCode, setRoomCode] = useState("");
  const router = useRouter();
  const ready = roomCode.length === CODE_LENGTH;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = roomCode.trim().toUpperCase();
    if (/^[A-F0-9]{8}$/.test(code)) router.push(`/join/${code}`);
  };

  return (
    <RoomPageShell narrow>
      <div className="mx-auto mb-7 max-w-xl text-center">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F3D9A0] text-[#1B0E38]">
          <PartyPopper size={26} aria-hidden="true" />
        </span>
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F3D9A0]">Join the party</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Got a room code?</h1>
        <p className="mt-3 text-[#D9CFF0]">Enter the 8-character code your host shared with you.</p>
      </div>

      <PartyCard className="mx-auto max-w-md">
        <form onSubmit={submit}>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="join-room-code" className="text-sm font-bold">Room code</label>
            <span aria-hidden="true" className={`text-xs font-bold ${ready ? "text-[#4ADE80]" : "text-[#B7AAD6]"}`}>
              {roomCode.length}/{CODE_LENGTH}
            </span>
          </div>
          <div className="relative">
            <KeyRound size={18} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-[#B7AAD6]" />
            <input
              id="join-room-code"
              value={roomCode}
              onChange={(event) => setRoomCode(event.target.value.toUpperCase().replace(/[^A-F0-9]/g, "").slice(0, CODE_LENGTH))}
              maxLength={CODE_LENGTH}
              required
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              inputMode="text"
              aria-describedby="join-room-hint"
              placeholder="A8BD0542"
              className={`min-h-14 w-full rounded-2xl border-2 bg-[#1B0E38] pl-12 pr-4 text-center text-xl font-black tracking-[0.3em] text-[#FBF4E6] placeholder:text-[#B7AAD6]/50 transition-colors ${ready ? "border-[#4ADE80]" : "border-white/15"} focus:border-[#F3D9A0] ${focus}`}
            />
          </div>
          <p id="join-room-hint" className="mt-2 text-center text-xs text-[#B7AAD6]">
            Your room code is in the invitation from your host. Letters A to F and numbers only.
          </p>
          <button
            type="submit"
            disabled={!ready}
            className={`mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#FF5A7E] px-6 font-extrabold text-[#1B0E38] transition-colors hover:bg-[#F3D9A0] disabled:cursor-not-allowed disabled:opacity-45 ${focus}`}
          >
            {ready ? <Check size={18} aria-hidden="true" /> : null}
            Find my game <ArrowRight size={18} aria-hidden="true" />
          </button>
        </form>
      </PartyCard>

      <p className="mt-6 text-center text-sm text-[#B7AAD6]">
        Want to run the show instead?{" "}
        <Link href="/host" className={`inline-flex items-center gap-1 rounded font-bold text-[#F3D9A0] underline-offset-4 hover:underline ${focus}`}>
          <Gamepad2 size={14} aria-hidden="true" />Host a game
        </Link>
      </p>
    </RoomPageShell>
  );
}