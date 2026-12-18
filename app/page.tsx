"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { animate, stagger } from "animejs";
import { Dices, Flame, Gamepad2, Hash, Menu, Play, Plus, Share2, Ticket, Trophy, Users, X, Zap } from "lucide-react";
import {
  useMotion, drop, riseOnScroll, burstFromElement,
  prefersReducedMotion, CONFETTI_COLORS,
} from "./lib/motion";
import { Arcade, Intro } from "../components/arcade";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3D9A0]";
const focusDark = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B0E38]";
const pill = `inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 font-bold transition-colors ${focus}`;
const hand = "font-[family-name:var(--font-hand)]";
const MAX_PLAYERS = 8;
const IDLE = "Who’s the lucky one?";

const headline = [
  { text: "Your room.", color: "text-[#FBF4E6]" },
  { text: "Your people.", color: "text-[#F3D9A0]" },
  { text: "Your game.", color: "text-[#FF5A7E]" },
];

const steps = [
  { title: "Open a room", text: "Pick your game, get a room code and you’re the host. Takes ten seconds.", src: "/images/step-host.svg", caption: "you’re the host", rotate: -3, Icon: Gamepad2 },
  { title: "Send the link", text: "Drop it in the group chat. Your friends join from any phone, no app and no sign-up.", src: "/images/step-relive.svg", caption: "get in here", rotate: 3, Icon: Share2 },
  { title: "Play. Win. Brag.", text: "Everyone plays live, the scores climb in real time and one legend takes the crown.", src: "/images/step-win.svg", caption: "winner winner", rotate: -2, Icon: Trophy },
];

const links = [
  { label: "Leaderboard", href: "/leaderboard", Icon: Trophy },
  { label: "Join a game", href: "/join", Icon: Users },
  { label: "Host a game", href: "/host", Icon: Gamepad2 },
];

const marqueeGames = [
  { label: "Bingo", Icon: Hash },
  { label: "Raffle draw", Icon: Ticket },
  { label: "Quiz battle", Icon: Zap },
  { label: "Truth or dare", Icon: Flame },
];

function Polaroid({ src, caption, sizes }: { src: string; caption: string; sizes: string }) {
  return (
    <figure className="bg-[#FBF4E6] p-2 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.7)]">
      <div className="relative aspect-[4/5] bg-[#24124A]">
        <Image src={src} alt="" fill sizes={sizes} className="object-cover" />
      </div>
      <figcaption className={`${hand} pt-1 text-center text-lg leading-none text-[#1B0E38] sm:text-2xl`}>{caption}</figcaption>
    </figure>
  );
}

