import { Component, useMemo, useState } from 'react';
import {
  X, MagnifyingGlass, DownloadSimple,
  MapPin, House, Path, Polygon, Buildings, FlowArrow,
} from '@phosphor-icons/react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Skeleton } from '../ui/skeleton';
import { Separator } from '../ui/separator';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { cn } from '@/lib/utils';
import {
  getCategoryEmoji, getRoadColor, getLandColor, isReligiousPlace,
} from '../../config/constants';
import { exportToCSV } from '../../lib/export';
import FuzzyPriorityTab from './FuzzyPriorityTab';
import FuzzyDocTab from './FuzzyDocTab';

/* ─────────────────────────────────────────────
   Error boundary — prevents one failing tab
   from crashing the entire sidebar
───────────────────────────────────────────── */
class TabErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(e) {
    return { error: e };
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 16, textAlign: 'center', color: '#888' }}>
          <p style={{ fontWeight: 600, color: '#e5484d', marginBottom: 4, fontSize: 12 }}>
            Gagal memuat tab ini
          </p>
          <p style={{ fontSize: 10, fontFamily: 'monospace', wordBreak: 'break-all' }}>
            {String(this.state.error)}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ─────────────────────────────────────────────
   Skeleton placeholder rows
───────────────────────────────────────────── */
function SkeletonList() {
  return (
    <div className="px-3 py-2 flex flex-col gap-1.5">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-[52px] w-full rounded-lg" />
      ))}
    </div>
  );
}

function EmptyState({ icon: Icon, label, hint }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 px-6 text-center select-none">
      {Icon && <Icon size={28} className="text-muted-foreground/30 mb-1" weight="duotone" />}
      <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
      {hint && <p className="text-[11px] text-muted-foreground/55 leading-relaxed max-w-[200px]">{hint}</p>}
    </div>
  );
}

function CountChip({ n }) {
  return (
    <span className="ml-1 inline-flex items-center justify-center min-w-[18px] h-[17px] px-1 rounded bg-muted border border-border text-[10px] font-semibold text-muted-foreground tabular-nums leading-none">
      {n}
    </span>
  );
}

function Eyebrow({ children, className }) {
  return (
    <p className={cn('text-[10px] font-semibold tracking-[0.5px] uppercase text-muted-foreground', className)}>
      {children}
    </p>
  );
}

function DataRow({ isHighlighted, onClick, leading, title, meta, trailing }) {
  return (
    <button
      onClick={onClick}
      aria-current={isHighlighted ? 'true' : undefined}
      className={cn(
        'w-full flex items-center gap-3.5 px-4 py-3 text-left',
        'border rounded-xl transition-all duration-150 outline-none select-none',
        'bg-muted/15 border-border/30 hover:bg-muted/30 hover:border-border/80',
        'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        isHighlighted && 'border-primary bg-primary/[0.04] shadow-xs'
      )}
    >
      <div className="shrink-0 flex items-center justify-center w-8 h-8 rounded-lg bg-background/50 border border-border/20 shadow-2xs leading-none">
        {leading}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold text-foreground truncate tracking-[-0.2px] leading-snug">
          {title}
        </p>
        <p className="text-[11px] text-muted-foreground mt-1.5 tabular-nums leading-snug font-medium">
          {meta}
        </p>
      </div>
      {trailing && <div className="shrink-0 ml-auto">{trailing}</div>}
    </button>
  );
}

function StatusPill({ label, color }) {
  return (
    <span
      className="text-[10px] font-semibold px-1.5 py-0.5 rounded text-white whitespace-nowrap leading-none"
      style={{ background: color }}
    >
      {label}
    </span>
  );
}

function LocationRow({ location, isHighlighted, onFlyTo, onHighlight }) {
  const emoji = getCategoryEmoji(location);
  return (
    <DataRow
      isHighlighted={isHighlighted}
      onClick={() => { onFlyTo(location.latitude, location.longitude); onHighlight?.(location.id); }}
      leading={<span className="text-[18px] leading-none select-none">{emoji}</span>}
      title={location.name}
      meta={`#${location.no} · ${Number(location.latitude).toFixed(4)}, ${Number(location.longitude).toFixed(4)}`}
      trailing={
        location.status
          ? <Badge variant="secondary" className="text-[10px] font-medium h-5 px-1.5 py-0 max-w-[80px] truncate rounded-[4px] leading-none">
              {location.status}
            </Badge>
          : null
      }
    />
  );
}

