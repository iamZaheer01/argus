"use client";

import { useEffect, useRef, useState } from "react";
import { getJSON, WS_URL, type Summary, type Txn } from "./api";

const MAX = 200;

/** Live transaction stream over WebSocket + summary polling, with auto-reconnect. */
export function useLive(paused = false) {
  const [txns, setTxns] = useState<Txn[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [status, setStatus] = useState<"connecting" | "live" | "offline">("connecting");
  const [risks, setRisks] = useState<{ risk: number; decision: Txn["decision"] }[]>([]);
  const pausedRef = useRef(paused);
  useEffect(() => { pausedRef.current = paused; }, [paused]);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout>;
    let ping: ReturnType<typeof setInterval>;
    let alive = true;

    const connect = () => {
      setStatus("connecting");
      ws = new WebSocket(WS_URL);
      ws.onopen = () => {
        setStatus("live");
        ping = setInterval(() => ws?.readyState === 1 && ws.send("ping"), 20_000);
      };
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        const incoming: Txn[] = msg.type === "hello" ? msg.recent : [...msg.data].reverse();
        if (msg.type === "hello" && msg.summary) setSummary(msg.summary);
        setRisks((r) => [...r, ...[...incoming].reverse().map((t) => ({ risk: t.risk, decision: t.decision }))].slice(-80));
        if (!pausedRef.current) setTxns((prev) => {
          const seen = new Set(incoming.map((t) => t.txn_id));
          return [...incoming, ...prev.filter((t) => !seen.has(t.txn_id))].slice(0, MAX);
        });
      };
      ws.onclose = () => {
        clearInterval(ping);
        if (!alive) return;
        setStatus("offline");
        retry = setTimeout(connect, 2500);
      };
      ws.onerror = () => ws?.close();
    };
    connect();

    const poll = setInterval(() => {
      getJSON<Summary>("/api/live/summary").then(setSummary).catch(() => {});
    }, 2000);
    getJSON<Summary>("/api/live/summary").then(setSummary).catch(() => {});

    return () => {
      alive = false;
      clearTimeout(retry);
      clearInterval(ping);
      clearInterval(poll);
      ws?.close();
    };
  }, []);

  return { txns, summary, status, risks };
}
