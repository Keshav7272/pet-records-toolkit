# Pet Records Toolkit

An open, owner-friendly JSON format for keeping a pet's key information in one file, with a JSON Schema and a small offline validator.

Maintained by Pet Passport. The format is independent of any app: you can use it with any software, or none.

## What it does

A Pet Record is a single JSON file about one animal. It can hold:

- who the pet is (name, species, breed, birth date, sex, colour, marks, photo reference)
- identification (microchip and registration details)
- owner, additional and emergency contacts
- veterinary practice details
- health records as written down (vaccinations, medications, allergies, history, procedures)
- day-to-day care instructions
- when the record was created and updated, and where information came from

The toolkit provides:

- a JSON Schema describing the format (`schema/pet-record-v1.schema.json`)
- a fictional example record (`examples/sample-pet-record.json`)
- a command-line and JavaScript validator that runs entirely on your computer
- a browser validator page that checks a record without uploading it
- documentation of every field and of the design rules

## Who can use it

- **Pet owners** who want their pet's information in a plain, portable file they control.
- **Pet sitters, family members, boarding staff, shelters and rescues** who receive that information.
- **Developers** of pet-related software who want a simple, documented import and export format.

No account, signup or particular app is needed.

## Intended use cases

- Keeping one up-to-date summary of a pet's details instead of scattered cards and notes.
- Handing a pet sitter or family member the contacts and care instructions they need.
- Passing information along when a pet is rehomed or adopted.
- Moving a pet's data between apps that support the format.
- Checking that a hand-written or exported record is well formed.

Pet information tends to be scattered across vaccination cards, clinic portals, notes apps and memory. Clinic-oriented standards exist (see [docs/standards-research.md](docs/standards-research.md)), but they expect clinical codes and statuses that owners do not have. This format accepts what an owner actually knows, lets everything else stay unknown, and stays readable by people as well as programs.

## Installation

