"""Render the three portfolio interval charts from the executed notebook exports."""
from pathlib import Path
import json

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import FuncFormatter

ROOT = Path(__file__).resolve().parents[1]
INK, MUTED, TEAL, RULE = "#142F46", "#50677A", "#00766B", "#CBD8DF"


def interval(row):
    return tuple(100 * row[key] for key in ("diff", "lo", "hi"))


def points(x):
    return f"{x:+.3f}".replace("-", "−")


def render(folder, title, subtitle, rows, bounds, ticks):
    """Widths show 95% intervals. Keep a common scale within each comparison."""
    height = 1.79 + .61 * len(rows)
    fig = plt.figure(figsize=(11.5, height), facecolor="#F7FAFC")
    fig.text(.034, 1-.36/height, title, color=INK, fontsize=17, weight="bold")
    fig.text(.034, 1-.65/height, subtitle, color=MUTED, fontsize=11)
    top = 1-1.05/height
    bottom = .74/height
    ax = fig.add_axes([.29, bottom, .415, top-bottom], facecolor="none")
    ax.set_xlim(*bounds)
    ax.set_ylim(-.5, len(rows)-.5)
    ax.set_yticks([])
    ax.set_xticks(ticks)
    ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: f"{x:g}".replace("-", "−")))
    ax.tick_params(axis="x", length=0, pad=8, labelcolor=MUTED, labelsize=10)
    for spine in ax.spines.values():
        spine.set_visible(False)
    for x in ticks:
        ax.axvline(x, color=MUTED if x == 0 else RULE, lw=1.35 if x == 0 else .7,
                   zorder=0, linestyle="--" if x == 0 else "-")
    for x, label in ((.034,"ESTIMATOR"),(.29,"DIFFERENCE IN PERCENTAGE POINTS"),(.737,"ESTIMATE   [95% INTERVAL]")):
        fig.text(x, top+.035/height, label, color=MUTED, fontsize=9, weight="bold")
    for i,(label,(value,low,high),highlight) in enumerate(rows):
        assert low < value < high
        color = TEAL if highlight else INK
        y = len(rows)-1-i
        p = bottom + (y+.5)*(top-bottom)/len(rows)
        ax.plot([low,high],[y,y],lw=3.3,color=color,solid_capstyle="round")
        ax.plot(value,y,"o",ms=11,mec="#F7FAFC",mew=1.6,color=color)
        fig.text(.034,p,label,va="center",color=color,fontsize=11.5,weight="bold" if highlight else "normal")
        fig.text(.737,p,f"{points(value)}  [{points(low)}, {points(high)}]",va="center",
                 color=color,fontsize=10.7,family="DejaVu Sans Mono",weight="bold" if highlight else "normal")
    fig.text(.034,.17/height,"Dots show estimates. Lines show 95% confidence intervals.",
             color=MUTED,fontsize=9.8)
    fig.savefig(folder/"intervals.png",dpi=160)
    plt.close(fig)


def main():
    def read(name):
        return json.loads((ROOT/name/"results.json").read_text(encoding="utf8"))

    c = read("01-criteo")["cuped"]
    rows = [(label, tuple(100*c[k+tail] for tail in ("","_lo","_hi")), k=="adjusted")
            for label,k in [("Unadjusted","raw"),("CUPED with f9","adjusted")]]
    render(ROOT/"01-criteo","Criteo  /  Visit rates after adjustment",
           f"Ad eligibility minus control   ·   {c['n']:,} held-out rows   ·   Secondary outcome",
           rows, (.63,1.205), [.7,.8,.9,1,1.1,1.2])
    e = read("02-ecommerce")["sensitivity"]
    rows = [(label,interval(e[k]),k=="clean") for label,k in
            [("Earliest matching page","clean"),("First logged event","first"),("Single-record users","single")]]
    render(ROOT/"02-ecommerce","E-commerce  /  Three ways to handle conflicting records",
           "New page minus old page   ·   Purchase conversion   ·   The dashed line marks zero",
           rows,(-.45,.15),[-.4,-.3,-.2,-.1,0,.1])
    b = read("03-bank")
    a = b["effect"]
    rows = [("Independent records",interval(a),False),
            ("Clustered by day",interval({**a,**b["cluster"]}),True)]
    render(ROOT/"03-bank","Bank marketing  /  The uncertainty depends on the unit of analysis",
           f"Cellular minus telephone   ·   {a['n1']+a['n0']:,} records across {b['cluster']['blocks']} campaign days   ·   The dashed line marks zero",
           rows,(-.85,3.85),[-.5,0,1,2,3,3.5])


if __name__ == "__main__":
    main()

