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
  Midnight  #1B0E38   Plum  #24124A   Champagne  #F3D9A0
  Flamingo  #FF5A7E   Paper #FBF4E6   Violet     #8F6BFF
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
    src: "/images/step-host.jpg",
    alt: "Friends laughing together over a phone at a house party",
    caption: "the group chat",
    rotate: -3,
  },
  {
    title: "Relive your year",
    text: "Tap the moments that really happened to you. Be honest, your friends will know.",
    src: "/images/step-relive.jpg",
    alt: "Printed photos spread across a table",
    caption: "be honest",
    rotate: 3,
  },
  {
    title: "Climb the leaderboard",
    text: "Compare scores and find out who had the biggest year.",
    src: "/images/step-win.jpg",
    alt: "Friends cheering and celebrating a win",
    caption: "winner winner",
    rotate: -2,
  },
];

const leaderboard = [
  { name: "Amaka", score: 8 },
  { name: "Tobi", score: 6 },
  { name: "Dayo", score: 5 },
];

// Fixed positions so server and client render the same HTML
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

function partyPoppers() {
  const y = window.innerHeight;
  burst({ x: 0, y, count: 70, angle: 60, spread: 50, power: 700 });
  burst({ x: window.innerWidth, y, count: 70, angle: 120, spread: 50, power: 700 });
}

function scoreMessage(count: number) {
  if (count === 0) return "tap what happened to you";
  if (count < 4) return "nice start!";
  if (count < 9) return "you're doing great";
  return "full card. legend!";
}

function Polaroid({
  src,
  alt,
  caption,
  sizes,
  ratio = "aspect-[4/5]",
  priority = false,
}: {
  src: string;
  alt: string;
  caption: string;
  sizes: string;
  ratio?: string;
  priority?: boolean;
}) {
  return (
    <figure className="relative bg-[#FBF4E6] p-2 pb-9 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.7)] sm:p-3 sm:pb-12">
      <span
        aria-hidden="true"
        className="absolute -top-3 left-1/2 h-6 w-14 -translate-x-1/2 -rotate-3 bg-[#F3D9A0]/80"
      />
      <div className={`relative overflow-hidden bg-[#24124A] ${ratio}`}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
      <figcaption className="absolute inset-x-0 bottom-1.5 text-center font-[family-name:var(--font-hand)] text-lg text-[#1B0E38] sm:bottom-2.5 sm:text-2xl">
        {caption}
      </figcaption>
    </figure>
  );
}

