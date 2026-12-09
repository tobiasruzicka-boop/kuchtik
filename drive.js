/* Kuchtík: Google Drive read-only connector for the separate web frontend. */
(() => {
  'use strict';
  const scope = 'https://www.googleapis.com/auth/drive.readonly';
  const storage = 'kuchtik.drive.config.v1';
  const api = 'https://www.googleapis.com/drive/v3/files';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(storage) || '{}') || {}; } catch (_) {}
  const defaults = window.KUCHTIK_DRIVE_CONFIG || {};
  let cfg = {...defaults, ...saved};
  let token = '', expires = 0, pending = null;
  const validId = x => typeof x === 'string' && /^[A-Za-z0-9_-]+$/.test(x);
  const valid = c => typeof c.clientId === 'string' && /^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(c.clientId) && validId(c.libraryFolder) && validId(c.imageFolder);
  const ready = () => !!token && Date.now() < expires - 15000;
  function configure(c) {
    const next = Object.fromEntries(['clientId','libraryFolder','imageFolder'].map(k => [k, String(c[k] || '').trim()]));
    if (!valid(next)) throw Error('Invalid configuration');
    cfg = next; token = ''; expires = 0;
    try { localStorage.setItem(storage, JSON.stringify(next)); } catch (_) {}
  }
  function connect() {
    if (pending) return pending;
    if (!valid(cfg)) return Promise.reject(Error('Missing configuration'));
    if (!window.google?.accounts?.oauth2) return Promise.reject(Error('Google sign-in unavailable'));
    pending = new Promise((resolve, reject) => {
      const client = google.accounts.oauth2.initTokenClient({
        client_id: cfg.clientId, scope, include_granted_scopes: false,
        callback: r => {
          if (r.error || !r.access_token || !google.accounts.oauth2.hasGrantedAllScopes(r, scope)) { reject(Error('Authorization declined')); return; }
          token = r.access_token; expires = Date.now() + Number(r.expires_in || 3600) * 1000;
          resolve();
        },
        error_callback: () => reject(Error('Authorization cancelled or popup blocked'))
      });
      client.requestAccessToken({prompt: ''});
    });
    pending = pending.finally(() => { pending = null; });
    return pending;
  }
  async function get(url) {
    if (!ready()) throw Error('Authorization required');
    const r = await fetch(url, {headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',redirect:'error'});
    if (r.status === 401) {token='';expires=0;}
    if (!r.ok) throw Error('Drive request failed: '+r.status);
    return r;
  }
  async function find(folder,name,limit) {
    if (!validId(folder) || !/^[A-Za-z0-9_.-]+$/.test(name)) throw Error('Invalid file lookup');
    let next='', found=null;
    do {
      const p=new URLSearchParams({q:`'${folder}' in parents and name = '${name}' and trashed = false`,fields:'nextPageToken,files(id,name,mimeType,size)',pageSize:'100'});
      if(next)p.set('pageToken',next);
      const d=await (await get(api+'?'+p)).json();
      for(const f of d.files||[]){
        if(found)throw Error('Duplicate file');
        if(f.name!==name||!validId(f.id)||!Number.isFinite(Number(f.size))||Number(f.size)>limit)throw Error('Invalid file metadata');
        found=f;
      }
      next=d.nextPageToken||'';
    }while(next);
    if(!found)throw Error('File not found');
    return found;
  }
  async function bytes(f,limit){
    const r=await get(api+'/'+encodeURIComponent(f.id)+'?alt=media');
    const b=await r.blob(); if(b.size>limit)throw Error('File too large'); return b;
  }
  async function readRecipeLibrary(){
    const max=10*1024*1024;
    const f=await find(cfg.libraryFolder,'Kuchtik_Rezepte.json',max);
    const raw=await (await bytes(f,max)).text();
    const d=JSON.parse(raw);if(d.schemaVersion!==1||!Array.isArray(d.recipes))throw Error('Invalid library');return raw;
  }
  async function readRecipeImage(name){
    if(typeof name!=='string'||!/^R[0-9]+_[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(name))throw Error('Invalid image name');
    const max=2*1024*1024;const f=await find(cfg.imageFolder,name,max);
    if(!['image/jpeg','image/png','image/webp'].includes(f.mimeType))throw Error('Invalid image MIME');
    const b=await bytes(f,max);
    return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(new Blob([b],{type:f.mimeType}));});
  }
  window.KuchtikDrive=Object.freeze({configured:()=>valid(cfg),config:()=>({...cfg}),configure,ready,connect,readRecipeLibrary,readRecipeImage});
})();
