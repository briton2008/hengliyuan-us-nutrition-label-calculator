// 21 CFR 101.9(b),(c),(d); FDA quantitative-vitamin guidance and allulose guidance.
export const ruleDate='2026-10-28';
export const nutrients=[
 ['calories','Calories','热量','kcal',null,'calories'],
 ['fat','Total Fat','总脂肪','g',78,'fat'],
 ['saturated','Saturated Fat','饱和脂肪','g',20,'fat'],
 ['trans','Trans Fat','反式脂肪','g',null,'fat'],
 ['cholesterol','Cholesterol','胆固醇','mg',300,'cholesterol'],
 ['sodium','Sodium','钠','mg',2300,'sodium'],
 ['carbs','Total Carbohydrate','总碳水化合物','g',275,'grams'],
 ['fiber','Dietary Fiber','膳食纤维','g',28,'grams'],
 ['sugars','Total Sugars','总糖','g',null,'grams'],
 ['added','Added Sugars','添加糖','g',50,'grams'],
 ['protein','Protein','蛋白质','g',null,'grams'],
 ['vitaminD','Vitamin D','维生素D','mcg',20,'vitaminD'],
 ['calcium','Calcium','钙','mg',1300,'calcium'],
 ['iron','Iron','铁','mg',18,'iron'],
 ['potassium','Potassium','钾','mg',4700,'potassium'],
];
export const sources={
 regulation:'https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-A/section-101.9',
 serving:'https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-A/section-101.12',
 vitamin:'https://www.fda.gov/media/95613/download',
 allulose:'https://www.fda.gov/regulatory-information/search-fda-guidance-documents/guidance-industry-declaration-allulose-and-calories-allulose-nutrition-and-supplement-facts-labels',
};
export const blankProfile=name=>({name,source:'',values:Object.fromEntries(nutrients.map(([k])=>[k,''])),allulose:'',polyols:'',polyolType:'other',proteinScore:''});
export const blankStudy=()=>({serving:'',household:'',servings:'',basis:'',acknowledged:false,active:0,profiles:[blankProfile('原配方 A'),blankProfile('新配方 B')]});
export const format=n=>n!==0&&Math.abs(n)<.0001?n.toExponential(3):new Intl.NumberFormat('en-US',{maximumFractionDigits:4}).format(n);
const round=(n,step)=>Number((Math.round(n/step+1e-9)*step).toFixed(8));
export function roundAmount(value,kind){
 if(kind==='calories')return value<5?0:round(value,value<=50?5:10);
 if(kind==='fat')return value<.5?0:round(value,value<5?.5:1);
 if(kind==='cholesterol')return value<2?0:value<5?'<5':round(value,5);
 if(kind==='sodium')return value<5?0:round(value,value<=140?5:10);
 if(kind==='grams')return value<.5?0:round(value,1);
 return round(value,['vitaminD','iron'].includes(kind)?.1:10);
}
export function dailyValue(value,reference,vitamin=false){
 if(!reference)return null;
 const percent=value/reference*100;
 return round(percent,vitamin?(percent<=10?2:percent<=50?5:10):1);
}
export const metricServing=n=>round(n,n<2?.1:n<5?.5:1);
export function servingCount(n){
 const value=round(n,n>=2&&n<=5?.5:1);
 return `${Math.abs(value-n)>1e-8?'about ':''}${format(value)} ${value===1?'serving':'servings'} per container`;
}
function number(value,key,errors,{zero=true,max=1e9}={}){
 if(value===''||value===null||value===undefined||(typeof value==='string'&&!value.trim())){errors.push(key);return null;}
 const n=typeof value==='number'||typeof value==='string'?Number(value):NaN;
 if(!Number.isFinite(n)||n<0||(!zero&&n<.05)||n>max){errors.push(key);return null;}
 return n;
}
export function calculateProfile(profile,study){
 const errors=[],issues=[];
 const serving=number(study.serving,'serving',errors,{zero:false,max:10000});
 const count=number(study.servings,'servings',errors,{zero:false,max:1000000});
 if(count!==null&&count<1)errors.push('servings');
 if(!String(study.household||'').trim()||!/^[A-Za-z0-9\s.,/()%-]+$/.test(study.household))errors.push('household');
 const per100={},raw={},amounts={},dv={};
 for(const [key,,cn,unit,reference,kind] of nutrients){
  const n=number(profile.values?.[key],key,errors,{max:unit==='g'?100:key==='calories'?900:unit==='mcg'?1e8:1e5});
  per100[key]=n;
  if(n!==null&&serving!==null){raw[key]=n*serving/100;amounts[key]=roundAmount(raw[key],kind);dv[key]=dailyValue(raw[key],reference,['vitaminD','calcium','iron','potassium'].includes(key));}
 }
 const optional={};
 for(const key of ['allulose','polyols']){
  optional[key]=profile[key]===''||profile[key]===undefined?null:number(profile[key],key,errors,{max:100});
 }
 const proteinScore=profile.proteinScore===''||profile.proteinScore===undefined?null:number(profile.proteinScore,'proteinScore',errors,{max:1});
 const issue=(keys,message)=>{errors.push(...keys);issues.push(message);};
 if(per100.added!==null&&per100.sugars!==null&&per100.added>per100.sugars+1e-6)issue(['added','sugars'],'添加糖不能大于总糖。');
 if(['fat','carbs','protein'].every(k=>per100[k]!==null)&&per100.fat+per100.carbs+per100.protein>100.000001)issue(['fat','carbs','protein'],'每100g的脂肪、总碳水与蛋白质之和不能超过100g。');
 if(['saturated','trans','fat'].every(k=>per100[k]!==null)&&per100.saturated+per100.trans>per100.fat+1e-6)issue(['saturated','trans','fat'],'饱和与反式脂肪之和不能大于总脂肪。');
 if(['fiber','sugars','carbs'].every(k=>per100[k]!==null)&&per100.fiber+per100.sugars+(optional.allulose??0)+(optional.polyols??0)>per100.carbs+1e-6)issue(['fiber','sugars','carbs','allulose','polyols'],'膳食纤维、美国口径总糖、已提供的阿洛酮糖与糖醇之和不能超过总碳水。');
 if(optional.allulose!==null&&per100.calories!==null&&per100.calories+1e-6<optional.allulose*.4)issue(['calories','allulose'],'采用FDA阿洛酮糖0.4kcal/g口径时，总热量不能低于该项贡献；请输入未修约热量。');
 if(serving!==null&&optional.polyols!==null){raw.polyols=optional.polyols*serving/100;amounts.polyols=roundAmount(raw.polyols,'grams');}
 const valid=!errors.length;
 return {valid,errors:[...new Set(errors)],issues,per100,raw,amounts,dv,serving,count,optional,proteinScore,lowProteinQuality:proteinScore!==null&&proteinScore<.2&&raw.protein>0,proteinQualityPending:raw.protein>0&&proteinScore===null,
  servingText:valid?`${String(study.household).trim()} (${format(metricServing(serving))}g)`:'—',
  servingsText:valid?servingCount(count):'—',
  alluloseCalories:optional.allulose!==null&&serving!==null?optional.allulose*serving/100*.4:null,
  exportReady:valid&&!(raw.protein>0&&proteinScore===null)&&!!String(profile.source||'').trim()&&!!String(study.basis||'').trim()&&study.acknowledged===true};
}
export function compareProfiles(a,b){
 return nutrients.map(([key,en,cn,unit])=>({key,en,cn,unit,a:a.valid?a.raw[key]:null,b:b.valid?b.raw[key]:null,delta:a.valid&&b.valid?b.raw[key]-a.raw[key]:null,labelA:a.valid?a.amounts[key]:null,labelB:b.valid?b.amounts[key]:null}));
}
export function demoStudy(){
 const study=blankStudy();Object.assign(study,{serving:'5',household:'1 packet',servings:'20',basis:'演示：1 packet (5g)，仅展示换算；实际份量须按产品类别/RACC核定。'});
 study.profiles.forEach((p,i)=>{p.source='演示计算数据，并非恒利原产品规格或检测结果';for(const [key] of nutrients)p.values[key]='0';Object.assign(p.values,{calories:i?'4':'396',carbs:'99',sugars:i?'0':'98',added:i?'0':'98'});p.allulose='0';p.polyols=i?'98':'0';p.polyolType='erythritol';});
 return study;
}

