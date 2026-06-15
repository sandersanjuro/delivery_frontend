"use client";

import Echo from "laravel-echo";
import Pusher from "pusher-js";

let echoInstance: Echo<"reverb"> | null = null;
let echoFailed = false;

export function getEcho(): Echo<"reverb"> | null {
  if (typeof window === "undefined" || echoFailed) return null;

  if (!echoInstance) {
    try {
      (window as unknown as { Pusher: typeof Pusher }).Pusher = Pusher;

      echoInstance = new Echo({
        broadcaster: "reverb",
        key: process.env.NEXT_PUBLIC_REVERB_APP_KEY || "delivery-key",
        wsHost: process.env.NEXT_PUBLIC_REVERB_HOST || "localhost",
        wsPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT) || 8080,
        wssPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT) || 8080,
        forceTLS: process.env.NEXT_PUBLIC_REVERB_SCHEME === "https",
        enabledTransports: ["ws", "wss"],
        disableStats: true,
      });
    } catch {
      echoFailed = true;
      return null;
    }
  }

  return echoInstance;
}
