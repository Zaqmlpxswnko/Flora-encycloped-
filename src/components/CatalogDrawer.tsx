import { useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CONSERVATION_COLORS,
  CONSERVATION_LABELS,
  ConservationStatus,
  DifficultyLevel,
  FilterState,
  LightLevel,
  LightingPreset,
  PLANT_GROUPS,
  PlantGroup,
  PlantSpecimen,
} from '../data/types';
import { hasActiveFilters } from '../data/plantFilters';

interface CatalogDrawerProps {
  open: boolean;
  onClose: () => void;
  lightingPreset: LightingPreset;
  filters: FilterState;
  onUpdateFilters: (patch: Partial<FilterState>) => void;
  onResetFilters: () => void;
  regions: string[];
  totalMatches: number;
  items: PlantSpecimen[];
  currentPage: number;
  totalPages: number;
  onChangePage: (page: number) => void;
  selectedId: string;
  savedIds: Set<string>;
  onSelectSpecimen: (specimen: PlantSpecimen) => void;
}

const STATUS_OPTIONS: Array<ConservationStatus | 'All'> = [
  'All', 'EW', 'CR', 'EN', 'VU', 'NT', 'LC', 'DD',
];

const DIFFICULTY_OPTIONS: Array<DifficultyLevel | 'All'> = [
  'All', 'Novice', 'Intermediate', 'Advanced', 'Expert',
];

const LIGHT_OPTIONS: Array<LightLevel | 'All'> = [
  'All', 'Full Sun', 'Bright Indirect', 'Filtered Shade', 'Deep Shade',
];

