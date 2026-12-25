import type { ReactNode } from 'react';
import { ArrowRight, Check, Lock, Sparkles } from 'lucide-react';
import type { LevelCode, PaymentItemType, UserState } from '../types';
import { LEVEL_PRICE_KZT, PLUS_PRICE_KZT, PRO_PRICE_KZT } from '../utils/storage';

export function PracticeAccessGate({
  title,
  subtitle,
  highlights,
  userState,
  onOpenPayment,
  onTryFreeAlphabet,
  onTryFreeModule,
  preview,
}: {
  title: string;
  subtitle: string;
  highlights: string[];
  userState: UserState;
  onOpenPayment?: (itemType: PaymentItemType, level: LevelCode, referralCode?: string) => void;
  onTryFreeAlphabet?: () => void;
  onTryFreeModule?: () => void;
  preview: ReactNode;
}) {
  return (
    <div className="space-y-6 pb-14">
      <div className="rounded-2xl bg-[#0F2447] text-white p-6 sm:p-9 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-teal-300">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            <span>Included in All Paid Plans (GO · PLUS · PRO)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <Lock className="w-3.5 h-3.5 text-teal-300" />
            <span>Current plan: {userState.membershipTier.toUpperCase()}</span>
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display leading-tight">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-200 pt-1">
          {highlights.map((item) => (
            <div key={item} className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-teal-300 shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => onOpenPayment?.('level', userState.level || 'A1')}
            className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#0F2447] text-xs font-extrabold cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            <span>Unlock with GO · {LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸/level</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onOpenPayment?.('plus', 'A1')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs font-bold cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            <span>PLUS · {PLUS_PRICE_KZT.toLocaleString('en-US')} ₸</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPayment?.('pro', 'A1')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0F2447] text-xs font-extrabold cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            <span>PRO · {PRO_PRICE_KZT.toLocaleString('en-US')} ₸</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPayment?.('pro', 'A1')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-teal-400/50 text-teal-200 hover:bg-white/10 text-xs font-semibold cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            <span>Have a referral code?</span>
          </button>
        </div>

        {(onTryFreeAlphabet || onTryFreeModule) && (
          <div className="pt-3 border-t border-white/15 flex flex-wrap items-center gap-4 text-xs text-slate-300">
            <span>Free plan includes:</span>
            {onTryFreeAlphabet && (
              <button
                type="button"
                onClick={onTryFreeAlphabet}
                className="font-semibold text-teal-300 hover:underline cursor-pointer"
              >
                Full Kazakh Alphabet Lab (Free)
              </button>
            )}
            {onTryFreeModule && (
              <button
                type="button"
                onClick={onTryFreeModule}
                className="font-semibold text-teal-300 hover:underline cursor-pointer"
              >
                Level A1 · Module 1 (Free)
              </button>
            )}
          </div>
        )}
      </div>

      {/* Live Sample Preview so Free Visitors Can Inspect Content Quality */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <div className="text-xs font-semibold text-teal-700">
              Interactive Preview · Explore What&apos;s Inside
            </div>
            <h2 className="text-base font-bold text-[#0F2447]">
              Sample Content from This Paid Practice Module
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Unlock full practice with GO, PLUS, or PRO
          </span>
        </div>
        {preview}
      </div>
    </div>
  );
}
