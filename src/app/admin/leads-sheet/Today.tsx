"use client";

import { useMemo } from "react";
import { Mail, Maximize2, Phone, Send, Wrench } from "lucide-react";
import { emailStep, nextStep, showDay, todayList, type Lead } from "@/lib/leads-sheet/logic";
import { paidOrder, price, stateText, type ServiceOrder } from "@/lib/orders/rules";
import { AdminCard, AdminEmpty, AdminPill, adminButton } from "../components/ui";
import { DeleteButton } from "../components/DeleteButton";
import type { OrderStore } from "./orders";

/** What to do now: first everything that is due, then the best businesses that nobody has written to yet. */
export function Today({ leads, today, orders, act, say, onOpen, onWrite }: { leads: Lead[]; today: string; orders: ServiceOrder[]; act: OrderStore["act"]; say: (t: string) => void; onOpen: (id: string, ids?: string[]) => void; onWrite: (ids: string[]) => void }) {
  const { due, next } = useMemo(() => todayList(leads, today), [leads, today]);
  const mails = (list: Lead[]) => list.filter((l) => emailStep(l)).map((l) => l.id);
  const list = (rows: Lead[]) => (
    <ul className="-my-4 divide-y divide-[var(--lit-border-light,#DFE7EF)] sm:-my-5">
      {rows.map((l) => {
        const s = nextStep(l, today), can = emailStep(l);
        return (
          <li key={l.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center">
            <button type="button" onClick={() => onOpen(l.id, rows.map((x) => x.id))} className="min-w-0 flex-1 text-left">
              <span className="flex flex-wrap items-center gap-2"><strong className="text-sm text-[var(--lit-navy,#0B2545)]">{l.name}</strong>{s.due ? <AdminPill tone={s.due < today ? "red" : "green"}>{s.due < today ? `Late: ${showDay(s.due)}` : "Today"}</AdminPill> : l.priority === "Top twenty" ? <AdminPill tone="blue">Top twenty</AdminPill> : null}</span>
              <span className="mt-0.5 block text-[13px] text-[var(--lit-navy,#0B2545)]">{s.text}</span>
              <span className="mt-0.5 block truncate text-xs text-[var(--lit-text-muted,#52677C)]">{[l.town, l.fault, l.price_now].filter(Boolean).join(" · ")}</span>
            </button>
            <span className="flex shrink-0 flex-wrap gap-2">
              {can ? <button type="button" onClick={() => onWrite([l.id])} className={adminButton("primary", "sm")}><Mail className="h-3.5 w-3.5" aria-hidden />Write</button>
                : l.phone && l.country === "IN" ? <a href={`tel:${l.phone.replace(/[^\d+]/g, "")}`} className={adminButton("secondary", "sm")}><Phone className="h-3.5 w-3.5" aria-hidden />Call</a> : null}
              <button type="button" onClick={() => onOpen(l.id, rows.map((x) => x.id))} className={adminButton("secondary", "sm")}><Maximize2 className="h-3.5 w-3.5" aria-hidden />Open</button>
            </span>
          </li>
        );
      })}
    </ul>
  );
  const all = (rows: Lead[]) => (mails(rows).length > 1 ? <button type="button" onClick={() => onWrite(mails(rows))} className={adminButton("info", "sm")}><Mail className="h-3.5 w-3.5" aria-hidden />Write to these {mails(rows).length}</button> : null);
  const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
  const press = async (body: Parameters<OrderStore["act"]>[0], good: string) => { const r = await act(body); say(r.ok ? good : r.error ?? "This did not work."); };
  return (
    <div className="space-y-5">
      {orders.length ? (
        <AdminCard title={`Quotations and repairs: ${orders.length}`}>
          <ul className="-my-4 divide-y divide-[var(--lit-border-light,#DFE7EF)] sm:-my-5">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center">
                <button type="button" disabled={!o.lead_id} onClick={() => o.lead_id && onOpen(o.lead_id)} className="min-w-0 flex-1 text-left">
                  <span className="flex flex-wrap items-center gap-2"><strong className="text-sm text-[var(--lit-navy,#0B2545)]">{o.company_name || o.customer_name}</strong><AdminPill tone={o.status === "ask" ? "red" : o.status === "accepted" ? "green" : "blue"}>{stateText(o, time)}</AdminPill></span>
                  <span className="mt-0.5 block truncate text-xs text-[var(--lit-text-muted,#52677C)]">{[price(o), o.work].join(" · ")}</span>
                </button>
                <span className="flex shrink-0 flex-wrap gap-2">
                  {o.status === "ask" || o.status === "held" ? <><button type="button" onClick={() => void press({ do: "send", id: o.id }, "The quotation was sent.")} className={adminButton("primary", "sm")}><Send className="h-3.5 w-3.5" aria-hidden />Send now</button><button type="button" onClick={() => void press({ do: "stop", id: o.id }, "Stopped. Nothing goes out.")} className={adminButton("danger", "sm")}>Stop</button></> : null}
                  {o.status === "accepted" && o.kind === "repair" ? <button type="button" onClick={() => void press({ do: "repaired", id: o.id }, "Noted as repaired. They got the page with the payment.")} className={adminButton("success", "sm")}><Wrench className="h-3.5 w-3.5" aria-hidden />We repaired it</button> : null}
                  <DeleteButton kind="order" id={o.id} name={o.number} keep={paidOrder(o)} />
                </span>
              </li>
            ))}
          </ul>
        </AdminCard>
      ) : null}
      <AdminCard title={due.length ? `Due now: ${due.length}` : "Due now"} action={all(due)}>{due.length ? list(due) : <AdminEmpty title="Nothing is due today" body="Second and last messages appear here on the right day." />}</AdminCard>
      <AdminCard title="Next businesses to write to" action={all(next)}>{next.length ? list(next) : <AdminEmpty title="You have written to every business" />}</AdminCard>
    </div>
  );
}