Requires [Node.js](https://nodejs.org/) 18 or newer.

1. Get a copy of this repository (clone it with Git or download it as a ZIP file and extract it).
2. In the project folder, install the two validation libraries:

   ```sh
   npm install
   ```

After installation the validator works offline. Nothing is downloaded when you validate a record.

## Validating a record

```sh
node tools/validator/validate.js path/to/record.json
```

or `npm run validate -- path/to/record.json`. Several files can be checked at once; add `--json` for machine-readable output.

```text
VALID    examples/sample-pet-record.json
```

```text
INVALID  my-record.json
  /pet/dateOfBirth: is not valid: ISO 8601 date at whatever precision is known: YYYY, YYYY-MM or YYYY-MM-DD.
```

Each error starts with a JSON Pointer to the property responsible. The command exits with `0` when every file is valid and `1` otherwise. Full details, including how to use other JSON Schema validators: [docs/validation.md](docs/validation.md).

### In your browser

Open `web/index.html` in a current browser. Paste a record or open a `.json` file and choose **Validate record**. No installation is needed, and everything happens in the page: nothing is uploaded, stored or tracked, and the page blocks network connections. It checks structure only, not whether the information is true or medically correct. See [docs/browser-validator.md](docs/browser-validator.md).

## JSON Schema version

- The schema is written in **JSON Schema Draft 2020-12**.
- This release is **schema version 1.0.0**. Its `$id` is `urn:pet-records-toolkit:schema:pet-record:1`, which identifies major version 1.
- Any compliant Draft 2020-12 validator can use it, provided **format assertion is turned on**. See [docs/validation.md](docs/validation.md#other-validators).

## Example record

The smallest valid record:

```json
{
  "schemaVersion": "1.0.0",
  "pet": { "name": "Pepper", "species": "cat" },
  "metadata": { "createdAt": "2026-01-01", "updatedAt": "2026-01-01" }
}
```

A complete fictional record is in [`examples/sample-pet-record.json`](examples/sample-pet-record.json).

### Creating a record by hand

1. Copy the example to a new file.
2. Replace the example values with your pet's. Delete any section or field you do not know or do not want to share.
3. Write dates as `YYYY-MM-DD`. If you only know the year or month, `2021` or `2021-04` is accepted for most dates.
4. Copy health details exactly as they appear on certificates or labels. Do not work out due dates or doses.
5. Update `metadata.updatedAt` whenever you change the file.
6. Run the validator and fix anything it reports.

Every field is described in [docs/data-model.md](docs/data-model.md).

## Data privacy principles

- **Minimal by default.** Only the pet's name and species and two record dates are required. Contact details, microchip numbers and health information are all optional.
- **Local only.** The command-line and browser validators read only the record you give them, make no network requests and collect no analytics.
- **Share selectively.** Send each person only the sections they need. Do not publish microchip numbers together with owner contact details.
- **No embedded images.** Photos are referenced by path or link, never embedded.
- **Fictional test data.** All examples and test fixtures use fictional names, reserved example email domains and fictional number ranges.

See [docs/privacy.md](docs/privacy.md).

## Extensions policy

Data the schema does not define goes under the top-level `extensions` object:

- Each key is a namespace in reverse-domain form that its author controls, such as `org.example.app`, so tools do not collide.
- Each value must be an object; its contents are not validated by this schema.
- Core fields are always validated strictly and cannot be added, replaced or bypassed through `extensions`.
- Software that does not recognise a namespace should keep it unchanged and otherwise ignore it.

See [docs/data-model.md#extensions](docs/data-model.md#extensions).

## Versioning policy

Every record states the schema version it follows in its required `schemaVersion` property. Versions use `MAJOR.MINOR.PATCH`:

- **Patch**: documentation, examples and error-message fixes. Validity of records does not change.
- **Minor**: new optional properties or values only. Every record valid under 1.0 stays valid under every 1.x schema.
- **Major**: anything that can invalidate an existing record. A new schema file is created, such as `pet-record-v2.schema.json`.

Every object rejects unknown properties, so validate with the newest 1.x schema available. See [docs/data-model.md#versioning](docs/data-model.md#versioning) and [CHANGELOG.md](CHANGELOG.md).

## What it does not do

- It is **not an official veterinary standard** and is not endorsed by any veterinary body.
- It does **not** give medical advice, diagnose, calculate doses, or decide whether vaccinations are up to date.
- It does **not** check that information is true, and does not store, sync, encrypt or share records.
- It does **not** claim compatibility with Open Vet Format, HL7 FHIR or any other standard. See [docs/ovf-compatibility.md](docs/ovf-compatibility.md).

## Known limitations

- Version 1 records one animal per file and has no numeric quantities (no weight, and doses are text).
- Because objects reject unknown properties, an older 1.x schema rejects records that use fields from a newer 1.x release.
- The schema `$id` is a URN, so other validators must have the schema registered directly; it cannot be downloaded from its identifier.
- Other JSON Schema validators must enable format assertion, or impossible dates and malformed emails will pass.
- Only two JavaScript validators (Ajv and @hyperjump/json-schema) have been tested against the schema.
- There is no import or export adapter for any other format.

## Project layout

```text
schema/            JSON Schema (Draft 2020-12)
examples/          A complete fictional record
docs/              Data model, privacy, validation and standards research
tools/validator/   Command-line and JavaScript validator
tools/build-web.js Builds the browser validator bundle
web/               Browser validator page
tests/             Automated tests and fixtures
```

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first. In short: use only fictional data, do not add clinical inference, and back any compatibility claim with automated tests. Run `npm test` before submitting.

## Licence

This project is licensed under the [Apache License 2.0](LICENSE). That covers the code, schema, documentation, example record and test fixtures in this repository.

Contributors keep the copyright in their own contributions and license them under Apache-2.0, as described in [CONTRIBUTING.md](CONTRIBUTING.md).

Third-party libraries are not included in this repository; `npm install` downloads them under their own licences. The validator uses Ajv and ajv-formats (MIT) and their dependencies (MIT, plus BSD-3-Clause for fast-uri). The test suite also uses @hyperjump/json-schema and its dependencies (MIT).

The one exception is the generated browser bundle `web/pet-record-validator.js`, which contains code generated by Ajv and taken from ajv-formats. Their MIT copyright and licence notices are included at the top of that file.

## Maintainer

Maintained by Pet Passport.
