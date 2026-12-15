"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

export function AnimatedRow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const rowRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!rowRef.current) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () =>
      gsap.fromTo(
        rowRef.current,
        { y: 14, autoAlpha: 0, scale: 0.97 },
        { y: 0, autoAlpha: 1, scale: 1, duration: 0.45, ease: "back.out(1.35)" }
      ),
    rowRef.current);
    return () => mm.revert();
  }, []);

  return <li ref={rowRef} className={className}>{children}</li>;
}
