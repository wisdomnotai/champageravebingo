
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleHelp,
  ClipboardList,
  Copy,
  Crown,
  LoaderCircle,
  PartyPopper,
  Sparkles,
  Star,
  WandSparkles,
} from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const starterQuestions = [
  "Went on a spontaneous trip",
  "Made a new best friend",
  "Had a secret crush",
  "Attended a wedding",
  "Got a new job",
  "Stayed up until sunrise",
  "Travelled to a new country",
  "Had an unforgettable night out",
  "Started a new hobby",
  "Met a celebrity",
  "Went viral online",
  "Had a major glow-up",
  "Moved to a new place",
  "Got a tattoo or piercing",
  "Went on a blind date",
  "Made a big purchase",
  "Learned something unexpected",
  "Had a crazy adventure",
  "Reconnected with an old friend",
  "Went to a concert",
  "Started a new relationship",
  "Had an embarrassing moment",
  "Won something",
  "Tried something completely new",
  "Made a memory worth keeping",
];

const boardSizes = [
  { size: 3, total: 9, label: "Quick & easy", description: "A short and lively round." },
  { size: 4, total: 16, label: "The sweet spot", description: "A little more to discover." },
  { size: 5, total: 25, label: "Full experience", description: "The ultimate bingo challenge." },
];

const hostStars = [
  { top: "6%", left: "7%", size: 14 },
  { top: "13%", left: "29%", size: 10 },
  { top: "7%", left: "53%", size: 16 },
  { top: "18%", left: "75%", size: 10 },
  { top: "9%", left: "91%", size: 13 },
  { top: "42%", left: "4%", size: 12 },
  { top: "65%", left: "96%", size: 11 },
];

const hostMarquee = [
  "Your year",
  "Your people",
  "Your bingo",
  "Make a memory",
];

function hostConfettiBurst(x: number, y: number) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const colors = ["#F3D9A0", "#FF5A7E", "#8F6BFF", "#FBF4E6", "#FFC857"];

  for (let index = 0; index < 42; index++) {
    const piece = document.createElement("span");
    const size = gsap.utils.random(6, 12);
    const angle = gsap.utils.random(25, 155) * (Math.PI / 180);
    const distance = gsap.utils.random(100, 300);
    const dx = Math.cos(angle) * distance;
    const dy = -Math.sin(angle) * distance;

    Object.assign(piece.style, {
      position: "fixed",
      left: `${x}px`,
      top: `${y}px`,
      width: `${size}px`,
      height: `${size * 1.6}px`,
      borderRadius: "2px",
      backgroundColor: gsap.utils.random(colors),
      pointerEvents: "none",
      zIndex: "9999",
    });
    document.body.appendChild(piece);

    gsap
      .timeline({ onComplete: () => piece.remove() })
      .to(piece, { x: dx, y: dy, duration: 0.65, ease: "power2.out" })
      .to(
        piece,
        {
          x: dx + gsap.utils.random(-50, 50),
          y: dy + gsap.utils.random(140, 280),
          opacity: 0,
          duration: 1.1,
          ease: "power1.in",
        },
        "-=0.05"
      );
    gsap.to(piece, { rotation: gsap.utils.random(-540, 540), duration: 1.7, ease: "none" });
  }
}

type Step = "details" | "questions" | "review" | "created";

type CreatedGame = {
  id: string;
  title: string;
  roomCode: string;
  boardSize: number;
  status: string;
  expiresAt: string;
};

