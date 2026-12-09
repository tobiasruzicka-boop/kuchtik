/* Kuchtík family access. Credentials are in the URL fragment, never in the HTTP URL. */
(() => {
  'use strict';
  const api = window.KUCHTIK_FAMILY_API || '';
  const tokenPattern = /^[A-Za-z0-9_-]{21}[AQgw]$/;
  const key = location.hash.slice(1).split('&')[0];
  const valid = /^[A-Za-z0-9_-]{20,200}$/.test(api) && tokenPattern.test(key);
  const endpoint = valid ? 'https://script.google.com/macros/s/' + api + '/exec' : '';
  const route = () => new URLSearchParams(location.hash.slice(1).split('&').slice(1).join('&')).get('seite') || '';
  function href(id='') {
    const q = new URLSearchParams();
    if (id) q.set('seite',id);
    return '#' + (valid ? key : '') + (id ? '&' + q.toString() : '');
  }
  async function request(action,name) {
    if (!valid) throw Error('Invitation required');
    const controller = new AbortController();
    const timer=setTimeout(()=>controller.abort(),30000);
    try {
      const res = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({key,action,name}),credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:controller.signal});
      if(!res.ok) throw Error('Connection failed');
      const data=await res.json();
      if(data.ok!==true||typeof data.value!=='string') throw Error('Access or data unavailable');
      return data.value;
    } finally {clearTimeout(timer);}
  }
  window.KuchtikFamily=Object.freeze({valid,route,href});
  window.KuchtikDrive=Object.freeze({configured:()=>true,ready:()=>valid,connect:async()=>{if(!valid)throw Error('Invitation required');},readRecipeLibrary:()=>request('library'),readRecipeImage:name=>request('image',name)});
})();
