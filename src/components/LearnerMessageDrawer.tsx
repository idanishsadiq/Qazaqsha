import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  MailCheck,
  MessageSquare,
  Send,
  ShieldCheck,
  X,
  LogIn,
  AlertCircle,
} from 'lucide-react';
import type { SupportMessage, SupportThread } from '../types';
import {
  markSupportThreadRead,
  sendSupportMessage,
  subscribeSupportMessages,
} from '../utils/firestoreSync';
import { QAZAQSHA_CONTACT } from '../utils/storage';
import { QazaqshaLogo } from './QazaqshaLogo';

function formatShortTime(ms: number): string {
  if (!ms) return '';
  return new Date(ms).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function LearnerMessageDrawer({
  isAdmin,
  isVerifiedUser,
  unverifiedPendingEmail,
  uid,
  email,
  learnerName,
  phoneNumber,
  thread,
  onOpenAuth,
  onOpenAdminInbox,
}: {
  isAdmin: boolean;
  isVerifiedUser: boolean;
  unverifiedPendingEmail?: string;
  uid?: string;
  email: string;
  learnerName: string;
  phoneNumber?: string;
  thread: SupportThread | null;
  onOpenAuth: (reason?: string) => void;
  onOpenAdminInbox?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || !isVerifiedUser || !uid || isAdmin) {
      setMessages([]);
      return;
    }
    setLoading(true);
    setError('');
    const unsub = subscribeSupportMessages(
      uid,
      (items) => {
        setMessages(items);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        setError(err instanceof Error ? err.message : 'Unable to load chat messages.');
      }
    );
    return () => unsub();
  }, [open, isVerifiedUser, uid, isAdmin]);

  useEffect(() => {
    if (!open || !isVerifiedUser || !uid || isAdmin || !thread?.unreadByUser) return;
    void markSupportThreadRead(uid, 'learner');
  }, [open, isVerifiedUser, uid, isAdmin, thread?.unreadByUser]);

  useEffect(() => {
    if (open && messages.length > 0) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!uid || !email || !draft.trim() || sending) return;
    const textToSend = draft.trim();
    setSending(true);
    setError('');
    try {
      await sendSupportMessage({
        targetUid: uid,
        targetEmail: email,
        targetName: learnerName || 'Learner',
        targetPhone: phoneNumber,
        senderUid: uid,
        senderName: learnerName || 'Learner',
        senderRole: 'learner',
        text: textToSend,
      });
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (isAdmin) {
    return (
      <button
        type="button"
        onClick={onOpenAdminInbox}
        className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-3.5 md:bottom-5 md:right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-bold shadow-lg border border-white/15 cursor-pointer transition-colors"
      >
        <ShieldCheck className="w-4 h-4 text-teal-300" />
        <span>Admin Message Box</span>
      </button>
    );
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-3.5 md:bottom-5 md:right-5 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 md:px-4 md:py-3 rounded-xl bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-bold shadow-lg border border-white/15 cursor-pointer transition-colors"
        >
          <MessageSquare className="w-4 h-4 text-teal-300" />
          <span className="hidden sm:inline">Messages &amp; Help</span>
          <span className="sm:hidden">Help</span>
          {thread?.unreadByUser && (
            <span className="px-1.5 py-0.5 rounded bg-teal-400 text-[#0F2447] text-[10px] font-extrabold uppercase">
              New
            </span>
          )}
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Qazaqsha Support & Updates Chat"
          className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-3 md:bottom-4 md:right-4 z-50 w-[min(410px,calc(100vw-1.5rem))] rounded-2xl bg-white border border-slate-200 shadow-2xl flex flex-col max-h-[min(580px,calc(100dvh-7.5rem))] md:max-h-[min(580px,calc(100dvh-2.5rem))] overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#0F2447] text-white flex items-center justify-between gap-3">
            <div className="min-w-0 flex items-center gap-2.5">
              <QazaqshaLogo size="sm" variant="light" />
              <div className="min-w-0">
                <div className="text-sm font-bold flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-teal-300 shrink-0" />
                  <span className="truncate">Qazaqsha Chat &amp; Updates</span>
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  Ask questions or receive updates from Qazaqsha Admin
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close message box"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!isVerifiedUser ? (
            <div className="p-5 space-y-4 text-xs text-slate-600">
              {unverifiedPendingEmail ? (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2 text-amber-950">
                  <div className="flex items-center gap-2 font-bold">
                    <MailCheck className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>Signup Update Recorded</span>
                  </div>
                  <p className="leading-relaxed">
                    Your signup for <strong className="font-mono-data">{unverifiedPendingEmail}</strong> is already logged in the Qazaqsha Admin Message Box. Please click the verification link sent to your Gmail inbox to unlock live two-way chat and submit inquiries here.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenAuth('Confirm your Gmail verification link to chat live with Qazaqsha support.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2447] text-white font-semibold hover:bg-[#1E4D8C] cursor-pointer"
                  >
                    <MailCheck className="w-3.5 h-3.5" />
                    <span>Check Verification Status</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                  <h3 className="text-sm font-bold text-[#0F2447]">
                    Ask Any Question About Qazaqsha
                  </h3>
                  <p className="leading-relaxed">
                    Sign in or create a free Gmail account to start your personal chat thread with the Qazaqsha administrator, ask curriculum questions, or check Kaspi transfer approvals.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenAuth('Sign in or create a free Gmail account to chat with Qazaqsha Admin and receive updates.');
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white font-semibold cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Sign In / Create Free Account</span>
                  </button>
                </div>
              )}

              <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>Direct email: {QAZAQSHA_CONTACT.email}</span>
                <span>Instagram: {QAZAQSHA_CONTACT.instagram}</span>
              </div>
            </div>
          ) : (
            <>
              {/* Messages List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC] min-h-[260px]">
                {loading && messages.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    Loading your messages...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="rounded-xl bg-white border border-slate-200 p-4 text-xs text-slate-600 space-y-2">
                    <div className="font-bold text-[#0F2447]">
                      Сәлем, {learnerName}! Have a question?
                    </div>
                    <p className="leading-relaxed">
                      Send any inquiry below—about course levels, Kaspi transfers, certificates, or study advice. All admin replies and platform updates appear right here.
                    </p>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isSelf = m.senderRole === 'learner';
                    const isSystem = m.senderRole === 'system';
                    if (isSystem) {
                      return (
                        <div
                          key={m.id}
                          className="rounded-lg bg-teal-50/70 border border-teal-200 px-3 py-2 text-[11px] text-teal-900 text-center"
                        >
                          <div>{m.text}</div>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            isSelf
                              ? 'bg-[#0F2447] text-white'
                              : 'bg-white border border-slate-200 text-slate-800'
                          }`}
                        >
                          <div
                            className={`text-[10px] font-semibold mb-0.5 ${
                              isSelf ? 'text-teal-300' : 'text-[#1E4D8C]'
                            }`}
                          >
                            {isSelf ? 'You' : 'Qazaqsha Admin'}
                          </div>
                          <div className="whitespace-pre-wrap break-words">{m.text}</div>
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 px-1 tabular-nums">
                          {formatShortTime(m.createdAtMs)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>

              {/* Composer */}
              <div className="p-3.5 border-t border-slate-200 bg-white space-y-2">
                {error && (
                  <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] text-rose-900 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setDraft('Hi! I have a question about which Kazakh level I should start with.')}
                    className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                  >
                    Ask about levels
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft('Hi! I sent a Kaspi transfer and would like to check my enrollment status.')}
                    className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                  >
                    Kaspi payment query
                  </button>
                </div>

                <form onSubmit={handleSend} className="flex gap-2">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={1500}
                    placeholder="Ask a question or write to Admin..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    aria-label="Send message"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-bold disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{sending ? '...' : 'Send'}</span>
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
