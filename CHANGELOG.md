# Changelog

All notable changes are recorded here. Versions follow the rules in [docs/data-model.md](docs/data-model.md#versioning).

## [1.0.0] - Unreleased

### Added

- Pet Record schema v1 (JSON Schema Draft 2020-12): pet identity, identifiers, contacts, veterinary practices, health records, care instructions and metadata.
- Fictional example record.
- Offline command-line and JavaScript validator.
- Automated tests with valid and invalid fixtures.
- Documentation: data model, privacy, validation, standards research and OVF compatibility review.
- Versioning and extensions policies in docs/data-model.md.
- Independent cross-check of the schema with @hyperjump/json-schema (development only).
- Package integrity tests.
- Browser validator (`web/index.html`): checks a record entirely in the browser, with JSON Pointer paths, fix suggestions, examples, local file import and download of the validated JSON. No upload, storage or tracking, and network connections are blocked by its Content Security Policy.
- `npm run build:web` and `npm run check:web` to generate and check the browser bundle.

### Changed (before first release)

- Contact "name, phone or email" alternatives now declare their properties in scope, so the schema compiles under Ajv `strictRequired`. Validation is unchanged.
- `extensions` keys must be reverse-domain namespaces (for example `org.example.app`) and each value must be an object.
- Date-times in `metadata` must use `T` between date and time, so all validators agree.
- The validator compiles the schema in strict mode with `strictRequired` enabled.
- The validator reports invalid extension keys at their own path with a clear message.
- The command-line validator's error descriptions moved to `tools/validator/describe-errors.js`, shared with the browser validator. Output is unchanged.
