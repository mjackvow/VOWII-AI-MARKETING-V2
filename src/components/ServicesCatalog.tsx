import React, { useState, useMemo } from 'react';
import { VOWII_SERVICES } from '@/data/servicesData';
import { ServiceItem, ServiceCategory } from '@/types';
import { ServiceIcon } from '@/components/ServiceIcon';
import { ArrowRight, Search, Check, Zap, ShoppingBag } from 'lucide-react';

interface ServicesCatalogProps {
  onViewService: (service: ServiceItem) => void;
  onOrderService: (service: ServiceItem) => void;
  standalone?: boolean;
  selectedCategory?: ServiceCategory;
}

export function ServicesCatalog({
  onViewService,
  onOrderService,
  standalone = false,
  selectedCategory = 'all'
}: ServicesCatalogProps) {
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>(selectedCategory);
  const [searchQuery, setSearchQuery] = useState('');

  const categories = [
    { id: 'all' as ServiceCategory, label: 'All Services' },
    { id: 'web' as ServiceCategory, label: 'Web & Landing Pages' },
    { id: 'ads' as ServiceCategory, label: 'Ad Creatives & Bidding' },
    { id: 'local' as ServiceCategory, label: 'Google Maps' },
    { id: 'agent' as ServiceCategory, label: 'AI Agents' },
    { id: 'content' as ServiceCategory, label: 'Content & Photos' },
    { id: 'strategy' as ServiceCategory, label: 'Research & Strategy' },
    { id: 'offline' as ServiceCategory, label: 'Outdoor QR' }
  ];

  const filteredServices = useMemo(() => {
    return VOWII_SERVICES.filter((srv) => {
      const matchesCategory =
        activeCategory === 'all' ? true : srv.category === activeCategory;
      const matchesSearch =
        srv.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        srv.shortDesc.toLowerCase().includes(searchQuery.toLowerCase()) ||
        srv.included.some((item) => item.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  return (
    <section id="services-catalog" className={`py-20 bg-[#050505] border-t border-white/5 ${standalone ? 'pt-32' : ''}`}>
      <div className="max-w-6xl mx-auto px-6">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-block px-3.5 py-1 rounded-full bg-blue-950/60 border border-blue-800/40 text-blue-400 text-xs font-bold uppercase tracking-wider mb-4">
            AI-Powered Growth Engines
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight mb-4">
            {standalone ? 'Our AI Marketing Services' : 'Our Next-Generation AI Marketing Services'}
          </h2>
          <p className="text-neutral-400 text-base md:text-lg leading-relaxed">
            Affordable, high-performance AI marketing solutions tailored for South African
            businesses. No long-term contracts.
          </p>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-10">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  activeCategory === cat.id
                    ? 'bg-blue-600 text-white shadow-[0_0_12px_rgba(37,99,235,0.4)]'
                    : 'bg-neutral-900/80 text-neutral-400 hover:bg-neutral-800 hover:text-white border border-white/5'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search services..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-neutral-900 border border-white/10 rounded-full text-white placeholder:text-neutral-500 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
        </div>

        {/* 8 Services Grid (matches PDF layout with 4 columns on large screens) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredServices.map((service) => (
            <div
              key={service.id}
              className="bg-neutral-900/60 rounded-2xl p-6 border border-white/10 shadow-lg hover:border-blue-500/40 hover:bg-neutral-900/90 transition-all duration-200 flex flex-col justify-between group backdrop-blur-xs"
            >
              <div>
                {/* Icon & Badge */}
                <div className="flex items-center justify-between mb-5">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <ServiceIcon name={service.icon} className="w-5 h-5" />
                  </div>
                  {service.badge && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-950/80 border border-blue-800/50 text-blue-400">
                      {service.badge}
                    </span>
                  )}
                </div>

                {/* Title */}
                <h3 className="text-lg font-bold text-white mb-2 leading-snug">
                  {service.title}
                </h3>

                {/* Short Description */}
                <p className="text-xs text-neutral-400 leading-relaxed min-h-[48px] mb-4">
                  {service.shortDesc}
                </p>
              </div>

              <div>
                {/* Price */}
                <div className="pt-3 border-t border-white/10 mb-4">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-extrabold text-white tracking-tight">
                      R{service.priceZAR}
                    </span>
                    <span className="text-xs font-medium text-neutral-400">
                      {service.priceLabel.replace(/^R\d+\s*/, '') || 'Once-off'}
                    </span>
                  </div>
                </div>

                {/* Buttons */}
                <div className="space-y-2">
                  <button
                    onClick={() => onViewService(service)}
                    className="w-full py-2 px-3 text-xs font-semibold text-neutral-300 bg-neutral-800/80 hover:bg-neutral-700/80 rounded-xl border border-white/10 transition-colors text-center cursor-pointer"
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => onOrderService(service)}
                    className="w-full py-2 px-3 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-all shadow-[0_0_12px_rgba(37,99,235,0.3)] text-center flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Order Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty state if search found nothing */}
        {filteredServices.length === 0 && (
          <div className="text-center py-16 bg-neutral-900/60 rounded-2xl border border-dashed border-white/10">
            <p className="text-sm font-semibold text-neutral-200 mb-2">No services found</p>
            <p className="text-xs text-neutral-400 mb-4">Try clearing your search query or choosing another category.</p>
            <button
              onClick={() => {
                setActiveCategory('all');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-blue-400 hover:underline"
            >
              Reset Filters
            </button>
          </div>
        )}

      </div>
    </section>
  );
}
