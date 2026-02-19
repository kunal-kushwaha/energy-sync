"use client";

import { useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { SmartEditor } from "./components/SmartEditor";
import { Tooltip, InfoIcon } from "./components/Tooltip";

const EnergyRadar = dynamic(
  () => import("./components/EnergyRadar").then((m) => ({ default: m.EnergyRadar })),
  { ssr: false }
);

const INSIGHTS_COLORS = {
  coolBlue: "#00A3E0",
  earthGreen: "#78BE20",
  sunshineYellow: "#FFCD00",
  fieryRed: "#E4002B",
} as const;

const COLOUR_LABELS: Record<keyof typeof INSIGHTS_COLORS, string> = {
  coolBlue: "Cool Blue",
  earthGreen: "Earth Green",
  sunshineYellow: "Sunshine Yellow",
  fieryRed: "Fiery Red",
};

const COLOUR_TRAITS: Record<
  keyof typeof INSIGHTS_COLORS,
  { strengths: string; communicate: string; psychology: string }
> = {
  coolBlue: {
    strengths: "Analytical, precise, logical, quality-focused.",
    communicate: "Be clear and factual. Give data and options. Avoid rushing or vague language.",
    psychology: "Cool Blue energy values accuracy, logic, and careful analysis. They prefer detailed information and time to process decisions.",
  },
  earthGreen: {
    strengths: "Supportive, patient, collaborative, loyal.",
    communicate: "Be warm and considerate. Allow time. Acknowledge people and feelings.",
    psychology: "Earth Green energy prioritizes harmony, relationships, and democratic values. They seek consensus and care deeply about others' wellbeing.",
  },
  sunshineYellow: {
    strengths: "Enthusiastic, optimistic, sociable, persuasive.",
    communicate: "Be engaging and positive. Use stories and ideas. Allow some informality.",
    psychology: "Sunshine Yellow energy thrives on interaction, creativity, and enthusiasm. They love new ideas and inspire others with their optimism.",
  },
  fieryRed: {
    strengths: "Decisive, results-driven, direct, competitive.",
    communicate: "Be concise and outcome-focused. State decisions clearly. Respect their time.",
    psychology: "Fiery Red energy is action-oriented and goal-focused. They value efficiency, directness, and getting results quickly.",
  },
};

type ColourScores = { coolBlue?: number; earthGreen?: number; sunshineYellow?: number; fieryRed?: number };
type ProfileRaw = {
  learner?: { fullName?: string; knownAs?: string; email?: string };
  personalStyle?: { value?: string }[];
  eightType?: { localisedText?: string };
  sixteenType?: { localisedText?: string };
};
type AuditResult = {
  humanSummary?: string;
  whatWorks?: string[];
  whatToImprove?: string[];
  draftEnergy: ColourScores;
  clashingSentences: { sentence: string; reason: string }[];
  colorCorrectedVersions: { title: string; body: string }[];
};

const ENERGY_KEYS = ["coolBlue", "earthGreen", "sunshineYellow", "fieryRed"] as const;

function getDominantEnergy(scores: ColourScores): keyof typeof INSIGHTS_COLORS | null {
  const entries = ENERGY_KEYS.map((k) => ({ k, v: scores[k] ?? 0 })).filter((x) => x.v > 0);
  if (entries.length === 0) return null;
  entries.sort((a, b) => b.v - a.v);
  return entries[0].k;
}

function createGmailLink(to: string, subject: string, body: string): string {
  const encodedSubject = encodeURIComponent(subject);
  const encodedBody = encodeURIComponent(body);
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodedSubject}&body=${encodedBody}`;
}

export default function Home() {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [draft, setDraft] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profile, setProfile] = useState<{ colourScores: ColourScores; raw?: ProfileRaw } | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [noProfile, setNoProfile] = useState(false);
  const [useGeneralTemplate, setUseGeneralTemplate] = useState(false);
  const [auditResult, setAuditResult] = useState<AuditResult | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);

  const scrollToTool = useCallback(() => {
    document.getElementById("tool-section")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  async function fetchProfile() {
    if (!recipientEmail.trim()) return;
    setProfileLoading(true);
    setProfileError(null);
    setNoProfile(false);
    setProfile(null);
    setUseGeneralTemplate(false);
    try {
      const res = await fetch(`/api/insights/profile?email=${encodeURIComponent(recipientEmail.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setProfileError(data.error ?? "Failed to load profile");
        if (data.noProfile) setNoProfile(true);
        return;
      }
      setProfile(data);
      setCurrentStep(2);
    } catch {
      setProfileError("Request failed");
    } finally {
      setProfileLoading(false);
    }
  }

  function handleUseGeneralTemplate() {
    setUseGeneralTemplate(true);
    setProfile({
      colourScores: { coolBlue: 25, earthGreen: 25, sunshineYellow: 25, fieryRed: 25 },
    });
    setCurrentStep(2);
  }

  async function performAudit() {
    if (!draft.trim()) {
      setAuditError("Please enter a draft email.");
      return;
    }
    setLoading(true);
    setAuditError(null);
    setAuditResult(null);
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftText: draft,
          recipientEmail: recipientEmail.trim() || undefined,
          colourScores: profile?.colourScores,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuditError(data.details ? `${data.error ?? "Audit failed"}: ${data.details}` : data.error ?? "Audit failed");
        return;
      }
      setAuditResult(data);
      setCurrentStep(3);
    } catch {
      setAuditError("Request failed");
    } finally {
      setLoading(false);
    }
  }

  const targetScores = profile?.colourScores ?? {};
  const hasTarget = [targetScores.coolBlue, targetScores.earthGreen, targetScores.sunshineYellow, targetScores.fieryRed].some(
    (v) => v != null && v > 0
  );
  const dominantEnergy = hasTarget ? getDominantEnergy(targetScores) : null;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0F172A]">
      {/* Background Effects */}
      <div className="pointer-events-none fixed inset-0 bg-mesh-blue animate-mesh-float" aria-hidden />
      <div className="pointer-events-none fixed inset-0 bg-mesh-yellow animate-mesh-float" style={{ animationDuration: "18s" }} aria-hidden />
      <div className="pointer-events-none fixed inset-0 bg-mesh-green animate-mesh-float" style={{ animationDuration: "22s", animationDelay: "-5s" }} aria-hidden />
      <div className="pointer-events-none fixed inset-0 bg-mesh-red animate-mesh-float" style={{ animationDuration: "25s", animationDelay: "-10s" }} aria-hidden />

      {/* ==================== HERO SECTION ==================== */}
      <section className="relative min-h-[90vh] flex flex-col items-center justify-center px-4 py-20">
        {/* Color Wheel Background */}
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
          <div className="color-wheel absolute w-[800px] h-[800px] rounded-full opacity-20 blur-[100px]" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 text-center max-w-4xl mx-auto"
        >
          {/* Logo/Brand */}
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00A3E0] via-[#78BE20] to-[#FFCD00] p-0.5">
              <div className="w-full h-full rounded-[10px] bg-[#0F172A] flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
            <span className="text-2xl font-bold text-white">EnergySync</span>
          </div>

          {/* Headline with Shimmer */}
          <h1 className="text-shimmer text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
            Communicate with Empathy
          </h1>

          <p className="text-xl sm:text-2xl text-white/60 mb-4">
            Powered by Insights Discovery®
          </p>

          <p className="text-lg sm:text-xl text-white/80 max-w-2xl mx-auto mb-10 leading-relaxed">
            Stop guessing how your emails land. Align your message with your recipient&apos;s psychological energy in seconds.
          </p>

          <motion.button
            onClick={scrollToTool}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="px-8 py-4 rounded-2xl bg-gradient-to-r from-[#00A3E0] to-[#78BE20] text-white font-semibold text-lg shadow-2xl hover:shadow-[0_0_40px_rgba(0,163,224,0.4)] transition-all duration-300"
          >
            Get Started — It&apos;s Free
          </motion.button>

          {/* Trust badges */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-white/50">
            <span className="flex items-center gap-2">
              <svg className="w-5 h-5 text-[#78BE20]" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              No signup required
            </span>
            <span className="flex items-center gap-2">
              <svg className="w-5 h-5 text-[#78BE20]" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              72-Type Model
            </span>
            <span className="flex items-center gap-2">
              <svg className="w-5 h-5 text-[#78BE20]" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              AI-Powered Analysis
            </span>
          </div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-6 h-10 rounded-full border-2 border-white/30 flex items-start justify-center p-2"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-white/60" />
          </motion.div>
        </motion.div>
      </section>

      {/* ==================== MAIN TOOL SECTION ==================== */}
      <section id="tool-section" className="relative py-20 px-4">
        <div className="max-w-5xl mx-auto">
          {/* Step Indicators */}
          <div className="flex items-center justify-center gap-4 mb-12">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center gap-4">
                <button
                  onClick={() => {
                    if (step === 1) setCurrentStep(1);
                    else if (step === 2 && (profile || useGeneralTemplate)) setCurrentStep(2);
                    else if (step === 3 && auditResult) setCurrentStep(3);
                  }}
                  disabled={
                    (step === 2 && !profile && !useGeneralTemplate) ||
                    (step === 3 && !auditResult)
                  }
                  className={`step-indicator ${
                    currentStep === step
                      ? "active"
                      : currentStep > step
                        ? "completed"
                        : "pending"
                  } ${
                    ((step === 2 && (profile || useGeneralTemplate)) ||
                      (step === 3 && auditResult) ||
                      step === 1)
                      ? "cursor-pointer hover:ring-2 hover:ring-white/20"
                      : "cursor-not-allowed"
                  }`}
                >
                  {currentStep > step ? (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    step
                  )}
                </button>
                {step < 3 && (
                  <div className={`w-16 h-0.5 ${currentStep > step ? "bg-[#78BE20]" : "bg-white/20"}`} />
                )}
              </div>
            ))}
          </div>

          {/* Step Labels */}
          <div className="grid grid-cols-3 gap-4 mb-8 text-center text-sm">
            <div className={currentStep >= 1 ? "text-white" : "text-white/40"}>
              <span className="font-medium">Identify Recipient</span>
            </div>
            <div className={currentStep >= 2 ? "text-white" : "text-white/40"}>
              <span className="font-medium">Draft Message</span>
            </div>
            <div className={currentStep >= 3 ? "text-white" : "text-white/40"}>
              <span className="font-medium">Energy Audit</span>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {/* ==================== STEP 1: IDENTIFY RECIPIENT ==================== */}
            {currentStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
                className="glass-card p-8"
              >
                <h2 className="text-2xl font-bold text-white mb-2">Who are you writing to?</h2>
                <p className="text-white/60 mb-8">Enter their email address to load their Insights Discovery profile.</p>

                <div className="max-w-xl">
                  <div className="relative">
                    <input
                      type="email"
                      placeholder="colleague@company.com"
                      value={recipientEmail}
                      onChange={(e) => {
                        setRecipientEmail(e.target.value);
                        setProfileError(null);
                        setNoProfile(false);
                        setProfile(null);
                        setUseGeneralTemplate(false);
                      }}
                      onKeyDown={(e) => e.key === "Enter" && fetchProfile()}
                      className="w-full px-6 py-4 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 text-lg focus:border-[#00A3E0] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={fetchProfile}
                      disabled={profileLoading || !recipientEmail.trim()}
                      className="absolute right-2 top-1/2 -translate-y-1/2 px-6 py-2.5 rounded-lg bg-[#00A3E0] text-white font-medium hover:bg-[#0087ba] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {profileLoading ? (
                        <span className="flex items-center gap-2">
                          <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Loading
                        </span>
                      ) : (
                        "Find Profile"
                      )}
                    </button>
                  </div>

                  {profileError && !noProfile && (
                    <p className="mt-3 text-sm text-[#E4002B]">{profileError}</p>
                  )}

                  {/* No Profile Found - Cold Start UI */}
                  {noProfile && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-6 p-6 rounded-xl border border-[#FFCD00]/30 bg-[#FFCD00]/10"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-full bg-[#FFCD00]/20 flex items-center justify-center flex-shrink-0">
                          <svg className="w-6 h-6 text-[#FFCD00]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-[#FFCD00] mb-2">
                            We don&apos;t know this person&apos;s energy yet
                          </h3>
                          <p className="text-white/70 text-sm mb-4">
                            No Insights Discovery profile found for <span className="font-medium text-white">{recipientEmail}</span>.
                            Would you like to use a balanced &quot;General Professional&quot; template instead?
                          </p>
                          <button
                            type="button"
                            onClick={handleUseGeneralTemplate}
                            className="px-5 py-2.5 rounded-lg bg-[#FFCD00] text-[#0F172A] font-medium hover:bg-[#e6b800] transition-colors"
                          >
                            Use General Template
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Profile Found Card */}
                  {profile && hasTarget && !noProfile && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-6 p-6 rounded-xl border border-[#78BE20]/30 bg-[#78BE20]/10"
                    >
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-[#78BE20] flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-[#78BE20]">Profile Found!</h3>
                          <p className="text-white/60 text-sm">
                            {profile.raw?.learner?.knownAs || profile.raw?.learner?.fullName || recipientEmail}
                          </p>
                        </div>
                      </div>

                      {dominantEnergy && (
                        <div className="flex items-center gap-3 mb-4">
                          <span
                            className="px-4 py-2 rounded-full text-sm font-bold"
                            style={{
                              backgroundColor: `${INSIGHTS_COLORS[dominantEnergy]}30`,
                              color: INSIGHTS_COLORS[dominantEnergy],
                              border: `1px solid ${INSIGHTS_COLORS[dominantEnergy]}50`,
                            }}
                          >
                            Target: {COLOUR_LABELS[dominantEnergy]}
                          </span>
                          <Tooltip content={COLOUR_TRAITS[dominantEnergy].psychology} position="right">
                            <InfoIcon className="text-white/40 hover:text-white/60 cursor-help" />
                          </Tooltip>
                        </div>
                      )}

                      <p className="text-white/80 text-sm mb-4">
                        {dominantEnergy && COLOUR_TRAITS[dominantEnergy].strengths}
                      </p>

                      <div className="flex gap-2 flex-wrap">
                        {ENERGY_KEYS.map((key) => {
                          const score = targetScores[key];
                          if (!score || score === 0) return null;
                          return (
                            <div
                              key={key}
                              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5"
                            >
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: INSIGHTS_COLORS[key] }}
                              />
                              <span className="text-xs text-white/70">{COLOUR_LABELS[key]}</span>
                              <span className="text-xs font-bold text-white">{score}%</span>
                              <Tooltip content={COLOUR_TRAITS[key].psychology} position="top">
                                <InfoIcon className="w-3 h-3 text-white/30 hover:text-white/50 cursor-help" />
                              </Tooltip>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        onClick={() => setCurrentStep(2)}
                        className="mt-6 w-full py-3 rounded-xl bg-[#78BE20] text-white font-semibold hover:bg-[#69a91c] transition-colors"
                      >
                        Continue to Draft
                      </button>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ==================== STEP 2: DRAFT MESSAGE ==================== */}
            {currentStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                {/* Recipient Profile Panel */}
                {profile && hasTarget && !useGeneralTemplate && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card p-6 rounded-2xl"
                  >
                    <div className="flex items-start gap-6">
                      {/* Profile Avatar & Name */}
                      <div className="flex-shrink-0">
                        <div
                          className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold text-white"
                          style={{
                            backgroundColor: dominantEnergy ? `${INSIGHTS_COLORS[dominantEnergy]}30` : 'rgba(255,255,255,0.1)',
                            border: dominantEnergy ? `2px solid ${INSIGHTS_COLORS[dominantEnergy]}50` : '2px solid rgba(255,255,255,0.2)',
                          }}
                        >
                          {(profile.raw?.learner?.knownAs || profile.raw?.learner?.fullName || recipientEmail)?.[0]?.toUpperCase() || '?'}
                        </div>
                      </div>

                      {/* Profile Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-xl font-bold text-white truncate">
                            {profile.raw?.learner?.knownAs || profile.raw?.learner?.fullName || recipientEmail}
                          </h3>
                          {dominantEnergy && (
                            <span
                              className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide flex-shrink-0"
                              style={{
                                backgroundColor: `${INSIGHTS_COLORS[dominantEnergy]}25`,
                                color: INSIGHTS_COLORS[dominantEnergy],
                                border: `1px solid ${INSIGHTS_COLORS[dominantEnergy]}40`,
                              }}
                            >
                              {COLOUR_LABELS[dominantEnergy]}
                            </span>
                          )}
                        </div>

                        {/* Personality Type */}
                        {(profile.raw?.eightType?.localisedText || profile.raw?.sixteenType?.localisedText) && (
                          <p className="text-sm text-white/50 mb-3">
                            Type: {profile.raw?.eightType?.localisedText || profile.raw?.sixteenType?.localisedText}
                          </p>
                        )}

                        {/* Who They Are */}
                        {dominantEnergy && (
                          <div className="mb-4">
                            <p className="text-white/80 leading-relaxed">
                              {COLOUR_TRAITS[dominantEnergy].psychology}
                            </p>
                          </div>
                        )}

                        {/* Energy Breakdown */}
                        <div className="flex flex-wrap gap-2 mb-4">
                          {ENERGY_KEYS.map((key) => {
                            const score = targetScores[key];
                            if (!score || score === 0) return null;
                            return (
                              <Tooltip key={key} content={COLOUR_TRAITS[key].psychology} position="top">
                                <div
                                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg cursor-help transition-all hover:scale-105"
                                  style={{
                                    backgroundColor: `${INSIGHTS_COLORS[key]}15`,
                                    border: `1px solid ${INSIGHTS_COLORS[key]}30`,
                                  }}
                                >
                                  <div
                                    className="w-2.5 h-2.5 rounded-full"
                                    style={{ backgroundColor: INSIGHTS_COLORS[key] }}
                                  />
                                  <span className="text-xs text-white/70">{COLOUR_LABELS[key]}</span>
                                  <span className="text-xs font-bold" style={{ color: INSIGHTS_COLORS[key] }}>{score}%</span>
                                </div>
                              </Tooltip>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Communication Tips Section */}
                    <div className="mt-4 pt-4 border-t border-white/10">
                      <div className="flex items-center gap-2 mb-3">
                        <svg className="w-5 h-5 text-[#78BE20]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                        <span className="text-sm font-semibold text-white/90">How to communicate with them</span>
                      </div>
                      {dominantEnergy && (
                        <p className="text-sm text-white/70 leading-relaxed bg-white/5 rounded-lg p-3">
                          {COLOUR_TRAITS[dominantEnergy].communicate}
                        </p>
                      )}

                      {/* Personal Style Points if available */}
                      {profile.raw?.personalStyle && Array.isArray(profile.raw.personalStyle) && profile.raw.personalStyle.length > 0 && (
                        <div className="mt-3">
                          <p className="text-xs font-medium text-white/50 uppercase tracking-wide mb-2">Their working style:</p>
                          <ul className="grid sm:grid-cols-2 gap-2">
                            {profile.raw.personalStyle.slice(0, 4).map((style, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-white/70">
                                <span className="text-[#78BE20] mt-0.5">•</span>
                                <span>{style.value}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* General Template Notice */}
                {useGeneralTemplate && (
                  <div className="glass-card p-4 rounded-xl border border-[#FFCD00]/20">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#00A3E0] via-[#78BE20] via-[#FFCD00] to-[#E4002B] opacity-50" />
                      <div>
                        <p className="text-sm font-medium text-white/90">Using General Professional Template</p>
                        <p className="text-xs text-white/50">Balanced tone for all personality types</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Draft Card */}
                <div className="glass-card p-8 rounded-2xl">
                  <h2 className="text-2xl font-bold text-white mb-2">Write your draft</h2>
                  <p className="text-white/60 mb-6">
                    Compose your email below. Keep the recipient&apos;s communication preferences in mind.
                  </p>

                {/* Subject line */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-white/60 mb-2">Subject (optional)</label>
                  <input
                    type="text"
                    placeholder="Re: Meeting follow-up..."
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:border-[#00A3E0] transition-colors"
                  />
                </div>

                {/* Draft editor */}
                <div className="glass-card rounded-xl overflow-hidden">
                  <SmartEditor
                    value={draft}
                    onChange={setDraft}
                    placeholder="Paste or type your email draft here...&#10;&#10;Tip: Include your greeting, main message, and sign-off for the best analysis."
                    clashingSentences={auditResult?.clashingSentences ?? []}
                  />
                </div>

                <div className="mt-6 flex items-center justify-between gap-4">
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="px-6 py-3 rounded-xl border border-white/20 text-white/70 font-medium hover:bg-white/5 transition-colors"
                  >
                    ← Back
                  </button>

                  <button
                    type="button"
                    onClick={performAudit}
                    disabled={loading || !draft.trim()}
                    className="relative px-8 py-3 rounded-xl bg-gradient-to-r from-[#00A3E0] to-[#78BE20] text-white font-semibold shadow-lg hover:shadow-[0_0_30px_rgba(0,163,224,0.4)] disabled:opacity-50 disabled:cursor-not-allowed transition-all overflow-hidden"
                  >
                    {loading ? (
                      <span className="flex items-center gap-3">
                        <span className="w-5 h-5 rounded-full color-pulse" />
                        Analyzing Energy...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        Analyze Energy
                      </span>
                    )}
                  </button>
                </div>

                {auditError && <p className="mt-4 text-sm text-[#E4002B]">{auditError}</p>}
                </div>
              </motion.div>
            )}

            {/* ==================== STEP 3: ENERGY AUDIT & SUGGESTIONS ==================== */}
            {currentStep === 3 && auditResult && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                {/* Summary Card */}
                <div className="glass-card p-8">
                  <h2 className="text-2xl font-bold text-white mb-6">Energy Audit Results</h2>

                  <div className="grid lg:grid-cols-2 gap-8">
                    {/* Left: Original Draft Analysis */}
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">Your Original Draft</h3>

                      <div className="glass-card rounded-xl p-4 mb-4 max-h-64 overflow-y-auto">
                        <SmartEditor
                          value={draft}
                          onChange={() => {}}
                          clashingSentences={auditResult.clashingSentences}
                          disabled
                          className="opacity-90"
                        />
                      </div>

                      {auditResult.clashingSentences.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-white/60 mb-2">Phrases to reconsider:</p>
                          {auditResult.clashingSentences.map((clash, i) => (
                            <div key={i} className="flex items-start gap-2 text-sm">
                              <span className="w-2 h-2 mt-1.5 rounded-full bg-[#E4002B] flex-shrink-0" />
                              <span className="text-white/70">
                                <span className="text-[#E4002B] font-medium">&ldquo;{clash.sentence}&rdquo;</span>
                                <span className="text-white/50"> — {clash.reason}</span>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Right: Energy Radar */}
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">Energy Comparison</h3>
                      <div className="glass-card rounded-xl p-4">
                        <EnergyRadar
                          draftEnergy={auditResult.draftEnergy}
                          targetEnergy={hasTarget ? targetScores : null}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Summary */}
                  {auditResult.humanSummary && (
                    <div className="mt-6 p-4 rounded-xl bg-gradient-to-r from-[#00A3E0]/10 to-[#78BE20]/10 border border-white/10">
                      <p className="text-white/90 leading-relaxed">{auditResult.humanSummary}</p>
                    </div>
                  )}

                  {/* What Works / What to Improve */}
                  <div className="grid sm:grid-cols-2 gap-4 mt-6">
                    {(auditResult.whatWorks?.length ?? 0) > 0 && (
                      <div className="p-4 rounded-xl border border-[#78BE20]/30 bg-[#78BE20]/10">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#78BE20] mb-3">
                          ✓ What works well
                        </p>
                        <ul className="space-y-2">
                          {auditResult.whatWorks!.map((item, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-white/80">
                              <span className="text-[#78BE20]">•</span>
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {(auditResult.whatToImprove?.length ?? 0) > 0 && (
                      <div className="p-4 rounded-xl border border-[#FFCD00]/30 bg-[#FFCD00]/10">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#FFCD00] mb-3">
                          ↗ What to improve
                        </p>
                        <ul className="space-y-2">
                          {auditResult.whatToImprove!.map((item, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-white/80">
                              <span className="text-[#FFCD00]">•</span>
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {/* AI Suggestions with Gmail buttons */}
                {auditResult.colorCorrectedVersions.length > 0 && (
                  <div className="glass-card p-8">
                    <h3 className="text-xl font-bold text-white mb-6">AI-Generated Suggestions</h3>
                    <p className="text-white/60 mb-6">
                      Here are {auditResult.colorCorrectedVersions.length} alternative versions tailored to your recipient&apos;s energy profile.
                    </p>

                    <div className="grid gap-6">
                      {auditResult.colorCorrectedVersions.map((version, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className="glass-card rounded-xl p-6 border border-white/10"
                        >
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00A3E0] to-[#78BE20] flex items-center justify-center text-sm font-bold text-white">
                                {i + 1}
                              </span>
                              <h4 className="font-semibold text-white">{version.title}</h4>
                            </div>
                            <a
                              href={createGmailLink(
                                recipientEmail,
                                emailSubject || "Follow-up",
                                version.body
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="gmail-button text-white"
                            >
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M20 18h-2V9.25L12 13 6 9.25V18H4V6h1.2l6.8 4.25L18.8 6H20m0-2H4c-1.11 0-2 .89-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2z" />
                              </svg>
                              Send with Gmail
                            </a>
                          </div>
                          <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                            <p className="text-white/80 whitespace-pre-wrap text-sm leading-relaxed">
                              {version.body}
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(version.body);
                            }}
                            className="mt-3 text-sm text-white/50 hover:text-white/70 flex items-center gap-1.5 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                            Copy to clipboard
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Back / Start Over */}
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="px-6 py-3 rounded-xl border border-white/20 text-white/70 font-medium hover:bg-white/5 transition-colors"
                  >
                    ← Edit Draft
                  </button>
                  <button
                    onClick={() => {
                      setCurrentStep(1);
                      setDraft("");
                      setAuditResult(null);
                      setProfile(null);
                      setRecipientEmail("");
                      setEmailSubject("");
                      setUseGeneralTemplate(false);
                    }}
                    className="px-6 py-3 rounded-xl bg-white/10 text-white font-medium hover:bg-white/15 transition-colors"
                  >
                    Start New Audit
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* ==================== HOW IT WORKS SECTION ==================== */}
      <section className="relative py-20 px-4 border-t border-white/10">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">How It Works</h2>
            <p className="text-white/60 max-w-2xl mx-auto">
              EnergySync uses the Insights Discovery® 72-Type Model to analyze communication styles
              and help you craft messages that resonate.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              {
                color: INSIGHTS_COLORS.coolBlue,
                title: "Cool Blue",
                traits: ["Analytical", "Precise", "Questioning", "Formal"],
                tip: "Provide data and allow processing time",
              },
              {
                color: INSIGHTS_COLORS.earthGreen,
                title: "Earth Green",
                traits: ["Caring", "Patient", "Encouraging", "Sharing"],
                tip: "Show warmth and acknowledge feelings",
              },
              {
                color: INSIGHTS_COLORS.sunshineYellow,
                title: "Sunshine Yellow",
                traits: ["Enthusiastic", "Creative", "Sociable", "Dynamic"],
                tip: "Be engaging and allow for informality",
              },
              {
                color: INSIGHTS_COLORS.fieryRed,
                title: "Fiery Red",
                traits: ["Competitive", "Demanding", "Direct", "Determined"],
                tip: "Be concise and focus on results",
              },
            ].map((energy, i) => (
              <motion.div
                key={energy.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-card p-6 rounded-xl"
              >
                <div
                  className="w-12 h-12 rounded-full mb-4 flex items-center justify-center"
                  style={{ backgroundColor: `${energy.color}30` }}
                >
                  <div
                    className="w-6 h-6 rounded-full"
                    style={{ backgroundColor: energy.color }}
                  />
                </div>
                <h3 className="text-lg font-bold mb-3" style={{ color: energy.color }}>
                  {energy.title}
                </h3>
                <ul className="space-y-1.5 mb-4">
                  {energy.traits.map((trait) => (
                    <li key={trait} className="text-sm text-white/70 flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full" style={{ backgroundColor: energy.color }} />
                      {trait}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-white/50 pt-3 border-t border-white/10">
                  {energy.tip}
                </p>
              </motion.div>
            ))}
          </div>

          {/* 72-Type Model Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-16 glass-card p-8 rounded-2xl text-center"
          >
            <h3 className="text-xl font-bold text-white mb-4">The Insights Discovery 72-Type Model</h3>
            <p className="text-white/70 max-w-3xl mx-auto leading-relaxed">
              Insights Discovery is based on the psychology of Carl Jung and identifies 72 unique personality types
              based on combinations of color energies. Each person has all four color energies, but in different
              proportions—understanding these proportions helps us communicate more effectively.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="relative py-12 px-4 border-t border-white/10">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#00A3E0] via-[#78BE20] to-[#FFCD00] p-0.5">
                <div className="w-full h-full rounded-md bg-[#0F172A] flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
              </div>
              <div>
                <span className="font-bold text-white">EnergySync</span>
                <p className="text-xs text-white/50">Communicate with Empathy</p>
              </div>
            </div>

            {/* Badges */}
            <div className="flex items-center gap-4">
              <div className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-gradient-to-br from-[#00A3E0] to-[#E4002B]" />
                <span className="text-sm text-white/70">Built with Insights API</span>
              </div>
              <div className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 flex items-center gap-2">
                <svg className="w-5 h-5 text-[#78BE20]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span className="text-sm text-white/70">No signup required</span>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-white/10 text-center">
            <p className="text-sm text-white/40">
              © {new Date().getFullYear()} EnergySync. Insights Discovery® is a registered trademark of The Insights Group Limited.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
