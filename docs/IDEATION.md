# Little Tusk: Ideation Document

| | |
|---|---|
| **Product** | Little Tusk: a cozy focus timer where a baby elephant walks with you |
| **Platform (v1)** | Android (built so iOS can follow from the same code) |
| **Status** | Idea validated with a web prototype ([web-prototype/](../web-prototype)) |
| **Last updated** | 28 Nov 2026 |
| **Related** | [High-Level Design](HLD.md) |

---

## 1. One-line pitch

> Focus for 25 minutes and your baby elephant walks with you through Kerala's forests, Thai rivers and the Serengeti. Give up early and it falls asleep on the path.

## 2. The problem

- Students and remote workers know they should focus in blocks (the Pomodoro method), but plain timers are boring and easy to ignore.
- Strict focus apps feel like punishment. Missing a session leaves you feeling guilty, so you stop using the app.
- Most Pomodoro apps look alike: a number counting down and maybe a graph.

## 3. The insight (from Cat on Chair and Forest)

The apps that make money in this space don't sell a timer. They sell **a little character you care about** and **a reason to come back tomorrow**.

| What works in Cat on Chair / Forest | How Little Tusk uses it |
|---|---|
| A cute character reacts to your focus | A baby elephant calf walks while you focus |
| A gentle consequence, not punishment | Quit early and the calf naps on the path, with no guilt |
| One distinct art style everywhere | Paper cut-out art: textured paper, soft shadows, warm kraft colours |
| Visible progress you can collect | A journey across real places, plus postcards in a Memory Book |
| Easy to share on social media | Postcards and the walking calf are made to be screenshotted |
| Free to start, paid for more | Free core app, Pro subscription for extra regions and features |

**Our angle:** elephants are loved worldwide, are rare in this category, and carry the idea that "elephants never forget." That fits a Memory Book of everything you've achieved. A calf that **grows up** as you focus gives users a long-term reason to stay.

## 4. Target users

| Persona | Who | What they need |
|---|---|---|
| **Student** (main) | 16–25, studying for exams; heavy in India and SE Asia | A fun reason to study, streaks, studying with friends |
| **Remote worker** | 22–40, works from home | Gentle structure for the day, nothing stressful |
| **Cozy-app fan** | Plays games like Animal Crossing and buys cute apps | Charm, collecting things, beautiful art |

## 5. The core loop

```mermaid
flowchart LR
    A[Open app<br/>calf is waiting] --> B[Start a focus walk<br/>15 / 25 / 45 / 60 min]
    B --> C{Stayed focused?}
    C -- Yes --> D[Walk complete<br/>new postcard + distance]
    C -- No, left the app --> E[Calf naps on the path<br/>nap postcard, no guilt]
    D --> F[Break: tap the calf,<br/>it splashes water]
    F --> G[Reach landmarks,<br/>calf grows up]
    G --> A
    E --> A
```

## 6. Features

### MVP (Android v1)

| # | Feature | Notes |
|---|---|---|
| 1 | Focus timer: 15/25/45/60 min plus custom | Keeps running when the screen is off; notification when it ends |
| 2 | Walking calf with moving scenery | Layered paper scenery for 3 regions |
| 3 | "Stay focused" check | Leaving the app for more than a short grace period puts the calf to sleep |
| 4 | Breaks | Short and long breaks; tap the calf to make it splash |
| 5 | The Long Walk | 10 landmarks across Kerala, Thailand and the Serengeti, unlocked by total focus time |
| 6 | Memory Book | A postcard for each finished walk, landmark and nap |
| 7 | Calf grows up | Newborn → Wobbly → Playful → Young elephant |
| 8 | Stats | Today, week, streak, total hours |
| 9 | **Sign in with Google** | Optional. Backs up progress and restores it on a new phone. The app works fully without it |
| 10 | Pro subscription | Through Google Play Billing (via RevenueCat) |
| 11 | Sounds and haptics | Kalimba hello, chimes, splashes; rain, wind and snow weather sounds |

### Later

