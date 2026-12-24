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

## [1.1.0] - 2026-12-11

### Added

- First version of the Salus iT600 integration, created from the Gladys JavaScript template.
- Local connection to the UGE600 gateway (encrypted HTTP API): thermostats (temperature, setpoint, heating on/off, heating state), plugs/relays and roller shutters, discovered from the gateway and polled once a minute or at the chosen interval.
- Scene triggers `heating_changed` and `device_offline`, scene actions `set_target_temperature` and `refresh_gateway`, dashboard widget `salus_overview`, and a "Test the gateway connection" button.
- Descriptions and texts in English, French, German and Spanish; new cover image.

### Removed

- The demo devices, weather driver and demo scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-salus-it600/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-salus-it600/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-salus-it600/releases/tag/v1.1.0
