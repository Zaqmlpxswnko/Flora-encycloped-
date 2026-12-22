import { Bookmark, X } from 'lucide-react';
import {
  CONSERVATION_COLORS,
  CONSERVATION_LABELS,
  LightingPreset,
  PlantSpecimen,
} from '../data/types';

export type SpecimenTab = 'care' | 'taxonomy' | 'ecology';

interface SpecimenDrawerProps {
  open: boolean;
  onClose: () => void;
  tab: SpecimenTab;
  onTabChange: (tab: SpecimenTab) => void;
  specimen: PlantSpecimen;
  lightingPreset: LightingPreset;
  isSaved: boolean;
  onToggleSave: () => void;
}

export function SpecimenDrawer({
  open,
  onClose,
  tab,
  onTabChange,
  specimen,
  lightingPreset,
  isSaved,
  onToggleSave,
}: SpecimenDrawerProps) {
  if (!open) return null;

  const isDark = lightingPreset === 'dusk';

  const panelClass = isDark
    ? 'bg-[#1c211f] border-white/12 text-[#f2f0e8]'
    : 'bg-[#faf8f3] border-[#d5d0c3] text-[#1f241e]';
  const mutedClass = isDark ? 'text-[#a8b3ac]' : 'text-[#5a6256]';
  const borderClass = isDark ? 'border-white/10' : 'border-[#e0dbd0]';

  const tabClass = (active: boolean) =>
    isDark
      ? active
        ? 'border-b-2 border-[#9ac7b0] text-white'
        : 'border-b-2 border-transparent text-[#a8b3ac] hover:text-white'
      : active
        ? 'border-b-2 border-[#1f4e3d] text-[#1f4e3d]'
        : 'border-b-2 border-transparent text-[#5a6256] hover:text-[#1f241e]';

  const taxonomyRows = [
    { rank: 'Kingdom', value: specimen.taxonomy.kingdom },
    { rank: 'Clade', value: specimen.taxonomy.clade },
    { rank: 'Order', value: specimen.taxonomy.order },
    { rank: 'Family', value: specimen.taxonomy.family },
    { rank: 'Subfamily', value: specimen.taxonomy.subfamily },
    { rank: 'Genus', value: specimen.taxonomy.genus, italic: true },
    { rank: 'Species', value: specimen.taxonomy.species, italic: true },
    { rank: 'Authority', value: specimen.taxonomy.authority },
    { rank: 'Described', value: String(specimen.taxonomy.yearDescribed), mono: true },
    { rank: 'Growth Habit', value: specimen.taxonomy.growthHabit },
  ];

  const careRows = [
    { label: 'Light', value: `${specimen.care.light} — ${specimen.care.lightDetail}` },
    { label: 'Watering', value: `${specimen.care.water} (approx. every ${specimen.care.waterFrequencyDays} day${specimen.care.waterFrequencyDays === 1 ? '' : 's'})` },
    { label: 'Humidity', value: specimen.care.humidityPercent },
    { label: 'Temperature', value: `${specimen.care.temperatureC} (${specimen.care.temperatureF})` },
    { label: 'Substrate', value: specimen.care.soilMix },
    { label: 'Fertilizer', value: specimen.care.fertilizer },
    { label: 'Propagation', value: specimen.care.propagation },
    { label: 'Repotting', value: specimen.care.repotting },
    { label: 'Toxicity', value: specimen.care.toxicity },
    { label: 'Seasonal Note', value: specimen.care.seasonalNote },
  ];

  return (
    <aside
      aria-label="Specimen care and classification"
      className={`fixed top-14 bottom-0 right-0 z-40 flex w-full max-w-[400px] flex-col border-l shadow-lg transition-colors duration-200 ${panelClass}`}
    >
      {/* Header */}
      <div className={`border-b px-5 pt-4 pb-3 ${borderClass}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className={`font-mono text-[11px] tabular-nums ${mutedClass}`}>
              Plate #{String(specimen.catalogNumber).padStart(4, '0')} · {specimen.group}
            </div>
            <h2 className="mt-0.5 font-serif text-2xl font-semibold italic leading-tight">
              {specimen.scientificName}
            </h2>
            <p className={`text-sm ${isDark ? 'text-[#d2dbd5]' : 'text-[#394137]'}`}>
              {specimen.commonName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close specimen details"
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md cursor-pointer transition-colors ${
              isDark ? 'hover:bg-white/10' : 'hover:bg-[#eae5d9]'
            }`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Unboxed metadata row */}
        <div className={`mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${mutedClass}`}>
          <span
            className="font-medium"
            style={{
              color: isDark ? '#e6c88a' : CONSERVATION_COLORS[specimen.conservationStatus],
            }}
          >
            {CONSERVATION_LABELS[specimen.conservationStatus]} ({specimen.conservationStatus})
          </span>
          <span aria-hidden="true">·</span>
          <span>{specimen.care.difficulty} care</span>
          <span aria-hidden="true">·</span>
          <span>{specimen.nativeRegion}</span>
        </div>

        {/* Tabs */}
        <div role="tablist" aria-label="Specimen dossier sections" className={`mt-4 -mb-3 flex gap-5 border-b ${borderClass}`}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'care'}
            onClick={() => onTabChange('care')}
            className={`pb-2 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${tabClass(tab === 'care')}`}
          >
            Care Guide
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'taxonomy'}
            onClick={() => onTabChange('taxonomy')}
            className={`pb-2 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${tabClass(tab === 'taxonomy')}`}
          >
            Classification
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'ecology'}
            onClick={() => onTabChange('ecology')}
            className={`pb-2 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${tabClass(tab === 'ecology')}`}
          >
            Habitat & Notes
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flora-scroll flex-1 overflow-y-auto px-5 py-4">
        {tab === 'care' && (
          <div>
            <p className={`mb-4 text-xs leading-relaxed ${isDark ? 'text-[#cfd8d2]' : 'text-[#394137]'}`}>
              {specimen.description}
            </p>
            <dl className={`divide-y ${borderClass}`}>
              {careRows.map((row) => (
                <div key={row.label} className="py-2.5">
                  <dt className={`text-[11px] font-medium ${mutedClass}`}>{row.label}</dt>
                  <dd className="mt-0.5 text-sm leading-snug">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {tab === 'taxonomy' && (
          <div>
            <p className={`mb-3 text-xs leading-relaxed ${mutedClass}`}>
              Accepted botanical classification and nomenclatural record.
            </p>
            <dl className={`divide-y ${borderClass}`}>
              {taxonomyRows.map((row) => (
                <div key={row.rank} className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className={`text-xs shrink-0 ${mutedClass}`}>{row.rank}</dt>
                  <dd
                    className={`text-right text-sm font-medium ${row.italic ? 'font-serif text-base italic' : ''} ${row.mono ? 'font-mono tabular-nums text-xs' : ''}`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            {specimen.taxonomy.synonyms.length > 0 && (
              <div className={`mt-4 border-t pt-3 ${borderClass}`}>
                <h3 className={`text-[11px] font-medium ${mutedClass}`}>Historical Synonyms</h3>
                <p className="mt-1 font-serif text-sm italic">
                  {specimen.taxonomy.synonyms.join(', ')}
                </p>
              </div>
            )}
          </div>
        )}

        {tab === 'ecology' && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed">{specimen.description}</p>
            <dl className={`divide-y border-t border-b ${borderClass}`}>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className={`text-xs ${mutedClass}`}>Native Region</dt>
                <dd className="text-right text-sm font-medium">{specimen.nativeRegion}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className={`text-xs ${mutedClass}`}>Habitat</dt>
                <dd className="text-right text-sm font-medium">{specimen.habitat}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className={`text-xs ${mutedClass}`}>Elevation</dt>
                <dd className="text-right font-mono text-xs tabular-nums">{specimen.elevationM}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className={`text-xs ${mutedClass}`}>Rarity Index</dt>
                <dd className="text-right font-mono text-xs tabular-nums">{specimen.rarityScore} / 100</dd>
              </div>
            </dl>
            <div>
              <h3 className={`text-[11px] font-medium ${mutedClass}`}>Curator Notes</h3>
              <p className="mt-1 text-sm leading-relaxed">{specimen.notes}</p>
            </div>
          </div>
        )}
      </div>

      {/* Footer Bookmark CTA */}
      <div className={`border-t px-5 py-3 ${borderClass}`}>
        <button
          type="button"
          onClick={onToggleSave}
          className={`flex w-full items-center justify-center gap-2 rounded-md px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
            isSaved
              ? isDark
                ? 'bg-[#2a3832] text-white hover:bg-[#33453d]'
                : 'bg-[#eae5d9] text-[#1f241e] hover:bg-[#e0dad0]'
              : isDark
                ? 'bg-[#e8ece6] text-[#18241e] hover:bg-white'
                : 'bg-[#1f4e3d] text-[#faf8f3] hover:bg-[#163b2d]'
          }`}
        >
          <Bookmark
            className="h-3.5 w-3.5"
            fill={isSaved ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          <span>{isSaved ? 'Saved to Collection' : 'Save Specimen'}</span>
        </button>
      </div>
    </aside>
  );
}
