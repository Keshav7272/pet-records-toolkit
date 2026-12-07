// Browser validation logic. Inlined into web/pet-record-validator.js by tools/build-web.js.
// Provided by the bundle at this point: `validate` (Ajv standalone code compiled from
// schema/pet-record-v1.schema.json), `describeErrors` and `EXAMPLES`.
// Privacy: nothing here stores, logs or sends record contents anywhere.

var MAX_FILE_BYTES = 5 * 1024 * 1024;
var SCHEMA_VERSION_SUPPORTED = "1.x.y (schema file pet-record-v1.schema.json)";

var TYPE_WORDS = {
  string: "text in double quotes, for example \"Biscuit\"",
  boolean: "true or false, without quotes",
  object: "an object in curly braces { }",
  array: "a list in square brackets [ ]",
  number: "a number, without quotes",
};

// A suggested correction, only where one can be stated without guessing at the pet's data.
function suggestionFor(error) {
  var path = error.path;
  var last = path.split("/").pop().replace(/~1/g, "/").replace(/~0/g, "~");
  var msg = error.message;
  switch (error.keyword) {
    case "json":
      return "Check for a missing or extra comma, quote or bracket near the position shown. Property names must be in double quotes.";
    case "empty":
      return "Paste a record into the editor, load a .json file, or load an example.";
    case "required":
      if (path === "/pet/species") return "Add \"species\". If the species is not known, use \"unknown\".";
      if (path === "/metadata") return "Add a \"metadata\" object with \"createdAt\" and \"updatedAt\" dates, for example \"2026-01-15\".";
      if (path === "/schemaVersion") return "Add \"schemaVersion\": \"1.0.0\".";
      if (path === "/pet") return "Add a \"pet\" object with at least \"name\" and \"species\".";
      return "Add the required property \"" + last + "\".";
    case "additionalProperties":
      if (path.split("/").length === 2)
        return "Remove \"" + last + "\" or check its spelling. Data from other tools belongs under \"extensions\", in a namespace such as \"org.example.app\".";
      return "Remove \"" + last + "\" or check its spelling against the data model documentation.";
    case "type": {
      var expected = (msg.match(/^must be (\w+)/) || [])[1];
      return expected && TYPE_WORDS[expected] ? "Use " + TYPE_WORDS[expected] + "." : null;
    }
    case "enum":
      return "Use one of the allowed values listed.";
    case "minLength":
      return "Enter a value, or remove the property if the information is unknown.";
    case "pattern":
      if (path === "/schemaVersion") return "This validator supports schema version 1. Use a version such as \"1.0.0\".";
      return null;
    case "format":
      if (/"date"/.test(msg)) return "Use a real calendar date in the form YYYY-MM-DD, for example 2026-05-10.";
      if (/"email"/.test(msg)) return "Check the email address, for example name@example.com.";
      if (/"uri-reference"/.test(msg)) return "Use a relative file path or a link, for example photos/front.jpg.";
      return null;
    case "anyOf":
      if (/whatever precision/.test(msg)) return "Write the date as YYYY, YYYY-MM or YYYY-MM-DD, for example 2021-04. Only use a full date if it is real, such as 2024-02-29 in a leap year.";
      if (/RFC 3339/.test(msg)) return "Use a date such as 2026-01-15, or a date and time with a time zone such as 2026-01-15T09:30:00Z.";
      if (/name, phone or email/.test(msg)) return "Add at least a name, phone number or email address for this contact.";
      return null;
    case "propertyNames":
      return "Rename this key to a namespace you control, such as \"org.example.app\", and put the data inside it as an object.";
    default:
      return null;
  }
}

// Line and column from a JSON.parse error, if the browser reports them.
function jsonErrorLocation(text, err) {
  var m = /line (\d+) column (\d+)/.exec(err.message);
  if (m) return { line: Number(m[1]), column: Number(m[2]) };
  var p = /position (\d+)/.exec(err.message);
  if (!p) return null;
  var before = text.slice(0, Number(p[1])).split("\n");
  return { line: before.length, column: before[before.length - 1].length + 1 };
}

function withSuggestion(e) {
  return { path: e.path, message: e.message, keyword: e.keyword, suggestion: suggestionFor(e) };
}

/**
 * Validate JSON text. Returns { status, errors }.
 * status: "empty" | "invalid-json" | "invalid" | "valid". The parsed record is not kept.
 */
function validateText(text) {
  var source = typeof text === "string" ? text.replace(/^﻿/, "") : "";
  if (source.trim() === "") {
    return { status: "empty", errors: [withSuggestion({ path: "/", message: "There is nothing to validate yet.", keyword: "empty" })] };
  }
  var record;
  try {
    record = JSON.parse(source);
  } catch (err) {
    var loc = jsonErrorLocation(source, err);
    var where = loc ? " (line " + loc.line + ", column " + loc.column + ")" : "";
    return {
      status: "invalid-json",
      errors: [withSuggestion({ path: "/", message: "This is not valid JSON" + where + ".", keyword: "json" })],
      location: loc,
    };
  }
  var ok = validate(record);
  record = null;
  if (ok) return { status: "valid", errors: [] };
  var errors = describeErrors(validate.errors).map(withSuggestion);
  // Ajv keeps the last errors on the validator and, with verbose output, they hold parts of the record.
  validate.errors = null;
  return { status: "invalid", errors: errors };
}

/** Read a user-selected File locally. Rejects files that are too large or clearly not JSON. */
function readRecordFile(file) {
  if (!file) return Promise.reject(new Error("No file was selected."));
  if (file.size > MAX_FILE_BYTES) {
    return Promise.reject(new Error("This file is larger than 5 MB. Pet records are normally much smaller; check that this is the right file."));
  }
  var name = String(file.name || "");
  var type = String(file.type || "");
  if (!/\.json$/i.test(name) && type !== "application/json" && type !== "text/plain" && type !== "") {
    return Promise.reject(new Error("Choose a .json file."));
  }
  return file.text();
}

/** Safe download file name, based on the loaded file's name where there is one. */
function downloadFileName(sourceName) {
  var base = String(sourceName || "").split(/[\\/]/).pop().replace(/[^\w.\- ]+/g, "").trim();
  if (!/\.json$/i.test(base)) base = "";
  return base || "pet-record.json";
}

/** The exact validated text, unchanged, as a JSON Blob for download. */
function createDownloadBlob(text) {
  return new Blob([text], { type: "application/json" });
}
