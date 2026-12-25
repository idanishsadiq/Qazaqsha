import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Film,
  FolderOpen,
  Hash,
  HelpCircle,
  LayoutDashboard,
  Layers,
  Plus,
  Sparkles,
  Tv,
  Wand2,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isAdminEmail } from '../firebase';
import {
  buildSeedSocialStudioItems,
  DEFAULT_ANIMATION_CONFIG,
  DEFAULT_QC_CHECKLIST,
  type IgPostFormat,
} from '../data/socialStudioData';
import type {
  PlaceVisionScanResult,
  SocialContentStatus,
  SocialStudioAsset,
  SocialStudioItem,
  SocialStudioMetric,
  StudioSectionId,
} from '../types';
import {
  deleteSocialStudioAsset,
  deleteSocialStudioItem,
  deleteSocialStudioMetric,
  ensureSeededSocialStudioItems,
  HIDDEN_BUILTIN_ASSETS_DOC_ID,
  parseHiddenBuiltinAssetIds,
  parsePlaceVisionCache,
  PLACE_VISION_CACHE_DOC_ID,
  saveHiddenBuiltinAssetIds,
  savePlaceVisionCache,
  saveSocialStudioAsset,
  saveSocialStudioItem,
  saveSocialStudioMetric,
  subscribeSocialStudioAnalytics,
  subscribeSocialStudioAssets,
  subscribeSocialStudioItems,
} from '../utils/socialStudioSync';
import { syncStudioAssetRegistry } from '../utils/socialStudioExport';
import {
  buildGuessThePlaceStoryItem,
  inspectBrandAssetsForPlaces,
  resolvePlaceEntryForAsset,
} from '../utils/guessThePlaceStories';
import {
  autoNameAndCategorizeAssets,
  deriveOrganizationFromVisionScan,
  isAutoOrganizeInFlight,
  loadAutoOrganizedIds,
  looksUnorganizedAsset,
  persistAutoOrganizedIds,
  setAutoOrganizeInFlight,
  type AssetOrganizationOutcome,
} from '../utils/assetAutoOrganizer';
import {
  buildSyncedMetricRecord,
  disconnectInstagramAccount,
  fetchInstagramAuthStatus,
  loadCachedInstagramOverview,
  matchInstagramMediaToStudioItem,
  syncInstagramAnalyticsFromServer,
  type InstagramAccountSummary,
  type InstagramDailyInsightPoint,
} from '../utils/instagramSync';
import { InstagramGlyph } from './ContactHub';
import { AssetsAnalyticsAiSection } from './studio/AssetsAnalyticsAiSection';
import { CalendarAndCaptionsSection } from './studio/CalendarAndCaptionsSection';
import { FeedCarouselStudioSection } from './studio/FeedCarouselStudioSection';
import { ReelsAndAnimationSection } from './studio/ReelsAndAnimationSection';
import { StoriesAndQuizzesSection } from './studio/StoriesAndQuizzesSection';
import { StudioDashboardSection } from './studio/StudioDashboardSection';

export type { IgPostFormat };

type TopStudioTabId = 'studio' | 'calendar' | 'copy_ai' | 'assets' | 'insights';

const TOP_STUDIO_TABS: Array<{
  id: TopStudioTabId;
  label: string;
  icon: typeof LayoutDashboard;
  defaultSection: StudioSectionId;
  members: StudioSectionId[];
}> = [
  {
    id: 'studio',
    label: 'Studio',
    icon: Layers,
    defaultSection: 'feed',
    members: ['feed', 'stories', 'quizzes', 'reels', 'animations'],
  },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: Calendar,
    defaultSection: 'calendar',
    members: ['calendar', 'tracker'],
  },
  {
    id: 'copy_ai',
    label: 'Copy & AI',
    icon: Wand2,
    defaultSection: 'captions',
    members: ['captions', 'ai_generator'],
  },
  {
    id: 'assets',
    label: 'Assets',
    icon: FolderOpen,
    defaultSection: 'assets',
    members: ['assets'],
  },
  {
    id: 'insights',
    label: 'Insights',
    icon: BarChart3,
    defaultSection: 'dashboard',
    members: ['dashboard', 'analytics'],
  },
];

const SUB_MODE_CONFIG: Partial<
  Record<
    TopStudioTabId,
    Array<{ id: StudioSectionId; label: string; icon: typeof Layers }>
  >
> = {
  studio: [
    { id: 'feed', label: 'Feed / Carousel', icon: Layers },
    { id: 'stories', label: 'Story 9:16', icon: Tv },
    { id: 'quizzes', label: 'Quiz & Poll', icon: HelpCircle },
    { id: 'reels', label: 'Reel Cover', icon: Film },
    { id: 'animations', label: 'Animation', icon: Sparkles },
  ],
  calendar: [
    { id: 'calendar', label: 'Schedule Grid', icon: Calendar },
    { id: 'tracker', label: 'Publishing Tracker', icon: ClipboardCheck },
  ],
  copy_ai: [
    { id: 'captions', label: 'Captions & Hashtags', icon: Hash },
    { id: 'ai_generator', label: 'AI Draft Studio', icon: Wand2 },
  ],
  insights: [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'analytics', label: 'IG Analytics', icon: BarChart3 },
  ],
};

function getTopTabForSection(sectionId: StudioSectionId): TopStudioTabId {
  return TOP_STUDIO_TABS.find((t) => t.members.includes(sectionId))?.id || 'studio';
}

