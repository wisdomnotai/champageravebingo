"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowLeft, Dices, Flame, Hash, Ticket, Zap, type LucideIcon } from "lucide-react";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3D9A0]";

// Faint game pieces drifting in the background, the same set as the homepage 3D scene
const pieces: { Icon: LucideIcon; top: string; left: string; size: number; color: string }[] = [
  { Icon: Dices, top: "8%", left: "7%", size: 28, color: "#F3D9A0" },
  { Icon: Hash, top: "14%", left: "86%", size: 24, color: "#8F6BFF" },
  { Icon: Ticket, top: "44%", left: "3%", size: 26, color: "#FF5A7E" },
  { Icon: Zap, top: "62%", left: "94%", size: 24, color: "#F3D9A0" },
  { Icon: Flame, top: "82%", left: "10%", size: 24, color: "#FF9F5A" },
  { Icon: Dices, top: "90%", left: "80%", size: 26, color: "#8F6BFF" },
];

/**
 * Fills the space under the nav and scales its content down (never up) so that
 * everything fits the screen, both ways. No scrollbars at any window size.
 */
function FitArea({ children }: { children: ReactNode }) {
  const area = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const a = area.current;
    const i = inner.current;
    if (!a || !i) return;
    const measure = () => {
      // offsetHeight/scrollWidth ignore transforms, so this is the natural size
      const s = Math.min(1, a.clientHeight / i.offsetHeight, a.clientWidth / i.scrollWidth);
      setScale(Number.isFinite(s) && s > 0 ? s : 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(a);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={area} className="relative z-[1] flex min-h-0 flex-1 items-center justify-center overflow-hidden">
      <div ref={inner} className="w-full" style={{ transform: `scale(${scale})`, transformOrigin: "center" }}>
        {children}
      </div>
    </div>
  );
}

export function RoomPageShell({
  children,
  narrow = false,
  fit = false,
}: {
  children: ReactNode;
  narrow?: boolean;
  /** Fit the whole page inside the window: no scrollbars, content scales down on small screens */
  fit?: boolean;
}) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // Slow, small drift instead of twinkling and spinning
      root.querySelectorAll<HTMLElement>(".room-piece").forEach((el, i) => {
        gsap.to(el, {
          y: gsap.utils.random(-14, 14),
          rotation: gsap.utils.random(-12, 12),
          duration: gsap.utils.random(4, 6.5),
          delay: i * 0.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      });

      gsap.fromTo(
        root.querySelector(".room-enter"),
        { y: 20, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.45, ease: "power3.out" }
      );
    }, root);

    return () => mm.revert();
  }, []);

  const width = narrow ? "max-w-3xl" : "max-w-6xl";

  return (
    <main
      ref={rootRef}
      className={`relative bg-[#1B0E38] font-[family-name:var(--font-display)] text-[#FBF4E6] ${fit ? "flex h-dvh flex-col overflow-hidden" : "min-h-screen overflow-x-clip"}`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
        <div className="absolute -left-36 top-28 h-80 w-80 rounded-full bg-[#8F6BFF]/10 blur-[80px]" />
        <div className="absolute -right-36 top-[38%] h-96 w-96 rounded-full bg-[#FF5A7E]/10 blur-[90px]" />
        {pieces.map(({ Icon, top, left, size, color }, index) => (
          <Icon key={index} className="room-piece absolute opacity-25" size={size} strokeWidth={2} style={{ top, left, color }} />
        ))}
      </div>

      <nav className="relative z-10 mx-auto flex w-full max-w-7xl shrink-0 items-center justify-between px-5 py-5 sm:px-6 lg:px-12 2xl:max-w-[90rem]">
        <Link href="/" className={`flex items-center gap-2 text-2xl font-extrabold tracking-tight ${focus}`}>
          <Dices size={26} className="text-[#FF5A7E]" aria-hidden="true" />
          <span>pingogames<span className="text-[#FF5A7E]">.</span></span>
        </Link>
        <Link href="/" aria-label="Back to home"
          className={`flex min-h-11 items-center gap-2 rounded-full border-2 border-white/25 px-4 py-2 text-sm font-bold transition-colors hover:border-[#F3D9A0] hover:text-[#F3D9A0] ${focus}`}>
          <ArrowLeft size={16} aria-hidden="true" /> <span className="hidden sm:inline">Home</span>
        </Link>
      </nav>

      {fit ? (
        <FitArea>
          <div className={`room-enter relative z-[1] mx-auto w-full px-5 py-3 sm:px-6 ${width}`}>
            {children}
          </div>
        </FitArea>
      ) : (
        <div className={`room-enter relative z-[1] mx-auto px-5 pb-16 pt-5 sm:px-6 sm:pt-10 ${width}`}>
          {children}
        </div>
      )}
    </main>
  );
}

export function PartyCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[1.75rem] border border-white/10 bg-[#24124A]/90 p-5 shadow-[0_30px_60px_-25px_rgba(0,0,0,0.65)] backdrop-blur-sm sm:p-8 ${className}`}>
      {children}
    </section>
  );
}