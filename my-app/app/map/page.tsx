"use client";

import dynamic from "next/dynamic";

const MapShell = dynamic(() => import("@/components/map/map-shell"), {
  ssr: false,
  loading: () => (
    <div className="loading-overlay">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#ff385c"
        strokeWidth="2"
        strokeLinecap="round"
        style={{ animation: "spin 1s linear infinite" }}
      >
        <path d="M12 2a10 10 0 0 1 7.07 2.93" />
      </svg>
      <span>Loading Map Editor...</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  ),
});

export default function MapPage() {
  return (
    <div className="flex flex-col h-screen w-full">
      <MapShell />
    </div>
  );
}
