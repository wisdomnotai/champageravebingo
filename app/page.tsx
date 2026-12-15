"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  ClipboardCheck,
  Gamepad2,
  Heart,
  Laptop,
  Menu,
  Mic2,
  PartyPopper,
  Pizza,
  Plane,
  Sparkles,
  Star,
  Trophy,
  Wallet,
  Wine,
  X,
} from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const bingoItems = [
  { icon: Plane, label: "Travelled abroad", color: "#FFE5B9" },
  { icon: Heart, label: "Found love", color: "#FBD9DE" },
  { icon: Laptop, label: "Learned to code", color: "#E5DDFB" },
  { icon: Mic2, label: "Went to a concert", color: "#DDF1E5" },
  { icon: Pizza, label: "Tried new food", color: "#FFE5B9" },
  { icon: Trophy, label: "Won something", color: "#FBD9DE" },
  { icon: PartyPopper, label: "Threw a party", color: "#E5DDFB" },
  { icon: Wallet, label: "Made big money", color: "#DDF1E5" },
  { icon: Camera, label: "Made memories", color: "#FFE5B9" },
];

const features = [
  {
    icon: Gamepad2,
    title: "Create a room",
    description: "Host a game and invite your favourite people.",
    color: "#FFE5B9",
    iconColor: "#A36A43",
  },
  {
    icon: ClipboardCheck,
    title: "Relive your year",
    description: "Pick the moments and experiences that happened to you.",
    color: "#E5DDFB",
    iconColor: "#6954A5",
  },
  {
    icon: Trophy,
    title: "Climb the leaderboard",
    description: "Compare scores and find out who had the biggest year.",
    color: "#FBD9DE",
    iconColor: "#B84F68",
  },
];

// Fixed positions (not random) so server and client render the same HTML.
const stars = [
  { top: "8%", left: "6%", size: 14 },
  { top: "14%", left: "28%", size: 10 },
  { top: "6%", left: "46%", size: 16 },
  { top: "18%", left: "63%", size: 10 },
  { top: "9%", left: "82%", size: 14 },
  { top: "30%", left: "92%", size: 10 },
  { top: "42%", left: "3%", size: 12 },
  { top: "55%", left: "48%", size: 10 },
  { top: "68%", left: "95%", size: 14 },
  { top: "80%", left: "8%", size: 12 },
  { top: "86%", left: "40%", size: 10 },
  { top: "74%", left: "70%", size: 12 },
];

const CONFETTI_COLORS = [
  "#F07875",
  "#FFD477",
  "#B9A9E8",
  "#A8D9BC",
  "#FBD9DE",
  "#FFFFFF",
];

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type BurstOptions = {
  x: number;
  y: number;
  count?: number;
  angle?: number; // 90 = straight up, 0 = right, 180 = left
  spread?: number;
  power?: number;
};

// Confetti lives outside React: we add plain DOM nodes, animate them with
// GSAP, and remove each one when its animation finishes.
function burst({
  x,
  y,
  count = 40,
  angle = 90,
  spread = 120,
  power = 300,
}: BurstOptions) {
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

    const direction =
      ((angle + gsap.utils.random(-spread / 2, spread / 2)) * Math.PI) / 180;
    const distance = gsap.utils.random(power * 0.4, power);
    const dx = Math.cos(direction) * distance;
    const dy = -Math.sin(direction) * distance;

    const tl = gsap.timeline({ onComplete: () => piece.remove() });

    // 1) shoot out and up
    tl.to(piece, {
      x: dx,
      y: dy,
      duration: gsap.utils.random(0.45, 0.75),
      ease: "power2.out",
    });
    // 2) drift sideways and fall with gravity while fading
    tl.to(piece, {
      x: dx + gsap.utils.random(-80, 80),
      y: dy + gsap.utils.random(260, 520),
      opacity: 0,
      duration: gsap.utils.random(1.1, 1.8),
      ease: "power1.in",
    });
    // 3) spin the whole time
    gsap.to(piece, {
      rotation: gsap.utils.random(-720, 720),
      duration: 2.4,
      ease: "none",
    });
  }
}

