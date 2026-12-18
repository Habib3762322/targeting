export type PodcastLine = {
  speaker: 'A' | 'B';
  text: string;
};

export type PodcastScript = {
  title: string;
  lines: PodcastLine[];
  language: string;
  duration: number; // تخمینی (ثانیه)
};

let currentUtterances: SpeechSynthesisUtterance[] = [];

export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  currentUtterances = [];
}

export function isSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getVoicesForLanguage(lang: string): SpeechSynthesisVoice[] {
  if (!isSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  const prefix = lang.split('-')[0];
  return voices.filter((v) => v.lang.startsWith(prefix));
}

export function speakLine(
  text: string,
  lang: string,
  voice?: SpeechSynthesisVoice | null,
  rate = 1.0,
  pitch = 1.0
): Promise<void> {
  return new Promise((resolve) => {
    if (!isSupported()) {
      resolve();
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = pitch;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    currentUtterances.push(u);
    window.speechSynthesis.speak(u);
  });
}

// ===== ساخت پادکست از جملات کلیدی =====

export function splitKeySentences(text: string, minLen = 50, maxLen = 300): string[] {
  const sentences = text
    .replace(/\s+/g, ' ')
    .split(/[.!؟?؛;\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= minLen && s.length <= maxLen);
  return sentences;
}

export function buildLocalPodcast(
  chunksText: string[],
  title: string,
  language: string
): PodcastScript {
  const lines: PodcastLine[] = [];

  // مقدمه
  const introText =
    language === 'fa'
      ? `سلام! به خلاصه صوتی موضوع «${title}» خوش آمدید. این پادکست بر اساس بخش‌های مرتبط از منابع شما ساخته شده است.`
      : language === 'ar'
      ? `مرحباً! أهلاً بك في الملخص الصوتي لموضوع «${title}». هذا البودكاست مبني على المقاطع ذات الصلة من مصادرك.`
      : `Hello! Welcome to the audio summary on "${title}". This podcast is based on relevant sections from your sources.`;

  lines.push({ speaker: 'A', text: introText });

  // استخراج جملات کلیدی از همه chunks
  const allSentences: string[] = [];
  for (const text of chunksText) {
    const sentences = splitKeySentences(text);
    for (const s of sentences) {
      if (!allSentences.includes(s)) allSentences.push(s);
    }
  }

  // حداکثر ۱۰ جمله برتر
  const topSentences = allSentences.slice(0, 10);

  topSentences.forEach((sent, i) => {
    lines.push({ speaker: 'A', text: sent });

    // بین هر دو جمله، یک جمله گذار از speaker B
    if (i < topSentences.length - 1) {
      const transition =
        language === 'fa'
          ? ['و اما نکته بعدی:', 'به نکته دیگری توجه کنید:', 'در ادامه می‌خوانیم:'][i % 3]
          : language === 'ar'
          ? ['وأما النقطة التالية:', 'انتبه إلى نقطة أخرى:', 'نقرأ في ما يلي:'][i % 3]
          : ['And the next point:', 'Note another point:', 'We continue:'] [i % 3];
      lines.push({ speaker: 'B', text: transition });
    }
  });

  // خاتمه
  const outroText =
    language === 'fa'
      ? 'این پایان خلاصه صوتی بود. امیدوارم مفید بوده باشد. برای اطلاعات بیشتر، به منابع اصلی در داشبورد مراجعه کنید.'
      : language === 'ar'
      ? 'كانت هذه نهاية الملخص الصوتي. أتمنى أن يكون مفيداً. للمزيد، راجع المصادر الأصلية في لوحة التحكم.'
      : 'This concludes the audio summary. Hope it was helpful. For more, refer to the original sources in the dashboard.';

  lines.push({ speaker: 'B', text: outroText });

  // تخمین زمان (هر کلمه ~۰.۴ ثانیه)
  const totalWords = lines.reduce((sum, l) => sum + l.text.split(/\s+/).length, 0);
  const duration = Math.round(totalWords * 0.4);

  return { title, lines, language, duration };
}

export async function playPodcast(
  script: PodcastScript,
  onLine?: (index: number) => void,
  onFinish?: () => void
): Promise<void> {
  if (!isSupported()) {
    alert('مرورگر شما از TTS پشتیبانی نمی‌کند');
    return;
  }

  stopSpeaking();

  const voices = getVoicesForLanguage(script.language);
  const voiceA = voices[0] || null;
  const voiceB = voices[1] || voices[0] || null;

  for (let i = 0; i < script.lines.length; i++) {
    const line = script.lines[i];
    onLine?.(i);

    const voice = line.speaker === 'A' ? voiceA : voiceB;
    // پیچ و سرعت متفاوت برای A و B
    const pitch = line.speaker === 'A' ? 1.0 : 1.15;
    const rate = line.speaker === 'A' ? 1.0 : 0.95;

    await speakLine(line.text, script.language, voice, rate, pitch);

    // مکث کوتاه بین جملات
    await new Promise((r) => setTimeout(r, 300));
  }

  onFinish?.();
}