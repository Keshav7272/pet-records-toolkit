# Standards research

Research date: 2026-12-07. Everything below was checked against the sources listed, on that date. Items marked **Unresolved** could not be verified and must not be relied on.

No third-party schema, code or documentation text has been copied into this project. The Pet Record schema was written from scratch.

## 1. Open Vet Format (OVF)

| Item | Finding | How verified |
|---|---|---|
| Official repository | https://github.com/vetformat/ovf | GitHub API and a read-only shallow clone |
| Homepage declared in package.json | https://vetformat.org (responds; content not reviewed) | package.json, HTTP check 2026-12-07 |
| Commit reviewed | `3dfc3c020c9655dd95341808c2ed7086ceb5576e` (2026-04-01), tagged `v1.3.3` | `git log`, `git tag --points-at HEAD` |
| Version | 1.3.3 in package.json and on npm (`@vetformat/ovf`). Latest GitHub Release is v1.3.2 (2026-03-31). CHANGELOG.md only lists up to 1.3.0. | package.json, `npm view`, GitHub releases API |
| Schema dialect | JSON Schema Draft 2020-12 | `$schema` in each file |
| Schema IDs | `https://vetformat.org/schemas/v1/<name>.schema.json` | `$id` in each file |
| Licence: schemas and code | Apache-2.0 | LICENSE file, README "License" section, GitHub licence detection, npm |
| Licence: `docs/` directory | CC-BY-4.0 (LICENSE-DOCS) | LICENSE-DOCS |
| Copyright holder | "VetNote" | LICENSE-DOCS and LICENSE appendix |
| Maturity signals | Repository created 2026-03-30, last push 2026-03-31, 1 star, one listed adopter (VetNote). Versions 1.0.0 to 1.3.3 were all released within two days. | GitHub API, ADOPTERS.md |
| Description | "FHIR-inspired JSON Schema standard for veterinary medical record exchange" | package.json |

### OVF data structures (v1.3.3)

An OVF document (`ovf.schema.json`) is one export about one animal:

- Required: `format_version` (pattern `X.Y.Z`), `exported_at` (date-time), `patient`.
- Optional arrays: `practitioners`, `encounters`, `conditions`, `observations`, `immunizations`, `procedures`, `allergy_intolerances`, `medication_statements`, `document_references`.
- `additionalProperties: false` on every schema (since 1.3.0).
- Naming convention: snake_case.
- Each resource carries `resource_type`, an `id` (pattern `^[a-zA-Z0-9._-]+$`), and a `patient_id` linking it to the patient.

Fields relevant to pet identity and clinical records:

| OVF resource | Required | Relevant optional fields |
|---|---|---|
| Patient | `resource_type`, `id`, `name`, `species` | `breed`, `breed_code`, `species_code`, `date_of_birth` (date), `sex` (male/female/unknown), `gender_status` (intact/neutered/spayed/unknown), `color`, `weight` {value, unit kg/lbs}, `identifiers[]` {system, value}, `owner` {name, phone, email, address}, `is_active`, `is_deceased`, `deceased_date`, `notes`, `photo_url` (uri) |
| Patient `species` | enum: dog, cat, bird, rabbit, hamster, guinea_pig, ferret, fish, reptile, amphibian, horse, cattle, sheep, goat, pig, poultry, other | |
| Patient `identifiers[].system` | enum: iso-microchip-11784, eu-pet-passport, safe-animal, europetnet, national-registry, other | |
| Practitioner | `resource_type`, `id`, `name` | `license_number`, `clinic`, `specializations[]`, `contact` {phone, email} (one of them required if `contact` present) |
| Immunization | `resource_type`, `id`, `patient_id`, `vaccine_name`, `occurrence_date` (date) | `expiration_date`, `next_dose_date`, `lot_number`, `manufacturer`, `route`, `site`, `dose_quantity`, `practitioner_id`, `is_primary_course`, `notes`, `cost` |
| MedicationStatement | `resource_type`, `id`, `patient_id`, `medication_name`, `status` (active/completed/stopped/on-hold) | `medication_code`, `date_started`, `date_ended`, `dosage` {value (number), unit, frequency (enum), frequency_text, route (enum)}, all four of value/unit/frequency/route required when `dosage` is present, `reason`, `prescriber_id`, `notes` |
| AllergyIntolerance | `resource_type`, `id`, `patient_id`, `type` (allergy/intolerance), `category` (food/medication/environment/other), `substance`, `clinical_status` (active/inactive/resolved) | `criticality`, `onset_date`, `reaction` {manifestation, severity}, `notes` |
| Condition | `resource_type`, `id`, `patient_id`, `name`, `clinical_status` | `code`, `severity`, `onset_date`, `abatement_date`, `notes` |
| Procedure | `resource_type`, `id`, `patient_id`, `name`, `status`, `performed_date` (date-time) | `category`, `end_date`, `practitioner_id`, `anesthesia`, `outcome`, `complications`, `notes`, `cost` |
| Encounter, Observation, DocumentReference | Not used by our model in v1 | |

