# Little Tusk: High-Level Design (HLD)

| | |
|---|---|
| **Scope** | Android app v1, built so iOS can be added from the same code |
| **Status** | Draft v0.1, 28 Nov 2026 |
| **Related** | [Ideation Document](IDEATION.md), [web prototype](../web-prototype) |

---

## 1. Goals and non-goals

**Goals**
- Ship a polished Android app with the full core loop: timer, walking calf, journey, Memory Book, stats, Pro.
- **Local-first:** the app works fully offline and without an account.
- **Optional Google sign-in** to back up progress and restore it on another phone.
- **iOS-ready:** about 90% shared code. Anything specific to one platform sits behind a small interface.

**Non-goals for v1**
- App blocking, widgets, lock-screen countdown, watch apps, Focus Together (multiplayer), web app.
- Email/password accounts. Google is the only sign-in method on Android.

## 2. Architecture overview

```mermaid
flowchart TB
    subgraph Device["Phone (Android now, iOS later)"]
        UI["UI layer<br/>React Native screens + paper art<br/>(Skia / Reanimated / Rive)"]
        State["App state<br/>Zustand stores"]
        Domain["Domain core (pure TypeScript)<br/>timer engine · journey · growth · Memory Book rules"]
        Repo["Repositories<br/>Progress · Sessions · Settings · Profile"]
        Local[("Local database<br/>SQLite (expo-sqlite) + MMKV")]
        Sync["Sync engine<br/>outbox queue, pull/merge"]
        Platform["Platform services (interfaces)<br/>Auth · Notifications · Background timer · Billing · Haptics · Audio"]
        UI --> State --> Domain
        State --> Repo --> Local
        Repo --> Sync
        UI --> Platform
    end

    subgraph Cloud["Cloud (Firebase + partners)"]
        FAuth["Firebase Authentication"]
        FS[("Cloud Firestore")]
        CF["Cloud Functions<br/>account deletion, purchase webhooks"]
        Crash["Crashlytics + Analytics"]
        RC["RevenueCat"]
    end

    Google["Google Identity<br/>(Credential Manager)"]
    Play["Google Play Billing"]

    Platform -- "Google ID token" --> Google
    Platform -- "sign in with credential" --> FAuth
    Sync <--> FS
    Platform --> RC --> Play
    RC -- webhook --> CF --> FS
    Device --> Crash
```

**Layers (top to bottom):**
1. **UI**: screens, the animated calf and the scenery. No business rules here.
2. **State**: small Zustand stores the UI subscribes to.
3. **Domain core**: plain TypeScript with no React Native imports, so it is easy to unit-test. Most of it is ported from `web-prototype/app.js` (STOPS, REGIONS, AGES, SIGHTINGS, phase logic).
4. **Repositories**: the only code that reads and writes data, whether local or cloud.
5. **Platform services**: interfaces with Android and iOS implementations (see §9).

## 3. Tech stack

| Concern | Choice | Why |
|---|---|---|
| Framework | **React Native + Expo** (TypeScript), dev builds via **EAS** | One codebase for Android and iOS; iOS builds in the cloud from Windows |
| Navigation | Expo Router | File-based routes, deep links |
| Animation and art | `@shopify/react-native-skia`, Reanimated; Rive for the calf (optional) | Smooth 60fps, layered images |
| State | Zustand | Small and simple |
| Local storage | `expo-sqlite` (sessions, Memory Book) + MMKV (settings, flags) | Fast, offline, survives restarts |
| Sign-in | `@react-native-google-signin/google-signin` (uses Android Credential Manager) + `@react-native-firebase/auth` | Native Google sign-in sheet; Firebase manages tokens |
| Cloud data | `@react-native-firebase/firestore` | Offline cache, security rules, generous free tier |
| Server code | Firebase Cloud Functions (Node/TypeScript) | Account deletion, RevenueCat webhooks |
| Payments | RevenueCat (`react-native-purchases`) on Google Play Billing | Handles receipts, iOS later with the same code |
| Notifications | `expo-notifications` + Notifee (Android foreground service) | Countdown in the notification bar, end-of-session alert |
| Audio / haptics | `expo-audio`, `expo-haptics` | |
| Crashes / analytics | Firebase Crashlytics + Analytics (or PostHog) | |
| Testing | Jest (domain), React Native Testing Library, Maestro (end-to-end) | |
| CI/CD | GitHub Actions + EAS Build/Submit | |

## 4. Code layout

