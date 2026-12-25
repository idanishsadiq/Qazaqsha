import { auth } from '../firebase';
import type {
  ReelAudioBedPreset,
  ReelCommentaryTone,
  ReelSubtitleStyle,
  ReelTtsMode,
  ReelTtsVoice,
  SocialStudioItem,
  StudioReelScene,
} from '../types';

export interface CommentaryTonePreset {
  id: ReelCommentaryTone;
  label: string;
  description: string;
  wpm: number;
  recommendedVoice: ReelTtsVoice;
  deliveryCue: string;
}

export const COMMENTARY_TONE_PRESETS: CommentaryTonePreset[] = [
  {
    id: 'warm_host',
    label: 'Warm Host',
    description: 'Inviting, friendly, clear native-teacher pace',
    wpm: 140,
    recommendedVoice: 'Kore',
    deliveryCue: 'Smile softly on the opener; leave a gentle breath before the Kazakh phrase.',
  },
  {
    id: 'punchy_hook',
    label: 'Punchy Hook',
    description: 'Fast scroll-stopping energy built for high retention',
    wpm: 162,
    recommendedVoice: 'Puck',
    deliveryCue: 'Strong first 3 words, tight pauses, crisp upward inflection on the takeaway.',
  },
  {
    id: 'storyteller',
    label: 'Cultural Story',
    description: 'Calm, poetic pacing ideal for proverbs & heritage',
    wpm: 122,
    recommendedVoice: 'Charon',
    deliveryCue: 'Lower warm register; pause 0.8s after the Kazakh line so meaning lands.',
  },
  {
    id: 'pronunciation_coach',
    label: 'Sound Coach',
    description: 'Slow articulation focusing on Kazakh letters (Қ, Ғ, Ң, Ә, Ө, Ү)',
    wpm: 118,
    recommendedVoice: 'Fenrir',
    deliveryCue: 'Articulate clearly, repeat the target Kazakh word twice — normal then slow.',
  },
  {
    id: 'street_friend',
    label: 'Local Friend',
    description: 'Natural Almaty/Astana everyday conversational rhythm',
    wpm: 150,
    recommendedVoice: 'Zephyr',
    deliveryCue: 'Casual, encouraging tone like texting a close friend before meeting for tea.',
  },
  {
    id: 'quiz_host',
    label: 'Quiz Energy',
    description: 'Playful challenge beats that spark comments & rewatches',
    wpm: 155,
    recommendedVoice: 'Puck',
    deliveryCue: 'Tease the answer with a crisp pause before the reveal; invite comments.',
  },
];

export const REEL_TTS_VOICES: Array<{ id: ReelTtsVoice; label: string; style: string }> = [
  { id: 'Kore', label: 'Kore', style: 'Warm editorial' },
  { id: 'Puck', label: 'Puck', style: 'Upbeat host' },
  { id: 'Charon', label: 'Charon', style: 'Deep storyteller' },
  { id: 'Fenrir', label: 'Fenrir', style: 'Crisp coach' },
  { id: 'Zephyr', label: 'Zephyr', style: 'Calm & airy' },
];

export const REEL_SUBTITLE_STYLES: Array<{
  id: ReelSubtitleStyle;
  label: string;
  description: string;
}> = [
  {
    id: 'karaoke',
    label: 'Karaoke Highlight',
    description: 'Live active-word gold pill synced to scene pacing',
  },
  {
    id: 'word_pop',
    label: 'Kinetic Word Pop',
    description: 'Punchy 3-word viral bursts with bold gold focus',
  },
  {
    id: 'typewriter',
    label: 'Typewriter Reveal',
    description: 'Smooth editorial typing reveal with gold cursor',
  },
  {
    id: 'cinema_bar',
    label: 'Cinema Bar',
    description: 'Signature frosted card with emphasis words in gold',
  },
  {
    id: 'floating',
    label: 'Floating Editorial',
    description: 'Minimal borderless captions with crisp shadow contrast',
  },
  {
    id: 'hidden',
    label: 'Clean / Hidden',
    description: 'No baked captions — ideal for Instagram native text',
  },
];

export const REEL_TTS_MODES: Array<{
  id: ReelTtsMode;
  label: string;
  description: string;
}> = [
  {
    id: 'script',
    label: 'Full Script',
    description: 'Speaks the full voiceover commentary line',
  },
  {
    id: 'kazakh_only',
    label: 'Kazakh Only',
    description: 'Pure authentic pronunciation of the Kazakh phrase',
  },
  {
    id: 'drill_repeat',
    label: 'Drill ×2 Repeat',
    description: 'English cue → Kazakh normal → Kazakh slow repeat',
  },
];

