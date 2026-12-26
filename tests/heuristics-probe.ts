/** Independent executable reading of suites/heuristics/SPEC.md, never a golden lookup. */
type Dict = Record<string, any>;
export type Mutation = "" | "literalWildcard" | "dropCredentials" | "noErrorCors" | "divideByTotal" | "ignoreViewport" | "storedOrder" | "columnFirst" | "arrayOrder" | "lateExit" | "overwriteContext" | "keepQuery" | "agentClick" | "noIdentity" | "nestedMeta" | "echoRejected" | "consentDefault" | "retryIdentity" | "ignoreMetaBounds" | "oneBasedErrors" | "unknownAccepted" | "truncateEventId" | "normalizeEventId" | "utf16EventId" | "acceptInvalidEventId" | "keepEmptyEventId" | "unboundedEnvelope" | "keepPixelQuery" | "noPixelRoot" | "pixelLengthBeforeStrip" | "unboundedPixelPath" | "noPixelSkew" | "exclusivePixelSkew" | "ignoreConfiguredPixelSkew" | "applyPixelSkewToTrusted" | "doubleCountPointer" | "ignorePointerRetention" | "clampWindowOrder" | "inclusivePrune" | "dryRunWrites" | "skipOtherRetention" | "keepSecrets" | "noDecode" | "decodeOnce" | "noSecretWords" | "exactWords" | "noPlainWords" | "noRandom" | "replacePlaceholders" | "keepUserinfo" | "keepReferrerQuery";

