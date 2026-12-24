# Base scene SVG registrations

Reusable, landmark-free base scenes used by the 600-hub background manifest.

- metropolis.svg — dense metropolitan skyline
- regional-city.svg — medium-density regional city
- suburban.svg — low-rise town and suburban edge
- rural.svg — agricultural settlement and open fields
- coastal.svg — coastal town, island and water
- mountain.svg — mountain-valley landscape
- port.svg — harbor, piers, ferry vessels and waterfront
- airport.svg — terminal, apron, runway and aircraft

Registration rules:
- Every hub in `data/backgrounds/manifest.json` selects a base scene by its `artFamily`.
- Unique landmarks remain separate overlays and are only registered to verified local hubs.
- Station hubs receive a horizontal railway-track foreground layer at runtime.
- Destination/tourism hubs never receive railway tracks.
- Port and airport hubs use dedicated transport-scene backgrounds.
- Seasonal, time-of-day, and weather changes remain runtime effects.
- These are reusable scene-family assets, not 600 individually drawn illustrations.
- Canvas: 2400 × 800 (3:1), matching the hub header composition.
