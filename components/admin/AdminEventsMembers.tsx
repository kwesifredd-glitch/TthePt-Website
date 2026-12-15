"use client";

import { useCallback, useEffect, useState } from "react";
import { KeyRound, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Member, TicketOrder } from "@/lib/store";

type EventSummary = { id: string; name: string; dateLabel: string; capacity: number; sold: number; held: number; revenue: number };
type SafeMember = Omit<Member, "codeHash">;

const card = "p-6 bg-white border border-slate-200 shadow-sm rounded-3xl text-slate-900";
const label = "text-[10px] font-black uppercase tracking-widest text-slate-500";

export function AdminTickets() {
    const [events, setEvents] = useState<EventSummary[]>([]);
    const [orders, setOrders] = useState<TicketOrder[]>([]);
    const [showAll, setShowAll] = useState(false);

    const load = useCallback(() => {
        fetch("/api/admin/tickets", { cache: "no-store" })
            .then(r => r.json())
            .then(data => {
                setEvents(data.events || []);
                setOrders(data.orders || []);
            })
            .catch(() => {});
    }, []);

    useEffect(() => { load(); }, [load]);

    const removeOrder = async (order: TicketOrder) => {
        const note = order.status === "paid" ? " Refund them in Stripe first if they paid." : "";
        if (!confirm(`Remove ${order.name}'s order (${order.quantity} ticket${order.quantity === 1 ? "" : "s"})? This frees the tickets.${note}`)) return;
        await fetch(`/api/admin/tickets?id=${encodeURIComponent(order.id)}`, { method: "DELETE" });
        load();
    };

    const visible = showAll ? orders : orders.filter(o => o.status === "paid");

    return (
        <div className="space-y-6">
            {events.map(ev => (
                <div key={ev.id} className={card}>
                    <h2 className="text-2xl font-black uppercase italic tracking-tight text-zinc-950">{ev.name}</h2>
                    <p className="text-slate-500 text-xs font-bold mb-5">{ev.dateLabel}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div><p className={label}>Sold</p><p className="text-3xl font-black">{ev.sold}<span className="text-base text-slate-400"> / {ev.capacity}</span></p></div>
                        <div><p className={label}>Left</p><p className="text-3xl font-black">{Math.max(ev.capacity - ev.sold - ev.held, 0)}</p></div>
                        <div><p className={label}>Being paid for now</p><p className="text-3xl font-black">{ev.held}</p></div>
                        <div><p className={label}>Takings</p><p className="text-3xl font-black">£{ev.revenue.toFixed(2)}</p></div>
                    </div>
                </div>
            ))}

            <div className={card}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h3 className="text-lg font-black uppercase italic tracking-tight text-zinc-950">Door list</h3>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setShowAll(v => !v)} className="rounded-xl text-xs font-black uppercase">
                            {showAll ? "Paid only" : "Show all orders"}
                        </Button>
                        <Button size="sm" onClick={() => window.print()} className="rounded-xl text-xs font-black uppercase">Print</Button>
                    </div>
                </div>
                {visible.length === 0 ? (
                    <p className="text-slate-500 text-sm font-bold py-8 text-center">No tickets sold yet.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left border-b border-slate-200">
                                    <th className={`${label} py-2 pr-4`}>Name</th>
                                    <th className={`${label} py-2 pr-4`}>Email</th>
                                    <th className={`${label} py-2 pr-4`}>Tickets</th>
                                    <th className={`${label} py-2 pr-4`}>Ref</th>
                                    <th className={`${label} py-2 pr-4`}>Status</th>
                                    <th className={`${label} py-2 pr-4`}>Bought</th>
                                    <th className="print:hidden"><span className="sr-only">Remove</span></th>
                                </tr>
                            </thead>
                            <tbody>
                                {visible.map(o => (
                                    <tr key={o.id} className="border-b border-slate-100">
                                        <td className="py-3 pr-4 font-black">{o.name}</td>
                                        <td className="py-3 pr-4 text-slate-600">{o.email}</td>
                                        <td className="py-3 pr-4 font-black">{o.quantity}</td>
                                        <td className="py-3 pr-4 font-mono text-xs">{o.id.slice(3, 11).toUpperCase()}</td>
                                        <td className="py-3 pr-4 text-xs font-black uppercase">{o.status}</td>
                                        <td className="py-3 pr-4 text-slate-500 text-xs">{new Date(o.paidAt || o.createdAt).toLocaleString("en-GB")}</td>
                                        <td className="py-3 text-right print:hidden">
                                            <Button variant="outline" size="sm" onClick={() => removeOrder(o)} aria-label={`Remove ${o.name}'s order`} className="rounded-xl text-red-600 border-red-200 hover:bg-red-50">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export function AdminMembers() {
    const [members, setMembers] = useState<SafeMember[]>([]);
    const [email, setEmail] = useState("");
    const [name, setName] = useState("");
    const [issued, setIssued] = useState<{ email: string; code: string } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(() => {
        fetch("/api/admin/members", { cache: "no-store" })
            .then(r => r.json())
            .then(data => setMembers(data.members || []))
            .catch(() => {});
    }, []);

    useEffect(load, [load]);

    const issue = async (forEmail: string, forName: string) => {
        setBusy(true);
        setError(null);
        try {
            const res = await fetch("/api/admin/members", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: forEmail, name: forName }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || "Could not create a code.");
                return;
            }
            setIssued(data);
            setEmail("");
            setName("");
            load();
        } finally {
            setBusy(false);
        }
    };

    const remove = async (memberEmail: string) => {
        if (!confirm(`Remove meal plan access for ${memberEmail}?`)) return;
        await fetch(`/api/admin/members?email=${encodeURIComponent(memberEmail)}`, { method: "DELETE" });
        load();
    };

    return (
        <div className="space-y-6">
            <div className={card}>
                <h2 className="text-2xl font-black uppercase italic tracking-tight text-zinc-950">Meal plan members</h2>
                <p className="text-slate-500 text-xs font-bold mt-1 mb-5">
                    Clients who pay online get a code automatically. Give anyone else access here, then send them the code yourself.
                    Making a new code for someone replaces their old one.
                </p>
                <form onSubmit={e => { e.preventDefault(); issue(email, name); }} className="grid sm:grid-cols-12 gap-3">
                    <Input value={name} onChange={e => setName(e.target.value)} placeholder="Client name" className="sm:col-span-4 h-12 rounded-xl border-slate-300 text-zinc-950" />
                    <Input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="client@email.com" className="sm:col-span-5 h-12 rounded-xl border-slate-300 text-zinc-950" />
                    <Button type="submit" disabled={busy} className="sm:col-span-3 h-12 rounded-xl font-black uppercase text-xs">
                        <KeyRound className="h-4 w-4 mr-2" />Give access
                    </Button>
                </form>
                {error && <p className="mt-3 text-sm font-bold text-red-600">{error}</p>}
                {issued && (
                    <div className="mt-5 p-5 rounded-2xl bg-emerald-50 border border-emerald-200">
                        <p className="text-xs font-bold text-emerald-800 mb-2">
                            Access code for {issued.email}. Send it to them now: it won&apos;t be shown again.
                        </p>
                        <p className="text-3xl font-black font-mono tracking-widest text-zinc-950 select-all">{issued.code}</p>
                    </div>
                )}
            </div>

            <div className={card}>
                <h3 className="text-lg font-black uppercase italic tracking-tight text-zinc-950 mb-4 flex items-center gap-2">
                    <Users className="h-5 w-5" /> {members.length} member{members.length === 1 ? "" : "s"}
                </h3>
                {members.length === 0 ? (
                    <p className="text-slate-500 text-sm font-bold py-8 text-center">No members yet.</p>
                ) : (
                    <ul className="divide-y divide-slate-100">
                        {members.map(m => (
                            <li key={m.email} className="py-3 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <p className="font-black text-zinc-950">{m.name || m.email}</p>
                                    <p className="text-xs text-slate-500 font-bold">
                                        {m.email} · {m.source === "booking" ? "paid online" : "added by admin"} · {m.lastLoginAt ? `last signed in ${new Date(m.lastLoginAt).toLocaleDateString("en-GB")}` : "never signed in"}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Button variant="outline" size="sm" disabled={busy} onClick={() => issue(m.email, m.name)} className="rounded-xl text-xs font-black uppercase">New code</Button>
                                    <Button variant="outline" size="sm" onClick={() => remove(m.email)} aria-label={`Remove ${m.email}`} className="rounded-xl text-red-600 border-red-200 hover:bg-red-50">
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}

