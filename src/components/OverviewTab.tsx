import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Clock,
  Package,
  Truck,
  Warehouse,
  Banknote,
} from 'lucide-react';
import { formatCompact, formatNumber, formatXof } from '../lib/format';
import type { GoldKpisResponse } from '../types';

interface OverviewTabProps {
  kpis: GoldKpisResponse | null;
  loading: boolean;
  isDark: boolean;
  onGoToPipeline: () => void;
}

const STATUS_COLORS: Record<string, string> = {
  'Livrée à temps': '#0f766e',
  'Livrée en retard': '#d97706',
  Échouée: '#dc2626',
  'En cours': '#2563eb',
};

export function OverviewTab({ kpis, loading, isDark, onGoToPipeline }: OverviewTabProps) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        Chargement des indicateurs Gold…
      </div>
    );
  }

  if (!kpis?.kpi_global) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Couche Gold non encore construite
        </p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Exécutez le pipeline Bronze → Silver → Gold pour alimenter les indicateurs.
        </p>
        <button
          onClick={onGoToPipeline}
          className="mt-4 inline-flex items-center rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          Ouvrir le Pipeline
        </button>
      </div>
    );
  }

  const g = kpis.kpi_global;
  const cards = [
    {
      label: 'Taux à temps (OTD)',
      value: `${formatNumber(g.taux_livraison_temps_pct, 2)} %`,
      sub: `${formatNumber(g.nombre_livraisons)} livraisons analysées`,
      icon: Clock,
      accent: 'text-teal-700 bg-teal-50 dark:text-teal-300 dark:bg-teal-950/60',
    },
    {
      label: 'Taux d’échec',
      value: `${formatNumber(g.taux_echec_livraison_pct, 2)} %`,
      sub: `${formatNumber(g.nombre_expeditions)} expéditions totales`,
      icon: AlertTriangle,
      accent: 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/60',
    },
    {
      label: 'Coût de transport',
      value: formatXof(g.cout_transport_total_xof),
      sub: `${formatCompact(g.distance_totale_km)} km parcourus`,
      icon: Banknote,
      accent: 'text-slate-700 bg-slate-100 dark:text-slate-300 dark:bg-slate-800',
    },
    {
      label: 'Volume expédié',
      value: `${formatNumber(g.volume_total_expedie_m3, 0)} m³`,
      sub: `${formatCompact(g.poids_total_expedie_kg)} kg transportés`,
      icon: Package,
      accent: 'text-indigo-700 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-950/60',
    },
    {
      label: 'Utilisation véhicules',
      value: `${formatNumber(g.taux_utilisation_vehicules_pct, 1)} %`,
      sub: `${formatNumber(g.vehicules_actifs)} / ${formatNumber(g.vehicules_total)} actifs`,
      icon: Truck,
      accent: 'text-teal-700 bg-teal-50 dark:text-teal-300 dark:bg-teal-950/60',
    },
    {
      label: 'Occupation entrepôts',
      value: `${formatNumber(g.taux_occupation_entrepots_moyen_pct, 1)} %`,
      sub: `${formatNumber(kpis.kpi_entrepots.length)} hubs régionaux`,
      icon: Warehouse,
      accent: 'text-sky-700 bg-sky-50 dark:text-sky-300 dark:bg-sky-950/60',
    },
  ];

  const monthlyChart = kpis.kpi_mensuel.map((m) => ({
    periode: m.periode,
    expeditions: m.nombre_expeditions,
    coutM: Number((m.cout_transport_total_xof / 1_000_000).toFixed(2)),
  }));

  const countryChart = kpis.kpi_pays.map((p) => ({
    pays: p.pays_destination,
    expeditions: p.nombre_expeditions,
    otd: p.taux_livraison_temps_pct,
  }));

  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const labelColor = isDark ? '#cbd5e1' : '#334155';
  const tooltipStyle = {
    borderRadius: 8,
    border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    color: isDark ? '#f1f5f9' : '#0f172a',
    fontSize: 12,
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{card.sub}</p>
                </div>
                <div className={`rounded-lg p-2 ${card.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Évolution mensuelle des expéditions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Source : <code className="font-mono">GOLD.KPI_MENSUEL</code> (2023 – 2026)
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyChart} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="tealFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={isDark ? 0.3 : 0.22} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="periode"
                  tick={{ fontSize: 11, fill: tickColor }}
                  interval="preserveStartEnd"
                  minTickGap={30}
                />
                <YAxis tick={{ fontSize: 11, fill: tickColor }} width={40} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="expeditions"
                  name="Expéditions"
                  stroke={isDark ? '#2dd4bf' : '#0f766e'}
                  strokeWidth={2}
                  fill="url(#tealFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Répartition des livraisons
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Statuts consolidés en couche Silver
            </p>
          </div>
          <div className="space-y-3">
            {kpis.breakdowns.statuts_livraison.map((item) => {
              const pct = (item.value / Math.max(1, g.nombre_livraisons)) * 100;
              const color = STATUS_COLORS[item.name] ?? '#64748b';
              return (
                <div key={item.name}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{item.name}</span>
                    <span className="text-slate-500 tabular-nums dark:text-slate-400">
                      {formatNumber(item.value)} ({formatNumber(pct, 1)} %)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Principaux motifs d’incident
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs">
              {kpis.breakdowns.incidents.slice(0, 5).map((inc) => (
                <li
                  key={inc.name}
                  className="flex items-center justify-between text-slate-700 dark:text-slate-300"
                >
                  <span className="truncate pr-2">{inc.name}</span>
                  <span className="font-medium text-slate-900 tabular-nums dark:text-slate-100">
                    {formatNumber(inc.value)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Country chart + table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Volume par pays de destination
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              10 pays d’Afrique de l’Ouest
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={countryChart}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: tickColor }} />
                <YAxis
                  type="category"
                  dataKey="pays"
                  width={92}
                  tick={{ fontSize: 11, fill: labelColor }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="expeditions" name="Expéditions" radius={[0, 4, 4, 0]}>
                  {countryChart.map((entry, idx) => (
                    <Cell
                      key={entry.pays}
                      fill={idx === 0 ? '#0f766e' : idx < 3 ? '#14b8a6' : '#64748b'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Performance par pays (<code className="font-mono text-xs">GOLD.KPI_PAYS</code>)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Pays</th>
                  <th className="px-4 py-2.5 text-right font-medium">Expéditions</th>
                  <th className="px-4 py-2.5 text-right font-medium">Poids (kg)</th>
                  <th className="px-4 py-2.5 text-right font-medium">Coût (XOF)</th>
                  <th className="px-4 py-2.5 text-right font-medium">OTD</th>
                  <th className="px-4 py-2.5 text-right font-medium">Échec</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {kpis.kpi_pays.map((row) => (
                  <tr key={row.pays_destination} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                      {row.pays_destination}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {formatNumber(row.nombre_expeditions)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {formatNumber(row.poids_total_kg, 0)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {formatXof(row.cout_transport_total_xof)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-medium text-teal-700 dark:text-teal-400">
                      {formatNumber(row.taux_livraison_temps_pct, 1)} %
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-400">
                      {formatNumber(row.taux_echec_pct, 1)} %
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom tables: Top Chauffeurs & Entrepôts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Productivité chauffeurs (Top 10)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Source : <code className="font-mono">GOLD.KPI_CHAUFFEURS</code>
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Chauffeur</th>
                  <th className="px-4 py-2.5 font-medium">Pays</th>
                  <th className="px-4 py-2.5 text-right font-medium">Livraisons</th>
                  <th className="px-4 py-2.5 text-right font-medium">À temps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {kpis.kpi_chauffeurs.slice(0, 10).map((d) => (
                  <tr key={d.chauffeur_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2 font-medium text-slate-900 dark:text-slate-100">{d.nom}</td>
                    <td className="px-4 py-2 text-slate-600 dark:text-slate-400">
                      {d.pays} · {d.ville}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums text-slate-800 dark:text-slate-200">
                      {formatNumber(d.nombre_livraisons)}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums font-medium text-teal-700 dark:text-teal-400">
                      {formatNumber(d.taux_a_temps_pct, 1)} %
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Occupation des entrepôts (Top 10)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Source : <code className="font-mono">GOLD.KPI_ENTREPOTS</code>
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Entrepôt</th>
                  <th className="px-4 py-2.5 font-medium">Pays</th>
                  <th className="px-4 py-2.5 text-right font-medium">Stocké / Cap.</th>
                  <th className="px-4 py-2.5 text-right font-medium">Taux</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {kpis.kpi_entrepots.slice(0, 10).map((w) => (
                  <tr key={w.entrepot_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2 font-medium text-slate-900 dark:text-slate-100">
                      {w.nom_entrepot}
                    </td>
                    <td className="px-4 py-2 text-slate-600 dark:text-slate-400">{w.pays}</td>
                    <td className="px-4 py-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {formatNumber(w.volume_stocke_m3, 0)} / {formatNumber(w.capacite_m3, 0)} m³
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      <span
                        className={
                          w.taux_occupation_pct >= 85
                            ? 'font-semibold text-amber-700 dark:text-amber-400'
                            : 'font-medium text-slate-800 dark:text-slate-200'
                        }
                      >
                        {formatNumber(w.taux_occupation_pct, 1)} %
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
