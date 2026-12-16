// "use client";

// import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
// import Link from "next/link";
// import gsap from "gsap";
// import { burst } from "@/lib/motion";

// export const focusRing =
//   "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3D9A0]";

// /* ---------- Magnetic: leans toward the cursor on desktop ---------- */

// export function Magnetic({ children, className = "" }: { children: ReactNode; className?: string }) {
//   const ref = useRef<HTMLDivElement | null>(null);

//   useEffect(() => {
//     const el = ref.current;
//     if (!el) return;
//     const mm = gsap.matchMedia();

//     mm.add("(min-width: 1024px) and (hover: hover) and (prefers-reduced-motion: no-preference)", () => {
//       const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3" });
//       const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3" });

//       const onMove = (e: PointerEvent) => {
//         const rect = el.getBoundingClientRect();
//         xTo((e.clientX - (rect.left + rect.width / 2)) * 0.25);
//         yTo((e.clientY - (rect.top + rect.height / 2)) * 0.25);
//       };
//       const onLeave = () => {
//         xTo(0);
//         yTo(0);
//       };

//       el.addEventListener("pointermove", onMove);
//       el.addEventListener("pointerleave", onLeave);
//       return () => {
//         el.removeEventListener("pointermove", onMove);
//         el.removeEventListener("pointerleave", onLeave);
//       };
//     });

//     return () => mm.revert();
//   }, []);

//   return (
//     <div ref={ref} className={className}>
//       {children}
//     </div>
//   );
// }

// /* ---------- Buttons ---------- */

// type Variant = "primary" | "champagne" | "ghost";
// type Size = "sm" | "md" | "lg";

// const base =
//   "flex items-center justify-center gap-2 rounded-full font-bold transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50";
// const variants: Record<Variant, string> = {
//   primary: "bg-[#FF5A7E] text-[#1B0E38] hover:bg-[#F3D9A0]",
//   champagne: "bg-[#F3D9A0] text-[#1B0E38] hover:bg-[#FF5A7E]",
//   ghost: "border-2 border-[#FBF4E6]/25 hover:border-[#F3D9A0]",
// };
// const sizes: Record<Size, string> = {
//   sm: "px-6 py-3 text-sm",
//   md: "px-8 py-4",
//   lg: "px-8 py-4 text-base sm:px-10 sm:py-5 sm:text-lg",
// };

// const buttonClasses = (variant: Variant, size: Size, className: string) =>
//   `${base} ${variants[variant]} ${sizes[size]} ${focusRing} ${className}`;

// type CommonProps = {
//   variant?: Variant;
//   size?: Size;
//   /** Number of confetti pieces thrown from the click. 0 = none. */
//   confetti?: number;
//   magnetic?: boolean;
//   /** Classes for the magnetic wrapper (e.g. "inline-block"). */
//   wrapperClassName?: string;
// };

// function throwConfetti(count: number, e: { clientX: number; clientY: number }) {
//   if (count) burst({ x: e.clientX, y: e.clientY, count, angle: 90, spread: 150, power: 300 });
// }

// export function ButtonLink({
//   href,
//   variant = "primary",
//   size = "md",
//   confetti = 0,
//   magnetic = true,
//   wrapperClassName = "",
//   className = "",
//   children,
//   onClick,
// }: CommonProps & {
//   href: string;
//   className?: string;
//   children: ReactNode;
//   onClick?: ComponentProps<typeof Link>["onClick"];
// }) {
//   const link = (
//     <Link
//       href={href}
//       onClick={(e) => {
//         throwConfetti(confetti, e);
//         onClick?.(e);
//       }}
//       className={buttonClasses(variant, size, className)}
//     >
//       {children}
//     </Link>
//   );
//   return magnetic ? <Magnetic className={wrapperClassName}>{link}</Magnetic> : link;
// }

// export function Button({
//   variant = "primary",
//   size = "md",
//   confetti = 0,
//   magnetic = true,
//   wrapperClassName = "",
//   className = "",
//   onClick,
//   type = "button",
//   ...props
// }: CommonProps & ComponentProps<"button">) {
//   const button = (
//     <button
//       type={type}
//       onClick={(e) => {
//         throwConfetti(confetti, e);
//         onClick?.(e);
//       }}
//       className={buttonClasses(variant, size, className)}
//       {...props}
//     />
//   );
//   return magnetic ? <Magnetic className={wrapperClassName}>{button}</Magnetic> : button;
// }

// /* ---------- Form field ---------- */

// export function Field({
//   label,
//   hint,
//   className = "",
//   ...props
// }: { label: string; hint?: string } & ComponentProps<"input">) {
//   const id = useId();
//   return (
//     <div>
//       <label htmlFor={id} className="font-[family-name:var(--font-hand)] text-2xl leading-none text-[#F3D9A0]">
//         {label}
//       </label>
//       <input
//         id={id}
//         {...props}
//         className={`mt-2 w-full rounded-2xl border-2 border-[#FBF4E6]/20 bg-[#1B0E38]/60 px-5 py-4 text-base font-bold text-[#FBF4E6] placeholder:font-medium placeholder:text-[#B7AAD6]/60 transition-colors focus:border-[#F3D9A0] focus:outline-none focus:ring-4 focus:ring-[#F3D9A0]/20 ${className}`}
//       />
//       {hint && <p className="mt-2 text-sm text-[#B7AAD6]">{hint}</p>}
//     </div>
//   );
// }

// /* ---------- Surfaces ---------- */

// /** Dark panel used for forms, share boxes and leaderboards. */
// export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
//   return (
//     <div className={`rounded-3xl border border-[#FBF4E6]/10 bg-[#24124A] p-6 sm:p-8 ${className}`}>
//       {children}
//     </div>
//   );
// }

// /** Cream paper with a champagne tape strip, matching the polaroids and bingo card. */
// export function Paper({ children, className = "" }: { children: ReactNode; className?: string }) {
//   return (
//     <div
//       className={`relative bg-[#FBF4E6] text-[#1B0E38] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] ${className}`}
//     >
//       <span
//         aria-hidden="true"
//         className="absolute -top-3 left-1/2 h-6 w-14 -translate-x-1/2 -rotate-3 bg-[#F3D9A0]/80"
//       />
//       {children}
//     </div>
//   );
// }

// /** Standard top of every inner page. Children with `.reveal` are animated by the page's useMotion. */
// export function PageHeader({
//   note,
//   title,
//   children,
// }: {
//   note?: string;
//   title: string;
//   children?: ReactNode;
// }) {
//   return (
//     <header>
//       {note && (
//         <p className="reveal font-[family-name:var(--font-hand)] text-2xl leading-none text-[#F3D9A0] sm:text-3xl">
//           {note}
//         </p>
//       )}
//       <h1 className="reveal mt-2 text-[clamp(2.25rem,8vw,4.25rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">
//         {title}
//       </h1>
//       {children && <div className="reveal mt-5 max-w-md text-base leading-7 text-[#D9CFF0] sm:text-lg">{children}</div>}
//     </header>
//   );
// }