export const REEL_AUDIO_BED_PRESETS: Array<{
  id: ReelAudioBedPreset;
  label: string;
  description: string;
}> = [
  { id: 'none', label: 'Pure Voice', description: 'Clean studio voice only' },
  { id: 'steppe_pad', label: 'Steppe Pad', description: 'Warm harmonic drone, auto-ducked' },
  { id: 'soft_pulse', label: 'Soft Pulse', description: 'Gentle lo-fi rhythm under speech' },
  { id: 'vinyl_warmth', label: 'Studio Air', description: 'Subtle analog warmth bed' },
];

export const KAZAKH_SPECIAL_LETTERS = ['Ә', 'Ғ', 'Қ', 'Ң', 'Ө', 'Ұ', 'Ү', 'Һ', 'І'];

export function stripStageDirectionsForCaption(raw: string): string {
  return String(raw || '')
    .replace(/\[(?:PAUSE|BEAT|SLOW|FAST|SMILE|EMPHASIS|BREATH|WHISPER|WARM)[^\]]*\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripStageDirectionsForTts(raw: string): string {
  return String(raw || '')
    .replace(/\[(?:PAUSE|BEAT)[^\]]*\]/gi, '... ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface CommentaryPacingReport {
  words: number;
  pauses: number;
  estimatedSec: number;
  targetSec: number;
  suggestedSec: number;
  status: 'perfect' | 'tight' | 'spacious';
  label: string;
}

export function analyzeCommentaryPacing(
  text: string,
  durationSec: number,
  tone: ReelCommentaryTone = 'warm_host'
): CommentaryPacingReport {
  const preset = COMMENTARY_TONE_PRESETS.find((t) => t.id === tone) || COMMENTARY_TONE_PRESETS[0];
  const clean = stripStageDirectionsForCaption(text);
  const words = clean ? clean.split(/\s+/).filter(Boolean).length : 0;
  const pauses = (String(text || '').match(/\[(?:PAUSE|BEAT)[^\]]*\]|—|\.{3}/gi) || []).length;
  const rawReadSec = words > 0 ? (words / preset.wpm) * 60 + pauses * 0.55 : 0;
  const estimatedSec = Math.round(rawReadSec * 10) / 10;
  const targetSec = Math.max(2, durationSec || 4);
  const suggestedSec = Math.max(2, Math.min(25, Math.ceil(estimatedSec + 0.6)));

  if (words === 0) {
    return {
      words: 0,
      pauses: 0,
      estimatedSec: 0,
      targetSec,
      suggestedSec: targetSec,
      status: 'spacious',
      label: 'Add commentary text',
    };
  }
  if (estimatedSec > targetSec + 0.5) {
    return {
      words,
      pauses,
      estimatedSec,
      targetSec,
      suggestedSec,
      status: 'tight',
      label: `Too tight (~${estimatedSec}s for ${targetSec}s cut)`,
    };
  }
  if (estimatedSec < targetSec * 0.45 && targetSec >= 5) {
    return {
      words,
      pauses,
      estimatedSec,
      targetSec,
      suggestedSec,
      status: 'spacious',
      label: `Lots of breathing room (~${estimatedSec}s in ${targetSec}s)`,
    };
  }
  return {
    words,
    pauses,
    estimatedSec,
    targetSec,
    suggestedSec,
    status: 'perfect',
    label: `Pacing fits (${estimatedSec}s / ${targetSec}s)`,
  };
}

/**
 * Instant, zero-quota smart commentary rewriter tailored to tone + scene role.
 */
export function rewriteSceneCommentaryInstant(
  scene: StudioReelScene,
  sceneIdx: number,
  totalScenes: number,
  tone: ReelCommentaryTone
): Partial<StudioReelScene> {
  const preset = COMMENTARY_TONE_PRESETS.find((t) => t.id === tone) || COMMENTARY_TONE_PRESETS[0];
  const kz = (scene.onScreenKazakh || 'Сәлем!').trim();
  const en = (scene.subtitleEn || '').trim().replace(/[.!]+$/, '');
  const isFirst = sceneIdx === 0;
  const isLast = sceneIdx === totalScenes - 1;
  const firstKzToken = kz.split(/[·/\s]+/).find((w) => w.length >= 2) || kz;

  let voiceoverText = scene.voiceoverText;
  let deliveryNote = preset.deliveryCue;

  if (tone === 'punchy_hook') {
    if (isFirst) {
      voiceoverText = `Wait — don’t skip this! [PAUSE 0.4s] "${kz}" — ${en || 'hear how locals actually say it'}.`;
      deliveryNote = 'Punch straight into frame one. No greeting fluff — grab attention fast.';
    } else if (isLast) {
      voiceoverText = `Save this now so you nail "${kz}" next time! [PAUSE 0.4s] Drop it in the comments.`;
      deliveryNote = 'Point slightly downward on "save"; finish on a confident smile.';
    } else {
      voiceoverText = `Here’s the real swap: say "${kz}" [BEAT] — that means ${en || 'the natural local way'}.`;
      deliveryNote = 'Crisp tempo, clean emphasis right on the Kazakh phrase.';
    }
  } else if (tone === 'storyteller') {
    if (isFirst) {
      voiceoverText = `In Kazakhstan, a single phrase says so much. [PAUSE 0.7s] Listen to this: "${kz}".`;
      deliveryNote = 'Speak softly with unhurried warmth — let silence pull viewers in.';
    } else if (isLast) {
      voiceoverText = `Carry this with you: "${kz}" — ${en || 'a piece of Kazakh warmth'}. [PAUSE 0.6s] Share it with someone special.`;
      deliveryNote = 'Hold steady eye contact through the final pause.';
    } else {
      voiceoverText = `"${kz}." [PAUSE 0.8s] It means ${en || 'something deeply warm in Kazakh culture'}.`;
      deliveryNote = 'Give the Kazakh phrase room to breathe before explaining in English.';
    }
  } else if (tone === 'pronunciation_coach') {
    if (isFirst) {
      voiceoverText = `Say this Kazakh phrase with me [PAUSE 0.5s] — slowly first: [SLOW] "${kz}".`;
      deliveryNote = 'Frame your face clearly so learners can read lip and throat cues.';
    } else if (isLast) {
      voiceoverText = `One last time, full speed: "${kz}." [PAUSE 0.5s] Save this Reel to drill it tomorrow!`;
      deliveryNote = 'Clear crisp repeat, then encouraging nod.';
    } else {
      voiceoverText = `Listen closely: "${kz}." [PAUSE 0.6s] [SLOW] Notice how clean "${firstKzToken}" sounds — meaning ${en || 'try it aloud'}.`;
      deliveryNote = 'Emphasize Kazakh-specific letters (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І).';
    }
  } else if (tone === 'street_friend') {
    if (isFirst) {
      voiceoverText = `Okay, if you’re ever in Almaty or Astana, you’ll hear "${kz}" nonstop!`;
      deliveryNote = 'Relaxed conversational energy, like sharing a secret tip with a friend.';
    } else if (isLast) {
      voiceoverText = `Easy, right? Next time just drop "${kz}" [SMILE] and watch people light up. Save this for later!`;
      deliveryNote = 'Warm laugh or grin on the final line.';
    } else {
      voiceoverText = `Just casually say "${kz}" — basically ${en || 'super natural everyday Kazakh'}.`;
      deliveryNote = 'Keep rhythm light and breezy — skip textbook stiffness.';
    }
  } else if (tone === 'quiz_host') {
    if (isFirst) {
      voiceoverText = `Quick Kazakh check! [PAUSE 0.5s] Do you know what "${kz}" means?`;
      deliveryNote = 'Raise eyebrows on the question; invite instant guesses.';
    } else if (isLast) {
      voiceoverText = `Did you get "${kz}" right? [BEAT] Comment your score and save this for round two!`;
      deliveryNote = 'Playful upbeat close to trigger replays and comments.';
    } else {
      voiceoverText = `Pause and guess... [PAUSE 0.8s] It’s "${kz}" — ${en || 'bonus points if you caught it'}!`;
      deliveryNote = 'Create genuine micro-suspense before revealing the English line.';
    }
  } else {
    // warm_host
    if (isFirst) {
      voiceoverText = `Today on Qazaqsha, let’s learn "${kz}" — ${en || 'a warm phrase you can use right away'}.`;
      deliveryNote = 'Gentle warm smile, welcoming voice, clean studio pace.';
    } else if (isLast) {
      voiceoverText = `You’ve got this! Repeat "${kz}" once out loud, and save this Reel for daily practice.`;
      deliveryNote = 'Calm, supportive wrap-up with a friendly pause at the end.';
    } else {
      voiceoverText = `Try saying "${kz}." [PAUSE 0.5s] It means ${en || 'a super useful everyday expression'}.`;
      deliveryNote = 'Even clear cadence — prioritize clarity over speed.';
    }
  }

  return {
    voiceoverText,
    deliveryTone: tone,
    deliveryNote,
    emphasisWords: firstKzToken,
    ttsVoice: preset.recommendedVoice,
  };
}

export interface ReelAltHook {
  angle: string;
  line: string;
}

export function generateInstantAltHooks(scenes: StudioReelScene[]): ReelAltHook[] {
  const first = scenes[0];
  const kz = (first?.onScreenKazakh || 'Сәлем!').trim();
  const en = (first?.subtitleEn || 'what locals actually say').trim().replace(/[.!]+$/, '');
  return [
    {
      angle: 'Curiosity',
      line: `Stop scrolling — 90% of learners miss what "${kz}" really means! [PAUSE 0.5s]`,
    },
    {
      angle: 'Mistake Fix',
      line: `Don’t say the textbook version — say "${kz}" instead. [BEAT] Here’s why.`,
    },
    {
      angle: 'Cultural Story',
      line: `In Kazakhstan, saying "${kz}" opens doors faster than anything else. [PAUSE 0.6s] (${en})`,
    },
  ];
}

export interface ReelRetentionReport {
  totalScore: number;
  hookScore: number;
  pacingScore: number;
  kazakhScore: number;
  ctaScore: number;
  issues: string[];
}

const RUSSIAN_STANDIN_RULES: Array<[RegExp, string]> = [
  [/рахмет/i, 'Use "Рақмет" (with Қ, not Х)'],
  [/\bсалем\b/i, 'Use "Сәлем" (with Ә, not А)'],
  [/казакша/i, 'Use "Қазақша" (with Қ)'],
  [/калай/i, 'Use "Қалай" (with Қ)'],
  [/\bкайда\b/i, 'Use "Қайда" (with Қ)'],
  [/\bсуйем/i, 'Use "Сүйемін" (with Ү and І)'],
  [/\bкоп\b/i, 'Use "Көп" (with Ө, not О)'],
  [/\bжана\b/i, 'Use "Жаңа" (with Ң, not Н)'],
  [/\bкун\b/i, 'Use "Күн" (with Ү, not У)'],
];

export function scoreReelCommentary(
  scenes: StudioReelScene[],
  hook: string,
  cta: string
): ReelRetentionReport {
  const issues: string[] = [];
  const firstVo = stripStageDirectionsForCaption(scenes[0]?.voiceoverText || hook || '');
  const firstWords = firstVo.split(/\s+/).filter(Boolean);
  let hookScore = 70;
  if (/^(hi|hello|hey|welcome back|today we are going)/i.test(firstVo)) {
    hookScore -= 28;
    issues.push('Scene 1 starts with a slow greeting — open directly with the Kazakh phrase or tension.');
  } else if (firstWords.length >= 4 && firstWords.length <= 16) {
    hookScore += 20;
  }
  if (/[?!—]/.test(firstVo)) hookScore += 10;
  if (!firstVo) {
    hookScore = 25;
    issues.push('Scene 1 has no spoken hook commentary.');
  }
  hookScore = Math.max(0, Math.min(100, hookScore));

  // Pacing score across all scenes
  let fitCount = 0;
  let tightCount = 0;
  scenes.forEach((sc, idx) => {
    const r = analyzeCommentaryPacing(sc.voiceoverText || '', sc.durationSec || 4, sc.deliveryTone || 'warm_host');
    if (r.status === 'perfect') fitCount += 1;
    if (r.status === 'tight') {
      tightCount += 1;
      issues.push(`Scene ${idx + 1} reads too fast (~${r.estimatedSec}s inside ${r.targetSec}s).`);
    }
  });
  const pacingScore = scenes.length
    ? Math.max(20, Math.min(100, Math.round((fitCount / scenes.length) * 100 + (tightCount === 0 ? 15 : 0))))
    : 50;

  // Kazakh orthography & brand casing score
  const joinedAll = scenes.map((s) => `${s.voiceoverText} ${s.onScreenKazakh}`).join(' ');
  let kazakhScore = 95;
  for (const [rx, tip] of RUSSIAN_STANDIN_RULES) {
    if (rx.test(joinedAll)) {
      kazakhScore -= 18;
      issues.push(tip);
    }
  }
  if (/\b(qazaksh|qazaqsa|kazakhsha)\b/i.test(joinedAll)) {
    kazakhScore -= 12;
    issues.push('Standardize brand spelling to "Qazaqsha".');
  }
  if (!/[ӘҒҚҢӨҰҮҺІәғқңөұүһі]/.test(joinedAll)) {
    kazakhScore -= 20;
    issues.push('Include authentic Kazakh Cyrillic letters (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І).');
  }
  kazakhScore = Math.max(15, Math.min(100, kazakhScore));

  // CTA score on final scene
  const lastVo = stripStageDirectionsForCaption(`${scenes[scenes.length - 1]?.voiceoverText || ''} ${cta || ''}`);
  let ctaScore = 45;
  if (/\b(save|comment|share|follow|send|repeat|try|practice|bookmark|drop)\b/i.test(lastVo)) {
    ctaScore = 96;
  } else {
    issues.push('Add a clear save, repeat, or comment prompt to the final scene.');
  }

  const totalScore = Math.round(hookScore * 0.32 + pacingScore * 0.28 + kazakhScore * 0.24 + ctaScore * 0.16);
  return { totalScore, hookScore, pacingScore, kazakhScore, ctaScore, issues: issues.slice(0, 4) };
}

export function buildReelSrt(scenes: StudioReelScene[]): string {
  const fmtTime = (totalSec: number) => {
    const ms = Math.max(0, Math.round(totalSec * 1000));
    const h = Math.floor(ms / 3_600_000);
    const m = Math.floor((ms % 3_600_000) / 60_000);
    const s = Math.floor((ms % 60_000) / 1000);
    const rem = ms % 1000;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(rem).padStart(3, '0')}`;
  };

  let cursor = 0;
  return scenes
    .map((sc, idx) => {
      const dur = Math.max(1.5, sc.durationSec || 4);
      const start = fmtTime(cursor);
      const end = fmtTime(cursor + dur);
      cursor += dur;
      const line = stripStageDirectionsForCaption(sc.voiceoverText) || `${sc.onScreenKazakh} — ${sc.subtitleEn}`;
      return `${idx + 1}\n${start} --> ${end}\n${line}\n`;
    })
    .join('\n');
}

export function buildReelVtt(scenes: StudioReelScene[]): string {
  const srt = buildReelSrt(scenes);
  return `WEBVTT\n\n${srt.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2')}`;
}

export function buildDirectorCallSheet(
  item: SocialStudioItem,
  scenes: StudioReelScene[],
  engagementPrompt?: string
): string {
  const totalSec = scenes.reduce((sum, s) => sum + (s.durationSec || 4), 0);
  let cursor = 0;
  const blocks = scenes.map((sc, idx) => {
    const dur = Math.max(2, sc.durationSec || 4);
    const start = cursor;
    cursor += dur;
    const toneLabel = COMMENTARY_TONE_PRESETS.find((t) => t.id === sc.deliveryTone)?.label || 'Warm Host';
    return [
      `SCENE ${idx + 1}/${scenes.length} [${start}s–${cursor}s · ${dur}s] — ${sc.title}`,
      `  Voice Tone: ${toneLabel} | TTS Voice: ${sc.ttsVoice || 'Kore'} | Caption Style: ${sc.subtitleStyle || 'cinema_bar'}`,
      `  SAY: ${sc.voiceoverText || `${sc.onScreenKazakh} — ${sc.subtitleEn}`}`,
      `  ON-SCREEN: ${sc.onScreenKazakh} (${sc.translit}) — ${sc.subtitleEn}`,
      sc.emphasisWords ? `  GOLD EMPHASIS: ${sc.emphasisWords}` : '',
      sc.deliveryNote ? `  DIRECTION: ${sc.deliveryNote}` : '',
      `  CAMERA: ${sc.visualCue}`,
    ]
      .filter(Boolean)
      .join('\n');
  });
  return [
    `QAZAQSHA DIRECTOR CALL SHEET`,
    `Title: ${item.title}`,
    `Total Runtime: ${totalSec}s across ${scenes.length} scenes`,
    `Opening Hook: ${item.hook}`,
    `Final CTA: ${item.cta}`,
    engagementPrompt ? `Pinned Comment Prompt: ${engagementPrompt}` : '',
    `------------------------------------------------------------`,
    '',
    blocks.join('\n\n'),
  ]
    .filter(Boolean)
    .join('\n');
}

export async function requestAiReelCommentaryUpgrade(
  item: SocialStudioItem,
  scenes: StudioReelScene[],
  tone: ReelCommentaryTone
): Promise<{
  ok: boolean;
  upgraded?: Array<{
    sceneId: string;
    voiceoverText: string;
    deliveryNote: string;
    emphasisWords: string;
    durationSec: number;
  }>;
  retentionScore?: number;
  hookAnalysis?: string;
  engagementPrompt?: string;
  altHooks?: ReelAltHook[];
  message?: string;
}> {
  const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
  if (!idToken) {
    return { ok: false, message: 'Sign in as the Qazaqsha admin to use AI Commentary Director.' };
  }
  try {
    const resp = await fetch('/api/social-studio/upgrade-reel-commentary', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        title: item.title,
        hook: item.hook,
        cta: item.cta,
        tone,
        scenes: scenes.map((sc) => ({
          id: sc.id,
          title: sc.title,
          durationSec: sc.durationSec,
          onScreenKazakh: sc.onScreenKazakh,
          translit: sc.translit,
          subtitleEn: sc.subtitleEn,
          voiceoverText: sc.voiceoverText,
          visualCue: sc.visualCue,
        })),
      }),
    });
    const payload = (await resp.json()) as {
      scenes?: Array<{
        sceneId: string;
        voiceoverText: string;
        deliveryNote: string;
        emphasisWords: string;
        durationSec: number;
      }>;
      retentionScore?: number;
      hookAnalysis?: string;
      engagementPrompt?: string;
      altHooks?: ReelAltHook[];
      message?: string;
    };
    if (!resp.ok || !Array.isArray(payload.scenes)) {
      return { ok: false, message: payload.message || 'AI commentary upgrade unavailable right now.' };
    }
    return {
      ok: true,
      upgraded: payload.scenes,
      retentionScore: payload.retentionScore,
      hookAnalysis: payload.hookAnalysis,
      engagementPrompt: payload.engagementPrompt,
      altHooks: Array.isArray(payload.altHooks) ? payload.altHooks : [],
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Network error during AI rewrite.' };
  }
}

function encodeAudioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = 1;
  const sampleRate = buffer.sampleRate;
  const samples = buffer.getChannelData(0);
  const dataLength = samples.length * 2;
  const ab = new ArrayBuffer(44 + dataLength);
  const view = new DataView(ab);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([ab], { type: 'audio/wav' });
}

/**
 * Decodes an audio Blob into normalized waveform peak buckets for the studio scrubber.
 */
export async function extractWaveformPeaks(
  blob: Blob,
  bucketCount = 72
): Promise<{ peaks: number[]; durationSec: number }> {
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  try {
    const arr = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr.slice(0));
    const data = decoded.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(data.length / bucketCount));
    const rawPeaks: number[] = [];
    let maxPeak = 0.001;
    for (let i = 0; i < bucketCount; i++) {
      const start = i * blockSize;
      const end = Math.min(data.length, start + blockSize);
      let peak = 0;
      for (let j = start; j < end; j++) {
        const abs = Math.abs(data[j]);
        if (abs > peak) peak = abs;
      }
      rawPeaks.push(peak);
      if (peak > maxPeak) maxPeak = peak;
    }
    return {
      peaks: rawPeaks.map((p) => Math.max(0.06, Math.min(1, p / maxPeak))),
      durationSec: decoded.duration || 0,
    };
  } finally {
    await ctx.close().catch(() => {});
  }
}

