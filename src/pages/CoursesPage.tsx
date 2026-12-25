import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Lock,
  CheckCircle2,
  PlayCircle,
  ArrowLeft,
  ArrowRight,
  Video,
  BookOpen,
  Gamepad2,
  MessageSquare,
  Mic,
  Award,
  Clock,
  Sparkles,
  Eye,
  EyeOff,
  CreditCard,
  X,
} from 'lucide-react';
import type {
  CourseModule,
  LevelCode,
  PaymentItemType,
  PaymentRequest,
  PaymentSettings,
  UserState,
} from '../types';
import { COURSE_LEVELS } from '../data/courses';
import { VOCABULARY } from '../data/vocabulary';
import { isAdminEmail } from '../firebase';
import {
  CERT_PASS_MIN_SCORE,
  CERTIFICATE_PRICE_KZT,
  LEVEL_PRICE_KZT,
  QAZAQSHA_CONTACT,
  recordQuestionFeedback,
  recordStudyMinutes,
} from '../utils/storage';
import { issueCertificateRecord, makeCertificateId } from '../utils/firestoreSync';
import { PronunciationCard, AudioControls } from '../components/KazakhUI';
import {
  ModuleHeroIllustration,
  KazakhVideoLesson,
  KazakhFlashDeck,
  KazakhMatchGame,
  KazakhAudioSprint,
} from '../components/KazakhMedia';
import { LevelCertificate } from '../components/LevelCertificate';
import { MembershipPlans } from '../components/MembershipPlans';
import { ContactHub } from '../components/ContactHub';
import { QuizEngine } from '../components/QuizEngine';

type ModuleStage = 'overview' | 'vocab' | 'grammar' | 'dialogues' | 'quiz';

const STAGES: { id: ModuleStage; label: string; icon: typeof Video }[] = [
  { id: 'overview', label: '1. Video & Overview', icon: Video },
  { id: 'vocab', label: '2. Vocabulary Deck', icon: BookOpen },
  { id: 'grammar', label: '3. Grammar & Games', icon: Gamepad2 },
  { id: 'dialogues', label: '4. Dialogues & Audio', icon: MessageSquare },
  { id: 'quiz', label: '5. Speaking & Quiz', icon: Mic },
];

