import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  Layers,
  Link2,
  Maximize2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  ScanEye,
  Search,
  Sparkles,
  Trash2,
  Unlink,
  Upload,
  X,
} from 'lucide-react';
import {
  BUILTIN_BRAND_ASSETS,
  DEFAULT_ANIMATION_CONFIG,
  DEFAULT_QC_CHECKLIST,
} from '../../data/socialStudioData';
import {
  CURATED_KAZAKHSTAN_SUBJECTS,
  CURATED_SUBJECT_CATEGORIES,
} from '../../data/curatedSubjectAssets';
import { auth } from '../../firebase';
import type {
  AiGeneratedCampaign,
  CuratedSubjectCategory,
  InstagramRatioKey,
  PlaceVisionScanResult,
  SocialFormatKey,
  SocialPlatformKey,
  SocialStudioAsset,
  SocialStudioItem,
  SocialStudioMetric,
  StudioSectionId,
} from '../../types';
import {
  autoNameAndCategorizeAssets,
  deriveOrganizationFromVisionScan,
  isAutoOrganizeInFlight,
  loadAutoOrganizedIds,
  looksUnorganizedAsset,
  persistAutoOrganizedIds,
  setAutoOrganizeInFlight,
  type AssetOrganizationOutcome,
} from '../../utils/assetAutoOrganizer';
import {
  BUILTIN_PLACE_ID_SET,
  inspectBrandAssetsForPlaces,
  isScanValidPlace,
  partitionCustomAssetsForPlaces,
} from '../../utils/guessThePlaceStories';
import {
  adaptAssetDataUrlToRatio,
  compressImageFileForAssetLibrary,
  convertAssetUrlToPngBlob,
  describeAssetRatio,
  exportAssetAllRatiosZip,
  INSTAGRAM_RATIO_LIST,
  INSTAGRAM_RATIO_MAP,
  resolveRatioDimensions,
  triggerBlobDownload,
  type AssetOrientationKey,
} from '../../utils/socialStudioExport';
import { computeAssetFingerprint } from '../../utils/socialStudioSync';
import {
  fetchInstagramAuthUrl,
  isTrustedOAuthOrigin,
  parseSyncedMetricMeta,
  type InstagramAccountSummary,
  type InstagramAuthStatus,
  type InstagramDailyInsightPoint,
  type InstagramOAuthProvider,
} from '../../utils/instagramSync';

const BRAND_SWATCHES = [
  { name: 'Forest Green', hex: '#173F35', role: 'Primary Qazaqsha heritage surface & headline ink' },
  { name: 'Heritage Gold', hex: '#9B7845', role: 'Accent rules, borders, and editorial highlights' },
  { name: 'Parchment Ivory', hex: '#F5F5F0', role: 'Primary neutral canvas and background' },
  { name: 'Pure White', hex: '#FFFFFF', role: 'Clean card surface and high-contrast overlay type' },
  { name: 'Deep Navy', hex: '#0F2447', role: 'Secondary authority & Quiz interface contrast' },
  { name: 'Steppe Teal', hex: '#0D9488', role: 'Transliteration & pronunciation guides' },
];

const QUICK_AI_TOPICS = [
  'Kazakh Hospitality & Tea Etiquette (Қонақжайлылық)',
  'How to Pronounce Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І',
  'Ordering Food & Coffee in Almaty Cafés',
  'Respectful Сіз vs Casual Сен in Daily Life',
  'Kazakh Vowel Harmony (Үндестік заңы) Made Visual',
  '5 Warm Blessings & Wishes (Ақ жол, Ас болсын, Сәттілік)',
];

const AI_MODIFIER_ACTIONS: Array<{ id: string; label: string }> = [
  { id: 'regenerate', label: 'Regenerate' },
  { id: 'improve_design', label: 'Improve Design' },
  { id: 'more_engaging', label: 'More Engaging' },
  { id: 'more_educational', label: 'More Educational' },
  { id: 'shorter', label: 'Make Shorter' },
  { id: 'more_sophisticated', label: 'More Sophisticated' },
  { id: 'change_visual_style', label: 'Change Visual Style' },
  { id: 'another_variation', label: 'Another Variation' },
];

const BUILTIN_ID_SET = new Set(BUILTIN_BRAND_ASSETS.map((b) => b.id));

const UPLOAD_CATEGORY_OPTIONS: Array<{
  value: SocialStudioAsset['category'];
  label: string;
}> = [
  { value: 'upload', label: 'Custom Upload' },
  { value: 'background', label: 'Background / Photo' },
  { value: 'logo', label: 'Brand Logo / Emblem' },
  { value: 'ornament', label: 'Kazakh Ornament' },
  { value: 'template', label: 'Frame / Template' },
];

const ASSET_FOLDER_PRESETS = [
  'Custom Uploads',
  'Brand Marks',
  'Kazakh Ornaments',
  'Kazakhstan Landmarks',
  'Kazakhstan Architecture',
  'Kazakhstan Cities',
  'Kazakhstan Cuisine',
  'Kazakhstan Infrastructure',
  'Monuments & History',
  'Culture & People',
  'Maps & Geography',
  'Editorial Backdrops',
  'Kazakh Alphabet Art',
  'Kazakh Phrase Badges',
  'Carousel & Story Frames',
  'CEFR & Certificates',
];

type AssetBucketKey =
  | 'ALL'
  | 'logo'
  | 'ornament'
  | 'landmarks'
  | 'culture'
  | 'background'
  | 'template'
  | 'study'
  | 'uploads';

const ASSET_BUCKET_TABS: Array<{ key: AssetBucketKey; label: string }> = [
  { key: 'ALL', label: 'All Assets' },
  { key: 'logo', label: 'Logos & Marks' },
  { key: 'ornament', label: 'Ornaments' },
  { key: 'landmarks', label: 'Landmarks & Places' },
  { key: 'culture', label: 'Culture & Cuisine' },
  { key: 'background', label: 'Backdrops & Photos' },
  { key: 'template', label: 'Frames & Templates' },
  { key: 'study', label: 'Alphabet & Phrases' },
  { key: 'uploads', label: 'Custom Uploads' },
];

type AssetSortKey = 'newest' | 'name' | 'folder' | 'ratio';
type PreviewBackdropMode = 'soft' | 'checker' | 'dark';

function getAssetLibraryBucket(
  asset: SocialStudioAsset,
  isAiPlace: boolean
): Exclude<AssetBucketKey, 'ALL'> {
  if (asset.category === 'logo') return 'logo';
  if (asset.category === 'ornament') return 'ornament';
  if (
    isAiPlace ||
    /landmark|place|architecture|cities|monument|geography|map|infrastructure/i.test(asset.folder)
  ) {
    return 'landmarks';
  }
  if (/cuisine|food|tea|culture|people|heritage|music|craft/i.test(asset.folder)) {
    return 'culture';
  }
  if (/alphabet|phrase|vocab|study|grammar/i.test(asset.folder)) {
    return 'study';
  }
  if (
    asset.category === 'template' ||
    /frame|template|certificate|cefr/i.test(asset.folder)
  ) {
    return 'template';
  }
  if (asset.category === 'background') return 'background';
  return 'uploads';
}

function getPreviewBackdropClass(
  backdrop: PreviewBackdropMode,
  isTransparentCandidate: boolean
): string {
  if (backdrop === 'dark') return 'bg-[#122B24]';
  if (backdrop === 'checker' || (backdrop === 'soft' && isTransparentCandidate)) {
    return 'bg-[#F5F3EE] [background-image:linear-gradient(45deg,#E6E2D8_25%,transparent_25%),linear-gradient(-45deg,#E6E2D8_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#E6E2D8_75%),linear-gradient(-45deg,transparent_75%,#E6E2D8_75%)] [background-size:16px_16px] [background-position:0_0,0_8px,8px_-8px,-8px_0]';
  }
  return 'bg-[#ECE8DE]';
}

function formatAssetFormatLabel(mimeType: string): string {
  if (mimeType.includes('svg')) return 'SVG';
  if (mimeType.includes('png')) return 'PNG';
  if (mimeType.includes('webp')) return 'WebP';
  if (mimeType.includes('jpeg') || mimeType.includes('jpg')) return 'JPG';
  return 'IMG';
}

function getRatioUsageHint(orientation: AssetOrientationKey, ratioText: string): string {
  if (orientation === 'story') {
    return `Tall ${ratioText} vertical graphic — ideal for Instagram Stories & Reels. Use Fit mode on square or feed posts so nothing gets clipped.`;
  }
  if (orientation === 'portrait') {
    return `Portrait ${ratioText} framing — ideal for 4:5 Instagram feed posts and carousels without cropping.`;
  }
  if (orientation === 'square') {
    return `Balanced ${ratioText} square — fits smoothly across grid posts, badges, and profile icons.`;
  }
  return `Wide ${ratioText} landscape — ideal for banners, 1.91:1 feed headers, and horizontal slides. Use Fit mode for 4:5 or 9:16 Stories to keep the full composition.`;
}

