/* Kuchtík 2.2.12 – cooking mode. No backend changes or external dependencies. */
const k2Cook = (() => {
  'use strict';
  const fallback=(v,lang)=>typeof v==='string'?v:v?.[lang]||v?.de||v?.cs||'';
  const L=(de,cs)=>language==='cs'?cs:de;
  const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
  const b=(txt,fn,cls='')=>{const n=make('button','kc-button '+cls,txt);n.type='button';n.onclick=fn;return n};
  const css=`
  .kc-dialog{box-sizing:border-box;position:fixed;inset:0;width:min(820px,100%);height:100vh;height:100dvh;max-width:100%;max-height:100%;margin:auto;padding:0;border:1px solid #c9b797;background:#fcf9f0;color:#25301f;z-index:2000;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;overflow:hidden}
  .kc-dialog::backdrop{background:#292217bb}
  .kc-dialog.kc-fallback{display:block;box-shadow:0 0 0 100vmax #292217bb}
  .kc-dialog *{box-sizing:border-box}
  .kc-frame{height:100%;display:flex;flex-direction:column;min-height:0;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)}
  .kc-head{display:block;position:relative;margin:0;padding:12px clamp(14px,4vw,25px) 9px;border-bottom:1px solid #d8cab6;background:#f8eed9;flex-shrink:0}
  .kc-head:after,.kc-head h1:after,.kc-footer:after{content:none!important;display:none!important}
  .kc-top,.kc-row,.kc-tabs,.kc-nav,.kc-timer-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .kc-top{justify-content:space-between}
  .kc-brand{font:bold italic 1.15rem Georgia,serif;color:#384c31}
  .kc-head h1{font:bold clamp(1.25rem,3.8vw,1.8rem)/1.18 Georgia,serif;margin:7px 0 3px;color:#384c31;letter-spacing:normal;overflow-wrap:anywhere}
  .kc-meta,.kc-stage,.kc-help,.kc-status{font-size:.84rem;color:#615b4d;margin:4px 0}
  .kc-button{min-height:46px;padding:10px 16px;font:600 1rem/1.2 system-ui,sans-serif;border:1px solid #8b7857;border-radius:8px;background:#fff2d6;color:#384c31;cursor:pointer;touch-action:manipulation}
  .kc-button.primary,.kc-button[aria-pressed=true]{background:#384c31;color:#fff;border-color:#384c31}
  .kc-button:disabled{opacity:.42;cursor:default}
  .kc-button:focus-visible,.kc-dialog input:focus-visible,.kc-dialog summary:focus-visible{outline:3px solid #945732;outline-offset:2px}
  .kc-close{min-width:48px;min-height:48px;font-size:1.55rem;padding:6px 12px}
  .kc-lang{min-width:46px;padding:8px 10px}
  .kc-progress-line{display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px;font-size:.92rem;font-weight:650}
  .kc-progress{display:block;width:100%;height:8px;margin:6px 0 8px;accent-color:#536749;border:0;border-radius:12px;overflow:hidden}
  .kc-tabs .kc-button{flex:1}
  .kc-body{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:clamp(16px,4vw,30px);scrollbar-width:thin}
  .kc-step{font:600 clamp(1.35rem,4.8vw,2.2rem)/1.43 Georgia,serif;margin:13px 0 26px;overflow-wrap:anywhere}
  .kc-stage{color:#945732;font-weight:700;font-size:1.02rem}
  .kc-subhead{font:bold 1.2rem Georgia,serif;color:#384c31;margin:16px 0 10px}
  .kc-list{display:grid;gap:6px}
  .kc-check{display:grid;grid-template-columns:30px minmax(0,1fr) auto;align-items:center;gap:12px;min-height:60px;padding:10px 6px;border-bottom:1px solid #d8cab6;cursor:pointer;font-size:1.04rem;touch-action:manipulation}
  .kc-check input{width:26px;height:26px;margin:0;accent-color:#536749}
  .kc-check small{display:block;font-size:.8rem;color:#635c4b;margin-top:3px}
  .kc-quantity{text-align:right;font-weight:700;max-width:10rem;overflow-wrap:anywhere}
  .kc-check.done .kc-name,.kc-check.done .kc-quantity{text-decoration:line-through;color:#66695d}
  .kc-footer{flex-shrink:0;padding:8px clamp(12px,4vw,25px) 10px;background:#f8eed9;border-top:1px solid #d8cab6;max-height:57%;overflow:auto}
  .kc-nav .kc-button{flex:1;min-height:52px;font-size:1.04rem}
  .kc-timer{margin:0 0 8px;padding:8px 10px;border:1px solid #c9b797;border-radius:8px;background:#fff8e9}
  .kc-timer summary{display:flex;align-items:center;justify-content:space-between;list-style:none;gap:8px;cursor:pointer;min-height:34px;font-weight:700}
  .kc-timer summary::-webkit-details-marker{display:none}
  .kc-clock{font:700 1.55rem/1 ui-monospace,monospace;font-variant-numeric:tabular-nums;color:#384c31}
  .kc-timer.kc-alarm{border:3px solid #945732;background:#fff0c7}
  .kc-input{display:flex;flex-direction:column;gap:3px;font-size:.82rem;flex:1;min-width:85px}
  .kc-input input{font:600 1.05rem system-ui;min-height:44px;width:100%;padding:7px;background:white;border:1px solid #8b7857;border-radius:6px;color:#25301f}
  .kc-timer-controls .kc-button{flex:1}
  .kc-timer-body{padding-top:8px;display:grid;gap:8px}
  .kc-wake{display:flex;align-items:center;gap:8px;margin-top:6px;font-size:.82rem}
  .kc-wake input{width:20px;height:20px;accent-color:#536749;flex-shrink:0}
  .kc-wake-note{color:#615b4d;font-size:.76rem;margin:2px 0 0}
  .kc-tips{margin:18px 0;color:#51412c}
  .kc-tips summary{cursor:pointer;min-height:38px;font-weight:650}
  .kc-tips li{margin:7px 0}
  .kc-entry{margin:7px 5px 8px 0}
  @media(max-width:480px){.kc-dialog{border:0}.kc-head{padding:8px 12px}.kc-brand{font-size:1rem}.kc-top{gap:4px}.kc-lang{min-height:42px;padding:6px 8px}.kc-close{min-height:42px;min-width:42px}.kc-body{padding:14px}.kc-footer{padding:7px 12px 9px}.kc-check{gap:7px}.kc-quantity{max-width:7rem}.kc-step{font-size:clamp(1.35rem,5.5vw,1.9rem)}}
  `;
  let session=null;
  function installStyle(){if(document.getElementById('k2-cook-style'))return;const s=make('style');s.id='k2-cook-style';s.textContent=css;document.head.append(s)}
  function timerModel(now=()=>Date.now()){
    let duration=600,remaining=600,deadline=null,expired=false;
    const value=()=>deadline===null?remaining:Math.max(0,Math.ceil((deadline-now())/1000));
    return {
      get duration(){return duration},get running(){return deadline!==null},get expired(){return expired},
      value,
      set(seconds){if(deadline!==null||!Number.isInteger(seconds)||seconds<1||seconds>359999)return false;duration=remaining=seconds;expired=false;return true},
      start(){if(deadline!==null)return false;if(remaining<=0)remaining=duration;deadline=now()+remaining*1000;expired=false;return true},
      pause(){if(deadline===null)return false;remaining=value();deadline=null;if(remaining===0)expired=true;return true},
      reset(){deadline=null;remaining=duration;expired=false},
      tick(){if(deadline!==null&&value()===0){deadline=null;remaining=0;expired=true;return true}return false}
    }
  }
  const clockString=seconds=>{const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;return (h?String(h).padStart(2,'0')+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')};
  function validSession(s){return session===s&&k2Generation===s.generation&&!!k2User}
  function releaseWake(s){
    s.wakeSerial++;const old=s.wake;s.wake=null;
    if(old)try{Promise.resolve(old.release()).catch(()=>{})}catch(e){}
  }
  function wakeMessage(s,txt){if(validSession(s)&&s.wakeNote)s.wakeNote.textContent=txt}
  async function wakeRequest(s){
    if(!validSession(s)||!s.keepAwake||document.visibilityState==='hidden')return;
    if(s.wake&&!s.wake.released)return;
    if(!navigator.wakeLock?.request){wakeMessage(s,L('Bildschirm-Wachhalten wird von diesem Browser nicht unterstützt.','Tento prohlížeč nepodporuje udržení zapnuté obrazovky.'));return}
    const serial=++s.wakeSerial;
    try{
      const lock=await navigator.wakeLock.request('screen');
      if(!validSession(s)||!s.keepAwake||serial!==s.wakeSerial){await lock.release();return}
      s.wake=lock;wakeMessage(s,L('Bildschirm bleibt eingeschaltet, solange möglich.','Obrazovka zůstane zapnutá, pokud to zařízení umožní.'));
      lock.addEventListener('release',()=>{if(s.wake===lock){s.wake=null;wakeMessage(s,L('Wachhalten unterbrochen; bei Rückkehr wird es erneut versucht.','Udržení obrazovky přerušeno; po návratu proběhne nový pokus.'))}});
    }catch(e){if(serial===s.wakeSerial)wakeMessage(s,L('Bildschirm-Wachhalten momentan nicht verfügbar.','Udržení obrazovky momentálně není dostupné.'))}
  }
  function unlockAudio(s){
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      if(!s.audio)s.audio=new Audio();
      if(s.audio.state==='suspended')Promise.resolve(s.audio.resume()).catch(()=>{});
    }catch(e){}
  }
  function alarm(s){
    if(!validSession(s))return;
    if(s.sound){
      try{const a=s.audio;if(a&&a.state==='running'){[0,.35,.7].forEach(t=>{const o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.value=880;g.gain.setValueAtTime(.0001,a.currentTime+t);g.gain.exponentialRampToValueAtTime(.18,a.currentTime+t+.025);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+t+.24);o.connect(g);g.connect(a.destination);o.start(a.currentTime+t);o.stop(a.currentTime+t+.26)})}}catch(e){}
      try{navigator.vibrate?.([180,80,180])}catch(e){}
    }
    s.details.open=true;
  }
  function stageInfo(r){
    const stages=r.calculator?.type==='jusStages'?r.calculator.stages:[];
    const out=[];let offset=0;
    for(const [index,stage] of stages.entries()){
      for(let i=0;i<stage.stepCount;i++)out[offset+i]={index:index+1,title:fallback(stage.title,language),extra:i===0?(stage.extra||[]).map(x=>fallback(x,language)):[]};
      offset+=stage.stepCount;
    }return out;
  }
  function capturePublic(r,view){
    if(!k2User||current()!==r.id)throw Error('ROUTE');
    const refs=shopSnapshot;
    if(refs.length!==r.ingredients.length||refs.some(x=>!x.quantity?.textContent||x.quantity.textContent.trim()==='—'||!x.shop))throw Error('AMOUNT');
    const ingredients=refs.map(x=>({id:x.ing.id,stage:x.ing.stage||0,name:x.labelText.textContent,quantity:x.quantity.textContent,note:x.noteEl?.textContent||''}));
    const steps=Array.from(view.querySelectorAll('ol')).flatMap(ol=>Array.from(ol.children,li=>li.textContent.trim())).filter(Boolean);
    if(steps.length!==r.steps.length)throw Error('STEPS');
    const meta=Array.from(view.querySelector('.meta')?.children||[],x=>x.textContent).filter(x=>x&&x!==r.id).join(' · ');
    const state=stateByRecipe.get(r.id);if(!state?.checked)throw Error('STATE');
    return {title:fallback(r.title,language),ingredients,steps,meta,stages:stageInfo(r),tips:Array.from(view.querySelectorAll('.tips li'),x=>x.textContent),checked:state.checked};
  }
  function capturePrivate(w){
    if(!k2User||k2Mode!=='preview'||k2PreviewState?.recipe.id!==w.id)throw Error('ROUTE');
    const r=w.recipe,base=r.ingredients.find(i=>i.id===r.baseIngredient),n=Number(k2PreviewState.amount),f=n/base.amount;
    if(!Number.isFinite(f)||f<=0||!Number.isFinite(n))throw Error('AMOUNT');
    const nf=n=>Number(n.toFixed(2)).toLocaleString(language==='cs'?'cs-CZ':'de-DE',{maximumFractionDigits:2});
    const ingredients=r.ingredients.map(i=>({id:i.id,stage:i.stage||0,name:fallback(i.name,language),quantity:nf(i.amount*f)+' '+ui[language].units[i.unit],note:fallback(i.note,language)}));
    if(!k2PreviewState.cookChecked)k2PreviewState.cookChecked=new Set();
    return {title:fallback(r.title,language),ingredients,steps:r.steps.map(x=>fallback(x,language)),meta:L('Hauptzutat: ','Hlavní surovina: ')+nf(n)+' '+base.unit,stages:stageInfo(r),tips:(r.tips||[]).map(x=>fallback(x,language)),checked:k2PreviewState.cookChecked};
  }
  function currentCapture(s){
    if(!validSession(s))throw Error('AUTH');
    if(s.scope==='public'){
      const r=recipes.find(x=>x.id===s.id);
      if(!r||JSON.stringify([r.ingredients,r.steps,r.calculator])!==s.fingerprint)throw Error('CHANGED');
      return capturePublic(r,byId('recipe'));
    }
    const w=k2PreviewState?.recipe;if(!w||w.id!==s.id||JSON.stringify([w.recipe.ingredients,w.recipe.steps,w.recipe.calculator])!==s.fingerprint)throw Error('CHANGED');
    return capturePrivate(w);
  }
  function setChecked(s,id,value){
    if(!validSession(s))return;
    if(value)s.data.checked.add(id);else s.data.checked.delete(id);
    if(s.scope==='public'&&current()===s.id){
      const live=stateByRecipe.get(s.id)?.checked;
      if(live){if(value)live.add(id);else live.delete(id)}
      const ref=shopSnapshot.find(x=>x.ing.id===id);
      const checkbox=ref?.labelText.parentElement?.parentElement?.querySelector('input[type="checkbox"]');
      if(checkbox)checkbox.checked=value;
    }
  }
  function setLanguage(s,next){
    if(!validSession(s)||next===language)return;
    const old=language;
    const redraw=lang=>{language=lang;render();k2Account.textContent=k2L('Mein Bereich','Můj prostor');k2RefreshLabel();if(k2Mode!=='book')k2Render()};
    try{
      // Re-render the original recipe with the existing calculator state; never rescale the printed quantities.
      currentCapture(s);redraw(next);s.data=currentCapture(s);build(s);s.quit.focus();
    }catch(e){
      try{redraw(old);s.data=currentCapture(s);build(s)}catch(_){}
      if(validSession(s))s.notice.textContent=L('Rezept wurde aktualisiert. Kochmodus bitte neu öffnen.','Recept byl aktualizován. Otevři režim vaření znovu.');
    }
  }
  function timerRefresh(s){
    if(!validSession(s))return;
    if(s.timer.tick())alarm(s);
    const t=s.timer;const currentClock=clockString(t.value());
    if(s.clock.textContent!==currentClock)s.clock.textContent=currentClock;
    const status=s.timerError?L('Gültige Zeit eingeben.','Zadej platný čas.'):t.expired?L('Zeit abgelaufen!','Čas vypršel!'):t.running?L('Timer läuft','Časovač běží'):'';if(s.timerStatus.textContent!==status)s.timerStatus.textContent=status;
    s.details.classList.toggle('kc-alarm',t.expired);
    s.startTimer.textContent=t.running?L('Pause','Pauza'):t.value()===0?L('Neu starten','Spustit znovu'):t.value()<t.duration?L('Fortsetzen','Pokračovat'):L('Start','Spustit');
    s.min.disabled=s.sec.disabled=t.running||(!t.expired&&t.value()<t.duration);
    for(const p of s.presets)p.disabled=t.running;
  }
  function paintStep(s){
    if(!validSession(s))return;
    const d=s.data,total=d.steps.length,done=d.ingredients.filter(i=>d.checked.has(i.id)).length;
    s.progressText.textContent=L('Schritt ','Krok ')+(s.step+1)+' / '+total;
    s.progress.max=total;s.progress.value=s.step+1;
    s.ingredientTab.textContent=L('Zutaten','Suroviny')+' ('+done+'/'+d.ingredients.length+')';
    s.stepTab.setAttribute('aria-pressed',String(s.view==='steps'));s.ingredientTab.setAttribute('aria-pressed',String(s.view==='ingredients'));
    s.prev.disabled=s.step===0;
    s.next.textContent=s.step===total-1?L('Fertig ✓','Hotovo ✓'):L('Weiter →','Dále →');
    s.body.replaceChildren();
    s.nav.hidden=s.view!=='steps';
    if(s.view==='steps'){
      const stage=d.stages[s.step];
      if(stage){s.body.append(make('p','kc-stage',stage.title));if(stage.extra.length){const extra=make('ul','kc-help');stage.extra.forEach(x=>extra.append(make('li','',x)));s.body.append(extra)}}
      const step=make('p','kc-step',d.steps[s.step]);step.id='kc-current-step';step.tabIndex=-1;s.body.append(step);
      if(d.tips.length){const det=make('details','kc-tips'),sum=make('summary','',L('Kochtipps','Tipy k vaření')),ul=make('ul');d.tips.forEach(t=>ul.append(make('li','',t)));det.append(sum,ul);s.body.append(det)}
    }else{
      const list=make('div','kc-list');let previous=0;
      for(const i of d.ingredients){
        if(i.stage&&i.stage!==previous){const stage=d.stages.find(x=>x?.index===i.stage);if(stage)list.append(make('h2','kc-subhead',stage.title));previous=i.stage}
        const label=make('label','kc-check'),check=make('input'),name=make('span','kc-name',i.name),qty=make('span','kc-quantity',i.quantity);
        check.type='checkbox';check.checked=d.checked.has(i.id);label.classList.toggle('done',check.checked);
        if(i.note)name.append(make('small','',i.note));
        check.onchange=()=>{setChecked(s,i.id,check.checked);label.classList.toggle('done',check.checked);s.ingredientTab.textContent=L('Zutaten','Suroviny')+' ('+d.ingredients.filter(x=>d.checked.has(x.id)).length+'/'+d.ingredients.length+')'};
        label.append(check,name,qty);list.append(label);
      }
      s.body.append(list);
    }
    s.body.scrollTop=0;
  }
  function makeTimer(s){
    const det=make('details','kc-timer');s.details=det;det.open=s.timerOpen||false;
    det.ontoggle=()=>{s.timerOpen=det.open};
    const sum=make('summary',''),name=make('span','',L('Küchentimer ▾','Kuchyňská minutka ▾'));s.clock=make('span','kc-clock',clockString(s.timer.value()));sum.append(name,s.clock);det.append(sum);
    const body=make('div','kc-timer-body'),presets=make('div','kc-row');s.presets=[];const fields=make('div','kc-row');
    const field=(title,max,value)=>{const label=make('label','kc-input',title),i=make('input');i.type='number';i.inputMode='numeric';i.min='0';i.max=String(max);i.step='1';i.value=String(value);label.append(i);fields.append(label);return i};
    s.min=field(L('Minuten','Minuty'),5999,Math.floor(s.timer.duration/60));s.sec=field(L('Sekunden','Sekundy'),59,s.timer.duration%60);
    const sync=()=>{const min=Number(s.min.value),sec=Number(s.sec.value);if(s.min.value===''||s.sec.value===''||!Number.isInteger(min)||!Number.isInteger(sec)||min<0||min>5999||sec<0||sec>59||!s.timer.set(min*60+sec)){s.timerError=true;timerRefresh(s);return false}s.timerError=false;timerRefresh(s);return true};
    s.min.onchange=s.sec.onchange=sync;
    for(const min of [1,5,10,15]){const n=b(min+' '+L('Min.','min'),()=>{if(s.timer.running)return;s.timer.set(min*60);s.timerError=false;s.min.value=String(min);s.sec.value='0';timerRefresh(s)});s.presets.push(n);presets.append(n)}
    const controls=make('div','kc-timer-controls');
    s.startTimer=b(L('Start','Spustit'),()=>{
      if(s.timer.running)s.timer.pause();
      else{if(s.timer.value()===s.timer.duration||s.timer.expired){if(!sync())return}if(s.sound)unlockAudio(s);s.timer.start()}
      timerRefresh(s)
    },'primary');
    const reset=b(L('Reset','Vynulovat'),()=>{s.timer.reset();s.timerError=false;s.min.value=String(Math.floor(s.timer.duration/60));s.sec.value=String(s.timer.duration%60);timerRefresh(s)});
    controls.append(s.startTimer,reset);
    s.timerStatus=make('p','kc-status');s.timerStatus.setAttribute('role','status');
    const sound=make('label','kc-wake'),toggle=make('input');toggle.type='checkbox';toggle.checked=s.sound;toggle.onchange=()=>{s.sound=toggle.checked;if(s.sound)unlockAudio(s)};sound.append(toggle,make('span','',L('Signalton bei Ablauf','Zvuk při vypršení času')));
    body.append(presets,fields,controls,s.timerStatus,sound,make('p','kc-help',L('Bei gesperrtem Bildschirm oder im Hintergrund kann das Signal verspätet sein.','Při zamčené obrazovce nebo na pozadí může být signál opožděný.')));det.append(body);return det;
  }
  function build(s){
    if(!validSession(s))return;
    const frame=make('div','kc-frame'),head=make('header','kc-head'),top=make('div','kc-top'),brand=make('span','kc-brand','Kuchtík · '+L('Kochmodus','Režim vaření')),actions=make('div','kc-row');
    for(const lang of ['de','cs']){const button=b(lang==='de'?'DE':'CZ',()=>setLanguage(s,lang),'kc-lang');button.setAttribute('aria-pressed',String(language===lang));button.setAttribute('aria-label',lang==='de'?'Deutsch':'Česky');actions.append(button)}
    const quit=b('×',()=>close(false),'kc-close');quit.setAttribute('aria-label',L('Kochmodus schließen','Zavřít režim vaření'));s.quit=quit;actions.append(quit);top.append(brand,actions);
    const title=make('h1','',s.data.title);title.id='kc-title';const meta=make('p','kc-meta',s.data.meta);
    const line=make('div','kc-progress-line');s.progressText=make('span');line.append(s.progressText);
    s.progress=make('progress','kc-progress');s.progress.setAttribute('aria-label',L('Fortschritt','Postup'));
    const tabs=make('div','kc-tabs');
    s.stepTab=b(L('Arbeitsschritt','Krok přípravy'),()=>{s.view='steps';paintStep(s)});s.ingredientTab=b(L('Zutaten','Suroviny'),()=>{s.view='ingredients';paintStep(s)});tabs.append(s.stepTab,s.ingredientTab);
    s.notice=make('p','kc-status');s.notice.setAttribute('role','status');head.append(top,title,meta,line,s.progress,tabs,s.notice);
    s.body=make('main','kc-body');s.body.setAttribute('aria-live','polite');
    const footer=make('footer','kc-footer'),timer=makeTimer(s);s.nav=make('div','kc-nav');
    s.prev=b(L('← Zurück','← Zpět'),()=>{if(s.step>0){s.step--;paintStep(s);s.body.querySelector('.kc-step')?.focus()}});
    s.next=b(L('Weiter →','Dále →'),()=>{if(s.step<s.data.steps.length-1){s.step++;paintStep(s);s.body.querySelector('.kc-step')?.focus()}else{close(false)}},'primary');s.nav.append(s.prev,s.next);
    const wake=make('label','kc-wake'),check=make('input');check.type='checkbox';check.checked=s.keepAwake;check.onchange=()=>{s.keepAwake=check.checked;if(s.keepAwake)void wakeRequest(s);else{releaseWake(s);wakeMessage(s,L('Bildschirm-Wachhalten deaktiviert.','Udržení obrazovky vypnuto.'))}};wake.append(check,make('span','',L('Bildschirm eingeschaltet lassen','Nechat obrazovku zapnutou')));
    s.wakeNote=make('p','kc-wake-note',s.wake&&!s.wake.released?L('Bildschirm wird wachgehalten.','Obrazovka zůstává zapnutá.'):s.keepAwake?L('Bildschirm-Wachhalten je nach Gerät verfügbar.','Udržení obrazovky závisí na zařízení.'):L('Bildschirm-Wachhalten deaktiviert.','Udržení obrazovky vypnuto.'));
    footer.append(timer,s.nav,wake,s.wakeNote);frame.append(head,s.body,footer);s.dialog.replaceChildren(frame);
    paintStep(s);timerRefresh(s);
  }
  function close(force=false){
    const s=session;if(!s)return true;
    if(!force&&s.timer.running&&!confirm(L('Kochmodus beenden? Der laufende Timer wird gestoppt.','Ukončit režim vaření? Běžící časovač se zastaví.')))return false;
    session=null;clearInterval(s.interval);releaseWake(s);try{navigator.vibrate?.(0)}catch(e){}
    if(s.audio)try{Promise.resolve(s.audio.close()).catch(()=>{})}catch(e){}
    document.removeEventListener('visibilitychange',s.visibility);document.removeEventListener('keydown',s.keydown);window.removeEventListener('hashchange',s.hashchange);window.removeEventListener('pagehide',s.pagehide);
    document.body.style.overflow=s.oldOverflow;
    if(s.fallbackRoot)s.fallbackRoot.inert=s.oldInert;
    if(s.dialog.open)try{s.dialog.close()}catch(e){}
    s.dialog.remove();if(!force&&s.back?.isConnected)s.back.focus();return true;
  }
  function open(scope,wrapped,view,trigger){
    if(session||!k2User)return;
    try{
      const r=scope==='public'?wrapped:wrapped.recipe,id=wrapped.id;
      const data=scope==='public'?capturePublic(r,view):capturePrivate(wrapped);
      if(!data.steps.length||!data.ingredients.length)throw Error('STEPS');
      installStyle();
      const dialog=make('dialog','kc-dialog');dialog.setAttribute('aria-labelledby','kc-title');dialog.setAttribute('aria-modal','true');
      const s={scope,id,generation:k2Generation,fingerprint:JSON.stringify([r.ingredients,r.steps,r.calculator]),data,step:0,view:'steps',timer:timerModel(),timerOpen:false,sound:true,keepAwake:true,wake:null,wakeSerial:0,dialog,back:trigger,oldOverflow:document.body.style.overflow};
      session=s;s.visibility=()=>{if(!validSession(s)){close(true);return}if(document.visibilityState==='visible'){timerRefresh(s);if(s.keepAwake)void wakeRequest(s)}else releaseWake(s)};
      s.pagehide=()=>close(true);
      s.hashchange=()=>{if(session===s&&(scope==='public'?current()!==id:k2Mode!=='preview'||k2PreviewState?.recipe.id!==id))close(true)};
      s.keydown=e=>{
        if(!validSession(s))return;
        if(e.key==='Escape'){e.preventDefault();close(false)}
        if(e.key==='Tab'&&s.fallbackRoot){const focusable=Array.from(s.dialog.querySelectorAll('button:not(:disabled),input:not(:disabled),summary,[tabindex="0"]')).filter(x=>x.offsetParent!==null);if(focusable.length){const first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}}
      };
      dialog.addEventListener('cancel',e=>{e.preventDefault();close(false)});
      dialog.addEventListener('close',()=>{if(session===s)close(true)});
      document.body.append(dialog);document.body.style.overflow='hidden';build(s);
      try{dialog.showModal()}catch(e){dialog.classList.add('kc-fallback');dialog.setAttribute('open','');dialog.setAttribute('role','dialog');s.fallbackRoot=byId('book');if(s.fallbackRoot){s.oldInert=s.fallbackRoot.inert;s.fallbackRoot.inert=true}}
      s.quit.focus();document.addEventListener('visibilitychange',s.visibility);document.addEventListener('keydown',s.keydown);window.addEventListener('hashchange',s.hashchange);window.addEventListener('pagehide',s.pagehide);
      s.interval=setInterval(()=>{if(!validSession(s))close(true);else timerRefresh(s)},250);
      void wakeRequest(s);
    }catch(e){if(session)close(true);k2Status(L('Kochmodus konnte nicht geöffnet werden. Bitte gültige Mengen einstellen.','Režim vaření nelze otevřít. Zkontroluj množství.'))}
  }
  function publicButton(r,view){
    if(!k2User)return;const button=k2Button(L('Kochmodus starten','Spustit režim vaření'),()=>open('public',r,view,button),'primary');button.classList.add('kc-entry');
    const meta=view.querySelector('.meta');if(meta)meta.after(button);else view.prepend(button);
  }
  function privateButton(w,p){
    if(!k2User)return;const button=k2Button(L('Kochmodus starten','Spustit režim vaření'),()=>open('private',w,p,button),'primary');button.classList.add('kc-entry');
    const back=p.querySelector('button');if(back)back.after(button);else p.prepend(button);
  }
  return {publicButton,privateButton,close,timerModel,clockString,capturePublic,capturePrivate};
})();
