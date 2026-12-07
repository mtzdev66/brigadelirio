# Deployment

The site is a static Astro build published to **Cloudflare Pages** with
[Wrangler](https://developers.cloudflare.com/workers/wrangler/). No application server
runs in production. See
[ADR-0004](decisions/ADR-0004-use-static-generation-and-cloudflare-pages.md) for the
architectural decision.

## Prerequisites

- A Cloudflare account with access to the `brigadelirio` Pages project.
- A Cloudflare API token with **Account → Cloudflare Pages → Edit** permission.
- The Cloudflare account ID (shown in the dashboard URL or on the account overview page).
- The three build-time variables required by `apps/front-end/scripts/validate-env.mjs`:
  - `PUBLIC_SANITY_PROJECT_ID`
  - `PUBLIC_SANITY_DATASET`
  - `PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER` (10–15 digits, including country code)

These values are public and are embedded in the generated site. Never add a private
Sanity token or a Cloudflare token to `apps/front-end/.env` or any committed file.

## One-time Cloudflare setup

1. Authenticate Wrangler locally:

   ```bash
   pnpm exec wrangler login
   ```

2. Create the Pages project (skip if it already exists):

   ```bash
   pnpm exec wrangler pages project create brigadelirio --production-branch main
   ```

3. In the Cloudflare dashboard, attach the custom domain
   (`www.brigadelirio.com`) and, if desired, the `brigadelirio.pages.dev` domain.
   The Astro config uses `site: "https://www.brigadelirio.com"` and base path `/`,
   which matches a root-domain deployment.

## Local deployment

1. Create the local environment file and fill in the values:

   ```bash
   cp apps/front-end/.env.example apps/front-end/.env
   ```

2. Build and deploy to production:

   ```bash
   pnpm run deploy:pages
   ```

   This runs `pnpm build` and then:

   ```bash
   wrangler pages deploy apps/front-end/dist --branch main
   ```

3. To upload the current branch as a preview deployment instead:

   ```bash
   pnpm run deploy:pages:preview
   ```

   Wrangler uses the current Git branch as the preview branch name.

The Wrangler project name, output directory, and compatibility date live in
`wrangler.jsonc` at the repository root.

## Automated deployment (GitHub Actions)

`.github/workflows/deploy.yml` deploys after the **CI** workflow succeeds on `main`.
It checks out the exact commit that CI validated, rebuilds the site with production
Sanity values, and uploads `apps/front-end/dist` to Cloudflare Pages.

Configure these repository secrets (Settings → Secrets and variables → Actions):

| Secret                                | Purpose                                  |
| ------------------------------------- | ---------------------------------------- |
| `CLOUDFLARE_API_TOKEN`                | Wrangler authentication                  |
| `CLOUDFLARE_ACCOUNT_ID`               | Cloudflare account that owns the project |
| `PUBLIC_SANITY_PROJECT_ID`            | Sanity project used at build time        |
| `PUBLIC_SANITY_DATASET`               | Sanity dataset used at build time        |
| `PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER` | Business WhatsApp number                 |

The workflow targets the `production` GitHub environment and uses the
`deploy-production` concurrency group, so deployments are not cancelled by later
pushes. The environment can be given protection rules in repository settings if
manual approval is required.

Pushes to branches other than `main` run CI only; they are not deployed.

## Rebuilding after content changes

Publishing content in Sanity does not update the deployed site by itself. To publish
the new content:
- Merge or push to `main` (a content-only rebuild can be an empty commit), or
- Open **Actions → CI → Re-run all jobs** for the latest `main` run.

A successful CI run triggers `deploy.yml`, which rebuilds and deploys the current
site. Content appears only after that deployment finishes.

A Sanity webhook that triggers the CI workflow can be added later; see Phase 3 in
[ROADMAP.md](ROADMAP.md).

## Rollback

List recent deployments:

```bash
pnpm exec wrangler pages deployment list --project-name brigadelirio
```

To roll back, open the Pages project in the Cloudflare dashboard, select the last
known-good deployment, and choose **Rollback**. Wrangler does not provide a
rollback command for Pages.

## Troubleshooting

| Symptom                                          | Likely cause / fix                                                                                        |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `Invalid environment configuration` during build | One or more `PUBLIC_*` values are missing from `apps/front-end/.env` or the CI secrets.                   |
| `Authentication error` / `10000` from Wrangler   | `CLOUDFLARE_API_TOKEN` is missing, expired, or lacks the Cloudflare Pages Edit permission.                |
| `Could not find the project`                     | The project name in `wrangler.jsonc` / `--project-name` does not exist, or the account ID is wrong.       |
| `No files found` or an empty deployment          | `pnpm build` did not run or failed; `apps/front-end/dist` must exist before deploying.                    |
| Site loads but links or assets 404               | The Astro `base` and Cloudflare route do not match. For a root-domain deployment keep `ASTRO_BASE` unset. |
| Pages build shows old content                    | The deploy workflow has not completed, or a new Sanity publish has not triggered a rebuild.               |
| Deploy job never runs                            | CI on `main` failed, the run was not a `push`, or the workflow is not yet on the default branch.          |
