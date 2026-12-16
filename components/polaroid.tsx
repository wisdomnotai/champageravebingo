"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Star } from "lucide-react";

// Shows the photo, or a plain placeholder if the file is missing, so the layout never breaks
export function Photo({
  src,
  alt,
  sizes,
  priority = false,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    // Eager images can fail before React attaches onError, so check once on mount
    const img = imgRef.current;
    if (priority && img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [priority]);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#4A2896] to-[#24124A]"
      >
        <Star size={36} fill="#F3D9A0" strokeWidth={0} />
      </div>
    );
  }

  return (
    <Image
      ref={imgRef}
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={src.endsWith(".svg")}
      onError={() => setFailed(true)}
      className="object-cover"
    />
  );
}

export function Polaroid({
  src,
  alt,
  caption,
  sizes,
  ratio = "aspect-[4/5]",
  priority = false,
  lift = false,
}: {
  src: string;
  alt: string;
  caption: string;
  sizes: string;
  ratio?: string;
  priority?: boolean;
  lift?: boolean;
}) {
  return (
    <figure
      className={`relative bg-[#FBF4E6] p-1.5 pb-7 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.7)] transition-transform duration-300 sm:p-2.5 sm:pb-11 ${
        lift ? "md:hover:-translate-y-2 md:hover:rotate-1" : ""
      }`}
    >
      <span
        aria-hidden="true"
        className="absolute -top-2.5 left-1/2 h-5 w-12 -translate-x-1/2 -rotate-3 bg-[#F3D9A0]/80 sm:-top-3 sm:h-6 sm:w-14"
      />
      <div className={`relative overflow-hidden bg-[#24124A] ${ratio}`}>
        <Photo src={src} alt={alt} sizes={sizes} priority={priority} />
      </div>
      <figcaption className="absolute inset-x-0 bottom-0.5 text-center font-[family-name:var(--font-hand)] text-base leading-none text-[#1B0E38] sm:bottom-2 sm:text-2xl">
        {caption}
      </figcaption>
    </figure>
  );
}