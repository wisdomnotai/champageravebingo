"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { animate, stagger } from "animejs";
import { ArrowUpRight, Menu, Plus, Star, X } from "lucide-react";
import {
  useMotion, drop, riseOnScroll, burstFromElement, partyPoppers,
  prefersReducedMotion, CONFETTI_COLORS,
} from "./lib/motion";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3D9A0]";
const pill = `inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 font-bold transition-colors ${focus}`;
const hand = "font-[family-name:var(--font-hand)]";

const headline = [
  { text: "Your room.", color: "text-[#FBF4E6]" },
  { text: "Your people.", color: "text-[#F3D9A0]" },
  { text: "Your game.", color: "text-[#FF5A7E]" },
];

const games = [
  { name: "Raffle draw", text: "Add your people, hit draw and watch the names fly until one lucky winner lands.", tag: "Pick a winner", bg: "bg-[#FF5A7E] text-[#1B0E38]" },
  { name: "Quiz night", text: "Everyone answers on their own phone. Fast and correct answers climb the board.", tag: "Battle for points", bg: "bg-[#F3D9A0] text-[#1B0E38]" },
  { name: "AI quiz master", text: "Type any topic and get a fresh set of questions made for your crowd.", tag: "Coming soon", bg: "bg-[#8F6BFF] text-[#1B0E38]" },
];

