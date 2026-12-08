#!/usr/bin/env python3
"""단위 경제 계산기. 암산 대신 이 스크립트로 계산해서 근거로 보여준다.

사용 예:
  # 목표 수입까지 필요한 고객·방문자 수
  python3 unit_economics.py goal --price 9900 --target 3000000 --fee-pct 3.5 \
      --cost-per-user 1200 --visit-to-paid 2

  # 고객 생애가치(LTV)와 획득비용 회수 기간
  python3 unit_economics.py ltv --price 29 --fee-pct 5 --cost-per-user 4 \
      --monthly-churn 8 --cac 40

  # 결제 내역 CSV로 MRR·유료 고객 수 계산
  #   CSV 열: date(YYYY-MM-DD), customer, amount, type(recurring|one_time|refund)
  python3 unit_economics.py mrr payments.csv --month 2026-12
"""
import argparse
import csv
import math
import sys
from collections import defaultdict


def fmt(n):
    if abs(n) >= 100 or n == int(n):
        return f"{n:,.0f}"
    return f"{n:,.2f}"


def net_per_user(price, fee_pct, cost_per_user):
    return price * (1 - fee_pct / 100) - cost_per_user


def cmd_goal(a):
    net = net_per_user(a.price, a.fee_pct, a.cost_per_user)
    print(f"가격: {fmt(a.price)} / 결제 수수료 {a.fee_pct}% / 사용자당 원가 {fmt(a.cost_per_user)}")
    print(f"고객 1명당 월 순수익: {fmt(net)}")
    if net <= 0:
        print("경고: 고객 1명당 순수익이 0 이하입니다. 가격을 올리거나 원가를 줄여야 합니다.")
        return 1
    customers = math.ceil(a.target / net)
    print(f"월 목표 순수익 {fmt(a.target)}에 필요한 유료 고객: {fmt(customers)}명")
    if a.visit_to_paid:
        visitors = math.ceil(customers / (a.visit_to_paid / 100))
        print(f"방문→유료 전환율 {a.visit_to_paid}% 가정 시 필요한 누적 방문자: {fmt(visitors)}명")
    if a.monthly_churn:
        replace = math.ceil(customers * a.monthly_churn / 100)
        print(f"월 이탈률 {a.monthly_churn}%면 유지만 하려 해도 매달 신규 유료 고객 {fmt(replace)}명 필요")
    return 0


def cmd_ltv(a):
    net = net_per_user(a.price, a.fee_pct, a.cost_per_user)
    margin = net / a.price * 100 if a.price else 0
    print(f"고객 1명당 월 순수익: {fmt(net)} (마진 {margin:.1f}%)")
    if a.monthly_churn <= 0:
        print("이탈률이 0이면 LTV를 계산할 수 없습니다.")
        return 1
    lifetime = 100 / a.monthly_churn
    ltv = net * lifetime
    print(f"평균 유지 기간: {lifetime:.1f}개월 (월 이탈률 {a.monthly_churn}%)")
    print(f"LTV(순수익 기준): {fmt(ltv)}")
    if a.cac is not None:
        ratio = ltv / a.cac if a.cac else float("inf")
        payback = a.cac / net if net > 0 else float("inf")
        print(f"CAC: {fmt(a.cac)} → LTV/CAC = {ratio:.2f}, 회수 기간 {payback:.1f}개월")
        if ratio < 3:
            print("참고: LTV/CAC가 3 미만이면 유료 광고로 성장하기 어렵습니다. 소유 채널·입소문 비중을 높이거나 가격을 재검토하세요.")
    return 0


def cmd_mrr(a):
    recurring = defaultdict(float)
    one_time = 0.0
    refunds = 0.0
    with open(a.csv, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if not row.get("date", "").startswith(a.month):
                continue
            amt = float(row["amount"])
            kind = row.get("type", "recurring").strip()
            if kind == "recurring":
                recurring[row["customer"]] += amt
            elif kind == "refund":
                refunds += abs(amt)
            else:
                one_time += amt
    mrr = sum(recurring.values())
    print(f"{a.month} 기준")
    print(f"반복 매출(MRR 근사): {fmt(mrr)} / 유료 고객 {len(recurring)}명")
    if recurring:
        print(f"고객당 평균: {fmt(mrr / len(recurring))}")
    print(f"일회성 매출: {fmt(one_time)} (MRR에 포함하지 않음)")
    print(f"환불: {fmt(refunds)}")
    print(f"순매출 합계: {fmt(mrr + one_time - refunds)}")
    return 0


def main():
    p = argparse.ArgumentParser(description="단위 경제 계산기")
    sub = p.add_subparsers(dest="cmd", required=True)

    g = sub.add_parser("goal", help="목표 수입까지 필요한 고객·방문자 수")
    g.add_argument("--price", type=float, required=True, help="월 가격(또는 1회 가격)")
    g.add_argument("--target", type=float, required=True, help="월 목표 순수익")
    g.add_argument("--fee-pct", type=float, default=3.5, help="결제·플랫폼 수수료 %%")
    g.add_argument("--cost-per-user", type=float, default=0, help="사용자당 월 원가(LLM·인프라)")
    g.add_argument("--visit-to-paid", type=float, help="방문→유료 전환율 %%")
    g.add_argument("--monthly-churn", type=float, help="월 이탈률 %%")
    g.set_defaults(func=cmd_goal)

    l = sub.add_parser("ltv", help="LTV와 CAC 회수 기간")
    l.add_argument("--price", type=float, required=True)
    l.add_argument("--fee-pct", type=float, default=3.5)
    l.add_argument("--cost-per-user", type=float, default=0)
    l.add_argument("--monthly-churn", type=float, required=True, help="월 이탈률 %%")
    l.add_argument("--cac", type=float, help="고객 1명 획득 비용")
    l.set_defaults(func=cmd_ltv)

    m = sub.add_parser("mrr", help="결제 내역 CSV로 월 MRR 계산")
    m.add_argument("csv")
    m.add_argument("--month", required=True, help="YYYY-MM")
    m.set_defaults(func=cmd_mrr)

    a = p.parse_args()
    sys.exit(a.func(a))


if __name__ == "__main__":
    main()
