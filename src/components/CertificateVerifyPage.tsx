import { useEffect, useState, type FormEvent } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  Search,
  ArrowLeft,
  ShieldCheck,
  Calendar,
  BookOpen,
} from 'lucide-react';
import type { CertificateRecord } from '../types';
import { fetchCertificateById } from '../utils/firestoreSync';
import { QazaqshaLogo } from './QazaqshaLogo';
import { QAZAQSHA_SEAL_PATH } from './LevelCertificate';

export function CertificateVerifyPage({
  initialCertId,
  onBack,
}: {
  initialCertId?: string;
  onBack: () => void;
}) {
  const [queryId, setQueryId] = useState((initialCertId || '').trim().toUpperCase());
  const [loading, setLoading] = useState(Boolean(initialCertId));
  const [searchedId, setSearchedId] = useState((initialCertId || '').trim().toUpperCase());
  const [record, setRecord] = useState<CertificateRecord | null>(null);
  const [error, setError] = useState('');

  const runLookup = async (idToCheck: string) => {
    const clean = idToCheck.trim().toUpperCase();
    setSearchedId(clean);
    if (!clean) {
      setRecord(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const found = await fetchCertificateById(clean);
      setRecord(found);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to verify certificate ID right now.'
      );
      setRecord(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCertId) {
      void runLookup(initialCertId);
    }
  }, [initialCertId]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runLookup(queryId);
  };

  return (
    <div className="min-h-dvh bg-[#F8FAFC] py-6 sm:py-10 px-3.5 sm:px-6 pb-[calc(2rem+env(safe-area-inset-bottom))]">
      <div className="max-w-2xl mx-auto space-y-5 sm:space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#173F35] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Qazaqsha</span>
          </button>
          <span className="inline-flex items-center gap-2 text-sm font-extrabold text-[#173F35] font-display">
            <QazaqshaLogo size="sm" variant="dark" />
            <span>Qazaqsha</span>
          </span>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="bg-[#173F35] text-white p-6 sm:p-8 border-b-2 border-[#C4A063] space-y-2.5">
            <div className="flex items-center gap-3">
              <QazaqshaLogo size="md" variant="light" />
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E7D8BE]">
                <ShieldCheck className="w-4 h-4 text-[#C4A063]" />
                <span>Official Registry · Say It the Kazakh Way. · A Living Language. A Clear Path.</span>
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold font-display">
              Verify a Qazaqsha Certificate
            </h1>
            <p className="text-xs sm:text-sm text-[#DCE7E0] leading-relaxed">
              Employers, universities, and institutions can verify the authenticity, CEFR level achieved, and official examination score of any Qazaqsha credential using its Certificate ID or QR code.
            </p>
          </div>

          <div className="p-4 sm:p-8 space-y-5 sm:space-y-6">
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type="text"
                  value={queryId}
                  onChange={(e) => setQueryId(e.target.value.toUpperCase())}
                  placeholder="Enter Certificate ID (e.g. QZ-A1-ABC123)"
                  maxLength={40}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm font-mono-data uppercase focus:outline-none focus:ring-2 focus:ring-[#173F35]"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !queryId.trim()}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {loading ? 'Verifying...' : 'Verify Credential'}
              </button>
            </form>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-900">
                {error}
              </div>
            )}

            {!loading && searchedId && !record && !error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-5 flex items-start gap-3">
                <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-rose-950 text-sm">
                    Certificate Record Not Found
                  </div>
                  <p className="text-rose-900">
                    No issued certificate matches ID{' '}
                    <strong className="font-mono-data">{searchedId}</strong>. Sample demo previews
                    (<span className="font-mono-data">DEMO00</span>) are not verified credentials.
                  </p>
                </div>
              </div>
            )}

            {!loading && record && (
              <div
                className={`rounded-xl border p-6 space-y-5 ${
                  record.revoked
                    ? 'bg-rose-50/60 border-rose-300'
                    : 'bg-[#FBF8F1] border-[#C4A063]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DFD5BE]">
                  <div className="flex items-center gap-2.5">
                    {record.revoked ? (
                      <XCircle className="w-6 h-6 text-rose-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-6 h-6 text-[#173F35] shrink-0" />
                    )}
                    <div>
                      <div
                        className={`text-sm font-extrabold ${
                          record.revoked ? 'text-rose-900' : 'text-[#173F35]'
                        }`}
                      >
                        {record.revoked
                          ? 'Credential Revoked'
                          : 'Verified Authentic Qazaqsha Certificate'}
                      </div>
                      <div className="text-xs font-mono-data text-slate-600">
                        ID: {record.certId}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs font-bold text-[#173F35] tabular-nums">
                    Level {record.level} · Score {record.examScore}%
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div className="rounded-lg bg-white border border-[#DFD5BE] p-4 space-y-1">
                    <div className="text-slate-500 font-semibold">Recipient Name</div>
                    <div className="text-lg font-bold text-[#0E241E] font-certificate-serif">
                      {record.learnerName}
                    </div>
                  </div>

                  <div className="rounded-lg bg-white border border-[#DFD5BE] p-4 space-y-1">
                    <div className="text-slate-500 font-semibold flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-[#9B7845]" />
                      <span>Assessment Outcome</span>
                    </div>
                    <div className="text-base font-bold text-[#173F35] tabular-nums">
                      {record.examScore}% (Passed &gt;70% requirement)
                    </div>
                  </div>

                  <div className="rounded-lg bg-white border border-[#DFD5BE] p-4 space-y-1">
                    <div className="text-slate-500 font-semibold flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-[#173F35]" />
                      <span>Curriculum &amp; Mastery</span>
                    </div>
                    <div className="font-bold text-[#0E241E] tabular-nums">
                      Level {record.level} Complete
                      {record.wordsMastered > 0
                        ? ` · ${record.wordsMastered} words mastered`
                        : ' · 10 Modules Verified'}
                    </div>
                  </div>

                  <div className="rounded-lg bg-white border border-[#DFD5BE] p-4 space-y-1">
                    <div className="text-slate-500 font-semibold flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#8A6734]" />
                      <span>Date Issued</span>
                    </div>
                    <div className="font-bold text-[#0E241E]">{record.issuedDateLabel}</div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                  <p className="text-[11px] text-slate-600 leading-relaxed flex-1">
                    Certificates awarded by Qazaqsha represent Qazaqsha’s own curriculum-assessed Kazakh proficiency outcomes, earned by completing all level modules and scoring strictly above 70% on the level certification examination.
                  </p>
                  {!record.revoked && (
                    <img
                      src={QAZAQSHA_SEAL_PATH}
                      alt="Official Qazaqsha verification seal"
                      draggable={false}
                      className="w-20 h-20 sm:w-24 sm:h-24 object-contain mix-blend-multiply opacity-95 shrink-0 self-center sm:self-auto pointer-events-none select-none"
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
