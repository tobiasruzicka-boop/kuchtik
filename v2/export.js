/* Kuchtík 2.2.14 – local cookbook backup and print/export.
 * Uses only the existing authorized API and browser capabilities. No third-party service.
 * Backups exclude tokens, account records, access links and other users' private data.
 */
const k2Export = (() => {
  'use strict';
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', {fatal:true});
  const LIMIT = 128 * 1024 * 1024;
  const text = (value, lang) => typeof value === 'string' ? value : value?.[lang] || value?.de || value?.cs || '';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tr = (lang,de,cs) => lang === 'cs' ? cs : de;
  const today = () => new Date().toLocaleDateString('sv-SE');
  const bytes = value => typeof value === 'string' ? enc.encode(value) : value;
  const crcTable = Uint32Array.from({length:256}, (_,i) => {let c=i;for(let j=0;j<8;j++)c=c&1 ? 0xedb88320^(c>>>1) : c>>>1;return c>>>0});
  function crc32(a){let c=0xffffffff;for(const b of a)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
  function safePath(path){
    return typeof path==='string' && path.length>0&&path.length<=220&&!path.startsWith('/')&&!path.includes('\\')&&path.split('/').every(p=>p&&p!=='.'&&p!=='..'&&/^[A-Za-z0-9_.-]+$/.test(p));
  }
  function zip(entries){
    const files=[],central=[],names=new Set();let offset=0,centralSize=0;
    for(const [name,value] of entries){
      if(!safePath(name)||names.has(name))throw Error('ZIP_PATH');names.add(name);
      const n=enc.encode(name),data=bytes(value);if(!(data instanceof Uint8Array)||offset+data.length>LIMIT)throw Error('ZIP_SIZE');
      const crc=crc32(data),local=new Uint8Array(30+n.length),v=new DataView(local.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,n.length,true);local.set(n,30);
      const dir=new Uint8Array(46+n.length),w=new DataView(dir.buffer);
      w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,33,true);w.setUint32(16,crc,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);dir.set(n,46);
      files.push(local,data);central.push(dir);offset+=local.length+data.length;centralSize+=dir.length;
    }
    if(names.size>65535||offset+centralSize+22>LIMIT)throw Error('ZIP_SIZE');
    const end=new Uint8Array(22),v=new DataView(end.buffer);
    v.setUint32(0,0x06054b50,true);v.setUint16(8,names.size,true);v.setUint16(10,names.size,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);
    return new Blob([...files,...central,end],{type:'application/zip'});
  }
  // Accept our own uncompressed ZIP format only. Never extract files to the device or execute HTML.
  async function unzip(file){
    if(file.size<22||file.size>LIMIT)throw Error('ZIP_SIZE');
    const a=new Uint8Array(await file.arrayBuffer()),v=new DataView(a.buffer),end=a.length-22;
    if(v.getUint32(end,true)!==0x06054b50||v.getUint16(end+20,true)!==0||v.getUint16(end+4,true)!==0||v.getUint16(end+6,true)!==0)throw Error('ZIP_FORMAT');
    const count=v.getUint16(end+10,true),start=v.getUint32(end+16,true),size=v.getUint32(end+12,true);
    if(start+size!==end||count!==v.getUint16(end+8,true)||count>10000)throw Error('ZIP_FORMAT');
    let p=start;const out=new Map();
    for(let i=0;i<count;i++){
      if(p+46>end||v.getUint32(p,true)!==0x02014b50||v.getUint16(p+10,true)!==0||v.getUint16(p+8,true)!==0x800)throw Error('ZIP_FORMAT');
      const crc=v.getUint32(p+16,true),compressed=v.getUint32(p+20,true),length=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),extra=v.getUint16(p+30,true),comment=v.getUint16(p+32,true),at=v.getUint32(p+42,true);
      if(compressed!==length||p+46+nl+extra+comment>end||at+30>start||v.getUint32(at,true)!==0x04034b50||v.getUint16(at+8,true)!==0||v.getUint32(at+18,true)!==length||v.getUint32(at+22,true)!==length||v.getUint32(at+14,true)!==crc)throw Error('ZIP_FORMAT');
      const name=dec.decode(a.subarray(p+46,p+46+nl)),nameLen=v.getUint16(at+26,true),localExtra=v.getUint16(at+28,true),dataStart=at+30+nameLen+localExtra;
      if(!safePath(name)||out.has(name)||dataStart+length>start||dec.decode(a.subarray(at+30,at+30+nameLen))!==name)throw Error('ZIP_FORMAT');
      const data=a.subarray(dataStart,dataStart+length);if(crc32(data)!==crc)throw Error('ZIP_CRC');out.set(name,data);p+=46+nl+extra+comment;
    }
    if(p!==end)throw Error('ZIP_FORMAT');return out;
  }
  function photoBytes(data){
    if(!photoValid(data))throw Error('IMAGE');
    const m=/^data:image\/(jpeg|png|webp);base64,/.exec(data),raw=atob(data.slice(m[0].length));
    return {ext:m[1]==='jpeg'?'jpg':m[1],data:Uint8Array.from(raw,c=>c.charCodeAt(0)),url:data};
  }
  function sanePhoto(path,photo){
    return path.toLowerCase().endsWith('.'+photo.ext)||(photo.ext==='jpg'&&path.toLowerCase().endsWith('.jpeg'));
  }
  async function checkPhotoHash(r,p){
    const expected=r.image?.version;
    if(/^[a-f0-9]{64}$/i.test(expected||'')&&globalThis.crypto?.subtle){
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',p.data)),v=>v.toString(16).padStart(2,'0')).join('');
      if(hash!==expected.toLowerCase())throw Error('IMAGE_CHANGED');
    }
  }
  const passport = () => ({g:k2Generation,user:k2User?.id,token:k2Token});
  function still(s){if(!s.token||k2Generation!==s.g||k2User?.id!==s.user||k2Token!==s.token)throw Error('AUTH')}
  const privateData = d => d.recipes.map(x=>({id:x.id,recipe:x.recipe,hasPhoto:!!x.hasPhoto,updated:x.updated}));
  const privateEntry = x => ({scope:'private',id:x.id,recipe:{...x.recipe,id:x.id},hasPhoto:x.hasPhoto});
  const commonEntry = r => ({scope:'common',id:r.id,recipe:r,hasPhoto:!!r.image});
  async function snapshot(scope,s){
    still(s);let library=null,priv=null,entries=[];
    if(scope==='common'){
      const raw=await k2Api('library');still(s);library=validate(JSON.parse(raw));entries=library.recipes.map(commonEntry);
    }else{
      const dash=await k2Api('dashboard');still(s);if(dash.user.id!==s.user||dash.user.role==='reader')throw Error('FORBIDDEN');
      priv=privateData(dash);entries=priv.map(privateEntry);
    }
    let family=null;
    if(k2Dash?.familyVersion===1){family=await k2Api('familyExport',{scope});still(s);
      if(family?.version!==1||!Array.isArray(scope==='common'?family.records:family.notes))throw Error('FORMAT');
      if(scope==='common')for(const e of entries)e.family=family.records.find(r=>r.id===e.id);
    }
    return {scope,library,priv,entries,family};
  }
  async function verifySnapshot(snap,s){
    still(s);
    if(snap.scope==='common'){
      const latest=validate(JSON.parse(await k2Api('library')));if(JSON.stringify(latest)!==JSON.stringify(snap.library))throw Error('CHANGED');
    }else{
      const latest=await k2Api('dashboard');if(latest.user.id!==s.user||JSON.stringify(privateData(latest))!==JSON.stringify(snap.priv))throw Error('CHANGED');
    }
    if(snap.family){const latest=await k2Api('familyExport',{scope:snap.scope});still(s);if(JSON.stringify(latest)!==JSON.stringify(snap.family))throw Error('CHANGED')}
    still(s);
  }
  async function familyPhotos(snap,s,strict){
    const map=new Map(),failures=[];
    if(snap.scope!=='common'||!snap.family)return {map,failures};
    for(const entry of snap.entries.filter(e=>e.family?.history?.hasPhoto)){
      still(s);try{
        const data=await k2Api('familyPhoto',{scope:'common',id:entry.id,expected:entry.family.history.updated});still(s);
        const pic=photoBytes(data);if(!data.startsWith('data:image/jpeg;base64,'))throw Error('IMAGE');
        const path='Familiengeschichte/'+entry.id+'.jpg';if(!safePath(path))throw Error('FORMAT');
        map.set(entry.id,{...pic,path,url:data});
      }catch(e){still(s);if(e.message==='CONFLICT'||strict)throw e;failures.push(entry.id+' (Original)')}
    }return {map,failures};
  }
  async function photos(entries,s,onProgress,strict){
    let idx=0,done=0;const failures=[];const results=new Map();
    const workers=Array.from({length:Math.min(3,entries.length)},async()=>{
      while(idx<entries.length){
        const e=entries[idx++];still(s);
        try{
          if(e.hasPhoto){
            let path,data;
            if(e.scope==='common'){
              const name=photoName(e.recipe);if(!name)throw Error('IMAGE');
              path='Bilder/'+name;data=await fetchPhoto(e.recipe);
            }else{
              if(!/^[a-f0-9]{32}$/i.test(e.id))throw Error('IMAGE');
              data=await k2Api('image',{scope:'private',id:e.id});
            }
            still(s);const p=photoBytes(data);if(e.scope==='common')await checkPhotoHash(e.recipe,p);
            if(!path)path='Bilder/Privat_'+e.id+'.'+p.ext;
            if(!safePath(path)||!sanePhoto(path,p))throw Error('IMAGE');
            results.set(e.id,{path,...p});
          }
        }catch(error){still(s);failures.push(e.id)}
        finally{onProgress(++done,entries.length)}
      }
    });
    await Promise.all(workers);still(s);if(strict&&failures.length)throw Error('MISSING_IMAGES:'+failures.join(', '));
    return {results,failures};
  }
  function bookHtml(entries,lang,photoMap,{offline=false,now=today(),single=false,missing=[],familyMap=new Map()}={}){
    const L=(de,cs)=>tr(lang,de,cs),T=x=>escape(text(x,lang)),fmt=n=>Number(n).toLocaleString(lang==='cs'?'cs-CZ':'de-DE',{maximumFractionDigits:2}),u=ui[lang].units;
    const blocks=entries.map(e=>{
      const r=e.recipe,p=photoMap.get(e.id),photo=p?'<figure><img alt="'+T(r.title)+'" src="'+escape(offline?p.path:p.url)+'"></figure>':'';
      const range=(a,b)=>fmt(a)+(a===b?'':'–'+fmt(b));
      const y=r.calculator?.yield,portion=Array.isArray(r.servings)?range(...r.servings)+' '+L('Portionen','porcí'):'';
      const yieldText=y?L('ca. ','cca ')+range(y.min,y.max)+' '+text(y.name,lang):'';
      const originalYield=r.calculator?.type==='jusStages'?L('Ausbeute nicht fest vorgegeben','Výtěžnost není předem stanovena'):r.calculator?.type==='jusYield'?L('ca. ','cca ')+fmt(r.calculator.targetMl)+' ml':r.calculator?.yieldOnly?yieldText:[portion,yieldText].filter(Boolean).join(' · ');
      const m=e.meta||[r.minutes+' '+L('Min.','min'),originalYield].filter(Boolean).join(' · ');
      const ingr=list=>'<table><tbody>'+list.map(i=>{
        const current=e.quantities?.[i.id],qty=current?.quantity||(range(i.amount,i.maxAmount??i.amount)+' '+(u[i.unit]||i.unit));
        return '<tr><td>'+escape(current?.name||text(i.name,lang))+(current?.note||text(i.note,lang)?'<small>'+escape(current?.note||text(i.note,lang))+'</small>':'')+'</td><td>'+escape(qty)+'</td></tr>';
      }).join('')+'</tbody></table>';
      const steps=list=>'<ol>'+list.map(s=>'<li>'+T(s)+'</li>').join('')+'</ol>';
      let body;
      if(r.calculator?.type==='jusStages'){
        let offset=0;body=r.calculator.stages.map((s,i)=>{const a='<h2>'+T(s.title)+'</h2>'+ingr(r.ingredients.filter(x=>x.stage===i+1))+(s.extra?.length?'<ul>'+s.extra.map(x=>'<li>'+T(x)+'</li>').join('')+'</ul>':'')+steps(r.steps.slice(offset,offset+s.stepCount));offset+=s.stepCount;return a}).join('');
      }else body='<h2>'+L('Zutaten','Suroviny')+'</h2>'+ingr(r.ingredients)+'<h2>'+L('Zubereitung','Postup')+'</h2>'+steps(e.steps||r.steps);
      const category=typeof nameOf==='function'?text(categories[recipeCategory(r)]?{de:categories[recipeCategory(r)][0],cs:categories[recipeCategory(r)][1]}:r.category,lang):r.category;
      const family=e.family,history=family?.history,original=familyMap.get(e.id);
      const fieldLabels=[['origin','Herkunft','Původ'],['from','Überliefert von','Od koho recept pochází'],['since','In der Familie seit','V rodině od'],['story','Persönliche Geschichte','Rodinný příběh'],['variants','Überlieferte Varianten','Tradované varianty']];
      const hist=history?fieldLabels.filter(([k])=>text(history.fields[k],lang)).map(([k,de,cs])=>'<p><strong>'+L(de,cs)+'</strong><br>'+T(history.fields[k]).replace(/\n/g,'<br>')+'</p>').join(''):'';
      const originalHtml=original?'<figure><img alt="'+L('Handgeschriebenes Original','Ručně psaný originál')+'" src="'+escape(offline?original.path:original.url)+'"><figcaption>'+L('Handgeschriebenes Original','Ručně psaný originál')+'</figcaption></figure>':'';
      const comments=(family?.comments||[]).map(c=>'<p><strong>'+escape(c.author)+'</strong> · '+escape(new Date(c.created).toLocaleDateString(lang==='cs'?'cs-CZ':'de-DE'))+'<br>'+escape(c.text).replace(/\n/g,'<br>')+'</p>').join('');
      const familyHtml=(hist||originalHtml?'<h2>'+L('Geschichte des Rezepts','Historie receptu')+'</h2>'+hist+originalHtml:'')+(comments?'<h2>'+L('Kocherfahrungen','Zkušenosti s vařením')+'</h2>'+comments:'');
      const imageSource=String(r.image?.sourceUrl||''),credit=r.image?.credit||'';
      const imageCredit=(credit||/^https:\/\//i.test(imageSource))?'<footer>'+L('Bildnachweis','Zdroj fotografie')+': '+escape(credit)+(/^https:\/\//i.test(imageSource)?' · '+escape(imageSource):'')+'</footer>':'';
      return '<article id="r-'+escape(e.id)+'"><header><span>'+escape(category||'')+' · '+escape(r.id||'')+'</span><h1>'+T(r.title)+'</h1><p class="meta">'+escape(m)+' · '+(e.current?L('Aktuelle Mengen','Aktuální množství'):L('Originalmengen','Původní množství'))+'</p></header>'+photo+(text(r.description,lang)?'<p>'+T(r.description)+'</p>':'')+body+((r.tips||[]).length?'<h2>'+L('Kochtipps','Tipy')+'</h2><ul>'+r.tips.map(x=>'<li>'+T(x)+'</li>').join('')+'</ul>':'')+(text(r.source,lang)?'<footer>'+L('Quelle','Zdroj')+': '+T(r.source)+'</footer>':'')+familyHtml+imageCredit+'</article>';
    });
    const title=single?text(entries[0]?.recipe.title,lang):L('Kuchtík – Mein Kochbuch','Kuchtík – Moje kuchařka');
    const css='*{box-sizing:border-box}html{background:#e8e2d4;color:#292d22;font:16px/1.5 Georgia,serif}body{max-width:210mm;margin:0 auto;background:#fcf9f0;padding:16px 22px}#tools{position:sticky;top:0;background:#f8eed9;padding:12px;z-index:2;border:1px solid #c9b797;display:flex;flex-wrap:wrap;gap:12px;align-items:center;font:14px system-ui}button{padding:9px 16px;border:1px solid #3b5034;background:#3b5034;color:white;font:inherit;border-radius:6px;cursor:pointer}h1{font-size:29px;line-height:1.15;color:#384c31;margin:.3em 0}h2{font-size:20px;color:#945732;border-bottom:1px solid #d8cab6;margin:1.2em 0 .4em;break-after:avoid}header>span,.meta,figcaption,footer{font:12px/1.5 system-ui;color:#5e5c4d}footer{margin-top:24px;overflow-wrap:anywhere;border-top:1px solid #d8cab6;padding-top:8px}article{padding:12px 0 24px}figure{margin:12px 0;break-inside:avoid}img{display:block;width:100%;height:auto;max-height:70mm;object-fit:contain;object-position:left}table{width:100%;border-collapse:collapse;font:14px/1.4 system-ui}tr{break-inside:avoid;border-bottom:1px solid #d8cab6}td{padding:6px 0;vertical-align:top}td:last-child{text-align:right;font-weight:bold;white-space:nowrap}td small{display:block;color:#625b4b;font-size:12px}li{margin:5px 0;break-inside:avoid}nav ul{padding-left:22px;columns:2}nav a{color:#384c31;text-decoration:none}nav li{break-inside:avoid}.cover{padding:35px 0 15px}.warning{color:#923a1e} @page{size:A4;margin:16mm 15mm}@media print{html,body{background:white;margin:0;padding:0;max-width:none}#tools{display:none!important}.cover{break-after:page}article{break-before:page;padding:0}article:first-of-type{break-before:auto}figure{max-width:100%;}h1{font-size:24pt}a{color:inherit}body{font-size:11pt}nav ul{columns:2}}';
    const toc=single?'':'<section class="cover"><h1>'+escape(title)+'</h1><p>'+escape(now)+' · '+entries.length+' '+L('Rezepte','receptů')+'</p><nav><h2>'+L('Inhalt','Obsah')+'</h2><ul>'+entries.map(e=>'<li><a href="#r-'+escape(e.id)+'">'+T(e.recipe.title)+'</a></li>').join('')+'</ul></nav></section>';
    return '<!doctype html><html lang="'+(lang==='cs'?'cs':'de')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>'+escape(title)+'</title><style>'+css+'</style></head><body><div id="tools"><button id="print" type="button" onclick="window.print()">'+L('Drucken / als PDF speichern','Tisk / uložit jako PDF')+'</button><span>'+L('A4 · Druckdialog','A4 · dialog tisku')+'</span></div>'+toc+(missing.length?'<p class="warning">'+L('Fehlende Bilder: ','Chybějící obrázky: ')+escape(missing.join(', '))+'</p>':'')+blocks.join('')+'</body></html>';
  }
  function download(blob,name){
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.style.display='none';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);
  }
  const errorText=(e,lang)=>{const L=(de,cs)=>tr(lang,de,cs);if(e.message?.startsWith('MISSING_IMAGES:'))return L('Sicherung abgebrochen: Bilder fehlen. ','Záloha přerušena: chybí obrázky. ')+e.message.split(':')[1];if(e.message==='CHANGED')return L('Rezepte wurden während des Exports geändert. Bitte erneut starten.','Recepty se během exportu změnily. Spusť export znovu.');if(e.message==='AUTH')return L('Zugang geändert oder abgelaufen.','Přístup se změnil nebo vypršel.');if(e.message==='EMPTY')return L('Keine Rezepte in diesem Bereich vorhanden.','V tomto prostoru nejsou žádné recepty.');return L('Aktion fehlgeschlagen. Keine Daten wurden überschrieben.','Akce se nezdařila. Žádná data nebyla přepsána.')};
  function openPrint(lang){
    const w=window.open('','_blank');if(!w)throw Error('POPUP');
    w.opener=null;w.document.open();w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Kuchtík</title></head><body style="font:18px system-ui;padding:24px"><p id="progress"></p></body></html>');w.document.close();
    w.document.getElementById('progress').textContent=tr(lang,'Kochbuch wird vorbereitet …','Kuchařka se připravuje …');return w;
  }
  function statusPrint(w,msg){if(w&&!w.closed){const p=w.document.getElementById('progress');if(p)p.textContent=msg}}
  async function perform(scope,kind,progress){
    const s=passport(),lang=language,L=(de,cs)=>tr(lang,de,cs);let w;
    try{
      if(kind==='pdf')w=openPrint(lang);
      progress(L('Rezepte werden geladen …','Načítání receptů …'));
      const snap=await snapshot(scope,s);if(!snap.entries.length&&!(kind==='zip'&&scope==='private'&&snap.family?.notes?.length))throw Error('EMPTY');
      const {results,failures}=await photos(snap.entries,s,(a,b)=>{const msg=L('Bilder / Rezepte: ','Obrázky / recepty: ')+a+' / '+b;progress(msg);statusPrint(w,msg)},kind==='zip');
      const fp=await familyPhotos(snap,s,kind==='zip');failures.push(...fp.failures);
      await verifySnapshot(snap,s);still(s);
      if(kind==='pdf'){
        if(!w||w.closed)throw Error('POPUP');
        w.document.open();w.document.write(bookHtml(snap.entries,lang,results,{missing:failures,familyMap:fp.map}));w.document.close();
        progress(failures.length?L('Druckansicht bereit; fehlende Bilder sind gekennzeichnet.','Tisk je připraven; chybějící obrázky jsou označené.'):L('Druckansicht bereit. Im Druckdialog „Als PDF speichern“ wählen.','Tisk je připraven. Zvol „Uložit jako PDF“.'));
      }else{
        const list=[],json=snap.scope==='common'?'Kuchtik_Rezepte.json':'Kuchtik_Private_Rezepte.json';
        list.push([json,JSON.stringify(snap.library||{schemaVersion:1,recipes:snap.priv},null,2)]);
        if(scope==='common')list.push(['Kuchtik_Lebensmittel.json',JSON.stringify(foodData,null,2)]);
        for(const p of results.values())list.push([p.path,p.data]);
        if(snap.family){list.push([scope==='common'?'Kuchtik_Familiengeschichte.json':'Kuchtik_Meine_Kochnotizen.json',JSON.stringify(snap.family,null,2)]);for(const pic of fp.map.values())list.push([pic.path,pic.data]);}
        const manifest={format:'Kuchtik-Backup',version:1,created:new Date().toISOString(),scope,recipes:snap.entries.length,images:Array.from(results,([id,p])=>({id,path:p.path,bytes:p.data.length})),files:list.map(([path])=>path),...(snap.family?{familyVersion:1,familyImages:Array.from(fp.map,([id,p])=>({id,path:p.path,bytes:p.data.length}))}:{})};
        list.push(['manifest.json',JSON.stringify(manifest,null,2)],['Kuchtik_Kochbuch.html',bookHtml(snap.entries,lang,results,{offline:true,familyMap:fp.map})],['README.txt','Kuchtík – ZIP-Export / export ZIP\n\n'+L('ZIP entpacken und Kuchtik_Kochbuch.html lokal öffnen. JSON und Bilder zusammen aufbewahren. Die Originalmengen sind enthalten. Keine Zugangsdaten, keine Benutzerkonten. Gemeinsame Familiengeschichte bzw. eigene private Kochnotizen sind bei Verfügbarkeit enthalten. Wiederherstellung nur nach Prüfung durch den Administrator.','Rozbal ZIP a otevři Kuchtik_Kochbuch.html. Uchovej JSON a obrázky společně. Obsahuje původní množství. Bez přístupových údajů a účtů. Je-li dostupná, obsahuje společnou rodinnou historii nebo vlastní soukromé poznámky. Obnova pouze po kontrole správcem.')]);
        const blob=zip(list);still(s);download(blob,'Kuchtik_'+(scope==='common'?'Kochbuch':'Privat')+'_'+today()+'.zip');progress(L('ZIP erstellt: ','ZIP vytvořen: ')+snap.entries.length+L(' Rezepte, ',' receptů, ')+results.size+L(' Bilder.',' obrázků.'));
      }
    }catch(e){const msg=e.message==='POPUP'?L('Bitte Pop-ups für Kuchtík erlauben und erneut versuchen.','Povol vyskakovací okna pro Kuchtík a zkus to znovu.'):errorText(e,lang);if(w&&!w.closed)statusPrint(w,msg);progress(msg)}
  }
  async function check(file){
    const files=await unzip(file),json=name=>JSON.parse(dec.decode(files.get(name))),m=json('manifest.json');
    if(m.format!=='Kuchtik-Backup'||m.version!==1||!['common','private'].includes(m.scope)||!Array.isArray(m.images)||!Array.isArray(m.files)||m.files.some(p=>!safePath(p)||!files.has(p))||!files.has('Kuchtik_Kochbuch.html'))throw Error('FORMAT');
    const data=json(m.scope==='common'?'Kuchtik_Rezepte.json':'Kuchtik_Private_Rezepte.json');
    if(m.scope==='common'){validate(data);if(!files.has('Kuchtik_Lebensmittel.json'))throw Error('FORMAT');json('Kuchtik_Lebensmittel.json')}
    else if(data.schemaVersion!==1||!Array.isArray(data.recipes)||!data.recipes.every(r=>typeof r.id==='string'&&r.recipe&&Array.isArray(r.recipe.ingredients)&&Array.isArray(r.recipe.steps)))throw Error('FORMAT');
    if(data.recipes.length!==m.recipes)throw Error('FORMAT');
    const expected=m.scope==='common'?data.recipes.filter(r=>r.image).map(r=>({id:r.id,path:'Bilder/'+r.image.fileName})):data.recipes.filter(r=>r.hasPhoto).map(r=>({id:r.id,path:null}));
    const ids=new Set(),paths=new Set();
    if(expected.length!==m.images.length)throw Error('FORMAT');
    for(const img of m.images){const r=expected.find(x=>x.id===img.id);if(!r||!safePath(img.path)||!img.path.startsWith('Bilder/')||ids.has(img.id)||paths.has(img.path)||(r.path&&r.path!==img.path)||!files.has(img.path)||files.get(img.path).length!==img.bytes)throw Error('FORMAT');const raw=files.get(img.path),ext=img.path.split('.').pop().toLowerCase();const valid=(ext==='webp'&&raw.length>=12&&String.fromCharCode(...raw.subarray(0,4))==='RIFF'&&String.fromCharCode(...raw.subarray(8,12))==='WEBP')||((ext==='jpg'||ext==='jpeg')&&raw.length>=4&&raw[0]===255&&raw[1]===216&&raw[raw.length-2]===255&&raw[raw.length-1]===217)||(ext==='png'&&raw.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>raw[i]===v));if(!valid)throw Error('FORMAT');if(m.scope==='common')await checkPhotoHash(data.recipes.find(x=>x.id===img.id),{data:raw});ids.add(img.id);paths.add(img.path)}
    if(m.familyVersion!==undefined){
      if(m.familyVersion!==1||!Array.isArray(m.familyImages))throw Error('FORMAT');
      const name=m.scope==='common'?'Kuchtik_Familiengeschichte.json':'Kuchtik_Meine_Kochnotizen.json';
      if(!m.files.includes(name)||!files.has(name))throw Error('FORMAT');
      const f=json(name);if(f.version!==1)throw Error('FORMAT');
      if(m.scope==='private'){
        if(m.familyImages.length||!Array.isArray(f.notes)||!f.notes.every(n=>['common','private'].includes(n.scope)&&typeof n.id==='string'&&typeof n.text==='string'&&Number.isFinite(n.updated)))throw Error('FORMAT');
      }else{
        if(!Array.isArray(f.records)||new Set(f.records.map(r=>r.id)).size!==f.records.length||!f.records.every(r=>data.recipes.some(x=>x.id===r.id)&&Array.isArray(r.comments)&&r.comments.every(c=>typeof c.text==='string'&&typeof c.author==='string'&&Number.isFinite(c.created))&&(!r.history||typeof r.history.fields==='object'&&typeof r.history.hasPhoto==='boolean'&&Number.isFinite(r.history.updated))))throw Error('FORMAT');
        const expected=f.records.filter(r=>r.history?.hasPhoto).map(r=>r.id),seen=new Set();
        if(expected.length!==m.familyImages.length)throw Error('FORMAT');
        for(const img of m.familyImages){const raw=files.get(img.path);if(!expected.includes(img.id)||seen.has(img.id)||img.path!=='Familiengeschichte/'+img.id+'.jpg'||!m.files.includes(img.path)||!raw||raw.length!==img.bytes||raw.length<4||raw[0]!==255||raw[1]!==216||raw[raw.length-2]!==255||raw[raw.length-1]!==217)throw Error('FORMAT');seen.add(img.id)}
      }
    }
    return {recipes:m.recipes,images:m.images.length,scope:m.scope,created:m.created};
  }
  function view(){
    const p=k2Base(k2L('Sicherung & Export','Záloha a export'));
    p.append(k2Button(k2L('Zurück zu Mein Bereich','Zpět do Mého prostoru'),()=>k2Show('dashboard')));
    const note=el('p',k2L('ZIP enthält Originalrezepte, Bilder und ein offline lesbares Kochbuch – im gemeinsamen Export auch Familiengeschichten und Kommentare, im privaten ZIP zusätzlich deine Kochnotizen. PDF verwendet die gewählte Sprache.','ZIP obsahuje původní recepty, obrázky a kuchařku pro čtení offline – ve společném exportu i rodinné příběhy a komentáře, v soukromém ZIP i tvé poznámky. PDF používá zvolený jazyk.'),'k2-small');
    p.append(note);const status=el('p','','k2-small');status.setAttribute('role','status');status.setAttribute('aria-live','polite');const buttons=[];
    const job=async(scope,kind)=>{if(k2Busy)return;k2Busy=true;buttons.forEach(b=>b.disabled=true);try{await perform(scope,kind,msg=>{status.textContent=msg})}finally{k2Busy=false;buttons.forEach(b=>b.disabled=false)}};
    function card(scope,title){
      const box=el('div',undefined,'k2-card');box.append(el('h2',title));
      for(const [kind,de,cs] of [['zip','ZIP-Sicherung herunterladen','Stáhnout zálohu ZIP'],['pdf','Kochbuch drucken / PDF','Tisk kuchařky / PDF']]){
        const b=k2Button(k2L(de,cs),()=>job(scope,kind),kind==='zip'?'primary':'');buttons.push(b);box.append(b);
      }p.append(box);
    }
    card('common',k2L('Gemeinsames Kochbuch','Společná kuchařka'));if(k2User?.role!=='reader')card('private',k2L('Meine privaten Rezepte & Kochnotizen','Moje soukromé recepty a poznámky'));
    const box=el('div',undefined,'k2-card'),input=el('input');input.type='file';input.accept='.zip,application/zip';input.hidden=true;
    const verify=k2Button(k2L('Sicherung prüfen (ZIP)','Zkontrolovat zálohu (ZIP)'),()=>input.click());buttons.push(verify);box.append(el('h2',k2L('Wiederherstellung vorbereiten','Příprava obnovy')),el('p',k2L('Prüft eine Kuchtík-ZIP-Datei ohne Daten zu verändern. Die Wiederherstellung erfolgt separat durch den Administrator.','Ověří ZIP Kuchtík bez změny dat. Obnovu provede správce samostatně.'),'k2-small'),input,verify);p.append(box,status);
    input.onchange=async()=>{const f=input.files[0];if(!f||k2Busy)return;k2Busy=true;buttons.forEach(b=>b.disabled=true);try{status.textContent=k2L('Sicherung wird geprüft …','Kontrola zálohy …');const x=await check(f);status.textContent=k2L('Sicherung gültig: ','Záloha platná: ')+x.recipes+k2L(' Rezepte, ',' receptů, ')+x.images+k2L(' Bilder. Keine Daten verändert.',' obrázků. Žádná data nebyla změněna.')}catch(e){status.textContent=k2L('Sicherung ungültig oder unvollständig. Keine Daten verändert.','Záloha neplatná nebo neúplná. Žádná data nebyla změněna.')}finally{input.value='';k2Busy=false;buttons.forEach(b=>b.disabled=false)}};
  }
  async function single(entry,view){
    if(k2Busy)return;k2Busy=true;const lang=language,s=passport(),L=(de,cs)=>tr(lang,de,cs);let w;
    try{
      w=openPrint(lang);entry.current=true;
      if(entry.scope==='common'){
        entry.quantities=Object.fromEntries(shopSnapshot.map(ref=>[ref.ing.id,{quantity:ref.quantity.textContent,name:ref.labelText.textContent,note:ref.noteEl?.textContent}]));
        if(Object.values(entry.quantities).some(i=>i.quantity==='—'||!i.quantity))throw Error('INVALID');
        entry.meta=view.querySelector('.meta')?.textContent?Array.from(view.querySelector('.meta').children,x=>x.textContent).join(' · '):'';
        if(entry.recipe.calculator?.type!=='jusStages'){const ol=view.querySelector('ol');if(ol)entry.steps=Array.from(ol.children,x=>({[lang]:x.textContent}))}
      }else{
        const r=entry.recipe,b=r.ingredients.find(i=>i.id===r.baseIngredient),n=Number(k2PreviewState.amount)/b.amount;if(!Number.isFinite(n)||n<=0)throw Error('INVALID');
        entry.quantities=Object.fromEntries(r.ingredients.map(i=>[i.id,{quantity:(i.amount*n).toLocaleString(lang==='cs'?'cs-CZ':'de-DE',{maximumFractionDigits:2})+' '+ui[lang].units[i.unit]}]));
        entry.meta=r.minutes+' '+L('Min.','min')+' · '+L('Hauptzutat: ','Hlavní surovina: ')+k2PreviewState.amount+' '+b.unit;
      }
      const {results,failures}=await photos([entry],s,()=>{},false);still(s);
      if(!w||w.closed)throw Error('POPUP');w.document.open();w.document.write(bookHtml([entry],lang,results,{single:true,missing:failures}));w.document.close();
      k2Status(L('Druckansicht bereit.','Tisk je připraven.'));
    }catch(e){const msg=e.message==='POPUP'?L('Bitte Pop-ups erlauben.','Povol vyskakovací okna.'):errorText(e,lang);statusPrint(w,msg);k2Status(msg)}finally{k2Busy=false}
  }
  function publicButton(r,view){if(!k2User)return;const b=k2Button(k2L('Rezept drucken / PDF','Tisk receptu / PDF'),()=>single(commonEntry(r),view));const meta=view.querySelector('.meta');if(meta)meta.after(b);else view.append(b)}
  function privateButton(r,p){p.append(k2Button(k2L('Rezept drucken / PDF','Tisk receptu / PDF'),()=>single(privateEntry(r),p)))}
  return {view,publicButton,privateButton,zip,unzip,check,bookHtml};
})();
