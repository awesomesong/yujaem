// node research/react-render-audit/notes/measure.mjs <Lighthouse가 설치된 node_modules 경로>
import {createRequire} from 'node:module';
const load=createRequire(process.argv[2]+'/package.json');
const {default:lighthouse}=await import(load.resolve('lighthouse'));
const {launch}=await import(load.resolve('chrome-launcher'));
const base='http://127.0.0.1:3210';
const home=await (await fetch(base)).text();
const detail=home.match(/href="(\/items\/[a-z0-9-]+)"/i)?.[1];
if(!detail) throw Error('피드 상세 링크 없음');
const chrome=await launch({chromeFlags:['--headless=new','--disable-extensions']});
try {
 for(const path of (process.argv.includes('--home') ? ['/','/'] : ['/',detail,'/saved','/privacy','/terms','/account','/account/withdraw'])) {
 const {lhr}=await lighthouse(base+path,{port:chrome.port,onlyCategories:['performance'],logLevel:'silent'});
 const a=lhr.audits;
 const js=a['network-requests'].details.items.filter(x=>x.resourceType==='Script');
 if(!js.length || js.some(x=>x.statusCode!==200)) throw Error('JS 응답 확인 필요: '+path);
 const lcpNode=a['lcp-breakdown-insight']?.details?.items?.find(x=>x.type==='node');
 console.log(JSON.stringify({element:lcpNode?.selector,phases:a['lcp-breakdown-insight']?.details?.items?.[0]?.items?.map(({subpart,duration})=>[subpart,duration]),version:lhr.lighthouseVersion,path,final:new URL(lhr.finalDisplayedUrl).pathname,status:a['network-requests'].details.items.find(x=>x.resourceType==='Document')?.statusCode,lcp:a['largest-contentful-paint'].numericValue,cls:a['cumulative-layout-shift'].numericValue,tbt:a['total-blocking-time'].numericValue,jsBytes:js.reduce((n,x)=>n+x.transferSize,0),scripts:js.length}));
 }
} finally {await chrome.kill()}