OVF has no structures for: additional or emergency contacts, a veterinary clinic's address, care instructions (feeding, exercise, behaviour), identifier registry name or registration date, or per-item information sources.

### Licence assessment for interoperability

- Writing our own schema and documenting a field mapping to OVF does not copy OVF material, so it needs no licence from OVF.
- If a future adapter reuses or bundles OVF schema files, Apache-2.0 permits that, provided the Apache-2.0 licence and any NOTICE are kept and modified files are marked as changed. No NOTICE file was found in the reviewed commit.
- Quoting or adapting text from OVF's `docs/` directory requires CC-BY-4.0 attribution.
- Apache-2.0 is compatible with this project's chosen licence (Apache-2.0).
- **Unresolved:** whether "Open Vet Format" or "OVF" is a registered trade mark. Apache-2.0 section 6 grants no trade mark rights, so this project avoids using the name beyond factual reference.

## 2. HL7 FHIR

| Item | Finding | How verified |
|---|---|---|
| Current published release | R5, version 5.0.0 | Version banner on https://hl7.org/fhir/ and https://hl7.org/fhir/R5/ |
| In development | R6 ballots (6.0.0-ballot5 dated 2026-07-17) | https://hl7.org/fhir/directory.html |
| Animal support | No dedicated animal resource. A `Patient` is marked as an animal with the extension `http://hl7.org/fhir/StructureDefinition/patient-animal`, which has sub-extensions `species`, `breed` and `genderStatus` (all CodeableConcept). | StructureDefinition JSON at https://hl7.org/fhir/extensions/StructureDefinition-patient-animal.json (version 5.4.1 of the Extensions Pack, status `active`) |
| R4 definition | https://hl7.org/fhir/R4/extension-patient-animal.html (status draft in R4) | Search results and page URL |
| Note | In R4 the absence of the extension does not mean the patient is human. | R4 page text (via search result) |
| Licence | FHIR specification content is published under CC0 1.0 (public domain dedication) | https://hl7.org/fhir/license.html |

FHIR is a general clinical exchange framework, much larger than this project. Relevant FHIR resources for a future mapping would be `Patient` (+ patient-animal), `RelatedPerson`, `Organization`/`Practitioner`, `Immunization`, `MedicationStatement`, `AllergyIntolerance`, `Condition` and `Procedure`. **No FHIR mapping has been written or tested.** OVF ships its own `docs/fhir-mapping.md`; it was not reviewed in depth and is not relied on.

## 3. Other animal data formats found

| Format | Scope | Source | Licence | Relevance |
|---|---|---|---|---|
| ICAR Animal Data Exchange (ADE) | Livestock (dairy, beef, farm data) JSON schemas | https://github.com/adewg/ICAR, latest release v1.5.1 (2025-12-10) | Apache-2.0 (GitHub detection) | Low. Farm-animal focus, not companion animals. |
| eCVI Data Exchange Standard | US electronic Certificates of Veterinary Inspection (animal movement) | https://github.com/USAHA-Committee-for-Data-Standards/eCVI (redirected from AAVLD-USAHA-ITStandards/eCVI), latest release v3.1 (2025-01-29) | **Unresolved:** GitHub detects no licence | Low. Regulatory movement certificates. |
| VetXML (UK consortium) | Veterinary data exchange, historically XML | https://www.vetxml.org/ did not respond during research | **Unresolved** | **Unresolved.** Could not verify current status, schemas or licence. |

## 4. What this means for this project

- OVF is the closest match in purpose. It is clinic-oriented (encounters, practitioners, coded statuses), while this project is owner-oriented (contacts, care instructions, verbatim records, unknowns allowed).
- No compatibility with OVF, FHIR or any other format is claimed. See [ovf-compatibility.md](ovf-compatibility.md).
