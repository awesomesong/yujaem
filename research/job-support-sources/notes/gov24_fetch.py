# 저장소 루트에서 실행. 받은 JSON은 지금 폴더에 쌓이니 커밋하지 않는다
import urllib.request,urllib.parse,urllib.error,re,json,collections,time
env={}
for l in open('.env.local'):
    m=re.match(r'([A-Z_0-9a-z]+)=(.*)',l.strip())
    if m: env[m[1]]=urllib.parse.unquote(m[2].strip().strip('"\''))
K=env['EDUCATION_API_KEY']
def all_(ep):
    out=[];p=1
    while 1:
        u=f'https://api.odcloud.kr/api/gov24/v3/{ep}?'+urllib.parse.urlencode(dict(serviceKey=K,page=p,perPage=1000))
        try: d=json.loads(urllib.request.urlopen(u,timeout=90).read())
        except urllib.error.HTTPError as e: print(ep,p,e.code,e.read()[:200].decode('utf8','replace').replace(K,'***'));break
        out+=d['data']
        if p==1: print(ep,{k:v for k,v in d.items() if k!='data'})
        if not d['data'] or len(out)>=d['totalCount']: break
        p+=1
    json.dump(out,open(ep+'.json','w'),ensure_ascii=False);return out
L=all_('serviceList');D=all_('serviceDetail');C=all_('supportConditions')
for n,r in (('목록',L),('상세',D),('조건',C)):
    print('##',n,len(r))
    if r: print(json.dumps(r[0],ensure_ascii=False)[:1800])
for k in ('사용자구분','서비스분야','소관기관유형','지원유형'):
    print(k,collections.Counter(x.get(k) for x in L).most_common(14))
print('신청기한',collections.Counter(x.get('신청기한') for x in L).most_common(15))
