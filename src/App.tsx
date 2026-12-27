import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  FileCode2,
  GitBranch,
  Moon,
  RefreshCw,
  Sun,
  Table2,
  Truck,
} from 'lucide-react';
import { OverviewTab } from './components/OverviewTab';
import { PipelineTab } from './components/PipelineTab';
import { ExplorerTab } from './components/ExplorerTab';
import { SqlDocsTab } from './components/SqlDocsTab';
import type {
  AppEnv,
  EnvConfig,
  GoldKpisResponse,
  LayerName,
  PipelineStatus,
  ScaleId,
  ScalePreset,
} from './types';

type TabId = 'overview' | 'pipeline' | 'explorer' | 'sql';

const TABS: Array<{ id: TabId; label: string; icon: typeof BarChart3 }> = [
  { id: 'overview', label: 'Aperçu & KPI (Gold)', icon: BarChart3 },
  { id: 'pipeline', label: 'Pipeline & Tests', icon: GitBranch },
  { id: 'explorer', label: 'Explorateur de données', icon: Table2 },
  { id: 'sql', label: 'SQL & Documentation', icon: FileCode2 },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [config, setConfig] = useState<EnvConfig | null>(null);
  const [presets, setPresets] = useState<ScalePreset[]>([]);
  const [tables, setTables] = useState<Record<LayerName, string[]>>({
    bronze: [],
    silver: [],
    gold: [],
  });
  const [status, setStatus] = useState<PipelineStatus | null>(null);
  const [kpis, setKpis] = useState<GoldKpisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('wal-theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('wal-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage restrictions
    }
  }, [isDark]);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [cfgRes, statusRes, kpiRes] = await Promise.all([
        fetch('/api/config'),
        fetch('/api/pipeline/status'),
        fetch('/api/gold/kpis'),
      ]);
      if (!cfgRes.ok || !statusRes.ok || !kpiRes.ok) {
        throw new Error('Impossible de charger les données du serveur.');
      }
      const cfgJson = await cfgRes.json();
      const statusJson = await statusRes.json();
      const kpiJson = await kpiRes.json();
      setConfig(cfgJson.config);
      setPresets(cfgJson.presets);
      setTables(cfgJson.tables);
      setStatus(statusJson);
      setKpis(kpiJson);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur réseau');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleChangeEnv = async (env: AppEnv) => {
    try {
      setError(null);
      const res = await fetch('/api/config/env', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ env }),
      });
      if (!res.ok) throw new Error('Changement d’environnement refusé.');
      const json = await res.json();
      setConfig(json.config);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur configuration');
    }
  };

  const handleRunStage = async (
    stage: 'bronze' | 'silver' | 'gold' | 'validate' | 'all',
    scale: ScaleId,
    seed: number
  ) => {
    setBusyAction(stage);
    setError(null);
    try {
      let res: Response;
      if (stage === 'validate') {
        res = await fetch('/api/pipeline/validate');
      } else {
        const endpointMap = {
          bronze: '/api/pipeline/generate-bronze',
          silver: '/api/pipeline/transform-silver',
          gold: '/api/pipeline/build-gold',
          all: '/api/pipeline/run-all',
        } as const;
        res = await fetch(endpointMap[stage], {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scale, seed }),
        });
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Échec de l’exécution du pipeline.');
      }
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur pipeline');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white dark:bg-teal-600">
                <Truck className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Moteur de transit WAL - Afrique de l&apos;Ouest - Logistique
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pipeline analytique Bronze / Silver / Gold · 10 pays d’Afrique de l’Ouest
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {config && (
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {config.environment.toUpperCase()} · {config.database}
                </span>
              )}
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'Activer le mode clair' : 'Activer le mode sombre'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {isDark ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    Clair
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-slate-600" />
                    Sombre
                  </>
                )}
              </button>
              <button
                onClick={() => void handleRunStage('all', status?.scale.id ?? 'standard', status?.seed ?? 42)}
                disabled={busyAction !== null}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 font-medium text-white hover:bg-teal-800 disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busyAction === 'all' ? 'animate-spin' : ''}`} />
                Actualiser
              </button>
            </div>
          </div>

          <nav className="-mb-px flex gap-1 overflow-x-auto">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'border-teal-700 text-teal-800 dark:border-teal-400 dark:text-teal-300'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            {error}
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewTab
            kpis={kpis}
            loading={loading}
            isDark={isDark}
            onGoToPipeline={() => setActiveTab('pipeline')}
          />
        )}

        {activeTab === 'pipeline' && (
          <PipelineTab
            config={config}
            presets={presets}
            status={status}
            busyAction={busyAction}
            onChangeEnv={handleChangeEnv}
            onRunStage={handleRunStage}
          />
        )}

        {activeTab === 'explorer' && <ExplorerTab tables={tables} refreshKey={refreshKey} />}

        {activeTab === 'sql' && <SqlDocsTab />}
      </main>
    </div>
  );
}

export default App;
