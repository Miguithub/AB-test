"""Regression checks for the pinned source releases. Run with unittest discover."""
import json
from math import erfc, sqrt, isclose, ceil
from pathlib import Path
from statistics import NormalDist
import unittest

ROOT = Path(__file__).resolve().parents[1]
# Independently recounted from archives. Counts refer to analysis cohorts.
COUNTS = {
    "01-criteo": (2096937, 4063, 11882655, 36711),
    "02-ecommerce": (145274, 17489, 145310, 17264),
    "03-bank": (2906, 390, 29285, 4369),
}
R = {k:json.loads((ROOT/k/"results.json").read_text(encoding="utf8")) for k in COUNTS}


class StudyTests(unittest.TestCase):
    def test_execution(self):
        for name in COUNTS:
            book = json.loads((ROOT/name/"Analysis.ipynb").read_text(encoding="utf8"))
            cells = [c for c in book["cells"] if c["cell_type"] == "code"]
            self.assertEqual([c["execution_count"] for c in cells], list(range(1,len(cells)+1)))
            outs = [o for c in cells for o in c["outputs"]]
            self.assertFalse(any(o["output_type"]=="error" for o in outs))
            self.assertGreaterEqual(sum("image/png" in o.get("data",{}) for o in outs), 2)

    def test_primary_and_allocation(self):
        for key,(n0,y0,n1,y1) in COUNTS.items():
            e, s = R[key]["effect"], R[key]["srm"]
            self.assertEqual([e[k] for k in ("n0","y0","n1","y1")], [n0,y0,n1,y1])
            diff = y1/n1-y0/n0
            se = sqrt(y1*(n1-y1)/n1**3 + y0*(n0-y0)/n0**3)
            self.assertAlmostEqual(diff,e["diff"])
            self.assertAlmostEqual(diff-1.959963984540054*se,e["lo"])
            self.assertAlmostEqual(diff+1.959963984540054*se,e["hi"])
            self.assertTrue(isclose(erfc(abs(diff/se)/sqrt(2)),e["p"],rel_tol=1e-9))
            q = .85 if key=="01-criteo" else .5
            chi = sum((a-b)**2/b for a,b in [(n0,(n0+n1)*(1-q)),(n1,(n0+n1)*q)])
            self.assertAlmostEqual(erfc(sqrt(chi/2)),s["p"])
            for field in ("n0","y0","n1","y1"):
                self.assertEqual(sum(r[field] for r in R[key]["partitions"].values()),e[field])

    def test_planning(self):
        for r in R.values():
            x = r["plan"]
            def required(delta):
                q, p = x["share"], x["p0"]
                rates = [p,p+delta]
                w = [1-q,q]
                mean = sum(a*b for a,b in zip(w,rates))
                a = sum(mean*(1-mean)/b for b in w)
                b = sum(t*(1-t)/z for t,z in zip(rates,w))
                nd = NormalDist()
                return ((sqrt(a)*nd.inv_cdf(.975)+sqrt(b)*nd.inv_cdf(.80))/delta)**2
            self.assertEqual(ceil(required(x["delta"])),x["total_n"])
            self.assertTrue(isclose(required(x["mde"]), x["n_available"], rel_tol=1e-6))

    def test_adjustment_and_selection(self):
        for r in R.values():
            c, m = r["cuped"], r["model"]
            self.assertAlmostEqual(c["reduction"],1-(c["adjusted_se"]/c["raw_se"])**2)
            test = r["partitions"]["Test"]
            self.assertEqual(c["n"], test["n0"] + test["n1"])
            if c["outcome"] == "visit":
                # Criteo adjusts the secondary endpoint. Partitions report conversion.
                self.assertEqual(r["visit"]["y1"], 576824)
                self.assertEqual(r["visit"]["y0"], 80105)
                self.assertAlmostEqual(c["raw"], .010586750999988626)
            else:
                self.assertAlmostEqual(c["raw"],test["diff"])
            self.assertEqual(m["selected"],next(row["model"] for row in r["benchmark"]
                                               if row["gap_to_best"]<=row["paired_se"]))
            self.assertEqual(m["test_n"], sum(b["n"] for b in m["calibration_bins"]))
            self.assertAlmostEqual(m["prevalence"]-m["mean_prediction"],m["residual_mean"])
            sets=m["conformal"]
            self.assertAlmostEqual(sets["mean_set_size"],1+sets["both_rate"]-sets["empty_rate"])

    def test_special_cases(self):
        c, e, b = R.values()
        self.assertEqual(c["exposed_n"],428212)
        self.assertAlmostEqual(c["first_stage"]*c["wald_sensitivity"],c["effect"]["diff"])
        self.assertEqual(e["raw_n"]-e["audit"]["mismatches"]-e["audit"]["matched_repeats"],290584)
        self.assertAlmostEqual(e["plan"]["weeks"],1.46000809289)
        self.assertEqual(b["raw_n"]-b["audit"]["unknown_n"],32191)
        self.assertAlmostEqual(b["cluster"]["se"],.00981762261445543)
        self.assertLess(b["cluster"]["lo"],0)
        self.assertGreater(b["cluster"]["hi"],0)
        self.assertAlmostEqual(b["pv"]*b["hurdle"],2.4)

if __name__ == "__main__":
    unittest.main()

