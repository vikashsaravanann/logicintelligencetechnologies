"use client";

import { useCallback, useEffect, useState } from "react";
import type { getClientSupabase } from "@/lib/supabase/client";
import type { ServiceOrder } from "@/lib/orders/rules";

type Db = ReturnType<typeof getClientSupabase>;
/** Quotations, repairs and payment pages, live: what the customer does on his page appears here at once. */
export function useOrders(db: Db) {
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const load = useCallback(async () => {
    const { data } = await db.from("service_orders").select("*").order("created_at", { ascending: false }).limit(1000);
    if (data) setOrders(data as ServiceOrder[]);
  }, [db]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null, stop = false;
    void Promise.resolve().then(load);
    const channel = db.channel("leads-orders").on("postgres_changes", { event: "*", schema: "public", table: "service_orders" }, () => { if (timer) clearTimeout(timer); timer = setTimeout(() => void load(), 400); });
    void db.auth.getSession().then(({ data }) => { if (stop) return; if (data.session) db.realtime.setAuth(data.session.access_token); channel.subscribe(); });
    return () => { stop = true; if (timer) clearTimeout(timer); void db.removeChannel(channel); };
  }, [db, load]);
  /** Presses a button of the order; the server checks everything again. */
  const act = useCallback(async (body: { do: "send" | "stop" | "access"; id: string } | { do: "repaired"; id: string; report?: Record<"copy" | "wrong" | "changed" | "preview", string> } | { do: "bigger"; id: string; price: string; hours: number | null; reason: string } | { do: "cannot"; id: string; reason: string } | { do: "quote"; leadId: string }): Promise<{ ok: boolean; error?: string; way?: string | null; url?: string }> => {
    const res = await fetch("/api/admin/leads-sheet/order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { ok: boolean; error?: string; way?: string | null; url?: string } | null;
    void load();
    return json ?? { ok: false, error: "There is no connection at the moment. Please try again." };
  }, [load]);
  return { orders, act };
}
export type OrderStore = ReturnType<typeof useOrders>;

export interface ChatLine { id: string; direction: "in" | "out"; body: string; status: string; created_at: string }
/** The WhatsApp chat with one business, live, with the delivery ticks. */
export function useChat(db: Db, digits: string) {
  const [state, setState] = useState<{ chat: string; lines: ChatLine[] }>({ chat: "", lines: [] });
  const chat = digits.length === 10 ? `91${digits}` : digits;
  useEffect(() => {
    if (chat.length < 11) return;
    let stop = false;
    const load = async () => {
      const { data } = await db.from("channel_messages").select("id, direction, body, status, created_at").eq("channel", "whatsapp").eq("chat_id", chat).order("created_at", { ascending: false }).limit(60);
      if (!stop && data) setState({ chat, lines: (data as ChatLine[]).reverse() });
    };
    void Promise.resolve().then(load);
    const channel = db.channel(`lead-chat-${chat}`).on("postgres_changes", { event: "*", schema: "public", table: "channel_messages", filter: `chat_id=eq.${chat}` }, () => void load());
    void db.auth.getSession().then(({ data }) => { if (stop) return; if (data.session) db.realtime.setAuth(data.session.access_token); channel.subscribe(); });
    return () => { stop = true; void db.removeChannel(channel); };
  }, [chat, db]);
  return state.chat === chat ? state.lines : [];
}
