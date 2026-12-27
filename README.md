# Bayline | Industrial real estate toolkit

[**Try the interactive valuation demo ↗**](https://bayline-demo.ryanpiluke.chatgpt.site) · [Run the full toolkit](#run-locally) · [Workflow](#workflow) · [License](#license)

[![Fictional warehouse example with 50,000 square feet at $324 per square foot, valued at $16.2 million](demo/valuation.svg)](https://bayline-demo.ryanpiluke.chatgpt.site)

Bayline helps Canadian industrial brokers and occupiers compare deals, plan warehouse space and explain a valuation. The public demo uses three invented sales. It requires no account or installation.

### Try a 30-second valuation

1. Open the demo and start with the 50,000 sf warehouse. The relative weights of 5, 3 and 2 give a rate of **$324/sf**.
2. Set Mill Court to zero. Excluding the highest-priced sale lowers the estimate to about **$15.64 million**.
3. Move the condition adjustment to +5% to model a superior subject. Open **How the estimate works** to check the calculation, then reset.

For an offline demonstration, download [the standalone HTML file](demo/index.html) and open it in a browser. It has no dependencies. Keep real client data out of public issues, screenshots and commits.

### Inside the full toolkit

| Task | Tools |
| --- | --- |
| Compare transactions | Sale and lease registers, CSV imports and local document extraction |
| Explain an opinion of value | Comparable selection, signed adjustments, weighted pricing and an editable presentation |
| Compare buildings | Warehouse capacity and occupancy costs |
| Model a transaction | Four financial calculators with editable assumptions |

## Run locally

Use Node.js 22.13 or later and Python 3. From the repository root run

```sh
npm install
npm run build
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8080 in a modern browser. The build copies PDF.js and PptxGenJS with their licenses into dist/vendor and adapts the PowerPoint module to use a local ZIP writer for XML and images. Serve the complete built dist directory. Opening HTML directly from a file can block these modules.

## Workflow

1. Explore Fictional examples or select My deals for an empty register. Version 2 data is copied into IndexedDB on the first visit. Local browser storage is specific to your device and origin. It is not encrypted by this app. Clearing browser data can remove records. Export private JSON backups regularly and restore them in the matching workspace. Avoid concurrent edits in multiple tabs. Store client information only where authorized.
2. Add a sale or download the CSV template from Import CSV. Use year-month-day dates and CAD. PDF extraction searches up to 15 pages for common labels. English OCR runs locally for images and PDF pages with little selectable text. Clean JPEG and PNG images are recommended. Check every suggestion against verified sale evidence. PDF files stay in the browser. No market feed or geocoding service is connected. Add coordinates manually. The interactive map uses a local grid by default. Optional street tiles reveal the viewed area to OpenStreetMap. The presentation uses a separate relative coordinate plot.
3. For valuation, adjust each sale by subtracting excess land, dividing by building area, applying the manual percentage adjustment, then adding signed dollar-per-sf adjustments. These edits change that sale across valuations. Use a positive adjustment for a comparable that is inferior to the subject. Log your rationale in the source notes. Enter the subject, choose sales and assign relative points. Suggestions use size, clear height, distance or municipality, age, buyer type and loading. The score is a heuristic. Confirm selection manually. Sales after the valuation date are excluded. The weighted rate applies to the subject area, with subject excess land added once. Range and asking price use editable percentage assumptions. Review the narrative, then download an editable PowerPoint. Use Save a copy before starting another property. Saved drafts reopen against current comparable details matched by address, city and date. Export a deck for a fixed record. Regenerate edited narrative where needed. Attach only authorized images and logos. Mark the aerial by clicking its corners. Optional market, experience and fee sections are left out when blank.
4. Compare warehouse layouts. Choose single or double depth or floor stacking. Each module has two faces, one working aisle and a gap. Enter a pallet target for minimum rectangular floor area at a fixed width up to 5,000 feet deep. Floor plan overlays are for visual reference only. Set exclusions, staging and dimensions yourself. Only rack bays affected by the modeled column buffer are removed. Rows run down the length. Net depth excludes staging and cross-aisle allowances. Floor positions count as level one. Effective capacity is the gross count times target utilization, rounded down. Schematics are illustrative. Obtain site-specific engineering and fire protection review before implementation.
5. Add lease records in Leases. Effective annual rent includes escalation, free base months and tenant improvements. Average annual cost includes TMI.
6. Open Calculators for the original four tools. These inputs reset on reload. Their CSV exports include assumptions.

Never commit confidential data, client files, exports or backups to this repository. Report issues with fictional examples only.

## Salesforce and Rethink reports

Select My deals, then Salesforce. Choose an unencrypted XLSX or CSV details report with one record per row, CAD amounts, numeric dates and imperial units. Maximum file size is 20 MB, with up to 30,000 rows and 500 columns per sheet. For custom field labels, review the worksheet, header row, type, date order and mapping. A sample CSV is available in preview mode. No credentials, server connection or Salesforce write access is used.

Sales and lease comparables enter their existing registers. Properties, contacts, opportunities and expiries are searchable in Saved records. Files remain local. Backups include imported records. Do not store backups in this public repository.

Prefer Salesforce IDs, keeping their case and 15 or 18 characters intact. Without IDs the fallback matches address, city and sale date for sales, with suite and tenant included for lease comparables. Other matches use property address and city, contact email, opportunity name plus account and close date, or lease address plus tenant, suite and expiry. Changed keys without IDs can create new records. The first valid row wins within a file. Blank cells preserve prior data. Updates require explicit selection and confirmation. Check the preview and back up before applying. Imports do not remove records missing from a later report.

The importer reads stored spreadsheet values. Recalculate workbooks before exporting and supply annual percentages as whole percentage points. Lease terms must be whole years. Always verify assumptions and field mappings before relying on outputs.

## Models

- Lease comparison adds base rent, taxes, maintenance and insurance (TMI), and one-time tenant costs net of allowances. The two spaces can differ in area. Initial free months waive base rent only. Costs are nominal and upfront costs appear in year one.
- Net effective rent is straight-line landlord income per square foot per year, after free base rent, improvement allowances and one-time leasing costs. Recoveries are excluded.
- Excess land subtracts footprint divided by target coverage from site area and floors excess at zero. One acre equals 43,560 square feet. At 50% coverage, a 21,780 sf building on two acres leaves one theoretical excess acre. The residual price per sf includes the required land. Check actual usability and legal constraints separately.
- Lease vs. buy discounts annual costs at year-end and includes upfront costs at time zero. Fixed monthly mortgage payments use the nominal annual rate divided by 12. Resale at the end of the hold deducts sale fees and remaining debt. Include applicable acquisition expenses in closing costs. Owner costs should include property taxes, maintenance, insurance and reserves.

These screening models use whole years and annual escalations. They omit income taxes, HST, refinancing, variable rates and costs the user has not entered. The fictional amounts are examples, not market data. Validate terms against the underlying deal before relying on results.

## Development

Run node test.js from the project root with Node.js 22.13 or later. The calculation functions live in dist/model.js and the browser interface in dist/ui.js. To contribute, provide a fictional reproducible case, expected results, and a test for formula changes.

## Dependencies

The build also serves Tesseract.js, its CPU-only English language model and Leaflet locally. To supply your own English model, set TESSDATA_ENGLISH to the absolute path of eng.traineddata before building.

## License

MIT. Third-party libraries retain their original licenses.
