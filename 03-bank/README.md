# Bank marketing · Contact channels and subscriptions

[Executed notebook](Analysis.ipynb) · [Excel results](Results.xlsx) · [JSON results](results.json) · [All studies](../README.md)

**Recommendation — Run a randomized pilot before switching channels.** Subscription rates are higher among cellular contacts. The historical campaign did not randomize channel choice, and allowing for shared campaign conditions changes the uncertainty around that difference.

## Historical comparison

| Contact channel | Campaign records | Subscriptions | Subscription rate |
| :--- | ---: | ---: | ---: |
| Telephone | 2,906 | 390 | 13.421% |
| Cellular | 29,285 | 4,369 | 14.919% |

The comparison covers 32,191 of the original 45,211 records. The remaining 13,020 have an unknown channel and a subscription rate of 4.07%. Excluding them changes the population under study. The archive also lacks a stable customer identifier.

## Why the interval changes

The observed difference is **+1.498 percentage points**. Treating records as independent gives a 95% interval of **+0.194 to +2.803**. Grouping records by 478 campaign days allows outcomes on the same day to move together. The interval widens to **−0.431 to +3.428**, which includes zero.

![The interval for the subscription gap crosses zero when uncertainty is clustered by campaign day.](intervals.png)

The chronological holdout also exposes a forecasting problem. Logistic regression predicted an 8.90% subscription rate against 41.84% observed. The 90% prediction sets covered 84.14% of outcomes. A new validation period is needed before using these scores for targeting.

## Proposed pilot

Both historical channels were phone calls. The notebook separately **simulates** a call-versus-automated-message experiment. For a 13% baseline and a one-point target gain, a balanced design needs 36,660 customers at 80% power and two-sided 5% significance.

An illustrative EUR 2.40 cost premium and EUR 93.08 present value per new subscriber imply a break-even gain of **2.58 percentage points**. A one-point gain would lose EUR 1.47 per contact. For a profitability decision, power the pilot against the break-even threshold. Randomize consenting customers within prior-outcome and campaign-week groups, then measure net contribution and opt-outs.

[Data source](https://doi.org/10.24432/C5K306) · [Reproduction instructions](../README.md#reproduce-the-analysis)

