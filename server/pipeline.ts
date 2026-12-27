import crypto from 'node:crypto';
import {
  MARQUES,
  MOTIFS_ECHEC,
  NOMS_PAR_PAYS,
  PAYS,
  PAYS_LIST,
  PAYS_SET,
  PRODUCTION_TARGETS,
  SCALE_PRESETS,
  STATUTS_CHAUFFEUR,
  STATUTS_EXPEDITION,
  STATUTS_VEHICULE,
  TYPES_MARCHANDISE,
  TYPES_VEHICULE,
} from './referenceData.js';
import type {
  BronzeChauffeur,
  BronzeEntrepot,
  BronzeExpedition,
  BronzeLivraison,
  BronzeVehicule,
  DimChauffeur,
  DimDate,
  DimEntrepot,
  DimPays,
  DimVehicule,
  FactExpedition,
  FactLivraison,
  KpiChauffeur,
  KpiEntrepot,
  KpiGlobal,
  KpiMensuel,
  KpiPays,
  LayerName,
  PipelineRunLog,
  PipelineStatus,
  ScalePreset,
  SilverChauffeur,
  SilverEntrepot,
  SilverExpedition,
  SilverLivraison,
  SilverVehicule,
  ValidationCheck,
  ValidationReport,
} from './types.js';

