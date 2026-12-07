# Privacy and security

A Pet Record can contain personal data about people (names, phone numbers, email and postal addresses) and identifiers that can locate an animal or its owner (microchip numbers). Treat records as personal data.

## What this project does

- The command-line validator reads a file from your own disk and checks it against the schema shipped in this repository.
- It makes no network requests, sends nothing anywhere and collects no analytics. You can confirm this by reading [`tools/validator/validate.js`](../tools/validator/validate.js); its only imports are Node.js built-ins (`fs`, `url`), the Ajv libraries and the local file [`describe-errors.js`](../tools/validator/describe-errors.js), which turns validation errors into messages.
- The schema's `$id` is a URN, not a web address, so validating never fetches a remote schema.

### Browser validator

The browser validator ([`web/index.html`](../web/index.html), described in [browser-validator.md](browser-validator.md)) is a standalone page:

- Reading, parsing and validating happen in the browser tab, using the schema compiled into `web/pet-record-validator.js`. There is no server, upload, analytics or tracking.
- A file you open is read from your device by the browser. It is not transmitted to a server.
- The page's Content Security Policy blocks network connections and allows scripts and styles only from its own folder. It does not use cookies, `localStorage`, `sessionStorage` or IndexedDB, and does not write record contents to the console.
- **Download JSON** creates the file in the browser and saves it to your device.
- The record is held only in the page's memory: the text in the editor and, after a successful check, a copy of the validated text so that the download matches it exactly. The validator's internal error details, which can contain parts of the record, are discarded as soon as each check finishes. **Clear** empties the editor, the results and the remembered file name. Closing the tab releases everything.
- Clearing removes the page's references to the record. It cannot force the browser to erase that memory immediately, and browser extensions you have installed may be able to read any page, including this one.

## What this project does not do

- It does not store, encrypt, back up or share records. That is the job of whatever app or folder you keep them in.
- It does not check that information is true.

## Guidance for people creating records

- Only `pet.name`, `pet.species` and the two metadata dates are required. Everything else, including owner contact details and microchip numbers, is optional. Leave out what you do not want to share.
- Before sending a record to someone, remove sections they do not need. A pet sitter may need `careInstructions` and `contacts` but not `identifiers`.
- Do not publish microchip numbers together with owner contact details, for example on a public lost-pet page.
- Photos are referenced, not embedded, so sharing the JSON does not share the image unless you send it too.
- Use fictional data (for example `example.com` addresses) in bug reports and tests.

## Guidance for developers building on the format

- Do not send records to third-party services for validation; use a local validator.
- Apply access control before showing a record to anyone other than its owner.
- Do not derive health status, due dates or doses from the stored fields and present them as facts.
