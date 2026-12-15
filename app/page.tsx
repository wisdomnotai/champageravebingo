"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUpRight, Menu, Star, X } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

/*
  Palette
  Midnight #1B0E38   Plum #24124A   Champagne #F3D9A0
  Flamingo #FF5A7E   Paper #FBF4E6  Violet #8F6BFF
*/

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3D9A0]";

const moments = [
  "Travelled abroad",
  "Found love",
  "Learned to code",
  "Went to a concert",
  "Tried new food",
  "Won something",
  "Threw a party",
  "Made big money",
  "Made memories",
];

const steps = [
  {
    title: "Create a room",
    text: "Host a game and send the code to your favourite people.",
    src: "/images/step-host.svg",
    alt: "Illustration of a phone showing a group chat and a room code",
    caption: "the group chat",
    rotate: -3,
  },
  {
    title: "Relive your year",
    text: "Tap the moments that really happened to you. Be honest, your friends will know.",
    src: "/images/step-relive.svg",
    alt: "Illustration of a bingo card with three moments circled in pen",
    caption: "be honest",
    rotate: 3,
  },
  {
    title: "Climb the leaderboard",
    text: "Compare scores and find out who had the biggest year.",
    src: "/images/step-win.svg",
    alt: "Illustration of friends on a winners podium with a trophy",
    caption: "winner winner",
    rotate: -2,
  },
];

const leaderboard = [
  { name: "Amaka", score: 8 },
  { name: "Tobi", score: 6 },
  { name: "Dayo", score: 5 },
];

// Fixed values (not random) so server and client render identical HTML
const stars = [
  { top: "6%", left: "5%", size: 14 },
  { top: "12%", left: "30%", size: 10 },
  { top: "5%", left: "52%", size: 16 },
  { top: "16%", left: "70%", size: 10 },
  { top: "8%", left: "90%", size: 14 },
  { top: "38%", left: "2%", size: 12 },
  { top: "52%", left: "47%", size: 10 },
  { top: "62%", left: "96%", size: 12 },
  { top: "78%", left: "10%", size: 10 },
];

const bubbles = [
  { left: "6%", size: 10 },
  { left: "43%", size: 20 },
  { left: "80%", size: 19 },
  { left: "94%", size: 14 },
  { left: "25%", size: 12 },
  { left: "64%", size: 11 },
];

const CONFETTI_COLORS = ["#F3D9A0", "#FF5A7E", "#8F6BFF", "#FBF4E6", "#FFC857"];

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type BurstOptions = {
  x: number;
  y: number;
  count?: number;
  angle?: number; // 90 = up, 0 = right, 180 = left
  spread?: number;
  power?: number;
};

// Confetti is plain DOM: create, animate with GSAP, remove when finished.
function burst({ x, y, count = 40, angle = 90, spread = 120, power = 300 }: BurstOptions) {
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

// Poppers from both bottom corners, scaled to the screen so they reach on any size
function partyPoppers() {
  const y = window.innerHeight;
  const power = Math.min(window.innerHeight * 0.95, 850);
  burst({ x: 0, y, count: 70, angle: 60, spread: 50, power });
  burst({ x: window.innerWidth, y, count: 70, angle: 120, spread: 50, power });
}

function scoreMessage(count: number) {
  if (count === 0) return "tap what happened to you";
  if (count < 4) return "nice start!";
  if (count < 9) return "you're doing great";
  return "full card. legend!";
}

// Shows the photo, or a plain placeholder if the file is missing, so the layout never breaks
function Photo({
  src,
  alt,
  sizes,
  priority = false,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    // Eager images can fail before React attaches onError, so check once on mount
    const img = imgRef.current;
    if (priority && img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [priority]);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#4A2896] to-[#24124A]"
      >
        <Star size={36} fill="#F3D9A0" strokeWidth={0} />
      </div>
    );
  }

  return (
    <Image
      ref={imgRef}
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={src.endsWith(".svg")}
      onError={() => setFailed(true)}
      className="object-cover"
    />
  );
}

