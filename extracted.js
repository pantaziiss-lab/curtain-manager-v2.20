
const KEY='curtainManagerData_v2';
const SK='curtainManagerSync_v1';
const CATS=[
  {k:'sewing',t:'Ραφές',unit:'μ'},
  {k:'roller',t:'Ρόλερ',unit:'τεμ'},
  {k:'rods',t:'Κουρτινόξυλα',unit:'τεμ'},
  {k:'roman',t:'Ρομάν',unit:'τεμ'},
  {k:'blinds',t:'Περσίδες',unit:'τεμ'},
  {k:'tracks',t:'Σιδηρόδρομοι',unit:'τεμ'}
];
const ITEM_FIELDS={
 sewing:[['code','Κωδικός είδους'],['fabric','Ύφασμα'],['pleats','Πιέτες'],['lining','Φόδρα'],['width','Πλάτος'],['height','Ύψος'],['pieces','Τεμάχια'],['rooms','Δωμάτια'],['notes','Σημειώσεις']],
 roller:[
  ['kindCode','Είδος / κωδικός'],['height','Ύψος'],['width','Πλάτος'],
  ['controlRight','Χειριστήριο δεξιά','check'],['controlLeft','Χειριστήριο αριστερά','check'],
  ['windingFar','Τύλιξη μακριά','check'],['windingNear','Τύλιξη κοντά','check'],
  ['placement','Τοποθέτηση','select','Οροφής|Τοίχου'],
  ['corner1','Γωνία 1 (cm)'],['corner2','Γωνία 2 (cm)'],['corner3','Γωνία 3 (cm)'],
  ['connector','Σύνδεσμος / τι μέση'],['pieces','Τεμάχια'],['rooms','Δωμάτια']
 ],
 rods:[['width','Πλάτος'],['kindCode','Είδος / κωδικός'],['rosette','Ροζέτα'],['ends','Άκρα'],['thickness','Πάχος'],['package','Πακέτο'],['fullRails','Full σιδηρόδρομοι','check'],['pieces','Τεμάχια'],['notes','Σημειώσεις'],['rooms','Δωμάτια']],
 roman:[['height','Ύψος'],['width','Πλάτος'],['controlRight','Χειριστήριο δεξιά','check'],['controlLeft','Χειριστήριο αριστερά','check'],['pleats','Πιέτες'],['lining','Φόδρα'],['design','Σχέδιο'],['pieces','Τεμάχια'],['rooms','Δωμάτια'],['notes','Σημειώσεις'],['trouks','Τρούκς']],
 tracks:[['width','Πλάτος'],['trackType','Τύπος','select','Μονό Δανίας|Διπλό Δανίας 6π|Οβάλ|Πλακέ'],['finish','Φινίρισμα','select','Νίκελ|Bronze|Λευκός|Fandom'],['mechanism','Μηχανισμός','select','Δεξιά|Αριστερά'],['corners','Γωνίες'],['pieces','Τεμάχια'],['kindCode','Κωδικός είδους']],
 blinds:[['width','Πλάτος'],['height','Ύψος'],['controlRight','Χειριστήριο δεξιά','check'],['controlLeft','Χειριστήριο αριστερά','check'],['thickness','Πάχος'],['kindCode','Κωδικός είδους'],['pieces','Τεμάχια'],['rooms','Δωμάτια'],['notes','Σημειώσεις']]
};
const catT=k=>(CATS.find(c=>c.k===k)||{}).t||k;
const STATUSES=[{k:'quote',t:'Προσφορά'},{k:'confirmed',t:'Επιβεβαιωμένη'},{k:'done',t:'Ολοκληρωμένη'},{k:'paid',t:'Εξοφλημένη'}];
const statT=k=>(STATUSES.find(s=>s.k===k)||{}).t||k;
const METHODS=['Μετρητά','Κάρτα','Τραπεζική κατάθεση'];

let db=load();
let sync=JSON.parse(localStorage.getItem(SK)||'{}');
let view='list',cur=null,isNew=false,q='',fStatus='';
let syncTimer=null,syncBusy=false;
let selectedCat='sewing';

function defaults(){
  return {orders:[],measurements:[],appointments:[],installations:[],deleted:{},counter:0,receiptCounter:0,invoiceCounter:0,metaUpdated:0,
    settings:{vat:24,name:'',activity:'',address:'',phone:'',afm:'',doy:'',email:''},
    prices:[
      {cat:'rods',desc:'Κουρτινόξυλο 200εκ. - προσφορά',unit:'τεμ',price:25,offer:true},
      {cat:'rods',desc:'Κουρτινόξυλο 300εκ. - προσφορά',unit:'τεμ',price:35,offer:true},
      {cat:'sewing',desc:'Ραφή κουρτίνας (ανά μέτρο)',unit:'μ',price:8,offer:false},
      {cat:'install',desc:'Τοποθέτηση ανά παράθυρο',unit:'εργασία',price:20,offer:false}
    ]};
}
function norm(d){
  const b=defaults();
  d=Object.assign(b,d||{});
  d.settings=Object.assign(b.settings,d.settings||{});
  d.prices=d.prices||[];d.deleted=d.deleted||{};d.measurements=d.measurements||[];d.appointments=d.appointments||[];d.installations=d.installations||[];d.orders=(d.orders||[]).map(normOrder);
  return d;
}
function normOrder(o){
  o.items=o.items||[];o.rooms=o.rooms||[];o.payments=o.payments||[];
  o.customer=Object.assign({name:'',surname:'',street:'',area:'',floor:'',bell:'',phone:'',postal:'',afm:'',doy:'',job:''},o.customer||{});o.invoice=o.invoice||null;o.offerType=o.offerType||'retail';
  o.reminder=Object.assign({date:'',note:'',done:false},o.reminder||{});
  o.notes=o.notes||'';o.offerIntro=o.offerIntro||'';o.updatedAt=o.updatedAt||0;
  return o;
}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d)return norm(d)}catch(e){}return defaults()}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Δεν ήταν δυνατή η αποθήκευση στη συσκευή!')}
  queueSync();
}
function saveMeta(){db.metaUpdated=Date.now();save()}

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=n=>new Intl.NumberFormat('el-GR',{style:'currency',currency:'EUR'}).format(n||0);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fmtDate=s=>s?s.split('-').reverse().join('/'):'';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

function lineNet(i){return (+i.qty||0)*(+i.price||0)*(1-(+i.disc||0)/100)}
function totals(o){
  const net=o.items.reduce((a,i)=>a+lineNet(i),0);
  const vat=net*(db.settings.vat||0)/100;
  return {net,vat,total:net+vat};
}
function newOrder(){
  return {id:uid(),number:0,date:today(),status:'quote',updatedAt:0,
    customer:{name:'',surname:'',street:'',area:'',floor:'',bell:'',phone:'',postal:'',afm:'',doy:'',job:''},
    invoice:null,offerType:'retail',offerIntro:'',
    reminder:{date:'',note:'',done:false},
    rooms:[],items:[],notes:''};
}

