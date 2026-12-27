export type AppEnv = 'local' | 'dev' | 'prod';
export type LayerName = 'bronze' | 'silver' | 'gold';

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

export interface BronzeChauffeur {
  chauffeur_id: number;
  nom: string;
  pays: string;
  ville: string;
  date_integration: string;
  statut: string;
  source_system: string;
  batch_id: string;
  ingested_at: string;
}

export interface SilverChauffeur extends BronzeChauffeur {
  silver_processed_at: string;
}

export interface BronzeVehicule {
  vehicule_id: number;
  chauffeur_id: number;
  pays: string;
  ville: string;
  type_vehicule: string;
  marque: string;
  annee: number;
  capacite_kg: number;
  capacite_m3: number;
  statut: string;
  source_system: string;
  batch_id: string;
  ingested_at: string;
}

export interface SilverVehicule extends BronzeVehicule {
  silver_processed_at: string;
}

export interface BronzeEntrepot {
  entrepot_id: number;
  nom_entrepot: string;
  pays: string;
  ville: string;
  capacite_m3: number;
  volume_stocke_m3: number;
  taux_occupation_pct: number;
  statut: string;
  source_system: string;
  batch_id: string;
  ingested_at: string;
}

export interface SilverEntrepot extends BronzeEntrepot {
  silver_processed_at: string;
}

export interface BronzeExpedition {
  expedition_id: number;
  chauffeur_id: number;
  vehicule_id: number;
  entrepot_origine_id: number;
  entrepot_destination_id: number;
  pays_origine: string;
  ville_origine: string;
  pays_destination: string;
  ville_destination: string;
  date_expedition: string;
  date_livraison_prevue: string;
  type_marchandise: string;
  poids_kg: number;
  volume_m3: number;
  distance_km: number;
  cout_transport_xof: number;
  statut_expedition: string;
  source_system: string;
  batch_id: string;
  ingested_at: string;
}

export interface SilverExpedition extends BronzeExpedition {
  annee: number;
  mois: number;
  silver_processed_at: string;
}

export interface BronzeLivraison {
  livraison_id: number;
  expedition_id: number;
  chauffeur_id: number;
  vehicule_id: number;
  date_livraison_prevue: string;
  date_livraison_reelle: string | null;
  statut_livraison: string;
  incident: string | null;
  pays_destination: string;
  ville_destination: string;
  source_system: string;
  batch_id: string;
  ingested_at: string;
}

export interface SilverLivraison extends BronzeLivraison {
  delai_heures: number | null;
  est_livree: boolean;
  est_a_temps: boolean;
  silver_processed_at: string;
}

export interface DimPays {
  pays_id: number;
  pays: string;
  region: string;
}

export interface DimDate {
  date_id: number;
  date: string;
  jour: number;
  mois: number;
  trimestre: number;
  annee: number;
  jour_semaine: number;
}

export interface DimChauffeur {
  chauffeur_id: number;
  nom: string;
  pays: string;
  ville: string;
  date_integration: string;
  statut: string;
}

export interface DimVehicule {
  vehicule_id: number;
  chauffeur_id: number;
  pays: string;
  ville: string;
  type_vehicule: string;
  marque: string;
  annee: number;
  capacite_kg: number;
  capacite_m3: number;
  statut: string;
}

export interface DimEntrepot {
  entrepot_id: number;
  nom_entrepot: string;
  pays: string;
  ville: string;
  capacite_m3: number;
  volume_stocke_m3: number;
  taux_occupation_pct: number;
  statut: string;
}

export interface FactExpedition extends SilverExpedition {
  date_expedition_id: number;
  date_livraison_prevue_id: number;
}

export interface FactLivraison extends SilverLivraison {
  date_livraison_prevue_id: number;
  date_livraison_reelle_id: number | null;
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

export interface ScalePreset {
  id: 'small' | 'standard' | 'large';
  label: string;
  description: string;
  chauffeurs: number;
  vehicules: number;
  entrepots: number;
  expeditions: number;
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
