import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = (p) => fileURLToPath(new URL(p, import.meta.url));
const read = (p) => readFileSync(dir(p), "utf8");
const pkg = JSON.parse(read("../package.json"));
const schema = JSON.parse(read("../schema/pet-record-v1.schema.json"));
const sample = JSON.parse(read("../examples/sample-pet-record.json"));

test("package cannot be published to npm by accident", () => {
  assert.equal(pkg.private, true);
});

test("licence field matches the LICENSE file", () => {
  assert.equal(pkg.license, "Apache-2.0");
  const text = read("../LICENSE");
  assert.match(text, /Apache License\s+Version 2\.0, January 2004/);
  assert.match(text, /END OF TERMS AND CONDITIONS/);
});

test("bin and scripts point at files that exist", () => {
  for (const p of Object.values(pkg.bin)) assert.ok(existsSync(dir("../" + p)), p);
});

test("the independent validator is development-only", () => {
  assert.ok(pkg.devDependencies["@hyperjump/json-schema"]);
  assert.equal(pkg.dependencies["@hyperjump/json-schema"], undefined);
  assert.doesNotMatch(read("../tools/validator/validate.js"), /hyperjump/);
});

test("the validator makes no network calls", () => {
  const src = read("../tools/validator/validate.js");
  assert.doesNotMatch(src, /\b(fetch|XMLHttpRequest|WebSocket)\b|node:(http|https|net|dgram|tls)|require\(["'](http|https|net)/);
});

test("versions agree: package, schema comment, schema pattern and example", () => {
  const [major] = pkg.version.split(".");
  assert.match(schema.$comment, new RegExp(`Schema version ${pkg.version.replace(/\./g, "\\.")}\\b`));
  assert.ok(schema.$id.endsWith(`:${major}`), schema.$id);
  assert.match(pkg.version, new RegExp(schema.properties.schemaVersion.pattern));
  assert.equal(sample.schemaVersion, pkg.version);
});

test("all fixture and example files use only reserved example email domains", () => {
  const files = [
    dir("../examples/sample-pet-record.json"),
    ...readdirSync(dir("./valid-records/")).map((f) => dir("./valid-records/" + f)),
    ...readdirSync(dir("./invalid-records/")).map((f) => dir("./invalid-records/" + f)),
  ];
  for (const f of files) {
    for (const m of readFileSync(f, "utf8").matchAll(/[\w.+-]+@([\w-]+\.[\w.-]+)/g)) {
      assert.match(m[1], /^example\.(com|org|net)$/, `${f}: ${m[0]}`);
    }
  }
});
