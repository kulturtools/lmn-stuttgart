# LMN Stuttgart e. V. · Concert Archive

The archive is used on the website of Live Music Now Stuttgart e. V., a registered association in Germany.

The [archive script](archive.js) groups concerts by year and filters records using normalized search terms. Selecting a person or venue uses that label as a search term.

## Run locally

Open [demo.html](demo.html) in a browser. Search for `ubungsraum` to find the synthetic venue “Übungsraum”. The demo makes no external requests.

Run `node --check archive.js` to check JavaScript syntax.

See [archive and facility interfaces](ARCHITECTURE.md) for the editor, facility concert loader, and browser test.

## Source and scope

`archive.js` comes from the LMN Stuttgart WordPress theme. The standalone HTML page supplies synthetic records. The remainder of the theme and the live archive data are outside this repository. Confirm the source file's distribution rights before publishing a copy.
