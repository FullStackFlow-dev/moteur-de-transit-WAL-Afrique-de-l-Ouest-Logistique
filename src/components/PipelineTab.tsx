import { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Play,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { formatDateTime, formatNumber } from '../lib/format';
import type { AppEnv, EnvConfig, PipelineStatus, ScaleId, ScalePreset } from '../types';

interface PipelineTabProps {
  config: EnvConfig | null;
  presets: ScalePreset[];
  status: PipelineStatus | null;
  busyAction: string | null;
  onChangeEnv: (env: AppEnv) => Promise<void>;
  onRunStage: (
    stage: 'bronze' | 'silver' | 'gold' | 'validate' | 'all',
    scale: ScaleId,
    seed: number
  ) => Promise<void>;
}

export function PipelineTab({
  config,
  presets,
  status,
  busyAction,
  onChangeEnv,
  onRunStage,
}: PipelineTabProps) {
  const [selectedScale, setSelectedScale] = useState<ScaleId>(status?.scale.id ?? 'standard');
  const [seed, setSeed] = useState<number>(status?.seed ?? 42);

  const layerCards = [
    {
      key: 'bronze' as const,
      title: '1. Bronze',
      subtitle: 'Ingestion brute synthétique',
      timestamp: status?.bronzeGeneratedAt ?? null,
      rows: status?.counts.bronze ?? {},
      actionLabel: 'Générer Bronze',
    },
    {
      key: 'silver' as const,
      title: '2. Silver',
      subtitle: 'Nettoyage, typage, dédoublonnage',
      timestamp: status?.silverTransformedAt ?? null,
      rows: status?.counts.silver ?? {},
      actionLabel: 'Transformer Silver',
    },
    {
      key: 'gold' as const,
      title: '3. Gold',
      subtitle: 'Modèle en étoile & KPI',
      timestamp: status?.goldBuiltAt ?? null,
      rows: status?.counts.gold ?? {},
      actionLabel: 'Construire Gold',
    },
  ];

  const isBusy = busyAction !== null;

  return (
    <div className="space-y-6">
      {/* Orchestration Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Exécution du pipeline Bronze → Silver → Gold
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Données stockées en mémoire avec la même logique que{' '}
              <code className="font-mono">generate_data.py</code>,{' '}
              <code className="font-mono">transform_silver.py</code> et{' '}
              <code className="font-mono">build_gold.py</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Volumétrie locale
              </label>
              <select
                value={selectedScale}
                onChange={(e) => setSelectedScale(e.target.value as ScaleId)}
                disabled={isBusy}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Graine (Seed)
              </label>
              <input
                type="number"
                min={1}
                max={999999}
                value={seed}
                onChange={(e) => setSeed(Math.max(1, Number(e.target.value) || 42))}
                disabled={isBusy}
                className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <button
              onClick={() => onRunStage('all', selectedScale, seed)}
              disabled={isBusy}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {busyAction === 'all' ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Tout exécuter
            </button>
          </div>
        </div>
      </div>

      {/* Stage Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {layerCards.map((stage) => (
          <div
            key={stage.key}
            className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {stage.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{stage.subtitle}</p>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {formatDateTime(stage.timestamp)}
              </span>
            </div>

            <div className="mt-4 flex-1 space-y-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
              {Object.entries(stage.rows).map(([table, count]) => (
                <div key={table} className="flex items-center justify-between text-xs">
                  <code className="font-mono text-slate-600 dark:text-slate-400">{table}</code>
                  <span className="font-medium text-slate-900 tabular-nums dark:text-slate-100">
                    {formatNumber(count)}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => onRunStage(stage.key, selectedScale, seed)}
              disabled={isBusy}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {busyAction === stage.key && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
              {stage.actionLabel}
            </button>
          </div>
        ))}
      </div>

      {/* Environment / Snowflake Stub + Quality Checks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Configuration Snowflake (simulée)
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Reproduit <code className="font-mono">APP_ENV</code> et les profils{' '}
            <code className="font-mono">config/*.yaml</code>. Les connexions TCP directes à
            Snowflake sont remplacées par le moteur en mémoire.
          </p>

          <div className="mt-4 flex gap-2">
            {(['local', 'dev', 'prod'] as AppEnv[]).map((env) => {
              const active = config?.environment === env;
              return (
                <button
                  key={env}
                  onClick={() => onChangeEnv(env)}
                  className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium uppercase ${
                    active
                      ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {env}
                </button>
              );
            })}
          </div>

          {config && (
            <dl className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Base cible</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  {config.database}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Warehouse</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  {config.warehouse}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Rôle</dt>
                <dd className="font-mono text-slate-800 dark:text-slate-200">{config.role}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Schémas</dt>
                <dd className="font-mono text-slate-800 dark:text-slate-200">
                  {config.schemas.bronze} / {config.schemas.silver} / {config.schemas.gold}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Mode</dt>
                <dd className="font-medium text-amber-700 dark:text-amber-400">
                  {config.snowflakeStatus === 'configured'
                    ? 'Identifiants détectés (mock actif)'
                    : 'Entrepôt en mémoire'}
                </dd>
              </div>
            </dl>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Contrôles de qualité automatisés
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Miroir de <code className="font-mono">tests/test_bronze.py</code>,{' '}
                  <code className="font-mono">test_silver.py</code>,{' '}
                  <code className="font-mono">test_gold.py</code> et{' '}
                  <code className="font-mono">validate_snowflake.py</code>
                </p>
              </div>
            </div>
            <button
              onClick={() => onRunStage('validate', selectedScale, seed)}
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {busyAction === 'validate' && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
              Relancer les tests
            </button>
          </div>

          {status?.lastValidation ? (
            <div className="mt-3 space-y-2">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Résultat :{' '}
                  <strong
                    className={
                      status.lastValidation.status === 'OK'
                        ? 'text-teal-700 dark:text-teal-400'
                        : 'text-red-700 dark:text-red-400'
                    }
                  >
                    {status.lastValidation.passedChecks}/{status.lastValidation.totalChecks} réussis
                  </strong>
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {formatDateTime(status.lastValidation.ranAt)}
                </span>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 pr-1 dark:divide-slate-800">
                {status.lastValidation.checks.map((check) => (
                  <div key={check.name} className="flex items-start justify-between gap-3 py-2 text-xs">
                    <div className="flex items-start gap-2">
                      {check.status === 'passed' ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                      ) : (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600 dark:text-red-400" />
                      )}
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          <span className="mr-1.5 font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
                            [{check.layer}]
                          </span>
                          {check.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {check.details}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {check.actual}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Aucun rapport de validation disponible.
            </p>
          )}
        </div>
      </div>

      {/* Execution logs */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
          Historique des exécutions
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2 font-medium">Horodatage</th>
                <th className="px-3 py-2 font-medium">Étape</th>
                <th className="px-3 py-2 font-medium">Message</th>
                <th className="px-3 py-2 text-right font-medium">Durée</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(status?.logs ?? []).slice(0, 12).map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {formatDateTime(log.timestamp)}
                  </td>
                  <td className="px-3 py-2 font-mono text-[11px] uppercase text-teal-700 dark:text-teal-400">
                    {log.stage}
                  </td>
                  <td className="px-3 py-2 text-slate-800 dark:text-slate-200">{log.message}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {log.durationMs} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
