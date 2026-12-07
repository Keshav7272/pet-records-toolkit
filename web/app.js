// Page wiring for the Pet Record Validator. All validation runs in pet-record-validator.js.
// Privacy: no storage, no logging, no network. Record text lives only in the editor and,
// after a successful check, in `checkedText` so the download matches what was validated.
(function () {
  "use strict";
  var V = window.PetRecordValidator;
  var $ = function (id) { return document.getElementById(id); };

  var editor = $("editor");
  var fileInput = $("file-input");
  var fileStatus = $("file-status");
  var exampleSelect = $("example-select");
  var result = $("result");
  var heading = $("result-heading");
  var summary = $("result-summary");
  var announcer = $("announcer");
  var list = $("error-list");
  var goTo = $("go-to-error");
  var downloadButton = $("download");

  var state = { fileName: null, checkedText: null, location: null };

  // Examples come from inside the bundle, so loading them needs no network request.
  function addOption(value, label) {
    var o = document.createElement("option");
    o.value = value;
    o.textContent = label;
    exampleSelect.appendChild(o);
  }
  addOption("valid", "Valid: " + V.examples.valid.label);
  V.examples.invalid.forEach(function (e, i) { addOption("invalid-" + i, "Invalid: " + e.label); });

  function show(status, title, text) {
    result.setAttribute("data-state", status);
    heading.textContent = title;
    summary.textContent = text;
    announcer.textContent = title + ". " + text;
  }

  function resetResult() {
    list.replaceChildren();
    list.hidden = true;
    goTo.hidden = true;
    state.location = null;
    state.checkedText = null;
    downloadButton.disabled = true;
  }

  function sentence(s) {
    s = s.charAt(0).toUpperCase() + s.slice(1);
    return /[.!?]$/.test(s) ? s : s + ".";
  }

  function renderErrors(errors) {
    list.replaceChildren();
    errors.forEach(function (e) {
      var li = document.createElement("li");
      var path = document.createElement("code");
      path.className = "error-path";
      path.textContent = e.path;
      path.setAttribute("aria-label", "Field " + (e.path === "/" ? "whole record" : e.path));
      var message = document.createElement("p");
      message.className = "error-message";
      message.textContent = sentence(e.message);
      if (e.keyword === "json") li.append(message); // a parse error has no field path
      else li.append(path, message);
      if (e.suggestion) {
        var tip = document.createElement("p");
        tip.className = "error-suggestion";
        tip.textContent = "How to fix: " + e.suggestion;
        li.appendChild(tip);
      }
      list.appendChild(li);
    });
    list.hidden = errors.length === 0;
  }

  function runValidation(moveFocus) {
    resetResult();
    var text = editor.value;
    var r = V.validateText(text);
    if (r.status === "valid") {
      state.checkedText = text;
      downloadButton.disabled = false;
      show("valid", "This record is valid", "It follows the Pet Records Toolkit schema, version 1. This confirms the structure only, not that the information is correct.");
    } else if (r.status === "empty") {
      show("empty", "Nothing to check yet", r.errors[0].suggestion);
    } else if (r.status === "invalid-json") {
      show("invalid-json", "This is not valid JSON", "The text could not be read as JSON, so the record was not checked against the schema.");
      renderErrors(r.errors);
      state.location = r.location || null;
      goTo.hidden = !state.location;
    } else {
      var n = r.errors.length;
      show("invalid", n === 1 ? "1 thing to fix" : n + " things to fix", "The JSON was read, but it does not match the schema. Each problem shows the field path and how to correct it.");
      renderErrors(r.errors);
    }
    if (moveFocus) heading.focus();
  }

  function markStale() {
    if (result.getAttribute("data-state") === "idle") return;
    resetResult();
    show("stale", "Changed since the last check", "Validate again to check the current text.");
  }

  function setEditorText(text, fileLabel) {
    editor.value = text;
    fileStatus.textContent = fileLabel || "";
    runValidation(false);
  }

  $("validate").addEventListener("click", function () { runValidation(true); });

  editor.addEventListener("input", markStale);
  editor.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) {
      ev.preventDefault();
      runValidation(true);
    }
  });

  $("open-file").addEventListener("click", function () { fileInput.click(); });
  fileInput.addEventListener("change", function () {
    var file = fileInput.files && fileInput.files[0];
    if (!file) return;
    V.readRecordFile(file).then(
      function (text) {
        state.fileName = file.name;
        setEditorText(text, "Opened " + file.name + " from this device. It was not uploaded.");
      },
      function (err) {
        resetResult();
        show("invalid", "The file was not opened", err.message);
      }
    ).then(function () { fileInput.value = ""; });
  });

  $("load-example").addEventListener("click", function () {
    if (editor.value.trim() !== "" && !window.confirm("Replace the text in the editor with the example?")) return;
    var v = exampleSelect.value;
    var ex = v === "valid" ? V.examples.valid : V.examples.invalid[Number(v.split("-")[1])];
    state.fileName = null;
    setEditorText(ex.text, "Loaded the example: " + ex.label + ". It contains only fictional data.");
  });

  $("clear").addEventListener("click", function () {
    editor.value = "";
    fileInput.value = "";
    fileStatus.textContent = "";
    state.fileName = null;
    resetResult();
    show("idle", "Not checked yet", "The editor was cleared. Results appear here after you validate a record.");
    editor.focus();
  });

  goTo.addEventListener("click", function () {
    var loc = state.location;
    if (!loc) return;
    var lines = editor.value.split("\n");
    var offset = 0;
    for (var i = 0; i < loc.line - 1 && i < lines.length; i++) offset += lines[i].length + 1;
    offset += Math.max(0, loc.column - 1);
    editor.focus();
    editor.setSelectionRange(offset, Math.min(offset + 1, editor.value.length));
  });

  downloadButton.addEventListener("click", function () {
    if (state.checkedText === null || state.checkedText !== editor.value) return;
    var url = URL.createObjectURL(V.createDownloadBlob(state.checkedText));
    var a = document.createElement("a");
    a.href = url;
    a.download = V.downloadFileName(state.fileName);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 0);
  });
})();
