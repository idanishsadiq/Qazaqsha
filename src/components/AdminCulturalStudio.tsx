import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Copy,
  FolderKanban,
  History,
  Image as ImageIcon,
  Layers,
  Plus,
  Redo2,
  RefreshCw,
  Save,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isAdminEmail } from '../firebase';
import {
  DEFAULT_CULTURAL_STUDIO_SETTINGS,
  KAZAKHSTAN_CULTURAL_EVENTS_SEED,
} from '../data/kazakhstanCulturalCalendar';
import type {
  CulturalArtStyleId,
  CulturalBackdropMode,
  CulturalBackgroundVariant,
  CulturalCarouselRecord,
  CulturalCarouselSlide,
  CulturalCarouselWorkflowStatus,
  CulturalEvent,
  CulturalIllustrationFamily,
  CulturalIllustrationPlacement,
  CulturalLanguageMode,
  CulturalOrnamentPlacement,
  CulturalResearchDossier,
  CulturalSectionId,
  CulturalStudioSettings,
  CulturalTypographyStyle,
  CulturalVectorCompositionConfig,
  ResolvedCulturalOccurrence,
  SocialStudioAsset,
} from '../types';
import {
  buildCarouselEventYearKey,
  formatOrdinal,
  getAlmatyTimeLabel,
  getAlmatyTodayParts,
  mergeEventsWithSeed,
  resolveUpcomingOccurrences,
} from '../utils/culturalCalendarEngine';
import {
  ALL_MOTIFS_META,
  BG_VARIANT_ROTATION,
  DESIGN_THEMES,
  FAMILY_MOTIFS,
  ORNAMENT_ROTATION,
  PLACEMENT_ROTATION,
  PRIMARY_DESIGN_THEME_OPTIONS,
  buildDefaultVectorConfigForSlide,
  buildUniqueVectorSlideConfigsForCarousel,
  generateLocalVectorSlideArtwork,
  selectDefaultThemeForEvent,
} from '../utils/culturalVectorEngine';
import {
  PHOTO_BACKDROP_OPTIONS,
  buildAutoBackdropPlan,
  getAllCuratedCulturalBackdrops,
  type CulturalGeneratorVisualPreset,
} from '../utils/culturalBackdropCatalog';
import { syncStudioAssetRegistry } from '../utils/socialStudioExport';
import {
  HIDDEN_BUILTIN_ASSETS_DOC_ID,
  subscribeSocialStudioAssets,
} from '../utils/socialStudioSync';
import {
  buildStructuredTemplateCarousel,
  buildVerifiedFallbackDossier,
} from '../utils/culturalTemplateFallback';
import {
  deleteCulturalCarouselFromFirestore,
  deleteCulturalEventFromFirestore,
  loadCulturalCarouselsWithArtFromFirestore,
  loadCulturalEventsFromFirestore,
  loadCulturalSettingsFromFirestore,
  sanitizeId,
  saveCulturalCarouselToFirestore,
  saveCulturalEventToFirestore,
  saveCulturalSettingsToFirestore,
} from '../utils/culturalStudioSync';
import { CulturalEventModal } from './cultural/CulturalEventModal';
import { CulturalSlideCanvasPreview } from './cultural/CulturalSlideCanvasPreview';
import {
  CulturalCalendarView,
  CulturalSettingsView,
  GeneratedLibraryView,
  HistoricalAnniversariesView,
  SourcesVerificationView,
  UpcomingCelebrationsView,
} from './cultural/CulturalSubsections';

const SECTION_TABS: Array<{
  id: CulturalSectionId;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'calendar', label: '1. Cultural Calendar', icon: Calendar },
  { id: 'upcoming', label: '2. Upcoming Celebrations', icon: Clock },
  { id: 'generator', label: '3. AI Carousel Generator', icon: Sparkles },
  { id: 'anniversaries', label: '4. Historical Events & Anniversaries', icon: History },
  { id: 'library', label: '5. Generated Content Library', icon: FolderKanban },
  { id: 'approval', label: '6. Publishing & Approval Centre', icon: Layers },
  { id: 'sources', label: '7. Sources & Fact Verification', icon: BookOpen },
  { id: 'settings', label: '8. Content Settings', icon: Settings },
];