export function CatalogDrawer({
  open,
  onClose,
  lightingPreset,
  filters,
  onUpdateFilters,
  onResetFilters,
  regions,
  totalMatches,
  items,
  currentPage,
  totalPages,
  onChangePage,
  selectedId,
  savedIds,
  onSelectSpecimen,
}: CatalogDrawerProps) {
  const [showFilters, setShowFilters] = useState(false);

  if (!open) return null;

  const isDark = lightingPreset === 'dusk';
  const activeFilterCount = hasActiveFilters(filters);

  const panelClass = isDark
    ? 'bg-[#1c211f] border-white/12 text-[#f2f0e8]'
    : 'bg-[#faf8f3] border-[#d5d0c3] text-[#1f241e]';
  const mutedClass = isDark ? 'text-[#a8b3ac]' : 'text-[#5a6256]';
  const borderClass = isDark ? 'border-white/10' : 'border-[#e0dbd0]';
  const inputClass = isDark
    ? 'bg-[#262e2b] border-white/15 text-[#f2f0e8] placeholder:text-[#8e9992]'
    : 'bg-[#f3efe6] border-[#cfc9bb] text-[#1f241e] placeholder:text-[#757c70]';

  return (
    <aside
      aria-label="Rare plant catalog"
      className={`fixed top-14 bottom-0 left-0 z-40 flex w-full max-w-[420px] flex-col border-r shadow-lg transition-colors duration-200 ${panelClass}`}
    >
      {/* Header */}
      <div className={`flex items-center justify-between border-b px-5 py-3.5 ${borderClass}`}>
        <div>
          <h2 className="font-serif text-xl font-semibold leading-tight">
            Botanical Index
          </h2>
          <p className={`font-mono text-[11px] tabular-nums ${mutedClass}`}>
            {totalMatches.toLocaleString()} species matched
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close catalog"
          className={`inline-flex h-8 w-8 items-center justify-center rounded-md cursor-pointer transition-colors ${
            isDark ? 'hover:bg-white/10' : 'hover:bg-[#eae5d9]'
          }`}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Search + Filter toggle */}
      <div className={`space-y-2.5 border-b px-5 py-3 ${borderClass}`}>
        <div className="relative flex items-center">
          <label htmlFor="catalog-search" className="sr-only">
            Search 5,000 rare plants
          </label>
          <Search
            className={`pointer-events-none absolute left-3 h-4 w-4 ${mutedClass}`}
            aria-hidden="true"
          />
          <input
            id="catalog-search"
            type="text"
            inputMode="search"
            role="searchbox"
            value={filters.query}
            onChange={(e) => onUpdateFilters({ query: e.target.value })}
            placeholder="Search genus, species, family, region..."
            className={`h-9 w-full rounded-md border pl-9 pr-8 text-sm outline-none focus:border-[#1f4e3d] ${inputClass}`}
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ query: '' })}
              aria-label="Clear search"
              className={`absolute right-2 rounded p-1 cursor-pointer ${mutedClass} hover:opacity-80`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                showFilters
                  ? isDark
                    ? 'border-[#8cb8a2] bg-[#2a3832] text-white'
                    : 'border-[#1f4e3d] bg-[#1f4e3d] text-[#faf8f3]'
                  : `${inputClass}`
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filters</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateFilters({ savedOnly: !filters.savedOnly })}
              aria-pressed={filters.savedOnly}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                filters.savedOnly
                  ? isDark
                    ? 'border-[#8cb8a2] bg-[#2a3832] text-white'
                    : 'border-[#1f4e3d] bg-[#1f4e3d] text-[#faf8f3]'
                  : `${inputClass}`
              }`}
            >
              <Bookmark
                className="h-3.5 w-3.5"
                fill={filters.savedOnly ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>Saved</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="catalog-sort" className="sr-only">
              Sort species
            </label>
            <select
              id="catalog-sort"
              value={filters.sortBy}
              onChange={(e) =>
                onUpdateFilters({ sortBy: e.target.value as FilterState['sortBy'] })
              }
              className={`h-8 rounded-md border px-2 text-xs outline-none cursor-pointer ${inputClass}`}
            >
              <option value="rarity">Sort: Rarity</option>
              <option value="scientific">Sort: Latin A–Z</option>
              <option value="common">Sort: Common A–Z</option>
              <option value="difficulty">Sort: Difficulty</option>
              <option value="year">Sort: Year Described</option>
            </select>
          </div>
        </div>

        {/* Expandable Filter Grid */}
        {showFilters && (
          <div className="grid grid-cols-2 gap-2 pt-1.5">
            <div>
              <label htmlFor="filter-group" className={`mb-1 block text-[11px] font-medium ${mutedClass}`}>
                Group
              </label>
              <select
                id="filter-group"
                value={filters.group}
                onChange={(e) =>
                  onUpdateFilters({ group: e.target.value as PlantGroup | 'All' })
                }
                className={`h-8 w-full rounded-md border px-2 text-xs cursor-pointer ${inputClass}`}
              >
                <option value="All">All Groups</option>
                {PLANT_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-status" className={`mb-1 block text-[11px] font-medium ${mutedClass}`}>
                Conservation
              </label>
              <select
                id="filter-status"
                value={filters.status}
                onChange={(e) =>
                  onUpdateFilters({ status: e.target.value as ConservationStatus | 'All' })
                }
                className={`h-8 w-full rounded-md border px-2 text-xs cursor-pointer ${inputClass}`}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s === 'All' ? 'All Statuses' : `${s} — ${CONSERVATION_LABELS[s]}`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-difficulty" className={`mb-1 block text-[11px] font-medium ${mutedClass}`}>
                Care Level
              </label>
              <select
                id="filter-difficulty"
                value={filters.difficulty}
                onChange={(e) =>
                  onUpdateFilters({ difficulty: e.target.value as DifficultyLevel | 'All' })
                }
                className={`h-8 w-full rounded-md border px-2 text-xs cursor-pointer ${inputClass}`}
              >
                {DIFFICULTY_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d === 'All' ? 'All Levels' : d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-light" className={`mb-1 block text-[11px] font-medium ${mutedClass}`}>
                Light
              </label>
              <select
                id="filter-light"
                value={filters.light}
                onChange={(e) =>
                  onUpdateFilters({ light: e.target.value as LightLevel | 'All' })
                }
                className={`h-8 w-full rounded-md border px-2 text-xs cursor-pointer ${inputClass}`}
              >
                {LIGHT_OPTIONS.map((l) => (
                  <option key={l} value={l}>
                    {l === 'All' ? 'All Light' : l}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 flex items-end gap-2">
              <div className="flex-1">
                <label htmlFor="filter-region" className={`mb-1 block text-[11px] font-medium ${mutedClass}`}>
                  Native Region
                </label>
                <select
                  id="filter-region"
                  value={filters.region}
                  onChange={(e) => onUpdateFilters({ region: e.target.value })}
                  className={`h-8 w-full rounded-md border px-2 text-xs cursor-pointer ${inputClass}`}
                >
                  <option value="All">All Regions</option>
                  {regions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              {activeFilterCount && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className={`h-8 rounded-md px-2.5 text-xs font-medium whitespace-nowrap cursor-pointer underline underline-offset-2 ${mutedClass}`}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Results List */}
      <div className="flora-scroll flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <p className="font-serif text-xl font-medium">No matching species</p>
            <p className={`mt-1 text-xs ${mutedClass}`}>
              Adjust your search terms or clear active botanical filters.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 rounded-md bg-[#1f4e3d] px-4 py-2 text-xs font-medium text-[#faf8f3] cursor-pointer hover:bg-[#163b2d]"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <ul role="listbox" aria-label="Matching plant species" className={`divide-y ${borderClass}`}>
            {items.map((plant) => {
              const isSelected = plant.id === selectedId;
              const isBookmarked = savedIds.has(plant.id);
              return (
                <li key={plant.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => onSelectSpecimen(plant)}
                    className={`flex w-full items-start justify-between gap-3 px-5 py-3 text-left cursor-pointer transition-colors ${
                      isSelected
                        ? isDark
                          ? 'bg-[#2a3832]'
                          : 'bg-[#ebe6d9]'
                        : isDark
                          ? 'hover:bg-white/5'
                          : 'hover:bg-[#f3efe6]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="font-serif text-base font-semibold italic truncate">
                          {plant.scientificName}
                        </span>
                        <span className={`font-mono text-[10px] tabular-nums shrink-0 ${mutedClass}`}>
                          #{String(plant.catalogNumber).padStart(4, '0')}
                        </span>
                      </div>
                      <p className={`truncate text-xs ${isDark ? 'text-[#d2dbd5]' : 'text-[#394137]'}`}>
                        {plant.commonName}
                      </p>
                      <div className={`mt-1 flex items-center gap-1.5 text-[11px] truncate ${mutedClass}`}>
                        <span>{plant.taxonomy.family}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className="font-mono font-medium"
                          style={{
                            color: isDark ? '#e6c88a' : CONSERVATION_COLORS[plant.conservationStatus],
                          }}
                        >
                          {plant.conservationStatus}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{plant.nativeRegion}</span>
                      </div>
                    </div>

                    {isBookmarked && (
                      <Bookmark
                        className={`mt-1 h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#9ac7b0]' : 'text-[#1f4e3d]'}`}
                        fill="currentColor"
                        aria-label="Saved"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Pagination Footer */}
      <div className={`flex items-center justify-between border-t px-5 py-2.5 text-xs ${borderClass}`}>
        <button
          type="button"
          onClick={() => onChangePage(currentPage - 1)}
          disabled={currentPage <= 1}
          className={`inline-flex items-center gap-1 rounded px-2 py-1 font-medium cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
            isDark ? 'hover:bg-white/10' : 'hover:bg-[#eae5d9]'
          }`}
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Prev</span>
        </button>

        <span className={`font-mono text-[11px] tabular-nums ${mutedClass}`}>
          Page {currentPage} of {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onChangePage(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className={`inline-flex items-center gap-1 rounded px-2 py-1 font-medium cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
            isDark ? 'hover:bg-white/10' : 'hover:bg-[#eae5d9]'
          }`}
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