// Reference estimates per 100 g for opt-in recipe aggregation (not verified batch COAs).
export const SWEETENER_NUTRITION_REF = {
  sucrose: { name: 'Sucrose (Ref.)', calories: 387, carbs: 99.98, fiber: 0, sugars: 99.8, added: 99.8, allulose: 0, polyols: 0 },
  erythritol: { name: 'Erythritol', calories: 0, carbs: 99.5, fiber: 0, sugars: 0, added: 0, allulose: 0, polyols: 99.5 },
  allulose: { name: 'Allulose', calories: 40, carbs: 99.5, fiber: 0, sugars: 0, added: 0, allulose: 99.5, polyols: 0 },
  'monk-v25': { name: 'Monk fruit V25%', calories: 350, carbs: 87, fiber: 0, sugars: 10, added: 0, allulose: 0, polyols: 0 },
  'monk-v50': { name: 'Monk fruit V50%', calories: 360, carbs: 88, fiber: 0, sugars: 5, added: 0, allulose: 0, polyols: 0 },
  'stevia-ra98': { name: 'Stevia RA98', calories: 0, carbs: 0, fiber: 0, sugars: 0, added: 0, allulose: 0, polyols: 0 },
  'stevia-rm95': { name: 'Stevia RM95', calories: 0, carbs: 0, fiber: 0, sugars: 0, added: 0, allulose: 0, polyols: 0 },
  inulin: { name: 'Inulin (Chicory fiber)', calories: 190, carbs: 95, fiber: 88, sugars: 7, added: 0, allulose: 0, polyols: 0 },
  'resistant-dextrin': { name: 'Resistant dextrin', calories: 180, carbs: 94, fiber: 82, sugars: 2, added: 0, allulose: 0, polyols: 0 },
  maltodextrin: { name: 'Maltodextrin', calories: 380, carbs: 95, fiber: 0, sugars: 5, added: 0, allulose: 0, polyols: 0 },
};

