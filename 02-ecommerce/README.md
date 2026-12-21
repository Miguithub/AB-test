# E-commerce · Landing page conversion

[Executed notebook](Analysis.ipynb) · [Excel results](Results.xlsx) · [JSON results](results.json) · [All studies](../README.md)

**Recommendation — Keep the old page and repair assignment logging.** The estimated difference is small and negative across three cohort definitions. The data remain compatible with a small gain, but a gain of 0.50 percentage points lies above every interval.

## Purchase conversion

| Page | Unique users | Purchases | Conversion rate |
| :--- | ---: | ---: | ---: |
| Old | 145,274 | 17,489 | 12.039% |
| New | 145,310 | 17,264 | 11.881% |

The new page minus the old page gives **−0.158 percentage points** with a 95% confidence interval of **−0.394 to +0.078** and a two-sided p-value of 0.190.

## How much does cleaning matter?

Of 294,478 logged events, 3,893 pair an assignment with the wrong page. Removing those events and one additional matching repeat leaves 290,584 distinct users. The primary rule keeps each user’s earliest matching record. The two alternatives keep the first event regardless of page or exclude repeat users altogether.

![All three cohort definitions give negative estimates with 95% intervals spanning zero.](intervals.png)

The final group counts are consistent with an assumed 50/50 split. However, 1,895 users have conflicting assignments. A balanced split alone cannot reconstruct their original allocation. Adjusting for hour of day saved less than 0.001% of held-out estimator variance.

## What would justify a migration?

For one million future users and an illustrative USD 30 contribution per purchase, the upper confidence limit corresponds to USD 23,441 in additional contribution. Accounting for dependence within each calendar day raises that figure to USD 26,415. Both lower limits imply a loss before engineering costs.

A new study targeting a 0.50-point gain from a 12% baseline needs **134,991 users** at 80% power and two-sided 5% significance. At 92,459 eligible users per week, enrollment takes about 1.46 weeks. Plan for two complete weeks and allow outcomes to mature. Persist assignment at enrollment and record actual page delivery separately.

[Data source](https://www.kaggle.com/datasets/zhangluyuan/ab-testing) · [Reproduction instructions](../README.md#reproduce-the-analysis)

