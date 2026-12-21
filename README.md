# AB test

Three end-to-end studies of assignment, conversion and the cost of acting on an estimate. Each folder includes a self-contained executed Python notebook, an Excel decision report and a machine-readable results file.

## Decisions

| Study | Analysis population | Difference in percentage points | 95% interval | Action |
| --- | ---: | ---: | ---: | --- |
| [Ad eligibility](01-criteo/Analysis.ipynb) · [Excel](01-criteo/Results.xlsx) | 13,979,592 | +0.115 | +0.108 to +0.122 | Verify costs in a fresh campaign holdout. |
| [Landing page](02-ecommerce/Analysis.ipynb) · [Excel](02-ecommerce/Results.xlsx) | 290,584 | −0.158 | −0.394 to +0.078 | Keep the old page and fix assignment logging. |
| [Contact channel](03-bank/Analysis.ipynb) · [Excel](03-bank/Results.xlsx) | 32,191 | +1.498 | −0.431 to +3.428 | Run a randomized pilot before changing channels. |

Intervals for ads and landing pages use independent rows. The bank interval allows dependence within campaign days. The Excel reports also show the independent-row comparison. A percentage point is an absolute change in a rate. All cost and value inputs are illustrative scenarios.

### Criteo

The contrast compares eligibility for ads with control, regardless of exposure. In the released sample 3.60% of the eligible group saw an ad. Comparing reached users with control would mix the impact of advertising with audience selection. The assignment-to-exposure ratio analysis is conditional on unverified instrumental-variable assumptions. Nonuniform subsampling prevents recovery of original campaign ROI. At a hypothetical USD 50 contribution per conversion, the sample implies a break-even cost of USD 1.60 per additionally reached person.

CUPED using f9 reduces held-out visit estimator variance by 22.41%. The feature's timing is unverified and adjustment moves the point estimate, so visits remain secondary. Full-file inference covers all rows. Conversion prediction uses a seeded 5% sample of 698,567 rows. A seven-leaf histogram gradient booster leads on validation. Its holdout log loss is 0.01222 against 0.01996 for a constant. File-order instability and missing campaign identifiers limit generalization.

### E-commerce

The archive contains 294,478 events. Removing 3,893 group–page mismatches and one further repeated matching record retains 290,584 users. First-event and single-record sensitivity analyses point in the same direction. The time-only model selects the constant benchmark. Calendar CUPED provides negligible savings. A projected migration should cover fixed engineering cost using contribution per additional purchase. The lower interval endpoint is negative before any such cost.

### Bank marketing

The 45,211 records include 13,020 with an unknown channel. Both named channels represent phone calls. The independent-row association has a 95% interval from +0.194 to +2.803 points, which crosses zero after clustering by campaign day. Prior success helps prediction, yet the logistic model predicts 8.90% versus 41.84% observed in the final period. Deployment is vetoed. Recruit across prior-outcome strata for a new test.

The call-versus-automated-message experiment in the notebook is a labeled simulation. At a hypothetical EUR 2.40 cost premium and EUR 93.08 present value per additional subscriber, calls require a gain above 2.58 percentage points to break even. The historical file has no automated-message arm.

## Planning assumptions

The normal approximation uses a two-sided 5% significance level, 80% power, a pooled null variance and separate alternative variances. Targets are planning choices for new studies. They exclude attrition, multiplicity and clustering inflation.

| Outcome | Baseline | Target gain, points | Planned variant share | Minimum total | MDE at available N, points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ad conversion | 0.20% | 0.020 | 85% | 3,267,168 | 0.00952 |
| Web conversion | 12% | 0.50 | 50% | 134,991 | 0.340 |
| Subscription | 13% | 1.00 | 50% | 36,660 | 1.068 |

At 92,459 eligible web users per week, the target takes 1.46 weeks. Use two complete weeks and allow time for outcomes to mature. The 85% Criteo ratio is a rounded release statistic. The 50% web split is an assumption. The bank ratio measures channel mix only.

## Run and verify

Use Python 3.12 with a fresh environment. The committed notebooks include all outputs and charts. For a new run, execute these commands from the repository root with that environment active.

```bash
python -m pip install -r requirements.txt
python run.py
python -m unittest discover -s tests -v
```

To run one study use `python run.py 02-ecommerce`. The regression checks also read the other two committed results. To work interactively, run each notebook from its own directory in a Python 3 kernel. Code in the collapsed helper cells is part of the analysis. No raw data goes to GitHub.

- First execution downloads the source archives and checks SHA-256 before analysis. The cache defaults to each study's data directory. An absolute `AB_DATA` path can be used for a shared cache. The Criteo download is about 311 MB. The streaming reader builds a compressed Parquet cache, checks counts and verifies the Parquet digest on reuse.
- If an endpoint changes or returns a login page, obtain the pinned archive from the linked source, put it at the cache filename below and rerun. Avoid silently substituting another release. SHA-256 values for the two smaller archives fingerprint the downloaded versions.
- Models use structural or chronological training, validation and test partitions. Training supplies the CUPED coefficient. A separate part of validation calibrates class-conditional conformal sets. Test results, permutation diagnostics and tail losses are descriptive. No deployment decision follows from predictive discrimination alone.
- Excel reports are snapshots generated from results.json. Change the minimum acceptable gain in **Decision!G17** in percentage points to explore thresholds. To regenerate them after a Python run, use `node tools/books.mjs .` with Node.js, `@oai/artifact-tool` available on the Node module path and Python on PATH. The optional `PYTHON` environment variable selects the Python executable. The analytical pipeline works independently of this Excel export dependency.
- Tests reconcile source counts, group rates, confidence bounds, assignment ratios, power inversion, outcome-specific CUPED checks, prediction-set identities and completed notebook outputs. The fixed reference checks apply to the listed releases. Small numerical differences are possible across math libraries.

## Data and attribution

| Source | Cache file | SHA-256 |
| --- | --- | --- |
| [Criteo Uplift v2.1](https://huggingface.co/datasets/criteo/criteo-uplift) | criteo-uplift-v2.1.csv.gz | `2716e1bf0fd157a93b5bf86924d9088419dfbac2022c6cd90030220634f616dc` |
| [Zhang Luyuan, A/B testing](https://www.kaggle.com/datasets/zhangluyuan/ab-testing) | ecommerce.zip | `d84e50d67ef664856a89d3287190730c5f828faa3de5bccaba7b2c94469697d3` |
| [UCI Bank Marketing](https://doi.org/10.24432/C5K306) | bank.zip | `e0bf5f5de5b846e2f18e9d90606637267d46dfa260e0f17bb12e605db5efbeb4` |

Criteo data are credited to Eustache Diemert, Artem Betlei, Christophe Renaudin and Massih-Reza Amini, *A Large Scale Benchmark for Uplift Modeling*, AdKDD 2018. The release carries [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Bank Marketing is credited to Sérgio Moro, Paulo Cortez and Paulo Rita through UCI under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Consult the respective source terms before reuse. Cleaning, splits, calculations and simulated outcomes are documented in each notebook.