/* ---------- sync (Firebase Realtime Database, REST) ---------- */
function setMsg(t){const e=$('#syncmsg');if(e)e.textContent=t}
function queueSync(){if(!sync.url||!sync.code)return;clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,1500)}
function merge(a,r){
  r=norm(r);
  const out=norm(JSON.parse(JSON.stringify(a)));
  const del=Object.assign({},r.deleted,a.deleted);
  const map={};
  [...r.orders,...a.orders].forEach(o=>{const p=map[o.id];if(!p||(o.updatedAt||0)>=(p.updatedAt||0))map[o.id]=o});
  out.orders=Object.values(map).filter(o=>!(del[o.id]&&del[o.id]>=(o.updatedAt||0)));
  for(const key of ['measurements','appointments','installations']){
    const records={};
    [...(r[key]||[]),...(a[key]||[])].forEach(x=>{
      const prev=records[x.id];
      if(!prev||(x.updatedAt||0)>=(prev.updatedAt||0))records[x.id]=x;
    });
    out[key]=Object.values(records);
  }
  out.deleted=del;
  out.counter=Math.max(a.counter||0,r.counter||0,...out.orders.map(o=>o.number||0));
  out.receiptCounter=Math.max(a.receiptCounter||0,r.receiptCounter||0);
  out.invoiceCounter=Math.max(a.invoiceCounter||0,r.invoiceCounter||0,...out.orders.map(o=>o.invoice?o.invoice.no:0));
  if((r.metaUpdated||0)>(a.metaUpdated||0)){out.settings=r.settings;out.prices=r.prices;out.metaUpdated=r.metaUpdated}
  return out;
}
async function syncNow(){
  if(!sync.url||!sync.code||syncBusy)return;
  syncBusy=true;setMsg('☁ Συγχρονισμός…');
  try{
    const url=sync.url.trim().replace(/\/+$/,'')+'/curtain/'+encodeURIComponent(sync.code.trim())+'.json';
    const r=await fetch(url);
    if(!r.ok)throw new Error('HTTP '+r.status);
    const remote=await r.json();
    if(remote)db=merge(db,remote);
    localStorage.setItem(KEY,JSON.stringify(db));
    const p=await fetch(url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(db)});
    if(!p.ok)throw new Error('HTTP '+p.status);
    const t=new Date();
    setMsg('☁ Συγχρονίστηκε '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0'));
    if(view==='list'||view==='rem'){render()}else renderNav();
  }catch(e){setMsg('⚠ Χωρίς συγχρονισμό ('+e.message+')')}
  finally{syncBusy=false}
}
setInterval(syncNow,30000);
window.addEventListener('online',syncNow);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow()});

/* ---------- navigation ---------- */
function renderNav(){
  const n=dueCount();
  const tabs=[['list','Παραγγελίες / Προσφορές'],['measure','Επιμετρήσεις'],['appointments','Ραντεβού'],['installations','Τοποθετήσεις'],['rem','Υπενθυμίσεις'+(n?' ('+n+')':'')],['set','Ρυθμίσεις']];
  $('#nav').innerHTML=tabs.map(([k,t])=>`<button class="${view===k?'on':''}" onclick="go('${k}')">${t}</button>`).join('');
}
function go(v){
  if(v==='edit'){cur=newOrder();isNew=true;v='edit'}
  view=v;render();window.scrollTo(0,0);
}
function render(){
  renderNav();
  if(view==='list')renderList();
  else if(view==='edit')renderEdit();
  else if(view==='measure')renderMeasurements();
  else if(view==='appointments')renderAppointments();
  else if(view==='installations')renderInstallations();
  else if(view==='rem')renderRem();
  else renderSettings();
}
function dueCount(){
  const orderDue=db.orders.filter(o=>o.reminder.date&&!o.reminder.done&&o.reminder.date<=today()).length;
  const apptDue=db.appointments.filter(a=>a.reminderDate&&a.reminderDate<=today()&&!a.reminderDone).length;
  const installDue=db.installations.filter(a=>a.reminderDate&&a.reminderDate<=today()&&!a.reminderDone).length;
  return orderDue+apptDue+installDue;
}

/* ---------- λίστα ---------- */
function filtered(){
  const t=q.toLowerCase();
  return db.orders.filter(o=>(!fStatus||o.status===fStatus)&&(!t||(o.customer.name+' '+(o.customer.surname||'')+' '+o.customer.street+' '+o.customer.phone+' '+o.customer.postal+' '+o.number).toLowerCase().includes(t)))
    .sort((a,b)=>b.number-a.number);
}
function renderList(){
  const due=dueCount();
  $('#app').innerHTML=`
  ${due?`<div class="banner">⏰ Έχετε <b>${due}</b> υπενθύμιση(εις) για σήμερα ή εκπρόθεσμες. <a href="#" onclick="go('rem');return false">Προβολή</a></div>`:''}
  <div class="card"><div class="row sp"><h2>Παραγγελίες / Προσφορές</h2><button class="btn" onclick="cur=newOrder();isNew=true;view='edit';render()">+ Νέα προσφορά</button></div><div class="grid">
    <div><label>Αναζήτηση (όνομα, οδός, τηλέφωνο, Τ.Κ., αριθμός)</label><input value="${esc(q)}" oninput="q=this.value;renderListOnly()"></div>
    <div><label>Κατάσταση</label><select onchange="fStatus=this.value;renderListOnly()"><option value="">Όλες</option>${STATUSES.map(s=>`<option value="${s.k}" ${fStatus===s.k?'selected':''}>${s.t}</option>`).join('')}</select></div>
  </div></div>
  <div id="orders"></div>`;
  renderListOnly();
}
function renderListOnly(){
  const list=filtered();
  $('#orders').innerHTML=list.length?list.map(o=>{
    const c=o.customer,r=o.reminder,t=totals(o);
    const overdue=r.date&&!r.done&&r.date<=today();
    return `<div class="card order" onclick="openOrder('${o.id}')">
      <div class="row sp"><b>#${o.number} · ${esc(c.name)||'(χωρίς όνομα)'}</b><span class="badge ${o.status}">${statT(o.status)}</span></div>
      <div class="mute">${esc(c.street)}${c.floor?', όροφος '+esc(c.floor):''}${c.postal?', Τ.Κ. '+esc(c.postal):''}${c.phone?' · ☎ '+esc(c.phone):''}</div>
      <div class="row sp" style="margin-top:6px"><span class="mute">${fmtDate(o.date)}</span><span><b>${eur(t.total)}</b></span></div>
      ${r.date&&!r.done?`<div class="${overdue?'warn':'mute'}">⏰ ${fmtDate(r.date)} ${esc(r.note)}</div>`:''}
    </div>`}).join(''):'<div class="card mute">Δεν υπάρχουν παραγγελίες. Πατήστε «+ Νέα».</div>';
}
function openOrder(id){cur=JSON.parse(JSON.stringify(db.orders.find(o=>o.id===id)));isNew=false;view='edit';render();window.scrollTo(0,0)}

