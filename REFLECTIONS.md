# Reflections: IP Address Tracker

> *Documentation structure adapted from [Othneil Drew's Best-README-Template](https://github.com/othneildrew/Best-README-Template) and [GitHub Flavored Markdown](https://github.github.com/gfm/).*

A summary of the engineering lessons, debugging breakthroughs, and architectural takeaways gained while building and refining the **IP Address Tracker** application.

## Project Links

* **Live Application:** https://terrell-c-reese.github.io/Project-1-IP-Tracking-App/
* **Repository:** https://github.com/Terrell-C-Reese/Project-1-IP-Tracking-App
* **Main Documentation:** [README.md](./README.md)

---

## Table of Contents

* [Project Links](#project-links)
* [Reflections From The Project](#reflections-from-the-project)
* [Key Engineering Takeaways](#key-engineering-takeaways)
* [Author](#author)

---

## Reflections From The Project

Building this IP Address Tracker taught me how much thoughtful engineering happens behind even a clean, simple user interface. While the front end only displays a single search bar, four data fields, and a map, connecting them reliably required careful planning around user input, asynchronous requests, and third-party API limits.

My biggest takeaway came from working with regular expressions to sort IPv4 addresses, IPv6 addresses, and domain names in `ipifyService.ts`. Initially, I viewed regex as a straightforward filter, but walking through real-world edge cases showed me how easily a small oversight can cause bugs or waste API credits. For example, relying on an uncompressed IPv6 pattern meant shortened `::` addresses could be misrouted as domains, while treating any non-IP string as a valid domain allowed obvious typos to reach the server. I learned that regex works best for clear, predictable patterns—and that pairing it with domain validation and built-in browser tools like the `URL` parser creates a much safer fallback system.

I also gained a deeper appreciation for defensive front-end architecture. Using TypeScript interfaces kept data shapes consistent across files, while adding an `AbortController` prevented fast, consecutive searches from overwriting newer results with stale data. On the visual side, integrating Leaflet taught me how small details—like anchoring a custom SVG pin to its bottom tip, calling `invalidateSize()` on resize, and inverting map tiles without distorting marker colors—directly impact usability and accessibility.

Overall, this project shifted my mindset from simply making features work to anticipating what happens when inputs are messy, networks are slow, or API responses are incomplete. Those lessons give me a stronger foundation for building resilient, user-centered web applications moving forward.

---

## Key Engineering Takeaways

| **Focus Area** | **Lesson Learned** |
|---|---|
| **Input Routing & Regex (`ipifyService.ts`)** | Regex excels at strict, predictable patterns (like `0–255` IPv4 octets), while built-in tools like `new URL()` and explicit domain gatekeeping prevent compressed IPv6 (`::`) or typos from wasting API credits. |
| **Async Request Safety (`main.ts`)** | Pairing `AbortController` with TypeScript interfaces prevents race conditions during rapid searches and guarantees consistent data handling across modules. |
| **Map UX & Accessibility (`mapManager.ts` & `style.css`)** | Fine-grained details—such as setting `iconAnchor` to the pin's bottom tip, calling `invalidateSize()`, and targeting `.leaflet-tile` for dark-mode filters—keep interactive maps accurate and accessible. |

---

## Author

**Terrell C. Reese**

* GitHub: [@Terrell-C-Reese](https://github.com/Terrell-C-Reese)

