// Cross-checks the schema with a second, unrelated Draft 2020-12 implementation (@hyperjump/json-schema).
// Development-only: the shipped validator does not depend on it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { registerSchema, setShouldValidateFormat, validate } from "@hyperjump/json-schema/draft-2020-12";
import "@hyperjump/json-schema/formats";
import { expected } from "./expected-failures.js";

const dir = (p) => fileURLToPath(new URL(p, import.meta.url));
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const schema = read(dir("../schema/pet-record-v1.schema.json"));
registerSchema(schema);
setShouldValidateFormat(true); // format is annotation-only by default in 2020-12
const run = (record) => validate(schema.$id, record, "BASIC");

// "#/a/b" -> "/a/b"; "#" -> "/"; hyperjump marks errors about a property *name* as "#*/a/b"
const pointer = (loc) => loc.replace(/^#\*?/, "") || "/";
const parent = (p) => p.slice(0, p.lastIndexOf("/")) || "/";

test("hyperjump: schema registers and compiles", async () => {
  const r = await run({ schemaVersion: "1.0.0", pet: { name: "A", species: "dog" }, metadata: { createdAt: "2026-01-01", updatedAt: "2026-01-01" } });
  assert.equal(r.valid, true, JSON.stringify(r.errors));
});

const validFiles = [dir("../examples/sample-pet-record.json"), ...readdirSync(dir("./valid-records/")).map((f) => dir("./valid-records/" + f))];
for (const file of validFiles) {
  test(`hyperjump valid: ${file.split(/[\/]/).pop()}`, async () => {
    const r = await run(read(file));
    assert.equal(r.valid, true, JSON.stringify(r.errors));
  });
}

for (const [name, [keyword, path]] of Object.entries(expected)) {
  if (keyword === "json") continue; // not parseable JSON, so nothing for a schema validator to check
  test(`hyperjump invalid: ${name} fails with ${keyword} near ${path}`, async () => {
    const r = await run(read(dir("./invalid-records/" + name)));
    assert.equal(r.valid, false);
    // hyperjump reports required/propertyNames at the object holding the property, so accept the parent too.
    const hit = r.errors.some((e) => {
      const at = pointer(e.instanceLocation);
      return e.absoluteKeywordLocation.split("/").includes(keyword) && (at === path || at === parent(path));
    });
    assert.ok(hit, `expected ${keyword} at ${path}, got ${JSON.stringify(r.errors)}`);
  });
}

test("hyperjump: partial dates, real calendar dates and timestamps", async () => {
  const rec = (dob, ts) => ({ schemaVersion: "1.0.0", pet: { name: "A", species: "dog", dateOfBirth: dob }, metadata: { createdAt: ts, updatedAt: "2026-01-01" } });
  for (const d of ["2020", "2020-06", "2024-02-29"]) assert.equal((await run(rec(d, "2026-01-01"))).valid, true, d);
  for (const d of ["2025-02-29", "2020-13", "2020-6", "2020-06-15T00:00:00Z"]) assert.equal((await run(rec(d, "2026-01-01"))).valid, false, d);
  for (const t of ["2026-01-01T10:00:00Z", "2026-01-01T10:00:00+05:30"]) assert.equal((await run(rec("2020", t))).valid, true, t);
  for (const t of ["2026-01-01T10:00:00", "2026-01-01 10:00:00Z", "2026-02-30T10:00:00Z"]) assert.equal((await run(rec("2020", t))).valid, false, t);
});
