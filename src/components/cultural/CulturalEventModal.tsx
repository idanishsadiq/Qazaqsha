import React, { useState } from 'react';
import { CalendarPlus, Save, X } from 'lucide-react';
import type {
  CulturalEvent,
  CulturalEventCategory,
  CulturalOfficialStatus,
  CulturalPriorityClass,
  CulturalProjectionStatus,
  CulturalRecurrenceType,
} from '../../types';
import { sanitizeId } from '../../utils/culturalStudioSync';

interface Props {
  initialEvent?: CulturalEvent | null;
  targetYear: number;
  onClose: () => void;
  onSave: (event: CulturalEvent) => Promise<void>;
}

const DEFAULT_PRIORITY_FOR_CATEGORY: Record<CulturalEventCategory, CulturalPriorityClass> = {
  national_holiday: 'kazakhstan_national_priority',
  cultural_occasion: 'kazakh_cultural_literary',
  international_day: 'international_observance',
  historical_anniversary: 'historical_anniversary',
  movable_religious: 'movable_religious',
};

const DEFAULT_STATUS_FOR_CATEGORY: Record<CulturalEventCategory, CulturalOfficialStatus> = {
  national_holiday: 'official_public_holiday',
  cultural_occasion: 'official_professional_cultural_day',
  international_day: 'un_unesco_international_day',
  historical_anniversary: 'historical_anniversary_milestone',
  movable_religious: 'movable_religious_observance',
};

