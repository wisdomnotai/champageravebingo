"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, ArrowRight, Check, Copy, Flame, Hash, LoaderCircle, MessageCircle, Sparkles, Ticket, Zap, type LucideIcon } from "lucide-react";
import { RoomPageShell } from "../../components/multiplayer/RoomPageShell";
import { useMotion, partyPoppers } from "../lib/motion";

type GameType = "bingo" | "raffle" | "quiz" | "truth_or_dare";
type Field = { key: "q" | "prize" | "truth" | "dare"; label: string; hint: string };

// Same palette as the homepage arcade: purple, cream, pink and the deep violet panel
const GAMES: { type: GameType; name: string; tagline: string; Icon: LucideIcon; color: string; accent: string; dark?: boolean; fields: Field[] }[] = [
  { type: "bingo", name: "Bingo", tagline: "Live number calls, your own cards.", Icon: Hash, color: "#8F6BFF", accent: "#8F6BFF",
    fields: [{ key: "q", label: "Bingo statements", hint: "One per line" }] },
  { type: "raffle", name: "Raffle draw", tagline: "Spin the wheel, crown a winner.", Icon: Ticket, color: "#F3D9A0", accent: "#F3D9A0",
    fields: [{ key: "prize", label: "Prizes (optional)", hint: "One per line" }] },
  { type: "quiz", name: "Quiz battle", tagline: "Timed trivia, live scores.", Icon: Zap, color: "#FF5A7E", accent: "#FF5A7E", fields: [] },
  { type: "truth_or_dare", name: "Truth or dare", tagline: "Flip the card. No hiding.", Icon: Flame, color: "#24124A", accent: "#FF9F5A", dark: true,
    fields: [
      { key: "truth", label: "Your truths (optional)", hint: "One per line" },
      { key: "dare", label: "Your dares (optional)", hint: "One per line" },
    ] },
];

const STARTERS: Record<Field["key"], string[]> = {
  q: ["Went on a spontaneous trip", "Made a new best friend", "Had a secret crush", "Attended a wedding", "Got a new job",
    "Stayed up until sunrise", "Travelled to a new country", "Had an unforgettable night out", "Started a new hobby",
    "Met a celebrity", "Went viral online", "Had a major glow-up", "Moved to a new place", "Got a tattoo or piercing",
    "Went on a blind date", "Made a big purchase", "Learned something unexpected", "Had a crazy adventure",
    "Reconnected with an old friend", "Went to a concert", "Started a new relationship", "Had an embarrassing moment",
    "Won something", "Tried something completely new", "Made a memory worth keeping"],
  prize: ["Bragging rights", "A free drink", "Choose the next game"],
  truth: ["What’s your most embarrassing moment?", "Who here would you call at 3am?", "What’s a lie you got away with?"],
  dare: ["Do your best dance for 15 seconds.", "Talk like a news reader until your next turn.", "Sing your next sentence."],
};

const STEPS = ["Pick a game", "Set it up", "Invite friends"];

// Shared styles, matching the homepage and the join ticket
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3D9A0]";
const focusDark = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B0E38]";
const hand = "font-[family-name:var(--font-hand)]";
// Headings shrink with the window height too, so the page keeps its size on short screens
const heading = "text-[clamp(1.75rem,min(8vw,6.5vh),3.25rem)] font-extrabold leading-[1] tracking-[-0.04em]";
const field = `w-full rounded-2xl border-2 border-[#1B0E38]/20 bg-white/60 px-4 py-2.5 text-base text-[#1B0E38] placeholder:text-[#1B0E38]/40 focus:border-[#FF5A7E] ${focusDark}`;
const thinScroll = "[scrollbar-width:thin] [scrollbar-color:rgba(27,14,56,0.35)_transparent]";
const stubButton = `flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-6 font-extrabold transition-colors ${focusDark}`;
const lines = (text = "") => text.split("\n").map((l) => l.trim()).filter(Boolean);

type Created = { title: string; roomCode: string; gameType: GameType };

