"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ArrowRight, Gamepad2, Ticket } from "lucide-react";
import { RoomPageShell } from "../../components/multiplayer/RoomPageShell";
import { prefersReducedMotion } from "../lib/motion";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3D9A0]";
const hand = "font-[family-name:var(--font-hand)]";
const CODE_LENGTH = 8;

// Accepts a typed code or a pasted invite link (grabs whatever comes after the last "/")
const clean = (raw: string) =>
  (raw.includes("/") ? raw.split("/").filter(Boolean).pop() ?? "" : raw)
    .toUpperCase()
    .replace(/[^A-F0-9]/g, "")
    .slice(0, CODE_LENGTH);

export default function JoinByCodePage() {
  const [roomCode, setRoomCode] = useState("");
  const [bad, setBad] = useState(false);
  const router = useRouter();
  const ticket = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const prev = useRef(0);
  const ready = roomCode.length === CODE_LENGTH;

  // The ticket drops in
  useEffect(() => {
    if (prefersReducedMotion() || !ticket.current) return;
    const tween = gsap.fromTo(ticket.current,
      { y: -50, rotation: 5, autoAlpha: 0 },
      { y: 0, rotation: 0, autoAlpha: 1, duration: 0.7, delay: 0.15, ease: "power3.out" });
    return () => { tween.kill(); };
  }, []);

  // Each character pops in; a full code makes the tiles hop
  useEffect(() => {
    const len = roomCode.length;
    if (!prefersReducedMotion()) {
      if (len > prev.current)
        gsap.fromTo(slots.current[len - 1], { scale: 0.6, y: -8 }, { scale: 1, y: 0, duration: 0.25, ease: "back.out(2.5)" });
      if (len === CODE_LENGTH && prev.current < CODE_LENGTH)
        gsap.fromTo(slots.current.filter(Boolean), { y: 0 },
          { y: -6, yoyo: true, repeat: 1, duration: 0.12, delay: 0.2, stagger: 0.03, ease: "power2.out" });
    }
    prev.current = len;
  }, [roomCode]);

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    const invalid = /[^a-f0-9]/i.test(raw.replace(/\s/g, "")) && !raw.includes("/");
    setBad(invalid);
    if (invalid && !prefersReducedMotion() && row.current)
      gsap.to(row.current, { keyframes: { x: [-8, 8, -5, 5, 0] }, duration: 0.35, ease: "none" });
    setRoomCode(clean(raw));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (/^[A-F0-9]{8}$/.test(roomCode)) router.push(`/join/${roomCode}`);
  };

  const left = CODE_LENGTH - roomCode.length;

  return (
    <RoomPageShell narrow fit>
      <div className="mx-auto mb-10 max-w-xl text-center">
        <h1 className="text-[clamp(2.75rem,10vw,4.5rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">
          Got the code?
          <span className="block text-[#F3D9A0]">Get in here.</span>
        </h1>
        <p className={`${hand} mt-4 -rotate-1 text-2xl text-[#D9CFF0]`}>the 8 characters your host sent you</p>
      </div>

      <div ref={ticket} className="relative mx-auto w-full max-w-md -rotate-[1.5deg]">
        {/* Decoration for wide screens only */}
        <figure aria-hidden="true" className="absolute -left-40 -top-8 hidden w-32 -rotate-[9deg] bg-[#FBF4E6] p-2 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.7)] lg:block">
          <div className="relative aspect-[4/5] bg-[#24124A]">
            <Image src="/images/hero-friends.jpg" alt="" fill sizes="128px" className="object-cover" />
          </div>
          <figcaption className={`${hand} pt-1 text-center text-xl leading-none text-[#1B0E38]`}>we’re waiting</figcaption>
        </figure>
        <figure aria-hidden="true" className="absolute -right-36 top-28 hidden w-28 rotate-[8deg] bg-[#FBF4E6] p-2 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.7)] lg:block">
          <div className="relative aspect-[4/5] bg-[#24124A]">
            <Image src="/images/hero-toast.jpg" alt="" fill sizes="112px" className="object-cover" />
          </div>
          <figcaption className={`${hand} pt-1 text-center text-xl leading-none text-[#1B0E38]`}>cheers!</figcaption>
        </figure>

        <form onSubmit={submit} className="relative rounded-3xl bg-[#FBF4E6] text-[#1B0E38] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
          <div className="p-6 pb-5 sm:p-7 sm:pb-6">
            <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-[0.22em] text-[#1B0E38]/60">
              <span className="flex items-center gap-1.5"><Ticket size={14} aria-hidden="true" />Room pass</span>
              <span>Admit one</span>
            </div>

            <label htmlFor="join-room-code" className="mt-5 block text-sm font-extrabold">Room code</label>

            {/* Real input sits invisibly on top, so typing, pasting and autofill all just work */}
            <div ref={row} className="group relative mt-2 rounded-2xl focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[#FF5A7E]">
              <div aria-hidden="true" className="grid grid-cols-[repeat(4,1fr)_auto_repeat(4,1fr)] items-center gap-1.5 sm:gap-2">
                {Array.from({ length: CODE_LENGTH }).map((_, i) => {
                  const char = roomCode[i];
                  const active = i === Math.min(roomCode.length, CODE_LENGTH - 1) && !ready;
                  return (
                    <div key={i} className="contents">
                      {i === 4 && <span className="px-0.5 text-xl font-black text-[#1B0E38]/30">–</span>}
                      <div
                        ref={(el) => { slots.current[i] = el; }}
                        className={`flex h-14 items-center justify-center rounded-xl border-2 text-2xl font-black transition-colors sm:h-16 sm:text-3xl ${
                          char
                            ? ready
                              ? "border-transparent bg-[#FF5A7E] text-[#1B0E38]"
                              : "border-transparent bg-[#1B0E38] text-[#F3D9A0]"
                            : `border-dashed border-[#1B0E38]/25 ${active ? "group-focus-within:animate-pulse group-focus-within:border-solid group-focus-within:border-[#FF5A7E]" : ""}`
                        }`}
                      >
                        {char}
                      </div>
                    </div>
                  );
                })}
              </div>
              <input
                id="join-room-code"
                value={roomCode}
                onChange={onChange}
                onFocus={(e) => { const l = e.target.value.length; e.target.setSelectionRange(l, l); }}
                required
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-describedby="join-room-hint"
                className="absolute inset-0 h-full w-full cursor-text bg-transparent text-base text-transparent caret-transparent opacity-0 outline-none"
              />
            </div>

            <p id="join-room-hint" role="status" className={`mt-3 min-h-5 text-xs font-bold ${bad ? "text-[#c2264b]" : "text-[#1B0E38]/55"}`}>
              {bad ? "Oops, only A to F and 0 to 9 work." : ready ? "That’s a full code. Go go go!" : "Letters A to F and numbers only. You can paste the invite link too."}
            </p>
          </div>

          {/* Perforated edge */}
          <div className="relative h-0 border-t-2 border-dashed border-[#1B0E38]/25">
            <span aria-hidden="true" className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#1B0E38]" />
            <span aria-hidden="true" className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#1B0E38]" />
          </div>

          <div className="p-6 pt-5 sm:p-7 sm:pt-5">
            <button
              type="submit"
              disabled={!ready}
              className={`flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#FF5A7E] px-6 font-extrabold text-[#1B0E38] transition-colors hover:bg-[#F3D9A0] disabled:cursor-not-allowed disabled:bg-[#1B0E38]/10 disabled:text-[#1B0E38]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B0E38]`}
            >
              {ready ? <>Find my game <ArrowRight size={18} aria-hidden="true" /></> : `${left} more to go`}
            </button>
          </div>
        </form>
      </div>

      <p className="mt-10 text-center text-sm text-[#B7AAD6]">
        No code? Ask your host to send the link, or{" "}
        <Link href="/host" className={`inline-flex items-center gap-1 rounded font-bold text-[#F3D9A0] underline-offset-4 hover:underline ${focus}`}>
          <Gamepad2 size={14} aria-hidden="true" />host your own game
        </Link>
      </p>
    </RoomPageShell>
  );
}