# Contributing

Thank you for helping. This project aims to stay small, owner-friendly and honest about what it is.

## Ground rules

- **No real personal or medical data.** Use fictional names, `example.com` / `example.org` email addresses, and obviously fictional numbers in examples, tests and issues.
- **No clinical inference.** Do not add fields or tooling that calculate vaccination status, due dates, doses or diagnoses.
- **No compatibility claims without tests.** A mapping to another standard must come with automated tests that use that standard's own schema or validator.
- **No copied third-party schemas or code** unless their licence permits it and attribution is included.
- Keep owner-supplied information optional wherever possible.

## Changing the schema

1. Describe the use case in an issue first.
2. Decide the version impact using the rules in [docs/data-model.md](docs/data-model.md#versioning). New optional fields are a minor change; anything that can invalidate an existing record is a major change.
3. Update the schema, [docs/data-model.md](docs/data-model.md), the example, and add valid and invalid fixtures in `tests/`.
4. Add an entry to [CHANGELOG.md](CHANGELOG.md).
5. Rebuild the browser validator with `npm run build:web` and include the regenerated `web/pet-record-validator.js`.
6. Run `npm test`. Both the bundled validator and the independent check must pass, and the schema must compile with Ajv `strictRequired` enabled.
7. Add new invalid fixtures to `tests/expected-failures.js` with the keyword and path they should fail on.

## Licence of contributions

Under section 5 of the [Apache License 2.0](LICENSE), any contribution you intentionally submit for inclusion is licensed under the Apache License 2.0, unless you explicitly state otherwise when submitting it.

- You keep the copyright in your contribution. Submitting it does not transfer ownership to the maintainer or anyone else.
- There is no separate contributor licence agreement.
- Only submit work you have the right to license. If your contribution includes material from someone else, say where it came from and under what licence.