function Polaroid({
  src,
  alt,
  caption,
  sizes,
  ratio = "aspect-[4/5]",
  priority = false,
  lift = false,
}: {
  src: string;
  alt: string;
  caption: string;
  sizes: string;
  ratio?: string;
  priority?: boolean;
  lift?: boolean;
}) {
  return (
    <figure
      className={`relative bg-[#FBF4E6] p-1.5 pb-7 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.7)] transition-transform duration-300 sm:p-2.5 sm:pb-11 ${
        lift ? "md:hover:-translate-y-2 md:hover:rotate-1" : ""
      }`}
    >
      <span
        aria-hidden="true"
        className="absolute -top-2.5 left-1/2 h-5 w-12 -translate-x-1/2 -rotate-3 bg-[#F3D9A0]/80 sm:-top-3 sm:h-6 sm:w-14"
      />
      <div className={`relative overflow-hidden bg-[#24124A] ${ratio}`}>
        <Photo src={src} alt={alt} sizes={sizes} priority={priority} />
      </div>
      <figcaption className="absolute inset-x-0 bottom-0.5 text-center font-[family-name:var(--font-hand)] text-base leading-none text-[#1B0E38] sm:bottom-2 sm:text-2xl">
        {caption}
      </figcaption>
    </figure>
  );
}