const steps = [
  { title: "Create a room", text: "Pick a game and get your room code.", src: "/images/step-host.jpg", caption: "you’re the host", rotate: -3 },
  { title: "Invite your friends", text: "Share the link. They join from any phone.", src: "/images/step-relive.jpg", caption: "get in here", rotate: 3 },
  { title: "Play and win", text: "Play live together and crown a winner.", src: "/images/step-win.jpg", caption: "winner winner", rotate: -2 },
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
  const [shown, setShown] = useState("Who wins?");
  const [drawing, setDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const winnerRef = useRef<HTMLParagraphElement>(null);
  const spin = useRef<gsap.core.Tween | null>(null);
  const energy = useRef(0); // the draw button kicks the 3D scene

  const scope = useMotion<HTMLElement>(() => {
    gsap.fromTo(".ch",
      { yPercent: 120, rotationX: -90, autoAlpha: 0 },
      { yPercent: 0, rotationX: 0, autoAlpha: 1, duration: 0.9, stagger: 0.025, ease: "back.out(1.7)" });
    gsap.utils.toArray<HTMLElement>(".hero-polaroid").forEach((el, i) =>
      drop(el, Number(el.dataset.rotate), { delay: 0.5 + i * 0.15 }));
    gsap.fromTo(".draw-card", { y: 80, scale: 0.85, autoAlpha: 0 },
      { y: 0, scale: 1, autoAlpha: 1, duration: 1, delay: 0.4, ease: "back.out(1.5)" });

    // Marquee leans with scroll speed
    gsap.to(".marquee", { xPercent: -50, duration: 24, ease: "none", repeat: -1 });
    const skew = gsap.quickTo(".marquee", "skewX", { duration: 0.4 });
    ScrollTrigger.create({ onUpdate: (s) => skew(gsap.utils.clamp(-18, 18, s.getVelocity() / -100)) });
    ScrollTrigger.addEventListener("scrollEnd", () => skew(0));

    // Game cards stack, the one underneath sinks back
    const items = gsap.utils.toArray<HTMLElement>(".game");
    items.slice(0, -1).forEach((item, i) => {
      gsap.to(item.firstElementChild, {
        scale: 0.9, rotation: i % 2 ? 3 : -3, ease: "none",
        scrollTrigger: { trigger: items[i + 1], start: "top bottom", end: "top 25%", scrub: true },
      });
    });

    gsap.utils.toArray<HTMLElement>(".step").forEach((step) => {
      const photo = step.querySelector<HTMLElement>(".step-photo")!;
      const scrollTrigger = { trigger: step, start: "top 80%", once: true };
      drop(photo, Number(photo.dataset.rotate), { scrollTrigger });
      riseOnScroll(step.querySelectorAll(".step-text > *"), step);
    });
    riseOnScroll(".cta > *", ".cta");
  });

  // Three.js: tumbling party pieces behind the hero, loaded after the page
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
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
      camera.position.z = 14;
      scene.add(new THREE.AmbientLight(0xffffff, 1.4));
      const light = new THREE.DirectionalLight(0xffffff, 2.5);
      light.position.set(4, 6, 8);
      scene.add(light);

      const count = window.innerWidth < 640 ? 45 : 90;
      const geometry = new THREE.TorusGeometry(0.22, 0.1, 10, 24);
      const material = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.4 });
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      const pieces = Array.from({ length: count }, (_, i) => {
        mesh.setColorAt(i, new THREE.Color(CONFETTI_COLORS[i % CONFETTI_COLORS.length]));
        return {
          x: gsap.utils.random(-12, 12), y: gsap.utils.random(-10, 10), z: gsap.utils.random(-8, 3),
          speed: gsap.utils.random(0.3, 1), size: gsap.utils.random(0.5, 1.4),
        };
      });
      scene.add(mesh);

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
        energy.current *= 0.97;
        t += dt * (1 + energy.current * 8);
        pieces.forEach((p, i) => {
          dummy.position.set(p.x + Math.sin(t * p.speed + i), ((p.y + t * p.speed + 10) % 20) - 10, p.z);
          dummy.rotation.set(t * p.speed + i, t * p.speed * 1.4, i);
          dummy.scale.setScalar(p.size);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
        camera.position.x += (px * 4 - camera.position.x) * 0.04;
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
        geometry.dispose();
        material.dispose();
        mesh.dispose();
        renderer.dispose();
      };
    });

    return () => { cancelled = true; cleanup(); };
  }, []);

  useEffect(() => () => { spin.current?.kill(); }, []);

  const addName = (e: FormEvent) => {
    e.preventDefault();
    const name = draft.trim();
    if (!name || drawing || names.includes(name) || names.length >= 8) return;
    setNames([...names, name]);
    setDraft("");
    if (!prefersReducedMotion())
      requestAnimationFrame(() => animate(".chip:last-child", { scale: [0, 1], ease: "outElastic(1, .5)", duration: 700 }));
  };

  // Demo only. Real draws will be picked on the server.
  const draw = () => {
    const win = Math.floor(Math.random() * names.length);
    const finish = () => {
      setShown(names[win]);
      setDrawing(false);
      if (winnerRef.current) {
        if (!prefersReducedMotion())
          animate(winnerRef.current, { scale: [1.7, 1], rotate: [-8, 0], ease: "outElastic(1, .4)", duration: 900 });
        burstFromElement(winnerRef.current, 50);
        partyPoppers();
      }
    };
    if (prefersReducedMotion()) return finish();
    setDrawing(true);
    energy.current = 1;
    animate(".chip", { translateY: [0, -10, 0], delay: stagger(60), duration: 450 });
    const reel = { i: 0 };
    spin.current = gsap.to(reel, {
      i: names.length * 6 + win,
      duration: 3,
      ease: "power4.out",
      onUpdate: () => setShown(names[Math.floor(reel.i) % names.length]),
      onComplete: finish,
    });
  };

  const links = [["Leaderboard", "/leaderboard"], ["Join a game", "/join"], ["Host a game", "/host"]];

  return (
    <main ref={scope} className="min-h-screen overflow-x-clip bg-[#1B0E38] font-[family-name:var(--font-display)] text-[#FBF4E6]">
      <nav className="relative z-50 mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
        <Link href="/" className={`text-2xl font-extrabold tracking-tight ${focus}`}>
          zumagames<span className="text-[#FF5A7E]">.</span>
        </Link>
        <div className="hidden gap-8 text-sm font-bold md:flex">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className={`hover:text-[#F3D9A0] ${focus}`}>{label}</Link>
          ))}
        </div>
        <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu"
          className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/20 md:hidden ${focus}`}>
          {menu ? <X size={22} /> : <Menu size={22} />}
        </button>
        {menu && (
          <div className="absolute inset-x-5 top-full flex flex-col rounded-2xl bg-[#24124A] p-3 shadow-2xl md:hidden">
            {links.map(([label, href]) => (
              <Link key={href} href={href} className={`rounded-xl px-4 py-4 font-bold ${focus}`}>{label}</Link>
            ))}
          </div>
        )}
      </nav>

      <section className="relative">
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 pb-24 pt-8 lg:grid-cols-2 lg:pt-16">
          <div>
            <h1 aria-label="Your room. Your people. Your game."
              className="text-[clamp(3rem,12vw,6rem)] font-extrabold leading-[0.95] tracking-[-0.04em] lg:text-[clamp(3.5rem,6vw,6rem)]">
              {headline.map((line) => (
                <span key={line.text} aria-hidden="true" className={`block [perspective:600px] ${line.color}`}>
                  {line.text.split("").map((c, i) => (
                    <span key={i} className="ch inline-block whitespace-pre">{c}</span>
                  ))}
                </span>
              ))}
            </h1>
            <p className="mt-6 max-w-md text-lg leading-8 text-[#D9CFF0]">
              Host raffle draws and quizzes, invite your friends and play live from your phones.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/host" className={`${pill} bg-[#FF5A7E] text-[#1B0E38] hover:bg-[#F3D9A0]`}>Host a game</Link>
              <Link href="/join" className={`${pill} border-2 border-white/25 hover:border-[#F3D9A0]`}>Join your friends</Link>
            </div>
          </div>

          <div className="relative mx-auto my-8 w-full max-w-[22rem]">
            <div data-rotate="-9" className="hero-polaroid absolute -left-3 -top-14 w-[38%] sm:-left-16">
              <Polaroid src="/images/hero-friends.jpg" caption="the gang" sizes="160px" />
            </div>
            <div data-rotate="9" className="hero-polaroid absolute -right-3 -top-16 w-[32%] sm:-right-14">
              <Polaroid src="/images/hero-toast.jpg" caption="cheers!" sizes="140px" />
            </div>

            <div className="draw-card relative mt-16 bg-[#FBF4E6] p-5 text-[#1B0E38] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
              <h2 className="text-2xl font-extrabold">Try a raffle draw</h2>
              <div className="my-4 flex h-28 items-center justify-center overflow-hidden border-y-2 border-dashed border-[#1B0E38]/25">
                <p ref={winnerRef} className="max-w-full truncate text-4xl font-extrabold text-[#FF5A7E]">{shown}</p>
              </div>
              <ul className="flex flex-wrap gap-2">
                {names.map((n) => (
                  <li key={n} className="chip max-w-full truncate rounded-full bg-[#F3D9A0] px-3 py-1 text-sm font-bold">{n}</li>
                ))}
              </ul>
              <form onSubmit={addName} className="mt-3 flex gap-2">
                <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={14}
                  aria-label="Add a name" placeholder="Add a friend"
                  className={`min-w-0 flex-1 rounded-full border-2 border-[#1B0E38]/20 bg-transparent px-4 text-base ${focus}`} />
                <button type="submit" aria-label="Add name"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1B0E38] text-[#FBF4E6]">
                  <Plus size={20} />
                </button>
              </form>
              <button type="button" onClick={draw} disabled={drawing}
                className={`${pill} mt-3 w-full bg-[#8F6BFF] disabled:opacity-60`}>
                {drawing ? "Drawing…" : "Draw a winner"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div aria-hidden="true" className="-rotate-2 scale-105 overflow-hidden bg-[#F3D9A0] py-4 text-[#1B0E38]">
        <div className="marquee flex w-max whitespace-nowrap">
          {[0, 1].map((k) => (
            <span key={k} className="flex items-center gap-8 pr-8 text-2xl font-extrabold">
              {["Raffle draws", "Quiz nights", "Invite friends", "Win together"].map((w) => (
                <span key={w} className="flex items-center gap-8">{w}<Star size={18} fill="#FF5A7E" strokeWidth={0} /></span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <section className="mx-auto max-w-3xl px-5 py-24">
        <h2 className="text-5xl font-extrabold tracking-tight">Pick your party</h2>
        <ul className="mt-10 space-y-10">
          {games.map((game, i) => (
            <li key={game.name} className="game sticky" style={{ top: `${5 + i}rem` }}>
              <div className={`flex min-h-[20rem] flex-col justify-between rounded-[2rem] p-7 shadow-2xl ${game.bg}`}>
                <p className={`${hand} text-3xl`}>{game.tag}</p>
                <div>
                  <h3 className="text-5xl font-extrabold tracking-tight">{game.name}</h3>
                  <p className="mt-3 max-w-md text-lg font-medium">{game.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-[#24124A] px-5 py-24">
        <ol className="mx-auto grid max-w-6xl gap-20 md:grid-cols-3 md:gap-10">
          {steps.map((step, i) => (
            <li key={step.title} className="step text-center">
              <div className="step-photo mx-auto max-w-[17rem]" data-rotate={step.rotate}>
                <Polaroid src={step.src} caption={step.caption} sizes="272px" />
              </div>
              <div className="step-text mt-8">
                <h3 className="text-3xl font-extrabold">{i + 1}. {step.title}</h3>
                <p className="mt-2 text-[#D9CFF0]">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="relative isolate overflow-hidden px-5 py-36 text-center">
        <Image src="/images/cta-bg.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover opacity-30" />
        <div className="cta">
          <h2 className="text-[clamp(2.75rem,10vw,5rem)] font-extrabold leading-none tracking-tight">Who’s winning tonight?</h2>
          <div className="mt-8">
            <Link href="/host" className={`${pill} bg-[#FF5A7E] text-[#1B0E38] hover:bg-[#F3D9A0]`}>
              Create a room <ArrowUpRight size={20} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 px-5 py-8 text-center text-sm text-[#B7AAD6]">
        zumagames. Made for laughter and friendly competition.
      </footer>
    </main>
  );
}