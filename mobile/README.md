# Little Tusk: Android app (Expo)

The mobile app, built with React Native + Expo (SDK 58, TypeScript). It targets Android first and is built so iOS can follow from the same code. The design is in [../docs/HLD.md](../docs/HLD.md). Sign-in is not added yet; all progress is saved on the phone.

<p>
  <img src="../screenshots/android/02-home.png" width="200" alt="Home" />
  <img src="../screenshots/android/03-walking.png" width="200" alt="Walking" />
  <img src="../screenshots/android/04-nap.png" width="200" alt="Nap" />
</p>

See every region and landmark of the 30-day Long Walk in the [journey gallery](../screenshots/android/journey/README.md).

**Weather:** tap the weather button (☀️) in the header to pick Clear, Windy, Rainy or Snowfall. It applies to every region, with matching sounds (rain, wind, soft snow chimes) that play while the app is open. [All weather screenshots](../screenshots/android/weather/00-all-weather.png).

## Run it

Needs Node 22+ (Expo SDK 58 requirement).

```bash
cd mobile
npm install
npx expo start --android   # opens in Expo Go on an emulator or a USB-connected phone
npx expo start --web       # quick check in a browser
```

On your own phone, install **Expo Go** from the Play Store and scan the QR code that `npx expo start` prints. Turn on **Demo mode** in Settings to make 1 minute pass in 1 second.

## Checks

```bash
npx tsc --noEmit   # types
npx expo lint      # lint
npx jest           # game-logic unit tests (src/domain)
```

## Code layout

| Folder | What's inside |
|---|---|
| `src/domain/` | Pure TypeScript game rules and content: stops, regions, growth, finishing/napping a walk, what happens when you leave the app. Unit tested. |
| `src/data/` | Local storage (AsyncStorage). The only place that reads or writes saved data. |
| `src/platform/` | Phone services behind small interfaces: notifications, sounds, haptics. |
| `src/state/` | `useLittleTusk`: the focus → reward → break flow, app-in-background handling. |
| `src/ui/` | The paper calf (`Calf.tsx`), scenery, paper buttons, postcards, sheets. |
| `src/screens/` | Home screen and the Memory Book / Journey / Settings / reward / welcome sheets. |
| `scripts/make-sounds.js` | Generates all sounds: the kalimba hello, chime, splash, and the looping rain, wind and snow ambience. |
| `scripts/sync-web-prototype.js` | Regenerates `web-prototype/content.js` from this app's regions, landmarks and scenery. Run it after changing `src/domain/content.ts` or `src/ui/sceneryArt.ts`. |

## How focus works

- The timer counts down to a saved end time, so it stays correct if the app is closed or the phone restarts.
- A notification is scheduled for the end of each walk and break.
- With **Nap if I leave the app** on (the default), leaving for more than 10 seconds during a walk puts the calf to sleep. The screen stays awake during walks so auto-lock doesn't count as leaving.

## Known limits / next steps

- **Notifications need a development build.** In Expo Go on Android, creating the notification channel is rejected, so end-of-walk reminders don't fire there. The app handles this and keeps working. Build with `npx expo run:android` or EAS to test them.
- Pressing the power button counts as leaving the app. Telling a screen lock apart from switching apps needs a small native module (dev build).
- An ongoing countdown notification (Android foreground service) isn't added yet.
- The art is drawn in code; the final illustrated layers come from an illustrator.
- Storage is AsyncStorage for now; the HLD's SQLite + cloud sync arrives with sign-in.
