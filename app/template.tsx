"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { animate } from "animejs";
import { useMotion, burstFromElement, partyPoppers, prefersReducedMotion } from "../app/lib/motion";

const btn = "rounded-full bg-[#1B0E38] px-6 py-3 font-bold text-[#FBF4E6] transition-transform active:scale-90 disabled:opacity-50";
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const fast = () => (prefersReducedMotion() ? 0 : 1);

/* ---------- Opening curtain ---------- */
export function Intro() {
  const scope = useMotion<HTMLDivElement>(() => {
    gsap.timeline()
      .from(".z", { y: 120, rotation: () => gsap.utils.random(-90, 90), scale: 0, duration: 0.6, stagger: 0.07, ease: "back.out(2)" })
      .to(".z", { y: -80, autoAlpha: 0, duration: 0.3, stagger: 0.04 }, "+=0.2")
      .to(".half-top", { yPercent: -100, duration: 0.7, ease: "expo.inOut" })
      .to(".half-bottom", { yPercent: 100, duration: 0.7, ease: "expo.inOut" }, "<")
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
  const won = LINES.some((l) => l.every((i) => called.includes(NUMBERS[i])));
  const call = () => {
    if (won) return setCalled([]);
    const n = pick(NUMBERS.filter((x) => !called.includes(x)));
    const next = [...called, n];
    setCalled(next);
    if (fast()) animate(ball.current!, { translateY: [-90, 0], rotate: [-360, 0], scale: [0.4, 1], ease: "outBounce", duration: 800 });
    if (LINES.some((l) => l.every((i) => next.includes(NUMBERS[i])))) partyPoppers();
  };
  return (
    <>
      <div ref={ball} className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_30%,#fff,#F3D9A0_45%,#c99a3f)] text-2xl font-extrabold shadow-xl">
        {called.at(-1) ?? "?"}
      </div>
      <div className="my-3 grid grid-cols-3 gap-2 [perspective:600px]">
        {NUMBERS.map((n) => (
          <div key={n} className={`flex h-14 items-center justify-center rounded-xl text-xl font-extrabold transition-all duration-500 ${called.includes(n) ? "bg-[#FF5A7E] [transform:rotateY(360deg)]" : "bg-[#1B0E38]/10"}`}>
            {n}
          </div>
        ))}
      </div>
      <button type="button" className={btn} onClick={call}>{won ? "Bingo! Play again" : "Call a number"}</button>
    </>
  );
}

/* ---------- 2. Raffle: tilted 3D wheel ---------- */
const PEOPLE = ["Amaka", "Tobi", "Dayo", "Zainab", "Emeka", "Kemi"];

function Wheel() {
  const wheel = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const [winner, setWinner] = useState("Spin it");
  const [busy, setBusy] = useState(false);
  useEffect(() => { const el = wheel.current; return () => gsap.killTweensOf(el); }, []);
  const spin = () => {
    const w = Math.floor(Math.random() * PEOPLE.length);
    const land = 360 - (w * 60 + 30);
    turn.current += 1800 + ((land - (turn.current % 360) + 360) % 360);
    setBusy(true);
    setWinner("…");
    gsap.to(wheel.current, {
      rotation: turn.current, duration: 4.5 * fast(), ease: "power4.out",
      onComplete: () => { setBusy(false); setWinner(PEOPLE[w]); partyPoppers(); },
    });
  };
  return (
    <>
      <div className="relative mx-auto h-56 w-56 [perspective:800px]">
        <div className="absolute inset-0 [transform:rotateX(28deg)] [transform-style:preserve-3d]">
          <div className="absolute inset-0 translate-y-4 rounded-full bg-[#1B0E38] shadow-2xl" />
          <div ref={wheel} className="absolute inset-0 rounded-full border-4 border-[#FBF4E6]"
            style={{ background: "conic-gradient(#FF5A7E 0 60deg,#F3D9A0 0 120deg,#8F6BFF 0 180deg,#FF5A7E 0 240deg,#F3D9A0 0 300deg,#8F6BFF 0)" }}>
            {PEOPLE.map((p, i) => (
              <span key={p} className="absolute inset-0 pt-4 text-center text-sm font-extrabold" style={{ transform: `rotate(${i * 60 + 30}deg)` }}>{p}</span>
            ))}
          </div>
        </div>
        <div className="absolute left-1/2 top-2 h-8 w-6 -translate-x-1/2 bg-[#1B0E38] [clip-path:polygon(0_0,100%_0,50%_100%)]" />
      </div>
      <p aria-live="polite" className="my-3 text-3xl font-extrabold">{winner}</p>
      <button type="button" className={btn} disabled={busy} onClick={spin}>Spin the wheel</button>
    </>
  );
}

/* ---------- 3. Quiz battle ---------- */
function Quiz() {
  const bar = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "live" | "done">("idle");
  const [score, setScore] = useState(0);
  useEffect(() => { const el = bar.current; return () => gsap.killTweensOf(el); }, []);
  const start = () => {
    setState("live");
    setScore(0);
    gsap.fromTo(bar.current, { scaleX: 1 }, { scaleX: 0, duration: 10, ease: "none", onComplete: () => setState("done") });
    if (fast()) gsap.fromTo(box.current!.children, { rotationX: -90, autoAlpha: 0 }, { rotationX: 0, autoAlpha: 1, stagger: 0.1, ease: "back.out(2)" });
  };
  const answer = (a: string, el: HTMLElement) => {
    const left = Number(gsap.getProperty(bar.current, "scaleX"));
    gsap.killTweensOf(bar.current);
    setState("done");
    if (a === "Abuja") { setScore(Math.round(500 + left * 500)); burstFromElement(el, 40); }
    else if (fast()) animate(el, { translateX: [-10, 10, -6, 6, 0], duration: 400 });
  };
  return (
    <>
      <div className="h-3 overflow-hidden rounded-full bg-[#1B0E38]/15"><div ref={bar} className="h-full origin-left bg-[#FF5A7E]" /></div>
      <p className="my-4 text-xl font-extrabold">What is the capital of Nigeria?</p>
      <div ref={box} className="grid grid-cols-2 gap-2">
        {["Lagos", "Abuja", "Kano", "Ibadan"].map((a) => (
          <button key={a} type="button" disabled={state !== "live"} onClick={(e) => answer(a, e.currentTarget)}
            className={`rounded-xl py-4 font-bold ${state === "done" && a === "Abuja" ? "bg-[#4ADE80]" : "bg-[#1B0E38]/10"}`}>{a}</button>
        ))}
      </div>
      <p aria-live="polite" className="my-3 text-2xl font-extrabold">{score} points</p>
      <button type="button" className={btn} disabled={state === "live"} onClick={start}>Start the clock</button>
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
  const flips = useRef(0);
  const [prompt, setPrompt] = useState("Choose your fate");
  const flip = (type: keyof typeof PROMPTS) => {
    flips.current += 1;
    gsap.to(card.current, { rotationY: flips.current * 360, duration: 0.9 * fast(), ease: "back.out(1.4)" });
    gsap.delayedCall(0.25 * fast(), () => setPrompt(pick(PROMPTS[type].filter((p) => p !== prompt))));
  };
  return (
    <>
      <div className="[perspective:900px]">
        <div ref={card} className="flex h-56 items-center justify-center rounded-3xl bg-[linear-gradient(135deg,#8F6BFF,#FF5A7E)] p-6 text-2xl font-extrabold text-white shadow-2xl">
          <p aria-live="polite">{prompt}</p>
        </div>
      </div>
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" className={btn} onClick={() => flip("Truth")}>Truth</button>
        <button type="button" className={btn} onClick={() => flip("Dare")}>Dare</button>
      </div>
    </>
  );
}

/* ---------- Pinned arcade: scroll down, games slide sideways ---------- */
const GAMES: { name: string; line: string; bg: string; demo: ReactNode }[] = [
  { name: "Bingo", line: "Live number calls and your own cards.", bg: "#8F6BFF", demo: <Bingo /> },
  { name: "Raffle draw", line: "Spin the wheel and crown a winner.", bg: "#F3D9A0", demo: <Wheel /> },
  { name: "Quiz battle", line: "Faster answers score more.", bg: "#FF5A7E", demo: <Quiz /> },
  { name: "Truth or dare", line: "Flip the card. No hiding.", bg: "#24124A", demo: <TruthOrDare /> },
];

export function Arcade() {
  const scope = useMotion<HTMLElement>(() => {
    const slide = gsap.to(".track", {
      xPercent: -75, ease: "none",
      scrollTrigger: { trigger: scope.current, pin: true, scrub: 0.6, end: "+=300%", snap: 1 / 3 },
    });
    gsap.utils.toArray<HTMLElement>(".panel").slice(1).forEach((panel) => {
      gsap.from(panel.querySelector(".console"), {
        rotationY: 55, scale: 0.7, transformPerspective: 900, ease: "none",
        scrollTrigger: { trigger: panel, containerAnimation: slide, start: "left right", end: "left left", scrub: true },
      });
    });
  });
  return (
    <section ref={scope} className="overflow-hidden">
      <div className="track flex w-[400%] motion-reduce:w-full motion-reduce:flex-col">
        {GAMES.map((game) => (
          <article key={game.name} className="panel flex min-h-[100svh] w-1/4 flex-col items-center justify-center px-5 py-6 text-center motion-reduce:w-full" style={{ background: game.bg }}>
            <div className={game.bg === "#24124A" ? "text-[#FBF4E6]" : "text-[#1B0E38]"}>
              <h2 className="text-5xl font-extrabold tracking-tight">{game.name}</h2>
              <p className="mt-1 font-medium">{game.line}</p>
            </div>
            <div className="console mt-4 w-full max-w-sm rounded-[2rem] bg-[#FBF4E6] p-5 text-[#1B0E38] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.6)]">
              {game.demo}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}