| Feature | Why later |
|---|---|
| iOS app | Same code; needs Apple account, Sign in with Apple, TestFlight |
| App blocking | Strict store rules (Android Accessibility, Apple Screen Time) |
| Home-screen widget, lock-screen countdown | Needs native code |
| Focus Together (walk with friends) | Needs a real-time backend |
| More regions (Sri Lanka, Borneo, Assam…) and seasonal events | A steady stream of content keeps users coming back |
| Calf customisation (hats, bells, blankets) | Extra things to buy |
| Wear OS / Apple Watch | Small audience at first |
| Tasks and tags for sessions | Users will ask for it once they're hooked |

## 7. How it makes money

| Tier | Price (to test) | What's included |
|---|---|---|
| **Free** | ₹0 | Timer, Kerala region, calf grows up, Memory Book, basic stats |
| **Pro** | ~₹149/month, ~₹999/year, ~₹2,499 lifetime (US ~$2.99 / $19.99 / $39.99) | All regions, full stats, nature sounds, themes, cloud backup history, future features |

- Regional pricing matters: most early users are likely in India and SE Asia.
- No ads. They break the cozy feeling and pay little in this category.
- Later: one-time cosmetic packs, and charity tie-ins (part of an "Adopt a calf" purchase goes to an elephant sanctuary). This is good for press and matches the brand.

## 8. Art direction

- **Style:** paper cut-out. Layered textured paper, soft drop shadows, hand-cut edges, washi-tape and postcard details. Chosen from 5 explored styles (see [art-styles/](../art-styles)).
- **Palette:** kraft brown, warm cream, dusty elephant blue, soft pink ears, a leafy green and an orange accent.
- **Production:** a professional illustrator redraws all scenes and the calf as layered image assets. The prototype's art is only a guide.
- **Motion:** gentle and slow. Nothing flashes or rushes.

## 9. What makes it different

1. **A journey, not a pile of trees.** Users travel to real, named places they can picture.
2. **Grows with you.** The calf changes as total focus time increases.
3. **Kind failure.** A nap, not a dead tree.
4. **An Indian-rooted brand that travels well.** Kerala first, but elephants appeal everywhere.

## 10. How we'll measure success

| Metric | Goal for first 3 months after launch |
|---|---|
| Day-1 / Day-7 / Day-30 retention | 40% / 20% / 10% |
| Focus sessions per active user per week | 5 or more |
| Free → Pro conversion | 2–4% |
| Google sign-in rate | 30% or more of active users (lets us restore data) |
| Crash-free sessions | 99.5% or higher |
| Play Store rating | 4.5★ or higher |

## 11. Risks

| Risk | What we'll do about it |
|---|---|
| Looks like a copy of Cat on Chair | Our own character, art, places and journey idea; no copied assets or names |
| The timer gets killed in the background on some Android phones | Base the timer on an end time, schedule the end alarm, show a countdown notification |
| Lost progress (a big complaint about Cat on Chair at launch) | Save on the phone first, back up to the cloud after Google sign-in, test restoring heavily |
| Store rules on app blocking | Leave it out of v1 |
| Art costs and delays | Brief the illustrator early; launch with 1 region fully drawn if needed |
| Google Play's tester rule for new accounts | Find 12+ testers early and plan for 14 days of closed testing |

## 12. Roadmap

| Phase | What | Rough timing |
|---|---|---|
| 0 | Developer accounts, Firebase project, illustrator brief, name check | Week 1 |
| 1 | Android app foundation: timer, calf, scenery, local saving | Weeks 1–3 |
| 2 | Google sign-in, cloud backup, Memory Book, stats, paywall | Weeks 3–6 |
| 3 | Final art and sound, closed test with 12+ testers | Weeks 6–9 |
| 4 | Play Store launch | ~Week 10 |
| 5 | iOS (Sign in with Apple, TestFlight), widgets, app blocking, Focus Together | After launch |

## 13. Open questions

- Personal or organisation Google Play account? (Organisation skips the 12-tester rule but needs a D-U-N-S business number.)
- Which illustrator, and what budget?
- Final name check: is "Little Tusk" free in the stores and as a trademark?
- Which language comes first after English: Hindi or Malayalam?
