// "use client";

// import { useEffect, useRef, useState, type ReactNode } from "react";
// import Link from "next/link";
// import { usePathname } from "next/navigation";
// import gsap from "gsap";
// import { ScrollTrigger } from "gsap/ScrollTrigger";
// import { ArrowUpRight, Menu, Star, X } from "lucide-react";
// import { focusRing, Magnetic } from "@/components/ui";
// import { EASE, prefersReducedMotion, useMotion } from "@/lib/motion";

// // Fixed values (not random) so server and client render identical HTML
// const stars = [
//   { top: "6%", left: "5%", size: 14 },
//   { top: "12%", left: "30%", size: 10 },
//   { top: "5%", left: "52%", size: 16 },
//   { top: "16%", left: "70%", size: 10 },
//   { top: "8%", left: "90%", size: 14 },
//   { top: "38%", left: "2%", size: 12 },
//   { top: "52%", left: "47%", size: 10 },
//   { top: "62%", left: "96%", size: 12 },
//   { top: "78%", left: "10%", size: 10 },
// ];

// const links = [
//   { href: "/leaderboard", label: "Leaderboard" },
//   { href: "/join", label: "Join a game" },
// ];

// /* ---------- Night sky: twinkling stars, shooting stars, optional UFO ---------- */

// function Sky({ ufo }: { ufo: boolean }) {
//   const ref = useMotion<HTMLDivElement>(() => {
//     gsap.to(".twinkle", {
//       scale: "random(0.5, 1.5)",
//       opacity: "random(0.2, 1)",
//       rotation: "random(-40, 40)",
//       duration: "random(0.8, 1.8)",
//       repeat: -1,
//       yoyo: true,
//       repeatRefresh: true,
//       ease: EASE.soft,
//       stagger: { each: 0.12 },
//     });

//     gsap.utils.toArray<HTMLElement>(".shoot").forEach((el, i) => {
//       gsap
//         .timeline({ repeat: -1, repeatDelay: 7 + i * 4, delay: 2.5 + i * 3 })
//         .set(el, { opacity: 0, x: 0 })
//         .to(el, { x: 460, duration: 1, ease: "power1.in" }, 0)
//         .to(el, { opacity: 1, duration: 0.2 }, 0)
//         .to(el, { opacity: 0, duration: 0.3 }, 0.7);
//     });

//     if (!ufo) return;
//     // Outer element flies, inner element wobbles
//     gsap.fromTo(".ufo-fly", { x: "-25vw" }, { x: "125vw", duration: 16, repeat: -1, repeatDelay: 4, ease: "none" });
//     gsap.to(".ufo-wobble", { y: 22, rotation: 6, duration: 1.2, repeat: -1, yoyo: true, ease: EASE.soft });
//     gsap.to(".ufo-beam", { opacity: 0.08, duration: 0.7, repeat: -1, yoyo: true, ease: EASE.soft });
//     gsap.to(".ufo-light", { opacity: 0.15, duration: 0.35, repeat: -1, yoyo: true, stagger: { each: 0.18 } });
//   }, [ufo]);

//   return (
//     <div
//       ref={ref}
//       aria-hidden="true"
//       className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"
//     >
//       <div className="absolute inset-x-0 top-0 h-[900px]">
//         {stars.map((star, index) => (
//           <Star
//             key={index}
//             size={star.size}
//             fill="#F3D9A0"
//             strokeWidth={0}
//             className="twinkle absolute"
//             style={{ top: star.top, left: star.left }}
//           />
//         ))}
//         <div className="absolute left-[8%] top-[10%] rotate-[24deg]">
//           <div className="shoot h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent to-[#FBF4E6]" />
//         </div>
//         <div className="absolute left-[50%] top-[4%] hidden rotate-[24deg] md:block">
//           <div className="shoot h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent to-[#FBF4E6]" />
//         </div>
//       </div>

