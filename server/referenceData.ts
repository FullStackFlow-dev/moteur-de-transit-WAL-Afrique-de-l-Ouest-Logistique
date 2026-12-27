import type { ScalePreset } from './types.js';

export interface PaysConfig {
  code: string;
  villes: string[];
  poids: number;
  langue: 'fr' | 'en';
}

export const PAYS: Record<string, PaysConfig> = {
  Sénégal: {
    code: 'SN',
    villes: ['Dakar', 'Thiès', 'Mbour', 'Saint-Louis', 'Kaolack', 'Ziguinchor'],
    poids: 0.24,
    langue: 'fr',
  },
  "Côte d'Ivoire": {
    code: 'CI',
    villes: ['Abidjan', 'Bouaké', 'Yamoussoukro', 'San-Pédro', 'Korhogo'],
    poids: 0.18,
    langue: 'fr',
  },
  Mali: {
    code: 'ML',
    villes: ['Bamako', 'Sikasso', 'Ségou', 'Kayes', 'Mopti'],
    poids: 0.1,
    langue: 'fr',
  },
  Guinée: {
    code: 'GN',
    villes: ['Conakry', 'Kankan', 'Kindia', 'Labé', 'Nzérékoré'],
    poids: 0.09,
    langue: 'fr',
  },
  'Burkina Faso': {
    code: 'BF',
    villes: ['Ouagadougou', 'Bobo-Dioulasso', 'Koudougou', 'Ouahigouya'],
    poids: 0.09,
    langue: 'fr',
  },
  Bénin: {
    code: 'BJ',
    villes: ['Cotonou', 'Porto-Novo', 'Parakou', 'Abomey-Calavi'],
    poids: 0.07,
    langue: 'fr',
  },
  Togo: {
    code: 'TG',
    villes: ['Lomé', 'Sokodé', 'Kara', 'Atakpamé'],
    poids: 0.06,
    langue: 'fr',
  },
  Mauritanie: {
    code: 'MR',
    villes: ['Nouakchott', 'Nouadhibou', 'Rosso', 'Kaédi'],
    poids: 0.05,
    langue: 'fr',
  },
  Ghana: {
    code: 'GH',
    villes: ['Accra', 'Kumasi', 'Tema', 'Tamale', 'Takoradi'],
    poids: 0.08,
    langue: 'en',
  },
  Gambie: {
    code: 'GM',
    villes: ['Banjul', 'Serekunda', 'Brikama', 'Bakau'],
    poids: 0.04,
    langue: 'en',
  },
};

export const PAYS_LIST = Object.keys(PAYS);
export const PAYS_SET = new Set(PAYS_LIST);

export const TYPES_VEHICULE: Record<
  string,
  { capacite_kg: [number, number]; capacite_m3: [number, number] }
> = {
  Fourgon: { capacite_kg: [600, 1500], capacite_m3: [4, 12] },
  'Camion léger': { capacite_kg: [1500, 5000], capacite_m3: [12, 30] },
  'Camion porteur': { capacite_kg: [5000, 15000], capacite_m3: [30, 60] },
  'Semi-remorque': { capacite_kg: [15000, 30000], capacite_m3: [60, 100] },
};

export const MARQUES = [
  'Mercedes-Benz',
  'Renault Trucks',
  'MAN',
  'Iveco',
  'Isuzu',
  'Toyota',
  'Mitsubishi',
  'DAF',
  'Volvo',
];

export const STATUTS_CHAUFFEUR = ['Actif', 'Repos', 'Suspendu', 'Inactif'];
export const STATUTS_VEHICULE = ['Disponible', 'En mission', 'Maintenance', 'Inactif'];
export const STATUTS_EXPEDITION = ['Préparée', 'En transit', 'Livrée', 'Annulée'];
export const MOTIFS_ECHEC = [
  'Destinataire absent',
  'Adresse incorrecte',
  'Incident véhicule',
  'Marchandise refusée',
  'Accès impossible',
];
export const TYPES_MARCHANDISE = [
  'Agroalimentaire',
  'Textile',
  'Électronique',
  'Pharmaceutique',
  'Pièces détachées',
  'Documents',
  'Produits ménagers',
];

