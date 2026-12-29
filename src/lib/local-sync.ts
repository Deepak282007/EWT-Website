type LocalUpdateListener = (payload?: unknown) => void;

const CHANNEL_NAME = 'ewt-local-sync';
let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!channel) {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return channel;
}

export function broadcastLocalUpdate(type: string, payload?: unknown): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  try {
    window.dispatchEvent(new CustomEvent(`ewt-local:${type}`, { detail: payload }));
  } catch {
    // ignore restricted contexts
  }
  try {
    getChannel()?.postMessage({ type, at: Date.now(), payload });
  } catch {
    // ignore restricted contexts
  }
}

export function subscribeLocalUpdate(type: string, onUpdate: LocalUpdateListener): () => void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return () => undefined;
  }
  const eventName = `ewt-local:${type}`;
  const onCustom = (e: Event) => {
    onUpdate((e as CustomEvent<unknown>).detail);
  };
  const onStorage = () => onUpdate();
  const ch = getChannel();
  const onChannel = (e: MessageEvent) => {
    const data = e.data as { type?: string; payload?: unknown } | null;
    if (data?.type === type) onUpdate(data.payload);
  };

  window.addEventListener(eventName, onCustom);
  window.addEventListener('storage', onStorage);
  if (ch) {
    ch.addEventListener('message', onChannel);
  }

  return () => {
    window.removeEventListener(eventName, onCustom);
    window.removeEventListener('storage', onStorage);
    if (ch) ch.removeEventListener('message', onChannel);
  };
}