export function AssetsAnalyticsAiSection({
  mode,
  items,
  activeItem,
  customAssets,
  hiddenBuiltinIds = [],
  placeVisionCache = {},
  onSavePlaceVisionCache,
  metrics,
  onApplyAssetBackground,
  onUploadAsset,
  onUpdateAsset,
  onDeleteAsset,
  onHideBuiltinAsset,
  onUnhideBuiltinAsset,
  onRestoreHiddenBuiltins,
  onSaveMetric,
  onDeleteMetric,
  onSaveGeneratedCampaign,
  onCreateGuessStoryFromAsset,
  onNavigateSection,
  onSelectItem,
  igConnected = false,
  igConfigured = true,
  igCallbackUrl = '',
  igAccount = null,
  igDailyInsights = [],
  igLastSyncedAtMs = 0,
  igSyncing = false,
  igAutoLinkStatus = true,
  onToggleAutoLinkStatus,
  igSyncMessage = '',
  igSyncError = '',
  onRefreshInstagramAuthStatus,
  onSyncInstagram,
  onDisconnectInstagram,
}: {
  mode: 'assets' | 'analytics' | 'ai_generator';
  items: SocialStudioItem[];
  activeItem: SocialStudioItem;
  customAssets: SocialStudioAsset[];
  hiddenBuiltinIds?: string[];
  placeVisionCache?: Record<string, PlaceVisionScanResult>;
  onSavePlaceVisionCache?: (cache: Record<string, PlaceVisionScanResult>) => void;
  metrics: SocialStudioMetric[];
  onApplyAssetBackground: (
    url: string,
    targetSection?: 'feed' | 'stories',
    targetFormat?: SocialFormatKey
  ) => void;
  onUploadAsset: (asset: SocialStudioAsset) => Promise<void>;
  onUpdateAsset?: (asset: SocialStudioAsset) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
  onHideBuiltinAsset: (assetId: string) => Promise<void>;
  onUnhideBuiltinAsset: (assetId: string) => Promise<void>;
  onRestoreHiddenBuiltins: () => Promise<void>;
  onSaveMetric: (metric: SocialStudioMetric, isNew: boolean) => Promise<void>;
  onDeleteMetric: (metricId: string) => Promise<void>;
  onSaveGeneratedCampaign: (item: SocialStudioItem) => Promise<void>;
  onCreateGuessStoryFromAsset?: (asset: SocialStudioAsset) => Promise<string | void> | string | void;
  onNavigateSection: (section: StudioSectionId) => void;
  onSelectItem?: (id: string, targetSection?: StudioSectionId) => void;
  igConnected?: boolean;
  igConfigured?: boolean;
  igCallbackUrl?: string;
  igAccount?: InstagramAccountSummary | null;
  igDailyInsights?: InstagramDailyInsightPoint[];
  igLastSyncedAtMs?: number;
  igSyncing?: boolean;
  igAutoLinkStatus?: boolean;
  onToggleAutoLinkStatus?: (enabled: boolean) => void;
  igSyncMessage?: string;
  igSyncError?: string;
  onRefreshInstagramAuthStatus?: () => Promise<InstagramAuthStatus | null>;
  onSyncInstagram?: () => Promise<void>;
  onDisconnectInstagram?: () => Promise<void>;
}) {
  // Brand Asset Library state
  const [folderFilter, setFolderFilter] = useState<string>('ALL');
  const [bucketFilter, setBucketFilter] = useState<AssetBucketKey>('ALL');
  const [orientationFilter, setOrientationFilter] = useState<AssetOrientationKey | 'ALL'>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'custom' | 'builtin'>('ALL');
  const [sortBy, setSortBy] = useState<AssetSortKey>('newest');
  const [groupByFolder, setGroupByFolder] = useState(false);
  const [showCuratedSubjects, setShowCuratedSubjects] = useState(false);
  const [subjectCategoryFilter, setSubjectCategoryFilter] = useState<CuratedSubjectCategory | 'ALL'>('ALL');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('ALL');
  const [activeRatio, setActiveRatio] = useState<InstagramRatioKey>('native');
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [previewBackdrop, setPreviewBackdrop] = useState<PreviewBackdropMode>('soft');
  const [assetSearch, setAssetSearch] = useState<string>('');
  const [uploadName, setUploadName] = useState('');
  const [uploadFolder, setUploadFolder] = useState('Custom Uploads');
  const [uploadCategory, setUploadCategory] = useState<SocialStudioAsset['category']>('upload');
  const [dragOverUpload, setDragOverUpload] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState(false);
  const [autoOrganizeOnUpload, setAutoOrganizeOnUpload] = useState(true);
  const [scanningPlaces, setScanningPlaces] = useState(false);
  const [organizingAssets, setOrganizingAssets] = useState(false);
  const [organizeProgressText, setOrganizeProgressText] = useState('');
  const [organizedSummary, setOrganizedSummary] = useState<AssetOrganizationOutcome[]>([]);
  const autoRanOrganizeRef = useRef<Set<string>>(new Set());
  const userUndidAutoRef = useRef(false);
  const autoOrganizeStartedRef = useRef(false);
  const [deletingAssetId, setDeletingAssetId] = useState<string | null>(null);
  const [downloadingPngId, setDownloadingPngId] = useState<string | null>(null);
  const [downloadingZipId, setDownloadingZipId] = useState<string | null>(null);
  const [creatingGuessStoryId, setCreatingGuessStoryId] = useState<string | null>(null);
  const [lastDeletedBuiltin, setLastDeletedBuiltin] = useState<{ id: string; name: string } | null>(null);
  const [assetNotice, setAssetNotice] = useState('');
  const [copiedHex, setCopiedHex] = useState('');
  const [lightboxAssetId, setLightboxAssetId] = useState<string | null>(null);
  const [editingAsset, setEditingAsset] = useState<SocialStudioAsset | null>(null);
  const [editDraft, setEditDraft] = useState<{
    name: string;
    folder: string;
    category: SocialStudioAsset['category'];
    notes: string;
  }>({ name: '', folder: 'Custom Uploads', category: 'upload', notes: '' });
  const [savingEdit, setSavingEdit] = useState(false);
  const [smartNamingSingle, setSmartNamingSingle] = useState(false);
  const [editError, setEditError] = useState('');

  // Manual Analytics state
  const [metricForm, setMetricForm] = useState({
    itemId: activeItem.id,
    itemTitle: activeItem.title,
    category: activeItem.pillar || 'Vocabulary',
    format: activeItem.format || 'carousel',
    platform: 'instagram' as SocialPlatformKey,
    dateLabel: new Date().toISOString().slice(0, 10),
    reach: 0,
    impressions: 0,
    likes: 0,
    comments: 0,
    shares: 0,
    saves: 0,
    storyViews: 0,
    storyInteractions: 0,
    pollResponses: 0,
    reelViews: 0,
    avgWatchSeconds: 0,
    profileVisits: 0,
    followersGained: 0,
    notes: '',
  });
  const [editingMetricId, setEditingMetricId] = useState<string | null>(null);
  const [editingMetricCreatedMs, setEditingMetricCreatedMs] = useState<number>(0);
  const [metricFormatFilter, setMetricFormatFilter] = useState<'all' | 'reel' | 'carousel' | 'story' | 'feed'>('all');
  const [savingMetric, setSavingMetric] = useState(false);
  const [metricNotice, setMetricNotice] = useState('');
  const [oauthConnecting, setOauthConnecting] = useState(false);
  const [oauthError, setOauthError] = useState('');
  const [authProviderMode, setAuthProviderMode] = useState<InstagramOAuthProvider>('instagram');
  const [copiedCallbackUrl, setCopiedCallbackUrl] = useState(false);
  const [showIgAutoSync, setShowIgAutoSync] = useState(false);
  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const preloadedAuthRef = useRef<{
    url: string;
    provider: InstagramOAuthProvider;
    fetchedAtMs: number;
  } | null>(null);

  const stopOAuthPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  // Preload direct Instagram OAuth URL only when the user explicitly opens the optional Auto-Sync drawer
  useEffect(() => {
    if (mode !== 'analytics' || !showIgAutoSync || igConnected || !igConfigured) return;
    let active = true;
    void fetchInstagramAuthUrl(authProviderMode)
      .then((res) => {
        if (active && res.url) {
          preloadedAuthRef.current = {
            url: res.url,
            provider: res.provider,
            fetchedAtMs: Date.now(),
          };
        }
      })
      .catch(() => {
        preloadedAuthRef.current = null;
      });
    return () => {
      active = false;
    };
  }, [mode, showIgAutoSync, igConnected, igConfigured, authProviderMode]);

  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopOAuthPolling();
        popupRef.current = null;
        preloadedAuthRef.current = null;
        setOauthConnecting(false);
        setOauthError('');
        void (async () => {
          await onRefreshInstagramAuthStatus?.();
          await onSyncInstagram?.();
        })();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopOAuthPolling();
        popupRef.current = null;
        preloadedAuthRef.current = null;
        setOauthConnecting(false);
        setOauthError(String(event.data?.error || 'Instagram connection was not completed.'));
      }
    };

    window.addEventListener('message', handleOAuthMessage);
    return () => {
      window.removeEventListener('message', handleOAuthMessage);
      stopOAuthPolling();
    };
  }, [onRefreshInstagramAuthStatus, onSyncInstagram]);

  const handleConnectInstagramPopup = async () => {
    setOauthError('');
    if (!igConfigured) {
      const latest = await onRefreshInstagramAuthStatus?.();
      if (!latest?.configured) {
        setOauthError(
          'Add INSTAGRAM_CLIENT_ID (Instagram App ID) and INSTAGRAM_CLIENT_SECRET (Instagram App Secret) in AI Studio Settings > Secrets first, then click Check Secrets.'
        );
        return;
      }
    }
    setOauthConnecting(true);

    // Check preloaded authorize URL for instant synchronous gesture opening
    const preloaded = preloadedAuthRef.current;
    const isFresh =
      preloaded &&
      preloaded.provider === authProviderMode &&
      Date.now() - preloaded.fetchedAtMs < 4 * 60 * 1000;

    if (isFresh) {
      preloadedAuthRef.current = null;
      const popup = window.open(
        preloaded.url,
        'qazaqsha_instagram_oauth',
        'width=620,height=720'
      );
      if (!popup) {
        setOauthConnecting(false);
        setOauthError(
          'Your browser blocked the Instagram sign-in popup. Allow popups for this site and click Connect again.'
        );
        return;
      }
      popupRef.current = popup;
      stopOAuthPolling();
      pollTimerRef.current = window.setInterval(() => {
        if (!popup.closed) return;
        stopOAuthPolling();
        popupRef.current = null;
        setOauthConnecting(false);
        void (async () => {
          const status = await onRefreshInstagramAuthStatus?.();
          if (status?.connected) {
            await onSyncInstagram?.();
          }
        })();
      }, 600);
      return;
    }

    // Reserve popup synchronously inside the click gesture, then navigate directly to Instagram OAuth
    const popup = window.open('', 'qazaqsha_instagram_oauth', 'width=620,height=720');
    if (!popup) {
      setOauthConnecting(false);
      setOauthError(
        'Your browser blocked the Instagram sign-in popup. Allow popups for this site and try again.'
      );
      return;
    }
    try {
      popup.document.write(
        '<p style="font-family:system-ui,sans-serif;padding:24px;color:#173F35;">Connecting to Instagram...</p>'
      );
    } catch {
      // Ignore cross-origin document access
    }

    try {
      const { url } = await fetchInstagramAuthUrl(authProviderMode);
      popupRef.current = popup;
      popup.location.href = url;
      stopOAuthPolling();
      pollTimerRef.current = window.setInterval(() => {
        if (!popup.closed) return;
        stopOAuthPolling();
        popupRef.current = null;
        setOauthConnecting(false);
        void (async () => {
          const status = await onRefreshInstagramAuthStatus?.();
          if (status?.connected) {
            await onSyncInstagram?.();
          }
        })();
      }, 600);
    } catch (err) {
      try {
        popup.close();
      } catch {
        // Ignore close failure
      }
      popupRef.current = null;
      setOauthConnecting(false);
      await onRefreshInstagramAuthStatus?.();
      setOauthError(
        err instanceof Error
          ? err.message
          : 'Unable to open Instagram OAuth. Make sure INSTAGRAM_CLIENT_ID and INSTAGRAM_CLIENT_SECRET are saved in Settings > Secrets.'
      );
    }
  };

  // AI Content Generator state
  const [aiTopic, setAiTopic] = useState(QUICK_AI_TOPICS[0]);
  const [aiCampaignFocus, setAiCampaignFocus] = useState<
    'carousel' | 'guess_story' | 'grammar_spotlight' | 'spoken_reel'
  >('carousel');
  const [aiCefrLevel, setAiCefrLevel] = useState<'A1' | 'A2' | 'B1' | 'B2' | 'C1'>('A1');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiCampaign, setAiCampaign] = useState<AiGeneratedCampaign | null>(null);
  const [savingAi, setSavingAi] = useState(false);
  const [aiSavedNotice, setAiSavedNotice] = useState('');

  const customAssetPartition = useMemo(
    () => partitionCustomAssetsForPlaces(customAssets, placeVisionCache),
    [customAssets, placeVisionCache]
  );

  const hiddenBuiltinSet = useMemo(() => new Set(hiddenBuiltinIds), [hiddenBuiltinIds]);

  const allAssets = useMemo(() => {
    const builtins: SocialStudioAsset[] = BUILTIN_BRAND_ASSETS.filter(
      (b) => !hiddenBuiltinSet.has(b.id)
    ).map((b) => ({
      ...b,
      createdAtMs: 0,
      updatedAtMs: 0,
    }));
    return [...customAssets, ...builtins];
  }, [customAssets, hiddenBuiltinSet]);

  const assetMetaMap = useMemo(() => {
    const map = new Map<
      string,
      {
        isCustom: boolean;
        isAiPlace: boolean;
        isAiRejected: boolean;
        visionMatchesFp: boolean;
        visionScan?: PlaceVisionScanResult;
        bucket: Exclude<AssetBucketKey, 'ALL'>;
        ratioInfo: ReturnType<typeof describeAssetRatio>;
      }
    >();
    for (const a of allAssets) {
      const isCustom = !BUILTIN_ID_SET.has(a.id);
      const visionScan = isCustom ? placeVisionCache[a.id] : undefined;
      const visionMatchesFp = Boolean(
        isCustom && visionScan && visionScan.fingerprint === computeAssetFingerprint(a)
      );
      const validPlaceScan = isScanValidPlace(visionScan);
      const isAiPlace = visionMatchesFp && validPlaceScan;
      const isAiRejected = visionMatchesFp && !validPlaceScan;
      map.set(a.id, {
        isCustom,
        isAiPlace,
        isAiRejected,
        visionMatchesFp,
        visionScan,
        bucket: getAssetLibraryBucket(a, isAiPlace),
        ratioInfo: describeAssetRatio(a.width, a.height),
      });
    }
    return map;
  }, [allAssets, placeVisionCache]);

  const bucketCounts = useMemo(() => {
    const counts = new Map<AssetBucketKey, number>();
    counts.set('ALL', allAssets.length);
    for (const a of allAssets) {
      const bucket = assetMetaMap.get(a.id)?.bucket || 'uploads';
      counts.set(bucket, (counts.get(bucket) || 0) + 1);
    }
    return counts;
  }, [allAssets, assetMetaMap]);

  const orientationCounts = useMemo(() => {
    const counts: Record<AssetOrientationKey, number> = {
      square: 0,
      portrait: 0,
      story: 0,
      landscape: 0,
    };
    for (const a of allAssets) {
      const info = assetMetaMap.get(a.id)?.ratioInfo;
      if (info) counts[info.orientation] += 1;
    }
    return counts;
  }, [allAssets, assetMetaMap]);

  const builtinCount = useMemo(
    () => allAssets.length - customAssets.length,
    [allAssets.length, customAssets.length]
  );

  const folderCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of allAssets) {
      const meta = assetMetaMap.get(a.id);
      if (bucketFilter !== 'ALL' && meta?.bucket !== bucketFilter) continue;
      if (sourceFilter === 'custom' && !meta?.isCustom) continue;
      if (sourceFilter === 'builtin' && meta?.isCustom) continue;
      counts.set(a.folder, (counts.get(a.folder) || 0) + 1);
    }
    return counts;
  }, [allAssets, assetMetaMap, bucketFilter, sourceFilter]);

  const folders = useMemo(
    () => ['ALL', ...Array.from(folderCounts.keys()).sort((a, b) => a.localeCompare(b))],
    [folderCounts]
  );

  const subjectCategoryCounts = useMemo(() => {
    const counts = new Map<CuratedSubjectCategory, number>();
    for (const a of allAssets) {
      if (a.subjectCategory) {
        counts.set(a.subjectCategory, (counts.get(a.subjectCategory) || 0) + 1);
      }
    }
    return counts;
  }, [allAssets]);

  const visibleCuratedSubjects = useMemo(() => {
    if (subjectCategoryFilter === 'ALL') return CURATED_KAZAKHSTAN_SUBJECTS;
    return CURATED_KAZAKHSTAN_SUBJECTS.filter((s) => s.category === subjectCategoryFilter);
  }, [subjectCategoryFilter]);

  const activeSubjectEntry = useMemo(
    () => CURATED_KAZAKHSTAN_SUBJECTS.find((s) => s.id === selectedSubjectId) || null,
    [selectedSubjectId]
  );

  const visibleAssets = useMemo(() => {
    const q = assetSearch.trim().toLowerCase();
    const filtered = allAssets.filter((a) => {
      const meta = assetMetaMap.get(a.id);
      if (sourceFilter === 'custom' && !meta?.isCustom) return false;
      if (sourceFilter === 'builtin' && meta?.isCustom) return false;
      if (bucketFilter !== 'ALL' && meta?.bucket !== bucketFilter) return false;
      if (orientationFilter !== 'ALL' && meta?.ratioInfo.orientation !== orientationFilter) {
        return false;
      }
      if (folderFilter !== 'ALL' && a.folder !== folderFilter) return false;
      if (subjectCategoryFilter !== 'ALL' && a.subjectCategory !== subjectCategoryFilter) {
        return false;
      }
      if (activeSubjectEntry) {
        const matchesPrimary = a.id === activeSubjectEntry.primaryAssetId;
        const matchesMeta = a.curatedSubjectId === activeSubjectEntry.id;
        const searchToken = activeSubjectEntry.title.toLowerCase().split('(')[0].trim();
        const matchesName = a.name.toLowerCase().includes(searchToken);
        if (!matchesPrimary && !matchesMeta && !matchesName) return false;
      }
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.folder.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        (meta?.ratioInfo.shortLabel || '').toLowerCase().includes(q) ||
        (meta?.visionScan?.placeTitle || '').toLowerCase().includes(q) ||
        (a.subjectCategory || '').toLowerCase().includes(q) ||
        (a.curatedSubjectLabel || '').toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'folder') {
        const folderCmp = a.folder.localeCompare(b.folder);
        return folderCmp !== 0 ? folderCmp : a.name.localeCompare(b.name);
      }
      if (sortBy === 'ratio') {
        const ra = assetMetaMap.get(a.id)?.ratioInfo.numericRatio || 1;
        const rb = assetMetaMap.get(b.id)?.ratioInfo.numericRatio || 1;
        return ra - rb;
      }
      // newest: custom uploads by createdAtMs desc, then built-ins grouped neatly
      const aCustom = assetMetaMap.get(a.id)?.isCustom ? 1 : 0;
      const bCustom = assetMetaMap.get(b.id)?.isCustom ? 1 : 0;
      if (aCustom !== bCustom) return bCustom - aCustom;
      return (b.createdAtMs || 0) - (a.createdAtMs || 0);
    });
    return sorted;
  }, [
    allAssets,
    assetMetaMap,
    sourceFilter,
    bucketFilter,
    orientationFilter,
    folderFilter,
    subjectCategoryFilter,
    activeSubjectEntry,
    assetSearch,
    sortBy,
  ]);

  const groupedVisibleAssets = useMemo(() => {
    const groups = new Map<string, SocialStudioAsset[]>();
    for (const a of visibleAssets) {
      const existing = groups.get(a.folder) || [];
      existing.push(a);
      groups.set(a.folder, existing);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [visibleAssets]);

  const lightboxAsset = useMemo(
    () => (lightboxAssetId ? allAssets.find((a) => a.id === lightboxAssetId) || null : null),
    [lightboxAssetId, allAssets]
  );

  useEffect(() => {
    if (!lightboxAssetId && !editingAsset) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingAsset) {
          setEditingAsset(null);
        } else {
          setLightboxAssetId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxAssetId, editingAsset]);

  const hasActiveAssetFilters =
    bucketFilter !== 'ALL' ||
    folderFilter !== 'ALL' ||
    orientationFilter !== 'ALL' ||
    sourceFilter !== 'ALL' ||
    subjectCategoryFilter !== 'ALL' ||
    selectedSubjectId !== 'ALL' ||
    assetSearch.trim().length > 0;

  const resetAssetFilters = () => {
    setBucketFilter('ALL');
    setFolderFilter('ALL');
    setOrientationFilter('ALL');
    setSourceFilter('ALL');
    setSubjectCategoryFilter('ALL');
    setSelectedSubjectId('ALL');
    setAssetSearch('');
  };

  const openEditAssetModal = (asset: SocialStudioAsset) => {
    setEditError('');
    setEditingAsset(asset);
    setEditDraft({
      name: asset.name,
      folder: asset.folder,
      category: asset.category,
      notes: asset.notes || '',
    });
  };

  const handleSaveAssetEdit = async () => {
    if (!editingAsset || !onUpdateAsset) return;
    const cleanName = editDraft.name.trim().slice(0, 140);
    if (!cleanName) {
      setEditError('Please enter a name for this asset.');
      return;
    }
    setSavingEdit(true);
    setEditError('');
    try {
      const updated: SocialStudioAsset = {
        ...editingAsset,
        name: cleanName,
        folder: (editDraft.folder.trim() || 'Custom Uploads').slice(0, 80),
        category: editDraft.category,
        notes: editDraft.notes.trim().slice(0, 500),
        updatedAtMs: Date.now(),
      };
      await onUpdateAsset(updated);
      setEditingAsset(null);
      setAssetNotice(`Updated "${updated.name}" (${updated.folder}).`);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Unable to save asset changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const unorganizedCustomAssets = useMemo(
    () => customAssets.filter((a) => looksUnorganizedAsset(a)),
    [customAssets]
  );

  const quickSortableFromCache = useMemo(
    () =>
      unorganizedCustomAssets
        .map((a) => {
          const scan = placeVisionCache[a.id];
          const derived = deriveOrganizationFromVisionScan(a, scan);
          return derived && scan ? { asset: a, scan, derived } : null;
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [unorganizedCustomAssets, placeVisionCache]
  );

  const handleInstantQuickSortFromCache = async () => {
    if (!onUpdateAsset || quickSortableFromCache.length === 0) return;
    setOrganizingAssets(true);
    setOrganizeProgressText(`Applying names & categories to ${quickSortableFromCache.length} assets...`);
    setOrganizedSummary([]);
    setAssetNotice('');
    const done: AssetOrganizationOutcome[] = [];
    const errors: string[] = [];
    try {
      for (let i = 0; i < quickSortableFromCache.length; i++) {
        const entry = quickSortableFromCache[i];
        setOrganizeProgressText(
          `Sorting ${i + 1}/${quickSortableFromCache.length}: ${entry.derived.updatedAsset.name}`
        );
        try {
          await onUpdateAsset(entry.derived.updatedAsset);
          done.push({ ...entry.derived, placeScan: entry.scan });
        } catch (err) {
          errors.push(err instanceof Error ? err.message : 'Unable to save asset.');
        }
      }
      if (done.length > 0) {
        setOrganizedSummary(done);
        setAssetNotice(
          `Renamed & categorized ${done.length} brand asset${done.length === 1 ? '' : 's'} instantly from existing scans.`
        );
      } else if (errors.length > 0) {
        setAssetNotice(errors[0]);
      }
    } finally {
      setOrganizingAssets(false);
      setOrganizeProgressText('');
    }
  };

  const handleUndoOrganizedSummary = async () => {
    if (!onUpdateAsset || organizedSummary.length === 0) return;
    userUndidAutoRef.current = true;
    setOrganizingAssets(true);
    setOrganizeProgressText(`Reverting ${organizedSummary.length} assets...`);
    try {
      for (const o of organizedSummary) {
        await onUpdateAsset({
          ...o.updatedAsset,
          name: o.previousName,
          folder: o.previousFolder,
          category: o.previousCategory,
          notes: o.previousNotes,
          updatedAtMs: Date.now(),
        });
      }
      setAssetNotice(`Reverted ${organizedSummary.length} asset${organizedSummary.length === 1 ? '' : 's'} to their previous names & folders.`);
      setOrganizedSummary([]);
    } catch (err) {
      setAssetNotice(err instanceof Error ? err.message : 'Unable to undo changes.');
    } finally {
      setOrganizingAssets(false);
      setOrganizeProgressText('');
    }
  };

  // Automatically name & categorize raw/unorganized uploads once when opening Brand Assets
  useEffect(() => {
    if (mode !== 'assets' || !onUpdateAsset || organizingAssets || uploadingAsset || scanningPlaces) {
      return;
    }
    if (userUndidAutoRef.current || autoOrganizeStartedRef.current || isAutoOrganizeInFlight()) return;
    if (unorganizedCustomAssets.length === 0) return;

    const persistedIds = loadAutoOrganizedIds();
    const pending = unorganizedCustomAssets.filter(
      (a) => !autoRanOrganizeRef.current.has(a.id) && !persistedIds.has(a.id)
    );
    if (pending.length === 0) return;

    autoOrganizeStartedRef.current = true;
    setAutoOrganizeInFlight(true);
    for (const a of pending) {
      autoRanOrganizeRef.current.add(a.id);
    }

    const runAuto = async () => {
      setOrganizingAssets(true);
      setAssetNotice('');
      const allDone: AssetOrganizationOutcome[] = [];
      const doneIds: string[] = [];
      const errors: string[] = [];

      // Step 1: Instantly rename & categorize any unorganized assets that already have saved scans (0 API quota)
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
          setOrganizeProgressText(
            `Auto-naming ${i + 1}/${pending.length}: ${item.derived.updatedAsset.name}`
          );
          try {
            await onUpdateAsset(item.derived.updatedAsset);
            allDone.push({ ...item.derived, placeScan: item.scan });
            doneIds.push(item.asset.id);
          } catch (err) {
            errors.push(err instanceof Error ? err.message : 'Unable to save asset.');
          }
        }

        // Step 2: Run AI Vision on remaining assets without cached scans
        if (needsAiQueue.length > 0) {
          setOrganizeProgressText(
            `AI inspecting ${needsAiQueue.length} remaining image${needsAiQueue.length === 1 ? '' : 's'}...`
          );
          const aiRes = await autoNameAndCategorizeAssets(needsAiQueue, placeVisionCache, {
            persistPlaceCache: !onSavePlaceVisionCache,
            onProgress: (done, total, currentName) => {
              setOrganizeProgressText(
                `Auto-naming ${Math.min(cachedQueue.length + done + 1, pending.length)}/${pending.length}: ${currentName} (${done}/${total} AI)`
              );
            },
            onAssetOrganized: async (outcome) => {
              await onUpdateAsset(outcome.updatedAsset);
              doneIds.push(outcome.assetId);
            },
          });
          if (aiRes.outcomes.length > 0) {
            onSavePlaceVisionCache?.(aiRes.updatedPlaceCache);
            allDone.push(...aiRes.outcomes);
          }
          if (aiRes.errors.length > 0) {
            errors.push(...aiRes.errors);
          }
        }

        if (doneIds.length > 0) {
          persistAutoOrganizedIds(doneIds);
          setOrganizedSummary(allDone);
        }
        if (errors.length > 0) {
          setAssetNotice(
            allDone.length > 0
              ? `Auto-renamed & categorized ${allDone.length}/${pending.length} assets. ${errors[0]}`
              : errors[0]
          );
        } else if (allDone.length > 0) {
          setAssetNotice(
            `Auto-renamed & categorized ${allDone.length} brand asset${allDone.length === 1 ? '' : 's'} and saved to Firestore.`
          );
        }
      } finally {
        setAutoOrganizeInFlight(false);
        setOrganizingAssets(false);
        setOrganizeProgressText('');
      }
    };

    void runAuto();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, unorganizedCustomAssets, onUpdateAsset]);

  const handleAutoOrganizeAssets = async (targetAssets: SocialStudioAsset[]) => {
    const eligible = targetAssets.filter(
      (a) => !a.id.startsWith('__') && a.dataUrl.startsWith('data:image')
    );
    if (eligible.length === 0) {
      setAssetNotice('No uploaded image assets found to name and categorize.');
      return;
    }
    if (!onUpdateAsset) {
      setAssetNotice('Asset editing is unavailable right now.');
      return;
    }
    setOrganizingAssets(true);
    setOrganizeProgressText(`Preparing ${eligible.length} asset${eligible.length === 1 ? '' : 's'}...`);
    setOrganizedSummary([]);
    setAssetNotice('');
    try {
      const { outcomes, updatedPlaceCache, errors } = await autoNameAndCategorizeAssets(
        eligible,
        placeVisionCache,
        {
          persistPlaceCache: !onSavePlaceVisionCache,
          onProgress: (done, total, currentName) => {
            setOrganizeProgressText(
              `Inspecting & organizing ${Math.min(done + 1, total)}/${total}: ${currentName}`
            );
          },
          onAssetOrganized: async (outcome) => {
            await onUpdateAsset(outcome.updatedAsset);
          },
        }
      );
      if (outcomes.length > 0) {
        onSavePlaceVisionCache?.(updatedPlaceCache);
        setOrganizedSummary(outcomes);
      }
      if (errors.length > 0) {
        setAssetNotice(
          outcomes.length > 0
            ? `Named & categorized ${outcomes.length}/${eligible.length} assets. ${errors[0]}`
            : errors[0]
        );
      } else {
        setAssetNotice(
          `Successfully named and categorized ${outcomes.length} brand asset${outcomes.length === 1 ? '' : 's'} into their folders.`
        );
      }
    } finally {
      setOrganizingAssets(false);
      setOrganizeProgressText('');
    }
  };

  const handleSmartNameSingleAsset = async () => {
    if (!editingAsset) return;
    setSmartNamingSingle(true);
    setEditError('');
    try {
      const { outcomes, updatedPlaceCache, errors } = await autoNameAndCategorizeAssets(
        [editingAsset],
        placeVisionCache,
        { persistPlaceCache: true }
      );
      if (outcomes.length > 0) {
        const result = outcomes[0].updatedAsset;
        onSavePlaceVisionCache?.(updatedPlaceCache);
        setEditDraft({
          name: result.name,
          folder: result.folder,
          category: result.category,
          notes: result.notes,
        });
      } else if (errors.length > 0) {
        setEditError(errors[0]);
      }
    } finally {
      setSmartNamingSingle(false);
    }
  };

  const handleRunVisionScan = async (targetAssets: SocialStudioAsset[], force = false) => {
    const eligible = targetAssets.filter(
      (a) => a.dataUrl.startsWith('data:image') && a.category !== 'logo'
    );
    if (eligible.length === 0) {
      setAssetNotice('No custom non-logo image uploads available for place scanning.');
      return;
    }
    setScanningPlaces(true);
    try {
      const { updatedCache, newlyScanned, errors } = await inspectBrandAssetsForPlaces(
        eligible,
        placeVisionCache,
        {
          forceRescanIds: force ? eligible.map((a) => a.id) : undefined,
        }
      );
      if (newlyScanned.length > 0) {
        onSavePlaceVisionCache?.(updatedCache);
      }
      const verified = newlyScanned.filter((r) => isScanValidPlace(r)).length;
      const nonPlaces = newlyScanned.length - verified;
      if (errors.length > 0) {
        setAssetNotice(errors[0]);
      } else if (newlyScanned.length === 0) {
        setAssetNotice('All custom uploads are already visually verified.');
      } else {
        setAssetNotice(
          `AI Vision checked ${newlyScanned.length} upload${newlyScanned.length === 1 ? '' : 's'}: ${verified} recognized place${verified === 1 ? '' : 's'}, ${nonPlaces} non-place skipped.`
        );
      }
    } finally {
      setScanningPlaces(false);
    }
  };

  const handleAssetFilesUpload = async (fileList: FileList | File[] | null) => {
    const files = fileList ? Array.from(fileList).filter((f) => f.type.startsWith('image/')) : [];
    if (files.length === 0) {
      if (fileList && fileList.length > 0) {
        setAssetNotice('Please choose PNG, JPG, WebP, or SVG image files.');
      }
      return;
    }
    setUploadingAsset(true);
    setLastDeletedBuiltin(null);
    setAssetNotice('');
    let uploadedCount = 0;
    const uploadedAssets: SocialStudioAsset[] = [];
    const errors: string[] = [];
    const baseTime = Date.now();
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (files.length > 1) {
          setAssetNotice(`Uploading ${i + 1} of ${files.length}...`);
        }
        try {
          const compressed = await compressImageFileForAssetLibrary(file);
          const fallbackName = file.name.replace(/\.[^.]+$/, '');
          const resolvedName = uploadName.trim()
            ? files.length > 1
              ? `${uploadName.trim()} (${i + 1})`
              : uploadName.trim()
            : fallbackName;
          const ratioDesc = describeAssetRatio(compressed.width, compressed.height);
          const asset: SocialStudioAsset = {
            id: `asset_${baseTime}_${i}`,
            name: resolvedName.slice(0, 120),
            folder: uploadFolder.trim() || 'Custom Uploads',
            category: uploadCategory,
            mimeType: compressed.mimeType,
            width: compressed.width,
            height: compressed.height,
            dataUrl: compressed.dataUrl,
            notes: `Uploaded ${compressed.width}×${compressed.height} (${ratioDesc.shortLabel}) ${uploadCategory} asset`,
            createdAtMs: baseTime + i,
            updatedAtMs: baseTime + i,
          };
          await onUploadAsset(asset);
          uploadedAssets.push(asset);
          uploadedCount += 1;
        } catch (err) {
          errors.push(`${file.name}: ${err instanceof Error ? err.message : 'Upload failed'}`);
        }
      }
      if (uploadedCount > 0) {
        setUploadName('');
      }
      const ratioSummary = Array.from(
        new Set(uploadedAssets.map((a) => describeAssetRatio(a.width, a.height).ratioText))
      ).join(', ');
      if (errors.length > 0) {
        setAssetNotice(`Uploaded ${uploadedCount}/${files.length} assets. ${errors[0]}`);
      } else {
        setAssetNotice(
          uploadedCount === 1
            ? `Uploaded 1 asset (original ratio ${ratioSummary} preserved).`
            : `Uploaded ${uploadedCount} assets (original ratios ${ratioSummary} preserved).`
        );
      }

      const shouldAutoOrganize =
        autoOrganizeOnUpload && Boolean(onUpdateAsset) && uploadedAssets.length > 0 && !uploadName.trim();
      if (shouldAutoOrganize) {
        setOrganizingAssets(true);
        setOrganizeProgressText(`Naming & categorizing ${uploadedAssets.length} new upload(s)...`);
        try {
          const { outcomes, updatedPlaceCache, errors: orgErrors } = await autoNameAndCategorizeAssets(
            uploadedAssets,
            placeVisionCache,
            {
              onProgress: (done, total, currentName) => {
                setOrganizeProgressText(
                  `Auto-naming ${Math.min(done + 1, total)}/${total}: ${currentName}`
                );
              },
              onAssetOrganized: async (outcome) => {
                await onUpdateAsset?.(outcome.updatedAsset);
              },
            }
          );
          if (outcomes.length > 0) {
            onSavePlaceVisionCache?.(updatedPlaceCache);
            setOrganizedSummary(outcomes);
            setAssetNotice(
              `Uploaded, named & categorized ${outcomes.length} asset${outcomes.length === 1 ? '' : 's'} (ratios ${ratioSummary} preserved).`
            );
          } else if (orgErrors.length > 0) {
            setAssetNotice(
              `Uploaded ${uploadedCount} asset(s) (${ratioSummary}). AI naming note: ${orgErrors[0]}`
            );
          }
        } finally {
          setOrganizingAssets(false);
          setOrganizeProgressText('');
        }
      } else {
        const scannable = uploadedAssets.filter((a) => a.category !== 'logo');
        if (scannable.length > 0) {
          setScanningPlaces(true);
          try {
            const { updatedCache, newlyScanned, errors: scanErrors } = await inspectBrandAssetsForPlaces(
              scannable,
              placeVisionCache
            );
            if (newlyScanned.length > 0) {
              onSavePlaceVisionCache?.(updatedCache);
            }
            const verified = newlyScanned.filter((r) => isScanValidPlace(r)).length;
            const nonPlaces = newlyScanned.length - verified;
            if (scanErrors.length === 0 && newlyScanned.length > 0) {
              setAssetNotice(
                `Uploaded ${uploadedCount} asset${uploadedCount === 1 ? '' : 's'} (${ratioSummary}) · AI Vision verified ${verified} place${verified === 1 ? '' : 's'}, skipped ${nonPlaces} non-place${nonPlaces === 1 ? '' : 's'}.`
              );
            }
          } finally {
            setScanningPlaces(false);
          }
        }
      }
    } finally {
      setUploadingAsset(false);
    }
  };

  const handleDeleteAnyAsset = async (asset: SocialStudioAsset) => {
    setDeletingAssetId(asset.id);
    setAssetNotice('');
    try {
      if (BUILTIN_ID_SET.has(asset.id)) {
        await onHideBuiltinAsset(asset.id);
        setLastDeletedBuiltin({ id: asset.id, name: asset.name });
        setAssetNotice(`Removed "${asset.name}" from Brand Asset Library.`);
      } else {
        await onDeleteAsset(asset.id);
        setLastDeletedBuiltin(null);
        setAssetNotice(`Deleted custom asset "${asset.name}".`);
      }
    } catch (err) {
      setAssetNotice(err instanceof Error ? err.message : 'Unable to delete asset.');
    } finally {
      setDeletingAssetId(null);
    }
  };

  const handleDownloadAssetPng = async (
    asset: SocialStudioAsset,
    ratioOverride?: InstagramRatioKey,
    fitOverride?: 'contain' | 'cover'
  ) => {
    setDownloadingPngId(asset.id);
    try {
      const targetRatio = ratioOverride ?? activeRatio;
      const isTransparentMark = asset.category === 'logo' || asset.category === 'ornament';
      const isSvg = asset.mimeType.includes('svg');
      const effectiveFit: 'contain' | 'cover' =
        targetRatio === 'native' || isTransparentMark || isSvg
          ? 'contain'
          : (fitOverride ?? fitMode);
      const dims = resolveRatioDimensions(asset, targetRatio);
      const adapted = adaptAssetDataUrlToRatio(asset, targetRatio, isTransparentMark);
      const blob = await convertAssetUrlToPngBlob(
        adapted.dataUrl,
        dims.width,
        dims.height,
        effectiveFit,
        {
          preserveTransparency:
            isTransparentMark || (targetRatio === 'native' && asset.mimeType.includes('png')),
        }
      );
      const ratioSuffix =
        targetRatio === 'native'
          ? `-original-${dims.width}x${dims.height}`
          : `-${INSTAGRAM_RATIO_MAP[targetRatio].ratioText.replace(/:/g, 'x')}-${effectiveFit}`;
      triggerBlobDownload(blob, `${asset.id}${ratioSuffix}.png`);
    } catch (err) {
      setAssetNotice(err instanceof Error ? err.message : 'Unable to export PNG.');
    } finally {
      setDownloadingPngId(null);
    }
  };

  const handleDownloadAllRatiosZip = async (
    asset: SocialStudioAsset,
    fitOverride?: 'contain' | 'cover'
  ) => {
    setDownloadingZipId(asset.id);
    setAssetNotice('');
    try {
      const isTransparentMark = asset.category === 'logo' || asset.category === 'ornament';
      const effectiveFit: 'contain' | 'cover' = isTransparentMark
        ? 'contain'
        : (fitOverride ?? fitMode);
      const blob = await exportAssetAllRatiosZip(asset, effectiveFit);
      triggerBlobDownload(blob, `${asset.id}-instagram-ratios-${effectiveFit}.zip`);
      setAssetNotice(
        `Downloaded Original + 4 Instagram ratios (${effectiveFit === 'contain' ? 'No Crop' : 'Filled'}) for "${asset.name}".`
      );
    } catch (err) {
      setAssetNotice(err instanceof Error ? err.message : 'Unable to create multi-ratio ZIP.');
    } finally {
      setDownloadingZipId(null);
    }
  };

  // Manual Analytics aggregation (zero fabricated metrics!)
  const totals = useMemo(() => {
    return metrics.reduce(
      (acc, m) => ({
        reach: acc.reach + (m.reach || 0),
        impressions: acc.impressions + (m.impressions || 0),
        likes: acc.likes + (m.likes || 0),
        comments: acc.comments + (m.comments || 0),
        shares: acc.shares + (m.shares || 0),
        saves: acc.saves + (m.saves || 0),
        storyViews: acc.storyViews + (m.storyViews || 0),
        reelViews: acc.reelViews + (m.reelViews || 0),
        followersGained: acc.followersGained + (m.followersGained || 0),
      }),
      {
        reach: 0,
        impressions: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        saves: 0,
        storyViews: 0,
        reelViews: 0,
        followersGained: 0,
      }
    );
  }, [metrics]);

  const categoryPerformance = useMemo(() => {
    const map = new Map<string, { engagements: number; reach: number }>();
    for (const m of metrics) {
      const cur = map.get(m.category) || { engagements: 0, reach: 0 };
      cur.engagements += (m.likes || 0) + (m.comments || 0) + (m.shares || 0) + (m.saves || 0);
      cur.reach += m.reach || 0;
      map.set(m.category, cur);
    }
    return Array.from(map.entries())
      .map(([category, vals]) => ({ category, ...vals }))
      .sort((a, b) => b.reach - a.reach);
  }, [metrics]);

  const formatPerformance = useMemo(() => {
    const map = new Map<string, { count: number; engagements: number; reach: number }>();
    for (const m of metrics) {
      const key = (m.format || 'post').toLowerCase();
      const cur = map.get(key) || { count: 0, engagements: 0, reach: 0 };
      cur.count += 1;
      cur.engagements += (m.likes || 0) + (m.comments || 0) + (m.shares || 0) + (m.saves || 0);
      cur.reach += m.reach || 0;
      map.set(key, cur);
    }
    return Array.from(map.entries())
      .map(([format, vals]) => ({ format, ...vals }))
      .sort((a, b) => b.engagements - a.engagements);
  }, [metrics]);

  const totalEngagements = totals.likes + totals.comments + totals.shares + totals.saves;
  const engagementRatePct =
    totals.reach > 0 ? ((totalEngagements / totals.reach) * 100).toFixed(1) : '0.0';

  const topMetricEntry = useMemo(() => {
    if (metrics.length === 0) return null;
    return [...metrics].sort((a, b) => {
      const engA = (a.likes || 0) + (a.comments || 0) + (a.shares || 0) + (a.saves || 0);
      const engB = (b.likes || 0) + (b.comments || 0) + (b.shares || 0) + (b.saves || 0);
      return engB - engA || (b.reach || 0) - (a.reach || 0);
    })[0];
  }, [metrics]);

  const handleExportAnalyticsCsv = () => {
    if (metrics.length === 0) return;
    const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Date',
      'Title',
      'Category',
      'Format',
      'Platform',
      'Reach',
      'Impressions',
      'Likes',
      'Comments',
      'Shares',
      'Saves',
      'Story Views',
      'Poll Responses',
      'Reel Views',
      'Avg Watch (s)',
      'Profile Visits',
      'Followers Gained',
    ];
    const rows = metrics.map((m) => [
      m.dateLabel,
      m.itemTitle,
      m.category,
      m.format,
      m.platform,
      m.reach,
      m.impressions,
      m.likes,
      m.comments,
      m.shares,
      m.saves,
      m.storyViews,
      m.pollResponses,
      m.reelViews,
      m.avgWatchSeconds,
      m.profileVisits,
      m.followersGained,
    ]);
    const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    triggerBlobDownload(blob, `qazaqsha-analytics-${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const resetMetricFormToActive = () => {
    setEditingMetricId(null);
    setEditingMetricCreatedMs(0);
    setMetricForm({
      itemId: activeItem.id,
      itemTitle: activeItem.title,
      category: activeItem.pillar || 'Vocabulary',
      format: activeItem.format || 'carousel',
      platform: 'instagram',
      dateLabel: new Date().toISOString().slice(0, 10),
      reach: 0,
      impressions: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      saves: 0,
      storyViews: 0,
      storyInteractions: 0,
      pollResponses: 0,
      reelViews: 0,
      avgWatchSeconds: 0,
      profileVisits: 0,
      followersGained: 0,
      notes: '',
    });
  };

  const handleStartEditMetric = (m: SocialStudioMetric) => {
    setEditingMetricId(m.id);
    setEditingMetricCreatedMs(m.createdAtMs || Date.now());
    setMetricNotice('');
    setMetricForm({
      itemId: m.itemId,
      itemTitle: m.itemTitle,
      category: m.category,
      format: (m.format || 'carousel') as typeof metricForm.format,
      platform: (m.platform || 'instagram') as SocialPlatformKey,
      dateLabel: m.dateLabel,
      reach: m.reach || 0,
      impressions: m.impressions || 0,
      likes: m.likes || 0,
      comments: m.comments || 0,
      shares: m.shares || 0,
      saves: m.saves || 0,
      storyViews: m.storyViews || 0,
      storyInteractions: m.storyInteractions || 0,
      pollResponses: m.pollResponses || 0,
      reelViews: m.reelViews || 0,
      avgWatchSeconds: m.avgWatchSeconds || 0,
      profileVisits: m.profileVisits || 0,
      followersGained: m.followersGained || 0,
      notes: m.notes || '',
    });
  };

  const handleLogMetric = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMetric(true);
    setMetricNotice('');
    try {
      const now = Date.now();
      const isEditing = Boolean(editingMetricId);
      await onSaveMetric(
        {
          id: editingMetricId || `metric_${now}`,
          ...metricForm,
          createdAtMs: isEditing ? editingMetricCreatedMs || now : now,
          updatedAtMs: now,
        },
        !isEditing
      );
      setMetricNotice(
        isEditing
          ? 'Updated performance snapshot in Firestore.'
          : 'Saved manual Instagram performance entry to Firestore.'
      );
      if (isEditing) {
        setEditingMetricId(null);
        setEditingMetricCreatedMs(0);
      }
    } catch (err) {
      setMetricNotice(err instanceof Error ? err.message : 'Unable to save metric.');
    } finally {
      setSavingMetric(false);
    }
  };

  const runAiGeneration = async (variationAction: string) => {
    const cleanTopic = aiTopic.trim();
    if (!cleanTopic) {
      setAiError('Please enter a Kazakh topic or campaign idea.');
      return;
    }
    setAiLoading(true);
    setAiError('');
    setAiSavedNotice('');
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) {
        throw new Error('Please sign in as the Qazaqsha administrator first.');
      }
      const resp = await fetch('/api/social-studio/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          topic: cleanTopic,
          variationAction,
          campaignFocus: aiCampaignFocus,
          cefrLevel: aiCefrLevel,
          currentDirection: aiCampaign?.designTheme || '',
          currentDraft: aiCampaign
            ? {
                title: aiCampaign.title,
                hook: aiCampaign.hook,
                caption: aiCampaign.caption,
                slidesSummary: aiCampaign.slides
                  .map((s) => `${s.headline}: ${s.kazakh}`)
                  .join(' | '),
              }
            : undefined,
        }),
      });
      const data = (await resp.json()) as {
        generated?: AiGeneratedCampaign;
        message?: string;
      };
      if (!resp.ok || !data.generated) {
        throw new Error(data.message || 'Could not generate AI campaign package.');
      }
      setAiCampaign(data.generated);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI generation failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveAiCampaignToStudio = async () => {
    if (!aiCampaign) return;
    setSavingAi(true);
    setAiSavedNotice('');
    try {
      const now = Date.now();
      const id = `ai_camp_${now}`;
      const nextItem: SocialStudioItem = {
        id,
        title: aiCampaign.title,
        contentType: 'carousel',
        format: 'carousel',
        designTheme: aiCampaign.designTheme || 'heritage_editorial',
        pillar: aiCampaign.pillar || 'AI Campaign',
        status: 'review',
        platform: 'instagram',
        platforms: ['instagram'],
        scheduledDate: new Date().toISOString().slice(0, 10),
        scheduledTime: '18:00',
        bestTime: aiCampaign.bestTime || '18:00 Almaty Time',
        dayNumber: 0,
        hook: aiCampaign.hook,
        caption: aiCampaign.caption,
        hashtags: aiCampaign.hashtags,
        cta: aiCampaign.cta,
        altText: aiCampaign.altText,
        bilingualNote: aiCampaign.bilingualNote,
        suggestedVisuals: aiCampaign.suggestedVisuals,
        backgroundAssetUrl: '',
        captionVariations: (aiCampaign.captionVariations || []).slice(0, 4),
        slides: (aiCampaign.slides || []).map((s, idx) => ({
          id: `${id}_s${idx + 1}`,
          headline: s.headline,
          kazakh: s.kazakh,
          translit: s.translit,
          english: s.english,
          body: s.body,
          role: s.role,
          ornamentStyle: idx % 2 === 0 ? 'diamond' : 'crest',
        })),
        stories: (aiCampaign.stories || []).map((st, idx) => ({
          id: `${id}_st${idx + 1}`,
          title: st.title,
          kazakh: st.kazakh,
          translit: st.translit,
          english: st.english,
          body: st.body,
          stickerType: st.stickerType || 'poll',
          stickerPrompt: st.stickerPrompt,
          stickerOptions: st.stickerOptions || [],
          correctOptionIndex: st.correctOptionIndex || 0,
        })),
        reelScenes: (aiCampaign.reelScript?.scenes || []).map((sc, idx) => ({
          id: `${id}_sc${idx + 1}`,
          title: sc.title,
          durationSec: sc.durationSec || 6,
          visualCue: sc.visualCue,
          onScreenKazakh: sc.onScreenKazakh,
          translit: sc.translit,
          subtitleEn: sc.subtitleEn,
          voiceoverText: sc.voiceoverText,
          transition: sc.transition || 'slide',
        })),
        quizData: {
          quizType: 'mcq',
          weeklyDayTag: 'Campaign',
          question: aiCampaign.quiz?.question || aiCampaign.poll?.question || aiCampaign.hook,
          kazakhFocus: aiCampaign.quiz?.kazakhFocus || aiCampaign.slides[0]?.kazakh || 'Сәлем!',
          options: aiCampaign.quiz?.options || aiCampaign.poll?.options || ['Option A', 'Option B'],
          correctIndex: aiCampaign.quiz?.correctIndex || 0,
          explanation: aiCampaign.quiz?.explanation || aiCampaign.bilingualNote,
          difficulty: aiCampaign.quiz?.difficulty || 'A1',
          category: aiCampaign.quiz?.category || aiCampaign.pillar,
        },
        animationConfig: { ...DEFAULT_ANIMATION_CONFIG },
        qcChecklist: {
          ...DEFAULT_QC_CHECKLIST,
          adminReviewed: false,
          reviewerNotes: (aiCampaign.linguisticNotes || []).join(' · ').slice(0, 450),
        },
        notes: `AI-generated campaign. Review Kazakh notes before publishing.`,
        isSeededDay: false,
        versionNumber: 1,
        publishedAtMs: 0,
        createdAtMs: now,
        updatedAtMs: now,
      };
      await onSaveGeneratedCampaign(nextItem);
      setAiSavedNotice('Campaign saved to Studio Library and loaded across Feed, Stories, Reels, and Quiz tabs.');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not save generated campaign.');
    } finally {
      setSavingAi(false);
    }
  };

  if (mode === 'assets') {
    return (
      <div className="space-y-6">
        {/* Palette & Typography Spec Row */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#173F35]">Official Qazaqsha Brand Swatches</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {BRAND_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(sw.hex);
                    setCopiedHex(sw.hex);
                    window.setTimeout(() => setCopiedHex(''), 1800);
                  }}
                  className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 hover:bg-[#F5F5F0] text-left cursor-pointer"
                >
                  <span
                    className="w-10 h-10 rounded-lg border border-black/10 shrink-0"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#0F2447] flex items-center justify-between">
                      <span>{sw.name}</span>
                      <span className="font-mono-data text-[11px] text-[#9B7845]">
                        {copiedHex === sw.hex ? 'Copied' : sw.hex}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{sw.role}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#173F35]">Typography &amp; Upload Brand Assets</h3>
              <span className="text-[11px] font-semibold text-[#9B7845] tabular-nums">
                {customAssets.length} custom · {allAssets.length} total
              </span>
            </div>
            <div className="text-xs text-slate-600 space-y-1">
              <div>
                <span className="font-bold text-[#173F35]">Display / Kazakh Headings:</span> Plus Jakarta Sans · Playfair Display
              </div>
              <div>
                <span className="font-bold text-[#173F35]">Body / Editorial Prose:</span> DM Sans
              </div>
              <div>
                <span className="font-bold text-[#173F35]">Phonetics &amp; Data:</span> IBM Plex Mono
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  placeholder="Asset title (optional)"
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  list="qazaqsha-asset-folders"
                  value={uploadFolder}
                  onChange={(e) => setUploadFolder(e.target.value)}
                  placeholder="Folder name"
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <datalist id="qazaqsha-asset-folders">
                  {ASSET_FOLDER_PRESETS.map((folderName) => (
                    <option key={folderName} value={folderName} />
                  ))}
                </datalist>
                <select
                  value={uploadCategory}
                  onChange={(e) =>
                    setUploadCategory(e.target.value as SocialStudioAsset['category'])
                  }
                  aria-label="Uploaded asset category"
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-medium text-[#173F35]"
                >
                  {UPLOAD_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <label className="inline-flex items-center gap-2 text-[11px] font-medium text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoOrganizeOnUpload}
                  onChange={(e) => setAutoOrganizeOnUpload(e.target.checked)}
                  className="accent-[#173F35] cursor-pointer"
                />
                <span>Auto-name &amp; categorize new uploads with AI (when title is left blank)</span>
              </label>

              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverUpload(true);
                }}
                onDragLeave={() => setDragOverUpload(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverUpload(false);
                  void handleAssetFilesUpload(e.dataTransfer.files);
                }}
                className={`flex flex-col items-center justify-center gap-1 w-full px-4 py-3.5 rounded-lg border-2 border-dashed text-center cursor-pointer transition-colors ${
                  dragOverUpload
                    ? 'bg-[#E7D8BE]/30 border-[#173F35] text-[#173F35]'
                    : 'bg-[#173F35] hover:bg-[#1E5144] border-[#9B7845] text-white'
                }`}
              >
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Upload className={`w-3.5 h-3.5 ${dragOverUpload ? 'text-[#173F35]' : 'text-[#E7D8BE]'}`} />
                  <span>
                    {uploadingAsset
                      ? 'Compressing & Saving...'
                      : 'Upload or Drop PNG / JPG / WebP / SVG (Multiple OK)'}
                  </span>
                </div>
                <span className={`text-[11px] ${dragOverUpload ? 'text-[#173F35]' : 'text-[#DCE7E0]'}`}>
                  Saved directly to Firestore · Usable in Feed, Carousel &amp; Stories
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploadingAsset}
                  onChange={(e) => {
                    void handleAssetFilesUpload(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
              {assetNotice && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-emerald-700">
                  <span>{assetNotice}</span>
                  {lastDeletedBuiltin && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = lastDeletedBuiltin;
                        setLastDeletedBuiltin(null);
                        void onUnhideBuiltinAsset(target.id).then(() => {
                          setAssetNotice(`Restored "${target.name}".`);
                        });
                      }}
                      className="inline-flex items-center gap-1 text-[#173F35] underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Undo delete</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Brand Asset Library */}
        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
          {/* Header Row: Title, AI Scan, Search, Sort, Backdrop */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <FolderOpen className="w-4 h-4 text-[#9B7845]" />
              <h3 className="text-sm font-bold text-[#173F35]">
                Brand Asset Library ({visibleAssets.length}
                {visibleAssets.length !== allAssets.length ? ` of ${allAssets.length}` : ''})
              </h3>
              {hasActiveAssetFilters && (
                <button
                  type="button"
                  onClick={resetAssetFilters}
                  className="text-[11px] font-semibold text-[#9B7845] hover:text-[#173F35] underline cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {customAssets.some((a) => !a.id.startsWith('__') && a.dataUrl.startsWith('data:image')) &&
                onUpdateAsset && (
                  <>
                    <button
                      type="button"
                      disabled={organizingAssets || scanningPlaces}
                      onClick={() =>
                        void handleAutoOrganizeAssets(
                          unorganizedCustomAssets.length > 0
                            ? unorganizedCustomAssets
                            : customAssets
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white border border-[#9B7845] text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      title="Inspect each uploaded image by its visual pixels, rename it accurately, and save it into its matching category and folder"
                    >
                      <Sparkles className={`w-3.5 h-3.5 text-[#E7D8BE] ${organizingAssets ? 'animate-pulse' : ''}`} />
                      <span>
                        {organizingAssets
                          ? 'Organizing...'
                          : unorganizedCustomAssets.length > 0
                            ? `Auto-Name & Categorize (${unorganizedCustomAssets.length})`
                            : 'Re-name & Categorize All'}
                      </span>
                    </button>
                    {unorganizedCustomAssets.length > 0 &&
                      unorganizedCustomAssets.length < customAssets.length && (
                        <button
                          type="button"
                          disabled={organizingAssets || scanningPlaces}
                          onClick={() => void handleAutoOrganizeAssets(customAssets)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D0C0] bg-[#FAF9F5] hover:bg-[#F0ECE1] text-[#173F35] text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          title="Re-run visual naming and categorization on every custom uploaded asset"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>All ({customAssets.length})</span>
                        </button>
                      )}
                  </>
                )}

              {customAssets.some((a) => a.dataUrl.startsWith('data:image') && a.category !== 'logo') && (
                <button
                  type="button"
                  disabled={scanningPlaces || organizingAssets}
                  onClick={() =>
                    void handleRunVisionScan(
                      customAssets,
                      customAssetPartition.unscannedAssets.length === 0
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D0C0] bg-[#FAF9F5] hover:bg-[#F0ECE1] text-[#173F35] text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  title="Analyze custom image pixels with AI Vision to filter real places from random uploads"
                >
                  <ScanEye className={`w-3.5 h-3.5 text-[#9B7845] ${scanningPlaces ? 'animate-pulse' : ''}`} />
                  <span>
                    {scanningPlaces
                      ? 'Inspecting...'
                      : customAssetPartition.unscannedAssets.length > 0
                        ? `Detect Places (${customAssetPartition.unscannedAssets.length})`
                        : `Places (${customAssetPartition.verifiedPlaces.length}/${customAssetPartition.verifiedPlaces.length + customAssetPartition.rejectedNonPlaces.length})`}
                  </span>
                </button>
              )}

              {hiddenBuiltinIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setLastDeletedBuiltin(null);
                    void onRestoreHiddenBuiltins().then(() => {
                      setAssetNotice(`Restored ${hiddenBuiltinIds.length} deleted library assets.`);
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore ({hiddenBuiltinIds.length})</span>
                </button>
              )}

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={assetSearch}
                  onChange={(e) => setAssetSearch(e.target.value)}
                  placeholder="Search assets, ratios..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs w-48"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as AssetSortKey)}
                aria-label="Sort brand assets"
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold text-[#173F35]"
              >
                <option value="newest">Sort: Newest Uploads</option>
                <option value="name">Sort: Name A–Z</option>
                <option value="folder">Sort: By Folder</option>
                <option value="ratio">Sort: Aspect Ratio</option>
              </select>

              <button
                type="button"
                onClick={() => setGroupByFolder((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  groupByFolder
                    ? 'bg-[#173F35] text-white border-[#173F35]'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                }`}
                title="Group assets under folder headers"
              >
                Group Folders
              </button>
            </div>
          </div>

          {/* Live AI Organizing Progress / Results Summary */}
          {organizingAssets && organizeProgressText && (
            <div className="rounded-lg bg-[#173F35] text-white px-3.5 py-2.5 text-xs flex items-center gap-2.5 border border-[#9B7845]">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#E7D8BE] shrink-0" />
              <span className="font-semibold truncate">{organizeProgressText}</span>
            </div>
          )}

          {/* Unorganized Uploads Action Banner */}
          {!organizingAssets && unorganizedCustomAssets.length > 0 && onUpdateAsset && (
            <div className="rounded-lg bg-[#FAF4E8] border border-[#D8C7A4] px-3.5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-[#173F35] min-w-0 flex-1 space-y-1">
                <div>
                  <span className="font-bold">
                    {unorganizedCustomAssets.length} uploaded asset
                    {unorganizedCustomAssets.length === 1 ? '' : 's'} still have raw filenames or need sorting.
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 truncate">
                  Detected:{' '}
                  <span className="font-mono-data text-[#173F35]">
                    {unorganizedCustomAssets
                      .slice(0, 3)
                      .map((a) => a.name)
                      .join(', ')}
                    {unorganizedCustomAssets.length > 3
                      ? `, +${unorganizedCustomAssets.length - 3} more`
                      : ''}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {quickSortableFromCache.length > 0 && (
                  <button
                    type="button"
                    disabled={organizingAssets}
                    onClick={() => void handleInstantQuickSortFromCache()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#173F35]/35 bg-white hover:bg-[#F5F5F0] text-[#173F35] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                    title="Immediately rename and sort assets using their already-saved AI image descriptions (no extra API quota)"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Instant Rename &amp; Sort ({quickSortableFromCache.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={organizingAssets || scanningPlaces}
                  onClick={() => void handleAutoOrganizeAssets(unorganizedCustomAssets)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white border border-[#9B7845] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#E7D8BE]" />
                  <span>Auto-Name &amp; Categorize All ({unorganizedCustomAssets.length})</span>
                </button>
              </div>
            </div>
          )}

          {!organizingAssets && organizedSummary.length > 0 && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="font-bold text-emerald-900">
                  Named &amp; Categorized {organizedSummary.length} Asset
                  {organizedSummary.length === 1 ? '' : 's'} (Saved to Firestore)
                </div>
                <div className="flex items-center gap-3">
                  {onUpdateAsset && (
                    <button
                      type="button"
                      onClick={() => void handleUndoOrganizedSummary()}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#173F35] hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Undo</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOrganizedSummary([])}
                    className="text-[11px] font-semibold text-emerald-800 hover:underline cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
              <div className="max-h-40 overflow-y-auto grid sm:grid-cols-2 gap-1.5 text-[11px]">
                {organizedSummary.map((o) => (
                  <div
                    key={o.assetId}
                    className="rounded-md bg-white border border-emerald-200/70 px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#173F35] truncate">
                        {o.updatedAsset.name}
                      </div>
                      <div className="text-slate-500 truncate">
                        was &ldquo;{o.previousName}&rdquo;
                        {o.source === 'cached_scan' ? ' · from saved scan' : ''}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-[#9B7845] bg-[#FAF4E8] border border-[#E2DDD0] px-1.5 py-0.5 rounded whitespace-nowrap shrink-0">
                      {o.updatedAsset.folder}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Primary Category Tabs */}
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200">
            {ASSET_BUCKET_TABS.map((tab) => {
              const count = bucketCounts.get(tab.key) || 0;
              if (tab.key !== 'ALL' && tab.key !== 'uploads' && count === 0) return null;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setBucketFilter(tab.key);
                    setFolderFilter('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                    bucketFilter === tab.key
                      ? 'bg-[#173F35] text-white border-[#173F35]'
                      : 'bg-[#FAF9F5] text-[#173F35] border-[#E2DDD0] hover:bg-[#EFECE2]'
                  }`}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>

          {/* Ratio / Fit Mode / Shape / Source / Folder Controls */}
          <div className="rounded-lg bg-[#FAF9F5] border border-[#E2DDD0] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-[#173F35] mr-1">
                  Preview &amp; Export:
                </span>
                <button
                  type="button"
                  onClick={() => setActiveRatio('native')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                    activeRatio === 'native'
                      ? 'bg-[#0F2447] text-white border-[#0F2447]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Original Ratio
                </button>
                {INSTAGRAM_RATIO_LIST.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => setActiveRatio(r.key)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                      activeRatio === r.key
                        ? 'bg-[#0F2447] text-white border-[#0F2447]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                    title={r.label}
                  >
                    {r.shortLabel}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeRatio !== 'native' && (
                  <div className="inline-flex rounded-md border border-slate-200 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setFitMode('contain')}
                      className={`px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                        fitMode === 'contain'
                          ? 'bg-[#173F35] text-white'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                      title="Keep full image visible inside the frame without cropping"
                    >
                      Fit · No Crop
                    </button>
                    <button
                      type="button"
                      onClick={() => setFitMode('cover')}
                      className={`px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap border-l border-slate-200 ${
                        fitMode === 'cover'
                          ? 'bg-[#9B7845] text-white'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                      title="Fill frame edge-to-edge (may crop photos; logos/ornaments always fit)"
                    >
                      Fill · Crop
                    </button>
                  </div>
                )}

                <div
                  className="inline-flex items-center rounded-md border border-slate-200 bg-white overflow-hidden"
                  role="group"
                  aria-label="Preview backdrop style"
                >
                  {(
                    [
                      { id: 'soft', label: 'Auto' },
                      { id: 'checker', label: 'Grid' },
                      { id: 'dark', label: 'Dark' },
                    ] as Array<{ id: PreviewBackdropMode; label: string }>
                  ).map((bgOpt, i) => (
                    <button
                      key={bgOpt.id}
                      type="button"
                      onClick={() => setPreviewBackdrop(bgOpt.id)}
                      className={`px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                        i > 0 ? 'border-l border-slate-200' : ''
                      } ${
                        previewBackdrop === bgOpt.id
                          ? 'bg-[#0F2447] text-white'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                      title={`Preview backdrop: ${bgOpt.label}`}
                    >
                      {bgOpt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2DDD0]">
              {/* Orientation Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 mr-0.5">Shape:</span>
                {(
                  [
                    { key: 'ALL', label: 'All Shapes', count: allAssets.length },
                    { key: 'portrait', label: 'Portrait', count: orientationCounts.portrait },
                    { key: 'square', label: 'Square', count: orientationCounts.square },
                    { key: 'story', label: 'Story 9:16', count: orientationCounts.story },
                    { key: 'landscape', label: 'Landscape', count: orientationCounts.landscape },
                  ] as Array<{ key: AssetOrientationKey | 'ALL'; label: string; count: number }>
                ).map((o) => (
                  <button
                    key={o.key}
                    type="button"
                    onClick={() => setOrientationFilter(o.key)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer tabular-nums whitespace-nowrap ${
                      orientationFilter === o.key
                        ? 'bg-[#9B7845] text-white border-[#9B7845]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {o.label} ({o.count})
                  </button>
                ))}
              </div>

              {/* Source + Folder + Curated Toggle */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={sourceFilter}
                  onChange={(e) => {
                    setSourceFilter(e.target.value as 'ALL' | 'custom' | 'builtin');
                    setFolderFilter('ALL');
                  }}
                  aria-label="Filter by asset source"
                  className="rounded-md border border-slate-200 px-2 py-1 text-[11px] bg-white font-semibold text-[#173F35]"
                >
                  <option value="ALL">All Sources ({allAssets.length})</option>
                  <option value="custom">My Uploads ({customAssets.length})</option>
                  <option value="builtin">Built-in Library ({builtinCount})</option>
                </select>

                <select
                  value={folderFilter}
                  onChange={(e) => setFolderFilter(e.target.value)}
                  aria-label="Filter by folder"
                  className="rounded-md border border-slate-200 px-2 py-1 text-[11px] bg-white font-semibold text-[#173F35]"
                >
                  {folders.map((f) => (
                    <option key={f} value={f}>
                      {f === 'ALL'
                        ? 'All Folders'
                        : `${f} (${folderCounts.get(f) || 0})`}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setShowCuratedSubjects((v) => !v)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    showCuratedSubjects || subjectCategoryFilter !== 'ALL' || selectedSubjectId !== 'ALL'
                      ? 'bg-[#E7D8BE]/45 border-[#9B7845] text-[#173F35]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {showCuratedSubjects ? 'Hide Subjects' : `Kazakhstan Subjects (${CURATED_KAZAKHSTAN_SUBJECTS.length})`}
                </button>
              </div>
            </div>

            {/* Collapsible Curated Kazakhstan Subjects */}
            {showCuratedSubjects && (
              <div className="space-y-2 pt-2 border-t border-[#E2DDD0]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-bold text-[#173F35]">
                    Curated Kazakhstan Subjects (7 Themes)
                  </div>
                  {(subjectCategoryFilter !== 'ALL' || selectedSubjectId !== 'ALL') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSubjectCategoryFilter('ALL');
                        setSelectedSubjectId('ALL');
                      }}
                      className="text-[11px] font-semibold text-[#9B7845] hover:text-[#173F35] underline cursor-pointer"
                    >
                      Clear subject filter
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSubjectCategoryFilter('ALL');
                      setSelectedSubjectId('ALL');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer tabular-nums whitespace-nowrap ${
                      subjectCategoryFilter === 'ALL'
                        ? 'bg-[#173F35] text-white border-[#173F35]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    All Themes ({CURATED_KAZAKHSTAN_SUBJECTS.length})
                  </button>
                  {CURATED_SUBJECT_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSubjectCategoryFilter(cat.id);
                        setSelectedSubjectId('ALL');
                      }}
                      title={`${cat.kazakh} — ${cat.description}`}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer tabular-nums whitespace-nowrap ${
                        subjectCategoryFilter === cat.id
                          ? 'bg-[#173F35] text-white border-[#173F35]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {cat.label} ({subjectCategoryCounts.get(cat.id) || 0})
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#E2DDD0]">
                  {visibleCuratedSubjects.map((subj) => (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => {
                        if (selectedSubjectId === subj.id) {
                          setSelectedSubjectId('ALL');
                        } else {
                          setSelectedSubjectId(subj.id);
                          setFolderFilter('ALL');
                          setBucketFilter('ALL');
                        }
                      }}
                      title={`${subj.category} · ${subj.kazakh}`}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
                        selectedSubjectId === subj.id
                          ? 'bg-[#9B7845] text-white border-[#9B7845]'
                          : 'bg-white text-[#173F35] border-[#D8D0C0] hover:bg-[#E7D8BE]/25'
                      }`}
                    >
                      {subj.title} · {subj.kazakh}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {visibleAssets.length === 0 ? (
            <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-8 text-center text-xs text-slate-600 space-y-2">
              <div>No brand assets match your current filters.</div>
              <button
                type="button"
                onClick={resetAssetFilters}
                className="px-3 py-1.5 rounded-lg bg-[#173F35] text-white font-semibold cursor-pointer"
              >
                Show All Brand Assets
              </button>
            </div>
          ) : (() => {
            const renderAssetCard = (asset: SocialStudioAsset) => {
              const meta = assetMetaMap.get(asset.id);
              const isCustom = meta?.isCustom ?? !BUILTIN_ID_SET.has(asset.id);
              const ratioInfo = meta?.ratioInfo || describeAssetRatio(asset.width, asset.height);
              const isSvg = asset.mimeType.includes('svg');
              const isTransparentMark =
                asset.category === 'logo' || asset.category === 'ornament';
              const isTransparentCandidate =
                isTransparentMark || isSvg || asset.mimeType.includes('png');
              const isDeleting = deletingAssetId === asset.id;
              const isExportingPng = downloadingPngId === asset.id;
              const isExportingZip = downloadingZipId === asset.id;
              const adapted = adaptAssetDataUrlToRatio(asset, activeRatio, isTransparentMark);
              const dims = resolveRatioDimensions(asset, activeRatio);
              const formatLabel = formatAssetFormatLabel(asset.mimeType);
              const shouldContain =
                activeRatio === 'native' ||
                fitMode === 'contain' ||
                isSvg ||
                isTransparentMark;
              const ratioSuffix =
                activeRatio === 'native'
                  ? `-original-${dims.width}x${dims.height}`
                  : `-${INSTAGRAM_RATIO_MAP[activeRatio].ratioText.replace(/:/g, 'x')}`;
              const frameAspectClass =
                activeRatio === 'square'
                  ? 'aspect-square'
                  : activeRatio === 'portrait'
                    ? 'aspect-[4/5]'
                    : activeRatio === 'story'
                      ? 'aspect-[9/16]'
                      : activeRatio === 'landscape'
                        ? 'aspect-[1.91/1]'
                        : 'aspect-[4/3]';
              const backdropClass = getPreviewBackdropClass(
                previewBackdrop,
                isTransparentCandidate
              );
              const targetStudioSection: 'feed' | 'stories' =
                activeRatio === 'story'
                  ? 'stories'
                  : activeRatio === 'native' && ratioInfo.orientation === 'story'
                    ? 'stories'
                    : 'feed';
              const targetStudioFormat: SocialFormatKey | undefined =
                activeRatio === 'native'
                  ? undefined
                  : INSTAGRAM_RATIO_MAP[activeRatio].studioFormat;

              const visionScan = meta?.visionScan;
              const visionMatchesFp = meta?.visionMatchesFp ?? false;
              const isCustomPlace = meta?.isAiPlace ?? false;
              const isCustomRejected = meta?.isAiRejected ?? false;
              const isBuiltinPlace = !isCustom && BUILTIN_PLACE_ID_SET.has(asset.id);
              const canOfferGuessButton =
                Boolean(onCreateGuessStoryFromAsset) &&
                asset.category !== 'logo' &&
                asset.dataUrl.startsWith('data:image') &&
                (isBuiltinPlace || (isCustom && !isCustomRejected));

              return (
                <div
                  key={asset.id}
                  className="rounded-xl border border-slate-200 overflow-hidden bg-white flex flex-col hover:border-[#9B7845]/60 transition-colors"
                >
                  {/* Uncropped Original-Ratio Preview Stage */}
                  <button
                    type="button"
                    onClick={() => setLightboxAssetId(asset.id)}
                    className={`group relative w-full ${frameAspectClass} ${backdropClass} flex items-center justify-center ${
                      shouldContain ? 'p-2.5' : 'p-0'
                    } border-b border-slate-200 overflow-hidden cursor-zoom-in`}
                    title={`Preview "${asset.name}" at full original ratio (${asset.width}×${asset.height})`}
                  >
                    <img
                      src={adapted.dataUrl}
                      alt={`${asset.name} (${dims.width}×${dims.height})`}
                      loading="lazy"
                      className={`w-full h-full transition-transform duration-200 group-hover:scale-[1.02] ${
                        shouldContain ? 'object-contain' : 'object-cover'
                      }`}
                    />
                    <span className="absolute top-2 right-2 p-1 rounded-md bg-black/55 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between bg-[#FAF9F5]">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold">
                        <span className="text-[#173F35] bg-[#E7D8BE]/45 px-1.5 py-0.5 rounded tabular-nums">
                          {activeRatio === 'native'
                            ? ratioInfo.shortLabel
                            : `${INSTAGRAM_RATIO_MAP[activeRatio].ratioText} ${shouldContain ? 'Fit' : 'Crop'}`}
                        </span>
                        <span className="text-slate-500 font-mono-data tabular-nums">
                          {formatLabel} · {dims.width}×{dims.height}
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-[#9B7845] truncate">
                        {asset.folder}
                        {isCustom ? ' · My Upload' : ''}
                      </div>
                      <div className="text-xs font-bold text-[#0F2447] leading-snug line-clamp-2">
                        {asset.name}
                      </div>
                      {isCustomPlace && visionScan && (
                        <div className="text-[11px] font-semibold text-emerald-700">
                          Verified Place: {visionScan.placeTitle} ({visionScan.kazakhName})
                        </div>
                      )}
                      <p className="text-[11px] text-slate-500 line-clamp-2">
                        {isCustomPlace && visionScan
                          ? visionScan.visualSummary || asset.notes
                          : isCustomRejected && visionScan && /^Uploaded\s+\d+×\d+/i.test(asset.notes || '')
                            ? (visionScan.visualSummary || visionScan.rejectionReason)
                                .replace(/\s*,?\s*rather than a specific.*$/i, '')
                                .trim()
                            : asset.notes}
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const refUrl =
                              asset.dataUrl.length > 500 || isCustom
                                ? `asset://${asset.id}`
                                : asset.dataUrl;
                            onApplyAssetBackground(refUrl, targetStudioSection, targetStudioFormat);
                            onNavigateSection(targetStudioSection);
                          }}
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {targetStudioSection === 'stories' ? 'Use in Story' : 'Use in Post'}
                        </button>
                        <button
                          type="button"
                          disabled={isExportingPng}
                          onClick={() => void handleDownloadAssetPng(asset)}
                          className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-[#173F35] hover:bg-slate-50 text-[11px] font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                          title={`Download ${dims.width}×${dims.height} PNG (${shouldContain ? 'No Crop' : 'Filled'})`}
                        >
                          {isExportingPng ? '...' : 'PNG'}
                        </button>
                        <a
                          href={adapted.dataUrl}
                          download={`${asset.id}${ratioSuffix}.${asset.mimeType.includes('png') ? 'png' : isSvg ? 'svg' : 'jpg'}`}
                          className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 shrink-0"
                          title={isSvg ? `Download ${dims.width}×${dims.height} SVG` : 'Download original file'}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                        {isCustom && onUpdateAsset && (
                          <button
                            type="button"
                            onClick={() => openEditAssetModal(asset)}
                            aria-label={`Edit ${asset.name}`}
                            title="Edit name, folder, category & notes"
                            className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#173F35] cursor-pointer shrink-0"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => void handleDeleteAnyAsset(asset)}
                          aria-label={`Delete ${asset.name}`}
                          title={isCustom ? 'Delete uploaded asset' : 'Remove from library'}
                          className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer disabled:opacity-45 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={isExportingZip}
                        onClick={() => void handleDownloadAllRatiosZip(asset)}
                        className="w-full px-2.5 py-1 rounded-lg border border-[#D8D0C0] bg-white hover:bg-[#FAF4E8] text-[#173F35] text-[11px] font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        title="Downloads Original Ratio + 1:1, 4:5, 9:16, and 1.91:1 Instagram pack"
                      >
                        {isExportingZip
                          ? 'Bundling Ratio Pack...'
                          : `Ratio Pack (.ZIP · ${fitMode === 'contain' || isTransparentMark ? 'No Crop' : 'Crop'})`}
                      </button>

                      {canOfferGuessButton && onCreateGuessStoryFromAsset && (
                        <button
                          type="button"
                          disabled={creatingGuessStoryId === asset.id}
                          onClick={async () => {
                            setCreatingGuessStoryId(asset.id);
                            setAssetNotice('');
                            try {
                              const errMsg = await onCreateGuessStoryFromAsset(asset);
                              if (typeof errMsg === 'string' && errMsg) {
                                setAssetNotice(errMsg);
                              }
                            } finally {
                              setCreatingGuessStoryId(null);
                            }
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#9B7845]/50 bg-[#FAF4E8] hover:bg-[#F1E6CF] text-[#173F35] text-[11px] font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          title={
                            isCustom && !visionMatchesFp
                              ? 'Visually inspect pixels first, then build a Guess-the-Place Story Series'
                              : 'Create a 9:16 Challenge + Answer Reveal Instagram Story Series'
                          }
                        >
                          <Compass className="w-3.5 h-3.5 text-[#9B7845]" />
                          <span>
                            {creatingGuessStoryId === asset.id
                              ? 'Verifying & Building...'
                              : isCustom && !visionMatchesFp
                                ? 'Inspect & Build Place Story'
                                : 'Make Guess-the-Place Story'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            };

            if (groupByFolder) {
              return (
                <div className="space-y-6">
                  {groupedVisibleAssets.map(([folderName, assets]) => (
                    <div key={folderName} className="space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                        <div className="text-xs font-bold text-[#173F35]">
                          {folderName}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                          {assets.length} {assets.length === 1 ? 'asset' : 'assets'}
                        </span>
                      </div>
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {assets.map(renderAssetCard)}
                      </div>
                    </div>
                  ))}
                </div>
              );
            }

            return (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {visibleAssets.map(renderAssetCard)}
              </div>
            );
          })()}
        </div>

        {/* Original-Ratio Quick View / Lightbox Modal */}
        {lightboxAsset && (() => {
          const meta = assetMetaMap.get(lightboxAsset.id);
          const isCustom = meta?.isCustom ?? !BUILTIN_ID_SET.has(lightboxAsset.id);
          const ratioInfo =
            meta?.ratioInfo || describeAssetRatio(lightboxAsset.width, lightboxAsset.height);
          const isSvg = lightboxAsset.mimeType.includes('svg');
          const isTransparentMark =
            lightboxAsset.category === 'logo' || lightboxAsset.category === 'ornament';
          const isTransparentCandidate =
            isTransparentMark || isSvg || lightboxAsset.mimeType.includes('png');
          const formatLabel = formatAssetFormatLabel(lightboxAsset.mimeType);
          const origDims = resolveRatioDimensions(lightboxAsset, 'native');
          const backdropClass = getPreviewBackdropClass(
            previewBackdrop,
            isTransparentCandidate
          );
          const refUrl =
            lightboxAsset.dataUrl.length > 500 || isCustom
              ? `asset://${lightboxAsset.id}`
              : lightboxAsset.dataUrl;

          return (
            <div
              className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label={`Preview ${lightboxAsset.name}`}
              onClick={() => setLightboxAssetId(null)}
            >
              <div
                className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] overflow-hidden grid lg:grid-cols-12 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Full Uncropped Original-Ratio Stage */}
                <div
                  className={`lg:col-span-8 ${backdropClass} flex flex-col items-center justify-center p-6 min-h-[300px] max-h-[75vh] lg:max-h-[88vh] relative`}
                >
                  <div className="absolute top-3 left-3 flex items-center gap-1 rounded-md border border-slate-200/80 bg-white/95 overflow-hidden shadow-sm">
                    {(
                      [
                        { id: 'soft', label: 'Auto' },
                        { id: 'checker', label: 'Grid' },
                        { id: 'dark', label: 'Dark' },
                      ] as Array<{ id: PreviewBackdropMode; label: string }>
                    ).map((bgOpt, i) => (
                      <button
                        key={bgOpt.id}
                        type="button"
                        onClick={() => setPreviewBackdrop(bgOpt.id)}
                        className={`px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                          i > 0 ? 'border-l border-slate-200' : ''
                        } ${
                          previewBackdrop === bgOpt.id
                            ? 'bg-[#0F2447] text-white'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {bgOpt.label}
                      </button>
                    ))}
                  </div>
                  <img
                    src={lightboxAsset.dataUrl}
                    alt={`${lightboxAsset.name} original ${origDims.width}×${origDims.height}`}
                    className="max-w-full max-h-[65vh] lg:max-h-[78vh] w-auto h-auto object-contain"
                  />
                </div>

                {/* Spec & Action Panel */}
                <div className="lg:col-span-4 p-5 bg-[#FAF9F5] border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col justify-between gap-4 overflow-y-auto max-h-[88vh]">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-semibold text-[#9B7845]">
                          {lightboxAsset.folder} {isCustom ? '· My Upload' : '· Built-in'}
                        </div>
                        <h4 className="text-sm font-bold text-[#173F35] mt-0.5 leading-snug">
                          {lightboxAsset.name}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLightboxAssetId(null)}
                        aria-label="Close preview"
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                        <div className="text-[10px] font-semibold text-slate-400">Original Size</div>
                        <div className="font-mono-data font-bold text-[#0F2447] tabular-nums">
                          {origDims.width}×{origDims.height}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                        <div className="text-[10px] font-semibold text-slate-400">Aspect Ratio</div>
                        <div className="font-bold text-[#0F2447] tabular-nums">
                          {ratioInfo.shortLabel}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                        <div className="text-[10px] font-semibold text-slate-400">Format</div>
                        <div className="font-bold text-[#0F2447]">
                          {formatLabel} {isSvg ? 'Vector' : 'Raster'}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                        <div className="text-[10px] font-semibold text-slate-400">Category</div>
                        <div className="font-bold text-[#0F2447] capitalize">
                          {lightboxAsset.category}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed rounded-lg bg-white border border-[#E2DDD0] p-2.5">
                      {getRatioUsageHint(ratioInfo.orientation, ratioInfo.ratioText)}
                    </p>

                    {meta?.isAiPlace && meta.visionScan && (
                      <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-xs text-emerald-900">
                        <div className="font-bold">
                          AI Verified Place: {meta.visionScan.placeTitle} ({meta.visionScan.kazakhName})
                        </div>
                        {meta.visionScan.visualSummary && (
                          <p className="text-[11px] mt-1">{meta.visionScan.visualSummary}</p>
                        )}
                      </div>
                    )}

                    {lightboxAsset.notes && (
                      <div className="text-xs text-slate-600">
                        <span className="font-bold text-[#173F35]">Notes: </span>
                        {lightboxAsset.notes}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-200">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onApplyAssetBackground(refUrl, 'feed', undefined);
                          setLightboxAssetId(null);
                          onNavigateSection('feed');
                        }}
                        className="px-3 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold cursor-pointer"
                      >
                        Use in Feed Post
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onApplyAssetBackground(refUrl, 'stories', 'story');
                          setLightboxAssetId(null);
                          onNavigateSection('stories');
                        }}
                        className="px-3 py-2 rounded-lg bg-[#0F2447] hover:bg-[#183566] text-white text-xs font-semibold cursor-pointer"
                      >
                        Use in Story
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={downloadingPngId === lightboxAsset.id}
                        onClick={() => void handleDownloadAssetPng(lightboxAsset, 'native', 'contain')}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#173F35] text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {downloadingPngId === lightboxAsset.id ? 'Exporting...' : 'Original PNG'}
                      </button>
                      <a
                        href={lightboxAsset.dataUrl}
                        download={`${lightboxAsset.id}-original.${lightboxAsset.mimeType.includes('png') ? 'png' : isSvg ? 'svg' : 'jpg'}`}
                        className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#173F35] text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Original {formatLabel}</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      disabled={downloadingZipId === lightboxAsset.id}
                      onClick={() => void handleDownloadAllRatiosZip(lightboxAsset, 'contain')}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#D8D0C0] bg-white hover:bg-[#FAF4E8] text-[#173F35] text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {downloadingZipId === lightboxAsset.id
                        ? 'Bundling...'
                        : 'Download Original + 4 Ratios (.ZIP · No Crop)'}
                    </button>

                    {!isTransparentMark && (
                      <button
                        type="button"
                        disabled={downloadingZipId === lightboxAsset.id}
                        onClick={() => void handleDownloadAllRatiosZip(lightboxAsset, 'cover')}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Download Filled Edge-to-Edge Pack (.ZIP · Crop)
                      </button>
                    )}

                    {isCustom && onUpdateAsset && (
                      <button
                        type="button"
                        onClick={() => openEditAssetModal(lightboxAsset)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#173F35]/30 bg-[#FAF4E8] hover:bg-[#F1E6CF] text-[#173F35] text-xs font-semibold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Name, Folder &amp; Category</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Edit / Recategorize Custom Asset Modal */}
        {editingAsset && (
          <div
            className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Edit ${editingAsset.name}`}
            onClick={() => setEditingAsset(null)}
          >
            <div
              className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-[#173F35]">
                    Edit &amp; Categorize Brand Asset
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    Original ratio preserved: {editingAsset.width}×{editingAsset.height} (
                    {describeAssetRatio(editingAsset.width, editingAsset.height).shortLabel})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingAsset(null)}
                  aria-label="Close edit modal"
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className={`rounded-xl h-40 ${getPreviewBackdropClass(previewBackdrop, editingAsset.category === 'logo' || editingAsset.category === 'ornament' || editingAsset.mimeType.includes('svg'))} border border-slate-200 flex items-center justify-center p-2.5 overflow-hidden`}>
                <img
                  src={editingAsset.dataUrl}
                  alt={editingAsset.name}
                  className="max-h-full max-w-full object-contain"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] font-bold text-[#173F35]">
                      Asset Name
                    </label>
                    <button
                      type="button"
                      disabled={smartNamingSingle || savingEdit}
                      onClick={() => void handleSmartNameSingleAsset()}
                      className="text-[11px] font-semibold text-[#9B7845] hover:text-[#173F35] underline cursor-pointer disabled:opacity-50"
                    >
                      {smartNamingSingle ? 'Inspecting pixels...' : 'Auto-fill from image'}
                    </button>
                  </div>
                  <input
                    type="text"
                    value={editDraft.name}
                    onChange={(e) => setEditDraft((prev) => ({ ...prev, name: e.target.value }))}
                    maxLength={140}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#173F35] mb-1">
                      Category
                    </label>
                    <select
                      value={editDraft.category}
                      onChange={(e) =>
                        setEditDraft((prev) => ({
                          ...prev,
                          category: e.target.value as SocialStudioAsset['category'],
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold text-[#173F35]"
                    >
                      {UPLOAD_CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#173F35] mb-1">
                      Folder
                    </label>
                    <input
                      type="text"
                      list="qazaqsha-asset-folders"
                      value={editDraft.folder}
                      onChange={(e) => setEditDraft((prev) => ({ ...prev, folder: e.target.value }))}
                      maxLength={80}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {ASSET_FOLDER_PRESETS.slice(0, 8).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setEditDraft((prev) => ({ ...prev, folder: preset }))}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                        editDraft.folder === preset
                          ? 'bg-[#173F35] text-white border-[#173F35]'
                          : 'bg-[#FAF9F5] text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#173F35] mb-1">
                    Notes
                  </label>
                  <textarea
                    rows={2}
                    value={editDraft.notes}
                    onChange={(e) => setEditDraft((prev) => ({ ...prev, notes: e.target.value }))}
                    maxLength={500}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    placeholder="Optional usage notes or Kazakh caption context..."
                  />
                </div>
              </div>

              {editError && (
                <div className="text-xs font-semibold text-rose-700">{editError}</div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={smartNamingSingle || savingEdit}
                  onClick={() => void handleSmartNameSingleAsset()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#9B7845]/60 bg-[#FAF4E8] hover:bg-[#F1E6CF] text-[#173F35] text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className={`w-3.5 h-3.5 text-[#9B7845] ${smartNamingSingle ? 'animate-pulse' : ''}`} />
                  <span>{smartNamingSingle ? 'Inspecting...' : 'Smart Name with AI'}</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingAsset(null)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={savingEdit || smartNamingSingle}
                    onClick={() => void handleSaveAssetEdit()}
                    className="px-4 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {savingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'analytics') {
    const maxReach = Math.max(1, ...categoryPerformance.map((c) => c.reach));
    const maxFormatEng = Math.max(1, ...formatPerformance.map((f) => f.engagements));
    const resolvedCallbackUrl =
      igCallbackUrl ||
      (typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '/auth/callback');
    const maxDailyReach = Math.max(1, ...igDailyInsights.map((d) => d.reach));
    const studioItemMap = new Map(items.map((it) => [it.id, it]));

    return (
      <div className="space-y-6">
        {/* Clean Analytics Header with Optional Paused Instagram Auto-Sync */}
        <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#173F35]">
                Qazaqsha Content Performance &amp; Snapshots
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Track real reach, saves, shares, reel views, and engagement rate for your Day 01–30 schedule. Instagram Auto-Sync is parked for later.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {metrics.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportAnalyticsCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F5F5F0] hover:bg-[#ECE8DB] text-[#173F35] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-[#9B7845]" />
                  <span>Export CSV</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowIgAutoSync((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Link2 className="w-3.5 h-3.5 text-[#9B7845]" />
                <span>
                  {igConnected
                    ? `Instagram Linked (@${igAccount?.igUsername || 'kz.qazaqsha'})`
                    : showIgAutoSync
                      ? 'Hide Auto-Sync'
                      : 'Instagram Auto-Sync (Optional)'}
                </span>
              </button>
            </div>
          </div>

          {(showIgAutoSync || igConnected) && (
            <div className="rounded-xl bg-[#173F35] text-white border border-[#9B7845]/80 p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#E7D8BE]">
                    {igConnected && igAccount
                      ? `Connected · @${igAccount.igUsername}`
                      : 'Optional Meta / Instagram Graph API Sync (Paused for now)'}
                  </div>
                  <p className="text-xs text-[#DCE7E0] max-w-2xl leading-relaxed">
                    {igConnected
                      ? 'Pulls real account reach, likes, comments, saves, shares, and reel plays directly into Firestore.'
                      : 'You can leave this collapsed and log snapshots manually below anytime, or reconnect here whenever you are ready to finish Meta app setup.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {igConnected ? (
                    <>
                      <button
                        type="button"
                        disabled={igSyncing}
                        onClick={() => void onSyncInstagram?.()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#9B7845] hover:bg-[#876638] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${igSyncing ? 'animate-spin' : ''}`} />
                        <span>{igSyncing ? 'Syncing...' : 'Sync Now'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDisconnectInstagram?.()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#102C25] hover:bg-[#0B1E19] border border-white/20 text-[#DCE7E0] text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        <span>Disconnect</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={oauthConnecting}
                      onClick={() => void handleConnectInstagramPopup()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#9B7845] hover:bg-[#876638] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>
                        {oauthConnecting
                          ? 'Waiting for Sign-In...'
                          : authProviderMode === 'instagram'
                            ? 'Connect with Instagram'
                            : 'Connect via Facebook Page'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {!igConnected && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/15 text-[11px] text-[#DCE7E0]">
                  <div className="inline-flex items-center gap-1.5">
                    <span>Mode:</span>
                    <button
                      type="button"
                      onClick={() => setAuthProviderMode('instagram')}
                      className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                        authProviderMode === 'instagram'
                          ? 'bg-[#9B7845] text-white'
                          : 'bg-white/10 text-[#DCE7E0] hover:bg-white/20'
                      }`}
                    >
                      Instagram Login
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthProviderMode('facebook')}
                      className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                        authProviderMode === 'facebook'
                          ? 'bg-[#9B7845] text-white'
                          : 'bg-white/10 text-[#DCE7E0] hover:bg-white/20'
                      }`}
                    >
                      Facebook Page
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(resolvedCallbackUrl);
                      setCopiedCallbackUrl(true);
                      window.setTimeout(() => setCopiedCallbackUrl(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 text-[#E7D8BE] hover:underline cursor-pointer"
                  >
                    {copiedCallbackUrl ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCallbackUrl ? 'Callback URI Copied' : 'Copy Callback URI'}</span>
                  </button>
                </div>
              )}

              <label className="inline-flex items-center gap-2 text-[11px] text-[#E7D8BE] cursor-pointer">
                <input
                  type="checkbox"
                  checked={igAutoLinkStatus}
                  onChange={(e) => onToggleAutoLinkStatus?.(e.target.checked)}
                  className="accent-[#9B7845] cursor-pointer"
                />
                <span>Auto-mark matched Day 01–30 posts as Published on sync</span>
              </label>

              {!igConfigured && (
                <div className="rounded-lg bg-[#102C25] border border-[#9B7845]/60 p-3 text-[11px] text-[#DCE7E0] space-y-1.5">
                  <div>
                    Add <code className="font-mono-data text-white">INSTAGRAM_CLIENT_ID</code> and{' '}
                    <code className="font-mono-data text-white">INSTAGRAM_CLIENT_SECRET</code> in Settings &gt; Secrets, then click Check Secrets.
                  </div>
                  <button
                    type="button"
                    onClick={() => void onRefreshInstagramAuthStatus?.()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#9B7845] text-white font-semibold cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Check Secrets</span>
                  </button>
                </div>
              )}

              {(oauthError || igSyncError) && (
                <div className="rounded-lg bg-rose-950/70 border border-rose-400/50 px-3 py-2 text-xs text-rose-100">
                  {oauthError || igSyncError}
                </div>
              )}

              {igSyncMessage && !oauthError && !igSyncError && (
                <div className="rounded-lg bg-emerald-950/50 border border-emerald-400/40 px-3 py-2 text-xs text-emerald-100">
                  {igSyncMessage}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            ['Total Reach', totals.reach.toLocaleString()],
            ['Engagement Rate', `${engagementRatePct}%`],
            ['Likes & Comments', (totals.likes + totals.comments).toLocaleString()],
            ['Saves & Shares', (totals.saves + totals.shares).toLocaleString()],
            ['Story & Reel Views', (totals.storyViews + totals.reelViews).toLocaleString()],
            igAccount
              ? ['IG Followers', igAccount.followersCount.toLocaleString()]
              : ['Followers Gained', totals.followersGained.toLocaleString()],
          ].map(([label, val]) => (
            <div key={String(label)} className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs text-slate-500">{label}</div>
              <div className="text-xl font-extrabold text-[#173F35] mt-1 tabular-nums">{val}</div>
            </div>
          ))}
        </div>

        {topMetricEntry && (
          <div className="rounded-xl bg-[#FAF8F2] border border-[#E2DDD0] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <span className="font-bold text-[#9B7845] uppercase tracking-wide mr-2">Top Post</span>
              <span className="font-bold text-[#173F35]">{topMetricEntry.itemTitle}</span>
              <span className="text-slate-600 ml-2 tabular-nums">
                · {topMetricEntry.reach.toLocaleString()} reach ·{' '}
                {topMetricEntry.saves.toLocaleString()} saves ·{' '}
                {topMetricEntry.shares.toLocaleString()} shares
              </span>
            </div>
            {studioItemMap.has(topMetricEntry.itemId) && onSelectItem && (
              <button
                type="button"
                onClick={() => onSelectItem(topMetricEntry.itemId, 'feed')}
                className="font-semibold text-[#173F35] hover:underline cursor-pointer shrink-0"
              >
                Open Post →
              </button>
            )}
          </div>
        )}

        {/* 14-Day Account Reach Trend from Live Graph API */}
        {igDailyInsights.length > 0 && (
          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#173F35]">
                <BarChart3 className="w-4 h-4 text-[#9B7845]" />
                <span>Live Instagram Daily Account Reach ({igDailyInsights.length} Days)</span>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                Profile views:{' '}
                {igDailyInsights.reduce((sum, d) => sum + d.profileViews, 0).toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-7 sm:grid-cols-14 gap-2 items-end h-32 pt-4">
              {igDailyInsights.map((pt) => {
                const heightPct = Math.max(8, Math.round((pt.reach / maxDailyReach) * 100));
                return (
                  <div
                    key={pt.date}
                    title={`${pt.date}: ${pt.reach.toLocaleString()} reach, ${pt.profileViews.toLocaleString()} profile views`}
                    className="flex flex-col items-center gap-1.5 h-full justify-end"
                  >
                    <span className="text-[10px] font-semibold text-[#173F35] tabular-nums">
                      {pt.reach > 0 ? pt.reach : ''}
                    </span>
                    <div className="w-full max-w-[26px] rounded-t-md bg-[#173F35]/90" style={{ height: `${heightPct}%` }} />
                    <span className="text-[10px] text-slate-500 tabular-nums">
                      {pt.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Manual Entry Form (preserved alongside auto-sync) */}
          <form
            onSubmit={handleLogMetric}
            className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#173F35]">
                  {editingMetricId ? 'Edit Performance Snapshot' : 'Log Post / Reel / Story Metrics'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Fast manual logging for Reels, Carousels, Stories, and Polls while Instagram auto-sync is paused.
                </p>
              </div>
              <button
                type="button"
                onClick={resetMetricFormToActive}
                className="text-[11px] font-semibold text-[#9B7845] hover:underline cursor-pointer shrink-0"
              >
                {editingMetricId ? 'Cancel Edit' : 'Use Active Post'}
              </button>
            </div>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-700">Linked Studio Post</span>
              <select
                value={metricForm.itemId}
                onChange={(e) => {
                  const found = items.find((i) => i.id === e.target.value);
                  setMetricForm((f) => ({
                    ...f,
                    itemId: e.target.value,
                    itemTitle: found?.title || f.itemTitle,
                    category: found?.pillar || f.category,
                    format: found?.format || f.format,
                  }));
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {items.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.dayNumber > 0 ? `Day ${String(it.dayNumber).padStart(2, '0')} · ` : ''}
                    {it.title}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Platform</span>
                <select
                  value={metricForm.platform}
                  onChange={(e) =>
                    setMetricForm((f) => ({ ...f, platform: e.target.value as SocialPlatformKey }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white"
                >
                  <option value="instagram">Instagram</option>
                  <option value="facebook">Facebook</option>
                  <option value="tiktok">TikTok</option>
                  <option value="youtube_shorts">YouTube Shorts</option>
                </select>
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Date Recorded</span>
                <input
                  type="date"
                  value={metricForm.dateLabel}
                  onChange={(e) => setMetricForm((f) => ({ ...f, dateLabel: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['reach', 'Reach'],
                  ['impressions', 'Impressions'],
                  ['likes', 'Likes'],
                  ['comments', 'Comments'],
                  ['shares', 'Shares'],
                  ['saves', 'Saves'],
                  ['storyViews', 'Story Views'],
                  ['pollResponses', 'Poll Votes'],
                  ['reelViews', 'Reel Views'],
                  ['avgWatchSeconds', 'Avg Watch (s)'],
                  ['profileVisits', 'Profile Visits'],
                  ['followersGained', 'New Followers'],
                ] as Array<[keyof typeof metricForm, string]>
              ).map(([field, label]) => (
                <label key={field} className="space-y-0.5 block">
                  <span className="text-[11px] font-semibold text-slate-600">{label}</span>
                  <input
                    type="number"
                    min={0}
                    step={field === 'avgWatchSeconds' ? '0.1' : '1'}
                    value={Number(metricForm[field]) || 0}
                    onChange={(e) =>
                      setMetricForm((f) => ({ ...f, [field]: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs tabular-nums"
                  />
                </label>
              ))}
            </div>

            {/* Live Calculated Engagement Preview */}
            {(() => {
              const draftEng =
                (Number(metricForm.likes) || 0) +
                (Number(metricForm.comments) || 0) +
                (Number(metricForm.shares) || 0) +
                (Number(metricForm.saves) || 0);
              const draftReach = Number(metricForm.reach) || 0;
              const draftEr = draftReach > 0 ? ((draftEng / draftReach) * 100).toFixed(1) : '0.0';
              const draftSaveRate =
                draftReach > 0 ? (((Number(metricForm.saves) || 0) / draftReach) * 100).toFixed(1) : '0.0';
              return (
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#F5F5F0] border border-[#E2DDD0] px-3 py-2 text-center">
                  <div>
                    <div className="text-[10px] font-semibold text-slate-500">Engagements</div>
                    <div className="text-xs font-extrabold text-[#173F35] tabular-nums">
                      {draftEng.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-slate-500">Eng. Rate</div>
                    <div className="text-xs font-extrabold text-[#0F2447] tabular-nums">{draftEr}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-slate-500">Save Rate</div>
                    <div className="text-xs font-extrabold text-[#9B7845] tabular-nums">
                      {draftSaveRate}%
                    </div>
                  </div>
                </div>
              );
            })()}

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-700">Notes (Optional)</span>
              <input
                type="text"
                value={metricForm.notes}
                placeholder="e.g. Golden Hour Reel template · pinned question boosted comments"
                onChange={(e) => setMetricForm((f) => ({ ...f, notes: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </label>

            <button
              type="submit"
              disabled={savingMetric}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#E7D8BE]" />
              <span>
                {savingMetric
                  ? 'Saving Metrics...'
                  : editingMetricId
                  ? 'Update Performance Snapshot'
                  : 'Record Performance Snapshot'}
              </span>
            </button>
            {metricNotice && <div className="text-xs font-semibold text-emerald-700">{metricNotice}</div>}
          </form>

          {/* Category Chart & History Table */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#173F35]">
                <BarChart3 className="w-4 h-4 text-[#9B7845]" />
                <span>Category Performance Comparison (Reach &amp; Engagements)</span>
              </div>

              {categoryPerformance.length === 0 ? (
                <div className="py-6 text-xs text-slate-500">
                  No metrics logged yet. Record your first snapshot on the left to compare categories and formats.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-3">
                    {categoryPerformance.map((row) => (
                      <div key={row.category} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{row.category}</span>
                          <span className="tabular-nums text-[#173F35]">
                            {row.reach.toLocaleString()} reach · {row.engagements.toLocaleString()} engagements
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-[#173F35]"
                            style={{ width: `${Math.max(4, Math.round((row.reach / maxReach) * 100))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {formatPerformance.length > 0 && (
                    <div className="pt-4 border-t border-slate-200 space-y-2.5">
                      <div className="text-xs font-bold text-[#9B7845]">
                        By Content Format (Engagements)
                      </div>
                      {formatPerformance.map((fp) => (
                        <div key={fp.format} className="space-y-1">
                          <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                            <span className="uppercase">
                              {fp.format} ({fp.count})
                            </span>
                            <span className="tabular-nums text-[#173F35]">
                              {fp.engagements.toLocaleString()} engagements · {fp.reach.toLocaleString()} reach
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-[#9B7845]"
                              style={{
                                width: `${Math.max(4, Math.round((fp.engagements / maxFormatEng) * 100))}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {metrics.length > 0 && (
              <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#173F35]">
                  <span>Synced &amp; Logged Performance Entries</span>
                  <div className="flex flex-wrap items-center gap-1">
                    {(['all', 'reel', 'carousel', 'story', 'feed'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setMetricFormatFilter(fmt)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize cursor-pointer ${
                          metricFormatFilter === fmt
                            ? 'bg-[#173F35] text-white'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                    <span className="text-slate-500 font-normal tabular-nums ml-1">
                      {metrics.length} total
                    </span>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2.5 px-3">Content</th>
                        <th className="py-2.5 px-2">Date</th>
                        <th className="py-2.5 px-2 text-right">Reach</th>
                        <th className="py-2.5 px-2 text-right">Likes</th>
                        <th className="py-2.5 px-2 text-right">Saves</th>
                        <th className="py-2.5 px-2 text-right">Shares</th>
                        <th className="py-2.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {metrics
                        .filter((m) =>
                          metricFormatFilter === 'all'
                            ? true
                            : (m.format || '').toLowerCase() === metricFormatFilter
                        )
                        .map((m) => {
                        const meta = parseSyncedMetricMeta(m.notes);
                        const linkedStudio = studioItemMap.get(m.itemId);
                        return (
                          <tr key={m.id} className="hover:bg-[#F5F5F0]/50">
                            <td className="py-2.5 px-3 max-w-[230px]">
                              <div className="flex items-center gap-1.5">
                                {linkedStudio && onSelectItem ? (
                                  <button
                                    type="button"
                                    onClick={() => onSelectItem(linkedStudio.id, 'feed')}
                                    className="font-semibold text-[#0F2447] hover:text-[#173F35] hover:underline truncate text-left cursor-pointer"
                                    title={meta.summary || m.itemTitle}
                                  >
                                    {m.itemTitle}
                                  </button>
                                ) : (
                                  <span
                                    className="font-semibold text-[#0F2447] truncate block"
                                    title={meta.summary || m.itemTitle}
                                  >
                                    {m.itemTitle}
                                  </span>
                                )}
                                {meta.permalink && (
                                  <a
                                    href={meta.permalink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Open ${m.itemTitle} on Instagram`}
                                    className="text-[#9B7845] hover:text-[#173F35] shrink-0"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-500 truncate">
                                {meta.isAutoSynced ? 'Instagram Auto-Sync' : 'Manual Entry'} ·{' '}
                                {m.format.toUpperCase()}
                                {m.reelViews > 0 ? ` · ${m.reelViews.toLocaleString()} plays` : ''}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-slate-500 tabular-nums whitespace-nowrap">
                              {m.dateLabel}
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums">
                              {m.reach.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums">
                              {m.likes.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums font-bold text-[#173F35]">
                              {m.saves.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums">
                              {m.shares.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-2.5">
                              <button
                                type="button"
                                onClick={() => handleStartEditMetric(m)}
                                className="text-[#173F35] hover:underline font-semibold cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void onDeleteMetric(m.id)}
                                className="text-rose-600 hover:underline font-semibold cursor-pointer"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // AI Content Generator Mode
  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#9B7845]" />
          <div>
            <h3 className="text-sm font-bold text-[#173F35]">
              Qazaqsha AI Content Generator (Complete Multi-Format Campaign)
            </h3>
            <p className="text-xs text-slate-500">
              Enter any Kazakh vocabulary, grammar, or culture topic to generate a 7-slide Carousel, 5 Stories, Poll, Quiz, 30s Reel Script, Caption Variations, Hashtags, and Alt Text.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_AI_TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setAiTopic(t)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-[#F5F5F0] hover:bg-[#ECE8DB] text-xs font-medium text-[#173F35] cursor-pointer"
            >
              {t}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="sm:col-span-2 space-y-1 block">
            <span className="text-xs font-semibold text-slate-700">Campaign Topic or Cultural Theme</span>
            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Describe your Kazakh language, grammar, pronunciation, or culture topic..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-xs"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-slate-700">Primary Campaign Focus</span>
            <select
              value={aiCampaignFocus}
              onChange={(e) =>
                setAiCampaignFocus(
                  e.target.value as 'carousel' | 'guess_story' | 'grammar_spotlight' | 'spoken_reel'
                )
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white font-semibold text-[#173F35]"
            >
              <option value="carousel">Educational Carousel</option>
              <option value="guess_story">Story Game &amp; Quiz</option>
              <option value="grammar_spotlight">Grammar Spotlight</option>
              <option value="spoken_reel">Spoken Dialogue Reel</option>
            </select>
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-slate-700">Target Learner CEFR</span>
            <select
              value={aiCefrLevel}
              onChange={(e) =>
                setAiCefrLevel(e.target.value as 'A1' | 'A2' | 'B1' | 'B2' | 'C1')
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white font-semibold text-[#173F35]"
            >
              <option value="A1">A1 · Foundation</option>
              <option value="A2">A2 · Everyday</option>
              <option value="B1">B1 · Intermediate</option>
              <option value="B2">B2 · Upper-Int</option>
              <option value="C1">C1 · Nuanced Fluent</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500">
            Generates authentic Kazakh Cyrillic + learner pronunciation + visuals direction with Qazaqsha brand rules.
          </span>
          <button
            type="button"
            disabled={aiLoading}
            onClick={() => void runAiGeneration('generate')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-[#E7D8BE]" />
            <span>{aiLoading ? 'Generating Campaign...' : 'Generate Complete Campaign'}</span>
          </button>
        </div>

        {aiError && <div className="text-xs font-semibold text-rose-700">{aiError}</div>}
      </div>

      {aiCampaign && (
        <div className="space-y-5">
          {/* Interactive Modification Toolbar */}
          <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {AI_MODIFIER_ACTIONS.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void runAiGeneration(act.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-[#173F35] disabled:opacity-45 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3 text-[#9B7845]" />
                  <span>{act.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={savingAi}
              onClick={() => void handleSaveAiCampaignToStudio()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-[#E7D8BE]" />
              <span>{savingAi ? 'Saving...' : 'Save Campaign to Studio'}</span>
            </button>
          </div>

          {aiSavedNotice && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-emerald-800">
              <span>{aiSavedNotice}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateSection('feed')}
                  className="underline hover:text-[#173F35] cursor-pointer"
                >
                  Open Feed Studio
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection('stories')}
                  className="underline hover:text-[#173F35] cursor-pointer"
                >
                  Open Stories
                </button>
              </div>
            </div>
          )}

          {/* Generated Package Preview */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
                <div className="text-xs font-semibold text-[#9B7845]">
                  {aiCampaign.pillar} · Recommended {aiCampaign.bestTime} · Style: {aiCampaign.designTheme}
                </div>
                <h4 className="text-base font-bold text-[#173F35]">{aiCampaign.title}</h4>
                <p className="text-xs text-slate-600">{aiCampaign.hook}</p>

                <div className="pt-2 space-y-2">
                  <div className="text-xs font-bold text-[#0F2447]">
                    7-Slide Educational Carousel ({aiCampaign.slides.length} slides)
                  </div>
                  {aiCampaign.slides.map((s, idx) => (
                    <div key={idx} className="rounded-lg bg-[#F5F5F0] border border-[#E2DDD0] p-3 text-xs space-y-0.5">
                      <div className="font-bold text-[#9B7845]">
                        Slide {idx + 1} · {s.role} — {s.headline}
                      </div>
                      <div className="font-bold text-[#173F35] text-sm">{s.kazakh}</div>
                      <div className="font-mono-data text-teal-700">{s.translit}</div>
                      <div className="font-semibold text-[#0F2447]">{s.english}</div>
                      <div className="text-slate-600">{s.body}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#173F35]">Caption &amp; Hashtags</span>
                  <button
                    type="button"
                    onClick={() =>
                      void navigator.clipboard.writeText(
                        `${aiCampaign.caption}\n\n${aiCampaign.hashtags}`
                      )
                    }
                    className="inline-flex items-center gap-1 text-slate-600 hover:text-[#173F35] cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>
                </div>
                <p className="whitespace-pre-line text-slate-700 leading-relaxed">
                  {aiCampaign.caption}
                </p>
                <div className="text-[#9B7845] font-medium">{aiCampaign.hashtags}</div>
                <div className="pt-2 border-t border-slate-200 text-slate-600">
                  <span className="font-semibold text-[#173F35]">Visual Direction: </span>
                  {aiCampaign.suggestedVisuals}
                </div>
                <div className="text-slate-600">
                  <span className="font-semibold text-[#173F35]">Alt Text: </span>
                  {aiCampaign.altText}
                </div>
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-2 text-xs">
                <div className="font-bold text-[#173F35]">
                  30s Reel Storyboard ({aiCampaign.reelScript.scenes.length} scenes) &amp; Stories ({aiCampaign.stories.length})
                </div>
                {aiCampaign.reelScript.scenes.map((sc, idx) => (
                  <div key={idx} className="p-2 rounded bg-slate-50 border border-slate-200">
                    <div className="font-bold text-[#0F2447]">
                      Scene {idx + 1} ({sc.durationSec}s): {sc.onScreenKazakh}
                    </div>
                    <div className="text-slate-600">{sc.voiceoverText}</div>
                  </div>
                ))}
                {aiCampaign.linguisticNotes?.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 text-amber-800">
                    <div className="font-bold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Kazakh Linguistic Review Notes</span>
                    </div>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5">
                      {aiCampaign.linguisticNotes.map((n, i) => (
                        <li key={i}>{n}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
