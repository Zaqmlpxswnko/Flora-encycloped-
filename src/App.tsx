import { useCallback, useEffect, useMemo, useState } from 'react';
import { CatalogDrawer } from './components/CatalogDrawer';
import { ControlDock } from './components/ControlDock';
import { PlantViewport } from './components/PlantViewport';
import { SpecimenDrawer, SpecimenTab } from './components/SpecimenDrawer';
import { TopBar } from './components/TopBar';
import {
  getPlantCatalog,
  getUniqueRegions,
} from './data/plantCatalog';
import {
  DEFAULT_FILTER_STATE,
  filterAndSortPlants,
  paginatePlants,
} from './data/plantFilters';
import {
  CameraPreset,
  CONSERVATION_COLORS,
  CONSERVATION_LABELS,
  FilterState,
  LightingPreset,
  PlantSpecimen,
} from './data/types';

const SAVED_STORAGE_KEY = 'flora_arcana_saved_v1';
const PAGE_SIZE = 50;

function loadSavedIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

export default function App() {
  const catalog = useMemo(() => getPlantCatalog(), []);
  const regions = useMemo(() => getUniqueRegions(catalog), [catalog]);

  const [selectedId, setSelectedId] = useState<string>(catalog[0].id);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTER_STATE);
  const [page, setPage] = useState<number>(1);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => loadSavedIds());

  const [catalogOpen, setCatalogOpen] = useState<boolean>(false);
  const [detailsOpen, setDetailsOpen] = useState<boolean>(false);
  const [detailsTab, setDetailsTab] = useState<SpecimenTab>('care');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('three_quarter');
  const [cameraPresetTick, setCameraPresetTick] = useState<number>(0);
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('daylight');
  const [autoRotate, setAutoRotate] = useState<boolean>(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(Array.from(savedIds)));
    } catch {
      // ignore storage errors
    }
  }, [savedIds]);

  const filteredList = useMemo(
    () => filterAndSortPlants(catalog, filters, savedIds),
    [catalog, filters, savedIds],
  );

  const { items: pageItems, currentPage, totalPages } = useMemo(
    () => paginatePlants(filteredList, page, PAGE_SIZE),
    [filteredList, page],
  );

  const selectedSpecimen: PlantSpecimen = useMemo(
    () => catalog.find((p) => p.id === selectedId) ?? catalog[0],
    [catalog, selectedId],
  );

  const handleUpdateFilters = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTER_STATE);
    setPage(1);
  }, []);

  const handleSelectSpecimen = useCallback((specimen: PlantSpecimen) => {
    setSelectedId(specimen.id);
    // On narrow mobile screens close catalog overlay so user immediately sees 3D plant
    if (window.innerWidth < 768) {
      setCatalogOpen(false);
    }
  }, []);

  const handleToggleSave = useCallback((id: string) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleStepSpecimen = useCallback(
    (delta: number) => {
      const sourceList = filteredList.length > 0 ? filteredList : catalog;
      const idx = sourceList.findIndex((p) => p.id === selectedId);
      const nextIdx =
        idx === -1
          ? 0
          : (idx + delta + sourceList.length) % sourceList.length;
      setSelectedId(sourceList[nextIdx].id);
    },
    [catalog, filteredList, selectedId],
  );

  const triggerCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraPresetTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((v) => !v);
      } else if (e.key === 'Escape') {
        setCatalogOpen(false);
        setDetailsOpen(false);
      } else if (e.key === 'ArrowRight') {
        handleStepSpecimen(1);
      } else if (e.key === 'ArrowLeft') {
        handleStepSpecimen(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStepSpecimen]);

  const isDark = lightingPreset === 'dusk';
  const activeNav = catalogOpen && filters.savedOnly
    ? 'saved'
    : detailsOpen
      ? detailsTab === 'taxonomy'
        ? 'taxonomy'
        : 'care'
      : 'specimen';

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden select-none transition-colors duration-200 ${
        isDark ? 'bg-[#232826] text-[#f2f0e8]' : 'bg-[#eaece6] text-[#1f241e]'
      }`}
    >
      {/* Top Bar Contract: Brand — Nav Links — Primary Action */}
      <TopBar
        lightingPreset={lightingPreset}
        savedCount={savedIds.size}
        activeNav={activeNav}
        onSelectSpecimenView={() => {
          setCatalogOpen(false);
          setDetailsOpen(false);
        }}
        onOpenCare={() => {
          setDetailsTab('care');
          setDetailsOpen(true);
          if (window.innerWidth < 1024) setCatalogOpen(false);
        }}
        onOpenTaxonomy={() => {
          setDetailsTab('taxonomy');
          setDetailsOpen(true);
          if (window.innerWidth < 1024) setCatalogOpen(false);
        }}
        onOpenSaved={() => {
          setFilters((prev) => ({ ...prev, savedOnly: true }));
          setPage(1);
          setCatalogOpen(true);
          if (window.innerWidth < 1024) setDetailsOpen(false);
        }}
        onOpenCatalog={() => {
          setFilters((prev) => ({ ...prev, savedOnly: false }));
          setCatalogOpen((v) => {
            const next = !v;
            if (next && window.innerWidth < 1024) setDetailsOpen(false);
            return next;
          });
        }}
      />

      {/* Full-bleed 3D Specimen Viewport */}
      <main className="h-full w-full">
        <PlantViewport
          specimen={selectedSpecimen}
          cameraPreset={cameraPreset}
          cameraPresetTick={cameraPresetTick}
          lightingPreset={lightingPreset}
          autoRotate={autoRotate}
          onUserInteract={() => {
            if (autoRotate) setAutoRotate(false);
          }}
        />
      </main>

      {/* Minimal Floating Specimen Caption (Top-Left below header, unobstructed center) */}
      {!catalogOpen && (
        <div className="pointer-events-none fixed top-18 left-5 z-10 max-w-[320px] sm:top-20 sm:left-7 sm:max-w-[380px]">
          <p
            className={`font-mono text-[11px] tabular-nums ${
              isDark ? 'text-[#b5bfb9]' : 'text-[#5a6256]'
            }`}
          >
            Specimen #{String(selectedSpecimen.catalogNumber).padStart(4, '0')} of {catalog.length.toLocaleString()}
          </p>
          <h1 className="mt-0.5 font-serif text-3xl font-semibold italic leading-tight tracking-tight sm:text-4xl">
            {selectedSpecimen.scientificName}
          </h1>
          <p
            className={`mt-0.5 text-sm font-medium ${
              isDark ? 'text-[#dce3de]' : 'text-[#31382f]'
            }`}
          >
            {selectedSpecimen.commonName}
          </p>
          <div
            className={`mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs ${
              isDark ? 'text-[#b5bfb9]' : 'text-[#535b50]'
            }`}
          >
            <span>{selectedSpecimen.taxonomy.family}</span>
            <span aria-hidden="true">·</span>
            <span
              className="font-medium"
              style={{
                color: isDark
                  ? '#e6c88a'
                  : CONSERVATION_COLORS[selectedSpecimen.conservationStatus],
              }}
            >
              {CONSERVATION_LABELS[selectedSpecimen.conservationStatus]}
            </span>
            <span aria-hidden="true">·</span>
            <span>{selectedSpecimen.nativeRegion}</span>
          </div>
          <p
            className={`mt-2 hidden text-[11px] sm:block ${
              isDark ? 'text-[#9aa59f]' : 'text-[#6c7366]'
            }`}
          >
            Drag to rotate 360° · Scroll to zoom
          </p>
        </div>
      )}

      {/* Searchable 5,000 Species Encyclopedia Drawer */}
      <CatalogDrawer
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        lightingPreset={lightingPreset}
        filters={filters}
        onUpdateFilters={handleUpdateFilters}
        onResetFilters={handleResetFilters}
        regions={regions}
        totalMatches={filteredList.length}
        items={pageItems}
        currentPage={currentPage}
        totalPages={totalPages}
        onChangePage={setPage}
        selectedId={selectedSpecimen.id}
        savedIds={savedIds}
        onSelectSpecimen={handleSelectSpecimen}
      />

      {/* Care Guide, Taxonomy & Ecology Dossier Drawer */}
      <SpecimenDrawer
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        tab={detailsTab}
        onTabChange={setDetailsTab}
        specimen={selectedSpecimen}
        lightingPreset={lightingPreset}
        isSaved={savedIds.has(selectedSpecimen.id)}
        onToggleSave={() => handleToggleSave(selectedSpecimen.id)}
      />

      {/* Collapsible Unified Bottom Control Dock */}
      {!(catalogOpen && detailsOpen) && (
        <ControlDock
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((v) => !v)}
          cameraPreset={cameraPreset}
          onSelectCamera={triggerCameraPreset}
          lightingPreset={lightingPreset}
          onSelectLighting={setLightingPreset}
          autoRotate={autoRotate}
          onToggleAutoRotate={() => setAutoRotate((v) => !v)}
          isSaved={savedIds.has(selectedSpecimen.id)}
          onToggleSave={() => handleToggleSave(selectedSpecimen.id)}
          onPrev={() => handleStepSpecimen(-1)}
          onNext={() => handleStepSpecimen(1)}
          onOpenDetails={() => {
            setDetailsOpen((v) => {
              const next = !v;
              if (next && window.innerWidth < 1024) setCatalogOpen(false);
              return next;
            });
          }}
          onResetCamera={() => triggerCameraPreset('three_quarter')}
          leftDrawerOpen={catalogOpen}
          rightDrawerOpen={detailsOpen}
        />
      )}
    </div>
  );
}
