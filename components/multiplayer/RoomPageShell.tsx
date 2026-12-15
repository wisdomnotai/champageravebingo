"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowLeft, Star } from "lucide-react";

const stars = [
  { top: "7%", left: "8%", size: 12 },
  { top: "12%", left: "31%", size: 9 },
  { top: "5%", left: "55%", size: 15 },
  { top: "17%", left: "79%", size: 10 },
  { top: "9%", left: "92%", size: 13 },
  { top: "52%", left: "3%", size: 10 },
  { top: "66%", left: "96%", size: 12 },
];

export function RoomPageShell({
  children,
  narrow = false,
}: {
  children: React.ReactNode;
  narrow?: boolean;
}) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.to(root.querySelectorAll(".room-star"), {
        scale: "random(0.55, 1.4)",
        opacity: "random(0.2, 1)",
        rotation: "random(-35, 35)",
        duration: "random(0.9, 1.8)",
        repeat: -1,
        yoyo: true,
        repeatRefresh: true,
        stagger: { each: 0.14 },
        ease: "sine.inOut",
      });

      gsap.fromTo(
        root.querySelector(".room-enter"),
        { y: 30, rotation: -1, autoAlpha: 0 },
        { y: 0, rotation: 0, autoAlpha: 1, duration: 0.75, ease: "back.out(1.25)" }
      );
    }, root);

    return () => mm.revert();
  }, []);

  return (
    <main ref={rootRef} className="relative min-h-screen overflow-x-clip bg-[#1B0E38] font-[family-name:var(--font-display)] text-[#FBF4E6]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
        <div className="absolute -left-36 top-28 h-80 w-80 rounded-full bg-[#8F6BFF]/10 blur-[100px]" />
        <div className="absolute -right-36 top-[38%] h-96 w-96 rounded-full bg-[#FF5A7E]/10 blur-[110px]" />
        {stars.map((star, index) => <Star key={index} className="room-star absolute text-[#F3D9A0]" fill="#F3D9A0" strokeWidth={0} size={star.size} style={{ top: star.top, left: star.left }} />)}
      </div>
      <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-6 lg:px-12">
        <Link href="/" className="text-lg font-extrabold tracking-tight min-[400px]:text-xl sm:text-2xl">
          champagneravebingo<span className="text-[#FF5A7E]">.</span>
        </Link>
        <Link href="/" className="flex min-h-11 items-center gap-2 rounded-full border border-[#FBF4E6]/20 px-4 py-2 text-sm font-bold transition-colors hover:border-[#F3D9A0] hover:text-[#F3D9A0]">
          <ArrowLeft size={16} /> <span className="hidden sm:inline">Home</span>
        </Link>
      </nav>
      <div className={`room-enter relative z-[1] mx-auto px-5 pb-16 pt-5 sm:px-6 sm:pt-10 ${narrow ? "max-w-3xl" : "max-w-6xl"}`}>
        {children}
      </div>
    </main>
  );
}

export function PartyCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-[1.75rem] border border-white/10 bg-[#24124A]/85 p-5 shadow-[0_30px_60px_-25px_rgba(0,0,0,0.65)] backdrop-blur-sm sm:p-8 ${className}`}>{children}</section>;
}
