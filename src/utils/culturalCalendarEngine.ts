import type {
  CulturalAutomationStage,
  CulturalCarouselRecord,
  CulturalEvent,
  CulturalEventCategory,
  CulturalPriorityClass,
  CulturalProjectionStatus,
  CulturalStudioSettings,
  ResolvedCulturalOccurrence,
} from '../types';

const ALMATY_TIMEZONE = 'Asia/Almaty';

const PRIORITY_WEIGHT: Record<CulturalPriorityClass, number> = {
  kazakhstan_national_priority: 1,
  historical_anniversary: 2,
  kazakh_cultural_literary: 3,
  movable_religious: 4,
  international_observance: 5,
};

export function getAlmatyTodayParts(referenceDate: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  iso: string;
} {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: ALMATY_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const iso = formatter.format(referenceDate); // YYYY-MM-DD
  const [y, m, d] = iso.split('-').map(Number);
  return {
    year: y,
    month: m,
    day: d,
    iso,
  };
}

export function getAlmatyTimeLabel(referenceDate: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: ALMATY_TIMEZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(referenceDate);
}

export function toIsoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function isoToUtcMs(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

export function addDaysToIso(iso: string, deltaDays: number): string {
  const utc = isoToUtcMs(iso) + deltaDays * 86_400_000;
  const dt = new Date(utc);
  return toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function diffDaysBetweenIso(fromIso: string, toIso: string): number {
  return Math.round((isoToUtcMs(toIso) - isoToUtcMs(fromIso)) / 86_400_000);
}

export function calculateAnniversaryYear(
  eventYear: number | undefined | null,
  targetYear: number
): number | null {
  if (typeof eventYear !== 'number' || !Number.isFinite(eventYear) || eventYear <= 0) {
    return null;
  }
  const diff = targetYear - eventYear;
  return diff >= 0 ? diff : null;
}

export function formatOrdinal(n: number): string {
  const abs = Math.abs(Math.trunc(n));
  const mod100 = abs % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${abs}th`;
  switch (abs % 10) {
    case 1:
      return `${abs}st`;
    case 2:
      return `${abs}nd`;
    case 3:
      return `${abs}rd`;
    default:
      return `${abs}th`;
  }
}

export function buildCarouselEventYearKey(eventSlug: string, targetYear: number): string {
  return `${eventSlug.trim().toLowerCase()}:${targetYear}`;
}

export function resolveNthWeekdayInMonth(
  year: number,
  month: number,
  nth: number,
  weekday: number
): number {
  if (nth > 0) {
    const firstDayWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const offset = (weekday - firstDayWeekday + 7) % 7;
    return 1 + offset + (nth - 1) * 7;
  }
  const lastDate = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const lastWeekday = new Date(Date.UTC(year, month - 1, lastDate)).getUTCDay();
  const backOffset = (lastWeekday - weekday + 7) % 7;
  return lastDate - backOffset - (Math.abs(nth) - 1) * 7;
}

export function resolveEventDateInYear(
  event: CulturalEvent,
  year: number
): {
  dateIso: string;
  endDateIso: string;
  projectionStatus: CulturalProjectionStatus;
  dateNote?: string;
} | null {
  if (event.recurrenceType === 'one_time') {
    if (event.eventYear && event.eventYear !== year) return null;
    const startIso = toIsoDate(year, event.month, event.day);
    const dur = Math.max(1, event.durationDays || 1);
    return {
      dateIso: startIso,
      endDateIso: addDaysToIso(startIso, dur - 1),
      projectionStatus: 'confirmed',
    };
  }

  if (event.recurrenceType === 'movable_dates') {
    const entry = event.movableDatesByYear?.[String(year)];
    if (!entry) {
      return null;
    }
    const startIso = toIsoDate(year, entry.month, entry.day);
    const endIso =
      entry.endMonth && entry.endDay ? toIsoDate(year, entry.endMonth, entry.endDay) : startIso;
    return {
      dateIso: startIso,
      endDateIso: endIso,
      projectionStatus: entry.status,
      dateNote: entry.note,
    };
  }

  if (event.recurrenceType === 'annual_nth_weekday' && event.nthWeekday) {
    const day = resolveNthWeekdayInMonth(
      year,
      event.month,
      event.nthWeekday.nth,
      event.nthWeekday.weekday
    );
    const startIso = toIsoDate(year, event.month, day);
    const dur = Math.max(1, event.durationDays || 1);
    return {
      dateIso: startIso,
      endDateIso: addDaysToIso(startIso, dur - 1),
      projectionStatus: 'confirmed',
    };
  }

  const startIso = toIsoDate(year, event.month, event.day);
  const dur = Math.max(1, event.durationDays || 1);
  return {
    dateIso: startIso,
    endDateIso: addDaysToIso(startIso, dur - 1),
    projectionStatus: event.uncertainFields?.length ? 'requires_verification' : 'confirmed',
  };
}

export function determineAutomationStage(
  daysUntil: number,
  isOngoing: boolean,
  settings: CulturalStudioSettings
): CulturalAutomationStage | null {
  if (daysUntil === 0 || isOngoing) return 'today';
  if (daysUntil < 0) return null;
  if (daysUntil <= settings.finalizeLeadDays) return 'finalize_1d';
  if (daysUntil <= settings.approvalLeadDays) return 'approval_3d';
  if (daysUntil <= settings.draftLeadDays) return 'draft_7d';
  if (daysUntil <= settings.researchLeadDays) return 'research_14d';
  return 'upcoming_window';
}

export function resolveUpcomingOccurrences(
  events: CulturalEvent[],
  carousels: CulturalCarouselRecord[],
  settings: CulturalStudioSettings,
  windowDays = 90,
  referenceDate: Date = new Date(),
  includeDisabled = false
): ResolvedCulturalOccurrence[] {
  const today = getAlmatyTodayParts(referenceDate);
  const candidateYears = [today.year, today.year + 1];

  // Index existing non-archived carousels by eventYearKey so we avoid duplicates
  const carouselByKey = new Map<string, CulturalCarouselRecord>();
  for (const c of carousels) {
    if (c.status === 'archived') continue;
    const prev = carouselByKey.get(c.eventYearKey);
    if (!prev || c.updatedAtMs > prev.updatedAtMs) {
      carouselByKey.set(c.eventYearKey, c);
    }
  }

  const seenKeys = new Set<string>();
  const resolved: ResolvedCulturalOccurrence[] = [];

  for (const ev of events) {
    if (!includeDisabled && !ev.enabled) continue;
    for (const yr of candidateYears) {
      const span = resolveEventDateInYear(ev, yr);
      if (!span) continue;

      const occurrenceKey = buildCarouselEventYearKey(ev.slug, yr);
      if (seenKeys.has(occurrenceKey)) continue;

      const daysUntil = diffDaysBetweenIso(today.iso, span.dateIso);
      const isOngoing = today.iso >= span.dateIso && today.iso <= span.endDateIso;
      if (!isOngoing && (daysUntil < 0 || daysUntil > windowDays)) {
        continue;
      }

      seenKeys.add(occurrenceKey);

      const annivNum = calculateAnniversaryYear(ev.eventYear, yr);
      const annivLabel =
        annivNum && annivNum > 0
          ? `${formatOrdinal(annivNum)} Anniversary (${ev.eventYear}–${yr})`
          : null;

      const existing = carouselByKey.get(occurrenceKey);
      resolved.push({
        occurrenceKey,
        eventId: ev.id,
        slug: ev.slug,
        event: ev,
        targetYear: yr,
        dateIso: span.dateIso,
        endDateIso: span.endDateIso,
        daysUntil: isOngoing ? 0 : daysUntil,
        isToday: daysUntil === 0 || isOngoing,
        isOngoing,
        anniversaryNumber: annivNum,
        anniversaryLabel: annivLabel,
        projectionStatus: span.projectionStatus,
        dateNote: span.dateNote,
        automationStage: determineAutomationStage(
          isOngoing ? 0 : daysUntil,
          isOngoing,
          settings
        ),
        existingCarouselId: existing?.id,
        existingCarouselStatus: existing?.status,
      });
    }
  }

  resolved.sort((a, b) => {
    if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil;
    const pa = PRIORITY_WEIGHT[a.event.priorityClass] ?? 99;
    const pb = PRIORITY_WEIGHT[b.event.priorityClass] ?? 99;
    if (pa !== pb) return pa - pb;
    return a.event.title.localeCompare(b.event.title);
  });

  return resolved;
}

export function resolveMonthOccurrences(
  events: CulturalEvent[],
  carousels: CulturalCarouselRecord[],
  settings: CulturalStudioSettings,
  year: number,
  month: number, // 1-12
  referenceDate: Date = new Date()
): ResolvedCulturalOccurrence[] {
  const today = getAlmatyTodayParts(referenceDate);
  const monthStart = toIsoDate(year, month, 1);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthEnd = toIsoDate(year, month, lastDay);

  const carouselByKey = new Map<string, CulturalCarouselRecord>();
  for (const c of carousels) {
    if (c.status === 'archived') continue;
    const prev = carouselByKey.get(c.eventYearKey);
    if (!prev || c.updatedAtMs > prev.updatedAtMs) {
      carouselByKey.set(c.eventYearKey, c);
    }
  }

  const seenKeys = new Set<string>();
  const results: ResolvedCulturalOccurrence[] = [];

  for (const ev of events) {
    if (!ev.enabled) continue;
    const span = resolveEventDateInYear(ev, year);
    if (!span) continue;
    if (span.endDateIso < monthStart || span.dateIso > monthEnd) continue;

    const key = buildCarouselEventYearKey(ev.slug, year);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const daysUntil = diffDaysBetweenIso(today.iso, span.dateIso);
    const isOngoing = today.iso >= span.dateIso && today.iso <= span.endDateIso;
    const annivNum = calculateAnniversaryYear(ev.eventYear, year);
    const annivLabel =
      annivNum && annivNum > 0
        ? `${formatOrdinal(annivNum)} Anniversary (${ev.eventYear}–${year})`
        : null;
    const existing = carouselByKey.get(key);

    results.push({
      occurrenceKey: key,
      eventId: ev.id,
      slug: ev.slug,
      event: ev,
      targetYear: year,
      dateIso: span.dateIso,
      endDateIso: span.endDateIso,
      daysUntil,
      isToday: daysUntil === 0 || isOngoing,
      isOngoing,
      anniversaryNumber: annivNum,
      anniversaryLabel: annivLabel,
      projectionStatus: span.projectionStatus,
      dateNote: span.dateNote,
      automationStage: determineAutomationStage(isOngoing ? 0 : daysUntil, isOngoing, settings),
      existingCarouselId: existing?.id,
      existingCarouselStatus: existing?.status,
    });
  }

  results.sort((a, b) => {
    if (a.dateIso !== b.dateIso) return a.dateIso.localeCompare(b.dateIso);
    return (PRIORITY_WEIGHT[a.event.priorityClass] ?? 99) - (PRIORITY_WEIGHT[b.event.priorityClass] ?? 99);
  });

  return results;
}

export function mergeEventsWithSeed(
  seedEvents: CulturalEvent[],
  firestoreEvents: CulturalEvent[]
): CulturalEvent[] {
  const map = new Map<string, CulturalEvent>();
  for (const ev of seedEvents) {
    map.set(ev.id, ev);
  }
  for (const remote of firestoreEvents) {
    map.set(remote.id, remote);
  }
  return Array.from(map.values());
}

export function formatCategoryLabel(category: CulturalEventCategory): string {
  switch (category) {
    case 'national_holiday':
      return 'National & Public Holiday';
    case 'cultural_occasion':
      return 'Cultural & Literary Day';
    case 'international_day':
      return 'International Observance';
    case 'historical_anniversary':
      return 'Historical Anniversary';
    case 'movable_religious':
      return 'Movable Religious Holiday';
  }
}

export function formatOfficialStatusLabel(status: CulturalEvent['officialStatus']): string {
  switch (status) {
    case 'official_national_holiday':
      return 'Official National Holiday (Kazakhstan)';
    case 'official_public_holiday':
      return 'Official Public Holiday (Day Off)';
    case 'official_professional_cultural_day':
      return 'Official Cultural / Professional Day';
    case 'un_unesco_international_day':
      return 'UN / UNESCO / WHO International Day';
    case 'historical_anniversary_milestone':
      return 'Historical Anniversary Milestone';
    case 'movable_religious_observance':
      return 'Movable Religious Celebration';
  }
}
