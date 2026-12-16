// "use client";

// import { useEffect, useRef } from "react";
// import gsap from "gsap";
// import { focusRing } from "@/components/ui";
// // import { burstFromElement, EASE, partyPoppers, prefersReducedMotion } from "@/lib/motion";

// export function scoreMessage(count: number, total = 9) {
//   if (count === 0) return "tap what happened to you";
//   if (count < 4) return "nice start!";
//   if (count < total) return "you're doing great";
//   return "full card. legend!";
// }

// /**
//  * The memory card. It reacts to changes in `checked` (pen circle draws, confetti, score pops,
//  * poppers on a full card), so it behaves the same whether the change came from a tap here
//  * or from the data layer.
//  */
// export function BingoCard({
//   moments,
//   checked,
//   onToggle,
//   disabled = false,
//   title = "Memory card",
//   subtitle = "the 2026 edition",
//   className = "",
// }: {
//   moments: string[];
//   checked: string[];
//   onToggle: (label: string) => void;
//   disabled?: boolean;
//   title?: string;
//   subtitle?: string;
//   className?: string;
// }) {
//   const ref = useRef<HTMLDivElement | null>(null);
//   const previous = useRef<string[]>(checked);
//   const first = useRef(true);

//   useEffect(() => {
//     const root = ref.current;
//     if (!root) return;
//     const before = new Set(previous.current);
//     const instant = first.current || prefersReducedMotion();

//     root.querySelectorAll<HTMLButtonElement>("[data-tile]").forEach((tile) => {
//       const path = tile.querySelector("path");
//       const on = checked.includes(tile.dataset.tile ?? "");
//       if (instant) {
//         gsap.set(path, { strokeDashoffset: on ? 0 : 1 });
//         return;
//       }
//       if (on === before.has(tile.dataset.tile ?? "")) return;

//       // Draw (or erase) the pen circle
//       gsap.to(path, { strokeDashoffset: on ? 0 : 1, duration: on ? 0.5 : 0.25, ease: "power2.out" });
//       if (on) burstFromElement(tile);
//     });

//     if (!instant && checked.length !== previous.current.length) {
//       gsap.fromTo(root.querySelector(".score-number"), { scale: 1.4 }, { scale: 1, duration: 0.6, ease: EASE.spring });
//       if (checked.length === moments.length) partyPoppers();
//     }

//     previous.current = checked;
//     first.current = false;
//   }, [checked, moments.length]);

//   const isComplete = checked.length === moments.length;
//   const pad = (n: number) => String(n).padStart(2, "0");

//   return (
//     <div
//       ref={ref}
//       className={`bingo-card relative bg-[#FBF4E6] text-[#1B0E38] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] ${className}`}
//     >
//       <div className="px-4 pb-3 pt-4 sm:px-6 sm:pt-6">
//         <h2 className="text-xl font-extrabold leading-none tracking-tight sm:text-3xl">{title}</h2>
//         <p className="mt-1 font-[family-name:var(--font-hand)] text-lg leading-none text-[#8F6BFF] sm:text-2xl">
//           {subtitle}
//         </p>
//       </div>

//       <div className="mx-3 grid grid-cols-3 border border-[#1B0E38]/80 sm:mx-5">
//         {moments.map((label) => (
//           <button
//             key={label}
//             type="button"
//             data-tile={label}
//             disabled={disabled}
//             aria-pressed={checked.includes(label)}
//             onClick={() => onToggle(label)}
//             className={`bingo-cell relative flex aspect-square cursor-pointer items-center justify-center border-b border-r border-[#1B0E38]/20 p-1.5 text-center text-[10px] font-bold leading-tight transition-colors hover:bg-[#F3D9A0]/40 disabled:cursor-not-allowed disabled:hover:bg-transparent sm:p-2 sm:text-sm [&:nth-child(3n)]:border-r-0 [&:nth-last-child(-n+3)]:border-b-0 ${focusRing}`}
//           >
//             <span className="relative z-10">{label}</span>
//             <svg aria-hidden="true" viewBox="0 0 100 100" className="pointer-events-none absolute inset-0.5 sm:inset-1" fill="none">
//               <path
//                 d="M52 8 C80 6 96 28 92 54 C88 82 60 96 36 90 C12 84 4 56 10 34 C16 14 40 10 62 14"
//                 stroke="#FF5A7E"
//                 strokeWidth="3.5"
//                 strokeLinecap="round"
//                 pathLength="1"
//                 style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
//               />
//             </svg>
//           </button>
//         ))}
//       </div>

//       <div className="mt-3 flex items-center justify-between border-t-2 border-dashed border-[#1B0E38]/25 px-4 py-3 sm:mt-4 sm:px-6 sm:py-4">
//         <p className="font-[family-name:var(--font-hand)] text-lg text-[#1B0E38]/80 sm:text-2xl">
//           {scoreMessage(checked.length, moments.length)}
//         </p>
//         <p
//           className={`score-number text-2xl font-extrabold tracking-tight sm:text-3xl ${
//             isComplete ? "text-[#8F6BFF]" : "text-[#FF5A7E]"
//           }`}
//         >
//           {pad(checked.length)}/{pad(moments.length)}
//         </p>
//       </div>
//     </div>
//   );
// }