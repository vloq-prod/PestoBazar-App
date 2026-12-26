import type * as Location from "expo-location";

export interface NormalizedAddress {
  building: string;
  street: string;
  landmark: string;
  sublocality: string;
  locality: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  country: string;
  latitude: number;
  longitude: number;
  primaryAddress: string;
  secondaryAddress: string;
  formattedAddress: string;
}

export interface GoogleAddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

export interface GoogleGeocodeResult {
  name?: string;
  formatted_address?: string;
  address_components?: GoogleAddressComponent[];
  geometry?: {
    location?: {
      lat: number;
      lng: number;
    };
  };
  plus_code?: {
    global_code?: string;
    compound_code?: string;
  };
  types?: string[];
}

const PLUS_CODE_REGEX = /^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,4}$/i;
const COORDS_REGEX = /^-?\d{1,3}\.\d{3,}\s*,\s*-?\d{1,3}\.\d{3,}$/;
const PINCODE_REGEX = /\b\d{6}\b/;

export const isPlusCode = (value?: string | null): boolean => {
  if (!value) return false;
  const trimmed = value.trim();
  // Matches standalone plus code or leading plus code like "5V9G+2X"
  const firstToken = trimmed.split(/[\s,]+/)[0] || "";
  return PLUS_CODE_REGEX.test(trimmed) || PLUS_CODE_REGEX.test(firstToken);
};

export const isRawCoordinates = (value?: string | null): boolean => {
  if (!value) return false;
  return COORDS_REGEX.test(value.trim());
};

export const cleanAddressPart = (value?: string | null): string => {
  if (!value) return "";
  let cleaned = value.trim();
  if (!cleaned) return "";
  const lower = cleaned.toLowerCase();
  if (lower === "undefined" || lower === "null" || lower === "unnamed road") {
    return "";
  }
  // Strip leading plus code if followed by actual place name, e.g. "5V9G+2X Mumbai" -> "Mumbai"
  const tokens = cleaned.split(/\s+/);
  if (tokens.length > 1 && PLUS_CODE_REGEX.test(tokens[0])) {
    cleaned = tokens.slice(1).join(" ").trim();
  } else if (PLUS_CODE_REGEX.test(cleaned)) {
    return "";
  }
  if (isRawCoordinates(cleaned)) return "";
  return cleaned.replace(/^,+|,+$/g, "").trim();
};

/**
 * Deduplicates address parts case-insensitively while preserving order.
 */
const dedupeParts = (parts: string[]): string[] => {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of parts) {
    const part = cleanAddressPart(raw);
    if (!part) continue;
    const key = part.toLowerCase();
    if (seen.has(key)) continue;
    // Skip if already contained as a whole phrase in an existing part
    const alreadyContained = result.some((existing) =>
      existing.toLowerCase().includes(key),
    );
    if (alreadyContained) continue;
    seen.add(key);
    result.push(part);
  }
  return result;
};

const buildPrimaryAndSecondary = (fields: {
  building: string;
  street: string;
  landmark: string;
  sublocality: string;
  locality: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}): { primaryAddress: string; secondaryAddress: string; formattedAddress: string } => {
  const primaryParts = dedupeParts([
    fields.building || fields.landmark || fields.sublocality || fields.street,
    fields.sublocality && fields.sublocality !== fields.building
      ? fields.sublocality
      : fields.locality,
  ]);

  const primaryAddress =
    primaryParts.slice(0, 2).join(", ") ||
    cleanAddressPart(fields.city) ||
    cleanAddressPart(fields.state) ||
    "Selected Location";

  const stateWithPin = [cleanAddressPart(fields.state), cleanAddressPart(fields.pincode)]
    .filter(Boolean)
    .join(" ");

  const secondaryParts = dedupeParts([
    fields.street,
    fields.sublocality,
    fields.locality,
    fields.city,
    stateWithPin,
    fields.country,
  ]);

  const secondaryAddress = secondaryParts.join(", ");
  const formattedAddress = dedupeParts([primaryAddress, secondaryAddress]).join(", ");

  return {
    primaryAddress,
    secondaryAddress: secondaryAddress || primaryAddress,
    formattedAddress: formattedAddress || primaryAddress,
  };
};

export const normalizeGoogleAddress = (
  result: GoogleGeocodeResult,
  latitude?: number,
  longitude?: number,
): NormalizedAddress => {
  const components = result.address_components || [];

  const getComp = (...types: string[]): string => {
    for (const t of types) {
      const found = components.find((c) => c.types.includes(t));
      if (found?.long_name) {
        const cleaned = cleanAddressPart(found.long_name);
        if (cleaned) return cleaned;
      }
    }
    return "";
  };

  const streetNumber = getComp("street_number");
  const route = getComp("route");
  const street = [streetNumber, route].filter(Boolean).join(" ");

  const rawName = cleanAddressPart(result.name);
  const premise = getComp("premise", "subpremise");
  const building =
    rawName && !isPlusCode(rawName) && rawName.toLowerCase() !== route.toLowerCase()
      ? rawName
      : premise;

  const landmark = getComp("landmark", "point_of_interest", "neighborhood");
  const sublocality2 = getComp("sublocality_level_2", "neighborhood");
  const sublocality1 = getComp("sublocality_level_1", "sublocality");
  const sublocality = sublocality2 || sublocality1;
  const locality = sublocality1 || getComp("locality");
  const city =
    getComp("locality") ||
    getComp("administrative_area_level_3") ||
    getComp("administrative_area_level_2");
  const district = getComp("administrative_area_level_2");
  const state = getComp("administrative_area_level_1");
  let pincode = getComp("postal_code");
  if (!pincode && result.formatted_address) {
    const match = result.formatted_address.match(PINCODE_REGEX);
    if (match) pincode = match[0];
  }
  const country = getComp("country");

  const lat = latitude ?? result.geometry?.location?.lat ?? 0;
  const lng = longitude ?? result.geometry?.location?.lng ?? 0;

  const { primaryAddress, secondaryAddress, formattedAddress } =
    buildPrimaryAndSecondary({
      building,
      street,
      landmark,
      sublocality,
      locality,
      city,
      state,
      pincode,
      country,
    });

  return {
    building,
    street,
    landmark,
    sublocality,
    locality,
    city,
    district,
    state,
    pincode,
    country,
    latitude: lat,
    longitude: lng,
    primaryAddress,
    secondaryAddress,
    formattedAddress,
  };
};

export const normalizeExpoAddress = (
  item: Location.LocationGeocodedAddress,
  latitude: number,
  longitude: number,
): NormalizedAddress => {
  const building = cleanAddressPart(item.name);
  const street = cleanAddressPart(
    [item.streetNumber, item.street].filter(Boolean).join(" "),
  );
  const sublocality = cleanAddressPart(item.district);
  const locality = cleanAddressPart(item.subregion || item.city);
  const city = cleanAddressPart(item.city || item.subregion);
  const district = cleanAddressPart(item.subregion);
  const state = cleanAddressPart(item.region);
  const pincode = cleanAddressPart(item.postalCode);
  const country = cleanAddressPart(item.country);

  const { primaryAddress, secondaryAddress, formattedAddress } =
    buildPrimaryAndSecondary({
      building,
      street,
      landmark: "",
      sublocality,
      locality,
      city,
      state,
      pincode,
      country,
    });

  return {
    building,
    street,
    landmark: "",
    sublocality,
    locality,
    city,
    district,
    state,
    pincode,
    country,
    latitude,
    longitude,
    primaryAddress,
    secondaryAddress,
    formattedAddress,
  };
};