export default function Home() {
  const pageRef = useRef<HTMLElement | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);

  // Animations. matchMedia re-runs them when the screen size or motion setting changes.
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

        const cleanups: Array<() => void> = [];

        // ---- Page load: headline rises, polaroids get thrown on, card lands ----
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .fromTo(".hero-line", { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.12 })
          .fromTo(
            ".hero-copy",
            { y: 24, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.1 },
            "-=0.5"
          )
          .fromTo(
            ".hero-polaroid",
            {
              y: -180,
              autoAlpha: 0,
              rotation: (_i: number, el: HTMLElement) => Number(el.dataset.rotate) + 25,
            },
            {
              y: 0,
              autoAlpha: 1,
              rotation: (_i: number, el: HTMLElement) => Number(el.dataset.rotate),
              duration: 1.1,
              stagger: 0.15,
              ease: "back.out(1.3)",
            },
            "-=1"
          )
          .fromTo(
            ".bingo-card",
            { y: 60, rotation: 4, autoAlpha: 0 },
            { y: 0, rotation: -1.5, autoAlpha: 1, duration: 0.9, ease: "back.out(1.2)" },
            "-=0.6"
          )
          .fromTo(".bingo-cell", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.05 }, "-=0.5");

        // Keep the decorative drift for larger screens; the card stays calm on phones.
        if (desktop) {
          gsap.to(".hero-bob", {
            y: "random(-6, 6)",
            duration: "random(3.5, 5)",
            repeat: -1,
            yoyo: true,
            repeatRefresh: true,
            ease: "sine.inOut",
          });
        }

        // ---- Marquee (slow, low-contrast motion; no jump between repeated items) ----
        if (desktop) {
          gsap.to(".marquee-track", { xPercent: -50, duration: 48, ease: "none", repeat: -1 });
        }

        // ---- Sky: twinkling stars ----
        gsap.to(".twinkle", {
          scale: "random(0.5, 1.5)",
          opacity: "random(0.2, 1)",
          rotation: "random(-40, 40)",
          duration: "random(0.8, 1.8)",
          repeat: -1,
          yoyo: true,
          repeatRefresh: true,
          ease: "sine.inOut",
          stagger: { each: 0.12 },
        });

        // ---- Sky: an occasional shooting star on larger screens ----
        if (desktop) gsap.utils.toArray<HTMLElement>(".shoot").forEach((el, i) => {
          gsap
            .timeline({ repeat: -1, repeatDelay: 7 + i * 4, delay: 2.5 + i * 3 })
            .set(el, { opacity: 0, x: 0 })
            .to(el, { x: 460, duration: 1, ease: "power1.in" }, 0)
            .to(el, { opacity: 1, duration: 0.2 }, 0)
            .to(el, { opacity: 0, duration: 0.3 }, 0.7);
        });

        // ---- UFO: a tiny easter egg, limited to desktop so the hero stays focused ----
        if (desktop) {
          gsap.fromTo(
            ".ufo-fly",
            { x: "-25vw" },
            { x: "125vw", duration: 20, repeat: -1, repeatDelay: 8, ease: "none" }
          );
          gsap.to(".ufo-wobble", { y: 16, rotation: 4, duration: 1.6, repeat: -1, yoyo: true, ease: "sine.inOut" });
          gsap.to(".ufo-beam", { opacity: 0.08, duration: 1, repeat: -1, yoyo: true, ease: "sine.inOut" });
          gsap.to(".ufo-light", { opacity: 0.15, duration: 0.5, repeat: -1, yoyo: true, stagger: { each: 0.22 } });
        }

        // ---- Steps: photo drops in like a polaroid, text and rows follow ----
        gsap.utils.toArray<HTMLElement>(".step").forEach((step) => {
          const photo = step.querySelector<HTMLElement>(".step-photo");
          const trigger = { trigger: step, start: "top 80%", once: true };

          if (photo) {
            gsap.fromTo(
              photo,
              { y: -90, autoAlpha: 0, rotation: Number(photo.dataset.rotate) + 14 },
              {
                y: 0,
                autoAlpha: 1,
                rotation: Number(photo.dataset.rotate),
                duration: 1,
                ease: "back.out(1.4)",
                scrollTrigger: trigger,
              }
            );
          }

          gsap.fromTo(
            step.querySelectorAll(".step-text > *"),
            { y: 30, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.12, ease: "power3.out", scrollTrigger: trigger }
          );

          const rows = step.querySelectorAll(".lb-row");
          if (rows.length) {
            gsap.fromTo(
              rows,
              { x: 30, autoAlpha: 0 },
              { x: 0, autoAlpha: 1, duration: 0.5, stagger: 0.15, delay: 0.5, scrollTrigger: trigger }
            );
          }
        });

        // ---- Closing section ----
        gsap.fromTo(
          ".cta-content > *",
          { y: 40, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.8,
            stagger: 0.15,
            ease: "power3.out",
            scrollTrigger: { trigger: ".cta-content", start: "top 85%", once: true },
          }
        );

        // Planet floats and tilts
        if (desktop) {
          gsap.to(".planet", { y: -10, rotation: 6, duration: 4.5, repeat: -1, yoyo: true, ease: "sine.inOut" });
        }

        // Champagne bubbles rise from the bottom
        if (desktop) gsap.utils.toArray<HTMLElement>(".bubble").forEach((bubble) => {
          const rise = (bubble.parentElement?.offsetHeight ?? 500) + 40;
          const duration = gsap.utils.random(6, 10);
          const delay = gsap.utils.random(0, 6);

          gsap.fromTo(bubble, { y: 0 }, { y: -rise, duration, ease: "none", repeat: -1, delay });
          gsap.fromTo(
            bubble,
            { opacity: 0 },
            { opacity: 0.55, duration: duration / 2, ease: "sine.inOut", repeat: -1, yoyo: true, delay }
          );
          gsap.to(bubble, {
            x: gsap.utils.random(-20, 20),
            duration: gsap.utils.random(1.5, 2.5),
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
          });
        });

        // ---- Desktop only: buttons lean toward the cursor ----
        if (desktop) {
          gsap.utils.toArray<HTMLElement>(".magnetic").forEach((el) => {
            const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3" });
            const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3" });

            const onMove = (e: PointerEvent) => {
              const rect = el.getBoundingClientRect();
              xTo((e.clientX - (rect.left + rect.width / 2)) * 0.25);
              yTo((e.clientY - (rect.top + rect.height / 2)) * 0.25);
            };
            const onLeave = () => {
              xTo(0);
              yTo(0);
            };

            el.addEventListener("pointermove", onMove);
            el.addEventListener("pointerleave", onLeave);
            cleanups.push(() => {
              el.removeEventListener("pointermove", onMove);
              el.removeEventListener("pointerleave", onLeave);
            });
          });
        }

        return () => cleanups.forEach((fn) => fn());
      },
      pageRef.current ?? undefined
    );

    return () => mm.revert();
  }, []);

  // Images and fonts change the page height, so re-measure the scroll triggers once loaded
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    if (document.readyState === "complete") {
      refresh();
    } else {
      window.addEventListener("load", refresh, { once: true });
    }
    return () => window.removeEventListener("load", refresh);
  }, []);

  // Escape closes the mobile menu
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMenuOpen]);

  const closeMenu = () => setIsMenuOpen(false);

  const toggleTile = (label: string, event: React.MouseEvent<HTMLButtonElement>) => {
    const tile = event.currentTarget;
    const path = tile.querySelector("path");
    const wasChecked = checked.includes(label);
    const next = wasChecked ? checked.filter((item) => item !== label) : [...checked, label];

    setChecked(next);

    if (prefersReducedMotion()) {
      gsap.set(path, { strokeDashoffset: wasChecked ? 1 : 0 });
      return;
    }

    // Draw (or erase) the pen circle
    gsap.to(path, {
      strokeDashoffset: wasChecked ? 1 : 0,
      duration: wasChecked ? 0.25 : 0.5,
      ease: "power2.out",
    });

    gsap.fromTo(".score-number", { scale: 1.4 }, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.4)" });

    if (!wasChecked) {
      const rect = tile.getBoundingClientRect();
      burst({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        count: 14,
        angle: 90,
        spread: 160,
        power: 140,
      });
    }

    if (next.length === moments.length) partyPoppers();
  };

  const isComplete = checked.length === moments.length;

  return (
    <main
      ref={pageRef}
      className="relative min-h-screen overflow-x-clip bg-[#1B0E38] font-[family-name:var(--font-display)] text-[#FBF4E6]"
    >
      {/* Night sky: stars and shooting stars */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[900px] overflow-hidden motion-reduce:hidden"
      >
        {stars.map((star, index) => (
          <Star
            key={index}
            size={star.size}
            fill="#F3D9A0"
            strokeWidth={0}
            className="twinkle absolute"
            style={{ top: star.top, left: star.left }}
          />
        ))}

        <div className="absolute left-[8%] top-[10%] rotate-[24deg]">
          <div className="shoot h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent to-[#FBF4E6]" />
        </div>
        <div className="absolute left-[50%] top-[4%] hidden rotate-[24deg] md:block">
          <div className="shoot h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent to-[#FBF4E6]" />
        </div>
      </div>

      {/* UFO */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-24 z-[1] hidden motion-reduce:hidden sm:top-28 sm:block lg:top-32"
      >
        <div className="ufo-fly">
          <div className="ufo-wobble">
            <svg viewBox="0 0 120 92" className="w-16 sm:w-24 lg:w-28" xmlns="http://www.w3.org/2000/svg">
              <polygon className="ufo-beam" points="46,50 74,50 104,90 16,90" fill="#F3D9A0" opacity="0.3" />
              <ellipse cx="60" cy="28" rx="21" ry="19" fill="#FBF4E6" opacity="0.9" />
              <circle cx="60" cy="27" r="9" fill="#A8D9BC" />
              <circle cx="56.5" cy="25.5" r="2" fill="#1B0E38" />
              <circle cx="63.5" cy="25.5" r="2" fill="#1B0E38" />
              <ellipse cx="60" cy="42" rx="50" ry="13" fill="#8F6BFF" />
              <circle className="ufo-light" cx="26" cy="43" r="3.5" fill="#FF5A7E" />
              <circle className="ufo-light" cx="44" cy="47" r="3.5" fill="#F3D9A0" />
              <circle className="ufo-light" cx="60" cy="48" r="3.5" fill="#FBF4E6" />
              <circle className="ufo-light" cx="76" cy="47" r="3.5" fill="#F3D9A0" />
              <circle className="ufo-light" cx="94" cy="43" r="3.5" fill="#FF5A7E" />
            </svg>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="relative z-50 mx-auto flex w-full max-w-[82rem] items-center justify-between gap-4 px-5 py-5 sm:px-8 sm:py-6 lg:px-12">
        <Link
          href="/"
          onClick={closeMenu}
          className={`shrink-0 text-[clamp(1rem,4.2vw,1.5rem)] font-extrabold tracking-[-0.04em] ${focusRing}`}
        >
          champagneravebingo<span className="text-[#FF5A7E]">.</span>
        </Link>

        <div className="hidden items-center gap-8 text-sm font-medium text-[#D9CFF0] md:flex">
          <Link href="/leaderboard" className={`transition-colors hover:text-[#F3D9A0] ${focusRing}`}>
            Leaderboard
          </Link>
          <Link href="/join" className={`transition-colors hover:text-[#F3D9A0] ${focusRing}`}>
            Join a game
          </Link>
        </div>

        <div className="hidden md:block">
          <Link
            href="/host"
            className={`flex items-center gap-2 rounded-full bg-[#F3D9A0] px-6 py-3 text-sm font-bold text-[#1B0E38] transition-colors hover:bg-[#FF5A7E] ${focusRing}`}
          >
            Host a game
            <ArrowUpRight size={16} />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
          className={`flex h-11 w-11 items-center justify-center rounded-full border border-[#FBF4E6]/20 transition-colors hover:bg-[#24124A] md:hidden ${focusRing}`}
        >
          {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        {isMenuOpen && (
          <div
            id="mobile-navigation"
            className="mobile-menu-enter absolute left-4 right-4 top-full mt-2 rounded-2xl border border-[#FBF4E6]/10 bg-[#24124A] p-3 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] sm:left-8 sm:right-8 md:hidden"
          >
            <div className="flex flex-col gap-1">
              <Link href="/leaderboard" onClick={closeMenu} className={`rounded-xl px-4 py-4 text-sm font-bold hover:bg-[#1B0E38] ${focusRing}`}>
                Leaderboard
              </Link>
              <Link href="/join" onClick={closeMenu} className={`rounded-xl px-4 py-4 text-sm font-bold hover:bg-[#1B0E38] ${focusRing}`}>
                Join a game
              </Link>
              <Link
                href="/host"
                onClick={closeMenu}
                className={`mt-2 flex items-center justify-center gap-2 rounded-full bg-[#F3D9A0] px-5 py-4 text-sm font-bold text-[#1B0E38] ${focusRing}`}
              >
                Host a game
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* Hero */}
      <section className="relative z-10 mx-auto grid w-full max-w-[82rem] items-center gap-12 px-5 pb-16 pt-8 sm:gap-14 sm:px-8 sm:pb-24 sm:pt-14 lg:grid-cols-2 lg:gap-16 lg:px-12 lg:pb-32 lg:pt-20">
        <div>
          <h1 className="text-[clamp(2.75rem,10vw,5rem)] font-extrabold leading-[0.92] tracking-[-0.055em] lg:text-[clamp(3.5rem,5.2vw,6rem)]">
            <span className="block overflow-hidden pb-[0.08em]">
              <span className="hero-line block text-[#FBF4E6]">Your year.</span>
            </span>
            <span className="block overflow-hidden pb-[0.08em]">
              <span className="hero-line block text-[#F3D9A0]">Your people.</span>
            </span>
            <span className="block overflow-hidden pb-[0.08em]">
              <span className="hero-line block text-[#FF5A7E]">Your bingo.</span>
            </span>
          </h1>

          <p className="hero-copy mt-6 max-w-md text-base leading-7 text-[#D9CFF0] sm:mt-7 sm:text-lg sm:leading-8">
            The year-in-review party game where memories become points. Gather your friends,
            tick off your moments and see who had the wildest year.
          </p>

          <div className="hero-copy mt-8 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap sm:gap-4">
            <div className="magnetic">
              <Link
                href="/host"
                onClick={(e) =>
                  burst({ x: e.clientX, y: e.clientY, count: 50, angle: 90, spread: 140, power: 280 })
                }
                className={`group flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#FF5A7E] px-7 py-3.5 font-bold text-[#1B0E38] shadow-[0_10px_30px_-14px_rgba(255,90,126,0.8)] transition-[background-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:bg-[#F3D9A0] hover:shadow-[0_14px_32px_-14px_rgba(243,217,160,0.75)] active:translate-y-0 active:scale-[0.98] min-[420px]:px-6 ${focusRing}`}
              >
                Create a game
              </Link>
            </div>
            <div className="magnetic">
              <Link
                href="/join"
                className={`flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#FBF4E6]/25 px-7 py-3.5 font-bold transition-[background-color,border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-[#F3D9A0] hover:bg-[#FBF4E6]/5 active:translate-y-0 active:scale-[0.98] min-[420px]:px-6 ${focusRing}`}
              >
                Join your friends
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>

          <p className="hero-copy mt-5 text-sm text-[#B7AAD6]">
            No accounts. No complicated rules. Just good vibes.
          </p>
        </div>

        {/* Polaroids frame a playable bingo card. Offsets are percentages so it scales with the card. */}
        <div className="relative mx-auto my-8 w-[min(84%,24rem)] sm:my-12 sm:w-[min(72%,26rem)] lg:my-0 lg:w-[min(100%,26rem)] 2xl:w-[min(100%,30rem)]">
          <div
            data-rotate="-8"
            style={{ transform: "rotate(-8deg)" }}
            className="hero-polaroid absolute -left-[10%] -top-[7%] z-0 w-[38%] sm:-left-[16%] sm:-top-[9%]"
          >
            <div className="hero-bob">
              <Polaroid
                src="/images/hero-friends.jpg"
                alt="Friends laughing together at a night party"
                caption="us, december"
                sizes="(min-width: 1024px) 200px, 140px"
                priority
              />
            </div>
          </div>

          <div
            data-rotate="10"
            style={{ transform: "rotate(10deg)" }}
            className="hero-polaroid absolute -right-[6%] -top-[9%] z-0 w-[28%] sm:-right-[13%] sm:-top-[12%]"
          >
            <div className="hero-bob">
              <Polaroid
                src="/images/hero-toast.jpg"
                alt="Glasses of champagne clinking in a toast"
                caption="cheers!"
                ratio="aspect-square"
                sizes="(min-width: 1024px) 150px, 110px"
                priority
              />
            </div>
          </div>

          <div
            data-rotate="7"
            style={{ transform: "rotate(7deg)" }}
            className="hero-polaroid absolute -bottom-[5%] -right-[9%] z-0 w-[38%] sm:-bottom-[7%] sm:-right-[16%]"
          >
            <div className="hero-bob">
              <Polaroid
                src="/images/hero-dance.jpg"
                alt="Friends dancing under party lights"
                caption="no sleep"
                sizes="(min-width: 1024px) 200px, 140px"
                priority
              />
            </div>
          </div>

          <div className="bingo-card relative z-10 overflow-hidden rounded-[1.25rem] border border-white/60 bg-[#FBF4E6] text-[#1B0E38] shadow-[0_30px_70px_-24px_rgba(0,0,0,0.85)] sm:rounded-[1.75rem]">
            <div className="px-4 pb-3 pt-4 sm:px-6 sm:pt-6">
              <h2 className="text-xl font-extrabold leading-none tracking-tight sm:text-3xl">
                Memory card
              </h2>
              <p className="mt-1 font-[family-name:var(--font-hand)] text-lg leading-none text-[#8F6BFF] sm:text-2xl">
                the 2026 edition
              </p>
            </div>

            <div className="mx-3 grid grid-cols-3 border border-[#1B0E38]/80 sm:mx-5">
              {moments.map((label) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={checked.includes(label)}
                  onClick={(e) => toggleTile(label, e)}
                  className={`bingo-cell relative flex aspect-square cursor-pointer touch-manipulation items-center justify-center border-b border-r border-[#1B0E38]/20 p-1.5 text-center text-[10px] font-bold leading-tight transition-[background-color,transform] duration-200 hover:bg-[#F3D9A0]/40 active:scale-[0.96] sm:p-2 sm:text-sm [&:nth-child(3n)]:border-r-0 [&:nth-last-child(-n+3)]:border-b-0 ${focusRing}`}
                >
                  <span className="relative z-10">{label}</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 100 100"
                    className="pointer-events-none absolute inset-0.5 sm:inset-1"
                    fill="none"
                  >
                    <path
                      d="M52 8 C80 6 96 28 92 54 C88 82 60 96 36 90 C12 84 4 56 10 34 C16 14 40 10 62 14"
                      stroke="#FF5A7E"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      pathLength="1"
                      style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
                    />
                  </svg>
                </button>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between border-t-2 border-dashed border-[#1B0E38]/25 px-4 py-3 sm:mt-4 sm:px-6 sm:py-4">
              <p className="font-[family-name:var(--font-hand)] text-lg text-[#1B0E38]/80 sm:text-2xl">
                {scoreMessage(checked.length)}
              </p>
              <p
                className={`score-number text-2xl font-extrabold tracking-tight sm:text-3xl ${
                  isComplete ? "text-[#8F6BFF]" : "text-[#FF5A7E]"
                }`}
              >
                {String(checked.length).padStart(2, "0")}/{String(moments.length).padStart(2, "0")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee of moments */}
      <div
        aria-hidden="true"
        className="relative z-10 overflow-hidden border-y border-[#FBF4E6]/10 bg-[#F3D9A0] py-3 text-[#1B0E38] sm:py-4"
      >
        <div className="marquee-track flex w-max items-center whitespace-nowrap">
          {[...moments, ...moments, ...moments, ...moments].map((label, index) => (
            <span
              key={index}
              className="flex items-center gap-6 pr-6 text-lg font-extrabold tracking-tight sm:gap-8 sm:pr-8 sm:text-2xl"
            >
              {label}
              <Star size={16} fill="#FF5A7E" strokeWidth={0} />
            </span>
          ))}
        </div>
      </div>

      {/* How it works */}
      <section className="relative z-10 bg-[#24124A] px-5 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="mx-auto max-w-[74rem]">
          <h2 className="max-w-xl text-[clamp(2rem,7vw,3.75rem)] font-extrabold leading-[1.02] tracking-tight">
            Three steps. Endless memories.
          </h2>

          <div className="mt-14 space-y-24 sm:mt-20 sm:space-y-32">
            {steps.map((step, index) => (
              <div key={step.title} className="step grid items-center gap-10 md:grid-cols-12 md:gap-8">
                <div
                  className={`relative mx-auto w-full max-w-[17rem] sm:max-w-xs md:col-span-5 md:max-w-none ${
                    index % 2 === 0 ? "md:col-start-2" : "md:order-2 md:col-start-7"
                  }`}
                >
                  <div
                    className="step-photo mx-auto w-full max-w-[17rem] sm:max-w-xs lg:max-w-sm"
                    data-rotate={step.rotate}
                    style={{ transform: `rotate(${step.rotate}deg)` }}
                  >
                    <Polaroid
                      src={step.src}
                      alt={step.alt}
                      caption={step.caption}
                      sizes="(min-width: 1024px) 384px, (min-width: 640px) 320px, 272px"
                      lift
                    />
                  </div>

                  {index === steps.length - 1 && (
                    <div className="absolute -bottom-8 -right-2 w-48 rotate-2 bg-[#FBF4E6] p-3 text-[#1B0E38] shadow-[0_20px_45px_-15px_rgba(0,0,0,0.7)] sm:-right-6 sm:w-56 sm:p-4 lg:-right-10 lg:w-60">
                      <p className="font-[family-name:var(--font-hand)] text-xl leading-none text-[#8F6BFF]">
                        last night&apos;s room
                      </p>
                      <ol className="mt-2 text-sm sm:text-base">
                        {leaderboard.map((player, i) => (
                          <li
                            key={player.name}
                            className="lb-row flex items-center justify-between border-b border-dashed border-[#1B0E38]/25 py-1.5 last:border-b-0"
                          >
                            <span className="font-bold">
                              {i + 1}. {player.name}
                            </span>
                            <span className="font-extrabold text-[#FF5A7E]">{player.score}/9</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>

                <div
                  className={`step-text md:col-span-5 ${
                    index % 2 === 0 ? "md:col-start-8" : "md:order-1 md:col-start-2"
                  }`}
                >
                  <p className="text-[5rem] font-extrabold leading-none tracking-tighter text-[#F3D9A0] sm:text-[7rem] lg:text-[8rem]">
                    {index + 1}
                  </p>
                  <h3 className="-mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{step.title}</h3>
                  <p className="mt-3 max-w-sm text-base leading-7 text-[#D9CFF0] sm:text-lg">{step.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing call to action over a photo */}
      <section className="relative isolate z-10 overflow-hidden bg-[#1B0E38] px-5 py-24 text-center sm:py-36 lg:py-44">
        <Image src="/images/cta-bg.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-b from-[#24124A] via-[#1B0E38]/75 to-[#1B0E38]/90"
        />

        {/* Planet and rising bubbles */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <svg
            className="planet absolute right-[6%] top-6 w-14 sm:top-12 sm:w-20 lg:w-28"
            viewBox="0 0 120 120"
          >
            <defs>
              <linearGradient id="planetGradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#FF5A7E" />
                <stop offset="1" stopColor="#8F6BFF" />
              </linearGradient>
            </defs>
            <g transform="rotate(-20 60 60)">
              <ellipse cx="60" cy="60" rx="58" ry="15" fill="none" stroke="#F3D9A0" strokeWidth="5" opacity="0.55" />
            </g>
            <circle cx="60" cy="60" r="32" fill="url(#planetGradient)" />
            <path d="M30 52 Q60 62 90 50" stroke="#FBF4E6" strokeOpacity="0.35" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M29 68 Q60 78 91 66" stroke="#FBF4E6" strokeOpacity="0.25" strokeWidth="4" fill="none" strokeLinecap="round" />
            <g transform="rotate(-20 60 60)">
              <path d="M2 60 A58 15 0 0 0 118 60" fill="none" stroke="#F3D9A0" strokeWidth="5" strokeLinecap="round" />
            </g>
          </svg>

          <div className="absolute inset-0 hidden motion-reduce:hidden sm:block">
            {bubbles.map((bubble, index) => (
              <span
                key={index}
                className="bubble absolute bottom-0 rounded-full border border-[#F3D9A0]/60 bg-[#F3D9A0]/10 opacity-0"
                style={{ left: bubble.left, width: bubble.size, height: bubble.size }}
              />
            ))}
          </div>
        </div>

        <div className="cta-content relative mx-auto max-w-3xl">
          <h2 className="text-[clamp(2.5rem,9vw,4.75rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">
            Who had the wildest year?
          </h2>
          <p className="mx-auto mt-5 max-w-md text-base text-[#D9CFF0] sm:text-lg">
            Start a room, send the code and find out tonight.
          </p>
          <div className="magnetic mt-8 inline-block">
            <Link
              href="/host"
              onClick={(e) =>
                burst({ x: e.clientX, y: e.clientY, count: 60, angle: 90, spread: 160, power: 320 })
              }
              className={`inline-flex items-center gap-2 rounded-full bg-[#FF5A7E] px-8 py-4 text-base font-bold text-[#1B0E38] transition-colors duration-300 hover:bg-[#F3D9A0] sm:px-10 sm:py-5 sm:text-lg ${focusRing}`}
            >
              Create a game
              <ArrowUpRight size={20} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-[#FBF4E6]/10 bg-[#1B0E38] px-5 py-8 sm:px-8 sm:py-10 lg:px-12">
        <div className="mx-auto flex w-full max-w-[82rem] flex-col items-center justify-between gap-5 sm:flex-row">
          <Link href="/" className={`text-xl font-extrabold tracking-tight ${focusRing}`}>
            champagneravebingo<span className="text-[#FF5A7E]">.</span>
          </Link>
          <p className="text-center text-sm text-[#B7AAD6]">
            Made for memories, laughter and a little friendly competition.
          </p>
          <Link
            href="/leaderboard"
            className={`flex items-center gap-2 text-sm font-bold transition-colors hover:text-[#F3D9A0] ${focusRing}`}
          >
            View leaderboard
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </footer>
    </main>
  );
}