/* ---------- φόρμα ---------- */
function renderEdit(){
  const c=cur.customer;
  selectedCat=CATS[0].k;
  $('#app').innerHTML=`
  <div class="card"><h2>${isNew?'Νέα παραγγελία':'Παραγγελία #'+cur.number}</h2>
    <div class="grid">
      <div><label>Ημερομηνία</label><input type="date" value="${cur.date}" oninput="cur.date=this.value"></div>
      <div><label>Κατάσταση</label><select onchange="cur.status=this.value">${STATUSES.map(s=>`<option value="${s.k}" ${cur.status===s.k?'selected':''}>${s.t}</option>`).join('')}</select></div>
      <div><label>Μορφή προσφοράς</label><select onchange="cur.offerType=this.value"><option value="retail" ${(cur.offerType||'retail')==='retail'?'selected':''}>Προσφορά λιανικής (ιδιώτης)</option><option value="invoice" ${cur.offerType==='invoice'?'selected':''}>Προσφορά τιμολογίου (επαγγελματίας)</option></select></div>
    </div>
  </div>

  <div class="card"><h2>Εισαγωγικό κείμενο προσφοράς</h2>
    <p class="mute">Το κείμενο αυτό εμφανίζεται στην αρχή της εκτυπωμένης προσφοράς και αποστέλλεται στον πελάτη.</p>
    <textarea rows="5" placeholder="Γράψτε εδώ την περιγραφή των εργασιών, τι έχει γίνει και πώς θα συνεχιστεί το έργο..." oninput="cur.offerIntro=this.value">${esc(cur.offerIntro||'')}</textarea>
  </div>

  <div class="card"><h2>Στοιχεία πελάτη</h2>
    <div class="grid"><div><label>Όνομα</label><input id="f_name" value="${esc(c.name)}" oninput="cur.customer.name=this.value"></div><div><label>Επώνυμο</label><input value="${esc(c.surname||"")}" oninput="cur.customer.surname=this.value"></div></div>
    <div class="grid">
      <div><label>Οδός</label><input value="${esc(c.street)}" oninput="cur.customer.street=this.value"></div><div><label>Περιοχή</label><input value="${esc(c.area||"")}" oninput="cur.customer.area=this.value"></div><div><label>Όροφος</label><input value="${esc(c.floor)}" oninput="cur.customer.floor=this.value"></div><div><label>Κουδούνι</label><input value="${esc(c.bell||"")}" oninput="cur.customer.bell=this.value"></div>
    </div>
    <div class="grid">
      <div><label>Σταθερό τηλέφωνο</label><input id="f_phone" type="tel" inputmode="tel" value="${esc(c.phone)}" oninput="cur.customer.phone=this.value;chk()"></div>
      <div><label>Τ.Κ.</label><input id="f_postal" inputmode="numeric" value="${esc(c.postal)}" oninput="cur.customer.postal=this.value;chk()"></div>
    </div>
    <div class="mute" id="chkmsg"></div>
    <details><summary>Στοιχεία για τιμολόγιο (ΑΦΜ, ΔΟΥ, δραστηριότητα)</summary>
      <div class="grid">
        <div><label>ΑΦΜ</label><input value="${esc(c.afm)}" oninput="cur.customer.afm=this.value"></div>
        <div><label>ΔΟΥ</label><input value="${esc(c.doy)}" oninput="cur.customer.doy=this.value"></div>
        <div><label>Επάγγελμα / δραστηριότητα</label><input value="${esc(c.job)}" oninput="cur.customer.job=this.value"></div>
      </div>
    </details>
  </div>

  <div class="card"><h2>Διαστάσεις (εκ.)</h2>
    <div id="rooms"></div>
    <button class="btn sec sm" onclick="addRoom()">+ Προσθήκη διάστασης</button>
  </div>

  <div class="card"><h2>Είδη & τιμές <span class="mute">(τιμές χωρίς ΦΠΑ)</span></h2>
    <div id="items"></div>
    <div class="row" style="align-items:end"><div style="flex:1;min-width:180px"><label>Επιλογή κατηγορίας</label><select id="orderCat" onchange="selectedCat=this.value">${CATS.map(k=>`<option value="${k.k}" ${selectedCat===k.k?'selected':''}>${k.t}</option>`).join('')}</select></div><button class="btn sec" onclick="addItem(selectedCat)">+ Προσθήκη είδους</button></div>
  </div>

  <div class="card"><h2>Σύνολο</h2><div class="totals" id="tot"></div></div>

  <div class="card"><h2>Έγγραφο προσφοράς</h2>
    <p class="mute">Η εφαρμογή δημιουργεί μόνο προσφορές για αποστολή στον πελάτη. Δεν εκδίδει αποδείξεις, τιμολόγια ή παραστατικά είσπραξης.</p>
  </div>

  <div class="card"><h2>Εσωτερική υπενθύμιση (μόνο για εσάς)</h2>
    <div class="grid">
      <div><label>Ημερομηνία</label><input type="date" value="${cur.reminder.date}" oninput="cur.reminder.date=this.value;cur.reminder.done=false"></div>
      <div style="grid-column:span 2"><label>Προσωπική σημείωση (δεν αποστέλλεται στον πελάτη)</label><input value="${esc(cur.reminder.note)}" oninput="cur.reminder.note=this.value"></div>
    </div>
    <label>Εσωτερική σημείωση (δεν εμφανίζεται στην προσφορά)</label><textarea rows="3" oninput="cur.notes=this.value">${esc(cur.notes)}</textarea>
  </div>

  <div class="row">
    <button class="btn" onclick="saveOrder()">💾 Αποθήκευση</button>
    <button class="btn sec" onclick="printOrder()">🖨 Δημιουργία / εκτύπωση προσφοράς</button>
    <button class="btn sec" onclick="go('list')">Ακύρωση</button>
    ${isNew?'':'<button class="btn red" onclick="delOrder()">Διαγραφή</button>'}
  </div>`;
  drawRooms();drawItems();chk();
}
function chk(){
  const p=cur.customer.phone.replace(/[\s-]/g,''),z=cur.customer.postal.trim();
  const badP=p&&!/^(\+30)?2\d{9}$/.test(p),badZ=z&&!/^\d{5}$/.test(z);
  $('#f_phone').classList.toggle('bad',!!badP);$('#f_postal').classList.toggle('bad',!!badZ);
  $('#chkmsg').textContent=(badP?'Σταθερό: αναμένονται 10 ψηφία που αρχίζουν από 2. ':'')+(badZ?'Τ.Κ.: αναμένονται 5 ψηφία.':'');
}
function drawRooms(){
  $('#rooms').innerHTML=cur.rooms.map((r,i)=>`<div class="item">
    <div class="grid">
      <div><label>Προϊόν / χώρος (π.χ. παράθυρο, καρέκλα, στρώμα)</label><input value="${esc(r.product||'')}" oninput="cur.rooms[${i}].product=this.value"></div>
      <div><label>Ποσότητα</label><input type="number" min="0" step="1" inputmode="numeric" value="${esc(r.quantity??1)}" oninput="cur.rooms[${i}].quantity=this.value"></div>
      <div><label>Τιμή (€)</label><input type="number" min="0" step="0.01" inputmode="decimal" value="${esc(r.price||'')}" oninput="cur.rooms[${i}].price=this.value"></div>
      <div><label>Πλάτος (εκ.)</label><input type="number" inputmode="decimal" value="${esc(r.w)}" oninput="cur.rooms[${i}].w=this.value"></div>
      <div><label>Ύψος (εκ.)</label><input type="number" inputmode="decimal" value="${esc(r.h)}" oninput="cur.rooms[${i}].h=this.value"></div>
      <div><label>Πάχος (εκ.)</label><input type="number" inputmode="decimal" value="${esc(r.thickness||'')}" oninput="cur.rooms[${i}].thickness=this.value"></div>
    </div>
    <label>Σχόλια (ύφασμα, πιέτα, τοποθέτηση…)</label><input value="${esc(r.notes)}" oninput="cur.rooms[${i}].notes=this.value">
    <div style="text-align:right;margin-top:6px"><button class="btn red sm" onclick="cur.rooms.splice(${i},1);drawRooms()">Αφαίρεση</button></div>
  </div>`).join('');
}
function addRoom(){cur.rooms.push({product:'',quantity:1,price:'',w:'',h:'',thickness:'',notes:''});drawRooms()}
function addItem(cat){
  cur.items.push({cat,desc:'',qty:1,unit:CATS.find(c=>c.k===cat).unit,price:0,disc:0,offer:cat==='rods'});
  drawItems();
}
function drawSpecialFields(it,i){
  const fields=ITEM_FIELDS[it.cat]||[];
  if(!fields.length)return '';
  it.spec=it.spec||{};
  return `<div class="grid">${fields.map(f=>{
    const [key,label,type,opts]=f, value=it.spec[key]??'';
    if(type==='select')return `<div><label>${label}</label><select onchange="cur.items[${i}].spec['${key}']=this.value"><option value="">Επιλογή</option>${opts.split('|').map(v=>`<option value="${v}" ${value===v?'selected':''}>${v}</option>`).join('')}</select></div>`;
    if(type==='check')return `<div><label class="row" style="gap:8px"><input type="checkbox" style="width:auto" ${value?'checked':''} onchange="cur.items[${i}].spec['${key}']=this.checked">${label}</label></div>`;
    return `<div><label>${label}</label><input value="${esc(value)}" oninput="cur.items[${i}].spec['${key}']=this.value"></div>`;
  }).join('')}</div>`;
}
function drawItems(){
  $('#items').innerHTML=cur.items.length?cur.items.map((it,i)=>{
    const opts=db.prices.filter(p=>p.cat===it.cat).map(p=>`<option value="${esc(p.desc)}">`).join('');
    return `<div class="item">
      <div class="row sp"><span class="tag ${it.offer?'offer':''}">${catT(it.cat)}${it.offer?' · προσφορά':''}</span>
        <button class="btn red sm" onclick="cur.items.splice(${i},1);drawItems()">✕</button></div>
      <label>Περιγραφή</label><input list="pl${i}" value="${esc(it.desc)}" oninput="setDesc(${i},this.value)">
      <datalist id="pl${i}">${opts}</datalist>
      ${drawSpecialFields(it,i)}
      <div class="grid">
        <div><label>Ποσότητα</label><input type="number" inputmode="decimal" step="0.01" value="${it.qty}" oninput="cur.items[${i}].qty=this.value;upd(${i})"></div>
        <div><label>Μονάδα</label><input value="${esc(it.unit)}" oninput="cur.items[${i}].unit=this.value"></div>
        <div><label>Τιμή μονάδας €</label><input type="number" inputmode="decimal" step="0.01" value="${it.price}" oninput="cur.items[${i}].price=this.value;upd(${i})"></div>
        <div><label>Έκπτωση %</label><input type="number" inputmode="decimal" value="${it.disc}" oninput="cur.items[${i}].disc=this.value;upd(${i})"></div>
      </div>
      <label class="row" style="gap:6px;margin-top:8px"><input type="checkbox" style="width:auto" ${it.offer?'checked':''} onchange="cur.items[${i}].offer=this.checked;drawItems()"> Προσφορά</label>
      <div style="text-align:right"><b id="ln${i}">${eur(lineNet(it))}</b></div>
    </div>`}).join(''):'<div class="mute" style="margin-bottom:8px">Δεν υπάρχουν είδη — προσθέστε από τα κουμπιά παρακάτω.</div>';
  drawTot();
}
function setDesc(i,v){
  const it=cur.items[i];it.desc=v;
  const p=db.prices.find(p=>p.cat===it.cat&&p.desc===v);
  if(p){it.price=p.price;it.unit=p.unit;it.offer=p.offer;drawItems()}
}
function upd(i){$('#ln'+i).textContent=eur(lineNet(cur.items[i]));drawTot()}
function drawTot(){
  const t=totals(cur);
  const byCat=CATS.map(c=>{const s=cur.items.filter(i=>i.cat===c.k).reduce((a,i)=>a+lineNet(i),0);return s?`<div class="mute"><span>${c.t}</span><span>${eur(s)}</span></div>`:''}).join('');
  $('#tot').innerHTML=`${byCat}<div><span>Καθαρή αξία</span><span>${eur(t.net)}</span></div>
    <div><span>ΦΠΑ ${db.settings.vat}%</span><span>${eur(t.vat)}</span></div>
    <div class="big"><span>ΣΥΝΟΛΟ</span><span>${eur(t.total)}</span></div>
`;
}
function persist(){
  if(cur.number===0)cur.number=++db.counter;
  
  cur.updatedAt=Date.now();
  const i=db.orders.findIndex(o=>o.id===cur.id);
  const copy=JSON.parse(JSON.stringify(cur));
  if(i<0)db.orders.push(copy);else db.orders[i]=copy;
  isNew=false;save();return true;
}
function saveOrder(){if(persist())go('list')}
function delOrder(){
  if(!confirm('Να διαγραφεί οριστικά η παραγγελία;'))return;
  db.orders=db.orders.filter(o=>o.id!==cur.id);db.deleted[cur.id]=Date.now();save();go('list');
}