//       {ufo && (
//         <div className="absolute left-0 top-24 z-[1] sm:top-28 lg:top-32">
//           <div className="ufo-fly">
//             <div className="ufo-wobble">
//               <svg viewBox="0 0 120 92" className="w-16 sm:w-24 lg:w-28" xmlns="http://www.w3.org/2000/svg">
//                 <polygon className="ufo-beam" points="46,50 74,50 104,90 16,90" fill="#F3D9A0" opacity="0.3" />
//                 <ellipse cx="60" cy="28" rx="21" ry="19" fill="#FBF4E6" opacity="0.9" />
//                 <circle cx="60" cy="27" r="9" fill="#A8D9BC" />
//                 <circle cx="56.5" cy="25.5" r="2" fill="#1B0E38" />
//                 <circle cx="63.5" cy="25.5" r="2" fill="#1B0E38" />
//                 <ellipse cx="60" cy="42" rx="50" ry="13" fill="#8F6BFF" />
//                 <circle className="ufo-light" cx="26" cy="43" r="3.5" fill="#FF5A7E" />
//                 <circle className="ufo-light" cx="44" cy="47" r="3.5" fill="#F3D9A0" />
//                 <circle className="ufo-light" cx="60" cy="48" r="3.5" fill="#FBF4E6" />
//                 <circle className="ufo-light" cx="76" cy="47" r="3.5" fill="#F3D9A0" />
//                 <circle className="ufo-light" cx="94" cy="43" r="3.5" fill="#FF5A7E" />
//               </svg>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// /* ---------- Navigation ---------- */

// export function SiteNav() {
//   const pathname = usePathname();
//   const [isMenuOpen, setIsMenuOpen] = useState(false);
//   const panelRef = useRef<HTMLDivElement | null>(null);

//   // Escape closes the mobile menu
//   useEffect(() => {
//     if (!isMenuOpen) return;
//     const onKey = (e: KeyboardEvent) => {
//       if (e.key === "Escape") setIsMenuOpen(false);
//     };
//     window.addEventListener("keydown", onKey);
//     return () => window.removeEventListener("keydown", onKey);
//   }, [isMenuOpen]);

//   // Menu answers the tap: panel drops in, links follow one by one
//   useEffect(() => {
//     const panel = panelRef.current;
//     if (!isMenuOpen || !panel || prefersReducedMotion()) return;
//     const ctx = gsap.context(() => {
//       gsap.fromTo(panel, { y: -12, autoAlpha: 0, scale: 0.98 }, { y: 0, autoAlpha: 1, scale: 1, duration: 0.35, ease: EASE.out });
//       gsap.fromTo("a", { x: -16, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.4, stagger: 0.06, delay: 0.08, ease: EASE.out });
//     }, panel);
//     return () => ctx.revert();
//   }, [isMenuOpen]);

//   const closeMenu = () => setIsMenuOpen(false);

//   return (
//     <nav
//       aria-label="Main"
//       className="relative z-50 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-6 lg:px-12 2xl:max-w-[90rem]"
//     >
//       <Link
//         href="/"
//         onClick={closeMenu}
//         className={`text-lg font-extrabold tracking-tight min-[400px]:text-xl sm:text-2xl ${focusRing}`}
//       >
//         champagneravebingo<span className="text-[#FF5A7E]">.</span>
//       </Link>

//       <div className="hidden items-center gap-8 text-sm font-medium md:flex">
//         {links.map((link) => (
//           <Link
//             key={link.href}
//             href={link.href}
//             aria-current={pathname === link.href ? "page" : undefined}
//             className={`transition-colors hover:text-[#F3D9A0] ${
//               pathname === link.href ? "text-[#F3D9A0]" : "text-[#D9CFF0]"
//             } ${focusRing}`}
//           >
//             {link.label}
//           </Link>
//         ))}
//       </div>

//       <div className="hidden md:block">
//         <Magnetic>
//           <Link
//             href="/host"
//             className={`flex items-center gap-2 rounded-full bg-[#F3D9A0] px-6 py-3 text-sm font-bold text-[#1B0E38] transition-colors hover:bg-[#FF5A7E] ${focusRing}`}
//           >
//             Host a game
//             <ArrowUpRight size={16} />
//           </Link>
//         </Magnetic>
//       </div>

