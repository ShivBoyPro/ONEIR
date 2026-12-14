import {build} from '../../../Hybrid/Motion/node_modules/esbuild/lib/main.js'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const here=path.dirname(fileURLToPath(import.meta.url))
const studies=path.resolve(here,'../../..')
const motion=path.join(studies,'Hybrid/Motion')
const scoped=file=>JSON.stringify(path.join(here,file))
const swap=(source,before,after)=>{
  if(!source.includes(before)) throw Error('Production adapter anchor changed: '+before.slice(0,100))
  return source.replace(before,()=>after)
}

async function appSource(file) {
  let s=await readFile(file,'utf8')
  const edit=(from,to)=>{s=swap(s,from,to)}
  edit('import { searchArchive }', `import {renderNavigation} from ${scoped('navigation.tsx')};
import {reveal, settle, showDialog, closeDialog} from ${scoped('motion.js')};
import {snapshot, inspectSnapshot} from ${scoped('demo-store.js')};
import { searchArchive }`)
  edit('const hashAtStart = location.hash,\n  demo = /^#demo(100|300|1000)?$/.test(hashAtStart);',`if (!/^#demo(100|300|1000)?$/.test(location.hash)) history.replaceState(null,"","#demo");
let hashAtStart=location.hash; const demo=true;`)
  const transport = s.indexOf('async function api(')
  const afterTransport = s.indexOf('function notice(',transport)
  s=s.slice(0,transport)+`async function api(key,b={}) {
    return (await import("./demo.js")).demoApi(key,b,buckets);
  }
`+s.slice(afterTransport)
  edit('  if (location.hash !== hashAtStart) location.reload();','  if (location.hash !== hashAtStart) switchTo(location.hash,false);')
  const switchStart=s.indexOf('function switchTo(hash)')
  const switchEnd=s.indexOf('actions.Preset',switchStart)
  s=s.slice(0,switchStart)+`let archiveRequest=0;
async function switchTo(hash, updateUrl=true) {
  if(!/^#demo(100|300|1000)?$/.test(hash)) {history.replaceState(null,"",hashAtStart);return}
  if(hash===hashAtStart)return close();
  const request=++archiveRequest;
  flush();
  main.setAttribute("aria-busy","true");
  try {
    await saveQueue;
    const next=await api("state",{archiveSize:Number(hash.slice(5)) || 30});
    if(request!==archiveRequest)return;
    hashAtStart=hash;
    if(updateUrl) history.pushState(null,"",hash);
    S=next;
    go("Universe");
    reveal(main,0);
    notice("Fictional archive opened");
  } catch(error) {
    if(request===archiveRequest)notice("Could not open this fictional archive.");
  } finally {
    if(request===archiveRequest)main.removeAttribute("aria-busy");
  }
}
`+s.slice(switchEnd)
  edit('    btn("Personal", "My archive") +','    "" +')
  edit('import { field } from "./field.js";',`import {field} from ${scoped('scene.js')};`)
  edit('import { showLayer, hideLayer } from "./motion.js";',`import {showLayer,hideLayer} from ${scoped('motion.js')};`)
  edit('modal.oncancel = (e) => {', 'modal.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();event.stopPropagation();close();}});\nmodal.oncancel = (e) => {')
  edit('modal.showModal();','modal.dataset.kind = title === "Choose archive" ? "menu" : "reading"; showDialog(modal);')
  edit('  modal.close();','  closeDialog(modal,()=>{modal.close();delete modal.dataset.closing;});')
  edit('(modal.open ? modal : document.body).append(el);','(modal.open && !modal.dataset.closing ? modal : document.body).append(el);')
  edit('function popup(title, html) {\n  close();','function popup(title, html) {')
  return s
}

