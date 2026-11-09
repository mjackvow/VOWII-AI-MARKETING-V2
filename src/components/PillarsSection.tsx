import React, { useState } from 'react';
import { 
  ArrowRight, 
  Sparkles, 
  TrendingUp, 
  Users, 
  Search, 
  Eye, 
  Bot, 
  MessageSquare, 
  CheckCircle2, 
  Layout, 
  BarChart3,
  Flame,
  Clock
} from 'lucide-react';
import { ActivePage, ServiceCategory } from '@/types';

interface PillarsSectionProps {
  onSelectCategory: (category: ServiceCategory) => void;
  onOpenService: (serviceId: string) => void;
}

export function PillarsSection({ onSelectCategory, onOpenService }: PillarsSectionProps) {
  const [activeCreative, setActiveCreative] = useState<'A' | 'B' | 'C' | 'D'>('A');

  return (
    <section className="py-24 bg-[#050505] space-y-32 border-t border-white/5">
      
      {/* 1. GENERATIVE AI */}
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Visual Illustration Card */}
          <div className="lg:col-span-6 order-2 lg:order-1">
            <div className="relative mx-auto max-w-md p-6 bg-gradient-to-b from-neutral-900/80 to-neutral-950/90 rounded-3xl border border-white/10 shadow-2xl backdrop-blur-md">
              
              {/* Floating Customer Badge */}
              <div className="bg-neutral-800/80 p-3.5 rounded-2xl border border-white/10 shadow-lg flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-sm">
                    ♥
                  </div>
                  <div>
                    <div className="text-[11px] text-neutral-400 font-medium">Happy customers</div>
                    <div className="text-base font-bold text-white">25,317</div>
                  </div>
                </div>
                <div className="flex -space-x-2">
                  <div className="w-6 h-6 rounded-full bg-blue-600 border-2 border-neutral-900 flex items-center justify-center text-[10px] text-white font-bold">SA</div>
                  <div className="w-6 h-6 rounded-full bg-emerald-600 border-2 border-neutral-900 flex items-center justify-center text-[10px] text-white font-bold">CP</div>
                  <div className="w-6 h-6 rounded-full bg-amber-600 border-2 border-neutral-900 flex items-center justify-center text-[10px] text-white font-bold">JHB</div>
                </div>
              </div>

              {/* Center Content Card */}
              <div className="bg-neutral-800/60 rounded-2xl p-5 border border-white/10 shadow-sm mb-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-blue-400 text-sm tracking-tight">G</span>
                    <span className="text-xs font-semibold text-neutral-200">Google Ads</span>
                  </div>
                  <span className="text-[11px] text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2 py-0.5 rounded-full font-semibold">
                    10x Search traffic
                  </span>
                </div>
                <div className="h-24 w-full bg-neutral-900/80 rounded-xl p-3 flex items-end justify-between gap-1.5 border border-white/5">
                  {[35, 50, 42, 68, 55, 80, 95].map((val, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <div 
                        className="w-full bg-blue-500 rounded-t-sm transition-all duration-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" 
                        style={{ height: `${val}%` }}
                      />
                      <span className="text-[9px] text-neutral-500">D{idx+1}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Micro Stat */}
              <div className="flex items-center justify-between bg-neutral-800/60 px-4 py-2.5 rounded-xl border border-white/10 shadow-xs text-xs font-medium text-neutral-300">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-purple-400" />
                  <span>4,532 Views in 24h</span>
                </div>
                <span className="text-blue-400 font-semibold text-[11px]">AI Optimized</span>
              </div>
            </div>
          </div>

          {/* Text Content */}
          <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
            <div className="inline-block px-3 py-1 rounded-full bg-blue-950/60 border border-blue-800/50 text-blue-400 text-xs font-bold uppercase tracking-wider">
              GENERATIVE AI
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Unmatched AI-Powered Content Creation
            </h2>

            <p className="text-neutral-400 text-base leading-relaxed">
              VOWII AI MARKETING harnesses the power of Generative AI to produce rapid,
              high-volume marketing content tailored specifically for South African B2B
              companies. Our advanced AI systems create compelling copy, eye-catching graphics,
              and engaging social media posts at a fraction of the time and cost of traditional
              agencies.
            </p>

            <p className="text-neutral-400 text-base leading-relaxed">
              This means your business can consistently maintain a vibrant online presence that
              attracts and converts leads. With VOWII, you never have to worry about running out of
              fresh content or missing out on the latest trends.
            </p>

            <div className="pt-2">
              <button
                onClick={() => onSelectCategory('content')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300 transition-colors group cursor-pointer"
              >
                <span>Explore Content Services</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* 2. PREDICTIVE AI */}
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Text Content */}
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-block px-3 py-1 rounded-full bg-indigo-950/60 border border-indigo-800/50 text-indigo-400 text-xs font-bold uppercase tracking-wider">
              PREDICTIVE AI
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Precision Ad Distribution &amp; Bidding with Predictive AI
            </h2>

            <p className="text-neutral-400 text-base leading-relaxed">
              Our Predictive AI technology ensures your ads reach the right audience at the
              right time &mdash; maximizing your marketing ROI. By analyzing vast amounts of local
              market data, VOWII AI MARKETING optimizes ad placements, bidding strategies, and
              campaign timing for unparalleled results.
            </p>

            <p className="text-neutral-400 text-base leading-relaxed">
              Say goodbye to wasted ad spend and hello to campaigns that deliver real business
              growth. Our precision-driven approach means you always stay ahead of your
              competition, no matter your budget.
            </p>

            <div className="pt-2">
              <button
                onClick={() => onSelectCategory('ads')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300 transition-colors group cursor-pointer"
              >
                <span>Explore Ad Services</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>

          {/* High-Tech Dark Predictive UI Card */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-[#090d16] text-white p-6 md:p-8 border border-white/10 shadow-2xl relative overflow-hidden backdrop-blur-md">
              <div className="text-[11px] font-mono text-neutral-400 tracking-wider uppercase mb-5 flex items-center justify-between">
                <span className="font-semibold text-neutral-200">PREDICTIVE AI AD OPTIMIZATION</span>
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Live Sync
                </span>
              </div>

              {/* 4 Metric Boxes */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                <div className="p-3 bg-neutral-900/90 rounded-xl border border-white/5">
                  <div className="text-[10px] uppercase text-neutral-400 font-semibold mb-1">Cost / Lead</div>
                  <div className="text-lg font-bold text-white">$3.50</div>
                </div>
                <div className="p-3 bg-neutral-900/90 rounded-xl border border-white/5">
                  <div className="text-[10px] uppercase text-neutral-400 font-semibold mb-1">Impressions</div>
                  <div className="text-lg font-bold text-white">510,000</div>
                </div>
                <div className="p-3 bg-neutral-900/90 rounded-xl border border-white/5">
                  <div className="text-[10px] uppercase text-neutral-400 font-semibold mb-1">Conversions</div>
                  <div className="text-lg font-bold text-emerald-400">35,300</div>
                </div>
                <div className="p-3 bg-neutral-900/90 rounded-xl border border-white/5">
                  <div className="text-[10px] uppercase text-neutral-400 font-semibold mb-1">Avg CTR</div>
                  <div className="text-lg font-bold text-blue-400">2.15%</div>
                </div>
              </div>

              {/* Circular gauges and Creatives */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="flex items-center gap-4 bg-neutral-900/60 p-4 rounded-2xl border border-white/5">
                  <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                    <svg className="w-16 h-16 transform -rotate-90">
                      <circle cx="32" cy="32" r="26" stroke="#262626" strokeWidth="5" fill="none" />
                      <circle 
                        cx="32" 
                        cy="32" 
                        r="26" 
                        stroke="#2563eb" 
                        strokeWidth="5" 
                        fill="none" 
                        strokeDasharray={163} 
                        strokeDashoffset={163 - (163 * 65) / 100}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute text-sm font-extrabold text-white">65%</span>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-white">Conversions</div>
                    <div className="text-[11px] text-neutral-400">Target SA audience hit rate</div>
                  </div>
                </div>

                <div className="bg-neutral-900/60 p-3 rounded-2xl border border-white/5">
                  <div className="text-[11px] font-semibold text-neutral-300 mb-2">Ad Creatives</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['A', 'B', 'C', 'D'] as const).map((letter) => (
                      <button
                        key={letter}
                        onClick={() => setActiveCreative(letter)}
                        className={`text-xs py-1.5 rounded-lg font-medium transition-all ${
                          activeCreative === letter
                            ? 'bg-blue-600 text-white shadow-[0_0_10px_rgba(37,99,235,0.5)]'
                            : 'bg-neutral-800 text-neutral-400 hover:text-white'
                        }`}
                      >
                        Creative {letter}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>

      {/* 3. 24/7 AUTOMATION */}
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Interactive Mockup Graphic */}
          <div className="lg:col-span-6 order-2 lg:order-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Card 1: Automated Landing Pages */}
              <div className="bg-neutral-900/70 rounded-2xl p-5 border border-white/10 shadow-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-blue-400 font-bold text-sm mb-3">
                    <Layout className="w-4 h-4" />
                    <span>Automated Landing Pages</span>
                  </div>
                  <div className="bg-neutral-800/70 rounded-xl p-3 border border-white/5 shadow-xs space-y-2 mb-4">
                    <div className="h-3 w-3/4 bg-neutral-700 rounded-sm" />
                    <div className="h-2 w-full bg-neutral-800 rounded-sm" />
                    <div className="h-2 w-5/6 bg-neutral-800 rounded-sm" />
                    <div className="pt-2 flex justify-between items-center">
                      <div className="h-4 w-16 bg-blue-600 rounded-md" />
                      <span className="text-[10px] text-emerald-400 font-semibold">Ready in 24h</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onOpenService('web')}
                  className="w-full text-xs font-semibold text-blue-400 hover:text-white bg-neutral-800/80 py-2 rounded-lg border border-white/10 hover:border-blue-500/40 transition-colors text-center cursor-pointer"
                >
                  View Instant AI Web
                </button>
              </div>

              {/* Card 2: AI Business Agent */}
              <div className="bg-neutral-900/70 rounded-2xl p-5 border border-white/10 shadow-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm mb-3">
                    <Bot className="w-4 h-4" />
                    <span>AI Business Agent</span>
                  </div>
                  <div className="bg-neutral-800/70 rounded-xl p-3 border border-white/5 shadow-xs space-y-2 mb-4 text-[11px]">
                    <div className="bg-neutral-700/70 text-neutral-200 p-2 rounded-lg rounded-tl-none max-w-[85%]">
                      Saw your plumbing ad in East London. Can you fix a burst pipe today?
                    </div>
                    <div className="bg-blue-600 text-white p-2 rounded-lg rounded-tr-none ml-auto max-w-[85%]">
                      Yes! An artisan is available at 14:00. What is your street address?
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onOpenService('agent')}
                  className="w-full text-xs font-semibold text-indigo-400 hover:text-white bg-neutral-800/80 py-2 rounded-lg border border-white/10 hover:border-indigo-500/40 transition-colors text-center cursor-pointer"
                >
                  View VOW Agent (R749)
                </button>
              </div>

            </div>
          </div>

          {/* Text Content */}
          <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
            <div className="inline-block px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-800/50 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              24/7 AUTOMATION
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Automated Landing Pages &amp; 24/7 AI Business Agents
            </h2>

            <p className="text-neutral-400 text-base leading-relaxed">
              Transform your digital presence with automated landing pages and round-the-clock
              AI business agents, expertly implemented by VOWII. Our smart landing pages are
              designed to convert, adapting to visitor behavior in real time for optimal performance.
            </p>

            <p className="text-neutral-400 text-base leading-relaxed">
              Meanwhile, our AI business agents engage prospects instantly &mdash; answering
              questions, qualifying leads, and booking appointments any time of day. Together,
              these solutions help local businesses capture more opportunities and dominate on
              platforms like Google Maps, all while reducing overhead costs.
            </p>

            <div className="pt-2">
              <button
                onClick={() => onSelectCategory('agent')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300 transition-colors group cursor-pointer"
              >
                <span>Explore AI Agents</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>

        </div>
      </div>

    </section>
  );
}
