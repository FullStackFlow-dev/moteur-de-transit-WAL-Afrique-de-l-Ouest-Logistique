import { useEffect, useState } from 'react';
import { Check, Copy, FileCode2, FileText } from 'lucide-react';

interface SqlFile {
  layer: string;
  filename: string;
  content: string;
}

interface DocFile {
  filename: string;
  title: string;
  content: string;
}

export function SqlDocsTab() {
  const [sqlFiles, setSqlFiles] = useState<SqlFile[]>([]);
  const [docs, setDocs] = useState<DocFile[]>([]);
  const [mode, setMode] = useState<'sql' | 'docs'>('sql');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/sql')
      .then((r) => r.json())
      .then((j) => setSqlFiles(j.files ?? []))
      .catch(() => setSqlFiles([]));

    fetch('/api/docs')
      .then((r) => r.json())
      .then((j) => setDocs(j.docs ?? []))
      .catch(() => setDocs([]));
  }, []);

  const items = mode === 'sql' ? sqlFiles : docs;
  const activeItem = items[selectedIndex] ?? items[0];

  const handleCopy = async () => {
    if (!activeItem) return;
    await navigator.clipboard.writeText(activeItem.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button
          onClick={() => {
            setMode('sql');
            setSelectedIndex(0);
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
            mode === 'sql'
              ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          }`}
        >
          <FileCode2 className="h-3.5 w-3.5" />
          Scripts SQL Snowflake ({sqlFiles.length})
        </button>
        <button
          onClick={() => {
            setMode('docs');
            setSelectedIndex(0);
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
            mode === 'docs'
              ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          Documentation ({docs.length})
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-1">
            {items.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const label =
                mode === 'sql'
                  ? `${(item as SqlFile).layer}/${item.filename}`
                  : (item as DocFile).title;
              return (
                <button
                  key={`${mode}-${item.filename}`}
                  onClick={() => setSelectedIndex(idx)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-xs ${
                    isSelected
                      ? 'bg-teal-50 font-semibold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="truncate font-mono text-[11px]">{label}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <span className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100">
              {activeItem
                ? mode === 'sql'
                  ? `sql/${(activeItem as SqlFile).layer}/${activeItem.filename}`
                  : `docs/${activeItem.filename}`
                : '—'}
            </span>
            {activeItem && (
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                    Copié
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copier
                  </>
                )}
              </button>
            )}
          </div>
          <pre className="max-h-[34rem] overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {activeItem?.content ?? 'Aucun fichier disponible.'}
          </pre>
        </div>
      </div>
    </div>
  );
}