function RoadRow({ road, isHighlighted, onFlyTo, onHighlight }) {
  const color = getRoadColor(road.status);
  const bounds = road.coordinates?.map(c => [c[1], c[0]]) || [];
  return (
    <DataRow
      isHighlighted={isHighlighted}
      onClick={() => { if (bounds.length) onFlyTo(bounds); onHighlight?.(road.id); }}
      leading={<div className="w-3 h-3 rounded-[2px] shrink-0" style={{ background: color }} />}
      title={road.name}
      meta={`${(road.length || 0).toFixed(0)} m`}
      trailing={<StatusPill label={road.status} color={color} />}
    />
  );
}

function LandRow({ land, isHighlighted, onFlyTo, onHighlight }) {
  const color = getLandColor(land.status);
  const ringCoords = Array.isArray(land.coordinates?.[0]) ? land.coordinates[0] : [];
  const bounds = ringCoords.map(c => [c[1], c[0]]);
  return (
    <DataRow
      isHighlighted={isHighlighted}
      onClick={() => { if (bounds.length) onFlyTo(bounds); onHighlight?.(land.id); }}
      leading={<div className="w-3 h-3 rounded-full shrink-0" style={{ background: color }} />}
      title={land.name}
      meta={`${(land.area || 0).toFixed(0)} m²`}
      trailing={<StatusPill label={land.status} color={color} />}
    />
  );
}

