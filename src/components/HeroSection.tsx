import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, CheckCircle2, Shield, Bot, Zap, Activity } from 'lucide-react';
import { SplineScene } from '@/components/ui/splite';
import { Spotlight } from '@/components/ui/spotlight';
import { VowiiLogo } from '@/components/VowiiLogo';

interface HeroSectionProps {
  onViewServices: () => void;
  onStartScaling: () => void;
}

export function HeroSection({ onViewServices, onStartScaling }: HeroSectionProps) {
  return (
    <section className="relative min-h-[92vh] lg:min-h-screen flex items-center justify-center pt-28 pb-16 lg:pt-36 lg:pb-24 overflow-hidden bg-[#050505]">
      {/* 1. Interactive 3D Spline Robot Layer - Positioned directly behind the hero text */}
      <div className="absolute inset-0 z-0 flex items-center justify-center overflow-hidden">
        <SplineScene
          scene="https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode"
          className="w-full h-full min-h-[650px] lg:min-h-[850px] cursor-grab active:cursor-grabbing scale-100 md:scale-105"
        />

        {/* Ambient depth vignette to ensure maximum text readability while displaying the 3D robot */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/70 via-transparent to-[#050505] pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(5,5,5,0.2)_0%,rgba(5,5,5,0.7)_60%,#050505_95%)] pointer-events-none" />
      </div>

      {/* Background Spotlight and Ambient Glow */}
      <Spotlight
        className="-top-40 left-0 md:left-60 md:-top-20"
        fill="#3b82f6"
      />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[650px] h-[650px] bg-gradient-to-br from-blue-600/15 via-indigo-600/10 to-transparent blur-[140px] rounded-full pointer-events-none -z-10" />

      {/* Subtle grid pattern overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_30%,#000_70%,transparent_100%)] pointer-events-none -z-10" />

      {/* Foreground Hero Content Layer */}
      <div className="max-w-[1000px] w-full mx-auto px-6 relative z-10 flex flex-col items-center text-center pointer-events-none">
        
        {/* Official Agency Badge */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-black/70 border border-blue-500/30 text-xs font-semibold text-blue-400 backdrop-blur-md shadow-[0_0_25px_rgba(59,130,246,0.3)] mb-6 pointer-events-auto"
        >
          <VowiiLogo size="sm" showText={false} className="w-5 h-5" />
          <span>South Africa&apos;s #1 AI Marketing Agency</span>
        </motion.div>

        {/* Main Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-4xl sm:text-5xl md:text-6xl lg:text-[68px] font-extrabold text-white tracking-tight leading-[1.08] mb-6 drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)]"
        >
          The Future of Local Business{' '}
          <span className="block mt-1 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-sky-400 filter drop-shadow-[0_0_20px_rgba(59,130,246,0.3)]">
            Growth, Powered by AI.
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-base sm:text-lg md:text-xl text-neutral-300 max-w-2xl leading-relaxed mb-8 drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] bg-black/30 backdrop-blur-[2px] p-3 rounded-2xl border border-white/5"
        >
          We deploy elite autonomous AI agents and high-performance digital marketing to help
          South African businesses dominate their niche, scale qualified leads, and automate sales 24/7.
        </motion.p>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full sm:w-auto mb-8 pointer-events-auto"
        >
          <button
            onClick={onViewServices}
            className="px-8 py-4 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-[0_0_30px_rgba(37,99,235,0.5)] hover:shadow-[0_0_40px_rgba(37,99,235,0.7)] transition-all hover:scale-[1.03] flex items-center justify-center gap-2.5 cursor-pointer backdrop-blur-xs"
          >
            <span>View AI Services</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={onStartScaling}
            className="px-8 py-4 rounded-full bg-black/50 hover:bg-white/[0.1] text-white font-semibold text-sm border border-white/20 transition-all hover:border-white/40 flex items-center justify-center gap-2 cursor-pointer backdrop-blur-md"
          >
            <span>Start Scaling Now</span>
          </button>
        </motion.div>

        {/* Trust Guarantees */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="flex flex-wrap items-center justify-center gap-5 sm:gap-7 text-xs font-medium text-neutral-300 pointer-events-auto bg-black/40 backdrop-blur-md px-5 py-2.5 rounded-full border border-white/10"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>24-48 Hour Delivery</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>No Long-Term Contracts</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>POPIA Compliant</span>
          </div>
        </motion.div>

        {/* Subtle Interactive Hint Pill */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-6 flex items-center gap-2 px-3 py-1 rounded-full bg-black/50 border border-white/10 text-[11px] text-neutral-400 pointer-events-none"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Interactive 3D Robot behind: move or drag cursor to interact</span>
        </motion.div>

      </div>
    </section>
  );
}