export function CoursesPage({
  userState,
  updateUserState,
  initialLessonId,
  initialLevel,
  userEmail,
  userUid,
  paymentRequests = [],
  paymentSettings,
  onOpenPayment,
  onOpenVerify,
}: {
  userState: UserState;
  updateUserState: (updater: (prev: UserState) => UserState) => void;
  initialLessonId?: string | null;
  initialLevel?: LevelCode | null;
  userEmail?: string;
  userUid?: string;
  paymentRequests?: PaymentRequest[];
  paymentSettings?: PaymentSettings;
  onOpenPayment?: (itemType: PaymentItemType, level: LevelCode, referralCode?: string) => void;
  onOpenVerify?: (certId: string) => void;
}) {
  const [activeLevel, setActiveLevel] = useState<LevelCode>(initialLevel || 'A1');
  const [activeModule, setActiveModule] = useState<CourseModule | null>(null);
  const [previewModule, setPreviewModule] = useState<CourseModule | null>(null);
  const [stage, setStage] = useState<ModuleStage>('overview');
  const [quizPassed, setQuizPassed] = useState(false);
  const [quizMode, setQuizMode] = useState<'full' | 'quick'>('full');
  const [revealedDrills, setRevealedDrills] = useState<Record<number, boolean>>({});
  const [showCertPreview, setShowCertPreview] = useState(false);
  const [takingLevelExam, setTakingLevelExam] = useState(false);
  const [examResultBanner, setExamResultBanner] = useState<{
    scorePct: number;
    passed: boolean;
  } | null>(null);

  const isAdmin = isAdminEmail(userEmail);

  const flatModules = useMemo(() => COURSE_LEVELS.flatMap((l) => l.modules), []);

  const isLevelPaid = (lvlCode: LevelCode): boolean =>
    isAdmin ||
    userState.membershipTier === 'plus' ||
    userState.membershipTier === 'pro' ||
    userState.unlockedLevels.includes(lvlCode);

  const isCertPaid = (lvlCode: LevelCode): boolean =>
    isAdmin ||
    userState.membershipTier === 'plus' ||
    userState.membershipTier === 'pro' ||
    userState.unlockedCertificates.includes(lvlCode);

  const isFreeIntroModule = (lvlCode: LevelCode, modNumber: number): boolean =>
    lvlCode === 'A1' && modNumber === 1;

  useEffect(() => {
    if (initialLessonId) {
      const lvl = COURSE_LEVELS.find((l) => l.modules.some((m) => m.id === initialLessonId));
      const found = flatModules.find((m) => m.id === initialLessonId);
      if (lvl) setActiveLevel(lvl.code);
      if (found && lvl && (isFreeIntroModule(lvl.code, found.number) || isLevelPaid(lvl.code))) {
        setActiveModule(found);
        setStage('overview');
        setQuizPassed(false);
        setRevealedDrills({});
      } else {
        setActiveModule(null);
      }
    } else if (initialLevel) {
      setActiveLevel(initialLevel);
      setActiveModule(null);
    }
  }, [initialLessonId, initialLevel, flatModules]);

  const isUnlocked = (moduleId: string, lvlCode: LevelCode, modNumber: number): boolean => {
    if (isFreeIntroModule(lvlCode, modNumber)) return true;
    if (!isLevelPaid(lvlCode)) return false;
    if (isAdmin) return true;
    if (modNumber === 1) return true;
    const lvl = COURSE_LEVELS.find((l) => l.code === lvlCode);
    const modIdx = lvl ? lvl.modules.findIndex((m) => m.id === moduleId) : -1;
    if (!lvl || modIdx <= 0) return true;
    return (
      userState.completedLessons.includes(lvl.modules[modIdx - 1].id) ||
      userState.completedLessons.includes(moduleId)
    );
  };

  const openModule = (mod: CourseModule) => {
    setActiveModule(mod);
    setStage('overview');
    setQuizPassed(false);
    setQuizMode('full');
    setRevealedDrills({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const markLessonComplete = (moduleObj: CourseModule) => {
    updateUserState((prev) => {
      const nextCompleted = prev.completedLessons.includes(moduleObj.id)
        ? prev.completedLessons
        : [...prev.completedLessons, moduleObj.id];
      const nextLearned = Array.from(new Set([...prev.learnedWordIds, ...moduleObj.vocabIds]));
      const nextLevel: LevelCode =
        nextCompleted.length >= 40
          ? 'C1'
          : nextCompleted.length >= 30
          ? 'B2'
          : nextCompleted.length >= 20
          ? 'B1'
          : nextCompleted.length >= 10
          ? 'A2'
          : 'A1';
      return recordStudyMinutes(
        {
          ...prev,
          completedLessons: nextCompleted,
          learnedWordIds: nextLearned,
          level: nextLevel,
        },
        15
      );
    });
  };

  const toggleLearnedWord = (wordId: string) => {
    updateUserState((prev) => {
      const has = prev.learnedWordIds.includes(wordId);
      return {
        ...prev,
        learnedWordIds: has
          ? prev.learnedWordIds.filter((id) => id !== wordId)
          : [...prev.learnedWordIds, wordId],
      };
    });
  };

  const markBatchLearned = (ids: string[]) => {
    updateUserState((prev) => ({
      ...prev,
      learnedWordIds: Array.from(new Set([...prev.learnedWordIds, ...ids])),
    }));
  };

  const activeQuizQuestions = useMemo(() => {
    if (!activeModule) return [];
    if (quizMode === 'quick' && activeModule.quiz.length > 10) {
      return activeModule.quiz.slice(0, 10);
    }
    return activeModule.quiz;
  }, [activeModule, quizMode]);

  const levelObj = COURSE_LEVELS.find((l) => l.code === activeLevel) || COURSE_LEVELS[0];

  const certificationExamQuestions = useMemo(() => {
    const pool = levelObj.modules.flatMap((m) => m.quiz);
    const picked: typeof pool = [];
    const step = Math.max(1, Math.floor(pool.length / 20));
    for (let i = 0; i < pool.length && picked.length < 20; i += step) {
      picked.push(pool[i]);
    }
    return picked.length >= 10 ? picked : pool.slice(0, 20);
  }, [levelObj]);

  if (activeModule) {
    const vocabMap = new Map(VOCABULARY.map((v) => [v.id, v]));
    const lessonVocab = activeModule.vocabIds
      .map((id) => vocabMap.get(id))
      .filter((v): v is NonNullable<typeof v> => Boolean(v));

    const alreadyDone = userState.completedLessons.includes(activeModule.id);
    const activeStageIdx = STAGES.findIndex((s) => s.id === stage);

    const modFlatIdx = flatModules.findIndex((m) => m.id === activeModule.id);
    const nextModule =
      modFlatIdx >= 0 && modFlatIdx + 1 < flatModules.length ? flatModules[modFlatIdx + 1] : null;
    const parentLevel =
      COURSE_LEVELS.find((l) => l.modules.some((m) => m.id === activeModule.id)) || COURSE_LEVELS[0];
    const levelNowComplete = parentLevel.modules.every(
      (m) =>
        userState.completedLessons.includes(m.id) ||
        (quizPassed && m.id === activeModule.id)
    );

    const goStage = (next: ModuleStage) => {
      setStage(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
      <div className="space-y-6 pb-14 max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveModule(null);
              setQuizPassed(false);
            }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E4D8C] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Course Roadmap</span>
          </button>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-600 tabular-nums">
              {lessonVocab.length} words · {activeModule.quiz.length} questions
            </span>
            {alreadyDone && (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                <CheckCircle2 className="w-3.5 h-3.5" /> Completed
              </span>
            )}
          </div>
        </div>

        {/* Hero Banner */}
        <ModuleHeroIllustration
          imageKey={activeModule.imageKey}
          moduleNumber={activeModule.number}
          title={activeModule.title}
          estimatedHours={activeModule.estimatedHours}
        />

        {/* 5-Stage Learning Stepper */}
        <div className="bg-white border border-slate-200 rounded-xl p-2 grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {STAGES.map((st, idx) => {
            const Icon = st.icon;
            const active = stage === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => goStage(st.id)}
                className={`min-h-[42px] sm:min-h-0 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  idx === STAGES.length - 1 ? 'col-span-2 sm:col-span-1' : ''
                } ${
                  active
                    ? 'bg-[#0F2447] text-white'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{st.label}</span>
              </button>
            );
          })}
        </div>

        {/* STAGE 1: Video Lesson & Overview */}
        {stage === 'overview' && (
          <div className="space-y-6">
            {activeModule.videoLesson && (
              <KazakhVideoLesson
                lesson={activeModule.videoLesson}
                imageKey={activeModule.imageKey}
                showTransliteration={userState.showTransliteration}
              />
            )}

            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0F2447]">Learning Objectives</h2>
              <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5">
                {activeModule.objectives.map((o, i) => (
                  <li key={i}>{o}</li>
                ))}
              </ul>
              <div className="pt-4 border-t border-slate-100 space-y-2">
                <h3 className="text-sm font-bold text-[#0F2447]">Core Concept</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{activeModule.explanation}</p>
              </div>
              {activeModule.culturalNote && (
                <div className="rounded-lg bg-teal-50/70 border border-teal-200 p-4 text-sm text-[#0F2447]">
                  <div className="text-xs font-bold text-teal-800 mb-1">Cultural Insight</div>
                  <p className="text-slate-700 leading-relaxed">{activeModule.culturalNote}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STAGE 2: 50+ Words Interactive Vocabulary Deck */}
        {stage === 'vocab' && (
          <div className="space-y-5">
            {lessonVocab.length > 8 ? (
              <KazakhFlashDeck
                words={lessonVocab}
                learnedIds={userState.learnedWordIds}
                showTranslit={userState.showTransliteration}
                onToggleLearned={toggleLearnedWord}
                onMarkBatchLearned={markBatchLearned}
              />
            ) : (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-[#0F2447]">
                  Module Vocabulary ({lessonVocab.length} words)
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {lessonVocab.map((v) => (
                    <PronunciationCard
                      key={v.id}
                      kz={v.kz}
                      en={v.en}
                      translit={v.translit}
                      guide={v.guide}
                      syllables={v.syllables}
                      showTranslit={userState.showTransliteration}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STAGE 3: Grammar Deep Dive + Interactive Word Games */}
        {stage === 'grammar' && (
          <div className="space-y-6">
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0F2447]">Grammar & Sentence Rules</h2>
              <p className="text-sm text-slate-700 leading-relaxed">{activeModule.explanation}</p>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm text-[#0F2447]">
                <span className="block text-xs font-bold text-[#1E4D8C] mb-1">
                  Key Formula
                </span>
                {activeModule.grammarNote}
              </div>
            </div>

            {activeModule.deepDiveSections?.map((sec, idx) => (
              <div key={idx} className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
                <h3 className="text-base sm:text-lg font-bold text-[#0F2447]">{sec.heading}</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{sec.body}</p>
                {sec.keyTable && sec.keyTable.length > 0 && (
                  <div className="grid sm:grid-cols-2 gap-3 pt-2">
                    {sec.keyTable.map((row, rIdx) => (
                      <div
                        key={rIdx}
                        className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#0F2447]">{row.kz}</div>
                          <div className="text-xs text-slate-600">{row.en}</div>
                          <div className="text-[11px] font-mono-data text-slate-500">{row.guide}</div>
                        </div>
                        <AudioControls text={row.kz} compact />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {lessonVocab.length >= 6 && <KazakhMatchGame words={lessonVocab} />}
            {lessonVocab.length >= 4 && <KazakhAudioSprint words={lessonVocab} />}
          </div>
        )}

        {/* STAGE 4: Real-Life Dialogue, Examples & Listening Drills */}
        {stage === 'dialogues' && (
          <div className="space-y-6">
            {activeModule.dialogue && (
              <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-teal-700">Real-Life Kazakh Conversation</div>
                  <h2 className="text-lg font-bold text-[#0F2447]">{activeModule.dialogue.title}</h2>
                  <p className="text-xs text-slate-600">{activeModule.dialogue.setting}</p>
                </div>

                <div className="space-y-3">
                  {activeModule.dialogue.lines.map((line, i) => (
                    <div
                      key={i}
                      className="rounded-lg bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="space-y-1 max-w-2xl">
                        <span className="text-xs font-bold text-[#1E4D8C]">{line.speaker}</span>
                        <div className="text-base sm:text-lg font-bold text-[#0F2447]">{line.kz}</div>
                        {userState.showTransliteration && (
                          <div className="text-xs italic text-slate-500">{line.translit}</div>
                        )}
                        <div className="text-sm text-slate-700">{line.en}</div>
                        <div className="text-xs font-mono-data text-slate-500">Guide: {line.guide}</div>
                      </div>
                      <AudioControls text={line.kz} compact />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-3">
              <h2 className="text-lg font-bold text-[#0F2447]">Everyday Sentence Examples</h2>
              {activeModule.examples.map((ex, i) => (
                <div
                  key={i}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 border border-slate-200 p-4"
                >
                  <div>
                    <div className="text-lg font-bold text-[#0F2447]">{ex.kz}</div>
                    <div className="text-sm text-slate-700">{ex.en}</div>
                    <div className="text-xs text-slate-500">Guide: {ex.guide}</div>
                  </div>
                  <AudioControls text={ex.kz} compact />
                </div>
              ))}
            </div>

            {/* Listening Drills */}
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0F2447]">Ear Training & Listening Comprehension</h2>
              <div className="rounded-lg bg-teal-50/60 border border-teal-200 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-teal-800">Primary listening target</span>
                  <p className="text-sm font-semibold text-[#0F2447] mt-0.5">
                    {activeModule.listeningTarget.kz} — “{activeModule.listeningTarget.en}”
                  </p>
                  <p className="text-xs text-slate-600">{activeModule.listeningTarget.guide}</p>
                </div>
                <AudioControls text={activeModule.listeningTarget.kz} />
              </div>

              {activeModule.listeningDrills?.map((drill, dIdx) => {
                const shown = Boolean(revealedDrills[dIdx]);
                return (
                  <div
                    key={dIdx}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-[#0F2447]">{drill.prompt}</span>
                      <div className="flex items-center gap-2">
                        <AudioControls text={drill.kz} compact />
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedDrills((prev) => ({ ...prev, [dIdx]: !prev[dIdx] }))
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          {shown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          <span>{shown ? 'Hide Script' : 'Reveal Answer'}</span>
                        </button>
                      </div>
                    </div>
                    {shown && (
                      <div className="pt-2 border-t border-slate-200 text-xs space-y-0.5">
                        <div className="text-sm font-bold text-[#0F2447]">{drill.kz}</div>
                        <div className="text-slate-700">{drill.en}</div>
                        <div className="text-slate-500 font-mono-data">{drill.guide}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STAGE 5: Speaking Drills & Required Mastery Quiz */}
        {stage === 'quiz' && (
          <div className="space-y-6">
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#0F2447]">Speaking & Voice Recording Practice</h2>
              <PronunciationCard
                kz={activeModule.speakingPrompt}
                en={`Key Speaking Task · "${activeModule.speakingPrompt}"`}
                guide="Listen at normal and slow speed, then record your own Kazakh pronunciation."
                withRecorder
                onRecorded={() =>
                  updateUserState((p) => ({
                    ...p,
                    speakingExercisesCompleted: p.speakingExercisesCompleted + 1,
                  }))
                }
              />

              {activeModule.speakingDrills && activeModule.speakingDrills.length > 0 && (
                <div className="grid md:grid-cols-2 gap-4">
                  {activeModule.speakingDrills.map((sd, sIdx) => (
                    <PronunciationCard
                      key={sIdx}
                      kz={sd.kz}
                      en={sd.en}
                      guide={sd.guide}
                      withRecorder
                      onRecorded={() =>
                        updateUserState((p) => ({
                          ...p,
                          speakingExercisesCompleted: p.speakingExercisesCompleted + 1,
                        }))
                      }
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#0F2447]">
                    Required Module Mastery Quiz ({activeQuizQuestions.length} questions)
                  </h2>
                  <p className="text-xs text-slate-600">
                    Finish this quiz to unlock the next lesson and record your module completion.
                  </p>
                </div>

                {activeModule.quiz.length > 10 && (
                  <div className="flex gap-1 bg-slate-100 border border-slate-200 rounded-lg p-1">
                    <button
                      type="button"
                      onClick={() => setQuizMode('full')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                        quizMode === 'full' ? 'bg-[#0F2447] text-white' : 'text-slate-700'
                      }`}
                    >
                      Full Mastery ({activeModule.quiz.length} Qs)
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuizMode('quick')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                        quizMode === 'quick' ? 'bg-[#0F2447] text-white' : 'text-slate-700'
                      }`}
                    >
                      Quick Practice (10 Qs)
                    </button>
                  </div>
                )}
              </div>

              <QuizEngine
                key={`${activeModule.id}-${quizMode}`}
                title={`Module ${activeModule.number} Mastery Check`}
                questions={activeQuizQuestions}
                onQuestionFeedback={(entry) =>
                  updateUserState((p) => recordQuestionFeedback(p, entry))
                }
                onComplete={({ score, total }) => {
                  setQuizPassed(true);
                  markLessonComplete(activeModule);
                  updateUserState((p) => ({
                    ...p,
                    completedListening: p.completedListening.includes(activeModule.id)
                      ? p.completedListening
                      : [...p.completedListening, activeModule.id],
                    quizHistory: [
                      ...p.quizHistory,
                      {
                        date: new Date().toISOString().slice(0, 10),
                        topic: activeModule.title,
                        score,
                        total,
                      },
                    ],
                  }));
                }}
              />
            </div>

            {(quizPassed || alreadyDone) && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-6 space-y-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                    <Sparkles className="w-4 h-4" />
                    <span>Module {activeModule.number} Complete!</span>
                  </div>
                  <h3 className="font-bold text-emerald-950 text-lg">Lesson Summary</h3>
                  <p className="text-sm text-emerald-900">{activeModule.summary}</p>
                </div>

                <div className="flex flex-wrap gap-3">
                  {nextModule &&
                    (() => {
                      const nextParentLvl =
                        COURSE_LEVELS.find((l) =>
                          l.modules.some((m) => m.id === nextModule.id)
                        ) || parentLevel;
                      const nextAccessible =
                        isFreeIntroModule(nextParentLvl.code, nextModule.number) ||
                        isLevelPaid(nextParentLvl.code);
                      return nextAccessible ? (
                        <button
                          type="button"
                          onClick={() => openModule(nextModule)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer"
                        >
                          <span>
                            Start Module {nextModule.number}: {nextModule.title}
                          </span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenPayment?.('level', nextParentLvl.code)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0F2447] text-xs font-bold cursor-pointer"
                        >
                          <CreditCard className="w-4 h-4" />
                          <span>
                            Enroll Level {nextParentLvl.code} (Modules 1–10) ·{' '}
                            {LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸
                          </span>
                        </button>
                      );
                    })()}
                  {levelNowComplete && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModule(null);
                        setActiveLevel(parentLevel.code);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0F2447] text-xs font-bold cursor-pointer"
                    >
                      <Award className="w-4 h-4" />
                      <span>
                        Take Level {parentLevel.code} Certification Exam (&gt;70% to earn certificate)
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Stage Bottom Prev / Next Bar */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-200">
          <button
            type="button"
            disabled={activeStageIdx === 0}
            onClick={() => goStage(STAGES[activeStageIdx - 1].id)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous Stage</span>
          </button>

          {activeStageIdx < STAGES.length - 1 ? (
            <button
              type="button"
              onClick={() => goStage(STAGES[activeStageIdx + 1].id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer"
            >
              <span>Next: {STAGES[activeStageIdx + 1].label}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setActiveModule(null);
                setQuizPassed(false);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              <span>Return to Roadmap</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const levelDoneCount = levelObj.modules.filter((m) =>
    userState.completedLessons.includes(m.id)
  ).length;
  const levelPct = Math.round((levelDoneCount / Math.max(1, levelObj.modules.length)) * 100);
  const levelCompletedAll = levelDoneCount === levelObj.modules.length && levelObj.modules.length > 0;
  const uniqueLevelVocab = new Set(levelObj.modules.flatMap((m) => m.vocabIds)).size;
  const totalLevelQuestions = levelObj.modules.reduce((sum, m) => sum + m.quiz.length, 0);

  const activeLevelPaid = isLevelPaid(levelObj.code);
  const activeCertPaid = isCertPaid(levelObj.code);
  const currentExamScore = userState.examScores?.[levelObj.code];
  const passedLevelExam =
    typeof currentExamScore === 'number' && currentExamScore >= CERT_PASS_MIN_SCORE;
  const certRecordId =
    userUid && passedLevelExam ? makeCertificateId(userUid, levelObj.code) : undefined;

  const pendingLevelPayment = paymentRequests.find(
    (r) =>
      (r.itemType === 'plus' ||
        r.itemType === 'pro' ||
        (r.itemType === 'level' && r.level === levelObj.code)) &&
      r.status === 'pending'
  );
  const pendingCertPayment = paymentRequests.find(
    (r) => r.itemType === 'certificate' && r.level === levelObj.code && r.status === 'pending'
  );

  return (
    <div className="space-y-8 pb-14">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2447]">
          Structured Kazakh Courses (A1 – C1 · {flatModules.length} Modules)
        </h1>
        <p className="text-sm text-slate-600">
          Level 1 (A1) Module 1 is free for everyone. Unlock single levels with{' '}
          <strong className="text-[#0F2447]">GO ({LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸)</strong>, or unlock all 5 levels &amp; all certificates with{' '}
          <strong className="text-[#0F2447]">PLUS (150,000 ₸)</strong> /{' '}
          <strong className="text-[#0F2447]">PRO (200,000 ₸)</strong>.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {COURSE_LEVELS.map((lvl) => {
          const paid = isLevelPaid(lvl.code);
          const hasFreeIntro = lvl.code === 'A1';
          return (
            <motion.button
              key={lvl.code}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setActiveLevel(lvl.code);
                setTakingLevelExam(false);
                setExamResultBanner(null);
              }}
              className={`px-4 py-2.5 rounded-lg text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeLevel === lvl.code
                  ? 'bg-[#0F2447] text-white border-[#0F2447]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#1E4D8C]'
              }`}
            >
              {lvl.code} · {lvl.title} ({paid ? 'Unlocked' : hasFreeIntro ? 'M1 Free' : 'GO / PLUS'})
            </motion.button>
          );
        })}
      </div>

      <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-[#0F2447]">
            Level {levelObj.code}: {levelObj.title}
          </h2>
          <span className="text-xs font-semibold text-teal-700 tabular-nums">
            {levelDoneCount} / {levelObj.modules.length} modules completed ({levelPct}%) · {uniqueLevelVocab} words · {totalLevelQuestions} quiz questions
          </span>
        </div>
        <p className="text-sm text-slate-600">{levelObj.subtitle}</p>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <motion.div
            className="h-full bg-teal-600"
            initial={{ width: 0 }}
            animate={{ width: `${levelPct}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>

        {/* Direct Level Enrollment Bar */}
        {!activeLevelPaid ? (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5 text-xs max-w-2xl">
              <div className="font-bold text-[#0F2447]">
                {levelObj.code === 'A1'
                  ? `A1 Module 1 Free Intro Included · Enroll in Level A1 (${LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸) or PLUS (All 5 Levels)`
                  : `Enroll in Level ${levelObj.code} (${LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸) or PLUS (150,000 ₸ for All Levels)`}
              </div>
              <p className="text-slate-600">
                {pendingLevelPayment
                  ? `Enrollment reference ${pendingLevelPayment.referenceCode} is queued for activation (${paymentSettings?.kaspiPhoneOrLink || QAZAQSHA_CONTACT.kaspiNumber}).`
                  : `Full access to all 10 modules and the Level ${levelObj.code} Certification Examination activates immediately once enrollment is verified.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenPayment?.('level', levelObj.code)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  {pendingLevelPayment
                    ? 'Pending Verification'
                    : `Enroll Level ${levelObj.code} · ${LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpenPayment?.('plus', levelObj.code)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>All Levels + Certs · 150,000 ₸</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>
              Full Level {levelObj.code} Access Active ({userState.membershipTier.toUpperCase()})
            </span>
          </div>
        )}
      </div>

      {/* Certification Framework: 10 Modules -> Level Exam (>70%) -> QR Certificate */}
      {levelCompletedAll && passedLevelExam ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-emerald-950">
              <strong className="font-bold">
                Level {levelObj.code} Certification Exam Passed ({currentExamScore}%)
              </strong>{' '}
              — Exceeded the &gt;70% threshold.{' '}
              {activeCertPaid
                ? 'Your QR-verified certificate is ready below.'
                : `Unlock your official QR credential for ${CERTIFICATE_PRICE_KZT.toLocaleString('en-US')} ₸ (or upgrade to PLUS).`}
            </div>
            <button
              type="button"
              onClick={() => {
                setTakingLevelExam(true);
                setExamResultBanner(null);
              }}
              className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-100 text-emerald-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Retake Exam to Improve Score
            </button>
          </div>

          {!takingLevelExam && (
            <LevelCertificate
              learnerName={userState.learnerName}
              userEmail={userEmail}
              level={levelObj.code}
              wordsMastered={userState.learnedWordIds.length}
              examScore={currentExamScore}
              certId={certRecordId}
              paymentLocked={!activeCertPaid}
              hasPendingPayment={Boolean(pendingCertPayment)}
              onUnlockCertificate={() => onOpenPayment?.('certificate', levelObj.code)}
              onVerifyClick={onOpenVerify}
            />
          )}
        </div>
      ) : levelCompletedAll ? (
        <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-teal-700">
                Level {levelObj.code} Certification Examination · Passing Requirement: &gt;70%
              </div>
              <h3 className="text-xl font-bold text-[#0F2447]">
                Take Your Level {levelObj.code} Final Exam
              </h3>
              <p className="text-xs text-slate-600 max-w-2xl">
                Complete the 20-question assessment and score above 70% (71%+) to earn your official Qazaqsha Certificate with your actual exam score and QR verification link.
                {typeof currentExamScore === 'number' &&
                  ` Best previous attempt: ${currentExamScore}%.`}
              </p>
            </div>
            {!takingLevelExam && (
              <button
                type="button"
                onClick={() => {
                  setTakingLevelExam(true);
                  setExamResultBanner(null);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Award className="w-4 h-4" />
                <span>Start Level {levelObj.code} Exam</span>
              </button>
            )}
          </div>

          {examResultBanner && !examResultBanner.passed && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950">
              You scored <strong>{examResultBanner.scorePct}%</strong>. Scores above 70% (71%+) qualify for an official certificate. Review weak areas and try again anytime.
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Award className="w-5 h-5 text-amber-700 shrink-0" />
              <div className="text-xs text-amber-950">
                <strong className="font-bold">Qazaqsha Level {levelObj.code} Certification:</strong>{' '}
                Complete all {levelObj.modules.length} modules ({levelObj.modules.length - levelDoneCount} remaining) and score &gt;70% on the final exam.{' '}
                {activeCertPaid
                  ? 'Certificate included in your membership.'
                  : `GO certificate fee: ${CERTIFICATE_PRICE_KZT.toLocaleString('en-US')} ₸ (included free in PLUS & PRO).`}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-amber-800 tabular-nums">{levelPct}%</span>
              <button
                type="button"
                onClick={() => setShowCertPreview((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showCertPreview ? 'Hide Certificate Demo' : 'Preview Certificate Demo'}</span>
              </button>
            </div>
          </div>

          {showCertPreview && (
            <LevelCertificate
              learnerName={userState.learnerName}
              userEmail={userEmail}
              level={levelObj.code}
              wordsMastered={userState.learnedWordIds.length}
              isPreview
              onClosePreview={() => setShowCertPreview(false)}
            />
          )}
        </div>
      )}

      {takingLevelExam && (
        <div className="rounded-xl bg-white border-2 border-[#0F2447] p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-teal-700">
                Official Certification Assessment · &gt;70% Required to Pass
              </div>
              <h3 className="text-lg font-bold text-[#0F2447]">
                Level {levelObj.code} Final Examination ({certificationExamQuestions.length} Questions)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setTakingLevelExam(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel Exam
            </button>
          </div>

          <QuizEngine
            key={`level-exam-${levelObj.code}-${takingLevelExam}`}
            title={`Level ${levelObj.code} Certification Examination`}
            questions={certificationExamQuestions}
            onQuestionFeedback={(entry) =>
              updateUserState((p) => recordQuestionFeedback(p, entry))
            }
            onComplete={({ score, total }) => {
              const pct = Math.round((score / Math.max(1, total)) * 100);
              const passed = pct >= CERT_PASS_MIN_SCORE;
              setExamResultBanner({ scorePct: pct, passed });
              setTakingLevelExam(false);

              updateUserState((p) => ({
                ...p,
                examScores: {
                  ...p.examScores,
                  [levelObj.code]: Math.max(p.examScores?.[levelObj.code] || 0, pct),
                },
                quizHistory: [
                  ...p.quizHistory,
                  {
                    date: new Date().toISOString().slice(0, 10),
                    topic: `Level ${levelObj.code} Certification Exam`,
                    score,
                    total,
                  },
                ],
              }));

              if (passed && activeCertPaid && userUid) {
                const issuedDateLabel = new Date().toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                });
                void issueCertificateRecord({
                  uid: userUid,
                  learnerName: userState.learnerName,
                  level: levelObj.code,
                  examScore: pct,
                  wordsMastered: userState.learnedWordIds.length,
                  issuedDateLabel,
                }).catch((err) => {
                  console.warn('Certificate record sync pending:', err);
                });
              }
            }}
          />
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {levelObj.modules.map((mod, idx) => {
          const isDemoModule = isFreeIntroModule(levelObj.code, mod.number);
          const unlocked = isUnlocked(mod.id, levelObj.code, mod.number);
          const completed = userState.completedLessons.includes(mod.id);
          const needsPayment = !isDemoModule && !activeLevelPaid;
          return (
            <motion.div
              key={mod.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.25) }}
              className={`rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                unlocked ? 'bg-white border-slate-200' : 'bg-slate-100/80 border-slate-200 opacity-85'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-teal-700">
                    Module {mod.number}
                    {isDemoModule && !activeLevelPaid ? ' · Free Intro' : ''}
                  </span>
                  {completed ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" /> Completed
                    </span>
                  ) : needsPayment ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                      <Lock className="w-3.5 h-3.5" /> GO / PLUS
                    </span>
                  ) : !unlocked ? (
                    <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                      <Lock className="w-3.5 h-3.5" /> Locked
                    </span>
                  ) : null}
                </div>
                <h3 className="text-lg font-bold text-[#0F2447]">{mod.title}</h3>
                <p className="text-xs text-slate-600">{mod.objectives[0]}</p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] font-semibold text-slate-500 tabular-nums">
                  {mod.estimatedHours ? (
                    <span className="inline-flex items-center gap-1 text-[#1E4D8C]">
                      <Clock className="w-3 h-3" />
                      <span>{mod.estimatedHours}</span>
                    </span>
                  ) : (
                    <span>
                      {mod.vocabIds.length} words · {mod.quiz.length} questions
                    </span>
                  )}
                  {mod.videoLesson && (
                    <span className="inline-flex items-center gap-1 text-teal-700">
                      <Video className="w-3 h-3" /> Video Lesson
                    </span>
                  )}
                </div>
              </div>

              {needsPayment ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewModule(mod)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-[#0F2447] hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-teal-700" />
                    <span>Preview Inside</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPayment?.('level', levelObj.code)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-500 text-[#0F2447] hover:bg-amber-400 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>
                      {pendingLevelPayment
                        ? 'Pending Verification'
                        : `Enroll · ${LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸`}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => openModule(mod)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F2447] text-white hover:bg-[#1E4D8C] disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    <PlayCircle className="w-4 h-4" />
                    <span>
                      {completed
                        ? 'Revise Lesson'
                        : isDemoModule && !activeLevelPaid
                        ? 'Start Free Intro Module'
                        : unlocked
                        ? 'Start Full Module'
                        : 'Complete Previous Lesson'}
                    </span>
                  </button>
                  {!unlocked && (
                    <button
                      type="button"
                      onClick={() => setPreviewModule(mod)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-[#0F2447] hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-teal-700" />
                      <span>Preview Inside</span>
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Inside-Module Syllabus & Sample Preview Modal */}
      {previewModule && (() => {
        const vocabMap = new Map(VOCABULARY.map((v) => [v.id, v]));
        const sampleWords = previewModule.vocabIds
          .map((id) => vocabMap.get(id))
          .filter((v): v is NonNullable<typeof v> => Boolean(v))
          .slice(0, 4);
        const sampleQuiz = previewModule.quiz[0];
        const previewLvl =
          COURSE_LEVELS.find((l) => l.modules.some((m) => m.id === previewModule.id)) || levelObj;

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="sticky top-0 z-10 bg-[#0F2447] text-white px-6 py-4 flex items-start justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-teal-300">
                    Level {previewLvl.code} · Module {previewModule.number} Syllabus Preview
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold font-display">{previewModule.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewModule(null)}
                  aria-label="Close module preview"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5 text-sm">
                <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="font-bold text-[#0F2447] tabular-nums text-base">
                      {previewModule.vocabIds.length}
                    </div>
                    <div className="text-slate-500">Kazakh Words</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="font-bold text-[#0F2447] tabular-nums text-base">
                      {previewModule.quiz.length}
                    </div>
                    <div className="text-slate-500">Quiz Questions</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="font-bold text-[#0F2447] tabular-nums text-base">
                      {previewModule.estimatedHours || '45 min'}
                    </div>
                    <div className="text-slate-500">Study Depth</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#0F2447]">What You Will Master</div>
                  <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
                    {previewModule.objectives.map((obj, idx) => (
                      <li key={idx}>{obj}</li>
                    ))}
                  </ul>
                  <p className="text-xs text-slate-600 leading-relaxed pt-1">
                    {previewModule.explanation}
                  </p>
                </div>

                <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-4 space-y-1">
                  <div className="text-xs font-bold text-teal-800">Grammar Key Formula</div>
                  <div className="text-xs text-[#0F2447] font-medium">
                    {previewModule.grammarNote}
                  </div>
                </div>

                {sampleWords.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#0F2447]">
                      Sample Vocabulary Inside This Module (Listen Live)
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {sampleWords.map((w) => (
                        <div
                          key={w.id}
                          className="rounded-lg bg-slate-50 border border-slate-200 p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-[#0F2447] text-sm truncate">{w.kz}</div>
                            <div className="text-xs text-slate-600 truncate">{w.en}</div>
                            <div className="text-[11px] font-mono-data text-slate-500 truncate">
                              {w.guide}
                            </div>
                          </div>
                          <AudioControls text={w.kz} compact />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {sampleQuiz && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs">
                    <div className="font-bold text-[#1E4D8C]">Sample Quiz Challenge</div>
                    <p className="font-semibold text-[#0F2447]">{sampleQuiz.prompt}</p>
                    {sampleQuiz.options && (
                      <p className="text-slate-500">
                        Options: {sampleQuiz.options.join(' · ')}
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewModule(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Close Preview
                  </button>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewModule(null);
                        onOpenPayment?.('level', previewLvl.code);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer"
                    >
                      Enroll Level {previewLvl.code} · {LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewModule(null);
                        onOpenPayment?.('plus', previewLvl.code);
                      }}
                      className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Unlock All (PLUS · 150,000 ₸)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <MembershipPlans
        currentTier={userState.membershipTier}
        unlockedLevels={userState.unlockedLevels}
        onSelectPlan={(itemType, lvl, referralCode) => onOpenPayment?.(itemType, lvl, referralCode)}
        onTryFree={() => {
          setActiveLevel('A1');
          const m1 = COURSE_LEVELS[0].modules[0];
          if (m1) openModule(m1);
        }}
      />

      <ContactHub
        compact
        paymentSettings={paymentSettings}
        onOpenUnlock={
          !activeLevelPaid && onOpenPayment
            ? () => onOpenPayment('level', levelObj.code)
            : undefined
        }
      />
    </div>
  );
}
