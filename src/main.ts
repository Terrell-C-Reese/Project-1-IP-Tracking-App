import { fetchIpGeolocation, IpifyApiError } from "./services/ipifyService";
import { MapManager } from "./utils/mapManager";
import type { IpGeolocationResponse } from "./types/ipify";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "./style.css";
import 'leaflet/dist/leaflet.css';

function getRequiredElement<Type extends HTMLElement>(selector: string): Type {
  const element = document.querySelector<Type>(selector);
  if (!element) {
    throw new Error(`Required DOM element not found: ${selector}`);
  }
  return element;
}

const searchForm = getRequiredElement<HTMLFormElement>("#search-form");
const ipInput = getRequiredElement<HTMLInputElement>("#ip-input");
const searchButton = getRequiredElement<HTMLButtonElement>(".tracker-btn");
const searchStatus = getRequiredElement<HTMLParagraphElement>("#search-status");
const errorMessage = getRequiredElement<HTMLParagraphElement>("#error-message");

const ipDisplay = getRequiredElement<HTMLParagraphElement>("#ip-display");
const locationDisplay = getRequiredElement<HTMLParagraphElement>("#location-display");
const timezoneDisplay = getRequiredElement<HTMLParagraphElement>("#timezone-display");
const ispDisplay = getRequiredElement<HTMLParagraphElement>("#isp-display");

const mapManager = new MapManager("map");

const searchButtonMarkup = searchButton.innerHTML;
let activeSearch: AbortController | undefined;

function renderIpDetails(data: IpGeolocationResponse): void {
  const { ip, location, isp } = data;
  const formattedLocation = [
    location.city,
    location.region,
    location.country,
    location.postalCode,
  ]
    .filter(Boolean)
    .join(", ");

  ipDisplay.textContent = ip || "N/A";
  locationDisplay.textContent = formattedLocation || "N/A";
  timezoneDisplay.textContent = location.timezone
    ? `UTC ${location.timezone}`
    : "N/A";
  ispDisplay.textContent = isp || "N/A";

  if (typeof location.lat === "number" && typeof location.lng === "number") {
    mapManager.updateLocation(location.lat, location.lng);
  }
}

async function handleSearch(query = ""): Promise<void> {
  activeSearch?.abort();
  const controller = new AbortController();
  activeSearch = controller;

  errorMessage.textContent = "";
  searchStatus.textContent = "Searching...";
  searchForm.setAttribute("aria-busy", "true");
  searchButton.setAttribute("aria-label", "Searching");
  searchButton.innerHTML =
    '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span>';

  try {
    const data = await fetchIpGeolocation(query, controller.signal);
    renderIpDetails(data);
  } catch (error: unknown) {
    if (controller.signal.aborted) {
      return;
    }

    if (error instanceof IpifyApiError) {
      errorMessage.textContent = error.message;
    } else if (error instanceof Error) {
      errorMessage.textContent = error.message;
    } else {
      errorMessage.textContent = "An unexpected error occurred.";
    }
  } finally {
    if (activeSearch === controller) {
      activeSearch = undefined;
      searchStatus.textContent = "";
      searchForm.removeAttribute("aria-busy");
      searchButton.setAttribute(
        "aria-label",
        "Submit IP address or domain search"
      );
      searchButton.innerHTML = searchButtonMarkup;
    }
  }
}

searchForm.addEventListener("submit", (event: SubmitEvent) => {
  event.preventDefault();
  const query = ipInput.value.trim();

  if (!query) {
    errorMessage.textContent = "Please enter an IP address or domain.";
    return;
  }

  void handleSearch(query);
});

window.addEventListener("DOMContentLoaded", () => {
  void handleSearch();
});
