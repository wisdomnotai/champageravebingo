
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Crown,
  LoaderCircle,
  Mail,
  MessageCircle,
  PartyPopper,
  Play,
  Radio,
  Trash2,
  Users,
} from "lucide-react";
import gsap from "gsap";
import { PartyCard, RoomPageShell } from "../../../components/multiplayer/RoomPageShell";
import { AnimatedRow } from "../../../components/multiplayer/AnimatedRow";
import { useRoomRealtime } from "../../../components/multiplayer/use-room-realtime";

type Player = {
  id: string;
  display_name: string;
  joined_at: string;
};

type Dashboard = {
  game: {
    id: string;
    title: string;
    roomCode: string;
    boardSize: number;
    status: string;
  };
  players: Player[];
  playerLimit: number;
  minimumPlayers: number;
  inviteUrl: string;
};

export default function HostDashboard({ roomCode }: { roomCode: string }) {
  const router = useRouter();

  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  const [busyPlayer, setBusyPlayer] = useState("");
  const [starting, setStarting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [copied, setCopied] = useState("");

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/games/${roomCode}/dashboard`, {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Unable to open the private dashboard.");
        return;
      }

      setError("");
      setData(result);
    } catch {
      setError("Unable to connect to the game server. Please refresh the page.");
    }
  }, [roomCode]);

  const connected = useRoomRealtime(data?.game.id ?? null, refresh);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [refresh]);

  const inviteText = useMemo(
    () =>
      data
        ? `You’re invited to ${data.game.title}! Join the game: ${data.inviteUrl}`
        : "",
    [data]
  );

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(inviteText)}`;

  const emailUrl = `mailto:?subject=${encodeURIComponent(
    data ? `Join ${data.game.title}` : "Join my bingo game"
  )}&body=${encodeURIComponent(inviteText)}`;

  const copy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setError("Clipboard access was blocked by your browser.");
    }
  };

  const removePlayer = async (player: Player) => {
    if (!window.confirm(`Remove ${player.display_name} from this room?`)) {
      return;
    }

    setBusyPlayer(player.id);

    const row = document.querySelector<HTMLElement>(
      `[data-player-id="${player.id}"]`
    );

    if (
      row &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      await gsap.to(row, {
        x: 28,
        autoAlpha: 0,
        duration: 0.22,
        ease: "power2.in",
      });
    }

    try {
      const response = await fetch(
        `/api/games/${roomCode}/players/${player.id}`,
        { method: "DELETE" }
      );

      const result = await response.json();

      setBusyPlayer("");

      if (!response.ok) {
        setError(result.error || "Unable to remove player.");
      } else {
        await refresh();
      }
    } catch {
      setBusyPlayer("");
      setError("Unable to remove player. Please try again.");
    }
  };

  const startGame = async () => {
    if (!data || data.players.length < data.minimumPlayers) return;

    if (
      !window.confirm(
        "Start the game now? Players will move to their bingo cards."
      )
    ) {
      return;
    }

    setStarting(true);

    try {
      const response = await fetch(`/api/games/${roomCode}/start`, {
        method: "POST",
      });

      const result = await response.json();

      setStarting(false);

      if (!response.ok) {
        setError(result.error || "Unable to start the game.");
        return;
      }

      router.push(result.redirectTo);
    } catch {
      setStarting(false);
      setError("Unable to start the game. Please try again.");
    }
  };

  const completeGame = async () => {
    if (!window.confirm("End this game and publish the final scores?")) {
      return;
    }

    setCompleting(true);

    try {
      const response = await fetch(`/api/games/${roomCode}/complete`, {
        method: "POST",
      });

      const result = await response.json();

      setCompleting(false);

      if (!response.ok) {
        setError(result.error || "Unable to complete game.");
        return;
      }

      await refresh();
    } catch {
      setCompleting(false);
      setError("Unable to complete game. Please try again.");
    }
  };

  if (error && !data) {
    return (
      <RoomPageShell narrow>
        <PartyCard>
          <p role="alert" className="text-[#FF8CA3]">
            {error}
          </p>
          <button
            type="button"
            onClick={() => {
              setError("");
              void refresh();
            }}
            className="mt-5 flex min-h-12 w-full items-center justify-center rounded-full bg-[#F3D9A0] px-5 font-bold text-[#1B0E38]"
          >
            Try again
          </button>
        </PartyCard>
      </RoomPageShell>
    );
  }

  if (!data) {
    return (
      <RoomPageShell narrow>
        <div className="flex justify-center py-24">
          <LoaderCircle className="animate-spin text-[#F3D9A0]" />
        </div>
      </RoomPageShell>
    );
  }

  const canStart =
    data.game.status === "waiting" &&
    data.players.length >= data.minimumPlayers;

  return (
    <RoomPageShell>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#F3D9A0]/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-[#F3D9A0]">
            <Crown size={14} />
            Host dashboard
          </p>

          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            {data.game.title}
          </h1>

          <p className="mt-2 text-sm text-[#D9CFF0]">
            {data.game.boardSize} × {data.game.boardSize} board · Room{" "}
            <span className="font-bold tracking-widest text-[#F3D9A0]">
              {data.game.roomCode}
            </span>
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold uppercase tracking-wider ${
            connected
              ? "border-emerald-300/30 text-emerald-200"
              : "border-white/15 text-[#B7AAD6]"
          }`}
        >
          <Radio size={14} />
          {connected ? "Live" : "Connecting"}
        </span>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-5 rounded-xl border border-red-300/25 bg-red-400/10 p-4 text-sm text-red-100"
        >
          {error}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <PartyCard>
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold">
                Players in the room
              </h2>
              <p className="mt-1 text-sm text-[#B7AAD6]">
                Up to {data.playerLimit} friends. At least{" "}
                {data.minimumPlayers} to start.
              </p>
            </div>

            <div className="flex h-14 min-w-14 items-center justify-center gap-1 rounded-2xl bg-[#F3D9A0] px-3 text-[#1B0E38]">
              <Users size={18} />
              <span className="text-xl font-black">
                {data.players.length}
              </span>
            </div>
          </div>

          {data.players.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/20 px-5 py-10 text-center">
              <PartyPopper className="mx-auto mb-3 text-[#F3D9A0]" />
              <p className="font-bold">
                Your room is ready for the crew
              </p>
              <p className="mt-1 text-sm text-[#B7AAD6]">
                Share your invite and players will appear here live.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {data.players.map((player, index) => (
                <AnimatedRow
                  key={player.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#1B0E38]/65 p-3 sm:p-4"
                >
                  <div
                    data-player-id={player.id}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#8F6BFF]/30 font-extrabold text-[#D9CFF0]">
                      {player.display_name.trim().slice(0, 2).toUpperCase()}
                    </span>

                    <span className="min-w-0 flex-1 truncate font-bold">
                      {player.display_name}
                    </span>

                    <span className="hidden text-xs text-[#B7AAD6] sm:block">
                      Player {index + 1}
                    </span>

                    <button
                      type="button"
                      aria-label={`Remove ${player.display_name}`}
                      title="Remove player"
                      disabled={busyPlayer === player.id}
                      onClick={() => void removePlayer(player)}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-[#FF8CA3] transition hover:bg-[#FF5A7E]/15 disabled:opacity-50"
                    >
                      {busyPlayer === player.id ? (
                        <LoaderCircle size={17} className="animate-spin" />
                      ) : (
                        <Trash2 size={17} />
                      )}
                    </button>
                  </div>
                </AnimatedRow>
              ))}
            </ul>
          )}

          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-bold text-[#D9CFF0]">
                Game status
              </span>

              <span className="rounded-full bg-[#F3D9A0]/10 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-[#F3D9A0]">
                {data.game.status.replaceAll("_", " ")}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void startGame()}
              disabled={!canStart || starting}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#F3D9A0] px-6 py-4 font-extrabold text-[#1B0E38] transition hover:bg-[#FF5A7E] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {starting ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Play size={18} fill="currentColor" />
              )}
              {data.game.status === "waiting"
                ? "Start game"
                : "Game in progress"}
            </button>

            {data.game.status === "in_progress" && (
              <button
                type="button"
                onClick={() => void completeGame()}
                disabled={completing}
                className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-white/20 px-5 font-bold transition hover:border-[#FF5A7E]/60 hover:text-[#FF8CA3] disabled:opacity-50"
              >
                {completing && (
                  <LoaderCircle size={16} className="animate-spin" />
                )}
                End game and publish scores
              </button>
            )}

            {data.game.status === "completed" && (
              <a
                href={`/leaderboard/${roomCode}`}
                className="mt-3 flex min-h-12 items-center justify-center rounded-full border border-[#F3D9A0]/30 px-5 font-bold text-[#F3D9A0]"
              >
                View final leaderboard
              </a>
            )}

            {data.game.status === "waiting" && (
              <p className="mt-3 text-center text-xs text-[#B7AAD6]">
                {canStart
                  ? "Everyone here? Start when the room is ready."
                  : `Waiting for ${
                      data.minimumPlayers - data.players.length
                    } more player${
                      data.minimumPlayers - data.players.length === 1
                        ? ""
                        : "s"
                    } before you can start.`}
              </p>
            )}
          </div>
        </PartyCard>

        <div className="space-y-5">
          <PartyCard>
            <h2 className="text-xl font-extrabold">
              Invite your people
            </h2>

            <p className="mt-1 text-sm text-[#B7AAD6]">
              Pass them the link or room code.
            </p>

            <div className="mt-5 rounded-xl border border-white/10 bg-[#1B0E38] p-3">
              <p className="break-all text-sm text-[#D9CFF0]">
                {data.inviteUrl}
              </p>

              <button
                type="button"
                onClick={() => void copy("link", data.inviteUrl)}
                className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#F3D9A0] px-4 py-2 text-sm font-bold text-[#1B0E38]"
              >
                {copied === "link" ? (
                  <Check size={16} />
                ) : (
                  <Copy size={16} />
                )}
                {copied === "link" ? "Copied invite" : "Copy invite link"}
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <span className="flex-1 rounded-xl bg-white/[0.05] px-4 py-3 font-black tracking-[0.2em] text-[#F3D9A0]">
                {data.game.roomCode}
              </span>

              <button
                type="button"
                onClick={() => void copy("code", data.game.roomCode)}
                className="flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-bold"
              >
                {copied === "code" ? (
                  <Check size={16} />
                ) : (
                  <Copy size={16} />
                )}
                Code
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] px-3 text-sm font-bold text-[#102A1A]"
              >
                <MessageCircle size={17} />
                WhatsApp
              </a>

              <a
                href={emailUrl}
                className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/20 px-3 text-sm font-bold"
              >
                <Mail size={17} />
                Email
              </a>
            </div>
          </PartyCard>

          <PartyCard className="!p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-[#B7AAD6]">
              Room capacity
            </p>

            <p className="mt-2 text-3xl font-black text-[#F3D9A0]">
              {data.players.length}
              <span className="text-lg text-[#B7AAD6]">
                {" "}
                / {data.playerLimit}
              </span>
            </p>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FF5A7E] to-[#F3D9A0] transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    (data.players.length / data.playerLimit) * 100
                  )}%`,
                }}
              />
            </div>
          </PartyCard>
        </div>
      </div>
    </RoomPageShell>
  );
}
