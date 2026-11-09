import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

interface CtaSectionProps {
  onGetStarted: () => void;
}

export function CtaSection({ onGetStarted }: CtaSectionProps) {
  return (
    <section className="py-24 bg-gradient-to-b from-[#050505] via-[#090d16] to-[#050505] border-t border-white/5 relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-blue-600/10 blur-[130px] rounded-full pointer-events-none" />

      <div className="max-w-3xl mx-auto px-6 text-center relative z-10">
        
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-950/60 border border-blue-800/50 text-blue-400 text-xs font-semibold mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Transform Your Marketing Today</span>
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight mb-6">
          Ready to Dominate Your Niche?
        </h2>

        <p className="text-neutral-400 text-base leading-relaxed mb-6">
          VOWII AI MARKETING is revolutionizing the South African B2B landscape with
          high-impact, productized AI marketing services. We harness Generative AI to
          deliver rapid, large-scale content creation and leverage Predictive AI for
          unparalleled precision in ad targeting, distribution, and bidding.
        </p>

        <p className="text-neutral-400 text-base leading-relaxed mb-10">
          Our comprehensive suite includes automated landing pages, 24/7 AI-powered
          business agents, and Google Maps optimization &mdash; empowering local
          businesses to achieve elite marketing performance at an affordable price.
        </p>

        <div>
          <button
            onClick={onGetStarted}
            className="px-8 py-4 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-[0_0_25px_rgba(37,99,235,0.4)] hover:shadow-[0_0_35px_rgba(37,99,235,0.6)] transition-all hover:scale-[1.02] inline-flex items-center gap-2 cursor-pointer"
          >
            <span>Get Started Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </section>
  );
}
