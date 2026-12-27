# Bayline — Industrial real estate toolkit

Bayline is a browser-based tool for Canadian industrial brokers and occupiers. It combines a comparable sales register, editable valuation presentations, a warehouse layout comparison and four financial calculators.

## Run locally

Use Node.js 22.13 or later and Python 3. From the repository root run

```sh
npm install
npm run build
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8080 in a modern browser. The build copies PDF.js and PptxGenJS with their licenses into dist/vendor and adapts the PowerPoint module to use a small text-only ZIP writer. Serve the complete built dist directory. Opening HTML directly from a file can block these modules.

## Workflow

1. Explore Fictional examples or select My deals for an empty register. Local browser storage is specific to your device and origin. It is not encrypted by this app. Clearing browser data can remove records. Export private JSON backups regularly and restore them in the matching workspace. Avoid concurrent edits in multiple tabs. Store client information only where authorized.
2. Add a sale or download the CSV template from Import CSV. Use year-month-day dates and CAD. PDF extraction searches the first 15 pages of selectable text for common labels. It cannot read image-only flyers. Check every suggestion against verified sale evidence. PDF files stay in the browser. No market feed or geocoding service is connected.
3. For valuation, adjust each sale by subtracting excess land, dividing by building area, then applying the manual percentage adjustment. Enter the subject, choose sales and assign relative points. Suggestions use size, clear height, distance or municipality, age, buyer type and loading. The score is a heuristic. Confirm selection manually. Sales after the valuation date are excluded. The weighted rate applies to the subject area, with subject excess land added once. Range and asking price use editable percentage assumptions. Review the narrative, then download an editable PowerPoint. Only one subject is active per workspace. Back up before changing subjects and regenerate edited narrative when appropriate.
4. Compare warehouse layouts. Each module has two single-deep faces, one aisle and a gap. Rows run down the length. Net depth excludes staging and cross-aisle allowances. Floor positions count as level one. Effective capacity is the gross count times target utilization, rounded down. Schematics are illustrative. Obtain site-specific engineering and fire protection review before implementation.
5. Open Calculators for the original four tools. These inputs reset on reload. Their CSV exports include assumptions.

Never commit confidential data, client files, exports or backups to this repository. Report issues with fictional examples only.

## Models

- Lease comparison adds base rent, taxes, maintenance and insurance (TMI), and one-time tenant costs net of allowances. The two spaces can differ in area. Initial free months waive base rent only. Costs are nominal and upfront costs appear in year one.
- Net effective rent is straight-line landlord income per square foot per year, after free base rent, improvement allowances and one-time leasing costs. Recoveries are excluded.
- Excess land subtracts footprint divided by target coverage from site area and floors excess at zero. One acre equals 43,560 square feet. At 50% coverage, a 21,780 sf building on two acres leaves one theoretical excess acre. The residual price per sf includes the required land. Check actual usability and legal constraints separately.
- Lease vs. buy discounts annual costs at year-end and includes upfront costs at time zero. Fixed monthly mortgage payments use the nominal annual rate divided by 12. Resale at the end of the hold deducts sale fees and remaining debt. Include applicable acquisition expenses in closing costs. Owner costs should include property taxes, maintenance, insurance and reserves.

These screening models use whole years and annual escalations. They omit income taxes, HST, refinancing, variable rates and costs the user has not entered. The fictional amounts are examples, not market data. Validate terms against the underlying deal before relying on results.

## Development

Run node test.js from the project root with Node.js 22.13 or later. The calculation functions live in dist/model.js and the browser interface in dist/ui.js. To contribute, provide a fictional reproducible case, expected results, and a test for formula changes.

## License

MIT. Third-party libraries retain their original licenses.
