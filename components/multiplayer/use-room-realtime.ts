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
    if (!gameId) {
      setConnected(false);
      return;
    }

    const supabase = createClient();
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    let isActive = true;

    const refresh = () => {
      if (refreshTimer) {
        clearTimeout(refreshTimer);
      }

      refreshTimer = setTimeout(() => {
        if (isActive) {
          onChangeRef.current();
        }
      }, 80);
    };

    const channel = supabase
      .channel(`crb-room:${gameId}`, {
        config: {
          broadcast: {
            self: false,
          },
        },
      })
      .on("broadcast", { event: "room_changed" }, () => {
        refresh();
      })
      .subscribe((status) => {
        if (!isActive) return;

        const isConnected = status === "SUBSCRIBED";
        setConnected(isConnected);

        if (isConnected) {
          refresh();
        }
      });

    return () => {
      isActive = false;

      if (refreshTimer) {
        clearTimeout(refreshTimer);
      }

      setConnected(false);
      void supabase.removeChannel(channel);
    };
  }, [gameId]);

  useEffect(() => {
    if (!gameId || connected) return;

    const timer = window.setInterval(() => {
      onChangeRef.current();
    }, 15_000);

    return () => {
      window.clearInterval(timer);
    };
  }, [gameId, connected]);

  return connected;
}
