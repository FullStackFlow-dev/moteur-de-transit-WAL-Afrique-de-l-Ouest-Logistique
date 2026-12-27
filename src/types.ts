export type AppEnv = 'local' | 'dev' | 'prod';
export type LayerName = 'bronze' | 'silver' | 'gold';
export type ScaleId = 'small' | 'standard' | 'large';

export interface EnvConfig {
  environment: AppEnv;
  projectName: string;
  database: string;
  warehouse: string;
  role: string;
  schemas: {
    bronze: string;
    silver: string;
    gold: string;
  };
  chunkSize: number;
  loggingLevel: string;
  snowflakeStatus: 'mocked' | 'configured';
  authenticator: string;
}

export interface ScalePreset {
  id: ScaleId;
  label: string;
  description: string;
  chauffeurs: number;
  vehicules: number;
  entrepots: number;
  expeditions: number;
}

export interface KpiGlobal {
  nombre_expeditions: number;
  nombre_livraisons: number;
  poids_total_expedie_kg: number;
  volume_total_expedie_m3: number;
  distance_totale_km: number;
  cout_transport_total_xof: number;
  taux_livraison_temps_pct: number;
  taux_echec_livraison_pct: number;
  vehicules_actifs: number;
  vehicules_total: number;
  taux_utilisation_vehicules_pct: number;
  taux_occupation_entrepots_moyen_pct: number;
}

export interface KpiPays {
  pays_destination: string;
  nombre_expeditions: number;
  poids_total_kg: number;
  volume_total_m3: number;
  distance_totale_km: number;
  cout_transport_total_xof: number;
  nombre_livraisons: number;
  livraisons_a_temps: number;
  livraisons_echouees: number;
  taux_livraison_temps_pct: number;
  taux_echec_pct: number;
}

export interface KpiChauffeur {
  chauffeur_id: number;
  nom: string;
  pays: string;
  ville: string;
  nombre_livraisons: number;
  livraisons_a_temps: number;
  livraisons_echouees: number;
  taux_a_temps_pct: number;
}

export interface KpiEntrepot {
  entrepot_id: number;
  nom_entrepot: string;
  pays: string;
  ville: string;
  capacite_m3: number;
  volume_stocke_m3: number;
  taux_occupation_pct: number;
}

export interface KpiMensuel {
  annee: number;
  mois: number;
  periode: string;
  nombre_expeditions: number;
  poids_total_kg: number;
  volume_total_m3: number;
  cout_transport_total_xof: number;
}

export interface GoldKpisResponse {
  kpi_global: KpiGlobal | null;
  kpi_pays: KpiPays[];
  kpi_chauffeurs: KpiChauffeur[];
  kpi_entrepots: KpiEntrepot[];
  kpi_mensuel: KpiMensuel[];
  breakdowns: {
    statuts_livraison: Array<{ name: string; value: number }>;
    incidents: Array<{ name: string; value: number }>;
    marchandises: Array<{ name: string; count: number; poids_kg: number }>;
  };
  meta: {
    scale: ScalePreset;
    seed: number;
    goldBuiltAt: string | null;
  };
}

export interface ValidationCheck {
  layer: 'bronze' | 'silver' | 'gold' | 'snowflake';
  name: string;
  status: 'passed' | 'failed';
  expected: string;
  actual: string;
  details: string;
}

export interface ValidationReport {
  status: 'OK' | 'ERREUR';
  ranAt: string;
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  checks: ValidationCheck[];
}

export interface PipelineRunLog {
  id: string;
  stage: 'bronze' | 'silver' | 'gold' | 'validate' | 'all';
  timestamp: string;
  durationMs: number;
  status: 'ok' | 'error';
  message: string;
}

export interface PipelineStatus {
  scale: ScalePreset;
  seed: number;
  bronzeGeneratedAt: string | null;
  silverTransformedAt: string | null;
  goldBuiltAt: string | null;
  lastValidation: ValidationReport | null;
  counts: {
    bronze: Record<string, number>;
    silver: Record<string, number>;
    gold: Record<string, number>;
  };
  productionTargets: {
    bronze: Record<string, number>;
    silver: Record<string, number>;
    gold: Record<string, number>;
  };
  logs: PipelineRunLog[];
}

export interface TableQueryResponse {
  layer: LayerName;
  table: string;
  columns: string[];
  rows: Array<Record<string, unknown>>;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
