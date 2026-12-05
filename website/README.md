# Little Tusk website

The public landing page: a one-line pitch, the live walking calf, app store links, features and the privacy policy.

| File | What it is |
|---|---|
| `index.html` | Landing page |
| `privacy.html` | Privacy Policy (also the URL to give Google Play and the App Store) |
| `site.css` | Paper-style design shared by both pages |
| `img/` | Screenshots used on the page |

The walking scene is the app's scenery running in showcase mode (it is not offered to users as a web app) (`../web-prototype/index.html?showcase`). It loops through all 64 landmarks and changes the weather now and then, and it never saves anything. Because of that relative link, publish the **whole repository**, not just this folder.

## Run it locally

From the project root, then open http://localhost:8780/website/:

```bash
python -m http.server 8780
```

## Before going live

1. **Store links:** in `index.html`, find `STORE_LINKS` near the bottom and paste the Google Play and App Store URLs. Until then the buttons show "Coming soon".
2. **Contact email:** replace `hello@littletusk.app` in both pages with your real support address.
3. **Social tag:** the share card uses `@littletusk.app` and `#LittleTusk` (set in `mobile/src/domain/content.ts`).
4. **Privacy policy:** it describes the app as it is today (no account, everything stored on the phone, no analytics). Update it when sign-in, cloud backup, analytics or purchases are added, and have it reviewed before launch.

## Publish (GitHub Pages)

Repository → **Settings → Pages** → Source: *Deploy from a branch* → branch `main`, folder `/ (root)`. The site is then at `https://<user>.github.io/little-tusk/website/` and the privacy policy at `.../website/privacy.html`.
