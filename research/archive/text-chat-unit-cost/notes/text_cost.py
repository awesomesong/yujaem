"""글 대화(P1) 메시지 원가와 요금제별 순수익. 돈 결과는 unit_economics.py 출력만 쓴다.
단가(공식, ../../voice-chat-unit-cost/notes/sources.md): Haiku 5.5 입력 $0.10·출력 $0.50 /100만 토큰, Azure 신경망 음성 합성 $15/100만 자.
평소: AI 대답 1번 $0.0003(음성 원가 보고서의 1분 AI $0.0012 ÷ 4번), [듣기] 대사 25자를 매번 새로 합성.
최악: AI 대답 1번 $0.000775(text_cap.py 상한: 입력 6,000·출력 350토큰, 캐시 없음), [듣기] 대사 100자(상한)를 매번 새로 합성.
결제 수수료: Paddle 5% + $0.50."""
import subprocess, sys, os
UE = os.path.expanduser("~/.claude/skills/idea-to-revenue/scripts/unit_economics.py")
TTS = 15 / 1e6
TYP = 0.0003 + 25 * TTS
WORST = 0.000775 + 100 * TTS
plans = [("라이트", 9.99, 94.99, 1000), ("스탠다드", 19.99, 189.99, 2000), ("프로", 29.99, 299.99, 3000)]

def run(*args):
    return subprocess.run([sys.executable, UE, *args], capture_output=True, text=True).stdout

def fee(price):
    return (price * 0.05 + 0.50) / price * 100

def net(price, cost):
    out = run("goal", "--price", f"{price}", "--target", "1045", "--fee-pct", f"{fee(price):.2f}", "--cost-per-user", f"{cost:.2f}")
    return [l for l in out.splitlines() if "순수익:" in l][0].split(":")[1].strip()

def ltv(price, cost, churn):
    out = run("ltv", "--price", f"{price}", "--fee-pct", f"{fee(price):.2f}", "--cost-per-user", f"{cost:.2f}", "--monthly-churn", f"{churn}")
    return [l for l in out.splitlines() if "LTV" in l][0].split(":")[1].strip()

print(f"메시지 1개 원가: 평소 ${TYP:.6f}, 최악 ${WORST:.6f}")
print(f"무료 120개 원가: 평소 ${120*TYP:.3f}, 최악 ${120*WORST:.3f}")
print("요금제 | 월 메시지 | 평소 월 원가 → 월 순수익 | 최악 월 원가 → 월 순수익 | 평생 순수익(최악 원가, 월 이탈 20% / 연 갱신 24%)")
for n, m, y, msgs in plans:
    t, w = msgs * TYP, msgs * WORST
    print(f"{n} | {msgs} | ${t:.2f} → {net(m, t)} | ${w:.2f} → {net(m, w)} | 월 {ltv(m, w, 20)} / 연 {ltv(y, w * 12, 76)}")
pack = 500 * WORST
print(f"메시지 묶음 500개 $4.99: 최악 원가 ${pack:.2f}, 수수료 {fee(4.99):.1f}% → 순수익 {net(4.99, pack)}")
