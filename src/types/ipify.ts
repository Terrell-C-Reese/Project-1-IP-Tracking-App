export interface IpLocation {
  country: string;
  region: string;
  timezone: string;
  city?: string;
  lat?: number;
  lng?: number;
  postalCode?: string;
  geonameId?: number;
}

export interface IpAsInfo {
  asn: number;
  name: string;
  route: string;
  domain: string;
  type: string;
}

export interface IpGeolocationResponse {
  ip: string;
  location: IpLocation;
  domains?: string[];
  as?: IpAsInfo;
  isp: string;
}

export interface AccountBalanceResponse {
  credits: number;
}

export type QueryType = "ip" | "domain" | "current";

export interface ParsedSearchQuery {
  type: QueryType;
  value: string;
}