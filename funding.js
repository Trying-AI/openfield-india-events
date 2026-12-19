'use strict';

// These opportunities have grant/investment terms, not comparable prize pools.
let fundingData = null;
let sheetData = null;
let fundingView = 'active';
let fundingQuery = '';
const fundingBucket = item => {
  if (item.excludedByPreference || !(item.fundingMaximumUsd >= 5000)) return 'hidden';
  if (item.bucket !== 'active') return item.bucket;
  if ((item.closesAt && Date.parse(item.closesAt) <= now()) ||
      (item.closeDate && new Date(now()).toISOString().slice(0,10) >= item.closeDate)) return 'watch';
  if (!Number.isFinite(Date.parse(item.reviewedAt)) || now() - Date.parse(item.reviewedAt) > 7 * 86400000) return 'watch';
  return 'active';
};
const fundingStatus = item => {
  if(item.bucket === 'active' && fundingBucket(item) === 'watch') return 'Deadline passed or a fresh review is needed';
  if(item.bucket === 'restricted') return 'Restricted — see eligibility and AI limits';
  if(item.bucket === 'watch') return 'Watch for a new application call';
  if(item.status === 'announced') return 'Announced application window';
  return item.sheetRow === 228 ? 'Announced funding route' : 'Applications or pitches open';
};

function renderFunding() {
  const panel = document.getElementById('funding');
  if (!fundingData) return;
  const records = fundingData.opportunities.filter(item => fundingBucket(item) !== 'hidden');
  const items = records.filter(item => fundingBucket(item) === fundingView &&
    (!fundingQuery || [item.title,item.fundingType,item.amountText,item.indiaStatus,item.aiStatus].join(' ').toLowerCase().includes(fundingQuery)));
  panel.innerHTML = `<div class="section-heading"><div><span class="eyebrow section-eyebrow">DEVELOP THE NEXT CHAPTER</span><h2 id="funding-title">Game funding<span>${records.filter(item=>fundingBucket(item)==='active').length}</span></h2></div><span class="strict-label">Grants & project finance</span></div>
    <p class="funding-intro">Grants, repayable funding and creator support with a documented funding amount or fund size of at least US$5,000. Individual funding remains subject to selection. Indian eligibility and AI policies are shown on each card.</p>
    <div class="funding-toolbar"><label>Search funding<input id="funding-search" type="search" placeholder="Programme, grant or investment…" value="${escapeHTML(fundingQuery)}"></label><label>Show<select id="funding-view">${[['active','Open / announced'],['watch','Closed / next call / needs review'],['restricted','Restricted research']].map(([value,label])=>`<option value="${value}" ${value===fundingView?'selected':''}>${label} (${records.filter(item=>fundingBucket(item)===value).length})</option>`).join('')}</select></label></div>
    <p class="muted" role="status">${items.length} ${fundingView==='restricted'?'restricted records — check the exclusion before considering these':(items.length===1?'funding record':'funding records')} · reviewed ${escapeHTML(dateTime(fundingData.checkedAt))}. Amounts are per project or selected recipient unless an aggregate fund is specified.</p>
    <div class="funding-grid">${items.map(item=>`<article class="funding-card"><span class="eyebrow">${escapeHTML(fundingStatus(item))}</span><h3>${escapeHTML(item.title)}</h3><p class="funding-amount">${escapeHTML(item.amountSummary)}</p><p class="funding-type">${escapeHTML(item.fundingType)}</p><dl><dt>India</dt><dd>${escapeHTML(item.indiaStatus)}</dd><dt>AI policy</dt><dd>${escapeHTML(item.aiStatus)}</dd><dt>Application window</dt><dd>${escapeHTML(item.windowLabel)}</dd></dl><button class="text-link" data-funding="${escapeHTML(item.id)}">Funding terms & sources ${icon('arrow')}</button></article>`).join('') || '<p>No matching funding records.</p>'}</div>
    <p class="funding-footnote">A live pitch form does not guarantee funding. Closed or stale calls move out of the open view. <a href="funding.json" download>Download funding data</a></p>`;
}

function fundingDialog(item) {
  return `<span class="eyebrow">FUNDING / REVIEWED ${escapeHTML(shortDate(item.reviewedAt))}</span><h2 id="dialog-title">${escapeHTML(item.title)}</h2><p class="dialog-intro">${escapeHTML(item.fundingType)}</p><section class="proof-section"><h3>Amount and payment model</h3><p>${escapeHTML(item.amountText)}</p></section><section class="proof-section"><h3>India eligibility</h3><p>${escapeHTML(item.indiaStatus)}</p><h3>AI policy</h3><p>${escapeHTML(item.aiStatus)}</p></section><section class="proof-section"><h3>Requirements and conditions</h3><ul class="conditions-list">${item.terms.map(term=>`<li>${escapeHTML(term)}</li>`).join('')}</ul><p>${escapeHTML(item.notes)}</p></section><section class="proof-section"><h3>Primary sources</h3>${item.sources.map(source=>`<p><a class="text-link" href="${safeURL(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(source.note||'Official programme page')} ${icon('arrow')}</a></p>`).join('')}</section><p class="dialog-note">${escapeHTML(fundingStatus(item))}. Programme terms and selection govern any payment; these amounts are not competition prize pools.</p><div class="dialog-actions"><a class="button" href="${safeURL(item.url)}" target="_blank" rel="noopener noreferrer">Official programme ${icon('arrow')}</a></div>`;
}

