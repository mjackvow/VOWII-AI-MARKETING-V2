import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { ActivePage } from '@/types';
import { VowiiLogo } from '@/components/VowiiLogo';

interface FooterProps {
  onNavigate: (page: ActivePage) => void;
  onOpenLegal: (type: 'privacy' | 'terms') => void;
}

export function Footer({ onNavigate, onOpenLegal }: FooterProps) {
  return (
    <footer className="border-t border-white/10 bg-[#030303] text-neutral-400 pt-16 pb-12">
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          
          {/* Brand Column */}
          <div className="md:col-span-6 space-y-4">
            <div 
              onClick={() => {
                onNavigate('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }} 
              className="cursor-pointer group w-fit"
            >
              <VowiiLogo size="lg" />
              <div className="text-[10px] uppercase font-semibold tracking-wider text-neutral-400 mt-2 pl-0.5">
                South Africa&apos;s #1 AI Marketing Agency
              </div>
            </div>
            
            <p className="text-neutral-400 text-sm max-w-sm leading-relaxed">
              Bringing elite AI marketing tools to South African businesses at local prices. Fast, ethical, and high-converting.
            </p>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Quick Links
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <button 
                  onClick={() => {
                    onNavigate('home');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }} 
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button 
                  onClick={() => {
                    onNavigate('services');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }} 
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Services &amp; Pricing
                </button>
              </li>
              <li>
                <button 
                  onClick={() => {
                    onNavigate('about');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }} 
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button 
                  onClick={() => {
                    onNavigate('contact');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }} 
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Contact &amp; Support
                </button>
              </li>
              <li><button className="hover:text-white" onClick={() => onNavigate('blog')}>Blog</button></li>
              <li><button className="hover:text-white" onClick={() => onNavigate('dashboard')}>Growth Hub</button></li>
              <li>
                <button 
                  onClick={() => onOpenLegal('privacy')} 
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  Privacy Policy (POPIA)
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onOpenLegal('terms')} 
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button 
                  onClick={() => {
                    onNavigate('admin');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }} 
                  className="text-neutral-400 hover:text-blue-400 transition-colors cursor-pointer flex items-center gap-1.5 group"
                >
                  <span>admin</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Us */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Contact Us
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5 text-neutral-300">
                <Phone className="w-4 h-4 text-blue-400 shrink-0" />
                <a 
                  href="tel:0768056285" 
                  className="hover:text-white transition-colors font-medium"
                >
                  076 805 6285
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-neutral-300">
                <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                <a 
                  href="mailto:vowiiaimarketing@gmail.com" 
                  className="hover:text-white transition-colors break-all"
                >
                  vowiiaimarketing@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-2.5 text-neutral-300">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div className="text-xs leading-snug">
                  <div>Quigney, East London</div>
                  <div>Eastern Cape, 5201</div>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-400">
          <div className="flex flex-wrap items-center gap-2 text-center sm:text-left">
            <button 
              onClick={() => onOpenLegal('privacy')} 
              className="hover:text-white transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <span>&middot;</span>
            <button 
              onClick={() => onOpenLegal('terms')} 
              className="hover:text-white transition-colors cursor-pointer"
            >
              Legal &amp; Terms
            </button>
            <span>&middot;</span>
            <span>&copy; 2026 VOWII AI MARKETING. All rights reserved.</span>
          </div>
          <div className="text-[11px] text-neutral-400">
            Reg: 2026 / 135559 / 07 &bull; POPIA &amp; ECT Compliant
          </div>
        </div>
      </div>
    </footer>
  );
}
