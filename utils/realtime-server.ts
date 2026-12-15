import "server-only";

import { createAdminClient } from "./supabase/admin";

/** Broadcast only an opaque refresh signal to the private room channel. */
export async function publishRoomRefresh(gameId: string): Promise<void> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(gameId)) return;

  const client = createAdminClient();
  const channel = client.channel(`crb-room:${gameId}`, { config: { private: true } });
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Realtime channel subscribe timed out")), 4000);
      channel.subscribe((status) => {
        if (status === "SUBSCRIBED") {
          clearTimeout(timeout);
          resolve();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          clearTimeout(timeout);
          reject(new Error(`Realtime channel status: ${status}`));
        }
      });
    });
    const result = await channel.send({ type: "broadcast", event: "refresh", payload: {} });
    if (result !== "ok") throw new Error(`Realtime broadcast returned ${result}`);
  } catch (error) {
    // Realtime is an enhancement; clients have a polling fallback.
    console.warn("Room realtime notification failed:", error);
  } finally {
    await client.removeChannel(channel);
  }
}
