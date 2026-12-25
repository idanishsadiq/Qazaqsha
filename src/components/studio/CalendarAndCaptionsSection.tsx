import { useMemo, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Hash,
  Save,
} from 'lucide-react';
import { CTA_TEMPLATES, HASHTAG_PRESETS } from '../../data/socialStudioData';
import type {
  SocialContentStatus,
  SocialPlatformKey,
  SocialStudioItem,
  StudioSectionId,
} from '../../types';

const STATUS_BADGE_CLASSES: Record<SocialContentStatus, string> = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  review: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-teal-50 text-teal-800 border-teal-200',
  scheduled: 'bg-[#F5F5F0] text-[#173F35] border-[#9B7845]/50',
  published: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  archived: 'bg-slate-50 text-slate-400 border-slate-200',
};

const PLATFORM_OPTIONS: Array<{ id: SocialPlatformKey; label: string }> = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'youtube_shorts', label: 'YouTube Shorts' },
];

export function CalendarAndCaptionsSection({
  mode,
  items,
  activeItem,
  onSelectItem,
  onNavigateSection,
  onChangeDraft,
  onSaveDraft,
  onRescheduleItem,
  saving,
}: {
  mode: 'calendar' | 'captions';
  items: SocialStudioItem[];
  activeItem: SocialStudioItem;
  onSelectItem: (id: string, targetSection?: StudioSectionId) => void;
  onNavigateSection: (section: StudioSectionId) => void;
  onChangeDraft: (updated: SocialStudioItem) => void;
  onSaveDraft: (updated: SocialStudioItem, versionNote?: string) => Promise<void>;
  onRescheduleItem: (item: SocialStudioItem, newDateIso: string) => Promise<void>;
  saving: boolean;
}) {
  const [calendarView, setCalendarView] = useState<'monthly' | 'weekly' | 'daily'>('monthly');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [calendarStatusFilter, setCalendarStatusFilter] = useState<'ALL' | SocialContentStatus>('ALL');
  const [autoScheduling, setAutoScheduling] = useState(false);
  const [dragItemId, setDragItemId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<'' | 'caption' | 'hashtags' | 'all' | 'alt'>('');
  const [expandCaptionFold, setExpandCaptionFold] = useState(false);
  const [replaceHashtagsMode, setReplaceHashtagsMode] = useState(false);

  const visibleCalendarItems = useMemo(() => {
    if (calendarStatusFilter === 'ALL') return items;
    return items.filter((it) => it.status === calendarStatusFilter);
  }, [items, calendarStatusFilter]);

  const unscheduledDrafts = useMemo(
    () => items.filter((i) => !i.scheduledDate && i.status === 'draft'),
    [items]
  );

  // Build month days grid cleanly
  const monthDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const first = new Date(year, month, 1);
    const startWeekday = (first.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ iso: string; dayNum: number; inMonth: boolean }> = [];
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({
        iso: d.toISOString().slice(0, 10),
        dayNum: d.getDate(),
        inMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      cells.push({
        iso: dt.toISOString().slice(0, 10),
        dayNum: d,
        inMonth: true,
      });
    }
    while (cells.length % 7 !== 0) {
      const nextOffset = cells.length - (startWeekday + daysInMonth) + 1;
      const dt = new Date(year, month + 1, nextOffset);
      cells.push({
        iso: dt.toISOString().slice(0, 10),
        dayNum: dt.getDate(),
        inMonth: false,
      });
    }
    return cells;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const base = new Date(cursorDate);
    const mondayShift = (base.getDay() + 6) % 7;
    base.setDate(base.getDate() - mondayShift);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      return {
        iso: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      };
    });
  }, [cursorDate]);

  const activeDayIso = cursorDate.toISOString().slice(0, 10);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, SocialStudioItem[]>();
    for (const item of visibleCalendarItems) {
      const dateKey = item.scheduledDate || 'unscheduled';
      const existing = map.get(dateKey) || [];
      existing.push(item);
      map.set(dateKey, existing);
    }
    return map;
  }, [visibleCalendarItems]);

  const handleDropOnDate = (isoDate: string) => {
    if (!dragItemId) return;
    const dragged = items.find((i) => i.id === dragItemId);
    setDragItemId(null);
    if (!dragged || dragged.scheduledDate === isoDate) return;
    void onRescheduleItem(dragged, isoDate);
  };

  const handleAutoScheduleDrafts = async () => {
    if (unscheduledDrafts.length === 0) return;
    setAutoScheduling(true);
    try {
      const occupiedDates = new Set(items.map((i) => i.scheduledDate).filter(Boolean));
      const cursor = new Date();
      cursor.setDate(cursor.getDate() + 1);
      for (const draft of unscheduledDrafts) {
        while (occupiedDates.has(cursor.toISOString().slice(0, 10))) {
          cursor.setDate(cursor.getDate() + 1);
        }
        const targetIso = cursor.toISOString().slice(0, 10);
        occupiedDates.add(targetIso);
        await onRescheduleItem(draft, targetIso);
      }
    } finally {
      setAutoScheduling(false);
    }
  };

  const togglePlatform = (plat: SocialPlatformKey) => {
    const current = activeItem.platforms?.length ? activeItem.platforms : [activeItem.platform];
    const next = current.includes(plat)
      ? current.length > 1
        ? current.filter((p) => p !== plat)
        : current
      : [...current, plat];
    onChangeDraft({
      ...activeItem,
      platform: next[0],
      platforms: next,
    });
  };

  const copyText = async (
    key: 'caption' | 'hashtags' | 'all' | 'alt',
    text: string
  ) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (mode === 'calendar') {
    const monthTitle = cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    return (
      <div className="space-y-6">
        {/* Calendar Header Controls */}
        <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 text-[#9B7845]" />
              <div>
                <h3 className="text-sm font-bold text-[#173F35]">
                  Qazaqsha Publishing Calendar ({monthTitle})
                </h3>
                <p className="text-xs text-slate-500">
                  Drag and drop any scheduled card onto a different date to reschedule. Publishing is manual unless Instagram Graph API credentials are configured.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {unscheduledDrafts.length > 0 && (
                <button
                  type="button"
                  disabled={autoScheduling}
                  onClick={() => void handleAutoScheduleDrafts()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF9F5] border border-[#9B7845]/60 hover:bg-[#F0ECE1] text-[#173F35] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-[#9B7845]" />
                  <span>
                    {autoScheduling
                      ? 'Scheduling...'
                      : `Auto-Schedule ${unscheduledDrafts.length} Draft${unscheduledDrafts.length === 1 ? '' : 's'}`}
                  </span>
                </button>
              )}

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(['monthly', 'weekly', 'daily'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCalendarView(v)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                      calendarView === v ? 'bg-white text-[#173F35] shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const next = new Date(cursorDate);
                    if (calendarView === 'monthly') next.setMonth(next.getMonth() - 1);
                    else if (calendarView === 'weekly') next.setDate(next.getDate() - 7);
                    else next.setDate(next.getDate() - 1);
                    setCursorDate(next);
                  }}
                  aria-label="Previous period"
                  className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setCursorDate(new Date())}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = new Date(cursorDate);
                    if (calendarView === 'monthly') next.setMonth(next.getMonth() + 1);
                    else if (calendarView === 'weekly') next.setDate(next.getDate() + 7);
                    else next.setDate(next.getDate() + 1);
                    setCursorDate(next);
                  }}
                  aria-label="Next period"
                  className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">Filter:</span>
            {(['ALL', 'draft', 'review', 'approved', 'scheduled', 'published'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setCalendarStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer capitalize whitespace-nowrap ${
                  calendarStatusFilter === st
                    ? 'bg-[#173F35] text-white border-[#173F35]'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st === 'ALL' ? `All (${items.length})` : st}
              </button>
            ))}
          </div>
        </div>

        {/* Monthly Grid */}
        {calendarView === 'monthly' && (
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div key={d} className="px-3 py-2 text-center border-r last:border-r-0 border-slate-200">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
              {monthDays.map((cell) => {
                const dayItems = itemsByDate.get(cell.iso) || [];
                const isToday = cell.iso === new Date().toISOString().slice(0, 10);
                return (
                  <div
                    key={cell.iso}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnDate(cell.iso)}
                    className={`min-h-[118px] p-2 space-y-1.5 transition-colors ${
                      !cell.inMonth ? 'bg-slate-50/70 text-slate-400' : 'bg-white'
                    } ${isToday ? 'ring-1 ring-inset ring-[#9B7845]' : ''}`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums">
                      <span className={isToday ? 'text-[#173F35] font-extrabold' : ''}>
                        {cell.dayNum}
                      </span>
                      {dayItems.length > 0 && (
                        <span className="text-[10px] text-[#9B7845]">{dayItems.length}</span>
                      )}
                    </div>

                    <div className="space-y-1">
                      {dayItems.map((it) => (
                        <button
                          key={it.id}
                          type="button"
                          draggable
                          onDragStart={() => setDragItemId(it.id)}
                          onClick={() => onSelectItem(it.id)}
                          className={`w-full text-left px-2 py-1 rounded border text-[10px] font-semibold truncate cursor-grab ${
                            STATUS_BADGE_CLASSES[it.status]
                          } ${it.id === activeItem.id ? 'ring-1 ring-[#173F35]' : ''}`}
                          title={`${it.title} (${it.scheduledTime})`}
                        >
                          {it.dayNumber > 0 ? `D${it.dayNumber} · ` : ''}
                          {it.title}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Weekly View */}
        {calendarView === 'weekly' && (
          <div className="grid md:grid-cols-7 gap-3">
            {weekDays.map((wd) => {
              const dayItems = itemsByDate.get(wd.iso) || [];
              return (
                <div
                  key={wd.iso}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnDate(wd.iso)}
                  className="rounded-xl bg-white border border-slate-200 p-3 min-h-[260px] space-y-2"
                >
                  <div className="text-xs font-bold text-[#173F35] pb-2 border-b border-slate-200">
                    {wd.label}
                  </div>
                  {dayItems.length === 0 ? (
                    <div className="text-[11px] text-slate-400 pt-2">Drop post here</div>
                  ) : (
                    dayItems.map((it) => (
                      <div
                        key={it.id}
                        draggable
                        onDragStart={() => setDragItemId(it.id)}
                        onClick={() => onSelectItem(it.id)}
                        className="p-2.5 rounded-lg border border-[#E2DDD0] bg-[#F5F5F0] space-y-1 cursor-pointer hover:border-[#173F35]"
                      >
                        <div className="text-[10px] font-bold text-[#9B7845] tabular-nums">
                          {it.scheduledTime || it.bestTime} · {it.status}
                        </div>
                        <div className="text-xs font-bold text-[#0F2447] leading-snug">
                          {it.title}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Daily Queue View */}
        {calendarView === 'daily' && (
          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-[#173F35] tabular-nums">
                Schedule for {activeDayIso}
              </div>
              <span className="text-xs text-slate-500">
                {(itemsByDate.get(activeDayIso) || []).length} scheduled item(s)
              </span>
            </div>
            {(itemsByDate.get(activeDayIso) || []).length === 0 ? (
              <div className="py-6 text-xs text-slate-500">
                No content scheduled for {activeDayIso}. Select a post below to assign it to this date.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {(itemsByDate.get(activeDayIso) || []).map((it) => (
                  <div key={it.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#9B7845] font-semibold">
                        {it.scheduledTime} · {it.format} · {it.status}
                      </div>
                      <div className="text-sm font-bold text-[#0F2447]">{it.title}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectItem(it.id);
                        onNavigateSection('feed');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#173F35] text-white text-xs font-semibold cursor-pointer"
                    >
                      Open in Studio
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Selected Post Schedule & Multi-Platform Editor */}
        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h4 className="text-sm font-bold text-[#173F35]">
                Schedule &amp; Multi-Platform Settings: {activeItem.title}
              </h4>
              <p className="text-xs text-slate-500">
                Adjust exact date, Almaty time, workflow approval status, and target social platforms.
              </p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => void onSaveDraft(activeItem, `Updated schedule (${activeItem.scheduledDate})`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-[#E7D8BE]" />
              <span>{saving ? 'Saving...' : 'Save Schedule'}</span>
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-700">Scheduled Date</span>
              <input
                type="date"
                value={activeItem.scheduledDate}
                onChange={(e) =>
                  onChangeDraft({ ...activeItem, scheduledDate: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-700">Posting Time</span>
              <input
                type="time"
                value={activeItem.scheduledTime}
                onChange={(e) =>
                  onChangeDraft({ ...activeItem, scheduledTime: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-700">Workflow Status</span>
              <select
                value={activeItem.status}
                onChange={(e) =>
                  onChangeDraft({
                    ...activeItem,
                    status: e.target.value as SocialContentStatus,
                    publishedAtMs:
                      e.target.value === 'published'
                        ? activeItem.publishedAtMs || Date.now()
                        : activeItem.publishedAtMs,
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white font-semibold"
              >
                <option value="draft">Draft</option>
                <option value="review">In Review</option>
                <option value="approved">Approved</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 block">Target Channels</span>
            <div className="flex flex-wrap gap-2">
              {PLATFORM_OPTIONS.map((plat) => {
                const selected = (activeItem.platforms || [activeItem.platform]).includes(plat.id);
                return (
                  <button
                    key={plat.id}
                    type="button"
                    onClick={() => togglePlatform(plat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      selected
                        ? 'bg-[#173F35] text-white border-[#173F35]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {plat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-slate-700">Internal Team / Admin Notes</span>
            <textarea
              rows={2}
              value={activeItem.notes}
              onChange={(e) => onChangeDraft({ ...activeItem, notes: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </label>
        </div>
      </div>
    );
  }

  // Caption & Hashtag Studio Mode
  const allCopyText = `${activeItem.caption}\n\n${activeItem.hashtags}`;
  const hashtagList = activeItem.hashtags.trim().split(/\s+/).filter(Boolean);
  const hashtagCount = hashtagList.length;
  const fullFeedLine = activeItem.caption || activeItem.hook;
  const foldLimit = 125;
  const hasFoldOverflow = fullFeedLine.length > foldLimit;

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#9B7845]" />
            <div>
              <h3 className="text-sm font-bold text-[#173F35]">
                Caption, Bilingual Note &amp; Alt Text Studio
              </h3>
              <p className="text-xs text-slate-500">
                Craft engaging hooks, clean line spacing, bilingual Qazaqsha explanations, and accessible alt text.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSaveDraft(activeItem, 'Updated caption & hashtags')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#E7D8BE]" />
            <span>{saving ? 'Saving...' : 'Save Copy'}</span>
          </button>
        </div>

        <label className="space-y-1 block">
          <span className="text-xs font-semibold text-slate-700 flex items-center justify-between">
            <span>Opening Hook</span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {activeItem.hook.length} chars
            </span>
          </span>
          <input
            type="text"
            value={activeItem.hook}
            onChange={(e) => onChangeDraft({ ...activeItem, hook: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-[#173F35]"
          />
        </label>

        <label className="space-y-1 block">
          <span className="text-xs font-semibold text-slate-700 flex items-center justify-between">
            <span>Full Instagram Caption</span>
            <span
              className={`tabular-nums text-[11px] ${
                allCopyText.length > 2200 ? 'text-rose-700 font-bold' : 'text-slate-500'
              }`}
            >
              {activeItem.caption.length} chars · {allCopyText.length}/2,200 total with tags
            </span>
          </span>
          <textarea
            rows={10}
            value={activeItem.caption}
            onChange={(e) => onChangeDraft({ ...activeItem, caption: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed"
          />
        </label>

        {/* Instagram Mobile Cutoff Preview (~125 chars before "...more") */}
        <div className="rounded-lg bg-[#FAF9F5] border border-[#E2DDD0] p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-[#173F35]">Instagram Mobile Feed Cutoff Preview (125 chars)</span>
            {hasFoldOverflow && (
              <button
                type="button"
                onClick={() => setExpandCaptionFold((v) => !v)}
                className="font-semibold text-[#9B7845] hover:underline cursor-pointer"
              >
                {expandCaptionFold ? 'Collapse fold' : 'Expand full'}
              </button>
            )}
          </div>
          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
            <span className="font-bold text-[#173F35]">kz.qazaqsha </span>
            {expandCaptionFold || !hasFoldOverflow
              ? fullFeedLine
              : `${fullFeedLine.slice(0, foldLimit).trimEnd()}... `}
            {!expandCaptionFold && hasFoldOverflow && (
              <button
                type="button"
                onClick={() => setExpandCaptionFold(true)}
                className="text-slate-400 font-semibold cursor-pointer"
              >
                more
              </button>
            )}
          </p>
        </div>

        <label className="space-y-1 block">
          <span className="text-xs font-semibold text-slate-700">
            Bilingual EN / KZ Teaching Context Note
          </span>
          <textarea
            rows={2}
            value={activeItem.bilingualNote}
            onChange={(e) => onChangeDraft({ ...activeItem, bilingualNote: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </label>

        <label className="space-y-1 block">
          <span className="text-xs font-semibold text-slate-700">
            Accessibility Alt Text (Recommended for Instagram SEO &amp; screen readers)
          </span>
          <textarea
            rows={2}
            value={activeItem.altText}
            onChange={(e) => onChangeDraft({ ...activeItem, altText: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </label>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => void copyText('all', allCopyText)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F2447] text-white text-xs font-semibold cursor-pointer"
          >
            {copiedKey === 'all' ? <Check className="w-3.5 h-3.5 text-teal-300" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey === 'all' ? 'Copied All' : 'Copy Caption + Hashtags'}</span>
          </button>

          <button
            type="button"
            onClick={() => void copyText('caption', activeItem.caption)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            {copiedKey === 'caption' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>Copy Caption Only</span>
          </button>

          <button
            type="button"
            onClick={() => void copyText('alt', activeItem.altText)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            {copiedKey === 'alt' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>Copy Alt Text</span>
          </button>
        </div>
      </div>

      {/* Right Hashtags, CTAs & Caption Variations */}
      <div className="lg:col-span-5 space-y-6">
        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#173F35]">
              <Hash className="w-4 h-4 text-[#9B7845]" />
              <span>Curated Hashtag Sets</span>
              <span
                className={`text-xs font-semibold tabular-nums ml-1 ${
                  hashtagCount > 30 ? 'text-rose-700' : 'text-slate-500'
                }`}
              >
                ({hashtagCount}/30)
              </span>
            </div>
            <button
              type="button"
              onClick={() => void copyText('hashtags', activeItem.hashtags)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {copiedKey === 'hashtags' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>Copy Tags</span>
            </button>
          </div>

          <textarea
            rows={3}
            value={activeItem.hashtags}
            onChange={(e) => onChangeDraft({ ...activeItem, hashtags: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#173F35] font-medium"
          />

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-semibold">
                {replaceHashtagsMode ? 'Replace with Bundle:' : 'Append Curated Bundle:'}
              </span>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-[#173F35]">
                <input
                  type="checkbox"
                  checked={replaceHashtagsMode}
                  onChange={(e) => setReplaceHashtagsMode(e.target.checked)}
                  className="accent-[#173F35] cursor-pointer"
                />
                <span>Replace existing</span>
              </label>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(HASHTAG_PRESETS).map(([group, tags]) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => {
                    const existing = activeItem.hashtags.trim();
                    const merged = replaceHashtagsMode
                      ? tags.join(' ')
                      : Array.from(
                          new Set([...existing.split(/\s+/).filter(Boolean), ...tags])
                        ).join(' ');
                    onChangeDraft({ ...activeItem, hashtags: merged });
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#F5F5F0] hover:bg-[#ECE8DB] border border-[#E2DDD0] text-xs font-semibold text-[#173F35] cursor-pointer"
                >
                  {replaceHashtagsMode ? '' : '+ '}
                  {group.replace(/([A-Z])/g, ' $1').trim()}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
          <div className="text-sm font-bold text-[#173F35]">Call-to-Action (CTA) &amp; Variations</div>
          <input
            type="text"
            value={activeItem.cta}
            onChange={(e) => onChangeDraft({ ...activeItem, cta: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <div className="space-y-1.5">
            {CTA_TEMPLATES.map((tpl, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onChangeDraft({ ...activeItem, cta: tpl })}
                className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 hover:bg-[#F5F5F0] text-xs text-slate-700 cursor-pointer"
              >
                {tpl}
              </button>
            ))}
          </div>
        </div>

        {activeItem.captionVariations?.length > 0 && (
          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="text-sm font-bold text-[#173F35]">Saved Caption Variations</div>
            {activeItem.captionVariations.map((variant, idx) => (
              <div key={idx} className="rounded-lg bg-[#F5F5F0] border border-[#E2DDD0] p-3 space-y-2">
                <div className="text-[11px] font-bold text-[#9B7845]">Variation {idx + 1}</div>
                <p className="text-xs text-slate-700 whitespace-pre-line">{variant}</p>
                <button
                  type="button"
                  onClick={() => onChangeDraft({ ...activeItem, caption: variant })}
                  className="text-xs font-semibold text-[#173F35] hover:underline cursor-pointer"
                >
                  Load as Main Caption
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
