# Localization workflow

## Supported languages
- Japanese (ja): source language and fallback.
- English (en): every player-facing string must have an English equivalent.

## Mandatory rule for future updates
Whenever a feature, screen, facility, attraction, souvenir, transport service, pass, event, mission, notification, or other player-facing content is added or changed:

1. Add or update the Japanese source string.
2. Add its English translation to `data/i18n-en.json` in the same change.
3. For data-backed names and descriptions, include the exact complete source string as a dictionary key. Do not rely on partial phrase replacement for proper nouns.
4. For composed UI labels, translate the static labels and dynamic data values separately. Use `escapeGameText(value)` when inserting dynamic text into HTML; it HTML-escapes and localizes the value.
5. For static screen text, keep it in the dictionary and call `translateUiDom` after rendering. New screens should be rendered through `showSubScreen` / `renderGameFrame` so the current language is applied immediately.
6. Translate accessible labels and placeholders too. The DOM localization layer handles `title`, `aria-label`, and `placeholder` attributes.
7. Never change IDs, internal keys, transport node IDs, or save-data identifiers for translation. Only translate player-facing values.

## Data localization
The English dictionary is loaded once from `data/i18n-en.json`. All values displayed to players should pass through `escapeGameText` or the DOM localization layer. This keeps Japanese source data intact for saves, comparisons, routing, and game logic.

## Release gate for public releases
Do not update the app version until all of the following are checked:
- Title screen, settings, feedback screen, and souvenir encyclopedia.
- Setup and every game mode.
- Station hub, town walking, attractions, restaurants, lodging, souvenir shops.
- Rail, bus, ferry, flight, taxi, timetable, route search, passes, and maps.
- Stamp rallies, lottery, horse racing, score attack, records, dialogs, notifications, and game-over/clear screens.
- No unintended Japanese remains in English mode. Japanese proper nouns that are intentionally retained must be explicitly reviewed.
- A fresh install can load all required game data while offline after the initial app-shell cache completes.
- Switching ja → en → ja → en does not lose or corrupt source text.
- New content added during the release has matching dictionary entries.

## v1.1.0 localization audit

The v1.1.0 pass added 510 exact dictionary entries for newly added restaurant names/descriptions, missing transport service labels, souvenir-shop descriptions, and uncovered display categories. Continue checking new player-facing strings against the dictionary before every release.

## Important limitation
There is no external machine-translation service running inside the offline game. “Automatic English support” is implemented by the development workflow: every future content addition must include its English dictionary entry in the same update, and the app applies it automatically at runtime. Unknown strings must not silently be treated as translated.
