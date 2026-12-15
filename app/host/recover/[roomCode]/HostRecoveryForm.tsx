"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";
import { PartyCard, RoomPageShell } from "../../../../components/multiplayer/RoomPageShell";

export default function HostRecoveryForm({ roomCode }: { roomCode: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/games/${roomCode}/recover`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recoveryCode: code }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to recover host access.");
      if (result.recoveryCode) {
        setRecoveryCode(result.recoveryCode);
        window.sessionStorage.setItem(`crb-host-recovery-${roomCode}`, result.recoveryCode);
      }
      router.push(`/host/${roomCode}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to recover host access.");
    } finally { setBusy(false); }
  };

  return <RoomPageShell narrow>
    <div className="mx-auto mb-7 max-w-xl text-center"><div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F3D9A0] text-[#1B0E38]"><ShieldCheck size={30}/></div><p className="text-xs font-black uppercase tracking-[0.2em] text-[#F3D9A0]">Passwordless host access</p><h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">Recover your room</h1><p className="mt-3 text-[#D9CFF0]">Enter the recovery code you saved when you created this game.</p></div>
    <PartyCard><form onSubmit={submit}><label htmlFor="recovery-code" className="mb-2 block text-sm font-bold">Host recovery code</label><div className="relative"><KeyRound size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#B7AAD6]"/><input id="recovery-code" value={code} onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 32))} required maxLength={32} autoComplete="off" placeholder="32-character code" className="min-h-14 w-full rounded-2xl border border-white/15 bg-[#1B0E38] pl-12 pr-4 text-center font-mono text-lg font-bold tracking-widest text-white outline-none placeholder:text-white/25 focus:border-[#F3D9A0]"/></div>{error && <p role="alert" className="mt-4 rounded-xl border border-red-300/25 bg-red-400/10 p-3 text-sm text-red-100">{error}</p>}{recoveryCode && <p className="mt-4 rounded-xl border border-[#F3D9A0]/25 bg-[#F3D9A0]/10 p-3 text-sm text-[#F3D9A0]">Your recovery code was rotated. Save the new code shown in your dashboard.</p>}<button type="submit" disabled={busy || code.length !== 32} className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#F3D9A0] px-6 font-extrabold text-[#1B0E38] disabled:opacity-45">{busy ? <LoaderCircle className="animate-spin" size={18}/> : <ShieldCheck size={18}/>} Recover host dashboard</button></form></PartyCard>
  </RoomPageShell>;
}
