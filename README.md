# A/B testing for product and marketing decisions

Should an advertiser buy more reach, a retailer replace its landing page, or a bank change how it contacts customers? These three Python studies trace each decision from the assignment records to the size of the benefit a business would need to justify a change.

**Start with [the landing page experiment](02-ecommerce/).** It shows how to reconstruct a test with conflicting records and check whether the recommendation survives different cleaning rules.

## Results at a glance

| Study | Analysis sample | Difference in rates | 95% confidence interval | Recommendation |
| :--- | ---: | ---: | ---: | :--- |
| [Criteo ad eligibility](01-criteo/) | 13,979,592 rows | +0.115 pp | +0.108 to +0.122 pp | Measure profit in a fresh holdout |
| [E-commerce landing page](02-ecommerce/) | 290,584 users | −0.158 pp | −0.394 to +0.078 pp | Keep the old page |
| [Bank contact channels](03-bank/) | 32,191 records | +1.498 pp | −0.431 to +3.428 pp | Run a randomized pilot |

Differences are in **percentage points (pp)**. The first two rows compare conversion rates using independent observations. The bank row compares subscription rates using uncertainty clustered by campaign day. Channel choice was observational.

## What each study shows

### 01 · Criteo — Who actually saw an ad?

Only **3.60%** of users assigned to ad eligibility saw an ad. Comparing all eligible users with the holdout preserves the assignment comparison. Looking only at people reached would also capture differences in who was likely to see an ad. Criteo pooled studies and changed the sampling rates for privacy, so the released data cannot establish the original campaigns’ return on investment.

[Executed notebook](01-criteo/Analysis.ipynb) · [Excel results](01-criteo/Results.xlsx) · [JSON results](01-criteo/results.json) · [Adjustment analysis](01-criteo/)

### 02 · E-commerce — Would a new page pay for itself?

The log contains **3,893 events** where the assigned group and delivered page disagree. Three ways of handling these records give similar estimates. All three confidence intervals include zero, and all exclude the planned gain of 0.50 percentage points. The evidence favors keeping the current page and fixing the assignment logs.

[Executed notebook](02-ecommerce/Analysis.ipynb) · [Excel results](02-ecommerce/Results.xlsx) · [JSON results](02-ecommerce/results.json) · [Cleaning comparison](02-ecommerce/)

### 03 · Bank marketing — How much does the campaign day matter?

The estimated subscription gap is **+1.498 percentage points** under either calculation below. Allowing customers contacted on the same day to share campaign conditions widens the interval enough to include zero. The data also lack random assignment, so a channel switch needs a prospective test.

![A 1.498-point subscription gap has a 95% interval of 0.194 to 2.803 points under independence and −0.431 to 3.428 points with day clustering.](03-bank/intervals.png)

[Executed notebook](03-bank/Analysis.ipynb) · [Excel results](03-bank/Results.xlsx) · [JSON results](03-bank/results.json) · [Pilot design](03-bank/)

## Analytical approach

- **Audit the cohort.** Verify archive checksums and schemas, reconcile exclusions, inspect exposure and check sample ratios against explicit reference shares.
- **Estimate the difference.** Report absolute changes and two-sided 95% intervals. Evaluate sensitivity to duplicate handling, calendar-day dependence and covariate adjustment (CUPED).
- **Plan the next test.** Calculate sample size at 80% power and 5% significance. Compare plausible gains with break-even costs. Every cost and margin is an illustrative assumption.
- **Check prediction separately.** Compare a constant rate, logistic regression and histogram gradient boosting on fixed partitions. Evaluate the selected model on held-out data using log loss, calibration, prediction-set coverage and the worst 1% of losses.

<details>
<summary><strong>Sample sizes and planning assumptions</strong></summary>

| Outcome | Baseline | Target gain | Variant share | Required total | Detectable gain at available sample size |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Ad conversion | 0.20% | 0.020 pp | 85% | 3,267,168 | 0.0095 pp |
| Web conversion | 12% | 0.50 pp | 50% | 134,991 | 0.340 pp |
| Subscription | 13% | 1.00 pp | 50% | 36,660 | 1.068 pp |

These are prospective designs. The normal approximation uses a pooled null variance and separate alternative variances. The totals assume independent observations and complete follow-up. The 85% Criteo share comes from rounded release statistics. The web split is assumed, and the bank split applies to a proposed trial.

</details>

## Reproduce the analysis

The notebooks contain the executed code, figures and results. Each project folder also includes a short report, a chart, an Excel workbook and the underlying JSON. In Excel, edit `Decision!G17` to explore a different minimum acceptable gain in percentage points.

Use Python 3.12 in a fresh virtual environment. From the repository root, run the following commands.

```bash
python -m pip install -r requirements.txt
python run.py
python tools/figures.py
```

- **One study** — Run `python run.py 02-ecommerce` or substitute another folder name. The runner executes the notebook and checks the results across all three folders.
- **Tests only** — Run `python -m unittest discover -s tests -v`. The [regression suite](tests/test_studies.py) checks sample counts, intervals, power, CUPED, model selection and notebook execution against the pinned releases.
- **Data cache** — The first run downloads the archives and creates local Parquet files. The Criteo archive is about 311 MB. Set `AB_DATA` to an absolute directory to share a cache. Raw data stay outside version control.
- **Excel export** — The committed workbooks open independently. Rebuilding them with `node tools/books.mjs .` requires Node.js, Python and the `@oai/artifact-tool` package. The Python analysis and chart scripts run without that package.

## Data sources and attribution

| Dataset | Source and terms | Local archive |
| :--- | :--- | :--- |
| Criteo Uplift v2.1 | [Diemert, Betlei, Renaudin & Amini, AdKDD 2018](https://huggingface.co/datasets/criteo/criteo-uplift) · [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | `criteo-uplift-v2.1.csv.gz` |
| A/B testing | [Zhang Luyuan, Kaggle](https://www.kaggle.com/datasets/zhangluyuan/ab-testing) · See the dataset terms | `ecommerce.zip` |
| Bank Marketing | [Moro, Cortez & Rita, UCI](https://doi.org/10.24432/C5K306) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | `bank.zip` |

The notebooks document the transformations, the original archive SHA-256 digests and the bank simulation. If an endpoint requires a login, place the matching archive in the cache under the filename above. The checksum check prevents silently substituting a different release.

