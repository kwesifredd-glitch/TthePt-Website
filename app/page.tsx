"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { AnimatedSection, StaggerContainer, StaggerItem } from "@/components/ui/animated-section";
import { HeroSlider } from "@/components/home/HeroSlider";
import {
  ArrowRight,
  Users,
  Target,
  Shield,
  Zap
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

type VaultItem = { src: string; title: string; category: string; alt: string; href?: string };
type InstagramPost = { id: string; image: string; link: string; caption: string; isVideo: boolean; postedAt: string };

// Built-in photos from @_tthept__, shown until (or whenever) the live Instagram feed isn't available
const galleryItems: VaultItem[] = [
  { src: '/instagram/rugby-half.jpg', title: 'Rugby Half Marathon', category: 'Race Day', alt: 'Terrence with his medal after the Rugby Half Marathon' },
  { src: '/instagram/coventry-10k.jpg', title: 'Coventry 10K', category: 'Race Day', alt: 'Terrence holding his medal after the Coventry 10K' },
  { src: '/instagram/marathon-finish.jpg', title: 'Medal Earned', category: 'Endurance', alt: 'Terrence after a race with his finisher medal' },
  { src: '/instagram/lisbon-half.jpg', title: 'Lisbon Half Marathon', category: 'Finish Line', alt: 'Terrence crossing the finish line of the Lisbon Half Marathon' },
  { src: '/instagram/class-packed.jpg', title: 'Foundry Gym, Coventry', category: 'Tuesday Class', alt: 'The Welcome to Foundry Gym Coventry wall where Terrence runs his Tuesday class' },
];

// First line of the caption, without hashtags or mentions, short enough for a card title
function captionTitle(caption: string): string {
  const line = caption.split("\n").map(l => l.replace(/[#@][\w.]+/g, "").trim()).find(Boolean) || "";
  return line.length > 42 ? `${line.slice(0, 40).trimEnd()}…` : line || "On Instagram";
}

function toVaultItem(post: InstagramPost): VaultItem {
  const date = post.postedAt ? new Date(post.postedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
  return {
    src: post.image,
    title: captionTitle(post.caption),
    category: [post.isVideo ? "Reel" : "Post", date].filter(Boolean).join(" · "),
    alt: post.caption ? post.caption.slice(0, 140) : "Instagram post by @_tthept__",
    href: post.link,
  };
}

// Opens the post on Instagram when a card shows a live post
function VaultLink({ item }: { item: VaultItem }) {
  if (!item.href) return null;
  return (
    <a href={item.href} target="_blank" rel="noopener noreferrer" className="absolute inset-0 z-10 rounded-[2rem] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" aria-label={`View on Instagram: ${item.title}`} />
  );
}

export default function Home() {
  // Newest Instagram posts replace the built-in photos once they load
  const [vault, setVault] = useState<VaultItem[]>(galleryItems);

  useEffect(() => {
    fetch("/api/instagram")
      .then(r => (r.ok ? r.json() : { posts: [] }))
      .then(({ posts }: { posts?: InstagramPost[] }) => {
        if (!posts?.length) return;
        const live = posts.slice(0, 5).map(toVaultItem);
        setVault([...live, ...galleryItems.slice(live.length)]);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-black overflow-x-hidden selection:bg-primary selection:text-white">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative min-h-[95vh] pt-20 flex items-center bg-black overflow-hidden">
          <HeroSlider>
          <div className="container-custom relative z-10 py-12 md:py-24 pl-4 sm:pl-6 lg:pl-8 -ml-2 sm:-ml-4 lg:-ml-8 xl:-ml-12">
            <StaggerContainer className="max-w-3xl space-y-6 md:space-y-8">
              <StaggerItem direction="down">
                <div className="inline-flex items-center gap-2 bg-primary/25 backdrop-blur-md text-primary px-4 py-2 rounded-full text-xs md:text-sm font-black tracking-[0.2em] uppercase border border-primary/40 shadow-[0_0_20px_rgba(255,77,0,0.3)]">
                  <Zap className="h-4 w-4 fill-primary" />
                  Elite Performance Coaching
                </div>
              </StaggerItem>

              <StaggerItem direction="up">
                <h1 className="text-5xl sm:text-7xl md:text-8xl font-black tracking-tighter leading-[0.95] text-white uppercase italic drop-shadow-md">
                  ELITE <br />
                  <span className="text-primary not-italic">PERFORMANCE</span> <br />
                  COACHING
                </h1>
              </StaggerItem>

              <StaggerItem direction="up">
                <p className="text-lg sm:text-xl md:text-2xl text-gray-200 max-w-xl font-medium leading-relaxed drop-shadow-sm">
                  Transform your physique and mindset with science-backed training tailored for high achievers.
                </p>
              </StaggerItem>

              <StaggerItem direction="up">
                <div className="flex flex-col sm:flex-row gap-4 pt-2">
                  <Button size="lg" className="text-base md:text-lg px-8 md:px-10 h-14 md:h-16 rounded-full bg-primary hover:bg-orange-600 transition-all hover:scale-105 shadow-[0_0_30px_rgba(255,77,0,0.4)] text-white" asChild>
                    <Link href="/booking">Start Your Transformation <ArrowRight className="ml-2 h-5 w-5" /></Link>
                  </Button>
                  <Button size="lg" variant="outline" className="text-base md:text-lg px-8 md:px-10 h-14 md:h-16 rounded-full border-white/40 bg-transparent text-white hover:bg-white hover:text-black transition-all backdrop-blur-sm" asChild>
                    <Link href="/about">The Method</Link>
                  </Button>
                </div>
              </StaggerItem>
            </StaggerContainer>
          </div>
          </HeroSlider>
        </section>

        {/* T100 event */}
        <section className="bg-black border-y border-[#FFC501]/30">
          <Link href="/events/t100" className="group container-custom flex flex-col sm:flex-row items-center gap-6 sm:gap-10 py-10 md:py-12">
            <Image src="/events/t100/mark.jpg" alt="" width={400} height={400} className="w-24 h-24 md:w-28 md:h-28 rounded-2xl shrink-0" />
            <div className="flex-1 text-center sm:text-left">
              <p className="text-xs font-black text-[#FFC501] tracking-[0.3em] uppercase mb-2">New event · 100 places</p>
              <h2 className="text-3xl md:text-5xl font-black italic uppercase tracking-tighter text-white leading-none mb-2">T100 with Izzy</h2>
              <p className="text-gray-300 font-bold">Live kettlebell HIIT · Sat 16 Jan, 11am · The Box, Coventry · £15</p>
            </div>
            <span className="inline-flex items-center h-14 px-8 rounded-full bg-[#FFC501] text-black font-black uppercase tracking-widest text-sm group-hover:bg-white transition-colors">
              Buy tickets <ArrowRight className="ml-2 h-5 w-5" />
            </span>
          </Link>
        </section>

        {/* Feature Grid - The "Why" */}
        <section className="py-20 md:py-32 bg-white text-black">
          <div className="container-custom">
            <AnimatedSection className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-end mb-16 md:mb-24">
              <div>
                <h2 className="text-xs font-black text-primary tracking-[0.3em] uppercase mb-3">The Advantage</h2>
                <h3 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-tight uppercase italic">
                  NOT JUST <br /><span className="not-italic text-primary">A WORKOUT.</span>
                </h3>
              </div>
              <p className="text-lg md:text-xl text-gray-600 max-w-md font-medium leading-relaxed">
                We blend biomechanics, nutrition, and psychology to deliver sustainable, world-class results.
              </p>
            </AnimatedSection>

            <StaggerContainer className="grid md:grid-cols-3 gap-6 md:gap-8">
              {[
                {
                  icon: Target,
                  title: "Precision Programming",
                  desc: "Every rep and calorie is accounted for based on your specific metabolism and goals."
                },
                {
                  icon: Shield,
                  title: "Longevity Focused",
                  desc: "Train harder for longer. We prioritize joint health and mobility alongside strength."
                },
                {
                  icon: Users,
                  title: "Elite Community",
                  desc: "Join a network of high-performers who push each other to be better every day."
                }
              ].map((feature, idx) => (
                <StaggerItem key={idx}>
                  <div className="group h-full p-8 md:p-10 rounded-3xl bg-zinc-50 border border-zinc-200/80 hover:bg-black hover:text-white transition-all duration-500 hover:shadow-2xl hover:-translate-y-2">
                    <div className="bg-primary/10 w-14 h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center text-primary mb-6 md:mb-8 group-hover:bg-primary group-hover:text-white transition-all duration-300 group-hover:scale-110">
                      <feature.icon className="h-7 w-7 md:h-8 md:w-8" />
                    </div>
                    <h4 className="text-xl md:text-2xl font-black mb-3 tracking-tight uppercase italic">{feature.title}</h4>
                    <p className="text-muted-foreground group-hover:text-gray-400 transition-colors font-medium leading-relaxed text-base md:text-lg">
                      {feature.desc}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* Gallery Section - THE VAULT */}
        <section className="py-20 md:py-32 bg-zinc-950 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 blur-[140px] rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>

          <div className="container-custom">
            <AnimatedSection className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16 md:mb-20">
              <div>
                <h2 className="text-xs font-black text-primary tracking-[0.4em] uppercase mb-3">On Instagram</h2>
                <h3 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tighter italic uppercase leading-none">THE <span className="text-primary not-italic">VAULT</span></h3>
              </div>
              <p className="text-gray-400 max-w-md font-bold uppercase tracking-widest text-xs md:text-sm italic">
                Race days, classes and community runs.{" "}
                <a href="https://www.instagram.com/_tthept__" target="_blank" rel="noopener noreferrer" className="text-primary not-italic hover:underline">
                  Follow @_tthept__
                </a>
              </p>
            </AnimatedSection>

            {/* Responsive Vault Grid: Single Column on Mobile, 12-Col Grid on Desktop */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[600px] md:h-[750px]">
              {/* Item 1 - Tall */}
              <AnimatedSection direction="left" className="md:col-span-4 h-[350px] md:h-auto relative group overflow-hidden rounded-[2rem] border border-white/10">
                <Image src={vault[0].src} alt={vault[0].alt} fill unoptimized={vault[0].src.startsWith("http")} className="object-cover transition-transform duration-700 group-hover:scale-110" />
                <VaultLink item={vault[0]} />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-90"></div>
                <div className="absolute bottom-6 left-6 right-6">
                  <p className="text-[10px] font-black text-primary tracking-[0.3em] mb-1 uppercase">{vault[0].category}</p>
                  <h4 className="text-xl md:text-2xl font-black italic uppercase text-white tracking-tighter">{vault[0].title}</h4>
                </div>
              </AnimatedSection>

              {/* Middle Column */}
              <div className="md:col-span-5 grid grid-cols-1 gap-6 md:grid-rows-2">
                <AnimatedSection direction="up" className="h-[280px] md:h-auto relative group overflow-hidden rounded-[2rem] border border-white/10">
                  <Image src={vault[1].src} alt={vault[1].alt} fill unoptimized={vault[1].src.startsWith("http")} className="object-cover transition-transform duration-700 group-hover:scale-110" />
                  <VaultLink item={vault[1]} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-90"></div>
                  <div className="absolute bottom-6 left-6 right-6">
                    <p className="text-[10px] font-black text-primary tracking-[0.3em] mb-1 uppercase">{vault[1].category}</p>
                    <h4 className="text-xl font-black italic uppercase text-white tracking-tighter">{vault[1].title}</h4>
                  </div>
                </AnimatedSection>

                <AnimatedSection direction="up" delay={0.1} className="h-[280px] md:h-auto relative group overflow-hidden rounded-[2rem] border border-white/10">
                  <Image src={vault[3].src} alt={vault[3].alt} fill unoptimized={vault[3].src.startsWith("http")} className="object-cover transition-transform duration-700 group-hover:scale-110" />
                  <VaultLink item={vault[3]} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-90"></div>
                  <div className="absolute bottom-6 left-6 right-6">
                    <p className="text-[10px] font-black text-primary tracking-[0.3em] mb-1 uppercase">{vault[3].category}</p>
                    <h4 className="text-xl font-black italic uppercase text-white tracking-tighter">{vault[3].title}</h4>
                  </div>
                </AnimatedSection>
              </div>

              {/* Right Column */}
              <div className="md:col-span-3 grid grid-cols-1 gap-6 md:grid-rows-3">
                <AnimatedSection direction="right" className="h-[300px] md:h-auto md:row-span-2 relative group overflow-hidden rounded-[2rem] border border-white/10">
                  <Image src={vault[2].src} alt={vault[2].alt} fill unoptimized={vault[2].src.startsWith("http")} className="object-cover transition-transform duration-700 group-hover:scale-110" />
                  <VaultLink item={vault[2]} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-90"></div>
                  <div className="absolute bottom-6 left-6 right-6">
                    <p className="text-[10px] font-black text-primary tracking-[0.3em] mb-1 uppercase">{vault[2].category}</p>
                    <h4 className="text-xl font-black italic uppercase text-white tracking-tighter">{vault[2].title}</h4>
                  </div>
                </AnimatedSection>

                <AnimatedSection direction="right" delay={0.15} className="h-[220px] md:h-auto relative group overflow-hidden rounded-[2rem] border border-white/10">
                  <Image src={vault[4].src} alt={vault[4].alt} fill unoptimized={vault[4].src.startsWith("http")} className="object-cover transition-transform duration-700 group-hover:scale-110" />
                  <VaultLink item={vault[4]} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-90"></div>
                  <div className="absolute bottom-5 left-5 right-5">
                    <p className="text-[10px] font-black text-primary tracking-[0.3em] mb-1 uppercase">{vault[4].category}</p>
                    <h4 className="text-sm font-black italic uppercase text-white tracking-tighter">{vault[4].title}</h4>
                  </div>
                </AnimatedSection>
              </div>
            </div>
          </div>
        </section>

        {/* Results / CTA */}
        <section className="py-0 overflow-hidden">
          <div className="relative bg-primary px-6 py-20 md:py-32">
            <AnimatedSection direction="up" className="container-custom relative z-10 flex flex-col items-center text-center">
              <h2 className="text-4xl sm:text-6xl md:text-8xl font-black text-white tracking-tighter mb-6 md:mb-8 italic uppercase leading-tight">
                Ready to be <br /><span className="not-italic">unbreakable?</span>
              </h2>
              <p className="text-white/95 text-lg md:text-2xl max-w-2xl font-bold mb-10 md:mb-12 leading-relaxed">
                New clients welcome. Pick a package and book your first session online in a couple of minutes.
              </p>
              <Button size="lg" className="bg-white text-black hover:bg-black hover:text-white text-lg md:text-xl px-10 md:px-14 h-16 md:h-20 rounded-full font-black transition-all hover:scale-105 shadow-2xl" asChild>
                <Link href="/booking">Secure Your Spot <ArrowRight className="ml-2 h-6 w-6" /></Link>
              </Button>
            </AnimatedSection>

            {/* Background Text Decor */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10 overflow-hidden">
              <span className="text-[15rem] md:text-[22rem] font-black text-white whitespace-nowrap leading-none select-none uppercase">
                TTHEPT PERFORMANCE
              </span>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

