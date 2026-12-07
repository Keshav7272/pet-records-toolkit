// Tests the browser validator bundle (web/pet-record-validator.js) exactly as the page loads it:
// as a classic script, in a sandbox where every network API is a trap that records any use.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { buildBundle } from "../tools/build-web.js";
import { validateFile, validateRecord } from "../tools/validator/validate.js";
import { expected } from "./expected-failures.js";

const dir = (p) => fileURLToPath(new URL(p, import.meta.url));
const read = (p) => readFileSync(dir(p), "utf8");
const bundleSource = read("../web/pet-record-validator.js");

const networkCalls = [];
const trap = (name) => function () { networkCalls.push(name); throw new Error("network blocked: " + name); };
const sandbox = {
  Blob, File, Promise, Object, JSON, String, Number, RegExp, Error, Math, Array, Date, Symbol, Map, Set,
  fetch: trap("fetch"),
  XMLHttpRequest: trap("XMLHttpRequest"),
  WebSocket: trap("WebSocket"),
  EventSource: trap("EventSource"),
  Image: trap("Image"),
  importScripts: trap("importScripts"),
  navigator: { sendBeacon: trap("sendBeacon") },
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(bundleSource, sandbox, { filename: "pet-record-validator.js" });
const V = sandbox.PetRecordValidator;
const plain = (x) => JSON.parse(JSON.stringify(x)); // values from the sandbox realm, for deepEqual

// Git on Windows (core.autocrlf=true) checks text files out with CRLF line endings. The build always
// writes LF, so compare with line endings normalised; any other difference still fails.
const lf = (s) => s.replace(/\r\n/g, "\n");

test("web bundle is up to date with the schema and sources", () => {
  assert.equal(lf(bundleSource), buildBundle(), "run: npm run build:web");
});

test("web bundle check accepts LF and CRLF checkouts but still detects real changes", () => {
  const built = buildBundle();
  assert.ok(!built.includes("\r"), "the build writes LF only");
  assert.equal(lf(built), built);
  assert.equal(lf(built.replace(/\n/g, "\r\n")), built);
  assert.notEqual(lf(built.replace("maxFileBytes", "maxFileByte").replace(/\n/g, "\r\n")), built);
});

test("web: the built-in valid example and every valid fixture are valid", () => {
  assert.equal(V.validateText(V.examples.valid.text).status, "valid");
  assert.equal(V.examples.valid.text, read("../examples/sample-pet-record.json").replace(/\r\n/g, "\n"));
  for (const f of readdirSync(dir("./valid-records/"))) {
    const r = V.validateText(read("./valid-records/" + f));
    assert.equal(r.status, "valid", f + " " + JSON.stringify(r.errors));
    assert.equal(r.errors.length, 0);
  }
});

test("web: built-in invalid examples are invalid", () => {
  assert.ok(V.examples.invalid.length >= 4);
  for (const e of V.examples.invalid) assert.equal(V.validateText(e.text).status, "invalid", e.label);
});

for (const [name, [keyword, path]] of Object.entries(expected)) {
  test(`web invalid: ${name} gives the same errors as the command-line validator`, () => {
    const r = V.validateText(read("./invalid-records/" + name));
    if (keyword === "json") {
      assert.equal(r.status, "invalid-json");
      return;
    }
    assert.equal(r.status, "invalid");
    assert.ok(r.errors.some((e) => e.keyword === keyword && e.path === path), JSON.stringify(r.errors));
    const cli = validateFile(dir("./invalid-records/" + name)).errors;
    assert.deepEqual(plain(r.errors).map(({ path, message, keyword }) => ({ path, message, keyword })), cli);
  });
}

test("web: malformed JSON reports a line and column and is not schema-checked", () => {
  const r = V.validateText('{\n  "schemaVersion": "1.0.0",\n  "pet": { "name": "A" "species": "cat" }\n}');
  assert.equal(r.status, "invalid-json");
  assert.equal(r.errors.length, 1);
  assert.equal(r.errors[0].keyword, "json");
  assert.deepEqual(plain(r.location), { line: 3, column: 24 });
  assert.match(r.errors[0].message, /line 3, column 24/);
  assert.ok(r.errors[0].suggestion);
  for (const bad of ["{", "{'a': 1}", "[1,]", "undefined", "{\"a\":1}}"]) assert.equal(V.validateText(bad).status, "invalid-json", bad);
});

test("web: several problems are all reported, each with a path and explanation", () => {
  const record = {
    schemaVersion: "1.0.0",
    pet: { name: "", species: "dog", sex: "girl", dateOfBirth: "12/03/2021" },
    contacts: [{ role: "emergency-contact" }],
    health: { vaccinations: [{ dateGiven: "2025-02-30" }] },
    metadata: { createdAt: "2026-01-01T10:00:00", updatedAt: "2026-01-01" },
    favouriteToy: "ball",
  };
  const r = V.validateText(JSON.stringify(record, null, 2));
  assert.equal(r.status, "invalid");
  const got = plain(r.errors).map((e) => e.keyword + " " + e.path);
  for (const want of [
    "minLength /pet/name",
    "enum /pet/sex",
    "anyOf /pet/dateOfBirth",
    "anyOf /contacts/0",
    "required /health/vaccinations/0/vaccine",
    "anyOf /health/vaccinations/0/dateGiven",
    "anyOf /metadata/createdAt",
    "additionalProperties /favouriteToy",
  ]) assert.ok(got.includes(want), `missing ${want} in ${got.join(", ")}`);
  for (const e of r.errors) {
    assert.match(e.path, /^\//);
    assert.ok(e.message.length > 0);
    assert.ok(e.suggestion, "suggestion for " + e.keyword + " " + e.path);
  }
});

test("web: empty and whitespace-only input", () => {
  for (const t of ["", "   \n\t ", undefined, null]) {
    const r = V.validateText(t);
    assert.equal(r.status, "empty");
    assert.ok(r.errors[0].suggestion);
  }
});

test("web: a byte order mark from a Windows editor is ignored, nothing else is changed", () => {
  assert.equal(V.validateText("\uFEFF" + V.examples.valid.text).status, "valid");
});

test("web: large but reasonable input validates quickly", () => {
  const record = JSON.parse(V.examples.valid.text);
  record.health.vaccinations = Array.from({ length: 5000 }, (_, i) => ({
    vaccine: "Example vaccine " + i,
    dateGiven: "2020-01-01",
    batchNumber: "EX-" + i,
    notes: "Fictional entry ".repeat(5),
  }));
  const text = JSON.stringify(record, null, 2);
  assert.ok(text.length > 1_000_000, "input should exceed 1 MB, was " + text.length);
  const start = performance.now();
  const r = V.validateText(text);
  const ms = performance.now() - start;
  assert.equal(r.status, "valid");
  assert.ok(ms < 3000, `took ${ms.toFixed(0)} ms`);

  record.health.vaccinations[4321].dateGiven = "2021-02-29";
  const bad = V.validateText(JSON.stringify(record));
  assert.deepEqual(plain(bad.errors).map((e) => e.path), ["/health/vaccinations/4321/dateGiven"]);
});

test("web: file import reads JSON files locally and rejects unsuitable files", async () => {
  const text = V.examples.valid.text;
  assert.equal(await V.readRecordFile(new File([text], "biscuit.json", { type: "application/json" })), text);
  assert.equal(await V.readRecordFile(new File([text], "record.json", { type: "" })), text);
  assert.equal(await V.readRecordFile(new File([text], "notes.txt", { type: "text/plain" })), text);
  await assert.rejects(V.readRecordFile(new File(["x"], "photo.png", { type: "image/png" })), /\.json/);
  await assert.rejects(V.readRecordFile(null), /No file/);
  const big = new File([new Uint8Array(V.maxFileBytes + 1)], "huge.json", { type: "application/json" });
  await assert.rejects(V.readRecordFile(big), /5 MB/);
  const exact = new File([new Uint8Array(V.maxFileBytes)], "max.json", { type: "application/json" });
  assert.equal((await V.readRecordFile(exact)).length, V.maxFileBytes);
});

test("web: download contains exactly the validated text, unchanged", async () => {
  const text = '{\n    "schemaVersion": "1.0.0",\n\n  "pet": {"name":"Pepper","species":"cat"},\r\n  "metadata": {"createdAt":"2026-01-01","updatedAt":"2026-01-01"}\n}\n';
  assert.equal(V.validateText(text).status, "valid");
  const blob = V.createDownloadBlob(text);
  assert.equal(blob.type, "application/json");
  assert.equal(await blob.text(), text);
});

test("web: download file names are safe and always end in .json", () => {
  assert.equal(V.downloadFileName("biscuit.json"), "biscuit.json");
  assert.equal(V.downloadFileName("C:\\Users\\someone\\records\\biscuit.json"), "biscuit.json");
  assert.equal(V.downloadFileName("../../etc/x.json"), "x.json");
  assert.equal(V.downloadFileName("notes.txt"), "pet-record.json");
  assert.equal(V.downloadFileName(null), "pet-record.json");
  assert.equal(V.downloadFileName('a<b>:"|?*.json'), "ab.json");
});

// Privacy regression: Ajv keeps the last errors on the validator, and with verbose output they contain
// parts of the record. Load a second copy of the bundle that exposes that internal validator.
const HOOK = 'var validate = require("validator");';
function bundleWithInternals() {
  assert.ok(bundleSource.includes(HOOK), "bundle structure changed; update this test");
  const box = { Blob, File };
  box.globalThis = box;
  vm.createContext(box);
  vm.runInContext(bundleSource.replace(HOOK, HOOK + " global.__internalValidate = validate;"), box);
  return { api: box.PetRecordValidator, validate: box.__internalValidate };
}
const secretRecord = {
  schemaVersion: "1.0.0",
  pet: { name: "SECRET-PET-NAME" },
  favouriteToy: "SECRET-TOY-VALUE",
  metadata: { createdAt: "2026-01-01", updatedAt: "2026-01-01" },
};
const holdsSecret = (x) => /SECRET-/.test(JSON.stringify(x ?? null));

test("web privacy: Ajv on its own keeps record data in its errors (the original finding)", () => {
  const { validate } = bundleWithInternals();
  assert.equal(validate(JSON.parse(JSON.stringify(secretRecord))), false);
  assert.ok(holdsSecret(validate.errors), "expected Ajv's verbose errors to include record values");
});

test("web privacy: no record data is kept after failed validation, empty input, malformed JSON or clearing", () => {
  const { api, validate } = bundleWithInternals();
  const text = JSON.stringify(secretRecord, null, 2);
  const r = api.validateText(text);
  assert.equal(r.status, "invalid");
  assert.equal(validate.errors, null, "errors cleared after a failed validation");
  assert.ok(!holdsSecret(r), "the result carries paths and messages, not record values");
  // Messages are unchanged and match the command-line validator.
  assert.deepEqual(plain(r.errors).map(({ path, message, keyword }) => ({ path, message, keyword })), validateRecord(JSON.parse(text)).errors);

  for (const next of ["", "   ", '{ "pet": { "name": "A" ', text]) {
    api.validateText(next); // Clear in the page empties the editor; validating then sees ""
    assert.equal(validate.errors, null, "after " + JSON.stringify(next.slice(0, 12)));
    assert.ok(!holdsSecret(validate.errors));
  }
  assert.equal(api.validateText(api.examples.valid.text).status, "valid");
  assert.equal(validate.errors, null);
});

test("web: no network API was touched by any validation in this file", () => {
  // Runs last in this file: every test above used the trapped sandbox.
  assert.deepEqual(networkCalls, []);
});

test("web: page code contains no network, storage, logging or eval calls", () => {
  const banned = /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|localStorage|sessionStorage|indexedDB|document\.cookie|\bconsole\.|\beval\s*\(|new Function\s*\(|\bimport\s*\(/;
  for (const f of ["../web/pet-record-validator.js", "../web/app.js"]) assert.doesNotMatch(read(f), banned, f);
});

test("web: the page loads only local files and blocks connections", () => {
  const html = read("../web/index.html");
  const refs = [...html.matchAll(/\b(?:src|href)="([^"]*)"/g)].map((m) => m[1]);
  for (const ref of refs) assert.match(ref, /^(#[\w-]+|[\w.-]+\.(js|css)|data:image\/gif;base64,[A-Za-z0-9+\/=]+)$/, "unexpected reference " + ref);
  const csp = (html.match(/Content-Security-Policy" content="([^"]+)"/) || [])[1];
  assert.ok(csp, "CSP meta tag present");
  for (const d of ["default-src 'none'", "connect-src 'none'", "form-action 'none'", "script-src 'self'"]) assert.ok(csp.includes(d), d);
  assert.doesNotMatch(html, /https?:\/\//);
  assert.doesNotMatch(html, /<form\b/);
});
