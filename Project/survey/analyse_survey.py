"""Compare the short and explained labels using our own survey.

Usage:  python analyse_survey.py answers.csv
Rules below were fixed before any data was collected. Do not change them after looking at the results.
"""
import sys
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf
from scipy import stats
from statsmodels.stats.multitest import multipletests

d = pd.read_csv(sys.argv[1])
total = len(d)
d = d.drop_duplicates("id")
d = d[(d.attention == 6) & (d.totalSeconds >= 60)].copy()
d["connection"] = d[[f"psi{i}" for i in range(1, 6)]].mean(axis=1)
d["trust"] = d[[f"bt{i}" for i in range(1, 5)]].mean(axis=1)
d["intention"] = d[[f"pi{i}" for i in range(1, 5)]].mean(axis=1)
d["explained"] = (d.arm == "explained").astype(int)
e, s = d[d.explained == 1], d[d.explained == 0]
print(f"{total} answers, {len(d)} kept ({len(s)} short label, {len(e)} explained label)")
if min(len(e), len(s)) < 20:
    sys.exit("Too few answers to analyse.")
if len(d) < 200:
    print("Fewer than 200 answers: call this a pilot.")
print(f"Uneven group sizes? p = {stats.binomtest(len(e), len(d)).pvalue:.3f}")

rows = []
for k, n in (("clear2", "Noticed who checks MIRA"), ("trust", "Brand trust (main test)"), ("intention", "Purchase intention")):
    t = stats.ttest_ind(e[k], s[k], equal_var=False)
    ci = t.confidence_interval()
    sd = np.sqrt((e[k].var() + s[k].var()) / 2)
    rows.append([n, s[k].mean(), e[k].mean(), e[k].mean() - s[k].mean(), ci.low, ci.high, (e[k].mean() - s[k].mean()) / sd, t.pvalue])
r = pd.DataFrame(rows, columns=["Outcome", "Short", "Explained", "Difference", "Low", "High", "Cohen d", "p"])
r.loc[1:, "Holm p"] = multipletests(r.p[1:], method="holm")[1]
print(r.round(3).to_string(index=False))

m = smf.ols("trust ~ explained * connection", d).fit(cov_type="HC3")
k = "explained:connection"
lo, hi = m.conf_int().loc[k]
print(f"\nDoes the wording effect depend on connection? {m.params[k]:.3f} ({lo:.3f} to {hi:.3f}), p = {m.pvalues[k]:.3f}")
print("If a 95% range includes zero, say 'we cannot tell', not 'there is no difference'.")
