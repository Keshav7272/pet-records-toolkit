# Validation

To check a record without installing anything, open the browser validator, `web/index.html`. It uses the same schema and gives the same errors. See [browser-validator.md](browser-validator.md). The rest of this page covers the command-line and JavaScript validator.

## Requirements

- Node.js 18 or newer.
- Run `npm install` once in the project folder. This installs Ajv and ajv-formats (both MIT licensed) from the npm registry. After that, validation works offline.

## Command line

```sh
node tools/validator/validate.js path/to/record.json
```

or

```sh
npm run validate -- path/to/record.json
```

Several files can be checked at once. Add `--json` for machine-readable output.

### Exit codes

| Code | Meaning |
|---|---|
| 0 | Every file is valid |
| 1 | At least one file is invalid or could not be read |
| 2 | No file was given |

### Example output

```text
INVALID  tests/invalid-records/contact-empty.json
  /contacts/0: is not valid: A person connected to the pet. Must include at least a name, phone or email.
  /contacts/0/role: must have required property 'role'
```

Each error starts with a JSON Pointer to the property responsible. `/contacts/0/role` means "the `role` of the first contact". For a missing property, the path names the property that is missing. For an unexpected property, the path names the unexpected property.

## From JavaScript

```js
import { validateFile, validateRecord } from "./tools/validator/validate.js";

const result = validateFile("record.json");
// { valid: false, errors: [ { path: "/pet/name", message: "...", keyword: "required" } ] }
```

`validateRecord(object)` does the same for an already-parsed value.

## Other validators

The schema is standard JSON Schema Draft 2020-12, so any compliant validator can use it.

**You must turn on format assertion.** In Draft 2020-12, `format` is only an annotation unless the validator is told to enforce it. With format assertion off, impossible dates such as `2025-02-30`, date-times without a time zone, and malformed email addresses will pass. The formats used are `date`, `date-time`, `email` and `uri-reference`.

| Validator | How to enable format assertion |
|---|---|
| Ajv (JavaScript) | Add `ajv-formats` and call `addFormats(ajv)` |
| @hyperjump/json-schema (JavaScript) | `import "@hyperjump/json-schema/formats"` and `setShouldValidateFormat(true)` |
| Others | See that validator's documentation for "format assertion" |

The schema's `$id` is a URN (`urn:pet-records-toolkit:schema:pet-record:1`). Register the schema with your validator directly; it cannot be downloaded from that identifier.

## Independent cross-check

The schema is tested with two unrelated Draft 2020-12 implementations:

| | Bundled validator | Independent check |
|---|---|---|
| Library | Ajv 8 + ajv-formats 3 | [@hyperjump/json-schema](https://github.com/hyperjump-io/json-schema) 1.x |
| Licence | MIT | MIT |
| Used for | The `pet-record-validate` command and `validateFile()` | Tests only (`tests/independent-validator.test.js`), installed as a devDependency |
| Mode | `strict: true`, `strictRequired: true`, `allErrors: true`, formats asserted | formats asserted |

Both validators run against the sample record, every valid fixture, every invalid fixture (checking the failing keyword and location), partial dates, calendar dates and time zones.

### Known differences between the validators

- **Space instead of `T` in date-times.** ajv-formats accepts `2026-01-01 10:00:00Z`; hyperjump rejects it. The schema now adds a pattern requiring `T` or `t`, so both reject it.
- **Leap seconds.** ajv-formats accepts `23:59:60` on any date; hyperjump accepts it only on dates when a leap second actually happened (for example `2016-12-31T23:59:60Z`). The schema does not restrict this. Treat a `:60` seconds value as unusual; it is not expected in pet records.
- **Year `0000`.** Both accept `0000` as a year-only partial date. It is a valid ISO 8601 year; the schema does not set a minimum year.
- **Error locations.** Ajv reports a missing property at the object that lacks it; the bundled validator then appends the property name (for example `/pet/name`). Hyperjump reports the object itself (`#/pet`) and marks errors about a property's name with `#*`. The tests accept either convention.

Ajv remains the shipped validator. Hyperjump found no case where Ajv accepted a record the schema should reject, other than the two date-time differences above, so there is no demonstrated reason to replace it.

## Running the tests

```sh
npm test
```

Uses the Node.js built-in test runner and runs three files:

- `tests/validator.test.js`: the bundled validator, schema compilation with `strictRequired`, dates and contacts.
- `tests/independent-validator.test.js`: the same fixtures through @hyperjump/json-schema.
- `tests/package-integrity.test.js`: package metadata, licence file, version agreement, no network code, example-only email domains.

Fixtures live in `tests/valid-records/` and `tests/invalid-records/`. The expected failure reason for each invalid fixture is listed in `tests/expected-failures.js`.

`npm install` installs the devDependency needed for the independent check. Without it, `tests/independent-validator.test.js` fails to load.
