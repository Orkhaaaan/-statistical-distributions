"""Generate scipy.stats reference values for the TypeScript math core.

Usage:  python scripts/reference.py
Writes: src/math/__tests__/reference.json

Non-finite values are encoded as strings: "inf", "-inf", "nan".
"""
import json
import math
import os

import numpy as np
from scipy import stats

OUT = os.path.join(os.path.dirname(__file__), "..", "src", "math", "__tests__", "reference.json")

P_GRID = [1e-6, 1e-4, 0.001, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95, 0.975, 0.99, 0.999, 0.9999]


def enc(v):
    v = float(v)
    if math.isnan(v):
        return "nan"
    if math.isinf(v):
        return "inf" if v > 0 else "-inf"
    return v


def block(dist, params, xs, ps=P_GRID):
    m, v, s, k = dist.stats(moments="mvsk")
    return {
        "params": params,
        "x": xs,
        "pdf": [enc(dist.pdf(x)) for x in xs],
        "cdf": [enc(dist.cdf(x)) for x in xs],
        "sf": [enc(dist.sf(x)) for x in xs],
        "p": ps,
        "ppf": [enc(dist.ppf(p)) for p in ps],
        "mean": enc(m),
        "var": enc(v),
        "skew": enc(s),
        "kurt": enc(k),
        "median": enc(dist.median()),
    }


