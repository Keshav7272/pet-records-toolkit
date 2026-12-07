# Data model (version 1)

Schema file: [`schema/pet-record-v1.schema.json`](../schema/pet-record-v1.schema.json), JSON Schema Draft 2020-12.

A Pet Record is one JSON object about one animal. It is written for owners first: anything not known can simply be left out.

## Principles

- **Leave unknowns out.** Omit a property rather than guessing. `null` is not allowed; an absent property means "not recorded".
- **Record, do not infer.** Health fields hold what a document or person said. The format has no "vaccination status", "up to date", "next due" or dosage calculation, and tools built on it should not add them.
- **Few required fields.** Only `schemaVersion`, `pet.name`, `pet.species`, `metadata.createdAt` and `metadata.updatedAt` are required at the top level. Inside an optional list item, only the field that identifies the item is required (for example `vaccine` for a vaccination).
- **Strict about unknown properties.** Every object sets `additionalProperties: false`, so a typo such as `dateofBirth` is reported instead of silently ignored. Data from other tools goes in the top-level `extensions` object; see [Extensions](#extensions).
- **Not an official veterinary standard.** It is a convenience format for owners and the people helping them.

## Naming

- Property names are camelCase.
- Enum values are lowercase kebab-case, for example `emergency-contact`.
- British spelling is used where English differs: `colour`, `behaviour`.

## Dates

| Type | Accepts | Used for |
|---|---|---|
| `date` | `YYYY-MM-DD`, a real calendar date | `validUntil` |
| `partialDate` | `YYYY`, `YYYY-MM` or `YYYY-MM-DD` | birth date, dates given, start and end dates, history |
| `timestamp` | `YYYY-MM-DD`, or an RFC 3339 date-time with a time zone | `metadata.createdAt`, `metadata.updatedAt` |

All are ISO 8601 forms. Partial dates exist because owners often know only "spring 2021".

Rules, all covered by automated tests:

- `YYYY` and `YYYY-MM` are accepted only where a field is a `partialDate`. Month must be `01` to `12`.
- A full `YYYY-MM-DD` must be a real calendar date: `2024-02-29` is accepted, `2025-02-29` and `2025-04-31` are rejected.
- Partial dates are stored exactly as written. Validators and tools must never expand `2021-04` to `2021-04-01` or any other day.
- A date-time must include seconds and a time zone, and must use `T` (or `t`) between date and time: `2026-01-15T09:30:00Z`, `2026-01-15T09:30:00+05:30` and `2026-01-15T09:30:00.250Z` are accepted. `2026-01-15T09:30:00` (no zone), `2026-01-15 09:30:00Z` (space) and `2026-01-15T09:30Z` (no seconds) are rejected.

### Time zones

- `Z` means UTC. An offset such as `+05:30` gives local time and its difference from UTC. Both identify the same instant unambiguously.
- A date-time without a time zone is rejected because it would be ambiguous.
- Plain dates (`YYYY-MM-DD`, `YYYY-MM`, `YYYY`) carry no time zone and mean the calendar day as the person recording it understood it. Do not convert them between time zones.
- Tools comparing `createdAt` and `updatedAt` should compare instants, not strings.

## Units

Version 1 has no numeric quantities. Medication doses and frequencies are stored as text exactly as prescribed (for example "0.5 ml"), so the unit is whatever the label says. No conversion is ever done. Weight is not included in v1.

## Sections

### `pet` (required)

| Property | Required | Type | Notes |
|---|---|---|---|
| `name` | yes | text | |
| `species` | yes | text | Plain words, or `unknown` |
| `breed` | no | text | |
| `dateOfBirth` | no | partialDate | |
| `dateOfBirthIsEstimated` | no | boolean | |
| `sex` | no | `male`, `female`, `unknown` | |
| `neuterStatus` | no | `intact`, `neutered`, `unknown` | |
| `colour` | no | text | |
| `distinguishingMarks` | no | text | |
| `photo` | no | object | `reference` (required, relative path or URI), `description`. Images are never embedded. |

### `identifiers` (optional list)

Each item: `type` (required: `microchip`, `tattoo`, `registration-number`, `other`), `value` (required, text as recorded), `registry`, `registrationDate` (partialDate), `notes`. Microchip numbers are not length-checked because older and non-ISO chips vary.

### `contacts` (optional list)

Each item: `role` (required: `primary-owner`, `additional-contact`, `emergency-contact`), and **at least one of** `name`, `phone`, `email`. Also `relationship`, `address`, `notes`. Empty strings are rejected everywhere.

### `veterinaryPractices` (optional list)

Each item: `clinicName` (required), `professionalName`, `phone`, `email`, `address`, `notes`.

### `health` (optional)

| List | Required per item | Other fields |
|---|---|---|
| `vaccinations` | `vaccine` | `dateGiven`, `validUntil` (as stated on the certificate), `batchNumber`, `administeredBy`, `notes`, `source` |
| `medications` | `name` | `doseAsPrescribed`, `frequencyAsPrescribed`, `startDate`, `endDate`, `prescribedBy`, `reason`, `notes`, `source` |
| `allergies` | `substance` | `reaction`, `firstNoted`, `notes`, `source` |
| `medicalHistory` | `description` | `date`, `notes`, `source` |
| `procedures` | `name` | `date`, `performedBy`, `notes`, `source` |

Plus a free-text `health.notes`.

### `careInstructions` (optional)

Free text: `feeding`, `exercise`, `behaviour`, `specialCare`, `emergencyInstructions`.

### `metadata` (required)

`createdAt` and `updatedAt` (required timestamps), `source` (optional).

### `source` (reusable)

`type` (required): `owner`, `veterinary-record`, `vaccination-certificate`, `medication-label`, `previous-owner`, `shelter-or-rescue`, `breeder`, `other`, `unknown`. Optional `description`. Available on each health item and on `metadata`.

## Extensions

`extensions` is the only place for data that this schema does not define. It is deliberately simple.

- **Namespaces.** Each key under `extensions` is a namespace in reverse-domain form, built from a domain the extension's author controls: `org.example.walkies`, `com.example.app`. Keys must be lowercase letters, digits and hyphens, with at least one dot. Anything else, such as `vaccinationStatus` or `pet`, is rejected.
- **Avoiding collisions.** Because a namespace comes from a domain its author controls, two tools will not pick the same key by accident. Choose a namespace once and keep it.
- **Contents.** Each namespace's value must be a JSON object. What is inside that object is up to the extension's author and is not validated by this schema.
- **Core fields stay strict.** Core fields are only ever read from their documented location. Every core object rejects unknown properties, and a key like `extensions.pet` is invalid, so extensions cannot be used to sneak in, replace or bypass validation of a core field. A copy of a core field inside an extension object (for example `extensions["org.example.app"].pet`) has no meaning to this format and must be ignored.
- **Unsupported extensions.** A consumer that does not recognise a namespace must keep it unchanged when it rewrites the record, and otherwise ignore it. It must not treat extension data as a substitute for a core field, and must not reject a record because of an unknown namespace.
- **Health data.** Extensions are subject to the same rule as the rest of the format: record, do not infer. An extension should not carry calculated vaccination status or doses.

## Versioning

### Identifying a record's version

Every record states the version of this schema it was written for in its required `schemaVersion` property, for example `"1.0.0"`. A consumer should:

1. Read `schemaVersion` before anything else.
2. Use the major number to pick the schema file: `1.x.y` uses `schema/pet-record-v1.schema.json`. That file's `$id` is `urn:pet-records-toolkit:schema:pet-record:1` and its `$comment` states the exact schema release.
3. If the major number is one it does not support, stop and report it rather than guessing.

The v1 schema only accepts `schemaVersion` values matching `1.x.y`.

### Release types

| Release | What may change | Effect on existing records |
|---|---|---|
| **Patch** (1.0.0 to 1.0.1) | Descriptions, documentation, examples, tests, validator error messages. Fixes where the schema plainly contradicted this documentation. | None. A record's validity does not change, except where a fix makes the schema match what was already documented. |
| **Minor** (1.0 to 1.1) | New optional properties, new enum values, new `$defs`. | Every record valid under 1.0 is still valid under 1.1. |
| **Major** (1.x to 2.0) | Renaming or removing properties, new required properties, removed enum values, tighter rules. | Old records may need migrating. A new schema file (`pet-record-v2.schema.json`) and a new `$id` are created; the v1 file stays available. |

### Schema compatibility and unknown properties

- Each 1.x schema validates every record written for an earlier 1.x version (backward compatible).
- Because every object rejects unknown properties, an older 1.x schema will reject a record that uses a property added in a later 1.x release (not forward compatible). Validate with the newest 1.x schema you have.
- A consumer reading a record newer than its schema should not silently drop unknown core properties. It should either validate against a newer schema or tell the user the record contains fields it does not understand.
- Extension namespaces are not part of the versioned core. Adding, changing or removing an extension never requires a schema release.
