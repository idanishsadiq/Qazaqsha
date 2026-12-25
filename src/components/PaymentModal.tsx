import { useEffect, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import {
  X,
  CheckCircle2,
  Copy,
  CreditCard,
  Mail,
  ExternalLink,
  AlertCircle,
  Clock,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Check,
  QrCode,
  Sparkles,
  Tag,
} from 'lucide-react';
import type {
  LevelCode,
  MembershipTier,
  PaymentItemType,
  PaymentRequest,
  PaymentSettings,
} from '../types';
import {
  ACTIVE_REFERRAL_CODE,
  isValidReferralCode,
  normalizeReferralCode,
  QAZAQSHA_CONTACT,
} from '../utils/storage';
import {
  DEFAULT_PAYMENT_SETTINGS,
  getPriceForItem,
  redeemReferralCode,
  submitPaymentRequest,
} from '../utils/firestoreSync';
import { InstagramGlyph } from './ContactHub';

function isSafeHttpsUrl(val: string): boolean {
  try {
    const u = new URL(val.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

const LEVELS: LevelCode[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

export function PaymentModal({
  open,
  onClose,
  uid,
  email,
  phoneNumber,
  learnerName,
  itemType,
  level,
  paymentSettings,
  existingRequests,
  onSubmitted,
  initialReferralCode,
  currentTier = 'free',
  currentUnlockedLevels = [],
  currentUnlockedCertificates = [],
  onReferralRedeemed,
}: {
  open: boolean;
  onClose: () => void;
  uid: string;
  email: string;
  phoneNumber?: string;
  learnerName: string;
  itemType: PaymentItemType;
  level: LevelCode;
  paymentSettings: PaymentSettings;
  existingRequests: PaymentRequest[];
  onSubmitted: (req: PaymentRequest) => void;
  initialReferralCode?: string;
  currentTier?: MembershipTier;
  currentUnlockedLevels?: LevelCode[];
  currentUnlockedCertificates?: LevelCode[];
  onReferralRedeemed?: (res: {
    code: string;
    membershipTier: MembershipTier;
    unlockedLevels: LevelCode[];
    unlockedCertificates: LevelCode[];
  }) => void;
}) {
  const settings = paymentSettings || DEFAULT_PAYMENT_SETTINGS;
  const [selectedType, setSelectedType] = useState<PaymentItemType>(itemType);
  const [selectedLevel, setSelectedLevel] = useState<LevelCode>(level);
  const [checkoutStep, setCheckoutStep] = useState<'pay' | 'confirm' | 'receipt'>('pay');

  const amountKzt = getPriceForItem(selectedType);
  const formattedPrice = amountKzt.toLocaleString('en-US') + ' ₸';

  const typeCode =
    selectedType === 'pro'
      ? 'PRO'
      : selectedType === 'plus'
      ? 'PLUS'
      : selectedType === 'certificate'
      ? 'CERT'
      : 'GO';
  const orderReference = `QZ-${typeCode}-${selectedLevel}-${(uid || 'GUEST').slice(0, 4).toUpperCase()}`;

  const [paymentMethod, setPaymentMethod] = useState(`Kaspi Gold (${QAZAQSHA_CONTACT.kaspiNumber})`);
  const [payerName, setPayerName] = useState(learnerName || 'Learner');
  const [referenceCode, setReferenceCode] = useState(orderReference);
  const [note, setNote] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submittedReq, setSubmittedReq] = useState<PaymentRequest | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [referralInput, setReferralInput] = useState(initialReferralCode || '');
  const [referralError, setReferralError] = useState('');
  const [redeemedResult, setRedeemedResult] = useState<{
    code: string;
    membershipTier: MembershipTier;
    unlockedLevels: LevelCode[];
    unlockedCertificates: LevelCode[];
  } | null>(null);

  const referralApplied = isValidReferralCode(referralInput);
  const kaspiTarget = settings.kaspiPhoneOrLink.trim() || QAZAQSHA_CONTACT.kaspiNumber;

  useEffect(() => {
    if (open) {
      setSelectedType(itemType);
      setSelectedLevel(level);
      setPayerName(learnerName || 'Learner');
      setNote('');
      setError('');
      setSubmittedReq(null);
      setRedeemedResult(null);
      setReferralInput(initialReferralCode || '');
      setReferralError('');
      setCheckoutStep('pay');
      setPaymentMethod(`Kaspi Gold (${kaspiTarget})`);
    }
  }, [open, itemType, level, learnerName, kaspiTarget, initialReferralCode]);

  useEffect(() => {
    setReferenceCode(orderReference);
  }, [orderReference]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const qrPayload = isSafeHttpsUrl(kaspiTarget)
      ? kaspiTarget
      : `tel:${kaspiTarget.replace(/\s+/g, '')}`;
    QRCode.toDataURL(qrPayload, {
      width: 180,
      margin: 1,
      color: { dark: '#0F2447', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [open, kaspiTarget]);

  if (!open) return null;

  const itemTitle =
    selectedType === 'pro'
      ? 'PRO · Complete Ecosystem + AI Tutor'
      : selectedType === 'plus'
      ? 'PLUS · Full Curriculum (A1–C1)'
      : selectedType === 'certificate'
      ? `Level ${selectedLevel} Verified Certificate`
      : `GO · Level ${selectedLevel} Full Access`;

  const includedBenefits =
    selectedType === 'pro'
      ? [
          'All 5 levels (A1–C1 · 50 full modules)',
          'Full Practice Suite + AI Kazakh Tutor & Voice Lab',
          'All 5 QR-verified certificates included',
          'Unlimited exercises, videos & final exams',
        ]
      : selectedType === 'plus'
      ? [
          'All 5 levels (A1–C1 · 50 full modules)',
          'Full Practice Suite + AI Kazakh Tutor included',
          'All 5 QR-verified certificates included',
          'Complete Digital Achievement Record',
        ]
      : selectedType === 'certificate'
      ? [
          `Official Level ${selectedLevel} Qazaqsha Certificate`,
          'Displays your name, level & exam score',
          'Public online QR verification record',
          'High-resolution printable PNG export',
        ]
      : [
          `All 10 modules in Level ${selectedLevel}`,
          'Full Practice Suite (Vocab, Grammar, Quizzes, Dialogues & SRS)',
          'AI Kazakh Tutor & Conversation Lab included',
          `Access to Level ${selectedLevel} Final Exam`,
        ];

  const matchingPending = existingRequests.find(
    (r) =>
      r.itemType === selectedType &&
      (selectedType === 'plus' || selectedType === 'pro' || r.level === selectedLevel) &&
      r.status === 'pending'
  );

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleRedeemReferral = async () => {
    setError('');
    setReferralError('');
    const clean = normalizeReferralCode(referralInput);
    if (!clean) {
      setReferralError('Enter your referral code to unlock free access.');
      return;
    }
    if (!isValidReferralCode(clean)) {
      setReferralError('That referral code is not recognized. Check spelling and try again.');
      return;
    }
    if (!uid || !email) {
      setReferralError('Please sign in with a verified Gmail account to activate your free plan.');
      return;
    }
    setBusy(true);
    try {
      const res = await redeemReferralCode({
        uid,
        email,
        learnerName: learnerName || 'Learner',
        code: clean,
        itemType: selectedType,
        level: selectedLevel,
        currentTier,
        currentUnlockedLevels,
        currentUnlockedCertificates,
      });
      setRedeemedResult(res);
      onReferralRedeemed?.(res);
      setCheckoutStep('receipt');
    } catch (err) {
      setReferralError(
        err instanceof Error
          ? err.message
          : 'Unable to activate referral access right now. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!payerName.trim() || !referenceCode.trim()) {
      setError('Enter the sender name shown on your Kaspi receipt and your order reference.');
      return;
    }

    setBusy(true);
    try {
      const created = await submitPaymentRequest({
        uid,
        email,
        phoneNumber,
        learnerName,
        itemType: selectedType,
        level: selectedLevel,
        paymentMethod,
        payerName: payerName.trim(),
        referenceCode: referenceCode.trim(),
        note: note.trim(),
      });
      onSubmitted(created);
      setSubmittedReq(created);
      setCheckoutStep('receipt');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to record enrollment confirmation right now. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const supportEmail = settings.supportEmail || QAZAQSHA_CONTACT.email;
  const igHandle = settings.instagramHandle || QAZAQSHA_CONTACT.instagram;
  const igUsername = igHandle.replace(/^@/, '');
  const receiptMailHref = `mailto:${supportEmail}?subject=${encodeURIComponent(
    `Qazaqsha Enrollment · ${referenceCode}`
  )}&body=${encodeURIComponent(
    `Hello Qazaqsha,\n\nEnrollment item: ${itemTitle}\nAmount: ${formattedPrice}\nKaspi Destination: ${kaspiTarget}\nOrder Reference: ${referenceCode}\nAccount Email: ${email}\n`
  )}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl grid lg:grid-cols-12">
        {/* Left Column: Dark Executive Order Ledger */}
        <div className="lg:col-span-5 bg-[#0F2447] text-white p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-teal-300 tracking-wide">
                  QAZAQSHA DIRECT ENROLLMENT
                </div>
                <h2 className="text-xl font-bold font-display mt-0.5">{itemTitle}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close checkout"
                className="lg:hidden p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Plan Switcher inside Summary */}
            {selectedType !== 'certificate' && checkoutStep !== 'receipt' && (
              <div className="space-y-2.5">
                <div className="text-[11px] font-semibold text-slate-300">Choose Membership Tier</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'level', title: 'GO', sub: '30k ₸/lvl' },
                      { id: 'plus', title: 'PLUS', sub: '150k ₸' },
                      { id: 'pro', title: 'PRO', sub: '200k ₸' },
                    ] as const
                  ).map((opt) => {
                    const active = selectedType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedType(opt.id)}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-teal-500 text-[#0F2447] border-teal-400'
                            : 'bg-white/10 text-white border-white/15 hover:bg-white/15'
                        }`}
                      >
                        <div className="text-xs font-extrabold">{opt.title}</div>
                        <div
                          className={`text-[11px] font-mono-data ${
                            active ? 'text-[#0F2447] font-semibold' : 'text-teal-200'
                          }`}
                        >
                          {opt.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedType === 'level' && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-300">Select Level</div>
                    <div className="grid grid-cols-5 gap-1">
                      {LEVELS.map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setSelectedLevel(lvl)}
                          className={`py-1.5 rounded-md text-xs font-bold cursor-pointer border transition-colors ${
                            selectedLevel === lvl
                              ? 'bg-amber-400 text-[#0F2447] border-amber-300'
                              : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Benefits Checklist */}
            <div className="pt-4 border-t border-white/15 space-y-2.5">
              <div className="text-[11px] font-semibold text-teal-300">Included in Your Plan</div>
              <ul className="space-y-2 text-xs text-slate-200">
                {includedBenefits.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Total Ledger */}
            <div className="pt-4 border-t border-white/15 space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span>Enrollment Account</span>
                <span className="font-mono-data truncate max-w-[180px]">{email}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Certificates</span>
                <span>
                  {selectedType === 'plus' || selectedType === 'pro'
                    ? 'Included (0 ₸)'
                    : selectedType === 'certificate'
                    ? `Level ${selectedLevel} Credential`
                    : '5,000 ₸ optional after exam'}
                </span>
              </div>
              <div className="pt-2.5 border-t border-white/15 flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-slate-200">Total Due</span>
                {referralApplied ? (
                  <div className="text-right">
                    <div className="text-xs line-through text-slate-400 font-mono-data tabular-nums">
                      {formattedPrice}
                    </div>
                    <div className="text-2xl sm:text-3xl font-extrabold font-mono-data text-emerald-300 tabular-nums">
                      0 ₸
                    </div>
                    <div className="text-[10px] font-bold text-emerald-200 tracking-wide">
                      FREE · {ACTIVE_REFERRAL_CODE}
                    </div>
                  </div>
                ) : (
                  <span className="text-2xl sm:text-3xl font-extrabold font-mono-data text-teal-300 tabular-nums">
                    {formattedPrice}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
            <a
              href={receiptMailHref}
              className="inline-flex items-center gap-1 hover:text-white font-medium"
            >
              <Mail className="w-3.5 h-3.5 text-teal-300" />
              <span>{supportEmail}</span>
            </a>
            <a
              href={`https://instagram.com/${igUsername}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-white font-medium"
            >
              <InstagramGlyph className="w-3.5 h-3.5 text-teal-300" />
              <span>{igHandle}</span>
            </a>
          </div>
        </div>

        {/* Right Column: Fintech Kaspi Checkout Flow */}
        <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            {/* Top Stepper & Close Button */}
            <div className="flex items-center justify-between gap-3">
              {checkoutStep !== 'receipt' ? (
                referralApplied ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <Tag className="w-4 h-4" />
                    <span>Referral Applied · Instant Free Access</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('pay')}
                      className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer transition-colors whitespace-nowrap min-h-[36px] ${
                        checkoutStep === 'pay' ? 'bg-[#0F2447] text-white' : 'text-slate-600'
                      }`}
                    >
                      1. Transfer via Kaspi
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('confirm')}
                      className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer transition-colors whitespace-nowrap min-h-[36px] ${
                        checkoutStep === 'confirm' ? 'bg-[#0F2447] text-white' : 'text-slate-600'
                      }`}
                    >
                      2. Confirm Receipt
                    </button>
                  </div>
                )
              ) : (
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                  <Sparkles className="w-4 h-4" />
                  <span>{redeemedResult ? 'Free Access Activated' : 'Enrollment Submitted'}</span>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close checkout"
                className="hidden lg:inline-flex p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {checkoutStep !== 'receipt' && (
              <div className="rounded-xl bg-[#F5F5F0] border border-[#173F35]/15 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="modal-referral-code"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2447]"
                  >
                    <Tag className="w-3.5 h-3.5 text-[#173F35]" />
                    <span>Have a Referral Code?</span>
                  </label>
                  {referralApplied && (
                    <span className="text-[11px] font-bold text-emerald-700">
                      {ACTIVE_REFERRAL_CODE} applied · 100% Free
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    id="modal-referral-code"
                    type="text"
                    value={referralInput}
                    onChange={(e) => {
                      setReferralInput(e.target.value);
                      if (referralError) setReferralError('');
                    }}
                    placeholder="Enter referral code (optional)"
                    maxLength={40}
                    className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-data font-semibold text-[#0F2447] placeholder:font-sans placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-teal-600 min-h-[40px]"
                  />
                  {referralInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setReferralInput('');
                        setReferralError('');
                      }}
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer min-h-[40px]"
                    >
                      Clear
                    </button>
                  )}
                </div>
                {referralError && (
                  <p className="text-xs font-semibold text-rose-700">{referralError}</p>
                )}
              </div>
            )}

            {matchingPending && checkoutStep !== 'receipt' && !referralApplied && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
                <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold">Previous transfer queued: </strong>
                  <span className="font-mono-data">{matchingPending.referenceCode}</span> (
                  {formattedPrice}). Activation completes as soon as the transfer is matched.
                </div>
              </div>
            )}

            {checkoutStep !== 'receipt' && referralApplied && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-emerald-950">
                      Unlock {itemTitle} for Free
                    </h3>
                    <p className="text-xs text-emerald-900 leading-relaxed">
                      Referral code <strong className="font-mono-data">{ACTIVE_REFERRAL_CODE}</strong>{' '}
                      waives 100% of the cost (<span className="line-through">{formattedPrice}</span>{' '}
                      &rarr; <strong>0 ₸</strong>). Switch your plan or level on the left before
                      activating if you prefer another plan.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-emerald-200 p-3.5 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-slate-500">Selected Plan</div>
                    <div className="font-bold text-[#0F2447]">{itemTitle}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Total Due</div>
                    <div className="font-extrabold font-mono-data text-emerald-700">0 ₸ (FREE)</div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRedeemReferral()}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold cursor-pointer transition-colors disabled:opacity-50 min-h-[46px]"
                >
                  <Sparkles className="w-4 h-4 text-[#E7D8BE]" />
                  <span>{busy ? 'Activating Free Access...' : 'Activate Free Access Now'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {checkoutStep === 'pay' && !referralApplied && (
              <div className="space-y-4">
                {/* Kaspi Gold Executive Card */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-[#F14635] text-white font-extrabold text-xs flex items-center justify-center">
                        K
                      </span>
                      <div>
                        <div className="text-xs font-bold text-[#0F2447]">
                          {settings.bankName || 'Kaspi Gold'} Direct Transfer
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Recipient: <strong className="text-[#0F2447]">{settings.recipientName}</strong>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold font-mono-data text-[#0F2447] tabular-nums">
                      {formattedPrice}
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-12 gap-3 items-center">
                    <div className="sm:col-span-8 space-y-2.5">
                      <div className="rounded-xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-medium text-slate-500">
                            Kaspi Phone / Pay Link
                          </div>
                          {isSafeHttpsUrl(kaspiTarget) ? (
                            <a
                              href={kaspiTarget}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-bold text-[#1E4D8C] hover:underline inline-flex items-center gap-1 mt-0.5"
                            >
                              <span>Open Kaspi Pay</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <div className="text-base font-extrabold font-mono-data text-[#0F2447] mt-0.5 break-all">
                              {kaspiTarget}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopy('kaspi', kaspiTarget)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold shrink-0 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedKey === 'kaspi' ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>

                      <div className="rounded-xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-medium text-slate-500">
                            Order Reference (Include in Kaspi Note)
                          </div>
                          <div className="text-sm font-bold font-mono-data text-[#0F2447] mt-0.5 break-all">
                            {referenceCode}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopy('ref', referenceCode)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[#0F2447] text-xs font-semibold shrink-0 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedKey === 'ref' ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="sm:col-span-4 rounded-xl bg-white border border-slate-200 p-3 flex flex-col items-center justify-center text-center gap-1.5">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt="Scan for Kaspi transfer details"
                          className="w-24 h-24 object-contain"
                        />
                      ) : (
                        <QrCode className="w-16 h-16 text-slate-300" />
                      )}
                      <span className="text-[10px] font-semibold text-slate-500">
                        Scan on phone
                      </span>
                    </div>
                  </div>

                  {settings.bankCardOrIban.trim() && (
                    <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="text-slate-500">Card / IBAN: </span>
                        <strong className="font-mono-data text-[#0F2447]">
                          {settings.bankCardOrIban}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopy('bank', settings.bankCardOrIban.trim())}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedKey === 'bank' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* 3-Step Visual Micro-Guide */}
                <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-600">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                    <span className="font-mono-data font-bold text-[#0F2447]">01.</span> Open Kaspi app &amp; send <strong className="text-[#0F2447]">{formattedPrice}</strong>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                    <span className="font-mono-data font-bold text-[#0F2447]">02.</span> Paste <strong className="font-mono-data text-[#0F2447]">{referenceCode}</strong> in note
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                    <span className="font-mono-data font-bold text-[#0F2447]">03.</span> Confirm below to activate access
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setCheckoutStep('confirm')}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-sm font-bold cursor-pointer transition-colors"
                >
                  <span>I&apos;ve Sent {formattedPrice} — Confirm Transfer</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {checkoutStep === 'confirm' && !referralApplied && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#0F2447]">
                    Confirm Your Transfer Details
                  </h3>
                  <p className="text-xs text-slate-500">
                    Provide the sender name from your Kaspi receipt so the Qazaqsha Team can verify and unlock your plan immediately.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Payment Channel
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value={`Kaspi Gold (${kaspiTarget})`}>
                        Kaspi Gold ({kaspiTarget})
                      </option>
                      <option value="Kaspi Pay / QR">Kaspi Pay / QR</option>
                      <option value="Bank Card / IBAN">Bank Card / IBAN</option>
                      <option value="Verified via Email / Instagram">
                        Verified via Email / Instagram
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Sender Name on Kaspi Receipt
                    </label>
                    <input
                      type="text"
                      value={payerName}
                      onChange={(e) => setPayerName(e.target.value)}
                      maxLength={80}
                      required
                      placeholder="Full name on Kaspi receipt"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Order Reference / Kaspi Receipt ID
                    </label>
                    <input
                      type="text"
                      value={referenceCode}
                      onChange={(e) => setReferenceCode(e.target.value)}
                      maxLength={80}
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-xs font-mono-data focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Note / Transfer Time (Optional)
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      maxLength={300}
                      placeholder="e.g., sent at 14:20"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                {error && (
                  <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-900 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutStep('pay')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Kaspi Details</span>
                  </button>

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{busy ? 'Submitting...' : `Submit ${formattedPrice} Confirmation`}</span>
                  </button>
                </div>
              </form>
            )}

            {checkoutStep === 'receipt' && redeemedResult && (
              <div className="rounded-2xl bg-emerald-50/75 border border-emerald-200 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-emerald-950">
                      Free Access Activated!
                    </h3>
                    <p className="text-xs text-emerald-900 leading-relaxed">
                      <strong>{itemTitle}</strong> is now unlocked on your account via referral code{' '}
                      <strong className="font-mono-data">{redeemedResult.code}</strong>. Your
                      updated access is saved across all your devices.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-emerald-200 p-3.5 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-slate-500">Active Tier</div>
                    <div className="font-bold text-[#0F2447] uppercase font-mono-data">
                      {redeemedResult.membershipTier}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Referral Code</div>
                    <div className="font-bold text-emerald-700 font-mono-data">
                      {redeemedResult.code}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Unlocked Levels</div>
                    <div className="font-semibold text-[#0F2447]">
                      {redeemedResult.unlockedLevels.join(', ') || selectedLevel}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Amount Charged</div>
                    <div className="font-bold text-emerald-700 font-mono-data">0 ₸</div>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-bold cursor-pointer min-h-[42px]"
                  >
                    Start Learning
                  </button>
                </div>
              </div>
            )}

            {checkoutStep === 'receipt' && !redeemedResult && submittedReq && (
              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-emerald-950">
                      Enrollment Confirmation Recorded
                    </h3>
                    <p className="text-xs text-emerald-900 leading-relaxed">
                      Your transfer confirmation for <strong>{itemTitle}</strong> ({formattedPrice}) is queued for verification. Once matched, your plan unlocks automatically across all devices.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-emerald-200 p-3.5 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-slate-500">Order Reference</div>
                    <div className="font-bold font-mono-data text-[#0F2447]">
                      {submittedReq.referenceCode}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Amount</div>
                    <div className="font-bold font-mono-data text-[#0F2447] tabular-nums">
                      {submittedReq.amountKzt.toLocaleString('en-US')} ₸
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Sender</div>
                    <div className="font-semibold text-[#0F2447]">{submittedReq.payerName}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Status</div>
                    <div className="font-bold text-amber-700 uppercase font-mono-data">
                      {submittedReq.status}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={receiptMailHref}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0F2447]"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#1E4D8C]" />
                      <span>Email Receipt</span>
                    </a>
                    <a
                      href={`https://instagram.com/${igUsername}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0F2447]"
                    >
                      <InstagramGlyph className="w-3.5 h-3.5 text-teal-700" />
                      <span>DM {igHandle}</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-bold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <CreditCard className="w-3.5 h-3.5 text-teal-700" />
              <span>
                {referralApplied || redeemedResult
                  ? `Referral access active · ${ACTIVE_REFERRAL_CODE}`
                  : 'Direct Kaspi settlement · Zero intermediary fees'}
              </span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="font-semibold text-slate-600 hover:text-[#0F2447] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
