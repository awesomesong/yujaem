"""요금제별(월·연) 사용자 1명 순수익. 돈 결과는 unit_economics.py goal 출력만 쓴다.
원가: 평소 1분 $0.011(report.md 가정), 최악 1분 $0.03942·메시지 1개 $0.000775(text_cap.py, 공식 단가·코드 상한)."""
import subprocess, sys, os
UE = os.path.expanduser("~/.claude/skills/idea-to-revenue/scripts/unit_economics.py")
TYP_MIN, WORST_MIN, MSG = 0.011, 0.03942, 0.000775
plans = [("라이트", 9.99, 94.99, 120, 1000), ("스탠다드", 19.99, 189.99, 300, 2000), ("프로", 29.99, 299.99, 500, 3000)]
def ue(price, cost, target):
    fee = (price * 0.05 + 0.50) / price * 100
    out = subprocess.run([sys.executable, UE, "goal", "--price", f"{price}", "--target", f"{target}",
        "--fee-pct", f"{fee:.2f}", "--cost-per-user", f"{cost:.2f}"], capture_output=True, text=True).stdout
    def g(k):
        r = [l for l in out.splitlines() if k in l]
        return r[0].split(":")[1].strip() if r else "-"
    return g("순수익:"), g("필요한"), f"{fee:.1f}%"
for n, m, y, mins, msgs in plans:
    typ = mins * TYP_MIN + msgs * MSG   # 평소: 음성 분량을 평소 속도로 다 씀 + 메시지 다 씀
    worst = mins * WORST_MIN + msgs * MSG
    for label, cost in [("평소(분량 다 씀)", typ), ("최악(상한 끝까지)", worst)]:
        mn, mneed, mfee = ue(m, cost, 1045)
        yn, yneed, yfee = ue(y, cost * 12, 1045 * 12)
        print(f"{n} | {label} | 월 원가 ${cost:.2f} | 월결제 ${m}: 수수료 {mfee}, 순수익 ${mn}/월, 목표 고객 {mneed} | 연결제 ${y}: 수수료 {yfee}, 순수익 ${yn}/년, 목표 고객 {yneed}")
