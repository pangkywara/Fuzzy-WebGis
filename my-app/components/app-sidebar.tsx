"use client";

import { useState, useMemo } from "react";
import {
  MapPinIcon,
  HomeModernIcon,
  MagnifyingGlassIcon,
  MapIcon,
  XCircleIcon,
  ChartBarIcon,
} from "@heroicons/react/24/outline";
import { getCategoryLabel } from "@/lib/constants";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar";

interface AppSidebarProps {
  locations: any[];
  roads: any[];
  lands: any[];
  poorHouseholds: any[];
  coverageResult: any;
  onFlyTo: (item: any) => void;
  highlightedId: number | null;
}

type TabKey = "locations" | "roads" | "lands" | "reach";

export default function AppSidebar({
  locations,
  roads,
  lands,
  poorHouseholds,
  coverageResult,
  onFlyTo,
  highlightedId,
}: AppSidebarProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("locations");
  const [search, setSearch] = useState("");

  const tabs: { key: TabKey; label: string; icon: React.ReactNode; count: number }[] = [
    { key: "locations", label: "Locations", icon: <MapPinIcon className="w-4 h-4" />, count: locations.length },
    { key: "roads", label: "Roads", icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M13.5 3H12h1.5ZM4.5 19.5h15"/></svg>, count: roads.length },
    { key: "lands", label: "Lands", icon: <MapIcon className="w-4 h-4" />, count: lands.length },
    { key: "reach", label: "Coverage", icon: <ChartBarIcon className="w-4 h-4" />, count: poorHouseholds.length },
  ];

  const filteredLocations = useMemo(
    () => locations.filter((l) => l.name?.toLowerCase().includes(search.toLowerCase())),
    [locations, search]
  );
  const filteredRoads = useMemo(
    () => roads.filter((r) => r.name?.toLowerCase().includes(search.toLowerCase())),
    [roads, search]
  );
  const filteredLands = useMemo(
    () => lands.filter((l) => l.name?.toLowerCase().includes(search.toLowerCase())),
    [lands, search]
  );
  const filteredHouseholds = useMemo(
    () => poorHouseholds.filter((h) => h.head_name?.toLowerCase().includes(search.toLowerCase())),
    [poorHouseholds, search]
  );

  return (
    <Sidebar variant="floating" collapsible="offcanvas">
      <SidebarHeader className="p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center w-8 h-8 rounded-full"
              style={{ background: "var(--ab-primary)", color: "#fff" }}
            >
              <MapPinIcon className="w-4 h-4" />
            </div>
            <div>
              <h2
                className="text-base font-semibold"
                style={{ color: "var(--ab-ink)", letterSpacing: 0 }}
              >
                Map Editor
              </h2>
              <p
                className="text-xs"
                style={{ color: "var(--ab-muted)" }}
              >
                SIG Data Browser
              </p>
            </div>
          </div>
          <SidebarTrigger />
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      {/* Tab Switcher */}
      <div
        className="flex mx-3 mt-3 p-1 rounded-full"
        style={{
          background: "var(--ab-surface-soft)",
          border: "1px solid var(--ab-hairline-soft)",
        }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setActiveTab(tab.key); setSearch(""); }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-medium transition-all cursor-pointer"
            style={{
              background:
                activeTab === tab.key
                  ? "var(--ab-canvas)"
                  : "transparent",
              color:
                activeTab === tab.key
                  ? "var(--ab-ink)"
                  : "var(--ab-muted)",
              boxShadow: activeTab === tab.key ? "var(--ab-shadow)" : "none",
              transitionDuration: "200ms",
              transitionTimingFunction: "var(--ease-out)",
            }}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.count}</span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="px-3 mt-3">
        <div
          className="flex items-center gap-2 px-3 py-2.5 rounded-full text-sm"
          style={{
            background: "var(--ab-surface-soft)",
            border: "1px solid var(--ab-hairline-soft)",
          }}
        >
          <MagnifyingGlassIcon className="w-4 h-4" style={{ color: "var(--ab-muted)" }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${tabs.find((t) => t.key === activeTab)?.label.toLowerCase()}...`}
            className="flex-1 bg-transparent border-none outline-none text-sm"
            style={{ color: "var(--ab-ink)", fontFamily: "var(--font-sans)" }}
          />
        </div>
      </div>

      <SidebarContent className="mt-2">
        {/* Locations Tab */}
        {activeTab === "locations" && (
          <SidebarGroup>
            <SidebarGroupLabel>
              Locations ({filteredLocations.length})
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {filteredLocations.length === 0 ? (
                  <EmptyState message="No locations yet" />
                ) : (
                  filteredLocations.map((loc, i) => (
                    <SidebarMenuItem key={loc.id} className="stagger-item" style={{ animationDelay: `${i * 30}ms` }}>
                      <SidebarMenuButton
                        isActive={highlightedId === loc.id}
                        onClick={() => onFlyTo(loc)}
                      >
                        <MapPinIcon className="w-4 h-4 shrink-0" style={{ color: getLocationColor(loc) }} />
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-sm font-medium truncate" style={{ color: "var(--ab-ink)" }}>
                            {loc.name}
                          </span>
                          <span className="text-xs" style={{ color: "var(--ab-muted)" }}>
                            #{loc.no} · {loc.status || "—"}
                          </span>
                        </div>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Roads Tab */}
        {activeTab === "roads" && (
          <SidebarGroup>
            <SidebarGroupLabel>
              Roads ({filteredRoads.length})
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {filteredRoads.length === 0 ? (
                  <EmptyState message="No roads yet" />
                ) : (
                  filteredRoads.map((road, i) => (
                    <SidebarMenuItem key={road.id} className="stagger-item" style={{ animationDelay: `${i * 30}ms` }}>
                      <SidebarMenuButton
                        isActive={highlightedId === road.id}
                        onClick={() => onFlyTo(road)}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ background: getRoadColorSidebar(road.status) }}
                        />
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-sm font-medium truncate" style={{ color: "var(--ab-ink)" }}>
                            {road.name}
                          </span>
                          <span className="text-xs" style={{ color: "var(--ab-muted)" }}>
                            {road.status} · {(road.length || 0).toFixed(0)}m
                          </span>
                        </div>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Lands Tab */}
        {activeTab === "lands" && (
          <SidebarGroup>
            <SidebarGroupLabel>
              Lands ({filteredLands.length})
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {filteredLands.length === 0 ? (
                  <EmptyState message="No land parcels yet" />
                ) : (
                  filteredLands.map((land, i) => (
                    <SidebarMenuItem key={land.id} className="stagger-item" style={{ animationDelay: `${i * 30}ms` }}>
                      <SidebarMenuButton
                        isActive={highlightedId === land.id}
                        onClick={() => onFlyTo(land)}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded shrink-0"
                          style={{ background: getLandColorSidebar(land.status) }}
                        />
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-sm font-medium truncate" style={{ color: "var(--ab-ink)" }}>
                            {land.name}
                          </span>
                          <span className="text-xs" style={{ color: "var(--ab-muted)" }}>
                            {land.status} · {(land.area || 0).toFixed(0)}m²
                          </span>
                        </div>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Coverage/Reach Tab */}
        {activeTab === "reach" && (
          <SidebarGroup>
            {/* Stats Cards */}
            <div className="px-2 mb-3 grid grid-cols-2 gap-2">
              <CoverageCard
                label="Coverage"
                value={`${coverageResult?.coveragePercent || 0}%`}
                detail={`${coverageResult?.coveredHouseholds || 0} of ${coverageResult?.totalHouseholds || 0}`}
                color="var(--ab-primary)"
              />
              <CoverageCard
                label="Uncovered"
                value={String(coverageResult?.uncoveredHouseholds || 0)}
                detail={`${coverageResult?.uncoveredPeople || 0} people`}
                color="var(--ab-error)"
              />
            </div>

            <SidebarSeparator />

            <SidebarGroupLabel className="mt-2">
              Households ({filteredHouseholds.length})
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {filteredHouseholds.length === 0 ? (
                  <EmptyState message="No households yet" />
                ) : (
                  filteredHouseholds.map((hh, i) => {
                    const owner = coverageResult?.householdOwner?.get(hh.id);
                    return (
                      <SidebarMenuItem key={hh.id} className="stagger-item" style={{ animationDelay: `${i * 30}ms` }}>
                        <SidebarMenuButton
                          isActive={highlightedId === hh.id}
                          onClick={() => onFlyTo(hh)}
                        >
                          <HomeModernIcon className="w-4 h-4 shrink-0" style={{ color: getPovertyColor(hh.poverty_level) }} />
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <span className="text-sm font-medium truncate" style={{ color: "var(--ab-ink)" }}>
                              {hh.head_name}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span
                                className="text-xs px-2 py-0.5 rounded-full"
                                style={{
                                  background: getPovertyBg(hh.poverty_level),
                                  color: getPovertyColor(hh.poverty_level),
                                  fontSize: 11,
                                  fontWeight: 600,
                                }}
                              >
                                {hh.poverty_level}
                              </span>
                              <span className="text-xs" style={{ color: "var(--ab-muted)" }}>
                                {hh.family_count} jiwa
                              </span>
                            </div>
                            {owner && (
                              <span className="text-xs" style={{ color: "var(--ab-primary)", fontSize: 11 }}>
                                → {owner.name}
                              </span>
                            )}
                          </div>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-4">
        <div
          className="text-xs text-center py-2.5 rounded-full"
          style={{
            color: "var(--ab-muted)",
            background: "var(--ab-surface-soft)",
            border: "1px solid var(--ab-hairline-soft)",
          }}
        >
          SIG Map Editor · ⌘B to toggle
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

/* ─── Helpers ─── */
function EmptyState({ message }: { message: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center py-8 text-xs"
      style={{ color: "var(--ab-muted)" }}
    >
      <XCircleIcon className="w-8 h-8 mb-2" style={{ opacity: 0.3 }} />
      {message}
    </div>
  );
}

function CoverageCard({
  label,
  value,
  detail,
  color,
}: {
  label: string;
  value: string;
  detail: string;
  color: string;
}) {
  return (
    <div
      className="flex flex-col p-4 rounded-2xl"
      style={{
        background: "var(--ab-surface-soft)",
        border: "1px solid var(--ab-hairline-soft)",
      }}
    >
      <span className="text-xs font-medium" style={{ color: "var(--ab-muted)" }}>
        {label}
      </span>
      <span className="text-xl font-semibold mt-1" style={{ color, letterSpacing: "-0.5px" }}>
        {value}
      </span>
      <span className="text-xs mt-0.5" style={{ color: "var(--ab-muted-soft)" }}>
        {detail}
      </span>
    </div>
  );
}

function getLocationColor(loc: any) {
  const label = getCategoryLabel(loc);
  if (label === "Mosque") return "#059669";
  if (label === "Church") return "#7c3aed";
  if (label === "Temple") return "#ea580c";
  if (label === "24H") return "#3b82f6";
  return "var(--ab-primary)";
}

function getRoadColorSidebar(status: string) {
  if (status === "National Road") return "#ef4444";
  if (status === "Provincial Road") return "#eab308";
  if (status === "Regency Road") return "#22c55e";
  return "#3b82f6";
}

function getLandColorSidebar(status: string) {
  if (status === "SHM") return "#a855f7";
  if (status === "HGB") return "#f97316";
  if (status === "HGU") return "#14b8a6";
  if (status === "HP") return "#ec4899";
  return "#6366f1";
}

function getPovertyBg(level: string) {
  if (level === "Extreme") return "rgba(193,53,21,0.08)";
  if (level === "Miskin") return "rgba(244,162,97,0.1)";
  return "rgba(233,196,106,0.1)";
}

function getPovertyColor(level: string) {
  if (level === "Extreme") return "#c13515";
  if (level === "Miskin") return "#f4a261";
  return "#e9c46a";
}