function Stepper({ index }: { index: number }) {
  return (
    <ol aria-label="Progress" className="flex flex-wrap items-center gap-2 text-xs font-bold">
      {STEPS.map((label, i) => (
        <li key={label} aria-current={i === index ? "step" : undefined}
          className={`flex items-center gap-2 rounded-full px-3 py-1.5 ${i === index ? "bg-[#F3D9A0] text-[#1B0E38]" : i < index ? "bg-white/10 text-[#FBF4E6]" : "text-[#B7AAD6]"}`}>
          <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${i === index ? "bg-[#1B0E38] text-[#F3D9A0]" : "bg-white/15"}`}>
            {i < index ? <Check size={12} aria-hidden="true" /> : i + 1}
          </span>
          <span className={i === index ? "" : "hidden sm:inline"}>{label}</span>
        </li>
      ))}
    </ol>
  );
}

// The cream ticket from the join page: header, body, perforated edge, then the action stub
function PassTicket({ label, side, stub, decor, className = "", children }: {
  label: string; side: string; stub: ReactNode; decor?: ReactNode; className?: string; children: ReactNode;
}) {
  return (
    <div className={`relative mx-auto w-full ${className}`}>
      {decor}
      <div className="relative rounded-3xl bg-[#FBF4E6] text-[#1B0E38] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
        <div className="p-5 pb-4 sm:p-6 sm:pb-5">
          <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-[0.22em] text-[#1B0E38]/60">
            <span className="flex items-center gap-1.5"><Ticket size={14} aria-hidden="true" />{label}</span>
            <span>{side}</span>
          </div>
          {children}
        </div>
        <div className="relative h-0 border-t-2 border-dashed border-[#1B0E38]/25">
          <span aria-hidden="true" className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#1B0E38]" />
          <span aria-hidden="true" className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#1B0E38]" />
        </div>
        <div className="p-5 pt-4 sm:p-6 sm:pt-4">{stub}</div>
      </div>
    </div>
  );
}

export default function HostPage() {
  const [step, setStep] = useState<"pick" | "setup" | "created">("pick");
  const [game, setGame] = useState(GAMES[0]);
  const [title, setTitle] = useState("");
  const [size, setSize] = useState(3);
  const [text, setText] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Created | null>(null);
  const [copied, setCopied] = useState(false);

  const scope = useMotion<HTMLDivElement>(() => {
    // Light entrance: a short rise and fade
    gsap.fromTo(".stage", { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, ease: "power3.out" });
    if (step === "pick")
      gsap.fromTo(".pick-card", { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.06, ease: "power3.out" });
    if (step === "created") {
      gsap.fromTo(".code-tile", { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.3, stagger: 0.04, delay: 0.25, ease: "back.out(2)" });
      partyPoppers();
    }
  }, [step]);

  const need = size * size;
  const bingoCount = lines(text.q).length;
  const canCreate = title.trim().length >= 2 && (game.type !== "bingo" || bingoCount === need);
  const missing =
    title.trim().length < 2 ? "Name your room first"
    : game.type === "bingo" && bingoCount < need ? `${need - bingoCount} more statements to go`
    : game.type === "bingo" && bingoCount > need ? `${bingoCount - need} too many statements`
    : "";
  const invite = created ? `${window.location.origin}/join/${created.roomCode}` : "";

  const create = async () => {
    setBusy(true);
    setError("");
    const body: Record<string, unknown> = { title: title.trim(), gameType: game.type };
    if (game.type === "bingo") { body.boardSize = size; body.questions = lines(text.q); }
    else body.items = [
      ...lines(text.prize).map((b) => ({ kind: "prize", body: b })),
      ...lines(text.truth).map((b) => ({ kind: "truth", body: b })),
      ...lines(text.dare).map((b) => ({ kind: "dare", body: b })),
    ];
    try {
      const res = await fetch("/api/games", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Unable to create your room.");
      if (typeof result.recoveryCode === "string") sessionStorage.setItem(`crb-host-recovery-${result.game.roomCode}`, result.recoveryCode);
      setCreated(result.game);
      setStep("created");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally { setBusy(false); }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(invite); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  };

  // The setup and room-ready tickets are wide, so only the picker uses the narrow shell
  return (
    <RoomPageShell fit narrow={step === "pick"}>
      <div ref={scope}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Stepper index={step === "pick" ? 0 : step === "setup" ? 1 : 2} />
          {step === "setup" && (
            <button type="button" onClick={() => setStep("pick")}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full pr-3 text-sm font-bold text-[#D9CFF0] hover:text-[#F3D9A0] ${focus}`}>
              <ArrowLeft size={16} aria-hidden="true" /> Change game
            </button>
          )}
        </div>

        {/* ---------- 1. Pick a game: each game is its own ticket ---------- */}
        {step === "pick" && (
          <div className="stage">
            <div className="mb-6 text-center">
              <h1 className={heading}>What are we <span className="text-[#F3D9A0]">playing?</span></h1>
              <p className={`${hand} mt-2 -rotate-1 text-xl text-[#D9CFF0]`}>pick a game, any game</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
              {GAMES.map((g, i) => (
                <button key={g.type} type="button" onClick={() => { setGame(g); setStep("setup"); }}
                  className={`pick-card group flex w-full rounded-3xl text-left shadow-[0_24px_50px_-20px_rgba(0,0,0,0.8)] transition-transform active:scale-[0.98] sm:hover:-translate-y-1 sm:hover:rotate-0 ${i % 2 ? "rotate-[1.2deg]" : "-rotate-[1.2deg]"} ${focus}`}>
                  <span className="flex w-[4.5rem] shrink-0 items-center justify-center rounded-l-3xl"
                    style={{ background: g.color, color: g.dark ? g.accent : "#1B0E38" }}>
                    <g.Icon size={30} aria-hidden="true" />
                  </span>
                  <span aria-hidden="true" className="relative w-0 shrink-0 border-l-2 border-dashed border-[#1B0E38]/25 bg-[#FBF4E6]">
                    <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#1B0E38]" />
                    <span className="absolute -bottom-3 -left-3 h-6 w-6 rounded-full bg-[#1B0E38]" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col rounded-r-3xl bg-[#FBF4E6] p-4 text-[#1B0E38]">
                    <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#1B0E38]/50">Game 0{i + 1}</span>
                    <span className="mt-0.5 block text-2xl font-extrabold leading-tight tracking-tight">{g.name}</span>
                    <span className="mt-0.5 block text-sm font-medium text-[#1B0E38]/70">{g.tagline}</span>
                    <span className="mt-2 inline-flex items-center gap-1 text-sm font-extrabold">
                      Pick this <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ---------- 2. Set it up: one wide host pass, two columns ---------- */}
        {step === "setup" && (
          <div className="stage">
            <div className="mb-5 text-center">
              <h1 className={heading}>Set up your <span style={{ color: game.accent }}>{game.name}.</span></h1>
            </div>

            <PassTicket label="Host pass" side={game.name} className="max-w-4xl -rotate-[0.6deg]"
              stub={
                <div className="mx-auto max-w-md">
                  {error && <p role="alert" className="mb-3 rounded-2xl border border-[#c2264b]/40 bg-[#FF5A7E]/10 p-3 text-sm font-bold text-[#9b1c3a]">{error}</p>}
                  <button type="button" onClick={create} disabled={!canCreate || busy}
                    className={`${stubButton} bg-[#FF5A7E] text-[#1B0E38] hover:bg-[#F3D9A0] disabled:cursor-not-allowed disabled:bg-[#1B0E38]/10 disabled:text-[#1B0E38]/50`}>
                    {busy ? <><LoaderCircle size={18} className="animate-spin" aria-hidden="true" />Creating…</>
                      : missing ? missing
                      : <>Create room <ArrowRight size={18} aria-hidden="true" /></>}
                  </button>
                </div>
              }>
              <div className="mt-4 grid gap-5 md:grid-cols-2 md:gap-8">
                {/* Left column: the basics */}
                <div className="space-y-5">
                  <div>
                    <label htmlFor="title" className="mb-2 block text-sm font-extrabold">Name your room</label>
                    <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="e.g. Saturday Night Showdown" className={field} />
                  </div>

                  {game.type === "bingo" && (
                    <div>
                      <p className="mb-2 text-sm font-extrabold">Board size</p>
                      <div className="grid grid-cols-3 gap-2">
                        {[3, 4, 5].map((n) => (
                          <button key={n} type="button" onClick={() => setSize(n)} aria-pressed={size === n}
                            className={`flex min-h-[4.5rem] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 py-2 text-sm font-extrabold transition-colors ${size === n ? "border-[#1B0E38] bg-[#1B0E38] text-[#F3D9A0]" : "border-dashed border-[#1B0E38]/30 hover:border-[#1B0E38]"} ${focusDark}`}>
                            <span aria-hidden="true" className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, width: n * 8 + (n - 1) * 2 }}>
                              {Array.from({ length: n * n }).map((_, i) => <span key={i} className="h-2 w-2 rounded-[2px] bg-current" />)}
                            </span>
                            {n} × {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {game.type === "quiz" && (
                    <p className="flex gap-3 rounded-2xl bg-[#FF5A7E]/15 p-4 text-sm font-medium leading-6 text-[#7a1230]">
                      <Sparkles size={18} className="mt-1 shrink-0" aria-hidden="true" />
                      Next up: type any topic and the AI quiz master writes your questions. Create the room now and we’ll plug them in.
                    </p>
                  )}
                </div>

                {/* Right column: the content lists */}
                {game.fields.length > 0 && (
                  <div className="space-y-4">
                    {game.fields.map((f) => (
                      <div key={f.key}>
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <label htmlFor={f.key} className="text-sm font-extrabold">{f.label}</label>
                          <button type="button" onClick={() => setText({ ...text, [f.key]: STARTERS[f.key].slice(0, f.key === "q" ? need : 99).join("\n") })}
                            className={`inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#F3D9A0] px-3 text-xs font-extrabold text-[#1B0E38] transition-colors hover:bg-[#FF5A7E] ${focusDark}`}>
                            <Sparkles size={14} aria-hidden="true" />Use starter ideas
                          </button>
                        </div>
                        <textarea id={f.key} rows={f.key === "q" ? 6 : game.fields.length > 1 ? 3 : 5} value={text[f.key] ?? ""} onChange={(e) => setText({ ...text, [f.key]: e.target.value })}
                          placeholder={f.hint} className={`${field} resize-none ${thinScroll}`} />
                        {f.key === "q" && (
                          <div className="mt-2">
                            <div className="h-2 overflow-hidden rounded-full bg-[#1B0E38]/10">
                              <div className={`h-full rounded-full transition-all duration-300 ${bingoCount === need ? "bg-[#4ADE80]" : "bg-[#FF5A7E]"}`}
                                style={{ width: `${Math.min(100, (bingoCount / need) * 100)}%` }} />
                            </div>
                            <p className={`mt-1 text-xs font-bold ${bingoCount === need ? "text-[#15803d]" : "text-[#1B0E38]/60"}`}>
                              {bingoCount} of {need} statements{bingoCount === need ? " ✓" : ""}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </PassTicket>
          </div>
        )}

        {/* ---------- 3. Room ready: share the pass ---------- */}
        {step === "created" && created && (
          <div className="stage">
            <div className="mb-5 text-center">
              <h1 className={heading}>Room’s open! <span className="text-[#F3D9A0]">Let’s go.</span></h1>
              <p className={`${hand} mt-2 -rotate-1 text-xl text-[#D9CFF0]`}>send it to the group chat</p>
            </div>

            <PassTicket label="Room pass" side="Admit all" className="max-w-3xl rotate-[0.6deg]"
              decor={
                <figure aria-hidden="true" className="absolute -left-36 -top-6 hidden w-28 -rotate-[9deg] bg-[#FBF4E6] p-2 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.7)] xl:block">
                  <div className="relative aspect-[4/5] bg-[#24124A]">
                    <Image src="/images/hero-toast.jpg" alt="" fill sizes="112px" className="object-cover" />
                  </div>
                  <figcaption className={`${hand} pt-1 text-center text-xl leading-none text-[#1B0E38]`}>cheers!</figcaption>
                </figure>
              }
              stub={
                <div className="grid gap-3 md:grid-cols-3">
                  <Link href={`/host/${created.roomCode}`} className={`${stubButton} bg-[#FF5A7E] text-[#1B0E38] hover:bg-[#F3D9A0] md:order-3`}>
                    Open your lobby <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                  <a href={`https://wa.me/?text=${encodeURIComponent(`Join my PingoGames room “${created.title}”: ${invite}`)}`} target="_blank" rel="noreferrer"
                    className={`${stubButton} bg-[#4ADE80] text-[#1B0E38] hover:brightness-95 md:order-1`}>
                    <MessageCircle size={18} aria-hidden="true" /> Share on WhatsApp
                  </a>
                  <button type="button" onClick={copy} aria-live="polite"
                    className={`${stubButton} border-2 border-[#1B0E38]/25 hover:border-[#1B0E38] md:order-2`}>
                    {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />} {copied ? "Copied!" : "Copy invite link"}
                  </button>
                </div>
              }>
              <div className="mt-4 grid items-center gap-5 md:grid-cols-[1fr_auto] md:gap-8">
                <div>
                  <p className="truncate text-center text-lg font-extrabold md:text-left">{created.title}</p>
                  <p className="mt-3 text-center text-sm font-extrabold md:text-left">Room code</p>

                  {created.roomCode.length === 8 ? (
                    <div role="text" aria-label={`Room code ${created.roomCode.split("").join(" ")}`}
                      className="mt-2 grid grid-cols-[repeat(4,1fr)_auto_repeat(4,1fr)] items-center gap-1.5 sm:gap-2">
                      {created.roomCode.split("").map((c, i) => (
                        <div key={i} className="contents">
                          {i === 4 && <span aria-hidden="true" className="px-0.5 text-xl font-black text-[#1B0E38]/30">–</span>}
                          <div aria-hidden="true" className="code-tile flex h-12 items-center justify-center rounded-xl bg-[#1B0E38] text-xl font-black text-[#F3D9A0] sm:h-14 sm:text-2xl">{c}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-center text-4xl font-black tracking-[0.15em] md:text-left">{created.roomCode}</p>
                  )}
                </div>

                <div className="mx-auto">
                  <div role="img" aria-label="QR code to join the room" className="w-fit rounded-2xl bg-white p-3 shadow-[0_10px_25px_-12px_rgba(27,14,56,0.5)]">
                    <QRCodeSVG value={invite} size={132} fgColor="#1B0E38" bgColor="#ffffff" />
                  </div>
                  <p className="mt-2 text-center text-xs font-bold text-[#1B0E38]/55">Scan to join</p>
                </div>
              </div>
            </PassTicket>
          </div>
        )}
      </div>
    </RoomPageShell>
  );
}