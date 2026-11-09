import React from 'react';
import { TRUSTED_COMPANIES } from '@/data/servicesData';
import { Building2 } from 'lucide-react';

export function TrustedSection() {
  return (
    <section className="py-14 border-y border-white/5 bg-neutral-950/60">
      <div className="max-w-6xl mx-auto px-6 text-center">
        <p className="text-xs uppercase font-bold tracking-widest text-neutral-400 mb-8">
          TRUSTED BY LEADING SOUTH AFRICAN BUSINESSES
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {TRUSTED_COMPANIES.map((company, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-neutral-900/60 border border-white/5 shadow-xs flex flex-col items-center justify-center text-center transition-all hover:border-white/20 hover:bg-neutral-900"
            >
              <Building2 className="w-4 h-4 text-blue-400 mb-2" />
              <span className="text-xs font-semibold text-neutral-300 leading-tight">
                {company}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
