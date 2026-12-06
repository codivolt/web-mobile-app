export interface GeoPoint {
  latitude: number;
  longitude: number;
}

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse";

export interface ReverseAddress {
  province: string | null;
  city: string | null;
  address: string | null;
}

/**
 * Reverse geocodes coordinates into province/city/address using Nominatim.
 */
export async function reverseGeocode(lat: number, lon: number): Promise<ReverseAddress | null> {
  try {
    const response = await fetch(
      `${NOMINATIM_REVERSE_URL}?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=fa&addressdetails=1`,
    );
    if (!response.ok) return null;
    const data = (await response.json()) as {
      address?: Record<string, string>;
      display_name?: string;
    };
    const a = data?.address ?? {};
    const province = a.state || a.province || a.county || null;
    const city = a.city || a.town || a.village || a.municipality || a.hamlet || null;
    const roadParts = [a.road, a.suburb, a.neighbourhood, a.quarter].filter(Boolean);
    const address = roadParts.length ? roadParts.join("، ") : (data?.display_name ?? null);
    if (!province && !city && !address) return null;
    return { province, city, address };
  } catch {
    return null;
  }
}


async function search(query: string): Promise<GeoPoint | null> {
  const q = query.trim();
  if (!q) return null;

  try {
    const response = await fetch(
      `${NOMINATIM_URL}?format=jsonv2&limit=1&accept-language=fa&q=${encodeURIComponent(q)}`,
    );
    if (!response.ok) return null;

    const results = (await response.json()) as Array<{ lat: string; lon: string }>;
    const first = results?.[0];
    if (!first) return null;

    const latitude = Number(first.lat);
    const longitude = Number(first.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

    return { latitude, longitude };
  } catch {
    return null;
  }
}

/**
 * Finds coordinates for a typed address. The full address often has no match in
 * Nominatim, so it retries with progressively simpler queries.
 */
export async function geocodeAddress(parts: {
  province?: string | null;
  city?: string | null;
  address?: string | null;
}): Promise<GeoPoint | null> {
  const candidates = [
    [parts.province, parts.city, parts.address],
    [parts.city, parts.address],
    [parts.city, parts.province],
  ];

  for (const candidate of candidates) {
    const found = await search(candidate.filter(Boolean).join(" "));
    if (found) return found;
  }

  return null;
}
