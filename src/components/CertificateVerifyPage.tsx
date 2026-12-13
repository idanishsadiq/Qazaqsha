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
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E4D8C] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Qazaqsha</span>
          </button>
          <span className="inline-flex items-center gap-2 text-sm font-extrabold text-[#0F2447] font-display">
            <QazaqshaLogo size="sm" variant="dark" />
            <span>Qazaqsha</span>
          </span>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="bg-[#0F2447] text-white p-6 sm:p-8 space-y-2.5">
            <div className="flex items-center gap-3">
              <QazaqshaLogo size="md" variant="light" />
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-300">
                <ShieldCheck className="w-4 h-4" />
                <span>Official Credential Verification</span>
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold font-display">
              Verify a Qazaqsha Certificate
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Employers, universities, and institutions can verify the authenticity, level achieved, and official examination score of any Qazaqsha credential using its Certificate ID or QR code.
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={queryId}
                  onChange={(e) => setQueryId(e.target.value.toUpperCase())}
                  placeholder="Enter Certificate ID (e.g. QZ-A1-ABC123)"
                  maxLength={40}
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm font-mono-data uppercase focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !queryId.trim()}
                className="px-5 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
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
                    : 'bg-emerald-50/45 border-emerald-300'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
                  <div className="flex items-center gap-2.5">
                    {record.revoked ? (
                      <XCircle className="w-6 h-6 text-rose-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                    )}
                    <div>
                      <div
                        className={`text-sm font-extrabold ${
                          record.revoked ? 'text-rose-900' : 'text-emerald-900'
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

                  <span className="text-xs font-bold text-[#0F2447] bg-white border border-slate-200 px-3 py-1 rounded-md tabular-nums">
                    Level {record.level} · Score {record.examScore}%
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div className="rounded-lg bg-white border border-slate-200 p-4 space-y-1">
                    <div className="text-slate-500 font-semibold">Recipient Name</div>
                    <div className="text-base font-bold text-[#0F2447] font-serif">
                      {record.learnerName}
                    </div>
                  </div>

                  <div className="rounded-lg bg-white border border-slate-200 p-4 space-y-1">
                    <div className="text-slate-500 font-semibold flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-[#C89B3C]" />
                      <span>Assessment Outcome</span>
                    </div>
                    <div className="text-base font-bold text-teal-700 tabular-nums">
                      {record.examScore}% (Passed &gt;70% requirement)
                    </div>
                  </div>

                  <div className="rounded-lg bg-white border border-slate-200 p-4 space-y-1">
                    <div className="text-slate-500 font-semibold flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-[#1E4D8C]" />
                      <span>Curriculum &amp; Vocabulary</span>
                    </div>
                    <div className="font-bold text-[#0F2447] tabular-nums">
                      Level {record.level} Complete · {record.wordsMastered} words mastered
                    </div>
                  </div>

                  <div className="rounded-lg bg-white border border-slate-200 p-4 space-y-1">
                    <div className="text-slate-500 font-semibold flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>Date Issued</span>
                    </div>
                    <div className="font-bold text-[#0F2447]">{record.issuedDateLabel}</div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Certificates awarded by Qazaqsha represent Qazaqsha’s own curriculum-assessed Kazakh proficiency outcomes, earned by completing all level modules and scoring strictly above 70% on the level certification examination.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
