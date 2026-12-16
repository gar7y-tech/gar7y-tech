# GARHY TECH Platform Integration Contract — Public Engineering Profile

**Contract version:** 1.0  
**Baseline:** 16 December 2026  
**Platform registry:** `gar7y-tech/garhy-platform` — Draft PR #224

## Product ownership
This public repository owns the GARHY TECH engineering profile, portfolio content, and public-facing engineering-quality information. It remains a public repository and is not a place for private platform control-plane state.

## Identity and access
The profile is a public surface. It does not need to acquire a customer sign-in dependency merely because GARHY TECH is standardizing identity for private applications. Public content must remain publicly readable while private administrative capabilities, if introduced later, must be hosted behind a separate authorized boundary.

Do not expose secrets, non-public operational details, private user/customer data, or privileged endpoints in public files, assets, generated reports, or build output.

## Data and API ownership
Portfolio text, project descriptions, public profile assets, and public links remain owned by this repository. Shared platform services may provide approved public health or service metadata only through a bounded, read-only, sanitized contract. Do not mirror private service data into this public repository.

## Brand and runtime preservation
Preserve the approved GARHY TECH public profile identity, original assets, links, and content. Any shared design tokens may be adopted only where compatible; do not replace the existing profile layout or branding with a generic platform shell.

## Delivery policy
Keep the existing public-site publication mechanism and the separately deployed Cloudflare engineering quality-gate service independent. Cloudflare Workers Builds owns Worker production deployment where configured. GitHub Actions may perform source validation/tests only and must not deploy production assets or mutate Cloudflare resources.

## Required gates before integration
1. Classify every endpoint/report as public or private and ensure public output is sanitized.
2. Add a read-only service directory or status adapter only if the contract is public, bounded, and non-sensitive.
3. Scan tracked files and history for credentials and private data; verify links and assets.
4. Preserve the existing public URL and perform preview/build validation before release.

**Current status:** Contract documented. No public pages, Worker routes, links, credentials, assets, or production deployment settings changed.
