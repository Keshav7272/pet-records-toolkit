// Shared by the command-line validator and the browser validator (inlined by tools/build-web.js).
// Keep this file free of imports so it can be inlined as plain script.

// JSON Pointer escaping for a property name (RFC 6901).
const esc = (k) => String(k).replace(/~/g, "~0").replace(/\//g, "~1");

// Turn Ajv errors into { path, message, keyword }, with the path pointing at the property responsible.
export function describeErrors(errors) {
  const anyOfs = errors.filter((e) => e.keyword === "anyOf");
  // Drop the per-branch errors of a failed anyOf; the anyOf error explains them.
  const kept = errors.filter(
    (e) =>
      e.propertyName === undefined && // inner errors of propertyNames; the propertyNames error explains them
      !anyOfs.some((a) => a !== e && e.instancePath === a.instancePath && e.schemaPath.startsWith(a.schemaPath + "/"))
  );
  return kept.map((e) => {
    let path = e.instancePath;
    let message = e.message;
    if (e.keyword === "required") path += "/" + esc(e.params.missingProperty);
    if (e.keyword === "propertyNames") {
      path += "/" + esc(e.params.propertyName);
      message = "is not a namespaced extension key; use reverse-domain form, for example org.example.app";
    }
    if (e.keyword === "additionalProperties") {
      path += "/" + esc(e.params.additionalProperty);
      message = "is not a property allowed here";
    }
    if (e.keyword === "anyOf") message = "is not valid: " + (e.parentSchema?.description ?? "no alternative matched");
    if (e.keyword === "enum") message += ": " + e.params.allowedValues.join(", ");
    return { path: path || "/", message, keyword: e.keyword };
  });
}
