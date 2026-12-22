import {
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Info,
  RotateCcw,
  RotateCw,
  Sun,
} from 'lucide-react';
import { CameraPreset, LightingPreset } from '../data/types';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  cameraPreset: CameraPreset;
  onSelectCamera: (preset: CameraPreset) => void;
  lightingPreset: LightingPreset;
  onSelectLighting: (preset: LightingPreset) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  isSaved: boolean;
  onToggleSave: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenDetails: () => void;
  onResetCamera: () => void;
  leftDrawerOpen?: boolean;
  rightDrawerOpen?: boolean;
}

const CAMERA_OPTIONS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'three_quarter', label: '3/4' },
  { id: 'top', label: 'Top' },
  { id: 'side', label: 'Side' },
  { id: 'detail', label: 'Detail' },
];

const LIGHTING_ORDER: LightingPreset[] = ['daylight', 'conservatory', 'dusk'];
const LIGHTING_LABELS: Record<LightingPreset, string> = {
  daylight: 'Day',
  conservatory: 'Glass',
  dusk: 'Dusk',
};

export function ControlDock({
  collapsed,
  onToggleCollapse,
  cameraPreset,
  onSelectCamera,
  lightingPreset,
  onSelectLighting,
  autoRotate,
  onToggleAutoRotate,
  isSaved,
  onToggleSave,
  onPrev,
  onNext,
  onOpenDetails,
  onResetCamera,
  leftDrawerOpen = false,
  rightDrawerOpen = false,
}: ControlDockProps) {
  const isDark = lightingPreset === 'dusk';

  const surfaceClass = isDark
    ? 'bg-[#1f2623]/94 border-white/12 text-[#f2f0e8]'
    : 'bg-[#faf8f3]/95 border-[#d5d0c3] text-[#1f241e]';

  const dividerClass = isDark ? 'bg-white/14' : 'bg-[#d5d0c3]';

  const iconBtnClass = (active = false) =>
    isDark
      ? active
        ? 'bg-[#e8ece6] text-[#18241e]'
        : 'text-[#d2dbd5] hover:bg-white/10 hover:text-white'
      : active
        ? 'bg-[#1f4e3d] text-[#faf8f3]'
        : 'text-[#3c443a] hover:bg-[#eae5d9] hover:text-[#1f241e]';

  const cycleLighting = () => {
    const idx = LIGHTING_ORDER.indexOf(lightingPreset);
    onSelectLighting(LIGHTING_ORDER[(idx + 1) % LIGHTING_ORDER.length]);
  };

  const dockHorizontalPos = leftDrawerOpen && !rightDrawerOpen
    ? 'left-1/2 lg:left-[calc(50%+210px)] lg:max-w-[calc(100vw-452px)]'
    : rightDrawerOpen && !leftDrawerOpen
      ? 'left-1/2 lg:left-[calc(50%-200px)] lg:max-w-[calc(100vw-432px)]'
      : 'left-1/2';

  return (
    <div
      className={`fixed bottom-3 z-20 flex -translate-x-1/2 flex-col items-center transition-[transform,left] duration-200 max-w-[96vw] sm:bottom-5 ${dockHorizontalPos} ${
        collapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand tab attached to top edge of dock */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Show controls' : 'Hide controls'}
        className={`inline-flex items-center gap-1 rounded-t-md border border-b-0 px-3 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${surfaceClass}`}
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3 w-3" aria-hidden="true" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Main horizontal dock bar (no backdrop-filter over WebGL) */}
      <div
        role="toolbar"
        aria-label="3D viewer controls"
        className={`flex items-center gap-1 overflow-x-auto rounded-lg border px-2 py-1.5 shadow-sm sm:gap-2 sm:px-3 ${surfaceClass}`}
      >
        {/* Previous / Next specimen */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous specimen"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md cursor-pointer transition-colors ${iconBtnClass()}`}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next specimen"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md cursor-pointer transition-colors ${iconBtnClass()}`}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className={`h-5 w-px shrink-0 ${dividerClass}`} aria-hidden="true" />

        {/* Camera Angle Presets */}
        <div className="flex items-center gap-0.5 shrink-0" role="group" aria-label="Camera angles">
          {CAMERA_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectCamera(opt.id)}
              aria-pressed={cameraPreset === opt.id}
              className={`h-8 rounded-md px-2.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${iconBtnClass(cameraPreset === opt.id)}`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className={`h-5 w-px shrink-0 ${dividerClass}`} aria-hidden="true" />

        {/* Turntable Rotate, Lighting, Reset */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onToggleAutoRotate}
            aria-pressed={autoRotate}
            aria-label={autoRotate ? 'Stop rotation' : 'Auto-rotate specimen'}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${iconBtnClass(autoRotate)}`}
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Rotate</span>
          </button>

          <button
            type="button"
            onClick={cycleLighting}
            aria-label={`Change lighting (currently ${LIGHTING_LABELS[lightingPreset]})`}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${iconBtnClass()}`}
          >
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{LIGHTING_LABELS[lightingPreset]}</span>
          </button>

          <button
            type="button"
            onClick={onResetCamera}
            aria-label="Reset camera view"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md cursor-pointer transition-colors ${iconBtnClass()}`}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className={`h-5 w-px shrink-0 ${dividerClass}`} aria-hidden="true" />

        {/* Save & Care/Taxonomy Details */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={isSaved}
            aria-label={isSaved ? 'Remove specimen bookmark' : 'Save specimen bookmark'}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${iconBtnClass(isSaved)}`}
          >
            <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
            <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenDetails}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${iconBtnClass()}`}
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Details</span>
          </button>
        </div>
      </div>
    </div>
  );
}
