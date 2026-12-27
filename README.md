# Bayline — Industrial real estate toolkit

Four browser calculators for comparing industrial space in Canadian dollars. Open dist/index.html directly after extracting the archive. No server, account, build step or external libraries required. To host, serve the contents of dist together. Use GitHub’s Code → Download ZIP option or clone this repository, preserving the dist directory.

Edit the examples to recalculate. Each tool retains separate inputs until reload. Export CSV captures the assumptions and results for the active tool. Use print for a paper or PDF copy. No inputs are uploaded by the calculator. Share only sanitized examples.

## Models

- Lease comparison adds base rent, taxes, maintenance and insurance (TMI), and one-time tenant costs net of allowances. The two spaces can differ in area. Initial free months waive base rent only. Costs are nominal and upfront costs appear in year one.
- Net effective rent is straight-line landlord income per square foot per year, after free base rent, improvement allowances and one-time leasing costs. Recoveries are excluded.
- Excess land subtracts footprint divided by target coverage from site area and floors excess at zero. One acre equals 43,560 square feet. At 50% coverage, a 21,780 sf building on two acres leaves one theoretical excess acre. The residual price per sf includes the required land. Check actual usability and legal constraints separately.
- Lease vs. buy discounts annual costs at year-end and includes upfront costs at time zero. Fixed monthly mortgage payments use the nominal annual rate divided by 12. Resale at the end of the hold deducts sale fees and remaining debt. Include applicable acquisition expenses in closing costs. Owner costs should include property taxes, maintenance, insurance and reserves.

These screening models use whole years and annual escalations. They omit income taxes, HST, refinancing, variable rates and costs the user has not entered. The fictional amounts are examples, not market data. Validate terms against the underlying deal before relying on results.

## Development

Run node test.js from the project root with Node.js 18 or later. The calculation functions live in dist/model.js and the browser interface in dist/ui.js. To contribute, provide a fictional reproducible case, expected results, and a test for formula changes.

## License

MIT. See LICENSE.