function sheetDialog() {
  const c=sheetData.counts;
  return `<span class="eyebrow">SPREADSHEET RESEARCH / ${escapeHTML(shortDate(sheetData.checkedAt))}</span><h2 id="dialog-title">New places to look.</h2><p class="dialog-intro">${c.extractedRows} entries extracted · ${c.reviewedRows} documented checks · ${c.uniqueDomains} source domains.</p><p>${c.novelty['New lead']} URLs and ${c.newDomains} domains were absent from saved research. These counts describe leads, not verified live contests. Different URLs can refer to the same event.</p><section class="proof-section"><h3>How the list was extracted</h3><ol class="research-method">${sheetData.method.map(step=>`<li>${escapeHTML(step)}</li>`).join('')}</ol></section>${reviewSearch(sheetData.sources.length)}<ul class="research-record-list">${sheetData.sources.map(source=>`<li data-review-row><strong>${escapeHTML(source.domain)}</strong><span class="domain-status">${source.excludedFromRecommendations?'Held under no-China preference':source.newToResearch?'New research source':'Previously known source'}</span><p>${source.rowCount} spreadsheet entries · ${escapeHTML(source.kinds.join('; '))}</p>${source.excludedFromRecommendations?'<p>Preserved in the extraction only; not recommended or researched further.</p>':`<a class="text-link" href="${safeURL(source.url)}" target="_blank" rel="noopener noreferrer">Example source page ${icon('arrow')}</a>`}</li>`).join('')}</ul><div class="dialog-actions"><a class="button" href="sheet-research.json" download>Download all extracted leads ${icon('download')}</a></div>`;
}

function sheetReviewsDialog() {
  const leads = sheetData.leads || [];
  return `<span class="eyebrow">SPREADSHEET ENTRY REVIEWS</span><h2 id="dialog-title">Every entry accounted for.</h2><p class="dialog-intro">${leads.length} assessed entries. A documented check can confirm an exclusion or record an inaccessible source; it does not mean the event qualifies.</p>${reviewSearch(leads.length)}<ul class="research-record-list">${leads.map(lead=>{
    const review=lead.review||{};
    return `<li data-review-row><strong>${lead.excludedFromRecommendations?escapeHTML(lead.title):`<a href="${safeURL(lead.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(lead.title)}</a>`}</strong><span class="domain-status">${escapeHTML(lead.reviewStatus.replaceAll('-',' '))}</span><p>${escapeHTML(review.notes||'Source details still require verification.')}</p>${[['Prize / funding',review.prizeText||review.amountText],['Entry window',review.deadlineText],['India',review.indiaStatus],['AI policy',review.aiStatus]].filter(([,value])=>value).map(([label,value])=>`<p><strong>${label}:</strong> ${escapeHTML(value)}</p>`).join('')}${!lead.excludedFromRecommendations&&review.sources?.length?`<details><summary>Sources checked</summary>${review.sources.map(source=>`<p><a href="${safeURL(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(source.note||'Official source')}</a></p>`).join('')}</details>`:''}</li>`;
  }).join('')}</ul><div class="dialog-actions"><a class="button" href="sheet-research.json" download>Download the review data</a></div>`;
}

document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(button?.dataset.funding){const item=fundingData?.opportunities.find(item=>item.id===button.dataset.funding);if(item)openDialog(fundingDialog(item),button);}
  if(button?.id==='sheet-sources'&&sheetData)openDialog(sheetDialog(),button);
  if(button?.id==='sheet-reviews'&&sheetData)openDialog(sheetReviewsDialog(),button);
});
document.getElementById('funding').addEventListener('change',event=>{
  if(event.target.id==='funding-view'){fundingView=event.target.value;renderFunding();document.getElementById('funding-view').focus();}
});
document.getElementById('funding').addEventListener('input',event=>{
  if(event.target.id==='funding-search'){
    const value=event.target.value;fundingQuery=value.toLowerCase();renderFunding();
    const input=document.getElementById('funding-search');input.value=value;input.focus();
  }
});
fetch('funding.json',{cache:'no-cache'}).then(response=>{if(!response.ok)throw Error();return response.json();}).then(json=>{
  if(!Array.isArray(json.opportunities))throw Error();fundingData=json;renderFunding();
}).catch(()=>{document.getElementById('funding').innerHTML='<h2 id="funding-title">Game funding</h2><p>Funding data is unavailable. Reload this page to try again.</p>';});
fetch('sheet-research.json',{cache:'no-cache'}).then(response=>{if(!response.ok)throw Error();return response.json();}).then(json=>{
  if(!Array.isArray(json.sources))throw Error();sheetData=json;
  const panel=document.getElementById('sheet-research');panel.hidden=false;
  panel.innerHTML=`<div class="research-heading"><div><span class="eyebrow">YOUR SPREADSHEET / EXPANDED COVERAGE</span><h3>More leads. Clearer funding terms.</h3><p>${json.counts.extractedRows} entries extracted, including ${json.counts.fundingRows} funding programmes. ${json.counts.reviewedRows} entries have a documented assessment. Source failures and exclusions are labelled. ${json.counts.newDomains} new source domains came from the original list.</p></div></div><div class="research-actions"><button id="sheet-reviews">All ${json.counts.reviewedRows} entry reviews</button><button id="sheet-sources">Research sources & method</button><a href="sheet-research.json" download>Download research data</a></div>`;
}).catch(()=>{});
setInterval(()=>{if(fundingData&&!dialog.open&&!document.activeElement?.closest('#funding'))renderFunding();},60000);
