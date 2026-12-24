# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-01

### Added

- First version of the Mega integration, created from the Gladys JavaScript template.
- Energy contract templates `Mega variable` and `Mega dynamic` (Belgium, cloud), priced by the integration.
- Belgian day-ahead spot prices read from ENTSO-E into the `spot-be` calendar.
- Scene trigger `Spot prices updated`, scene action `Refresh the spot prices`, dashboard widget `Spot prices`.
- Real descriptions and texts in English, French, German and Spanish; documentation in the four languages; new cover.

### Removed

- The template's demo devices, weather provider and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-mega/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-mega/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-mega/releases/tag/v1.1.0
