import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  History,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  CulturalArtStyleId,
  CulturalCarouselRecord,
  CulturalCarouselWorkflowStatus,
  CulturalEvent,
  CulturalEventCategory,
  CulturalLanguageMode,
  CulturalStudioSettings,
  ResolvedCulturalOccurrence,
} from '../../types';
import {
  calculateAnniversaryYear,
  formatCategoryLabel,
  formatOfficialStatusLabel,
  formatOrdinal,
  getAlmatyTodayParts,
  resolveMonthOccurrences,
  resolveUpcomingOccurrences,
  toIsoDate,
} from '../../utils/culturalCalendarEngine';
import { PRIMARY_DESIGN_THEME_OPTIONS } from '../../utils/culturalVectorEngine';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function categoryToneClass(cat: CulturalEventCategory): string {
  switch (cat) {
    case 'national_holiday':
      return 'bg-[#173F35] text-white border-[#173F35]';
    case 'historical_anniversary':
      return 'bg-[#0F2447] text-white border-[#0F2447]';
    case 'cultural_occasion':
      return 'bg-[#FAF4E8] text-[#173F35] border-[#C4A063]';
    case 'movable_religious':
      return 'bg-amber-50 text-amber-950 border-amber-300';
    case 'international_day':
      return 'bg-teal-50 text-teal-900 border-teal-200';
  }
}