export default function Home() {
  const [menu, setMenu] = useState(false);
  const [names, setNames] = useState(["Amaka", "Tobi", "Dayo", "Zainab"]);
  const [draft, setDraft] = useState("");
  const [shown, setShown] = useState(IDLE);
  const [result, setResult] = useState(""); // announced to screen readers once, when a draw ends
  const [winner, setWinner] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [drawing, setDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const winnerRef = useRef<HTMLParagraphElement>(null);
  const spin = useRef<gsap.core.Tween | null>(null);
  const energy = useRef(0); // the draw gives the 3D scene a nudge that follows the reel

  const scope = useMotion<HTMLElement>(() => {
    // Intro curtain is ~1.5s, so the hero waits about 1.1s
    gsap.fromTo(".ch",
      { yPercent: 100, autoAlpha: 0 },
      { yPercent: 0, autoAlpha: 1, duration: 0.6, stagger: 0.015, delay: 1.1, ease: "power3.out" });
    gsap.utils.toArray<HTMLElement>(".hero-polaroid").forEach((el, i) =>
      drop(el, Number(el.dataset.rotate), { delay: 1.4 + i * 0.1 }));
    gsap.fromTo(".draw-card", { y: 40, scale: 0.95, autoAlpha: 0 },
      { y: 0, scale: 1, autoAlpha: 1, duration: 0.7, delay: 1.3, ease: "power3.out" });

    gsap.to(".marquee", { xPercent: -50, duration: 40, ease: "none", repeat: -1 });

    gsap.utils.toArray<HTMLElement>(".step").forEach((step) => {
      const photo = step.querySelector<HTMLElement>(".step-photo")!;
      const scrollTrigger = { trigger: step, start: "top 80%", once: true };
      drop(photo, Number(photo.dataset.rotate), { scrollTrigger });
      riseOnScroll(step.querySelectorAll(".step-text > *"), step);
    });
    riseOnScroll(".cta > *", ".cta");
  });

  // Three.js: game pieces (balls, dice, chips) drifting behind the hero
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion()) return;
    let cancelled = false;
    let cleanup = () => {};

    import("three").then((THREE) => {
      if (cancelled) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      } catch {
        return; // no WebGL: the page still works without the 3D layer
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
      camera.position.z = 14;
      scene.add(new THREE.AmbientLight(0xffffff, 1.4));
      const light = new THREE.DirectionalLight(0xffffff, 2.2);
      light.position.set(4, 6, 8);
      scene.add(light);

      const small = window.innerWidth < 640;
      const material = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.3, transparent: true, opacity: 0.85 });
      const shapes = [
        { geometry: new THREE.SphereGeometry(0.28, 16, 12), count: small ? 10 : 20 }, // bingo balls
        { geometry: new THREE.BoxGeometry(0.42, 0.42, 0.42), count: small ? 9 : 18 }, // dice
        { geometry: new THREE.TorusGeometry(0.22, 0.09, 10, 20), count: small ? 10 : 20 }, // chips
      ];
      const layers = shapes.map(({ geometry, count }, s) => {
        const mesh = new THREE.InstancedMesh(geometry, material, count);
        const pieces = Array.from({ length: count }, (_, i) => {
          mesh.setColorAt(i, new THREE.Color(CONFETTI_COLORS[(i + s) % CONFETTI_COLORS.length]));
          return {
            x: gsap.utils.random(-12, 12), y: gsap.utils.random(-10, 10), z: gsap.utils.random(-8, 3),
            speed: gsap.utils.random(0.22, 0.7), size: gsap.utils.random(0.6, 1.3),
          };
        });
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        scene.add(mesh);
        return { mesh, geometry, pieces };
      });

      const resize = () => {
        const { clientWidth: w, clientHeight: h } = canvas;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      const observer = new ResizeObserver(resize);
      observer.observe(canvas);

      let px = 0;
      const onMove = (e: PointerEvent) => { px = e.clientX / window.innerWidth - 0.5; };
      window.addEventListener("pointermove", onMove);

      const dummy = new THREE.Object3D();
      let last = 0;
      let t = 0;
      const render = (now: number) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        energy.current = Math.max(0, energy.current - dt * 0.35); // time-based, same on 60Hz and 120Hz
        t += dt * (0.8 + energy.current * 3);
        layers.forEach(({ mesh, pieces }) => {
          pieces.forEach((p, i) => {
            dummy.position.set(p.x + Math.sin(t * p.speed + i), ((p.y + t * p.speed + 10) % 20) - 10, p.z);
            dummy.rotation.set(t * p.speed + i, t * p.speed * 1.2, i);
            dummy.scale.setScalar(p.size);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
          });
          mesh.instanceMatrix.needsUpdate = true;
        });
        camera.position.x += (px * 2 - camera.position.x) * 0.03;
        camera.lookAt(0, 0, 0);
        renderer.render(scene, camera);
      };
      // Pause when scrolled away, to save phone battery
      const visible = new IntersectionObserver(([entry]) =>
        renderer.setAnimationLoop(entry.isIntersecting ? render : null));
      visible.observe(canvas);

      cleanup = () => {
        renderer.setAnimationLoop(null);
        observer.disconnect();
        visible.disconnect();
        window.removeEventListener("pointermove", onMove);
        layers.forEach(({ mesh, geometry }) => { geometry.dispose(); mesh.dispose(); });
        material.dispose();
        renderer.dispose();
      };
    });

    return () => { cancelled = true; cleanup(); };
  }, []);

  useEffect(() => () => { spin.current?.kill(); }, []);

  const addName = (e: FormEvent) => {
    e.preventDefault();
    const name = draft.trim();
    if (!name || drawing) return;
    if (names.length >= MAX_PLAYERS) return setError(`Room’s full, ${MAX_PLAYERS} players max.`);
    if (names.some((n) => n.toLowerCase() === name.toLowerCase())) return setError(`${name} is already in.`);
    setError("");
    setNames([...names, name]);
    setDraft("");
    if (!prefersReducedMotion())
      requestAnimationFrame(() => animate(".chip:last-child", { scale: [0.6, 1], ease: "outBack", duration: 350 }));
  };

  const removeName = (name: string) => {
    if (drawing) return;
    setNames(names.filter((n) => n !== name));
    setError("");
    if (winner === name) { setWinner(null); setShown(IDLE); }
  };

  // Demo only. Real draws will be picked on the server.
  const draw = () => {
    if (names.length < 2) return;
    const win = Math.floor(Math.random() * names.length);
    const finish = () => {
      setShown(names[win]);
      setWinner(names[win]);
      setResult(`${names[win]} wins!`);
      setDrawing(false);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.([30, 40, 60]);
      if (winnerRef.current) {
        if (!prefersReducedMotion())
          animate(winnerRef.current, { scale: [1.3, 1], ease: "outBack", duration: 500 });
        burstFromElement(winnerRef.current, 30);
      }
    };
    setError("");
    setWinner(null);
    setResult("");
    if (prefersReducedMotion()) return finish();
    setDrawing(true);
    energy.current = 1;
    animate(".chip", { translateY: [0, -6, 0], delay: stagger(40), duration: 300 });
    const reel = { i: 0 };
    let lastTick = -1;
    spin.current = gsap.to(reel, {
      i: names.length * 4 + win,
      duration: 2.4,
      ease: "power3.out",
      onUpdate: () => {
        const step = Math.floor(reel.i);
        if (step === lastTick) return;
        lastTick = step;
        setShown(names[step % names.length]);
        navigator.vibrate?.(8); // tiny tick on every name, felt on phones
      },
      onComplete: finish,
    });
  };

  return (
    <main ref={scope} className="min-h-screen overflow-x-clip bg-[#1B0E38] font-[family-name:var(--font-display)] text-[#FBF4E6]">
      <Intro />
      <nav className="relative z-50 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-6 lg:px-12 2xl:max-w-[90rem]">
        <Link href="/" className={`flex items-center gap-2 text-2xl font-extrabold tracking-tight ${focus}`}>
          <Dices size={26} className="text-[#FF5A7E]" aria-hidden="true" />
          <span>pingogames<span className="text-[#FF5A7E]">.</span></span>
        </Link>
        <div className="hidden gap-8 text-sm font-bold md:flex">
          {links.map(({ label, href, Icon }) => (
            <Link key={href} href={href} className={`inline-flex items-center gap-2 hover:text-[#F3D9A0] ${focus}`}>
              <Icon size={16} aria-hidden="true" />{label}
            </Link>
          ))}
        </div>
        <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu"
          className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/20 md:hidden ${focus}`}>
          {menu ? <X size={22} /> : <Menu size={22} />}
        </button>
        {menu && (
          <div className="absolute inset-x-5 top-full flex flex-col rounded-2xl bg-[#24124A] p-3 shadow-2xl md:hidden">
            {links.map(({ label, href, Icon }) => (
              <Link key={href} href={href} className={`flex items-center gap-3 rounded-xl px-4 py-4 font-bold ${focus}`}>
                <Icon size={18} className="text-[#F3D9A0]" aria-hidden="true" />{label}
              </Link>
            ))}
          </div>
        )}
      </nav>

      <section className="relative">
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-70" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-6 sm:px-6 sm:pb-24 lg:grid-cols-2 lg:gap-20 lg:px-12 lg:pt-16 2xl:max-w-[90rem]">
          {/* Hero copy: everything is centered in its column, including the buttons */}
          <div className="flex min-w-0 flex-col items-center text-center">
            <h1 aria-label="Your room. Your people. Your game."
              className="text-[clamp(2.75rem,11vw,5rem)] font-extrabold leading-[1] tracking-[-0.04em] lg:text-[clamp(3.25rem,5.5vw,6rem)]">
              {headline.map((line) => (
                <span key={line.text} aria-hidden="true" className={`block overflow-hidden pb-2 ${line.color}`}>
                  {line.text.split("").map((c, i) => (
                    <span key={i} className="ch inline-block whitespace-pre">{c}</span>
                  ))}
                </span>
              ))}
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-[#D9CFF0] sm:text-lg sm:leading-8">
              Bingo, raffle draws, quiz battles and truth or dare. Invite your friends and play from your phones.
            </p>
            <div className="mt-8 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row sm:justify-center">
              <Link href="/host" className={`${pill} w-full max-w-xs bg-[#FF5A7E] text-[#1B0E38] hover:bg-[#F3D9A0] sm:w-auto`}>
                <Gamepad2 size={20} aria-hidden="true" />Host a game
              </Link>
              <Link href="/join" className={`${pill} w-full max-w-xs border-2 border-white/25 hover:border-[#F3D9A0] sm:w-auto`}>
                <Users size={20} aria-hidden="true" />Join your friends
              </Link>
            </div>
          </div>

          <div className="relative mx-auto my-8 w-full max-w-[22rem] sm:max-w-[24rem] 2xl:max-w-[28rem]">
            <div data-rotate="-9" className="hero-polaroid absolute -left-3 -top-14 w-[38%] sm:-left-16">
              <Polaroid src="/images/hero-friends.jpg" caption="the gang" sizes="160px" />
            </div>
            <div data-rotate="9" className="hero-polaroid absolute -right-3 -top-16 w-[32%] sm:-right-14">
              <Polaroid src="/images/hero-toast.jpg" caption="cheers!" sizes="140px" />
            </div>

            <div className="draw-card relative mt-16 bg-[#FBF4E6] p-5 text-[#1B0E38] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-2xl font-extrabold">
                  <Ticket size={24} className="text-[#FF5A7E]" aria-hidden="true" />Try a raffle draw
                </h2>
                <span className="text-sm font-bold text-[#1B0E38]/60">{names.length}/{MAX_PLAYERS}</span>
              </div>
              <div className="my-4 flex h-28 items-center justify-center overflow-hidden border-y-2 border-dashed border-[#1B0E38]/25">
                <p ref={winnerRef} className="max-w-full truncate px-2 text-center text-3xl font-extrabold text-[#FF5A7E]">{shown}</p>
              </div>
              {/* Announced once per draw, not on every reel tick */}
              <p aria-live="polite" className="sr-only">{result}</p>
              <ul className="flex flex-wrap gap-2">
                {names.map((n) => (
                  <li key={n} className={`chip flex max-w-full items-center rounded-full py-0.5 pl-3 pr-0.5 text-sm font-bold transition-colors ${winner === n ? "bg-[#FF5A7E] text-[#1B0E38]" : "bg-[#F3D9A0]"}`}>
                    <span className="truncate">{n}</span>
                    <button type="button" onClick={() => removeName(n)} disabled={drawing} aria-label={`Remove ${n}`}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-[#1B0E38]/15 disabled:opacity-40 ${focusDark}`}>
                      <X size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
              <form onSubmit={addName} className="mt-3 flex gap-2">
                <input value={draft} onChange={(e) => { setDraft(e.target.value); setError(""); }} maxLength={14}
                  aria-label="Add a name" aria-invalid={Boolean(error)} placeholder="Add a friend"
                  className={`min-w-0 flex-1 rounded-full border-2 bg-transparent px-4 text-base ${error ? "border-[#FF5A7E]" : "border-[#1B0E38]/20"} ${focusDark}`} />
                <button type="submit" aria-label="Add name" disabled={drawing}
                  className={`flex h-11 w-11 items-center justify-center rounded-full bg-[#1B0E38] text-[#FBF4E6] disabled:opacity-40 ${focusDark}`}>
                  <Plus size={20} />
                </button>
              </form>
              <p role="alert" className="mt-2 min-h-5 text-sm font-bold text-[#c2264b]">{error}</p>
              <button type="button" onClick={draw} disabled={drawing || names.length < 2}
                className={`${pill} mt-1 w-full bg-[#8F6BFF] text-[#1B0E38] disabled:opacity-60 ${focusDark}`}>
                <Dices size={20} aria-hidden="true" />
                {drawing ? "Drawing…" : names.length < 2 ? "Add at least 2 players" : winner ? "Draw again" : "Draw a winner"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div aria-hidden="true" className="-rotate-2 scale-105 overflow-hidden bg-[#F3D9A0] py-4 text-[#1B0E38]">
        <div className="marquee flex w-max whitespace-nowrap">
          {[0, 1].map((k) => (
            <span key={k} className="flex items-center gap-8 pr-8 text-2xl font-extrabold">
              {marqueeGames.map(({ label, Icon }) => (
                <span key={label} className="flex items-center gap-3">
                  <Icon size={22} className="text-[#FF5A7E]" strokeWidth={2.5} />{label}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <Arcade />

      <section className="bg-[#24124A] px-5 py-20 sm:px-6 sm:py-24 lg:px-12">
        <h2 className="mx-auto mb-16 max-w-2xl text-center text-[clamp(2rem,7vw,3.5rem)] font-extrabold leading-[1.02] tracking-tight">
          From “what should we play?” to the winner’s podium in three steps.
        </h2>
        <ol className="mx-auto grid max-w-6xl gap-20 md:grid-cols-3 md:gap-10">
          {steps.map(({ title, text, src, caption, rotate, Icon }, i) => (
            <li key={title} className="step text-center">
              <div className="step-photo mx-auto max-w-[17rem]" data-rotate={rotate}>
                <Polaroid src={src} caption={caption} sizes="272px" />
              </div>
              <div className="step-text mt-8">
                <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F3D9A0] text-[#1B0E38]">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <h3 className="text-3xl font-extrabold">{i + 1}. {title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-[#D9CFF0]">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="relative isolate overflow-hidden px-5 py-28 text-center sm:py-36">
        <Image src="/images/cta-bg.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover opacity-30" />
        <div className="cta">
          <h2 className="text-[clamp(2.75rem,10vw,5rem)] font-extrabold leading-none tracking-tight">Your friends are waiting.</h2>
          <p className="mx-auto mt-4 max-w-md text-lg text-[#D9CFF0]">Open a room, send the link and let the games begin.</p>
          <div className="mt-8">
            <Link href="/host" className={`${pill} bg-[#FF5A7E] text-[#1B0E38] hover:bg-[#F3D9A0]`}>
              Start a room <Play size={18} fill="currentColor" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 px-5 py-8 text-center text-sm text-[#B7AAD6]">
        pingogames. Game night, wherever your people are.
      </footer>
    </main>
  );
}