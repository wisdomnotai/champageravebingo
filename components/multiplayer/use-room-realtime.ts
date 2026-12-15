"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "../../utils/supabase/client";

export function useRoomRealtime(gameId: string | null, onChange: () => void) {
  const [connected, setConnected] = useState(false);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!gameId) return;
    const supabase = createClient();
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => onChangeRef.current(), 80);
    };

    const channel = supabase
      .channel(`crb-room:${gameId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "players", filter: `game_id=eq.${gameId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "player_scores", filter: `game_id=eq.${gameId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "game_public_state", filter: `game_id=eq.${gameId}` }, refresh)
      .subscribe((status) => {
        setConnected(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") refresh();
      });

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      setConnected(false);
      void supabase.removeChannel(channel);
    };
  }, [gameId]);

  useEffect(() => {
    if (!gameId || connected) return;
    const timer = window.setInterval(() => onChangeRef.current(), 15_000);
    return () => window.clearInterval(timer);
  }, [gameId, connected]);

  return connected;
}
