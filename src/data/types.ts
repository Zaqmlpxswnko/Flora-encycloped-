export type ConservationStatus = 'EW' | 'CR' | 'EN' | 'VU' | 'NT' | 'LC' | 'DD';

export type PlantMorphologyType =
  | 'pitcher'
  | 'aroid'
  | 'orchid'
  | 'rosette'
  | 'caudex'
  | 'cactus'
  | 'succulent'
  | 'fern'
  | 'tree'
  | 'aquatic'
  | 'titan';

export type PlantGroup =
  | 'Carnivorous'
  | 'Aroids'
  | 'Orchids'
  | 'Bromeliads'
  | 'Caudiciforms'
  | 'Cacti'
  | 'Succulents'
  | 'Ferns & Cycads'
  | 'Rare Trees'
  | 'Aquatic Flora'
  | 'Giant Blooms';

export type DifficultyLevel = 'Novice' | 'Intermediate' | 'Advanced' | 'Expert';

export type LightLevel = 'Full Sun' | 'Bright Indirect' | 'Filtered Shade' | 'Deep Shade';

export type PotStyle =
  | 'terracotta'
  | 'limestone'
  | 'celadon'
  | 'basalt'
  | 'cedar_mount'
  | 'water_basin';

export type CameraPreset = 'three_quarter' | 'top' | 'side' | 'detail';

export type LightingPreset = 'daylight' | 'conservatory' | 'dusk';

export interface TaxonomyData {
  kingdom: string;
  clade: string;
  order: string;
  family: string;
  subfamily: string;
  genus: string;
  species: string;
  authority: string;
  yearDescribed: number;
  synonyms: string[];
  growthHabit: string;
}

export interface CareInstructions {
  light: LightLevel;
  lightDetail: string;
  water: string;
  waterFrequencyDays: number;
  humidityPercent: string;
  temperatureC: string;
  temperatureF: string;
  soilMix: string;
  fertilizer: string;
  propagation: string;
  repotting: string;
  toxicity: string;
  difficulty: DifficultyLevel;
  seasonalNote: string;
}

export interface PlantMorphology {
  type: PlantMorphologyType;
  seed: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  bloomColor: string;
  stemColor: string;
  pattern: 'solid' | 'veined' | 'variegated' | 'spotted' | 'striped' | 'velvet';
  leafCount: number;
  heightScale: number;
  spreadScale: number;
  hasBloom: boolean;
  potStyle: PotStyle;
  fenestrations?: number;
}

export interface PlantSpecimen {
  id: string;
  catalogNumber: number;
  commonName: string;
  scientificName: string;
  group: PlantGroup;
  conservationStatus: ConservationStatus;
  rarityScore: number; // 1 (uncommon) to 100 (extinct in wild / single specimen)
  nativeRegion: string;
  habitat: string;
  elevationM: string;
  description: string;
  notes: string;
  taxonomy: TaxonomyData;
  care: CareInstructions;
  morphology: PlantMorphology;
  featured?: boolean;
}

export interface FilterState {
  query: string;
  group: PlantGroup | 'All';
  status: ConservationStatus | 'All';
  difficulty: DifficultyLevel | 'All';
  light: LightLevel | 'All';
  region: string;
  savedOnly: boolean;
  sortBy: 'rarity' | 'scientific' | 'common' | 'difficulty' | 'year';
}

export const CONSERVATION_LABELS: Record<ConservationStatus, string> = {
  EW: 'Extinct in Wild',
  CR: 'Critically Endangered',
  EN: 'Endangered',
  VU: 'Vulnerable',
  NT: 'Near Threatened',
  LC: 'Least Concern',
  DD: 'Data Deficient',
};

export const CONSERVATION_COLORS: Record<ConservationStatus, string> = {
  EW: '#4a1d32',
  CR: '#8b2626',
  EN: '#a0451c',
  VU: '#8a6213',
  NT: '#3c6244',
  LC: '#465850',
  DD: '#5d5f63',
};

export const DIFFICULTY_RANK: Record<DifficultyLevel, number> = {
  Novice: 1,
  Intermediate: 2,
  Advanced: 3,
  Expert: 4,
};

export const PLANT_GROUPS: PlantGroup[] = [
  'Carnivorous',
  'Aroids',
  'Orchids',
  'Bromeliads',
  'Caudiciforms',
  'Cacti',
  'Succulents',
  'Ferns & Cycads',
  'Rare Trees',
  'Aquatic Flora',
  'Giant Blooms',
];
