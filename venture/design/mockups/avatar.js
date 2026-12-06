(function(){
const LABEL = {neutral:"neutral (기본·프로필)", smile:"smile (반가움)", joy:"joy (크게 기뻐함)", surprised:"surprised (놀람)", confused:"confused (의아함)", worried:"worried (걱정)", sad:"sad (아쉬움)", annoyed:"annoyed (약한 불만)"};
const ORDER = ["neutral","smile","joy","surprised","confused","worried","sad","annoyed"];

/* 표정: 외형의 색(C)만 받아 같은 좌표로 그린다 */
function faces(C){
  const lid = (d)=>`<path d="${d}" fill="none" stroke="${C.eye}" stroke-width="2.6" stroke-linecap="round"/>`;
  return {
  neutral: {
    brows:`<path d="M94,91 Q102,87.5 110,90" /><path d="M130,90 Q138,87.5 146,91" />`,
    eyes:`${lid("M94.5,103.5 Q102,98.5 109.5,103.5")}
      <ellipse cx="102" cy="108" rx="5" ry="6.4" fill="${C.eye}"/><circle cx="103.8" cy="105.6" r="1.7" fill="#FFF"/>
      ${lid("M130.5,103.5 Q138,98.5 145.5,103.5")}
      <ellipse cx="138" cy="108" rx="5" ry="6.4" fill="${C.eye}"/><circle cx="139.8" cy="105.6" r="1.7" fill="#FFF"/>`,
    mouth:`<path d="M112,134.5 Q120,139.5 128,134.5" fill="none" stroke="${C.lip}" stroke-width="2.4" stroke-linecap="round"/>`,
    blush:.38
  },
  smile: {
    brows:`<path d="M94,90 Q102,86 110,89" /><path d="M130,89 Q138,86 146,90" />`,
    eyes:`
      <ellipse cx="102" cy="107.5" rx="5" ry="6" fill="${C.eye}"/><circle cx="103.8" cy="105.4" r="1.6" fill="#FFF"/>
      <ellipse cx="138" cy="107.5" rx="5" ry="6" fill="${C.eye}"/><circle cx="139.8" cy="105.4" r="1.6" fill="#FFF"/>
      <path d="M93,117 L93,110.5 Q102,105.5 111,110.5 L111,117 Z" fill="${C.skin}"/>
      <path d="M129,117 L129,110.5 Q138,105.5 147,110.5 L147,117 Z" fill="${C.skin}"/>
      ${lid("M94.5,103.5 Q102,98.5 109.5,103.5")}${lid("M130.5,103.5 Q138,98.5 145.5,103.5")}`,
    mouth:`<path d="M109,132.5 Q120,142 131,132.5" fill="none" stroke="${C.lip}" stroke-width="2.6" stroke-linecap="round"/>`,
    blush:.5
  },
  joy: {
    brows:`<path d="M94,88.5 Q102,84 110,87" /><path d="M130,87 Q138,84 146,88.5" />`,
    eyes:`
      <path d="M94.5,110 Q102,101 109.5,110" fill="none" stroke="${C.eye}" stroke-width="3" stroke-linecap="round"/>
      <path d="M130.5,110 Q138,101 145.5,110" fill="none" stroke="${C.eye}" stroke-width="3" stroke-linecap="round"/>`,
    mouth:`
      <path d="M107.5,129.5 Q120,131.5 132.5,129.5 Q131,147.5 120,148 Q109,147.5 107.5,129.5 Z" fill="${C.mouth}"/>
      <path d="M109.5,130.6 Q120,132.4 130.5,130.6 L130,134 Q120,135.6 110,134 Z" fill="#FFF"/>
      <ellipse cx="120" cy="143" rx="6.5" ry="3.6" fill="${C.tongue}"/>`,
    blush:.6
  },
  surprised: {
    brows:`<path d="M94,85 Q102,80.5 110,83.5" /><path d="M130,83.5 Q138,80.5 146,85" />`,
    eyes:`
      <circle cx="102" cy="107" r="7.6" fill="#FFF" stroke="${C.eye}" stroke-width="2.2"/>
      <circle cx="102" cy="107.5" r="4.4" fill="${C.eye}"/><circle cx="103.5" cy="105.6" r="1.5" fill="#FFF"/>
      <circle cx="138" cy="107" r="7.6" fill="#FFF" stroke="${C.eye}" stroke-width="2.2"/>
      <circle cx="138" cy="107.5" r="4.4" fill="${C.eye}"/><circle cx="139.5" cy="105.6" r="1.5" fill="#FFF"/>`,
    mouth:`<ellipse cx="120" cy="138.5" rx="4.6" ry="6" fill="${C.mouth}"/>`,
    blush:.3
  },
  confused: {
    brows:`<path d="M94,85 Q101,79.5 110,83.5" /><path d="M130,92 Q138,91 146,92.5" />`,
    eyes:`${lid("M94.5,102.5 Q102,97 109.5,102.5")}
      <ellipse cx="102" cy="107.5" rx="5" ry="6.6" fill="${C.eye}"/><circle cx="103.8" cy="105" r="1.7" fill="#FFF"/>
      ${lid("M130.5,104.5 Q138,101 145.5,104.5")}
      <ellipse cx="138" cy="108.5" rx="4.8" ry="5.4" fill="${C.eye}"/><circle cx="139.6" cy="106.6" r="1.5" fill="#FFF"/>`,
    mouth:`<path d="M112,137 Q116,134 120.5,135.5 Q125,137 129,134" fill="none" stroke="${C.lip}" stroke-width="2.4" stroke-linecap="round"/>`,
    blush:.3
  },
  worried: {
    brows:`<path d="M94,91.5 Q102,90.5 110,86" /><path d="M130,86 Q138,90.5 146,91.5" />`,
    eyes:`${lid("M94.5,104 Q102,100 109.5,103")}
      <ellipse cx="102" cy="108.5" rx="4.8" ry="6" fill="${C.eye}"/><circle cx="103.6" cy="106.2" r="1.6" fill="#FFF"/>
      ${lid("M130.5,103 Q138,100 145.5,104")}
      <ellipse cx="138" cy="108.5" rx="4.8" ry="6" fill="${C.eye}"/><circle cx="139.6" cy="106.2" r="1.6" fill="#FFF"/>`,
    mouth:`<path d="M112,138 Q116,135 120,136.5 Q124,138 128,135.5" fill="none" stroke="${C.lip}" stroke-width="2.4" stroke-linecap="round"/>`,
    blush:.3
  },
  sad: {
    brows:`<path d="M94,93 Q102,92 110,88.5" /><path d="M130,88.5 Q138,92 146,93" />`,
    eyes:`
      <ellipse cx="102" cy="110" rx="4.8" ry="5.6" fill="${C.eye}"/><circle cx="103.4" cy="108.4" r="1.4" fill="#FFF"/>
      <ellipse cx="138" cy="110" rx="4.8" ry="5.6" fill="${C.eye}"/><circle cx="139.4" cy="108.4" r="1.4" fill="#FFF"/>
      <path d="M93,99 L111,99 L111,106 Q102,103.5 93,107.5 Z" fill="${C.skin}"/>
      <path d="M129,99 L147,99 L147,107.5 Q138,103.5 129,106 Z" fill="${C.skin}"/>
      ${lid("M94.5,107.5 Q102,103.5 109.5,106")}${lid("M130.5,106 Q138,103.5 145.5,107.5")}`,
    mouth:`<path d="M113,138.5 Q120,133.5 127,138.5" fill="none" stroke="${C.lip}" stroke-width="2.4" stroke-linecap="round"/>`,
    blush:.25
  },
  annoyed: {
    brows:`<path d="M94,91 Q102,91 110,93.5" /><path d="M130,93.5 Q138,91 146,91" />`,
    eyes:`
      <ellipse cx="102" cy="109" rx="5" ry="6" fill="${C.eye}"/><circle cx="103.6" cy="108" r="1.4" fill="#FFF"/>
      <ellipse cx="138" cy="109" rx="5" ry="6" fill="${C.eye}"/><circle cx="139.6" cy="108" r="1.4" fill="#FFF"/>
      <path d="M93,98 L111,98 L111,106.5 Q102,105 93,106.5 Z" fill="${C.skin}"/>
      <path d="M129,98 L147,98 L147,106.5 Q138,105 129,106.5 Z" fill="${C.skin}"/>
      ${lid("M94,106.5 Q102,105 110,106.5")}${lid("M130,106.5 Q138,105 146,106.5")}`,
    mouth:`<path d="M114,136.5 Q120,135 126,136.5" fill="none" stroke="${C.lip}" stroke-width="2.4" stroke-linecap="round"/>`,
    blush:.4
  }
  };
}

const SKIN = {skin:"#F3CDB0", skinShade:"#E5B293", skinLine:"#B07A5E", eye:"#2B1E1A", mouth:"#8E3A36", tongue:"#E58A86", blush:"#F29C93", mole:"#7A5242"};
const ln = (c,w=1.5)=>`stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`;

/* 공통 부품: 목·윗옷·얼굴형 */
const neckF = C=>`
  <path d="M106,136 L106,174 Q120,183 134,174 L134,136 Z" fill="${C.skin}" ${ln(C.skinLine)}/>
  <path d="M106,140 Q120,158 134,140 L134,150 Q120,162 106,150 Z" fill="${C.skinShade}"/>`;
const neckM = C=>`
  <path d="M104,138 L104,174 Q120,184 136,174 L136,138 Z" fill="${C.skin}" ${ln(C.skinLine)}/>
  <path d="M104,140 Q120,160 136,140 L136,152 Q120,164 104,152 Z" fill="${C.skinShade}"/>`;
const top = (C, wide)=>{
  const o = wide ? 6 : 0;
  return `
  <path d="M${30-o},262 C${31-o},226 ${40-o},204 ${66-o},194 C${82-o},188 96,182 104,174 Q120,188 136,174 C144,182 ${158+o},188 ${174+o},194 C${200+o},204 ${209+o},226 ${210+o},262 Z" fill="${C.cloth}" ${ln(C.clothLine)}/>
  <path d="M${66-o},262 C${66-o},238 ${68-o},220 ${72-o},206" fill="none" stroke="${C.clothShade}" stroke-width="3" stroke-linecap="round"/>
  <path d="M${174+o},262 C${174+o},238 ${172+o},220 ${168+o},206" fill="none" stroke="${C.clothShade}" stroke-width="3" stroke-linecap="round"/>
  <path d="M101,174 Q120,192 139,174" fill="none" stroke="${C.clothShade}" stroke-width="6" stroke-linecap="round"/>
  <path d="M101,174 Q120,192 139,174" fill="none" stroke="${C.clothLine}" stroke-width="1.5" stroke-linecap="round"/>`;
};
const faceF = C=>`<path d="M75,98 C75,66 95,52 120,52 C145,52 165,66 165,98 C165,127 150,149 120,155 C90,149 75,127 75,98 Z" fill="${C.skin}" ${ln(C.skinLine)}/>`;
const earsM = C=>`
  <path d="M78,100 C68,98 66,112 70,118 C72,122 76,124 79,122 Z" fill="${C.skin}" ${ln(C.skinLine)}/>
  <path d="M162,100 C172,98 174,112 170,118 C168,122 164,124 161,122 Z" fill="${C.skin}" ${ln(C.skinLine)}/>`;
const faceM = C=>`<path d="M76,98 C76,66 96,52 120,52 C144,52 164,66 164,98 C164,124 157,143 138,152 Q120,158 102,152 C83,143 76,124 76,98 Z" fill="${C.skin}" ${ln(C.skinLine)}/>`;

const LOOKS = {
  f20: {
    name:"20대 여성", browW:2.6, blushK:1,
    C:{...SKIN, hair:"#3B2A24", hairBack:"#2C1F1A", hairHi:"#5C4337", hairLine:"#2A1C17",
       cloth:"#E7D7BF", clothShade:"#D6C1A2", clothLine:"#A88F6E", brow:"#3B2A24", lip:"#C25F55"},
    back:C=>`<path d="M68,100 C64,60 92,40 120,40 C148,40 176,60 172,100 L172,148 Q171,164 155,165 L85,165 Q69,164 68,148 Z" fill="${C.hairBack}"/>`,
    neck:neckF, top:C=>top(C,false), ears:()=>"", face:faceF,
    mark:C=>`<circle cx="149" cy="116" r="1.4" fill="${C.mole}"/>`,
    front:C=>`
  <path d="M71,160 C63,134 60,100 66,78 C73,50 98,38 120,38 C142,38 167,50 174,78 C180,100 177,134 169,160 Q164,168 154,163 C158,142 161,120 160,102 C159,86 151,73 139,66 C127,74 108,82 93,86 C86,89 81,95 80,104 C79,120 82,142 86,163 Q76,168 71,160 Z" fill="${C.hair}" ${ln(C.hairLine)}/>
  <path d="M139,66 C137,56 135,47 132,39" fill="none" stroke="${C.hairLine}" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>
  <path d="M133,69 C121,76 107,81 97,84" fill="none" stroke="${C.hairLine}" stroke-width="1.2" stroke-linecap="round" opacity=".35"/>
  <path d="M92,50 C102,45 113,43 124,43" fill="none" stroke="${C.hairHi}" stroke-width="4" stroke-linecap="round"/>
  <path d="M70,104 C69,122 71,140 76,154" fill="none" stroke="${C.hairHi}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`,
    over:()=>""
  },
  /* 20대 남성: 옆으로 넘겨 이마가 조금 보이는 갈색 머리, 연회색 니트 */
  mB: {
    name:"20대 남성", browW:3.2, blushK:.45,
    C:{...SKIN, skin:"#EEC3A2", skinShade:"#DDA987", skinLine:"#A8735A",
       hair:"#4A3328", hairBack:"#3A271F", hairHi:"#6B4C3E", hairLine:"#33221B",
       cloth:"#D3D3CE", clothShade:"#BFBFB9", clothLine:"#94948E", brow:"#3E2A21", lip:"#B0675A"},
    back:()=>"", neck:neckM, top:C=>top(C,true), ears:earsM, face:faceM,
    mark:C=>`<circle cx="112" cy="147" r="1.3" fill="${C.mole}"/>`,
    front:C=>`
  <path d="M73,104 C64,66 92,38 124,40 C154,42 176,66 167,104 C165,92 162,84 157,78 C150,72 140,70 132,72 C122,74 112,72 104,68 C98,74 92,76 86,76 C80,84 76,94 73,104 Z" fill="${C.hair}" ${ln(C.hairLine)}/>
  <path d="M104,68 C112,58 124,52 138,52 C150,52 158,60 160,70" fill="none" stroke="${C.hairLine}" stroke-width="1.2" stroke-linecap="round" opacity=".4"/>
  <path d="M98,47 C110,42 124,42 136,45" fill="none" stroke="${C.hairHi}" stroke-width="4" stroke-linecap="round"/>`,
    over:()=>""
  }
};

function render(lookId, face){
  const L = LOOKS[lookId], C = L.C, f = faces(C)[face];
  return `
<svg viewBox="0 0 240 260" role="img" aria-label="${L.name}, ${face}">
  ${L.back(C)}${L.neck(C)}${L.top(C)}${L.ears(C)}${L.face(C)}
  <ellipse cx="95" cy="124" rx="8.5" ry="4.2" fill="${C.blush}" opacity="${f.blush*L.blushK}"/>
  <ellipse cx="145" cy="124" rx="8.5" ry="4.2" fill="${C.blush}" opacity="${f.blush*L.blushK}"/>
  ${L.mark(C)}${L.front(C)}
  <g fill="none" stroke="${C.brow}" stroke-width="${L.browW}" stroke-linecap="round">${f.brows}</g>
  ${f.eyes}
  <path d="M120.5,113 Q117,121.5 121.5,123.5" fill="none" stroke="${C.skinLine}" stroke-width="1.6" stroke-linecap="round"/>
  ${f.mouth}${L.over(C)}
</svg>`;
}

window.Avatar = {LOOKS, LABEL, ORDER, render, parts:{SKIN, ln, neckF, neckM, top, faceF, faceM, earsM}};
})();