export function aggregateRecipeNutrition(rows = []) {
  const validRows = (rows || []).filter(r => SWEETENER_NUTRITION_REF[r.ingredientId] && Number(r.percent) > 0);
  const sumPct = validRows.reduce((s, r) => s + Number(r.percent), 0);
  if (Math.abs(sumPct - 100) > 1e-4) return null;
  const values = Object.fromEntries(nutrients.map(([k]) => [k, '0']));
  let calories = 0, carbs = 0, fiber = 0, sugars = 0, added = 0, allulose = 0, polyols = 0;
  for (const r of validRows) {
    const w = Number(r.percent) / 100;
    const ref = SWEETENER_NUTRITION_REF[r.ingredientId];
    calories += w * ref.calories;
    carbs += w * ref.carbs;
    fiber += w * ref.fiber;
    sugars += w * ref.sugars;
    added += w * ref.added;
    allulose += w * ref.allulose;
    polyols += w * ref.polyols;
  }
  values.calories = String(Number(calories.toFixed(2)));
  values.carbs = String(Number(carbs.toFixed(2)));
  values.fiber = String(Number(fiber.toFixed(2)));
  values.sugars = String(Number(sugars.toFixed(2)));
  values.added = String(Number(added.toFixed(2)));
  return {
    values,
    allulose: String(Number(allulose.toFixed(2))),
    polyols: String(Number(polyols.toFixed(2))),
    polyolType: validRows.every(r => r.ingredientId !== 'erythritol' || r.percent === '0') ? 'other' : 'erythritol',
    sourceNote: 'Estimated from ingredient reference table (not lab COA; verify finished product before packaging approval).',
  };
}

