import Link from "next/link";
import { ArrowLeft, ArrowRight, PartyPopper, Sparkles } from "lucide-react";
import { PartyCard, RoomPageShell } from "../../components/multiplayer/RoomPageShell";

export default function ComingSoonPage() {
  return (
    <RoomPageShell narrow>
      <div className="mx-auto mb-7 max-w-xl text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F3D9A0] text-[#1B0E38]"><PartyPopper size={30}/></div>
        <p className="inline-flex items-center gap-2 rounded-full bg-[#8F6BFF]/15 px-3 py-1.5 text-xs font-black uppercase tracking-[0.18em] text-[#D9CFF0]"><Sparkles size={14}/> Coming soon</p>
        <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">We’re getting this ready.</h1>
        <p className="mt-3 text-[#D9CFF0]">This part of the party is still in the works. Your game room is ready to make memories in the meantime.</p>
      </div>
      <PartyCard className="text-center">
        <p className="text-sm text-[#B7AAD6]">Already have a room code? Join your friends now.</p>
        <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/20 px-6 font-bold transition hover:border-[#F3D9A0] hover:text-[#F3D9A0]"><ArrowLeft size={17}/> Back home</Link>
          <Link href="/join" className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#F3D9A0] px-6 font-extrabold text-[#1B0E38] transition hover:bg-[#FF5A7E]">Join a game <ArrowRight size={17}/></Link>
        </div>
      </PartyCard>
    </RoomPageShell>
  );
}