export default function Home() {
  const pageRef = useRef<HTMLElement | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);

  useEffect(() => {
    const context = gsap.context(() => {
      if (prefersReducedMotion()) return;

      // ---- Page load: headline lines rise, polaroids get "thrown" on, card lands ----
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.fromTo(".hero-line", { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.12 });
      tl.fromTo(
        ".hero-copy",
        { y: 24, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.12 },
        "-=0.5"
      );
      tl.fromTo(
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
      );
      tl.fromTo(
        ".bingo-card",
        { y: 60, rotation: 4, autoAlpha: 0 },
        { y: 0, rotation: -1.5, autoAlpha: 1, duration: 0.9, ease: "back.out(1.2)" },
        "-=0.6"
      );
      tl.fromTo(
        ".bingo-cell",
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.3, stagger: 0.05 },
        "-=0.5"
      );

      // Polaroids breathe a little once they've landed
      gsap.to(".hero-polaroid", {
        y: "random(-8, 8)",
        duration: "random(2.5, 4)",
        delay: 2.6,
        repeat: -1,
        yoyo: true,
        repeatRefresh: true,
        ease: "sine.inOut",
      });

      // ---- Marquee ----
      gsap.to(".marquee-track", { xPercent: -50, duration: 32, ease: "none", repeat: -1 });

      // ---- Stars ----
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

      // ---- UFO: outer flies, inner wobbles (two elements, no tween conflict) ----
      gsap.fromTo(
        ".ufo-fly",
        { x: "-25vw" },
        { x: "125vw", duration: 16, repeat: -1, repeatDelay: 4, ease: "none" }
      );
      gsap.to(".ufo-wobble", { y: 22, rotation: 6, duration: 1.2, repeat: -1, yoyo: true, ease: "sine.inOut" });
      gsap.to(".ufo-beam", { opacity: 0.08, duration: 0.7, repeat: -1, yoyo: true, ease: "sine.inOut" });
      gsap.to(".ufo-light", { opacity: 0.15, duration: 0.35, repeat: -1, yoyo: true, stagger: { each: 0.18 } });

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

      // ---- Closing call to action ----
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
    }, pageRef);

    return () => context.revert();
  }, []);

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

    // Draw (or erase) the pen circle around the tile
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
      className="relative min-h-screen overflow-hidden bg-[#1B0E38] font-[family-name:var(--font-display)] text-[#FBF4E6]"
    >
      {/* Night sky */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[900px] motion-reduce:hidden"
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
      </div>

      {/* UFO */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-28 z-[1] motion-reduce:hidden sm:top-32"
      >
        <div className="ufo-fly">
          <div className="ufo-wobble">
            <svg viewBox="0 0 120 92" className="w-20 sm:w-28" xmlns="http://www.w3.org/2000/svg">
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
      <nav className="relative z-50 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-6 lg:px-12">
        <Link
          href="/"
          onClick={closeMenu}
          className={`text-xl font-extrabold tracking-tight sm:text-2xl ${focusRing}`}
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
            className="absolute left-5 right-5 top-full mt-2 rounded-2xl border border-[#FBF4E6]/10 bg-[#24124A] p-4 shadow-2xl md:hidden"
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
      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-16 px-5 pb-24 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-2 lg:px-12 lg:pb-32 lg:pt-20">
        <div>
          <h1 className="text-5xl font-extrabold leading-[0.92] tracking-[-0.04em] sm:text-7xl lg:text-[6.25rem]">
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

          <p className="hero-copy mt-7 max-w-md text-base leading-7 text-[#D9CFF0] sm:text-lg sm:leading-8">
            The year-in-review party game where memories become points. Gather your friends,
            tick off your moments and see who had the wildest year.
          </p>

          <div className="hero-copy mt-8 flex flex-col gap-3 sm:flex-row sm:gap-4">
            <Link
              href="/host"
              onClick={(e) =>
                burst({ x: e.clientX, y: e.clientY, count: 50, angle: 90, spread: 140, power: 280 })
              }
              className={`flex items-center justify-center gap-2 rounded-full bg-[#FF5A7E] px-8 py-4 font-bold text-[#1B0E38] transition-transform duration-300 hover:-translate-y-1 hover:bg-[#F3D9A0] ${focusRing}`}
            >
              Create a game
            </Link>
            <Link
              href="/join"
              className={`flex items-center justify-center gap-2 rounded-full border-2 border-[#FBF4E6]/25 px-8 py-4 font-bold transition-all duration-300 hover:-translate-y-1 hover:border-[#F3D9A0] ${focusRing}`}
            >
              Join your friends
              <ArrowRight size={18} />
            </Link>
          </div>

          <p className="hero-copy mt-5 text-sm text-[#B7AAD6]">
            No accounts. No complicated rules. Just good vibes.
          </p>
        </div>

        {/* Polaroids frame a playable bingo card */}
        <div className="relative mx-auto w-full max-w-md px-4 py-14 sm:px-0">
          <div
            data-rotate="-8"
            style={{ transform: "rotate(-8deg)" }}
            className="hero-polaroid absolute -left-2 -top-4 z-0 w-36 sm:-left-16 sm:-top-8 sm:w-52"
          >
            <Polaroid
              src="/images/hero-friends.jpg"
              alt="Friends laughing together at a night party"
              caption="us, december"
              sizes="(min-width: 640px) 208px, 144px"
              priority
            />
          </div>

          <div
            data-rotate="10"
            style={{ transform: "rotate(10deg)" }}
            className="hero-polaroid absolute -right-1 -top-10 z-0 w-28 sm:-right-12 sm:-top-14 sm:w-40"
          >
            <Polaroid
              src="/images/hero-toast.jpg"
              alt="Glasses of champagne clinking in a toast"
              caption="cheers!"
              ratio="aspect-square"
              sizes="(min-width: 640px) 160px, 112px"
              priority
            />
          </div>

          <div
            data-rotate="7"
            style={{ transform: "rotate(7deg)" }}
            className="hero-polaroid absolute -bottom-6 -right-2 z-0 w-36 sm:-bottom-10 sm:-right-14 sm:w-52"
          >
            <Polaroid
              src="/images/hero-dance.jpg"
              alt="Friends dancing under party lights"
              caption="no sleep"
              sizes="(min-width: 640px) 208px, 144px"
              priority
            />
          </div>

          <div className="bingo-card relative z-10 bg-[#FBF4E6] text-[#1B0E38] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
            <div className="flex items-end justify-between px-5 pb-3 pt-5 sm:px-6 sm:pt-6">
              <div>
                <h2 className="text-2xl font-extrabold leading-none tracking-tight sm:text-3xl">
                  Memory card
                </h2>
                <p className="mt-1 font-[family-name:var(--font-hand)] text-xl leading-none text-[#8F6BFF] sm:text-2xl">
                  the 2026 edition
                </p>
              </div>
            </div>

            <div className="mx-4 grid grid-cols-3 border border-[#1B0E38]/80 sm:mx-5">
              {moments.map((label) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={checked.includes(label)}
                  onClick={(e) => toggleTile(label, e)}
                  className={`bingo-cell relative flex aspect-square cursor-pointer items-center justify-center border-b border-r border-[#1B0E38]/20 p-2 text-center text-[11px] font-bold leading-tight transition-colors hover:bg-[#F3D9A0]/40 sm:text-sm [&:nth-child(3n)]:border-r-0 [&:nth-last-child(-n+3)]:border-b-0 ${focusRing}`}
                >
                  <span className="relative z-10">{label}</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 100 100"
                    className="pointer-events-none absolute inset-1"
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

            <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-[#1B0E38]/25 px-5 py-4 sm:px-6">
              <p className="font-[family-name:var(--font-hand)] text-xl text-[#1B0E38]/80 sm:text-2xl">
                {scoreMessage(checked.length)}
              </p>
              <p
                className={`score-number text-3xl font-extrabold tracking-tight ${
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
        className="relative z-10 overflow-hidden border-y border-[#FBF4E6]/10 bg-[#F3D9A0] py-4 text-[#1B0E38]"
      >
        <div className="marquee-track flex w-max items-center gap-8 whitespace-nowrap">
          {[...moments, ...moments, ...moments, ...moments].map((label, index) => (
            <span key={index} className="flex items-center gap-8 text-xl font-extrabold tracking-tight sm:text-2xl">
              {label}
              <Star size={16} fill="#FF5A7E" strokeWidth={0} />
            </span>
          ))}
        </div>
      </div>

      {/* How it works */}
      <section className="relative z-10 bg-[#24124A] px-5 py-20 sm:px-6 sm:py-28 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="max-w-xl text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
            Three steps. Endless memories.
          </h2>

          <div className="mt-16 space-y-24 sm:mt-24 sm:space-y-32">
            {steps.map((step, index) => (
              <div
                key={step.title}
                className="step grid items-center gap-10 md:grid-cols-12 md:gap-8"
              >
                <div
                  className={`relative mx-auto w-full max-w-xs md:col-span-5 md:max-w-none ${
                    index % 2 === 0 ? "md:col-start-2" : "md:col-start-7 md:order-2"
                  }`}
                >
                  <div
                    className="step-photo mx-auto w-full max-w-xs"
                    data-rotate={step.rotate}
                    style={{ transform: `rotate(${step.rotate}deg)` }}
                  >
                    <Polaroid
                      src={step.src}
                      alt={step.alt}
                      caption={step.caption}
                      sizes="(min-width: 768px) 320px, 80vw"
                    />
                  </div>

                  {index === steps.length - 1 && (
                    <div className="absolute -bottom-10 -right-1 w-52 rotate-2 bg-[#FBF4E6] p-4 text-[#1B0E38] shadow-[0_20px_45px_-15px_rgba(0,0,0,0.7)] sm:-right-8 sm:w-60">
                      <p className="font-[family-name:var(--font-hand)] text-xl leading-none text-[#8F6BFF]">
                        last night&apos;s room
                      </p>
                      <ol className="mt-2">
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
                    index % 2 === 0 ? "md:col-start-8" : "md:col-start-2 md:order-1"
                  }`}
                >
                  <p className="text-[6rem] font-extrabold leading-none tracking-tighter text-[#F3D9A0] sm:text-[8rem]">
                    {index + 1}
                  </p>
                  <h3 className="-mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                    {step.title}
                  </h3>
                  <p className="mt-3 max-w-sm text-base leading-7 text-[#D9CFF0] sm:text-lg">
                    {step.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing call to action over a photo */}
      <section className="relative isolate z-10 overflow-hidden px-5 py-28 text-center sm:py-40">
        <Image
          src="/images/cta-bg.jpg"
          alt=""
          fill
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-b from-[#24124A] via-[#1B0E38]/75 to-[#1B0E38]/90"
        />
        <div className="cta-content mx-auto max-w-3xl">
          <h2 className="text-5xl font-extrabold leading-[0.95] tracking-[-0.04em] sm:text-7xl">
            Who had the wildest year?
          </h2>
          <p className="mx-auto mt-5 max-w-md text-base text-[#D9CFF0] sm:text-lg">
            Start a room, send the code and find out tonight.
          </p>
          <Link
            href="/host"
            onClick={(e) =>
              burst({ x: e.clientX, y: e.clientY, count: 60, angle: 90, spread: 160, power: 320 })
            }
            className={`mt-8 inline-flex items-center gap-2 rounded-full bg-[#FF5A7E] px-10 py-5 text-lg font-bold text-[#1B0E38] transition-transform duration-300 hover:-translate-y-1 hover:bg-[#F3D9A0] ${focusRing}`}
          >
            Create a game
            <ArrowUpRight size={20} />
          </Link>
        </div>
      </section>

      <footer className="relative z-10 border-t border-[#FBF4E6]/10 bg-[#1B0E38] px-5 py-8 sm:px-6 sm:py-10 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">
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
