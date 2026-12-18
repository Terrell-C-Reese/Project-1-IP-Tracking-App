# IP Address Tracker

> *README structure adapted from [Othneil Drew's Best-README-Template](https://github.com/othneildrew/Best-README-Template) and [GitHub Flavored Markdown](https://github.github.com/gfm/).*

A responsive, accessible web application that locates IPv4 addresses, IPv6 addresses, and domain names on an interactive map. On initial load, the app detects the visitor's public IP address and renders its geolocation details, timezone, ISP, and coordinates.

## Live Demo & Preview

* **Live Application:** https://terrell-c-reese.github.io/Project-1-IP-Tracking-App/
* **Repository:** https://github.com/Terrell-C-Reese/Project-1-IP-Tracking-App
* **Presentation:** https://shorturl.at/Uq7vx

![IP Address Tracker Preview](./public/screenshot.png)

> **Tip:** Save a screenshot of your deployed application as `screenshot.png` inside your `public/` folder (or update the path above) so it renders automatically on GitHub.

---

## Table of Contents

* [Live Demo & Preview](#live-demo--preview)
* [Features](#features)
* [Tech Stack](#tech-stack)
* [Project Architecture](#project-architecture)
* [Getting Started](#getting-started)
  * [Prerequisites](#prerequisites)
  * [Installation & Local Development](#installation--local-development)
  * [Environment Variables](#environment-variables)
  * [Production Build](#production-build)
* [Deep-Dive Code Walkthrough](#deep-dive-code-walkthrough)
  * [1. Input Parsing & Regex Breakdown (`ipifyService.ts`)](#1-input-parsing--regex-breakdown-ipifyservicets)
  * [2. Race-Condition Protection with `AbortController` (`main.ts`)](#2-race-condition-protection-with-abortcontroller-maints)
  * [3. HTTP Error Mapping & Nominatim Fallback (`ipifyService.ts`)](#3-http-error-mapping--nominatim-fallback-ipifyservicets)
  * [4. Custom Leaflet Pin & Selective Dark Theme (`mapManager.ts` & `style.css`)](#4-custom-leaflet-pin--selective-dark-theme-mapmanagerts--stylecss)
* [Accessibility Highlights](#accessibility-highlights)
* [Known Edge Cases & Future Improvements](#known-edge-cases--future-improvements)
* [Author](#author)

---

## Features

* **Automatic Visitor Lookup:** Fetches and displays the user's current public IP address and location immediately upon page load.
* **IP & Domain Search:** Supports IPv4 addresses (e.g., `8.8.8.8`), uncompressed IPv6 addresses, and domain names (automatically stripping `http://`, `https://`, and URL paths).
* **Interactive Leaflet Map:** Displays a custom emerald SVG location marker anchored precisely at the target coordinates.
* **Dark & Light Map Themes:** Includes an accessible bottom-left map control to toggle between custom CSS-inverted dark tiles and standard OpenStreetMap light tiles without distorting marker colors.
* **Nominatim Fallback Geocoding:** Automatically resolves city/region coordinates via OpenStreetMap's Nominatim API if an IPify response omits latitude or longitude.
* **Race-Condition Protection:** Uses `AbortController` to cancel in-flight requests whenever a user submits a new search rapidly.
* **Responsive Floating UI:** Adapts seamlessly across mobile and desktop viewports using Bootstrap 5 grid utilities and custom CSS layering.

---

## Tech Stack

* **Language:** TypeScript
* **Build Tool:** Vite
* **Styling:** Bootstrap 5, Custom CSS3 (`Rubik` typography, custom charcoal & emerald palette)
* **Mapping:** Leaflet.js & OpenStreetMap Tiles
* **APIs:**
  * IPify IP Geolocation API (v2)
  * OpenStreetMap Nominatim Search API (coordinate fallback)

---

## Project Architecture

```text
Project-1-IP-Tracking-App/
├── .github/workflows/       # GitHub Actions deployment workflows
├── public/                  # Static public assets (and preview screenshot)
├── src/
│   ├── services/
│   │   └── ipifyService.ts  # Input parsing, IPify API calls, HTTP error mapping, Nominatim fallback
│   ├── types/
│   │   └── ipify.ts         # TypeScript interfaces for API responses and parsed search queries
│   ├── utils/
│   │   └── mapManager.ts    # Leaflet map initialization, custom SVG pin, and light/dark theme toggle
│   ├── main.ts              # DOM orchestration, form submission, AbortController, and UI updates
│   └── style.css            # Custom dark-charcoal/emerald theme, floating card positioning, tile filters
├── index.html               # Semantic HTML5 layout with ARIA landmarks and live regions
├── package.json             # Project dependencies and npm scripts
├── tsconfig.json            # TypeScript compiler configuration
├── vite.config.ts           # Vite build and GitHub Pages base configuration
├── REFLECTIONS.md           # Engineering reflections and lessons learned
└── README.md                # Project documentation
```

---

## Getting Started

### Prerequisites

* **Node.js** (v18 or higher recommended) and **npm**
* A free API key from IPify

### Installation & Local Development

1. **Clone the repository:**

   ```bash
   git clone https://github.com/Terrell-C-Reese/Project-1-IP-Tracking-App.git
   cd Project-1-IP-Tracking-App
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Configure your environment variables** (see [Environment Variables](#environment-variables) below).

4. **Start the Vite development server:**

   ```bash
   npm run dev
   ```

### Environment Variables

Create a `.env` file in the root directory of the project and add your IPify API key:

```env
VITE_IPIFY_API_KEY=your_actual_ipify_api_key
```

> **Note:** Never commit your `.env` file to version control. Ensure `.env` is listed in `.gitignore`.

### Production Build

To compile TypeScript and bundle the production assets into `dist/`:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

---

## Deep-Dive Code Walkthrough

### 1. Input Parsing & Regex Breakdown (`ipifyService.ts`)

Because the IPify API requires different URL parameters for IPs (`?ipAddress=`) versus websites (`?domain=`), `parseSearchInput()` uses three regular expressions to classify and sanitize user input before making a network request.

#### A. `IPV4_REGEX` — Enforcing Valid `0–255` Octets

```ts
// src/services/ipifyService.ts
const IPV4_REGEX =
  /^(25[0-5]|2[0-4]\d|[01]?\d\d?)\.(25[0-5]|2[0-4]\d|[01]?\d\d?)\.(25[0-5]|2[0-4]\d|[01]?\d\d?)\.(25[0-5]|2[0-4]\d|[01]?\d\d?)$/;
```

| **Piece** | **Role in Pattern Matching** | **Examples Matched** |
|---|---|---|
| `^` and `$` | **Start & End Anchors:** Locks the match to the entire string so extra words or characters cannot slip in. | Matches `8.8.8.8`, blocks `my ip is 8.8.8.8` |
| `25[0-5]` | Matches `25` followed by `0` through `5`. | `250` to `255` |
| `\|` | **OR Operator:** Evaluates the next digit pattern if the previous one did not match. | — |
| `2[0-4]\d` | Matches `2`, followed by `0–4`, followed by any single digit (`\d`). | `200` to `249` |
| `[01]?\d\d?` | Optional `0` or `1`, one required digit (`\d`), and one optional trailing digit (`\d?`). | `0` to `199` (1-, 2-, or 3-digit numbers) |
| `\.` | **Escaped Dot:** Matches a literal period (`.`) separating each octet instead of regex's wildcard `.`. | `.` |

#### B. `IPV6_REGEX` — Matching 8-Block Hexadecimal Addresses

```ts
// src/services/ipifyService.ts
const IPV6_REGEX = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
```

| **Piece** | **Role in Pattern Matching** | **Examples Matched** |
|---|---|---|
| `^` and `$` | **Start & End Anchors:** Ensures the entire input is a valid IPv6 address from start to finish. | — |
| `[0-9a-fA-F]` | **Hexadecimal Character Class:** Matches digits `0–9` and letters `a–f` (case-insensitive). | `0`, `9`, `a`, `F` |
| `{1,4}` | **Quantifier:** Requires between 1 and 4 hexadecimal characters per group. | `1`, `db8`, `85a3` |
| `:` | **Literal Colon:** Separates adjacent hexadecimal blocks. | `:` |
| `(...){7}` | **Group Repetition:** Repeats the `(1–4 hex chars + colon)` block exactly 7 times. | First 7 blocks + colons |
| `[0-9a-fA-F]{1,4}` | **Final 8th Block:** Matches the closing 1 to 4 hex characters with no trailing colon. | `7334` |

#### C. Domain Sanitizer — Stripping Protocols & URL Paths

```ts
// src/services/ipifyService.ts
const cleanedDomain = trimmed.replace(/^https?:\/\//i, "").split("/")[0];
```

| **Piece** | **Role in Pattern Matching** | **Examples Matched** |
|---|---|---|
| `^` | **Start Anchor:** Only strips `http://` or `https://` at the very beginning of the string. | — |
| `http` | Matches the literal protocol prefix `http`. | `http` |
| `s?` | **Optional `s`:** Matches both unencrypted (`http`) and secure (`https`) links. | `http` or `https` |
| `:\/\/` | **Escaped Slashes:** Matches `://` (`\` escapes the forward slashes so they do not close the regex literal). | `://` |
| `/i` | **Case-Insensitive Flag:** Matches `HTTP://`, `Https://`, and `https://` equally. | `HTTPS://` |
| `.split("/")[0]` | **Path Trimmer:** Discards any route path after the first `/` (turning `https://github.com/user` into `github.com`). | `github.com` |

---

### 2. Race-Condition Protection with `AbortController` (`main.ts`)

```ts
// src/main.ts
activeSearch?.abort();
const controller = new AbortController();
activeSearch = controller;

try {
  const data = await fetchIpGeolocation(query, controller.signal);
  renderIpDetails(data);
} catch (error: unknown) {
  if (controller.signal.aborted) {
    return;
  }
  // Handle real network or API errors...
} finally {
  if (activeSearch === controller) {
    activeSearch = undefined;
    // Reset loading spinner and aria-busy...
  }
}
```

| **Snippet** | **Role in Preventing Bugs** |
|---|---|
| `activeSearch?.abort()` | Uses **optional chaining (`?.`)** to cancel any in-flight `fetch()` request if the user submits a second search before the first finishes, preventing slow responses from overwriting newer results. |
| `controller.signal` | Connects the `AbortController` to both the IPify request and any Nominatim fallback request in `ipifyService.ts`. |
| `if (controller.signal.aborted) return;` | Exits silently when a request throws an `AbortError` due to cancellation, ensuring the UI never flashes a false error message. |
| `if (activeSearch === controller)` | Guards the `finally` cleanup block so an aborted older request cannot prematurely clear the loading spinner of a newer active request. |

---

### 3. HTTP Error Mapping & Nominatim Fallback (`ipifyService.ts`)

```ts
// src/services/ipifyService.ts
const API_KEY: string = import.meta.env.VITE_IPIFY_API_KEY ?? "";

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
```

| **Snippet** | **Role in Reliability** |
|---|---|
| `?? ""` | **Nullish Coalescing:** Falls back to an empty string only if `VITE_IPIFY_API_KEY` is `null` or `undefined`, allowing the explicit missing-key check to throw a clear `IpifyApiError`. |
| `mapIpifyHttpError(response.status)` | Translates raw HTTP codes (`401`, `403`, `422`, `429`, `5xx`) into actionable user messages (such as invalid API key, exhausted credits, or malformed input). |
| `resolveFallbackCoords(...)` | Queries OpenStreetMap's Nominatim API using `[city, region, country].filter(Boolean).join(", ")` whenever IPify omits numeric coordinates, falling back to `[39.9526, -75.1652]` (Philadelphia) if no match is found. |

---

### 4. Custom Leaflet Pin & Selective Dark Theme (`mapManager.ts` & `style.css`)

```ts
// src/utils/mapManager.ts
const customIcon = L.divIcon({
  className: "custom-pin",
  html: `<svg xmlns="http://www.w3.org/2000/svg" width="46" height="56" role="img" aria-label="Target IP Location Pin">...</svg>`,
  iconSize: L.point(46, 56),
  iconAnchor: L.point(23, 56),
});
```

```css
/* src/style.css */
.tracker-header {
  z-index: 1000;
}

.info-card-float {
  transform: translateY(45%);
  margin-top: -1.5rem;
}

.tracker-map.map-theme-dark .leaflet-tile {
  filter: invert(100%) hue-rotate(180deg) brightness(0.8) contrast(0.9);
}
```

| **Snippet** | **Role in UI & Map Accuracy** |
|---|---|
| `iconAnchor: L.point(23, 56)` | Anchors the SVG pin at its exact bottom tip (half of the `46px` width, full `56px` height) instead of Leaflet's default top-left `(0, 0)` corner, preventing marker drift when zooming. |
| `.map-theme-dark .leaflet-tile` | Applies `invert()` and `hue-rotate()` **only to map tile images** rather than the whole `map` container, turning roads and water dark while keeping the emerald SVG pin and toggle button in their true colors. |
| `z-index: 1000` + `translateY(45%)` | Floats the results card across the boundary between the header and the map while staying above Leaflet's internal `z-index` layers (`400–700`). |
| `this.map.invalidateSize()` | Forces Leaflet to recalculate container dimensions after initialization and coordinate updates so map tiles never render half-blank. |

---

## Accessibility Highlights

* **Semantic Landmarks:** Uses `<header role="banner">`, `<form role="search">`, and `<main id="map" role="region">` with descriptive `aria-label` attributes.
* **Screen-Reader Live Announcements:** Dedicated `#search-status` (`role="status"`, `aria-live="polite"`) and `#error-message` (`role="alert"`, `aria-live="assertive"`) announce loading states and validation errors automatically.
* **Busy State Management:** Sets `aria-busy="true"` on `#search-form` and swaps the submit button icon for an accessible spinner during active requests.
* **Keyboard & Focus Support:** Provides high-contrast `:focus-visible` outlines on the search input, submit button, map container (`tabindex="0"`), and map theme toggle (`aria-pressed`).

---

## Known Edge Cases & Future Improvements

* **Compressed IPv6 Support (`::`):** `IPV6_REGEX` currently matches full 8-block IPv6 addresses; compressed notation (e.g., `2606:4700:4700::1111`) can be supported using a browser `new URL()` validation helper.
* **Client-Side Domain Gatekeeping:** Adding a domain format regex before calling `fetch()` would catch typos and out-of-range IPs locally without spending IPify API credits.
* **Port & Query Stripping:** Extending URL cleanup to split on `?` and `:` will handle pasted URLs containing query parameters or port numbers.

---

## Author

**Terrell C. Reese**

* GitHub: @Terrell-C-Reese
