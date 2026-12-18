import type {
  AccountBalanceResponse,
  IpGeolocationResponse,
  ParsedSearchQuery,
} from "../types/ipify";

export class IpifyApiError extends Error {
  public readonly statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = "IpifyApiError";
    this.statusCode = statusCode;
  }
}

const API_KEY: string = import.meta.env.VITE_IPIFY_API_KEY ?? "";
const GEO_BASE_URL = "https://" + "geo.ipify.org/api/v2/country,city";
const BALANCE_URL = "https://" + "geo.ipify.org/service/account-balance";
const NOMINATIM_BASE_URL = "https://" + "nominatim.openstreetmap.org/search";

const IPV4_REGEX =
  /^(25[0-5]|2[0-4]\d|[01]?\d\d?)\.(25[0-5]|2[0-4]\d|[01]?\d\d?)\.(25[0-5]|2[0-4]\d|[01]?\d\d?)\.(25[0-5]|2[0-4]\d|[01]?\d\d?)$/;
const IPV6_REGEX = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;

export function parseSearchInput(rawInput: string): ParsedSearchQuery {
  const trimmed = rawInput.trim();

  if (!trimmed) {
    return { type: "current", value: "" };
  }

  if (IPV4_REGEX.test(trimmed) || IPV6_REGEX.test(trimmed)) {
    return { type: "ip", value: trimmed };
  }

  const cleanedDomain = trimmed.replace(/^https?:\/\//i, "").split("/")[0];
  return { type: "domain", value: cleanedDomain };
}

function mapIpifyHttpError(status: number): string {
  switch (status) {
    case 400:
      return "Bad request: missing or invalid query parameters.";
    case 401:
      return "Unauthorized: your IPify API key is missing or invalid.";
    case 403:
      return "Access restricted: check your IPify credit balance or API key.";
    case 422:
      return "Invalid IP address or domain. Please check your search term.";
    case 429:
      return "Rate limit exceeded (100 req/sec). Please wait a moment and retry.";
    default:
      return status >= 500
        ? "IPify server error. Please try again later."
        : "Unable to retrieve geolocation details.";
  }
}

async function resolveFallbackCoords(
  city: string | undefined,
  region: string,
  country: string,
  signal?: AbortSignal
): Promise<{ lat: number; lng: number }> {
  const geoUrl = new URL(NOMINATIM_BASE_URL);
  geoUrl.searchParams.set(
    "q",
    [city, region, country].filter(Boolean).join(", ")
  );
  geoUrl.searchParams.set("format", "json");
  geoUrl.searchParams.set("limit", "1");

  const response = await fetch(geoUrl.toString(), { signal });

  if (response.ok) {
    const results: Array<{ lat: string; lon: string }> = await response.json();
    if (results.length > 0) {
      return {
        lat: parseFloat(results[0].lat),
        lng: parseFloat(results[0].lon),
      };
    }
  }

  return { lat: 39.9526, lng: -75.1652 };
}

export async function fetchIpGeolocation(
  rawQuery = "",
  signal?: AbortSignal
): Promise<IpGeolocationResponse> {
  if (!API_KEY || API_KEY === "your_api_key_here") {
    throw new IpifyApiError("Missing valid VITE_IPIFY_API_KEY in your .env file.");
  }

  const parsed = parseSearchInput(rawQuery);
  const url = new URL(GEO_BASE_URL);
  url.searchParams.set("apiKey", API_KEY);

  if (parsed.type === "ip") {
    url.searchParams.set("ipAddress", parsed.value);
  } else if (parsed.type === "domain") {
    url.searchParams.set("domain", parsed.value);
  }

  const response = await fetch(url.toString(), { signal });

  if (!response.ok) {
    throw new IpifyApiError(mapIpifyHttpError(response.status), response.status);
  }

  const data: IpGeolocationResponse = await response.json();

  if (
    typeof data.location.lat !== "number" ||
    typeof data.location.lng !== "number"
  ) {
    const coords = await resolveFallbackCoords(
      data.location.city,
      data.location.region,
      data.location.country,
      signal
    );
    data.location.lat = coords.lat;
    data.location.lng = coords.lng;
  }

  return data;
}

export async function fetchCreditBalance(): Promise<number> {
  if (!API_KEY) return 0;

  const url = new URL(BALANCE_URL);
  url.searchParams.set("apiKey", API_KEY);

  const response = await fetch(url.toString());
  if (!response.ok) return 0;

  const data: AccountBalanceResponse = await response.json();
  return data.credits;
}
