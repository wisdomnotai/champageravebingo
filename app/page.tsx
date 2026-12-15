
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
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
  Trophy,
  Wallet,
  Wine,
  X,
} from "lucide-react";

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

export default function Home() {
  const pageRef = useRef<HTMLElement | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const context = gsap.context(() => {
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (prefersReducedMotion) return;

      const timeline = gsap.timeline({
        defaults: {
          ease: "power3.out",
        },
      });

      timeline.fromTo(
        ".hero-content > *",
        { y: 40, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.8,
          stagger: 0.15,
        }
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
        ".feature-card",
        { y: 35, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.7,
          stagger: 0.2,
        },
        "-=0.2"
      );

      gsap.to(".floating-shape", {
        y: -18,
        duration: 2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: 0.35,
      });
    }, pageRef);

    return () => context.revert();
  }, []);

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <main
      ref={pageRef}
      className="min-h-screen overflow-hidden bg-[#FFF9F0] text-[#292333]"
    >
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
          <div className="floating-shape absolute left-0 top-4 h-16 w-16 rounded-full bg-[#FFD477] sm:left-4 sm:h-24 sm:w-24" />
          <div className="floating-shape absolute right-0 top-12 h-12 w-12 rounded-full bg-[#B9A9E8] sm:h-16 sm:w-16" />
          <div className="floating-shape absolute bottom-4 left-6 h-16 w-16 rounded-full bg-[#A8D9BC] sm:left-12 sm:h-20 sm:w-20" />

          <div className="hero-card relative z-10 w-full rounded-[2rem] border-[5px] border-white bg-white p-4 shadow-2xl shadow-[#6A5360]/10 sm:border-[6px] sm:p-7">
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
              {bingoItems.map(({ icon: Icon, label, color }) => (
                <div
                  key={label}
                  style={{ backgroundColor: color }}
                  className="bingo-tile flex aspect-square flex-col items-center justify-center rounded-xl p-1.5 text-center sm:rounded-2xl sm:p-3"
                >
                  <Icon
                    size={24}
                    strokeWidth={1.8}
                    className="text-[#49414D] sm:h-8 sm:w-8"
                  />
                  <span className="mt-1.5 text-[9px] font-bold leading-tight text-[#49414D] sm:mt-2 sm:text-xs">
                    {label}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#292333] p-3 text-white sm:mt-5 sm:p-4">
              <div>
                <p className="text-[10px] text-white/60 sm:text-xs">
                  Your current score
                </p>
                <p className="text-xs font-bold sm:text-sm">
                  You&apos;re doing great!
                </p>
              </div>
              <p className="text-2xl font-black text-[#FFD477] sm:text-3xl">
                06/25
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

      <section className="border-t border-[#EFE5D9] bg-white px-5 py-16 sm:px-6 sm:py-20 lg:px-12">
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

          <div className="grid gap-12 text-center md:grid-cols-3 md:gap-10">
            {features.map(
              ({ icon: Icon, title, description, color, iconColor }, index) => (
                <div
                  key={title}
                  className="feature-card flex flex-col items-center"
                >
                  <div
                    style={{ backgroundColor: color, color: iconColor }}
                    className="flex h-20 w-20 items-center justify-center rounded-3xl transition-transform duration-300 hover:-rotate-6 hover:scale-110"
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

      <footer className="bg-[#292333] px-5 py-8 text-white sm:px-6 sm:py-10 lg:px-12">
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
