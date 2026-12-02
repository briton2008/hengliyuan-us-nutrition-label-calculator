import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download } from 'lucide-react';
import { nutritionText, nutritionCopy } from './us-nutrition-label-content.mjs';
import { nutritionTree } from './us-nutrition-label-view.jsx';
import { toolsPath, toolsContentLanguage } from './sweetener-tools-locale.mjs';
import {
  SWEETENER_NUTRITION_REF,
  aggregateRecipeNutrition,
  blankStudy,
  calculateProfile,
  compareProfiles,
  demoStudy,
  evaluateFdaClaims,
  format,
  generateNutritionLabelSvg,
  nutrients,
  ruleDate,
  sources,
} from './us-nutrition-label-model.mjs';
import { consumeToolHandoff, downloadCsv, downloadJson, downloadSvg, readJsonFile } from './tool-suite-utils.mjs';
import { ToolFileActions, ToolHandoffBanner, ToolSuiteBar } from './tool-suite-bar.jsx';
import './us-nutrition-label.css';
import './tool-suite-v2.css';

const footnote = 'The % Daily Value (DV) tells you how much a nutrient in a serving of food contributes to a daily diet. 2,000 calories a day is used for general nutrition advice.';

function Label({ result, formatMode = 'standard' }) {
  const a = result.valid ? result.amounts : {}, dv = result.valid ? result.dv : {}, value = k => a[k] === undefined ? '—' : a[k];
  const row = (key, label, { indent = 0, bold = false, bar = false } = {}) => {
    const nutrient = nutrients.find(n => n[0] === key), unit = nutrient?.[3] || 'g';
    return <div className={'nf-row ' + (bar ? 'nf-bar ' : '')} key={key}><span style={{ paddingLeft: indent * 12 }}>{bold ? <strong>{label}</strong> : label} {value(key)}{unit}{key === 'protein' && result.lowProteinQuality && <small className="nf-protein-note">Not a significant source of protein</small>}</span>{dv[key] !== null && dv[key] !== undefined && <strong>{dv[key]}%</strong>}</div>;
  };
  if (formatMode === 'tabular') {
    return (
      <section className="nf-label nf-label-tabular" lang="en" translate="no" aria-label="US Nutrition Facts preview">
        <div className="nf-tabular-col">
          <div className="nf-title" style={{ fontSize: 24 }}>Nutrition Facts</div>
          <div className="nf-servings" style={{ fontSize: 12 }}>{result.valid ? result.servingsText : '— servings per container'}</div>
          <div className="nf-serving" style={{ fontSize: 12 }}><strong>Serving size</strong><strong>{result.valid ? result.servingText : '—'}</strong></div>
          <div className="nf-calories" style={{ fontSize: 18 }}><strong>Calories</strong><strong data-testid="label-calories" style={{ fontSize: 28 }}>{value('calories')}</strong></div>
        </div>
        <div className="nf-tabular-col">
          <div className="nf-dv">% Daily Value*</div>
          {row('fat', 'Total Fat', { bold: true })}
          {row('sodium', 'Sodium', { bold: true })}
          {row('carbs', 'Total Carb.', { bold: true })}
          {row('fiber', 'Dietary Fiber', { indent: 1 })}
          {row('sugars', 'Total Sugars', { indent: 1 })}
          <div className="nf-row"><span className="nf-added">Incl. {value('added')}g Added Sugars</span>{dv.added !== undefined && <strong>{dv.added}%</strong>}</div>
          {result.valid && a.polyols !== undefined && row('polyols', 'Sugar Alcohol', { indent: 1 })}
          {row('protein', 'Protein', { bold: true })}
        </div>
      </section>
    );
  }
  const simplified = formatMode === 'simplified';
  return (
    <section className="nf-label" lang="en" translate="no" aria-label="US Nutrition Facts preview">
      <div className="nf-title">Nutrition Facts</div>
      <div className="nf-servings">{result.valid ? result.servingsText : '— servings per container'}</div>
      <div className="nf-serving"><strong>Serving size</strong><strong>{result.valid ? result.servingText : '—'}</strong></div>
      <div className="nf-amount">Amount per serving</div>
      <div className="nf-calories"><strong>Calories</strong><strong data-testid="label-calories">{value('calories')}</strong></div>
      <div className="nf-dv">% Daily Value*</div>
      {row('fat', 'Total Fat', { bold: true })}
      {!simplified && row('saturated', 'Saturated Fat', { indent: 1 })}
      {!simplified && row('trans', <><em>Trans</em> Fat</>, { indent: 1 })}
      {!simplified && row('cholesterol', 'Cholesterol', { bold: true })}
      {row('sodium', 'Sodium', { bold: true })}
      {row('carbs', 'Total Carbohydrate', { bold: true })}
      {!simplified && row('fiber', 'Dietary Fiber', { indent: 1 })}
      {(!simplified || (result.valid && a.sugars > 0)) && row('sugars', 'Total Sugars', { indent: 1 })}
      <div className="nf-row"><span className="nf-added">Includes {value('added')}g Added Sugars</span>{dv.added !== undefined && <strong>{dv.added}%</strong>}</div>
      {result.valid && a.polyols !== undefined && row('polyols', 'Sugar Alcohol', { indent: 1 })}
      {row('protein', 'Protein', { bold: true, bar: true })}
      {!simplified && ['vitaminD', 'calcium', 'iron', 'potassium'].map(key => row(key, nutrients.find(n => n[0] === key)[1]))}
      <p className="nf-footnote">* {footnote}</p>
    </section>
  );
}

