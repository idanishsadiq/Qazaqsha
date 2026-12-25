import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_CULTURAL_STUDIO_SETTINGS } from '../data/kazakhstanCulturalCalendar';
import type {
  CulturalCarouselRecord,
  CulturalCarouselSlide,
  CulturalEvent,
  CulturalSlideArtDoc,
  CulturalStudioSettings,
} from '../types';

export function sanitizeId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120);
  return cleaned || `${fallbackPrefix}_${Date.now()}`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively strips `undefined` properties and array entries WITHOUT
 * corrupting Firebase FieldValue (serverTimestamp) or Timestamp objects.
 */
function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function compressDataUrlForFirestore(
  dataUrl: string,
  maxBytes = 420_000
): Promise<string> {
  if (!dataUrl) return '';
  if (dataUrl.startsWith('data:image/svg+xml') && dataUrl.length <= maxBytes) {
    return dataUrl;
  }
  if (dataUrl.length <= maxBytes) return dataUrl;

  if (typeof document === 'undefined') {
    return dataUrl.slice(0, maxBytes);
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const targetW = 720;
      const targetH = 900;
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl.slice(0, maxBytes));
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      let quality = 0.84;
      let out = canvas.toDataURL('image/webp', quality);
      while (out.length > maxBytes && quality > 0.45) {
        quality -= 0.1;
        out = canvas.toDataURL('image/webp', quality);
      }
      if (out.length > maxBytes) {
        out = canvas.toDataURL('image/jpeg', 0.65);
      }
      resolve(out.length <= maxBytes ? out : out.slice(0, maxBytes));
    };
    img.onerror = () => resolve(dataUrl.slice(0, maxBytes));
    img.src = dataUrl;
  });
}

