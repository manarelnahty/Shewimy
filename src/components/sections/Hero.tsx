"use client";

import React from "react";
import Image from "next/image";
import { BadgeCheck, Eye, Compass } from "lucide-react";
import { motion, useReducedMotion, Variants } from "framer-motion";
import { useBranches, useSiteSettings } from "@/lib/firebase";
import { DEFAULT_SITE_SETTINGS } from "@/types/shewimy";
import { isValidImageUrl } from "@/lib/image";
import { AnimatedCounter } from "@/components/common/AnimatedCounter";

const EASE_CUBIC = [0.16, 1, 0.3, 1] as const;
const SHOWCASE_ENTRANCE_TRANSITION = {
  duration: 0.75,
  delay: 0.2,
  ease: EASE_CUBIC,
} as const;

interface HeroProps {
  onOpenConsultation?: () => void;
}

export function Hero({ onOpenConsultation }: HeroProps) {
  const { branches } = useBranches();
  const { settings } = useSiteSettings();
  const shouldReduceMotion = useReducedMotion();

  const expYears = settings.heroExperienceYears || DEFAULT_SITE_SETTINGS.heroExperienceYears;
  const warranty = settings.defaultWarrantyYears || DEFAULT_SITE_SETTINGS.defaultWarrantyYears;
  const headline = settings.heroHeadline || DEFAULT_SITE_SETTINGS.heroHeadline;
  const subheadline = settings.heroSubheadline || DEFAULT_SITE_SETTINGS.heroSubheadline;
  const badgeText = settings.heroBadgeText || `خبرة ${expYears} عاماً • ضمان ${warranty} سنة حقيقي`;
  const rawBg = settings.heroBgImage;
  const heroBgImage = isValidImageUrl(rawBg) ? rawBg : DEFAULT_SITE_SETTINGS.heroBgImage;
  const rawShowcase = settings.heroShowcaseImage;
  const heroShowcaseImage = isValidImageUrl(rawShowcase) ? rawShowcase : DEFAULT_SITE_SETTINGS.heroShowcaseImage;
  const heroShowcaseTag = settings.heroShowcaseTag || DEFAULT_SITE_SETTINGS.heroShowcaseTag;
  const heroShowcaseTitle = settings.heroShowcaseTitle || DEFAULT_SITE_SETTINGS.heroShowcaseTitle;
  const heroShowcaseFeature = settings.heroShowcaseFeature || DEFAULT_SITE_SETTINGS.heroShowcaseFeature;
  const heroShowcaseWarranty = settings.heroShowcaseWarranty || `ضمان ${warranty} سنة`;
  const ctaPrimary = settings.heroCtaPrimaryText || DEFAULT_SITE_SETTINGS.heroCtaPrimaryText;
  const ctaSecondary = settings.heroCtaSecondaryText || DEFAULT_SITE_SETTINGS.heroCtaSecondaryText;

  const stats = settings.heroStats || DEFAULT_SITE_SETTINGS.heroStats;

  // Staggered entrance variants matching architectural, premium feel
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.15,
        delayChildren: shouldReduceMotion ? 0 : 0.05,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: shouldReduceMotion ? 0 : 0.6,
        ease: EASE_CUBIC,
      },
    },
  };

  return (
    <section className="relative w-full overflow-hidden bg-primary pt-20 sm:pt-28 pb-12 sm:pb-14 lg:pb-20 text-inverse-on-surface">
      {/* Ambient architectural background lighting & customizable decoration texture */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {heroBgImage && (
          <Image
            src={heroBgImage}
            alt="Hero Architectural Decor"
            fill
            sizes="100vw"
            className="object-cover opacity-35 scale-105 transform duration-1000 ease-out"
            priority
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/75 to-primary/50" />
        <div className="absolute -top-32 right-1/4 w-96 h-96 bg-secondary/15 rounded-full blur-[140px] pointer-events-none" />
      </div>

      <div className="relative z-10 max-w-[1380px] mx-auto px-4 sm:px-8 lg:px-12 pt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Text & CTAs (7 Cols) with Staggered Entrance */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="lg:col-span-7 space-y-5 sm:space-y-6"
          >
            {/* 1. Trust Badge */}
            <motion.div variants={itemVariants}>
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-surface-container-high/10 backdrop-blur-md border border-white/5 shadow-sm transition-colors hover:border-white/15">
                <span className="w-2 h-2 rounded-full bg-secondary-container animate-pulse" />
                <span className="text-xs sm:text-sm font-medium text-secondary-fixed">
                  {badgeText}
                </span>
                <BadgeCheck className="w-4 h-4 text-secondary-fixed shrink-0" />
              </div>
            </motion.div>

            {/* 2. Bold Arabic Headline */}
            <motion.h1
              variants={itemVariants}
              className="text-2xl sm:text-3xl lg:text-[38px] xl:text-[42px] font-bold tracking-tight text-on-primary leading-[1.33] text-balance font-display"
            >
              {headline}
            </motion.h1>

            {/* 3. Editorial Subtitle */}
            <motion.p
              variants={itemVariants}
              className="text-sm sm:text-base font-normal text-gray-300 max-w-xl leading-[1.7]"
            >
              {subheadline}
            </motion.p>

            {/* 4. CTAs Side-by-Side */}
            <motion.div
              variants={itemVariants}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <button
                type="button"
                onClick={onOpenConsultation}
                className="inline-flex items-center justify-center bg-[#1F5E4B] hover:bg-[#164638] text-white text-xs sm:text-sm font-medium py-2.5 sm:py-3 px-6 sm:px-7 rounded shadow-[0_8px_20px_rgba(31,94,75,0.35)] transition-all transform hover:-translate-y-0.5 cursor-pointer active:translate-y-0 animate-glow-emerald"
              >
                <span>{ctaPrimary}</span>
              </button>

              <a
                href="#portfolio-section"
                className="inline-flex items-center gap-2.5 bg-surface-container-high/10 hover:bg-surface-container-high/20 text-on-primary text-xs sm:text-sm font-medium py-2.5 sm:py-3 px-5 sm:px-6 rounded shadow-sm transition-all hover:text-secondary-fixed cursor-pointer hover:-translate-y-0.5 active:translate-y-0"
              >
                <Eye className="w-4 h-4 shrink-0 text-on-primary" />
                <span>{ctaSecondary}</span>
              </a>
            </motion.div>

            {/* 5. Quick Stat Pills with Animated Counters */}
            <motion.div
              variants={itemVariants}
              className="pt-4 grid grid-cols-3 gap-2 sm:gap-3 max-w-md"
            >
              <div className="bg-white/5 hover:bg-white/10 hover:-translate-y-0.5 border border-white/10 backdrop-blur-sm rounded-lg p-2.5 sm:p-3.5 shadow-sm text-center transition-all duration-300">
                <p className="text-base sm:text-xl font-bold tabular-nums text-[#ffdcc3] font-display">
                  <AnimatedCounter value={stats.stat1Value || "+3,500"} />
                </p>
                <p className="text-[10px] sm:text-xs font-normal text-gray-300 mt-0.5">
                  {stats.stat1Label || "مطبخ منفّذ"}
                </p>
              </div>

              <a
                href="#branches-section"
                className="bg-white/5 hover:bg-white/10 hover:-translate-y-0.5 border border-white/10 backdrop-blur-sm rounded-lg p-2.5 sm:p-3.5 shadow-sm text-center block transition-all duration-300"
              >
                <p className="text-base sm:text-xl font-bold tabular-nums text-[#ffdcc3] font-display">
                  <AnimatedCounter
                    value={
                      branches.length > 0
                        ? `${branches.length} فروع`
                        : stats.stat2Value || "3 فروع"
                    }
                  />
                </p>
                <p className="text-[10px] sm:text-xs font-normal text-gray-300 mt-0.5">
                  {stats.stat2Label || "بمنطقة الدلتا"}
                </p>
              </a>

              <div className="bg-white/5 hover:bg-white/10 hover:-translate-y-0.5 border border-white/10 backdrop-blur-sm rounded-lg p-2.5 sm:p-3.5 shadow-sm text-center transition-all duration-300">
                <p className="text-base sm:text-xl font-bold tabular-nums text-[#ffdcc3] font-display">
                  <AnimatedCounter value={stats.stat3Value || "100%"} />
                </p>
                <p className="text-[10px] sm:text-xs font-normal text-gray-300 mt-0.5">
                  {stats.stat3Label || "خامات أوروبية"}
                </p>
              </div>
            </motion.div>
          </motion.div>

          {/* Hero Focal Showcase Card (5 Cols) with GPU-Composited Floating & Ken Burns Zoom */}
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 20, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={SHOWCASE_ENTRANCE_TRANSITION}
            className="lg:col-span-5 relative transform-gpu"
          >
            {/* GPU-composited ambient shadow/glow (avoids main-thread box-shadow repaints) */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-3 -z-10 rounded-2xl bg-black/55 blur-2xl ${
                shouldReduceMotion ? "opacity-50" : "animate-hero-glow"
              }`}
            />

            {/* Smooth compositor-only floating card */}
            <div
              className={`relative isolate rounded-xl overflow-hidden bg-primary-container group border border-white/10 shadow-[0_24px_55px_-12px_rgba(0,0,0,0.6)] transform-gpu ${
                shouldReduceMotion ? "" : "animate-hero-float"
              }`}
            >
              {/* Ken Burns Zoom Container */}
              <div className="relative w-full h-[280px] sm:h-[390px] overflow-hidden transform-gpu">
                <div className="relative w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.025] transform-gpu">
                  <div
                    className={`relative w-full h-full ${
                      shouldReduceMotion ? "" : "animate-hero-ken-burns"
                    }`}
                  >
                    <Image
                      src={heroShowcaseImage}
                      alt={heroShowcaseTitle}
                      fill
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className="object-cover"
                      priority
                    />
                  </div>
                </div>
              </div>

              <div className="absolute inset-0 bg-gradient-to-t from-primary via-transparent to-transparent opacity-90 pointer-events-none" />

              <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 text-on-primary">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2 h-2 rounded-full bg-secondary-container" />
                  <span className="text-[11px] font-semibold text-secondary-fixed uppercase tracking-wider">
                    {heroShowcaseTag}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white font-display leading-snug">
                  {heroShowcaseTitle}
                </h3>
                <div className="mt-3 flex items-center justify-between text-xs text-gray-300 border-t border-white/15 pt-3">
                  <span className="flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-secondary-fixed" />
                    {heroShowcaseFeature}
                  </span>
                  <span className="text-secondary-fixed font-medium">
                    {heroShowcaseWarranty}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