function applyBroadcastVoicePolish(samples: Float32Array, sampleRate: number): void {
  // High-pass ~85Hz rumble cut
  const rc = 1 / (2 * Math.PI * 85);
  const dt = 1 / sampleRate;
  const alpha = rc / (rc + dt);
  let prevX = 0;
  let prevY = 0;
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i];
    const y = alpha * (prevY + x - prevX);
    prevX = x;
    prevY = y;
    samples[i] = y;
  }
  // Smooth 14ms fade-in/fade-out to avoid clicks
  const fadeSamples = Math.min(Math.floor(0.014 * sampleRate), Math.floor(samples.length / 4));
  for (let i = 0; i < fadeSamples; i++) {
    const g = i / Math.max(1, fadeSamples);
    samples[i] *= g;
    samples[samples.length - 1 - i] *= g;
  }
}

function generateAmbientBedSample(
  preset: ReelAudioBedPreset,
  t: number,
  seed: number
): number {
  if (preset === 'steppe_pad') {
    // Warm D-minor-pentatonic harmonic drone inspired by steppe acoustics
    const d2 = Math.sin(2 * Math.PI * 146.83 * t) * 0.36;
    const a2 = Math.sin(2 * Math.PI * 220.0 * t + 0.4) * 0.24;
    const f3 = Math.sin(2 * Math.PI * 293.66 * t + 1.1) * 0.14;
    const lfo = 0.72 + 0.28 * Math.sin(2 * Math.PI * 0.14 * t);
    return (d2 + a2 + f3) * lfo;
  }
  if (preset === 'soft_pulse') {
    const beatPhase = (t * 1.45) % 1;
    const kick = Math.exp(-beatPhase * 12) * Math.sin(2 * Math.PI * (62 + 28 * Math.exp(-beatPhase * 18)) * beatPhase);
    const pad = Math.sin(2 * Math.PI * 196.0 * t) * 0.12 + Math.sin(2 * Math.PI * 246.94 * t) * 0.08;
    return kick * 0.45 + pad;
  }
  if (preset === 'vinyl_warmth') {
    const hum = Math.sin(2 * Math.PI * 110 * t) * 0.1;
    const crack = Math.sin(seed * 12.9898) * 43758.5453;
    const n = (crack - Math.floor(crack) - 0.5) * 0.08;
    return hum + n;
  }
  return 0;
}

