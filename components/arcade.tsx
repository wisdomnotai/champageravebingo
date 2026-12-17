"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import type { ScrollTrigger } from "gsap/ScrollTrigger";
import { animate } from "animejs";
import { Check, Dices, Eye, Flame, Hash, Ticket, X, Zap, type LucideIcon } from "lucide-react";
import { useMotion, burstFromElement, partyPoppers, prefersReducedMotion } from "../app/lib/motion";

const btn = "inline-flex items-center justify-center gap-2 rounded-full bg-[#1B0E38] px-6 py-3 font-bold text-[#FBF4E6] transition-transform active:scale-95 disabled:opacity-50";
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const motionOn = () => (prefersReducedMotion() ? 0 : 1);

/* ---------- Opening curtain (about 1.5s) ---------- */
export function Intro() {
  const scope = useMotion<HTMLDivElement>(() => {
    gsap.timeline()
      .from(".z", { y: 60, scale: 0.4, autoAlpha: 0, duration: 0.4, stagger: 0.06, ease: "back.out(1.7)" })
      .to(".z", { autoAlpha: 0, duration: 0.2 }, "+=0.15")
      .to(".half-top", { yPercent: -100, duration: 0.5, ease: "power3.inOut" })
      .to(".half-bottom", { yPercent: 100, duration: 0.5, ease: "power3.inOut" }, "<")
      .set(scope.current, { display: "none" });
  });
  return (
    <div ref={scope} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100] motion-reduce:hidden">
      <div className="half-top absolute inset-x-0 top-0 h-1/2 bg-[#8F6BFF]" />
      <div className="half-bottom absolute inset-x-0 bottom-0 h-1/2 bg-[#FF5A7E]" />
      <p className="absolute inset-0 flex items-center justify-center text-7xl font-extrabold text-[#FBF4E6]">
        {"PINGO".split("").map((c, i) => <span key={i} className="z inline-block">{c}</span>)}
      </p>
    </div>
  );
}

/* ---------- 1. Bingo ---------- */
const NUMBERS = [7, 12, 23, 31, 44, 52, 60, 68, 75];
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

function Bingo() {
  const [called, setCalled] = useState<number[]>([]);
  const ball = useRef<HTMLDivElement>(null);
  const winLine = LINES.find((l) => l.every((i) => called.includes(NUMBERS[i])));
  const won = Boolean(winLine);
  const call = () => {
    if (won) return setCalled([]);
    const n = pick(NUMBERS.filter((x) => !called.includes(x)));
    const next = [...called, n];
    setCalled(next);
    if (motionOn() && ball.current)
      animate(ball.current, { translateY: [-30, 0], scale: [0.7, 1], ease: "outBack", duration: 350 });
    if (LINES.some((l) => l.every((i) => next.includes(NUMBERS[i])))) partyPoppers();
  };
  return (
    <>
      <div className="flex items-center justify-between text-sm font-bold text-[#1B0E38]/60">
        <span>Called</span>
        <span>{called.length}/{NUMBERS.length}</span>
      </div>
      <div ref={ball} className="mx-auto my-2 flex h-16 w-16 items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_30%,#fff,#F3D9A0_45%,#c99a3f)] text-2xl font-extrabold shadow-xl">
        {called.at(-1) ?? "?"}
      </div>
      <div className="my-3 grid grid-cols-3 gap-2">
        {NUMBERS.map((n, idx) => (
          <div key={n} className={`flex h-14 items-center justify-center rounded-xl text-xl font-extrabold transition-all duration-300 ${called.includes(n) ? "scale-105 bg-[#FF5A7E]" : "bg-[#1B0E38]/10"} ${winLine?.includes(idx) ? "ring-4 ring-[#1B0E38]" : ""}`}>
            {n}
          </div>
        ))}
      </div>
      <p aria-live="polite" className="mb-3 h-6 text-sm font-bold">{won ? "Bingo! You got a line." : "Get three in a row."}</p>
      <button type="button" className={btn} onClick={call}>
        <Hash size={18} aria-hidden="true" />{won ? "Play again" : "Call a number"}
      </button>
    </>
  );
}

/* ---------- 2. Raffle: flat spinning wheel ---------- */
const PEOPLE = ["Amaka", "Tobi", "Dayo", "Zainab", "Emeka", "Kemi"];