function Comparison({ results, expanded = false, languageCode = "EN" }) {
  const rows = compareProfiles(...results).filter(r => expanded || ['calories', 'carbs', 'sugars', 'added'].includes(r.key));
  return nutritionTree(<div className="table-scroll"><table className="comparison"><caption>同一份量的未修约值；修约前后可能显示不同变化</caption><thead><tr><th scope="col">项目</th><th scope="col">原配方 A</th><th scope="col">新配方 B</th><th scope="col">变化 B − A</th>{expanded && <><th scope="col">A 标签值</th><th scope="col">B 标签值</th></>}</tr></thead><tbody>{rows.map(r => <tr key={r.key}><th scope="row">{r.cn} <small>({r.unit})</small></th><td>{r.a === null ? '—' : format(r.a)}</td><td>{r.b === null ? '—' : format(r.b)}</td><td>{r.delta === null ? '—' : (r.delta > 0 ? '+' : '') + format(r.delta)}</td>{expanded && <><td>{r.labelA ?? '—'}</td><td>{r.labelB ?? '—'}</td></>}</tr>)}</tbody></table></div>, languageCode);
}

export default function USNutritionLabel({ languageCode = "EN", onInquiry }) {
  const t = value => nutritionText(value, languageCode), copy = nutritionCopy(languageCode);
  const isZh = ['CN', 'TC'].includes(languageCode);
  const localStudy = (demo = false) => { const s = demo ? demoStudy() : blankStudy(); s.basis = t(s.basis); s.profiles.forEach(p => { p.name = t(p.name); p.source = t(p.source); }); return s; };
  const [study, setStudy] = useState(() => localStudy()), [ready, setReady] = useState(false), [expanded, setExpanded] = useState(false), [printMode, setPrintMode] = useState('compare');
  const [formatMode, setFormatMode] = useState('standard');
  const [handoff, setHandoff] = useState(null);
  const [recipeRows, setRecipeRows] = useState([{ ingredientId: 'erythritol', percent: '99' }, { ingredientId: 'monk-v25', percent: '1' }]);
  const [fileStatus, setFileStatus] = useState('');

  useEffect(() => {
    setReady(true);
    const incoming = consumeToolHandoff('us-nutrition-label-calculator');
    if (incoming?.payload?.rows) {
      setHandoff(incoming);
      const mapped = incoming.payload.rows
        .filter(r => SWEETENER_NUTRITION_REF[r.ingredientId] && Number(r.percent) > 0)
        .map(r => ({ ingredientId: r.ingredientId, percent: String(r.percent) }));
      if (mapped.length) {
        setRecipeRows(mapped);
        const agg = aggregateRecipeNutrition(mapped);
        if (agg) {
          setStudy(s => {
            const nextProfiles = s.profiles.map((p, idx) => idx === 1 ? { ...p, source: agg.sourceNote, values: agg.values, allulose: agg.allulose, polyols: agg.polyols, polyolType: agg.polyolType } : p);
            return { ...s, active: 1, serving: s.serving || '5', household: s.household || '1 packet', servings: s.servings || '20', profiles: nextProfiles };
          });
        }
      }
    }
  }, []);

  const active = study.active, profile = study.profiles[active], results = study.profiles.map(p => calculateProfile(p, study)), result = results[active];
  const set = (key, value) => setStudy(s => ({ ...s, [key]: value }));
  function editProfile(key, value, nutrient = false) { setStudy(s => ({ ...s, profiles: s.profiles.map((p, i) => i === s.active ? (nutrient ? { ...p, values: { ...p.values, [key]: value } } : { ...p, [key]: value }) : p) })); }
  function loadDemo() { if (study.profiles.some(p => Object.values(p.values).some(v => v !== '')) && !window.confirm(t('用演示数据替换当前输入？当前数据不会自动保存。'))) return; setStudy(localStudy(true)); }
  function copyA() { if (!window.confirm(t('用原配方 A 的营养数据替换新配方 B？'))) return; setStudy(s => ({ ...s, active: 1, profiles: [s.profiles[0], { ...s.profiles[0], name: s.profiles[1].name, values: { ...s.profiles[0].values } }] })); }
  function print(mode) { setPrintMode(mode); requestAnimationFrame(() => requestAnimationFrame(() => window.print())); }

  function applyRecipeEstimate() {
    const agg = aggregateRecipeNutrition(recipeRows);
    if (!agg) {
      setFileStatus(isZh ? '参考配比之和必须为 100% 且使用内置参考原料。' : 'Recipe percentages must sum to 100% using listed reference ingredients.');
      return;
    }
    setStudy(s => ({
      ...s,
      serving: s.serving || '5',
      household: s.household || '1 packet',
      servings: s.servings || '20',
      profiles: s.profiles.map((p, i) => i === active ? { ...p, source: agg.sourceNote, values: agg.values, allulose: agg.allulose, polyols: agg.polyols, polyolType: agg.polyolType } : p),
    }));
    setFileStatus(isZh ? '已按参考数据库填入每 100g 估算值（正式包装仍须以实验室检测 COA 为准）。' : 'Populated per-100g reference estimate into active tab (verify with lab COA before approval).');
  }

  function handleExportJson() {
    downloadJson('hengliyuan-us-nutrition-study', { tool: 'us-nutrition-label-calculator', study });
    setFileStatus(isZh ? '营养标签工程 (.json) 已保存到本地。' : 'Nutrition project (.json) downloaded locally.');
  }

  async function handleImportJson(file) {
    const res = await readJsonFile(file);
    if (!res.ok || !res.data?.study?.profiles) {
      setFileStatus(isZh ? 'JSON 格式不匹配营养标签工程文件。' : 'Invalid nutrition project JSON file.');
      return;
    }
    setStudy(res.data.study);
    setFileStatus(isZh ? '已导入本地营养标签工程。' : 'Local nutrition project imported.');
  }

  function handleExportCsv() {
    if (!result.valid) return;
    const rows = compareProfiles(...results);
    downloadCsv(
      'hengliyuan-us-nutrition.csv',
      ['Nutrient', 'Unit', 'Formula A (unrounded)', 'Formula B (unrounded)', 'Delta B-A', 'Label A', 'Label B'],
      rows.map(r => [r.en, r.unit, r.a ?? '', r.b ?? '', r.delta ?? '', r.labelA ?? '', r.labelB ?? ''])
    );
    setFileStatus(isZh ? '营养对比 CSV 已导出。' : 'CSV exported.');
  }

  function handleDownloadSvg() {
    if (!result.valid) return;
    const svg = generateNutritionLabelSvg(result, formatMode);
    if (svg) downloadSvg(`nutrition-facts-${formatMode}.svg`, svg);
  }

  const missing = result.errors.filter(k => nutrients.some(n => n[0] === k)).length;
  const canSingle = result.exportReady, canCompare = results.every(r => r.exportReady);
  function inquire() {
    const summary = results.flatMap((item, index) => {
      if (!item.valid) return [];
      const formula = study.profiles[index];
      return [`Formula ${index === 0 ? "A" : "B"}: ${formula.name}`, `Serving: ${item.servingText}`,
      ...nutrients.filter(([key]) => item.amounts[key] !== undefined).map(([key, name, , unit]) => `${name}: ${item.amounts[key]} ${unit} per serving (label value)`),
      ...(formula.source ? [`Source: ${formula.source}`] : []), ""];
    });
    onInquiry?.(copy.title, summary.join("\n").trim());
  }
  const fieldNames = { serving: '每份重量（至少0.05g）', household: '每份单位（须用英文，例如1 packet）', servings: '每包装份数（至少1份）', proteinScore: 'PDCAAS（0–1）', allulose: '阿洛酮糖', polyols: '糖醇合计' };
  const extraErrors = result.errors.filter(k => fieldNames[k]).map(k => t(fieldNames[k]));
  const flags = [!result.valid ? '请补齐或修正计算数据' : null, result.proteinQualityPending ? '蛋白质非零，需核对PDCAAS后导出' : null, !profile.source.trim() ? '填写数据来源' : null, !study.basis.trim() ? '填写份量依据' : null, !study.acknowledged ? '确认适用范围' : null].filter(Boolean).map(t);
  const labels = printMode === 'compare' ? [0, 1] : [active];
  const fdaClaims = evaluateFdaClaims(results[0], results[1]);

  return nutritionTree(
    <>
      <div className="us-nutrition-page" lang={toolsContentLanguage(languageCode)} dir="ltr">
        <div className="app-screen">
          <nav className="nutrition-breadcrumb" aria-label="Breadcrumb"><a href={toolsPath(languageCode)}>Tools</a><span> / </span><span>{copy.title}</span></nav>
          <div style={{ maxWidth: 1320, margin: 'auto', padding: '0 26px' }}>
            <ToolSuiteBar activeSlug="us-nutrition-label-calculator" languageCode={languageCode} />
          </div>
          <div className="nutrition-main">
            <ToolHandoffBanner handoff={handoff} onDismiss={() => setHandoff(null)} languageCode={languageCode} />
            <div className="heading"><div><h1>美国营养标签计算器</h1><p>每份换算 · 配方前后对比 · PDF核对稿</p></div><button onClick={loadDemo} disabled={!ready}>载入演示数据</button></div>
            <p className="context">先输入两份已核实的每100g营养数据，使用相同份量比较。营养数据不上传服务器，刷新后清空。适用范围与规则见下方。</p>

            <details className="hly-v2-box" translate="no" style={{ marginBottom: 18 }}>
              <summary>{isZh ? '辅助估算：按甜味剂配比自动填入每 100g 参考营养数据（选填，非实验室检测值）' : 'Helper: Estimate per-100g nutrition from sweetener recipe (reference only, not lab COA)'}</summary>
              <div style={{ marginTop: 10 }}>
                {recipeRows.map((row, idx) => (
                  <div className="hly-v2-grid" key={idx} style={{ marginTop: 6 }}>
                    <label>
                      {isZh ? `组分 ${idx + 1}` : `Ingredient ${idx + 1}`}
                      <select value={row.ingredientId} onChange={e => setRecipeRows(cur => cur.map((r, i) => i === idx ? { ...r, ingredientId: e.target.value } : r))}>
                        {Object.entries(SWEETENER_NUTRITION_REF).map(([id, info]) => <option key={id} value={id}>{info.name}</option>)}
                      </select>
                    </label>
                    <label>
                      {isZh ? '占比 (%)' : 'Share (%)'}
                      <input type="number" min="0" max="100" step="any" value={row.percent} onChange={e => setRecipeRows(cur => cur.map((r, i) => i === idx ? { ...r, percent: e.target.value } : r))} />
                    </label>
                  </div>
                ))}
                <div className="hly-v2-actions-row">
                  {recipeRows.length < 6 && (
                    <button type="button" className="hly-v2-btn" onClick={() => setRecipeRows(cur => [...cur, { ingredientId: 'allulose', percent: '0' }])}>
                      {isZh ? '+ 添加组分' : '+ Add ingredient'}
                    </button>
                  )}
                  <button type="button" className="hly-v2-btn is-primary" onClick={applyRecipeEstimate}>
                    {isZh ? '按配比填入当前标签页' : 'Populate active formula tab'}
                  </button>
                </div>
              </div>
            </details>

            <div className="workspace">
              <section className="editor" aria-label="营养数据编辑">
                <div className="tabs" role="tablist" aria-label="选择配方" onKeyDown={e => { if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); set('active', 1 - active); document.getElementById('tab-' + (1 - active))?.focus(); } }}>{['原配方 A', '新配方 B'].map((name, i) => <button id={'tab-' + i} key={i} role="tab" tabIndex={active === i ? 0 : -1} aria-selected={active === i} aria-controls="editor-panel" onClick={() => set('active', i)} disabled={!ready}>{name}{results[i].valid && <span aria-label="数值已齐"> ✓</span>}</button>)}<button className="copy" onClick={copyA} disabled={!ready}>复制 A 到 B</button></div>
                <div id="editor-panel" role="tabpanel" aria-labelledby={'tab-' + active}>
                  <div className="shared-fields"><label>每份重量<input id="serving" type="number" min="0.05" max="10000" step="any" aria-invalid={study.serving !== '' && result.errors.includes('serving')} placeholder="g" value={study.serving} onChange={e => set('serving', e.target.value)} disabled={!ready} /></label><label>每份单位（英文）<input id="household" aria-invalid={study.household !== '' && result.errors.includes('household')} placeholder="例如 1 packet" maxLength={60} value={study.household} onChange={e => set('household', e.target.value)} disabled={!ready} /></label><label>每包装份数<input id="servings" type="number" min="1" max="1000000" step="any" aria-invalid={study.servings !== '' && result.errors.includes('servings')} placeholder="servings" value={study.servings} onChange={e => set('servings', e.target.value)} disabled={!ready} /></label></div>
                  <p className="help">以上份量同时用于 A、B；不自动判定法定每份量。换算采用输入的精确克数，标签克数按§101.9(b)(7)修约。</p>
                  <div className="profile-meta"><label>配方名称<input id="profile-name" value={profile.name} maxLength={60} onChange={e => editProfile('name', e.target.value)} disabled={!ready} /></label><label>营养数据来源<input id="source" value={profile.source} maxLength={180} placeholder="例如：成品检测报告编号／供应商规格表及日期" onChange={e => editProfile('source', e.target.value)} disabled={!ready} /></label></div>
                  <label className="protein-quality">PDCAAS（蛋白质非零时需提供）<input id="protein-score" aria-invalid={result.errors.includes('proteinScore')} type="number" min="0" max="1" step="any" value={profile.proteinScore} placeholder="0–1；未知不自动补成1" onChange={e => editProfile('proteinScore', e.target.value)} disabled={!ready} /></label><p className="help">用于核对低蛋白质质量提示，不用于生成蛋白质声称或自动蛋白质%DV。蛋白质为0时无需填写。</p><h2>每100g营养数据</h2><p className="help">输入未修约数值。已确认没有的项目请填 0；空白保留为未知。添加糖使用美国口径。</p>
                  <table className="nutrient-inputs"><thead><tr><th scope="col">营养成分</th><th scope="col">数值（每100g）</th><th scope="col">单位</th></tr></thead><tbody>{nutrients.map(([key, en, cn, unit]) => <tr key={key}><th scope="row"><label htmlFor={'nutrient-' + key}>{cn}{['CN', 'TC'].includes(languageCode) && <small>{en}</small>}</label></th><td><input id={'nutrient-' + key} type="number" min="0" step="any" value={profile.values[key]} placeholder="未提供" aria-invalid={profile.values[key] !== '' && result.errors.includes(key)} onChange={e => editProfile(key, e.target.value, true)} disabled={!ready} /></td><td>{unit}</td></tr>)}</tbody></table>
                  <details className="sweeteners"><summary>甜味剂补充数据与美国口径</summary><div className="supplement"><label>阿洛酮糖 / g 每100g<input id="allulose" type="number" min="0" max="100" step="any" value={profile.allulose} placeholder="选填；空白不是0" onChange={e => editProfile('allulose', e.target.value)} disabled={!ready} /></label><label>糖醇合计 / g 每100g<input id="polyols" type="number" min="0" max="100" step="any" value={profile.polyols} placeholder="填写后在标签中声明" onChange={e => editProfile('polyols', e.target.value)} disabled={!ready} /></label><label>糖醇类型<select id="polyol-type" value={profile.polyolType} onChange={e => editProfile('polyolType', e.target.value)} disabled={!ready}><option value="other">其他／混合，使用已核实总热量</option><option value="erythritol">仅赤藓糖醇</option></select></label></div>
                    <p>阿洛酮糖保留在总碳水中；本工具采用FDA指导的0.4kcal/g口径，并要求总糖与添加糖输入值已排除阿洛酮糖，不会再次自动扣除。</p>
                    <p>{result.alluloseCalories === null ? '本份阿洛酮糖热量贡献：未提供。' : (languageCode === 'CN' ? `本份阿洛酮糖热量贡献：${format(result.alluloseCalories)} kcal（已包含在总热量内，不重复加算）。` : languageCode === 'TC' ? `本份阿洛酮糖熱量貢獻：${format(result.alluloseCalories)} kcal（已包含在總熱量內，不重複加算）。` : `Allulose calories per serving: ${format(result.alluloseCalories)} kcal, already included in the supplied total, not added twice.`)}{profile.polyolType === 'erythritol' ? ' 赤藓糖醇采用0kcal/g；其他组分仍可能贡献热量。' : ' 不同糖醇热量系数不同；糖醇合计不能统一按0kcal/g处理。'}</p><p>糖醇存在且作糖／添加糖／糖醇相关声称时，糖醇声明可能是必需项。未填写糖醇时，本工具不推断为零。</p>
                  </details>
                  <ToolFileActions onExportJson={handleExportJson} onImportJson={handleImportJson} onExportCsv={result.valid ? handleExportCsv : null} languageCode={languageCode} />
                  {fileStatus && <p className="help" role="status" translate="no">{fileStatus}</p>}
                </div>
              </section>

              <aside className="preview">
                <h2>{t("标签预览 ·")} <span translate="no">{profile.name || t("当前配方")}</span></h2>
                <div className="hly-mode-tabs" translate="no" style={{ marginBottom: 10 }}>
                  {[
                    ['standard', isZh ? '标准竖版' : 'Standard'],
                    ['simplified', isZh ? '精简版' : 'Simplified'],
                    ['tabular', isZh ? '小包装横版' : 'Tabular'],
                  ].map(([mode, label]) => (
                    <button key={mode} type="button" className={`hly-mode-tab${formatMode === mode ? ' is-active' : ''}`} onClick={() => setFormatMode(mode)}>{label}</button>
                  ))}
                </div>
                <Label result={result} formatMode={formatMode} />
                <p className="draft">核对稿 · 不代表包装获批</p>
                <div className="validation" role="status" aria-live="polite">{result.valid ? t('每份换算与标签修约已生成。') : languageCode === 'CN' ? `尚未生成完整标签：缺失或无效营养项目 ${missing} 项，请核对份量。空白不会按0计算。` : languageCode === 'TC' ? `尚未產生完整標籤：缺失或無效營養項目 ${missing} 項，請核對份量。空白不會按0計算。` : `Label incomplete: ${missing} missing or invalid nutrient fields. Check serving inputs. Blank values are not zero.`}</div>
                {extraErrors.length > 0 && <p className="help errors">需核对：{extraErrors.join('、')}</p>}
                {result.issues.length > 0 && <ul className="errors" role="alert">{result.issues.map(s => <li key={s}>{s}</li>)}</ul>}

                {fdaClaims.length > 0 && (
                  <div className="hly-claim-list" translate="no">
                    <strong style={{ fontSize: 12, color: '#063b33' }}>{isZh ? 'FDA 声称阈值预检（仅供参考，非合规批准）' : 'FDA Claim Pre-Check (advisory only)'}</strong>
                    {fdaClaims.map(c => (
                      <div className={`hly-claim-item${c.pass ? ' is-pass' : ''}`} key={c.id}>
                        <div>
                          <strong>{c.label}</strong>
                          <div style={{ fontSize: 11, color: '#526557' }}>{c.cfr} · {c.detail}</div>
                        </div>
                        <span className="hly-claim-badge">{c.pass ? (isZh ? '达标' : 'Meets') : (isZh ? '未达' : 'No')}</span>
                      </div>
                    ))}
                  </div>
                )}

                <button className="primary" disabled={!canSingle} onClick={() => print('single')}>打印／保存当前配方PDF</button>
                <button type="button" className="hly-v2-btn" style={{ width: '100%', marginTop: 8 }} disabled={!result.valid} onClick={handleDownloadSvg} translate="no">
                  <Download size={14} aria-hidden="true" />
                  <span>{isZh ? '导出矢量 SVG 标签' : 'Download Vector SVG Label'}</span>
                </button>
                {onInquiry && <button type="button" className="nutrition-inquiry" aria-haspopup="dialog" disabled={!result.valid} onClick={inquire}>Request Sample / Quote with This Calculation</button>}
                <p className="help">{flags.length ? flags.join('; ') : '将打开浏览器打印，请选择“另存为PDF”。'}</p>
              </aside>
            </div>

            <section className="comparison-block"><div className="section-heading"><h2>配方对比（每份）</h2><button aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>{expanded ? '收起完整数值' : '查看全部项目及标签修约值'}</button></div><Comparison languageCode={languageCode} results={results} expanded={expanded} /><p className="help">对比采用未修约值；例如热量减少后两边都显示0，不代表实际热量相同。两份数据的来源、测定方法和份量仍需可比。</p></section>
            <section className="rules"><div className="section-heading"><h2>修约与适用范围</h2><span>规则核对 {ruleDate}</span></div><p>限定：成人及4岁以上普通固体／粉体食品，标准竖版标签，无蛋白质声称。蛋白质%DV不自动声明；低蛋白质质量等特殊情况需另外审核。</p><p>暂不覆盖婴幼儿、孕哺专用、补充剂、液体毫升与密度、单一糖／糖浆／蜂蜜特殊声明、强制双栏、小包装特殊版式、额外营养强化及营养声称判定。</p>
              <label className="basis">每份量依据<input id="basis" value={study.basis} maxLength={240} placeholder="填写适用产品类别、RACC或已核定份量依据；不能为显示零热量任意缩小" onChange={e => set('basis', e.target.value)} disabled={!ready} /></label>
              <label className="ack"><input id="acknowledged" type="checkbox" checked={study.acknowledged} onChange={e => set('acknowledged', e.target.checked)} disabled={!ready} />我已核对上述适用范围、份量依据和数据来源；导出用于复核，不是上市包装批准。</label>
              <details><summary>查看具体规则与官方来源</summary><ul><li>热量：少于5kcal可报0；不超过50按5kcal、大于50按10kcal修约。</li><li>脂肪项目：少于0.5g报0，5g以下按0.5g，5g及以上按1g。</li><li>钠：少于5mg报0；5–140mg按5mg，大于140mg按10mg。胆固醇少于2mg报0，2–5mg使用“&lt;5mg”，其余按5mg。</li><li>碳水、膳食纤维、糖、添加糖、蛋白质与已提供糖醇：少于0.5g采用0，其余按1g（本版不选用可选“&lt;1g”写法）。</li><li>维生素D/铁数量按0.1，钙/钾按10；对应%DV在10%及以下按2%、10–50%按5%、50%以上按10%。</li><li>%DV统一基于未修约的每份数值，按成人及4岁以上参考值计算；总糖、反式脂肪和糖醇无%DV，蛋白质%DV在本适用范围省略。</li></ul><p><a href={sources.regulation} target="_blank" rel="noreferrer">21 CFR 101.9</a> · <a href={sources.serving} target="_blank" rel="noreferrer">21 CFR 101.12 / RACC</a> · <a href={sources.vitamin} target="_blank" rel="noreferrer">FDA修约参考表</a> · <a href={sources.allulose} target="_blank" rel="noreferrer">FDA Allulose guidance</a></p><p>阿洛酮糖部分属于FDA执法裁量指导，不是其他市场通用规则。完整包装还需核对产品名称、净含量、配料、过敏原、企业资料及印刷实际尺寸。</p></details>
              <div className="export-bar"><span>当前预览：<span translate="no">{profile.name}</span> · {canCompare ? 'A、B均可导出核对稿' : '对比PDF需补齐A、B及来源/份量确认'}</span><button className="primary" disabled={!canCompare} onClick={() => print('compare')}>打印／保存A+B对比PDF</button></div>
            </section>
            <section className="nutrition-faq"><h2>{languageCode === "CN" ? "美国营养标签常见问题" : languageCode === "TC" ? "美國營養標籤常見問題" : "US nutrition label questions"}</h2>{copy.faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
            <footer>保存前请核对产品、数据与美国市场适用条件；本工具不代替完整包装审核。</footer>
          </div>
        </div>
      </div>
      {ready && canSingle && createPortal(nutritionTree(<div className="us-nutrition-page us-nutrition-document" lang={toolsContentLanguage(languageCode)}><div className="print-only" data-mode={printMode}>
        <section className="print-page"><header className="print-heading"><strong>HENGLIYUAN</strong><span>US nutrition review · DRAFT · {ruleDate}</span></header><h1>{printMode === 'compare' ? 'Formula comparison' : 'Nutrition label review'}</h1><p className="print-context">Ordinary solid foods · Adults and children 4+ · No protein claims · Not a packaging approval.</p>
          <div className={'print-labels ' + (printMode === 'single' ? 'single' : '')}>{labels.map(i => <div key={i}><h2 translate="no">{study.profiles[i].name}</h2><Label result={results[i]} formatMode={formatMode} /><p className="print-source" translate="no">Source: {study.profiles[i].source}</p></div>)}</div>
          <p className="print-source" translate="no">Serving basis: {study.basis}</p><p className="print-source">%DV uses unrounded amounts. Allulose policy: 0.4 kcal/g, retained in total carbohydrate; supplied sugars must already use the US exclusion policy.</p><div className="print-footer">heng-li-yuan.com · Customer-entered nutrition data · For review</div></section>
        {printMode === 'compare' && <section className="print-page"><header className="print-heading"><strong>HENGLIYUAN</strong><span>Calculation record · DRAFT</span></header><h1>Unrounded comparison & label values</h1><p>Serving: {study.household} · {study.serving}g · per 100g inputs converted by serving weight / 100.</p><Comparison languageCode={languageCode} results={results} expanded /><h2>Data per 100g</h2><table className="comparison"><thead><tr><th>Nutrient</th><th>A</th><th>B</th></tr></thead><tbody>{nutrients.map(([key, en, , unit]) => <tr key={key}><th>{en} ({unit})</th>{study.profiles.map((p, i) => <td key={i}>{p.values[key] || 'Not provided'}</td>)}</tr>)}{['allulose', 'polyols', 'proteinScore'].map(key => <tr key={key}><th>{key === 'allulose' ? 'Allulose (g)' : key === 'polyols' ? 'Sugar alcohol (g)' : 'PDCAAS'}</th>{study.profiles.map((p, i) => <td key={i}>{p[key] === '' ? 'Not provided' : p[key]}</td>)}</tr>)}</tbody></table><p className="print-source">References: 21 CFR 101.9 and 101.12. FDA quantitative-nutrient rounding guidance and FDA allulose guidance. Protein %DV omitted within stated scope. No nutrient-content claims have been evaluated.</p><div className="print-footer">heng-li-yuan.com · Customer-entered nutrition data · For review</div></section>}
      </div></div>, languageCode), document.body)}
    </>,
    languageCode
  );
}
