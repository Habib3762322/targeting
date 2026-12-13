'use client';

import { useEffect, useState } from 'react';
import { getApiKey, setApiKey, clearApiKey, testApiKey } from '@/lib/deepseek';
import { Shield, Eye, EyeOff, Check, X, Trash2, Save } from 'lucide-react';

const labels = {
  fa: {
    title: 'تنظیمات',
    apiSection: 'کلید API دیپ‌سیک (DeepSeek)',
    apiDesc: 'برای فعال‌سازی دستیار پژوهشی و تحلیل عمیق، کلید API خود را از deepseek.com دریافت و اینجا وارد کنید.',
    securityTitle: '🔒 امنیت کلید شما',
    security1: 'کلید فقط در مرورگر شما (localStorage) ذخیره می‌شود.',
    security2: 'هرگز به سرور ما ارسال نمی‌شود و در GitHub آپلود نمی‌شود.',
    security3: 'اگر از کامپیوتر مشترک استفاده می‌کنید، بعد از کار حذف کنید.',
    security4: 'با کلیک «حذف کلید»، کاملاً پاک می‌شود.',
    inputPlaceholder: 'sk-...',
    save: 'ذخیره و تست',
    testing: 'در حال تست…',
    testOk: '✓ کلید معتبر است',
    testFail: '✗ تست ناموفق',
    clear: 'حذف کلید',
    cleared: '✓ کلید حذف شد',
    currentKey: 'کلید فعلی:',
    notSet: 'تنظیم نشده',
    show: 'نمایش',
    hide: 'پنهان',
  },
  en: {
    title: 'Settings',
    apiSection: 'DeepSeek API Key',
    apiDesc: 'To enable the AI research assistant, get your API key from deepseek.com and enter it here.',
    securityTitle: '🔒 Your key is safe',
    security1: 'The key is stored only in your browser (localStorage).',
    security2: 'It is never sent to our server and never uploaded to GitHub.',
    security3: 'If using a shared computer, clear it after use.',
    security4: 'Clicking "Clear" removes it completely.',
    inputPlaceholder: 'sk-...',
    save: 'Save & Test',
    testing: 'Testing…',
    testOk: '✓ Key is valid',
    testFail: '✗ Test failed',
    clear: 'Clear key',
    cleared: '✓ Key cleared',
    currentKey: 'Current:',
    notSet: 'Not set',
    show: 'Show',
    hide: 'Hide',
  },
  ar: {
    title: 'الإعدادات',
    apiSection: 'مفتاح DeepSeek API',
    apiDesc: 'لتفعيل المساعد البحثي، احصل على مفتاح API من deepseek.com وأدخله هنا.',
    securityTitle: '🔒 مفتاحك آمن',
    security1: 'المفتاح محفوظ فقط في متصفحك (localStorage).',
    security2: 'لا يُرسل إلى خادمنا ولا يُرفع إلى GitHub.',
    security3: 'إذا كنت تستخدم جهازاً مشتركاً، احذفه بعد الاستخدام.',
    security4: 'بالضغط على «حذف»، يُمسح تماماً.',
    inputPlaceholder: 'sk-...',
    save: 'حفظ واختبار',
    testing: 'جارٍ الاختبار…',
    testOk: '✓ المفتاح صالح',
    testFail: '✗ فشل الاختبار',
    clear: 'حذف المفتاح',
    cleared: '✓ تم حذف المفتاح',
    currentKey: 'الحالي:',
    notSet: 'غير محدد',
    show: 'إظهار',
    hide: 'إخفاء',
  },
};

export default function SettingsPage({ locale }: { locale: string }) {
  const t = labels[locale as keyof typeof labels] || labels.fa;
  const [currentKey, setCurrentKeyState] = useState<string | null>(null);
  const [inputKey, setInputKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => { setCurrentKeyState(getApiKey()); }, []);

  const handleSave = async () => {
    const key = inputKey.trim();
    if (!key) return;
    setTesting(true);
    setTestResult(null);
    const result = await testApiKey(key);
    setTestResult(result);
    setTesting(false);
    if (result.ok) {
      setApiKey(key);
      setCurrentKeyState(key);
      setInputKey('');
      setSavedMsg(t.testOk);
      setTimeout(() => setSavedMsg(''), 3000);
    }
  };

  const handleClear = () => {
    clearApiKey();
    setCurrentKeyState(null);
    setTestResult(null);
    setSavedMsg(t.cleared);
    setTimeout(() => setSavedMsg(''), 2000);
  };

  const maskKey = (key: string) => key.slice(0, 7) + '…' + key.slice(-4);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t.title}</h1>
      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">{t.apiSection}</h2>
        </div>
        <div className="space-y-4 p-5">
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.apiDesc}</p>

          <div className="rounded-lg border-2 border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
            <div className="flex items-center gap-2">
              <Shield size={18} className="text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">{t.securityTitle}</h3>
            </div>
            <ul className="mt-2 space-y-1 text-xs text-emerald-900 dark:text-emerald-200">
              {[t.security1, t.security2, t.security3, t.security4].map((s, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <Check size={12} className="mt-0.5 shrink-0" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-800">
            <span className="text-sm text-slate-600 dark:text-slate-400">{t.currentKey}</span>
            <span className={`font-mono text-sm ${currentKey ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`} dir="ltr">
              {currentKey ? maskKey(currentKey) : t.notSet}
            </span>
          </div>

          <div className="space-y-2">
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder={t.inputPlaceholder}
                dir="ltr"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 pe-10 font-mono text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button type="button" onClick={() => setShowKey(!showKey)} title={showKey ? t.hide : t.show} className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="flex gap-2">
              <button onClick={handleSave} disabled={!inputKey.trim() || testing} className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                <Save size={14} />
                {testing ? t.testing : t.save}
              </button>
              {currentKey && (
                <button onClick={handleClear} className="flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950">
                  <Trash2 size={14} /> {t.clear}
                </button>
              )}
            </div>
          </div>

          {testResult && (
            <div className={`rounded-lg border-2 p-3 text-sm ${testResult.ok ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' : 'border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200'}`}>
              <div className="flex items-start gap-2">
                {testResult.ok ? <Check size={16} className="mt-0.5 shrink-0" /> : <X size={16} className="mt-0.5 shrink-0" />}
                <div>
                  <p className="font-semibold">{testResult.ok ? t.testOk : t.testFail}</p>
                  <p className="mt-1 text-xs opacity-80" dir="ltr">{testResult.message}</p>
                </div>
              </div>
            </div>
          )}

          {savedMsg && (
            <div className="rounded-lg bg-emerald-100 px-3 py-2 text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              {savedMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}