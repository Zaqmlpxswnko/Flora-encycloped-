import { BookOpen } from 'lucide-react';
import { LightingPreset } from '../data/types';

interface TopBarProps {
  lightingPreset: LightingPreset;
  savedCount: number;
  activeNav: 'specimen' | 'care' | 'taxonomy' | 'saved';
  onSelectSpecimenView: () => void;
  onOpenCare: () => void;
  onOpenTaxonomy: () => void;
  onOpenSaved: () => void;
  onOpenCatalog: () => void;
}

export function TopBar({
  lightingPreset,
  savedCount,
  activeNav,
  onSelectSpecimenView,
  onOpenCare,
  onOpenTaxonomy,
  onOpenSaved,
  onOpenCatalog,
}: TopBarProps) {
  const isDark = lightingPreset === 'dusk';

  const headerClass = isDark
    ? 'bg-[#1c211f]/92 border-white/10 text-[#f2f0e8]'
    : 'bg-[#f7f4ed]/92 border-[#d5d0c3] text-[#1f241e]';

  const navLinkClass = (active: boolean) =>
    isDark
      ? active
        ? 'text-white border-b border-[#8cb8a2] pb-0.5'
        : 'text-[#c2ccc6] hover:text-white border-b border-transparent pb-0.5'
      : active
        ? 'text-[#1f4e3d] border-b border-[#1f4e3d] pb-0.5'
        : 'text-[#535b50] hover:text-[#1f241e] border-b border-transparent pb-0.5';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-30 flex h-14 items-center justify-between gap-4 border-b px-4 sm:gap-8 sm:px-6 transition-colors duration-200 ${headerClass}`}
    >
      {/* Zone 1: Single-line display wordmark */}
      <button
        type="button"
        onClick={onSelectSpecimenView}
        className="font-serif text-xl font-semibold tracking-tight whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 text-inherit"
      >
        Flora Arcana
      </button>

      {/* Zone 2: Concise single-line navigation links */}
      <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium">
        <button
          type="button"
          onClick={onSelectSpecimenView}
          className={`whitespace-nowrap shrink-0 cursor-pointer bg-transparent transition-colors ${navLinkClass(activeNav === 'specimen')}`}
        >
          Specimen
        </button>
        <button
          type="button"
          onClick={onOpenCare}
          className={`whitespace-nowrap shrink-0 cursor-pointer bg-transparent transition-colors ${navLinkClass(activeNav === 'care')}`}
        >
          Care Guide
        </button>
        <button
          type="button"
          onClick={onOpenTaxonomy}
          className={`whitespace-nowrap shrink-0 cursor-pointer bg-transparent transition-colors ${navLinkClass(activeNav === 'taxonomy')}`}
        >
          Taxonomy
        </button>
        <button
          type="button"
          onClick={onOpenSaved}
          className={`whitespace-nowrap shrink-0 cursor-pointer bg-transparent transition-colors ${navLinkClass(activeNav === 'saved')}`}
        >
          {savedCount > 0 ? `Saved (${savedCount})` : 'Saved'}
        </button>
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenCatalog}
          className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            isDark
              ? 'bg-[#e8ece6] text-[#18241e] hover:bg-white'
              : 'bg-[#1f4e3d] text-[#faf8f3] hover:bg-[#163b2d]'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Browse 5,000</span>
        </button>
      </div>
    </header>
  );
}