export function CulturalEventModal({ initialEvent, targetYear, onClose, onSave }: Props) {
  const isEditing = Boolean(initialEvent);
  const movableEntry = initialEvent?.movableDatesByYear?.[String(targetYear)];

  const [title, setTitle] = useState(initialEvent?.title || '');
  const [titleKazakh, setTitleKazakh] = useState(initialEvent?.titleKazakh || '');
  const [titleRussian, setTitleRussian] = useState(initialEvent?.titleRussian || '');
  const [category, setCategory] = useState<CulturalEventCategory>(
    initialEvent?.category || 'historical_anniversary'
  );
  const [officialStatus, setOfficialStatus] = useState<CulturalOfficialStatus>(
    initialEvent?.officialStatus || 'historical_anniversary_milestone'
  );
  const [recurrenceType, setRecurrenceType] = useState<CulturalRecurrenceType>(
    initialEvent?.recurrenceType || 'annual_fixed'
  );
  const [month, setMonth] = useState<number>(
    movableEntry?.month ?? initialEvent?.month ?? 12
  );
  const [day, setDay] = useState<number>(movableEntry?.day ?? initialEvent?.day ?? 16);
  const [eventYear, setEventYear] = useState<string>(
    initialEvent?.eventYear ? String(initialEvent.eventYear) : ''
  );
  const [summary, setSummary] = useState(initialEvent?.summary || '');
  const [statusNote, setStatusNote] = useState(
    initialEvent?.statusNote || 'Custom administrator cultural calendar entry.'
  );
  const [observanceAuthority, setObservanceAuthority] = useState(
    initialEvent?.observanceAuthority || 'Qazaqsha Editorial Curated Record'
  );
  const [keywordsText, setKeywordsText] = useState(
    (initialEvent?.kazakhKeywords || []).join(', ')
  );
  const [sourceTitle, setSourceTitle] = useState(
    initialEvent?.sources?.[0]?.title || ''
  );
  const [sourceUrl, setSourceUrl] = useState(initialEvent?.sources?.[0]?.url || '');
  const [movableStatus, setMovableStatus] = useState<CulturalProjectionStatus>(
    movableEntry?.status || 'projected'
  );
  const [whatHappened, setWhatHappened] = useState(
    initialEvent?.historicalContext?.whatHappened || ''
  );
  const [whyItMatters, setWhyItMatters] = useState(
    initialEvent?.historicalContext?.whyItMatters || ''
  );
  const [keyFiguresText, setKeyFiguresText] = useState(
    (initialEvent?.historicalContext?.keyFigures || []).join(', ')
  );
  const [meaningToday, setMeaningToday] = useState(
    initialEvent?.historicalContext?.meaningToday || ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCategoryChange = (nextCat: CulturalEventCategory) => {
    setCategory(nextCat);
    if (!isEditing) {
      setOfficialStatus(DEFAULT_STATUS_FOR_CATEGORY[nextCat]);
      if (nextCat === 'movable_religious') {
        setRecurrenceType('movable_dates');
      } else if (recurrenceType === 'movable_dates') {
        setRecurrenceType('annual_fixed');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Please enter an occasion or anniversary title.');
      return;
    }

    const parsedYear = eventYear.trim() ? Number(eventYear.trim()) : undefined;
    if (
      parsedYear !== undefined &&
      (!Number.isFinite(parsedYear) || parsedYear < 500 || parsedYear > 2200)
    ) {
      setError('Historical event year must be a valid year (e.g. 1917, 1991).');
      return;
    }

    const nowMs = Date.now();
    const slug =
      initialEvent?.slug ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 90) ||
      `custom-${nowMs}`;

    const id = initialEvent?.id || sanitizeId(`custom_${slug}_${nowMs.toString().slice(-4)}`);

    const keywords = keywordsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);

    const updatedMovableMap =
      recurrenceType === 'movable_dates'
        ? {
            ...(initialEvent?.movableDatesByYear || {}),
            [String(targetYear)]: {
              month,
              day,
              status: movableStatus,
              note:
                movableStatus === 'confirmed'
                  ? `Confirmed for ${targetYear} by Qazaqsha Admin`
                  : `Projected astronomical date for ${targetYear} — verify before publishing`,
            },
          }
        : initialEvent?.movableDatesByYear;

    const existingSources = initialEvent?.sources ? [...initialEvent.sources] : [];
    if (sourceUrl.trim()) {
      existingSources[0] = {
        title: sourceTitle.trim() || 'Official Reference',
        url: sourceUrl.trim(),
        authority: observanceAuthority.trim() || 'Verified Reference',
      };
    }

    const payload: CulturalEvent = {
      id,
      slug,
      title: title.trim(),
      titleKazakh: titleKazakh.trim() || title.trim(),
      ...(titleRussian.trim() ? { titleRussian: titleRussian.trim() } : {}),
      category,
      priorityClass:
        initialEvent?.priorityClass || DEFAULT_PRIORITY_FOR_CATEGORY[category],
      officialStatus,
      recurrenceType,
      month: Math.max(1, Math.min(12, Math.trunc(month))),
      day: Math.max(1, Math.min(31, Math.trunc(day))),
      ...(parsedYear ? { eventYear: Math.trunc(parsedYear) } : {}),
      ...(updatedMovableMap ? { movableDatesByYear: updatedMovableMap } : {}),
      summary: summary.trim() || `${title.trim()} cultural observance in Kazakhstan.`,
      ...(whatHappened.trim() || whyItMatters.trim() || meaningToday.trim()
        ? {
            historicalContext: {
              whatHappened: whatHappened.trim() || summary.trim(),
              whenItHappened: `${day}/${month}${parsedYear ? `/${parsedYear}` : ''}`,
              whyItMatters: whyItMatters.trim() || 'Significant historical and cultural milestone.',
              keyFigures: keyFiguresText
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean),
              impactOnKazakhstan:
                initialEvent?.historicalContext?.impactOnKazakhstan ||
                'Contributed to Kazakhstan’s cultural and civic memory.',
              meaningToday:
                meaningToday.trim() ||
                'Inspires reflection and authentic Kazakh language storytelling.',
            },
          }
        : {}),
      kazakhKeywords: keywords.length > 0 ? keywords : ['Мәдениет', 'Тарих'],
      observanceAuthority: observanceAuthority.trim() || 'Qazaqsha Editorial Archive',
      statusNote: statusNote.trim(),
      sources: existingSources,
      isCustom: initialEvent ? initialEvent.isCustom : true,
      enabled: initialEvent ? initialEvent.enabled : true,
      createdAtMs: initialEvent?.createdAtMs || nowMs,
      updatedAtMs: nowMs,
    };

    setSaving(true);
    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Failed to save event.';
      if (raw.startsWith('{"error":')) {
        try {
          const parsed = JSON.parse(raw) as { error?: string; path?: string };
          setError(parsed.path ? `${parsed.error || 'Firestore error'} (${parsed.path})` : parsed.error || raw);
          return;
        } catch {
          // Fall back to raw message
        }
      }
      setError(raw);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarPlus className="w-5 h-5 text-[#9B7845]" />
            <h3 className="text-base font-bold text-[#0F2447]">
              {isEditing
                ? `Edit Event: ${initialEvent?.title}`
                : 'Add Custom Celebration or Historical Anniversary'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-900">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Occasion Title (English)</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={200}
                placeholder="e.g. Centennial of Abai Theater"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">
                Title in Kazakh (Қазақша атауы)
              </label>
              <input
                type="text"
                value={titleKazakh}
                onChange={(e) => setTitleKazakh(e.target.value)}
                maxLength={200}
                placeholder="e.g. Абай театрының мерейтойы"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Category</label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as CulturalEventCategory)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="national_holiday">National / Public Holiday</option>
                <option value="cultural_occasion">Cultural / Literary Day</option>
                <option value="international_day">UN / UNESCO International Day</option>
                <option value="historical_anniversary">Historical Anniversary</option>
                <option value="movable_religious">Movable Religious Date</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Official Status</label>
              <select
                value={officialStatus}
                onChange={(e) => setOfficialStatus(e.target.value as CulturalOfficialStatus)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="official_national_holiday">Official National Holiday</option>
                <option value="official_public_holiday">Official Public Holiday</option>
                <option value="official_professional_cultural_day">Cultural / Professional Day</option>
                <option value="un_unesco_international_day">UN / UNESCO / WHO Day</option>
                <option value="historical_anniversary_milestone">Historical Anniversary</option>
                <option value="movable_religious_observance">Movable Religious Celebration</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Recurrence</label>
              <select
                value={recurrenceType}
                onChange={(e) => setRecurrenceType(e.target.value as CulturalRecurrenceType)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="annual_fixed">Annual Fixed Date</option>
                <option value="movable_dates">Movable Annual Date ({targetYear})</option>
                <option value="one_time">One-Time Date</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Month (1–12)</label>
              <input
                type="number"
                min={1}
                max={12}
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Day (1–31)</label>
              <input
                type="number"
                min={1}
                max={31}
                value={day}
                onChange={(e) => setDay(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">
                Origin Year (for dynamic anniversary)
              </label>
              <input
                type="number"
                min={500}
                max={2200}
                value={eventYear}
                onChange={(e) => setEventYear(e.target.value)}
                placeholder="e.g. 1991"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums"
              />
            </div>
          </div>

          {recurrenceType === 'movable_dates' && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 grid sm:grid-cols-2 gap-3 items-center">
              <div className="font-semibold text-amber-950">
                {targetYear} Lunar Date Verification Status
              </div>
              <select
                value={movableStatus}
                onChange={(e) => setMovableStatus(e.target.value as CulturalProjectionStatus)}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold"
              >
                <option value="projected">Projected (Awaiting Official SAMK Confirmation)</option>
                <option value="confirmed">Officially Confirmed (Verified via SAMK / Gov.kz)</option>
              </select>
            </div>
          )}

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">Editorial Summary</label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              maxLength={1400}
              placeholder="Concise background on significance in Kazakhstan..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">
                Kazakh Keywords (comma-separated)
              </label>
              <input
                type="text"
                value={keywordsText}
                onChange={(e) => setKeywordsText(e.target.value)}
                placeholder="Тәуелсіздік, Еркіндік, Мұра"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Russian Title (optional)</label>
              <input
                type="text"
                value={titleRussian}
                onChange={(e) => setTitleRussian(e.target.value)}
                placeholder="Optional Russian title"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <div className="font-bold text-[#0F2447]">
              Historical Dossier (Optional — Enriches Historical Anniversary Content)
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={whatHappened}
                onChange={(e) => setWhatHappened(e.target.value)}
                placeholder="What happened?"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2"
              />
              <input
                type="text"
                value={whyItMatters}
                onChange={(e) => setWhyItMatters(e.target.value)}
                placeholder="Why was it important?"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2"
              />
              <input
                type="text"
                value={keyFiguresText}
                onChange={(e) => setKeyFiguresText(e.target.value)}
                placeholder="Key figures (comma-separated)"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2"
              />
              <input
                type="text"
                value={meaningToday}
                onChange={(e) => setMeaningToday(e.target.value)}
                placeholder="What does it mean for Kazakhstan today?"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Authority / Status Note</label>
              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Official status note..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Reference Source URL</label>
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://egov.kz/..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          {sourceUrl && (
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Source Title</label>
              <input
                type="text"
                value={sourceTitle}
                onChange={(e) => setSourceTitle(e.target.value)}
                placeholder="Official portal / institution citation"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white font-bold cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Cultural Event'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
