import React, { useState } from 'react';
import { Calculator, Sparkles, Check, ArrowRight, TrendingUp } from 'lucide-react';
import { ServiceItem } from '@/types';
import { VOWII_SERVICES } from '@/data/servicesData';

interface GrowthCalculatorProps {
  onSelectService: (service: ServiceItem) => void;
}

export function GrowthCalculator({ onSelectService }: GrowthCalculatorProps) {
  const [industry, setIndustry] = useState('Home Services & Trades');
  const [goal, setGoal] = useState('Immediate Phone Calls & WhatsApps');

  const industryOptions = [
    'Home Services & Trades (Plumber, Electrician)',
    'Professional & Legal / Accounting',
    'Logistics, Transport & B2B Supply',
    'Health, Wellness & Dental Clinic',
    'Retail, eCommerce & Local Store',
    'Real Estate & Property Management'
  ];

  const getRecommendations = () => {
    if (industry.includes('Home Services')) {
      return {
        recommended: ['maps', 'agent', 'web'],
        agencyCost: 14500,
        vowiiCost: 499 + 599 + 749,
        savings: 14500 - (499 + 599 + 749),
        timeframe: '24-48 Hours'
      };
    } else if (industry.includes('Professional')) {
      return {
        recommended: ['web', 'niche', 'ads'],
        agencyCost: 18000,
        vowiiCost: 499 + 299 + 399,
        savings: 18000 - (499 + 299 + 399),
        timeframe: '48 Hours'
      };
    } else if (industry.includes('Retail')) {
      return {
        recommended: ['photos', 'content', 'outdoor'],
        agencyCost: 12500,
        vowiiCost: 349 + 299 + 299,
        savings: 12500 - (349 + 299 + 299),
        timeframe: '24 Hours'
      };
    } else {
      return {
        recommended: ['web', 'maps', 'agent'],
        agencyCost: 16000,
        vowiiCost: 499 + 599 + 749,
        savings: 16000 - (499 + 599 + 749),
        timeframe: '48 Hours'
      };
    }
  };

  const recData = getRecommendations();
  const recommendedItems = VOWII_SERVICES.filter((s) => recData.recommended.includes(s.id));

  return (
    <div className="my-16 p-8 md:p-10 rounded-3xl bg-neutral-900 text-white shadow-xl max-w-5xl mx-auto border border-neutral-800">
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-neutral-800">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 text-xs font-semibold mb-3">
            <Calculator className="w-3.5 h-3.5" />
            <span>SA Business AI Stack Recommender</span>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Calculate Your Agency Savings in Rand
          </h3>
          <p className="text-neutral-400 text-xs sm:text-sm mt-1">
            Compare traditional agency monthly retainers against VOWII productized AI solutions.
          </p>
        </div>

        {/* Industry Selector */}
        <div className="w-full md:w-72">
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">
            Your Business Sector
          </label>
          <select
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            className="w-full px-3 py-2.5 bg-neutral-800 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
          >
            {industryOptions.map((opt) => (
              <option key={opt} value={opt} className="bg-neutral-900 text-white">
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Comparison Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-8 border-b border-neutral-800 text-center sm:text-left">
        <div className="p-4 rounded-2xl bg-neutral-800/40 border border-neutral-800">
          <span className="text-xs text-neutral-400 block mb-1">Traditional Agency Retainer</span>
          <span className="text-2xl font-extrabold text-rose-400">
            ~R{recData.agencyCost.toLocaleString('en-ZA')}
          </span>
          <span className="text-[11px] text-neutral-500 block mt-1">+ 30 days wait time</span>
        </div>

        <div className="p-4 rounded-2xl bg-blue-950/40 border border-blue-800/60">
          <span className="text-xs text-blue-300 block mb-1">VOWII Productized AI Stack</span>
          <span className="text-2xl font-extrabold text-blue-400">
            R{recData.vowiiCost.toLocaleString('en-ZA')}
          </span>
          <span className="text-[11px] text-emerald-400 font-semibold block mt-1">
            Once-off &bull; {recData.timeframe}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-800/60">
          <span className="text-xs text-emerald-300 block mb-1">Immediate Cash Savings</span>
          <span className="text-2xl font-extrabold text-emerald-400">
            R{recData.savings.toLocaleString('en-ZA')}
          </span>
          <span className="text-[11px] text-neutral-300 block mt-1">
            90%+ Cost reduction
          </span>
        </div>
      </div>

      {/* Recommended Services in Stack */}
      <div className="pt-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Recommended AI Engines For Your Niche:
          </span>
          <span className="text-xs text-neutral-400">Click to preview</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {recommendedItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onSelectService(item)}
              className="p-3.5 rounded-xl bg-neutral-800/70 hover:bg-neutral-800 border border-neutral-700/80 transition-all text-left flex items-center justify-between group cursor-pointer"
            >
              <div>
                <div className="text-xs font-bold text-white group-hover:text-blue-400 transition-colors">
                  {item.title}
                </div>
                <div className="text-[11px] text-neutral-400">
                  R{item.priceZAR} &bull; {item.turnaround}
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-white group-hover:translate-x-1 transition-all" />
            </button>
          ))}
        </div>
      </div>

    </div>
  );
}