function ReachTab({ poorHouseholds, coverage, locations, onExport }) {
  const {
    totalHouseholds, totalPeople,
    coveredHouseholds, coveredPeople,
    uncoveredHouseholds, uncoveredPeople,
    coveragePercent, perPlace,
  } = coverage;

  const placesWithRadius = locations
    .filter(loc => isReligiousPlace(loc) && (loc.radius || 0) > 0)
    .map(loc => ({ loc, stats: perPlace.get(loc.id) || { coveredHouseholds: 0, coveredPeople: 0 } }))
    .sort((a, b) => b.stats.coveredHouseholds - a.stats.coveredHouseholds);

  const placesNoRadius = locations.filter(
    loc => isReligiousPlace(loc) && (loc.radius || 0) === 0
  );

  if (totalHouseholds === 0) {
    return (
      <EmptyState
        icon={House}
        label="Belum ada data RTM"
        hint={'Tambahkan titik dengan tombol "Tambah RTM" di header peta'}
      />
    );
  }

  return (
    <div className="p-3 flex flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-2">
        <Card>
          <CardContent className="p-3.5">
            <Eyebrow className="mb-1.5">Total RTM</Eyebrow>
            <p className="text-[32px] font-semibold tracking-[-1px] leading-none tabular-nums text-foreground">
              {totalHouseholds}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1.5">rumah tangga</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <Eyebrow className="mb-1.5">Total Jiwa</Eyebrow>
            <p className="text-[32px] font-semibold tracking-[-1px] leading-none tabular-nums text-foreground">
              {totalPeople}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1.5">jiwa</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-3.5">
          <div className="flex justify-between items-start mb-3">
            <div>
              <Eyebrow className="mb-1.5">Terjangkau</Eyebrow>
              <p className="text-[30px] font-semibold tracking-[-0.8px] leading-none tabular-nums text-primary">
                {coveragePercent}%
              </p>
              <p className="text-[11px] text-muted-foreground mt-1.5 tabular-nums">
                {coveredHouseholds} rumah · {coveredPeople} jiwa
              </p>
            </div>
            <div className="text-right">
              <Eyebrow className="mb-1.5">Belum</Eyebrow>
              <p className="text-[30px] font-semibold tracking-[-0.8px] leading-none tabular-nums text-muted-foreground">
                {100 - coveragePercent}%
              </p>
              <p className="text-[11px] text-muted-foreground mt-1.5 tabular-nums">
                {uncoveredHouseholds} rumah · {uncoveredPeople} jiwa
              </p>
            </div>
          </div>
          <div
            className="h-1.5 w-full rounded-full bg-muted overflow-hidden"
            role="progressbar"
            aria-valuenow={coveragePercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
              style={{ width: `${coveragePercent}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {placesWithRadius.length > 0 && (
        <div>
          <Eyebrow className="mb-2">Per Tempat Ibadah</Eyebrow>
          <Card className="overflow-hidden">
            <div className="divide-y divide-border">
              {placesWithRadius.map(({ loc, stats }) => (
                <div key={loc.id} className="flex items-center gap-3 px-3.5 py-2.5">
                  <span className="text-[16px] leading-none shrink-0 select-none">
                    {getCategoryEmoji(loc)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-semibold text-foreground truncate tracking-[-0.2px]">
                      {loc.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                      r={((loc.radius || 0) / 1000).toFixed(1)} km
                      {stats.coveredHouseholds > 0
                        ? ` · ${stats.coveredHouseholds} RTM · ${stats.coveredPeople} jiwa`
                        : ' · Tidak ada RTM'}
                    </p>
                  </div>
                  {stats.coveredHouseholds > 0 && (
                    <Badge className="text-[10px] h-5 min-w-5 px-1.5 rounded-[4px] leading-none shrink-0 bg-primary/10 text-primary border border-primary/20 hover:bg-primary/10">
                      {stats.coveredHouseholds}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {placesNoRadius.length > 0 && (
        <p className="text-[11px] text-muted-foreground/60 leading-relaxed">
          {placesNoRadius.length} tempat ibadah belum punya radius — buka popup markernya untuk mengatur.
        </p>
      )}

      <Button
        variant="outline"
        size="sm"
        className="w-full gap-2 text-muted-foreground h-8 text-[12px] mt-0.5"
        onClick={onExport}
      >
        <DownloadSimple size={13} />
        Export RTM sebagai CSV
      </Button>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Main DataSidebar
───────────────────────────────────────────── */
function DataSidebar({
  open, onClose,
  locations, roads, lands,
  poorHouseholds = [], coverage,
  loading,
  onFlyToLocation, onFlyToFeature,
  highlightedId, onHighlight,
  activeTab, onTabChange,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const query = searchQuery.toLowerCase().trim();

  const filteredLocations = useMemo(() =>
    locations.filter(l => !query || l.name?.toLowerCase().includes(query) || String(l.status || '').toLowerCase().includes(query)),
    [locations, query]
  );
  const filteredRoads = useMemo(() =>
    roads.filter(r => !query || r.name?.toLowerCase().includes(query) || r.status?.toLowerCase().includes(query)),
    [roads, query]
  );
  const filteredLands = useMemo(() =>
    lands.filter(l => !query || l.name?.toLowerCase().includes(query) || l.status?.toLowerCase().includes(query)),
    [lands, query]
  );

  const safeCoverage = coverage || {
    totalHouseholds: 0, totalPeople: 0,
    coveredHouseholds: 0, coveredPeople: 0,
    uncoveredHouseholds: 0, uncoveredPeople: 0,
    coveragePercent: 0, perPlace: new Map(),
  };

  const tabs = [
    { value: 'locations', label: 'Lokasi',    count: filteredLocations.length },
    { value: 'roads',     label: 'Jalan',     count: filteredRoads.length },
    { value: 'lands',     label: 'Lahan',     count: filteredLands.length },
    { value: 'reach',     label: 'Jangkauan', count: poorHouseholds.length },
    { value: 'fuzzy',     label: 'Prioritas', count: poorHouseholds.length },
    { value: 'sistem',    label: 'Sistem',    count: null },
  ];

  return (
    <aside
      className={`data-sidebar-panel${open ? ' open' : ''}`}
      aria-label="Data Browser"
      aria-hidden={!open}
    >
      <h2 className="sr-only">Data Browser</h2>
      <p className="sr-only">Jelajahi lokasi, jalan, lahan, dan jangkauan rumah tangga miskin.</p>

      {/* ── Panel header ─────────────────── */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-border/40 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Buildings size={16} weight="duotone" className="text-primary shrink-0" />
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-foreground tracking-[-0.2px] leading-snug">
                Data Browser
              </p>
              <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5 leading-snug truncate">
                {locations.length} lokasi · {roads.length} jalan · {lands.length} lahan · {poorHouseholds.length} RTM
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Tutup panel"
            className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/50 shrink-0 ml-2 transition-all"
          >
            <X size={14} weight="bold" />
          </Button>
        </div>

        {/* ── Search ───────────────────────── */}
        <div className="px-4 py-3 shrink-0">
          <div className="relative">
            <MagnifyingGlass
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none"
            />
            <Input
              placeholder="Cari nama atau status…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              aria-label="Cari data"
              className="pl-9 pr-3 h-9 text-[12px] rounded-xl bg-muted/10 border-border/40 hover:border-border/80 focus:border-primary focus:bg-background transition-all duration-150"
            />
          </div>
        </div>

        <Separator className="opacity-30" />

        {/* ── Tabs ─────────────────────────── */}
        <Tabs
          value={activeTab}
          onValueChange={onTabChange}
          className="flex-1 flex flex-col overflow-hidden min-h-0"
        >
          <TabsList className="mx-4 mt-3 mb-0 h-9 flex items-center justify-start gap-1.5 bg-transparent overflow-x-auto scrollbar-none shrink-0">
            {tabs.map(tab => {
              const tabIcons = {
                locations: MapPin,
                roads: Path,
                lands: Polygon,
                reach: House,
                fuzzy: Buildings,
                sistem: FlowArrow,
              };
              const Icon = tabIcons[tab.value];
              return (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="text-[11px] font-semibold px-3 py-1.5 rounded-full border border-border/30 data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:border-primary/20 data-[state=inactive]:text-muted-foreground hover:bg-muted/30 transition-all duration-100 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {Icon && <Icon size={12} weight="bold" />}
                  {tab.label}
                  {tab.count != null && (
                    <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-muted/40 text-[9px] font-bold text-muted-foreground/80 leading-none">
                      {tab.count}
                    </span>
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {/* Lokasi */}
          <TabsContent value="locations" className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2.5 outline-none scrollbar-none" style={{ margin: 0 }}>
            {loading
              ? <SkeletonList />
              : filteredLocations.length === 0
                ? <EmptyState icon={MapPin} label="Tidak ada lokasi" hint={query ? `Tidak ada hasil untuk "${query}"` : 'Gunakan tombol Add Pin untuk menambah lokasi'} />
                : filteredLocations.map(loc => (
                    <LocationRow
                      key={loc.id}
                      location={loc}
                      isHighlighted={highlightedId?.type === 'location' && highlightedId?.id === loc.id}
                      onFlyTo={onFlyToLocation}
                      onHighlight={(id) => onHighlight?.('location', id)}
                    />
                  ))
            }
          </TabsContent>

          {/* Jalan */}
          <TabsContent value="roads" className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2.5 outline-none scrollbar-none" style={{ margin: 0 }}>
            {loading
              ? <SkeletonList />
              : filteredRoads.length === 0
                ? <EmptyState icon={Path} label="Tidak ada jalan" hint={query ? `Tidak ada hasil untuk "${query}"` : 'Gambar jalan dengan toolbar di peta'} />
                : filteredRoads.map(road => (
                    <RoadRow
                      key={road.id}
                      road={road}
                      isHighlighted={highlightedId?.type === 'road' && highlightedId?.id === road.id}
                      onFlyTo={onFlyToFeature}
                      onHighlight={(id) => onHighlight?.('road', id)}
                    />
                  ))
            }
          </TabsContent>

          {/* Lahan */}
          <TabsContent value="lands" className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2.5 outline-none scrollbar-none" style={{ margin: 0 }}>
            {loading
              ? <SkeletonList />
              : filteredLands.length === 0
                ? <EmptyState icon={Polygon} label="Tidak ada lahan" hint={query ? `Tidak ada hasil untuk "${query}"` : 'Gambar lahan dengan toolbar di peta'} />
                : filteredLands.map(land => (
                    <LandRow
                      key={land.id}
                      land={land}
                      isHighlighted={highlightedId?.type === 'land' && highlightedId?.id === land.id}
                      onFlyTo={onFlyToFeature}
                      onHighlight={(id) => onHighlight?.('land', id)}
                    />
                  ))
            }
          </TabsContent>

          {/* Jangkauan */}
          <TabsContent value="reach" className="flex-1 overflow-y-auto px-4 py-3 outline-none scrollbar-none" style={{ margin: 0 }}>
            {loading
              ? <SkeletonList />
              : <ReachTab
                  poorHouseholds={poorHouseholds}
                  coverage={safeCoverage}
                  locations={locations}
                  onExport={() => exportToCSV('reach', filteredLocations, filteredRoads, filteredLands, poorHouseholds)}
                />
            }
          </TabsContent>

          {/* Prioritas Fuzzy */}
          <TabsContent value="fuzzy" className="flex-1 overflow-y-auto px-4 py-3 outline-none scrollbar-none" style={{ margin: 0 }}>
            <TabErrorBoundary>
              {loading
                ? <SkeletonList />
                : <FuzzyPriorityTab
                    poorHouseholds={poorHouseholds}
                    onFlyTo={onFlyToLocation}
                  />
              }
            </TabErrorBoundary>
          </TabsContent>

          {/* Sistem Fuzzy */}
          <TabsContent value="sistem" className="flex-1 overflow-y-auto px-4 py-3 outline-none scrollbar-none" style={{ margin: 0 }}>
            <TabErrorBoundary>
              <FuzzyDocTab />
            </TabErrorBoundary>
          </TabsContent>
        </Tabs>

        {/* ── Export footer (hidden on Reach/Fuzzy/Sistem tabs) ── */}
        {activeTab !== 'reach' && activeTab !== 'fuzzy' && activeTab !== 'sistem' && (
          <div className="px-4 py-3 border-t border-border/40 bg-muted/5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-2 text-muted-foreground h-9 text-[12px] font-semibold border-border/40 hover:bg-muted/20 hover:text-foreground rounded-xl transition-all duration-150"
              onClick={() => exportToCSV(activeTab, filteredLocations, filteredRoads, filteredLands)}
            >
              <DownloadSimple size={14} weight="bold" />
              Export tampilan ini sebagai CSV
            </Button>
          </div>
        )}
    </aside>
  );
}

export default DataSidebar;
