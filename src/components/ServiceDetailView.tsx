import React from 'react';
import { ServiceItem } from '@/types';
import { ServiceIcon } from '@/components/ServiceIcon';
import { ArrowLeft, CheckCircle2, Clock, Shield, Sparkles } from 'lucide-react';

interface ServiceDetailViewProps {
  service: ServiceItem;
  onBack: () => void;
  onOrder: (service: ServiceItem) => void;
  onSelectOtherService: (serviceId: string) => void;
}

export function ServiceDetailView({
  service,
  onBack,
  onOrder,
  onSelectOtherService
}: ServiceDetailViewProps) {
  return (
    <div className="pt-28 pb-20 bg-[#050505] min-h-screen text-neutral-100">
      <div className="max-w-3xl mx-auto px-6">
        
        {/* Back navigation */}
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-400 hover:text-white transition-colors mb-6 cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Services</span>
        </button>

        {/* Main Service Card */}
        <div className="bg-neutral-900/80 rounded-3xl p-8 md:p-12 border border-white/10 shadow-2xl backdrop-blur-md relative">
          
          {/* Header row: Icon, Title, Price */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(37,99,235,0.2)]">
                <ServiceIcon name={service.icon} className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {service.title}
                </h1>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2.5 py-0.5 rounded-full">
                    {service.turnaround}
                  </span>
                  {service.badge && (
                    <span className="text-xs font-semibold text-blue-400 bg-blue-950/60 border border-blue-800/40 px-2.5 py-0.5 rounded-full">
                      {service.badge}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <div className="text-3xl font-extrabold text-white">
                R{service.priceZAR}
              </div>
              <div className="text-xs font-medium text-neutral-400">
                {service.priceLabel.replace(/^R\d+\s*/, '') || 'Once-off'}
              </div>
            </div>
          </div>

          {/* Full description */}
          <div className="mb-8">
            <p className="text-neutral-300 text-base leading-relaxed">
              {service.fullDesc}
            </p>
          </div>

          {/* What's Included */}
          <div className="mb-10 bg-neutral-800/60 rounded-2xl p-6 border border-white/5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white mb-4">
              What&apos;s Included
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {service.included.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span className="text-xs font-medium text-neutral-300 leading-normal">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Order Action Button */}
          <button
            onClick={() => onOrder(service)}
            className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm tracking-wide transition-all shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:shadow-[0_0_30px_rgba(37,99,235,0.6)] flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Order Now &mdash; R{service.priceZAR}</span>
          </button>

          {/* Guarantees */}
          <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-3 text-center text-[11px] text-neutral-400 font-medium">
            <div className="flex items-center justify-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-blue-400" />
              <span>Full Ownership Handover</span>
            </div>
            <div className="flex items-center justify-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-blue-400" />
              <span>Fast SA SLA Delivery</span>
            </div>
            <div className="flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>No Retainer or Lock-In</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
