"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle, Loader2, Minus, Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmbeddedPayment } from "@/components/booking/EmbeddedPayment";
import type { TicketedEvent } from "@/lib/events";

type Availability = { remaining: number; capacity: number; onSale: boolean };
type Confirmation = { reference: string; quantity: number; total: number; email: string };
type Result = "checking" | "paid" | "processing" | "failed";

const yellow = "text-[#FFC501]";

export function TicketBox({ event }: { event: TicketedEvent }) {
    const [availability, setAvailability] = useState<Availability | null>(null);
    const [quantity, setQuantity] = useState(1);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [ageConfirmed, setAgeConfirmed] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [clientSecret, setClientSecret] = useState<string | null>(null);
    const [orderId, setOrderId] = useState<string | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

    const loadAvailability = () =>
        fetch(`/api/events/${event.slug}`, { cache: "no-store" })
            .then(res => res.json())
            .then((data: Availability) => setAvailability(data))
            .catch(() => setAvailability(null));

    useEffect(() => {
        loadAvailability();
        // Stripe returns the buyer to /events/<slug>?session_id=...; check the payment
        const sessionId = new URLSearchParams(window.location.search).get("session_id");
        if (!sessionId) return;
        setResult("checking");
        document.getElementById("tickets")?.scrollIntoView();
        fetch(`/api/events/${event.slug}/tickets?session_id=${encodeURIComponent(sessionId)}`)
            .then(async res => {
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error);
                if (data.order) setConfirmation(data.order);
                setResult(data.status === "paid" ? "paid" : data.status === "complete" ? "processing" : "failed");
            })
            .catch(() => setResult("failed"));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [event.slug]);

    const remaining = availability?.remaining ?? event.capacity;
    const maxQuantity = Math.max(1, Math.min(event.maxPerOrder, remaining));

    const handleBuy = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch(`/api/events/${event.slug}/tickets`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, quantity, ageConfirmed }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(data.error || "Something went wrong. Please try again.");
                if (res.status === 409) loadAvailability();
                return;
            }
            setOrderId(data.orderId);
            setClientSecret(data.clientSecret);
        } catch {
            setError("We couldn't reach the server. Check your connection and try again.");
        } finally {
            setIsLoading(false);
        }
    };

    // Going back mid-payment frees the held tickets
    const handleCancel = async () => {
        setIsLoading(true);
        try {
            if (orderId) {
                const res = await fetch(`/api/events/${event.slug}/tickets`, {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ orderId }),
                });
                const data = await res.json().catch(() => ({}));
                if (data.paid) {
                    setResult("paid");
                    return;
                }
            }
            setClientSecret(null);
            setOrderId(null);
            loadAvailability();
        } finally {
            setIsLoading(false);
        }
    };

    if (result) {
        const copy = {
            checking: { title: "Checking your payment", note: "This only takes a few seconds." },
            paid: { title: "You're in", note: `Your receipt is on its way to ${confirmation?.email || "your email"}. Show it, or your name, at the door.` },
            processing: { title: "Nearly there", note: "Your payment is still going through. Your receipt will be emailed once it clears." },
            failed: { title: "Payment not completed", note: "No tickets were bought and you haven't been charged." },
        }[result];
        const Icon = result === "failed" ? AlertCircle : result === "checking" ? Loader2 : CheckCircle;
        return (
            <div className="glass-card rounded-[2rem] p-6 sm:p-10 text-center">
                <Icon className={`h-14 w-14 mx-auto mb-6 ${result === "failed" ? "text-red-400" : yellow} ${result === "checking" ? "animate-spin" : ""}`} />
                <h3 className="text-3xl sm:text-4xl font-black uppercase italic tracking-tighter mb-3">{copy.title}</h3>
                {result === "paid" && confirmation && (
                    <p className="text-lg font-black text-white mb-3">
                        {confirmation.quantity} ticket{confirmation.quantity > 1 ? "s" : ""} · £{confirmation.total.toFixed(2)} · Ref {confirmation.reference}
                    </p>
                )}
                <p className="text-gray-400 font-bold mb-2">{copy.note}</p>
                {result === "paid" && <p className="text-gray-400 font-bold">{event.dateLabel}, {event.timeLabel} at {event.venue}, {event.address}.</p>}
                {result === "failed" && (
                    <Button onClick={() => window.location.assign(`/events/${event.slug}#tickets`)} className="mt-6 h-14 px-10 rounded-full bg-[#FFC501] text-black font-black uppercase tracking-widest hover:bg-white">
                        Try again
                    </Button>
                )}
            </div>
        );
    }

    if (clientSecret) {
        return (
            <div className="space-y-4">
                <EmbeddedPayment clientSecret={clientSecret} />
                <p className="text-[10px] font-black tracking-widest uppercase text-gray-500 text-center">
                    Your tickets are held for 30 minutes while you pay
                </p>
                <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isLoading}
                    className="w-full text-white/40 hover:text-white text-[10px] font-black tracking-widest uppercase transition-colors cursor-pointer"
                >
                    {isLoading ? "One moment..." : "Change my order"}
                </button>
            </div>
        );
    }

    const soldOut = availability !== null && availability.remaining === 0;
    const notOnSale = availability !== null && !availability.onSale;

    return (
        <form onSubmit={handleBuy} className="glass-card rounded-[2rem] p-6 sm:p-10 space-y-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className={`text-[10px] font-black uppercase tracking-[0.3em] ${yellow} mb-1`}>Tickets</p>
                    <p className="text-4xl font-black italic tracking-tighter">£{event.price}<span className="text-base text-gray-400 not-italic"> each</span></p>
                </div>
                <p className="text-right text-xs font-black uppercase tracking-widest text-gray-400">
                    {availability === null ? " " : soldOut ? "Sold out" : `${remaining} of ${event.capacity} left`}
                </p>
            </div>

            {error && (
                <div role="alert" className="p-4 rounded-2xl border border-red-500/30 bg-red-500/10 text-sm font-bold text-red-300">{error}</div>
            )}

            {soldOut ? (
                <p className="text-gray-300 font-bold">All 100 places have gone. Follow <a href="https://www.instagram.com/_tthept__" target="_blank" rel="noopener noreferrer" className={`${yellow} underline`}>@_tthept__</a> in case any come back.</p>
            ) : notOnSale ? (
                <p className="text-gray-300 font-bold">Tickets aren&apos;t on sale right now. Check back soon.</p>
            ) : (
                <>
                    <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-black/40 border border-white/10">
                        <span className="text-xs font-black uppercase tracking-widest text-gray-300">How many?</span>
                        <div className="flex items-center gap-4">
                            <button type="button" aria-label="One fewer ticket" onClick={() => setQuantity(q => Math.max(1, q - 1))} disabled={quantity <= 1}
                                className="w-11 h-11 rounded-full border border-white/20 flex items-center justify-center disabled:opacity-30 hover:border-white cursor-pointer">
                                <Minus className="h-4 w-4" />
                            </button>
                            <span className="text-2xl font-black w-6 text-center" aria-live="polite">{quantity}</span>
                            <button type="button" aria-label="One more ticket" onClick={() => setQuantity(q => Math.min(maxQuantity, q + 1))} disabled={quantity >= maxQuantity}
                                className="w-11 h-11 rounded-full border border-white/20 flex items-center justify-center disabled:opacity-30 hover:border-white cursor-pointer">
                                <Plus className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                        <label className="space-y-2">
                            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400">Full name</span>
                            <Input required autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name"
                                className="h-14 bg-black/40 border-white/10 rounded-2xl text-base font-bold" />
                        </label>
                        <label className="space-y-2">
                            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400">Email</span>
                            <Input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"
                                className="h-14 bg-black/40 border-white/10 rounded-2xl text-base font-bold" />
                        </label>
                    </div>

                    <label className="flex items-start gap-3 text-sm font-bold text-gray-300 cursor-pointer">
                        <input type="checkbox" required checked={ageConfirmed} onChange={e => setAgeConfirmed(e.target.checked)} className="mt-1 h-4 w-4 accent-[#FFC501]" />
                        Everyone I&apos;m buying for is {event.minAge} or over.
                    </label>

                    <Button type="submit" disabled={isLoading || availability === null}
                        className="w-full h-16 rounded-full bg-[#FFC501] text-black font-black uppercase tracking-[0.2em] hover:bg-white transition-colors cursor-pointer">
                        <Ticket className="mr-2 h-5 w-5" />
                        {isLoading ? "One moment..." : `Buy ${quantity} ticket${quantity > 1 ? "s" : ""} · £${event.price * quantity}`}
                    </Button>
                    <p className="text-xs text-gray-500 font-bold text-center">Secure payment by Stripe. Your receipt is your confirmation.</p>
                </>
            )}
        </form>
    );
}
