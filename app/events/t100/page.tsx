import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Calendar, Clock, MapPin, Ticket, Users, Flame, Timer, Repeat, Droplets } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { TicketBox } from "@/components/events/TicketBox";
import { T100 } from "@/lib/events";

export const metadata: Metadata = {
    title: "T100 by TthePT | Kettlebell HIIT, Coventry",
    description: `${T100.tagline} ${T100.dateLabel}, ${T100.timeLabel} at ${T100.venue}, Coventry. £${T100.price}, ages ${T100.minAge}+, 100 places.`,
    openGraph: { images: ["/events/t100/banner.jpg"] },
};

const details = [
    { icon: Calendar, label: "Date", value: T100.dateLabel },
    { icon: Clock, label: "Time", value: T100.timeLabel },
    { icon: MapPin, label: "Venue", value: `${T100.venue}, ${T100.address}` },
    { icon: Ticket, label: "Tickets", value: `£${T100.price}, ages ${T100.minAge}+` },
    { icon: Users, label: "Places", value: `${T100.capacity} only` },
];

// DRAFT copy: replace with the client's wording when it arrives
const expectations = [
    { icon: Flame, title: "Kettlebell HIIT, live", body: "An hour of kettlebell intervals led by Terrence and Izzy, with up to 100 people training together." },
    { icon: Timer, title: "Every level welcome", body: "Every move can be scaled up or down, so beginners and regulars work just as hard." },
    { icon: Repeat, title: "Day one of 100", body: "T100 kicks off a 100-day challenge. Give it 100 days and see what consistency does." },
    { icon: Droplets, title: "What to bring", body: "Water, a towel and trainers." },
];

const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${T100.venue}, ${T100.address}`)}`;

export default function T100Page() {
    return (
        <div className="flex flex-col min-h-screen bg-black text-white overflow-x-hidden">
            <Navbar />

            <main className="flex-1">
                {/* Hero: the full banner on wider screens, the logo and headline on phones */}
                <section className="relative pt-24 md:pt-28 bg-black">
                    <div className="hidden md:block relative w-full aspect-[1920/800]">
                        <Image src="/events/t100/banner.jpg" alt="T100 by TthePT with Izzy. Consistency changes people. Sat 16 Jan, 11am to 12pm, The Box, Coventry, £15." fill priority sizes="100vw" className="object-cover" />
                    </div>
                    <div className="md:hidden container-custom pt-8 pb-4 text-center">
                        <Image src="/events/t100/logo.jpg" alt="T100 by TthePT with Izzy" width={600} height={908} priority className="w-48 h-auto mx-auto mb-8" />
                        <h1 className="text-4xl font-black uppercase tracking-tighter leading-none mb-4">
                            Consistency <span className="block text-[#FFC501]">changes people.</span>
                        </h1>
                        <p className="text-gray-300 font-bold">Sat 16 Jan · 11am to 12pm · The Box, Coventry · £{T100.price}</p>
                    </div>
                    <div className="container-custom flex justify-center py-8">
                        <Button asChild className="h-16 px-12 rounded-full bg-[#FFC501] text-black font-black uppercase tracking-[0.2em] text-base hover:bg-white transition-colors">
                            <Link href="#tickets"><Ticket className="mr-2 h-5 w-5" />Buy tickets</Link>
                        </Button>
                    </div>
                </section>

                {/* Details */}
                <section className="py-16 md:py-24 border-y border-white/5 bg-zinc-950">
                    <div className="container-custom">
                        <h2 className="sr-only md:not-sr-only text-xs font-black text-[#FFC501] tracking-[0.4em] uppercase mb-3">The details</h2>
                        <p className="hidden md:block text-3xl lg:text-5xl font-black uppercase italic tracking-tighter mb-12 max-w-3xl">{T100.tagline}</p>
                        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                            {details.map(({ icon: Icon, label, value }) => (
                                <div key={label} className="glass-card rounded-3xl p-6">
                                    <Icon className="h-6 w-6 text-[#FFC501] mb-4" />
                                    <dt className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400 mb-1">{label}</dt>
                                    <dd className="font-black text-lg leading-snug">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-block mt-6 text-sm font-black uppercase tracking-widest text-[#FFC501] hover:underline">
                            Open in Google Maps &rarr;
                        </a>
                    </div>
                </section>

                {/* What to expect */}
                <section className="py-16 md:py-24">
                    <div className="container-custom">
                        <h2 className="text-4xl md:text-6xl font-black uppercase italic tracking-tighter mb-12">
                            What to <span className="text-[#FFC501] not-italic">expect</span>
                        </h2>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {expectations.map(({ icon: Icon, title, body }) => (
                                <div key={title} className="border-t-2 border-[#FFC501] pt-6">
                                    <Icon className="h-7 w-7 text-[#FFC501] mb-4" />
                                    <h3 className="text-xl font-black uppercase italic tracking-tight mb-2">{title}</h3>
                                    <p className="text-gray-400 font-medium leading-relaxed">{body}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Tickets */}
                <section id="tickets" className="py-16 md:py-24 bg-zinc-950 border-t border-white/5 scroll-mt-24">
                    <div className="container-custom grid lg:grid-cols-12 gap-10 items-start">
                        <div className="lg:col-span-5 space-y-6">
                            <h2 className="text-4xl md:text-6xl font-black uppercase italic tracking-tighter leading-none">
                                Buy <span className="text-[#FFC501] not-italic">tickets</span>
                            </h2>
                            <p className="text-gray-400 font-bold text-lg leading-relaxed">
                                {T100.capacity} places only, £{T100.price} each, for ages {T100.minAge} and over. Pay securely here and Stripe emails your receipt straight away.
                            </p>
                            <Image src="/events/t100/logo.jpg" alt="" width={600} height={908} className="hidden lg:block w-56 h-auto" />
                        </div>
                        <div className="lg:col-span-7">
                            <TicketBox event={T100} />
                        </div>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}
