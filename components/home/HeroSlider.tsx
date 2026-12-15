"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Slide =
    | { kind: "event"; key: string; href: string; ms: number }
    | { kind: "photo"; key: string; src: string; alt: string; position: string; ms: number };

const EVENT_HREF = "/events/t100";

const SLIDES: Slide[] = [
    // T100 first, so it's the first thing visitors see
    { kind: "event", key: "t100", href: EVENT_HREF, ms: 8000 },
    // Photos from @_tthept__ on Instagram
    { kind: "photo", key: "heavy-work", src: "/instagram/heavy-work.jpg", alt: "Terrence training outdoors", position: "50% 30%", ms: 6000 },
    { kind: "photo", key: "community-5k", src: "/instagram/community-5k.jpg", alt: "Group photo after a TthePT community 5K run", position: "50% 55%", ms: 6000 },
    { kind: "photo", key: "tough-10k", src: "/instagram/tough-10k.jpg", alt: "Terrence celebrating with his medal after a 10K", position: "50% 30%", ms: 6000 },
];

const FADE_S = 1.2;
// Foreground swap between the hero text and the T100 banner: out first, then in
const SWAP_S = 0.5;

// Full-bleed hero slider. Photo slides sit behind the main hero text (children) and slowly zoom in;
// the event slide replaces it with the T100 banner and a ticket button.
export function HeroSlider({ children }: { children: ReactNode }) {
    const [index, setIndex] = useState(0);
    const reduceMotion = useReducedMotion();
    const slide = SLIDES[index];
    const isEvent = slide.kind === "event";

    useEffect(() => {
        const timer = setTimeout(() => setIndex(i => (i + 1) % SLIDES.length), slide.ms);
        return () => clearTimeout(timer);
    }, [index, slide.ms]);

    return (
        <>
            <div className="absolute inset-0 z-0 overflow-hidden">
                <AnimatePresence initial={false}>
                    <motion.div
                        key={slide.key}
                        className="absolute inset-0"
                        initial={{ opacity: 0, scale: 1 }}
                        animate={{ opacity: 1, scale: reduceMotion || isEvent ? 1 : 1.15 }}
                        exit={{ opacity: 0 }}
                        transition={{
                            opacity: { duration: FADE_S, ease: "easeInOut" },
                            scale: { duration: slide.ms / 1000 + FADE_S, ease: "linear" },
                        }}
                    >
                        {slide.kind === "photo" ? (
                            <>
                                <Image
                                    src={slide.src}
                                    alt={slide.alt}
                                    fill
                                    sizes="100vw"
                                    className="object-cover opacity-85"
                                    style={{ objectPosition: slide.position }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent"></div>
                                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30"></div>
                            </>
                        ) : (
                            <div className="absolute inset-0 bg-black" />
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* T100 slide: the class photo with the logo and event details as live text.
                Always mounted so the photo is loaded before its slide comes round, and it only
                fades in once the main hero text has faded out (and vice versa), so they never overlap. */}
            <motion.div
                className={cn("absolute inset-0 z-10", !isEvent && "pointer-events-none")}
                initial={false}
                animate={{ opacity: isEvent ? 1 : 0 }}
                transition={{ duration: SWAP_S, delay: isEvent ? SWAP_S : 0, ease: "easeInOut" }}
                aria-hidden={!isEvent}
                inert={!isEvent}
            >
                <div className="absolute inset-0 bg-black">
                    <Image
                        src="/events/t100/hero-bg.jpg"
                        alt=""
                        fill
                        priority
                        sizes="100vw"
                        className="object-cover"
                        style={{ objectPosition: "right center" }}
                    />
                    {/* Keep the text readable where it sits over the photo */}
                    <div className="absolute inset-0 bg-black/70 md:bg-transparent md:bg-gradient-to-r md:from-black md:via-black/85 md:via-45% md:to-transparent"></div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/40"></div>
                </div>

                <div className="relative h-full container-custom flex items-center pt-20 pb-16">
                    <div className="flex flex-col md:flex-row items-center md:items-center gap-6 md:gap-10 lg:gap-14 text-center md:text-left w-full">
                        <Link href={EVENT_HREF} className="shrink-0" aria-label="T100 by TthePT with Izzy">
                            <Image
                                src="/events/t100/logo.jpg"
                                alt="T100 by TthePT with Izzy"
                                width={594}
                                height={900}
                                priority
                                className="w-32 sm:w-40 md:w-52 lg:w-64 h-auto"
                            />
                        </Link>

                        <div className="space-y-5 md:space-y-7">
                            <h2 className="font-black uppercase tracking-tight leading-[0.95] text-4xl sm:text-5xl lg:text-7xl">
                                <span className="text-white">Consistency</span>
                                <br />
                                <span className="text-[#FFC501]">changes people.</span>
                            </h2>
                            <p className="font-bold uppercase text-gray-200 text-base sm:text-xl lg:text-2xl leading-snug">
                                Sat 16 Jan <span className="text-[#FFC501]" aria-hidden="true">•</span> 11am–12pm
                                <br />
                                The Box, Coventry <span className="text-[#FFC501]" aria-hidden="true">•</span> £15
                            </p>
                            <Link
                                href={EVENT_HREF}
                                className="inline-flex items-center h-14 md:h-16 px-8 md:px-10 rounded-full bg-[#FFC501] text-black font-black uppercase tracking-widest text-sm md:text-base hover:bg-white transition-colors"
                            >
                                Buy tickets <ArrowRight className="ml-2 h-5 w-5" />
                            </Link>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* Main hero text, hidden while the event slide shows */}
            <motion.div
                className={cn("relative z-10 w-full", isEvent && "pointer-events-none")}
                initial={false}
                animate={{ opacity: isEvent ? 0 : 1 }}
                transition={{ duration: SWAP_S, delay: isEvent ? 0 : SWAP_S, ease: "easeInOut" }}
                aria-hidden={isEvent}
                inert={isEvent}
            >
                {children}
            </motion.div>

            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex gap-2">
                {SLIDES.map((s, i) => (
                    <button
                        key={s.key}
                        type="button"
                        onClick={() => setIndex(i)}
                        aria-label={s.kind === "event" ? "Show the T100 event" : `Show image ${i} of ${SLIDES.length - 1}`}
                        aria-current={i === index}
                        className={cn(
                            "h-1.5 rounded-full transition-all duration-500 cursor-pointer",
                            i === index ? (s.kind === "event" ? "w-10 bg-[#FFC501]" : "w-10 bg-primary") : "w-4 bg-white/40 hover:bg-white/70"
                        )}
                    />
                ))}
            </div>
        </>
    );
}