//       <button
//         type="button"
//         onClick={() => setIsMenuOpen((open) => !open)}
//         aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
//         aria-expanded={isMenuOpen}
//         aria-controls="mobile-navigation"
//         className={`flex h-11 w-11 items-center justify-center rounded-full border border-[#FBF4E6]/20 transition-colors hover:bg-[#24124A] md:hidden ${focusRing}`}
//       >
//         {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
//       </button>

//       {isMenuOpen && (
//         <div
//           ref={panelRef}
//           id="mobile-navigation"
//           className="absolute left-5 right-5 top-full mt-2 rounded-2xl border border-[#FBF4E6]/10 bg-[#24124A] p-4 shadow-2xl sm:left-6 sm:right-6 md:hidden"
//         >
//           <div className="flex flex-col gap-1">
//             {links.map((link) => (
//               <Link
//                 key={link.href}
//                 href={link.href}
//                 onClick={closeMenu}
//                 className={`rounded-xl px-4 py-4 text-sm font-bold hover:bg-[#1B0E38] ${focusRing}`}
//               >
//                 {link.label}
//               </Link>
//             ))}
//             <Link
//               href="/host"
//               onClick={closeMenu}
//               className={`mt-2 flex items-center justify-center gap-2 rounded-full bg-[#F3D9A0] px-5 py-4 text-sm font-bold text-[#1B0E38] ${focusRing}`}
//             >
//               Host a game
//               <ArrowUpRight size={16} />
//             </Link>
//           </div>
//         </div>
//       )}
//     </nav>
//   );
// }

// /* ---------- Footer ---------- */

// export function SiteFooter() {
//   return (
//     <footer className="relative z-10 border-t border-[#FBF4E6]/10 bg-[#1B0E38] px-5 py-8 sm:px-6 sm:py-10 lg:px-12">
//       <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row 2xl:max-w-[90rem]">
//         <Link href="/" className={`text-xl font-extrabold tracking-tight ${focusRing}`}>
//           champagneravebingo<span className="text-[#FF5A7E]">.</span>
//         </Link>
//         <p className="text-center text-sm text-[#B7AAD6]">
//           Made for memories, laughter and a little friendly competition.
//         </p>
//         <Link
//           href="/leaderboard"
//           className={`flex items-center gap-2 text-sm font-bold transition-colors hover:text-[#F3D9A0] ${focusRing}`}
//         >
//           View leaderboard
//           <ArrowUpRight size={16} />
//         </Link>
//       </div>
//     </footer>
//   );
// }

// /* ---------- Page shell: wrap every page in this ---------- */

// export function PageShell({
//   children,
//   ufo = false,
//   className = "",
// }: {
//   children: ReactNode;
//   ufo?: boolean;
//   className?: string;
// }) {
//   // Images and fonts change the page height, so re-measure scroll triggers once loaded
//   useEffect(() => {
//     const refresh = () => ScrollTrigger.refresh();
//     if (document.readyState === "complete") {
//       refresh();
//     } else {
//       window.addEventListener("load", refresh, { once: true });
//     }
//     return () => window.removeEventListener("load", refresh);
//   }, []);

//   return (
//     <div className="relative min-h-screen overflow-x-clip bg-[#1B0E38] font-[family-name:var(--font-display)] text-[#FBF4E6]">
//       <a
//         href="#main"
//         className={`absolute left-4 top-4 z-[100] -translate-y-20 rounded-full bg-[#F3D9A0] px-5 py-3 text-sm font-bold text-[#1B0E38] transition-transform focus:translate-y-0 ${focusRing}`}
//       >
//         Skip to content
//       </a>
//       <Sky ufo={ufo} />
//       <SiteNav />
//       <main id="main" className={`relative z-10 ${className}`}>
//         {children}
//       </main>
//       <SiteFooter />
//     </div>
//   );
// }