def main():
    ref = {"normal": [], "chisq": [], "t": [], "f": [], "special": {}, "tests": {}}

    for mu, sigma in [(0, 1), (1.5, 2.3), (-3, 0.4)]:
        xs = [mu + sigma * z for z in [-6, -4, -2.5, -1, -0.3, 0, 0.7, 1.96, 3, 5]]
        ref["normal"].append(block(stats.norm(mu, sigma), [mu, sigma], xs))

    for k in [1, 2, 3, 4, 5, 7.5, 10, 30, 100, 500]:
        xs = [1e-3, 0.01, 0.1, 0.5, 1, 2, 3.84, 5, 10, 20, 50, 150, 600]
        ref["chisq"].append(block(stats.chi2(k), [k], xs))

    for k in [1, 2, 3, 4, 5, 6, 9, 10, 30, 100, 1000]:
        xs = [-200, -50, -10, -3, -2, -1, -0.5, 0, 0.25, 0.5, 1, 1.5, 2, 3, 10, 50, 200]
        ref["t"].append(block(stats.t(k), [k], xs))

    for d1, d2 in [(1, 1), (1, 2), (2, 1), (2, 2), (1, 10), (3, 5), (5, 2), (5, 10), (10, 20),
                   (20, 3), (4, 9), (7, 12), (50, 50), (3, 100), (100, 7)]:
        xs = [1e-3, 0.01, 0.1, 0.3, 0.5, 0.8, 1, 1.5, 2, 3, 4.5, 5, 10, 50, 500]
        ref["f"].append(block(stats.f(d1, d2), [d1, d2], xs))

    from scipy import special as sp
    ref["special"]["logGamma"] = [[x, float(sp.gammaln(x))] for x in
                                  [1e-5, 0.1, 0.5, 1, 1.5, 2, 2.5, 3, 7.3, 10, 33.3, 100, 1000, 1e5]]
    ref["special"]["gammaP"] = [[a, x, float(sp.gammainc(a, x))] for a in [0.5, 1, 2.5, 10, 50, 250]
                                for x in [0.01, 0.5, 1, 3, 10, 49, 60, 300]]
    ref["special"]["betaInc"] = [[a, b, x, float(sp.betainc(a, b, x))] for a, b in
                                 [(0.5, 0.5), (0.5, 5), (1, 1), (2, 3), (5, 0.5), (10, 20), (50, 60), (200, 3)]
                                 for x in [0.001, 0.1, 0.3, 0.5, 0.7, 0.95, 0.999]]

    # ---- hypothesis tests (data + expected) ------------------------------------
    rng = np.random.default_rng(2024)
    a = np.round(rng.normal(5.2, 1.3, 18), 3)
    b = np.round(rng.normal(4.4, 2.1, 23), 3)
    pre = np.round(rng.normal(70, 8, 12), 2)
    post = np.round(pre + rng.normal(1.8, 2.5, 12), 2)
    g3 = np.round(rng.normal(6.1, 1.0, 15), 3)
    T = ref["tests"]

    r = stats.ttest_1samp(a, 5.0)
    T["one_sample"] = {"x": a.tolist(), "mu0": 5.0, "t": float(r.statistic), "p": float(r.pvalue), "df": len(a) - 1}

    r = stats.ttest_ind(a, b, equal_var=False)
    T["welch"] = {"x": a.tolist(), "y": b.tolist(), "t": float(r.statistic), "p": float(r.pvalue),
                  "df": float(r.df)}

    r = stats.ttest_rel(post, pre)
    T["paired"] = {"x": post.tolist(), "y": pre.tolist(), "t": float(r.statistic), "p": float(r.pvalue),
                   "df": len(pre) - 1}

    obs = [18, 22, 15, 25, 31, 9]
    r = stats.chisquare(obs)
    T["gof"] = {"observed": obs, "stat": float(r.statistic), "p": float(r.pvalue), "df": 5}

    table = [[30, 14, 6], [18, 22, 10], [7, 12, 21]]
    r = stats.chi2_contingency(table, correction=False)
    T["independence"] = {"table": table, "stat": float(r.statistic), "p": float(r.pvalue), "df": int(r.dof)}

    r = stats.f_oneway(a, b, g3)
    T["anova"] = {"groups": [a.tolist(), b.tolist(), g3.tolist()], "F": float(r.statistic), "p": float(r.pvalue)}

    va, vb = np.var(a, ddof=1), np.var(b, ddof=1)
    F = va / vb
    d1, d2 = len(a) - 1, len(b) - 1
    p_two = 2 * min(stats.f.cdf(F, d1, d2), stats.f.sf(F, d1, d2))
    T["f_var"] = {"x": a.tolist(), "y": b.tolist(), "F": float(F), "p": float(p_two), "d1": d1, "d2": d2}

    n = len(a)
    s2 = np.var(a, ddof=1)
    T["var_ci"] = {"x": a.tolist(), "alpha": 0.05,
                   "lo": float((n - 1) * s2 / stats.chi2.ppf(0.975, n - 1)),
                   "hi": float((n - 1) * s2 / stats.chi2.ppf(0.025, n - 1))}

    # OLS overall F-test
    X = np.column_stack([rng.normal(size=40), rng.normal(size=40), rng.normal(size=40)])
    y = 1.0 + 0.8 * X[:, 0] - 0.3 * X[:, 1] + rng.normal(scale=1.2, size=40)
    X = np.round(X, 4)
    y = np.round(y, 4)
    Xd = np.column_stack([np.ones(40), X])
    beta, *_ = np.linalg.lstsq(Xd, y, rcond=None)
    resid = y - Xd @ beta
    sse = float(resid @ resid)
    sst = float(((y - y.mean()) ** 2).sum())
    r2 = 1 - sse / sst
    p_ = 3
    Fstat = (r2 / p_) / ((1 - r2) / (40 - p_ - 1))
    sigma2 = sse / (40 - p_ - 1)
    cov = sigma2 * np.linalg.inv(Xd.T @ Xd)
    se = np.sqrt(np.diag(cov))
    tvals = beta / se
    T["ols"] = {"X": X.tolist(), "y": y.tolist(), "beta": beta.tolist(), "r2": r2, "F": Fstat,
                "pF": float(stats.f.sf(Fstat, p_, 40 - p_ - 1)), "t": tvals.tolist(),
                "pt": [float(2 * stats.t.sf(abs(t), 40 - p_ - 1)) for t in tvals]}

    # chi2 feature scores (sklearn.feature_selection.chi2 definition) on count features
    Xc = rng.integers(0, 6, size=(60, 4)).astype(float)
    yc = rng.integers(0, 3, size=60)
    Xc[yc == 2, 1] += 3
    classes = np.unique(yc)
    Y = np.array([(yc == c).astype(float) for c in classes]).T
    observed = Y.T @ Xc
    expected = np.outer(Y.mean(axis=0), Xc.sum(axis=0))
    chi = ((observed - expected) ** 2 / expected).sum(axis=0)
    pchi = stats.chi2.sf(chi, len(classes) - 1)
    fvals = [stats.f_oneway(*[Xc[yc == c, j] for c in classes]) for j in range(4)]
    T["feature_scores"] = {"X": Xc.tolist(), "y": yc.tolist(), "chi2": chi.tolist(), "p": pchi.tolist(),
                           "f": [float(f.statistic) for f in fvals], "pf": [float(f.pvalue) for f in fvals]}

    with open(OUT, "w") as fh:
        json.dump(ref, fh, indent=1)
    print("wrote", os.path.abspath(OUT))


if __name__ == "__main__":
    main()
