import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Film,
  HelpCircle,
  Layers,
  Plus,
  RefreshCw,
  Sparkles,
  Tv,
} from 'lucide-react';
import type {
  SocialContentStatus,
  SocialStudioItem,
  SocialStudioMetric,
  StudioSectionId,
} from '../../types';
import type { InstagramAccountSummary } from '../../utils/instagramSync';

const STATUS_ORDER: SocialContentStatus[] = [
  'draft',
  'review',
  'approved',
  'scheduled',
  'published',
  'archived',
];

const STATUS_LABELS: Record<SocialContentStatus, string> = {
  draft: 'Draft',
  review: 'Awaiting Review',
  approved: 'Approved',
  scheduled: 'Scheduled',
  published: 'Published',
  archived: 'Archived',
};

function resolveEditorSection(item: SocialStudioItem): StudioSectionId {
  if (item.contentType === 'story') return 'stories';
  if (item.contentType === 'reel') return 'reels';
  if (item.contentType === 'quiz') return 'quizzes';
  if (item.contentType === 'animation') return 'animations';
  return 'feed';
}

function countQcPassed(item: SocialStudioItem): number {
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

export function StudioDashboardSection({
  items,
  metrics = [],
  igConnected = false,
  igAccount = null,
  igSyncing = false,
  igLastSyncedAtMs = 0,
  onSyncInstagram,
  onSelectItem,
  onNavigateSection,
  onCreateNew,
  onUpdateStatus,
  mode,
}: {
  items: SocialStudioItem[];
  metrics?: SocialStudioMetric[];
  igConnected?: boolean;
  igAccount?: InstagramAccountSummary | null;
  igSyncing?: boolean;
  igLastSyncedAtMs?: number;
  onSyncInstagram?: () => void;
  onSelectItem: (id: string, targetSection?: StudioSectionId) => void;
  onNavigateSection: (section: StudioSectionId) => void;
  onCreateNew: (preset: 'feed' | 'carousel' | 'story' | 'reel' | 'quiz') => void;
  onUpdateStatus: (item: SocialStudioItem, status: SocialContentStatus) => void;
  mode: 'dashboard' | 'tracker';
}) {
  const [trackerStatusFilter, setTrackerStatusFilter] = useState<'ALL' | SocialContentStatus>('ALL');

  const metricTotals = useMemo(
    () =>
      metrics.reduce(
        (acc, m) => ({
          reach: acc.reach + (m.reach || 0),
          engagements:
            acc.engagements + (m.likes || 0) + (m.comments || 0) + (m.saves || 0) + (m.shares || 0),
        }),
        { reach: 0, engagements: 0 }
      ),
    [metrics]
  );

  const totalPieces = items.length;
  const publishedCount = items.filter((i) => i.status === 'published').length;
  const approvalQueueCount = items.filter((i) => i.status === 'review').length;
  const scheduledCount = items.filter((i) => i.status === 'scheduled' || i.status === 'approved').length;
  const draftCount = items.filter((i) => i.status === 'draft').length;
  const storiesCount = items.reduce((sum, i) => sum + (i.stories?.length || 0), 0);
  const reelsCount = items.filter((i) => i.contentType === 'reel' || (i.reelScenes?.length || 0) >= 2).length;
  const legacyItems = useMemo(
    () => items.filter((i) => i.isSeededDay).sort((a, b) => a.dayNumber - b.dayNumber),
    [items]
  );
  const legacyRemaining = legacyItems.filter((i) => i.status !== 'published').length;
  const completionPct = totalPieces > 0 ? Math.round((publishedCount / totalPieces) * 100) : 0;

  const upcomingSchedule = items
    .filter((i) => i.status !== 'published' && i.status !== 'archived')
    .sort((a, b) => (a.scheduledDate || '9999').localeCompare(b.scheduledDate || '9999'))
    .slice(0, 6);

  const recentItems = [...items]
    .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0))
    .slice(0, 8);

  const trackerRows = useMemo(() => {
    const base = mode === 'tracker' ? items : recentItems;
    if (mode !== 'tracker' || trackerStatusFilter === 'ALL') return base;
    return base.filter((i) => i.status === trackerStatusFilter);
  }, [items, mode, recentItems, trackerStatusFilter]);

  const formatGroups = [
    { label: 'Carousels', count: items.filter((i) => i.contentType === 'carousel').length },
    { label: 'Feed Posts', count: items.filter((i) => i.contentType === 'feed').length },
    { label: 'Reels / Video', count: items.filter((i) => i.contentType === 'reel').length },
    { label: 'Quizzes & Polls', count: items.filter((i) => i.contentType === 'quiz').length },
    {
      label: 'Stories & Animations',
      count: items.filter((i) => i.contentType === 'story' || i.contentType === 'animation').length,
    },
  ];
  const maxFormatCount = Math.max(1, ...formatGroups.map((g) => g.count));

  return (
    <div className="space-y-6">
      {/* KPI Overview Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Total Content Pieces</div>
          <div className="text-2xl font-extrabold text-[#173F35] mt-1 tabular-nums">{totalPieces}</div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {storiesCount} story frames · {reelsCount} reels
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Posts Published</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">{publishedCount}</div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">{completionPct}% library completion</div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Awaiting Approval</div>
          <div className="text-2xl font-extrabold text-amber-700 mt-1 tabular-nums">{approvalQueueCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">Ready for linguistic sign-off</div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Scheduled &amp; Approved</div>
          <div className="text-2xl font-extrabold text-[#0F2447] mt-1 tabular-nums">{scheduledCount}</div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">{draftCount} drafts in progress</div>
        </div>

        <div className="rounded-xl bg-[#173F35] text-white border border-[#9B7845] p-4">
          <div className="text-xs font-medium text-[#E7D8BE]">{legacyItems.length || 30}-Day Launch Schedule</div>
          <div className="text-2xl font-extrabold mt-1 tabular-nums">
            {legacyItems.length - legacyRemaining} / {legacyItems.length}
          </div>
          <div className="text-[11px] text-[#DCE7E0] mt-1 tabular-nums">{legacyRemaining} days remaining</div>
        </div>
      </div>

      {/* Quick Create Bar */}
      <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-bold text-[#173F35]">Quick Create Studio Asset</div>
          <div className="text-xs text-slate-600">
            Create new Qazaqsha content synced directly to your Firestore studio library.
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCreateNew('carousel')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5 text-[#E7D8BE]" />
            <span>New Carousel</span>
          </button>
          <button
            type="button"
            onClick={() => onCreateNew('feed')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-[#173F35] border border-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Feed Post</span>
          </button>
          <button
            type="button"
            onClick={() => onCreateNew('story')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-[#173F35] border border-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>New Story Series</span>
          </button>
          <button
            type="button"
            onClick={() => onCreateNew('reel')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-[#173F35] border border-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Film className="w-3.5 h-3.5" />
            <span>New Reel Script</span>
          </button>
          <button
            type="button"
            onClick={() => onCreateNew('quiz')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-[#173F35] border border-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>New Quiz</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('ai_generator')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#9B7845] hover:bg-[#876638] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Campaign Generator</span>
          </button>
        </div>
      </div>

      {mode === 'dashboard' && (
        <>
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Publishing Progress & Content Breakdown */}
            <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 p-5 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#173F35]">Library Production &amp; Publishing Progress</h3>
                  <p className="text-xs text-slate-500">
                    {igConnected && igAccount
                      ? `Live linked with @${igAccount.igUsername} · ${igAccount.followersCount.toLocaleString()} followers · ${metricTotals.reach.toLocaleString()} reach`
                      : metrics.length > 0
                        ? `${metrics.length} snapshots logged · ${metricTotals.reach.toLocaleString()} total reach · ${metricTotals.engagements.toLocaleString()} engagements`
                        : `${items.filter((i) => countQcPassed(i) >= 8).length}/${totalPieces} posts have passed all 8 QC checks.`}
                  </p>
                </div>
                <span className="text-sm font-extrabold text-[#173F35] tabular-nums">{completionPct}%</span>
              </div>

              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#173F35] transition-all"
                  style={{ width: `${completionPct}%` }}
                />
              </div>

              <div className="space-y-3 pt-1">
                {formatGroups.map((group) => (
                  <div key={group.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <span>{group.label}</span>
                      <span className="tabular-nums font-bold">{group.count}</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#9B7845]"
                        style={{ width: `${Math.round((group.count / maxFormatCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  {igConnected && igAccount
                    ? `Instagram Insights Linked (@${igAccount.igUsername})${igLastSyncedAtMs ? ` · Synced ${new Date(igLastSyncedAtMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}`
                    : `Manual Analytics Active · ${metrics.length} saved snapshot${metrics.length === 1 ? '' : 's'}`}
                </span>
                <div className="flex items-center gap-3">
                  {igConnected && onSyncInstagram && (
                    <button
                      type="button"
                      disabled={igSyncing}
                      onClick={onSyncInstagram}
                      className="inline-flex items-center gap-1 font-semibold text-[#9B7845] hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${igSyncing ? 'animate-spin' : ''}`} />
                      <span>{igSyncing ? 'Syncing...' : 'Sync Now'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigateSection('analytics')}
                    className="font-semibold text-[#173F35] hover:underline cursor-pointer"
                  >
                    Open Analytics
                  </button>
                </div>
              </div>
            </div>

            {/* Upcoming Publishing Queue */}
            <div className="lg:col-span-6 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#173F35]">Upcoming Publishing Queue</h3>
                  <p className="text-xs text-slate-500">Next scheduled &amp; approved Qazaqsha posts</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateSection('calendar')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#173F35] hover:underline cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Calendar View</span>
                </button>
              </div>

              {upcomingSchedule.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  All items are published or archived. Create a new campaign to schedule ahead.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {upcomingSchedule.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectItem(item.id, resolveEditorSection(item))}
                        className="text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <div className="text-xs text-[#9B7845] font-semibold tabular-nums">
                          {item.scheduledDate || 'Unscheduled'} · {item.scheduledTime || item.bestTime} ·{' '}
                          {item.format.toUpperCase()}
                        </div>
                        <div className="text-sm font-bold text-[#0F2447] truncate group-hover:text-[#173F35]">
                          {item.title}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onUpdateStatus(item, 'published')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Posted</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Preserved 30-Day Daily Instagram Schedule Matrix */}
          {legacyItems.length > 0 && (
            <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-[#FAF9F5] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#173F35]">
                    {legacyItems.length}-Day Daily Instagram Schedule (Days 01–{String(legacyItems.length).padStart(2, '0')})
                  </h3>
                  <p className="text-xs text-slate-600">
                    Inspect slide readiness, Kazakh wording, QC progress, or jump directly into any day’s native studio editor.
                  </p>
                </div>
                <span className="text-xs font-bold text-[#9B7845] tabular-nums">
                  {legacyItems.length - legacyRemaining} published · {legacyRemaining} pending
                </span>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 divide-y sm:divide-y-0 sm:gap-px bg-slate-200">
                {legacyItems.map((item) => {
                  const qcDone = countQcPassed(item);
                  const isPublished = item.status === 'published';
                  const targetSec = resolveEditorSection(item);
                  return (
                    <div
                      key={item.id}
                      className="bg-white p-3.5 flex flex-col justify-between gap-2.5 hover:bg-[#FAF9F5]/80 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tabular-nums">
                          <span className="text-[#9B7845]">
                            Day {String(item.dayNumber).padStart(2, '0')} · {item.format.toUpperCase()}
                          </span>
                          <span className={isPublished ? 'text-emerald-700' : 'text-slate-500'}>
                            {STATUS_LABELS[item.status]}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectItem(item.id, targetSec)}
                          className="text-left text-xs font-bold text-[#0F2447] hover:text-[#173F35] hover:underline cursor-pointer line-clamp-1"
                        >
                          {item.title}
                        </button>
                        <div className="text-[11px] text-[#173F35] font-medium truncate">
                          {item.slides[0]?.kazakh || item.hook}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-500 tabular-nums">
                          {item.slides.length} slides · QC {qcDone}/8
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStatus(item, isPublished ? 'scheduled' : 'published')
                            }
                            className={`px-2 py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                              isPublished
                                ? 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            }`}
                          >
                            {isPublished ? 'Reopen' : 'Mark Posted'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectItem(item.id, targetSec)}
                            className="px-2 py-1 rounded bg-[#173F35] text-white text-[10px] font-semibold cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Full Publishing Tracker Table */}
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#173F35]">
              {mode === 'tracker' ? 'Publishing & Approval Tracker' : 'Recent Content & Status Pipeline'}
            </h3>
            <p className="text-xs text-slate-500">
              Update workflow status, jump directly to the matching studio editor, or track your {legacyItems.length || 30}-day schedule.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {mode === 'tracker' && (
              <>
                {(['ALL', ...STATUS_ORDER] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setTrackerStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer capitalize whitespace-nowrap ${
                      trackerStatusFilter === st
                        ? 'bg-[#173F35] text-white border-[#173F35]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {st === 'ALL' ? `All (${items.length})` : STATUS_LABELS[st]}
                  </button>
                ))}
              </>
            )}
            {mode !== 'tracker' && (
              <span className="text-xs text-slate-500 tabular-nums">{items.length} tracked items</span>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/70">
                <th className="py-3 px-4 font-semibold">Content Piece</th>
                <th className="py-3 px-3 font-semibold">Type / Format</th>
                <th className="py-3 px-3 font-semibold">Scheduled Date</th>
                <th className="py-3 px-3 font-semibold">Platforms</th>
                <th className="py-3 px-3 font-semibold">QC Score</th>
                <th className="py-3 px-4 font-semibold text-right">Workflow Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {trackerRows.map((item) => {
                const qcCount = countQcPassed(item);
                const qcOk =
                  item.qcChecklist?.kazakhSpellingVerified &&
                  item.qcChecklist?.brandSpellingVerified &&
                  item.qcChecklist?.adminReviewed;
                return (
                  <tr key={item.id} className="hover:bg-[#F5F5F0]/60 transition-colors">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectItem(item.id, resolveEditorSection(item))}
                        className="text-left font-bold text-[#0F2447] hover:text-[#173F35] hover:underline cursor-pointer block"
                      >
                        {item.dayNumber > 0 ? `Day ${String(item.dayNumber).padStart(2, '0')} · ` : ''}
                        {item.title}
                      </button>
                      <div className="text-[11px] text-slate-500 truncate max-w-md mt-0.5">
                        {item.slides[0]?.kazakh || item.hook}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                      {item.contentType} / {item.format}
                    </td>
                    <td className="py-3 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                      {item.scheduledDate || '—'} {item.scheduledTime ? `· ${item.scheduledTime}` : ''}
                    </td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                      {(item.platforms || [item.platform]).join(', ')}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                      <span className={qcOk ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                        {qcOk ? `Verified (${qcCount}/8)` : `Checks ${qcCount}/8`}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <select
                        value={item.status}
                        onChange={(e) => onUpdateStatus(item, e.target.value as SocialContentStatus)}
                        aria-label={`Change status for ${item.title}`}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#173F35]"
                      >
                        {STATUS_ORDER.map((st) => (
                          <option key={st} value={st}>
                            {STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