```
app/                    Expo Router screens (home, book, journey, settings, paywall, account)
src/
  domain/               Pure TS: timer.ts, journey.ts, growth.ts, book.ts, content/ (regions, stops)
  state/                Zustand stores: sessionStore, progressStore, authStore, settingsStore
  data/
    local/              SQLite schema + migrations, MMKV wrapper
    remote/             Firestore mappers
    repositories/       ProgressRepo, SessionRepo, ProfileRepo
    sync/               Outbox, pull/merge, conflict rules
  platform/
    auth/               AuthService interface + google.ts (+ apple.ts later)
    notifications/      NotificationService + android.ts / ios.ts
    timer/              BackgroundTimer + android foreground service / iOS Live Activity later
    billing/            BillingService (RevenueCat)
  ui/                   Calf, Scenery, Postcard, Sheet, paper theme tokens
assets/                 Illustrated layers (WebP), sounds, fonts (Sniglet)
functions/              Firebase Cloud Functions
```

Platform-specific code uses React Native file suffixes (`notify.android.ts`, `notify.ios.ts`) behind one interface. Nothing outside `src/platform` checks which platform it is on.

## 5. Domain model

```mermaid
erDiagram
    USER ||--o| PROFILE : has
    USER ||--o{ SESSION : records
    USER ||--o{ BOOK_ENTRY : collects
    USER ||--|| PROGRESS : "derived from sessions"
    USER ||--|| SETTINGS : has
    USER ||--o| ENTITLEMENT : "Pro status"

    SESSION {
        uuid id
        string kind "focus | break"
        int plannedMin
        int actualMin
        string result "complete | nap"
        string region
        datetime startedAt
        datetime endedAt
        string deviceId
    }
    BOOK_ENTRY {
        uuid id
        string type "walk | stop | nap"
        string stopId
        string sighting
        datetime createdAt
    }
    PROGRESS {
        int totalMin
        int sessions
        int naps
        int streakDays
        string currentStop
        string age
    }
    PROFILE {
        string uid
        string calfName
        string displayName
        string email
        string photoUrl
    }
```

**Key rule:** sessions and Memory Book entries are **append-only** and have IDs created on the phone (UUIDs). `PROGRESS` is always **recalculated** from sessions, never stored as the source of truth. Merging two phones is then just a union of their sessions, with no conflicts.

## 6. Focus session state machine

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Focus: Start walk
    Focus --> Grace: App goes to background
    Grace --> Focus: Back within 10 s
    Grace --> Sleeping: Grace period ends
    Focus --> Sleeping: Give up (double tap)
    Focus --> Reward: Timer reaches end
    Reward --> Break: Continue
    Break --> Idle: Break ends / skip
    Sleeping --> Idle: Wake calf
```

**Background timer design**
- When a session starts, save `endsAt` (a timestamp) to the database. The remaining time is always `endsAt − now`, so it is correct after the app is paused, killed or the phone restarts.
- Schedule an exact local notification for `endsAt`.
- **Android:** a foreground service (Notifee) shows an ongoing "🐘 12:34 left" notification so the system is less likely to kill the app.
- On launch, the app reads any open session and settles it: complete if `now ≥ endsAt` and the user didn't leave, otherwise resume.
- **"Stay focused" check:** listen to `AppState`. Switching away starts a 10-second grace period; screen-off does not count as leaving.
- **iOS later:** the same logic, plus a Live Activity (native Swift extension) for the lock screen.

## 7. Authentication: Sign in with Google

### 7.1 Principles
- **Optional.** Users start as a guest and can sign in any time from Settings, or when they're asked after their 3rd walk ("Back up Gajju's journey").
- **No passwords.** Google proves who the user is. Firebase issues and refreshes our session tokens.
- **Data follows the user.** On first sign-in, guest data is uploaded to the account. On a new phone, it is downloaded.
- **We store as little as possible:** Firebase UID, display name, email, photo URL.

### 7.2 One-time setup
1. Create a Firebase project and add an Android app with package name `com.littletusk.app`.
2. Enable **Google** as a sign-in provider in Firebase Authentication.
3. Add the **SHA-1 and SHA-256 fingerprints** for the debug keystore, the EAS upload key and the **Google Play App Signing** key. A missing fingerprint is the most common reason Google sign-in fails after release.
4. Copy the **Web client ID** (OAuth) into the app config as `webClientId`. This is needed to receive an ID token.
5. Set up the OAuth consent screen: app name, logo, privacy policy URL, scopes `openid email profile` only.
6. Put `google-services.json` in the project through the Expo config plugin. Don't commit secrets; use EAS secrets.

### 7.3 Sign-in flow

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant App as Little Tusk app
    participant CM as Android Credential Manager
    participant G as Google Identity
    participant FA as Firebase Auth
    participant FS as Firestore

    U->>App: Tap "Continue with Google"
    App->>CM: Request Google ID credential (webClientId, nonce)
    CM->>U: Account chooser bottom sheet
    U->>CM: Pick Google account
    CM->>G: Authenticate
    G-->>CM: Google ID token (JWT)
    CM-->>App: ID token
    App->>FA: signInWithCredential(GoogleAuthProvider(idToken))
    FA-->>App: Firebase user (uid) + refresh token
    App->>FS: Read users/{uid}
    alt New account
        App->>FS: Create profile, upload local sessions + book entries
    else Returning user
        FS-->>App: Cloud sessions + book entries
        App->>App: Merge (union by id) and recalculate progress
        App->>FS: Upload any local-only items
    end
    App->>App: RevenueCat logIn(uid) to restore Pro
    App-->>U: "Signed in, your journey is backed up ✓"
```

