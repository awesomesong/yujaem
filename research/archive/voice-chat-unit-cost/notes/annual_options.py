"""연 결제 최악 손해를 없애는 방법별 순수익. 돈 결과는 unit_economics.py만."""
import subprocess, sys, os
UE = os.path.expanduser("~/.claude/skills/idea-to-revenue/scripts/unit_economics.py")
WORST_MIN, MSG = 0.03942, 0.000775
def net(price, cost):
    fee = (price * 0.05 + 0.50) / price * 100
    out = subprocess.run([sys.executable, UE, "goal", "--price", f"{price}", "--target", "12540",
        "--fee-pct", f"{fee:.2f}", "--cost-per-user", f"{cost:.2f}"], capture_output=True, text=True).stdout
    return [l for l in out.splitlines() if "순수익:" in l][0].split(":")[1].strip()
def row(name, annual, mins, msgs):
    voice, text = mins * WORST_MIN * 12, msgs * MSG * 12
    print(f"{name} | 연 ${annual} | 음성 최악 ${voice:.2f} + 문자 최악 ${text:.2f} | 순수익 ${net(annual, voice + text)}/년")
print("원인: 프로 연 결제 최악 원가 분해")
row("프로 지금", 284.99, 500, 3750)
row("프로 문자 0개", 284.99, 500, 0)
print("\n방법 1: 프로 메시지 분량 줄이기 (연 $284.99, Save 20% 유지)")
for m in [3000, 2250]: row(f"프로 {m}개", 284.99, 500, m)
print("\n방법 2: 프로 연 가격 올리기 (메시지 3,750개 유지)")
for p in [299.99, 309.99]: row(f"프로 연 ${p} (월 대비 {100-p/(29.99*12)*100:.0f}% 할인)", p, 500, 3750)
print("\n참고: 다른 단계 연 결제 최악")
row("라이트", 94.99, 120, 900); row("스탠다드", 189.99, 300, 2250)

print("\n방법 3: 모든 단계 연 가격을 같은 비율로 (월 x 12의 약 83%)")
for n, a, mins, msgs, mo in [("라이트", 99.99, 120, 900, 9.99), ("스탠다드", 199.99, 300, 2250, 19.99), ("프로", 299.99, 500, 3750, 29.99)]:
    row(f"{n} 연 ${a} (월 대비 {100-a/(mo*12)*100:.1f}% 할인)", a, mins, msgs)
print("\n분당 가격(월 결제): " + ", ".join(f"{n} ${p/m:.3f}" for n,p,m in [("라이트",9.99,120),("스탠다드",19.99,300),("프로",29.99,500)]))
