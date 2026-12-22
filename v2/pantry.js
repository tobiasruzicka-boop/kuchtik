/* Kuchtík 2.2.14 – local, bilingual pantry search. No new API or storage. */
const k2Pantry=(()=>{
 'use strict';
 const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();
 const names=i=>[i?.name?.de,i?.name?.cs].filter(Boolean);
 const tr=(de,cs)=>k2L(de,cs);
 const locName=i=>i?.name?.[language]||i?.name?.de||i?.name?.cs||'';
 // Patterns operate on complete normalized words; special forms precede generic groups.
 const definitions=[
 ['sauerkraut','Sauerkraut','Kysané zelí','sauerkraut|kysane zeli|kvasene zeli'],
 ['cabbage','Weißkohl','Hlávkové zelí','weisskohl|weisskraut|hlavkove zeli|bile zeli'],
 ['potatoes','Kartoffeln','Brambory','kartoffeln?|salatkartoffeln?|brambor[ay]?'],
 ['onion','Zwiebeln','Cibule','zwiebeln?|cibule'],
 ['garlic','Knoblauch','Česnek','knoblauch|cesnek'],
 ['egg','Eier','Vejce','eier?|vejce|vajick[ao]'],
 ['eggwhite','Eiweiß','Bílek','eiweiss|bilk[yu]|bilek'],
 ['eggyolk','Eigelb','Žloutek','eigelb|zloutk[yu]|zloutek'],
 ['maj','Majoran','Majoránka','majoran|majoranka'],
 ['caraway','Kümmel','Kmín','kummel|kmin'],
 ['salt','Salz','Sůl','salz|sul|soli'],
 ['pepper','Pfeffer','Pepř','pfeffer|pfefferkorner|pepr'],
 ['oil','Pflanzenöl','Rostlinný olej','rapsol|sonnenblumenol|pflanzenol|rostlinny olej|slunecnicovy olej|repkovy olej|ol|olej'],
 ['butter','Butter','Máslo','butter|maslo'],
 ['lard','Schweineschmalz','Sádlo','schweineschmalz|schmalz|veprove sadlo|sadlo'],
 ['water','Wasser','Voda','wasser|voda|vody|trinkwasser|kochwater'],
 ['sugar','Zucker','Cukr','zucker|cukr|krupicovy cukr'],
 ['bacon','Speck','Slanina','speck|bauchspeck|slanina'],
 ['boar','Wildschweinfleisch','Kančí maso','wildschweinfleisch|wildschweinkeule|wildschwein|kanci maso|divocak'],
 ['porkbelly','Schweinebauch','Vepřový bůček','schweinebauch|veprovy bucek|bucek'],
 ['softsausage','Brühwurst / Fleischwurst','Měkký salám','bruhwurst|fleischwurst|mekky salam'],
 ['flour405','Weizenmehl Type 405 / hladká mouka','Hladká mouka (typ 405)','type 405|typ 405|hladka mouka|hladka psenicna mouka|feines weizenmehl'],
 ['flour550','Weizenmehl Type 550','Pšeničná mouka typ 550','type 550|typ 550'],
 ['flourcoarse','Grobes Weizenmehl','Hrubá mouka','grobes weizenmehl|hruba mouka'],
 ['floursemi','Mittelfeines Weizenmehl','Polohrubá mouka','mittelfeines weizenmehl|polohruba mouka'],
 ['milk','Milch','Mléko','milch|vollmilch|mleko|plnotucne mleko'],
 ['sourcream','Saure Sahne','Zakysaná smetana','saure sahne|zakysana smetana'],
 ['cream','Sahne','Smetana','sahne|kochsahne|smetana'],
 ['vinegar','Essig','Ocet','essig|weissweinessig|ocet'],
 ['cucumber','Gewürzgurken','Sterilované okurky','gewurzgurken?|sterilovane okurky|kysela okurka'],
 ['carrot','Karotten','Mrkev','karotten?|mohren?|mrkev'],
 ['dill','Dill','Kopr','dill|kopr'],
 ['chives','Schnittlauch','Pažitka','schnittlauch|pazitka'],
 ['parsley','Petersilie','Petrželová nať','petersilie|petersiliengrun|petersilienstangel|petrzelova nat'],
 ['crumbs','Semmelbrösel','Strouhanka','semmelbrosel|strouhanka'],
 ['yeast','Frische Hefe','Čerstvé droždí','frische hefe|frischhefe|cerstve drozdi'],
 ['powdersugar','Puderzucker','Moučkový cukr','puderzucker|mouckovy cukr'],
 ['vanillasugar','Vanillezucker','Vanilkový cukr','vanillezucker|vanilkovy cukr'],
 ['allspice','Piment','Nové koření','piment|pimentkorner|nove koreni'],
 ['bay','Lorbeer','Bobkový list','lorbeerblatt|lorbeerblatter|lorbeer|bobkovy list'],
 ['paprika','Paprikapulver edelsüß','Sladká mletá paprika','edelsusses paprikapulver|paprikapulver edelsuss|sladka paprika|sladka mleta paprika'],
 ['hotpaprika','Scharfes Paprikapulver','Pálivá paprika','scharfes paprikapulver|paliva paprika']
 ];
 const groups=definitions.map(([key,de,cs,p])=>({key:'g:'+key,name:{de,cs},pattern:new RegExp('(?:^| )(?:'+p+')(?: |$)')}));
 // Avoid treating compound products, distinct flour types and alternatives as equal.
 function groupFor(i){
  const n=names(i).map(norm),both=n.join(' ');
  if(/\b(oder|nebo)\b/.test(both))return null;
  if(/\b(balsamico|geraucherter schweinebauch|uzeny bucek|schweineruckenspeck|backersalz)\b/.test(both))return null;
  if(/\b(pokrmovy tuk|butterschmalz|prepustene maslo|brauner zucker|farinzucker|vanillezucker|vanilkovy cukr|puderzucker|mouckovy cukr|gewurzsalz)\b/.test(both)){
   return groups.find(g=>['g:powdersugar','g:vanillasugar'].includes(g.key)&&n.some(v=>g.pattern.test(v)))||null;
  }
  if(/\b(type 550|typ 550)\b/.test(both))return groups.find(g=>g.key==='g:flour550');
  if(/\b(hruba mouka|grobes weizenmehl)\b/.test(both))return groups.find(g=>g.key==='g:flourcoarse');
  if(/\b(polohruba mouka|mittelfeines weizenmehl)\b/.test(both))return groups.find(g=>g.key==='g:floursemi');
  if(/\b(scharfes paprikapulver|paliva paprika)\b/.test(both))return groups.find(g=>g.key==='g:hotpaprika');
  if(/\b(eiweiss|bilk[yu]|bilek|eigelb|zloutk[yu]|zloutek)\b/.test(both))return groups.find(g=>['g:eggwhite','g:eggyolk'].includes(g.key)&&n.some(v=>g.pattern.test(v)))||null;
  if(/\b(eingelegte mohren|sterilovana mrkev|rote zwiebeln|cervena cibule|knollensellerie|staudensellerie|petersilienwurzel|petrzelovy koren)\b/.test(both))return null;
  return groups.find(g=>n.some(v=>g.pattern.test(v)))||null;
 }
 function identity(i){return groupFor(i)?.key||'n:'+names(i).map(norm).sort().join('|')}
 function catalogue(entries){
  const map=new Map();
  for(const entry of entries)for(const i of entry.recipe.ingredients||[]){
   const key=identity(i),g=groupFor(i);
   if(!map.has(key))map.set(key,{key,name:g?.name||i.name,aliases:new Set()});
   const item=map.get(key);
   for(const name of [...names(i),...names(item)])if(name)item.aliases.add(norm(name));
  }
  return [...map.values()];
 }
 const stapleKeys=new Set(['g:water','g:salt','g:pepper','g:oil']);
 const optional=i=>names(i).some(n=>/\b(optional|volitelne)\b/.test(norm(n)));
 function requirements(entry){
  // Intermediate products made within staged common recipes are not shopping requirements.
  return (entry.recipe.ingredients||[]).filter(i=>!(entry.scope==='common'&&entry.recipe.calculator?.type==='jusStages'&&i.id==='jus2'));
 }
 function rank(entries,selected,staples=false){
  return entries.map(entry=>{
   const required=requirements(entry).filter(i=>!optional(i));
   const keys=new Map();for(const i of required){const key=identity(i);if(!keys.has(key))keys.set(key,[]);keys.get(key).push(i)}
   const available=key=>selected.has(key)||(staples&&stapleKeys.has(key));
   const present=[...keys].filter(([key])=>available(key)),missing=[...keys].filter(([key])=>!available(key));
   const explicit=present.filter(([key])=>selected.has(key)).length;
   return {entry,matched:present.length,total:keys.size,missing:missing.flatMap(([,items])=>items),missingGroups:missing.map(([,items])=>items[0]),explicit,score:keys.size?Math.round(present.length*100/keys.size):0};
  }).filter(x=>x.explicit>0).sort((a,b)=>b.score-a.score||b.explicit-a.explicit||a.missingGroups.length-b.missingGroups.length);
 }
 function suggestions(catalog,q){
  const query=norm(q);if(!query)return [];
  return catalog.map(item=>{const variants=[...item.aliases];return {item,score:variants.includes(query)?0:variants.some(x=>x.startsWith(query))?1:variants.some(x=>x.includes(query))?2:3}}).filter(x=>x.score<3).sort((a,b)=>a.score-b.score||locName(a.item).localeCompare(locName(b.item))).map(x=>x.item);
 }
 let chosen=new Map(),staples=false,query='',opened=null;
 function clear(){chosen.clear();staples=false;query='';opened=null}
 function entries(){
  if(!k2User)return [];
  return [...recipes.map(recipe=>({recipe,scope:'common',id:recipe.id})),...(k2Dash?.recipes||[]).filter(r=>r.recipe?.ingredients?.length).map(record=>({recipe:record.recipe,record,scope:'private',id:record.id}))];
 }
 function open(){if(k2User)k2Show('pantry')}
 function homeButton(){return k2Button('🥬 '+tr('Kühlschrank-Suche','Co mám v lednici?'),open,'pantry-home')}
 function returnButton(scope,id,parent){if(opened?.scope===scope&&opened.id===id&&k2User)parent.append(k2Button('← '+tr('Zur Kühlschrank-Suche','Zpět k hledání podle surovin'),open))}
 function view(){
  const p=k2Base(tr('Was habe ich im Kühlschrank?','Co mám v lednici?'));
  p.append(k2Button(tr('Zum gemeinsamen Kochbuch','Společná kuchařka'),()=>{location.hash=k2Href('');k2Show('book')}));
  p.append(el('p',tr('Wähle vorhandene Zutaten. Wir vergleichen sie mit dem gemeinsamen Kochbuch und deinen privaten Rezepten.','Vyber dostupné suroviny. Porovnáme je se společnou kuchařkou a tvými soukromými recepty.')));
  const all=entries(),cat=catalogue(all),input=k2Field(p,tr('Zutat eingeben (Deutsch oder Tschechisch)','Zadej surovinu (německy nebo česky)'),'search',query);
  input.autocomplete='off';input.maxLength=100;
  const options=el('div',undefined,'pantry-options'),chips=el('div',undefined,'pantry-chips'),setting=el('label',undefined,'pantry-check'),check=el('input');check.type='checkbox';check.checked=staples;setting.append(check,el('span',tr('Wasser, Salz, Pfeffer und Öl als vorhanden annehmen','Předpokládat vodu, sůl, pepř a olej')));
  const results=el('div',undefined,'pantry-results');results.setAttribute('aria-live','polite');
  p.append(options,chips,setting,k2Button(tr('Alle Zutaten zurücksetzen','Vymazat všechny suroviny'),()=>{chosen.clear();staples=false;check.checked=false;input.value=query='';draw();input.focus()}),results);
  function add(item){chosen.set(item.key,item);input.value=query='';draw();input.focus()}
  function drawOptions(){
   options.replaceChildren();if(!query.trim())return;
   const found=suggestions(cat,query).filter(i=>!chosen.has(i.key)).slice(0,12);
   if(!found.length)options.append(el('small',tr('Keine weitere passende Zutat gefunden.','Žádná další odpovídající surovina.')));
   for(const item of found){const other=item.name[language==='cs'?'de':'cs'];options.append(k2Button(locName(item)+(other&&other!==locName(item)?' · '+other:''),()=>add(item)))}
  }
  function drawResults(){
   results.replaceChildren();
   if(!chosen.size){results.append(el('p',tr('Wähle mindestens eine Zutat, um passende Rezepte zu sehen.','Vyber alespoň jednu surovinu a zobrazí se vhodné recepty.')));return}
   const found=rank(all,new Set(chosen.keys()),staples);
   results.append(el('h2',tr('Passende Rezepte','Vhodné recepty')+' ('+found.length+')'));
   if(!found.length){results.append(el('p',tr('Keine Übereinstimmung gefunden.','Nebyla nalezena žádná shoda.')));return}
   results.append(el('p',tr('Übereinstimmung nach Zutaten, nicht nach Menge. Einkaufszettel: ursprüngliche Rezeptmenge; optionale Zutaten werden nicht mitgezählt.','Shoda podle surovin, nikoli množství. Nákupní seznam: původní množství receptu; volitelné suroviny se nezapočítávají.'),'k2-small'));
   for(const result of found){
    const {entry,matched,total,score,missing,missingGroups}=result,card=el('section',undefined,'k2-card pantry-card'),title=locName(entry.recipe.title?{name:entry.recipe.title}:entry.recipe);
    card.append(el('h3',title),el('p',(entry.scope==='private'?tr('Privat','Soukromý'):tr('Gemeinsam','Společný'))+' · '+score+' % · '+matched+'/'+total+' '+tr('Zutaten vorhanden','surovin dostupných')));
    const meter=el('progress');meter.max=100;meter.value=score;meter.setAttribute('aria-label',score+' %');card.append(meter);
    card.append(el('p',missingGroups.length?tr('Fehlt: ','Chybí: ')+missingGroups.map(locName).join(', '):tr('Alle benötigten Zutaten vorhanden.','Všechny potřebné suroviny jsou dostupné.')));
    card.append(k2Button(tr('Rezept öffnen','Otevřít recept'),()=>{
     opened={scope:entry.scope,id:entry.id};
     if(entry.scope==='private'){const rec=k2Dash?.recipes?.find(r=>r.id===entry.id);if(rec)k2Preview(rec);else view()}
     else{location.hash=k2Href(entry.id);k2Show('book')}
    },'primary'));
    if(missing.length&&k2Dash?.shoppingSupported){
     const addButton=k2Button('🛒 '+tr('Fehlende Zutaten zum Einkaufszettel','Chybějící suroviny na nákupní seznam'),k2Run(async()=>{
      if(!confirm(tr('Fehlende Zutaten in der ursprünglichen Rezeptmenge hinzufügen?','Přidat chybějící suroviny v původním množství receptu?'))) return k2Status('');
      await shopAdd(missing.map(i=>shopIngredient(i,i.maxAmount??i.amount)));addButton.disabled=true;
     }));
     card.append(addButton);
    }
    results.append(card);
   }
  }
  function draw(){chips.replaceChildren();for(const item of chosen.values()){const b=k2Button(locName(item)+' ×',()=>{chosen.delete(item.key);draw()});b.setAttribute('aria-label',tr('Entfernen: ','Odebrat: ')+locName(item));chips.append(b)}drawOptions();drawResults()}
  input.addEventListener('input',()=>{query=input.value;drawOptions()});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const found=suggestions(cat,query).filter(i=>!chosen.has(i.key));const exact=found.filter(i=>i.aliases.has(norm(query)));if(exact.length===1)add(exact[0]);else if(found.length===1)add(found[0])}});
  check.onchange=()=>{staples=check.checked;drawResults()};draw();
 }
 return {open,homeButton,returnButton,view,clear,identity,catalogue,rank,suggestions};
})();
