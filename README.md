# Momentum website

The landing page for Momentum, a local-first workspace for macOS. Built with Next.js, CSS scroll timelines and a single WebGL particle field.

## Development

```sh
npm ci
npm run dev
```

The public demonstration uses original, silent artwork. Music and footage in a user's own Momentum library are not distributed with the site.

## Deploying

```sh
npm run build:pages
```

The command exports the project site under `/momentum-website/`, applies a static content security policy, and replaces the generated `docs/` folder. GitHub Pages serves that folder from `main`.

Release metadata is in `public/release/current.json`. Once the application repository is public, the download panel accepts new published Apple Silicon DMG releases from the official GitHub API, including betas. The application source and installer are maintained separately.

No accounts, trackers, database or server-side code are required by the website.
