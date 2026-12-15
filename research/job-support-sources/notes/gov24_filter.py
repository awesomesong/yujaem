# gov24_fetch.py가 받은 JSON에서 취업 항목을 거른 1차 셈. 수집 코드가 아니다
import json,re,collections
L={x['서비스ID']:x for x in json.load(open('serviceList.json'))};C={x['서비스ID']:x for x in json.load(open('supportConditions.json'))}
T=(2026,12,16)
bad=re.compile('창업|재직|농업|어업|귀농|귀어|소상공인|사업주|장애인|노인|어르신|중장년|신중년|경력단절|경력보유|고령|제대군인|보훈|북한이탈|결혼이(민|주)|다문화|외국인|자활|장기근속|폐업|산재|퇴직자|여성|새일')
job=re.compile('조사원|공공근로|공공일자리|공동체 ?일자리|동행일자리|예방단|진화대|감시원|일자리 제공|채용 우대|가산점|희망근로|일자리 ?사업')
ui=re.compile('급여|실업크레딧|국민연금|고용보험|조기재취업|구직활동비|이주비|체불|생계비')
good=re.compile('취업|구직|면접|자격증|자격시험|응시|인턴|일경험|일 경험|이력서|자기소개|직업훈련|직업심리|직무|취준|미취업|행정체험')
def end(s):
    s=s or '';y=None;last=None
    for m in re.finditer(r'(?<!\d)(20\d\d)[.\-년 ]*\s*(\d{1,2})[.\-월 ]+\s*(\d{1,2})(?!\d)|(?<!\d)(20\d\d)(\d\d)(\d\d)(?!\d)|[~～]\s*(\d{1,2})\s*\.\s*(\d{1,2})(?!\d)',s):
        g=m.groups()
        if g[0]: last=tuple(map(int,g[:3]));y=last[0]
        elif g[3]: last=tuple(map(int,g[3:6]));y=last[0]
        elif y: last=(y,int(g[6]),int(g[7]))
    return last
def base(x):
    c=C.get(x['서비스ID'],{});return '개인' in x['사용자구분'].split('||') and (c.get('JA0110') or 0)<=39 and (c.get('JA0111') or 999)>=20 and c.get('JA0327')=='Y'
def run(rows,lab):
    why=collections.Counter();ok=[]
    for x in rows:
        n=x['서비스명'];t=n+' '+(x.get('서비스목적요약') or '')
        e=end(x['신청기한'])
        k=('다른 대상' if bad.search(n) else '일자리 자체' if job.search(n) else '대출' if '융자' in (x['지원유형'] or '') else '실업급여류' if ui.search(n) else '마감' if e and e<T else '지난해 기한' if re.search('202[0-5]년',x['신청기한'] or '') and '2026' not in x['신청기한'] else '취업말 없음' if not good.search(t) else None)
        if k: why[k]+=1
        else: ok.append((x,e))
    print('##',lab,len(rows),'->',len(ok),dict(why));return ok
B=[x for x in L.values() if base(x)]
a=run([x for x in B if x['서비스분야']=='고용·창업'],'고용·창업')
b=run([x for x in B if x['서비스분야']!='고용·창업'],'다른 분야')
print('b 분야',collections.Counter(x['서비스분야'] for x,_ in b))
for x,_ in b[:30]: print('  b',x['서비스명'],'|',x['소관기관명'],'|',x['서비스분야'])
print('날짜 있음',sum(e is not None for _,e in a),'상시',sum('상시' in (x['신청기한'] or '') for x,_ in a),'그밖',sum(e is None and '상시' not in (x['신청기한'] or '') for x,e in a))
print('지역',collections.Counter('전국' if x['소관기관유형'] in('중앙행정기관','공공기관') else x['소관기관명'].split()[0] for x,_ in a).most_common())
for x,e in a: print('-',x['서비스명'],'|',x['소관기관명'],'|',x['지원유형'],'|',re.sub(r'\s+',' ',x['신청기한'] or '')[:38],'|',x['등록일시'][:4])