/* ---------- εκτυπώσεις ---------- */
function bizHeader(){
  return `<div class="offer-business-header">
    <img src="logo-pantazis.png" alt="Pantazis Curtains" class="offer-logo">
    <div class="business-copy">
      <h1>Pantazis Curtains</h1>
      <div class="offer-tagline">Ραφές κουρτινών και υφασμάτινων κατασκευών</div>
      <div class="offer-contact">Ηλιουπόλεως 151, Υμηττός | Τηλ.: 2107706917 | Κιν.: 6942489047</div>
      <div class="offer-contact">Email: fotisp60@gmail.com | Instagram: Pantazis_Curtains</div>
    </div>
    <hr>
  </div>`;
}
function custBlock(c){
  return `<p><b>${esc(c.name)} ${esc(c.surname||'')}</b><br>${esc(c.street)}${c.area?' · '+esc(c.area):''}${c.floor?', όροφος '+esc(c.floor):''}<br>${c.postal?'Τ.Κ. '+esc(c.postal):''}${c.phone?'<br>☎ '+esc(c.phone):''}</p>`;
}
function printOrder(){
  if(!persist())return;
  const o=cur,t=totals(cur),c=o.customer;
  const invoiceStyle=o.offerType==='invoice';
  const title='ΟΙΚΟΝΟΜΙΚΗ ΠΡΟΣΦΟΡΑ';
  const customerTax=invoiceStyle?`<div>${c.job?'Δραστηριότητα: '+esc(c.job):''}</div><div>${c.afm?'ΑΦΜ: '+esc(c.afm):''}${c.doy?' · ΔΟΥ: '+esc(c.doy):''}</div>`:'';
  const specOrder={
    sewing:['code','fabric','pleats','lining','width','height','pieces','rooms','notes'],
    roller:['kindCode','height','width','controlRight','controlLeft','windingFar','windingNear','placement','corner1','corner2','corner3','connector','pieces','rooms'],
    rods:['width','kindCode','rosette','ends','thickness','package','fullRails','pieces','notes','rooms'],
    roman:['height','width','controlRight','controlLeft','pleats','lining','design','pieces','rooms','notes','trouks'],
    tracks:['width','trackType','finish','mechanism','corners','pieces','kindCode'],
    blinds:['width','height','controlRight','controlLeft','thickness','kindCode','pieces','rooms','notes']
  };
  const itemBlocks=o.items.map((it,index)=>{
    const spec=it.spec||{};
    const keys=specOrder[it.cat]||Object.keys(spec);
    const fields=keys.filter(k=>spec[k]!==undefined&&String(spec[k]).trim()!=='').map(k=>{
      const field=(ITEM_FIELDS[it.cat]||[]).find(f=>f[0]===k);
      const label=field?field[1]:k;
      const value=spec[k];
      return `<li><b>${esc(label)}:</b> ${esc(value)}</li>`;
    }).join('');
    const heading=it.desc||catT(it.cat);
    const meta=`<li><b>Ποσότητα:</b> ${esc(it.qty)} ${esc(it.unit)}</li>
      <li><b>Τιμή μονάδας:</b> ${eur(it.price)}</li>
      ${+it.disc?`<li><b>Έκπτωση:</b> ${esc(it.disc)}%</li>`:''}
      <li><b>Αξία:</b> ${eur(lineNet(it))}</li>`;
    return `<section class="offer-item">
      <h3>${index+1}. ${esc(heading)}</h3>
      <div class="item-category">${esc(catT(it.cat))}</div>
      <ul>${fields}${meta}</ul>
    </section>`;
  }).join('');
  const intro=o.offerIntro?`<section class="offer-intro">${esc(o.offerIntro).replace(/\r?\n/g,'<br>')}</section>`:'';
  $('#printArea').innerHTML=`${bizHeader()}
  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px"><h2 style="font-size:22pt;margin:8px 0;text-align:center;flex:1">${title}</h2><div style="text-align:right">Ημερομηνία: ${fmtDate(o.date)}</div></div>
  ${(c.name||c.surname||c.street||c.area||c.floor||c.bell||c.postal||c.phone||c.afm||c.doy||c.job)?`<p>${(c.name||c.surname)?`<b>${esc(c.name)} ${esc(c.surname||'')}</b><br>`:''}${[c.street,c.area].filter(Boolean).map(esc).join(' · ')}${c.floor?' · Όροφος '+esc(c.floor):''}${c.bell?' · Κουδούνι '+esc(c.bell):''}${c.postal?' · Τ.Κ. '+esc(c.postal):''}${c.phone?' · Τηλ. '+esc(c.phone):''}${customerTax}</p>`:''}
  ${intro}
  ${o.rooms.some(r=>r.product||r.w||r.h||r.thickness||r.notes||r.price)?`<h3>Διαστάσεις (εκ.)</h3><table><tr><th>Προϊόν / χώρος</th><th class="r">Ποσότητα</th><th class="r">Τιμή (€)</th><th class="r">Πλάτος</th><th class="r">Ύψος</th><th class="r">Πάχος</th><th>Σχόλια</th></tr>${o.rooms.filter(r=>r.product||r.w||r.h||r.thickness||r.notes||r.price).map(r=>`<tr><td>${esc(r.product||'')}</td><td class="r">${esc(r.quantity??'')}</td><td class="r">${r.price?eur(Number(r.price)):''}</td><td class="r">${esc(r.w)}</td><td class="r">${esc(r.h)}</td><td class="r">${esc(r.thickness||'')}</td><td>${esc(r.notes)}</td></tr>`).join('')}</table>`:''}
  <h3>Ανάλυση προσφοράς</h3>
  ${itemBlocks||'<p>Δεν έχουν καταχωρηθεί είδη.</p>'}
  <table style="width:55%;margin-left:auto"><tr><td>Καθαρή αξία</td><td class="r">${eur(t.net)}</td></tr><tr><td>ΦΠΑ ${db.settings.vat}%</td><td class="r">${eur(t.vat)}</td></tr><tr><td><b>ΣΥΝΟΛΟ ΠΡΟΣΦΟΡΑΣ</b></td><td class="r"><b>${eur(t.total)}</b></td></tr></table>
  <p style="margin-top:24px;border-top:1px solid #999;padding-top:8px;font-size:9pt;color:#555"><b>Το παρόν έγγραφο αποτελεί προσφορά και όχι φορολογικό παραστατικό.</b> Δεν αποτελεί τιμολόγιο, απόδειξη λιανικής ή απόδειξη είσπραξης.</p>`;
  window.print();
}

