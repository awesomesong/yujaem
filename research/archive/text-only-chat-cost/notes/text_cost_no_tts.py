"""음성(듣기) 없는 글 대화 메시지 원가와 요금제별 순수익. 돈 결과는 unit_economics.py 출력만 쓴다.
단가·상한은 ../../text-chat-unit-cost/notes/text_cost.py와 같고, [듣기] 음성 합성만 뺐다.
평소: AI 대답 1번 $0.0003. 최악: AI 대답 1번 $0.000775(입력 6,000·출력 350토큰, 캐시 없음).
결제 수수료: Paddle 5% + $0.50."""
import subprocess, sys, os
UE = os.path.expanduser("~/.claude/skills/idea-to-revenue/scripts/unit_economics.py")
TYP, WORST = 0.0003, 0.000775
plans = [("라이트", 9.99, 94.99, 1000), ("스탠다드", 19.99, 189.99, 2000), ("프로", 29.99, 299.99, 3000)]

def run(*a):
    return subprocess.run([sys.executable, UE, *a], capture_output=True, text=True).stdout

def fee(p):
    return (p * 0.05 + 0.50) / p * 100

def net(p, c):
    out = run("goal", "--price", f"{p}", "--target", "1045", "--fee-pct", f"{fee(p):.2f}", "--cost-per-user", f"{c:.2f}")
    return [l for l in out.splitlines() if "순수익:" in l][0].split(":")[1].strip()

def ltv(p, c, churn):
    out = run("ltv", "--price", f"{p}", "--fee-pct", f"{fee(p):.2f}", "--cost-per-user", f"{c:.2f}", "--monthly-churn", f"{churn}")
    return [l for l in out.splitlines() if "LTV" in l][0].split(":")[1].strip()

print(f"메시지 1개 원가: 평소 ${TYP:.6f}, 최악 ${WORST:.6f}")
print(f"무료 120개 원가: 평소 ${120*TYP:.3f}, 최악 ${120*WORST:.3f}")
for n, m, y, msgs in plans:
    t, w = msgs * TYP, msgs * WORST
    print(f"{n} | {msgs} | ${t:.2f} → {net(m, t)} | ${w:.2f} → {net(m, w)} | 월 {ltv(m, w, 20)} / 연 {ltv(y, w * 12, 76)}")
pack = 500 * WORST
print(f"메시지 묶음 500개 $4.99: 최악 원가 ${pack:.2f}, 수수료 {fee(4.99):.1f}% → 순수익 {net(4.99, pack)}")
