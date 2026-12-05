"""1분 음성 대화 원가 → 사용자당 월 원가 → unit_economics.py로 순수익.
단가는 인자로 받는다. 돈 결과(순수익)는 unit_economics.py 출력만 쓴다."""
import json, subprocess, sys, os

P = json.loads(sys.argv[1])  # 단가·가정
UE = os.path.expanduser("~/.claude/skills/idea-to-revenue/scripts/unit_economics.py")

def per_turn(model):
    m = P["models"][model]
    stt = P["user_sec"] * P["stt_per_hour"] / 3600
    tts = P["char_chars"] * P["tts_per_m_chars"] / 1e6
    llm = 0.0
    for call in P["calls"]:
        llm += call["cached"] * m["cache_read"] / 1e6
        llm += call["fresh"] * m["input"] / 1e6
        llm += call["out"] * m["output"] / 1e6
    return {"stt": stt, "tts": tts, "llm": llm}

def per_min(model):
    t = per_turn(model)
    parts = {k: v * P["turns_per_min"] * (1 + P["retry_buffer"]) for k, v in t.items()}
    parts["total"] = sum(parts.values())
    return parts

def ue(price, fee_pct, cost):
    out = subprocess.run([sys.executable, UE, "goal", "--price", f"{price}", "--target", f"{P['target']}",
                          "--fee-pct", f"{fee_pct:.2f}", "--cost-per-user", f"{cost:.2f}"],
                         capture_output=True, text=True).stdout
    net = [l for l in out.splitlines() if "순수익:" in l][0].split(":")[1].strip()
    need = [l for l in out.splitlines() if "필요한" in l]
    return net, (need[0].split(":")[1].strip() if need else "-")

def fee_pct(price):
    return (price * P["fee_rate"] + P["fee_fixed"]) / price * 100

if __name__ == "__main__":
    for model in P["models"]:
        print(model, {k: round(v, 5) for k, v in per_min(model).items()})
    print()
    for model in P["models"]:
        rate = per_min(model)["total"]
        for minutes in P["monthly_minutes"]:
            for use in P["use_ratio"]:
                cost = minutes * use * rate + P["other_per_user"]
                row = [model, minutes, f"{int(use*100)}%", f"${cost:.2f}"]
                for plan in P["plans"]:
                    net, need = ue(plan["monthly_equiv"], fee_pct(plan["charge"]) , cost)
                    row.append(f"{plan['name']} {net} ({need})")
                print(" | ".join(str(x) for x in row))