export const NOMS_PAR_PAYS: Record<string, { prenoms: string[]; noms: string[] }> = {
  Sénégal: {
    prenoms: [
      'Mamadou', 'Ibrahima', 'Cheikh', 'Abdoulaye', 'Amadou', 'Moussa', 'Ousmane',
      'Babacar', 'Malick', 'Fatou', 'Ndeye', 'Awa', 'Khady', 'Aminata', 'Aïssatou',
      'Mariama', 'Coumba', 'Seynabou',
    ],
    noms: [
      'Ndiaye', 'Diop', 'Ba', 'Diallo', 'Sow', 'Diouf', 'Gueye', 'Fall',
      'Faye', 'Sarr', 'Cissé', 'Seck', 'Niang', 'Thiam', 'Mbaye', 'Dieng',
    ],
  },
  "Côte d'Ivoire": {
    prenoms: [
      'Kouassi', 'Koffi', 'Yao', 'Adama', 'Moussa', 'Ibrahim', 'Mamadou',
      'Awa', 'Aminata', 'Aya', 'Akissi', 'Fatou', 'Mariam', 'Aïcha',
    ],
    noms: [
      'Koné', 'Kouassi', 'Yao', 'Ouattara', 'Coulibaly', 'Traoré',
      'Fofana', 'Bamba', 'Koffi', "N'Guessan", 'Kouamé', 'Touré',
    ],
  },
  Mali: {
    prenoms: [
      'Moussa', 'Adama', 'Mamadou', 'Ibrahim', 'Oumar', 'Bakary', 'Seydou',
      'Amadou', 'Aminata', 'Fatoumata', 'Aïssata', 'Kadiatou', 'Mariam', 'Oumou',
    ],
    noms: [
      'Traoré', 'Coulibaly', 'Keïta', 'Konaté', 'Diarra', 'Sidibé',
      'Touré', 'Camara', 'Dembélé', 'Sissoko', 'Cissé', 'Maïga',
    ],
  },
  Guinée: {
    prenoms: [
      'Mamadou', 'Alpha', 'Ibrahima', 'Moussa', 'Ousmane', 'Sékou', 'Aboubacar',
      'Fodé', 'Aïssatou', 'Kadiatou', 'Fatoumata', 'Mariama', 'Hawa', 'Aminata',
    ],
    noms: [
      'Diallo', 'Bah', 'Barry', 'Camara', 'Condé', 'Sylla',
      'Keïta', 'Touré', 'Soumah', 'Cissé', 'Kourouma', 'Traoré',
    ],
  },
  'Burkina Faso': {
    prenoms: [
      'Issa', 'Adama', 'Moussa', 'Ousmane', 'Abdoulaye', 'Ibrahim', 'Souleymane',
      'Aminata', 'Aïssata', 'Mariam', 'Fatimata', 'Safiatou', 'Rasmata',
    ],
    noms: [
      'Ouédraogo', 'Sawadogo', 'Traoré', 'Kaboré', 'Compaoré', 'Sanou',
      'Barry', 'Ilboudo', 'Zongo', 'Yaméogo', 'Somé', 'Bazié',
    ],
  },
  Bénin: {
    prenoms: [
      'Dossou', 'Arnaud', 'Boris', 'Romuald', 'Ibrahim', 'Moussa', 'Olivier',
      'Aïcha', 'Clarisse', 'Nadine', 'Grâce', 'Mariam', 'Aminata',
    ],
    noms: [
      'Dossou', 'Houénou', 'Hountondji', 'Adjovi', 'Soglo', 'Agossou',
      'Ahouansou', 'Kiki', 'Adéoti', 'Gbaguidi', 'Aïssi',
    ],
  },
  Togo: {
    prenoms: [
      'Kodjo', 'Kossi', 'Komlan', 'Koffi', 'Yao', 'Messan', 'Sena',
      'Afi', 'Ama', 'Akouvi', 'Dédé', 'Mawuli', 'Elikem',
    ],
    noms: [
      'Mensah', 'Agbodjan', 'Amouzou', 'Kpodo', 'Tchalla', 'Amegavi',
      'Koffi', 'Adjakpa', 'Dossou', 'Lawson', 'Gnofam',
    ],
  },
  Mauritanie: {
    prenoms: [
      'Mohamed', 'Ahmed', 'Sidi', 'Moustapha', 'Abdallahi', 'Cheikh',
      'Brahim', 'Mariam', 'Fatimetou', 'Aïcha', 'Khadijetou', 'Mintou',
    ],
    noms: [
      'Ould Ahmed', 'Ould Mohamed', 'Ould Cheikh', "Ould Sid'Ahmed",
      'Ould Abdallahi', 'Mint Ahmed', 'Mint Mohamed', 'Ba', 'Diallo', 'Kane',
    ],
  },
  Ghana: {
    prenoms: [
      'Kwame', 'Kofi', 'Kwabena', 'Yaw', 'Kojo', 'Kwaku',
      'Ama', 'Akosua', 'Abena', 'Yaa', 'Adwoa', 'Afia', 'Esi',
    ],
    noms: [
      'Mensah', 'Owusu', 'Boateng', 'Asante', 'Osei', 'Agyeman',
      'Addo', 'Appiah', 'Acheampong', 'Nkrumah', 'Ankrah', 'Adjei',
    ],
  },
  Gambie: {
    prenoms: [
      'Lamin', 'Ousman', 'Modou', 'Ebrima', 'Mamadou', 'Bakary', 'Alieu',
      'Fatou', 'Mariama', 'Awa', 'Isatou', 'Binta', 'Haddy',
    ],
    noms: [
      'Jallow', 'Ceesay', 'Touray', 'Camara', 'Darboe', 'Sanyang',
      'Njie', 'Bojang', 'Sonko', 'Bah', 'Sanneh', 'Jawara',
    ],
  },
};