export function CulturalCalendarView({
  events,
  carousels,
  settings,
  onStartGenerate,
  onOpenCarousel,
  onEditEvent,
  onAddEvent,
}: {
  events: CulturalEvent[];
  carousels: CulturalCarouselRecord[];
  settings: CulturalStudioSettings;
  onStartGenerate: (occ: ResolvedCulturalOccurrence) => void;
  onOpenCarousel: (carouselId: string) => void;
  onEditEvent: (event: CulturalEvent) => void;
  onAddEvent: () => void;
}) {
  const today = useMemo(() => getAlmatyTodayParts(), []);
  const [viewYear, setViewYear] = useState(today.year);
  const [viewMonth, setViewMonth] = useState(today.month);
  const [selectedIso, setSelectedIso] = useState(today.iso);

  const monthOccurrences = useMemo(
    () => resolveMonthOccurrences(events, carousels, settings, viewYear, viewMonth),
    [events, carousels, settings, viewYear, viewMonth]
  );

  const todayOccurrences = useMemo(
    () => resolveUpcomingOccurrences(events, carousels, settings, 0),
    [events, carousels, settings]
  );

  const calendarCells = useMemo(() => {
    const firstUtc = new Date(Date.UTC(viewYear, viewMonth - 1, 1));
    const mondayOffset = (firstUtc.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < mondayOffset; i++) cells.push({ day: null, iso: null });
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d) });
    }
    while (cells.length % 7 !== 0) cells.push({ day: null, iso: null });
    return cells;
  }, [viewYear, viewMonth]);

  const selectedDayEvents = useMemo(
    () =>
      monthOccurrences.filter(
        (o) => selectedIso >= o.dateIso && selectedIso <= o.endDateIso
      ),
    [monthOccurrences, selectedIso]
  );

  const shiftMonth = (delta: number) => {
    const d = new Date(Date.UTC(viewYear, viewMonth - 1 + delta, 1));
    setViewYear(d.getUTCFullYear());
    setViewMonth(d.getUTCMonth() + 1);
  };

  return (
    <div className="space-y-6">
      {/* Today Spotlight Banner (Asia/Almaty) */}
      <div className="rounded-2xl border border-[#C4A063]/60 bg-gradient-to-br from-[#173F35] to-[#0F2447] text-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono-data uppercase tracking-wider text-[#E7D8BE]">
              Asia/Almaty Local Date · {today.iso}
            </div>
            <h3 className="text-xl font-bold mt-0.5 font-serif">
              {todayOccurrences.length > 0
                ? `Today's Observances in Kazakhstan (${todayOccurrences.length})`
                : 'No Statutory Observance Falling Today'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onAddEvent}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#9B7845] hover:bg-[#856436] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Custom Event / Anniversary</span>
          </button>
        </div>

        {todayOccurrences.length > 0 && (
          <div className="grid md:grid-cols-2 gap-3">
            {todayOccurrences.map((occ) => (
              <div
                key={occ.occurrenceKey}
                className="rounded-xl bg-white/10 border border-white/20 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] font-mono-data text-[#E7D8BE] uppercase">
                    {formatCategoryLabel(occ.event.category)}
                    {occ.anniversaryLabel ? ` · ${occ.anniversaryLabel}` : ''}
                  </div>
                  <div className="font-bold text-base">{occ.event.title}</div>
                  <div className="text-xs text-white/85">{occ.event.titleKazakh}</div>
                </div>
                {occ.existingCarouselId ? (
                  <button
                    type="button"
                    onClick={() => onOpenCarousel(occ.existingCarouselId!)}
                    className="px-3.5 py-2 rounded-lg bg-white text-[#173F35] text-xs font-bold hover:bg-[#FAF4E8] cursor-pointer"
                  >
                    Open Carousel ({occ.existingCarouselStatus})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onStartGenerate(occ)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E7D8BE] text-[#0F2447] text-xs font-bold hover:bg-white cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate Carousel</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Monthly Grid + Side Day Inspector */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-[#FAF4E8]/60">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-[#9B7845]" />
              <h4 className="text-base font-bold text-[#0F2447] tabular-nums">
                {MONTH_NAMES[viewMonth - 1]} {viewYear}
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewYear(today.year);
                  setViewMonth(today.month);
                  setSelectedIso(today.iso);
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#173F35] cursor-pointer"
              >
                Today ({today.iso})
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 text-center">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="py-2">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.iso) {
                return <div key={`empty-${idx}`} className="min-h-[88px] bg-slate-50/40" />;
              }
              const dayEvents = monthOccurrences.filter(
                (o) => cell.iso! >= o.dateIso && cell.iso! <= o.endDateIso
              );
              const isTodayCell = cell.iso === today.iso;
              const isSelected = cell.iso === selectedIso;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedIso(cell.iso!)}
                  className={`min-h-[92px] p-1.5 text-left align-top transition-colors cursor-pointer flex flex-col gap-1 ${
                    isSelected
                      ? 'bg-[#FAF4E8] ring-2 ring-inset ring-[#9B7845]'
                      : isTodayCell
                      ? 'bg-emerald-50/50'
                      : 'bg-white hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold tabular-nums px-1.5 py-0.5 rounded ${
                        isTodayCell
                          ? 'bg-[#173F35] text-white'
                          : 'text-[#0F2447]'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {dayEvents.some((e) => e.existingCarouselId) && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    )}
                  </div>
                  <div className="space-y-1 w-full">
                    {dayEvents.slice(0, 2).map((o) => (
                      <div
                        key={o.occurrenceKey}
                        className={`text-[10px] leading-tight font-semibold px-1.5 py-0.5 rounded border truncate ${categoryToneClass(
                          o.event.category
                        )}`}
                      >
                        {o.event.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="text-[10px] font-bold text-[#9B7845] pl-1">
                        +{dayEvents.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Details Panel */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <div className="text-[11px] font-mono-data text-slate-500">SELECTED DATE</div>
            <h4 className="text-base font-bold text-[#0F2447] tabular-nums">{selectedIso}</h4>
          </div>

          {selectedDayEvents.length === 0 ? (
            <div className="py-8 text-center space-y-2 text-xs text-slate-500">
              <p>No scheduled cultural celebrations on this date.</p>
              <p className="text-[11px]">
                All {monthOccurrences.length} observance{monthOccurrences.length === 1 ? '' : 's'} in{' '}
                {MONTH_NAMES[viewMonth - 1]} appear on the grid.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedDayEvents.map((occ) => (
                <div
                  key={occ.occurrenceKey}
                  className="rounded-xl border border-[#E2DDD0] bg-[#FAF4E8]/50 p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#9B7845]">
                        {formatOfficialStatusLabel(occ.event.officialStatus)}
                      </div>
                      <h5 className="font-bold text-sm text-[#0F2447]">{occ.event.title}</h5>
                      <div className="text-[#173F35] font-semibold">{occ.event.titleKazakh}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditEvent(occ.event)}
                      title="Edit event metadata"
                      className="p-1.5 rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {occ.anniversaryLabel && (
                    <div className="font-mono-data font-bold text-[11px] text-[#0F2447]">
                      {occ.anniversaryLabel}
                    </div>
                  )}

                  {occ.projectionStatus !== 'confirmed' && (
                    <div className="rounded bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] text-amber-950">
                      Date status: <strong>{occ.projectionStatus.toUpperCase()}</strong>
                    </div>
                  )}

                  <p className="text-slate-600 leading-relaxed">{occ.event.summary}</p>

                  <div className="pt-1 flex flex-wrap gap-2">
                    {occ.existingCarouselId ? (
                      <button
                        type="button"
                        onClick={() => onOpenCarousel(occ.existingCarouselId!)}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-[#0F2447] text-white font-bold cursor-pointer"
                      >
                        Open Carousel ({occ.existingCarouselStatus})
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onStartGenerate(occ)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white font-bold cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Research &amp; Generate</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function UpcomingCelebrationsView({
  events,
  carousels,
  settings,
  onStartGenerate,
  onOpenCarousel,
}: {
  events: CulturalEvent[];
  carousels: CulturalCarouselRecord[];
  settings: CulturalStudioSettings;
  onStartGenerate: (occ: ResolvedCulturalOccurrence) => void;
  onOpenCarousel: (carouselId: string) => void;
}) {
  const [windowDays, setWindowDays] = useState<7 | 14 | 30 | 60 | 90>(30);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | CulturalEventCategory>('ALL');

  const upcoming = useMemo(() => {
    const raw = resolveUpcomingOccurrences(events, carousels, settings, windowDays);
    if (categoryFilter === 'ALL') return raw;
    return raw.filter((o) => o.event.category === categoryFilter);
  }, [events, carousels, settings, windowDays, categoryFilter]);

  const stageLabel = (stage: ResolvedCulturalOccurrence['automationStage']) => {
    switch (stage) {
      case 'today':
        return { text: 'LIVE TODAY', cls: 'bg-[#173F35] text-white' };
      case 'finalize_1d':
        return { text: `≤${settings.finalizeLeadDays}D FINALIZE`, cls: 'bg-rose-700 text-white' };
      case 'approval_3d':
        return { text: `≤${settings.approvalLeadDays}D APPROVAL DUE`, cls: 'bg-amber-600 text-white' };
      case 'draft_7d':
        return { text: `≤${settings.draftLeadDays}D DRAFT WINDOW`, cls: 'bg-[#0F2447] text-white' };
      case 'research_14d':
        return { text: `≤${settings.researchLeadDays}D RESEARCH WINDOW`, cls: 'bg-[#9B7845] text-white' };
      default:
        return { text: 'UPCOMING', cls: 'bg-slate-200 text-slate-700' };
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {([7, 14, 30, 60, 90] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWindowDays(w)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold tabular-nums cursor-pointer ${
                windowDays === w
                  ? 'bg-[#173F35] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Next {w} Days
            </button>
          ))}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | CulturalEventCategory)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
        >
          <option value="ALL">All Categories ({upcoming.length})</option>
          <option value="national_holiday">Kazakhstan National &amp; Public Holidays</option>
          <option value="cultural_occasion">Cultural &amp; Literary Days</option>
          <option value="international_day">International Days (UN / UNESCO)</option>
          <option value="historical_anniversary">Historical Anniversaries</option>
          <option value="movable_religious">Movable Religious Celebrations</option>
        </select>
      </div>

      {upcoming.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
          No enabled cultural celebrations fall inside the next {windowDays} days for this filter. Try expanding to 60 or 90 days.
        </div>
      ) : (
        <div className="space-y-3">
          {upcoming.map((occ) => {
            const st = stageLabel(occ.automationStage);
            return (
              <div
                key={occ.occurrenceKey}
                className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4 hover:border-[#C4A063]"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className={`px-2 py-0.5 rounded font-mono-data font-bold ${st.cls}`}>
                      {st.text}
                    </span>
                    <span className="font-mono-data font-bold text-[#0F2447] tabular-nums">
                      {occ.dateIso}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {occ.daysUntil === 0 ? '(Today)' : `(in ${occ.daysUntil} day${occ.daysUntil === 1 ? '' : 's'})`}
                    </span>
                    {occ.projectionStatus !== 'confirmed' && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold uppercase text-[10px]">
                        {occ.projectionStatus} DATE
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-baseline gap-2">
                    <h4 className="text-base font-bold text-[#0F2447]">{occ.event.title}</h4>
                    <span className="text-xs font-semibold text-[#173F35]">
                      {occ.event.titleKazakh}
                    </span>
                  </div>

                  {occ.anniversaryLabel && (
                    <div className="text-xs font-mono-data font-bold text-[#9B7845]">
                      {occ.anniversaryLabel}
                    </div>
                  )}

                  <p className="text-xs text-slate-600 max-w-3xl">{occ.event.summary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {occ.existingCarouselId ? (
                    <button
                      type="button"
                      onClick={() => onOpenCarousel(occ.existingCarouselId!)}
                      className="px-4 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-bold cursor-pointer"
                    >
                      Review Carousel ({occ.existingCarouselStatus})
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onStartGenerate(occ)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white text-xs font-bold cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Research &amp; Generate</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function HistoricalAnniversariesView({
  events,
  onAddCustom,
  onEditEvent,
  onToggleEnable,
  onDeleteCustom,
  onGenerateForEvent,
}: {
  events: CulturalEvent[];
  onAddCustom: () => void;
  onEditEvent: (ev: CulturalEvent) => void;
  onToggleEnable: (ev: CulturalEvent) => Promise<void>;
  onDeleteCustom: (eventId: string) => Promise<void>;
  onGenerateForEvent: (ev: CulturalEvent, year: number) => void;
}) {
  const today = useMemo(() => getAlmatyTodayParts(), []);
  const [targetYear, setTargetYear] = useState(today.year);
  const [selectedId, setSelectedId] = useState<string>(
    events.find((e) => e.slug === 'independence-day-kazakhstan')?.id || events[0]?.id || ''
  );

  const anniversaryEvents = useMemo(
    () =>
      events
        .filter((e) => typeof e.eventYear === 'number' || e.category === 'historical_anniversary')
        .sort((a, b) => a.month - b.month || a.day - b.day),
    [events]
  );

  const selected =
    events.find((e) => e.id === selectedId) || anniversaryEvents[0] || events[0];
  const dynamicYears = selected
    ? calculateAnniversaryYear(selected.eventYear, targetYear)
    : null;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <History className="w-5 h-5 text-[#9B7845]" />
          <div>
            <h3 className="text-sm font-bold text-[#0F2447]">
              Dynamic Historical Anniversary Calculator &amp; Catalog
            </h3>
            <p className="text-xs text-slate-500">
              Anniversary numbers are dynamically computed from historical origin year against your target calendar year.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-semibold text-slate-600">Preview Year:</label>
          <select
            value={targetYear}
            onChange={(e) => setTargetYear(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold tabular-nums"
          >
            {[2025, 2026, 2027, 2028, 2029, 2030].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onAddCustom}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Anniversary / Event</span>
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Catalog List */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 max-h-[620px] overflow-y-auto">
          {events.map((ev) => {
            const years = calculateAnniversaryYear(ev.eventYear, targetYear);
            const active = selected?.id === ev.id;
            return (
              <div
                key={ev.id}
                onClick={() => setSelectedId(ev.id)}
                className={`p-3.5 cursor-pointer transition-colors space-y-1 ${
                  active ? 'bg-[#FAF4E8]' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono-data font-bold text-[#9B7845] tabular-nums">
                    {String(ev.day).padStart(2, '0')}.{String(ev.month).padStart(2, '0')}
                    {ev.eventYear ? ` · ${ev.eventYear}` : ''}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {years !== null && years > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[#0F2447] text-white text-[10px] font-mono-data font-bold">
                        {formatOrdinal(years)}
                      </span>
                    )}
                    {!ev.enabled && (
                      <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-bold">
                        Disabled
                      </span>
                    )}
                  </div>
                </div>
                <div className="font-bold text-xs text-[#0F2447]">{ev.title}</div>
                <div className="text-[11px] text-[#173F35]">{ev.titleKazakh}</div>
              </div>
            );
          })}
        </div>

        {/* 6-Part Historical Dossier Inspector */}
        {selected && (
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="text-[11px] font-mono-data font-bold text-[#9B7845] uppercase">
                  {formatOfficialStatusLabel(selected.officialStatus)}
                </div>
                <h4 className="text-lg font-bold text-[#0F2447] mt-0.5">{selected.title}</h4>
                <div className="text-sm font-semibold text-[#173F35]">{selected.titleKazakh}</div>
                {dynamicYears !== null && dynamicYears > 0 && (
                  <div className="mt-1 inline-block rounded-md bg-[#FAF4E8] border border-[#C4A063] px-2.5 py-1 text-xs font-mono-data font-bold text-[#0F2447]">
                    {targetYear}: {formatOrdinal(dynamicYears)} Anniversary ({selected.eventYear}–{targetYear})
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onEditEvent(selected)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onToggleEnable(selected)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  {selected.enabled ? 'Disable' : 'Enable'}
                </button>
                {selected.isCustom && (
                  <button
                    type="button"
                    onClick={() => void onDeleteCustom(selected.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 font-semibold hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onGenerateForEvent(selected, targetYear)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white font-bold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Generate {targetYear} Carousel</span>
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">{selected.summary}</p>

            {selected.historicalContext ? (
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <div className="font-bold text-[#0F2447]">1. What Happened?</div>
                  <p className="text-slate-600">{selected.historicalContext.whatHappened}</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <div className="font-bold text-[#0F2447]">2. When Did It Happen?</div>
                  <p className="text-slate-600">{selected.historicalContext.whenItHappened}</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <div className="font-bold text-[#0F2447]">3. Why Was It Important?</div>
                  <p className="text-slate-600">{selected.historicalContext.whyItMatters}</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <div className="font-bold text-[#0F2447]">4. Key Historical Figures</div>
                  <p className="text-slate-600">
                    {selected.historicalContext.keyFigures.join(', ') || 'National community figures'}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <div className="font-bold text-[#0F2447]">5. Influence on Kazakhstan</div>
                  <p className="text-slate-600">{selected.historicalContext.impactOnKazakhstan}</p>
                </div>
                <div className="rounded-lg bg-[#FAF4E8] border border-[#C4A063]/60 p-3.5 space-y-1">
                  <div className="font-bold text-[#173F35]">6. Meaning for Kazakhstan Today</div>
                  <p className="text-slate-700">{selected.historicalContext.meaningToday}</p>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600">
                Click <strong>Generate {targetYear} Carousel</strong> to run live research and synthesize the full 6-part historical &amp; cultural dossier automatically.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function GeneratedLibraryView({
  carousels,
  onOpenCarousel,
  onUpdateStatus,
  onDeleteCarousel,
}: {
  carousels: CulturalCarouselRecord[];
  onOpenCarousel: (carouselId: string) => void;
  onUpdateStatus: (carousel: CulturalCarouselRecord, nextStatus: CulturalCarouselWorkflowStatus) => Promise<void>;
  onDeleteCarousel: (carouselId: string) => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | CulturalCarouselWorkflowStatus>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return carousels.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.eventTitle.toLowerCase().includes(q) ||
        c.eventDateIso.includes(q) ||
        c.caption.toLowerCase().includes(q)
      );
    });
  }, [carousels, statusFilter, search]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 text-xs">
          {(
            [
              ['ALL', 'All Saved'],
              ['draft', 'Draft'],
              ['awaiting_approval', 'Awaiting Approval'],
              ['approved', 'Approved'],
              ['published', 'Published'],
              ['archived', 'Archived'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                statusFilter === val
                  ? 'bg-[#0F2447] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search carousels..."
            className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
          No carousels in this view yet. Generate your first 4:5 cultural carousel from Upcoming Celebrations or the AI Carousel Generator.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3 hover:border-[#C4A063]"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono-data font-bold text-[#9B7845] tabular-nums">
                    {c.eventDateIso} · v{c.versionNumber}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                      c.status === 'published'
                        ? 'bg-emerald-600 text-white'
                        : c.status === 'approved'
                        ? 'bg-[#173F35] text-white'
                        : c.status === 'awaiting_approval'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {c.status.replace('_', ' ')}
                  </span>
                </div>

                <h4 className="font-bold text-sm text-[#0F2447]">{c.eventTitle}</h4>
                <div className="text-xs text-slate-500 tabular-nums">
                  {c.slides.length} slides · Lang: {c.languageMode.toUpperCase()}
                  {c.anniversaryNumber ? ` · ${formatOrdinal(c.anniversaryNumber)} Anniv.` : ''}
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">{c.caption}</p>
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onOpenCarousel(c.id)}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white font-bold cursor-pointer"
                >
                  Inspect &amp; Export
                </button>
                {c.status !== 'archived' && (
                  <button
                    type="button"
                    onClick={() => void onUpdateStatus(c, 'archived')}
                    title="Archive carousel"
                    className="p-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void onDeleteCarousel(c.id)}
                  title="Delete carousel permanently"
                  className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SourcesVerificationView({
  events,
  activeCarousel,
  onReverifyEvent,
  onAddManualSource,
  verifyingId,
}: {
  events: CulturalEvent[];
  activeCarousel: CulturalCarouselRecord | null;
  onReverifyEvent: (event: CulturalEvent) => Promise<void>;
  onAddManualSource?: (
    event: CulturalEvent,
    src: { title: string; url: string; authority: string }
  ) => Promise<void>;
  verifyingId: string | null;
}) {
  const [selectedEventId, setSelectedEventId] = useState<string>(
    activeCarousel?.eventId || events[0]?.id || ''
  );
  const [manualTitle, setManualTitle] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [manualAuthority, setManualAuthority] = useState('Official Authority');
  const [addingManual, setAddingManual] = useState(false);

  const selectedEvent = events.find((e) => e.id === selectedEventId) || events[0];
  const dossier =
    activeCarousel && activeCarousel.eventId === selectedEvent?.id
      ? activeCarousel.researchDossier
      : null;

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent || !onAddManualSource) return;
    const cleanUrl = manualUrl.trim();
    const cleanTitle = manualTitle.trim();
    if (!cleanUrl || !cleanTitle) return;
    setAddingManual(true);
    try {
      await onAddManualSource(selectedEvent, {
        title: cleanTitle,
        url: cleanUrl,
        authority: manualAuthority.trim() || 'Official Source',
      });
      setManualTitle('');
      setManualUrl('');
    } finally {
      setAddingManual(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-5">
      <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
        {events.map((ev) => (
          <button
            key={ev.id}
            type="button"
            onClick={() => setSelectedEventId(ev.id)}
            className={`w-full text-left p-3.5 space-y-1 cursor-pointer ${
              selectedEvent?.id === ev.id ? 'bg-[#FAF4E8]' : 'hover:bg-slate-50'
            }`}
          >
            <div className="text-[10px] font-mono-data text-[#9B7845] uppercase">
              {formatCategoryLabel(ev.category)}
            </div>
            <div className="text-xs font-bold text-[#0F2447]">{ev.title}</div>
            {ev.uncertainFields && ev.uncertainFields.length > 0 && (
              <div className="text-[10px] font-semibold text-amber-800">
                Verification note flagged
              </div>
            )}
          </button>
        ))}
      </div>

      {selectedEvent && (
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173F35]">
                <ShieldCheck className="w-4 h-4" />
                <span>{formatOfficialStatusLabel(selectedEvent.officialStatus)}</span>
              </div>
              <h4 className="text-lg font-bold text-[#0F2447]">{selectedEvent.title}</h4>
              <p className="text-xs text-slate-600">{selectedEvent.statusNote}</p>
            </div>
            <button
              type="button"
              disabled={verifyingId === selectedEvent.id}
              onClick={() => void onReverifyEvent(selectedEvent)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${verifyingId === selectedEvent.id ? 'animate-spin' : ''}`}
              />
              <span>
                {verifyingId === selectedEvent.id
                  ? 'Verifying with Web Search...'
                  : 'Verify Live with Google Search'}
              </span>
            </button>
          </div>

          {(selectedEvent.uncertainFields?.length || dossier?.uncertaintyFlags?.length) ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-1.5 text-xs text-amber-950">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <span>Editorial Factuality &amp; Uncertainty Flags</span>
              </div>
              <ul className="list-disc pl-5 space-y-1">
                {(dossier?.uncertaintyFlags || selectedEvent.uncertainFields || []).map((flag, i) => (
                  <li key={i}>{flag}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="space-y-2.5">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Authoritative References &amp; Grounded Citations
            </h5>
            {(dossier?.sources?.length ? dossier.sources : selectedEvent.sources).length === 0 ? (
              <div className="text-xs text-slate-500">
                No external links stored yet. Click Verify Live with Google Search or add an official reference URL below.
              </div>
            ) : (
              <div className="space-y-2">
                {(dossier?.sources?.length ? dossier.sources : selectedEvent.sources).map(
                  (src, idx) => (
                    <a
                      key={`${src.url}-${idx}`}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 hover:border-[#9B7845] hover:bg-[#FAF4E8]/40 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#0F2447] truncate">{src.title}</div>
                        <div className="text-[11px] text-[#9B7845] font-semibold">
                          {src.authority}
                        </div>
                        <div className="text-[10px] font-mono-data text-slate-500 truncate">
                          {src.url}
                        </div>
                      </div>
                      <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
                    </a>
                  )
                )}
              </div>
            )}
          </div>

          {onAddManualSource && (
            <form
              onSubmit={handleManualSubmit}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 text-xs"
            >
              <div className="font-bold text-[#0F2447]">Add Authoritative Source URL Manually</div>
              <div className="grid sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="Document title (e.g. Akorda Decree)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5"
                />
                <input
                  type="url"
                  required
                  value={manualUrl}
                  onChange={(e) => setManualUrl(e.target.value)}
                  placeholder="https://www.akorda.kz/..."
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5"
                />
                <input
                  type="text"
                  value={manualAuthority}
                  onChange={(e) => setManualAuthority(e.target.value)}
                  placeholder="Authority (gov.kz / un.org)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5"
                />
              </div>
              <button
                type="submit"
                disabled={addingManual}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white font-bold cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{addingManual ? 'Attaching...' : 'Attach Reference'}</span>
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

export function CulturalSettingsView({
  settings,
  onSave,
}: {
  settings: CulturalStudioSettings;
  onSave: (next: CulturalStudioSettings) => Promise<void>;
}) {
  const [draft, setDraft] = useState<CulturalStudioSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSave(draft);
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-6 space-y-6 text-xs max-w-4xl"
    >
      <div className="border-b border-slate-100 pb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#9B7845]" />
          <div>
            <h3 className="text-base font-bold text-[#0F2447]">
              Cultural Automation Lead Times &amp; Editorial Defaults
            </h3>
            <p className="text-slate-500">
              Timezone locked to <strong>Asia/Almaty</strong>. Auto-detection prepares drafts cleanly while blocking auto-publish without admin approval.
            </p>
          </div>
        </div>
        {savedNotice && (
          <span className="text-emerald-700 font-bold">Settings Saved</span>
        )}
      </div>

      <div className="grid sm:grid-cols-4 gap-3">
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Research Lead (Days)</label>
          <input
            type="number"
            min={1}
            max={90}
            value={draft.researchLeadDays}
            onChange={(e) => setDraft({ ...draft, researchLeadDays: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Draft Lead (Days)</label>
          <input
            type="number"
            min={1}
            max={60}
            value={draft.draftLeadDays}
            onChange={(e) => setDraft({ ...draft, draftLeadDays: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Approval Reminder (Days)</label>
          <input
            type="number"
            min={1}
            max={30}
            value={draft.approvalLeadDays}
            onChange={(e) => setDraft({ ...draft, approvalLeadDays: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Final Review (Days)</label>
          <input
            type="number"
            min={0}
            max={14}
            value={draft.finalizeLeadDays}
            onChange={(e) => setDraft({ ...draft, finalizeLeadDays: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Default Language Mode</label>
          <select
            value={draft.defaultLanguageMode}
            onChange={(e) =>
              setDraft({ ...draft, defaultLanguageMode: e.target.value as CulturalLanguageMode })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          >
            <option value="en_kk">Bilingual (English + Қазақша)</option>
            <option value="en">English (with Kazakh heritage phrases)</option>
            <option value="kk">Kazakh Primary (Қазақша)</option>
            <option value="ru">Russian + Kazakh Heritage</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Default Visual Design Theme</label>
          <select
            value={draft.defaultArtStyle}
            onChange={(e) =>
              setDraft({ ...draft, defaultArtStyle: e.target.value as CulturalArtStyleId })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          >
            {PRIMARY_DESIGN_THEME_OPTIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Default Slide Selection</label>
          <select
            value={draft.defaultSlideCountMode}
            onChange={(e) =>
              setDraft({
                ...draft,
                defaultSlideCountMode: e.target.value as 'auto' | 'fixed',
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          >
            <option value="auto">Auto-adapt by Occasion (6–9 slides)</option>
            <option value="fixed">Fixed ({draft.defaultSlideCount} slides)</option>
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
        {(
          [
            ['autoDetectEnabled', 'Enable automatic upcoming celebration lead-time detection'],
            ['preventDuplicatesPerEventYear', 'Prevent duplicate carousels for the same event & year'],
            ['requireAuthoritativeSources', 'Require verified sources before Approval Centre sign-off'],
            ['strictKazakhCyrillic', 'Enforce strict Kazakh Cyrillic letters (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І)'],
          ] as const
        ).map(([key, label]) => (
          <label
            key={key}
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 cursor-pointer hover:bg-slate-50"
          >
            <input
              type="checkbox"
              checked={Boolean(draft[key])}
              onChange={(e) => setDraft({ ...draft, [key]: e.target.checked })}
              className="rounded border-slate-300 text-[#173F35]"
            />
            <span className="font-medium text-slate-700">{label}</span>
          </label>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white font-bold cursor-pointer disabled:opacity-50"
        >
          {saving ? 'Saving Settings...' : 'Save Studio Settings'}
        </button>
      </div>
    </form>
  );
}
