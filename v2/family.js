/* Kuchtík 2.2.13 – family history, comments, private notes. Uses only authenticated API. */
const k2Family=(()=>{
 'use strict';
 const L=(de,cs)=>k2L(de,cs),fields=()=>[
  ['origin',L('Herkunft','Původ'),300],['from',L('Überliefert von','Od koho recept pochází'),180],['since',L('In der Familie seit','V rodině od'),100],['story',L('Persönliche Geschichte','Rodinný příběh'),6000],['variants',L('Überlieferte Varianten','Tradované varianty'),6000]
 ];
 const tx=v=>v?.[language]||v?.de||v?.cs||'',when=n=>new Date(n).toLocaleDateString(language==='cs'?'cs-CZ':'de-DE',{day:'numeric',month:'long',year:'numeric'});
 let active=null;
 const error=e=>e.message==='CONFLICT'?L('Die Daten wurden zwischenzeitlich geändert. Bitte aktualisieren und deine Eingabe erneut prüfen.','Údaje se mezitím změnily. Aktualizuj je a zkontroluj svůj vstup.'):k2Message(e.message);
 function css(){
  if(byId('kf-style'))return;const s=el('style');s.id='kf-style';s.textContent=`
  .kf-root{margin:26px 0 16px;display:grid;gap:11px;font-family:var(--sans);min-width:0}
  .kf-root details{border:1px solid var(--line);border-radius:8px;background:#f7efdf;overflow:hidden}
  .kf-root summary{cursor:pointer;padding:15px 13px;font:700 1.05rem var(--serif);color:var(--moss);min-height:44px;list-style-position:inside}
  .kf-root summary:focus-visible,.kf-root button:focus-visible,.kf-root input:focus-visible,.kf-root textarea:focus-visible{outline:2px solid var(--copper);outline-offset:2px}
  .kf-body{padding:0 13px 15px;min-width:0}
  .kf-root h3{margin:14px 0 7px;font:700 1.05rem var(--serif);color:var(--moss)}
  .kf-root p{font-size:.95rem;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;margin:.4em 0}
  .kf-root .kf-muted{color:#675d4b;font-size:.83rem}
  .kf-root .kf-status{color:#704b28;min-height:1.25em;font-size:.85rem}
  .kf-root .kf-card{padding:11px 0;border-bottom:1px solid var(--line)}
  .kf-root .kf-actions{display:flex;flex-wrap:wrap;gap:7px;margin:9px 0}
  .kf-root .k2-button{font-size:.88rem;margin:0;min-height:43px;white-space:normal;flex-shrink:1}
  .kf-root label{display:block;font:600 .85rem var(--sans);color:var(--ink);margin:8px 0}
  .kf-root input:not([type=file]),.kf-root textarea,.kf-root select{display:block;box-sizing:border-box;width:100%;margin-top:5px;border:1px solid var(--line);border-radius:5px;padding:10px;font:1rem var(--sans);background:#fffaf0;color:var(--ink)}
  .kf-root textarea{min-height:92px;resize:vertical}
  .kf-root input[type=file]{display:block;max-width:100%;font-size:.9rem;margin-top:8px}
  .kf-root .kf-edit{margin:8px 0;padding:12px;border:1px solid var(--line);border-radius:6px;background:#fcf9f0}
  .kf-root img{display:block;max-width:100%;max-height:70vh;object-fit:contain;margin:10px auto}
  .kf-root .kf-lang{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  @media(max-width:600px){.kf-root .kf-lang{grid-template-columns:1fr}}
  `;document.head.append(s);
 }
 function mount(parent,scope,id){
  if(!k2User||k2Dash?.familyVersion!==1||(scope==='common'&&k2Mode!=='book')||(scope==='private'&&k2Mode!=='preview'))return;
  css();const previous=active&&active.g===k2Generation&&active.id===id&&active.scope===scope?new Set([...active.sections].filter(([,x])=>x.details.open).map(([k])=>k)):new Set();
  const g=k2Generation,root=el('div',undefined,'kf-root'),sections=new Map(),target={scope,id};
  const m={root,g,id,scope,sections,data:null,loading:null,busy:false,dirty:new Set()};
  active=m;parent.append(root);
  const alive=()=>active===m&&g===k2Generation&&!!k2User&&root.isConnected&&(scope==='common'?k2Mode==='book':k2Mode==='preview');
  const writable=['admin','user'].includes(k2User.role),admin=k2User.role==='admin';
  function section(key,title){
   const details=el('details'),sum=el('summary',title),body=el('div',undefined,'kf-body'),status=el('p','','kf-status');status.setAttribute('role','status');
   details.append(sum,body,status);root.append(details);sections.set(key,{details,body,status});details.ontoggle=()=>{if(details.open)void load(key)};
   return details;
  }
  if(scope==='common'){section('history',L('📜 Geschichte des Rezepts','📜 Historie receptu'));section('comments',L('💬 Kocherfahrungen','💬 Zkušenosti s vařením'))}
  section('note',L('🔒 Meine privaten Kochnotizen','🔒 Moje soukromé poznámky'));
  function actionbar(parent,...buttons){const bar=el('div',undefined,'kf-actions');bar.append(...buttons);parent.append(bar);return bar}
  function btn(t,fn,cls=''){return k2Button(t,fn,cls)}
  function setStatus(k,msg){if(alive())sections.get(k).status.textContent=msg}
  function editBox(parent){const form=el('div',undefined,'kf-edit');parent.append(form);return form}
  function field(parent,label,value,max,multi=false,key='history'){const f=k2Field(parent,label,multi?'textarea':'text',value||'');f.maxLength=max;f.addEventListener('input',()=>{m.dirty.add(key)});return f}
  async function load(key,refresh=false){
   if(!alive())return;
   if(m.data&&!refresh){if(!sections.get(key).drawn)draw(key);return}
   setStatus(key,L('Wird geladen …','Načítání …'));
   try{
    if(!m.loading)m.loading=k2Api('familyGet',target).finally(()=>{m.loading=null});
    const result=await m.loading;if(!alive())return;
    if(!result||result.version!==1)throw Error('INVALID');
    m.data=result;draw(key);setStatus(key,'');
   }catch(e){if(!alive())return;setStatus(key,error(e));const x=sections.get(key);if(!x.drawn){x.body.replaceChildren(btn(L('Erneut versuchen','Zkusit znovu'),()=>load(key,true)))}}
  }
  async function act(key,action,payload){
   if(!alive()||m.busy)return false;
   m.busy=true;const x=sections.get(key),controls=[...x.body.querySelectorAll('button,input,textarea,select')],states=controls.map(c=>c.disabled);
   controls.forEach(c=>c.disabled=true);setStatus(key,L('Wird gespeichert …','Ukládání …'));
   try{
    const data=await k2Api(action,{...target,...payload});if(!alive())return false;
    if(action==='familySaveNote')m.data.note=data;else {const note=m.data.note;m.data=data;m.data.note=note;}
    m.dirty.delete(key);draw(key);setStatus(key,L('Gespeichert.','Uloženo.'));return true;
   }catch(e){setStatus(key,error(e));return false}finally{m.busy=false;controls.forEach((c,i)=>c.disabled=states[i])}
  }
  function showPhoto(parent,expected,proposalId){
   const box=el('div'),b=btn(L('Handgeschriebenes Original ansehen','Zobrazit ručně psaný originál'),async()=>{
    b.disabled=true;try{const data=await k2Api('familyPhoto',{...target,expected,proposalId});if(!alive()||!box.isConnected)return;if(!photoValid(data))throw Error('IMAGE');const pic=el('img');pic.alt=L('Handgeschriebenes Originalrezept','Ručně psaný originál receptu');pic.src=data;box.replaceChildren(pic,btn(L('Foto schließen','Zavřít fotografii'),()=>{box.replaceChildren(b);b.disabled=false}))}catch(e){if(alive()){b.disabled=false;setStatus('history',error(e))}}});
   box.append(b);parent.append(box);
  }
  function histText(body,h){
   let any=false;for(const [key,label] of fields()){const v=tx(h?.fields?.[key]);if(v){any=true;const card=el('div',undefined,'kf-card');card.append(el('strong',label),el('p',v));body.append(card)}}return any;
  }
  function editHistory(body,h){
   const form=editBox(body),inputs={};form.append(el('p',L('Trage vorhandene Angaben in einer oder beiden Sprachen ein. Leere Felder bleiben verborgen.','Vyplň dostupné údaje v jednom nebo obou jazycích. Prázdná pole se skryjí.'),'kf-muted'));
   for(const [key,label,max] of fields()){form.append(el('h3',label));const row=el('div',undefined,'kf-lang');inputs[key]={de:field(row,'Deutsch',h?.fields?.[key]?.de,max,max>400),cs:field(row,'Česky',h?.fields?.[key]?.cs,max,max>400)};form.append(row)}
   const photo=k2Select(form,L('Historisches Rezeptfoto','Historická fotografie receptu'),[['keep',L('Vorhandenes Foto behalten','Ponechat stávající fotografii')],['replace',L('Neues Foto hinzufügen / ersetzen','Přidat / nahradit fotografii')],['remove',L('Foto entfernen','Odstranit fotografii')]],'keep');
   const file=k2Field(form,L('Originalfoto auswählen','Vybrat fotografii originálu'),'file');file.accept='image/*';file.parentElement.hidden=true;
   photo.onchange=()=>{file.parentElement.hidden=photo.value!=='replace';m.dirty.add('history')};file.onchange=()=>{m.dirty.add('history')};
   const save=btn(admin?L('Geschichte speichern','Uložit historii'):L('Vorschlag einreichen','Odeslat návrh'),async()=>{
    const payload={expected:h?.updated||0,photoMode:photo.value,fields:Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,{de:v.de.value,cs:v.cs.value}]))};
    if(photo.value==='replace'){if(!file.files[0]){setStatus('history',L('Bitte ein Foto auswählen.','Vyber fotografii.'));return}save.disabled=true;try{payload.image=await k2Compress(file.files[0])}catch(e){setStatus('history',error(e));return}finally{save.disabled=false}}
    if(alive())await act('history',admin?'familySaveHistory':'familyPropose',payload);
   },'primary');
   actionbar(form,save,btn(L('Abbrechen','Zrušit'),()=>{m.dirty.delete('history');draw('history')}));
  }
  function history(body){
   const h=m.data.history;if(!histText(body,h)&&!h?.hasPhoto)body.append(el('p',L('Noch keine Familiengeschichte hinterlegt.','Rodinná historie zatím není vyplněna.'),'kf-muted'));
   if(h?.hasPhoto)showPhoto(body,h.updated);
   if(writable)actionbar(body,btn(admin?L('Geschichte bearbeiten','Upravit historii'):L('Ergänzung vorschlagen','Navrhnout doplnění'),()=>{if(body.querySelector('.kf-edit'))return;editHistory(body,h)}));
   for(const p of m.data.proposals){const c=el('div',undefined,'kf-card');c.append(el('h3',L('Vorschlag von ','Návrh od ')+p.author),el('p',when(p.created),'kf-muted'));histText(c,p);if(p.photoMode==='remove')c.append(el('p',L('Foto soll entfernt werden.','Fotografie má být odstraněna.')));if(p.hasPhoto)showPhoto(c,0,p.id);
    if(admin){if(p.baseUpdated===(h?.updated||0))actionbar(c,btn(L('Übernehmen','Převzít'),()=>act('history','familyApprove',{proposalId:p.id}),'primary'));else c.append(el('p',L('Geschichte wurde danach geändert. Angaben bitte manuell übernehmen oder den Vorschlag ablehnen.','Historie byla mezitím změněna. Přenes údaje ručně nebo návrh odmítni.'),'kf-muted'));actionbar(c,btn(L('Ablehnen','Odmítnout'),()=>act('history','familyReject',{proposalId:p.id}),'danger'))}
    else if(writable)actionbar(c,btn(L('Vorschlag zurückziehen','Stáhnout návrh'),()=>act('history','familyWithdraw',{proposalId:p.id})));
    body.append(c);
   }
  }
  function comments(body){
   const all=m.data.comments;if(!all.length)body.append(el('p',L('Noch keine Kocherfahrungen.','Zatím žádné zkušenosti s vařením.'),'kf-muted'));
   for(const c of [...all].sort((a,b)=>b.created-a.created)){const box=el('div',undefined,'kf-card');box.append(el('strong',c.author),el('p',when(c.created)+(c.updated>c.created?L(' · bearbeitet',' · upraveno'):''),'kf-muted'),el('p',c.text));const buttons=[];
    if(c.canEdit)buttons.push(btn(L('Bearbeiten','Upravit'),()=>{if(box.querySelector('.kf-edit'))return;const f=editBox(box),input=field(f,L('Kocherfahrung','Zkušenost s vařením'),c.text,4000,true,'comments');actionbar(f,btn(L('Speichern','Uložit'),()=>act('comments','familyCommentEdit',{commentId:c.id,expected:c.updated,text:input.value}),'primary'),btn(L('Abbrechen','Zrušit'),()=>{m.dirty.delete('comments');draw('comments')}));input.focus()}));
    if(c.canDelete)buttons.push(btn(L('Löschen','Smazat'),()=>{if(confirm(L('Diesen Kommentar löschen?','Smazat tento komentář?')))act('comments','familyCommentDelete',{commentId:c.id,expected:c.updated})},'danger'));
    if(buttons.length)actionbar(box,...buttons);body.append(box);
   }
   if(writable){const f=editBox(body),input=field(f,L('Eigene Kocherfahrung hinzufügen','Přidat vlastní zkušenost'),'',4000,true,'comments');actionbar(f,btn(L('Kommentar veröffentlichen','Zveřejnit komentář'),()=>act('comments','familyCommentAdd',{text:input.value}),'primary'))}
  }
  function note(body){
   body.append(el('p',L('Nur für dich sichtbar. Nicht Teil des gemeinsamen Kochbuchs.','Vidíš pouze ty. Poznámka není součástí společné kuchařky.'),'kf-muted'));
   if(!writable){body.append(el('p',m.data.note.text||L('Keine Notizen.','Žádné poznámky.')));return}
   const input=field(body,L('Meine Notiz','Moje poznámka'),m.data.note.text,5000,true,'note');
   actionbar(body,btn(L('Notiz speichern','Uložit poznámku'),()=>act('note','familySaveNote',{text:input.value,expected:m.data.note.updated}),'primary'));
  }
  function draw(key){
   const x=sections.get(key);if(!alive()||!x)return;x.body.replaceChildren();if(key==='history')history(x.body);if(key==='comments')comments(x.body);if(key==='note')note(x.body);x.drawn=true;
   actionbar(x.body,btn(L('Aktualisieren','Aktualizovat'),()=>{if(m.dirty.has(key)&&!confirm(L('Nicht gespeicherte Eingaben verwerfen?','Zahodit neuložené údaje?')))return;m.dirty.delete(key);load(key,true)}));
  }
  for(const key of previous){const x=sections.get(key);if(x)x.details.open=true}
 }
 function clear(){active=null}
 function canSwitch(){if(!active?.root.isConnected||!active.dirty.size)return true;return confirm(L('Nicht gespeicherte Kochnotizen oder Kommentare verwerfen?','Zahodit neuložené poznámky nebo komentáře?'))}
 return {publicButton:(r,p)=>mount(p,'common',r.id),privateButton:(r,p)=>mount(p,'private',r.id),clear,canSwitch};
})();
