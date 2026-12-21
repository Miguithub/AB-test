# Criteo · Ad eligibility and conversion

[Executed notebook](Analysis.ipynb) · [Excel results](Results.xlsx) · [JSON results](results.json) · [All studies](../README.md)

**Recommendation — Measure incremental profit in a fresh holdout before increasing spend.** In the released sample, ad eligibility was associated with about 1,152 additional conversions per million assigned users. The original campaign return cannot be recovered from the privacy-adjusted release.

## Conversion by assignment

| Group | Users in release | Conversions | Conversion rate |
| :--- | ---: | ---: | ---: |
| Control | 2,096,937 | 4,063 | 0.1938% |
| Eligible for ads | 11,882,655 | 36,711 | 0.3089% |

The difference was **+0.1152 percentage points** with a 95% confidence interval of **+0.1085 to +0.1219** under independent sampling. The overall allocation matches the rounded 85% reference. The archive lacks trial identifiers, so this check cannot verify each campaign’s allocation.

Only 428,212 eligible users received an ad. Their 5.38% conversion rate describes a selected audience. The notebook also divides the assignment difference by the exposure difference. Interpreting that ratio causally requires assumptions about targeting, assignment and the path from eligibility to conversion that the release cannot verify.

## Does covariate adjustment improve precision?

The visit analysis uses the same 2,796,680 test observations before and after adjustment. The training sample selected `f9` by its correlation with visits. CUPED reduced the estimated variance by **22.41%** and shifted the visit difference by roughly 0.26 percentage points. Because the release does not establish when this feature was recorded, the primary analysis uses unadjusted conversion.

![Held-out visit difference falls from 1.059 to 0.798 percentage points after CUPED adjustment.](intervals.png)

## Next experiment

At an illustrative USD 50 contribution per conversion, the released-sample break-even cost is USD 1.60 per additional person reached. Actual spend and margin are unavailable. Randomize users within campaigns, record baseline covariates before assignment and track contribution net of spend over a fixed attribution window.

The full assignment comparison uses all 13,979,592 rows. A separate prediction benchmark uses a seeded sample of 698,567 rows. The seven-leaf gradient booster reduces test log loss from 0.01996 to 0.01222. That score measures forecasting accuracy and cannot identify who benefits from an ad.

[Source and release terms](https://huggingface.co/datasets/criteo/criteo-uplift) · [Reproduction instructions](../README.md#reproduce-the-analysis)

