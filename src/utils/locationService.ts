import * as Location from "expo-location";
import axios from "axios";
import {
  GoogleGeocodeResult,
  NormalizedAddress,
  isPlusCode,
  normalizeExpoAddress,
  normalizeGoogleAddress,
} from "./addressFormatter";

export type LocationErrorCode =
  | "PERMISSION_DENIED"
  | "GPS_DISABLED"
  | "TIMEOUT"
  | "UNAVAILABLE";

export interface ReliableLocationResult {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: number;
  isApproximate: boolean;
}

export class LocationFetchError extends Error {
  code: LocationErrorCode;
  constructor(code: LocationErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = "LocationFetchError";
  }
}

const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new LocationFetchError("TIMEOUT", "Location request timed out"));
    }, ms);
    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
};

/**
 * Fetches current GPS coordinates reliably:
 * 1. Checks if device location services (GPS) are enabled.
 * 2. Requests foreground permission if not already granted.
 * 3. Uses fresh (<30s) & accurate (<100m) last known position if available,
 *    otherwise requests High accuracy with 10s timeout and Balanced fallback.
 */
export const fetchReliableCurrentLocation = async (): Promise<ReliableLocationResult> => {
  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) {
    throw new LocationFetchError(
      "GPS_DISABLED",
      "Location services are turned off. Please enable GPS.",
    );
  }

  const { status: existingStatus } =
    await Location.getForegroundPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Location.requestForegroundPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    throw new LocationFetchError(
      "PERMISSION_DENIED",
      "Location permission was denied.",
    );
  }

  // Check for a very fresh & accurate cached fix first
  try {
    const lastKnown = await Location.getLastKnownPositionAsync({
      maxAge: 30000,
      requiredAccuracy: 100,
    });
    if (lastKnown?.coords) {
      const acc = lastKnown.coords.accuracy ?? null;
      return {
        latitude: lastKnown.coords.latitude,
        longitude: lastKnown.coords.longitude,
        accuracy: acc,
        timestamp: lastKnown.timestamp,
        isApproximate: acc !== null && acc > 100,
      };
    }
  } catch {
    // Ignore lastKnown errors and proceed to active fetch
  }

  // Active high-accuracy fetch with timeout and Balanced fallback
  try {
    const loc = await withTimeout(
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      }),
      10000,
    );
    const acc = loc.coords.accuracy ?? null;
    return {
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      accuracy: acc,
      timestamp: loc.timestamp,
      isApproximate: acc !== null && acc > 100,
    };
  } catch {
    // Fallback to Balanced accuracy (faster indoors / weak GPS)
    try {
      const loc = await withTimeout(
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }),
        8000,
      );
      const acc = loc.coords.accuracy ?? null;
      return {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        accuracy: acc,
        timestamp: loc.timestamp,
        isApproximate: acc !== null && acc > 100,
      };
    } catch (err) {
      if (err instanceof LocationFetchError) throw err;
      throw new LocationFetchError(
        "UNAVAILABLE",
        "Unable to determine your current location.",
      );
    }
  }
};

/**
 * Reverse geocodes coordinates using Google Maps Geocoding API (consistent across Android & iOS),
 * with automatic fallback to Expo's native reverseGeocodeAsync.
 */
export const reverseGeocodeCoords = async (
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<NormalizedAddress | null> => {
  const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAP_API_KEY;

  if (apiKey) {
    try {
      const res = await axios.get(
        "https://maps.googleapis.com/maps/api/geocode/json",
        {
          params: {
            latlng: `${latitude},${longitude}`,
            key: apiKey,
            language: "en",
          },
          signal,
          timeout: 8000,
        },
      );

      if (signal?.aborted) return null;

      const results: GoogleGeocodeResult[] = res.data?.results || [];
      if (results.length > 0) {
        const scoreResult = (r: GoogleGeocodeResult): number => {
          if (r.types?.includes("plus_code") || isPlusCode(r.formatted_address)) {
            return -10;
          }
          let score = 0;
          if (r.types?.includes("point_of_interest") || r.types?.includes("establishment")) score += 6;
          if (r.types?.includes("premise") || r.types?.includes("subpremise")) score += 5;
          if (r.types?.includes("street_address")) score += 4;
          if (r.types?.includes("route")) score += 3;
          if (r.address_components?.some((c) => c.types.includes("premise") || c.types.includes("subpremise"))) {
            score += 4;
          }
          if (r.address_components?.some((c) => c.types.includes("postal_code"))) {
            score += 1;
          }
          return score;
        };

        const sorted = [...results].sort((a, b) => scoreResult(b) - scoreResult(a));
        const best = sorted[0];
        return normalizeGoogleAddress(best, latitude, longitude);
      }
    } catch (err) {
      if (axios.isCancel(err) || signal?.aborted) return null;
      // Fall through to native fallback
    }
  }

  if (signal?.aborted) return null;

  try {
    const nativeResults = await Location.reverseGeocodeAsync({
      latitude,
      longitude,
    });
    if (signal?.aborted) return null;
    if (nativeResults && nativeResults.length > 0) {
      return normalizeExpoAddress(nativeResults[0], latitude, longitude);
    }
  } catch {
    // Ignore
  }

  return null;
};
