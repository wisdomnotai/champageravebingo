"use client";

import { useEffect, useRef, type DependencyList } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* One vocabulary of easings so every page moves the same way. */
export const EASE = {
  out: "power3.out",
  pop: "back.out(1.4)",
  soft: "sine.inOut",
  spring: "elastic.out(1, 0.4)",
} as const;

export const CONFETTI_COLORS = ["#F3D9A0", "#FF5A7E", "#8F6BFF", "#FBF4E6", "#FFC857"];

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Setup = (ctx: { desktop: boolean }) => void | (() => void);

/**
 * Scoped GSAP setup. Attach the returned ref to the element that owns the
 * animations: string selectors inside `setup` only match inside it, everything
 * is reverted on unmount, and nothing runs when the person prefers reduced motion.
 */
export function useMotion<T extends HTMLElement = HTMLElement>(
  setup: Setup,
  deps: DependencyList = []
) {
  const scope = useRef<T | null>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(
      {
        motionOk: "(prefers-reduced-motion: no-preference)",
        desktop: "(min-width: 1024px) and (hover: hover)",
      },
      (context) => {
        const { motionOk, desktop } = context.conditions as {
          motionOk: boolean;
          desktop: boolean;
        };
        if (!motionOk) return;
        return setup({ desktop });
      },
      scope.current ?? undefined
    );
    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return scope;
}

/* ---------- Shared entrances ---------- */

/** Default entrance: rise and fade in, staggered. Use `.reveal` on anything that should enter. */
export function rise(targets: gsap.TweenTarget, vars: gsap.TweenVars = {}) {
  return gsap.fromTo(
    targets,
    { y: 32, autoAlpha: 0 },
    { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.1, ease: EASE.out, ...vars }
  );
}

export function riseOnScroll(
  targets: gsap.TweenTarget,
  trigger: gsap.DOMTarget,
  vars: gsap.TweenVars = {}
) {
  return rise(targets, {
    scrollTrigger: { trigger, start: "top 85%", once: true },
    ...vars,
  });
}

/** Polaroid entrance: dropped onto the table, settling at its own angle. */
export function drop(el: gsap.TweenTarget, rotate: number, vars: gsap.TweenVars = {}) {
  return gsap.fromTo(
    el,
    { y: -90, autoAlpha: 0, rotation: rotate + 14 },
    { y: 0, autoAlpha: 1, rotation: rotate, duration: 1, ease: EASE.pop, ...vars }
  );
}

/* ---------- Confetti (plain DOM, animated with GSAP, removed when done) ---------- */

type BurstOptions = {
  x: number;
  y: number;
  count?: number;
  angle?: number; // 90 = up, 0 = right, 180 = left
  spread?: number;
  power?: number;
};

export function burst({ x, y, count = 40, angle = 90, spread = 120, power = 300 }: BurstOptions) {
  if (prefersReducedMotion()) return;

  for (let i = 0; i < count; i++) {
    const piece = document.createElement("span");
    const size = gsap.utils.random(6, 12);
    const shape = gsap.utils.random(["circle", "square", "strip"]);

    Object.assign(piece.style, {
      position: "fixed",
      left: `${x}px`,
      top: `${y}px`,
      width: `${shape === "strip" ? size * 0.5 : size}px`,
      height: `${shape === "strip" ? size * 1.8 : size}px`,
      borderRadius: shape === "circle" ? "50%" : "2px",
      backgroundColor: gsap.utils.random(CONFETTI_COLORS),
      pointerEvents: "none",
      zIndex: "9999",
    });
    document.body.appendChild(piece);

    const dir = ((angle + gsap.utils.random(-spread / 2, spread / 2)) * Math.PI) / 180;
    const dist = gsap.utils.random(power * 0.4, power);
    const dx = Math.cos(dir) * dist;
    const dy = -Math.sin(dir) * dist;

    const tl = gsap.timeline({ onComplete: () => piece.remove() });
    tl.to(piece, { x: dx, y: dy, duration: gsap.utils.random(0.45, 0.75), ease: "power2.out" });
    tl.to(piece, {
      x: dx + gsap.utils.random(-80, 80),
      y: dy + gsap.utils.random(260, 520),
      opacity: 0,
      duration: gsap.utils.random(1.1, 1.8),
      ease: "power1.in",
    });
    gsap.to(piece, { rotation: gsap.utils.random(-720, 720), duration: 2.4, ease: "none" });
  }
}

/** Poppers from both bottom corners, scaled to the screen. */
export function partyPoppers() {
  const y = window.innerHeight;
  const power = Math.min(window.innerHeight * 0.95, 850);
  burst({ x: 0, y, count: 70, angle: 60, spread: 50, power });
  burst({ x: window.innerWidth, y, count: 70, angle: 120, spread: 50, power });
}

export function burstFromElement(el: Element, count = 14) {
  const r = el.getBoundingClientRect();
  burst({ x: r.left + r.width / 2, y: r.top + r.height / 2, count, angle: 90, spread: 160, power: 140 });
}