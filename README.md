# Wayfare prototype

Wayfare is a mobile-first, static prototype for a university door-to-class commute app. It uses plain HTML, CSS, and JavaScript with no build step or server-side code. The teal palette, rounded cards, and compact commute layout carry forward the supplied v2 prototype.

## Run locally

Open `index.html` in a browser, or serve this folder locally:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Publish with GitHub Pages

1. Put the files in the root of a GitHub repository's default branch.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select the default branch and `/(root)`, then save.
4. Open the published Pages URL after the deployment finishes.

No build, package installation, backend, or secret configuration is required.

## What's simulated

- The sample class, schedule changes, departure times, delays, arrival estimates, shuttle locations, stops, waiting counts, weather, car park capacity, demand charts, and pilot measures.
- “I’m waiting” requests are held only in the open page session, shown in the Driver and University views, and expire after ten minutes or when marked boarded.
- No-show reminders, trip sharing, help prompts, issue reports, Safe Drive mode, trip summaries, streaks, and quiz feedback are local demo interactions.
- University announcements are added to the student Alerts view in the same page session.
- Reports and announcements are not sent to a service or persisted between reloads. There is no backend, real tracking, or real call functionality.
- The road-safety quiz is placeholder content, not verified against official RTA material. Wayfare is not affiliated with RTA.
- Individual Safe Drive information is never shown in the University view; the safe-trip share is a fixed, anonymised sample aggregate.

The prototype does not guarantee safety or punctuality and has no carpool matching or payments.