### 7.4 Session lifecycle

| Event | What happens |
|---|---|
| App start | Firebase restores the signed-in user from secure storage; the app listens with `onAuthStateChanged` |
| Token expiry | Firebase refreshes ID tokens automatically (they last about 1 hour) |
| Offline | Everything works; Firestore and the outbox queue writes until the phone is back online |
| Sign out | Firebase `signOut()` + Google `signOut()` + RevenueCat `logOut()`. Local data stays on the phone as a guest copy |
| Switch account | Signing in as another account shows a choice: merge this phone's guest data, or keep it separate |
| **Delete account** (required by Google Play) | In-app button + a public web page → Cloud Function deletes `users/{uid}/**` and the auth user. Local data is wiped |
| Revoked access / disabled user | The next token refresh fails, so the app signs the user out and keeps local data |

### 7.5 Errors to handle
- The user cancels the account chooser: return quietly, show no error.
- No Google account on the phone: Credential Manager offers to add one.
- `DEVELOPER_ERROR`: wrong SHA fingerprint or client ID. Log it to Crashlytics; it's a setup bug.
- Network error: show "Couldn't reach Google, try again," and the user stays a guest.

### 7.6 iOS later
- Same `AuthService` interface; `google.ts` uses the iOS client ID and the reversed client ID URL scheme.
- **Add Sign in with Apple.** App Store guideline 4.8 requires an equivalent privacy-focused sign-in option when an app offers Google sign-in. Firebase supports it with `OAuthProvider('apple.com')`.
- Firebase can link Apple and Google to the same UID, so one user can use either.

```ts
// src/platform/auth/AuthService.ts
export interface AuthService {
  currentUser(): AuthUser | null;
  onChange(cb: (u: AuthUser | null) => void): () => void;
  signInWithGoogle(): Promise<AuthUser>;
  signInWithApple?(): Promise<AuthUser>;   // iOS only, later
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
}
```

## 8. Data, storage and sync

### 8.1 Local (source of truth on the phone)
- **SQLite tables:** `sessions`, `book_entries`, `outbox`, `meta`. Schema changes use numbered migrations.
- **MMKV:** settings, onboarding flags, the active session's `endsAt`.

### 8.2 Cloud (Firestore)

```
users/{uid}                      profile: calfName, displayName, email, photoUrl, createdAt, schemaVersion
users/{uid}/settings/main        focus, brk, sound, haptics, theme, updatedAt
users/{uid}/sessions/{sessionId} one document per focus/break session (append-only)
users/{uid}/book/{entryId}       Memory Book entries (append-only)
users/{uid}/meta/entitlement     written by Cloud Function from RevenueCat webhook (read-only to client)
```

**Security rules (outline):**
```
match /users/{uid}/{document=**} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}
match /users/{uid}/meta/entitlement {
  allow read: if request.auth.uid == uid;
  allow write: if false;   // only server code writes this
}
```
Add field checks too, for example `actualMin` must be between 0 and 180 and `startedAt` can't be in the future.

### 8.3 Sync rules
- Every local write also goes into the **outbox**. The outbox uploads in batches when the user is signed in and online.
- **Pull:** on sign-in and app start, fetch documents changed since the last sync time.
- **Conflicts:** sessions and Memory Book entries never conflict because they only get added. For settings, the newest `updatedAt` wins.
- Progress, streaks and age are **recalculated locally**, so different phones can't disagree.

