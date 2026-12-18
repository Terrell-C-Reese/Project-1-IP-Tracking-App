import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapTheme = "dark" | "light";

const TILE_URLS: Record<MapTheme, string> = {
  dark: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
  light: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
};

export class MapManager {
  private map: L.Map;
  private marker: L.Marker;
  private tileLayer: L.TileLayer;
  private currentTheme: MapTheme = "dark";
  private toggleButton: HTMLButtonElement | null = null;

  constructor(
    containerId: string,
    initialCoords: L.LatLngExpression = [39.9526, -75.1652]
  ) {
    this.map = L.map(containerId, {
      zoomControl: false,
    }).setView(initialCoords, 13);

    this.tileLayer = L.tileLayer(TILE_URLS.dark, {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(this.map);

    const customIcon = L.divIcon({
      className: "custom-pin",
      html: `<svg xmlns="http://www.w3.org/2000/svg" width="46" height="56" role="img" aria-label="Target IP Location Pin"><path fill="#10b981" stroke="#181a1b" stroke-width="2" fill-rule="evenodd" d="M39.263 7.673c8.897 8.812 8.966 23.168.153 32.065l-.153.153L23 56 6.737 39.89C-2.16 31.079-2.23 16.723 6.584 7.826l.153-.152c9.007-8.922 23.52-8.922 32.526 0zM23 14.435c-5.211 0-9.436 4.185-9.436 9.347S17.79 33.128 23 33.128s9.436-4.184 9.436-9.346S28.21 14.435 23 14.435z"/></svg>`,
      iconSize: L.point(46, 56),
      iconAnchor: L.point(23, 56),
    });

    this.marker = L.marker(initialCoords, {
      icon: customIcon,
      title: "Located IP Address",
      alt: "Map marker showing the geolocation of the IP address",
    }).addTo(this.map);

    this.addThemeToggleControl();
    setTimeout(() => this.map.invalidateSize(), 0);
  }

  private addThemeToggleControl(): void {
    const ThemeControl = L.Control.extend({
      options: { position: "bottomleft" as L.ControlPosition },
      onAdd: (): HTMLElement => {
        const container = L.DomUtil.create("div", "leaflet-bar border-0 shadow-sm");
        const button = L.DomUtil.create(
          "button",
          "btn btn-sm fw-medium d-flex align-items-center gap-2 map-theme-btn",
          container
        );

        button.type = "button";
        button.setAttribute("aria-label", "Switch to light map tiles");
        button.setAttribute("aria-pressed", "false");
        button.innerHTML = `<span aria-hidden="true">☀️</span><span>Light Map</span>`;

        L.DomEvent.disableClickPropagation(container);
        L.DomEvent.on(button, "click", () => {
          this.toggleTheme();
        });

        this.toggleButton = button;
        return container;
      },
    });

    this.map.addControl(new ThemeControl());
  }

    public toggleTheme(): void {
      this.currentTheme = this.currentTheme === "dark" ? "light" : "dark";
      const isLight = this.currentTheme === "light";

      this.tileLayer.setUrl(TILE_URLS[this.currentTheme]);

      if (this.toggleButton) {
      this.toggleButton.setAttribute("aria-pressed", String(isLight));
      this.toggleButton.setAttribute(
        "aria-label",
        isLight ? "Switch to dark map tiles" : "Switch to light map tiles"
      );
      this.toggleButton.innerHTML = isLight
        ? `<span aria-hidden="true">🌙</span><span>Dark Map</span>`
        : `<span aria-hidden="true">☀️</span><span>Light Map</span>`;
    }
  }

  public updateLocation(lat: number, lng: number, zoom = 14): void {
    const coords: L.LatLngTuple = [lat, lng];
    this.map.setView(coords, zoom);
    this.marker.setLatLng(coords);
    this.map.invalidateSize();
  }
}


