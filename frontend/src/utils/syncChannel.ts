const CHANNEL_NAME = "dienstplan-pro-sync";

type SyncMessage =
  | { type: "updated"; timestamp: number }
  | { type: "popout-closed"; key: string; timestamp: number };

function post(message: SyncMessage): void {
  if (typeof BroadcastChannel === "undefined") return;
  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage(message);
    channel.close();
  } catch {
    // Ignoriere BroadcastChannel-Fehler in eingeschränkten Kontexten
  }
}

export function notifyDataUpdated(): void {
  post({ type: "updated", timestamp: Date.now() });
}

export function notifyPopoutClosed(key: string): void {
  post({ type: "popout-closed", key, timestamp: Date.now() });
}

export function subscribeDataUpdated(callback: () => void): () => void {
  if (typeof BroadcastChannel === "undefined") {
    return () => {};
  }
  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<SyncMessage>) => {
      if (!event.data || event.data.type === "updated") {
        callback();
      }
    };
    return () => channel.close();
  } catch {
    return () => {};
  }
}

export function subscribePopoutClosed(callback: (key: string) => void): () => void {
  if (typeof BroadcastChannel === "undefined") {
    return () => {};
  }
  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<SyncMessage>) => {
      if (event.data && event.data.type === "popout-closed" && typeof event.data.key === "string") {
        callback(event.data.key);
      }
    };
    return () => channel.close();
  } catch {
    return () => {};
  }
}
