export function subscribeToDataUpdates(onChange: () => void): () => void {
  const url = new URL("/ws/updates", window.location.href);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  let socket: WebSocket | undefined;
  let retryTimer: number | undefined;
  let refreshTimer: number | undefined;
  let retryDelay = 1000;
  let stopped = false;

  function scheduleRefresh() {
    if (stopped || refreshTimer !== undefined) return;
    refreshTimer = window.setTimeout(() => {
      refreshTimer = undefined;
      onChange();
    }, 75);
  }

  function connect() {
    const connection = new WebSocket(url);
    socket = connection;

    connection.onopen = () => {
      if (stopped) return;
      retryDelay = 1000;
      scheduleRefresh();
    };

    connection.onmessage = (event) => {
      if (stopped || typeof event.data !== "string") return;
      try {
        if (JSON.parse(event.data)?.type === "DATA_CHANGED") scheduleRefresh();
      } catch {
        return;
      }
    };

    connection.onclose = () => {
      if (stopped) return;
      retryTimer = window.setTimeout(connect, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 15000);
    };
  }

  connect();

  return () => {
    stopped = true;
    window.clearTimeout(retryTimer);
    window.clearTimeout(refreshTimer);
    socket?.close();
  };
}
