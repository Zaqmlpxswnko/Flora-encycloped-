import { DIFFICULTY_RANK, FilterState, PlantSpecimen } from './types';

export const DEFAULT_FILTER_STATE: FilterState = {
  query: '',
  group: 'All',
  status: 'All',
  difficulty: 'All',
  light: 'All',
  region: 'All',
  savedOnly: false,
  sortBy: 'rarity',
};

export function filterAndSortPlants(
  catalog: PlantSpecimen[],
  filters: FilterState,
  savedIds: Set<string>,
): PlantSpecimen[] {
  const q = filters.query.trim().toLowerCase();
  const hasQuery = q.length > 0;

  const filtered = catalog.filter((plant) => {
    if (filters.savedOnly && !savedIds.has(plant.id)) return false;
    if (filters.group !== 'All' && plant.group !== filters.group) return false;
    if (filters.status !== 'All' && plant.conservationStatus !== filters.status) return false;
    if (filters.difficulty !== 'All' && plant.care.difficulty !== filters.difficulty) return false;
    if (filters.light !== 'All' && plant.care.light !== filters.light) return false;
    if (filters.region !== 'All' && plant.nativeRegion !== filters.region) return false;

    if (hasQuery) {
      const hay =
        `${plant.scientificName} ${plant.commonName} ${plant.taxonomy.family} ${plant.taxonomy.genus} ${plant.taxonomy.order} ${plant.nativeRegion} ${plant.group} ${plant.conservationStatus}`.toLowerCase();
      const terms = q.split(/\s+/);
      for (const term of terms) {
        if (!hay.includes(term)) return false;
      }
    }

    return true;
  });

  switch (filters.sortBy) {
    case 'scientific':
      filtered.sort((a, b) => a.scientificName.localeCompare(b.scientificName));
      break;
    case 'common':
      filtered.sort((a, b) => a.commonName.localeCompare(b.commonName));
      break;
    case 'difficulty':
      filtered.sort((a, b) => DIFFICULTY_RANK[b.care.difficulty] - DIFFICULTY_RANK[a.care.difficulty] || b.rarityScore - a.rarityScore);
      break;
    case 'year':
      filtered.sort((a, b) => a.taxonomy.yearDescribed - b.taxonomy.yearDescribed || a.scientificName.localeCompare(b.scientificName));
      break;
    case 'rarity':
    default:
      filtered.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.rarityScore - a.rarityScore || a.catalogNumber - b.catalogNumber);
      break;
  }

  return filtered;
}

export function paginatePlants(
  list: PlantSpecimen[],
  page: number,
  pageSize: number,
): { items: PlantSpecimen[]; totalPages: number; currentPage: number } {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(list.length / safeSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * safeSize;
  return {
    items: list.slice(start, start + safeSize),
    totalPages,
    currentPage,
  };
}

export function hasActiveFilters(filters: FilterState): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.group !== 'All' ||
    filters.status !== 'All' ||
    filters.difficulty !== 'All' ||
    filters.light !== 'All' ||
    filters.region !== 'All' ||
    filters.savedOnly
  );
}
