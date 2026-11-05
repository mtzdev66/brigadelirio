# ADR-0001: Adopt pnpm Workspaces for the Monorepo

## Status

Accepted

## Context

The project needs a simple repository structure for the Astro front-end and
Sanity Studio/configuration. Some code and tooling may be shared in the future,
but the MVP should avoid unnecessary packages and duplicate dependency management.

## Decision

Use pnpm Workspaces to manage the monorepo. Keep one root `pnpm-lock.yaml` and
define workspace packages in `pnpm-workspace.yaml`.

Create workspace directories only for independently useful parts of the project.
Do not add an empty back-end workspace or a shared package until there is a
concrete need.

## Consequences

### Positive

- One package manager and lock-file for the repository.
- Consistent dependency installation and easier root-level scripts.
- A straightforward path to add a workspace if the project grows.

### Negative

- Contributors need pnpm installed and must understand basic workspace commands.
- The repository has a little more initial configuration than a single-package repository.

## Alternatives Considered

- **A single package without workspaces:** Simpler initially, but less convenient
  if the front-end and Sanity Studio are maintained as separate packages.
- **npm workspaces:** A valid alternative, but pnpm is the selected package manager
  for this project.
- **A more elaborate monorepo tool:** Deferred because Nx or Turborepo would add
  complexity without a current need.
