# Little Tusk 🐘

A cozy focus timer where a baby elephant walks with you.

While you focus, your calf walks a month-long journey from Kerala's forests through Africa and Asia and back home. Finish a session and you reach new places and collect postcards. Give up and your calf takes a nap on the path. No guilt, just try again.

<p>
  <img src="screenshots/02-kerala-home.png" width="220" alt="Kerala Forest home screen" />
  <img src="screenshots/08-thai-walking.png" width="220" alt="Walking through the Thai Riverlands" />
  <img src="screenshots/11-memory-book.png" width="220" alt="Memory Book of postcards" />
</p>

## Features (web prototype)

- **Desktop and phone layouts:** on wide screens the walking scene fills the window with the timer and journey in a side panel; on phones it stays a single column. See [desktop screenshots](screenshots/web-desktop/desktop-clear.png).
- **Focus walks:** Pomodoro timer (15/25/45/60 min). The calf walks and the scenery scrolls while you focus.
- **The Long Walk:** 64 landmarks across 12 regions (Kerala, Thailand, the Serengeti, the Okavango, the Namib, the Congo, the Sahel, Sri Lanka, Assam, Nepal, Borneo and home to Kerala), unlocked by total focus time. About 30 days at 8 hours a day. See the [journey gallery](screenshots/android/journey/README.md).
- **Memory Book:** a postcard for every finished walk and every landmark reached ("elephants never forget").
- **Gentle consequence:** quitting early makes the calf fall asleep on the path.
- **Breaks:** tap the calf to make it splash water.
- **Grows up:** Newborn calf → Wobbly calf → Playful calf → Young elephant → Brave young elephant → Big sibling → Seasoned traveller → Wise elephant.
- **Weather modes:** Clear, Windy, Rainy or Snowfall (tap ☀️ in the header), shown in every region, each with its own looping sound. See [web](screenshots/web-weather/00-all-web-weather.png) and [Android](screenshots/android/weather/00-all-weather.png) screenshots.
- **New-region celebration:** a "Welcome to …" banner when a walk takes your calf into a new region.
- **Paper cut-out art style** throughout. Short sounds are generated in the browser; the weather loops are WAV files in `web-prototype/sounds/`.
- Progress is saved in the browser (localStorage).

## Run it

No build step. Serve the `web-prototype` folder with any static server:

```bash
python -m http.server 8765 --directory web-prototype
```

Then open http://localhost:8765. Turn on **Demo mode** in Settings to make 1 minute pass in 1 second.

## Project layout

| Folder | What's inside |
|---|---|
| `web-prototype/` | The app: `index.html`, `styles.css`, `app.js` |
| `art-styles/` | The 5 art directions explored (watercolor, kawaii, Indian folk, pixel, paper cut-out) and their sample images |
| `screenshots/` | Screenshots of every screen |
| `docs/` | [Ideation document](docs/IDEATION.md) and [High-Level Design](docs/HLD.md) for the Android app (iOS-ready) |

## Status

Early prototype for testing the idea. The art is drawn in code as a guide for an illustrator. Next steps: final illustrations, a mobile app (React Native / Expo), app blocking, and Pro subscriptions.