## 9. Platform services (the iOS seam)

| Service | Android v1 | iOS later |
|---|---|---|
| `AuthService` | Google via Credential Manager | Google + **Sign in with Apple** |
| `NotificationService` | Notification channels, exact alarm permission (Android 12+), POST_NOTIFICATIONS (13+) | Permission prompt, time-sensitive alerts |
| `BackgroundTimer` | Foreground service with an ongoing notification | Live Activity / Dynamic Island |
| `BillingService` | RevenueCat → Play Billing | RevenueCat → StoreKit (same JS code) |
| `FocusGuard` (later) | AccessibilityService / UsageStats | Screen Time (FamilyControls) |
| `Widgets` (later) | Glance widget | WidgetKit |

## 10. Payments

- RevenueCat products: `pro_monthly`, `pro_yearly`, `pro_lifetime`, all granting one entitlement, `pro`.
- After sign-in, `Purchases.logIn(firebaseUid)` ties purchases to the account, so they restore on any phone.
- Guests can still buy (RevenueCat anonymous ID). Signing in later moves the purchase to the account.
- A RevenueCat webhook calls a Cloud Function, which writes `meta/entitlement` for server-side checks.

## 11. Analytics events (privacy-friendly)

`onboarding_complete`, `focus_start {min}`, `focus_complete {min, region}`, `focus_nap {minDone}`, `stop_reached {stopId}`, `calf_grew {age}`, `paywall_view`, `purchase {product}`, `sign_in {method}`, `sign_out`, `account_deleted`. No names, emails or free text in analytics.

## 12. Security and privacy

- HTTPS only. Firebase tokens live in Android Keystore-backed storage, handled by the SDK.
- No passwords or secrets in the app. API keys in `google-services.json` aren't secret; access is protected by security rules and **Firebase App Check (Play Integrity)**.
- **Play Data Safety form:** declare email, name, user ID, app activity, purchase history and crash logs.
- Privacy policy and an account-deletion web page are required before launch.
- Use Google Play's family policy settings if we target under-18 users. Our audience is 13+.

## 13. Non-functional requirements

| Area | Target |
|---|---|
| Cold start | Under 2 s on a mid-range phone |
| Animation | 60 fps on the walk screen; under 5% battery per hour while focusing |
| Timer accuracy | Within ±1 s, even after the app is killed |
| Offline | 100% of features except sign-in, sync and purchase |
| App size | Under 40 MB download (WebP art, compressed audio) |
| Minimum Android | Android 8.0 (API 26); target the latest API Play requires |
| Crash-free | 99.5% or higher |
| Accessibility | Screen-reader labels, large-text support, a reduced-motion option |

## 14. Build, test and release

```mermaid
flowchart LR
    Dev[Push to GitHub] --> CI[GitHub Actions<br/>lint · typecheck · Jest]
    CI --> Build[EAS Build<br/>Android AAB]
    Build --> Internal[Play internal testing]
    Internal --> Closed[Closed test<br/>12+ testers, 14 days]
    Closed --> Prod[Production<br/>staged rollout 10% → 100%]
```

- Environments: `dev` and `prod` Firebase projects, chosen by EAS build profile.
- EAS Update for small JavaScript fixes, with a runtime-version guard. Anything native goes through a store release.
- Maestro end-to-end tests: complete a walk, nap, sign in and restore, purchase (Play test account).

## 15. Future scope (kept for later)

1. **iOS release:** Apple Developer account, Sign in with Apple, TestFlight, iOS notifications, Live Activity.
2. **App blocking:** Android Accessibility/UsageStats with Play's disclosure process; iOS Screen Time entitlement (request early).
3. **Focus Together:** friends walk side by side using Firestore real-time listeners, or a small WebSocket service.
4. **Widgets and watch apps:** Android Glance, iOS WidgetKit, Wear OS, watchOS.
5. **More content:** new regions and seasonal events sent as downloadable content packs.
6. **Web app:** Firebase Hosting with the same domain core.

## 16. Open decisions

| Decision | Options | Leaning |
|---|---|---|
| Calf animation | Rive vs Skia sprite layers | Rive, if the illustrator can deliver Rive files |
| Analytics | Firebase Analytics vs PostHog | Firebase (one SDK, free) |
| Sign-in prompt timing | Onboarding vs after 3rd walk | After 3rd walk (value first) |
| Play account type | Personal vs organisation | Depends on D-U-N-S availability |
