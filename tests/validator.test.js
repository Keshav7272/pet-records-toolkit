import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { validateFile, validateRecord } from "../tools/validator/validate.js";

const dir = (p) => fileURLToPath(new URL(p, import.meta.url));
const validDir = dir("./valid-records/");
const invalidDir = dir("./invalid-records/");

import { expected } from "./expected-failures.js";

test("the sample record in examples/ is valid", () => {
  const r = validateFile(dir("../examples/sample-pet-record.json"));
  assert.deepEqual(r.errors, []);
  assert.equal(r.valid, true);
});

for (const name of readdirSync(validDir)) {
  test(`valid: ${name}`, () => {
    const r = validateFile(validDir + name);
    assert.deepEqual(r.errors, []);
    assert.equal(r.valid, true);
  });
}

test("every invalid fixture has an expected reason", () => {
  assert.deepEqual(readdirSync(invalidDir).sort(), Object.keys(expected).sort());
});

for (const [name, [keyword, path]] of Object.entries(expected)) {
  test(`invalid: ${name} fails with ${keyword} at ${path}`, () => {
    const r = validateFile(invalidDir + name);
    assert.equal(r.valid, false);
    assert.ok(
      r.errors.some((e) => e.keyword === keyword && e.path === path),
      `expected ${keyword} at ${path}, got ${JSON.stringify(r.errors)}`
    );
  });
}

test("an empty contact also reports the missing name, phone or email", () => {
  const r = validateFile(invalidDir + "contact-empty.json");
  assert.ok(r.errors.some((e) => e.keyword === "anyOf" && e.path === "/contacts/0"));
});

test("a file that does not exist is reported, not thrown", () => {
  const r = validateFile(dir("./does-not-exist.json"));
  assert.equal(r.valid, false);
  assert.equal(r.errors[0].keyword, "file");
});

test("partial dates are accepted at year and month precision", () => {
  const base = { schemaVersion: "1.0.0", pet: { name: "A", species: "dog" }, metadata: { createdAt: "2026-01-01", updatedAt: "2026-01-01" } };
  for (const d of ["2020", "2020-06", "2020-06-15"]) {
    assert.equal(validateRecord({ ...base, pet: { ...base.pet, dateOfBirth: d } }).valid, true, d);
  }
  for (const d of ["2020-13", "20", "2020-6-1", "2020-06-15T00:00:00Z"]) {
    assert.equal(validateRecord({ ...base, pet: { ...base.pet, dateOfBirth: d } }).valid, false, d);
  }
});

test("the schema compiles under Ajv strict mode with strictRequired enabled", async () => {
  const { default: Ajv2020 } = await import("ajv/dist/2020.js");
  const { default: addFormats } = await import("ajv-formats");
  const { readFileSync } = await import("node:fs");
  const schema = JSON.parse(readFileSync(dir("../schema/pet-record-v1.schema.json"), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictRequired: true });
  addFormats(ajv);
  assert.equal(ajv.validateSchema(schema), true, JSON.stringify(ajv.errors));
  assert.doesNotThrow(() => ajv.compile(schema));
});

const minimal = () => ({ schemaVersion: "1.0.0", pet: { name: "A", species: "dog" }, metadata: { createdAt: "2026-01-01", updatedAt: "2026-01-01" } });

test("full dates must be real calendar dates, leap years included", () => {
  const dob = (d) => validateRecord({ ...minimal(), pet: { name: "A", species: "dog", dateOfBirth: d } }).valid;
  assert.equal(dob("2024-02-29"), true);
  assert.equal(dob("2025-02-29"), false);
  assert.equal(dob("2025-04-31"), false);
  assert.equal(dob("2025-00"), false);
});

test("partial dates are stored as written, never expanded", () => {
  const record = { ...minimal(), pet: { name: "A", species: "dog", dateOfBirth: "2021-04" } };
  assert.equal(validateRecord(record).valid, true);
  assert.equal(record.pet.dateOfBirth, "2021-04");
});

test("timestamps need a time zone and a T separator", () => {
  const at = (v) => validateRecord({ ...minimal(), metadata: { createdAt: v, updatedAt: "2026-01-01" } }).valid;
  for (const ok of ["2026-01-01", "2026-01-01T10:00:00Z", "2026-01-01T10:00:00+05:30", "2026-01-01T10:00:00.5-08:00"]) assert.equal(at(ok), true, ok);
  for (const bad of ["2026-01-01T10:00:00", "2026-01-01 10:00:00Z", "2026-01-01T10:00Z", "2026-02-30T10:00:00Z", "2026-01"]) assert.equal(at(bad), false, bad);
});

test("contact alternatives still reject an empty name when it is the only detail", () => {
  const r = validateRecord({ ...minimal(), contacts: [{ role: "primary-owner", name: "" }] });
  assert.equal(r.valid, false);
  assert.ok(r.errors.some((e) => e.path === "/contacts/0/name" && e.keyword === "minLength"));
});

test("extension keys are reported with a clear message", () => {
  const r = validateFile(invalidDir + "extensions-unnamespaced.json");
  const e = r.errors.find((x) => x.keyword === "propertyNames");
  assert.match(e.message, /reverse-domain/);
  assert.equal(r.errors.length, 1);
});