export const SCALE_PRESETS: Record<ScalePreset['id'], ScalePreset> = {
  small: {
    id: 'small',
    label: 'Rapide (500 exp.)',
    description: '100 chauffeurs · 80 véhicules · 40 entrepôts · 500 expéditions',
    chauffeurs: 100,
    vehicules: 80,
    entrepots: 40,
    expeditions: 500,
  },
  standard: {
    id: 'standard',
    label: 'Standard (2 500 exp.)',
    description: '250 chauffeurs · 200 véhicules · 60 entrepôts · 2 500 expéditions',
    chauffeurs: 250,
    vehicules: 200,
    entrepots: 60,
    expeditions: 2500,
  },
  large: {
    id: 'large',
    label: 'Étendu (10 000 exp.)',
    description: '500 chauffeurs · 400 véhicules · 100 entrepôts · 10 000 expéditions',
    chauffeurs: 500,
    vehicules: 400,
    entrepots: 100,
    expeditions: 10000,
  },
};

export const PRODUCTION_TARGETS = {
  bronze: {
    CHAUFFEURS: 10_000,
    VEHICULES: 8_000,
    ENTREPOTS: 200,
    EXPEDITIONS: 1_000_000,
    LIVRAISONS: 1_000_000,
  },
  silver: {
    CHAUFFEURS: 10_000,
    VEHICULES: 8_000,
    ENTREPOTS: 200,
    EXPEDITIONS: 1_000_000,
    LIVRAISONS: 1_000_000,
  },
  gold: {
    DIM_PAYS: 10,
    DIM_CHAUFFEUR: 10_000,
    DIM_VEHICULE: 8_000,
    DIM_ENTREPOT: 200,
    FACT_EXPEDITION: 1_000_000,
    FACT_LIVRAISON: 1_000_000,
    KPI_GLOBAL: 1,
    KPI_PAYS: 10,
    KPI_ENTREPOTS: 200,
  },
};
