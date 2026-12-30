# HaulCast: weather-aware truck routing

Compares three truck routes across the US, checks the weather at the truck's ETA every 10, 25 or 50 miles, and
recommends the safest one. The map shows the routes, checkpoints, risk levels, ETAs and a 48-hour weather heatmap.

**Live app: https://haulcast.dmsmariko.workers.dev**

New here? Watch the [video](https://www.loom.com/share/d82260a6f67945ebace65536c7a8fd23), then read the [walkthrough](docs/WALKTHROUGH.md), which explains each trip and the rule
behind it.

This is the main repository. The project has three:

| Repository | Role |
| --- | --- |
| **haulcast-web** (this one) | React, Material UI and MapLibre interface |
| [haulcast-api](https://github.com/Adama-mariko/haulcast-api) | Django REST API with routing, weather, risk rules and recommendation |
| [haulcast-infra](https://github.com/Adama-mariko/haulcast-infra) | Cloudflare deployment, with Django in a Docker container |

## Features

- Origin, destination, departure date and time, and load weight, with US cities, local time zones and US units
- Up to three distinct routes, ranked by fewest Severe miles, fewest High miles, lowest average risk, then shortest time
- Wind, rain, snow and load rules applied at each checkpoint, at the hour the truck gets there
- A route with No Travel weather is never recommended. When all have some, the app says not to depart
- A heatmap along the routes for risk, wind, rain or snow, with a slider and playback from 0 to 48 hours after departure, with a 5-second pause when the truck arrives
- Works on phones

The landing page is at `/` and the app at `/app`.

## See every risk level

Real weather is often calm. These addresses use real roads with invented weather, and show a "Demo weather" label:

- [`/app?demo=storm`](https://haulcast.dmsmariko.workers.dev/app?demo=storm): one No Travel route, one Severe route and a safe one
- [`/app?demo=closed`](https://haulcast.dmsmariko.workers.dev/app?demo=closed): no safe route

## How it works

```
React form -> Django -> OSRM         three routes
                     -> Open-Meteo   hourly forecast at the truck's ETA
                     -> risk rules, ranking and recommendation
           <- routes, checkpoints and heatmap series -> MapLibre map
```

All rules run in Django. The browser only draws the result, so the slider needs no network request.

## Run

No API key is needed. Clone the repositories side by side:

```bash
git clone https://github.com/Adama-mariko/haulcast-api.git backend
git clone https://github.com/Adama-mariko/haulcast-web.git frontend
```

In a first terminal, with Python 3.12 or newer:

```bash
cd backend
python -m venv .venv
.venv/Scripts/activate            # macOS and Linux: source .venv/bin/activate
pip install -r requirements.txt
python manage.py runserver
```

In a second one, with Node.js 22 or newer:

```bash
cd frontend
npm install
npm run dev                       # http://localhost:5173
```

Other commands here:

```bash
npm run dev:sample                # interface alone, with sample data
npm test
npm run lint
npm run build
```

## Decisions and limits

- Departures are limited to 48 hours ahead. Longer drives can end later, and the app then says from what time the
  forecast passes 48 hours.
- Average risk is weighted by miles. The checkpoints page writes the sum out.
- Routes come from a public car-routing server. They ignore low bridges, truck weight limits and rest stops, and the app
  says so.

The [API README](https://github.com/Adama-mariko/haulcast-api#decisions) explains these and the other choices.

## Data source

The app calls the Django API under `/api`. The contract is in `src/types.ts`. `npm run dev:sample` replaces it with
one built-in trip, Dallas, TX to Denver, CO: real roads, invented weather. Production builds leave the sample out.

| Endpoint | Body | Returns |
| --- | --- | --- |
| `GET /api/places?q=` | | `Place[]` |
| `POST /api/plan` | `TripRequest` | `TripPlan` |
| `POST /api/corridor` | `TripRequest` | `CorridorForecast` |

Errors return `{ "code", "message" }`, with the codes listed in `src/api/errors.ts`.

With `npm run dev:sample`, add `?scenario=no-travel`, `?scenario=weather-down` or `?scenario=stale-weather` to the URL to see those states.

## How the heatmap stays smooth

`src/lib/heatmapRaster.ts` computes each pixel's neighbors once per trip, then blends two forecast hours on a small
canvas laid over the map. The slider makes no network request and does not re-render the map component.
