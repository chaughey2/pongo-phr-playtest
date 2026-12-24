# Pongo! HAI-MOB-01 operational candidate v1.0

The candidate is Alpha 96 HAI-MOB01-C1, derived from the authenticated Alpha 95-Q1-R2 site. It includes the existing PHR1 competitive worker and the separate frozen Beginner assistance worker. No public deployment or physical device run was performed here.

## Open the candidate

The site/ directory is the complete reversible GitHub Pages source. Its eight changed files are listed in source-changes.csv. No player records, assets or competitive worker were replaced. The original archive and Safari evidence remain separately preserved by their recorded fingerprints.

For a checkout of the exact Alpha 95-Q1-R2 site, use Python 3.

```sh
python install.py --repo /path/to/pongo-phr-playtest
python install.py --repo /path/to/pongo-phr-playtest --apply --backup /absolute/path/outside/repo/pongo-mob01-backup.zip
```

The first command checks without writing. The second makes a backup and stages only the eight changed files. Review the Git diff. The tool never commits, pushes or changes remote settings. If the checkout differs, it refuses. A controlled deployment to the registered Pages origin is needed for the exact physical test. Check repository visibility and obtain the applicable deployment authorization before publishing. The existing public site has not been modified.

Rollback locally before committing, or after restoring the candidate checkout

```sh
python install.py --repo /path/to/pongo-phr-playtest --restore /absolute/path/outside/repo/pongo-mob01-backup.zip
```

Restore refuses if any changed candidate file no longer matches. For a deployed test, review and commit the restored files together under the existing repository procedure. Close all edition tabs and Home Screen windows, reopen online, and allow the normal service worker lifecycle. Do not clear website data or force a worker to take over. The candidate removes only named predecessor caches on normal activation. No saved-data namespace changes are made.

## Controlled physical qualification

Read physical-qualification.md. The operational assistance path is opt-in for the current browser session on the registered iPhone Safari or Home Screen origin. It is disabled by default. The opt-in is a test control, not authentication or device attestation.

## Evidence

- site-identities.json and executable-identities.json bind the full site and delivered executables.
- source.diff and baseline-changed/ preserve exact changes and original bytes.
- evidence/ contains source authentication, static and execution results, including the unavailable local browser attempt.
- review/ contains separately attributed targeted review and its prospective expectations.
- inherited/ retains accepted evidence, configuration, and the original 115/240/42 inventories within their original scopes.
- accounting.md records the scope of the live resource reconciliation and its assumptions.
- manifest.sha256 covers all package payloads except itself. The outer archive checksum is supplied separately.

## Reproduce locally

Python 3 and Node 24 were used. No network or browser is needed for these checks.

```sh
python prove.py
node ledger-check.mjs
node targeted-check.mjs
node engine-check.mjs
node routing-check.mjs
node capacity-check.mjs
node fused-visit.mjs
node delivery-check.cjs site
node launcher-check.cjs
python syntax-check.py
```

The optional build script recreates changed bytes from baseline-changed/ and the existing site/ tree. It can instead read an extracted original site using PONGO_MOB01_BASE. The resulting site-identities.json must match the sealed identity. Do not treat locally regenerated files as authenticated without comparing the manifest.

```sh
python build.py
```

The original archive authentication can be repeated with

```sh
python authenticate.py /path/to/Alpha95.zip /path/to/qualification.zip inherited/Alpha95_Q1_Safari.json
```

The original source archive and the qualification ZIP are not duplicated here. The physical Safari JSON is copied unchanged. Native-worker and PHR1 identities are also checked from the candidate itself.

## Status

This is an operational candidate, not a physical acceptance or public release. Source checks and synthetic execution do not establish iPhone behavior, offline completeness, browser memory or timing bounds, or entropy independence. The registered physical test and review of its export remain outstanding. The original R2 Safari qualification is reused only within its noncommitting fixture scope.
