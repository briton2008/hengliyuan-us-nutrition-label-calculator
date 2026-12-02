import test from 'node:test';
import assert from 'node:assert/strict';
import {roundAmount,dailyValue,metricServing,servingCount,blankStudy,calculateProfile,demoStudy,compareProfiles} from '../src/us-nutrition-label-model.mjs';

test('calories follow the 5/50 thresholds and increments, not integer rounding',()=>{
 for(const [v,expected] of [[0,0],[4.9999,0],[5,5],[7.5,10],[47,45],[50,50],[50.1,50],[55,60]])assert.equal(roundAmount(v,'calories'),expected);
});
test('fat, cholesterol and sodium use separate thresholds',()=>{
 for(const [kind,entries] of [['fat',[[.4999,0],[.5,.5],[4.74,4.5],[4.75,5],[5,5],[5.5,6]]],['cholesterol',[[1.99,0],[2,'<5'],[4.99,'<5'],[5,5],[7.5,10]]],['sodium',[[4.99,0],[5,5],[137,135],[140,140],[140.1,140],[145,150]]]])for(const [v,expected] of entries)assert.equal(roundAmount(v,kind),expected);
});
test('gram values and micronutrient quantities retain their stated units and increments',()=>{
 assert.equal(roundAmount(.49,'grams'),0);assert.equal(roundAmount(.5,'grams'),1);
 for(const [v,kind,expected] of [[.15,'vitaminD',.2],[25,'calcium',30],[.05,'iron',.1],[45,'potassium',50]])assert.equal(roundAmount(v,kind),expected);
});
test('vitamin DV uses 2/5/10 percent increments; macronutrient DV uses whole percent',()=>{
 for(const [p,expected] of [[0,0],[5,6],[10,10],[10.1,10],[12.5,15],[50,50],[50.1,50],[55,60]])assert.equal(dailyValue(p,100,true),expected);
 assert.equal(dailyValue(4.9,50),10);assert.equal(dailyValue(10,0),null);
});
test('serving grams and servings per container use different rounding rules',()=>{
 assert.equal(metricServing(1.26),1.3);assert.equal(metricServing(2.25),2.5);assert.equal(metricServing(5.5),6);
 assert.equal(servingCount(2.25),'about 2.5 servings per container');assert.equal(servingCount(5.4),'about 5 servings per container');assert.equal(servingCount(1),'1 serving per container');
});
test('blank input stays unknown and cannot export',()=>{
 const s=blankStudy(),r=calculateProfile(s.profiles[0],s);assert.equal(r.valid,false);assert.equal(r.per100.fat,null);assert.equal(r.exportReady,false);
 s.profiles[0].values.fat=' ';assert.ok(calculateProfile(s.profiles[0],s).errors.includes('fat'));
});
test('worked example converts per 100g to one 5g packet before rounding and compares raw values',()=>{
 const s=demoStudy(),a=calculateProfile(s.profiles[0],s),b=calculateProfile(s.profiles[1],s);
 assert.equal(a.valid,true);assert.equal(b.valid,true);assert.equal(a.raw.calories,19.8);assert.equal(b.raw.calories,.2);assert.equal(a.amounts.calories,20);assert.equal(b.amounts.calories,0);assert.equal(a.raw.carbs,4.95);assert.equal(b.raw.carbs,4.95);assert.equal(a.amounts.carbs,5);assert.equal(a.dv.added,10);assert.equal(a.dv.protein,null);assert.equal(b.amounts.polyols,5);
 const row=compareProfiles(a,b).find(r=>r.key==='calories');assert.ok(Math.abs(row.delta+19.6)<1e-9);assert.equal(a.exportReady,false);
 s.acknowledged=true;assert.equal(calculateProfile(s.profiles[0],s).exportReady,true);
});
test('allulose remains in total carbohydrate and its 0.4 kcal/g contribution is not added twice',()=>{
 const s=demoStudy();s.profiles[0].values.carbs='100';s.profiles[0].values.sugars='0';s.profiles[0].values.added='0';s.profiles[0].values.calories='40';s.profiles[0].allulose='100';s.profiles[0].polyols='0';
 const r=calculateProfile(s.profiles[0],s);assert.equal(r.valid,true);assert.equal(r.raw.calories,2);assert.equal(r.amounts.calories,0);assert.equal(r.amounts.carbs,5);assert.equal(r.amounts.sugars,0);assert.equal(r.alluloseCalories,2);
 s.profiles[0].values.calories='0';assert.ok(calculateProfile(s.profiles[0],s).errors.includes('calories'));
});
test('inconsistent nutrient totals, non-finite, negative values and wrong serving language are rejected',()=>{
 for(const [key,value] of [['added','100'],['saturated','1'],['carbs','101'],['fat','NaN'],['sodium','-1']]){const s=demoStudy();s.profiles[0].values[key]=value;assert.equal(calculateProfile(s.profiles[0],s).valid,false,key);}
 const s=demoStudy();s.household='1袋';assert.ok(calculateProfile(s.profiles[0],s).errors.includes('household'));s.household='1 packet';s.serving='0';assert.equal(calculateProfile(s.profiles[0],s).valid,false);
});
test('protein quality gates export and low quality receives the required adjacent statement',()=>{
 const s=demoStudy();s.acknowledged=true;Object.assign(s.profiles[0].values,{carbs:'80',sugars:'70',added:'70',protein:'10'});
 assert.equal(calculateProfile(s.profiles[0],s).exportReady,false);
 s.profiles[0].proteinScore='.1';assert.equal(calculateProfile(s.profiles[0],s).lowProteinQuality,true);assert.equal(calculateProfile(s.profiles[0],s).exportReady,true);
 s.profiles[0].proteinScore='.8';assert.equal(calculateProfile(s.profiles[0],s).lowProteinQuality,false);assert.equal(calculateProfile(s.profiles[0],s).dv.protein,null);
});
test('comparison does not manufacture zero for an incomplete formula',()=>{
 const s=demoStudy();s.profiles[1].values.calories='';const rows=compareProfiles(...s.profiles.map(p=>calculateProfile(p,s)));assert.equal(rows[0].b,null);assert.equal(rows[0].delta,null);
});
