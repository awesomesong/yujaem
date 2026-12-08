"""유료 월 메시지 분량 후보별 최악 순수익(월 결제 /월, 연 결제 /년). 돈 결과는 unit_economics.py만."""
import subprocess, sys, os
UE = os.path.expanduser("~/.claude/skills/idea-to-revenue/scripts/unit_economics.py")
WORST_MIN, MSG = 0.03942, 0.000775
def net(price, cost):
    fee = (price * 0.05 + 0.50) / price * 100
    out = subprocess.run([sys.executable, UE, "goal", "--price", f"{price}", "--target", "1045",
        "--fee-pct", f"{fee:.2f}", "--cost-per-user", f"{cost:.2f}"], capture_output=True, text=True).stdout
    r = [l for l in out.splitlines() if "순수익:" in l]
    return r[0].split(":")[1].strip()
plans = [("라이트", 9.99, 94.99, 120), ("스탠다드", 19.99, 189.99, 300), ("프로", 29.99, 299.99, 500)]
sets = {"1,000·2,000·3,000": [1000,2000,3000],
        "1,000·2,500·4,000": [1000,2500,4000],
        "1,000·3,000·5,000": [1000,3000,5000],
        "모두 1,000": [1000,1000,1000]}
for name, msgs in sets.items():
    cells = []
    for (n, m, y, mins), k in zip(plans, msgs):
        c = mins * WORST_MIN + k * MSG
        cells.append(f"{n} 월 ${net(m, c)} / 연 ${net(y, c*12)}")
    print(name, "|", " | ".join(cells))