/* ---------- ανεξάρτητες επιμετρήσεις ---------- */
function renderMeasurements(){
  const rows=db.measurements.slice().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  $('#app').innerHTML=`<div class="card"><div class="row sp"><h2>Επιμετρήσεις</h2><span class="badge">${rows.length} καταχωρίσεις</span></div>
  <h3>Νέα επιμέτρηση</h3><div class="grid">
  <div><label>Όνομα</label><input id="m_name"></div><div><label>Επώνυμο</label><input id="m_surname"></div>
  <div><label>Τηλέφωνο</label><input id="m_phone" type="tel"></div><div><label>Ημερομηνία</label><input id="m_date" type="date" value="${today()}"></div>
  <div><label>Οδός</label><input id="m_street"></div><div><label>Αριθμός</label><input id="m_number"></div>
  <div><label>Περιοχή</label><input id="m_area"></div><div><label>Τ.Κ.</label><input id="m_postal"></div>
  <div><label>Όροφος</label><input id="m_floor"></div><div><label>Κουδούνι</label><input id="m_bell"></div></div>
  <label>Χώροι / διαστάσεις / εργασίες</label><textarea id="m_details" rows="4" placeholder="Π.χ. Σαλόνι: πλάτος..., ύψος..."></textarea>
  <label>Σημειώσεις επιμέτρησης</label><textarea id="m_notes" rows="2"></textarea>
  <button class="btn" onclick="addMeasurement()">+ Αποθήκευση επιμέτρησης</button></div>
  <div class="card"><h2>Καταχωρημένες επιμετρήσεις</h2>${rows.length?rows.map(m=>`<div class="item"><b>${esc(m.name)} ${esc(m.surname)}</b><div class="mute">${fmtDate(m.date)} · ${esc(m.street)} ${esc(m.number)} · ${esc(m.area)} · Τ.Κ. ${esc(m.postal)}</div><div>${esc(m.details).replace(/\n/g,'<br>')}</div><div class="mute">${esc(m.notes)}</div><div class="row"><button class="btn sec sm" onclick="printMeasurement('${m.id}')">🖨 Εκτύπωση επιμέτρησης</button><button class="btn red sm" onclick="deleteMeasurement('${m.id}')">Διαγραφή</button></div></div>`).join(''):'<p class="mute">Δεν υπάρχουν επιμετρήσεις. Δημιουργήστε νέα από την παραπάνω φόρμα.</p>'}</div>`;
}
function addMeasurement(){
 const v=id=>$('#m_'+id).value.trim();
 if(!v('name')&&!v('surname')){alert('Συμπληρώστε όνομα ή επώνυμο.');return}
 db.measurements.push({id:uid(),name:v('name'),surname:v('surname'),phone:v('phone'),date:v('date'),street:v('street'),number:v('number'),area:v('area'),postal:v('postal'),floor:v('floor'),bell:v('bell'),details:v('details'),notes:v('notes'),updatedAt:Date.now()});
 save();renderMeasurements();
}
function printMeasurement(id){
 const m=db.measurements.find(x=>x.id===id);if(!m)return;
 const address=[m.street,m.number,m.area].filter(Boolean).map(esc).join(' ');
 const contact=[m.phone?'Τηλέφωνο: '+esc(m.phone):'',m.postal?'Τ.Κ.: '+esc(m.postal):'',m.floor?'Όροφος: '+esc(m.floor):'',m.bell?'Κουδούνι: '+esc(m.bell):''].filter(Boolean).join(' | ');
 $('#printArea').innerHTML=`${bizHeader()}<h2 style="text-align:center;margin:10px 0 18px">ΕΠΙΜΕΤΡΗΣΗ</h2>
 <p><b>${esc(m.name)} ${esc(m.surname||'')}</b></p><p>${address}</p><p>${contact}</p><p><b>Ημερομηνία:</b> ${fmtDate(m.date)}</p>
 <h3>Χώροι / διαστάσεις / εργασίες</h3><div class="offer-intro">${esc(m.details||'').replace(/\r?\n/g,'<br>')}</div>
 ${m.notes?`<h3>Σημειώσεις</h3><p>${esc(m.notes).replace(/\r?\n/g,'<br>')}</p>`:''}`;
 window.print();
}
function deleteMeasurement(id){if(confirm('Να διαγραφεί η επιμέτρηση;')){db.measurements=db.measurements.filter(x=>x.id!==id);save();renderMeasurements()}}

