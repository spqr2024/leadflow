# LeadFlow 1.1 release checklist

- Share the full source archive with technical reviewers. Extract it to a short path. Open dashboard/index.html for an immediate preview.
- For a single-file preview, open LeadFlow-Demo.html. Regenerate it with `node tools/bundle.mjs` and copy the result from .local into the release root.
- For a portfolio site, copy dashboard/ and portfolio/ side by side under the same project directory. Use portfolio/project.json to resolve the MP4, case study and demo. Retain the font notice. Link to the static demo or embed dashboard/index.html in a responsive iframe with a meaningful title.
- The website can serve static files over HTTPS without secrets or API access. Never upload the database, adapter or a private dashboard link.
- Use the 18-second GIF for discovery and the captioned MP4 for the walkthrough. The older WebM documents the original Forma handoff.
- Before publishing, run the Compose job on a Docker host and inspect the CI result. Do not advertise provider certification or conversion gains. Use disposable accounts for a separate authorised live verification.
