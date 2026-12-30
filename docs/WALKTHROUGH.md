# HaulCast walkthrough

This page explains the video, which has no narration. Each section shows a trip, what the app answers and the rule behind
it.

**Video: https://www.loom.com/share/d82260a6f67945ebace65536c7a8fd23**

**Live app: https://haulcast.dmsmariko.workers.dev/app**

| Time | In the video |
| --- | --- |
| 0:00 | Landing page |
| 1:00 | Los Angeles to San Francisco, 36,000 lb: three routes, B recommended, C closed by rain ([section 2](#2-a-route-closed-by-rain)) |
| 1:30 | Wind and rain layers, then playback of routes B, A and C |
| 6:00 | Checkpoints page, with the weather and the reason for each risk level |
| 7:05 | The same trip with 51,000 lb: same answer, because the danger is rain and the load rules only cover wind |
| 10:10 | Cheyenne to Salt Lake City, 36,000 lb: 39 mph wind on route C ([section 3](#3-the-load-changes-the-risk)) |
| 13:50 | Checkpoints every 10, 50 and 25 miles |
| 16:50 | Los Angeles to Camarillo: closer checkpoints change the answer ([section 5](#5-closer-checkpoints-find-more)) |

Two results are only on this page: the Cheyenne trip with 45,000 lb, and a departure with no safe route.

The trips use the live forecast of December 30, 2026, around 3 PM Pacific. Real weather changes several times a day, so
the same trips give other results later. To see every risk level at any time, use the
[demo weather](../README.md#see-every-risk-level).

## 1. Plan a trip

The driver enters an origin, a destination, a departure date and time, and a load weight, then clicks
**Compare 3 routes**. The departure is in the local time of the origin and can be up to 48 hours ahead.

For each route, the app:

1. places a checkpoint every 10, 25 or 50 miles,
2. works out when the truck reaches each one,
3. reads the forecast for that place at that hour,
4. applies the wind, rain, snow and load rules.

## 2. A route closed by rain

**Los Angeles, CA to San Francisco, CA. December 31, 12:00 AM. 45,000 lb.**

![Route C is marked Do not drive because of heavy rain near Camarillo](no-travel.webp)

| Route | Drive time | High | Severe | No Travel | Average risk |
| --- | --- | --- | --- | --- | --- |
| **B, recommended** | 7 h 41 min | 25 mi | 0 mi | 0 mi | 1.12 |
| A | 7 h 06 min | 25 mi | 0 mi | 0 mi | 1.20 |
| C | 9 h 01 min | 0 mi | 25 mi | 25 mi | 1.45 |

- Route C meets 2.57 in/hr of rain at 1:01 AM. Rain above 1.00 in/hr is No Travel, so route C cannot be recommended.
- A and B have the same Severe and High miles. The next rule is the lowest average risk, so B wins even though A is
  35 minutes faster.

## 3. The load changes the risk

**Cheyenne, WY to Salt Lake City, UT. December 31, 8:00 AM. First 36,000 lb, then 45,000 lb.**

Only the weight changes between the two searches. Route C meets 39 mph wind at 10:52 AM:

| Load | Rule | Route C |
| --- | --- | --- |
| 36,000 lb | Wind from 35 to 44 mph is High | 25 High miles |
| 45,000 lb | The same wind with more than 40,000 lb is Severe | 25 Severe miles |

| 36,000 lb | 45,000 lb |
| --- | --- |
| ![Route C with 25 High miles](load-36.webp) | ![Route C with 25 Severe miles](load-45.webp) |

Route B is recommended both times. It takes 11 h 32 min, against 7 h 21 min for route A, because its average risk is
lower: 1.04 against 1.11. The order of the brief puts risk before time.

## 4. No safe route

**Los Angeles, CA to Camarillo, CA. December 31, 12:00 AM. 45,000 lb.**

![All three routes are marked Do not drive and the app says not to depart](do-not-depart.webp)

The heavy rain is over the destination when the truck arrives, so all three routes cross No Travel weather. The app
recommends none of them. It says **Do not depart** and offers to change the departure time.

## 5. Closer checkpoints find more

**Los Angeles, CA to Camarillo, CA. December 31, 8:00 AM. 36,000 lb.** From 16:50 in the video.

| Checkpoints | Recommended | Why |
| --- | --- | --- |
| Every 25 or 50 miles | A, 1 h 04 min | Every route is Low, so the shortest drive wins |
| Every 10 miles | C, 1 h 22 min | Routes A and B cross 1.05 in/hr of rain, which is No Travel |

On route A, the rain is at mile 10, in Burbank. Checkpoints 25 miles apart pass over it. On short trips or in changing
weather, 10 miles is the safer choice.

## 6. The map and the forecast slider

- **Risk, Wind, Rain, Snow** choose what the heatmap and the checkpoint labels show.
- **The slider** covers 0 to 48 hours after departure. The truck stands where it will be at that hour.
- **Play** moves one hour per second. It waits 5 seconds when the truck arrives, then shows the rest of the forecast.
- **A checkpoint** opens its place, arrival time, weather and the reason for its risk level.
- **10, 25 or 50 mi** changes the distance between checkpoints and keeps the chosen route.
- **View checkpoints** lists every checkpoint of the route and writes out how the average risk is calculated.

## 7. Risk rules

Each checkpoint takes the worst of its wind, rain and snow.

| | Low | Moderate | High | Severe | No Travel |
| --- | --- | --- | --- | --- | --- |
| Wind (mph) | under 25 | 25 to 34 | 35 to 44 | 45 to 54 | 55 or more |
| Rain (in/hr) | under 0.10 | from 0.10 | from 0.25 | from 0.50 | over 1.00 |
| Snow (in/hr) | under 0.5 | from 0.5 | from 1.0 | from 2.0 | over 3.0 |

The load can raise the wind risk:

- 45 to 54 mph with more than 30,000 lb is No Travel.
- 35 to 44 mph with more than 40,000 lb is Severe.

Routes with any No Travel miles are ruled out. The others are ranked by fewest Severe miles, fewest High miles, lowest
average risk, then shortest time.

## 8. Where to find it in the code

| Part | File |
| --- | --- |
| Risk and load rules | [`risk.py`](https://github.com/Adama-mariko/haulcast-api/blob/main/trips/services/risk.py) |
| Ranking and its explanation | [`recommendation.py`](https://github.com/Adama-mariko/haulcast-api/blob/main/trips/services/recommendation.py) |
| Three distinct routes | [`routing.py`](https://github.com/Adama-mariko/haulcast-api/blob/main/trips/services/routing.py) |
| Forecast at the truck's ETA | [`weather.py`](https://github.com/Adama-mariko/haulcast-api/blob/main/trips/services/weather.py) |
| Heatmap | [`heatmapRaster.ts`](../src/lib/heatmapRaster.ts) |
| Slider and playback | [`forecastClock.ts`](../src/lib/forecastClock.ts) |

The [main README](../README.md) covers the setup, and the
[API README](https://github.com/Adama-mariko/haulcast-api#decisions) explains the choices and known limits.