async function adaptApp(file) {
  let s=await appSource(file)
  const edit=(from,to)=>{s=swap(s,from,to)}
  edit('  Ask: "Ask",', '  Ask: "Ask your dreams",\n  Timeline: "Timeline",\n  Index: "Dream index",')
  const start=s.indexOf('  $("header").innerHTML =')
  const end=s.indexOf('\n}',start)
  s=s.slice(0,start)+`  if (!$("header .masthead")) $("header").innerHTML =
    \x60<div class="masthead"><button data-a="Universe" aria-label="ONEIR Explore" class="brand"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 12Q12 -3 23 12Q12 27 1 12Z"/><circle cx="12" cy="12" r="4.6"/></svg><b>ONEIR</b></button>
    <button data-a="Switch" class="workspace" aria-label="Switch fictional archive">Demo · \${S.dreams.length}</button>
    <span class="head-actions">\${page === "Universe" || page === "Timeline" ? "" : btn("Search","Search","search")}\${record()}</span></div>
    <nav class="primary-nav" aria-label="Primary"></nav>\x60;
  $("header .workspace").textContent="Demo · "+S.dreams.length;
  $("header .head-actions").innerHTML=(["Universe","Timeline"].includes(page)?"":btn("Search","Search","search"))+record();
  renderNavigation($("header .primary-nav"),nav,page);`+s.slice(end)
  const a=s.indexOf('  if (\n    p !== "Universe"')
  const z=s.indexOf('\n}',a)
  s=s.slice(0,a)+'  if (p !== "Universe" && p !== "Timeline") reveal(main);'+s.slice(z)
  edit('  window.scrollTo(0, 0);','  settle(main); window.scrollTo(0,0);')
  edit('  document.body.className =', '  if(document.documentElement.dataset.theme==="system") document.documentElement.dataset.theme=matchMedia("(prefers-color-scheme:light)").matches?"light":"dark";\n  document.documentElement.dataset.opaque=String(S.prefs.material==="Opaque");\n  document.body.className =')
  edit(' <h2>Map and navigation</h2>', ' ${select("material","Panel transparency",p.material || "System", ["System","Opaque"])}<h2>Map and navigation</h2>')
  edit('p === "Universe" ? "space" : ""','["Universe","Timeline"].includes(p) ? "space" : ""')
  edit('const views = { Universe: home, Record: editor };',`const views = { Universe: home, Record: editor, Timeline:()=>universe(null,true) };
views.Index = () => {
  shell("Dream index", '<form id="index-filter">'+searchBox()+'</form><div id="index-list"></div>', "");
  filter($("#index-filter"), ds => {$("#index-list").innerHTML=list(ds); reveal($("#index-list"),0)});
};`)
  edit('function universe(id) {','function universe(id, timeline = false) {')
  edit('menu = $("nav"),','menu = $("#dock nav"),')
  edit('  const dock = $("#dock"),', '  for(const node of main.querySelectorAll(".searchline,#matches,#reader,.scale,footer")) node.classList.add("matte");\n  const dock = $("#dock"),')
  edit('const $ = (q)', 'document.querySelector("dialog").classList.add("matte"); document.querySelector("aside").classList.add("matte");\nconst $ = (q)')
  edit('      showLayer(results);', '      showLayer(results); if (q) reveal(results.firstElementChild,0);')
  edit('  if (id) select(find(id), true);','  if (timeline) actions.Time();\n  if (id) select(find(id), true);')
  edit('    touch.focus();','    ($("#map:not(.space-concealed)") || touch).focus();')
  edit('    touch.focus();','    ($("#map:not(.space-concealed)") || touch).focus();')
  edit('btn("Menu", "Explore", "menu", "", "Navigation")','icon("search")')
  edit('<section ${demo ? "hidden" : ""}><h2>Backup and recovery</h2>','<section><h2>Backup and recovery</h2>')
  edit('btn(demo ? "Personal" : "Demo", demo ? "Return to my archive" : "Open demo archive")','btn("Switch", "Switch fictional archives")')
  edit('Last verified local copy · ${esc(S.backup || "None")}', 'Last prepared fictional snapshot · ${esc(S.backup || "None")}')
  edit('<p>Encrypted destination · ${S.external ? "Configured" : "Not configured"}</p>','<p>Studies backups are browser snapshots restricted to this fictional archive.</p>')
  edit('Keep an independent copy on a separate device. See README for encryption, restoration and JSON import. Exports contain private plaintext.','Back up now downloads a snapshot. To recover, choose a Studies backup made at this same archive size.')
  edit('btn("Markdown", "Markdown", "download")}', 'btn("Markdown", "Markdown", "download")+btn("Recover","Recover from backup")}')
  edit('Anyone with access to this computer may be able to open the running archive. Quit the server when finished.','Production SQLite and encrypted recovery use the existing local ONEIR tools.')
  edit('  S = await api("backup");\n  go("Settings");\n  notice(S.warning || "Local backup verified");', `  S = await api("backup");
  download("ONEIR-studies-backup-"+date()+".json", JSON.stringify(snapshot(S),null,2));
  go("Settings");
  notice("Fictional backup downloaded");`)
  edit('actions.Forget =',`actions.Recover = () => {
    popup("Recover fictional archive", '<p>This replaces the current fictional archive, drafts and reports.</p><form id="recover"><label>Studies backup<input type="file" accept=".json,application/json" required></label><button type="submit" class="primary">Restore fictional archive</button><p role="status"></p></form>');
    $("#recover").onsubmit = async event => {
      event.preventDefault();
      const form = event.currentTarget;
      try {
        const selected = form.querySelector("input").files[0];
        if (!selected || selected.size > 20_000_000) throw Error("Choose a Studies backup under 20 MB.");
        S=await api("restore",{state:inspectSnapshot(await selected.text())});
        go("Settings");notice("Fictional archive restored");
      } catch(error) { form.querySelector('[role=status]').textContent=error.message; }
    };
  };
actions.Forget =`)
  edit('    $("#issue").innerHTML = currentReport.sample.length', '    $("#issue").innerHTML = currentReport.sample.length')
  edit('      : "<p>No records in this period.</p>";', '      : "<p>No records in this period.</p>"; reveal($("#issue"),0);')
  edit('    let r =\n      /appear together','    answer.setAttribute("aria-busy","true");\n    let r =\n      /appear together')
  edit('    form.reset();','    answer.removeAttribute("aria-busy");\n    reveal(answer.firstElementChild);\n    form.reset();')
  return s
}

