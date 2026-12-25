import type { CulturalCarouselSlide, CulturalEventCategory } from '../types';
import { generateLocalVectorSlideArtwork } from './culturalVectorEngine';

export function generateControlledFallbackSlideArt(
  slide: Pick<CulturalCarouselSlide, 'artPrompt' | 'slideRole' | 'artStyle' | 'vectorConfig' | 'headline' | 'englishBody'>,
  category: CulturalEventCategory,
  slideIndex: number
): string {
  const { imageDataUrl } = generateLocalVectorSlideArtwork({
    eventId: 'cultural_slide',
    eventTitle: slide.headline || slide.slideRole || 'Kazakhstan Cultural Heritage',
    category,
    targetYear: 2026,
    slideIndex,
    totalSlides: 10,
    slideRole: slide.slideRole || 'Cultural Insight',
    headline: slide.headline || 'Kazakhstan Heritage',
    englishBody: slide.englishBody || slide.artPrompt || '',
    artStyle: slide.artStyle || 'heritage_editorial',
    artPrompt: slide.artPrompt,
    vectorConfig: slide.vectorConfig,
  });
  return imageDataUrl;
}
