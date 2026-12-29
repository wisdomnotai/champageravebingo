"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowLeft, Dices, Star } from "lucide-react";

const stars = [
  { top: "8%", left: "8%", size: 14 },
  { top: "14%", left: "78%", size: 12 },
  { top: "46%", left: "4%", size: 10 },
  { top: "62%", left: "94%", size: 14 },
  { top: "86%", left: "12%", size: 10 },
];

export function RoomPageShell({ children, narrow = false }: { children: React.ReactNode; narrow?: boolean }) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // Only opacity and scale are animated, which phones handle smoothly
      gsap.to(root.querySelectorAll(".room-star"), {
        scale: "random(0.6, 1.3)", opacity: "random(0.3, 1)",
        duration: "random(1, 2)", repeat: -1, yoyo: true, repeatRefresh: true,
        stagger: { each: 0.2 }, ease: "sine.inOut",
      });
      gsap.fromTo(root.querySelector(".room-enter"), { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: "power3.out" });
    }, root);
    return () => mm.revert();
  }, []);

  return (
    <main ref={rootRef} className="relative min-h-screen overflow-x-clip bg-[#170B3B] font-[family-name:var(--font-display)] text-[#FBF4E6]"
      style={{ backgroundImage: "radial-gradient(60rem 30rem at 10% 0%, rgba(123,92,255,0.22), transparent 60%), radial-gradient(50rem 28rem at 100% 40%, rgba(255,61,129,0.16), transparent 60%)" }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
        {stars.map((s, i) => (
          <Star key={i} className="room-star absolute" fill="#FFD84D" strokeWidth={0} size={s.size} style={{ top: s.top, left: s.left, color: "#FFD84D" }} />
        ))}
      </div>
      <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-6 lg:px-12">
        <Link href="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight sm:text-2xl">
          <Dices size={26} className="text-[#FF3D81]" aria-hidden="true" />
          <span>pingogames<span className="text-[#FF3D81]">.</span></span>
        </Link>
        <Link href="/" className="game-btn flex min-h-11 items-center gap-2 rounded-full bg-[#FFD84D] px-4 py-2 text-sm font-extrabold text-[#170B3B]">
          <ArrowLeft size={16} aria-hidden="true" /> <span className="hidden sm:inline">Home</span>
        </Link>
      </nav>
      <div className={`room-enter relative z-[1] mx-auto px-5 pb-16 pt-5 sm:px-6 sm:pt-10 ${narrow ? "max-w-3xl" : "max-w-6xl"}`}>
        {children}
      </div>
    </main>
  );
}

export function PartyCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`sticker rounded-[1.75rem] bg-[#2A1470] p-5 sm:p-8 ${className}`}>{children}</section>;
}