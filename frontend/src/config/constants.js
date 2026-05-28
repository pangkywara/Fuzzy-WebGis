import L from 'leaflet';

export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';

export const MAX_RADIUS_METERS = 5000;

export const createPinIcon = (color, emoji) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="50" height="72" viewBox="0 0 50 72">
    <!-- Drop Shadow (Offset for better depth) -->
    <path d="M25 66c0 0-22-21-22-36C3 15 12.8 6 25 6s22 9 22 24c0 15-22 36-22 36z" fill="black" opacity="0.1" transform="translate(0, 4)"/>
    
    <!-- Main Pin Body (Shifted down by 4px to avoid top clipping) -->
    <path d="M25 64c0 0-22-21-22-36C3 13 12.8 4 25 4s22 9 22 24c0 15-22 36-22 36z" fill="${color}" stroke="white" stroke-width="2.5"/>
    
    <!-- Proportional Icon Circle -->
    <circle cx="25" cy="28" r="16" fill="white" opacity="0.98"/>
    
    <!-- Emoji -->
    <text x="25" y="34" font-size="20" text-anchor="middle" font-family="Apple Color Emoji, Segoe UI Emoji, sans-serif">
      ${emoji}
    </text>
  </svg>`;
  return L.divIcon({
    html: svg,
    className: 'custom-emoji-pin',
    iconSize: [50, 72],
    iconAnchor: [25, 66],
    popupAnchor: [0, -66]
  });
};

export const PIN_24H = createPinIcon('#3b82f6', '🕒'); // Blue for 24H
export const PIN_LIMITED = createPinIcon('#f59e0b', '⛽'); // Amber for Regular
export const PIN_NEW = createPinIcon('#10b981', '✨'); // Emerald for New
export const PIN_MOSQUE = createPinIcon('#059669', '🕌'); // Emerald/Green for Mosque
export const PIN_CHURCH = createPinIcon('#7c3aed', '⛪'); // Purple for Church
export const PIN_TEMPLE = createPinIcon('#ea580c', '🛕'); // Orange/Red for Temple

const TWENTY_FOUR_HOUR_PATTERN = /\b24\s*(jam|hours?|h)\b|24\/7/;

export function isTwentyFourHoursStatus(status) {
  const s = String(status || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!s) return false;
  return TWENTY_FOUR_HOUR_PATTERN.test(s);
}

export function getCategoryEmoji(location) {
  const name = String(location?.name || '').toLowerCase();
  const status = String(location?.status || '').toLowerCase();

  if (status.includes('mosque') || name.includes('mosque') || status.includes('masjid')) return '🕌';
  if (status.includes('church') || name.includes('church') || status.includes('gereja')) return '⛪';
  if (status.includes('temple') || name.includes('temple') || status.includes('vihara') || status.includes('pura')) return '🛕';
  if (isTwentyFourHoursStatus(status)) return '🕒';
  return '⛽';
}

export function isReligiousPlace(location) {
  const emoji = getCategoryEmoji(location);
  return emoji === '🕌' || emoji === '⛪' || emoji === '🛕';
}

export function getPinIcon(location) {
  const emoji = getCategoryEmoji(location);

  if (emoji === '🕌') return PIN_MOSQUE;
  if (emoji === '⛪') return PIN_CHURCH;
  if (emoji === '🛕') return PIN_TEMPLE;
  if (emoji === '🕒') return PIN_24H;

  return PIN_LIMITED;
}

export function getRoadColor(status) {
  if (status === 'National Road') return '#ef4444';
  if (status === 'Provincial Road') return '#eab308';
  if (status === 'Regency Road') return '#22c55e';
  return '#3b82f6';
}

export function getLandColor(status) {
  if (status === 'SHM') return '#a855f7';
  if (status === 'HGB') return '#f97316';
  if (status === 'HGU') return '#14b8a6';
  if (status === 'HP') return '#ec4899';
  return '#6366f1';
}

export const POVERTY_COLORS = {
  Extreme: '#e63946',
  Miskin:  '#f4a261',
  Rentan:  '#e9c46a',
};

export function createHouseholdIcon(povertyLevel) {
  return createPinIcon(POVERTY_COLORS[povertyLevel] ?? POVERTY_COLORS.Miskin, '🏚');
}