export function AdminCulturalStudio() {
  const today = useMemo(() => getAlmatyTodayParts(), []);
  const [section, setSection] = useState<CulturalSectionId>('calendar');
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  const [events, setEvents] = useState<CulturalEvent[]>(KAZAKHSTAN_CULTURAL_EVENTS_SEED);
  const [carousels, setCarousels] = useState<CulturalCarouselRecord[]>([]);
  const [settings, setSettings] = useState<CulturalStudioSettings>(
    DEFAULT_CULTURAL_STUDIO_SETTINGS
  );

  // Event modal state
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CulturalEvent | null>(null);

  // Generator state
  const [selectedGenOccKey, setSelectedGenOccKey] = useState<string>('');
  const [slideCountMode, setSlideCountMode] = useState<'auto' | 'fixed'>('auto');
  const [fixedSlideCount, setFixedSlideCount] = useState<number>(7);
  const [languageMode, setLanguageMode] = useState<CulturalLanguageMode>('en_kk');
  const [artStyle, setArtStyle] = useState<CulturalArtStyleId>('heritage_editorial');
  const [visualPreset, setVisualPreset] = useState<CulturalGeneratorVisualPreset>('instagram_mix');
  const [customDirective, setCustomDirective] = useState('');
  const [researchLoading, setResearchLoading] = useState(false);
  const [activeDossier, setActiveDossier] = useState<CulturalResearchDossier | null>(null);
  const [generatingCarousel, setGeneratingCarousel] = useState(false);
  const [artProgressText, setArtProgressText] = useState<string | null>(null);
  const [allowExplicitVersion, setAllowExplicitVersion] = useState(false);

  // Approval Centre state
  const [activeCarouselId, setActiveCarouselId] = useState<string>('');
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);
  const [savingCarousel, setSavingCarousel] = useState(false);
  const [regenSlideBusy, setRegenSlideBusy] = useState(false);
  const [regenCaptionBusy, setRegenCaptionBusy] = useState(false);
  const [verifyingEventId, setVerifyingEventId] = useState<string | null>(null);
  const [showCuratedPicker, setShowCuratedPicker] = useState(true);
  const [backdropGroupFilter, setBackdropGroupFilter] = useState<
    'all' | 'photography' | 'landmarks' | 'culture' | 'history' | 'custom'
  >('photography');
  const [customStudioAssets, setCustomStudioAssets] = useState<SocialStudioAsset[]>([]);
  const [dragSlideIdx, setDragSlideIdx] = useState<number | null>(null);
  const [undoStack, setUndoStack] = useState<CulturalCarouselRecord[]>([]);
  const [redoStack, setRedoStack] = useState<CulturalCarouselRecord[]>([]);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const formatStudioError = useCallback((err: unknown, fallback: string): string => {
    const raw = err instanceof Error ? err.message : String(err || '');
    if (raw.startsWith('{"error":')) {
      try {
        const parsed = JSON.parse(raw) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        const baseMsg = parsed.error || fallback;
        const target = parsed.path ? ` (${parsed.operationType || 'access'} on ${parsed.path})` : '';
        return `${baseMsg}${target}`;
      } catch {
        // Ignore parse failure and fall through
      }
    }
    return raw || fallback;
  }, []);

  const getAdminAuthHeaders = async (): Promise<Record<string, string>> => {
    const token = await auth.currentUser?.getIdToken();
    if (!token) {
      throw new Error('Admin Firebase session expired. Please refresh and sign in again.');
    }
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  };

  const loadAll = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified || !isAdminEmail(currentUser.email)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorBanner(null);
    try {
      await currentUser.getIdToken();
      const [remoteEvents, remoteCarousels, remoteSettings] = await Promise.all([
        loadCulturalEventsFromFirestore(),
        loadCulturalCarouselsWithArtFromFirestore(),
        loadCulturalSettingsFromFirestore(),
      ]);
      const mergedEvents = mergeEventsWithSeed(KAZAKHSTAN_CULTURAL_EVENTS_SEED, remoteEvents);
      setEvents(mergedEvents);
      setCarousels(remoteCarousels);
      setSettings(remoteSettings);
      setSlideCountMode(remoteSettings.defaultSlideCountMode);
      setFixedSlideCount(remoteSettings.defaultSlideCount);
      setLanguageMode(remoteSettings.defaultLanguageMode);
      setArtStyle(remoteSettings.defaultArtStyle);
      if (remoteCarousels.length > 0) {
        setActiveCarouselId((prev) => prev || remoteCarousels[0].id);
      }
    } catch (err) {
      setErrorBanner(
        formatStudioError(err, 'Could not sync Cultural Studio collections from Firestore.')
      );
    } finally {
      setLoading(false);
    }
  }, [formatStudioError]);

  useEffect(() => {
    let mounted = true;
    let unsubAssets: (() => void) | null = null;
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (!mounted) return;
      if (unsubAssets) {
        unsubAssets();
        unsubAssets = null;
      }
      if (fbUser && fbUser.emailVerified && isAdminEmail(fbUser.email)) {
        void loadAll();
        unsubAssets = subscribeSocialStudioAssets(
          (assets) => {
            if (!mounted) return;
            const filtered = assets.filter((a) => a.id !== HIDDEN_BUILTIN_ASSETS_DOC_ID);
            setCustomStudioAssets(filtered);
            syncStudioAssetRegistry(filtered);
          },
          (err) => {
            if (!mounted) return;
            setErrorBanner(
              formatStudioError(err, 'Could not sync Cultural Studio asset library from Firestore.')
            );
          }
        );
      } else {
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
      unsub();
      if (unsubAssets) unsubAssets();
    };
  }, [loadAll]);

  const allBackdropOptions = useMemo(
    () => getAllCuratedCulturalBackdrops(customStudioAssets),
    [customStudioAssets]
  );

  useEffect(() => {
    setUndoStack([]);
    setRedoStack([]);
  }, [activeCarouselId]);

  const selectableOccurrences = useMemo(() => {
    const list = resolveUpcomingOccurrences(events, carousels, settings, 365);
    return list;
  }, [events, carousels, settings]);

  useEffect(() => {
    if (!selectedGenOccKey && selectableOccurrences.length > 0) {
      setSelectedGenOccKey(selectableOccurrences[0].occurrenceKey);
    }
  }, [selectableOccurrences, selectedGenOccKey]);

  const selectedGenOccurrence: ResolvedCulturalOccurrence | null = useMemo(
    () =>
      selectableOccurrences.find((o) => o.occurrenceKey === selectedGenOccKey) ||
      selectableOccurrences[0] ||
      null,
    [selectableOccurrences, selectedGenOccKey]
  );

  const activeCarousel: CulturalCarouselRecord | null = useMemo(
    () => carousels.find((c) => c.id === activeCarouselId) || carousels[0] || null,
    [carousels, activeCarouselId]
  );

  const automationLeadQueue = useMemo(
    () =>
      selectableOccurrences.filter(
        (o) =>
          o.daysUntil <= settings.researchLeadDays &&
          !o.existingCarouselId
      ),
    [selectableOccurrences, settings.researchLeadDays]
  );

  const runResearchForOccurrence = async (
    occ: ResolvedCulturalOccurrence
  ): Promise<CulturalResearchDossier> => {
    setResearchLoading(true);
    setErrorBanner(null);
    setNoticeBanner(null);
    try {
      const headers = await getAdminAuthHeaders();
      const resp = await fetch('/api/cultural-studio/research', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: occ.event.title,
          titleKazakh: occ.event.titleKazakh,
          category: occ.event.category,
          dateIso: occ.dateIso,
          targetYear: occ.targetYear,
          eventYear: occ.event.eventYear || null,
          anniversaryNumber: occ.anniversaryNumber,
          existingSummary: occ.event.summary,
          officialStatus: occ.event.officialStatus,
          isMovable: occ.event.recurrenceType === 'movable_dates',
        }),
      });
      const json = (await resp.json()) as {
        dossier?: CulturalResearchDossier;
        message?: string;
        fallbackRecommended?: boolean;
      };
      if (!resp.ok || !json.dossier) {
        const localDossier = buildVerifiedFallbackDossier(
          occ,
          json.message
            ? `Live web verification unavailable (${json.message}); compiled from curated Kazakhstan archive.`
            : 'Compiled from curated Kazakhstan archive.'
        );
        setActiveDossier(localDossier);
        setNoticeBanner(
          `Prepared local curated dossier for "${occ.event.title}" (${occ.dateIso}) with ${localDossier.sources.length} stored reference(s). Live web search unavailable.`
        );
        return localDossier;
      }

      const mergedSources = [...(json.dossier.sources || [])];
      const existingUrls = new Set(mergedSources.map((s) => s.url));
      for (const s of occ.event.sources || []) {
        if (!existingUrls.has(s.url)) {
          mergedSources.push({ ...s, verifiedAt: json.dossier.verifiedAtIso });
        }
      }
      const hydrated: CulturalResearchDossier = {
        ...json.dossier,
        sources: mergedSources,
      };
      setActiveDossier(hydrated);
      setNoticeBanner(
        `Verified "${occ.event.title}" (${occ.dateIso}) with ${mergedSources.length} authoritative citation(s).`
      );
      return hydrated;
    } catch {
      const localDossier = buildVerifiedFallbackDossier(
        occ,
        'Network or AI service unavailable; compiled from verified local Qazaqsha catalog.'
      );
      setActiveDossier(localDossier);
      setNoticeBanner(
        `Prepared local curated dossier for "${occ.event.title}" (${occ.dateIso}).`
      );
      return localDossier;
    } finally {
      setResearchLoading(false);
    }
  };

  const handleGenerateFullCarousel = async () => {
    if (!selectedGenOccurrence) return;
    const occ = selectedGenOccurrence;

    const existingSameYear = carousels.filter(
      (c) => c.eventYearKey === occ.occurrenceKey && c.status !== 'archived'
    );
    if (
      settings.preventDuplicatesPerEventYear &&
      existingSameYear.length > 0 &&
      !allowExplicitVersion
    ) {
      setErrorBanner(
        `A carousel already exists for ${occ.event.title} (${occ.targetYear}). Open it directly or check "Create explicit new version".`
      );
      return;
    }

    setGeneratingCarousel(true);
    setErrorBanner(null);
    setNoticeBanner(null);

    try {
      let dossier = activeDossier;
      if (!dossier || dossier.eventTitle !== occ.event.title) {
        setArtProgressText('Step 1/3 — Researching & verifying official Kazakhstan sources...');
        dossier = await runResearchForOccurrence(occ);
      }

      if (!dossier) {
        dossier = buildVerifiedFallbackDossier(occ);
      }

      setArtProgressText('Step 2/3 — Writing culturally accurate Kazakh & English carousel slides...');
      type CopySlideDraft = {
        slideRole: string;
        headline: string;
        englishBody: string;
        kazakhText: string;
        pronunciationGuide: string;
        russianText?: string;
        kazakhKeywordNote?: string;
        artPrompt: string;
        layoutMode: CulturalCarouselSlide['layoutMode'];
      };
      type CopyCarouselPayload = {
        slides: CopySlideDraft[];
        caption: string;
        hashtags: string;
        cta: string;
        altText: string;
        suggestedPublishDate: string;
      };
      let copyPayload: CopyCarouselPayload | null = null;
      let usedOfflineCopyTemplate = false;

      try {
        const headers = await getAdminAuthHeaders();
        const copyResp = await fetch('/api/cultural-studio/generate-carousel', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            eventTitle: occ.event.title,
            titleKazakh: occ.event.titleKazakh,
            dateIso: occ.dateIso,
            targetYear: occ.targetYear,
            anniversaryNumber: occ.anniversaryNumber,
            category: occ.event.category,
            officialStatus: occ.event.officialStatus,
            languageMode,
            artStyle,
            slideCountMode,
            requestedSlideCount: fixedSlideCount,
            researchDossier: dossier,
            customInstructions: customDirective,
          }),
        });
        const copyJson = (await copyResp.json()) as {
          carousel?: CopyCarouselPayload;
          message?: string;
        };
        if (copyResp.ok && copyJson.carousel && copyJson.carousel.slides?.length > 0) {
          copyPayload = copyJson.carousel;
        }
      } catch {
        // Fallback template below guarantees offline/quota continuity
      }

      if (!copyPayload) {
        usedOfflineCopyTemplate = true;
        const fallbackCount =
          slideCountMode === 'fixed'
            ? fixedSlideCount
            : occ.event.category === 'national_holiday' ||
              occ.event.category === 'historical_anniversary'
            ? 8
            : 6;
        copyPayload = buildStructuredTemplateCarousel({
          occurrence: occ,
          dossier,
          slideCount: fallbackCount,
          languageMode,
          artStyle,
          customDirective,
        });
      }

      const rawSlides = copyPayload.slides;
      setArtProgressText(
        `Step 3/3 — Composing ${rawSlides.length} unique 4:5 cultural backgrounds & vector art...`
      );

      const vectorConfigs = buildUniqueVectorSlideConfigsForCarousel({
        eventId: occ.event.id,
        eventTitle: occ.event.title,
        category: occ.event.category,
        targetYear: occ.targetYear,
        artStyle,
        historicalPeriod: occ.event.eventYear ? String(occ.event.eventYear) : undefined,
        slides: rawSlides,
      });

      const backdropPlan = buildAutoBackdropPlan({
        slug: occ.slug,
        title: occ.event.title,
        category: occ.event.category,
        slideCount: rawSlides.length,
        preset: visualPreset,
      });

      const slidesWithArt: CulturalCarouselSlide[] = rawSlides.map((s, i) => {
        const vectorCfg = vectorConfigs[i];
        const bgPlan = backdropPlan[i];
        const rendered = generateLocalVectorSlideArtwork({
          eventId: occ.event.id,
          eventTitle: occ.event.title,
          category: occ.event.category,
          targetYear: occ.targetYear,
          slideIndex: i,
          totalSlides: rawSlides.length,
          slideRole: s.slideRole,
          headline: s.headline,
          englishBody: s.englishBody,
          artStyle,
          artPrompt: s.artPrompt,
          vectorConfig: vectorCfg,
        });

        return {
          id: `slide_${i + 1}_${Date.now().toString(36).slice(-4)}`,
          order: i + 1,
          slideRole: s.slideRole,
          headline: s.headline,
          englishBody: s.englishBody,
          kazakhText: s.kazakhText,
          pronunciationGuide: s.pronunciationGuide,
          russianText: s.russianText || '',
          kazakhKeywordNote: s.kazakhKeywordNote || '',
          artPrompt: s.artPrompt,
          artStyle,
          layoutMode: s.layoutMode || 'editorial_frame',
          scrimOpacity: bgPlan.overlayOpacity,
          backdropMode: bgPlan.backdropMode,
          ...(bgPlan.backgroundImageUrl
            ? { backgroundImageUrl: bgPlan.backgroundImageUrl }
            : {}),
          cardOpacity: bgPlan.cardOpacity,
          overlayOpacity: bgPlan.overlayOpacity,
          cardTextMode: 'auto',
          fontScale: 1,
          imageDataUrl: rendered.imageDataUrl,
          artStatus: bgPlan.artStatus,
          artModelUsed:
            bgPlan.artStatus === 'curated_landmark'
              ? 'qazaqsha-curated-backdrop-4x5'
              : 'qazaqsha-local-vector-svg-v1',
          artErrorMessage: bgPlan.artErrorMessage,
          vectorConfig: rendered.vectorConfig,
        };
      });

      const nowMs = Date.now();
      const nextVersion = existingSameYear.length + 1;
      const newCarousel: CulturalCarouselRecord = {
        id: sanitizeId(`car_${occ.slug}_${occ.targetYear}_v${nextVersion}_${nowMs.toString().slice(-4)}`),
        eventId: occ.event.id,
        eventSlug: occ.slug,
        eventYearKey: buildCarouselEventYearKey(occ.slug, occ.targetYear),
        versionNumber: nextVersion,
        eventTitle: occ.event.title,
        eventDateIso: occ.dateIso,
        targetYear: occ.targetYear,
        anniversaryNumber: occ.anniversaryNumber,
        category: occ.event.category,
        officialStatus: occ.event.officialStatus,
        projectionStatus: dossier.projectionStatus || occ.projectionStatus,
        languageMode,
        artStyle,
        status: 'awaiting_approval',
        slides: slidesWithArt,
        caption: copyPayload.caption,
        hashtags: copyPayload.hashtags,
        cta: copyPayload.cta,
        altText: copyPayload.altText,
        suggestedPublishDate: copyPayload.suggestedPublishDate || occ.dateIso,
        researchDossier: dossier,
        qcChecklist: {
          datesAndOfficialStatusVerified: dossier.projectionStatus === 'confirmed',
          kazakhCyrillicVerified: false,
          historicalAccuracyVerified: false,
          sourcesReviewed: dossier.sources.length > 0,
          visualReadabilityChecked: false,
          adminApprovedForPublish: false,
        },
        notes: '',
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      };

      const saved = await saveCulturalCarouselToFirestore(newCarousel);
      setCarousels((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)]);
      setActiveCarouselId(saved.id);
      setActiveSlideIdx(0);
      setAllowExplicitVersion(false);
      setSection('approval');

      setNoticeBanner(
        usedOfflineCopyTemplate
          ? `Saved ${saved.slides.length}-slide carousel with ${saved.slides.length} unique 1080×1350 local vector illustrations (used local cultural copy template while text AI was unavailable).`
          : `Saved ${saved.slides.length}-slide carousel with ${saved.slides.length} unique 1080×1350 local vector illustrations to Publishing & Approval Centre.`
      );
    } catch (err) {
      setErrorBanner(formatStudioError(err, 'Carousel creation failed.'));
    } finally {
      setGeneratingCarousel(false);
      setArtProgressText(null);
    }
  };

  const updateActiveCarouselLocal = (updater: (cur: CulturalCarouselRecord) => CulturalCarouselRecord) => {
    if (!activeCarousel) return;
    setUndoStack((prev) => [...prev.slice(-14), activeCarousel]);
    setRedoStack([]);
    const updated = updater({ ...activeCarousel, updatedAtMs: Date.now() });
    setCarousels((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleUndoCarousel = () => {
    if (!activeCarousel || undoStack.length === 0) return;
    const prevRec = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, activeCarousel]);
    setCarousels((list) => list.map((c) => (c.id === prevRec.id ? prevRec : c)));
  };

  const handleRedoCarousel = () => {
    if (!activeCarousel || redoStack.length === 0) return;
    const nextRec = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, activeCarousel]);
    setCarousels((list) => list.map((c) => (c.id === nextRec.id ? nextRec : c)));
  };

  const handleSaveActiveCarousel = async (nextOverride?: CulturalCarouselRecord) => {
    const target = nextOverride || activeCarousel;
    if (!target) return;
    setSavingCarousel(true);
    setErrorBanner(null);
    try {
      const saved = await saveCulturalCarouselToFirestore(target);
      setCarousels((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
      setNoticeBanner(`Saved "${saved.eventTitle}" (${saved.status.replace('_', ' ')}).`);
    } catch (err) {
      setErrorBanner(formatStudioError(err, 'Could not save carousel changes.'));
    } finally {
      setSavingCarousel(false);
    }
  };

  const updateActiveSlideVectorComposition = (
    patch: Partial<CulturalVectorCompositionConfig>,
    nextArtStyle?: CulturalArtStyleId,
    persistImmediately = false
  ) => {
    if (!activeCarousel) return;
    const targetSlide = activeCarousel.slides[activeSlideIdx];
    if (!targetSlide) return;

    const effectiveStyle = nextArtStyle || targetSlide.artStyle || activeCarousel.artStyle;
    const baseCfg =
      targetSlide.vectorConfig ||
      buildDefaultVectorConfigForSlide({
        eventId: activeCarousel.eventId,
        eventTitle: activeCarousel.eventTitle,
        category: activeCarousel.category,
        targetYear: activeCarousel.targetYear,
        slideIndex: activeSlideIdx,
        slideRole: targetSlide.slideRole,
        headline: targetSlide.headline,
        englishBody: targetSlide.englishBody,
        artPrompt: targetSlide.artPrompt,
        artStyle: effectiveStyle,
      });

    const nextCfg: CulturalVectorCompositionConfig = {
      ...baseCfg,
      ...patch,
    };

    const rendered = generateLocalVectorSlideArtwork({
      eventId: activeCarousel.eventId,
      eventTitle: activeCarousel.eventTitle,
      category: activeCarousel.category,
      targetYear: activeCarousel.targetYear,
      slideIndex: activeSlideIdx,
      totalSlides: activeCarousel.slides.length,
      slideRole: targetSlide.slideRole,
      headline: targetSlide.headline,
      englishBody: targetSlide.englishBody,
      artStyle: effectiveStyle,
      artPrompt: targetSlide.artPrompt,
      vectorConfig: nextCfg,
    });

    const hasVectorPatch = Object.keys(patch).length > 0;
    const keepBackdrop = !hasVectorPatch && Boolean(targetSlide.backgroundImageUrl);

    const nextCarousel: CulturalCarouselRecord = {
      ...activeCarousel,
      updatedAtMs: Date.now(),
      slides: activeCarousel.slides.map((s, idx) =>
        idx === activeSlideIdx
          ? {
              ...s,
              artStyle: effectiveStyle,
              vectorConfig: rendered.vectorConfig,
              imageDataUrl: keepBackdrop ? s.imageDataUrl : rendered.imageDataUrl,
              ...(hasVectorPatch
                ? {
                    backgroundImageUrl: '',
                    backdropMode: 'auto_svg' as const,
                    artStatus: 'local_vector' as const,
                    artModelUsed: 'qazaqsha-local-vector-svg-v1',
                    artErrorMessage: '',
                  }
                : !keepBackdrop
                ? {
                    artStatus: 'local_vector' as const,
                    artModelUsed: 'qazaqsha-local-vector-svg-v1',
                    artErrorMessage: '',
                  }
                : {}),
            }
          : s
      ),
    };

    if (persistImmediately) {
      void handleSaveActiveCarousel(nextCarousel);
    } else {
      setUndoStack((prev) => [...prev.slice(-14), activeCarousel]);
      setRedoStack([]);
      setCarousels((prev) => prev.map((c) => (c.id === nextCarousel.id ? nextCarousel : c)));
    }
  };

  const handleApplyThemeToAllSlides = (themeId: CulturalArtStyleId) => {
    if (!activeCarousel) return;
    const nextCarousel: CulturalCarouselRecord = {
      ...activeCarousel,
      artStyle: themeId,
      updatedAtMs: Date.now(),
      slides: activeCarousel.slides.map((s, idx) => {
        if (s.artStatus === 'curated_landmark') {
          return { ...s, artStyle: themeId };
        }
        const rendered = generateLocalVectorSlideArtwork({
          eventId: activeCarousel.eventId,
          eventTitle: activeCarousel.eventTitle,
          category: activeCarousel.category,
          targetYear: activeCarousel.targetYear,
          slideIndex: idx,
          totalSlides: activeCarousel.slides.length,
          slideRole: s.slideRole,
          headline: s.headline,
          englishBody: s.englishBody,
          artStyle: themeId,
          artPrompt: s.artPrompt,
          vectorConfig: s.vectorConfig,
        });
        return {
          ...s,
          artStyle: themeId,
          vectorConfig: rendered.vectorConfig,
          imageDataUrl: rendered.imageDataUrl,
          artStatus: 'local_vector',
          artModelUsed: 'qazaqsha-local-vector-svg-v1',
          artErrorMessage: '',
        };
      }),
    };
    setUndoStack((prev) => [...prev.slice(-14), activeCarousel]);
    setRedoStack([]);
    setCarousels((prev) => prev.map((c) => (c.id === nextCarousel.id ? nextCarousel : c)));
    setNoticeBanner('Updated visual theme across all slides. Click Save Edits to persist.');
  };

  const handleRegenerateSingleSlideArt = async () => {
    if (!activeCarousel) return;
    const slide = activeCarousel.slides[activeSlideIdx];
    if (!slide) return;
    setRegenSlideBusy(true);
    setErrorBanner(null);
    try {
      const currentCfg =
        slide.vectorConfig ||
        buildDefaultVectorConfigForSlide({
          eventId: activeCarousel.eventId,
          eventTitle: activeCarousel.eventTitle,
          category: activeCarousel.category,
          targetYear: activeCarousel.targetYear,
          slideIndex: activeSlideIdx,
          slideRole: slide.slideRole,
          headline: slide.headline,
          englishBody: slide.englishBody,
          artPrompt: slide.artPrompt,
          artStyle: slide.artStyle,
        });

      const siblingMotifs = new Set(
        activeCarousel.slides
          .filter((_, idx) => idx !== activeSlideIdx)
          .map((s) => s.vectorConfig?.focalMotif)
          .filter(Boolean) as string[]
      );
      const familyPool = FAMILY_MOTIFS[currentCfg.family] || FAMILY_MOTIFS.kazakhstan_identity;
      const availableInFamily = familyPool.filter(
        (m) => m !== currentCfg.focalMotif && !siblingMotifs.has(m)
      );
      const curMotifIdx = Math.max(0, familyPool.indexOf(currentCfg.focalMotif));
      const nextMotif =
        availableInFamily[0] || familyPool[(curMotifIdx + 1) % familyPool.length];
      const curPlacementIdx = Math.max(0, PLACEMENT_ROTATION.indexOf(currentCfg.placement));
      const nextPlacement = PLACEMENT_ROTATION[(curPlacementIdx + 1) % PLACEMENT_ROTATION.length];
      const curOrnIdx = Math.max(0, ORNAMENT_ROTATION.indexOf(currentCfg.ornamentPlacement));
      const nextOrnament = ORNAMENT_ROTATION[(curOrnIdx + 1) % ORNAMENT_ROTATION.length];
      const curBgIdx = Math.max(0, BG_VARIANT_ROTATION.indexOf(currentCfg.backgroundVariant));
      const nextBg = BG_VARIANT_ROTATION[(curBgIdx + 1) % BG_VARIANT_ROTATION.length];

      const nextCfg: CulturalVectorCompositionConfig = {
        ...currentCfg,
        focalMotif: nextMotif,
        placement: nextPlacement,
        ornamentPlacement: nextOrnament,
        backgroundVariant: nextBg,
        variationSeed: (currentCfg.variationSeed + 137) % 10000,
      };

      const rendered = generateLocalVectorSlideArtwork({
        eventId: activeCarousel.eventId,
        eventTitle: activeCarousel.eventTitle,
        category: activeCarousel.category,
        targetYear: activeCarousel.targetYear,
        slideIndex: activeSlideIdx,
        totalSlides: activeCarousel.slides.length,
        slideRole: slide.slideRole,
        headline: slide.headline,
        englishBody: slide.englishBody,
        artStyle: slide.artStyle,
        artPrompt: slide.artPrompt,
        vectorConfig: nextCfg,
      });

      const nextCarousel: CulturalCarouselRecord = {
        ...activeCarousel,
        updatedAtMs: Date.now(),
        slides: activeCarousel.slides.map((s, idx) =>
          idx === activeSlideIdx
            ? {
                ...s,
                backgroundImageUrl: '',
                backdropMode: 'auto_svg',
                vectorConfig: rendered.vectorConfig,
                imageDataUrl: rendered.imageDataUrl,
                artStatus: 'local_vector',
                artModelUsed: 'qazaqsha-local-vector-svg-v1',
                artErrorMessage: '',
              }
            : s
        ),
      };
      await handleSaveActiveCarousel(nextCarousel);
      setNoticeBanner(
        `Regenerated Slide ${activeSlideIdx + 1} composition locally without altering other slides.`
      );
    } finally {
      setRegenSlideBusy(false);
    }
  };

  const handleRegenerateCaption = async () => {
    if (!activeCarousel) return;
    setRegenCaptionBusy(true);
    setErrorBanner(null);
    try {
      const headers = await getAdminAuthHeaders();
      const summary = activeCarousel.slides
        .map((s, idx) => `${idx + 1}. ${s.headline} — ${s.kazakhText} (${s.englishBody})`)
        .join('\n');
      const resp = await fetch('/api/cultural-studio/regenerate-caption', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          eventTitle: activeCarousel.eventTitle,
          dateIso: activeCarousel.eventDateIso,
          languageMode: activeCarousel.languageMode,
          slidesSummary: summary,
        }),
      });
      const json = (await resp.json()) as {
        updated?: { caption: string; hashtags: string; cta: string; altText: string };
        message?: string;
      };
      if (resp.ok && json.updated) {
        const nextCarousel: CulturalCarouselRecord = {
          ...activeCarousel,
          caption: json.updated.caption,
          hashtags: json.updated.hashtags,
          cta: json.updated.cta,
          altText: json.updated.altText,
          updatedAtMs: Date.now(),
        };
        await handleSaveActiveCarousel(nextCarousel);
        return;
      }

      // Free-tier / offline safe local assembly fallback
      const firstKazakh = activeCarousel.slides[0]?.kazakhText || activeCarousel.eventTitle;
      const cleanTag = activeCarousel.eventTitle.replace(/[^a-zA-Z0-9]+/g, '');
      const localCaption = [
        `${activeCarousel.eventTitle} (${activeCarousel.eventDateIso})`,
        '',
        activeCarousel.slides[1]?.englishBody || activeCarousel.slides[0]?.englishBody || '',
        '',
        `Say It the Kazakh Way: "${firstKazakh}"`,
      ]
        .filter(Boolean)
        .join('\n');
      await handleSaveActiveCarousel({
        ...activeCarousel,
        caption: localCaption,
        hashtags: `#Qazaqsha #Kazakhstan #${cleanTag} #LearnKazakh #KazakhCulture #SayItTheKazakhWay`,
        cta: 'Save this carousel for your Kazakh learning notes and share with a friend.',
        updatedAtMs: Date.now(),
      });
      setNoticeBanner('Reassembled Instagram caption locally from current slides.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Caption regeneration failed.');
    } finally {
      setRegenCaptionBusy(false);
    }
  };

  const handleTransitionWorkflow = async (
    carousel: CulturalCarouselRecord,
    nextStatus: CulturalCarouselWorkflowStatus
  ) => {
    if (nextStatus === 'approved' || nextStatus === 'published') {
      if (
        settings.requireAuthoritativeSources &&
        (!carousel.researchDossier?.sources?.length || !carousel.qcChecklist.adminApprovedForPublish)
      ) {
        setErrorBanner(
          'Explicit confirmation required: tick "Admin Verified & Approved for Publishing" and verify sources before approving.'
        );
        return;
      }
    }
    const nowMs = Date.now();
    const nextRecord: CulturalCarouselRecord = {
      ...carousel,
      status: nextStatus,
      ...(nextStatus === 'approved'
        ? { approvedByEmail: auth.currentUser?.email || 'admin', approvedAtMs: nowMs }
        : {}),
      ...(nextStatus === 'published' ? { publishedAtMs: nowMs } : {}),
      updatedAtMs: nowMs,
    };
    await handleSaveActiveCarousel(nextRecord);
  };

  const handleSaveEvent = async (ev: CulturalEvent) => {
    setErrorBanner(null);
    try {
      await saveCulturalEventToFirestore(ev);
      setEvents((prev) => {
        const without = prev.filter((x) => x.id !== ev.id);
        return [...without, ev];
      });
      setNoticeBanner(`Saved "${ev.title}" to Kazakhstan Cultural Calendar.`);
    } catch (err) {
      setErrorBanner(formatStudioError(err, 'Failed to save event.'));
      throw err;
    }
  };

  const handleReverifyEventInSources = async (ev: CulturalEvent) => {
    setVerifyingEventId(ev.id);
    setErrorBanner(null);
    try {
      const occ =
        selectableOccurrences.find((o) => o.eventId === ev.id) ||
        resolveUpcomingOccurrences([ev], carousels, settings, 400, new Date(), true)[0];
      if (!occ) {
        throw new Error('Could not resolve an upcoming date instance for this event.');
      }
      const dossier = await runResearchForOccurrence(occ);
      const updatedEv: CulturalEvent = {
        ...ev,
        historicalContext: dossier.historicalBreakdown,
        sources: dossier.sources,
        uncertainFields: dossier.uncertaintyFlags,
        updatedAtMs: Date.now(),
      };
      await saveCulturalEventToFirestore(updatedEv);
      setEvents((prev) => prev.map((x) => (x.id === updatedEv.id ? updatedEv : x)));
    } catch (err) {
      setErrorBanner(formatStudioError(err, 'Verification failed.'));
    } finally {
      setVerifyingEventId(null);
    }
  };

  const handleAddManualSourceToEvent = async (
    ev: CulturalEvent,
    src: { title: string; url: string; authority: string }
  ) => {
    const cleanUrl = src.url.trim();
    const existing = ev.sources || [];
    const nextSources = [
      ...existing.filter((s) => s.url !== cleanUrl),
      {
        title: src.title.trim(),
        url: cleanUrl,
        authority: src.authority.trim(),
        verifiedAt: new Date().toISOString(),
      },
    ];
    const updatedEv: CulturalEvent = {
      ...ev,
      sources: nextSources,
      updatedAtMs: Date.now(),
    };
    setErrorBanner(null);
    try {
      await saveCulturalEventToFirestore(updatedEv);
      setEvents((prev) => prev.map((x) => (x.id === updatedEv.id ? updatedEv : x)));
      setNoticeBanner(`Attached source "${src.title}" to ${ev.title}.`);
    } catch (err) {
      setErrorBanner(formatStudioError(err, 'Could not attach source.'));
    }
  };

  const activeSlide = activeCarousel?.slides[activeSlideIdx] || null;

  return (
    <div className="space-y-6">
      {/* Editorial Studio Banner */}
      <div className="rounded-2xl border border-[#C4A063]/60 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono-data uppercase tracking-wider text-[#9B7845] font-bold">
              Qazaqsha Cultural Calendar &amp; Celebration Studio · Say It the Kazakh Way
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F2447] font-serif">
              Kazakhstan National, Historical &amp; International Cultural Content Studio
            </h2>
            <p className="text-xs text-slate-600 max-w-3xl">
              Automatic detection in <strong>Asia/Almaty</strong> time ({getAlmatyTimeLabel()}), Google Search source verification, dynamic historical anniversaries, Kazakh Cyrillic accuracy, bespoke 4:5 line-art carousels, ZIP &amp; PDF exports, and strict human approval control.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="rounded-lg border border-[#E2DDD0] bg-[#FAF4E8] px-3 py-2 tabular-nums">
              <span className="text-slate-500">Lead-Time Queue: </span>
              <strong className="text-[#173F35]">{automationLeadQueue.length} due</strong>
            </div>
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
          </div>
        </div>

        {/* 8-Subsection Navigation */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5 pt-2 border-t border-slate-100">
          {SECTION_TABS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#173F35] border-[#173F35] text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-[#FAF4E8]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#E7D8BE]' : 'text-[#9B7845]'}`} />
                <span className="text-[11px] font-bold leading-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Notices & Alerts */}
      {errorBanner && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-900 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-700" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {noticeBanner && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-950 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            <span>{noticeBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setNoticeBanner(null)}
            className="font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Active Subsection Content */}
      {section === 'calendar' && (
        <CulturalCalendarView
          events={events}
          carousels={carousels}
          settings={settings}
          onStartGenerate={(occ) => {
            setSelectedGenOccKey(occ.occurrenceKey);
            setArtStyle(selectDefaultThemeForEvent(occ.event.category, occ.slug, occ.event.title));
            setActiveDossier(null);
            setSection('generator');
          }}
          onOpenCarousel={(id) => {
            setActiveCarouselId(id);
            setActiveSlideIdx(0);
            setSection('approval');
          }}
          onEditEvent={(ev) => {
            setEditingEvent(ev);
            setEventModalOpen(true);
          }}
          onAddEvent={() => {
            setEditingEvent(null);
            setEventModalOpen(true);
          }}
        />
      )}

      {section === 'upcoming' && (
        <UpcomingCelebrationsView
          events={events}
          carousels={carousels}
          settings={settings}
          onStartGenerate={(occ) => {
            setSelectedGenOccKey(occ.occurrenceKey);
            setArtStyle(selectDefaultThemeForEvent(occ.event.category, occ.slug, occ.event.title));
            setActiveDossier(null);
            setSection('generator');
          }}
          onOpenCarousel={(id) => {
            setActiveCarouselId(id);
            setActiveSlideIdx(0);
            setSection('approval');
          }}
        />
      )}

      {section === 'generator' && (
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Left Configuration Column */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-xs">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0F2447] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#9B7845]" />
                <span>AI Carousel Generator (4:5 Portrait)</span>
              </h3>
              <p className="text-slate-500 mt-0.5">
                Step 1 researches &amp; verifies facts via Google Search. Step 2 generates adaptive 5–10 slide copy &amp; per-slide artwork.
              </p>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">
                Select Cultural Holiday / Historical Anniversary
              </label>
              <select
                value={selectedGenOccKey}
                onChange={(e) => {
                  const key = e.target.value;
                  setSelectedGenOccKey(key);
                  setActiveDossier(null);
                  const found = selectableOccurrences.find((o) => o.occurrenceKey === key);
                  if (found) {
                    setArtStyle(
                      selectDefaultThemeForEvent(
                        found.event.category,
                        found.slug,
                        found.event.title
                      )
                    );
                  }
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold"
              >
                {selectableOccurrences.map((o) => (
                  <option key={o.occurrenceKey} value={o.occurrenceKey}>
                    {o.dateIso} — {o.event.title}
                    {o.anniversaryNumber ? ` (${formatOrdinal(o.anniversaryNumber)})` : ''}
                    {o.existingCarouselId ? ' [Saved]' : ''}
                  </option>
                ))}
              </select>
            </div>

            {selectedGenOccurrence?.existingCarouselId && settings.preventDuplicatesPerEventYear && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2 text-amber-950">
                <div className="font-bold">
                  Duplicate Guard Active for {selectedGenOccurrence.occurrenceKey}
                </div>
                <p>
                  A carousel already exists ({selectedGenOccurrence.existingCarouselStatus}). You can inspect it directly or explicitly allow a new version.
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCarouselId(selectedGenOccurrence.existingCarouselId!);
                      setSection('approval');
                    }}
                    className="px-3 py-1 rounded bg-[#0F2447] text-white font-bold cursor-pointer"
                  >
                    Open Existing Carousel
                  </button>
                  <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowExplicitVersion}
                      onChange={(e) => setAllowExplicitVersion(e.target.checked)}
                    />
                    <span>Create explicit new version</span>
                  </label>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Slide Count</label>
                <select
                  value={slideCountMode === 'auto' ? 'auto' : String(fixedSlideCount)}
                  onChange={(e) => {
                    if (e.target.value === 'auto') {
                      setSlideCountMode('auto');
                    } else {
                      setSlideCountMode('fixed');
                      setFixedSlideCount(Number(e.target.value));
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                >
                  <option value="auto">Auto-adapt (6–9 slides)</option>
                  {[5, 6, 7, 8, 9, 10].map((n) => (
                    <option key={n} value={String(n)}>
                      {n} Slides (Exact)
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Language Mode</label>
                <select
                  value={languageMode}
                  onChange={(e) => setLanguageMode(e.target.value as CulturalLanguageMode)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                >
                  <option value="en_kk">Bilingual (EN + Қазақша)</option>
                  <option value="en">English + Kazakh Focus</option>
                  <option value="kk">Kazakh Primary (Қазақша)</option>
                  <option value="ru">Russian + Kazakh Heritage</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="font-semibold text-slate-700 block">
                Qazaqsha Visual Design Theme
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {PRIMARY_DESIGN_THEME_OPTIONS.map((t) => {
                  const spec = DESIGN_THEMES[t.id];
                  const active = artStyle === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setArtStyle(t.id)}
                      className={`text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#173F35] bg-[#F5F5F0] ring-1 ring-[#173F35]'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-1 mb-1">
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-black/10"
                          style={{ backgroundColor: spec.headerBg }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-black/10"
                          style={{ backgroundColor: spec.bgTop }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-black/10"
                          style={{ backgroundColor: spec.gold }}
                        />
                      </div>
                      <div className="text-[11px] font-bold text-[#0F2447] truncate">
                        {spec.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">
                Background Photography &amp; Visual Style
              </label>
              <select
                value={visualPreset}
                onChange={(e) => setVisualPreset(e.target.value as CulturalGeneratorVisualPreset)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-[#173F35]"
              >
                <option value="instagram_mix">
                  Instagram Style Mix (Kazakhstan Photos + Landmarks + Frosted Card)
                </option>
                <option value="local_vector_only">
                  Pure Local Vector Illustration Pack (1080×1350 SVG)
                </option>
                {PHOTO_BACKDROP_OPTIONS.map((p) => (
                  <option key={p.ref} value={p.ref}>
                    Full-Bleed Photo: {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">
                Editorial Angle / Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={customDirective}
                onChange={(e) => setCustomDirective(e.target.value)}
                placeholder="e.g. Highlight Akhmet Baitursynuly's linguistic legacy and include beginner pronunciation cues..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                disabled={researchLoading || !selectedGenOccurrence}
                onClick={() =>
                  selectedGenOccurrence && void runResearchForOccurrence(selectedGenOccurrence)
                }
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#0F2447] text-[#0F2447] font-bold hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{researchLoading ? 'Researching...' : '1. Research & Verify'}</span>
              </button>

              <button
                type="button"
                disabled={generatingCarousel || !selectedGenOccurrence}
                onClick={() => void handleGenerateFullCarousel()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white font-bold cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{generatingCarousel ? 'Generating...' : '2. Build Full 4:5 Carousel'}</span>
              </button>
            </div>

            {artProgressText && (
              <div className="rounded-lg bg-[#FAF4E8] border border-[#C4A063] px-3 py-2.5 text-[#0F2447] font-semibold">
                {artProgressText}
              </div>
            )}
          </div>

          {/* Right Live Research Dossier Inspector */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-xs">
            <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-mono-data uppercase text-[#9B7845] font-bold">
                  Verified Cultural &amp; Historical Dossier
                </div>
                <h4 className="text-base font-bold text-[#0F2447]">
                  {activeDossier?.eventTitle || selectedGenOccurrence?.event.title}
                </h4>
              </div>
              {selectedGenOccurrence && (
                <span className="font-mono-data font-bold text-[#173F35] tabular-nums">
                  {selectedGenOccurrence.dateIso}
                </span>
              )}
            </div>

            {activeDossier ? (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className="px-2.5 py-1 rounded bg-[#173F35] text-white font-bold">
                    {activeDossier.officialStatusLabel}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded font-bold uppercase ${
                      activeDossier.projectionStatus === 'confirmed'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-900 border border-amber-200'
                    }`}
                  >
                    Date: {activeDossier.projectionStatus}
                  </span>
                </div>

                {activeDossier.uncertaintyFlags?.length > 0 && (
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-amber-950">
                    <strong>Verification Alert:</strong> {activeDossier.uncertaintyFlags.join(' · ')}
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="font-bold text-[#0F2447] mb-1">What Happened</div>
                    <p className="text-slate-600">{activeDossier.historicalBreakdown.whatHappened}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="font-bold text-[#0F2447] mb-1">Why It Mattered &amp; Meaning Today</div>
                    <p className="text-slate-600">{activeDossier.historicalBreakdown.meaningToday}</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="font-bold text-[#0F2447]">Key Kazakh Vocabulary Selected</div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {activeDossier.keyKazakhVocabulary.slice(0, 6).map((v, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-200 bg-[#FAF4E8]/50 px-3 py-2"
                      >
                        <div className="font-bold text-[#173F35]">{v.kazakh}</div>
                        <div className="font-mono-data text-[10.5px] text-[#9B7845]">{v.translit}</div>
                        <div className="text-slate-600">{v.english}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="text-[11px] text-slate-500">
                  Grounded Sources Attached: <strong>{activeDossier.sources.length}</strong> (view full links in Section 7: Sources &amp; Fact Verification)
                </div>
              </div>
            ) : (
              <div className="py-12 text-center space-y-2 text-slate-500">
                <p>
                  Click <strong>1. Research &amp; Verify</strong> to fetch live grounded historical facts, Kazakh vocabulary, and official citations before drafting, or click <strong>2. Build Full 4:5 Carousel</strong> to run the entire pipeline automatically.
                </p>
                {selectedGenOccurrence?.anniversaryLabel && (
                  <p className="font-mono-data font-bold text-[#9B7845]">
                    Dynamic Anniversary Ready: {selectedGenOccurrence.anniversaryLabel}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'anniversaries' && (
        <HistoricalAnniversariesView
          events={events}
          onAddCustom={() => {
            setEditingEvent(null);
            setEventModalOpen(true);
          }}
          onEditEvent={(ev) => {
            setEditingEvent(ev);
            setEventModalOpen(true);
          }}
          onToggleEnable={async (ev) => {
            try {
              await handleSaveEvent({ ...ev, enabled: !ev.enabled, updatedAtMs: Date.now() });
            } catch {
              // Error banner handled by handleSaveEvent
            }
          }}
          onDeleteCustom={async (id) => {
            setErrorBanner(null);
            try {
              await deleteCulturalEventFromFirestore(id);
              setEvents((prev) => prev.filter((e) => e.id !== id));
              setNoticeBanner('Deleted custom cultural event.');
            } catch (err) {
              setErrorBanner(formatStudioError(err, 'Failed to delete cultural event.'));
            }
          }}
          onGenerateForEvent={(ev, yr) => {
            const key = buildCarouselEventYearKey(ev.slug, yr);
            setSelectedGenOccKey(key);
            setArtStyle(selectDefaultThemeForEvent(ev.category, ev.slug, ev.title));
            setActiveDossier(null);
            setSection('generator');
          }}
        />
      )}

      {section === 'library' && (
        <GeneratedLibraryView
          carousels={carousels}
          onOpenCarousel={(id) => {
            setActiveCarouselId(id);
            setActiveSlideIdx(0);
            setSection('approval');
          }}
          onUpdateStatus={handleTransitionWorkflow}
          onDeleteCarousel={async (id) => {
            setErrorBanner(null);
            try {
              await deleteCulturalCarouselFromFirestore(id);
              setCarousels((prev) => prev.filter((c) => c.id !== id));
              if (activeCarouselId === id) setActiveCarouselId('');
              setNoticeBanner('Deleted carousel from library.');
            } catch (err) {
              setErrorBanner(formatStudioError(err, 'Failed to delete carousel.'));
            }
          }}
        />
      )}

      {section === 'approval' && (
        <div className="space-y-5">
          {!activeCarousel ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
              No cultural carousel selected yet. Pick a celebration in Upcoming Celebrations or generate one in AI Carousel Generator.
            </div>
          ) : (
            <div className="grid xl:grid-cols-12 gap-6 items-start">
              {/* Left: Live 4:5 Slide Preview + PNG/ZIP/PDF Exports */}
              <div className="xl:col-span-5 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-2 text-xs">
                  <select
                    value={activeCarousel.id}
                    onChange={(e) => {
                      setActiveCarouselId(e.target.value);
                      setActiveSlideIdx(0);
                    }}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-[#0F2447]"
                  >
                    {carousels.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.eventDateIso} · {c.eventTitle} ({c.status})
                      </option>
                    ))}
                  </select>
                </div>

                <CulturalSlideCanvasPreview
                  carousel={activeCarousel}
                  slideIndex={activeSlideIdx}
                  onSelectSlide={setActiveSlideIdx}
                  assetVersion={customStudioAssets.length}
                />
              </div>

              {/* Right: Full Slide Studio, Caption Editor & Approval Gate */}
              <div className="xl:col-span-7 space-y-5 text-xs">
                {/* Explicit Workflow Gate Bar */}
                <div className="rounded-xl border border-[#C4A063] bg-white p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-mono-data uppercase text-[#9B7845] font-bold">
                        Approval Status: {activeCarousel.status.replace('_', ' ').toUpperCase()} · Date:{' '}
                        {activeCarousel.projectionStatus.toUpperCase()}
                      </div>
                      <h4 className="text-base font-bold text-[#0F2447]">
                        {activeCarousel.eventTitle}
                        {activeCarousel.anniversaryNumber
                          ? ` — ${formatOrdinal(activeCarousel.anniversaryNumber)} Anniversary`
                          : ''}
                      </h4>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={savingCarousel}
                        onClick={() => void handleSaveActiveCarousel()}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 bg-white font-bold hover:bg-slate-50 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingCarousel ? 'Saving...' : 'Save Edits'}</span>
                      </button>

                      {activeCarousel.status !== 'approved' && activeCarousel.status !== 'published' && (
                        <button
                          type="button"
                          disabled={savingCarousel}
                          onClick={() => void handleTransitionWorkflow(activeCarousel, 'approved')}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve Carousel</span>
                        </button>
                      )}

                      {activeCarousel.status === 'approved' && (
                        <button
                          type="button"
                          disabled={savingCarousel}
                          onClick={() => void handleTransitionWorkflow(activeCarousel, 'published')}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white font-bold cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Mark Published</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* QC Sign-Off Checkboxes */}
                  <div className="grid sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                    {(
                      [
                        ['datesAndOfficialStatusVerified', 'Dates & official status verified'],
                        ['kazakhCyrillicVerified', 'Kazakh Cyrillic accurate'],
                        ['adminApprovedForPublish', 'Admin approved for publish'],
                      ] as const
                    ).map(([k, label]) => (
                      <label key={k} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={activeCarousel.qcChecklist[k]}
                          onChange={(e) =>
                            updateActiveCarouselLocal((cur) => ({
                              ...cur,
                              qcChecklist: { ...cur.qcChecklist, [k]: e.target.checked },
                            }))
                          }
                        />
                        <span className="font-semibold text-slate-700">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Slide Editor */}
                {activeSlide && (
                  <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
                    {/* Top Slide Toolbar: Undo/Redo + Add/Duplicate/Remove + Drag Chips */}
                    <div className="space-y-3 border-b border-slate-100 pb-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-sm text-[#0F2447] mr-1">
                            Slide {activeSlideIdx + 1} Studio ({activeSlide.slideRole})
                          </span>
                          <button
                            type="button"
                            disabled={undoStack.length === 0}
                            onClick={handleUndoCarousel}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            <Undo2 className="w-3 h-3" />
                            <span>Undo</span>
                          </button>
                          <button
                            type="button"
                            disabled={redoStack.length === 0}
                            onClick={handleRedoCarousel}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            <Redo2 className="w-3 h-3" />
                            <span>Redo</span>
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={activeSlideIdx <= 0}
                            onClick={() => {
                              const idx = activeSlideIdx;
                              updateActiveCarouselLocal((cur) => {
                                const arr = [...cur.slides];
                                [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                                return { ...cur, slides: arr.map((s, i) => ({ ...s, order: i + 1 })) };
                              });
                              setActiveSlideIdx(idx - 1);
                            }}
                            title="Move slide earlier"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={activeSlideIdx >= activeCarousel.slides.length - 1}
                            onClick={() => {
                              const idx = activeSlideIdx;
                              updateActiveCarouselLocal((cur) => {
                                const arr = [...cur.slides];
                                [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
                                return { ...cur, slides: arr.map((s, i) => ({ ...s, order: i + 1 })) };
                              });
                              setActiveSlideIdx(idx + 1);
                            }}
                            title="Move slide later"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={activeCarousel.slides.length >= 10}
                            onClick={() => {
                              const copy: CulturalCarouselSlide = {
                                ...activeSlide,
                                id: `slide_copy_${Date.now().toString(36)}`,
                              };
                              updateActiveCarouselLocal((cur) => {
                                const arr = [...cur.slides];
                                arr.splice(activeSlideIdx + 1, 0, copy);
                                return {
                                  ...cur,
                                  slides: arr.map((s, i) => ({ ...s, order: i + 1 })),
                                };
                              });
                              setActiveSlideIdx(activeSlideIdx + 1);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-semibold disabled:opacity-40 cursor-pointer whitespace-nowrap"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Duplicate</span>
                          </button>
                          <button
                            type="button"
                            disabled={activeCarousel.slides.length >= 10}
                            onClick={() => {
                              const nextIdx = activeCarousel.slides.length;
                              const vectorCfg = buildDefaultVectorConfigForSlide({
                                eventId: activeCarousel.eventId,
                                eventTitle: activeCarousel.eventTitle,
                                category: activeCarousel.category,
                                targetYear: activeCarousel.targetYear,
                                slideIndex: nextIdx,
                                slideRole: 'Cultural Takeaway',
                                headline: 'Key Cultural Reflection',
                                englishBody: 'Add your concise editorial explanation here.',
                                artStyle: activeCarousel.artStyle,
                              });
                              const rendered = generateLocalVectorSlideArtwork({
                                eventId: activeCarousel.eventId,
                                eventTitle: activeCarousel.eventTitle,
                                category: activeCarousel.category,
                                targetYear: activeCarousel.targetYear,
                                slideIndex: nextIdx,
                                totalSlides: nextIdx + 1,
                                slideRole: 'Cultural Takeaway',
                                headline: 'Key Cultural Reflection',
                                englishBody: 'Add your concise editorial explanation here.',
                                artStyle: activeCarousel.artStyle,
                                vectorConfig: vectorCfg,
                              });
                              const newSlide: CulturalCarouselSlide = {
                                id: `slide_${Date.now().toString(36)}`,
                                order: nextIdx + 1,
                                slideRole: 'Cultural Takeaway',
                                headline: 'Key Cultural Reflection',
                                englishBody: 'Add your concise editorial explanation here.',
                                kazakhText: 'Мәдениет — халықтың жаны',
                                pronunciationGuide: 'ma-de-ni-yet — kha-lyq-tyng zha-ny',
                                artPrompt: 'Minimalist Kazakh geometric ornament framed over steppe hills',
                                artStyle: activeCarousel.artStyle,
                                layoutMode: 'editorial_frame',
                                scrimOpacity: 0.42,
                                backdropMode: activeSlide.backdropMode || 'full_bleed',
                                ...(activeSlide.backgroundImageUrl
                                  ? { backgroundImageUrl: activeSlide.backgroundImageUrl }
                                  : {}),
                                cardOpacity: activeSlide.cardOpacity ?? 0.9,
                                overlayOpacity: activeSlide.overlayOpacity ?? 0.42,
                                cardTextMode: activeSlide.cardTextMode || 'auto',
                                fontScale: activeSlide.fontScale || 1,
                                artStatus: activeSlide.backgroundImageUrl ? 'curated_landmark' : 'local_vector',
                                artModelUsed: activeSlide.backgroundImageUrl
                                  ? 'qazaqsha-curated-backdrop-4x5'
                                  : 'qazaqsha-local-vector-svg-v1',
                                artErrorMessage: '',
                                vectorConfig: rendered.vectorConfig,
                                imageDataUrl: rendered.imageDataUrl,
                              };
                              updateActiveCarouselLocal((cur) => ({
                                ...cur,
                                slides: [...cur.slides, newSlide],
                              }));
                              setActiveSlideIdx(activeCarousel.slides.length);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#173F35] text-white font-semibold disabled:opacity-40 cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Slide</span>
                          </button>
                          <button
                            type="button"
                            disabled={activeCarousel.slides.length <= 2}
                            onClick={() => {
                              const idx = activeSlideIdx;
                              updateActiveCarouselLocal((cur) => ({
                                ...cur,
                                slides: cur.slides
                                  .filter((_, i) => i !== idx)
                                  .map((s, i) => ({ ...s, order: i + 1 })),
                              }));
                              setActiveSlideIdx(Math.max(0, idx - 1));
                            }}
                            className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-40 cursor-pointer"
                            title="Remove slide"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Draggable Slide Chips */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {activeCarousel.slides.map((s, idx) => (
                          <div
                            key={s.id || idx}
                            draggable
                            onDragStart={() => setDragSlideIdx(idx)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (dragSlideIdx !== null && dragSlideIdx !== idx) {
                                updateActiveCarouselLocal((cur) => {
                                  const arr = [...cur.slides];
                                  const [moved] = arr.splice(dragSlideIdx, 1);
                                  arr.splice(idx, 0, moved);
                                  return {
                                    ...cur,
                                    slides: arr.map((item, i) => ({ ...item, order: i + 1 })),
                                  };
                                });
                                setActiveSlideIdx(idx);
                              }
                              setDragSlideIdx(null);
                            }}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-grab select-none ${
                              idx === activeSlideIdx
                                ? 'bg-[#173F35] text-white border-[#173F35]'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setActiveSlideIdx(idx)}
                              className="cursor-pointer tabular-nums"
                            >
                              {idx + 1}. {s.headline.slice(0, 18)}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Visual Design Theme Quick Swatches */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0F2447]">
                          Visual Theme Palette ({DESIGN_THEMES[activeSlide.artStyle]?.label || activeSlide.artStyle})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleApplyThemeToAllSlides(activeSlide.artStyle)}
                          className="text-[11px] font-bold text-[#9B7845] hover:underline cursor-pointer"
                        >
                          Apply theme to all slides
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {PRIMARY_DESIGN_THEME_OPTIONS.map((t) => {
                          const spec = DESIGN_THEMES[t.id];
                          const isSelected = activeSlide.artStyle === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => updateActiveSlideVectorComposition({}, t.id, false)}
                              className={`text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-[#173F35] bg-[#F5F5F0] ring-1 ring-[#173F35]'
                                  : 'border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center gap-1 mb-1">
                                <span
                                  className="w-3.5 h-3.5 rounded-sm border border-black/10"
                                  style={{ backgroundColor: spec.headerBg }}
                                />
                                <span
                                  className="w-3.5 h-3.5 rounded-sm border border-black/10"
                                  style={{ backgroundColor: spec.bgTop }}
                                />
                                <span
                                  className="w-3.5 h-3.5 rounded-sm border border-black/10"
                                  style={{ backgroundColor: spec.gold }}
                                />
                              </div>
                              <div className="text-[11px] font-bold text-[#0F2447] truncate">
                                {spec.label}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Slide Text Content Inputs */}
                    <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700 block">Slide Headline</label>
                        <input
                          type="text"
                          value={activeSlide.headline}
                          onChange={(e) =>
                            updateActiveCarouselLocal((cur) => ({
                              ...cur,
                              slides: cur.slides.map((s, i) =>
                                i === activeSlideIdx ? { ...s, headline: e.target.value } : s
                              ),
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-semibold"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700 block">
                          Kazakh Cyrillic Phrase
                        </label>
                        <input
                          type="text"
                          value={activeSlide.kazakhText}
                          onChange={(e) =>
                            updateActiveCarouselLocal((cur) => ({
                              ...cur,
                              slides: cur.slides.map((s, i) =>
                                i === activeSlideIdx ? { ...s, kazakhText: e.target.value } : s
                              ),
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-bold text-[#173F35]"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700 block">
                          Pronunciation Guide
                        </label>
                        <input
                          type="text"
                          value={activeSlide.pronunciationGuide}
                          onChange={(e) =>
                            updateActiveCarouselLocal((cur) => ({
                              ...cur,
                              slides: cur.slides.map((s, i) =>
                                i === activeSlideIdx
                                  ? { ...s, pronunciationGuide: e.target.value }
                                  : s
                              ),
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-data"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700 block">
                          Lower Cultural / Sound Focus Note (Optional)
                        </label>
                        <input
                          type="text"
                          value={activeSlide.kazakhKeywordNote || ''}
                          placeholder="Auto-highlights Kazakh sounds (Ә, Қ, Ө, Ң) if blank"
                          onChange={(e) =>
                            updateActiveCarouselLocal((cur) => ({
                              ...cur,
                              slides: cur.slides.map((s, i) =>
                                i === activeSlideIdx
                                  ? { ...s, kazakhKeywordNote: e.target.value }
                                  : s
                              ),
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700 block">
                        English / Main Narrative Body
                      </label>
                      <textarea
                        rows={3}
                        value={activeSlide.englishBody}
                        onChange={(e) =>
                          updateActiveCarouselLocal((cur) => ({
                            ...cur,
                            slides: cur.slides.map((s, i) =>
                              i === activeSlideIdx ? { ...s, englishBody: e.target.value } : s
                            ),
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>

                    {/* Instagram-Grade Backdrop, Glass Card Opacity, Dimming & Typography Studio */}
                    {(() => {
                      const hasBackdrop =
                        Boolean(activeSlide.backgroundImageUrl) ||
                        activeSlide.artStatus === 'curated_landmark';
                      const activeBackdropMode: CulturalBackdropMode =
                        activeSlide.backdropMode || (hasBackdrop ? 'full_bleed' : 'auto_svg');
                      const currentCardOpacity =
                        typeof activeSlide.cardOpacity === 'number'
                          ? activeSlide.cardOpacity
                          : activeBackdropMode === 'full_bleed'
                          ? 0.9
                          : 0.94;
                      const currentOverlay =
                        typeof activeSlide.overlayOpacity === 'number'
                          ? activeSlide.overlayOpacity
                          : activeSlide.scrimOpacity ?? 0.42;
                      const currentFontScale =
                        typeof activeSlide.fontScale === 'number' ? activeSlide.fontScale : 1;

                      const filteredBackdrops = allBackdropOptions.filter((b) =>
                        backdropGroupFilter === 'all' ? true : b.group === backdropGroupFilter
                      );

                      const patchActiveSlideStyle = (patch: Partial<CulturalCarouselSlide>) => {
                        updateActiveCarouselLocal((cur) => ({
                          ...cur,
                          slides: cur.slides.map((s, i) =>
                            i === activeSlideIdx ? { ...s, ...patch } : s
                          ),
                        }));
                      };

                      return (
                        <div className="space-y-4 rounded-xl bg-[#F5F5F0]/90 border border-[#E2DDD0] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="font-bold text-[#173F35]">
                                Slide Background, Transparency &amp; Readability Studio
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Full-bleed Kazakhstan photography, curated 4:5 landmark plates, glass card opacity &amp; contrast ink
                              </div>
                            </div>

                            {activeCarousel.slides.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  updateActiveCarouselLocal((cur) => ({
                                    ...cur,
                                    slides: cur.slides.map((s) => ({
                                      ...s,
                                      backdropMode: activeBackdropMode,
                                      cardOpacity: currentCardOpacity,
                                      overlayOpacity: currentOverlay,
                                      scrimOpacity: currentOverlay,
                                      cardTextMode: activeSlide.cardTextMode || 'auto',
                                      fontScale: currentFontScale,
                                      accentColor: activeSlide.accentColor || '',
                                    })),
                                  }));
                                  setNoticeBanner(
                                    'Applied layout mode, card opacity, dimming & typography scale to all slides.'
                                  );
                                }}
                                className="text-[11px] font-bold text-[#9B7845] hover:underline cursor-pointer"
                              >
                                Apply styling to all slides
                              </button>
                            )}
                          </div>

                          {/* Composition Mode & Accent Row */}
                          <div className="grid sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <span className="font-semibold text-slate-700 block">
                                Canvas Layout Style
                              </span>
                              <select
                                value={activeBackdropMode}
                                onChange={(e) =>
                                  patchActiveSlideStyle({
                                    backdropMode: e.target.value as CulturalBackdropMode,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-[#173F35]"
                              >
                                <option value="full_bleed">
                                  Full-Bleed Backdrop + Insight Card
                                </option>
                                <option value="framed_plate">
                                  Framed 4:5 Artwork Plate + Card
                                </option>
                                <option value="auto_svg">
                                  Local Vector Composition Layout
                                </option>
                              </select>
                            </div>

                            <div className="space-y-1">
                              <span className="font-semibold text-slate-700 block">
                                Typography Scale ({Math.round(currentFontScale * 100)}%)
                              </span>
                              <input
                                type="range"
                                min={0.8}
                                max={1.25}
                                step={0.05}
                                value={currentFontScale}
                                onChange={(e) =>
                                  patchActiveSlideStyle({ fontScale: Number(e.target.value) })
                                }
                                className="w-full accent-[#173F35] cursor-pointer"
                              />
                            </div>

                            <div className="space-y-1">
                              <span className="font-semibold text-slate-700 block">
                                Accent Color Override
                              </span>
                              <div className="flex items-center gap-2">
                                <input
                                  type="color"
                                  value={
                                    activeSlide.accentColor ||
                                    DESIGN_THEMES[activeSlide.artStyle]?.gold ||
                                    '#9B7845'
                                  }
                                  onChange={(e) =>
                                    patchActiveSlideStyle({ accentColor: e.target.value })
                                  }
                                  className="w-9 h-8 rounded border border-slate-300 cursor-pointer"
                                />
                                <button
                                  type="button"
                                  onClick={() => patchActiveSlideStyle({ accentColor: '' })}
                                  className="text-[11px] text-slate-600 hover:underline cursor-pointer"
                                >
                                  Reset
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Opacity / Dimming / Card Text Ink */}
                          <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-[#E2DDD0]">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs font-bold text-[#173F35]">
                                <span>Card Paper Opacity ({Math.round(currentCardOpacity * 100)}%)</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={1}
                                step={0.05}
                                value={currentCardOpacity}
                                onChange={(e) =>
                                  patchActiveSlideStyle({ cardOpacity: Number(e.target.value) })
                                }
                                aria-label="Card paper opacity"
                                className="w-full accent-[#173F35] cursor-pointer"
                              />
                              <div className="flex justify-between text-[10px] text-slate-500">
                                <span>0% Clear</span>
                                <span>50% Frosted</span>
                                <span>100% Solid</span>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <div className="text-xs font-bold text-[#173F35]">
                                Background Dimming ({Math.round(currentOverlay * 100)}%)
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={0.9}
                                step={0.05}
                                value={currentOverlay}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  patchActiveSlideStyle({ overlayOpacity: v, scrimOpacity: v });
                                }}
                                aria-label="Background dimming"
                                className="w-full accent-[#173F35] cursor-pointer"
                              />
                              <div className="flex justify-between text-[10px] text-slate-500">
                                <span>0% Vivid Photo</span>
                                <span>45% Balanced</span>
                                <span>90% Dark</span>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <span className="text-xs font-bold text-[#173F35] block">
                                Card Text Ink
                              </span>
                              <select
                                value={activeSlide.cardTextMode || 'auto'}
                                onChange={(e) =>
                                  patchActiveSlideStyle({
                                    cardTextMode: e.target.value as 'auto' | 'dark' | 'light',
                                  })
                                }
                                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold text-[#173F35]"
                              >
                                <option value="auto">Auto (adapts to transparency)</option>
                                <option value="dark">Dark Ink (light paper / photos)</option>
                                <option value="light">White Ink (transparent dark photos)</option>
                              </select>
                            </div>
                          </div>

                          {/* Visual Backdrop & Landmark Gallery */}
                          <div className="pt-2 border-t border-[#E2DDD0] space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => setShowCuratedPicker((v) => !v)}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2447] cursor-pointer"
                              >
                                <ImageIcon className="w-3.5 h-3.5 text-[#9B7845]" />
                                <span>
                                  Kazakhstan Photography &amp; Landmark Library ({allBackdropOptions.length})
                                </span>
                                <span className="text-[11px] font-semibold text-[#9B7845] underline ml-1">
                                  {showCuratedPicker ? 'Hide Gallery' : 'Browse Gallery'}
                                </span>
                              </button>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {activeSlide.backgroundImageUrl && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateActiveCarouselLocal((cur) => ({
                                          ...cur,
                                          slides: cur.slides.map((s) => ({
                                            ...s,
                                            backgroundImageUrl: activeSlide.backgroundImageUrl,
                                            backdropMode:
                                              activeBackdropMode === 'auto_svg'
                                                ? 'full_bleed'
                                                : activeBackdropMode,
                                            artStatus: 'curated_landmark',
                                            artModelUsed: 'qazaqsha-curated-backdrop-4x5',
                                          })),
                                        }));
                                        setNoticeBanner('Applied selected background to all slides.');
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-semibold text-[#173F35] hover:bg-slate-50 cursor-pointer"
                                    >
                                      Apply photo to all slides
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        patchActiveSlideStyle({
                                          backgroundImageUrl: '',
                                          backdropMode: 'auto_svg',
                                          artStatus: 'local_vector',
                                          artModelUsed: 'qazaqsha-local-vector-svg-v1',
                                          artErrorMessage: '',
                                        });
                                      }}
                                      className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                                    >
                                      Use Pure Vector Instead
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                            {showCuratedPicker && (
                              <div className="space-y-2.5">
                                <div className="flex flex-wrap gap-1.5">
                                  {(
                                    [
                                      ['photography', 'Kazakhstan Photos (7)'],
                                      ['landmarks', 'Architecture & Nature'],
                                      ['culture', 'Culture & Food'],
                                      ['history', 'History & Maps'],
                                      ['custom', `Uploaded Assets (${customStudioAssets.length})`],
                                      ['all', 'All Assets'],
                                    ] as const
                                  ).map(([groupId, label]) => (
                                    <button
                                      key={groupId}
                                      type="button"
                                      onClick={() => setBackdropGroupFilter(groupId)}
                                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                                        backdropGroupFilter === groupId
                                          ? 'bg-[#173F35] text-white'
                                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                                      }`}
                                    >
                                      {label}
                                    </button>
                                  ))}
                                </div>

                                {filteredBackdrops.length === 0 ? (
                                  <div className="rounded-lg border border-slate-200 bg-white p-4 text-center text-[11px] text-slate-500">
                                    No uploaded assets in this group yet. Upload PNG, JPG, or SVG assets in the Daily Instagram Posts Brand Asset Library to reuse them here.
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-60 overflow-y-auto pr-1">
                                    {filteredBackdrops.map((opt) => {
                                      const selected = activeSlide.backgroundImageUrl === opt.ref;
                                      return (
                                        <button
                                          key={opt.ref}
                                          type="button"
                                          onClick={() =>
                                            patchActiveSlideStyle({
                                              backgroundImageUrl: opt.ref,
                                              backdropMode:
                                                activeBackdropMode === 'auto_svg'
                                                  ? 'full_bleed'
                                                  : activeBackdropMode,
                                              artStatus: 'curated_landmark',
                                              artModelUsed: 'qazaqsha-curated-backdrop-4x5',
                                              artErrorMessage: `Curated Backdrop: ${opt.label}`,
                                            })
                                          }
                                          className={`rounded-lg border bg-white p-1.5 text-left transition-all cursor-pointer ${
                                            selected
                                              ? 'border-[#173F35] ring-2 ring-[#173F35]'
                                              : 'border-slate-200 hover:border-[#9B7845]'
                                          }`}
                                        >
                                          <img
                                            src={opt.previewUrl}
                                            alt={opt.label}
                                            className="w-full aspect-[4/5] object-cover rounded mb-1 bg-slate-100"
                                          />
                                          <div className="text-[10px] font-bold truncate text-[#0F2447]">
                                            {opt.label}
                                          </div>
                                          <div className="text-[9px] text-slate-500 truncate">
                                            {opt.subtitle}
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Local SVG Vector Illustration & Layout Studio */}
                    {(() => {
                      const vc =
                        activeSlide.vectorConfig ||
                        buildDefaultVectorConfigForSlide({
                          eventId: activeCarousel.eventId,
                          eventTitle: activeCarousel.eventTitle,
                          category: activeCarousel.category,
                          targetYear: activeCarousel.targetYear,
                          slideIndex: activeSlideIdx,
                          slideRole: activeSlide.slideRole,
                          headline: activeSlide.headline,
                          englishBody: activeSlide.englishBody,
                          artStyle: activeSlide.artStyle,
                        });
                      return (
                        <div className="space-y-3 rounded-xl bg-[#FAF4E8]/60 border border-[#E2DDD0] p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-[#0F2447]">
                              Local Vector Illustration &amp; Ornament Controls (Fallback / Pure SVG Mode)
                            </span>
                            <button
                              type="button"
                              disabled={regenSlideBusy}
                              onClick={() => void handleRegenerateSingleSlideArt()}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F2447] text-white font-bold hover:bg-[#1E4D8C] disabled:opacity-50 cursor-pointer"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${regenSlideBusy ? 'animate-spin' : ''}`}
                              />
                              <span>
                                {regenSlideBusy
                                  ? 'Updating...'
                                  : 'Regenerate Vector Composition'}
                              </span>
                            </button>
                          </div>

                          <div className="grid sm:grid-cols-3 gap-2.5">
                            <div className="space-y-1">
                              <label className="font-semibold text-slate-700 block">
                                Illustration Family
                              </label>
                              <select
                                value={vc.family}
                                onChange={(e) => {
                                  const fam = e.target.value as CulturalIllustrationFamily;
                                  const firstMotif = FAMILY_MOTIFS[fam][0];
                                  updateActiveSlideVectorComposition({
                                    family: fam,
                                    focalMotif: firstMotif,
                                  });
                                }}
                                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                              >
                                <option value="kazakhstan_identity">Kazakhstan National Identity</option>
                                <option value="history">Historical Chronology</option>
                                <option value="culture">Kazakh Culture &amp; Heritage</option>
                                <option value="language">Kazakh Language &amp; Letters</option>
                                <option value="international">International Observance</option>
                              </select>
                            </div>

                            <div className="space-y-1 sm:col-span-2">
                              <label className="font-semibold text-slate-700 block">
                                Illustration Focal Motif
                              </label>
                              <select
                                value={vc.focalMotif}
                                onChange={(e) => {
                                  const motifId = e.target.value;
                                  const meta = ALL_MOTIFS_META.find((m) => m.id === motifId);
                                  updateActiveSlideVectorComposition({
                                    focalMotif: motifId,
                                    family: meta?.family || vc.family,
                                  });
                                }}
                                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                              >
                                {ALL_MOTIFS_META.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.label} ({m.family.replace('_', ' ')})
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="grid sm:grid-cols-4 gap-2.5">
                            <div className="space-y-1">
                              <label className="font-semibold text-slate-700 block">
                                Placement
                              </label>
                              <select
                                value={vc.placement}
                                onChange={(e) =>
                                  updateActiveSlideVectorComposition({
                                    placement: e.target.value as CulturalIllustrationPlacement,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                              >
                                <option value="top_stage">Top Wide Stage</option>
                                <option value="arch_vignette">Framed Arch Vignette</option>
                                <option value="center_medallion">Center Medallion</option>
                                <option value="split_left">Split Left (+ Callout)</option>
                                <option value="split_right">Split Right (+ Callout)</option>
                                <option value="bottom_horizon">Bottom Horizon</option>
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label className="font-semibold text-slate-700 block">
                                Ornament Trim
                              </label>
                              <select
                                value={vc.ornamentPlacement}
                                onChange={(e) =>
                                  updateActiveSlideVectorComposition({
                                    ornamentPlacement: e.target.value as CulturalOrnamentPlacement,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                              >
                                <option value="corners">Corner Oyu-Ornek</option>
                                <option value="top_frieze">Top Frieze Band</option>
                                <option value="frame_border">Double Arch Frame</option>
                                <option value="side_rails">Vertical Side Rails</option>
                                <option value="minimal_hairline">Minimal Hairlines</option>
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label className="font-semibold text-slate-700 block">
                                Typography Style
                              </label>
                              <select
                                value={vc.typographyStyle}
                                onChange={(e) =>
                                  updateActiveSlideVectorComposition({
                                    typographyStyle: e.target.value as CulturalTypographyStyle,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                              >
                                <option value="editorial_serif">Editorial Serif</option>
                                <option value="modern_humanist">Modern Humanist</option>
                                <option value="archival_mono">Archival Mono</option>
                                <option value="monument_display">Monument Display</option>
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label className="font-semibold text-slate-700 block">
                                Background Surface
                              </label>
                              <select
                                value={vc.backgroundVariant}
                                onChange={(e) =>
                                  updateActiveSlideVectorComposition({
                                    backgroundVariant: e.target.value as CulturalBackgroundVariant,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                              >
                                <option value="ivory_paper">Paper Gradient</option>
                                <option value="tinted_wash">Tinted Celestial Wash</option>
                                <option value="archival_grid">Archival Studio Grid</option>
                                <option value="steppe_horizon">Steppe Horizon Dunes</option>
                              </select>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            <label className="font-semibold text-slate-700">
                              Illustration Scale ({vc.illustrationScale.toFixed(2)}×)
                            </label>
                            <input
                              type="range"
                              min={0.75}
                              max={1.25}
                              step={0.05}
                              value={vc.illustrationScale}
                              onChange={(e) =>
                                updateActiveSlideVectorComposition({
                                  illustrationScale: Number(e.target.value),
                                })
                              }
                              className="flex-1 max-w-[220px] accent-[#173F35]"
                            />
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Caption, Hashtags & Alt Text */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-sm text-[#0F2447]">
                      Instagram Caption, Hashtags &amp; Accessibility
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={regenCaptionBusy}
                        onClick={() => void handleRegenerateCaption()}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${regenCaptionBusy ? 'animate-spin' : ''}`}
                        />
                        <span>{regenCaptionBusy ? 'Writing...' : 'Regenerate Caption'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const text = `${activeCarousel.caption}\n\n${activeCarousel.cta}\n\n${activeCarousel.hashtags}`;
                          void navigator.clipboard?.writeText(text);
                          setCopiedCaption(true);
                          setTimeout(() => setCopiedCaption(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF4E8] border border-[#C4A063] text-[#173F35] font-bold cursor-pointer"
                      >
                        <ClipboardCopy className="w-3.5 h-3.5" />
                        <span>{copiedCaption ? 'Copied!' : 'Copy Post Text'}</span>
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={4}
                    value={activeCarousel.caption}
                    onChange={(e) =>
                      updateActiveCarouselLocal((cur) => ({ ...cur, caption: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700 block">Hashtags (8–15)</label>
                      <input
                        type="text"
                        value={activeCarousel.hashtags}
                        onChange={(e) =>
                          updateActiveCarouselLocal((cur) => ({ ...cur, hashtags: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700 block">
                        Suggested Publish Date
                      </label>
                      <input
                        type="date"
                        value={activeCarousel.suggestedPublishDate}
                        onChange={(e) =>
                          updateActiveCarouselLocal((cur) => ({
                            ...cur,
                            suggestedPublishDate: e.target.value,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 block">
                      Accessibility Alt Text
                    </label>
                    <input
                      type="text"
                      value={activeCarousel.altText}
                      onChange={(e) =>
                        updateActiveCarouselLocal((cur) => ({ ...cur, altText: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {section === 'sources' && (
        <SourcesVerificationView
          events={events}
          activeCarousel={activeCarousel}
          onReverifyEvent={handleReverifyEventInSources}
          onAddManualSource={handleAddManualSourceToEvent}
          verifyingId={verifyingEventId}
        />
      )}

      {section === 'settings' && (
        <CulturalSettingsView
          settings={settings}
          onSave={async (next) => {
            setErrorBanner(null);
            try {
              await saveCulturalSettingsToFirestore(next);
              setSettings(next);
              setNoticeBanner('Cultural Studio automation settings updated.');
            } catch (err) {
              setErrorBanner(formatStudioError(err, 'Failed to save Cultural Studio settings.'));
            }
          }}
        />
      )}

      {eventModalOpen && (
        <CulturalEventModal
          initialEvent={editingEvent}
          targetYear={today.year}
          onClose={() => setEventModalOpen(false)}
          onSave={handleSaveEvent}
        />
      )}
    </div>
  );
}
