
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#1B0E38] px-6 text-center text-[#FBF4E6]">
      <p className="mb-4 font-[var(--font-hand)] text-3xl text-[#F3D9A0]">
        Oops!
      </p>

      <h1 className="font-[var(--font-display)] text-6xl font-extrabold">
        404
      </h1>

      <p className="mt-4 max-w-md text-base text-[#FBF4E6]/75">
        Looks like this party room doesn't exist, or the page has moved.
      </p>

      <Link
        href="/"
        className="mt-8 rounded-full bg-[#FF5A7E] px-7 py-3 font-bold text-white transition-transform hover:scale-105"
      >
        Back home
      </Link>
    </main>
  );
}
