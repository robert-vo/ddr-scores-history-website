# ddr-scores-history

Static website deployed to GitHub Pages. During deployment, `.github/workflows/deploy.yml`
fetches `scores.json` at build time from the private `robert-vo/sanbai-scores-bot`
repository so `scores.json` is never committed to this public repository.

## Setup

1. In **Settings → Pages**, set **Source** to **GitHub Actions**.
2. In **Settings → Secrets and variables → Actions**, add a repository secret
   named `SANBAI_SCORES_TOKEN` containing a fine-grained personal access token
   with **Contents: Read-only** access on `robert-vo/sanbai-scores-bot`.
3. In `robert-vo/sanbai-scores-bot`, add `WEBSITE_REPO_TOKEN` (fine-grained PAT
   with **Contents: Read and write** access on this repo) so score updates
   automatically trigger a rebuild via `repository_dispatch`.