// Deterministic PRNG (Mulberry32) mirroring random.seed(42) from generate_data.py
class SeededRng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  float(min: number, max: number): number {
    return this.next() * (max - min) + min;
  }

  choice<T>(items: T[]): T {
    return items[Math.floor(this.next() * items.length)];
  }

  weightedChoice<T>(items: T[], weights: number[]): T {
    const total = weights.reduce((acc, w) => acc + w, 0);
    let r = this.next() * total;
    for (let i = 0; i < items.length; i += 1) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  sample<T>(items: T[], count: number): T[] {
    const copy = [...items];
    const limit = Math.min(count, copy.length);
    for (let i = 0; i < limit; i += 1) {
      const j = i + Math.floor(this.next() * (copy.length - i));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy.slice(0, limit);
  }
}

const DATE_START_MS = Date.UTC(2023, 0, 1, 0, 0, 0);
const DATE_END_MS = Date.UTC(2026, 9, 19, 23, 59, 59);
const TEN_DAYS_MS = 10 * 24 * 3600 * 1000;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function toDateId(iso: string): number {
  return Number(iso.slice(0, 10).replaceAll('-', ''));
}

function isoDateOnly(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function isoTimestamp(ms: number): string {
  return new Date(ms).toISOString().slice(0, 19);
}

function getIsoDayOfWeek(dateStr: string): number {
  const day = new Date(`${dateStr}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

function dedupeByKey<T>(rows: T[], keyFn: (row: T) => number | string): T[] {
  const map = new Map<number | string, T>();
  for (const row of rows) {
    const key = keyFn(row);
    if (key !== null && key !== undefined && !Number.isNaN(key)) {
      map.set(key, row);
    }
  }
  return Array.from(map.values());
}

interface WarehouseStore {
  scale: ScalePreset;
  seed: number;
  bronzeGeneratedAt: string | null;
  silverTransformedAt: string | null;
  goldBuiltAt: string | null;
  lastValidation: ValidationReport | null;
  logs: PipelineRunLog[];
  bronze: {
    chauffeurs: BronzeChauffeur[];
    vehicules: BronzeVehicule[];
    entrepots: BronzeEntrepot[];
    expeditions: BronzeExpedition[];
    livraisons: BronzeLivraison[];
  };
  silver: {
    chauffeurs: SilverChauffeur[];
    vehicules: SilverVehicule[];
    entrepots: SilverEntrepot[];
    expeditions: SilverExpedition[];
    livraisons: SilverLivraison[];
  };
  gold: {
    dim_pays: DimPays[];
    dim_date: DimDate[];
    dim_chauffeur: DimChauffeur[];
    dim_vehicule: DimVehicule[];
    dim_entrepot: DimEntrepot[];
    fact_expedition: FactExpedition[];
    fact_livraison: FactLivraison[];
    kpi_global: KpiGlobal[];
    kpi_pays: KpiPays[];
    kpi_chauffeurs: KpiChauffeur[];
    kpi_entrepots: KpiEntrepot[];
    kpi_mensuel: KpiMensuel[];
  };
}

const store: WarehouseStore = {
  scale: SCALE_PRESETS.standard,
  seed: 42,
  bronzeGeneratedAt: null,
  silverTransformedAt: null,
  goldBuiltAt: null,
  lastValidation: null,
  logs: [],
  bronze: {
    chauffeurs: [],
    vehicules: [],
    entrepots: [],
    expeditions: [],
    livraisons: [],
  },
  silver: {
    chauffeurs: [],
    vehicules: [],
    entrepots: [],
    expeditions: [],
    livraisons: [],
  },
  gold: {
    dim_pays: [],
    dim_date: [],
    dim_chauffeur: [],
    dim_vehicule: [],
    dim_entrepot: [],
    fact_expedition: [],
    fact_livraison: [],
    kpi_global: [],
    kpi_pays: [],
    kpi_chauffeurs: [],
    kpi_entrepots: [],
    kpi_mensuel: [],
  },
};

function appendLog(
  stage: PipelineRunLog['stage'],
  durationMs: number,
  status: PipelineRunLog['status'],
  message: string
) {
  store.logs.unshift({
    id: crypto.randomUUID(),
    stage,
    timestamp: new Date().toISOString(),
    durationMs,
    status,
    message,
  });
  if (store.logs.length > 40) {
    store.logs.length = 40;
  }
}

function generateName(rng: SeededRng, pays: string): string {
  const ref = NOMS_PAR_PAYS[pays];
  return `${rng.choice(ref.prenoms)} ${rng.choice(ref.noms)}`;
}

function choosePays(rng: SeededRng): string {
  const weights = PAYS_LIST.map((nom) => PAYS[nom].poids);
  return rng.weightedChoice(PAYS_LIST, weights);
}

// 1. BRONZE GENERATION (mirrors scripts/generate_data.py)
export function generateBronze(scaleId: ScalePreset['id'] = 'standard', seed = 42): PipelineStatus {
  const started = Date.now();
  const scale = SCALE_PRESETS[scaleId] ?? SCALE_PRESETS.standard;
  const rng = new SeededRng(seed);
  const ingestedAt = new Date().toISOString().slice(0, 19);

  store.scale = scale;
  store.seed = seed;

  // Chauffeurs
  const batchChauffeurs = crypto.randomUUID();
  const chauffeurs: BronzeChauffeur[] = [];
  const chauffeurMap = new Map<number, BronzeChauffeur>();

  for (let id = 1; id <= scale.chauffeurs; id += 1) {
    const pays = choosePays(rng);
    const ville = rng.choice(PAYS[pays].villes);
    const dateIntegrationMs = rng.int(DATE_START_MS, DATE_END_MS);
    const row: BronzeChauffeur = {
      chauffeur_id: id,
      nom: generateName(rng, pays),
      pays,
      ville,
      date_integration: isoDateOnly(dateIntegrationMs),
      statut: rng.weightedChoice(STATUTS_CHAUFFEUR, [0.88, 0.07, 0.02, 0.03]),
      source_system: 'synthetic_generator',
      batch_id: batchChauffeurs,
      ingested_at: ingestedAt,
    };
    chauffeurs.push(row);
    chauffeurMap.set(id, row);
  }

  // Véhicules
  const batchVehicules = crypto.randomUUID();
  const vehicules: BronzeVehicule[] = [];
  const vehiculesParPays = new Map<string, BronzeVehicule[]>();
  for (const pays of PAYS_LIST) {
    vehiculesParPays.set(pays, []);
  }

  const selectedDriverIds = rng.sample(
    chauffeurs.map((c) => c.chauffeur_id),
    scale.vehicules
  );
  const typeNames = Object.keys(TYPES_VEHICULE);

  selectedDriverIds.forEach((chauffeurId, idx) => {
    const chauffeur = chauffeurMap.get(chauffeurId)!;
    const typeVehicule = rng.choice(typeNames);
    const config = TYPES_VEHICULE[typeVehicule];
    const row: BronzeVehicule = {
      vehicule_id: idx + 1,
      chauffeur_id: chauffeurId,
      pays: chauffeur.pays,
      ville: chauffeur.ville,
      type_vehicule: typeVehicule,
      marque: rng.choice(MARQUES),
      annee: rng.int(2014, 2026),
      capacite_kg: rng.int(config.capacite_kg[0], config.capacite_kg[1]),
      capacite_m3: round2(rng.float(config.capacite_m3[0], config.capacite_m3[1])),
      statut: rng.weightedChoice(STATUTS_VEHICULE, [0.68, 0.22, 0.07, 0.03]),
      source_system: 'synthetic_generator',
      batch_id: batchVehicules,
      ingested_at: ingestedAt,
    };
    vehicules.push(row);
    vehiculesParPays.get(row.pays)!.push(row);
  });

  // Ensure every country has at least 1 vehicle in small datasets
  for (const pays of PAYS_LIST) {
    const list = vehiculesParPays.get(pays)!;
    if (list.length === 0) {
      const driverInPays = chauffeurs.find((c) => c.pays === pays) ?? chauffeurs[0];
      const nextId = vehicules.length + 1;
      const typeVehicule = rng.choice(typeNames);
      const config = TYPES_VEHICULE[typeVehicule];
      const row: BronzeVehicule = {
        vehicule_id: nextId,
        chauffeur_id: driverInPays.chauffeur_id,
        pays: driverInPays.pays,
        ville: driverInPays.ville,
        type_vehicule: typeVehicule,
        marque: rng.choice(MARQUES),
        annee: rng.int(2014, 2026),
        capacite_kg: rng.int(config.capacite_kg[0], config.capacite_kg[1]),
        capacite_m3: round2(rng.float(config.capacite_m3[0], config.capacite_m3[1])),
        statut: 'Disponible',
        source_system: 'synthetic_generator',
        batch_id: batchVehicules,
        ingested_at: ingestedAt,
      };
      vehicules.push(row);
      vehiculesParPays.get(row.pays)!.push(row);
    }
  }

  // Entrepôts
  const batchEntrepots = crypto.randomUUID();
  const entrepots: BronzeEntrepot[] = [];
  const entrepotsParPays = new Map<string, BronzeEntrepot[]>();
  const repartition: Record<string, number> = {};
  let sumRepartition = 0;

  for (const pays of PAYS_LIST) {
    const count = Math.max(2, Math.round(scale.entrepots * PAYS[pays].poids));
    repartition[pays] = count;
    sumRepartition += count;
    entrepotsParPays.set(pays, []);
  }
  const diff = scale.entrepots - sumRepartition;
  repartition['Sénégal'] = Math.max(2, repartition['Sénégal'] + diff);

  let entrepotId = 1;
  for (const pays of PAYS_LIST) {
    const count = repartition[pays];
    for (let i = 0; i < count; i += 1) {
      const ville = rng.choice(PAYS[pays].villes);
      const capaciteM3 = rng.int(2000, 40000);
      const volumeStockeM3 = round2(capaciteM3 * rng.float(0.2, 0.92));
      const row: BronzeEntrepot = {
        entrepot_id: entrepotId,
        nom_entrepot: `Hub ${PAYS[pays].code}-${ville}-${String(entrepotId).padStart(3, '0')}`,
        pays,
        ville,
        capacite_m3: capaciteM3,
        volume_stocke_m3: volumeStockeM3,
        taux_occupation_pct: round2((volumeStockeM3 / capaciteM3) * 100),
        statut: rng.weightedChoice(['Actif', 'Maintenance'], [0.97, 0.03]),
        source_system: 'synthetic_generator',
        batch_id: batchEntrepots,
        ingested_at: ingestedAt,
      };
      entrepots.push(row);
      entrepotsParPays.get(pays)!.push(row);
      entrepotId += 1;
    }
  }

  // Expéditions et Livraisons
  const batchExp = crypto.randomUUID();
  const batchLiv = crypto.randomUUID();
  const expeditions: BronzeExpedition[] = [];
  const livraisons: BronzeLivraison[] = [];

  for (let expId = 1; expId <= scale.expeditions; expId += 1) {
    const paysOrigine = choosePays(rng);
    const destWeights = PAYS_LIST.map((p) => (p === paysOrigine ? 0.55 : PAYS[p].poids));
    const paysDestination = rng.weightedChoice(PAYS_LIST, destWeights);

    const vehiculesOrigine = vehiculesParPays.get(paysOrigine)!;
    const vehicule =
      vehiculesOrigine.length > 0 ? rng.choice(vehiculesOrigine) : rng.choice(vehicules);
    const origine = rng.choice(entrepotsParPays.get(paysOrigine)!);
    const destination = rng.choice(entrepotsParPays.get(paysDestination)!);

    const dateExpMs = rng.int(DATE_START_MS, DATE_END_MS - TEN_DAYS_MS);
    const distanceKm = round2(
      paysOrigine === paysDestination ? rng.float(10, 450) : rng.float(250, 2200)
    );
    const maxWeight = Math.min(vehicule.capacite_kg * 0.85, 20000);
    const maxVolume = Math.min(vehicule.capacite_m3 * 0.85, 80);
    const poidsKg = round2(rng.float(5, Math.max(10, maxWeight)));
    const volumeM3 = round2(rng.float(0.1, Math.max(0.5, maxVolume)));
    const coutTransport = round2(
      2500 + distanceKm * rng.float(350, 750) + poidsKg * rng.float(8, 25)
    );
    const delaiPrevuHeures = Math.max(2, Math.round(distanceKm / rng.float(35, 55) + rng.float(2, 18)));
    const datePrevueMs = dateExpMs + delaiPrevuHeures * 3600 * 1000;
    const statutExpedition = rng.weightedChoice(STATUTS_EXPEDITION, [0.02, 0.03, 0.93, 0.02]);

    expeditions.push({
      expedition_id: expId,
      chauffeur_id: vehicule.chauffeur_id,
      vehicule_id: vehicule.vehicule_id,
      entrepot_origine_id: origine.entrepot_id,
      entrepot_destination_id: destination.entrepot_id,
      pays_origine: paysOrigine,
      ville_origine: origine.ville,
      pays_destination: paysDestination,
      ville_destination: destination.ville,
      date_expedition: isoTimestamp(dateExpMs),
      date_livraison_prevue: isoTimestamp(datePrevueMs),
      type_marchandise: rng.choice(TYPES_MARCHANDISE),
      poids_kg: poidsKg,
      volume_m3: volumeM3,
      distance_km: distanceKm,
      cout_transport_xof: coutTransport,
      statut_expedition: statutExpedition,
      source_system: 'synthetic_generator',
      batch_id: batchExp,
      ingested_at: ingestedAt,
    });

    let statutLivraison: string;
    let dateLivraisonMs: number | null = null;
    let motifIncident: string | null = null;

    if (statutExpedition === 'Annulée') {
      statutLivraison = 'Échouée';
      motifIncident = 'Expédition annulée';
    } else if (statutExpedition === 'Préparée' || statutExpedition === 'En transit') {
      statutLivraison = 'En cours';
    } else {
      statutLivraison = rng.weightedChoice(
        ['Livrée à temps', 'Livrée en retard', 'Échouée'],
        [0.84, 0.12, 0.04]
      );
      if (statutLivraison === 'Livrée à temps') {
        const minEarlier = 5;
        const maxEarlier = Math.max(6, delaiPrevuHeures * 20);
        dateLivraisonMs = datePrevueMs - rng.int(minEarlier, maxEarlier) * 60 * 1000;
        if (dateLivraisonMs <= dateExpMs) {
          dateLivraisonMs = dateExpMs + 60 * 1000;
        }
      } else if (statutLivraison === 'Livrée en retard') {
        dateLivraisonMs = datePrevueMs + rng.int(15, 1440) * 60 * 1000;
        motifIncident = rng.choice([null, 'Trafic', 'Retard chargement', 'Incident routier']);
      } else {
        motifIncident = rng.choice(MOTIFS_ECHEC);
      }
    }

    livraisons.push({
      livraison_id: expId,
      expedition_id: expId,
      chauffeur_id: vehicule.chauffeur_id,
      vehicule_id: vehicule.vehicule_id,
      date_livraison_prevue: isoTimestamp(datePrevueMs),
      date_livraison_reelle: dateLivraisonMs !== null ? isoTimestamp(dateLivraisonMs) : null,
      statut_livraison: statutLivraison,
      incident: motifIncident,
      pays_destination: paysDestination,
      ville_destination: destination.ville,
      source_system: 'synthetic_generator',
      batch_id: batchLiv,
      ingested_at: ingestedAt,
    });
  }

  store.bronze = { chauffeurs, vehicules, entrepots, expeditions, livraisons };
  store.bronzeGeneratedAt = new Date().toISOString();
  store.silver = { chauffeurs: [], vehicules: [], entrepots: [], expeditions: [], livraisons: [] };
  store.silverTransformedAt = null;
  store.gold = {
    dim_pays: [],
    dim_date: [],
    dim_chauffeur: [],
    dim_vehicule: [],
    dim_entrepot: [],
    fact_expedition: [],
    fact_livraison: [],
    kpi_global: [],
    kpi_pays: [],
    kpi_chauffeurs: [],
    kpi_entrepots: [],
    kpi_mensuel: [],
  };
  store.goldBuiltAt = null;
  store.lastValidation = null;

  const durationMs = Date.now() - started;
  appendLog(
    'bronze',
    durationMs,
    'ok',
    `Bronze généré (${chauffeurs.length} chauffeurs, ${vehicules.length} véhicules, ${entrepots.length} entrepôts, ${expeditions.length} expéditions/livraisons, seed=${seed}).`
  );
  return getPipelineStatus();
}

// 2. SILVER TRANSFORMATION (mirrors scripts/transform_silver.py)
export function transformSilver(): PipelineStatus {
  if (store.bronze.expeditions.length === 0) {
    throw new Error('Couche Bronze vide : générez d’abord les données Bronze.');
  }
  const started = Date.now();
  const processedAt = new Date().toISOString().slice(0, 19);

  const chauffeurs: SilverChauffeur[] = dedupeByKey(
    store.bronze.chauffeurs
      .map((r) => ({
        ...r,
        nom: r.nom.trim(),
        pays: r.pays.trim(),
        ville: r.ville.trim(),
        statut: r.statut.trim(),
        silver_processed_at: processedAt,
      }))
      .filter((r) => PAYS_SET.has(r.pays) && r.nom.length > 0 && r.ville.length > 0 && Boolean(r.date_integration)),
    (r) => r.chauffeur_id
  );

  const vehicules: SilverVehicule[] = dedupeByKey(
    store.bronze.vehicules
      .map((r) => ({
        ...r,
        pays: r.pays.trim(),
        ville: r.ville.trim(),
        type_vehicule: r.type_vehicule.trim(),
        marque: r.marque.trim(),
        statut: r.statut.trim(),
        silver_processed_at: processedAt,
      }))
      .filter((r) => PAYS_SET.has(r.pays) && r.capacite_kg > 0 && r.capacite_m3 > 0),
    (r) => r.vehicule_id
  );

  const entrepots: SilverEntrepot[] = dedupeByKey(
    store.bronze.entrepots
      .map((r) => ({
        ...r,
        nom_entrepot: r.nom_entrepot.trim(),
        pays: r.pays.trim(),
        ville: r.ville.trim(),
        statut: r.statut.trim(),
        taux_occupation_pct: round2((r.volume_stocke_m3 / r.capacite_m3) * 100),
        silver_processed_at: processedAt,
      }))
      .filter(
        (r) =>
          PAYS_SET.has(r.pays) &&
          r.capacite_m3 > 0 &&
          r.volume_stocke_m3 >= 0 &&
          r.volume_stocke_m3 <= r.capacite_m3
      ),
    (r) => r.entrepot_id
  );

  const expeditions: SilverExpedition[] = dedupeByKey(
    store.bronze.expeditions
      .map((r) => {
        const expDate = new Date(`${r.date_expedition}Z`);
        return {
          ...r,
          pays_origine: r.pays_origine.trim(),
          ville_origine: r.ville_origine.trim(),
          pays_destination: r.pays_destination.trim(),
          ville_destination: r.ville_destination.trim(),
          type_marchandise: r.type_marchandise.trim(),
          statut_expedition: r.statut_expedition.trim(),
          annee: expDate.getUTCFullYear(),
          mois: expDate.getUTCMonth() + 1,
          silver_processed_at: processedAt,
        };
      })
      .filter(
        (r) =>
          PAYS_SET.has(r.pays_origine) &&
          PAYS_SET.has(r.pays_destination) &&
          r.poids_kg > 0 &&
          r.volume_m3 > 0 &&
          r.distance_km > 0 &&
          r.cout_transport_xof > 0 &&
          new Date(`${r.date_livraison_prevue}Z`).getTime() >
            new Date(`${r.date_expedition}Z`).getTime()
      ),
    (r) => r.expedition_id
  );

  const livraisons: SilverLivraison[] = dedupeByKey(
    store.bronze.livraisons
      .map((r) => {
        const statut = r.statut_livraison.trim();
        let delaiHeures: number | null = null;
        if (r.date_livraison_reelle) {
          const prevue = new Date(`${r.date_livraison_prevue}Z`).getTime();
          const reelle = new Date(`${r.date_livraison_reelle}Z`).getTime();
          delaiHeures = round2((reelle - prevue) / 3600000);
        }
        return {
          ...r,
          statut_livraison: statut,
          incident: r.incident ? r.incident.trim() : null,
          pays_destination: r.pays_destination.trim(),
          ville_destination: r.ville_destination.trim(),
          delai_heures: delaiHeures,
          est_livree: statut === 'Livrée à temps' || statut === 'Livrée en retard',
          est_a_temps: statut === 'Livrée à temps',
          silver_processed_at: processedAt,
        };
      })
      .filter((r) => PAYS_SET.has(r.pays_destination)),
    (r) => r.livraison_id
  );

  store.silver = { chauffeurs, vehicules, entrepots, expeditions, livraisons };
  store.silverTransformedAt = new Date().toISOString();
  store.lastValidation = null;

  const durationMs = Date.now() - started;
  appendLog(
    'silver',
    durationMs,
    'ok',
    `Silver transformé et dédupliqué (${expeditions.length} expéditions, ${livraisons.length} livraisons conformées).`
  );
  return getPipelineStatus();
}

// 3. GOLD CONSTRUCTION (mirrors scripts/build_gold.py & sql/gold/002_transform_gold.sql)
export function buildGold(): PipelineStatus {
  if (store.silver.expeditions.length === 0) {
    throw new Error('Couche Silver vide : exécutez d’abord la transformation Silver.');
  }
  const started = Date.now();
  const { chauffeurs, vehicules, entrepots, expeditions, livraisons } = store.silver;

  // Dimensions
  const dim_chauffeur: DimChauffeur[] = chauffeurs.map((c) => ({
    chauffeur_id: c.chauffeur_id,
    nom: c.nom,
    pays: c.pays,
    ville: c.ville,
    date_integration: c.date_integration,
    statut: c.statut,
  }));

  const dim_vehicule: DimVehicule[] = vehicules.map((v) => ({
    vehicule_id: v.vehicule_id,
    chauffeur_id: v.chauffeur_id,
    pays: v.pays,
    ville: v.ville,
    type_vehicule: v.type_vehicule,
    marque: v.marque,
    annee: v.annee,
    capacite_kg: v.capacite_kg,
    capacite_m3: v.capacite_m3,
    statut: v.statut,
  }));

  const dim_entrepot: DimEntrepot[] = entrepots.map((e) => ({
    entrepot_id: e.entrepot_id,
    nom_entrepot: e.nom_entrepot,
    pays: e.pays,
    ville: e.ville,
    capacite_m3: e.capacite_m3,
    volume_stocke_m3: e.volume_stocke_m3,
    taux_occupation_pct: e.taux_occupation_pct,
    statut: e.statut,
  }));

  const paysSet = new Set<string>();
  for (const c of chauffeurs) paysSet.add(c.pays);
  for (const e of entrepots) paysSet.add(e.pays);
  const dim_pays: DimPays[] = Array.from(paysSet)
    .sort((a, b) => a.localeCompare(b, 'fr'))
    .map((pays, idx) => ({
      pays_id: idx + 1,
      pays,
      region: "Afrique de l'Ouest",
    }));

  const dateSet = new Set<string>();
  for (const e of expeditions) {
    dateSet.add(e.date_expedition.slice(0, 10));
    dateSet.add(e.date_livraison_prevue.slice(0, 10));
  }
  for (const l of livraisons) {
    if (l.date_livraison_reelle) {
      dateSet.add(l.date_livraison_reelle.slice(0, 10));
    }
  }
  const dim_date: DimDate[] = Array.from(dateSet)
    .sort()
    .map((dateStr) => {
      const annee = Number(dateStr.slice(0, 4));
      const mois = Number(dateStr.slice(5, 7));
      const jour = Number(dateStr.slice(8, 10));
      return {
        date_id: Number(dateStr.replaceAll('-', '')),
        date: dateStr,
        jour,
        mois,
        trimestre: Math.ceil(mois / 3),
        annee,
        jour_semaine: getIsoDayOfWeek(dateStr),
      };
    });

  // Facts
  const fact_expedition: FactExpedition[] = expeditions.map((e) => ({
    ...e,
    date_expedition_id: toDateId(e.date_expedition),
    date_livraison_prevue_id: toDateId(e.date_livraison_prevue),
  }));

  const fact_livraison: FactLivraison[] = livraisons.map((l) => ({
    ...l,
    date_livraison_prevue_id: toDateId(l.date_livraison_prevue),
    date_livraison_reelle_id: l.date_livraison_reelle ? toDateId(l.date_livraison_reelle) : null,
  }));

  // KPI Global
  let poidsTotal = 0;
  let volumeTotal = 0;
  let distanceTotale = 0;
  let coutTotal = 0;
  for (const e of expeditions) {
    poidsTotal += e.poids_kg;
    volumeTotal += e.volume_m3;
    distanceTotale += e.distance_km;
    coutTotal += e.cout_transport_xof;
  }

  let livraisonsATemps = 0;
  let livraisonsEchouees = 0;
  for (const l of livraisons) {
    if (l.est_a_temps) livraisonsATemps += 1;
    if (l.statut_livraison === 'Échouée') livraisonsEchouees += 1;
  }

  const vehiculesActifs = vehicules.filter(
    (v) => v.statut === 'Disponible' || v.statut === 'En mission'
  ).length;
  const avgOccupation =
    entrepots.reduce((acc, e) => acc + e.taux_occupation_pct, 0) / Math.max(1, entrepots.length);

  const kpi_global: KpiGlobal[] = [
    {
      nombre_expeditions: expeditions.length,
      nombre_livraisons: livraisons.length,
      poids_total_expedie_kg: round2(poidsTotal),
      volume_total_expedie_m3: round2(volumeTotal),
      distance_totale_km: round2(distanceTotale),
      cout_transport_total_xof: round2(coutTotal),
      taux_livraison_temps_pct: round2((livraisonsATemps / Math.max(1, livraisons.length)) * 100),
      taux_echec_livraison_pct: round2((livraisonsEchouees / Math.max(1, livraisons.length)) * 100),
      vehicules_actifs: vehiculesActifs,
      vehicules_total: vehicules.length,
      taux_utilisation_vehicules_pct: round2(
        (vehiculesActifs / Math.max(1, vehicules.length)) * 100
      ),
      taux_occupation_entrepots_moyen_pct: round2(avgOccupation),
    },
  ];

  // KPI Pays
  const paysAgg = new Map<
    string,
    {
      nombre_expeditions: number;
      poids_total_kg: number;
      volume_total_m3: number;
      distance_totale_km: number;
      cout_transport_total_xof: number;
      nombre_livraisons: number;
      livraisons_a_temps: number;
      livraisons_echouees: number;
    }
  >();

  for (const e of expeditions) {
    const cur = paysAgg.get(e.pays_destination) ?? {
      nombre_expeditions: 0,
      poids_total_kg: 0,
      volume_total_m3: 0,
      distance_totale_km: 0,
      cout_transport_total_xof: 0,
      nombre_livraisons: 0,
      livraisons_a_temps: 0,
      livraisons_echouees: 0,
    };
    cur.nombre_expeditions += 1;
    cur.poids_total_kg += e.poids_kg;
    cur.volume_total_m3 += e.volume_m3;
    cur.distance_totale_km += e.distance_km;
    cur.cout_transport_total_xof += e.cout_transport_xof;
    paysAgg.set(e.pays_destination, cur);
  }
  for (const l of livraisons) {
    const cur = paysAgg.get(l.pays_destination);
    if (!cur) continue;
    cur.nombre_livraisons += 1;
    if (l.est_a_temps) cur.livraisons_a_temps += 1;
    if (l.statut_livraison === 'Échouée') cur.livraisons_echouees += 1;
  }

  const kpi_pays: KpiPays[] = Array.from(paysAgg.entries())
    .map(([pays_destination, v]) => ({
      pays_destination,
      nombre_expeditions: v.nombre_expeditions,
      poids_total_kg: round2(v.poids_total_kg),
      volume_total_m3: round2(v.volume_total_m3),
      distance_totale_km: round2(v.distance_totale_km),
      cout_transport_total_xof: round2(v.cout_transport_total_xof),
      nombre_livraisons: v.nombre_livraisons,
      livraisons_a_temps: v.livraisons_a_temps,
      livraisons_echouees: v.livraisons_echouees,
      taux_livraison_temps_pct: round2(
        (v.livraisons_a_temps / Math.max(1, v.nombre_livraisons)) * 100
      ),
      taux_echec_pct: round2((v.livraisons_echouees / Math.max(1, v.nombre_livraisons)) * 100),
    }))
    .sort((a, b) => b.nombre_expeditions - a.nombre_expeditions);

  // KPI Chauffeurs
  const chauffeurById = new Map(chauffeurs.map((c) => [c.chauffeur_id, c]));
  const chauffeurAgg = new Map<
    number,
    { nombre_livraisons: number; livraisons_a_temps: number; livraisons_echouees: number }
  >();
  for (const l of livraisons) {
    const cur = chauffeurAgg.get(l.chauffeur_id) ?? {
      nombre_livraisons: 0,
      livraisons_a_temps: 0,
      livraisons_echouees: 0,
    };
    cur.nombre_livraisons += 1;
    if (l.est_a_temps) cur.livraisons_a_temps += 1;
    if (l.statut_livraison === 'Échouée') cur.livraisons_echouees += 1;
    chauffeurAgg.set(l.chauffeur_id, cur);
  }
  const kpi_chauffeurs: KpiChauffeur[] = Array.from(chauffeurAgg.entries())
    .map(([chauffeur_id, v]) => {
      const c = chauffeurById.get(chauffeur_id);
      return {
        chauffeur_id,
        nom: c?.nom ?? `Chauffeur ${chauffeur_id}`,
        pays: c?.pays ?? '',
        ville: c?.ville ?? '',
        nombre_livraisons: v.nombre_livraisons,
        livraisons_a_temps: v.livraisons_a_temps,
        livraisons_echouees: v.livraisons_echouees,
        taux_a_temps_pct: round2((v.livraisons_a_temps / Math.max(1, v.nombre_livraisons)) * 100),
      };
    })
    .sort((a, b) => b.nombre_livraisons - a.nombre_livraisons);

  // KPI Entrepôts
  const kpi_entrepots: KpiEntrepot[] = entrepots.map((e) => ({
    entrepot_id: e.entrepot_id,
    nom_entrepot: e.nom_entrepot,
    pays: e.pays,
    ville: e.ville,
    capacite_m3: e.capacite_m3,
    volume_stocke_m3: e.volume_stocke_m3,
    taux_occupation_pct: e.taux_occupation_pct,
  }));

  // KPI Mensuel
  const monthAgg = new Map<
    string,
    {
      annee: number;
      mois: number;
      nombre_expeditions: number;
      poids_total_kg: number;
      volume_total_m3: number;
      cout_transport_total_xof: number;
    }
  >();
  for (const e of expeditions) {
    const key = `${e.annee}-${String(e.mois).padStart(2, '0')}`;
    const cur = monthAgg.get(key) ?? {
      annee: e.annee,
      mois: e.mois,
      nombre_expeditions: 0,
      poids_total_kg: 0,
      volume_total_m3: 0,
      cout_transport_total_xof: 0,
    };
    cur.nombre_expeditions += 1;
    cur.poids_total_kg += e.poids_kg;
    cur.volume_total_m3 += e.volume_m3;
    cur.cout_transport_total_xof += e.cout_transport_xof;
    monthAgg.set(key, cur);
  }
  const kpi_mensuel: KpiMensuel[] = Array.from(monthAgg.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([periode, v]) => ({
      annee: v.annee,
      mois: v.mois,
      periode,
      nombre_expeditions: v.nombre_expeditions,
      poids_total_kg: round2(v.poids_total_kg),
      volume_total_m3: round2(v.volume_total_m3),
      cout_transport_total_xof: round2(v.cout_transport_total_xof),
    }));

  store.gold = {
    dim_pays,
    dim_date,
    dim_chauffeur,
    dim_vehicule,
    dim_entrepot,
    fact_expedition,
    fact_livraison,
    kpi_global,
    kpi_pays,
    kpi_chauffeurs,
    kpi_entrepots,
    kpi_mensuel,
  };
  store.goldBuiltAt = new Date().toISOString();

  const durationMs = Date.now() - started;
  appendLog(
    'gold',
    durationMs,
    'ok',
    `Gold construit (5 dimensions, 2 tables de faits, 5 tables KPI, ${dim_date.length} dates uniques).`
  );
  return getPipelineStatus();
}

// 4. QUALITY TESTS & VALIDATION (mirrors tests/test_bronze.py, test_silver.py, test_gold.py, validate_snowflake.py)
export function validatePipeline(): ValidationReport {
  const started = Date.now();
  const checks: ValidationCheck[] = [];

  const pushCheck = (
    layer: ValidationCheck['layer'],
    name: string,
    ok: boolean,
    expected: string,
    actual: string,
    details: string
  ) => {
    checks.push({ layer, name, status: ok ? 'passed' : 'failed', expected, actual, details });
  };

  // Bronze checks
  const bChauffeurIds = new Set(store.bronze.chauffeurs.map((r) => r.chauffeur_id));
  const bVehiculeIds = new Set(store.bronze.vehicules.map((r) => r.vehicule_id));
  const bEntrepotIds = new Set(store.bronze.entrepots.map((r) => r.entrepot_id));

  pushCheck(
    'bronze',
    'Unicité des clés primaires chauffeurs',
    bChauffeurIds.size === store.bronze.chauffeurs.length && store.bronze.chauffeurs.length > 0,
    String(store.bronze.chauffeurs.length),
    String(bChauffeurIds.size),
    'chauffeur_id unique et non nul dans bronze.chauffeurs'
  );

  const bVehiclesValid = store.bronze.vehicules.every((v) => bChauffeurIds.has(v.chauffeur_id));
  pushCheck(
    'bronze',
    'Intégrité référentielle véhicules → chauffeurs',
    bVehiclesValid && store.bronze.vehicules.length > 0,
    '0 orphelin',
    bVehiclesValid ? '0 orphelin' : 'orphelin détecté',
    'Chaque véhicule référence un chauffeur existant'
  );

  const bExpValid = store.bronze.expeditions.every(
    (e) =>
      bChauffeurIds.has(e.chauffeur_id) &&
      bVehiculeIds.has(e.vehicule_id) &&
      bEntrepotIds.has(e.entrepot_origine_id) &&
      bEntrepotIds.has(e.entrepot_destination_id) &&
      e.date_livraison_prevue > e.date_expedition
  );
  pushCheck(
    'bronze',
    'Cohérence référentielle & dates expéditions',
    bExpValid && store.bronze.expeditions.length > 0,
    '100% valides',
    bExpValid ? '100% valides' : 'anomalies',
    'Clés étrangères valides et date_livraison_prevue > date_expedition'
  );

  // Silver checks
  const sChauffeurIds = new Set(store.silver.chauffeurs.map((r) => r.chauffeur_id));
  const sVehiculeIds = new Set(store.silver.vehicules.map((r) => r.vehicule_id));
  const sExpIds = new Set(store.silver.expeditions.map((r) => r.expedition_id));

  pushCheck(
    'silver',
    'Réconciliation volumétrique Bronze → Silver',
    store.silver.expeditions.length > 0 &&
      store.silver.expeditions.length <= store.bronze.expeditions.length &&
      store.silver.livraisons.length <= store.bronze.livraisons.length,
    `<= ${store.bronze.expeditions.length}`,
    String(store.silver.expeditions.length),
    'Silver ne dépasse jamais Bronze après déduplication et filtrage'
  );

  const sPaysOk =
    store.silver.chauffeurs.every((c) => PAYS_SET.has(c.pays)) &&
    store.silver.entrepots.every((e) => PAYS_SET.has(e.pays)) &&
    store.silver.expeditions.every(
      (e) => PAYS_SET.has(e.pays_origine) && PAYS_SET.has(e.pays_destination)
    );
  pushCheck(
    'silver',
    'Validité des 10 pays d’Afrique de l’Ouest',
    sPaysOk && store.silver.chauffeurs.length > 0,
    '10 pays valides',
    sPaysOk ? '10 pays valides' : 'pays hors référentiel',
    'SN, CI, ML, GN, BF, BJ, TG, MR, GH, GM uniquement'
  );

  const sEntrepotOk = store.silver.entrepots.every(
    (e) =>
      e.capacite_m3 > 0 &&
      e.volume_stocke_m3 >= 0 &&
      e.volume_stocke_m3 <= e.capacite_m3 &&
      e.taux_occupation_pct >= 0 &&
      e.taux_occupation_pct <= 100
  );
  pushCheck(
    'silver',
    'Règles métier capacité / occupation entrepôts',
    sEntrepotOk && store.silver.entrepots.length > 0,
    '0–100%',
    sEntrepotOk ? '0–100%' : 'hors bornes',
    'volume_stocke_m3 <= capacite_m3 et taux_occupation_pct recalculé'
  );

  const sLivOrphans = store.silver.livraisons.filter(
    (l) =>
      !sExpIds.has(l.expedition_id) ||
      !sChauffeurIds.has(l.chauffeur_id) ||
      !sVehiculeIds.has(l.vehicule_id)
  ).length;
  pushCheck(
    'silver',
    'Livraisons orphelines (Silver)',
    sLivOrphans === 0 && store.silver.livraisons.length > 0,
    '0',
    String(sLivOrphans),
    'Chaque livraison pointe vers une expédition, un chauffeur et un véhicule existants'
  );

  const sDelayOk = store.silver.livraisons.every((l) => {
    if (l.statut_livraison === 'Livrée à temps') {
      return l.delai_heures !== null && l.delai_heures <= 0 && l.est_a_temps && l.est_livree;
    }
    if (l.statut_livraison === 'Livrée en retard') {
      return l.delai_heures !== null && l.delai_heures > 0 && !l.est_a_temps && l.est_livree;
    }
    return l.date_livraison_reelle === null && !l.est_livree && !l.est_a_temps;
  });
  pushCheck(
    'silver',
    'Règles délais et indicateurs booléens livraisons',
    sDelayOk && store.silver.livraisons.length > 0,
    '100% conformes',
    sDelayOk ? '100% conformes' : 'incohérences',
    'delai_heures, est_livree et est_a_temps alignés sur statut_livraison'
  );

  // Gold checks
  const dateIds = new Set(store.gold.dim_date.map((d) => d.date_id));
  pushCheck(
    'gold',
    'Dimension DIM_PAYS complète',
    store.gold.dim_pays.length === 10,
    '10',
    String(store.gold.dim_pays.length),
    'Tous les pays régionaux présents dans le modèle en étoile'
  );

  const factDatesOk = store.gold.fact_expedition.every(
    (f) => dateIds.has(f.date_expedition_id) && dateIds.has(f.date_livraison_prevue_id)
  );
  pushCheck(
    'gold',
    'Clés DIM_DATE dans FACT_EXPEDITION',
    factDatesOk && store.gold.fact_expedition.length > 0,
    '0 clé manquante',
    factDatesOk ? '0 clé manquante' : 'clés manquantes',
    'Toutes les dates d’expédition et prévues existent dans dim_date'
  );

  const kpiGlobal = store.gold.kpi_global[0];
  const sumPaysExp = store.gold.kpi_pays.reduce((acc, p) => acc + p.nombre_expeditions, 0);
  const sumMensuelExp = store.gold.kpi_mensuel.reduce((acc, m) => acc + m.nombre_expeditions, 0);
  const sumChauffeurLiv = store.gold.kpi_chauffeurs.reduce(
    (acc, c) => acc + c.nombre_livraisons,
    0
  );
  const kpiCoherent =
    Boolean(kpiGlobal) &&
    sumPaysExp === store.silver.expeditions.length &&
    sumMensuelExp === store.silver.expeditions.length &&
    sumChauffeurLiv === store.silver.livraisons.length;
  pushCheck(
    'gold',
    'Réconciliation KPI_GLOBAL / PAYS / MENSUEL / CHAUFFEURS',
    kpiCoherent,
    String(store.silver.expeditions.length),
    String(sumPaysExp),
    'Somme des agrégats strictement égale à la table Silver'
  );

  pushCheck(
    'snowflake',
    'Validation Snowflake simulée (en mémoire)',
    store.gold.kpi_global.length === 1 && sLivOrphans === 0,
    'VALIDATION SNOWFLAKE : OK',
    store.gold.kpi_global.length === 1 && sLivOrphans === 0
      ? 'VALIDATION SNOWFLAKE : OK'
      : 'ERREUR',
    'Connexion Snowflake remplacée par un entrepôt analytique en mémoire (aucun TCP externe)'
  );

  const passedChecks = checks.filter((c) => c.status === 'passed').length;
  const failedChecks = checks.length - passedChecks;
  const report: ValidationReport = {
    status: failedChecks === 0 ? 'OK' : 'ERREUR',
    ranAt: new Date().toISOString(),
    totalChecks: checks.length,
    passedChecks,
    failedChecks,
    checks,
  };
  store.lastValidation = report;
  appendLog(
    'validate',
    Date.now() - started,
    failedChecks === 0 ? 'ok' : 'error',
    `Contrôles qualité : ${passedChecks}/${checks.length} réussis (${report.status}).`
  );
  return report;
}

export function runFullPipeline(scaleId: ScalePreset['id'] = 'standard', seed = 42): PipelineStatus {
  const started = Date.now();
  generateBronze(scaleId, seed);
  transformSilver();
  buildGold();
  validatePipeline();
  appendLog(
    'all',
    Date.now() - started,
    store.lastValidation?.status === 'OK' ? 'ok' : 'error',
    `Pipeline complet Bronze → Silver → Gold → Validation exécuté (${SCALE_PRESETS[scaleId].label}).`
  );
  return getPipelineStatus();
}

export function getPipelineStatus(): PipelineStatus {
  return {
    scale: store.scale,
    seed: store.seed,
    bronzeGeneratedAt: store.bronzeGeneratedAt,
    silverTransformedAt: store.silverTransformedAt,
    goldBuiltAt: store.goldBuiltAt,
    lastValidation: store.lastValidation,
    counts: {
      bronze: {
        chauffeurs: store.bronze.chauffeurs.length,
        vehicules: store.bronze.vehicules.length,
        entrepots: store.bronze.entrepots.length,
        expeditions: store.bronze.expeditions.length,
        livraisons: store.bronze.livraisons.length,
      },
      silver: {
        chauffeurs: store.silver.chauffeurs.length,
        vehicules: store.silver.vehicules.length,
        entrepots: store.silver.entrepots.length,
        expeditions: store.silver.expeditions.length,
        livraisons: store.silver.livraisons.length,
      },
      gold: {
        dim_pays: store.gold.dim_pays.length,
        dim_date: store.gold.dim_date.length,
        dim_chauffeur: store.gold.dim_chauffeur.length,
        dim_vehicule: store.gold.dim_vehicule.length,
        dim_entrepot: store.gold.dim_entrepot.length,
        fact_expedition: store.gold.fact_expedition.length,
        fact_livraison: store.gold.fact_livraison.length,
        kpi_global: store.gold.kpi_global.length,
        kpi_pays: store.gold.kpi_pays.length,
        kpi_chauffeurs: store.gold.kpi_chauffeurs.length,
        kpi_entrepots: store.gold.kpi_entrepots.length,
        kpi_mensuel: store.gold.kpi_mensuel.length,
      },
    },
    productionTargets: PRODUCTION_TARGETS,
    logs: store.logs,
  };
}

export function getGoldKpis() {
  const statusBreakdownMap = new Map<string, number>();
  const incidentMap = new Map<string, number>();
  const merchandiseMap = new Map<string, { count: number; weight: number }>();

  for (const l of store.silver.livraisons) {
    statusBreakdownMap.set(
      l.statut_livraison,
      (statusBreakdownMap.get(l.statut_livraison) ?? 0) + 1
    );
    if (l.incident) {
      incidentMap.set(l.incident, (incidentMap.get(l.incident) ?? 0) + 1);
    }
  }
  for (const e of store.silver.expeditions) {
    const cur = merchandiseMap.get(e.type_marchandise) ?? { count: 0, weight: 0 };
    cur.count += 1;
    cur.weight += e.poids_kg;
    merchandiseMap.set(e.type_marchandise, cur);
  }

  return {
    kpi_global: store.gold.kpi_global[0] ?? null,
    kpi_pays: store.gold.kpi_pays,
    kpi_chauffeurs: store.gold.kpi_chauffeurs.slice(0, 50),
    kpi_entrepots: [...store.gold.kpi_entrepots].sort(
      (a, b) => b.taux_occupation_pct - a.taux_occupation_pct
    ),
    kpi_mensuel: store.gold.kpi_mensuel,
    breakdowns: {
      statuts_livraison: Array.from(statusBreakdownMap.entries()).map(([name, value]) => ({
        name,
        value,
      })),
      incidents: Array.from(incidentMap.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value),
      marchandises: Array.from(merchandiseMap.entries())
        .map(([name, v]) => ({ name, count: v.count, poids_kg: round2(v.weight) }))
        .sort((a, b) => b.count - a.count),
    },
    meta: {
      scale: store.scale,
      seed: store.seed,
      goldBuiltAt: store.goldBuiltAt,
    },
  };
}

export function queryTable(
  layer: LayerName,
  table: string,
  options: { search?: string; page?: number; pageSize?: number }
) {
  const layerData = store[layer] as Record<string, unknown[]>;
  const rows = layerData[table];
  if (!rows) {
    return null;
  }

  const pageSize = Math.min(100, Math.max(10, options.pageSize ?? 25));
  const search = (options.search ?? '').trim().toLowerCase();

  let filtered = rows;
  if (search) {
    filtered = rows.filter((row) =>
      Object.values(row as Record<string, unknown>).some((val) =>
        String(val ?? '')
          .toLowerCase()
          .includes(search)
      )
    );
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(totalPages, Math.max(1, options.page ?? 1));
  const start = (page - 1) * pageSize;
  const slice = filtered.slice(start, start + pageSize);
  const columns = slice.length > 0 ? Object.keys(slice[0] as Record<string, unknown>) : [];

  return {
    layer,
    table,
    columns,
    rows: slice,
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function getTableCatalog() {
  return {
    bronze: Object.keys(store.bronze),
    silver: Object.keys(store.silver),
    gold: Object.keys(store.gold),
  };
}

// Seed initial pipeline automatically on server startup so the dashboard opens populated
runFullPipeline('standard', 42);
