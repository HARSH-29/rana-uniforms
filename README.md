# Rana Uniforms Cloth Calculator

A tiny offline-first PWA for calculating remaining thaan cloth while entering counts by size.

## Tech Stack

- Plain HTML, CSS, and JavaScript.
- PWA manifest so it can be installed on Android/iOS from the browser.
- Service worker cache so the app works offline after the first load.
- `data/catalog.json` for item types, sizes, and meter usage.
- Clear button in the remaining meter panel resets only size counts.

This keeps the app simple: there is no build step, no backend requirement, no login, and no database.

## Run Locally

```bash
python3 -m http.server 4173
```

Then open:

```text
http://localhost:4173
```

## Update Sizes Or Cloth Usage

Edit `data/catalog.json`.

Each item looks like this:

```json
{
  "id": "shirt-36",
  "name": "Shirt 36",
  "sizes": [
    { "label": "22", "meters": 1.2 },
    { "label": "24", "meters": 1.3 }
  ]
}
```

Add, remove, or reorder sizes in that file. The app updates automatically on refresh.

## Mobile Install

- Android Chrome: open the local/hosted URL, tap menu, then install/add to home screen.
- iPhone Safari: open the URL, tap share, then Add to Home Screen.

For install and offline behavior, serve the files over `http://localhost` during development or HTTPS when hosted.