export default function HostPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("details");
  const [gameTitle, setGameTitle] = useState("");
  const [boardSize, setBoardSize] = useState(5);
  const [questions, setQuestions] = useState<string[]>(Array(25).fill(""));
  const [showStarterQuestions, setShowStarterQuestions] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [creationError, setCreationError] = useState("");
  const [createdGame, setCreatedGame] = useState<CreatedGame | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const pageRef = useRef<HTMLDivElement>(null);
  const previousBoardSize = useRef(boardSize);

  const totalSquares = boardSize * boardSize;
  const activeQuestions = questions.slice(0, totalSquares);

  const completedQuestions = activeQuestions.filter(
    (question) => question.trim().length > 0
  ).length;

  const progress = (completedQuestions / totalSquares) * 100;

  const inviteLink =
    typeof window !== "undefined" && createdGame
      ? `${window.location.origin}/join/${createdGame.roomCode}`
      : "";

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

        gsap.to(".host-twinkle", {
          scale: "random(0.55, 1.45)",
          opacity: "random(0.2, 1)",
          rotation: "random(-35, 35)",
          duration: "random(0.8, 1.8)",
          repeat: -1,
          yoyo: true,
          repeatRefresh: true,
          ease: "sine.inOut",
          stagger: { each: 0.12 },
        });

        gsap.utils.toArray<HTMLElement>(".host-shoot").forEach((el, index) => {
          gsap
            .timeline({ repeat: -1, repeatDelay: 8 + index * 4, delay: 2 + index * 3 })
            .set(el, { opacity: 0, x: 0 })
            .to(el, { x: 420, duration: 1, ease: "power1.in" }, 0)
            .to(el, { opacity: 1, duration: 0.2 }, 0)
            .to(el, { opacity: 0, duration: 0.3 }, 0.7);
        });

        gsap.fromTo(
          ".host-ufo-fly",
          { x: "-25vw" },
          { x: "125vw", duration: 16, repeat: -1, repeatDelay: 4, ease: "none" }
        );
        gsap.to(".host-ufo-wobble", {
          y: 18,
          rotation: 6,
          duration: 1.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
        gsap.to(".host-ufo-beam", {
          opacity: 0.08,
          duration: 0.7,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
        gsap.to(".host-ufo-light", {
          opacity: 0.15,
          duration: 0.35,
          repeat: -1,
          yoyo: true,
          stagger: { each: 0.18 },
        });
        gsap.to(".host-marquee-track", {
          xPercent: -50,
          duration: 36,
          ease: "none",
          repeat: -1,
        });
        gsap.to(".host-orb", {
          x: "random(-18, 18)",
          y: "random(-16, 16)",
          duration: "random(5, 9)",
          repeat: -1,
          yoyo: true,
          repeatRefresh: true,
          ease: "sine.inOut",
          stagger: { each: 0.6 },
        });

        if (desktop) {
          gsap.utils.toArray<HTMLElement>(".host-magnetic").forEach((el) => {
            const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3" });
            const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3" });
            const onMove = (event: PointerEvent) => {
              const rect = el.getBoundingClientRect();
              xTo((event.clientX - (rect.left + rect.width / 2)) * 0.25);
              yTo((event.clientY - (rect.top + rect.height / 2)) * 0.25);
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

        const page = pageRef.current;
        const onPress = (event: PointerEvent) => {
          const target = (event.target as HTMLElement).closest<HTMLElement>(
            "button, a"
          );
          if (!target || target.hasAttribute("disabled")) return;

          target.classList.add("host-pressed");
          gsap.to(target, {
            scale: 0.96,
            duration: 0.12,
            ease: "power2.out",
            overwrite: "auto",
          });
        };
        const releasePress = () => {
          if (!page) return;
          page.querySelectorAll<HTMLElement>(".host-pressed").forEach((target) => {
            target.classList.remove("host-pressed");
            gsap.to(target, {
              scale: 1,
              duration: 0.5,
              ease: "elastic.out(1, 0.45)",
              overwrite: "auto",
            });
          });
        };

        page?.addEventListener("pointerdown", onPress);
        window.addEventListener("pointerup", releasePress);
        window.addEventListener("pointercancel", releasePress);
        cleanups.push(() => {
          page?.removeEventListener("pointerdown", onPress);
          window.removeEventListener("pointerup", releasePress);
          window.removeEventListener("pointercancel", releasePress);
        });

        return () => cleanups.forEach((cleanup) => cleanup());
      },
      pageRef.current ?? undefined
    );

    return () => mm.revert();
  }, []);

  useEffect(() => {
    if (!pageRef.current) return;
    const panel = pageRef.current.querySelector(".host-panel");
    if (!panel) return;

    const mm = gsap.matchMedia();
    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
        timeline.fromTo(
          panel,
          { y: 38, rotation: -1.5, autoAlpha: 0 },
          { y: 0, rotation: 0, autoAlpha: 1, duration: 0.8, ease: "back.out(1.2)" }
        );

        if (step === "details") {
          const cells = panel.querySelectorAll(".host-cell");
          timeline.fromTo(
            cells,
            { y: 14, scale: 0.84, autoAlpha: 0 },
            {
              y: 0,
              scale: 1,
              autoAlpha: 1,
              duration: 0.4,
              stagger: 0.045,
              ease: "back.out(1.5)",
            },
            "-=0.35"
          );
          timeline.fromTo(
            ".host-bingo-card",
            { y: 55, rotation: 5, autoAlpha: 0 },
            { y: 0, rotation: -1.5, autoAlpha: 1, duration: 0.85, ease: "back.out(1.25)" },
            "-=0.65"
          );
        } else if (step === "questions" || step === "review") {
          const cards = panel.querySelectorAll(
            step === "questions" ? ".host-question-card" : ".host-review-item"
          );
          cards.forEach((card, index) => {
            gsap.fromTo(
              card,
              { x: 24, y: 10, autoAlpha: 0 },
              {
                x: 0,
                y: 0,
                autoAlpha: 1,
                duration: 0.65,
                delay: (index % 3) * 0.06,
                ease: "power3.out",
                scrollTrigger: {
                  trigger: card,
                  start: "top 92%",
                  once: true,
                },
              }
            );
          });
        } else if (step === "created") {
          timeline.fromTo(
            ".host-success-icon",
            { scale: 0.35, rotation: -24, autoAlpha: 0 },
            { scale: 1, rotation: 0, autoAlpha: 1, duration: 0.85, ease: "back.out(1.8)" },
            "-=0.25"
          );
        }

        ScrollTrigger.refresh();
      },
      pageRef.current
    );

    return () => mm.revert();
  }, [step]);

  useEffect(() => {
    if (!showStarterQuestions || !pageRef.current) return;
    const popover = pageRef.current.querySelector(".host-starter-popover");
    if (!popover) return;

    const mm = gsap.matchMedia();
    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () =>
        gsap.fromTo(
          popover,
          { y: -8, scale: 0.96, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.3, ease: "back.out(1.5)" }
        ),
      pageRef.current
    );

    return () => mm.revert();
  }, [showStarterQuestions]);

  useEffect(() => {
    const boardSizeChanged = previousBoardSize.current !== boardSize;
    previousBoardSize.current = boardSize;

    if (!boardSizeChanged || step !== "details") return;

    const cells = pageRef.current?.querySelectorAll(".host-cell");
    if (!cells?.length) return;

    const mm = gsap.matchMedia();
    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () =>
        gsap.fromTo(
          cells,
          { autoAlpha: 0.55, scale: 0.82, rotation: -4 },
          {
            autoAlpha: 1,
            scale: 1,
            rotation: 0,
            duration: 0.42,
            stagger: 0.035,
            ease: "back.out(1.5)",
            overwrite: "auto",
          }
        ),
      pageRef.current ?? undefined
    );

    return () => mm.revert();
  }, [boardSize, step]);

  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    if (document.readyState === "complete") {
      refresh();
    } else {
      window.addEventListener("load", refresh, { once: true });
    }
    return () => window.removeEventListener("load", refresh);
  }, []);

  const changeBoardSize = (size: number) => {
    setBoardSize(size);
  };

  const updateQuestion = (index: number, value: string) => {
    const wasComplete = Boolean(questions[index]?.trim());
    const isComplete = Boolean(value.trim());
    setQuestions((current) =>
      current.map((question, questionIndex) =>
        questionIndex === index ? value : question
      )
    );

    if (wasComplete || !isComplete) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    window.requestAnimationFrame(() => {
      const card = pageRef.current?.querySelector(
        `[data-question-index="${index}"]`
      );
      const check = card?.querySelector(".host-question-check");
      if (!card) return;

      gsap.fromTo(
        card,
        { scale: 1.035 },
        { scale: 1, duration: 0.55, ease: "elastic.out(1, 0.4)" }
      );
      gsap.fromTo(
        ".host-question-count",
        { scale: 1.35 },
        { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.4)" }
      );
      if (check) {
        gsap.fromTo(
          check,
          { scale: 0, rotation: -35, autoAlpha: 0 },
          { scale: 1, rotation: 0, autoAlpha: 1, duration: 0.45, ease: "back.out(1.7)" }
        );
      }
    });
  };

  const fillStarterQuestions = () => {
    setQuestions(starterQuestions);
    setShowStarterQuestions(false);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    window.requestAnimationFrame(() => {
      const cards = pageRef.current?.querySelectorAll(".host-question-card");
      if (!cards?.length) return;

      gsap.fromTo(
        cards,
        { y: 12, scale: 0.94 },
        {
          y: 0,
          scale: 1,
          duration: 0.45,
          stagger: 0.035,
          ease: "back.out(1.5)",
          overwrite: "auto",
        }
      );
      gsap.fromTo(
        ".host-question-count",
        { scale: 1.4 },
        { scale: 1, duration: 0.65, ease: "elastic.out(1, 0.4)" }
      );
    });
  };

  const continueToQuestions = () => {
    if (!gameTitle.trim()) return;
    setStep("questions");
  };

  const continueToReview = () => {
    if (completedQuestions !== totalSquares) return;
    setStep("review");
  };

  const copyQuestions = async () => {
    const text = activeQuestions
      .map((question, index) => `${index + 1}. ${question}`)
      .join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const createGame = async () => {
    if (isCreating) return;

    setIsCreating(true);
    setCreationError("");

    try {
      const response = await fetch("/api/games", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: gameTitle.trim(),
          boardSize,
          questions: activeQuestions,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to create your game.");
      }

      hostConfettiBurst(window.innerWidth / 2, window.innerHeight * 0.3);
      setCreatedGame(result.game);
      setStep("created");
      router.push(`/host/${result.game.roomCode}`);
    } catch (error) {
      setCreationError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsCreating(false);
    }
  };

  const copyInviteLink = async () => {
    if (!inviteLink) return;

    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      setCopiedInvite(false);
    }
  };

  return (
    <main
      ref={pageRef}
      className="host-page relative min-h-screen overflow-x-clip bg-[#1B0E38] font-[family-name:var(--font-display)] text-[#FBF4E6]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[760px] overflow-hidden motion-reduce:hidden"
      >
        {hostStars.map((star, index) => (
          <Star
            key={index}
            size={star.size}
            fill="#F3D9A0"
            strokeWidth={0}
            className="host-twinkle absolute"
            style={{ top: star.top, left: star.left }}
          />
        ))}
        <div className="absolute left-[12%] top-[15%] rotate-[24deg]">
          <div className="host-shoot h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent to-[#FBF4E6]" />
        </div>
        <div className="absolute left-[61%] top-[6%] rotate-[24deg]">
          <div className="host-shoot h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent to-[#FBF4E6]" />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-24 z-[1] motion-reduce:hidden sm:top-28 lg:top-32"
      >
        <div className="host-ufo-fly">
          <div className="host-ufo-wobble">
            <svg viewBox="0 0 120 92" className="w-16 sm:w-24 lg:w-28" xmlns="http://www.w3.org/2000/svg">
              <polygon className="host-ufo-beam" points="46,50 74,50 104,90 16,90" fill="#F3D9A0" opacity="0.3" />
              <ellipse cx="60" cy="28" rx="21" ry="19" fill="#FBF4E6" opacity="0.9" />
              <circle cx="60" cy="27" r="9" fill="#A8D9BC" />
              <circle cx="56.5" cy="25.5" r="2" fill="#1B0E38" />
              <circle cx="63.5" cy="25.5" r="2" fill="#1B0E38" />
              <ellipse cx="60" cy="42" rx="50" ry="13" fill="#8F6BFF" />
              <circle className="host-ufo-light" cx="26" cy="43" r="3.5" fill="#FF5A7E" />
              <circle className="host-ufo-light" cx="44" cy="47" r="3.5" fill="#F3D9A0" />
              <circle className="host-ufo-light" cx="60" cy="48" r="3.5" fill="#FBF4E6" />
              <circle className="host-ufo-light" cx="76" cy="47" r="3.5" fill="#F3D9A0" />
              <circle className="host-ufo-light" cx="94" cy="43" r="3.5" fill="#FF5A7E" />
            </svg>
          </div>
        </div>
      </div>

      <div className="host-orb pointer-events-none absolute -left-40 top-20 h-80 w-80 rounded-full bg-[#8F6BFF]/10 blur-[100px]" />
      <div className="host-orb host-orb-late pointer-events-none absolute -right-40 top-[35%] h-96 w-96 rounded-full bg-[#FF5A7E]/10 blur-[110px]" />
      <div className="host-orb host-orb-slow pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-[#F3D9A0]/5 blur-[100px]" />

      <nav className="relative z-50 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-6 lg:px-12 2xl:max-w-[90rem]">
        <Link
          href="/"
          className="text-lg font-extrabold tracking-tight min-[400px]:text-xl sm:text-2xl"
        >
          champagneravebingo<span className="text-[#FF5A7E]">.</span>
        </Link>
        <Link
          href="/"
          className="flex items-center gap-2 rounded-full bg-[#F3D9A0] px-5 py-3 text-sm font-bold text-[#1B0E38] transition-colors hover:bg-[#FF5A7E] sm:px-6"
        >
          <ArrowLeft size={16} />
          Back home
        </Link>
      </nav>

      <div
        aria-hidden="true"
        className="relative z-10 overflow-hidden border-y border-[#FBF4E6]/10 bg-[#F3D9A0] py-3 text-[#1B0E38] sm:py-4"
      >
        <div className="host-marquee-track flex w-max items-center whitespace-nowrap">
          {[...hostMarquee, ...hostMarquee, ...hostMarquee, ...hostMarquee].map(
            (label, index) => (
              <span
                key={index}
                className="flex items-center gap-6 pr-6 text-lg font-extrabold tracking-tight sm:gap-8 sm:pr-8 sm:text-2xl"
              >
                {label}
                <Star size={16} fill="#FF5A7E" strokeWidth={0} />
              </span>
            )
          )}
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14 lg:px-12 lg:pt-16">
        <div className="mx-auto max-w-4xl">
          {step !== "created" && (
            <div className="mb-10 flex items-center justify-center gap-3 sm:gap-5">
              {[
                { id: "details", number: "01", label: "Game details" },
                { id: "questions", number: "02", label: "Your questions" },
                { id: "review", number: "03", label: "Review" },
              ].map((item, index) => {
                const active = step === item.id;
                const completed =
                  (step === "questions" && index === 0) ||
                  (step === "review" && index < 2);

                return (
                  <div key={item.id} className="flex items-center gap-2 sm:gap-5">
                    <div className="flex items-center gap-2">
                      <span
                        aria-current={active ? "step" : undefined}
                        className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs font-bold transition sm:h-10 sm:w-10 ${
                          active
                            ? "border-[#F3D9A0] bg-[#F3D9A0] text-[#1B0E38]"
                            : completed
                              ? "border-[#FF5A7E] bg-[#FF5A7E] text-white"
                              : "border-white/20 bg-white/5 text-white/40"
                        }`}
                      >
                        {completed ? <Check size={16} /> : item.number}
                      </span>
                      <span
                        className={`hidden text-xs font-bold sm:block sm:text-sm ${
                          active
                            ? "text-[#F3D9A0]"
                            : completed
                              ? "text-white/80"
                              : "text-white/35"
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>

                    {index < 2 && (
                      <div className="h-px w-5 bg-white/15 sm:w-12" />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {step === "details" && (
            <section className="host-panel">
              <div className="mb-9 text-center lg:text-left">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#F3D9A0]/20 bg-[#F3D9A0]/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-[#F3D9A0]">
                  <Sparkles size={14} />
                  You&apos;re the host
                </div>

                <h1 className="font-[var(--font-display)] text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                  Let&apos;s set the
                  <span className="block text-[#FF5A7E]">
                    party in motion.
                  </span>
                </h1>

                <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/55 sm:text-base lg:mx-0">
                  Give your game a name, choose your board size and get your
                  questions ready for a year worth remembering.
                </p>
              </div>

              <div className="grid gap-7 lg:grid-cols-[1fr_0.9fr] lg:items-center">
                <div className="rounded-[2rem] border border-white/10 bg-[#24124A]/80 p-6 shadow-2xl shadow-black/20 sm:p-8">
                  <div className="mb-7 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF5A7E]/15 text-[#FF5A7E]">
                      <Crown size={22} />
                    </div>
                    <div>
                      <h2 className="font-[var(--font-display)] text-xl font-bold">
                        Game details
                      </h2>
                      <p className="text-xs text-white/40">
                        Start with the basics
                      </p>
                    </div>
                  </div>

                  <label
                    htmlFor="game-title"
                    className="mb-2 block text-sm font-bold text-white/80"
                  >
                    What&apos;s your game called?
                  </label>

                  <input
                    id="game-title"
                    type="text"
                    maxLength={50}
                    value={gameTitle}
                    onChange={(event) => setGameTitle(event.target.value)}
                    placeholder="e.g. The Great 2026 Rave"
                    className="w-full rounded-2xl border border-white/10 bg-[#1B0E38] px-5 py-4 text-base text-white outline-none transition placeholder:text-white/25 focus:border-[#F3D9A0]/70 focus:ring-4 focus:ring-[#F3D9A0]/10"
                  />

                  <div className="mt-2 flex justify-between text-xs text-white/35">
                    <span>Give your party a memorable name.</span>
                    <span>{gameTitle.length}/50</span>
                  </div>

                  <div className="my-7 h-px bg-white/10" />

                  <div className="mb-4">
                    <h3 className="text-sm font-bold text-white/80">
                      Choose your board size
                    </h3>
                    <p className="mt-1 text-xs text-white/40">
                      How big of a challenge are we talking?
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {boardSizes.map((option) => (
                      <button
                        key={option.size}
                        type="button"
                        onClick={() => changeBoardSize(option.size)}
                        className={`rounded-2xl border p-3 text-center transition duration-200 hover:-translate-y-1 ${
                          boardSize === option.size
                            ? "border-[#F3D9A0] bg-[#F3D9A0]/15 shadow-lg shadow-[#F3D9A0]/5"
                            : "border-white/10 bg-[#1B0E38]/60 hover:border-white/30"
                        }`}
                      >
                        <span
                          className={`block font-[var(--font-display)] text-xl font-extrabold ${
                            boardSize === option.size
                              ? "text-[#F3D9A0]"
                              : "text-white/70"
                          }`}
                        >
                          {option.size} × {option.size}
                        </span>
                        <span className="mt-1 block text-[10px] font-bold text-white/40 sm:text-xs">
                          {option.total} squares
                        </span>
                        <span
                          className={`mt-2 block text-[9px] leading-4 sm:text-[10px] ${
                            boardSize === option.size
                              ? "text-[#F3D9A0]/80"
                              : "text-white/30"
                          }`}
                        >
                          {option.label}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="my-6 flex items-start gap-3 rounded-2xl bg-[#F3D9A0]/10 p-4">
                    <CircleHelp size={19} className="mt-0.5 shrink-0 text-[#F3D9A0]" />
                    <div>
                      <p className="text-sm font-bold text-[#F3D9A0]">
                        Your {boardSize} × {boardSize} bingo board
                      </p>
                      <p className="mt-1 text-xs leading-6 text-white/55">
                        Your players will get {totalSquares} equal-sized
                        squares, each with its own statement.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={continueToQuestions}
                    disabled={!gameTitle.trim()}
                    className="host-magnetic flex w-full items-center justify-center gap-3 rounded-full bg-[#F3D9A0] px-6 py-4 font-bold text-[#1B0E38] transition duration-300 hover:-translate-y-1 hover:bg-[#FFE8B5] hover:shadow-lg hover:shadow-[#F3D9A0]/15 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
                  >
                    Continue to questions
                    <ArrowRight size={18} />
                  </button>
                </div>

                <div className="relative mx-auto w-full max-w-sm">
                  <div className="absolute -right-3 -top-5 z-10 rotate-12 rounded-full bg-[#FF5A7E] px-4 py-2 text-xs font-black text-white shadow-xl">
                    {totalSquares} SQUARES!
                  </div>

                  <div
                    aria-hidden="true"
                    className="absolute -top-3 left-1/2 z-10 h-6 w-16 -translate-x-1/2 -rotate-3 bg-[#F3D9A0]/80 shadow-sm sm:h-7 sm:w-20"
                  />
                  <div className="host-bingo-card relative rounded-[2rem] border border-[#F3D9A0]/25 bg-[#F3D9A0] p-4 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] sm:p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="font-[var(--font-display)] text-lg font-extrabold text-[#1B0E38]">
                        YOUR BINGO CARD
                      </span>
                      <Sparkles size={20} className="text-[#FF5A7E]" />
                    </div>

                    <div
                      className="grid gap-1.5 sm:gap-2"
                      style={{
                        gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))`,
                      }}
                    >
                      {Array.from({ length: totalSquares }).map((_, index) => (
                        <div
                          key={`${boardSize}-${index}`}
                          className="host-cell aspect-square min-w-0 rounded-lg border border-[#1B0E38]/10 bg-[#FBF4E6] shadow-sm"
                        />
                      ))}
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1B0E38]/50">
                        {boardSize} × {boardSize} GRID
                      </span>
                      <span className="text-xs font-black text-[#FF5A7E]">
                        LET&apos;S PLAY!
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-center gap-2 text-xs font-medium text-white/40">
                    <Sparkles size={14} className="text-[#F3D9A0]" />
                    Perfectly square. Perfectly chaotic.
                  </div>
                </div>
              </div>
            </section>
          )}

          {step === "questions" && (
            <section className="host-panel">
              <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                <div>
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#FF5A7E]/20 bg-[#FF5A7E]/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#FF8CA3]">
                    <ClipboardList size={14} />
                    Step two of three
                  </div>

                  <h1 className="font-[var(--font-display)] text-3xl font-extrabold tracking-tight sm:text-5xl">
                    What went down
                    <span className="block text-[#FF5A7E]">this year?</span>
                  </h1>

                  <p className="mt-3 max-w-xl text-sm leading-6 text-white/50">
                    Add the statements your players will find on their bingo
                    cards. Make them funny, memorable and relatable.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#24124A] px-5 py-4 sm:min-w-40">
                  <p className="text-xs font-bold uppercase tracking-widest text-white/40">
                    Questions added
                  </p>
                  <p className="host-question-count mt-1 font-[var(--font-display)] text-3xl font-extrabold text-[#F3D9A0]">
                    {completedQuestions}
                    <span className="text-lg text-white/35">
                      /{totalSquares}
                    </span>
                  </p>
                </div>
              </div>

              <div className="mb-7 rounded-2xl border border-white/10 bg-[#24124A]/70 p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-white/65">
                    Board completion
                  </span>
                  <span className="text-xs font-bold text-[#F3D9A0]">
                    {Math.round(progress)}%
                  </span>
                </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-white/10"
                    role="progressbar"
                    aria-label="Bingo statements completed"
                    aria-valuemin={0}
                    aria-valuemax={totalSquares}
                    aria-valuenow={completedQuestions}
                  >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF5A7E] to-[#F3D9A0] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold text-white/80">
                  Your {totalSquares} bingo statements
                </p>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setShowStarterQuestions((current) => !current)
                    }
                    className="flex items-center gap-2 rounded-full border border-[#8F6BFF]/40 bg-[#8F6BFF]/10 px-4 py-2.5 text-xs font-bold text-[#C7B5FF] transition hover:bg-[#8F6BFF]/20"
                  >
                    <WandSparkles size={15} />
                    Starter ideas
                  </button>

                  {showStarterQuestions && (
                    <div className="host-starter-popover absolute right-0 top-full z-30 mt-2 w-64 rounded-2xl border border-white/10 bg-[#2B1752] p-4 shadow-2xl">
                      <p className="text-sm font-bold text-white">
                        Need inspiration?
                      </p>
                      <p className="mt-2 text-xs leading-5 text-white/50">
                        Fill your board with sample party statements. You can
                        edit every one afterward.
                      </p>
                      <button
                        type="button"
                        onClick={fillStarterQuestions}
                        className="mt-4 w-full rounded-xl bg-[#8F6BFF] px-3 py-3 text-xs font-bold text-white transition hover:bg-[#A489FF]"
                      >
                        Use starter questions
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeQuestions.map((question, index) => (
                  <div
                    key={index}
                    data-question-index={index}
                    className={`host-cell host-question-card group rounded-2xl border p-4 transition duration-200 ${
                      question.trim()
                        ? "border-[#F3D9A0]/30 bg-[#F3D9A0]/[0.07]"
                        : "border-white/10 bg-[#24124A]/60 hover:border-white/25"
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-xs font-black text-white/60">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      {question.trim() && (
                        <CheckCircle2 size={17} className="host-question-check text-[#F3D9A0]" />
                      )}
                    </div>

                    <label
                      htmlFor={`question-${index}`}
                      className="mb-2 block text-xs font-bold text-white/50"
                    >
                      BINGO STATEMENT {index + 1}
                    </label>

                    <textarea
                      id={`question-${index}`}
                      value={question}
                      maxLength={100}
                      rows={2}
                      onChange={(event) =>
                        updateQuestion(index, event.target.value)
                      }
                      placeholder="Write a fun statement..."
                      className="min-h-16 w-full resize-none bg-transparent text-sm font-semibold leading-6 text-white outline-none placeholder:font-normal placeholder:text-white/25"
                    />

                    <div className="mt-2 flex justify-between text-[10px] text-white/25">
                      <span>
                        {question.trim() ? "Added" : "Waiting for you"}
                      </span>
                      <span>{question.length}/100</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-col-reverse justify-between gap-3 border-t border-white/10 pt-6 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setStep("details")}
                  className="flex items-center justify-center gap-2 rounded-full border border-white/15 px-6 py-3.5 text-sm font-bold text-white/65 transition hover:border-white/40 hover:text-white"
                >
                  <ArrowLeft size={17} />
                  Back
                </button>

                <button
                  type="button"
                  onClick={continueToReview}
                  disabled={completedQuestions !== totalSquares}
                  className="host-magnetic flex items-center justify-center gap-2 rounded-full bg-[#F3D9A0] px-7 py-3.5 text-sm font-extrabold text-[#1B0E38] transition hover:-translate-y-1 hover:bg-[#FFE8B5] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
                >
                  Review your game
                  <ArrowRight size={17} />
                </button>
              </div>

              {completedQuestions !== totalSquares && (
                <p className="mt-4 text-center text-xs text-white/35">
                  Add {totalSquares - completedQuestions} more statements to
                  continue.
                </p>
              )}
            </section>
          )}

          {step === "review" && (
            <section className="host-panel">
              <div className="mb-8 text-center">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#F3D9A0]/20 bg-[#F3D9A0]/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#F3D9A0]">
                  <CheckCircle2 size={15} />
                  Setup complete
                </div>

                <h1 className="font-[var(--font-display)] text-4xl font-extrabold tracking-tight sm:text-5xl">
                  Looking good,
                  <span className="block text-[#FF5A7E]">party host.</span>
                </h1>

                <p className="mt-3 text-sm text-white/50">
                  Here&apos;s what you&apos;ve prepared for your players.
                </p>
              </div>

              <div className="rounded-[2rem] border border-white/10 bg-[#24124A]/80 p-5 shadow-2xl sm:p-8">
                <div className="flex flex-col justify-between gap-5 border-b border-white/10 pb-6 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-white/40">
                      Your game
                    </p>
                    <h2 className="mt-2 font-[var(--font-display)] text-2xl font-extrabold text-[#F3D9A0] sm:text-3xl">
                      {gameTitle}
                    </h2>
                    <p className="mt-2 text-sm text-white/45">
                      {boardSize} × {boardSize} bingo board · {totalSquares} statements
                    </p>
                  </div>

                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FF5A7E]/15 text-[#FF5A7E]">
                    <PartyPopper size={30} />
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-3">
                  {[
                    { label: "Board size", value: `${boardSize} × ${boardSize}` },
                    { label: "Statements", value: String(totalSquares) },
                    { label: "Status", value: "Ready" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl bg-white/[0.04] p-4"
                    >
                      <p className="text-xs text-white/40">{item.label}</p>
                      <p className="mt-2 text-lg font-extrabold text-white sm:text-xl">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-8">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 className="font-[var(--font-display)] text-lg font-bold">
                      Your bingo statements
                    </h3>
                    <button
                      type="button"
                      onClick={copyQuestions}
                      className="rounded-full border border-white/15 px-3 py-2 text-xs font-bold text-white/65 transition hover:border-[#F3D9A0]/50 hover:text-[#F3D9A0]"
                    >
                      {copied ? "Copied!" : "Copy all"}
                    </button>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {activeQuestions.map((question, index) => (
                      <div
                        key={index}
                        className="host-review-item flex items-start gap-3 rounded-xl bg-white/[0.04] px-4 py-3"
                      >
                        <span className="mt-0.5 text-xs font-black text-[#FF5A7E]">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <p className="text-sm leading-5 text-white/75">
                          {question}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {creationError && (
                  <div className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-200">
                    {creationError}
                  </div>
                )}

                <div className="mt-8 rounded-2xl border border-[#F3D9A0]/20 bg-[#F3D9A0]/[0.07] p-5">
                  <div className="flex items-start gap-3">
                    <Sparkles size={20} className="mt-0.5 shrink-0 text-[#F3D9A0]" />
                    <div>
                      <p className="font-bold text-[#F3D9A0]">
                        Ready to create your game room?
                      </p>
                      <p className="mt-2 text-xs leading-6 text-white/55">
                        Your game and questions will be saved to Supabase.
                        We&apos;ll generate a unique room code and a private host
                        access credential.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                  <button
                    type="button"
                    onClick={() => setStep("questions")}
                    disabled={isCreating}
                    className="flex items-center justify-center gap-2 rounded-full border border-white/15 px-6 py-3.5 text-sm font-bold text-white/65 transition hover:border-white/40 hover:text-white disabled:opacity-40"
                  >
                    <ArrowLeft size={17} />
                    Edit questions
                  </button>

                  <button
                    type="button"
                    onClick={createGame}
                    disabled={isCreating}
                    className="host-magnetic flex items-center justify-center gap-2 rounded-full bg-[#F3D9A0] px-7 py-3.5 text-sm font-extrabold text-[#1B0E38] transition hover:-translate-y-1 hover:bg-[#FFE8B5] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                  >
                    {isCreating ? (
                      <>
                        <LoaderCircle size={18} className="animate-spin" />
                        Creating your game...
                      </>
                    ) : (
                      <>
                        Create game room
                        <PartyPopper size={18} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>
          )}

          {step === "created" && createdGame && (
            <section className="host-panel mx-auto max-w-2xl">
              <div className="mb-9 text-center">
                <div className="host-success-icon mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#F3D9A0]/15 text-[#F3D9A0]">
                  <CheckCircle2 size={42} />
                </div>

                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#F3D9A0]/20 bg-[#F3D9A0]/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#F3D9A0]">
                  <PartyPopper size={14} />
                  Your room is ready
                </div>

                <h1 className="font-[var(--font-display)] text-4xl font-extrabold tracking-tight sm:text-5xl">
                  It&apos;s party time,
                  <span className="block text-[#FF5A7E]">host!</span>
                </h1>

                <p className="mt-4 text-sm leading-7 text-white/55">
                  Your game has been saved. Your room code is ready to share.
                </p>
              </div>

              <div className="rounded-[2rem] border border-white/10 bg-[#24124A]/80 p-6 shadow-2xl sm:p-8">
                <p className="text-center text-xs font-bold uppercase tracking-widest text-white/40">
                  Your game
                </p>

                <h2 className="mt-2 text-center font-[var(--font-display)] text-2xl font-extrabold text-[#F3D9A0]">
                  {createdGame.title}
                </h2>

                <div className="mt-8 rounded-2xl border border-[#F3D9A0]/25 bg-[#F3D9A0]/10 p-6 text-center">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#F3D9A0]/60">
                    Your unique room code
                  </p>
                  <p className="mt-3 break-all font-[var(--font-display)] text-4xl font-black tracking-[0.15em] text-[#F3D9A0] sm:text-5xl">
                    {createdGame.roomCode}
                  </p>
                  <p className="mt-3 text-xs text-white/40">
                    Share this code with your players.
                  </p>
                </div>

                <div className="mt-6">
                  <label className="mb-2 block text-sm font-bold text-white/75">
                    Your invitation link
                  </label>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      readOnly
                      value={inviteLink}
                      className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#1B0E38] px-4 py-3 text-sm text-white/75 outline-none"
                    />

                    <button
                      type="button"
                      onClick={copyInviteLink}
                      className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F3D9A0] px-5 py-3 text-sm font-bold text-[#1B0E38] transition hover:bg-[#FFE8B5]"
                    >
                      {copiedInvite ? <Check size={17} /> : <Copy size={17} />}
                      {copiedInvite ? "Copied!" : "Copy link"}
                    </button>
                  </div>
                </div>

                <div className="mt-7 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/[0.04] p-4">
                    <p className="text-xs text-white/40">Board size</p>
                    <p className="mt-2 text-lg font-extrabold text-white">
                      {createdGame.boardSize} × {createdGame.boardSize}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] p-4">
                    <p className="text-xs text-white/40">Room status</p>
                    <p className="mt-2 text-lg font-extrabold text-[#F3D9A0]">
                      Waiting
                    </p>
                  </div>
                </div>

                <div className="mt-7 rounded-2xl border border-[#FF5A7E]/20 bg-[#FF5A7E]/[0.07] p-4">
                  <p className="text-sm font-bold text-[#FF8CA3]">
                    What&apos;s next?
                  </p>
                  <p className="mt-2 text-xs leading-6 text-white/55">
                    Your room has been created successfully. We&apos;re building
                    the player joining page and private host dashboard next.
                    Until those pages are ready, the invitation link is
                    generated but players cannot join through it yet.
                  </p>
                </div>

                <Link
                  href="/"
                  className="mt-7 flex w-full items-center justify-center gap-2 rounded-full border border-white/15 px-6 py-4 text-sm font-bold text-white/70 transition hover:border-[#F3D9A0]/50 hover:text-[#F3D9A0]"
                >
                  <ArrowLeft size={17} />
                  Back to homepage
                </Link>
              </div>
            </section>
          )}

          <footer className="mt-12 text-center">
            <p className="text-xs text-white/25">
              Made for good memories, questionable decisions and great stories.
            </p>
            <p className="mt-2 font-[var(--font-hand)] text-xl text-[#F3D9A0]/60">
              Let the good times roll.
            </p>
          </footer>
        </div>
      </div>
    </main>
  );
}