/* ---------- ανεξάρτητα ραντεβού ---------- */
function renderAppointments(){
 const rows=db.appointments.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 $('#app').innerHTML=`<div class="card"><div class="row sp"><h2>Ραντεβού</h2><span class="badge">${rows.length} καταχωρίσεις</span></div>
 <h3>Νέο ραντεβού</h3><div class="grid">
 <div><label>Όνομα</label><input id="a_name"></div><div><label>Επώνυμο</label><input id="a_surname"></div>
 <div><label>Κινητό</label><input id="a_mobile" type="tel"></div><div><label>Σταθερό</label><input id="a_landline" type="tel"></div>
 <div><label>Ημερομηνία</label><input id="a_date" type="date" value="${today()}"></div><div><label>Ώρα</label><input id="a_time" type="time"></div>
 <div><label>Περιοχή</label><input id="a_area"></div><div><label>Οδός</label><input id="a_street"></div>
 <div><label>Αριθμός</label><input id="a_number"></div><div><label>Κουδούνι</label><input id="a_bell"></div><div><label>Όροφος</label><input id="a_floor"></div>
 <div><label>Προσωπική υπενθύμιση</label><input id="a_reminder" type="date"></div></div>
 <label>Σημείωση ραντεβού</label><textarea id="a_note" rows="2"></textarea>
 <button class="btn" onclick="addAppointment()">+ Αποθήκευση ραντεβού</button></div>
 <div class="card"><h2>Προγραμματισμένα ραντεβού</h2>${rows.length?rows.map(a=>`<div class="item"><div class="row sp"><b>${fmtDate(a.date)} ${esc(a.time)} · ${esc(a.name)} ${esc(a.surname)}</b><span class="badge">${a.date<today()?'Παλαιότερο':'Προγραμματισμένο'}</span></div><div class="mute">${esc(a.area)} · ${esc(a.street)} ${esc(a.number)} · Όροφος ${esc(a.floor)} · Κουδούνι ${esc(a.bell)}</div><div>${a.mobile?'<a href="tel:'+esc(a.mobile)+'">Κινητό '+esc(a.mobile)+'</a>':''} ${a.landline?'· Σταθερό '+esc(a.landline):''}</div><div>${esc(a.note)}</div>${a.reminderDate?'<div class="mute">Υπενθύμιση: '+fmtDate(a.reminderDate)+'</div>':''}<div class="row"><button class="btn sec sm" onclick="printAppointment('${a.id}')">🖨 Εκτύπωση ραντεβού</button><button class="btn red sm" onclick="deleteAppointment('${a.id}')">Διαγραφή</button></div></div>`).join(''):'<p class="mute">Δεν υπάρχουν ραντεβού. Δημιουργήστε νέο από την παραπάνω φόρμα.</p>'}</div>`;
}
function addAppointment(){
 const v=id=>$('#a_'+id).value.trim(),date=v('date');
 if(!v('name')&&!v('surname')){alert('Συμπληρώστε όνομα ή επώνυμο.');return}
 if(!date){alert('Επιλέξτε ημερομηνία.');return}
 db.appointments.push({id:uid(),name:v('name'),surname:v('surname'),mobile:v('mobile'),landline:v('landline'),date,time:v('time'),area:v('area'),street:v('street'),number:v('number'),bell:v('bell'),floor:v('floor'),reminderDate:v('reminder'),reminderDone:false,note:v('note'),updatedAt:Date.now()});
 save();renderAppointments();
}
function printAppointment(id){
 const a=db.appointments.find(x=>x.id===id);if(!a)return;
 const address=[a.street,a.number,a.area].filter(Boolean).map(esc).join(' ');
 const phones=[a.mobile?'Κινητό: '+esc(a.mobile):'',a.landline?'Σταθερό: '+esc(a.landline):''].filter(Boolean).join(' | ');
 $('#printArea').innerHTML=`${bizHeader()}<h2 style="text-align:center;margin:10px 0 18px">ΡΑΝΤΕΒΟΥ</h2>
 <p><b>${esc(a.name)} ${esc(a.surname||'')}</b></p><p>${address}</p>
 <p>${phones}</p><p><b>Ημερομηνία:</b> ${fmtDate(a.date)} &nbsp; <b>Ώρα:</b> ${esc(a.time||'')}</p>
 <p>${a.floor?'Όροφος: '+esc(a.floor)+' | ':''}${a.bell?'Κουδούνι: '+esc(a.bell):''}</p>
 ${a.note?`<h3>Σημειώσεις ραντεβού</h3><div class="offer-intro">${esc(a.note).replace(/\r?\n/g,'<br>')}</div>`:''}
 ${a.reminderDate?`<p><b>Προσωπική υπενθύμιση:</b> ${fmtDate(a.reminderDate)}</p>`:''}`;
 window.print();
}
function deleteAppointment(id){if(confirm('Να διαγραφεί το ραντεβού;')){db.appointments=db.appointments.filter(x=>x.id!==id);save();renderAppointments()}}

