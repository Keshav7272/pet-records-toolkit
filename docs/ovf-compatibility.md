# OVF compatibility review

Status: **research only. No adapter has been built and no compatibility is claimed.**

Compared against Open Vet Format v1.3.3 (https://github.com/vetformat/ovf, commit `3dfc3c0`). See [standards-research.md](standards-research.md) for sources.

## Mapping confidence

- **Direct**: same meaning, compatible type, can be copied as is.
- **Transformable**: same meaning, needs a lossless or clearly documented conversion.
- **Not supported**: OVF has no equivalent field.
- **Not verified**: a plausible match exists but the conversion is ambiguous, lossy, or would require inventing data.

Mappings below are based on reading the OVF schemas. None have been exercised by automated tests against OVF's validator.

## Field mapping

| Our field | OVF field | Mapping confidence | Notes |
|---|---|---|---|
| `pet.name` | `patient.name` | Direct | |
| `pet.species` | `patient.species` | Transformable | Ours is free text; OVF is an enum. "dog", "cat" etc. copy across; anything else becomes `other`. "unknown" has no OVF equivalent (`other` is not the same meaning). |
| `pet.breed` | `patient.breed` | Direct | |
| `pet.dateOfBirth` | `patient.date_of_birth` | Transformable | Full dates copy directly. Year-only or year-month values are not valid OVF dates and must be omitted, not padded. |
| `pet.dateOfBirthIsEstimated` | none | Not supported | Could go in `patient.notes`. |
| `pet.sex` | `patient.sex` | Direct | Same enum values. |
| `pet.neuterStatus` | `patient.gender_status` | Transformable | `intact` and `unknown` are direct. Our `neutered` does not say whether OVF `neutered` or `spayed` applies; mapping to `neutered` is a guess. |
| `pet.colour` | `patient.color` | Direct | |
| `pet.distinguishingMarks` | none | Not supported | Could go in `patient.notes`. |
| `pet.photo.reference` | `patient.photo_url` | Not verified | OVF requires an absolute URI; ours allows relative paths. |
| `identifiers[type=microchip].value` | `patient.identifiers[system=iso-microchip-11784].value` | Not verified | We do not record whether a chip is ISO 11784. Choosing the system would be an assumption. |
| `identifiers[].registry` | `identifiers[].system` | Not verified | OVF uses a fixed list of registries; ours is free text. |
| `identifiers[].registrationDate` | none | Not supported | |
| `identifiers[].notes` | none | Not supported | |
| `contacts[role=primary-owner]` | `patient.owner` {name, phone, email, address} | Direct | Only one owner fits. |
| `contacts[role=additional-contact]` | none | Not supported | |
| `contacts[role=emergency-contact]` | none | Not supported | |
| `veterinaryPractices[].clinicName` | `practitioners[].clinic` | Not verified | OVF practitioner requires a person's `name` and an `id`. A clinic with no named vet cannot be represented without inventing a name. |
| `veterinaryPractices[].professionalName` | `practitioners[].name` | Transformable | Needs a generated `id`. |
| `veterinaryPractices[].phone` / `email` | `practitioners[].contact.phone` / `email` | Direct | |
| `veterinaryPractices[].address` | none | Not supported | |
| `health.vaccinations[].vaccine` | `immunizations[].vaccine_name` | Direct | Plus generated `id`, `patient_id`, `resource_type`. |
| `health.vaccinations[].dateGiven` | `immunizations[].occurrence_date` | Not verified | Required in OVF. Records with no date or a partial date cannot be exported without inventing a date. |
| `health.vaccinations[].validUntil` | `immunizations[].expiration_date` | Not verified | OVF has both `expiration_date` and `next_dose_date`; which one an owner's "valid until" means is ambiguous. |
| `health.vaccinations[].batchNumber` | `immunizations[].lot_number` | Direct | |
| `health.vaccinations[].administeredBy` | `immunizations[].practitioner_id` | Not verified | Ours is free text, OVF is a reference. |
| `health.medications[].name` | `medication_statements[].medication_name` | Direct | |
| `health.medications[]` (status) | `medication_statements[].status` | Not verified | Required in OVF. We have no status field by design; deriving one from dates would be an inference. |
| `health.medications[].doseAsPrescribed` / `frequencyAsPrescribed` | `medication_statements[].dosage` | Not verified | OVF requires numeric value, unit, enum frequency and route together. Parsing free-text doses would risk changing clinical meaning. |
| `health.medications[].startDate` / `endDate` | `date_started` / `date_ended` | Transformable | Full dates only. |
| `health.medications[].reason` | `medication_statements[].reason` | Direct | |
| `health.allergies[].substance` | `allergy_intolerances[].substance` | Direct | |
| `health.allergies[]` (type, category, clinical_status) | required OVF fields | Not verified | Required in OVF, not in ours. Would have to be invented. |
| `health.allergies[].reaction` | `allergy_intolerances[].reaction.manifestation` | Direct | |
| `health.medicalHistory[]` | `conditions[]` | Not verified | OVF requires `clinical_status`; our entries are free-text history and may not be conditions. |
| `health.procedures[].name` | `procedures[].name` | Direct | |
| `health.procedures[].date` | `procedures[].performed_date` | Not verified | OVF requires a date-time and `status`. |
| `careInstructions.*` | none | Not supported | |
| `metadata.createdAt` / `updatedAt` | none (`exported_at` is export time) | Not supported | |
| `*.source` | none | Not supported | |
| `schemaVersion` | `format_version` | Not supported | Different formats; not interchangeable. |

## Adapter decision

This project adds an adapter only if the source structure is verified, licensing is verified, the mapping is unambiguous, and automated tests can demonstrate compatibility.

| Condition | Status |
|---|---|
| Source structure verified | Yes, for v1.3.3 |
| Licensing verified | Yes, Apache-2.0 for schemas |
| Mapping unambiguous | **No.** Several OVF-required fields (immunization date, medication status, allergy type/category/status, procedure status) have no owner-side equivalent and would need invented values. |
| Tests demonstrate compatibility | Not attempted |

**Decision: no adapter in v1.** A future one-way export could cover only the Direct and Transformable rows and would have to skip, not fabricate, any record missing an OVF-required field. That would need OVF's own validator in the test suite.
