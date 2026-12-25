import { useState } from 'react';
import { Check, Sparkles, ArrowRight, ShieldCheck, Tag } from 'lucide-react';
import type { LevelCode, MembershipTier, PaymentItemType } from '../types';
import { isValidReferralCode, MEMBERSHIP_PLANS, normalizeReferralCode } from '../utils/storage';

const LEVELS: LevelCode[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

export function MembershipPlans({
  currentTier = 'free',
  unlockedLevels = [],
  onSelectPlan,
  onTryFree,
}: {
  currentTier?: MembershipTier;
  unlockedLevels?: LevelCode[];
  onSelectPlan?: (itemType: PaymentItemType, level: LevelCode, referralCode?: string) => void;
  onTryFree?: () => void;
}) {
  const [selectedGoLevel, setSelectedGoLevel] = useState<LevelCode>('A1');
  const [referralInput, setReferralInput] = useState('');
  const [referralError, setReferralError] = useState('');
  const [referralTargetPlan, setReferralTargetPlan] = useState<PaymentItemType>('pro');

  const appliedCodeValid = isValidReferralCode(referralInput);

  const handleApplyReferral = () => {
    const clean = normalizeReferralCode(referralInput);
    if (!clean) {
      setReferralError('Enter your referral code to unlock free access.');
      return;
    }
    if (!isValidReferralCode(clean)) {
      setReferralError('That referral code is not recognized. Check spelling and try again.');
      return;
    }
    setReferralError('');
    onSelectPlan?.(referralTargetPlan, selectedGoLevel, clean);
  };

  return (
    <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-teal-700">
            QAZAQSHA Membership Architecture · Direct Enrollment
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2447] font-display">
            Choose Your Learning Experience
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Start with Level 1 (A1) Module 1 completely free, study modularly level by level, unlock the full A1–C1 curriculum with all certificates included, or train with your personal AI Kazakh Tutor.
          </p>
        </div>

        <div className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#1E4D8C]" />
          <span>Certificates require &gt;70% exam score · QR verified</span>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        {MEMBERSHIP_PLANS.map((plan) => {
          const isCurrent = currentTier === plan.id;
          const isPro = plan.id === 'pro';
          const isPlus = plan.id === 'plus';
          const goAlreadyOwned = unlockedLevels.includes(selectedGoLevel);

          return (
            <div
              key={plan.id}
              className={`rounded-xl border p-5 flex flex-col justify-between gap-5 transition-shadow ${
                isPro
                  ? 'bg-[#0F2447] text-white border-[#0F2447]'
                  : isPlus
                  ? 'bg-teal-50/45 border-teal-500 text-slate-900'
                  : 'bg-slate-50/60 border-slate-200 text-slate-900'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className={isPro ? 'text-teal-300' : 'text-teal-700'}>
                    {plan.name} · {plan.tagline}
                  </span>
                  {isCurrent && (
                    <span className={isPro ? 'text-amber-300 font-bold' : 'text-[#1E4D8C] font-bold'}>
                      Active Plan
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`text-2xl sm:text-3xl font-extrabold tabular-nums font-display ${
                        isPro ? 'text-white' : 'text-[#0F2447]'
                      }`}
                    >
                      {plan.priceLabel}
                    </span>
                    <span className={`text-xs ${isPro ? 'text-slate-300' : 'text-slate-500'}`}>
                      {plan.billingNote}
                    </span>
                  </div>
                  <p className={`text-xs mt-1.5 font-medium ${isPro ? 'text-slate-200' : 'text-slate-700'}`}>
                    {plan.summary}
                  </p>
                </div>

                {plan.id === 'go' && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Select level to enroll:
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {LEVELS.map((lvl) => {
                        const owned = unlockedLevels.includes(lvl);
                        const selected = selectedGoLevel === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setSelectedGoLevel(lvl)}
                            className={`py-1.5 rounded-md text-[11px] font-bold border transition-colors cursor-pointer min-h-[36px] ${
                              selected
                                ? 'bg-[#0F2447] text-white border-[#0F2447]'
                                : owned
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-[#1E4D8C]'
                            }`}
                          >
                            {lvl}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <ul className="space-y-2 text-xs pt-2 border-t border-current/10">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check
                        className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                          isPro ? 'text-teal-300' : 'text-teal-600'
                        }`}
                      />
                      <span className={isPro ? 'text-slate-200' : 'text-slate-600'}>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-current/10">
                <div className={`text-[11px] leading-relaxed ${isPro ? 'text-teal-200' : 'text-slate-500'}`}>
                  {plan.certNote}
                </div>

                {plan.id === 'free' ? (
                  <button
                    type="button"
                    onClick={onTryFree}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#0F2447] text-xs font-bold transition-colors cursor-pointer min-h-[42px]"
                  >
                    <span>Start A1 Module 1 Free</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : plan.id === 'go' ? (
                  <button
                    type="button"
                    disabled={!onSelectPlan || goAlreadyOwned}
                    onClick={() => onSelectPlan?.('level', selectedGoLevel, appliedCodeValid ? normalizeReferralCode(referralInput) : undefined)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] disabled:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer disabled:cursor-default min-h-[42px]"
                  >
                    <span>
                      {goAlreadyOwned
                        ? `Level ${selectedGoLevel} Active`
                        : appliedCodeValid
                        ? `Claim Level ${selectedGoLevel} · FREE`
                        : `Enroll Level ${selectedGoLevel} · 30,000 ₸`}
                    </span>
                    {!goAlreadyOwned && <ArrowRight className="w-3.5 h-3.5" />}
                  </button>
                ) : plan.id === 'plus' ? (
                  <button
                    type="button"
                    disabled={!onSelectPlan || currentTier === 'plus' || currentTier === 'pro'}
                    onClick={() => onSelectPlan?.('plus', 'A1', appliedCodeValid ? normalizeReferralCode(referralInput) : undefined)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer disabled:cursor-default min-h-[42px]"
                  >
                    <span>
                      {currentTier === 'plus' || currentTier === 'pro'
                        ? 'Full Curriculum Active'
                        : appliedCodeValid
                        ? 'Claim PLUS · FREE'
                        : 'Enroll in PLUS · 150,000 ₸'}
                    </span>
                    {currentTier !== 'plus' && currentTier !== 'pro' && (
                      <ArrowRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!onSelectPlan || currentTier === 'pro'}
                    onClick={() => onSelectPlan?.('pro', 'A1', appliedCodeValid ? normalizeReferralCode(referralInput) : undefined)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-emerald-500 text-[#0F2447] text-xs font-extrabold transition-colors cursor-pointer disabled:cursor-default min-h-[42px]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {currentTier === 'pro'
                        ? 'PRO AI Membership Active'
                        : appliedCodeValid
                        ? 'Claim PRO · FREE'
                        : 'Enroll in PRO · 200,000 ₸'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Referral Code Redemption Bar */}
      <div className="rounded-xl bg-[#F5F5F0] border border-[#173F35]/15 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#173F35] text-[#E7D8BE] flex items-center justify-center shrink-0">
            <Tag className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <div className="text-sm font-bold text-[#0F2447]">Have a Referral Code?</div>
            <p className="text-xs text-slate-600">
              Enter your code to unlock your chosen plan—GO, PLUS, or PRO—with full free access.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
          <select
            value={referralTargetPlan}
            onChange={(e) => setReferralTargetPlan(e.target.value as PaymentItemType)}
            aria-label="Choose plan for referral code"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-[#0F2447] min-h-[42px]"
          >
            <option value="pro">PRO Plan (All + AI Tutor)</option>
            <option value="plus">PLUS Plan (A1–C1)</option>
            <option value="level">GO Plan (Level {selectedGoLevel})</option>
          </select>
          <input
            type="text"
            value={referralInput}
            onChange={(e) => {
              setReferralInput(e.target.value);
              if (referralError) setReferralError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleApplyReferral();
              }
            }}
            placeholder="Enter referral code"
            maxLength={40}
            aria-label="Referral code"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-mono-data font-semibold text-[#0F2447] placeholder:font-sans placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-teal-600 min-h-[42px] sm:w-44"
          />
          <button
            type="button"
            onClick={handleApplyReferral}
            disabled={!onSelectPlan}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-bold cursor-pointer whitespace-nowrap min-h-[42px] disabled:opacity-50"
          >
            <span>{appliedCodeValid ? 'Unlock Free' : 'Apply Code'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {referralError && (
        <p className="text-xs font-semibold text-rose-700 -mt-3">{referralError}</p>
      )}
      {appliedCodeValid && !referralError && (
        <p className="text-xs font-semibold text-emerald-700 -mt-3">
          Code applied — click any plan button above or &ldquo;Unlock Free&rdquo; to activate free access immediately.
        </p>
      )}
    </section>
  );
}