// Party poppers from both bottom corners of the screen
function partyPoppers() {
  const y = window.innerHeight;
  burst({ x: 0, y, count: 70, angle: 60, spread: 50, power: 700 });
  burst({ x: window.innerWidth, y, count: 70, angle: 120, spread: 50, power: 700 });
}

function scoreMessage(count: number) {
  if (count === 0) return "Tap a tile to start!";
  if (count < 4) return "Nice start!";
  if (count < 9) return "You're doing great!";
  return "Full card. Legend!";
}

export default function Home() {
  const pageRef = useRef<HTMLElement | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);

  useEffect(() => {
    const context = gsap.context(() => {
      if (prefersReducedMotion()) return;

      // ---------- 1. Page-load sequence ----------
      const timeline = gsap.timeline({
        defaults: { ease: "power3.out" },
      });

      timeline.fromTo(
        ".hero-content > *",
        { y: 40, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.15 }
      );

      timeline.fromTo(
        ".hero-card",
        { y: 60, rotation: -5, autoAlpha: 0 },
        {
          y: 0,
          rotation: 2,
          autoAlpha: 1,
          duration: 1,
          ease: "back.out(1.2)",
        },
        "-=0.5"
      );

      timeline.fromTo(
        ".bingo-tile",
        { scale: 0.6, autoAlpha: 0 },
        {
          scale: 1,
          autoAlpha: 1,
          duration: 0.5,
          stagger: 0.08,
          ease: "back.out(1.7)",
        },
        "-=0.55"
      );

      timeline.fromTo(
        ".alien-spin",
        { scale: 0, rotation: -90, autoAlpha: 0 },
        {
          scale: 1,
          rotation: 0,
          autoAlpha: 1,
          duration: 0.7,
          ease: "back.out(2.5)",
        },
        "-=0.2"
      );

      // ---------- 2. Feature cards pop in when scrolled to ----------
      gsap.fromTo(
        ".feature-card",
        { y: 50, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.7,
          stagger: 0.2,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".features-grid",
            start: "top 85%",
            once: true,
          },
        }
      );

      gsap.fromTo(
        ".feature-icon",
        { scale: 0, rotation: -45 },
        {
          scale: 1,
          rotation: 0,
          duration: 0.9,
          stagger: 0.2,
          ease: "elastic.out(1, 0.5)",
          scrollTrigger: {
            trigger: ".features-grid",
            start: "top 85%",
            once: true,
          },
        }
      );

      // ---------- 3. Shapes that each drift their own way ----------
      // "random()" is evaluated per element, and repeatRefresh re-rolls
      // the values every cycle, so no two shapes ever move alike.
      gsap.to(".floating-shape", {
        x: "random(-30, 30)",
        y: "random(-40, 40)",
        rotation: "random(-35, 35)",
        scale: "random(0.9, 1.15)",
        duration: "random(2, 4)",
        repeat: -1,
        yoyo: true,
        repeatRefresh: true,
        ease: "sine.inOut",
      });

      // ---------- 4. Twinkling stars ----------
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

      // ---------- 5. The UFO ----------
      // Outer element flies across, inner element wobbles.
      // Two elements, so the two tweens never fight over the same property.
      gsap.fromTo(
        ".ufo-fly",
        { x: "-25vw" },
        {
          x: "125vw",
          duration: 14,
          repeat: -1,
          repeatDelay: 3,
          ease: "none",
        }
      );

      gsap.to(".ufo-wobble", {
        y: 22,
        rotation: 6,
        duration: 1.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      gsap.to(".ufo-beam", {
        opacity: 0.08,
        duration: 0.7,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      gsap.to(".ufo-light", {
        opacity: 0.15,
        duration: 0.35,
        repeat: -1,
        yoyo: true,
        stagger: { each: 0.18 },
      });

      // ---------- 6. The alien bobbing on the card ----------
      gsap.to(".alien-bob", {
        y: -10,
        rotation: 12,
        duration: 0.7,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // ---------- 7. Hero card tilts toward the pointer ----------
      const card = document.querySelector<HTMLElement>(".hero-card");
      const isTouch = window.matchMedia("(hover: none)").matches;

      if (card && !isTouch) {
        const rotateX = gsap.quickTo(card, "rotationX", {
          duration: 0.5,
          ease: "power3.out",
        });
        const rotateY = gsap.quickTo(card, "rotationY", {
          duration: 0.5,
          ease: "power3.out",
        });

        gsap.set(card, { transformPerspective: 900 });

        const onMove = (e: MouseEvent) => {
          const rect = card.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width - 0.5;
          const py = (e.clientY - rect.top) / rect.height - 0.5;
          rotateY(px * 10);
          rotateX(py * -10);
        };
        const onLeave = () => {
          rotateX(0);
          rotateY(0);
        };

        card.addEventListener("mousemove", onMove);
        card.addEventListener("mouseleave", onLeave);

        return () => {
          card.removeEventListener("mousemove", onMove);
          card.removeEventListener("mouseleave", onLeave);
        };
      }
    }, pageRef);

    return () => context.revert();
  }, []);

  const closeMenu = () => setIsMenuOpen(false);

  const toggleTile = (
    label: string,
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    const tile = event.currentTarget;
    const isChecked = checked.includes(label);
    const next = isChecked
      ? checked.filter((item) => item !== label)
      : [...checked, label];

    setChecked(next);

    if (prefersReducedMotion()) return;

    // pop the tile
    gsap.fromTo(
      tile,
      { scale: 0.8 },
      { scale: 1, duration: 0.7, ease: "elastic.out(1, 0.4)" }
    );

    // bump the score number
    gsap.fromTo(
      ".score-number",
      { scale: 1.5 },
      { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.4)" }
    );

    if (!isChecked) {
      const rect = tile.getBoundingClientRect();
      burst({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        count: 16,
        angle: 90,
        spread: 160,
        power: 140,
      });
    }

    if (next.length === bingoItems.length) {
      partyPoppers();
    }
  };

  const spinAlien = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion()) return;
    const rect = event.currentTarget.getBoundingClientRect();

    gsap.fromTo(
      event.currentTarget,
      { rotation: 0, scale: 1 },
      { rotation: 720, scale: 1.3, duration: 0.8, ease: "power2.out" }
    );
    gsap.to(event.currentTarget, {
      scale: 1,
      duration: 0.4,
      delay: 0.8,
      ease: "back.out(2)",
    });

    burst({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      count: 30,
      angle: 90,
      spread: 360,
      power: 220,
    });
  };

  const isComplete = checked.length === bingoItems.length;

  return (
    <main
      ref={pageRef}
      className="relative min-h-screen overflow-hidden bg-[#FFF9F0] text-[#292333]"
    >
      {/* Twinkling background stars */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[900px] motion-reduce:hidden"
      >
        {stars.map((star, index) => (
          <Star
            key={index}
            size={star.size}
            fill="#FFD477"
            strokeWidth={0}
            className="twinkle absolute"
            style={{ top: star.top, left: star.left }}
          />
        ))}
      </div>

      {/* The UFO */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-28 z-[1] motion-reduce:hidden sm:top-32"
      >
        <div className="ufo-fly">
          <div className="ufo-wobble">
            <svg
              viewBox="0 0 120 92"
              className="w-20 sm:w-28"
              xmlns="http://www.w3.org/2000/svg"
            >
              <polygon
                className="ufo-beam"
                points="46,50 74,50 104,90 16,90"
                fill="#FFD477"
                opacity="0.35"
              />
              <ellipse cx="60" cy="28" rx="21" ry="19" fill="#DDF1E5" />
              <circle cx="60" cy="27" r="9" fill="#83B99A" />
              <circle cx="56.5" cy="25.5" r="2" fill="#292333" />
              <circle cx="63.5" cy="25.5" r="2" fill="#292333" />
              <ellipse cx="60" cy="42" rx="50" ry="13" fill="#292333" />
              <circle className="ufo-light" cx="26" cy="43" r="3.5" fill="#F07875" />
              <circle className="ufo-light" cx="44" cy="47" r="3.5" fill="#FFD477" />
              <circle className="ufo-light" cx="60" cy="48" r="3.5" fill="#A8D9BC" />
              <circle className="ufo-light" cx="76" cy="47" r="3.5" fill="#B9A9E8" />
              <circle className="ufo-light" cx="94" cy="43" r="3.5" fill="#F07875" />
            </svg>
          </div>
        </div>
      </div>

      <nav className="relative z-50 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-6 lg:px-12">
        <Link
          href="/"
          onClick={closeMenu}
          className="text-xl font-black tracking-tight sm:text-2xl"
        >
          champagne
          <span className="text-[#F07875]">rave</span>
          <span className="text-[#8B79C9]">bingo.</span>
        </Link>

        <div className="hidden items-center gap-8 text-sm font-semibold md:flex">
          <Link
            href="/leaderboard"
            className="transition-colors hover:text-[#F07875]"
          >
            Leaderboard
          </Link>

          <Link
            href="/join"
            className="transition-colors hover:text-[#F07875]"
          >
            Join a game
          </Link>
        </div>

        <div className="hidden md:block">
          <Link
            href="/host"
            className="flex items-center gap-2 rounded-full bg-[#292333] px-6 py-3 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-[#F07875]"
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
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#292333]/10 bg-white transition-colors hover:bg-[#FBD9DE] md:hidden"
        >
          {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        {isMenuOpen && (
          <div
            id="mobile-navigation"
            className="absolute left-5 right-5 top-full mt-2 rounded-3xl border border-[#EFE5D9] bg-white p-4 shadow-xl shadow-[#292333]/10 md:hidden"
          >
            <div className="flex flex-col gap-1">
              <Link
                href="/leaderboard"
                onClick={closeMenu}
                className="rounded-2xl px-4 py-4 text-sm font-bold transition-colors hover:bg-[#FFF3E8]"
              >
                Leaderboard
              </Link>

              <Link
                href="/join"
                onClick={closeMenu}
                className="rounded-2xl px-4 py-4 text-sm font-bold transition-colors hover:bg-[#FFF3E8]"
              >
                Join a game
              </Link>

              <Link
                href="/host"
                onClick={closeMenu}
                className="mt-2 flex items-center justify-center gap-2 rounded-full bg-[#F07875] px-5 py-4 text-sm font-bold text-white transition-colors hover:bg-[#E76569]"
              >
                Host a game
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        )}
      </nav>

      <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-12 sm:px-6 sm:pb-24 sm:pt-16 lg:grid-cols-2 lg:px-12 lg:pb-32 lg:pt-24">
        <div className="hero-content relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#F4D9B9] bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-[#A36A43] sm:mb-8 sm:text-xs">
            <Sparkles size={14} className="text-[#F07875]" />
            Good times. Great memories.
          </div>

          <h1 className="max-w-2xl text-5xl font-black leading-[0.98] tracking-[-0.06em] sm:text-7xl lg:text-8xl">
            Your year.
            <br />
            Your people.
            <br />
            <span className="relative inline-block text-[#F07875]">
              Your bingo!
              <span className="absolute -bottom-2 left-0 h-2 w-full -rotate-2 rounded-full bg-[#FFD477]" />
            </span>
          </h1>

          <p className="mt-7 max-w-lg text-base leading-7 text-[#77717D] sm:mt-8 sm:text-lg sm:leading-8">
            The year-in-review party game where memories become points.
            Gather your friends, tick off your moments and see who had the
            wildest year.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:gap-4">
            <Link
              href="/host"
              onClick={(e) =>
                burst({
                  x: e.clientX,
                  y: e.clientY,
                  count: 50,
                  angle: 90,
                  spread: 140,
                  power: 280,
                })
              }
              className="flex items-center justify-center gap-2 rounded-full bg-[#F07875] px-8 py-4 font-bold text-white shadow-lg shadow-[#F07875]/20 transition-all duration-300 hover:-translate-y-1 hover:bg-[#E76569]"
            >
              Create a game
              <Sparkles size={18} />
            </Link>

            <Link
              href="/join"
              className="flex items-center justify-center gap-2 rounded-full border-2 border-[#292333]/10 bg-white px-8 py-4 font-bold transition-all duration-300 hover:-translate-y-1 hover:border-[#292333]/30"
            >
              Join your friends
              <ArrowRight size={18} />
            </Link>
          </div>

          <div className="mt-6 flex items-center gap-2 text-xs font-medium text-[#A29BA5] sm:text-sm">
            <Check size={16} className="shrink-0 text-[#83B99A]" />
            No accounts. No complicated rules. Just good vibes.
          </div>
        </div>

        <div className="relative mx-auto flex w-full max-w-lg items-center justify-center px-2 py-10 sm:px-4">
          {/* Floating party shapes */}
          <div className="floating-shape absolute left-0 top-4 h-16 w-16 rounded-full bg-[#FFD477] sm:left-4 sm:h-24 sm:w-24" />
          <div className="floating-shape absolute right-0 top-12 h-12 w-12 rounded-full bg-[#B9A9E8] sm:h-16 sm:w-16" />
          <div className="floating-shape absolute bottom-4 left-6 h-16 w-16 rounded-full bg-[#A8D9BC] sm:left-12 sm:h-20 sm:w-20" />

          <Star
            aria-hidden="true"
            size={44}
            fill="#F07875"
            strokeWidth={0}
            className="floating-shape absolute bottom-10 right-4 sm:right-10"
          />

          <div
            aria-hidden="true"
            className="floating-shape absolute left-0 top-1/2 h-12 w-12 bg-[#8B79C9] sm:h-14 sm:w-14"
            style={{ clipPath: "polygon(50% 0, 100% 100%, 0 100%)" }}
          />

          <svg
            aria-hidden="true"
            viewBox="0 0 80 24"
            className="floating-shape absolute -top-2 right-10 w-20"
            fill="none"
          >
            <path
              d="M3 12 Q13 0 23 12 T43 12 T63 12 T77 12"
              stroke="#F07875"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </svg>

          <div className="hero-card relative z-10 w-full rounded-[2rem] border-[5px] border-white bg-white p-4 shadow-2xl shadow-[#6A5360]/10 sm:border-[6px] sm:p-7">
            {/* The alien: click it! */}
            <button
              type="button"
              onClick={spinAlien}
              aria-label="Say hi to the alien"
              className="alien-spin absolute -top-7 right-6 z-30 cursor-pointer select-none text-4xl sm:-top-9 sm:text-5xl"
            >
              <span className="alien-bob block" aria-hidden="true">
                👽
              </span>
            </button>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#A29BA5] sm:text-xs">
                  The 2026 edition
                </p>
                <h2 className="mt-1 text-xl font-black sm:text-2xl">
                  Memory card
                </h2>
              </div>

              <span className="rounded-full bg-[#FFF0D3] p-3 text-[#A36A43]">
                <Wine size={22} strokeWidth={1.8} />
              </span>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 sm:mt-6 sm:gap-3">
              {bingoItems.map(({ icon: Icon, label, color }) => {
                const isChecked = checked.includes(label);

                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={isChecked}
                    onClick={(e) => toggleTile(label, e)}
                    style={{ backgroundColor: color }}
                    className={`bingo-tile relative flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl p-1.5 text-center transition-shadow hover:brightness-95 sm:rounded-2xl sm:p-3 ${
                      isChecked
                        ? "ring-[3px] ring-[#292333]"
                        : "ring-0 ring-transparent"
                    }`}
                  >
                    {isChecked && (
                      <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#292333] text-white sm:h-6 sm:w-6">
                        <Check size={14} strokeWidth={3} />
                      </span>
                    )}
                    <Icon
                      size={24}
                      strokeWidth={1.8}
                      className="text-[#49414D] sm:h-8 sm:w-8"
                    />
                    <span className="mt-1.5 text-[9px] font-bold leading-tight text-[#49414D] sm:mt-2 sm:text-xs">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#292333] p-3 text-white sm:mt-5 sm:p-4">
              <div>
                <p className="text-[10px] text-white/60 sm:text-xs">
                  Your current score
                </p>
                <p className="text-xs font-bold sm:text-sm">
                  {scoreMessage(checked.length)}
                </p>
              </div>
              <p
                className={`score-number text-2xl font-black sm:text-3xl ${
                  isComplete ? "text-[#A8D9BC]" : "text-[#FFD477]"
                }`}
              >
                {String(checked.length).padStart(2, "0")}/
                {String(bingoItems.length).padStart(2, "0")}
              </p>
            </div>
          </div>

          <div className="absolute -right-1 top-1/2 z-20 -rotate-12 rounded-xl bg-[#A8D9BC] px-3 py-2 text-xs font-black shadow-lg sm:-right-8 sm:rounded-2xl sm:px-5 sm:py-3 sm:text-sm">
            LET&apos;S PLAY!
          </div>

          <div className="absolute -bottom-2 left-0 z-20 rotate-6 rounded-full bg-[#FBD9DE] px-3 py-2 text-xs font-black shadow-lg sm:px-5 sm:py-3 sm:text-sm">
            <span className="flex items-center gap-2">
              <Sparkles size={14} />
              Good vibes only
            </span>
          </div>
        </div>
      </section>

      <section className="relative z-10 border-t border-[#EFE5D9] bg-white px-5 py-16 sm:px-6 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-12 max-w-xl text-center sm:mb-14">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F07875]">
              How it works
            </p>
            <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
              Three steps. Endless memories.
            </h2>
            <p className="mt-4 text-sm text-[#77717D] sm:text-base">
              Get your people together and find out who really made the most
              of the year.
            </p>
          </div>

          <div className="features-grid grid gap-12 text-center md:grid-cols-3 md:gap-10">
            {features.map(
              ({ icon: Icon, title, description, color, iconColor }, index) => (
                <div
                  key={title}
                  className="feature-card flex flex-col items-center"
                >
                  <div
                    style={{ backgroundColor: color, color: iconColor }}
                    className="feature-icon flex h-20 w-20 items-center justify-center rounded-3xl"
                  >
                    <Icon size={34} strokeWidth={1.7} />
                  </div>

                  <p className="mt-5 text-xs font-black uppercase tracking-widest text-[#A29BA5]">
                    Step 0{index + 1}
                  </p>

                  <h3 className="mt-2 text-xl font-black">{title}</h3>

                  <p className="mt-2 max-w-xs text-sm leading-6 text-[#77717D]">
                    {description}
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      </section>

      <footer className="relative z-10 bg-[#292333] px-5 py-8 text-white sm:px-6 sm:py-10 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">
          <Link href="/" className="text-xl font-black tracking-tight">
            champagne<span className="text-[#F07875]">rave</span>
            <span className="text-[#B9A9E8]">bingo.</span>
          </Link>

          <p className="text-center text-xs text-white/50 sm:text-sm">
            Made for memories, laughter and a little friendly competition.
          </p>

          <Link
            href="/leaderboard"
            className="flex items-center gap-2 text-sm font-bold transition-colors hover:text-[#FFD477]"
          >
            View leaderboard
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </footer>
    </main>
  );
}