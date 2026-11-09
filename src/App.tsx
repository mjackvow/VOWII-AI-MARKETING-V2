import React, { lazy, Suspense, useState, useEffect } from 'react';
import { Navbar } from '@/components/navbar';
import { HeroSection } from '@/components/HeroSection';
import { PillarsSection } from '@/components/PillarsSection';
import { TrustedSection } from '@/components/TrustedSection';
import { CoreSolutionsSection } from '@/components/CoreSolutionsSection';
import { ServicesCatalog } from '@/components/ServicesCatalog';
import { ServiceDetailView } from '@/components/ServiceDetailView';
import { ObsoleteAgenciesSection } from '@/components/ObsoleteAgenciesSection';
import { CtaSection } from '@/components/CtaSection';
import { AboutView } from '@/components/AboutView';
import { ContactView } from '@/components/ContactView';
import { Footer } from '@/components/Footer';
import { LegalModals } from '@/components/LegalModals';
import { GrowthCalculator } from '@/components/GrowthCalculator';
import { VOWII_SERVICES } from '@/data/servicesData';
import { ActivePage, ServiceCategory, ServiceItem } from '@/types';
const Dashboard = lazy(() => import('@/components/Hub/Dashboard'));
const Blog = lazy(() => import('@/components/Blog'));
const AdminPortal = lazy(() => import('@/components/Admin').then(module => ({ default: module.AdminPortal })));
const Recovery = lazy(() => import('@/components/Hub/AuthView').then(module => ({ default: module.AuthView })));

const paths: Partial<Record<ActivePage, string>> = { home: '/', services: '/services', about: '/about', contact: '/contact', dashboard: '/dashboard', blog: '/blog', admin: '/admin' };
const routeLocation = () => location.pathname + location.search;

export default function App() {
  const [route, setRoute] = useState(routeLocation);
  const [catalogCategory, setCatalogCategory] = useState<ServiceCategory>('all');
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const [, area, slug] = route.split('?')[0].split('/');
  const currentPage: ActivePage = area === 'services' && slug ? 'service-detail' :
    area === 'auth' ? 'auth' : Object.keys(paths).find(key => paths[key] === '/' + area) as ActivePage || 'home';
  const selectedService = VOWII_SERVICES.find(service => service.slug === slug) || VOWII_SERVICES[0];

  useEffect(() => {
    const onPop = () => setRoute(routeLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    const labels = { dashboard: 'Growth Hub', blog: 'Blog', admin: 'Admin', auth: 'Account', services: 'Services', about: 'About', contact: 'Contact', 'service-detail': selectedService.title };
    document.title = labels[currentPage] ? labels[currentPage] + ' | VOWII AI MARKETING' : 'VOWII AI MARKETING';
  }, [currentPage, route, selectedService.title]);

  const go = (path: string) => {
    if (path !== routeLocation()) history.pushState(null, '', path);
    setRoute(routeLocation());
  };
  const handleNavigate = (page: ActivePage) => go(paths[page] || '/');
  const handleViewService = (service: ServiceItem) => go('/services/' + service.slug);
  const handleOpenService = (id: string) => handleViewService(VOWII_SERVICES.find(service => service.id === id) || VOWII_SERVICES[0]);
  const handleOrderService = (service: ServiceItem) => go('/dashboard?service=' + encodeURIComponent(service.id));
  const openGrowthHub = () => handleNavigate('dashboard');
  const handleStartScaling = () => { setCatalogCategory('all'); handleNavigate('services'); };
  const handleSelectCategory = (category: ServiceCategory) => { setCatalogCategory(category); handleNavigate('services'); };
  const pending = <p className="px-6 pt-32 text-neutral-300" role="status">Loading…</p>;

  if (currentPage === 'admin') return <Suspense fallback={pending}><AdminPortal onBackToSite={() => handleNavigate('home')} /></Suspense>;
  if (currentPage === 'dashboard') return <Suspense fallback={pending}><Dashboard key={route} /></Suspense>;

  return (
    <div className="min-h-screen bg-[#050505] text-neutral-100 font-sans selection:bg-blue-500/30 selection:text-white flex flex-col">
      {/* Sticky Header */}
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onStartScaling={currentPage === 'home' ? openGrowthHub : handleStartScaling}
      />

      {/* Main Content Areas */}
      <main className="flex-1">
        {currentPage === 'home' && (
          <div>
            {/* 1. Hero Section (PDF Page 1) */}
            <HeroSection
              onViewServices={() => {
                const catalogEl = document.getElementById('services-catalog');
                if (catalogEl) {
                  catalogEl.scrollIntoView({ behavior: 'smooth' });
                } else {
                  handleNavigate('services');
                }
              }}
              onStartScaling={openGrowthHub}
            />

            {/* 2. Core Pillars: Generative AI, Predictive AI, 24/7 Automation (PDF Page 1 & 2) */}
            <PillarsSection
              onSelectCategory={handleSelectCategory}
              onOpenService={handleOpenService}
            />

            {/* 3. Social Proof: Trusted by Leading SA Businesses (PDF Page 2) */}
            <TrustedSection />

            {/* 4. Core Solutions Highlight: Landing Pages, 24/7 Agents, Google Maps (PDF Page 2) */}
            <CoreSolutionsSection onOpenService={handleOpenService} />

            {/* 5. The 8 Productized Services (PDF Page 3 & 7) */}
            <ServicesCatalog
              onViewService={handleViewService}
              onOrderService={handleOrderService}
              standalone={false}
              selectedCategory={catalogCategory}
            />

            {/* Interactive South African ROI & Stack Diagnostic */}
            <div className="max-w-6xl mx-auto px-6">
              <GrowthCalculator onSelectService={handleViewService} />
            </div>

            {/* 6. Why traditional agencies are obsolete + Live System Monitor (PDF Page 3) */}
            <ObsoleteAgenciesSection />

            {/* 7. Call To Action (PDF Page 3) */}
            <CtaSection onGetStarted={handleStartScaling} />
          </div>
        )}

        {currentPage === 'services' && (
          <div>
            <ServicesCatalog
              onViewService={handleViewService}
              onOrderService={handleOrderService}
              standalone={true}
              selectedCategory={catalogCategory}
            />
            <div className="max-w-6xl mx-auto px-6 pb-20">
              <GrowthCalculator onSelectService={handleViewService} />
            </div>
            <CtaSection onGetStarted={handleStartScaling} />
          </div>
        )}

        {currentPage === 'service-detail' && (
          <ServiceDetailView
            service={selectedService}
            onBack={() => handleNavigate('services')}
            onOrder={handleOrderService}
            onSelectOtherService={handleOpenService}
          />
        )}

        <Suspense fallback={pending}>
          {currentPage === 'blog' && <Blog slug={slug} go={go} />}
          {currentPage === 'auth' && <Recovery recover={new URLSearchParams(location.search).get('mode') === 'recovery'} onComplete={() => handleNavigate('dashboard')} />}
        </Suspense>

        {currentPage === 'about' && (
          <AboutView
            onNavigate={handleNavigate}
            onStartScaling={handleStartScaling}
          />
        )}

        {currentPage === 'contact' && (
          <ContactView
            onNavigate={handleNavigate}
            onStartScaling={handleStartScaling}
          />
        )}
      </main>

      {/* Footer (PDF Page 4) */}
      <Footer
        onNavigate={handleNavigate}
        onOpenLegal={(type) => setLegalModal(type)}
      />

      {/* POPIA & Terms Modals */}
      <LegalModals
        type={legalModal}
        onClose={() => setLegalModal(null)}
      />
    </div>
  );
}
