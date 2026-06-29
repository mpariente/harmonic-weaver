
## Deploy to GitHub Pages (automatic on push)

This repository is configured to deploy automatically with GitHub Actions using `.github/workflows/deploy-pages.yml`.

### 1) Repository visibility and GitHub plan

- Public repository: GitHub Pages is available on Free plans.
- Private repository: GitHub Pages requires a paid plan (for personal accounts, GitHub Pro).

So yes: with a personal account, it is either public, or private with GitHub Pro.

### 2) One-time GitHub setup

1. Push this repository to GitHub.
2. Go to Settings -> Pages.
3. Set Source to `GitHub Actions`.
4. Ensure the default branch is `main` (or update the workflow branch trigger).

### 3) Automatic deploy flow

- Every push to `main` triggers the workflow.
- Build output from `dist` is published to Pages.
- The site URL will be:

	`https://<your-username>.github.io/<repo-name>/`

### 4) Notes about Vite base path

`vite.config.js` is set to detect GitHub Actions and automatically use `/<repo-name>/` as base during CI builds, while keeping `/` for local development.