/* ---------- ανεξάρτητες τοποθετήσεις ---------- */
function renderInstallations(){
 const rows=db.installations.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 $('#app').innerHTML=`<div class="card"><div class="row sp"><h2>Τοποθετήσεις</h2><span class="badge">${rows.length} καταχωρίσεις</span></div>
 <h3>Νέα τοποθέτηση</h3><div class="grid">
 <div><label>Όνομα</label><input id="i_name"></div><div><label>Επώνυμο</label><input id="i_surname"></div>
 <div><label>Κινητό</label><input id="i_mobile" type="tel"></div><div><label>Σταθερό</label><input id="i_landline" type="tel"></div>
 <div><label>Ημερομηνία τοποθέτησης</label><input id="i_date" type="date" value="${today()}"></div><div><label>Ώρα</label><input id="i_time" type="time"></div>
 <div><label>Περιοχή</label><input id="i_area"></div><div><label>Οδός</label><input id="i_street"></div>
 <div><label>Αριθμός</label><input id="i_number"></div><div><label>Κουδούνι</label><input id="i_bell"></div><div><label>Όροφος</label><input id="i_floor"></div>
 <div><label>Κατάσταση</label><select id="i_status"><option>Προγραμματισμένη</option><option>Σε εξέλιξη</option><option>Ολοκληρώθηκε</option><option>Αναβλήθηκε</option></select></div>
 <div><label>Προσωπική υπενθύμιση</label><input id="i_reminder" type="date"></div></div>
 <label>Εργασίες / είδη προς τοποθέτηση</label><textarea id="i_tasks" rows="3" placeholder="Π.χ. Τοποθέτηση κουρτινόξυλων, roller..."></textarea>
 <label>Εσωτερικές σημειώσεις</label><textarea id="i_notes" rows="2"></textarea>
 <button class="btn" onclick="addInstallation()">+ Αποθήκευση τοποθέτησης</button></div>
 <div class="card"><h2>Προγραμματισμένες τοποθετήσεις</h2>${rows.length?rows.map(a=>`<div class="item"><div class="row sp"><b>${fmtDate(a.date)} ${esc(a.time)} · ${esc(a.name)} ${esc(a.surname)}</b><span class="badge">${esc(a.status)}</span></div><div class="mute">${esc(a.area)} · ${esc(a.street)} ${esc(a.number)} · Όροφος ${esc(a.floor)} · Κουδούνι ${esc(a.bell)}</div><div>${a.mobile?'<a href="tel:'+esc(a.mobile)+'">Κινητό '+esc(a.mobile)+'</a>':''} ${a.landline?'· Σταθερό '+esc(a.landline):''}</div><div>${esc(a.tasks).replace(/\n/g,'<br>')}</div><div class="mute">${esc(a.notes)}</div>${a.reminderDate?'<div class="mute">Υπενθύμιση: '+fmtDate(a.reminderDate)+'</div>':''}<button class="btn red sm" onclick="deleteInstallation('${a.id}')">Διαγραφή</button></div>`).join(''):'<p class="mute">Δεν υπάρχουν τοποθετήσεις. Δημιουργήστε νέα από την παραπάνω φόρμα.</p>'}</div>`;
}
function addInstallation(){
 const v=id=>$('#i_'+id).value.trim(),date=v('date');
 if(!v('name')&&!v('surname')){alert('Συμπληρώστε όνομα ή επώνυμο.');return}
 if(!date){alert('Επιλέξτε ημερομηνία τοποθέτησης.');return}
 db.installations.push({id:uid(),name:v('name'),surname:v('surname'),mobile:v('mobile'),landline:v('landline'),date,time:v('time'),area:v('area'),street:v('street'),number:v('number'),bell:v('bell'),floor:v('floor'),status:v('status'),reminderDate:v('reminder'),reminderDone:false,tasks:v('tasks'),notes:v('notes'),updatedAt:Date.now()});
 save();renderInstallations();
}
function deleteInstallation(id){if(confirm('Να διαγραφεί η τοποθέτηση;')){db.installations=db.installations.filter(x=>x.id!==id);save();renderInstallations()}}

/* ---------- υπενθυμίσεις ---------- */
function renderRem(){
  const orderCards=db.orders.filter(o=>o.reminder.date&&!o.reminder.done).map(o=>{
    const d=o.reminder.date;
    return `<div class="card"><b>⏰ ${fmtDate(d)} · Προσφορά #${o.number}</b><div>${esc(o.customer.name)} ${esc(o.customer.surname||'')} · ${esc(o.reminder.note)}</div><button class="btn sm" onclick="remDone('${o.id}')">✓ Ολοκληρώθηκε</button></div>`;
  });
  const appointmentCards=db.appointments.filter(a=>a.reminderDate&&!a.reminderDone).map(a=>{
    const d=a.reminderDate;
    return `<div class="card"><b>⏰ ${fmtDate(d)} · Ραντεβού</b><div>${esc(a.name)} ${esc(a.surname)} · ${fmtDate(a.date)} ${esc(a.time)} · ${esc(a.note)}</div><button class="btn sm" onclick="remAppointmentDone('${a.id}')">✓ Ολοκληρώθηκε</button></div>`;
  });
  const installationCards=db.installations.filter(a=>a.reminderDate&&!a.reminderDone).map(a=>{
    const d=a.reminderDate;
    return `<div class="card"><b>⏰ ${fmtDate(d)} · Τοποθέτηση</b><div>${esc(a.name)} ${esc(a.surname)} · ${fmtDate(a.date)} ${esc(a.time)} · ${esc(a.tasks)}</div><button class="btn sm" onclick="remInstallationDone('${a.id}')">✓ Ολοκληρώθηκε</button></div>`;
  });
  const cards=[...orderCards,...appointmentCards,...installationCards].sort((a,b)=>a.localeCompare(b));
  $('#app').innerHTML=cards.length?cards.join(''):'<div class="card mute">Καμία εκκρεμής προσωπική υπενθύμιση 🎉</div>';
}
function remDone(id){const o=db.orders.find(o=>o.id===id);if(o){o.reminder.done=true;o.updatedAt=Date.now();save();render()}}
function remAppointmentDone(id){const a=db.appointments.find(x=>x.id===id);if(a){a.reminderDone=true;a.updatedAt=Date.now();save();render()}}
function remInstallationDone(id){const a=db.installations.find(x=>x.id===id);if(a){a.reminderDone=true;a.updatedAt=Date.now();save();render()}}

