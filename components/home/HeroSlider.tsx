"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { T100Banner } from "@/components/events/T100Banner";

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
                <T100Banner ctaHref={EVENT_HREF} logoHref={EVENT_HREF} />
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
