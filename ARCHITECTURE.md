# Archive and facility interfaces

The [live site](https://lmn.kultur.tools/) is a WordPress installation. This repository covers three JavaScript entry points from its theme.

| Source | Responsibility | Runtime |
|---|---|---|
| `archive.js` | Normalizes search terms, groups concerts by year and renders results and navigation. | Standalone demo or theme markup with `LMN_ARCHIVE_DATA`. |
| `reference/archive-editor.js` | Provides CSV parsing and file-based input in the archive editor. | WordPress editor, with the original admin markup and configuration. |
| `reference/facility-concerts.js` | Loads and displays concerts associated with facilities. | Theme markup and its configured data endpoint. |

The [standalone page](demo.html) supplies synthetic records and does not call the facility endpoint. Use [the browser check](tests/archive-browser.html) to exercise the original archive script against a small synthetic fixture.
