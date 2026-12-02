import {translateJapaneseTool} from "./project-tools-JA.mjs";
import english from './us-nutrition-label-english.json' with {type:'json'};
import traditional from './us-nutrition-label-traditional.json' with {type:'json'};
export const nutritionSlug='us-nutrition-label-calculator';
export function nutritionText(value,code='EN'){
 if(code==='JA')return translateJapaneseTool(value);
 if(typeof value!=='string'||!value.trim())return value;
 const key=value.trim(),dictionary=code==='TC'?traditional:code==='CN'?null:english;
 return dictionary?.[key]?value.replace(key,dictionary[key]):value;
}
export function nutritionCopy(code='EN'){
 if(code==='JA'){
  const copy=nutritionCopy('EN');
  return Object.fromEntries(Object.entries(copy).map(([key,value])=>[key,key==='title'?nutritionText('美国营养标签计算器',code):key==='faqs'?value.map(row=>row.map(translateJapaneseTool)):translateJapaneseTool(value)]));
 }
 const t=value=>nutritionText(value,code);
 return {title:t('美国营养标签计算器'),seoTitle:code==='CN'?'美国营养标签计算器：每份换算与PDF导出':code==='TC'?'美國營養標籤計算器：每份換算與PDF匯出':'US Nutrition Label Calculator: Per Serving & PDF',
 description:code==='CN'?'将每100g营养数据换算为每份，按美国FDA规则修约，比较配方前后热量与糖，生成Nutrition Facts预览及PDF核对稿。':code==='TC'?'將每100g營養資料換算為每份，按美國FDA規則修約，比較配方前後熱量與糖，產生Nutrition Facts預覽及PDF核對稿。':'Convert nutrition per 100g to per serving with US FDA rounding. Compare formula calories and sugars, preview Nutrition Facts and save a PDF review report.',
 open:code==='CN'?'计算每份营养并预览标签':code==='TC'?'計算每份營養並預覽標籤':'Calculate nutrition and preview label',
 faqs:code==='CN'?[
 ['每100g营养数据怎样换算成每份？','每份未修约值＝每100g数值×每份重量g÷100，然后按21 CFR 101.9分别修约。每份重量仍须按产品类别、RACC及包装条件核定。'],
 ['为什么显示0热量但碳水不为0？','热量与碳水分别修约。热量少于5kcal可显示0，但碳水不因此消失；阿洛酮糖和不同糖醇的热量口径也不同。对比表保留未修约数值。'],
 ['可以导出美国Nutrition Facts标签PDF吗？','可以。填写完整营养数据、来源、份量依据并确认适用范围后，通过浏览器打印另存当前配方或A+B对比PDF。导出是核对稿，不是包装批准。'],
 ['可以直接把原料配比当成营养检测值吗？','不可以。本版输入两份已核实的成品每100g营养数据，不从原料名称自动推断营养。原料规格、工艺变化和检测方法仍须核实。']
 ]:code==='TC'?[
 ['每100g營養資料怎樣換算成每份？','每份未修約值＝每100g數值×每份重量g÷100，然後按21 CFR 101.9分別修約。每份重量仍須按產品類別、RACC及包裝條件核定。'],
 ['為什麼顯示0熱量但碳水不為0？','熱量與碳水分別修約。熱量少於5kcal可顯示0，但碳水不因此消失；阿洛酮糖和不同糖醇的熱量口徑也不同。對比表保留未修約數值。'],
 ['可以匯出美國Nutrition Facts標籤PDF嗎？','可以。填寫完整營養資料、來源、份量依據並確認適用範圍後，透過瀏覽器列印另存目前配方或A+B對比PDF。匯出是核對稿，不是包裝批准。'],
 ['可以直接把原料配比當成營養檢測值嗎？','不可以。本版輸入兩份已核實的成品每100g營養資料，不從原料名稱自動推斷營養。原料規格、製程變化和檢測方法仍須核實。']
 ]:[
 ['How do I convert nutrition per 100g to per serving?','Multiply the unrounded value per 100g by serving weight in grams and divide by 100, then apply the nutrient-specific rounding in 21 CFR 101.9. Serving size still needs verification against the product category, RACC and package conditions.'],
 ['Why can a zero-calorie label still contain carbohydrate?','Calories and carbohydrate round separately. A value below 5 kcal may be declared zero without removing carbohydrate. Allulose and different sugar alcohols also have different calorie factors. The comparison preserves unrounded values.'],
 ['Can I save a US Nutrition Facts label as a PDF?','Yes. Complete the nutrition inputs, sources and serving-size basis, confirm the scope, then use browser printing to save the current formula or an A+B comparison as PDF. Export is a review draft, not packaging approval.'],
 ['Can ingredient percentages replace verified nutrition data?','No. This version takes verified finished-product nutrient values per 100g for two formulas. It does not infer nutrition from ingredient names. Ingredient specifications, processing changes and measurement methods still need verification.']
 ]};
}
