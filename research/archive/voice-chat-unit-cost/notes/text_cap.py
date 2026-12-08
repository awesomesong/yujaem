"""문자 대화 하루 상한별 최악 원가 → unit_economics.py로 월 순수익.
단가(공식): Haiku 5.5 입력 $0.10, 출력 $0.50 /100만 토큰(프롬프트 10만 토큰 이하), Azure 인식 $1/시간, 합성 $15/100만 자.
상한(코드로 강제): AI 대답 1번 입력 6,000·출력 350토큰(두 호출 합계, 캐시 없음, thinking 끔), 1분 대답 10번, 녹음 1분 60초, 대사 100자."""
import subprocess, sys, os
UE = os.path.expanduser("~/.claude/skills/idea-to-revenue/scripts/unit_economics.py")
ai_reply = 6000 * 0.10 / 1e6 + 350 * 0.50 / 1e6
stt_min = 60 * 1.0 / 3600
tts_min = 10 * 100 * 15 / 1e6
ai_min = 10 * ai_reply
voice_min = stt_min + tts_min + ai_min
print(f"AI 대답 1번(=문자 메시지 1번) 최대 ${ai_reply:.6f}")
print(f"음성 1분 최대 ${voice_min:.5f} = 인식 ${stt_min:.5f} + 목소리 ${tts_min:.5f} + AI ${ai_min:.5f}")
print(f"무료 음성 30분 최대 ${30*voice_min:.2f}")
plans = [("라이트", 9.99, 120), ("스탠다드", 19.99, 300), ("프로", 29.99, 500)]
def net(price, cost):
    fee = (price * 0.05 + 0.50) / price * 100
    out = subprocess.run([sys.executable, UE, "goal", "--price", f"{price}", "--target", "1045",
                          "--fee-pct", f"{fee:.2f}", "--cost-per-user", f"{cost:.2f}"], capture_output=True, text=True).stdout
    return [l for l in out.splitlines() if "순수익:" in l][0].split(":")[1].strip()
print("\n하루 상한 | 문자 월 최대 원가(30일) | " + " | ".join(f"{n} 음성+문자 최악 원가 → 월 순수익" for n,_,_ in plans))
for cap in [0, 6, 10, 20, 30, 50, 75, 100]:
    text = cap * 30 * ai_reply
    row = [str(cap), f"${text:.2f}"]
    for n, p, m in plans:
        c = m * voice_min + text
        row.append(f"${c:.2f} → {net(p, c)}")
    print(" | ".join(row))

# 유료: 하루 제한 없이 월 메시지 분량(음성 1분당 메시지 7.5개 비율 = 라이트가 하루 30개 × 30일)
print("\n요금제 | 월 메시지 | 음성+문자 최악 원가 → 월 순수익")
for n, p, m in plans:
    msgs = int(m * 7.5)
    c = m * voice_min + msgs * ai_reply
    print(f"{n} | {msgs} | ${c:.2f} → {net(p, c)}")
print(f"\n무료: 하루 30개를 30일 다 쓰면 ${30*30*ai_reply:.2f}/월, 무료 음성 30분 최대 ${30*voice_min:.2f}(한 번)")