/* ---------- ρυθμίσεις ---------- */
function renderSettings(){
  const s=db.settings;
  $('#app').innerHTML=`
  <div class="card"><h2>Στοιχεία επιχείρησης (εμφανίζονται στις εκτυπώσεις)</h2>
    <label>Επωνυμία</label><input value="${esc(s.name)}" oninput="db.settings.name=this.value;saveMeta()">
    <label>Δραστηριότητα</label><input value="${esc(s.activity)}" placeholder="π.χ. Κουρτίνες - Στόρια - Διακόσμηση" oninput="db.settings.activity=this.value;saveMeta()">
    <label>Διεύθυνση</label><input value="${esc(s.address)}" oninput="db.settings.address=this.value;saveMeta()">
    <div class="grid">
      <div><label>Τηλέφωνο</label><input value="${esc(s.phone)}" oninput="db.settings.phone=this.value;saveMeta()"></div>
      <div><label>Email</label><input value="${esc(s.email)}" oninput="db.settings.email=this.value;saveMeta()"></div>
      <div><label>ΑΦΜ</label><input value="${esc(s.afm)}" oninput="db.settings.afm=this.value;saveMeta()"></div>
      <div><label>ΔΟΥ</label><input value="${esc(s.doy)}" oninput="db.settings.doy=this.value;saveMeta()"></div>
      <div><label>Συντελεστής ΦΠΑ %</label><input type="number" step="0.1" value="${s.vat}" oninput="db.settings.vat=+this.value||0;saveMeta()"></div>
    </div>
  </div>

  <div class="card"><h2>Τιμοκατάλογος <span class="mute">(προτάσεις κατά την πληκτρολόγηση περιγραφής)</span></h2>
    <div id="pricelist"></div>
    <button class="btn sec sm" onclick="db.prices.push({cat:'rods',desc:'',unit:'τεμ',price:0,offer:false});saveMeta();drawPrices()">+ Προσθήκη τιμής</button>
  </div>

  <div class="card"><h2>☁ Αυτόματος συγχρονισμός (PC ↔ κινητό)</h2>
    <p class="mute">Συμπληρώστε τα ίδια δύο πεδία σε κάθε συσκευή. Τα δεδομένα συγχρονίζονται αυτόματα κάθε φορά που αποθηκεύετε και ανά 30 δευτερόλεπτα.</p>
    <label>Διεύθυνση Firebase Realtime Database</label>
    <input id="s_url" placeholder="https://το-έργο-σας-default-rtdb.europe-west1.firebasedatabase.app" value="${esc(sync.url||'')}">
    <label>Κωδικός καταστήματος (μακρύς, δικός σας, ίδιος σε όλες τις συσκευές)</label>
    <div class="row"><input id="s_code" style="flex:1" value="${esc(sync.code||'')}"><button class="btn sec sm" onclick="$('#s_code').value=uid()+uid()+uid()">Δημιουργία</button></div>
    <div class="row" style="margin-top:10px"><button class="btn" onclick="saveSync()">Αποθήκευση & συγχρονισμός</button><button class="btn sec" onclick="syncNow()">Συγχρονισμός τώρα</button></div>
    <details><summary>Οδηγίες ρύθμισης (μία φορά, δωρεάν)</summary>
      <ol class="mute">
        <li>Μπείτε στο console.firebase.google.com με λογαριασμό Google και δημιουργήστε ένα έργο.</li>
        <li>Build → <b>Realtime Database</b> → Create database (επιλέξτε Ευρώπη).</li>
        <li>Καρτέλα <b>Rules</b>: βάλτε <code>{"rules":{"curtain":{"$code":{".read":true,".write":true}}}}</code> και πατήστε Publish.</li>
        <li>Αντιγράψτε τη διεύθυνση της βάσης (πάνω στην καρτέλα Data) στο πεδίο παραπάνω.</li>
        <li>Δημιουργήστε κωδικό καταστήματος και βάλτε <b>τον ίδιο</b> σε PC και κινητό.</li>
      </ol>
      <p class="mute">Προσοχή: όποιος γνωρίζει τη διεύθυνση και τον κωδικό μπορεί να δει τα δεδομένα. Κρατήστε τον κωδικό μυστικό. Αν δύο συσκευές αλλάξουν την ίδια παραγγελία ταυτόχρονα, κερδίζει η πιο πρόσφατη αποθήκευση.</p>
    </details>
  </div>

  <div class="card"><h2>Αντίγραφο ασφαλείας</h2>
    <p class="mute">Κάντε εξαγωγή τακτικά, ακόμη και με ενεργό συγχρονισμό.</p>
    <div class="row"><button class="btn" onclick="exportData()">⬇ Εξαγωγή</button>
    <label class="btn sec" style="margin:0">⬆ Εισαγωγή<input type="file" accept=".json" hidden onchange="importData(this.files[0])"></label></div>
  </div>`;
  drawPrices();
}
function saveSync(){
  sync={url:$('#s_url').value.trim(),code:$('#s_code').value.trim()};
  localStorage.setItem(SK,JSON.stringify(sync));
  if(!sync.url||!sync.code){setMsg('');return}
  syncNow();
}
function drawPrices(){
  $('#pricelist').innerHTML=db.prices.map((p,i)=>`<div class="item"><div class="grid">
    <div><label>Κατηγορία</label><select onchange="db.prices[${i}].cat=this.value;saveMeta()">${CATS.map(c=>`<option value="${c.k}" ${p.cat===c.k?'selected':''}>${c.t}</option>`).join('')}</select></div>
    <div style="grid-column:span 2"><label>Περιγραφή</label><input value="${esc(p.desc)}" oninput="db.prices[${i}].desc=this.value;saveMeta()"></div>
    <div><label>Μονάδα</label><input value="${esc(p.unit)}" oninput="db.prices[${i}].unit=this.value;saveMeta()"></div>
    <div><label>Τιμή €</label><input type="number" step="0.01" value="${p.price}" oninput="db.prices[${i}].price=+this.value||0;saveMeta()"></div></div>
    <div class="row sp"><label class="row" style="gap:6px"><input type="checkbox" style="width:auto" ${p.offer?'checked':''} onchange="db.prices[${i}].offer=this.checked;saveMeta()"> Προσφορά</label>
    <button class="btn red sm" onclick="db.prices.splice(${i},1);saveMeta();drawPrices()">Αφαίρεση</button></div></div>`).join('');
}
function exportData(){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,1)],{type:'application/json'}));
  a.download='curtain-backup-'+today()+'.json';a.click();
}
function importData(f){
  if(!f)return;const r=new FileReader();
  r.onload=()=>{try{const d=JSON.parse(r.result);if(!d.orders)throw 0;
    if(confirm('Να αντικατασταθούν ΟΛΑ τα τρέχοντα δεδομένα με το αντίγραφο;')){db=norm(d);db.metaUpdated=Date.now();db.orders.forEach(o=>o.updatedAt=Date.now());save();go('list')}}catch(e){alert('Μη έγκυρο αρχείο αντιγράφου.')}};
  r.readAsText(f);
}
render();
syncNow();
