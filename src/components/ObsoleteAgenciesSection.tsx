import React, { useState, useEffect } from 'react';
import { CheckCircle2, Activity, Cpu, Zap, Shield, Sparkles } from 'lucide-react';

export function ObsoleteAgenciesSection() {
  const [latency, setLatency] = useState(14);
  const [leadsCount, setLeadsCount] = useState(184);

  useEffect(() => {
    const interval = setInterval(() => {
      setLatency(12 + Math.floor(Math.random() * 6));
      if (Math.random() > 0.6) {
        setLeadsCount((prev) => prev + 1);
      }
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="py-24 bg-[#050505] border-t border-white/5">
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Column: Copy & Checklist */}
          <div className="lg:col-span-6 space-y-6">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Why traditional agencies are{' '}
              <span className="text-rose-400 underline decoration-rose-500/50 underline-offset-4">
                obsolete.
              </span>
            </h2>

            <p className="text-neutral-400 text-base leading-relaxed">
              AI allows us to work 10x faster and more accurately, passing those cost
              savings directly to you while delivering &ldquo;big agency&rdquo; results.
            </p>

            <div className="space-y-4 pt-2">
              {/* Feature 1 */}
              <div className="flex items-start gap-3.5">
                <div className="w-5 h-5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white mb-0.5">
                    High-Speed Execution
                  </h3>
                  <p className="text-xs text-neutral-400 leading-normal">
                    Websites and ad campaigns launched in 24-48 hours, not weeks.
                  </p>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="flex items-start gap-3.5">
                <div className="w-5 h-5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white mb-0.5">
                    Predictive ROI
                  </h3>
                  <p className="text-xs text-neutral-400 leading-normal">
                    We don&apos;t guess. Machine learning finds your perfect customers automatically.
                  </p>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="flex items-start gap-3.5">
                <div className="w-5 h-5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white mb-0.5">
                    24/7 Automation
                  </h3>
                  <p className="text-xs text-neutral-400 leading-normal">
                    Your business works while you sleep with custom AI agents and funnels.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Live System Monitor (matching PDF screenshot) */}
          <div className="lg:col-span-6">
            <div className="bg-neutral-900/80 rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl max-w-md mx-auto backdrop-blur-md">
              
              <div className="flex items-center justify-between pb-5 border-b border-white/10 mb-6">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-blue-400" />
                  <span className="font-bold text-white text-sm">
                    Live System Monitor
                  </span>
                </div>
                <div className="text-[11px] font-mono text-neutral-400">
                  {latency}ms ping
                </div>
              </div>

              {/* Systems List */}
              <div className="space-y-4 text-xs font-medium">
                
                {/* 1: Ads AI Engine */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-neutral-800/60 border border-white/5">
                  <span className="text-neutral-200 font-semibold">Ads AI Engine</span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2.5 py-1 rounded-full text-[11px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Active
                  </span>
                </div>

                {/* 2: Lead Generation */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-neutral-800/60 border border-white/5">
                  <span className="text-neutral-200 font-semibold">Lead Generation</span>
                  <span className="inline-flex items-center gap-1.5 text-blue-400 bg-blue-950/60 border border-blue-800/40 px-2.5 py-1 rounded-full text-[11px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                    Processing ({leadsCount} routed)
                  </span>
                </div>

                {/* 3: Content Generation */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-neutral-800/60 border border-white/5">
                  <span className="text-neutral-200 font-semibold">Content Generation</span>
                  <span className="inline-flex items-center gap-1.5 text-indigo-400 bg-indigo-950/60 border border-indigo-800/40 px-2.5 py-1 rounded-full text-[11px] font-bold">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    100% Optimized
                  </span>
                </div>

              </div>

              {/* Micro telemetry footer */}
              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-neutral-400">
                <span>Autonomous Agent Server: SA-CapeTown-01</span>
                <span className="text-emerald-400 font-semibold">All Systems Normal</span>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
