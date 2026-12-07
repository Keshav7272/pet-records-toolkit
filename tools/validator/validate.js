#!/usr/bin/env node
// Local validator for Pet Records Toolkit records.
// Reads files from disk only. Makes no network requests and collects no data.
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { describeErrors as describe } from "./describe-errors.js";

const schemaPath = fileURLToPath(new URL("../../schema/pet-record-v1.schema.json", import.meta.url));
const schema = JSON.parse(readFileSync(schemaPath, "utf8"));

// strictRequired makes schema mistakes fail loudly at startup instead of weakening validation.
const ajv = new Ajv2020({ allErrors: true, verbose: true, strict: true, strictRequired: true });
addFormats(ajv);
const check = ajv.compile(schema);

/** Validate an already-parsed value. */
export function validateRecord(record) {
  const valid = check(record);
  return { valid, errors: valid ? [] : describe(check.errors) };
}

/** Read and validate a local JSON file. */
export function validateFile(file) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch (err) {
    return { valid: false, errors: [{ path: "/", message: `cannot read file: ${err.message}`, keyword: "file" }] };
  }
  let record;
  try {
    record = JSON.parse(text);
  } catch (err) {
    return { valid: false, errors: [{ path: "/", message: `not valid JSON: ${err.message}`, keyword: "json" }] };
  }
  return validateRecord(record);
}

function main(args) {
  const json = args.includes("--json");
  const files = args.filter((a) => a !== "--json");
  if (files.length === 0) {
    console.error("Usage: pet-record-validate [--json] <file.json> [more files...]");
    return 2;
  }
  let failed = 0;
  const results = [];
  for (const file of files) {
    const result = validateFile(file);
    if (!result.valid) failed++;
    if (json) results.push({ file, ...result });
    else if (result.valid) console.log(`VALID    ${file}`);
    else {
      console.log(`INVALID  ${file}`);
      for (const e of result.errors) console.log(`  ${e.path}: ${e.message}`);
    }
  }
  if (json) console.log(JSON.stringify(results, null, 2));
  return failed ? 1 : 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
