import React from 'react';
import { ArrowRight, MapPin, Mail, ShieldCheck, Zap, Award, Users, CheckCircle2 } from 'lucide-react';
import { ActivePage } from '@/types';
import { VowiiLogo } from '@/components/VowiiLogo';

interface AboutViewProps {
  onNavigate: (page: ActivePage) => void;
  onStartScaling: () => void;
}

export function AboutView({ onNavigate, onStartScaling }: AboutViewProps) {
  return (
    <div className="pt-32 pb-24 bg-[#050505] min-h-screen text-neutral-100">
      <div className="max-w-4xl mx-auto px-6">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="flex justify-center mb-6">
            <VowiiLogo size="xl" />
          </div>
          <div className="inline-block px-3.5 py-1 rounded-full bg-blue-950/60 border border-blue-800/40 text-blue-400 text-xs font-bold uppercase tracking-wider mb-4">
            About VOWII AI MARKETING
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight mb-6">
            Empowering South African Businesses with Frontier AI
          </h1>
          <p className="text-neutral-400 text-base md:text-lg leading-relaxed">
            We bridge the technology gap for South African SMEs by deploying productized,
            high-converting AI marketing engines that deliver results in 24 to 48 hours without
            bloated retainers.
          </p>
        </div>

        {/* Core Principles / Story */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
          
          <div className="p-8 rounded-3xl bg-neutral-900/70 border border-white/10 space-y-4 backdrop-blur-xs">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <Zap className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-white">
              Why Productized AI Services?
            </h2>
            <p className="text-neutral-400 text-sm leading-relaxed">
              Traditional marketing agencies in South Africa charge massive R15,000+ monthly
              retainers while taking weeks to produce a single landing page or ad campaign. At VOWII,
              we engineered specialized autonomous AI workflows that drop turnaround down to 24-48
              hours and reduce prices by up to 90%.
            </p>
          </div>

          <div className="p-8 rounded-3xl bg-neutral-900/70 border border-white/10 space-y-4 backdrop-blur-xs">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-white">
              Zero Lock-Ins &amp; POPIA Ethical
            </h2>
            <p className="text-neutral-400 text-sm leading-relaxed">
              No long-term contracts. You purchase exactly what your business needs, when you need
              it &mdash; whether it is an Instant AI Landing Page for R499, a WhatsApp Sales Agent
              for R749, or Google Maps ranking for R599. Full ownership is handed over to you
              with rigorous POPIA data compliance.
            </p>
          </div>

        </div>

        {/* Location & Team Presence */}
        <div className="p-8 md:p-10 rounded-3xl bg-gradient-to-br from-neutral-900 via-neutral-900/90 to-[#0c101c] text-white shadow-2xl mb-16 border border-white/10">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-neutral-200 text-xs font-medium">
              <MapPin className="w-3.5 h-3.5 text-blue-400" />
              <span>Headquartered in East London, Eastern Cape, South Africa</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Built by South Africans, for South African Growth.
            </h2>
            <p className="text-neutral-300 text-sm leading-relaxed">
              Whether you are an artisan in East London, a logistics provider in Durban, a financial
              practice in Sandton, or a retail brand in Cape Town, our AI models are trained on
              authentic local South African consumer habits, language, and search patterns.
            </p>
            <div className="pt-2 flex flex-wrap gap-4 text-xs text-neutral-300">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Fast WhatsApp Support</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>EFT &amp; Card Friendly</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Official Tax Invoicing</span>
              </div>
            </div>

            {/* Registered Entity Information */}
            <div className="mt-6 pt-6 border-t border-white/10 text-xs text-neutral-400 space-y-1">
              <div className="text-neutral-200 font-semibold">
                VOWII AI MARKETING (PTY) LTD &bull; Registration: 2026 / 135559 / 07
              </div>
              <div>
                Operating Address: Quigney, East London, Eastern Cape, 5201
              </div>
              <div>
                Founded &amp; Directed by Mr. Jekie Mokwala &bull; Direct Line: 076 805 6285
              </div>
              <div className="text-blue-400 font-mono text-[11px]">
                Official Website: vowiiaimarketing.co.za
              </div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center space-y-4 mb-16">
          <h3 className="text-2xl font-bold text-white">
            Ready to experience the VOWII difference?
          </h3>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => {
                onNavigate('services');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-6 py-3 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-[0_0_15px_rgba(37,99,235,0.4)] cursor-pointer"
            >
              Explore All AI Services
            </button>
            <button
              onClick={onStartScaling}
              className="px-6 py-3 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold border border-white/10 transition-all cursor-pointer"
            >
              Start Scaling
            </button>
          </div>
        </div>

        {/* Section Copyright Footer */}
        <div className="text-center pt-8 border-t border-white/10 text-xs text-neutral-400">
          Privacy Policy &middot; Legal &middot; &copy; 2026 VOWII AI MARKETING. All rights reserved.
        </div>

      </div>
    </div>
  );
}