export async function loadCulturalEventsFromFirestore(): Promise<CulturalEvent[]> {
  const path = 'culturalEvents';
  try {
    const snap = await getDocs(collection(db, path));
    const items: CulturalEvent[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as CulturalEvent;
      if (data && data.id) {
        items.push(data);
      }
    });
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCulturalEventToFirestore(event: CulturalEvent): Promise<void> {
  const id = sanitizeId(event.id, 'evt');
  const path = `culturalEvents/${id}`;
  const ref = doc(db, 'culturalEvents', id);
  try {
    const existing = await getDoc(ref);
    const existingData = existing.exists() ? existing.data() : null;
    const nowMs = Date.now();
    const {
      createdAt: _discardCreatedAt,
      updatedAt: _discardUpdatedAt,
      eventYear,
      durationDays,
      leadTimeOverrideDays,
      titleRussian,
      ...restEvent
    } = event as CulturalEvent & { createdAt?: unknown; updatedAt?: unknown };

    const cleaned = stripUndefinedDeep({
      ...restEvent,
      id,
      slug: (event.slug || sanitizeId(event.title, 'evt')).slice(0, 140),
      summary: (event.summary || '').slice(0, 1500),
      title: (event.title || 'Cultural Event').slice(0, 220),
      titleKazakh: (event.titleKazakh || '').slice(0, 220),
      ...(typeof titleRussian === 'string' && titleRussian.trim()
        ? { titleRussian: titleRussian.trim().slice(0, 220) }
        : {}),
      ...(typeof eventYear === 'number' && Number.isFinite(eventYear)
        ? { eventYear: Math.max(1, Math.min(3000, Math.trunc(eventYear))) }
        : {}),
      ...(typeof durationDays === 'number' && Number.isFinite(durationDays)
        ? { durationDays: Math.max(1, Math.min(30, Math.trunc(durationDays))) }
        : {}),
      ...(typeof leadTimeOverrideDays === 'number' && Number.isFinite(leadTimeOverrideDays)
        ? { leadTimeOverrideDays: Math.trunc(leadTimeOverrideDays) }
        : {}),
      observanceAuthority: (event.observanceAuthority || '').slice(0, 200),
      statusNote: (event.statusNote || '').slice(0, 500),
      kazakhKeywords: (event.kazakhKeywords || []).slice(0, 20),
      sources: (event.sources || []).slice(0, 20),
      updatedAtMs: nowMs,
      createdAtMs: Number(existingData?.createdAtMs) || event.createdAtMs || nowMs,
    });

    await setDoc(
      ref,
      {
        ...cleaned,
        createdAt: existingData?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: false }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCulturalEventFromFirestore(eventId: string): Promise<void> {
  const id = sanitizeId(eventId);
  const path = `culturalEvents/${id}`;
  try {
    await deleteDoc(doc(db, 'culturalEvents', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadCulturalSettingsFromFirestore(): Promise<CulturalStudioSettings> {
  const path = 'settings/culturalStudio';
  try {
    const ref = doc(db, 'settings', 'culturalStudio');
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return DEFAULT_CULTURAL_STUDIO_SETTINGS;
    }
    const data = snap.data() as Partial<CulturalStudioSettings>;
    return {
      ...DEFAULT_CULTURAL_STUDIO_SETTINGS,
      ...data,
      timezone: 'Asia/Almaty',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveCulturalSettingsToFirestore(
  settings: CulturalStudioSettings
): Promise<void> {
  const path = 'settings/culturalStudio';
  try {
    const ref = doc(db, 'settings', 'culturalStudio');
    await setDoc(ref, {
      autoDetectEnabled: Boolean(settings.autoDetectEnabled),
      timezone: 'Asia/Almaty',
      researchLeadDays: Math.max(1, Math.min(90, Math.trunc(settings.researchLeadDays || 14))),
      draftLeadDays: Math.max(1, Math.min(60, Math.trunc(settings.draftLeadDays || 7))),
      approvalLeadDays: Math.max(1, Math.min(30, Math.trunc(settings.approvalLeadDays || 3))),
      finalizeLeadDays: Math.max(0, Math.min(14, Math.trunc(settings.finalizeLeadDays ?? 1))),
      defaultSlideCountMode: settings.defaultSlideCountMode === 'fixed' ? 'fixed' : 'auto',
      defaultSlideCount: Math.max(5, Math.min(10, Math.trunc(settings.defaultSlideCount || 7))),
      defaultLanguageMode: settings.defaultLanguageMode || 'en_kk',
      defaultArtStyle: settings.defaultArtStyle || 'heritage_editorial',
      preventDuplicatesPerEventYear: Boolean(settings.preventDuplicatesPerEventYear),
      requireAuthoritativeSources: Boolean(settings.requireAuthoritativeSources),
      strictKazakhCyrillic: Boolean(settings.strictKazakhCyrillic),
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

function sanitizeCulturalBackdropRef(raw?: string): string | undefined {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return undefined;
  // Never store giant raw data URIs directly in the main carousel doc; only compact refs like photo://, asset://, or bundled paths
  if (trimmed.startsWith('data:') && trimmed.length > 600) {
    return undefined;
  }
  return trimmed.slice(0, 600);
}

function stripHeavySlideImagesForDoc(slides: CulturalCarouselSlide[]): CulturalCarouselSlide[] {
  return slides.map((s) => {
    const safeBgRef = sanitizeCulturalBackdropRef(s.backgroundImageUrl);
    return {
      id: s.id,
      order: s.order,
      slideRole: s.slideRole,
      headline: s.headline,
      englishBody: s.englishBody,
      kazakhText: s.kazakhText,
      pronunciationGuide: s.pronunciationGuide,
      russianText: s.russianText || '',
      kazakhKeywordNote: s.kazakhKeywordNote || '',
      artPrompt: s.artPrompt,
      artStyle: s.artStyle,
      layoutMode: s.layoutMode,
      scrimOpacity: s.scrimOpacity,
      ...(s.backdropMode ? { backdropMode: s.backdropMode } : {}),
      ...(safeBgRef ? { backgroundImageUrl: safeBgRef } : {}),
      ...(typeof s.cardOpacity === 'number'
        ? { cardOpacity: Math.max(0, Math.min(1, s.cardOpacity)) }
        : {}),
      ...(typeof s.overlayOpacity === 'number'
        ? { overlayOpacity: Math.max(0, Math.min(0.95, s.overlayOpacity)) }
        : {}),
      ...(s.cardTextMode ? { cardTextMode: s.cardTextMode } : {}),
      ...(typeof s.fontScale === 'number'
        ? { fontScale: Math.max(0.75, Math.min(1.3, s.fontScale)) }
        : {}),
      ...(typeof s.accentColor === 'string' && s.accentColor.trim()
        ? { accentColor: s.accentColor.trim().slice(0, 40) }
        : {}),
      artStatus: s.artStatus,
      artModelUsed: s.artModelUsed || '',
      artErrorMessage: s.artErrorMessage || '',
      ...(s.vectorConfig ? { vectorConfig: s.vectorConfig } : {}),
    };
  });
}

export async function saveCulturalCarouselToFirestore(
  carousel: CulturalCarouselRecord
): Promise<CulturalCarouselRecord> {
  const carouselId = sanitizeId(carousel.id, 'car');
  const path = `culturalCarousels/${carouselId}`;
  const nowMs = Date.now();
  const ref = doc(db, 'culturalCarousels', carouselId);

  try {
    const existingSnap = await getDoc(ref);
    const existingData = existingSnap.exists() ? existingSnap.data() : null;

    const {
      createdAt: _discardCreatedAt,
      updatedAt: _discardUpdatedAt,
      anniversaryNumber,
      approvedByEmail,
      approvedAtMs,
      publishedAtMs,
      ...restCarousel
    } = carousel as CulturalCarouselRecord & { createdAt?: unknown; updatedAt?: unknown };

    const sanitizedSlidesMeta = stripHeavySlideImagesForDoc(carousel.slides).slice(0, 12);
    const cleaned = stripUndefinedDeep({
      ...restCarousel,
      id: carouselId,
      ...(typeof anniversaryNumber === 'number' && Number.isFinite(anniversaryNumber)
        ? { anniversaryNumber }
        : {}),
      ...(typeof approvedByEmail === 'string' && approvedByEmail.trim()
        ? { approvedByEmail: approvedByEmail.trim() }
        : {}),
      ...(typeof approvedAtMs === 'number' && Number.isFinite(approvedAtMs)
        ? { approvedAtMs }
        : {}),
      ...(typeof publishedAtMs === 'number' && Number.isFinite(publishedAtMs)
        ? { publishedAtMs }
        : {}),
      caption: (carousel.caption || '').slice(0, 4500),
      hashtags: (carousel.hashtags || '').slice(0, 1500),
      cta: (carousel.cta || '').slice(0, 400),
      altText: (carousel.altText || '').slice(0, 1000),
      notes: (carousel.notes || '').slice(0, 1500),
      slides: sanitizedSlidesMeta,
      updatedAtMs: nowMs,
      createdAtMs: Number(existingData?.createdAtMs) || carousel.createdAtMs || nowMs,
    });

    await setDoc(
      ref,
      {
        ...cleaned,
        createdAt: existingData?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: false }
    );

    // Save per-slide artwork separately in subcollection so total doc size never hits 1 MiB
    for (const slide of carousel.slides) {
      if (!slide.imageDataUrl) continue;
      const safeSlideId = sanitizeId(slide.id, 'slide');
      const artPath = `culturalCarousels/${carouselId}/slideArt/${safeSlideId}`;
      const compressedUrl = await compressDataUrlForFirestore(slide.imageDataUrl, 420_000);
      const artDoc: Omit<CulturalSlideArtDoc, 'updatedAtMs'> & {
        updatedAtMs: number;
        updatedAt: ReturnType<typeof serverTimestamp>;
      } = {
        id: safeSlideId,
        carouselId,
        slideId: safeSlideId,
        imageDataUrl: compressedUrl,
        artStatus: slide.artStatus,
        artModelUsed: (slide.artModelUsed || '').slice(0, 80),
        artErrorMessage: (slide.artErrorMessage || '').slice(0, 300),
        artPrompt: (slide.artPrompt || '').slice(0, 700),
        artStyle: slide.artStyle,
        updatedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'culturalCarousels', carouselId, 'slideArt', safeSlideId), artDoc);
      } catch (artErr) {
        handleFirestoreError(artErr, OperationType.WRITE, artPath);
      }
    }

    return {
      ...carousel,
      id: carouselId,
      updatedAtMs: nowMs,
    };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('{"error":')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadCulturalCarouselsWithArtFromFirestore(): Promise<CulturalCarouselRecord[]> {
  const path = 'culturalCarousels';
  try {
    const snap = await getDocs(collection(db, path));
    const records: CulturalCarouselRecord[] = [];
    for (const docSnap of snap.docs) {
      const rec = docSnap.data() as CulturalCarouselRecord;
      if (!rec || !rec.id) continue;
      const artPath = `culturalCarousels/${rec.id}/slideArt`;
      let artSnap;
      try {
        artSnap = await getDocs(collection(db, 'culturalCarousels', rec.id, 'slideArt'));
      } catch (artErr) {
        handleFirestoreError(artErr, OperationType.LIST, artPath);
      }
      const artBySlide = new Map<string, CulturalSlideArtDoc>();
      artSnap.forEach((aDoc) => {
        const a = aDoc.data() as CulturalSlideArtDoc;
        if (a?.slideId) artBySlide.set(a.slideId, a);
      });
      const hydratedSlides = (rec.slides || []).map((s) => {
        const art = artBySlide.get(sanitizeId(s.id, 'slide')) || artBySlide.get(s.id);
        return art
          ? {
              ...s,
              imageDataUrl: art.imageDataUrl,
              artStatus: art.artStatus,
              artModelUsed: art.artModelUsed,
              artErrorMessage: art.artErrorMessage,
            }
          : s;
      });
      records.push({
        ...rec,
        slides: hydratedSlides,
      });
    }
    records.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return records;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('{"error":')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deleteCulturalCarouselFromFirestore(carouselId: string): Promise<void> {
  const id = sanitizeId(carouselId);
  const path = `culturalCarousels/${id}`;
  try {
    const artSnap = await getDocs(collection(db, 'culturalCarousels', id, 'slideArt'));
    await Promise.all(artSnap.docs.map((d) => deleteDoc(d.ref)));
    await deleteDoc(doc(db, 'culturalCarousels', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