function Wheel() {
  const wheel = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const [winner, setWinner] = useState("Spin it");
  const [busy, setBusy] = useState(false);
  useEffect(() => { const el = wheel.current; return () => { gsap.killTweensOf(el); }; }, []);
  const spin = () => {
    const w = Math.floor(Math.random() * PEOPLE.length);
    const land = 360 - (w * 60 + 30);
    turn.current += 1080 + ((land - (turn.current % 360) + 360) % 360);
    setBusy(true);
    setWinner("…");
    gsap.to(wheel.current, {
      rotation: turn.current, duration: 3.2 * motionOn(), ease: "power3.out",
      onComplete: () => { setBusy(false); setWinner(PEOPLE[w]); partyPoppers(); },
    });
  };
  return (
    <>
      <div className="relative mx-auto h-56 w-56">
        <div className="absolute inset-0 translate-y-2 rounded-full bg-[#1B0E38]/40 blur-sm" />
        <div ref={wheel} className="absolute inset-0 rounded-full border-4 border-[#FBF4E6]"
          style={{ background: "conic-gradient(#FF5A7E 0 60deg,#F3D9A0 0 120deg,#8F6BFF 0 180deg,#FF5A7E 0 240deg,#F3D9A0 0 300deg,#8F6BFF 0)" }}>
          {PEOPLE.map((p, i) => (
            <span key={p} className="absolute inset-0 pt-5 text-center text-sm font-extrabold" style={{ transform: `rotate(${i * 60 + 30}deg)` }}>{p}</span>
          ))}
        </div>
        <div className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-[#FBF4E6] bg-[#1B0E38] text-[#F3D9A0]">
          <Ticket size={20} aria-hidden="true" />
        </div>
        <div className="absolute left-1/2 -top-1 h-8 w-6 -translate-x-1/2 bg-[#1B0E38] [clip-path:polygon(0_0,100%_0,50%_100%)]" />
      </div>
      <p aria-live="polite" className="my-3 text-3xl font-extrabold">{winner}</p>
      <button type="button" className={btn} disabled={busy} onClick={spin}>
        <Ticket size={18} aria-hidden="true" />{busy ? "Spinning…" : "Spin the wheel"}
      </button>
    </>
  );
}

/* ---------- 3. Quiz battle ---------- */
const ANSWERS = ["Lagos", "Abuja", "Kano", "Ibadan"];
const CORRECT = "Abuja";

function Quiz() {
  const bar = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "live" | "done">("idle");
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  useEffect(() => { const el = bar.current; return () => { gsap.killTweensOf(el); }; }, []);
  const start = () => {
    setState("live");
    setPicked(null);
    setScore(0);
    gsap.fromTo(bar.current, { scaleX: 1 }, { scaleX: 0, duration: 10, ease: "none", onComplete: () => setState("done") });
    if (motionOn() && box.current)
      gsap.fromTo(box.current.children, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.25, stagger: 0.05 });
  };
  const answer = (a: string, el: HTMLElement) => {
    const left = Number(gsap.getProperty(bar.current, "scaleX"));
    gsap.killTweensOf(bar.current);
    setPicked(a);
    setState("done");
    if (a === CORRECT) { setScore(Math.round(500 + left * 500)); burstFromElement(el, 24); }
    else if (motionOn()) animate(el, { translateX: [-6, 6, -3, 3, 0], duration: 300 });
  };
  const status =
    state === "idle" ? "Answer fast for more points."
    : state === "live" ? "Go go go!"
    : picked === CORRECT ? "Correct!"
    : picked ? `Not quite, it was ${CORRECT}.`
    : "Time’s up!";
  return (
    <>
      <div className="h-3 overflow-hidden rounded-full bg-[#1B0E38]/15"><div ref={bar} className="h-full origin-left bg-[#FF5A7E]" /></div>
      <p className="my-4 text-xl font-extrabold">What is the capital of Nigeria?</p>
      <div ref={box} className="grid grid-cols-2 gap-2">
        {ANSWERS.map((a) => {
          const right = state === "done" && a === CORRECT;
          const wrong = state === "done" && picked === a && a !== CORRECT;
          return (
            <button key={a} type="button" disabled={state !== "live"} onClick={(e) => answer(a, e.currentTarget)}
              className={`flex items-center justify-center gap-2 rounded-xl py-4 font-bold disabled:cursor-not-allowed ${right ? "bg-[#4ADE80]" : wrong ? "bg-[#FF5A7E]" : "bg-[#1B0E38]/10"}`}>
              {a}
              {right && <Check size={18} aria-hidden="true" />}
              {wrong && <X size={18} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="mt-3 h-6 text-sm font-bold">{status}</p>
      <p className="mb-3 text-2xl font-extrabold">{score} points</p>
      <button type="button" className={btn} disabled={state === "live"} onClick={start}>
        <Zap size={18} aria-hidden="true" />{state === "idle" ? "Start the clock" : "Play again"}
      </button>
    </>
  );
}

/* ---------- 4. Truth or dare ---------- */
const PROMPTS = {
  Truth: ["What’s your most embarrassing moment?", "Who here would you call at 3am?", "What’s a lie you got away with?"],
  Dare: ["Do your best dance for 15 seconds.", "Talk like a news reader until your next turn.", "Sing your reply to the next question."],
};

function TruthOrDare() {
  const card = useRef<HTMLDivElement>(null);
  const [prompt, setPrompt] = useState("Choose your fate");
  const [type, setType] = useState<keyof typeof PROMPTS | null>(null);
  const flip = (next: keyof typeof PROMPTS) => {
    setType(next);
    setPrompt(pick(PROMPTS[next].filter((p) => p !== prompt)));
    if (motionOn() && card.current)
      gsap.fromTo(card.current, { scale: 0.92, rotation: -2 }, { scale: 1, rotation: 0, duration: 0.35, ease: "back.out(2)" });
  };
  return (
    <>
      <div ref={card} className="flex h-56 flex-col items-center justify-center gap-3 rounded-3xl bg-[linear-gradient(135deg,#8F6BFF,#FF5A7E)] p-6 text-2xl font-extrabold text-white shadow-2xl">
        {type && (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
            {type === "Truth" ? <Eye size={14} aria-hidden="true" /> : <Flame size={14} aria-hidden="true" />}{type}
          </span>
        )}
        <p aria-live="polite">{prompt}</p>
      </div>
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" className={btn} onClick={() => flip("Truth")}><Eye size={18} aria-hidden="true" />Truth</button>
        <button type="button" className={btn} onClick={() => flip("Dare")}><Flame size={18} aria-hidden="true" />Dare</button>
      </div>
    </>
  );
}

/* ---------- Pinned arcade: scroll down, games slide sideways ---------- */
const GAMES: { name: string; line: string; bg: string; dark?: boolean; Icon: LucideIcon; demo: ReactNode }[] = [
  { name: "Bingo", line: "Live number calls and your own cards.", bg: "#8F6BFF", Icon: Hash, demo: <Bingo /> },
  { name: "Raffle draw", line: "Spin the wheel and crown a winner.", bg: "#F3D9A0", Icon: Ticket, demo: <Wheel /> },
  { name: "Quiz battle", line: "Faster answers score more.", bg: "#FF5A7E", Icon: Zap, demo: <Quiz /> },
  { name: "Truth or dare", line: "Flip the card. No hiding.", bg: "#24124A", dark: true, Icon: Flame, demo: <TruthOrDare /> },
];

export function Arcade() {
  const trigger = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);

  const scope = useMotion<HTMLElement>(() => {
    const slide = gsap.to(".track", {
      xPercent: -75, ease: "none",
      scrollTrigger: {
        trigger: scope.current, pin: true, scrub: 0.4, end: "+=200%",
        snap: { snapTo: 1 / 3, duration: { min: 0.15, max: 0.4 } },
        onUpdate: (self) => setActive(Math.round(self.progress * 3)),
      },
    });
    trigger.current = slide.scrollTrigger ?? null;
    // Gentle fade/scale as each console arrives (no 3D tilt)
    gsap.utils.toArray<HTMLElement>(".panel").slice(1).forEach((panel) => {
      gsap.from(panel.querySelector(".console"), {
        scale: 0.9, autoAlpha: 0.4, ease: "none",
        scrollTrigger: { trigger: panel, containerAnimation: slide, start: "left 90%", end: "left 50%", scrub: true },
      });
    });
  });

  const goTo = (i: number) => {
    const st = trigger.current;
    if (!st) return;
    window.scrollTo({ top: st.start + (st.end - st.start) * (i / 3), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <section ref={scope} className="relative overflow-hidden">
      <div className="track flex w-[400%] motion-reduce:w-full motion-reduce:flex-col">
        {GAMES.map(({ name, line, bg, dark, Icon, demo }) => (
          <article key={name} className="panel flex min-h-[100svh] w-1/4 flex-col items-center justify-center px-5 pb-20 pt-6 text-center motion-reduce:w-full" style={{ background: bg }}>
            <div className={dark ? "text-[#FBF4E6]" : "text-[#1B0E38]"}>
              <span className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full ${dark ? "bg-[#FBF4E6] text-[#24124A]" : "bg-[#1B0E38] text-[#FBF4E6]"}`}>
                <Icon size={22} aria-hidden="true" />
              </span>
              <h2 className="text-5xl font-extrabold tracking-tight">{name}</h2>
              <p className="mt-1 font-medium">{line}</p>
            </div>
            <div className="console mt-4 w-full max-w-sm rounded-[2rem] bg-[#FBF4E6] p-5 text-[#1B0E38] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.6)]">
              {demo}
            </div>
          </article>
        ))}
      </div>

      {/* Game switcher: shows progress and lets players jump straight to a game */}
      <nav aria-label="Games" className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full bg-[#1B0E38]/80 p-1 backdrop-blur motion-reduce:hidden">
        {GAMES.map(({ name, Icon }, i) => (
          <button key={name} type="button" onClick={() => goTo(i)} aria-label={name} aria-current={active === i}
            className={`flex h-10 items-center gap-2 rounded-full px-3 text-sm font-bold transition-colors ${active === i ? "bg-[#FBF4E6] text-[#1B0E38]" : "text-[#FBF4E6]/70 hover:text-[#FBF4E6]"}`}>
            <Icon size={16} aria-hidden="true" />
            <span className="hidden sm:inline">{name}</span>
          </button>
        ))}
      </nav>
    </section>
  );
}