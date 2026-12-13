'use client';

import { useEffect, useState } from 'react';
import { Note, getNotesForFile, addNote, deleteNote } from '@/lib/notes-db';
import { Plus, Trash2, FileText } from 'lucide-react';

const labels = {
  fa: { title: 'یادداشت‌های من', empty: 'هنوز یادداشتی برای این فایل نیست', hint: 'متن سند را انتخاب کنید و روی «افزودن یادداشت» بزنید', addNew: 'یادداشت جدید', quote: 'متن انتخاب‌شده', noteText: 'متن یادداشت…', save: 'ذخیره', cancel: 'لغو', confirmDelete: 'این یادداشت حذف شود؟' },
  en: { title: 'My Notes', empty: 'No notes for this file yet', hint: 'Select text from the document and click "Add note"', addNew: 'New note', quote: 'Selected text', noteText: 'Note text…', save: 'Save', cancel: 'Cancel', confirmDelete: 'Delete this note?' },
  ar: { title: 'ملاحظاتي', empty: 'لا توجد ملاحظات لهذا الملف بعد', hint: 'حدد نصاً من المستند وانقر على «إضافة ملاحظة»', addNew: 'ملاحظة جديدة', quote: 'النص المحدد', noteText: 'نص الملاحظة…', save: 'حفظ', cancel: 'إلغاء', confirmDelete: 'حذف هذه الملاحظة؟' },
};

export default function NotesPanel({
  fileId,
  folderPath,
  selectedText,
  locale,
}: {
  fileId: string;
  folderPath: string;
  selectedText: string;
  locale: string;
}) {
  const t = labels[locale as keyof typeof labels] || labels.fa;
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [quoteText, setQuoteText] = useState('');

  const refresh = async () => {
    const list = await getNotesForFile(fileId);
    setNotes(list.sort((a, b) => b.createdAt - a.createdAt));
    setLoading(false);
  };

  useEffect(() => { refresh(); }, [fileId]);

  useEffect(() => {
    if (selectedText) {
      setQuoteText(selectedText);
      setNoteText('');
      setShowForm(true);
    }
  }, [selectedText]);

  const handleAdd = async () => {
    if (!noteText.trim()) return;
    await addNote({
      fileId,
      folderPath,
      text: noteText.trim(),
      quote: quoteText.trim(),
      color: 'yellow',
    });
    setNoteText('');
    setQuoteText('');
    setShowForm(false);
    await refresh();
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t.confirmDelete)) return;
    await deleteNote(id);
    await refresh();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-700">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.title}</h3>
        <button
          onClick={() => { setShowForm(true); setNoteText(''); setQuoteText(''); }}
          className="flex items-center gap-1 rounded-md bg-blue-600 px-2 py-1 text-xs font-medium text-white hover:bg-blue-700"
        >
          <Plus size={12} /> {t.addNew}
        </button>
      </div>

      {showForm && (
        <div className="mt-2 rounded-lg border border-blue-300 bg-blue-50 p-2.5 dark:border-blue-800 dark:bg-blue-950/40">
          {quoteText && (
            <div className="mb-2 rounded bg-white p-2 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-400">
              <p className="mb-1 text-[10px] font-semibold text-blue-600 dark:text-blue-400">{t.quote}:</p>
              <p className="line-clamp-3 italic">"{quoteText}"</p>
            </div>
          )}
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder={t.noteText}
            rows={3}
            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <div className="mt-2 flex gap-1.5">
            <button onClick={handleAdd} disabled={!noteText.trim()} className="rounded bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50">{t.save}</button>
            <button onClick={() => { setShowForm(false); setNoteText(''); setQuoteText(''); }} className="rounded border border-slate-300 px-3 py-1 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800">{t.cancel}</button>
          </div>
        </div>
      )}

      <div className="mt-2 flex-1 overflow-y-auto">
        {loading && <div className="p-2 text-xs text-slate-400">…</div>}
        {!loading && notes.length === 0 && !showForm && (
          <div className="rounded-lg border border-dashed border-slate-300 p-3 text-center dark:border-slate-700">
            <FileText size={20} className="mx-auto mb-1 text-slate-400" />
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.empty}</p>
            <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">{t.hint}</p>
          </div>
        )}
        <div className="space-y-1.5">
          {notes.map((note) => (
            <div key={note.id} className="group rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900">
              {note.quote && (
                <div className="mb-1.5 border-s-2 border-amber-400 ps-2 text-[10px] italic text-slate-500 dark:text-slate-400">
                  "{note.quote.slice(0, 100)}{note.quote.length > 100 ? '…' : ''}"
                </div>
              )}
              <p className="text-slate-700 dark:text-slate-300">{note.text}</p>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">{new Date(note.createdAt).toLocaleDateString('fa-IR')}</span>
                <button onClick={() => handleDelete(note.id)} className="rounded p-0.5 text-red-500 opacity-0 transition hover:bg-red-50 group-hover:opacity-100 dark:hover:bg-red-950">
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}