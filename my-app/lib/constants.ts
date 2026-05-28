import L from "leaflet";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export const MAX_RADIUS_METERS = 5000;

/* ─── Heroicon SVG Paths (outline, 24x24 viewBox) ─── */
export const HERO_ICONS = {
  mapPin: `<path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 0 1 15 0Z"/>`,
  home: `<path stroke-linecap="round" stroke-linejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"/>`,
  clock: `<path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/>`,
  building: `<path stroke-linecap="round" stroke-linejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0 0 12 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75Z"/>`,
  sparkles: `<path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"/>`,
  trash: `<path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"/>`,
  users: `<path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"/>`,
  pencil: `<path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125"/>`,
  arrowsMove: `<path stroke-linecap="round" stroke-linejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15"/>`,
  bars3: `<path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"/>`,
  arrowDown: `<path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"/>`,
  magnifyingGlass: `<path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/>`,
  xCircle: `<path stroke-linecap="round" stroke-linejoin="round" d="m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/>`,
  globeAlt: `<path stroke-linecap="round" stroke-linejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 0 1 3 12c0-1.605.42-3.113 1.157-4.418"/>`,
  square: `<path stroke-linecap="round" stroke-linejoin="round" d="M5.25 7.5A2.25 2.25 0 0 1 7.5 5.25h9a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-9Z"/>`,
  route: `<path stroke-linecap="round" stroke-linejoin="round" d="M9 6.75V15m0-8.25a1.5 1.5 0 0 1 0 3m0-3a1.5 1.5 0 0 0 0 3m0 9.75V15m0 0a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5Zm0 0h6M9 15h6m0 0a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Zm0 4.5V15m0 0a2.25 2.25 0 1 0 0 4.5"/>`,
  chartBar: `<path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"/>`,
  map: `<path stroke-linecap="round" stroke-linejoin="round" d="M9 6.75V15m0-8.25a1.5 1.5 0 0 1 0 3m0-3a1.5 1.5 0 0 0 0 3m0 9.75a1.5 1.5 0 0 1 0 3m0-3a1.5 1.5 0 0 0 0 3m0 0V15m0 0a2.25 2.25 0 1 0 0 4.5M9 15h6m-6-8.25h6m6 0V4.875c0-.621-.504-1.125-1.125-1.125H15.75a1.125 1.125 0 0 0-1.125 1.125V6.75m6 0h-6m0 0V4.875"/>`,
  sidebarLeft: `<path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h12A2.25 2.25 0 0 1 20.25 6v12A2.25 2.25 0 0 1 18 20.25H6A2.25 2.25 0 0 1 3.75 18V6Zm5.25-2.25v16.5"/>`,
} as const;

/* ─── Pin Icons ─── */
export function createPinIcon(color: string, iconPath: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="56" viewBox="0 0 40 56">
    <path d="M20 52c0 0-17-17-17-29C3 11 10.2 4 20 4s17 7 17 19c0 12-17 29-17 29z" fill="black" opacity="0.1" transform="translate(0, 3)"/>
    <path d="M20 50c0 0-17-17-17-29C3 9 10.2 2 20 2s17 7 17 19c0 12-17 29-17 29z" fill="${color}" stroke="white" stroke-width="2"/>
    <circle cx="20" cy="21" r="12" fill="white" opacity="0.95"/>
    <svg x="8" y="9" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2">${iconPath}</svg>
  </svg>`;
  return L.divIcon({
    html: svg,
    className: "custom-emoji-pin",
    iconSize: [40, 56],
    iconAnchor: [20, 52],
    popupAnchor: [0, -52],
  });
}

export const PIN_24H = createPinIcon("#3b82f6", HERO_ICONS.clock);
export const PIN_LIMITED = createPinIcon("#ff385c", HERO_ICONS.mapPin);
export const PIN_NEW = createPinIcon("#27a644", HERO_ICONS.sparkles);
export const PIN_MOSQUE = createPinIcon("#059669", HERO_ICONS.building);
export const PIN_CHURCH = createPinIcon("#7c3aed", HERO_ICONS.building);
export const PIN_TEMPLE = createPinIcon("#ea580c", HERO_ICONS.building);

const TWENTY_FOUR_HOUR_PATTERN = /\b24\s*(jam|hours?|h)\b|24\/7/;

export function isTwentyFourHoursStatus(status: string | undefined | null) {
  const s = String(status || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return false;
  return TWENTY_FOUR_HOUR_PATTERN.test(s);
}

export function getCategoryLabel(location: {
  name?: string;
  status?: string;
}) {
  const name = String(location?.name || "").toLowerCase();
  const status = String(location?.status || "").toLowerCase();

  if (
    status.includes("mosque") ||
    name.includes("mosque") ||
    status.includes("masjid")
  )
    return "Mosque";
  if (
    status.includes("church") ||
    name.includes("church") ||
    status.includes("gereja")
  )
    return "Church";
  if (
    status.includes("temple") ||
    name.includes("temple") ||
    status.includes("vihara") ||
    status.includes("pura")
  )
    return "Temple";
  if (isTwentyFourHoursStatus(status)) return "24H";
  return "Location";
}

export function isReligiousPlace(location: {
  name?: string;
  status?: string;
}) {
  const label = getCategoryLabel(location);
  return label === "Mosque" || label === "Church" || label === "Temple";
}

export function getPinIcon(location: { name?: string; status?: string }) {
  const label = getCategoryLabel(location);
  if (label === "Mosque") return PIN_MOSQUE;
  if (label === "Church") return PIN_CHURCH;
  if (label === "Temple") return PIN_TEMPLE;
  if (label === "24H") return PIN_24H;
  return PIN_LIMITED;
}

export function getRoadColor(status: string) {
  if (status === "National Road") return "#ef4444";
  if (status === "Provincial Road") return "#eab308";
  if (status === "Regency Road") return "#22c55e";
  return "#3b82f6";
}

export function getLandColor(status: string) {
  if (status === "SHM") return "#a855f7";
  if (status === "HGB") return "#f97316";
  if (status === "HGU") return "#14b8a6";
  if (status === "HP") return "#ec4899";
  return "#6366f1";
}

export const POVERTY_COLORS: Record<string, string> = {
  Extreme: "#c13515",
  Miskin: "#f4a261",
  Rentan: "#e9c46a",
};

export function createHouseholdIcon(povertyLevel: string) {
  return createPinIcon(
    POVERTY_COLORS[povertyLevel] ?? POVERTY_COLORS.Miskin,
    HERO_ICONS.home
  );
}