export function evaluateFdaClaims(resultA, resultB = null) {
  if (!resultA?.valid) return [];
  const target = resultB?.valid ? resultB : resultA;
  const claims = [
    {
      id: 'calorie-free',
      label: 'Calorie Free (<5 kcal/serving)',
      cfr: '21 CFR 101.60(b)',
      pass: target.raw.calories < 5,
      detail: `${format(target.raw.calories)} kcal/serving (unrounded)`,
    },
    {
      id: 'low-calorie',
      label: 'Low Calorie (<=40 kcal/serving)',
      cfr: '21 CFR 101.60(b)',
      pass: target.raw.calories <= 40,
      detail: `${format(target.raw.calories)} kcal/serving`,
    },
    {
      id: 'sugar-free',
      label: 'Sugar Free (<0.5 g sugars/serving)',
      cfr: '21 CFR 101.60(c)',
      pass: target.raw.sugars < 0.5,
      detail: `${format(target.raw.sugars)} g total sugars/serving`,
    },
    {
      id: 'zero-added-sugar',
      label: '0 g Added Sugars (<0.5 g/serving)',
      cfr: '21 CFR 101.9(c)(6)(iii)',
      pass: target.raw.added < 0.5,
      detail: `${format(target.raw.added)} g added sugars/serving`,
    },
  ];
  if (resultA?.valid && resultB?.valid && resultA.raw.calories > 0) {
    const pct = ((resultA.raw.calories - resultB.raw.calories) / resultA.raw.calories) * 100;
    claims.push({
      id: 'reduced-calorie',
      label: 'Reduced Calorie (>=25% vs A)',
      cfr: '21 CFR 101.60(b)(4)',
      pass: pct >= 25,
      detail: `${pct.toFixed(1)}% change vs Formula A`,
    });
  }
  if (resultA?.valid && resultB?.valid && resultA.raw.sugars > 0) {
    const pct = ((resultA.raw.sugars - resultB.raw.sugars) / resultA.raw.sugars) * 100;
    claims.push({
      id: 'reduced-sugar',
      label: 'Reduced Sugar (>=25% vs A)',
      cfr: '21 CFR 101.60(c)(5)',
      pass: pct >= 25,
      detail: `${pct.toFixed(1)}% change vs Formula A`,
    });
  }
  return claims;
}

