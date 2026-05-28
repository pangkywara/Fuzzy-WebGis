"use client";

import {
  MapPinIcon,
  HomeModernIcon,
  ArrowsPointingOutIcon,
  Bars3BottomLeftIcon,
  ArrowDownTrayIcon,
} from "@heroicons/react/24/outline";
import { useSidebar } from "@/components/ui/sidebar";
import { exportToCSV } from "@/lib/export";

interface MapToolbarProps {
  addPinMode: boolean;
  addHouseholdMode: boolean;
  isDragMode: boolean;
  onToggleAddPin: () => void;
  onToggleAddHousehold: () => void;
  onToggleDrag: () => void;
  locationCount: number;
  roadCount: number;
  landCount: number;
  householdCount: number;
  locations: any[];
  roads: any[];
  lands: any[];
  poorHouseholds: any[];
}

export default function MapToolbar({
  addPinMode,
  addHouseholdMode,
  isDragMode,
  onToggleAddPin,
  onToggleAddHousehold,
  onToggleDrag,
  locationCount,
  roadCount,
  landCount,
  householdCount,
  locations,
  roads,
  lands,
  poorHouseholds,
}: MapToolbarProps) {
  const { toggleSidebar, state } = useSidebar();

  return (
    <div
      className="absolute bottom-4 left-4 z-[500] flex flex-col gap-2"
      style={{ pointerEvents: "none" }}
    >
      {/* Main Actions */}
      <div
        className="flex items-center gap-1 p-1.5 rounded-full"
        style={{
          background: "var(--ab-canvas)",
          border: "1px solid var(--ab-hairline)",
          boxShadow: "var(--ab-shadow)",
          pointerEvents: "auto",
        }}
      >
        {/* Sidebar Toggle */}
        <ToolbarButton
          onClick={toggleSidebar}
          active={state === "expanded"}
          tooltip="Data Browser (⌘B)"
        >
          <Bars3BottomLeftIcon className="w-[18px] h-[18px]" />
        </ToolbarButton>

        <div style={{ width: 1, height: 24, background: "var(--ab-hairline-soft)", margin: "0 2px" }} />

        {/* Add Pin */}
        <ToolbarButton
          onClick={onToggleAddPin}
          active={addPinMode}
          tooltip="Add Location"
          accent
        >
          <MapPinIcon className="w-[18px] h-[18px]" />
        </ToolbarButton>

        {/* Add Household */}
        <ToolbarButton
          onClick={onToggleAddHousehold}
          active={addHouseholdMode}
          tooltip="Add Household"
        >
          <HomeModernIcon className="w-[18px] h-[18px]" />
        </ToolbarButton>

        {/* Drag Toggle */}
        <ToolbarButton
          onClick={onToggleDrag}
          active={isDragMode}
          tooltip="Drag Mode"
        >
          <ArrowsPointingOutIcon className="w-[18px] h-[18px]" />
        </ToolbarButton>
      </div>

      {/* Stats Bar */}
      <div
        className="flex items-center gap-3 px-4 py-2.5 rounded-full text-xs"
        style={{
          background: "var(--ab-canvas)",
          border: "1px solid var(--ab-hairline)",
          boxShadow: "var(--ab-shadow)",
          color: "var(--ab-muted)",
          pointerEvents: "auto",
          fontFamily: "var(--font-mono)",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <StatItem icon={<MapPinIcon className="w-3.5 h-3.5" />} count={locationCount} label="Loc" />
        <StatItem icon={<svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 3H12h1.5ZM4.5 19.5h15"/></svg>} count={roadCount} label="Rd" />
        <StatItem icon={<svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m0-8.25a1.5 1.5 0 0 1 3 0M15 6.75V15"/></svg>} count={landCount} label="Ld" />
        <StatItem icon={<HomeModernIcon className="w-3.5 h-3.5" />} count={householdCount} label="HH" />

        <div style={{ width: 1, height: 16, background: "var(--ab-hairline)" }} />

        {/* Export */}
        <button
          onClick={() => exportToCSV("locations", locations, roads, lands, poorHouseholds)}
          className="flex items-center gap-1 hover:text-[var(--ab-ink)] transition-colors cursor-pointer"
          title="Export CSV"
        >
          <ArrowDownTrayIcon className="w-3.5 h-3.5" />
          CSV
        </button>
      </div>

      {/* Active Mode Banner */}
      {(addPinMode || addHouseholdMode) && (
        <div
          className="flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium"
          style={{
            background: addPinMode
              ? "rgba(255,56,92,0.08)"
              : "rgba(193,53,21,0.08)",
            color: addPinMode ? "var(--ab-primary)" : "var(--ab-error)",
            border: `1px solid ${addPinMode ? "rgba(255,56,92,0.2)" : "rgba(193,53,21,0.2)"}`,
            pointerEvents: "auto",
          }}
        >
          <span className="animate-pulse">●</span>
          {addPinMode
            ? "Click map to place location"
            : "Click map to place household"}
          <span style={{ opacity: 0.5, marginLeft: "auto" }}>ESC to cancel</span>
        </div>
      )}
    </div>
  );
}

/* ─── Toolbar Button ─── */
function ToolbarButton({
  children,
  onClick,
  active,
  tooltip,
  accent,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  tooltip?: string;
  accent?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={tooltip}
      className="flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer"
      style={{
        background: active
          ? accent
            ? "var(--ab-primary)"
            : "var(--ab-surface-strong)"
          : "transparent",
        color: active
          ? accent
            ? "#fff"
            : "var(--ab-ink)"
          : "var(--ab-muted)",
      }}
    >
      {children}
    </button>
  );
}

/* ─── Stat Item ─── */
function StatItem({
  icon,
  count,
  label,
}: {
  icon: React.ReactNode;
  count: number;
  label: string;
}) {
  return (
    <span className="flex items-center gap-1">
      {icon}
      <span style={{ fontWeight: 600, color: "var(--ab-ink)" }}>{count}</span>
      <span>{label}</span>
    </span>
  );
}