await build({
  absWorkingDir:here,entryPoints:[path.join(studies,'public/app.js')],
  outfile:'../captures/archive.js',bundle:true,format:'esm',jsx:'automatic',
  alias:{'@':motion},nodePaths:[path.join(motion,'node_modules')],
  define:{'process.env.NODE_ENV':'"production"'},
  plugins:[{name:'fictional-archive-adapter',setup(builder){
    builder.onLoad({filter:/\/public\/(app|demo|search)\.js$/},async({path:file})=>{
      const name=path.basename(file)
      let contents=await readFile(file,'utf8')
      if(name==='app.js')contents=await adaptApp(file)
      if(name==='demo.js') {
        const start=contents.indexOf('const size =')
        const end=contents.indexOf('  return new Promise((resolve, reject) => {\n    let tx', start)
        contents=contents.slice(0,start)+`import extra from "./extended.js";
const databases=new Map();
function open(size) {
  if (!databases.has(size)) {
    const pending=new Promise((resolve,reject)=>{
      const r=indexedDB.open("oneir-studies-cosmos-v1"+(size===30?"":"-"+size),1);
      r.onupgradeneeded=()=>r.result.createObjectStore("demo");
      r.onsuccess=()=>resolve(r.result);
      r.onerror=()=>reject(r.error);
    });
    databases.set(size,pending);
    pending.catch(()=>databases.delete(size));
  }
  return databases.get(size);
}
export async function demoApi(key,b,buckets){
  const size=b.archiveSize || Number(location.hash.slice(5)) || 30;
  const db=await open(size);
`+contents.slice(end)
        contents=swap(contents,'structuredClone(seed)','structuredClone([...seed,...extra.slice(0,size-30)])')
        contents=swap(contents,'      store.put(s, 1);',`      if(key==="export"){out=s;return}
      if(key==="backup")s.backup=new Date().toISOString();
      if(key==="restore")s=b.state;
      store.put(s,1);`)
      }
      if(name==='search.js') {
        const start=contents.indexOf('const remote =')
        const end=contents.indexOf('export async function searchArchive',start)
        contents=contents.slice(0,start)+'const remote=async()=>{throw Error("Offline fictional archive")};\n'+contents.slice(end)
      }
      return {contents,resolveDir:path.dirname(file),loader:'js'}
    })
  }}],
})
