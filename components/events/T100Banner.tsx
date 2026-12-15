import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const YELLOW = "text-[#FFC501]";

// The T100 banner: the class photo with the logo and event details as live text.
// Fills its positioned parent; used as the homepage hero slide and the T100 page hero.
export function T100Banner({
    heading: Heading = "h2",
    ctaHref,
    logoHref,
}: {
    heading?: "h1" | "h2";
    ctaHref: string;
    logoHref?: string;
}) {
    const logo = (
        <Image
            src="/events/t100/logo.png"
            alt="T100 by TthePT with Izzy"
            width={502}
            height={807}
            priority
            className="w-32 sm:w-40 md:w-52 lg:w-64 h-auto"
        />
    );

    return (
        <>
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
                <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10 lg:gap-14 text-center md:text-left w-full">
                    {logoHref ? (
                        <Link href={logoHref} className="shrink-0">{logo}</Link>
                    ) : (
                        <div className="shrink-0">{logo}</div>
                    )}

                    <div className="space-y-5 md:space-y-7">
                        {/* Same type as the site's own hero: heavy italic caps, the coloured line upright */}
                        <Heading className="font-black uppercase italic tracking-tighter leading-[0.95] text-4xl sm:text-6xl lg:text-7xl xl:text-8xl text-white drop-shadow-md">
                            Consistency
                            <br />
                            <span className={`${YELLOW} not-italic`}>changes people.</span>
                        </Heading>
                        <p className="font-bold uppercase tracking-wide text-gray-200 text-base sm:text-xl lg:text-2xl leading-snug">
                            Sat 16 Jan <span className={YELLOW} aria-hidden="true">•</span> 11am–12pm
                            <br />
                            The Box, Coventry <span className={YELLOW} aria-hidden="true">•</span> £15
                        </p>
                        <Link
                            href={ctaHref}
                            className="inline-flex items-center h-14 md:h-16 px-8 md:px-10 rounded-full bg-[#FFC501] text-black font-black uppercase tracking-widest text-sm md:text-base hover:bg-white transition-colors"
                        >
                            Buy tickets <ArrowRight className="ml-2 h-5 w-5" />
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}