export function generateNutritionLabelSvg(result, formatMode = 'standard') {
  if (!result?.valid) return '';
  const a = result.amounts, dv = result.dv;
  const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  if (formatMode === 'tabular') {
    const w = 520, h = 195;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Arial,Helvetica,sans-serif">`
      + `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" fill="#fff" stroke="#000" stroke-width="2"/>`
      + `<text x="12" y="28" font-size="22" font-weight="900">Nutrition Facts</text>`
      + `<text x="12" y="46" font-size="11">${esc(result.servingsText)} · Serving size ${esc(result.servingText)}</text>`
      + `<line x1="12" y1="54" x2="170" y2="54" stroke="#000" stroke-width="5"/>`
      + `<text x="12" y="76" font-size="14" font-weight="700">Calories</text><text x="165" y="80" font-size="24" font-weight="900" text-anchor="end">${esc(a.calories)}</text>`
      + `<line x1="185" y1="10" x2="185" y2="175" stroke="#000" stroke-width="1"/>`
      + `<text x="196" y="24" font-size="10" font-weight="700">Amount/serving (%DV)</text>`
      + `<text x="196" y="44" font-size="11">Total Fat ${esc(a.fat)}g (${dv.fat}%)</text>`
      + `<text x="196" y="62" font-size="11">Sodium ${esc(a.sodium)}mg (${dv.sodium}%)</text>`
      + `<text x="196" y="80" font-size="11">Total Carb. ${esc(a.carbs)}g (${dv.carbs}%)</text>`
      + `<text x="196" y="98" font-size="11">  Fiber ${esc(a.fiber)}g (${dv.fiber}%) · Sugars ${esc(a.sugars)}g</text>`
      + `<text x="196" y="116" font-size="11">  Incl. ${esc(a.added)}g Added Sugars (${dv.added}%)</text>`
      + (a.polyols !== undefined ? `<text x="196" y="134" font-size="11">  Sugar Alcohol ${esc(a.polyols)}g</text>` : '')
      + `<text x="196" y="152" font-size="11">Protein ${esc(a.protein)}g</text>`
      + `<text x="12" y="186" font-size="8" fill="#444">DRAFT REVIEW ONLY · Not a packaging approval · heng-li-yuan.com</text>`
      + `</svg>`;
  }
  const rows = formatMode === 'simplified'
    ? [
        ['Total Fat', `${a.fat}g`, `${dv.fat}%`, true],
        ['Sodium', `${a.sodium}mg`, `${dv.sodium}%`, true],
        ['Total Carbohydrate', `${a.carbs}g`, `${dv.carbs}%`, true],
        ...(a.sugars > 0 ? [['  Total Sugars', `${a.sugars}g`, '', false]] : []),
        ['  Includes Added Sugars', `${a.added}g`, `${dv.added}%`, false],
        ...(a.polyols !== undefined ? [['  Sugar Alcohol', `${a.polyols}g`, '', false]] : []),
        ['Protein', `${a.protein}g`, '', true],
      ]
    : [
        ['Total Fat', `${a.fat}g`, `${dv.fat}%`, true],
        ['  Saturated Fat', `${a.saturated}g`, `${dv.saturated}%`, false],
        ['  Trans Fat', `${a.trans}g`, '', false],
        ['Cholesterol', `${a.cholesterol}mg`, `${dv.cholesterol}%`, true],
        ['Sodium', `${a.sodium}mg`, `${dv.sodium}%`, true],
        ['Total Carbohydrate', `${a.carbs}g`, `${dv.carbs}%`, true],
        ['  Dietary Fiber', `${a.fiber}g`, `${dv.fiber}%`, false],
        ['  Total Sugars', `${a.sugars}g`, '', false],
        ['  Incl. Added Sugars', `${a.added}g`, `${dv.added}%`, false],
        ...(a.polyols !== undefined ? [['  Sugar Alcohol', `${a.polyols}g`, '', false]] : []),
        ['Protein', `${a.protein}g`, '', true],
        ['Vitamin D', `${a.vitaminD}mcg`, `${dv.vitaminD}%`, false],
        ['Calcium', `${a.calcium}mg`, `${dv.calcium}%`, false],
        ['Iron', `${a.iron}mg`, `${dv.iron}%`, false],
        ['Potassium', `${a.potassium}mg`, `${dv.potassium}%`, false],
      ];
  const w = 280, rowH = 19, startY = 128, h = startY + rows.length * rowH + 34;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Arial,Helvetica,sans-serif">`
    + `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" fill="#fff" stroke="#000" stroke-width="1.5"/>`
    + `<text x="10" y="32" font-size="28" font-weight="900" letter-spacing="-1">Nutrition Facts</text>`
    + `<line x1="10" y1="38" x2="${w - 10}" y2="38" stroke="#000" stroke-width="1"/>`
    + `<text x="10" y="53" font-size="11">${esc(result.servingsText)}</text>`
    + `<text x="10" y="69" font-size="12" font-weight="700">Serving size</text><text x="${w - 10}" y="69" font-size="12" font-weight="700" text-anchor="end">${esc(result.servingText)}</text>`
    + `<line x1="10" y1="76" x2="${w - 10}" y2="76" stroke="#000" stroke-width="6"/>`
    + `<text x="10" y="91" font-size="10" font-weight="700">Amount per serving</text>`
    + `<text x="10" y="111" font-size="19" font-weight="900">Calories</text><text x="${w - 10}" y="113" font-size="26" font-weight="900" text-anchor="end">${esc(a.calories)}</text>`
    + `<line x1="10" y1="120" x2="${w - 10}" y2="120" stroke="#000" stroke-width="4"/>`
    + rows.map(([name, amt, dvVal, bold], idx) => {
        const y = startY + idx * rowH + 14;
        return `<line x1="10" y1="${startY + idx * rowH}" x2="${w - 10}" y2="${startY + idx * rowH}" stroke="#000" stroke-width="0.6"/>`
          + `<text x="10" y="${y}" font-size="11" font-weight="${bold ? '700' : '400'}">${esc(name)} ${esc(amt)}</text>`
          + (dvVal ? `<text x="${w - 10}" y="${y}" font-size="11" font-weight="700" text-anchor="end">${esc(dvVal)}</text>` : '');
      }).join('')
    + `<text x="10" y="${h - 10}" font-size="8" fill="#444">DRAFT REVIEW ONLY · heng-li-yuan.com</text>`
    + `</svg>`;
}
