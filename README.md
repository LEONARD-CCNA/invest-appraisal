# invest-appraisal

Which of these projects is worth the money? Type in what each one costs and brings in, and see them side by side: net present value, payback, return on investment and internal rate of return, with a plain answer at the top. Vue 3 and TypeScript, with everything worked out in the browser.

It grew out of a KCA University ICT project management assignment that did these sums by hand for a single project. The example projects are made up.

With the example figures, at 12% a year:

| | Solar panels | New delivery van | Online shop |
| --- | --- | --- | --- |
| Net present value | **KES 73,254** | KES 59,590 | KES 9,405 |
| Payback | 3 years 11 months | **2 years 7 months** | 3 years 4 months |
| Discounted payback | 5 years 5 months | **3 years 6 months** | 3 years 11 months |
| Return on investment | **60.0%** | 41.5% | 50.0% |
| Internal rate of return | 14.7% | **16.5%** | 13.1% |
| Value per year | KES 17,817 | **KES 19,619** | KES 3,097 |
| Room for error | **7.1%** | 6.3% | 2.1% |

> Solar panels adds the most value at 12%. They last different lengths of time, though, and New delivery van adds more for each year it runs.

## Try it

You need Node.js 22 or later.

```bash
npm install
npm run dev
```

`npm run build` makes a `dist` folder that runs from any web host, GitHub Pages included.

## What it does

- **Compares up to four projects** at the same interest rate, and marks the best on each measure.
- **Two charts:** when each project pays for itself, and how its value changes as money gets dearer. Point at them, or focus one and use the arrow keys, to read exact values.
- **Fits a budget.** Give the most you can spend and it tries every combination. Taking the single best project first can miss a better pair.
- **Says when a measure can't be trusted.** If a project's cash flow changes sign twice it can have two internal rates of return, so that figure is marked unclear and never counts as the best.
- **Takes figures from a spreadsheet** by pasting rows of year, benefit and running cost.
- **Shares by link.** The figures travel inside the link and are never sent to a server.
- **Shows its working,** year by year, for anyone who wants to check it.

## How the figures are worked out

- **Net present value:** each year's net cash flow divided by (1 + rate)<sup>year</sup>, added up, less the cost to start. Flows count as arriving at the end of each year.
- **Payback:** the point where the running total stays above zero for good. Money is taken to arrive evenly within a year. If a big later cost pushes the total back under, that is counted.
- **Return on investment:** the total gain over the whole life divided by the cost to start. It ignores time, which is why a project can look good here and poor on net present value.
- **Value per year:** the net present value turned into an equal amount for each year, so a four-year project can be set against a six-year one.

The sums are in [src/lib/appraisal.ts](src/lib/appraisal.ts), apart from the page, and are tested against figures worked out by hand.

```bash
npm test        # 24 tests
npm run e2e     # charts, sharing, phone size, light and dark, in Chrome
```

Tax, inflation and loan repayments are not worked out for you. Put them into the yearly figures if they matter.
