/* GlycoAtlas: SMART OAuth session and authenticated read-only FHIR access. */
let smartSession;
function hasResourceRead(client, resource) {
  const granted=String(client.state.tokenResponse?.scope || client.state.scope || '').split(/\s+/);
  return granted.some(scope=>{
    const match=scope.match(/^user\/([^.]*)\.([^?]+)$/);
    return match && (match[1]===resource || match[1]==='*') &&
      (match[2]==='read' || match[2]==='*' || (match[2].includes('r') && match[2].includes('s')));
  });
}
function requireSmart() {
  if(!smartSession) smartSession=(async()=>{
    if(!window.FHIR?.oauth2) throw new Error('SMART client could not load. Please sign in again.');
    const client=await FHIR.oauth2.ready();
    if(!client.state?.tokenResponse?.access_token || !hasResourceRead(client,'Patient'))
      throw new Error('A clinician SMART session with patient read access is required.');
    const base=new URL(client.state.serverUrl);
    if(base.protocol!=='https:' || base.hostname!=='launch.smarthealthit.org' ||
       !/^\/v\/r4\/(?:sim\/[A-Za-z0-9_-]+\/)?fhir\/?$/.test(base.pathname))
      throw new Error('This educational app requires the authorized SMART Health IT R4 sandbox.');
    base.pathname=base.pathname.replace(/\/+$/,'')+'/';
    base.search='';base.hash='';
    return {client,base};
  })().catch(error=>{smartSession=undefined;throw error});
  return smartSession;
}
function fhirURL(path,base) {
  const value=String(path);
  const url=new URL(value.startsWith('/') && !value.startsWith('//') ? value.replace(/^\/+/, '') : value,base);
const onAuthorizedBase = url.pathname === base.pathname.slice(0, -1)
  || url.pathname.startsWith(base.pathname);
if(url.origin!==base.origin || !onAuthorizedBase || url.username || url.password)    throw new Error('Unexpected FHIR endpoint or pagination link.');
  url.hash='';
  url.searchParams.set('_format','json');
  return url;
}
async function smartRead(path,signal) {
  const {client,base}=await requireSmart();
  const url=fhirURL(path,base);
  return client.request({url:url.href,method:'GET',signal,cache:'no-store',headers:{Accept:'application/fhir+json'}},{pageLimit:1});
}
async function mayReadResource(resource) {
  try { return hasResourceRead((await requireSmart()).client,resource); } catch { return false; }
}
