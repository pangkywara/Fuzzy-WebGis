import * as turf from "@turf/turf";
import { isReligiousPlace } from "./constants";

export interface CoverageResult {
  totalHouseholds: number;
  totalPeople: number;
  coveredHouseholds: number;
  coveredPeople: number;
  uncoveredHouseholds: number;
  uncoveredPeople: number;
  coveragePercent: number;
  perPlace: Map<number, { coveredHouseholds: number; coveredPeople: number; place: any }>;
  householdOwner: Map<number, any>;
}

export function computeCoverage(
  poorHouseholds: any[],
  locations: any[]
): CoverageResult {
  const empty: CoverageResult = {
    totalHouseholds: 0,
    totalPeople: 0,
    coveredHouseholds: 0,
    coveredPeople: 0,
    uncoveredHouseholds: 0,
    uncoveredPeople: 0,
    coveragePercent: 0,
    perPlace: new Map(),
    householdOwner: new Map(),
  };

  if (!poorHouseholds?.length || !locations?.length) return empty;

  const places = locations.filter(
    (loc) => isReligiousPlace(loc) && (loc.radius || 0) > 0
  );

  const perPlace = new Map(
    places.map((p) => [
      p.id,
      { coveredHouseholds: 0, coveredPeople: 0, place: p },
    ])
  );

  const householdOwner = new Map();

  let coveredHouseholds = 0;
  let coveredPeople = 0;
  let totalPeople = 0;

  for (const hh of poorHouseholds) {
    const count = hh.family_count || 1;
    totalPeople += count;

    const hhPt = turf.point([hh.longitude, hh.latitude]);

    let nearestPlace: any = null;
    let nearestDist = Infinity;

    for (const place of places) {
      const dist = turf.distance(
        hhPt,
        turf.point([place.longitude, place.latitude]),
        { units: "meters" }
      );
      if (dist <= place.radius && dist < nearestDist) {
        nearestDist = dist;
        nearestPlace = place;
      }
    }

    if (nearestPlace) {
      coveredHouseholds += 1;
      coveredPeople += count;
      householdOwner.set(hh.id, nearestPlace);
      const entry = perPlace.get(nearestPlace.id);
      if (entry) {
        entry.coveredHouseholds += 1;
        entry.coveredPeople += count;
      }
    }
  }

  const totalHouseholds = poorHouseholds.length;
  const uncoveredHouseholds = totalHouseholds - coveredHouseholds;
  const uncoveredPeople = totalPeople - coveredPeople;
  const coveragePercent =
    totalHouseholds > 0
      ? Math.round((coveredHouseholds / totalHouseholds) * 100)
      : 0;

  return {
    totalHouseholds,
    totalPeople,
    coveredHouseholds,
    coveredPeople,
    uncoveredHouseholds,
    uncoveredPeople,
    coveragePercent,
    perPlace,
    householdOwner,
  };
}
