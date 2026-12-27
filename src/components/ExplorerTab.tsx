import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { formatNumber } from '../lib/format';
import type { LayerName, TableQueryResponse } from '../types';

interface ExplorerTabProps {
  tables: Record<LayerName, string[]>;
  refreshKey: number;
}

export function ExplorerTab({ tables, refreshKey }: ExplorerTabProps) {
  const [layer, setLayer] = useState<LayerName>('gold');
  const [table, setTable] = useState<string>('kpi_pays');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<TableQueryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const layerTables = tables[layer] ?? [];
    if (layerTables.length > 0 && !layerTables.includes(table)) {
      setTable(layerTables[0]);
      setPage(1);
    }
  }, [layer, tables, table]);

  useEffect(() => {
    if (!table) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      page: String(page),
      pageSize: '25',
    });
    if (appliedSearch) params.set('search', appliedSearch);

    fetch(`/api/tables/${layer}/${table}?${params.toString()}`)
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json()).error || 'Erreur de lecture');
        return res.json() as Promise<TableQueryResponse>;
      })
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erreur inconnue');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [layer, table, page, appliedSearch, refreshKey]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(['bronze', 'silver', 'gold'] as LayerName[]).map((l) => (
            <button
              key={l}
              onClick={() => {
                setLayer(l);
                setPage(1);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium uppercase ${
                layer === l
                  ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {l}
            </button>
          ))}

          <select
            value={table}
            onChange={(e) => {
              setTable(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {(tables[layer] ?? []).map((t) => (
              <option key={t} value={t}>
                {layer.toUpperCase()}.{t.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer les lignes…"
              className="w-56 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Rechercher
          </button>
        </form>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 text-xs dark:border-slate-800">
          <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
            {layer.toUpperCase()}.{table.toUpperCase()}
          </span>
          <span className="text-slate-500 tabular-nums dark:text-slate-400">
            {data ? `${formatNumber(data.total)} ligne(s)` : '—'}
          </span>
        </div>

        {error ? (
          <div className="p-8 text-center text-xs text-red-700 dark:text-red-400">{error}</div>
        ) : loading && !data ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Chargement…
          </div>
        ) : data && data.rows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-mono text-[11px] text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                <tr>
                  {data.columns.map((col) => (
                    <th key={col} className="whitespace-nowrap px-3 py-2 font-medium">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.rows.map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    {data.columns.map((col) => {
                      const val = row[col];
                      const display =
                        val === null || val === undefined
                          ? '—'
                          : typeof val === 'boolean'
                          ? val
                            ? 'true'
                            : 'false'
                          : String(val);
                      return (
                        <td
                          key={col}
                          className="whitespace-nowrap px-3 py-2 text-slate-700 tabular-nums dark:text-slate-300"
                        >
                          {display}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Aucune donnée trouvée pour cette table ou ce filtre.
          </div>
        )}

        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs dark:border-slate-800">
            <span className="text-slate-500 tabular-nums dark:text-slate-400">
              Page {data.page} / {data.totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Précédent
              </button>
              <button
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                disabled={page >= data.totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Suivant
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