function countQcScore(item: SocialStudioItem): number {
  const qc = item.qcChecklist;
  if (!qc) return 0;
  return [
    qc.kazakhSpellingVerified,
    qc.grammarVerified,
    qc.translationVerified,
    qc.pronunciationGuideVerified,
    qc.examplesVerified,
    qc.culturalAccuracyVerified,
    qc.brandSpellingVerified,
    qc.adminReviewed,
  ].filter(Boolean).length;
}

export function AdminInstagramStudio({
  searchQuery,
  formatFilter,
  statusFilter,
}: {
  searchQuery: string;
  formatFilter: 'ALL' | IgPostFormat;
  statusFilter: 'ALL' | 'pending' | 'posted';
}) {
  const [activeSection, setActiveSection] = useState<StudioSectionId>('feed');
  const [items, setItems] = useState<SocialStudioItem[]>(() => buildSeedSocialStudioItems());
  const [rawAssets, setRawAssets] = useState<SocialStudioAsset[]>([]);
  const [optimisticVisionCache, setOptimisticVisionCache] = useState<
    Record<string, PlaceVisionScanResult>
  >({});
  const [metrics, setMetrics] = useState<SocialStudioMetric[]>([]);
  const [selectedId, setSelectedId] = useState<string>('day-01');
  const [draftItem, setDraftItem] = useState<SocialStudioItem | null>(null);
  const [autosaveEnabled, setAutosaveEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState('Synced with Firestore');
  const [syncReady, setSyncReady] = useState(false);
  const autosaveTimerRef = useRef<number | null>(null);

  // Instagram Business / Creator Live OAuth & Auto-Sync State
  const initialIgCache = useMemo(() => loadCachedInstagramOverview(), []);
  const [igConnected, setIgConnected] = useState(false);
  const [igConfigured, setIgConfigured] = useState(true);
  const [igCallbackUrl, setIgCallbackUrl] = useState(() =>
    typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '/auth/callback'
  );
  const [igAccount, setIgAccount] = useState<InstagramAccountSummary | null>(
    initialIgCache.account
  );
  const [igDailyInsights, setIgDailyInsights] = useState<InstagramDailyInsightPoint[]>(
    initialIgCache.dailyInsights
  );
  const [igLastSyncedAtMs, setIgLastSyncedAtMs] = useState<number>(initialIgCache.lastSyncedAtMs);
  const [igSyncing, setIgSyncing] = useState(false);
  const [igAutoLinkStatus, setIgAutoLinkStatus] = useState(true);
  const [igSyncMessage, setIgSyncMessage] = useState('');
  const [igSyncError, setIgSyncError] = useState('');
  const itemsRef = useRef<SocialStudioItem[]>(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  const syncInstagramRef = useRef<(() => Promise<void>) | null>(null);

  const hiddenBuiltinIds = useMemo(() => parseHiddenBuiltinAssetIds(rawAssets), [rawAssets]);
  const persistedVisionCache = useMemo(() => parsePlaceVisionCache(rawAssets), [rawAssets]);
  const placeVisionCache = useMemo(
    () => ({ ...persistedVisionCache, ...optimisticVisionCache }),
    [persistedVisionCache, optimisticVisionCache]
  );

  const customAssets = useMemo(
    () =>
      rawAssets.filter(
        (a) => a.id !== HIDDEN_BUILTIN_ASSETS_DOC_ID && a.id !== PLACE_VISION_CACHE_DOC_ID
      ),
    [rawAssets]
  );

  // Studio-wide automatic Brand Asset cleanup (runs once on opening Instagram Studio, any tab)
  const studioAutoOrganizeStartedRef = useRef(false);
  const studioAutoUndoneRef = useRef(false);
  const [studioAutoBusy, setStudioAutoBusy] = useState(false);
  const [studioAutoProgress, setStudioAutoProgress] = useState('');
  const [studioAutoNotice, setStudioAutoNotice] = useState('');
  const [studioAutoIsError, setStudioAutoIsError] = useState(false);
  const [studioAutoOutcomes, setStudioAutoOutcomes] = useState<AssetOrganizationOutcome[]>([]);

  const handleUndoStudioAutoOrganize = async () => {
    if (studioAutoOutcomes.length === 0) return;
    studioAutoUndoneRef.current = true;
    setStudioAutoBusy(true);
    setStudioAutoIsError(false);
    setStudioAutoProgress(`Reverting ${studioAutoOutcomes.length} renamed asset${studioAutoOutcomes.length === 1 ? '' : 's'}...`);
    try {
      for (const o of studioAutoOutcomes) {
        await saveSocialStudioAsset(
          {
            ...o.updatedAsset,
            name: o.previousName,
            folder: o.previousFolder,
            category: o.previousCategory,
            notes: o.previousNotes,
            updatedAtMs: Date.now(),
          },
          false
        );
      }
      setStudioAutoNotice(
        `Reverted ${studioAutoOutcomes.length} asset${studioAutoOutcomes.length === 1 ? '' : 's'} to previous names & folders.`
      );
      setStudioAutoOutcomes([]);
    } catch (err) {
      setStudioAutoIsError(true);
      setStudioAutoNotice(err instanceof Error ? err.message : 'Unable to revert asset changes.');
    } finally {
      setStudioAutoBusy(false);
      setStudioAutoProgress('');
    }
  };

  useEffect(() => {
    if (!syncReady || studioAutoUndoneRef.current || studioAutoOrganizeStartedRef.current) return;
    if (isAutoOrganizeInFlight()) return;
    if (customAssets.length === 0) return;

    const unorganized = customAssets.filter((a) => looksUnorganizedAsset(a));
    if (unorganized.length === 0) return;

    const persistedIds = loadAutoOrganizedIds();
    const pending = unorganized.filter((a) => !persistedIds.has(a.id));
    if (pending.length === 0) return;

    studioAutoOrganizeStartedRef.current = true;
    setAutoOrganizeInFlight(true);

    const runStudioAutoCleanup = async () => {
      setStudioAutoBusy(true);
      setStudioAutoIsError(false);
      setStudioAutoNotice('');
      const allDone: AssetOrganizationOutcome[] = [];
      const doneIds: string[] = [];
      const errors: string[] = [];

      const cachedQueue: Array<{
        asset: SocialStudioAsset;
        scan: PlaceVisionScanResult;
        derived: Omit<AssetOrganizationOutcome, 'placeScan'>;
      }> = [];
      const needsAiQueue: SocialStudioAsset[] = [];

      for (const asset of pending) {
        const scan = placeVisionCache[asset.id];
        const derived = deriveOrganizationFromVisionScan(asset, scan);
        if (derived && scan) {
          cachedQueue.push({ asset, scan, derived });
        } else {
          needsAiQueue.push(asset);
        }
      }

      try {
        for (let i = 0; i < cachedQueue.length; i++) {
          const item = cachedQueue[i];
          setStudioAutoProgress(
            `Auto-organizing ${i + 1}/${pending.length}: ${item.derived.updatedAsset.name}`
          );
          try {
            await saveSocialStudioAsset(item.derived.updatedAsset, false);
            allDone.push({ ...item.derived, placeScan: item.scan });
            doneIds.push(item.asset.id);
          } catch (err) {
            errors.push(err instanceof Error ? err.message : 'Unable to save asset.');
          }
        }

        if (needsAiQueue.length > 0) {
          setStudioAutoProgress(
            `AI inspecting ${needsAiQueue.length} unorganized upload${needsAiQueue.length === 1 ? '' : 's'}...`
          );
          const aiRes = await autoNameAndCategorizeAssets(needsAiQueue, placeVisionCache, {
            persistPlaceCache: false,
            onProgress: (done, total, currentName) => {
              setStudioAutoProgress(
                `Auto-organizing ${Math.min(cachedQueue.length + done + 1, pending.length)}/${pending.length}: ${currentName} (${done}/${total} AI)`
              );
            },
            onAssetOrganized: async (outcome) => {
              await saveSocialStudioAsset(outcome.updatedAsset, false);
              doneIds.push(outcome.assetId);
            },
          });
          if (aiRes.outcomes.length > 0) {
            setOptimisticVisionCache(aiRes.updatedPlaceCache);
            void savePlaceVisionCache(aiRes.updatedPlaceCache).catch(() => {});
            allDone.push(...aiRes.outcomes);
          }
          if (aiRes.errors.length > 0) {
            errors.push(...aiRes.errors);
          }
        }

        if (doneIds.length > 0) {
          persistAutoOrganizedIds(doneIds);
          setStudioAutoOutcomes(allDone);
        }
        if (errors.length > 0) {
          setStudioAutoIsError(true);
          setStudioAutoNotice(
            allDone.length > 0
              ? `Auto-renamed & categorized ${allDone.length}/${pending.length} brand assets. ${errors[0]}`
              : errors[0]
          );
        } else if (allDone.length > 0) {
          setStudioAutoIsError(false);
          setStudioAutoNotice(
            `Auto-renamed & categorized ${allDone.length} brand asset${allDone.length === 1 ? '' : 's'} into proper folders and saved to Firestore.`
          );
        }
      } finally {
        setAutoOrganizeInFlight(false);
        setStudioAutoBusy(false);
        setStudioAutoProgress('');
      }
    };

    void runStudioAutoCleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncReady, customAssets]);

  // Sync custom assets into Canvas rendering registry
  useEffect(() => {
    syncStudioAssetRegistry(customAssets);
  }, [customAssets]);

  // Seed 30-day schedule + weekly quizzes once, then live-subscribe after verified admin auth settles
  useEffect(() => {
    let active = true;
    let unsubItems: (() => void) | null = null;
    let unsubAssets: (() => void) | null = null;
    let unsubMetrics: (() => void) | null = null;

    const cleanupListeners = () => {
      if (unsubItems) {
        unsubItems();
        unsubItems = null;
      }
      if (unsubAssets) {
        unsubAssets();
        unsubAssets = null;
      }
      if (unsubMetrics) {
        unsubMetrics();
        unsubMetrics = null;
      }
    };

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      cleanupListeners();
      if (!active) return;

      if (!user || !user.emailVerified || !isAdminEmail(user.email)) {
        setSyncReady(false);
        return;
      }

      const handleStudioListenerError = (label: string) => (err: unknown) => {
        console.warn(`${label} listener warning:`, err);
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Permission or network issue.';
        setStudioAutoIsError(true);
        setStudioAutoNotice(`Unable to sync ${label} from Firestore: ${msg.slice(0, 160)}`);
      };

      void ensureSeededSocialStudioItems()
        .catch((err) => {
          console.warn('Seed social studio warning:', err);
          if (active) {
            setStudioAutoIsError(true);
            setStudioAutoNotice('Could not verify starter Instagram posts in Firestore.');
          }
        })
        .finally(() => {
          if (active) setSyncReady(true);
        });

      unsubItems = subscribeSocialStudioItems(
        (list) => {
          if (!active) return;
          if (list.length > 0) {
            // Keep seeded Day 01..30 first in numerical order, then custom/weekly items newest first
            const sorted = [...list].sort((a, b) => {
              if (a.dayNumber > 0 && b.dayNumber > 0) return a.dayNumber - b.dayNumber;
              if (a.dayNumber > 0) return -1;
              if (b.dayNumber > 0) return 1;
              return (b.updatedAtMs || 0) - (a.updatedAtMs || 0);
            });
            setItems(sorted);
          }
        },
        handleStudioListenerError('Instagram studio items')
      );

      unsubAssets = subscribeSocialStudioAssets(
        (list) => {
          if (active) {
            syncStudioAssetRegistry(
              list.filter(
                (a) => a.id !== HIDDEN_BUILTIN_ASSETS_DOC_ID && a.id !== PLACE_VISION_CACHE_DOC_ID
              )
            );
            setRawAssets(list);
          }
        },
        handleStudioListenerError('studio assets')
      );

      unsubMetrics = subscribeSocialStudioAnalytics(
        (list) => {
          if (active) setMetrics(list);
        },
        handleStudioListenerError('analytics metrics')
      );
    });

    return () => {
      active = false;
      unsubAuth();
      cleanupListeners();
      if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    };
  }, []);

  const handleRefreshInstagramAuthStatus = async () => {
    try {
      const status = await fetchInstagramAuthStatus();
      setIgConnected(status.connected);
      setIgConfigured(status.configured);
      setIgCallbackUrl(status.callbackUrl);
      if (status.account) {
        setIgAccount(status.account);
      } else if (!status.connected) {
        setIgAccount(null);
      }
      return status;
    } catch (err) {
      setIgSyncError(err instanceof Error ? err.message : 'Unable to verify Instagram status.');
      return null;
    }
  };

  const handleSyncInstagram = async () => {
    setIgSyncing(true);
    setIgSyncError('');
    setIgSyncMessage('Fetching live posts, reels, stories, and Insights from Instagram...');
    try {
      const result = await syncInstagramAnalyticsFromServer();
      setIgConnected(true);
      setIgAccount(result.account);
      setIgDailyInsights(result.dailyInsights);
      setIgLastSyncedAtMs(result.syncedAtMs);

      const studioPool = itemsRef.current;
      let matchedCount = 0;
      let markedPublishedCount = 0;

      for (const media of result.mediaMetrics) {
        const match = matchInstagramMediaToStudioItem(media, studioPool);
        if (match.matchedItem) {
          matchedCount += 1;
          if (igAutoLinkStatus && match.matchedItem.status !== 'published') {
            const publishedTs = Date.parse(media.timestamp || '') || Date.now();
            try {
              await saveSocialStudioItem(
                {
                  ...match.matchedItem,
                  status: 'published',
                  publishedAtMs: match.matchedItem.publishedAtMs || publishedTs,
                },
                false,
                `Auto-marked Published via @${result.account.igUsername} sync`
              );
              markedPublishedCount += 1;
            } catch {
              // Continue saving metrics even if item update is skipped
            }
          }
        }
        const metricRecord = buildSyncedMetricRecord(media, match);
        await saveSocialStudioMetric(metricRecord, true);
      }

      const summaryParts = [
        `Synced ${result.mediaMetrics.length} Instagram item${result.mediaMetrics.length === 1 ? '' : 's'}`,
        matchedCount > 0 ? `${matchedCount} linked to Qazaqsha Studio posts` : '',
        markedPublishedCount > 0 ? `${markedPublishedCount} auto-marked Published` : '',
      ].filter(Boolean);
      setIgSyncMessage(
        `${summaryParts.join(' · ')}.${result.warnings.length ? ` (${result.warnings[0]})` : ''}`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Instagram Insights sync failed.';
      setIgSyncError(msg);
      setIgSyncMessage('');
    } finally {
      setIgSyncing(false);
    }
  };
  syncInstagramRef.current = handleSyncInstagram;

  const handleDisconnectInstagram = async () => {
    setIgSyncError('');
    try {
      await disconnectInstagramAccount();
      setIgConnected(false);
      setIgAccount(null);
      setIgDailyInsights([]);
      setIgLastSyncedAtMs(0);
      setIgSyncMessage('Disconnected Instagram account cleanly.');
    } catch (err) {
      setIgSyncError(err instanceof Error ? err.message : 'Unable to disconnect Instagram.');
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const isPublished = item.status === 'published';
      if (statusFilter === 'posted' && !isPublished) return false;
      if (statusFilter === 'pending' && isPublished) return false;
      if (formatFilter === 'Carousel' && item.contentType !== 'carousel' && item.format !== 'carousel') return false;
      if (formatFilter === 'Reel' && item.contentType !== 'reel' && item.format !== 'reel') return false;
      if (
        formatFilter === 'Single Post' &&
        (item.contentType === 'carousel' || item.contentType === 'reel')
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.pillar.toLowerCase().includes(q) ||
        item.caption.toLowerCase().includes(q) ||
        item.hook.toLowerCase().includes(q) ||
        item.slides.some(
          (s) =>
            s.kazakh.toLowerCase().includes(q) ||
            s.english.toLowerCase().includes(q) ||
            s.headline.toLowerCase().includes(q)
        )
      );
    });
  }, [items, searchQuery, formatFilter, statusFilter]);

  const syncedActiveItem = useMemo(
    () =>
      filteredItems.find((i) => i.id === selectedId) ||
      items.find((i) => i.id === selectedId) ||
      filteredItems[0] ||
      items[0],
    [filteredItems, items, selectedId]
  );

  // Sync draftItem when switching selected item
  useEffect(() => {
    if (syncedActiveItem && (!draftItem || draftItem.id !== syncedActiveItem.id)) {
      setDraftItem(syncedActiveItem);
    }
  }, [syncedActiveItem, draftItem]);

  const activeItem = draftItem && draftItem.id === syncedActiveItem?.id ? draftItem : syncedActiveItem;

  const activeItemList = filteredItems.length > 0 ? filteredItems : items;
  const activeIdx = activeItem ? activeItemList.findIndex((i) => i.id === activeItem.id) : -1;

  const persistDraft = async (updated: SocialStudioItem, versionNote?: string) => {
    setSaving(true);
    setSaveFeedback('Saving...');
    try {
      const saved = await saveSocialStudioItem(updated, false, versionNote);
      setDraftItem(saved);
      setSaveFeedback(`Saved · v${saved.versionNumber}`);
    } catch (err) {
      setSaveFeedback(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeDraft = (updated: SocialStudioItem) => {
    setDraftItem(updated);
    if (!autosaveEnabled) {
      setSaveFeedback('Unsaved edits');
      return;
    }
    setSaveFeedback('Autosaving...');
    if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = window.setTimeout(() => {
      void persistDraft(updated);
    }, 1100);
  };

  const handleSelectItem = (id: string, targetSection?: StudioSectionId) => {
    setSelectedId(id);
    const found = items.find((i) => i.id === id);
    if (found) setDraftItem(found);
    if (targetSection) setActiveSection(targetSection);
  };

  const handleSavePlaceVisionCache = (nextCache: Record<string, PlaceVisionScanResult>) => {
    setOptimisticVisionCache(nextCache);
    void savePlaceVisionCache(nextCache).catch(() => {});
  };

  const handleCreateNew = async (preset: 'feed' | 'carousel' | 'story' | 'reel' | 'quiz') => {
    const now = Date.now();
    const id = `studio_${preset}_${now}`;
    const todayIso = new Date().toISOString().slice(0, 10);
    const titleMap: Record<typeof preset, string> = {
      feed: 'New Kazakh Vocabulary Feed Post',
      carousel: 'New Educational Kazakh Carousel',
      story: 'New 5-Frame Instagram Story Series',
      reel: 'New Qazaqsha Reel Storyboard',
      quiz: 'New Interactive Kazakh Quiz',
    };
    const newItem: SocialStudioItem = {
      id,
      title: titleMap[preset],
      contentType: preset,
      format:
        preset === 'carousel'
          ? 'carousel'
          : preset === 'story'
          ? 'story'
          : preset === 'reel'
          ? 'reel'
          : preset === 'quiz'
          ? 'quiz'
          : 'square',
      designTheme: preset === 'quiz' ? 'interactive_quiz' : 'heritage_editorial',
      pillar: preset === 'quiz' ? 'Community Quiz' : 'Kazakh Language',
      status: 'draft',
      platform: 'instagram',
      platforms: ['instagram'],
      scheduledDate: todayIso,
      scheduledTime: '18:00',
      bestTime: '18:00 Almaty Time',
      dayNumber: 0,
      hook: 'Learn something authentic in Kazakh today!',
      caption: `Сәлем! Practice modern Kazakh with Qazaqsha.\n\nStart A1 Module 1 free at qazaqsha.ai.studio.`,
      hashtags: '#Qazaqsha #LearnKazakh #KazakhLanguage #ҚазақТілі #Kazakhstan',
      cta: 'Try A1 Module 1 free at qazaqsha.ai.studio',
      altText: 'Qazaqsha educational Kazakh language post.',
      bilingualNote: 'Standard modern Kazakh with learner phonetic guide.',
      suggestedVisuals: 'Forest Green (#173F35) and Heritage Gold (#9B7845) editorial layout.',
      backgroundAssetUrl: '',
      captionVariations: [],
      slides: [
        {
          id: `${id}_s1`,
          headline: 'Kazakh Expression',
          kazakh: 'Сәлем!',
          translit: 'sah-LEM',
          english: 'Hello!',
          body: 'The everyday friendly greeting across Kazakhstan.',
          role: 'Opening Hook',
          ornamentStyle: 'diamond',
        },
      ],
      stories: [
        {
          id: `${id}_st1`,
          title: 'Daily Kazakh Story',
          kazakh: 'Сәлем!',
          translit: 'sah-LEM',
          english: 'Hello!',
          body: 'Tap to hear slow & normal Kazakh audio at qazaqsha.ai.studio.',
          stickerType: 'poll',
          stickerPrompt: 'Ready to practice Kazakh today?',
          stickerOptions: ['Иә! (Yes!)', 'Teaching me now!'],
          correctOptionIndex: 0,
        },
      ],
      reelScenes: [
        {
          id: `${id}_sc1`,
          title: 'Scene 1: Hook',
          durationSec: 5,
          visualCue: 'Speak clearly on camera with Qazaqsha overlay',
          onScreenKazakh: 'Сәлем!',
          translit: 'sah-LEM',
          subtitleEn: 'Hello in Kazakh!',
          voiceoverText: 'Say Сәлем to greet friends warmly in Kazakh.',
          transition: 'fade',
        },
      ],
      quizData: {
        quizType: 'mcq',
        weeklyDayTag: 'Custom',
        question: 'What does "Сәлем!" mean?',
        kazakhFocus: 'Сәлем!',
        options: ['Hello', 'Thank you', 'Goodbye'],
        correctIndex: 0,
        explanation: 'Сәлем (sah-LEM) is the standard everyday greeting in Kazakh.',
        difficulty: 'A1',
        category: 'Greetings',
      },
      animationConfig: { ...DEFAULT_ANIMATION_CONFIG },
      qcChecklist: { ...DEFAULT_QC_CHECKLIST, adminReviewed: false },
      notes: '',
      isSeededDay: false,
      versionNumber: 1,
      publishedAtMs: 0,
      createdAtMs: now,
      updatedAtMs: now,
    };

    setSaving(true);
    try {
      await saveSocialStudioItem(newItem, true, 'Created new studio draft');
      setSelectedId(newItem.id);
      setDraftItem(newItem);
      setActiveSection(
        preset === 'story'
          ? 'stories'
          : preset === 'reel'
          ? 'reels'
          : preset === 'quiz'
          ? 'quizzes'
          : 'feed'
      );
      setSaveFeedback('Created new item');
    } catch (err) {
      setSaveFeedback(err instanceof Error ? err.message : 'Unable to create item');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (item: SocialStudioItem, status: SocialContentStatus) => {
    const next: SocialStudioItem = {
      ...item,
      status,
      publishedAtMs: status === 'published' ? item.publishedAtMs || Date.now() : item.publishedAtMs,
    };
    await persistDraft(next, `Status -> ${status}`);
  };

  const handleRescheduleItem = async (item: SocialStudioItem, newDateIso: string) => {
    const next: SocialStudioItem = {
      ...item,
      scheduledDate: newDateIso,
      status: item.status === 'draft' ? 'scheduled' : item.status,
    };
    await persistDraft(next, `Rescheduled to ${newDateIso}`);
  };

  const handleDeleteDraft = async (id: string) => {
    await deleteSocialStudioItem(id);
    const remaining = items.filter((i) => i.id !== id);
    if (remaining[0]) {
      setSelectedId(remaining[0].id);
      setDraftItem(remaining[0]);
    }
  };

  const handleSaveGeneratedCampaign = async (newItem: SocialStudioItem) => {
    await saveSocialStudioItem(newItem, true, 'AI Campaign generated');
    setSelectedId(newItem.id);
    setDraftItem(newItem);
  };

  const handleCreateStoryItem = async (newItem: SocialStudioItem) => {
    setSaving(true);
    setSaveFeedback('Saving Story series...');
    try {
      const saved = await saveSocialStudioItem(
        newItem,
        true,
        'Created Guess the Place Story series'
      );
      setSelectedId(saved.id);
      setDraftItem(saved);
      setActiveSection('stories');
      setSaveFeedback(`Saved Story · v${saved.versionNumber}`);
    } catch (err) {
      setDraftItem(newItem);
      setActiveSection('stories');
      setSaveFeedback(err instanceof Error ? err.message : 'Story save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateGuessStoryFromAsset = async (
    asset: SocialStudioAsset
  ): Promise<string | void> => {
    let resolution = resolvePlaceEntryForAsset(
      asset,
      customAssets,
      hiddenBuiltinIds,
      placeVisionCache
    );

    if (resolution.status === 'needs_scan') {
      setSaveFeedback('Inspecting upload pixels...');
      const scanRes = await inspectBrandAssetsForPlaces([asset], placeVisionCache);
      if (scanRes.newlyScanned.length > 0) {
        setOptimisticVisionCache(scanRes.updatedCache);
      }
      if (scanRes.errors.length > 0) {
        setSaveFeedback(scanRes.errors[0]);
        return scanRes.errors[0];
      }
      resolution = resolvePlaceEntryForAsset(
        asset,
        customAssets,
        hiddenBuiltinIds,
        scanRes.updatedCache
      );
    }

    if (resolution.status === 'not_a_place') {
      setSaveFeedback('Skipped non-place upload');
      return `Excluded from Guess the Place: ${resolution.reason}`;
    }

    if (resolution.status !== 'matched') {
      return 'Unable to verify a recognizable place in this asset.';
    }

    const newItem = buildGuessThePlaceStoryItem([resolution.entry], {
      includeRevealFrames: true,
      stickerType: 'quiz',
    });
    await handleCreateStoryItem(newItem);
  };

  const handleHideBuiltinAsset = async (assetId: string) => {
    const next = Array.from(new Set([...hiddenBuiltinIds, assetId]));
    await saveHiddenBuiltinAssetIds(next);
  };

  const handleUnhideBuiltinAsset = async (assetId: string) => {
    const next = hiddenBuiltinIds.filter((id) => id !== assetId);
    await saveHiddenBuiltinAssetIds(next);
  };

  const handleRestoreHiddenBuiltins = async () => {
    await saveHiddenBuiltinAssetIds([]);
  };

  if (!activeItem) {
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
        Loading Qazaqsha Social Media Studio...
      </div>
    );
  }

  const publishedTotal = items.filter((i) => i.status === 'published').length;
  const activeQcScore = countQcScore(activeItem);

  const activeTopTab = getTopTabForSection(activeSection);
  const activeSubModes = SUB_MODE_CONFIG[activeTopTab] || [];

  return (
    <div className="space-y-4">
      {/* Clean 3-Zone Canva-Style Studio Shell Header */}
      <div className="rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden">
        {/* Top Row: Brand Identity | 5 Clean Workspace Tabs | Save & Primary Action */}
        <div className="px-4 sm:px-5 h-14 flex items-center justify-between gap-3 border-b border-[#ECE8DD]">
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#173F35] text-[#E7D8BE] flex items-center justify-center shrink-0">
              <InstagramGlyph className="w-4 h-4" />
            </div>
            <div className="hidden sm:block leading-tight">
              <div className="text-sm font-bold text-[#132A23] font-display whitespace-nowrap">
                Instagram Studio
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                @kz.qazaqsha · {publishedTotal}/{items.length} live
              </div>
            </div>
          </div>

          {/* 5 Consolidated Top Tabs */}
          <nav
            aria-label="Instagram Studio navigation"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1"
          >
            {TOP_STUDIO_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTopTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSection(tab.defaultSection)}
                  className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#173F35] text-white'
                      : 'text-slate-600 hover:bg-[#F5F3EE] hover:text-[#173F35]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-[#E7D8BE]' : 'text-[#9B7845]'
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <label
              className="hidden xl:inline-flex items-center gap-1.5 text-[11px] text-slate-500 cursor-pointer whitespace-nowrap"
              title={saveFeedback}
            >
              <CheckCircle2
                className={`w-3.5 h-3.5 shrink-0 ${
                  syncReady ? 'text-emerald-600' : 'text-slate-400'
                }`}
              />
              <span>Autosave</span>
              <input
                type="checkbox"
                checked={autosaveEnabled}
                onChange={(e) => setAutosaveEnabled(e.target.checked)}
                className="accent-[#173F35] cursor-pointer"
              />
            </label>

            <button
              type="button"
              onClick={() => void handleCreateNew('carousel')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-[#E7D8BE]" />
              <span>New Post</span>
            </button>
          </div>
        </div>

        {/* Slim Secondary Bar: Sub-Mode Switcher | Active Post Stepper | Status */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#FAF8F3] flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {activeSubModes.length > 0 && (
              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-white border border-[#E2DDD0] overflow-x-auto max-w-full">
                {activeSubModes.map((sub) => {
                  const Icon = sub.icon;
                  const active = activeSection === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setActiveSection(sub.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#173F35] text-white'
                          : 'text-slate-600 hover:bg-[#F5F3EE] hover:text-[#173F35]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={activeIdx <= 0}
                onClick={() => {
                  const prev = activeItemList[activeIdx - 1];
                  if (prev) handleSelectItem(prev.id);
                }}
                aria-label="Previous content item"
                className="p-1.5 rounded-lg bg-white border border-[#E2DDD0] text-slate-700 hover:bg-[#F5F3EE] disabled:opacity-35 cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <select
                value={activeItem.id}
                onChange={(e) => handleSelectItem(e.target.value)}
                aria-label="Select active studio content item"
                className="rounded-lg bg-white border border-[#E2DDD0] text-[#132A23] px-2.5 py-1.5 text-xs font-semibold max-w-[230px]"
              >
                {items.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.dayNumber > 0 ? `Day ${String(it.dayNumber).padStart(2, '0')} · ` : ''}
                    {it.title}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={activeIdx === -1 || activeIdx >= activeItemList.length - 1}
                onClick={() => {
                  const next = activeItemList[activeIdx + 1];
                  if (next) handleSelectItem(next.id);
                }}
                aria-label="Next content item"
                className="p-1.5 rounded-lg bg-white border border-[#E2DDD0] text-slate-700 hover:bg-[#F5F3EE] disabled:opacity-35 cursor-pointer shrink-0"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <span className="hidden md:inline text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
              {activeItem.slides.length} slides · QC {activeQcScore}/8
            </span>

            <select
              value={activeItem.status}
              onChange={(e) =>
                void handleUpdateStatus(activeItem, e.target.value as SocialContentStatus)
              }
              aria-label="Change active item workflow status"
              className="rounded-lg bg-white border border-[#E2DDD0] text-[#173F35] px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap"
            >
              <option value="draft">Draft</option>
              <option value="review">In Review</option>
              <option value="approved">Approved</option>
              <option value="scheduled">Scheduled</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>
      </div>

      {/* Live Automatic Brand Asset Cleanup Notice (visible from any Studio tab) */}
      {(studioAutoBusy || studioAutoNotice) && (
        <div
          className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
            studioAutoIsError
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles
              className={`w-4 h-4 shrink-0 ${
                studioAutoBusy ? 'animate-pulse text-[#173F35]' : studioAutoIsError ? 'text-amber-700' : 'text-emerald-700'
              }`}
            />
            <span className="font-medium truncate">
              {studioAutoBusy ? studioAutoProgress || 'Auto-organizing uploaded brand assets...' : studioAutoNotice}
            </span>
          </div>
          {!studioAutoBusy && (
            <div className="flex items-center gap-2 shrink-0">
              {activeSection !== 'assets' && (
                <button
                  type="button"
                  onClick={() => setActiveSection('assets')}
                  className="px-2.5 py-1 rounded-lg bg-[#173F35] text-white font-semibold hover:bg-[#1E5144] cursor-pointer"
                >
                  View Brand Assets
                </button>
              )}
              {studioAutoOutcomes.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleUndoStudioAutoOrganize()}
                  className="px-2.5 py-1 rounded-lg border border-emerald-300 bg-white text-emerald-900 font-semibold hover:bg-emerald-100 cursor-pointer"
                >
                  Undo
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setStudioAutoNotice('');
                  setStudioAutoOutcomes([]);
                }}
                className="px-2 py-1 rounded-lg text-slate-600 hover:bg-black/5 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      {/* Full-Width Canva-Style Studio Workspace (Zero cramped sidebar!) */}
      <div className="min-w-0">
        <div>
          {activeSection === 'dashboard' || activeSection === 'tracker' ? (
            <StudioDashboardSection
              mode={activeSection === 'tracker' ? 'tracker' : 'dashboard'}
              items={filteredItems}
              metrics={metrics}
              igConnected={igConnected}
              igAccount={igAccount}
              igSyncing={igSyncing}
              igLastSyncedAtMs={igLastSyncedAtMs}
              onSyncInstagram={() => void handleSyncInstagram()}
              onSelectItem={handleSelectItem}
              onNavigateSection={setActiveSection}
              onCreateNew={(preset) => void handleCreateNew(preset)}
              onUpdateStatus={(it, status) => void handleUpdateStatus(it, status)}
            />
          ) : activeSection === 'feed' ? (
            <FeedCarouselStudioSection
              items={filteredItems}
              activeItem={activeItem}
              customAssets={customAssets}
              hiddenBuiltinIds={hiddenBuiltinIds}
              onSelectItem={(id) => handleSelectItem(id)}
              onChangeDraft={handleChangeDraft}
              onSaveDraft={persistDraft}
              onDeleteDraft={handleDeleteDraft}
              saving={saving}
            />
          ) : activeSection === 'stories' || activeSection === 'quizzes' ? (
            <StoriesAndQuizzesSection
              mode={activeSection}
              activeItem={activeItem}
              customAssets={customAssets}
              hiddenBuiltinIds={hiddenBuiltinIds}
              placeVisionCache={placeVisionCache}
              onSavePlaceVisionCache={handleSavePlaceVisionCache}
              onChangeDraft={handleChangeDraft}
              onSaveDraft={persistDraft}
              onCreateStoryItem={handleCreateStoryItem}
              saving={saving}
            />
          ) : activeSection === 'reels' || activeSection === 'animations' ? (
            <ReelsAndAnimationSection
              mode={activeSection}
              activeItem={activeItem}
              customAssets={customAssets}
              hiddenBuiltinIds={hiddenBuiltinIds}
              onChangeDraft={handleChangeDraft}
              onSaveDraft={persistDraft}
              saving={saving}
            />
          ) : activeSection === 'calendar' || activeSection === 'captions' ? (
            <CalendarAndCaptionsSection
              mode={activeSection}
              items={filteredItems}
              activeItem={activeItem}
              onSelectItem={handleSelectItem}
              onNavigateSection={setActiveSection}
              onChangeDraft={handleChangeDraft}
              onSaveDraft={persistDraft}
              onRescheduleItem={handleRescheduleItem}
              saving={saving}
            />
          ) : (
            <AssetsAnalyticsAiSection
              mode={activeSection}
              items={items}
              activeItem={activeItem}
              customAssets={customAssets}
              hiddenBuiltinIds={hiddenBuiltinIds}
              placeVisionCache={placeVisionCache}
              onSavePlaceVisionCache={handleSavePlaceVisionCache}
              metrics={metrics}
              onApplyAssetBackground={(url, targetSection = 'feed', targetFormat) => {
                if (targetSection === 'stories') {
                  const updatedStories = activeItem.stories.map((st, idx) =>
                    idx === 0 ? { ...st, backgroundImageUrl: url } : st
                  );
                  handleChangeDraft({
                    ...activeItem,
                    backgroundAssetUrl: url,
                    stories: updatedStories,
                  });
                } else {
                  const updatedSlides = activeItem.slides.map((s, idx) =>
                    idx === 0 ? { ...s, backgroundImageUrl: url } : s
                  );
                  handleChangeDraft({
                    ...activeItem,
                    ...(targetFormat ? { format: targetFormat } : {}),
                    backgroundAssetUrl: url,
                    slides: updatedSlides,
                  });
                }
              }}
              onUploadAsset={async (asset) => {
                await saveSocialStudioAsset(asset, true);
              }}
              onUpdateAsset={async (asset) => {
                await saveSocialStudioAsset(asset, false);
              }}
              onDeleteAsset={deleteSocialStudioAsset}
              onHideBuiltinAsset={handleHideBuiltinAsset}
              onUnhideBuiltinAsset={handleUnhideBuiltinAsset}
              onRestoreHiddenBuiltins={handleRestoreHiddenBuiltins}
              onSaveMetric={saveSocialStudioMetric}
              onDeleteMetric={deleteSocialStudioMetric}
              onSaveGeneratedCampaign={handleSaveGeneratedCampaign}
              onCreateGuessStoryFromAsset={handleCreateGuessStoryFromAsset}
              onNavigateSection={setActiveSection}
              onSelectItem={handleSelectItem}
              igConnected={igConnected}
              igConfigured={igConfigured}
              igCallbackUrl={igCallbackUrl}
              igAccount={igAccount}
              igDailyInsights={igDailyInsights}
              igLastSyncedAtMs={igLastSyncedAtMs}
              igSyncing={igSyncing}
              igAutoLinkStatus={igAutoLinkStatus}
              onToggleAutoLinkStatus={setIgAutoLinkStatus}
              igSyncMessage={igSyncMessage}
              igSyncError={igSyncError}
              onRefreshInstagramAuthStatus={handleRefreshInstagramAuthStatus}
              onSyncInstagram={handleSyncInstagram}
              onDisconnectInstagram={handleDisconnectInstagram}
            />
          )}
        </div>
      </div>
    </div>
  );
}