async function fetchTtsClipBuffer(
  audioCtx: AudioContext,
  text: string,
  voice: ReelTtsVoice,
  slow: boolean
): Promise<Float32Array> {
  const resp = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: text.slice(0, 380),
      slow,
      voice,
    }),
  });
  const data = (await resp.json()) as { audioBase64?: string; message?: string };
  if (!resp.ok || !data.audioBase64) {
    throw new Error(data.message || 'TTS unavailable');
  }
  const bin = atob(data.audioBase64);
  const bytes = new Uint8Array(bin.length);
  for (let b = 0; b < bin.length; b++) bytes[b] = bin.charCodeAt(b);
  const decoded = await audioCtx.decodeAudioData(bytes.buffer.slice(0));
  const copy = new Float32Array(decoded.getChannelData(0));
  applyBroadcastVoicePolish(copy, audioCtx.sampleRate);
  return copy;
}

/**
 * Synthesizes broadcast-mastered TTS for every scene in the Reel:
 * - Supports Full Script, Kazakh Only, and Drill x2 Repeat modes
 * - Applies high-pass polish, click-free micro-fades, and soft loudness normalization
 * - Optionally mixes a synthesized ambient bed with real sidechain auto-ducking
 */
export async function synthesizeFullReelVoiceover(
  scenes: StudioReelScene[],
  options: {
    voice: ReelTtsVoice;
    slow: boolean;
    bedPreset?: ReelAudioBedPreset;
    bedVolume?: number; // 0..0.4
    onProgress?: (done: number, total: number, sceneTitle: string) => void;
  }
): Promise<{ blob: Blob; synthesizedCount: number; errors: string[] }> {
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AC();
  const sampleRate = audioCtx.sampleRate;
  const totalDurSec = Math.max(2, scenes.reduce((sum, s) => sum + Math.max(2, s.durationSec || 4), 0));
  const totalSamples = Math.ceil(totalDurSec * sampleRate);
  const masterBuffer = audioCtx.createBuffer(1, totalSamples, sampleRate);
  const masterData = masterBuffer.getChannelData(0);

  let cursorSec = 0;
  let synthesizedCount = 0;
  const errors: string[] = [];

  try {
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      const scDur = Math.max(2, sc.durationSec || 4);
      const scVoice = sc.ttsVoice || options.voice;
      const scMode: ReelTtsMode = sc.ttsMode || 'script';
      options.onProgress?.(i, scenes.length, sc.title || `Scene ${i + 1}`);

      const writeClip = (clip: Float32Array, offsetSec: number) => {
        const startIdx = Math.floor(offsetSec * sampleRate);
        const maxCopy = Math.min(clip.length, Math.max(0, totalSamples - startIdx));
        for (let k = 0; k < maxCopy; k++) {
          masterData[startIdx + k] = masterData[startIdx + k] + clip[k];
        }
      };

      try {
        if (scMode === 'kazakh_only') {
          const kz = stripStageDirectionsForTts(sc.onScreenKazakh || sc.voiceoverText);
          if (kz) {
            const clip = await fetchTtsClipBuffer(audioCtx, kz, scVoice, options.slow);
            writeClip(clip, cursorSec + 0.12);
            synthesizedCount += 1;
          }
        } else if (scMode === 'drill_repeat') {
          const enCue = stripStageDirectionsForTts(sc.subtitleEn || '');
          const kz = stripStageDirectionsForTts(sc.onScreenKazakh || sc.voiceoverText);
          let localOffset = cursorSec + 0.1;
          if (enCue) {
            const enClip = await fetchTtsClipBuffer(audioCtx, enCue, scVoice, false);
            writeClip(enClip, localOffset);
            localOffset += enClip.length / sampleRate + 0.35;
          }
          if (kz) {
            const kzFast = await fetchTtsClipBuffer(audioCtx, kz, scVoice, false);
            writeClip(kzFast, localOffset);
            localOffset += kzFast.length / sampleRate + 0.38;
            if (localOffset < cursorSec + scDur - 0.6) {
              const kzSlow = await fetchTtsClipBuffer(audioCtx, kz, scVoice, true);
              writeClip(kzSlow, localOffset);
            }
            synthesizedCount += 1;
          }
        } else {
          const spoken = stripStageDirectionsForTts(sc.voiceoverText || sc.onScreenKazakh);
          if (spoken) {
            const clip = await fetchTtsClipBuffer(audioCtx, spoken, scVoice, options.slow);
            writeClip(clip, cursorSec + 0.12);
            synthesizedCount += 1;
          }
        }
      } catch (err) {
        errors.push(`Scene ${i + 1}: ${err instanceof Error ? err.message : 'TTS decode error'}`);
      }
      cursorSec += scDur;
    }

    if (synthesizedCount === 0) {
      throw new Error(errors[0] || 'Could not synthesize voiceover audio for any scene.');
    }

    // Normalize voice peak before mixing ambient bed
    let voicePeak = 0.001;
    for (let i = 0; i < totalSamples; i++) {
      const a = Math.abs(masterData[i]);
      if (a > voicePeak) voicePeak = a;
    }
    const normGain = Math.min(1.6, 0.88 / voicePeak);
    for (let i = 0; i < totalSamples; i++) {
      masterData[i] *= normGain;
    }

    // Optional synthesized ambient bed with real sidechain auto-ducking
    const bedPreset = options.bedPreset || 'none';
    const bedVol = Math.max(0, Math.min(0.38, options.bedVolume ?? 0.16));
    if (bedPreset !== 'none' && bedVol > 0.005) {
      let env = 0;
      const attack = 0.015;
      const release = 0.00055;
      const fadeSamples = Math.min(Math.floor(0.8 * sampleRate), Math.floor(totalSamples / 4));
      for (let i = 0; i < totalSamples; i++) {
        const vAbs = Math.abs(masterData[i]);
        env = vAbs > env ? env + attack * (vAbs - env) : env + release * (vAbs - env);
        // Duck bed down to ~28% while voice speaks, gently lift during pauses
        const duckFactor = Math.max(0.28, 1 - Math.min(1, env * 5.2) * 0.72);
        let edgeFade = 1;
        if (i < fadeSamples) edgeFade = i / Math.max(1, fadeSamples);
        else if (i > totalSamples - fadeSamples) edgeFade = (totalSamples - i) / Math.max(1, fadeSamples);
        const bedSample = generateAmbientBedSample(bedPreset, i / sampleRate, i + 1);
        masterData[i] = masterData[i] + bedSample * bedVol * duckFactor * edgeFade;
      }
    }

    // Final gentle soft-knee limiter (-0.8 dBTP ceiling)
    for (let i = 0; i < totalSamples; i++) {
      const s = masterData[i];
      if (Math.abs(s) > 0.85) {
        masterData[i] = Math.sign(s) * (0.85 + 0.08 * Math.tanh((Math.abs(s) - 0.85) / 0.12));
      }
    }

    return {
      blob: encodeAudioBufferToWavBlob(masterBuffer),
      synthesizedCount,
      errors,
    };
  } finally {
    await audioCtx.close().catch(() => {});
  }
}