const legacyNames: Dict = {pageview:"ui.view",click:"ui.activate",dwell:"engage.time",scroll:"engage.scroll",pointer:"pointer.sample"};
const kinds: Dict = {"ui.view":"pageview","ui.activate":"click","engage.time":"dwell","engage.scroll":"scroll","pointer.sample":"pointer"};
const names = ["ui.view","ui.activate","ui.change","ui.submit","ui.open","ui.close","ui.copy","engage.time","engage.scroll","pointer.sample","agent.act","agent.tool"];
const clean = (x: unknown, n: number) => typeof x === "string" && x.trim() ? x.trim().replace(/\s+/g," ").slice(0,n) : null;
const emptyTarget = () => ({component:null,part:null,instance:null,role:null,name:null});
/** The address rule, read from SPEC.md: regular expressions over a decoded part, no character walk. */
const secretWords = "accept accept-invitation accept-invite account-recovery activate activation change-password claim confirm confirm-email confirmation create-password email-confirmation email-verification forgot-password invitation invitations invite invites join login-link magic magic-link new-password opt-out otp password password-reset password-reset-confirm passwordless recover recovery reset reset-password secret secrets set-password share shared sign-in-link signed token tokens unsubscribe verification verify verify-email".split(" ");
const plainWords = "create done edit email expired new sent success".split(" ");
const fold = (s: string) => s.toLowerCase().replace(/\.[a-z]{2,5}$/,"").replace(/[-_]/g,"");
const folded = new Set(secretWords.map(fold));
function undo(part: string, m: Mutation): string {
  if (m === "noDecode") return part;
  for (let layer = 0; layer < (m === "decodeOnce" ? 1 : 3); layer++) part = part.replace(/%([0-7][\da-f])/gi,(_,hex)=>String.fromCharCode(parseInt(hex,16)));
  return part.replace(/%[89a-f][\da-f]/gi,"-");
}
function random(part: string): boolean {
  if (/@|[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}/i.test(part)) return true;
  const runs = part.match(/[A-Za-z0-9]+/g) ?? [];
  if (runs.some(run=>run.length>=16 && /\d/.test(run) && /[a-z]/i.test(run))) return true;
  const joined = runs.join("").length;
  const switches = runs.reduce((n,run)=>n+(run.match(/[a-z](?=[A-Z0-9])|[A-Z](?=\d)|\d(?=[A-Za-z])/g)??[]).length,0);
  return joined >= 12 && switches*4 >= joined-runs.length;
}
function cleanPath(path: string, m: Mutation = ""): string {
  if (m === "keepSecrets") return path;
  let told = false;
  return path.split("/").map(raw => undo(raw,m).split("/").map(part => {
    if (!part || (m !== "replacePlaceholders" && /^(:[a-z_]\w{0,31}|\{[a-z_][\w:?]{0,31}\}|\[[.a-z_][.\w]{0,31}\])$/i.test(part) && !part.endsWith("\n"))) return false;
    if (m !== "noSecretWords" && (m === "exactWords" ? secretWords.includes(part) : folded.has(fold(part)))) { told = true; return false; }
    return told ? m === "noPlainWords" || !plainWords.includes(fold(part)) : m !== "noRandom" && random(part);
  }).some(Boolean) ? ":token" : raw).join("/");
}
function cleanUrl(url: string, m: Mutation): string {
  if (m !== "keepReferrerQuery") url = url.split(/[?#]/,1)[0]!;
  const parts = /^((?:[a-z][a-z\d+.-]*:)?\/\/)([^/]*)([^]*)$/i.exec(url);
  if (!parts) return cleanPath(url,m);
  const host = parts[2]!;
  return parts[1]! + (m === "keepUserinfo" ? host : host.slice(host.lastIndexOf("@")+1)) + cleanPath(parts[3]!,m);
}
function event(e: Dict, batch: Dict, now: number, limits: Dict, registered: string[], m: Mutation): Dict {
  const v2 = batch.schemaVersion === 2 || e.name !== undefined;
  let eventId = v2 ? e.eventId ?? null : null;
  if (eventId === "" && m !== "keepEmptyEventId") eventId = null;
  if (eventId !== null) {
    const bound = limits.max_key_length ?? 128;
    if (m === "truncateEventId" && typeof eventId === "string") eventId = [...eventId].slice(0,bound).join("");
    const length = typeof eventId === "string" ? (m === "utf16EventId" ? eventId.length : [...eventId].length) : Infinity;
    if (m !== "acceptInvalidEventId" && (typeof eventId !== "string" || length > bound)) throw "invalid_event_id";
    if (m === "normalizeEventId" && typeof eventId === "string") eventId = eventId.trim().toLowerCase().normalize("NFC");
  }
  const path = typeof e.path === "string" ? (m === "keepQuery" ? e.path : e.path.split(/[?#]/,1)[0]) : "";
  if (!path || path.length > (limits.max_path_length ?? 255)) throw "invalid_path";
  if (v2 && m!=="unknownAccepted" && ![...names,...registered].includes(e.name)) throw "unknown_name";
  const ts = e.ts ?? now;
  if (ts > now+86400000 || ts < now-2592000000) throw "bad";
  if ((e.scrollPct != null && (e.scrollPct<0 || e.scrollPct>100)) || (e.dwellMs != null && (e.dwellMs<0 || e.dwellMs>3600000)) || [e.x,e.y].some(x=>x!=null && Math.abs(x)>100000)) throw "bad";
  const map = v2 ? e.props : e.meta;
  if (map != null && ((m!=="ignoreMetaBounds" && (Object.keys(map).length>(limits.max_meta_keys??16) || Buffer.byteLength(JSON.stringify(map))>(limits.max_meta_bytes??2048))) || (m!=="nestedMeta" && Object.values(map).some(x=>x!==null && typeof x==="object")))) throw "bad";
  const actor=e.actor??"human";
  let name=v2?e.name:legacyNames[e.kind], kind=v2?(kinds[name]??name.split(".")[0]):e.kind;
  let props=v2?(e.props??null):null;
  const label=clean(e.label,120);
  if (!v2 && actor==="agent" && kind==="click" && m!=="agentClick") {
    kind="agent"; name=e.meta?.via==="relay"?"agent.tool":"agent.act";
    if(e.meta?.action) props=e.meta.via==="relay"?{tool:e.meta.action}:{action:e.meta.action};
  }
  if (!v2 && label) props={...props,legacy_label:label};
  const pattern = path.split("/").map((s:string)=>/^\d+$/.test(s)||/^[a-f\d]{16,}$/i.test(s)||/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(s)?":id":s).join("/");
  const target=e.target?{...emptyTarget(),...e.target,name:clean(e.target.name,60)}:emptyTarget();
  return {siteKey:e.siteKey??batch.siteKey,sessionId:e.sessionId??batch.sessionId??null,eventId,schemaVersion:v2?2:1,
    name,kind,actor,path:cleanPath(path,m),ts,route:{name:e.route?.name??null,pattern:cleanPath(e.route?.pattern??pattern,m)},title:v2&&name==="ui.view"?clean(e.title,120):null,
    target,props,meta:v2?null:(e.meta??null),legacy:{targetId:v2?null:(e.targetId??null),label:v2?null:label}};
}

function ingest(i: Dict,m: Mutation): Dict {
  const stored: Dict[]=[]; const receipts=new Map<string,Dict>(); const seen=new Set<string>(); const responses:Dict[]=[];
  let leaked=false;
  for(const b of i.batches) {
    const overlong = m === "unboundedEnvelope" ? [] : ["siteKey","sessionId","batchId"].filter(key => typeof b[key] === "string" && [...b[key]].length > (i.limits?.max_key_length ?? 128));
    const invalid = !b.siteKey?["siteKey"]:(overlong.length?overlong:(b.events.length>(i.limits?.max_events_per_batch??500)?["events"]:(![1,2].includes(b.schemaVersion??1)?["schemaVersion"]:[])));
    if(invalid.length){responses.push({status:422,validation:invalid});continue;}
    const receiptKey=`${b.siteKey}:${b.batchId}`;
    if(m!=="noIdentity" && b.batchId && receipts.has(receiptKey)){responses.push({...receipts.get(receiptKey)!,replayed:true});continue;}
    const errors:Dict[]=[]; let count=0;
    for(const [index,e] of b.events.entries()) {
      try {
        const result=event(e,b,i.now,i.limits??{},i.names??[],m);
        const key=`${result.siteKey}:${result.eventId}`;
        if(m!=="noIdentity" && result.eventId && seen.has(key))throw "bad";
        if(result.eventId)seen.add(key); stored.push(result);count++;
      }catch(reason){
        const code=reason==="invalid_path"||reason==="unknown_name"||reason==="invalid_event_id"?reason:"<nonempty-code>";
        errors.push({index:m==="oneBasedErrors"?index+1:index,code});
        if(m==="echoRejected" && (i.secrets??[]).some((s:string)=>JSON.stringify(e).includes(s)))leaked=true;
      }
    }
    const r={status:202,ok:true,replayed:false,accepted:count,rejected:errors.length,errors};responses.push(r);
    if(b.batchId)receipts.set(receiptKey,r);
  }
  return {responses,events:stored,leaked};
}

function cors(i: Dict,m: Mutation): Dict {
  const grant=i.origin!==null && i.origin!=="" && i.origin!=="*" && (i.allowed_origins.includes("*")||i.allowed_origins.includes(i.origin));
  const enabled=grant && !(m==="noErrorCors" && i.downstream_status>=400);
  return {status:i.method==="OPTIONS"?204:i.downstream_status,
    allow_origin:enabled?[m==="literalWildcard"&&i.allowed_origins.includes("*")?"*":i.origin]:[],
    allow_credentials:enabled&&m!=="dropCredentials"?"true":null,allow_methods:enabled?"POST, OPTIONS":null,
    allow_headers:enabled?"Content-Type":null,max_age:enabled?"86400":null,vary:[...new Set([...i.existing_vary,"Origin"])].sort()};
}

function heatmap(i: Dict,m: Mutation): Dict {
  const grid=Math.max(1,i.grid); const buckets=new Map<number,number>(); let total=0;
  for(const e of i.events){
    if(e.site_key!==i.site||e.path!==i.path||!["pointer","click"].includes(e.kind)||e.x==null||e.y==null||!(e.vw>0)||!(e.vh>0)||i.range&&(e.ts<i.range[0]||e.ts>i.range[1]))continue;
    const x=Math.floor(Math.min(.999999,Math.max(0,e.x/(m==="ignoreViewport"?1000:e.vw)))*grid);
    const y=Math.floor(Math.min(.999999,Math.max(0,e.y/(m==="ignoreViewport"?1000:e.vh)))*grid);
    const key=y*grid+x; buckets.set(key,(buckets.get(key)??0)+1);total++;
  }
  const max=buckets.size?Math.max(...buckets.values()):0;
  return {site_key:i.site,path:i.path,grid_size:grid,sample_count:total,max,
    cells:[...buckets].sort(([a],[b])=>m==="storedOrder"?0:m==="columnFirst"?a%grid-b%grid||a-b:a-b).map(([key,count])=>({x:key%grid,y:Math.floor(key/grid),count,weight:Math.round(count/(m==="divideByTotal"?total:max)*10000)/10000}))};
}

function sessions(i: Dict,m: Mutation): Dict {
  const all=new Map<string,Dict>();let count=0;
  for(const b of i.batches){
    const events:Dict[]=[];
    for(const e of b.events){try{events.push(event(e,b,i.now,{},[],""));count++;}catch{}}
    if(!b.sessionId||!events.length)continue;
    const ordered=m==="arrayOrder"?events:[...events].sort((a,b)=>a.ts-b.ts);
    const first=ordered[0]!,last=ordered.at(-1)!; const key=b.siteKey+":"+b.sessionId;
    const context={lang:b.context?.lang??null,utmSource:b.context?.utm?.source??null};
    let s=all.get(key);
    if(!s){s={siteKey:b.siteKey,sessionId:b.sessionId,actor:first.actor,startedAt:first.ts,lastEventAt:first.ts,landingPath:first.path,exitPath:first.path,durationMs:0,events:0,pageviews:0,isBounce:true,...context};all.set(key,s);}
    else if(m==="overwriteContext")Object.assign(s,context);
    if(first.ts<s.startedAt){s.startedAt=first.ts;s.landingPath=first.path;}
    if(last.ts>=s.lastEventAt||m==="lateExit"){s.lastEventAt=Math.max(last.ts,s.lastEventAt);s.exitPath=last.path;s.actor=last.actor;}
    s.durationMs=s.lastEventAt-s.startedAt;s.events+=events.length;s.pageviews+=events.filter(e=>e.kind==="pageview").length;
    s.isBounce=s.pageviews<=1 && s.events-s.pageviews<=1;
  }
  return {sessions:[...all.values()].sort((a,b)=>(a.siteKey+":"+a.sessionId).localeCompare(b.siteKey+":"+b.sessionId)),storedEvents:count};
}

function collector(i: Dict,m: Mutation): any {
  if(i.operation==="builder"){
    const [a,b]=i.args;
    if(i.builder==="scrollPercent")return b<=0?100:Math.max(0,Math.min(100,Math.round(a/b*100)));
    if(i.builder==="buildPageview")return {kind:"pageview",actor:i.args[2]??"human",path:a,ts:b};
    if(i.builder==="buildEvent")return {eventId:"<generated-id>",name:a,kind:kinds[a]??a.split(".")[0],actor:b.actor??"human",...b};
    const kind:Dict={buildClick:"click",buildScroll:"scroll",buildPointer:"pointer",buildDwell:"dwell"};
    return {kind:kind[i.builder],actor:"human",...a};
  }
  if(i.operation==="buffer"){
    const attempts:Dict[]=[];let pending:Dict|undefined,identity=0;let context=true,attempt=0;
    const send=(batch:Dict)=>{attempts.push(structuredClone(batch));return i.sendResults[attempt++];};
    for(const e of i.events){
      if(pending){if(m==="retryIdentity")pending.batchId=`<batch-${++identity}>`;if(!send(pending))continue;pending=undefined;}
      const b:Dict={url:"https://ingest.example/heuristics/collect",schemaVersion:2,batchId:`<batch-${++identity}>`,siteKey:"site-a",sessionId:"session-a",sentAt:i.now,events:[e]};
      if(context){b.context={lang:"en"};context=false;} if(!send(b))pending=b;
    }
    return {attempts};
  }
  let allowed=i.consent===true||m==="consentDefault",queued:Dict[]=[];const events:Dict[]=[];
  for(const action of i.actions){
    if(action==="start"&&allowed)queued.push({name:"ui.view",kind:"pageview",actor:"human",path:"/fixture",title:(i.title??"Fixture").slice(0,120)});
    if(action==="click"&&allowed)queued.push({name:"ui.activate",kind:"click",actor:"human",path:"/fixture",targetName:i.buttonName.slice(0,60)});
    if(action==="clickInput"&&allowed)queued.push({name:"ui.activate",kind:"click",actor:"human",path:"/fixture",targetName:null});
    if(action==="deny"){allowed=false;queued=[];}
    if(action==="flush"&&allowed){events.push(...queued);queued=[];}
  }
  return {events};
}

export function probe(surface: string,input: unknown,mutation: Mutation=""): unknown {
  const i=input as Dict;
  if(surface==="paths")return i.kind==="url"?cleanUrl(i.value,mutation):cleanPath(i.value,mutation);
  if(surface==="wire")return ingest(i,mutation);
  if(surface==="cors")return cors(i,mutation);
  if(surface==="heatmap")return heatmap(i,mutation);
  if(surface==="sessions")return sessions(i,mutation);
  if(surface==="collector")return collector(i,mutation);
  if(surface==="pixel")return pixel(i,mutation);
  if(surface==="prune")return prune(i,mutation);
  throw new Error("Unknown heuristics surface");
}

function pixel(i: Dict,m: Mutation): Dict {
  const pings: Dict[] = [], responses: Dict[] = [];
  const limits = i.limits ?? {};
  for (const request of i.requests) {
    const raw = request.path;
    let path = m === "keepPixelQuery" ? raw : raw.split(/[?#]/,1)[0];
    if (!path && m !== "noPixelRoot") path = "/";
    const boundPath = m === "pixelLengthBeforeStrip" ? raw : path;
    if (m !== "unboundedPixelPath" && [...boundPath].length > (limits.max_path_length ?? 255)) {
      responses.push({status:422,validation:["path"]}); continue;
    }
    const ts = request.ts ?? i.now;
    const apply = i.operation !== "trusted" || m === "applyPixelSkewToTrusted";
    const past = m === "ignoreConfiguredPixelSkew" ? 2592000 : limits.max_past_skew_seconds ?? 2592000;
    const future = m === "ignoreConfiguredPixelSkew" ? 86400 : limits.max_future_skew_seconds ?? 86400;
    const earliest = i.now - past * 1000, latest = i.now + future * 1000;
    const outside = m === "exclusivePixelSkew" ? ts <= earliest || ts >= latest : ts < earliest || ts > latest;
    if (apply && m !== "noPixelSkew" && (!Number.isFinite(ts) || outside)) {
      responses.push({status:422,validation:["ts"]}); continue;
    }
    responses.push({status:202,ok:true});
    pings.push({...request,path:cleanPath(path,m),ts});
  }
  return {responses,pings};
}

function prune(i: Dict,m: Mutation): Dict {
  const day = 86400000;
  const windows = {events:90,pointer:14,pings:90,sessions:395,receipts:7};
  for (const key of Object.keys(windows) as (keyof typeof windows)[]) windows[key] = i.retention?.[`${key}_days`] ?? windows[key];
  if (m === "clampWindowOrder") windows.pointer = Math.min(windows.pointer,windows.events);
  const rows: Dict = structuredClone(i.seed);
  const snapshot = () => Object.fromEntries(Object.entries(rows).map(([key,values]) => [key,(values as Dict[]).map(row=>row.id).sort()]));
  const expired = (row: Dict,days: number) => m === "inclusivePrune" ? row.ageMs >= days*day : row.ageMs > days*day;
  type Selection = Record<"pointer" | "events" | "pings" | "sessions" | "receipts", Set<string>>;
  const selected = () => {
    const result: Selection = {pointer:new Set(),events:new Set(),pings:new Set(),sessions:new Set(),receipts:new Set()};
    for (const row of rows.events) {
      const pointer = row.kind === "pointer" && m !== "ignorePointerRetention" && expired(row,windows.pointer);
      if (pointer) result.pointer.add(row.id);
      if (expired(row,windows.events) && (!pointer || m === "doubleCountPointer")) result.events.add(row.id);
    }
    for (const key of ["pings","sessions","receipts"] as const) {
      for (const row of rows[key]) if (m !== "skipOtherRetention" && expired(row,windows[key])) result[key].add(row.id);
    }
    return result;
  };
  const remove = (plan: Selection) => {
    rows.events = rows.events.filter((row:Dict)=>!plan.pointer.has(row.id)&&!plan.events.has(row.id));
    for (const key of ["pings","sessions","receipts"] as const) rows[key] = rows[key].filter((row:Dict)=>!plan[key].has(row.id));
  };
  const count = (plan: Selection) => Object.fromEntries(Object.entries(plan).map(([key,ids])=>[key,ids.size]));
  const before = snapshot(), dryPlan = selected(), dry = count(dryPlan);
  if (m === "dryRunWrites") remove(dryPlan);
  const afterDry = snapshot(), plan = selected(), removed = count(plan);
  remove(plan);
  return {before,dry,afterDry,removed,remaining:snapshot(),repeat:count(selected())};
}
