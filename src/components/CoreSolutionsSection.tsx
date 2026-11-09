import React from 'react';
import { Layout, Bot, MapPin, ArrowRight } from 'lucide-react';

interface CoreSolutionsSectionProps {
  onOpenService: (serviceId: string) => void;
}

export function CoreSolutionsSection({ onOpenService }: CoreSolutionsSectionProps) {
  const solutions = [
    {
      id: 'web',
      icon: Layout,
      title: 'Automated Landing Pages',
      desc: 'Instantly deploy high-converting, AI-optimized landing pages that capture leads and drive sales. Our automated solutions ensure your business stands out online and converts traffic into loyal customers — without the need for manual intervention or technical expertise.',
      badge: 'R499 Once-off',
      cta: 'View Landing Pages'
    },
    {
      id: 'agent',
      icon: Bot,
      title: '24/7 AI Business Agents',
      desc: 'Never miss a lead or customer interaction again. Our intelligent, always-on AI business agents engage prospects, answer inquiries, and nurture leads around the clock, providing seamless support and boosting your operational efficiency.',
      badge: 'R749 Once-off',
      cta: 'View AI Agents'
    },
    {
      id: 'maps',
      icon: MapPin,
      title: 'Google Maps Domination',
      desc: 'Achieve top visibility where it matters most. Our Predictive AI-driven strategies propel your business to the forefront of Google Maps searches, ensuring you reach local customers precisely when they\'re ready to buy and outshine your competition.',
      badge: 'R599 Once-off',
      cta: 'View Maps Package'
    }
  ];

  return (
    <section className="py-24 bg-[#080808]">
      <div className="max-w-6xl mx-auto px-6">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-4">
            Our AI-Powered Marketing Solutions
          </h2>
          <p className="text-neutral-400 text-base leading-relaxed">
            Transform your local B2B business with VOWII AI MARKETING&apos;s next-generation,
            productized AI services tailored for maximum impact and efficiency.
          </p>
        </div>

        {/* 3 Solutions Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {solutions.map((item) => (
            <div
              key={item.id}
              className="bg-neutral-900/60 rounded-3xl p-8 border border-white/10 shadow-lg hover:border-blue-500/40 hover:bg-neutral-900/90 transition-all flex flex-col justify-between group backdrop-blur-xs"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300">
                    <item.icon className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold text-neutral-300 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
                    {item.badge}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white mb-3">
                  {item.title}
                </h3>
                <p className="text-neutral-400 text-sm leading-relaxed mb-6">
                  {item.desc}
                </p>
              </div>

              <button
                onClick={() => onOpenService(item.id)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300 transition-colors pt-4 border-t border-white/10 cursor-pointer"
              >
                <span>{item.cta}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
