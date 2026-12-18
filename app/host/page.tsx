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

const GAMES: { type: GameType; name: string; tagline: string; Icon: LucideIcon; color: string; fields: Field[] }[] = [
  { type: "bingo", name: "Bingo", tagline: "Live number calls, your own cards.", Icon: Hash, color: "#8F6BFF",
    fields: [{ key: "q", label: "Bingo statements", hint: "One per line" }] },
  { type: "raffle", name: "Raffle draw", tagline: "Spin the 3D wheel, crown a winner.", Icon: Ticket, color: "#F3D9A0",
    fields: [{ key: "prize", label: "Prizes (optional)", hint: "One per line" }] },
  { type: "quiz", name: "Quiz battle", tagline: "Timed trivia, live scores.", Icon: Zap, color: "#FF5A7E", fields: [] },
  { type: "truth_or_dare", name: "Truth or dare", tagline: "Flip the card. No hiding.", Icon: Flame, color: "#FF9F5A",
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

const input = "w-full rounded-2xl border border-white/15 bg-[#1B0E38] px-4 py-3 text-base text-white outline-none placeholder:text-white/30 focus:border-[#F3D9A0]";
const lines = (text = "") => text.split("\n").map((l) => l.trim()).filter(Boolean);

type Created = { title: string; roomCode: string; gameType: GameType };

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
    gsap.fromTo(".stage", { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: "power3.out" });
    gsap.fromTo(".pick-card", { y: 50, rotationX: -40, autoAlpha: 0, transformPerspective: 700 },
      { y: 0, rotationX: 0, autoAlpha: 1, duration: 0.8, stagger: 0.1, ease: "back.out(1.5)" });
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
        {step === "pick" && (
          <div className="stage">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F3D9A0]">You’re the host</p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight sm:text-5xl">What are we playing?</h1>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {GAMES.map((g) => (
                <button key={g.type} type="button" onClick={() => { setGame(g); setStep("setup"); }}
                  className="pick-card min-h-40 rounded-[1.75rem] p-5 text-left text-[#1B0E38] shadow-xl transition-transform active:scale-95 sm:hover:-translate-y-1 sm:hover:rotate-1"
                  style={{ background: g.color }}>
                  <g.Icon size={30} aria-hidden="true" />
                  <span className="mt-6 block text-3xl font-extrabold">{g.name}</span>
                  <span className="mt-1 block font-medium">{g.tagline}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "setup" && (
          <div className="stage">
            <button type="button" onClick={() => setStep("pick")} className="mb-5 flex items-center gap-2 text-sm font-bold text-[#D9CFF0]">
              <ArrowLeft size={16} /> Change game
            </button>
            <h1 className="flex items-center gap-3 text-4xl font-extrabold sm:text-5xl">
              <game.Icon size={36} style={{ color: game.color }} aria-hidden="true" />{game.name}
            </h1>
            <PartyCard className="mt-6 space-y-6">
              <div>
                <label htmlFor="title" className="mb-2 block text-sm font-bold">Name your room</label>
                <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="e.g. Saturday Night Showdown" className={input} />
              </div>

              {game.type === "bingo" && (
                <div className="grid grid-cols-3 gap-2">
                  {[3, 4, 5].map((n) => (
                    <button key={n} type="button" onClick={() => setSize(n)}
                      className={`rounded-2xl border py-3 font-extrabold ${size === n ? "border-[#F3D9A0] bg-[#F3D9A0]/15 text-[#F3D9A0]" : "border-white/15"}`}>
                      {n} × {n}
                    </button>
                  ))}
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
                      className="text-xs font-bold text-[#C7B5FF]">Use starter ideas</button>
                  </div>
                  <textarea id={f.key} rows={f.key === "q" ? 8 : 4} value={text[f.key] ?? ""} onChange={(e) => setText({ ...text, [f.key]: e.target.value })}
                    placeholder={f.hint} className={`${input} resize-none`} />
                  {f.key === "q" && <p className="mt-1 text-xs text-[#B7AAD6]">{bingoCount} of {need} statements</p>}
                </div>
              ))}

              {error && <p role="alert" className="rounded-xl border border-red-300/25 bg-red-400/10 p-3 text-sm text-red-100">{error}</p>}
              <button type="button" onClick={create} disabled={!canCreate || busy}
                className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#FF5A7E] font-extrabold text-[#1B0E38] transition-transform active:scale-95 disabled:opacity-50">
                {busy ? <LoaderCircle size={18} className="animate-spin" /> : <ArrowRight size={18} />} Create room
              </button>
            </PartyCard>
          </div>
        )}

        {step === "created" && created && (
          <div className="stage text-center">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F3D9A0]">Room ready</p>
            <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">{created.title}</h1>
            <PartyCard className="mx-auto mt-8 max-w-md">
              <p className="text-xs font-bold uppercase tracking-widest text-[#B7AAD6]">Room code</p>
              <p className="mt-2 text-5xl font-black tracking-[0.15em] text-[#F3D9A0]">{created.roomCode}</p>
              <div className="mx-auto mt-6 w-fit rounded-2xl bg-[#FBF4E6] p-3"><QRCodeSVG value={invite} size={160} /></div>
              <div className="mt-6 grid gap-3">
                <a href={`https://wa.me/?text=${encodeURIComponent(`Join my PingoGames room “${created.title}”: ${invite}`)}`} target="_blank" rel="noreferrer"
                  className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#4ADE80] font-extrabold text-[#1B0E38]">
                  <MessageCircle size={18} /> Share on WhatsApp
                </a>
                <button type="button" onClick={copy} className="flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-white/25 font-bold">
                  {copied ? <Check size={18} /> : <Copy size={18} />} {copied ? "Copied!" : "Copy invite link"}
                </button>
                <Link href={`/host/${created.roomCode}`} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#F3D9A0] font-extrabold text-[#1B0E38]">
                  Open your lobby <ArrowRight size={18} />
                </Link>
              </div>
            </PartyCard>
          </div>
        )}
      </div>
    </RoomPageShell>
  );
}