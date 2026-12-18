"use client";

import { useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, ArrowRight, Check, Copy, Flame, Hash, LoaderCircle, MessageCircle, Sparkles, Ticket, Zap, type LucideIcon } from "lucide-react";
import { PartyCard, RoomPageShell } from "../../components/multiplayer/RoomPageShell";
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

// Shared styles, matching the homepage
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3D9A0]";
const input = `w-full rounded-2xl border-2 border-white/15 bg-[#1B0E38] px-4 py-3 text-base text-[#FBF4E6] placeholder:text-[#B7AAD6]/70 focus:border-[#F3D9A0] ${focus}`;
const action = `flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-6 font-extrabold transition-transform active:scale-[0.98] ${focus}`;
const eyebrow = "text-xs font-black uppercase tracking-[0.2em] text-[#F3D9A0]";
const lines = (text = "") => text.split("\n").map((l) => l.trim()).filter(Boolean);

type Created = { title: string; roomCode: string; gameType: GameType };

function Stepper({ index }: { index: number }) {
  return (
    <ol aria-label="Progress" className="mb-8 flex flex-wrap items-center gap-2 text-xs font-bold">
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
    // Light entrance: a short rise and fade, no 3D tilt
    gsap.fromTo(".stage", { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, ease: "power3.out" });
    if (step === "pick")
      gsap.fromTo(".pick-card", { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.06, ease: "power3.out" });
    if (step === "created") partyPoppers();
  }, [step]);

  const need = size * size;
  const bingoCount = lines(text.q).length;
  const canCreate = title.trim().length >= 2 && (game.type !== "bingo" || bingoCount === need);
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

  return (
    <RoomPageShell narrow>
      <div ref={scope}>
        <Stepper index={step === "pick" ? 0 : step === "setup" ? 1 : 2} />

        {step === "pick" && (
          <div className="stage">
            <p className={eyebrow}>You’re the host</p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">What are we playing?</h1>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {GAMES.map((g) => (
                <button key={g.type} type="button" onClick={() => { setGame(g); setStep("setup"); }}
                  className={`pick-card min-h-44 rounded-[1.75rem] p-5 text-left shadow-xl transition-transform active:scale-[0.98] sm:hover:-translate-y-1 ${g.dark ? "border border-white/15 text-[#FBF4E6]" : "text-[#1B0E38]"} ${focus}`}
                  style={{ background: g.color }}>
                  <span className={`flex h-12 w-12 items-center justify-center rounded-full ${g.dark ? "bg-[#FBF4E6] text-[#24124A]" : "bg-[#1B0E38] text-[#FBF4E6]"}`}>
                    <g.Icon size={22} aria-hidden="true" />
                  </span>
                  <span className="mt-5 block text-3xl font-extrabold tracking-tight">{g.name}</span>
                  <span className={`mt-1 block font-medium ${g.dark ? "text-[#D9CFF0]" : ""}`}>{g.tagline}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "setup" && (
          <div className="stage">
            <button type="button" onClick={() => setStep("pick")}
              className={`mb-5 inline-flex min-h-11 items-center gap-2 rounded-full pr-3 text-sm font-bold text-[#D9CFF0] hover:text-[#F3D9A0] ${focus}`}>
              <ArrowLeft size={16} aria-hidden="true" /> Change game
            </button>
            <h1 className="flex items-center gap-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[#1B0E38]" style={{ background: game.accent }}>
                <game.Icon size={24} aria-hidden="true" />
              </span>
              {game.name}
            </h1>
            <PartyCard className="mt-6 space-y-6">
              <div>
                <label htmlFor="title" className="mb-2 block text-sm font-bold">Name your room</label>
                <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="e.g. Saturday Night Showdown" className={input} />
              </div>

              {game.type === "bingo" && (
                <div>
                  <p className="mb-2 text-sm font-bold">Board size</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[3, 4, 5].map((n) => (
                      <button key={n} type="button" onClick={() => setSize(n)} aria-pressed={size === n}
                        className={`min-h-12 rounded-2xl border-2 py-3 font-extrabold transition-colors ${size === n ? "border-[#F3D9A0] bg-[#F3D9A0] text-[#1B0E38]" : "border-white/15 hover:border-white/40"} ${focus}`}>
                        {n} × {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {game.type === "quiz" && (
                <p className="flex gap-3 rounded-2xl bg-[#FF5A7E]/10 p-4 text-sm leading-6 text-[#FFB5C4]">
                  <Sparkles size={18} className="mt-1 shrink-0" aria-hidden="true" />
                  Next up: type any topic and the AI quiz master writes your questions. Create the room now and we’ll plug them in.
                </p>
              )}

              {game.fields.map((f) => (
                <div key={f.key}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label htmlFor={f.key} className="text-sm font-bold">{f.label}</label>
                    <button type="button" onClick={() => setText({ ...text, [f.key]: STARTERS[f.key].slice(0, f.key === "q" ? need : 99).join("\n") })}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[#F3D9A0] hover:bg-white/10 ${focus}`}>
                      <Sparkles size={14} aria-hidden="true" />Use starter ideas
                    </button>
                  </div>
                  <textarea id={f.key} rows={f.key === "q" ? 8 : 4} value={text[f.key] ?? ""} onChange={(e) => setText({ ...text, [f.key]: e.target.value })}
                    placeholder={f.hint} className={`${input} resize-none`} />
                  {f.key === "q" && (
                    <p className={`mt-1 text-xs font-bold ${bingoCount === need ? "text-[#4ADE80]" : "text-[#B7AAD6]"}`}>
                      {bingoCount} of {need} statements{bingoCount === need ? " ✓" : ""}
                    </p>
                  )}
                </div>
              ))}

              {error && <p role="alert" className="rounded-2xl border border-[#FF5A7E]/40 bg-[#FF5A7E]/10 p-3 text-sm font-medium text-[#FFB5C4]">{error}</p>}
              <button type="button" onClick={create} disabled={!canCreate || busy}
                className={`${action} min-h-14 bg-[#FF5A7E] text-[#1B0E38] hover:bg-[#F3D9A0] disabled:opacity-50`}>
                {busy ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
                {busy ? "Creating…" : "Create room"}
              </button>
            </PartyCard>
          </div>
        )}

        {step === "created" && created && (
          <div className="stage text-center">
            <p className={eyebrow}>Room ready</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">{created.title}</h1>
            <PartyCard className="mx-auto mt-8 max-w-md">
              <p className="text-xs font-bold uppercase tracking-widest text-[#B7AAD6]">Room code</p>
              <div className="my-3 border-y-2 border-dashed border-white/20 py-4">
                <p className="text-5xl font-black tracking-[0.15em] text-[#F3D9A0]">{created.roomCode}</p>
              </div>
              <div role="img" aria-label="QR code to join the room" className="mx-auto mt-5 w-fit rounded-2xl bg-[#FBF4E6] p-3">
                <QRCodeSVG value={invite} size={160} />
              </div>
              <div className="mt-6 grid gap-3">
                <a href={`https://wa.me/?text=${encodeURIComponent(`Join my PingoGames room “${created.title}”: ${invite}`)}`} target="_blank" rel="noreferrer"
                  className={`${action} bg-[#4ADE80] text-[#1B0E38] hover:brightness-95`}>
                  <MessageCircle size={18} aria-hidden="true" /> Share on WhatsApp
                </a>
                <button type="button" onClick={copy} aria-live="polite" className={`${action} border-2 border-white/25 hover:border-[#F3D9A0]`}>
                  {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />} {copied ? "Copied!" : "Copy invite link"}
                </button>
                <Link href={`/host/${created.roomCode}`} className={`${action} bg-[#F3D9A0] text-[#1B0E38] hover:bg-[#FF5A7E]`}>
                  Open your lobby <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </div>
            </PartyCard>
          </div>
        )}
      </div>
    </RoomPageShell>
  );
}