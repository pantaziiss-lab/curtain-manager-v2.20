/* Pantazis Curtains 2.1.9 - Firebase deletion tombstones and sync repair */
(function(){
  const style=document.createElement('style');
  style.textContent=`
  .appt-measurement{background:#dbeafe}.appt-consultation{background:#fef3c7}.appt-installation{background:#dcfce7}.appt-other{background:#f3e8ff}
  .statgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}.statbox{background:#f7f5f0;border:1px solid #e5dfd3;border-radius:10px;padding:12px}.statbox b{display:block;font-size:1.25rem;margin-top:5px}
  .tablewrap{overflow:auto}table.data{width:100%;border-collapse:collapse;font-size:.9rem}table.data th,table.data td{border:1px solid #ddd;padding:8px;text-align:left;white-space:nowrap}table.data th{background:#f2efe8}
  .photo-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}.photo-grid img{width:100%;max-height:180px;object-fit:cover;border:1px solid #ddd;border-radius:8px}
  .monthgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.monthcell{min-height:70px;background:#fafafa;border:1px solid #ddd;border-radius:6px;padding:4px;font-size:.75rem}.monthcell.today{border:2px solid #b08d45}.monthcell .evt{display:block;border-radius:4px;padding:2px;margin-top:3px;overflow:hidden;text-overflow:ellipsis;background:#eee}
  .fieldchips{display:flex;gap:6px;flex-wrap:wrap}.fieldchips span{background:#30291d;color:#f1dfb8;padding:4px 8px;border-radius:5px;font-size:.8rem}
  .statbox{background:#151515!important;border-color:#554629!important;color:#f4f0e6}.tablewrap table.data th{background:#30291d;color:#f4e8cc}.tablewrap table.data td{background:#151515;color:#f4f0e6}.monthcell{background:#151515;color:#f4f0e6;border-color:#554629}.monthcell .evt{background:#30291d;color:#f1dfb8}
  `;
  document.head.appendChild(style);
})();

let activeCustomerId=null, calendarMonth=new Date(), measurementPrefillCustomer='', measurementEditId='', appointmentEditId='';
function appointmentTypeLabel(t){return ({measurement:'Επιμέτρηση',consultation:'Συζήτηση / επιλογή',installation:'Τοποθέτηση',other:'Άλλο'})[t]||'Άλλο'}
function customerName(c){return [c?.name,c?.surname].filter(Boolean).join(' ')||'Χωρίς όνομα'}
function customerOptions(selected=''){return '<option value="">— Χωρίς σύνδεση πελάτη —</option>'+db.customers.slice().sort((a,b)=>customerName(a).localeCompare(customerName(b),'el')).map(c=>`<option value="${c.id}" ${selected===c.id?'selected':''}>${esc(customerName(c))}${c.phone?' · '+esc(c.phone):''}</option>`).join('')}
function linkedCustomer(id){return db.customers.find(c=>c.id===id)}
function customerMetrics(id){
 const orders=db.orders.filter(o=>o.customerId===id),measures=db.measurements.filter(m=>m.customerId===id),appts=db.appointments.filter(a=>a.customerId===id),agreements=db.agreements.filter(a=>a.customerId===id),tx=db.transactions.filter(t=>t.customerId===id);
 return {orders,measures,appts,agreements,tx,income:tx.filter(t=>t.type==='income').reduce((s,t)=>s+(+t.amount||0),0),expense:tx.filter(t=>t.type==='expense').reduce((s,t)=>s+(+t.amount||0),0)};
}
function renderCustomers(){
 const rows=db.customers.slice().sort((a,b)=>customerName(a).localeCompare(customerName(b),'el'));
 $('#app').innerHTML=`<div class="card"><div class="row sp"><h2>Πελατολόγιο</h2><span class="badge">${rows.length} πελάτες</span></div>
 <div class="grid"><div><label>Όνομα</label><input id="c_name"></div><div><label>Επώνυμο</label><input id="c_surname"></div><div><label>Κινητό</label><input id="c_phone" type="tel"></div><div><label>Email</label><input id="c_email" type="email"></div><div><label>Οδός / αριθμός</label><input id="c_address"></div><div><label>Περιοχή</label><input id="c_area"></div></div><label>Σημειώσεις</label><textarea id="c_notes" rows="2"></textarea><button class="btn" onclick="addCustomer()">+ Καταχώρηση πελάτη</button></div>
 <div class="card"><h2>Καρτέλες πελατών</h2>${rows.length?rows.map(c=>{const m=customerMetrics(c.id);return `<div class="item"><div class="row sp"><b>${esc(customerName(c))}</b><span class="badge">${m.agreements.length} συμφωνίες</span></div><div class="mute">${esc(c.phone||'')} ${c.email?'· '+esc(c.email):''} ${c.area?'· '+esc(c.area):''}</div><div class="row sp"><span class="mute">${m.measures.length} μετρήσεις · ${m.appts.length} ραντεβού · ${m.orders.length} προσφορές</span><b>Έσοδα ${eur(m.income)}</b></div><button class="btn sec sm" onclick="openCustomer('${c.id}')">Άνοιγμα καρτέλας</button></div>`}).join(''):'<p class="mute">Δεν υπάρχουν πελάτες ακόμη.</p>'}</div>`;
}
function addCustomer(){
 const v=id=>$('#c_'+id).value.trim();if(!v('name')&&!v('surname')&&!v('phone')){alert('Συμπληρώστε τουλάχιστον όνομα ή τηλέφωνο.');return}
 db.customers.push({id:uid(),name:v('name'),surname:v('surname'),phone:v('phone'),email:v('email'),address:v('address'),area:v('area'),notes:v('notes'),createdAt:Date.now(),updatedAt:Date.now()});save();renderCustomers();
}
function openCustomer(id){activeCustomerId=id;if(view!=='customer')pantazisViewStack.push('customer');history.pushState({pantazisView:'customer'},'','#customer');view='customer';render()}
function renderCustomerProfile(id){
 const c=linkedCustomer(id);if(!c){go('customers');return}const m=customerMetrics(id);
 $('#app').innerHTML=`<div class="card"><div class="row sp"><h2>${esc(customerName(c))}</h2><button class="btn sec sm" onclick="go('customers')">← Πελατολόγιο</button></div><div class="grid"><div><label>Όνομα</label><input id="ce_name" value="${esc(c.name||'')}"></div><div><label>Επώνυμο</label><input id="ce_surname" value="${esc(c.surname||'')}"></div><div><label>Τηλέφωνο</label><input id="ce_phone" value="${esc(c.phone||'')}"></div><div><label>Email</label><input id="ce_email" value="${esc(c.email||'')}"></div><div><label>Διεύθυνση</label><input id="ce_address" value="${esc(c.address||'')}"></div><div><label>Περιοχή</label><input id="ce_area" value="${esc(c.area||'')}"></div></div><label>Σημειώσεις</label><textarea id="ce_notes" rows="2">${esc(c.notes||'')}</textarea><button class="btn sec sm" onclick="saveCustomerEdits('${c.id}')">Αποθήκευση στοιχείων πελάτη</button><div class="statgrid"><div class="statbox">Προσφορές<b>${m.orders.length}</b></div><div class="statbox">Μετρήσεις<b>${m.measures.length}</b></div><div class="statbox">Ραντεβού<b>${m.appts.length}</b></div><div class="statbox">Συμφωνίες<b>${m.agreements.length}</b></div><div class="statbox">Εισπράξεις<b>${eur(m.income)}</b></div><div class="statbox">Έξοδα<b>${eur(m.expense)}</b></div></div><div class="row" style="margin-top:12px"><button class="btn sm" onclick="newMeasurementForCustomer('${c.id}')">+ Μέτρηση</button><button class="btn sm" onclick="quickCustomerPayment('${c.id}')">+ Είσπραξη</button><button class="btn sm" onclick="go('appointments')">+ Ραντεβού</button><button class="btn sm" onclick="go('agreements')">+ Συμφωνία</button><button class="btn sm" onclick="go('finance')">+ Συναλλαγή</button></div></div>
 <div class="card"><h2>Σχετικές προσφορές</h2>${m.orders.map(o=>`<div class="item">#${o.number} · ${fmtDate(o.date)} · ${eur(totals(o).total)} <button class="btn sec sm" onclick="openOrder('${o.id}')">Άνοιγμα</button></div>`).join('')||'<p class="mute">Δεν υπάρχουν συνδεδεμένες προσφορές.</p>'}</div>
 <div class="card"><h2>Μετρήσεις</h2>${m.measures.map(x=>`<div class="item">${fmtDate(x.date)} · ${esc(x.category||'Μέτρηση')} · ${esc(x.details||'').slice(0,150)} <button class="btn sec sm" onclick="printMeasurement('${x.id}')">Εκτύπωση</button></div>`).join('')||'<p class="mute">Δεν υπάρχουν μετρήσεις.</p>'}</div>
 <div class="card"><h2>Συμφωνίες & εισπράξεις</h2>${m.agreements.map(a=>`<div class="item">${esc(a.title)} · ${eur(a.amount)} · ${esc(a.status)}</div>`).join('')||'<p class="mute">Δεν υπάρχουν συμφωνίες.</p>'}${m.tx.map(t=>`<div class="item">${t.type==='income'?'Είσπραξη':'Έξοδο'} · ${eur(t.amount)} · ${fmtDate(t.date)} · ${esc(t.note)}</div>`).join('')}</div>`;
}

// Measurements: structured job type fields, links, camera/gallery and image markup support.
function renderMeasurements(){
 const rows=db.measurements.slice().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
 $('#app').innerHTML=`<div class="card"><div class="row sp"><h2>Επιμετρήσεις</h2><span class="badge">${rows.length} καταχωρίσεις</span></div>
 <div class="grid">
 <div><label>Επώνυμο</label><input id="m_surname" placeholder="Επώνυμο"></div>
 <div><label>Όνομα</label><input id="m_name" placeholder="Όνομα"></div>
 <div><label>Τηλέφωνο</label><input id="m_phone" type="tel"></div>
 <div><label>Σταθερό</label><input id="m_landline" type="tel"></div>
 <div><label>Οδός</label><input id="m_street"></div>
 <div><label>Αριθμός</label><input id="m_number"></div>
 <div><label>Περιοχή</label><input id="m_area"></div>
 <div><label>Όροφος</label><input id="m_floor"></div>
 <div><label>Κουδούνι</label><input id="m_bell"></div>
 <div><label>Ημέρα</label><input id="m_day" type="date" value="${today()}"></div>
 <div><label>Ώρα</label><input id="m_time" type="time"></div>
 <div><label>Ημερομηνία υπενθύμισης</label><input id="m_reminder" type="date"></div>
 <div><label>Ώρα υπενθύμισης</label><input id="m_reminder_time" type="time" value="09:00"></div>
 </div>
 <h3>Μετρήσεις</h3><div id="measurement_items"></div><button class="btn sec" onclick="addMeasurementItem()">+ Προσθήκη μέτρησης / χώρου</button>
 <label>Περιγραφή / πρόσθετες πληροφορίες</label><textarea id="m_details" rows="3" placeholder="Γενικές πληροφορίες για την επιμέτρηση..."></textarea><label>Σημειώσεις</label><textarea id="m_notes" rows="2"></textarea>
 <button class="btn" onclick="addMeasurementV2()">Αποθήκευση επιμέτρησης</button></div>
 <div class="card"><h2>Καταχωρημένες επιμετρήσεις</h2>${rows.map(m=>`<div class="item"><b>${esc([m.surname,m.name].filter(Boolean).join(' ')||'Χωρίς όνομα')}</b><div class="mute">${fmtDate(m.date)} · ${esc(m.category||'Επιμέτρηση')} · ${m.items?.length||1} μετρήσεις · ${(m.items||[]).reduce((n,it)=>n+(it.photos||[]).length,0)+(m.photos?.length||0)} φωτογραφίες</div><div>${esc(m.details||'').replace(/\\n/g,'<br>')}</div><div class="row"><button class="btn sec sm" onclick="editMeasurement('${m.id}')">✏ Επεξεργασία</button><button class="btn sec sm" onclick="previewMeasurement('${m.id}')">👁 Προβολή</button><button class="btn sec sm" onclick="downloadMeasurement('${m.id}')">⬇ Λήψη PDF</button><button class="btn sec sm" onclick="printMeasurement('${m.id}')">🖨 Εκτύπωση</button><button class="btn red sm" onclick="deleteMeasurement('${m.id}')">Διαγραφή</button></div></div>`).join('')||'<p class="mute">Δεν υπάρχουν επιμετρήσεις.</p>'}</div>`;
 window._measurementPhotos=[];window._measurementItemCount=0;addMeasurementItem();
 if(measurementEditId){
  const rec=db.measurements.find(x=>x.id===measurementEditId);if(rec){
   $('#m_name').value=rec.name||'';$('#m_surname').value=rec.surname||'';$('#m_phone').value=rec.phone||'';$('#m_landline').value=rec.landline||'';$('#m_street').value=rec.street||'';$('#m_number').value=rec.number||'';$('#m_area').value=rec.area||'';$('#m_floor').value=rec.floor||'';$('#m_bell').value=rec.bell||'';$('#m_day').value=rec.date||today();$('#m_time').value=rec.time||'';$('#m_reminder').value=rec.reminderDate||'';$('#m_reminder_time').value=rec.reminderTime||'09:00';$('#m_details').value=rec.details||'';$('#m_notes').value=rec.notes||'';
   const host=$('#measurement_items');host.innerHTML='';window._measurementItemCount=0;
   (rec.items?.length?rec.items:[{room:'',category:rec.category||'Ραφές',fields:rec.fields||{},notes:''}]).forEach(it=>{addMeasurementItem();const el=host.lastElementChild;el.querySelector('[data-room]').value=it.room||'';el.querySelector('[data-category]').value=it.category||'Άλλο';el.querySelector('.measurement-fields').innerHTML=measurementFieldMarkup(it.category||'Άλλο',el.dataset.itemIndex);const sewing=el.querySelector('[data-mf="Είδος ραφής"]');if(sewing&&sewing.value)measurementSewingMarkup(sewing.value,el.dataset.itemIndex,sewing);el.querySelectorAll('[data-mf]').forEach(f=>{const val=(it.fields||{})[f.dataset.mf];if(f.type==='radio')f.checked=f.value===val;else if(f.type==='checkbox')f.checked=!!val;else f.value=val||''});el.querySelector('[data-item-notes]').value=it.notes||'';el._photos=JSON.parse(JSON.stringify(it.photos||[]));renderItemPhotos(el);});
   if(rec.photos?.length&&host.lastElementChild)host.lastElementChild._photos=[...(host.lastElementChild._photos||[]),...JSON.parse(JSON.stringify(rec.photos))];if(host.lastElementChild)renderItemPhotos(host.lastElementChild);window._measurementPhotos=[];
   const b=document.querySelector('#app .card button[onclick="addMeasurementV2()"]');if(b)b.textContent='Αποθήκευση αλλαγών επιμέτρησης';if(b)b.insertAdjacentHTML('afterend',' <button type="button" class="btn sec" onclick="cancelMeasurementEdit()">Ακύρωση</button>');
  }
 } else { measurementPrefillCustomer=''; }
}
function measurementFieldMarkup(cat,index){
 const textField=(label,key=label)=>`<div><label>${esc(label)}</label><input data-mf="${esc(key)}" placeholder="${esc(label)}"></div>`;
 const yesNo=(label)=>`<div class="mf-choice"><label>${esc(label)}</label><div class="row" style="gap:14px;align-items:center"><label><input type="radio" name="mf_${index}_${label}" data-mf="${esc(label)}" value="Ναι"> Ναι</label><label><input type="radio" name="mf_${index}_${label}" data-mf="${esc(label)}" value="Όχι"> Όχι</label></div></div>`;
 const choice=(label,options)=>`<div class="mf-choice"><label>${esc(label)}</label><div class="row" style="gap:14px;align-items:center;flex-wrap:wrap">${options.map(o=>`<label><input type="radio" name="mf_${index}_${label}" data-mf="${esc(label)}" value="${esc(o)}"> ${esc(o)}</label>`).join('')}</div></div>`;
 const commonCorners=choice('Γωνίες (cm)',['7','10','15'])+textField('Γωνίες ΤΜΧ');
 if(cat==='Roller')return textField('Κωδικός')+textField('Πλάτος (cm)')+textField('Ύψος (cm)')+`<div><label>Ύφασμα</label><input data-mf="Πλάτος υφάσματος (cm)" placeholder="Πλάτος υφάσματος (cm)"></div>`+`<div><label>Κατασκευή</label><select data-mf="Κατασκευή"><option value="">Επιλογή</option><option>Απλό</option><option>Κασετίνα</option></select></div>`+choice('Χειριστήριο',['Δεξιά','Αριστερά'])+choice('Τύλιξη',['Μακριά','Κοντά'])+choice('Τοποθέτηση',['Οροφής','Τοίχου'])+commonCorners+textField('Τεμάχια');
 if(cat==='Roman')return textField('Ύψος (cm)')+textField('Περσίδες')+`<div><label>Σχέδιο</label><label><input type="checkbox" data-mf="Σχέδιο" value="Ναι"> Ναι</label></div>`+choice('Χειριστήριο',['Δεξιά','Αριστερά'])+choice('Μηχανισμός',['Δεξιά','Αριστερά'])+textField('Ύφασμα')+yesNo('Προεκτάσεις')+commonCorners+textField('Τεμάχια')+yesNo('Φόδρα');
 if(cat==='Κουρτινόξυλα')return textField('Πλάτος (cm)')+textField('Ύψος (cm)')+textField('Ροζέτα')+textField('Άκρα')+textField('Πάχος σωλήνα')+textField('Ύφασμα')+textField('Ύφασμα ψιλό')+textField('Ύφασμα χοντρό')+textField('Πλαϊνά')+textField('Ραφές')+commonCorners;
 if(cat==='Ραφές')return `<div><label>Είδη ραφών</label><select data-mf="Είδος ραφής" onchange="measurementSewingMarkup(this.value,${index},this)"><option value="">Επιλογή είδους</option><option>Ραφή απλή</option><option>Wave</option><option>Vanity</option><option>Αμερικανική</option><option>Άλλο / χειροκίνητη προσθήκη</option></select></div><div class="sewing-fields"></div>`+textField('Χειροκίνητη προσθήκη είδους ραφής','Πρόσθετο είδος ραφής')+commonCorners;
 const defs={'Σιδηρόδρομοι':['Πλάτος (cm)','Τύπος','Φινίρισμα','Μηχανισμός','Κωδικός'],'Περσίδες':['Πλάτος (cm)','Ύψος (cm)','Χειριστήριο','Πάχος','Κωδικός','Τεμάχια'],'Άλλο':['Προϊόν','Πλάτος (cm)','Ύψος (cm)','Ποσότητα']};
 return textField('Ύφασμα')+(defs[cat]||defs['Άλλο']).map(x=>textField(x)).join('')+commonCorners;
}
function measurementSewingMarkup(kind,index,select){
 const host=select?.closest('.measurement-fields')?.querySelector('.sewing-fields');if(!host)return;
 const tf=(label)=>`<div><label>${esc(label)}</label><input data-mf="${esc(label)}" placeholder="${esc(label)}"></div>`;
 const lining=(kind==='Ραφή απλή'||kind==='Vanity'||kind==='Αμερικανική')?`<div><label>Φόδρα</label><select data-mf="Φόδρα"><option value="">Επιλογή</option><option>Εσωτερική</option><option>Εξωτερική</option></select></div>`:'';
 const hem=(kind==='Ραφή απλή'||kind==='Wave'||kind==='Vanity'||kind==='Αμερικανική')?tf('Στρίφωμα'):'';
 const weight=(kind==='Ραφή απλή'||kind==='Wave'||kind==='Vanity')?tf('Βαρύδι'):'';
 host.innerHTML=tf('Πλάτος (cm)')+tf('Ύψος (cm)')+tf('Φύλλα')+lining+hem+weight;
}
function addMeasurementItem(){
 const host=$('#measurement_items');if(!host)return;const i=window._measurementItemCount++;
 const el=document.createElement('div');el.className='card measurement-subitem';el.dataset.itemIndex=i;
 el.innerHTML=`<div class="row sp"><b>Μέτρηση ${i+1}</b><button type="button" class="btn red sm" onclick="this.closest('.measurement-subitem').remove()">Αφαίρεση</button></div><div class="grid"><div><label>Δωμάτιο / χώρος</label><input data-room placeholder="π.χ. Σαλόνι"></div><div><label>Τύπος εργασίας</label><select data-category onchange="this.closest('.measurement-subitem').querySelector('.measurement-fields').innerHTML=measurementFieldMarkup(this.value,${i})"><option>Ραφές</option><option>Roller</option><option>Roman</option><option>Κουρτινόξυλα</option><option>Σιδηρόδρομοι</option><option>Περσίδες</option><option>Άλλο</option></select></div></div><div class="grid measurement-fields">${measurementFieldMarkup('Ραφές',i)}</div><label>Παρατηρήσεις χώρου</label><textarea data-item-notes rows="2"></textarea><label>Φωτογραφίες αυτού του χώρου (έως 3)</label><input type="file" accept="image/*" capture="environment" multiple onchange="loadItemPhotos(this)"><div class="photo-grid" data-item-photo-preview></div>`;
 host.appendChild(el);
}

async function loadItemPhotos(input){
 const el=input.closest('.measurement-subitem');el._photos=el._photos||[];
 for(const f of Array.from(input.files||[])){
  if(!f.type.startsWith('image/'))continue;
  if(el._photos.length>=3){alert('Μέχρι 3 φωτογραφίες ανά χώρο.');break;}
  const data=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(f)});
  const compressed=await new Promise(resolve=>{const im=new Image();im.onload=()=>{const scale=Math.min(1,1200/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext('2d').drawImage(im,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',.68))};im.onerror=()=>resolve(data);im.src=data});
  el._photos.push({name:f.name,data:compressed});
 }
 renderItemPhotos(el);input.value='';
}
function renderItemPhotos(el){const host=el?.querySelector('[data-item-photo-preview]');if(!host)return;host.innerHTML=(el._photos||[]).map((p,i)=>`<div><img src="${p.data}" alt="${esc(p.name||'Φωτογραφία')}"><button type="button" class="btn red sm" onclick="removeItemPhoto(this,${i})">Αφαίρεση</button></div>`).join('')}
function removeItemPhoto(btn,i){const el=btn.closest('.measurement-subitem');el._photos.splice(i,1);renderItemPhotos(el)}
function measurementFields(){const item=document.querySelector('.measurement-subitem');if(item){const cat=item.querySelector('[data-category]').value;item.querySelector('.measurement-fields').innerHTML=measurementFieldMarkup(cat,0)}}
async function loadMeasurementPhotos(files){
 window._measurementPhotos=window._measurementPhotos||[];const preview=$('#m_photo_preview');
 for(const f of Array.from(files||[])){
  if(!f.type.startsWith('image/'))continue;
  if(window._measurementPhotos.length>=3){alert('Μπορείτε να προσθέσετε έως 3 φωτογραφίες ανά επιμέτρηση.');break;}
  const raw=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(f)});
  const compressed=await new Promise(resolve=>{const im=new Image();im.onload=()=>{const scale=Math.min(1,1200/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext('2d').drawImage(im,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',.68))};im.onerror=()=>resolve(raw);im.src=raw});
  window._measurementPhotos.push({name:f.name,data:compressed});
 }
 preview.innerHTML=(window._measurementPhotos||[]).map((p,i)=>`<div><img src="${p.data}" alt="${esc(p.name)}"><button class="btn sec sm" onclick="annotateMeasurementPhoto(${i})">Σχεδίαση</button><button class="btn red sm" onclick="removeMeasurementPhoto(${i})">Αφαίρεση</button></div>`).join('');
}
function removeMeasurementPhoto(i){window._measurementPhotos.splice(i,1);loadMeasurementPhotos([])}
function annotateMeasurementPhoto(i){
 const p=window._measurementPhotos[i];if(!p)return;
 document.getElementById('photoAnnotator')?.remove();
 const modal=document.createElement('div');modal.id='photoAnnotator';modal.style='position:fixed;inset:0;background:#000d;z-index:9999;display:flex;align-items:center;justify-content:center;padding:10px';
 modal.innerHTML=`<div style="background:white;border-radius:12px;padding:12px;max-width:900px;width:100%;max-height:95vh;overflow:auto"><b>Σχεδίαση πάνω στη φωτογραφία</b><p class="mute">Σχεδιάστε με το δάχτυλο ή το ποντίκι. Η γραμμή είναι κόκκινη.</p><canvas id="annotCanvas" style="display:block;max-width:100%;max-height:68vh;width:auto;height:auto;border:1px solid #aaa;touch-action:none;margin:auto"></canvas><div class="row" style="margin-top:10px"><button class="btn" id="annotSave">Αποθήκευση σχεδίου</button><button class="btn sec" id="annotCancel">Άκυρο</button></div></div>`;
 document.body.appendChild(modal);const canvas=$('#annotCanvas'),ctx=canvas.getContext('2d'),img=new Image();img.onload=()=>{canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;ctx.drawImage(img,0,0)};img.src=p.data;
 let drawing=false;const pos=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}};
 canvas.onpointerdown=e=>{drawing=true;canvas.setPointerCapture(e.pointerId);const q=pos(e);ctx.beginPath();ctx.moveTo(q.x,q.y)};
 canvas.onpointermove=e=>{if(!drawing)return;const q=pos(e);ctx.lineWidth=Math.max(3,canvas.width/350);ctx.lineCap='round';ctx.strokeStyle='#e00000';ctx.lineTo(q.x,q.y);ctx.stroke()};
 canvas.onpointerup=()=>drawing=false;canvas.onpointercancel=()=>drawing=false;
 $('#annotSave').onclick=()=>{window._measurementPhotos[i].data=canvas.toDataURL('image/jpeg',.75);modal.remove();loadMeasurementPhotos([])};$('#annotCancel').onclick=()=>modal.remove();
}
function editMeasurement(id){measurementEditId=id;renderMeasurements();window.scrollTo(0,0)}
function cancelMeasurementEdit(){measurementEditId='';renderMeasurements()}
function addMeasurementV2(){
 const v=id=>$('#m_'+id)?.value?.trim()||'';const customer=linkedCustomer(v('customer'));
 const items=[...document.querySelectorAll('.measurement-subitem')].map(el=>{
  const fields={};el.querySelectorAll('[data-mf]').forEach(x=>{if(x.type==='radio'){if(x.checked)fields[x.dataset.mf]=x.value}else if(x.type==='checkbox'){if(x.checked)fields[x.dataset.mf]=x.value||'Ναι'}else if(x.value.trim())fields[x.dataset.mf]=x.value.trim()});
  return {room:el.querySelector('[data-room]')?.value.trim()||'',category:el.querySelector('[data-category]')?.value||'Άλλο',fields,notes:el.querySelector('[data-item-notes]')?.value.trim()||'',photos:el._photos||[]};
 }).filter(x=>x.room||Object.keys(x.fields).length||x.notes);
 if(!items.length){alert('Συμπληρώστε τουλάχιστον έναν χώρο ή κάποια στοιχεία μέτρησης.');return}
 const record={id:measurementEditId||uid(),customerId:'',appointmentId:'',agreementId:'',category:items.map(x=>x.category).join(', '),date:v('day'),time:v('time'),name:v('name'),surname:v('surname'),phone:v('phone'),landline:v('landline'),street:v('street'),number:v('number'),area:v('area'),floor:v('floor'),bell:v('bell'),reminderDate:v('reminder'),reminderTime:v('reminder_time'),reminderDone:false,details:v('details'),notes:v('notes'),items,fields:items[0].fields,photos:window._measurementPhotos||[],updatedAt:Date.now()};
 if(measurementEditId){const old=db.measurements.find(x=>x.id===measurementEditId);if(old)Object.assign(old,record,{id:measurementEditId,createdAt:old.createdAt});measurementEditId='';}else db.measurements.push(record);save();renderMeasurements();
}
// Calendar + customer contact actions
function renderAppointments(){
 const editing=appointmentEditId?db.appointments.find(x=>x.id===appointmentEditId):null;
 const rows=db.appointments.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||''));const y=calendarMonth.getFullYear(),m=calendarMonth.getMonth();const first=new Date(y,m,1),start=(first.getDay()+6)%7,days=new Date(y,m+1,0).getDate();const cells=[];
 for(let i=0;i<start;i++)cells.push('<div class="monthcell"></div>');for(let d=1;d<=days;d++){const key=y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');const ev=rows.filter(a=>a.date===key);cells.push(`<div class="monthcell ${key===today()?'today':''}"><b>${d}</b>${ev.map(a=>`<span class="evt appt-${esc(a.type||'other')}">${esc(a.time||'')} ${esc(a.name||'')} ${esc(a.surname||'')}</span>`).join('')}</div>`)}
 $('#app').innerHTML=`<div class="card"><div class="row sp"><h2>Ημερολόγιο ραντεβού</h2><span class="badge">${rows.length} ραντεβού</span></div><div class="row sp"><button class="btn sec sm" onclick="changeCalendar(-1)">← Προηγούμενος</button><b>${first.toLocaleDateString('el-GR',{month:'long',year:'numeric'})}</b><button class="btn sec sm" onclick="changeCalendar(1)">Επόμενος →</button></div><div class="monthgrid" style="margin-top:10px">${['Δε','Τρ','Τε','Πε','Πα','Σα','Κυ'].map(x=>`<div style="text-align:center;font-weight:bold">${x}</div>`).join('')}${cells.join('')}</div><div class="fieldchips" style="margin-top:8px"><span>🟦 Επιμέτρηση</span><span>🟨 Συζήτηση</span><span>🟩 Τοποθέτηση</span><span>🟪 Άλλο</span></div></div>
 <div class="card"><h2>${editing?'Επεξεργασία ραντεβού':'Νέο ραντεβού'}</h2><div class="grid"><div><label>Πελάτης (προαιρετικά)</label><select id="a_customer">${customerOptions(editing?.customerId||'')}</select></div><div><label>Τύπος επίσκεψης</label><select id="a_type">${[['measurement','Επιμέτρηση'],['consultation','Συζήτηση / επιλογή'],['installation','Τοποθέτηση'],['other','Άλλο']].map(([v,l])=>`<option value="${v}" ${editing?.type===v?'selected':''}>${l}</option>`).join('')}</select></div><div><label>Όνομα</label><input id="a_name" value="${esc(editing?.name||'' )}"></div><div><label>Επώνυμο</label><input id="a_surname" value="${esc(editing?.surname||'' )}"></div><div><label>Κινητό</label><input id="a_mobile" type="tel" value="${esc(editing?.mobile||'' )}"></div><div><label>Email</label><input id="a_email" type="email" value="${esc(editing?.email||'' )}"></div><div><label>Ημερομηνία</label><input id="a_date" type="date" value="${esc(editing?.date||today())}"></div><div><label>Ώρα</label><input id="a_time" type="time" value="${esc(editing?.time||'' )}"></div><div><label>Περιοχή</label><input id="a_area" value="${esc(editing?.area||'' )}"></div><div><label>Οδός / αριθμός</label><input id="a_street" value="${esc(editing?.street||'' )}"></div><div><label>Προσωπική υπενθύμιση</label><input id="a_reminder" type="date" value="${esc(editing?.reminderDate||'' )}"></div></div><label>Σημείωση</label><textarea id="a_note" rows="2">${esc(editing?.note||'')}</textarea><button class="btn" onclick="addAppointmentV2()">${editing?'Αποθήκευση αλλαγών':'+ Αποθήκευση ραντεβού'}</button>${editing?`<button class="btn sec" onclick="appointmentEditId='';renderAppointments()">Ακύρωση επεξεργασίας</button>`:''}</div>
 <div class="card"><h2>Προγραμματισμένα ραντεβού</h2>${rows.map(a=>`<div class="item"><div class="row sp"><b>${fmtDate(a.date)} ${esc(a.time||'')} · ${esc(a.name)} ${esc(a.surname)}</b><span class="badge appt-${esc(a.type||'other')}">${appointmentTypeLabel(a.type)}</span></div><div class="mute">${esc(a.area||'')} · ${esc(a.street||'')}</div><div class="row">${a.mobile?`<a class="btn sec sm" href="tel:${esc(a.mobile)}">Κλήση</a><a class="btn sec sm" href="sms:${esc(a.mobile)}?body=${encodeURIComponent('Καλησπέρα, επιβεβαιώνουμε το ραντεβού μας στις '+fmtDate(a.date)+' και ώρα '+(a.time||'')+'. Pantazis Curtains.')}">SMS</a>`:''}${a.email?`<a class="btn sec sm" href="mailto:${esc(a.email)}?subject=${encodeURIComponent('Ραντεβού Pantazis Curtains')}">Email</a>`:''}${(a.street||a.area)?`<a class="btn sec sm" target="_blank" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([a.street,a.area,'Greece'].filter(Boolean).join(', '))}">Οδηγίες Maps</a><button class="btn sec sm" onclick="toggleAppointmentMap('${a.id}')">Προεπισκόπηση χάρτη</button>`:''}<button class="btn sec sm" onclick="editAppointment('${a.id}')">✏ Επεξεργασία</button><button class="btn sec sm" onclick="previewAppointment('${a.id}')">👁 Προβολή</button><button class="btn sec sm" onclick="downloadAppointment('${a.id}')">⬇ Λήψη PDF</button><button class="btn sec sm" onclick="printAppointment('${a.id}')">Εκτύπωση</button><button class="btn red sm" onclick="deleteAppointment('${a.id}')">Διαγραφή</button></div><div id="map_${a.id}" hidden style="margin-top:8px"><iframe title="Χάρτης ραντεβού" width="100%" height="220" style="border:0;border-radius:8px" loading="lazy" src="https://maps.google.com/maps?q=${encodeURIComponent([a.street,a.area,'Greece'].filter(Boolean).join(', '))}&output=embed"></iframe></div></div>`).join('')||'<p class="mute">Δεν υπάρχουν ραντεβού.</p>'}</div>`;
}
function changeCalendar(n){calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+n,1);renderAppointments()}
function addAppointmentV2(){
 const v=id=>$('#a_'+id)?.value?.trim()||'';const c=linkedCustomer(v('customer'));const name=v('name')||c?.name||'',surname=v('surname')||c?.surname||'';if(!v('date')){alert('Επιλέξτε ημερομηνία.');return}if(!name&&!surname&&!v('mobile')){alert('Συμπληρώστε πελάτη ή τηλέφωνο.');return}
 const data={customerId:v('customer'),type:v('type'),name,surname,mobile:v('mobile')||c?.phone||'',email:v('email')||c?.email||'',date:v('date'),time:v('time'),area:v('area')||c?.area||'',street:v('street')||c?.address||'',reminderDate:v('reminder'),note:v('note'),updatedAt:Date.now()};
 if(appointmentEditId){const old=db.appointments.find(x=>x.id===appointmentEditId);if(old)Object.assign(old,data);appointmentEditId='';}else db.appointments.push({id:uid(),...data,reminderDone:false});save();renderAppointments();
}
function editAppointment(id){appointmentEditId=id;renderAppointments();window.scrollTo(0,0)}

// Agreements: payments and automatic completion at or above agreed amount.
function agreementPaid(a){return db.transactions.filter(t=>t.type==='income'&&t.agreementId===a.id).reduce((s,t)=>s+(+t.amount||0),0)}
function refreshAgreementStatuses(){db.agreements.forEach(a=>{const paid=agreementPaid(a);a.status=paid>=(+a.amount||0)?'Ολοκληρωμένη':'Εκκρεμής';a.paid=paid;a.balance=Math.max(0,(+a.amount||0)-paid)})}
function renderAgreements(){refreshAgreementStatuses();const rows=db.agreements.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 $('#app').innerHTML=`<div class="card"><h2>Νέα συμφωνία</h2><div class="grid"><div><label>Πελάτης</label><select id="g_customer">${customerOptions()}</select></div><div><label>Σχετική προσφορά (προαιρετικά)</label><select id="g_order"><option value="">— Καμία —</option>${db.orders.map(o=>`<option value="${o.id}">#${o.number} · ${esc(customerName(o.customer))} · ${eur(totals(o).total)}</option>`).join('')}</select></div><div><label>Τίτλος / έργο</label><input id="g_title" placeholder="π.χ. Κουρτίνες σαλονιού"></div><div><label>Ημερομηνία</label><input id="g_date" type="date" value="${today()}"></div><div><label>Συμφωνημένη αξία (€)</label><input id="g_amount" type="number" min="0" step="0.01"></div></div><label>Σημειώσεις</label><textarea id="g_notes" rows="2"></textarea><button class="btn" onclick="addAgreement()">+ Δημιουργία συμφωνίας</button></div>
 <div class="card"><h2>Συμφωνίες και εκκρεμότητες</h2>${rows.map(a=>{const c=linkedCustomer(a.customerId);const paid=agreementPaid(a);return `<div class="item"><div class="row sp"><b>${esc(a.title)}</b><span class="badge ${paid>=(+a.amount||0)?'paid':'quote'}">${paid>=(+a.amount||0)?'Ολοκληρωμένη':'Εκκρεμής'}</span></div><div>${esc(customerName(c))} · ${fmtDate(a.date)}</div><div class="statgrid"><div>Συμφωνημένο<b>${eur(a.amount)}</b></div><div>Εισπράξεις<b>${eur(paid)}</b></div><div>Υπόλοιπο<b>${eur(Math.max(0,a.amount-paid))}</b></div></div><div class="mute">${db.transactions.filter(t=>t.agreementId===a.id&&t.type==='income').map(t=>`${esc(t.paymentKind||'Είσπραξη')}: ${eur(t.amount)} · ${fmtDate(t.date)}`).join('<br>')||'Δεν υπάρχουν πληρωμές'}</div><div class="row" style="margin-top:8px"><button class="btn sec sm" onclick="quickAgreementPayment('${a.id}')">+ Είσπραξη</button><button class="btn red sm" onclick="deleteAgreement('${a.id}')">Διαγραφή</button></div></div>`}).join('')||'<p class="mute">Δεν υπάρχουν συμφωνίες.</p>'}</div>`;
}
function addAgreement(){const v=id=>$('#g_'+id).value.trim(),amount=Number(v('amount'));if(!v('customer')){alert('Επιλέξτε πελάτη.');return}if(!v('title')||!(amount>0)){alert('Συμπληρώστε τίτλο και συμφωνημένη αξία.');return}db.agreements.push({id:uid(),customerId:v('customer'),orderId:v('order'),title:v('title'),date:v('date'),amount,notes:v('notes'),status:'Εκκρεμής',createdAt:Date.now(),updatedAt:Date.now()});save();renderAgreements()}
function quickAgreementPayment(id){const a=db.agreements.find(x=>x.id===id);if(!a)return;const kind=prompt('Είδος πληρωμής: γράψε Προκαταβολή, Ενδιάμεση ή Εξόφληση','Προκαταβολή');if(kind===null)return;const amount=prompt('Ποσό είσπραξης (€):');if(amount===null)return;const n=Number(amount.replace(',','.'));if(!(n>0)){alert('Μη έγκυρο ποσό.');return}const date=prompt('Ημερομηνία πληρωμής (ΕΕΕΕ-ΜΜ-ΗΗ)',today());if(!date)return;db.transactions.push({id:uid(),type:'income',customerId:a.customerId,agreementId:id,amount:n,date,method:'Μετρητά',paymentKind:kind,note:kind+' συμφωνίας '+a.title,updatedAt:Date.now()});refreshAgreementStatuses();save();renderAgreements()}
function deleteAgreement(id){if(!confirm('Διαγραφή συμφωνίας; Οι συναλλαγές της δεν θα διαγραφούν.'))return;db.agreements=db.agreements.filter(a=>a.id!==id);save();renderAgreements()}

function renderFinance(){const rows=db.transactions.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));const inc=rows.filter(t=>t.type==='income').reduce((s,t)=>s+(+t.amount||0),0),out=rows.filter(t=>t.type==='expense').reduce((s,t)=>s+(+t.amount||0),0);
 $('#app').innerHTML=`<div class="card"><h2>Οικονομική διαχείριση</h2><div class="statgrid"><div class="statbox">Σύνολο εσόδων<b>${eur(inc)}</b></div><div class="statbox">Σύνολο εξόδων<b>${eur(out)}</b></div><div class="statbox">Καθαρή διαφορά<b>${eur(inc-out)}</b></div></div></div><div class="card"><h2>Νέα συναλλαγή</h2><div class="grid"><div><label>Τύπος</label><select id="t_type"><option value="income">Έσοδο / είσπραξη</option><option value="expense">Έξοδο / πληρωμή</option></select></div><div><label>Πελάτης (προαιρετικά)</label><select id="t_customer">${customerOptions()}</select></div><div><label>Συμφωνία (προαιρετικά)</label><select id="t_agreement"><option value="">— Καμία —</option>${db.agreements.map(a=>`<option value="${a.id}">${esc(a.title)} · ${eur(a.amount)}</option>`).join('')}</select></div><div><label>Ποσό (€)</label><input id="t_amount" type="number" min="0" step="0.01"></div><div><label>Ημερομηνία</label><input id="t_date" type="date" value="${today()}"></div><div><label>Μέθοδος</label><select id="t_method"><option>Μετρητά</option><option>Κάρτα</option><option>Τραπεζική κατάθεση</option><option>Άλλο</option></select></div></div><label>Περιγραφή</label><input id="t_note"><button class="btn" onclick="addTransaction()">+ Καταχώρηση συναλλαγής</button></div><div class="card"><h2>Κινήσεις</h2>${rows.map(t=>`<div class="item"><div class="row sp"><b>${t.type==='income'?'Έσοδο':'Έξοδο'} · ${eur(t.amount)}</b><span class="mute">${fmtDate(t.date)}</span></div><div>${esc(customerName(linkedCustomer(t.customerId)))} ${t.agreementId?'· '+esc(db.agreements.find(a=>a.id===t.agreementId)?.title||'Συμφωνία'):''}</div><div class="mute">${esc(t.method)} · ${esc(t.note)}</div><button class="btn red sm" onclick="deleteTransaction('${t.id}')">Διαγραφή</button></div>`).join('')||'<p class="mute">Δεν υπάρχουν συναλλαγές.</p>'}</div>`;
}
function addTransaction(){const v=id=>$('#t_'+id).value.trim(),amount=Number(v('amount'));if(!(amount>0)){alert('Συμπληρώστε έγκυρο ποσό.');return}const a=db.agreements.find(x=>x.id===v('agreement'));db.transactions.push({id:uid(),type:v('type'),customerId:v('customer')||a?.customerId||'',agreementId:v('agreement'),amount,date:v('date'),method:v('method'),note:v('note'),updatedAt:Date.now()});refreshAgreementStatuses();save();renderFinance()}
function deleteTransaction(id){if(!confirm('Διαγραφή συναλλαγής;'))return;db.transactions=db.transactions.filter(t=>t.id!==id);refreshAgreementStatuses();save();renderFinance()}

function renderStats(){refreshAgreementStatuses();const months={};db.agreements.forEach(a=>{const k=(a.date||'').slice(0,7)||'Χωρίς ημερομηνία';months[k]=(months[k]||0)+(+a.amount||0)});const inc=db.transactions.filter(t=>t.type==='income').reduce((s,t)=>s+(+t.amount||0),0),out=db.transactions.filter(t=>t.type==='expense').reduce((s,t)=>s+(+t.amount||0),0),pending=db.agreements.filter(a=>a.status!=='Ολοκληρωμένη');
 $('#app').innerHTML=`<div class="card"><h2>Στατιστική εικόνα επιχείρησης</h2><div class="statgrid"><div class="statbox">Πελάτες<b>${db.customers.length}</b></div><div class="statbox">Συμφωνίες<b>${db.agreements.length}</b></div><div class="statbox">Εκκρεμείς συμφωνίες<b>${pending.length}</b></div><div class="statbox">Εισπράξεις<b>${eur(inc)}</b></div><div class="statbox">Πληρωμές / έξοδα<b>${eur(out)}</b></div><div class="statbox">Διαφορά<b>${eur(inc-out)}</b></div></div></div><div class="card"><h2>Συμφωνίες ανά μήνα</h2><div class="tablewrap"><table class="data"><thead><tr><th>Μήνας</th><th>Συμφωνημένη αξία</th></tr></thead><tbody>${Object.entries(months).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${eur(v)}</td></tr>`).join('')||'<tr><td colspan="2">Δεν υπάρχουν δεδομένα</td></tr>'}</tbody></table></div></div><div class="card"><h2>Στατιστικά ανά πελάτη</h2><div class="tablewrap"><table class="data"><thead><tr><th>Πελάτης</th><th>Συμφωνίες</th><th>Εισπράξεις</th></tr></thead><tbody>${db.customers.map(c=>{const m=customerMetrics(c.id);return `<tr><td>${esc(customerName(c))}</td><td>${m.agreements.length}</td><td>${eur(m.income)}</td></tr>`}).join('')||'<tr><td colspan="3">Δεν υπάρχουν πελάτες</td></tr>'}</tbody></table></div></div><div class="card"><h2>Εκκρεμείς συμφωνίες</h2>${pending.map(a=>`<div class="item">${esc(a.title)} · ${esc(customerName(linkedCustomer(a.customerId)))} · Υπόλοιπο ${eur(Math.max(0,a.amount-agreementPaid(a)))}</div>`).join('')||'<p class="mute">Δεν υπάρχουν εκκρεμείς συμφωνίες.</p>'}</div>`;
}

// Add customer association field to existing order editor without changing legacy order data.
const _renderEditOriginal=renderEdit;
renderEdit=function(){_renderEditOriginal();const card=[...document.querySelectorAll('#app .card')].find(x=>x.querySelector('h2')?.textContent?.includes('Στοιχεία πελάτη'));if(card){const wrap=document.createElement('div');wrap.innerHTML=`<label>Σύνδεση με καρτέλα πελάτη (προαιρετικά)</label><select id="orderCustomerLink" onchange="cur.customerId=this.value">${customerOptions(cur.customerId||'')}</select>`;card.insertBefore(wrap,card.children[1]);}}
// Extend order model to retain customer links in saved records.
const _persistOriginal=persist;
persist=function(){cur.customerId=cur.customerId||$('#orderCustomerLink')?.value||'';return _persistOriginal()}
// When an appointment/customer is selected, prefill contact details.
document.addEventListener('change',e=>{if(e.target?.id==='m_agreement'){const ag=db.agreements.find(a=>a.id===e.target.value);if(ag&&$('#m_customer'))$('#m_customer').value=ag.customerId||'';}if(e.target?.id==='a_customer'){const c=linkedCustomer(e.target.value);if(!c)return;[['name',c.name],['surname',c.surname],['mobile',c.phone],['email',c.email],['area',c.area],['street',c.address]].forEach(([k,v])=>{const el=$('#a_'+k);if(el&&!el.value)el.value=v||''})}});

// Προεπισκόπηση και εξαγωγή εγγράφων (προσφορά, επιμέτρηση, ραντεβού).
window.PantazisPrintOriginal = window.printCurrentDocument;
let pantazisDocumentMode = 'print';
let pantazisDocumentTitle = '';
function pantazisBuildDocumentHtml(title){
 const styles=[...document.querySelectorAll('style')].map(x=>x.textContent).join('\n');
 const base=document.baseURI;
 return `<!doctype html><html lang="el"><head><meta charset="utf-8"><base href="${base}"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${styles}\nhtml,body{background:#fff!important;margin:0;padding:0}#printArea{display:block!important;padding:8mm!important;max-width:210mm;margin:0 auto}img{max-width:100%}</style></head><body><div id="printArea">${document.getElementById('printArea').innerHTML}</div></body></html>`;
}
function pantazisShowPreview(title){
 const modal=document.createElement('div');modal.id='pantazis-preview-modal';modal.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.72);display:flex;flex-direction:column;padding:12px;box-sizing:border-box';
 const html=pantazisBuildDocumentHtml(title);
 modal.innerHTML=`<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;background:#fff;padding:10px;border-radius:10px 10px 0 0"><b style="margin-right:auto;align-self:center">${esc(title)}</b><button class="btn sec sm" onclick="pantazisPreviewPrint()">🖨 Εκτύπωση</button><button class="btn sm" onclick="pantazisPreviewDownload()">⬇ Λήψη PDF</button><button class="btn red sm" onclick="document.getElementById('pantazis-preview-modal').remove()">Κλείσιμο ✕</button></div><iframe title="Προεπισκόπηση εγγράφου" style="border:0;background:#fff;flex:1;width:100%;border-radius:0 0 10px 10px"></iframe>`;
 document.body.appendChild(modal);modal.querySelector('iframe').srcdoc=html;
 modal.dataset.title=title;
}
async function pantazisExportCurrent(title){
 const modal=document.getElementById('pantazis-preview-modal');
 const frame=modal?.querySelector('iframe');
 const source=frame?.contentDocument?.getElementById('printArea')||document.getElementById('printArea');
 if(!window.PantazisDocumentExport?.createPdf){alert('Δεν φορτώθηκε η λειτουργία PDF. Κάντε ξανά build από το GitHub Actions.');return}
 const filename=(title.replace(/[^\p{L}\p{N}-]+/gu,'-').replace(/-+/g,'-')||'Pantazis-Curtains')+'-'+new Date().toISOString().slice(0,10)+'.pdf';
 try{const result=await window.PantazisDocumentExport.createPdf(source,filename);alert(result.location==='Λήψεις'?'Το PDF κατέβηκε στις Λήψεις.':'Το PDF αποθηκεύτηκε στα Έγγραφα. Μπορείτε επίσης να το επιλέξετε από το παράθυρο κοινοποίησης.');}
 catch(e){console.error(e);alert('Δεν ήταν δυνατή η δημιουργία ή αποθήκευση PDF: '+(e?.message||e));}
}
function pantazisPreviewPrint(){if(window.PantazisPrintOriginal)window.PantazisPrintOriginal(pantazisDocumentTitle||'Pantazis Curtains')}
function pantazisPreviewDownload(){pantazisExportCurrent(pantazisDocumentTitle||'Pantazis Curtains')}
window.printCurrentDocument=async function(title){
 pantazisDocumentTitle=title||'Pantazis Curtains';
 if(pantazisDocumentMode==='preview'){pantazisShowPreview(pantazisDocumentTitle);pantazisDocumentMode='print';return}
 if(pantazisDocumentMode==='download'){pantazisDocumentMode='print';await pantazisExportCurrent(pantazisDocumentTitle);return}
 return window.PantazisPrintOriginal?.(pantazisDocumentTitle);
};
async function previewOrder(id){const o=db.orders.find(x=>x.id===id);if(!o)return;cur=JSON.parse(JSON.stringify(o));isNew=false;pantazisDocumentMode='preview';await printOrder()}
async function downloadOrder(id){const o=db.orders.find(x=>x.id===id);if(!o)return;cur=JSON.parse(JSON.stringify(o));isNew=false;pantazisDocumentMode='download';await printOrder()}
function previewCurrentOrder(){pantazisDocumentMode='preview';return printOrder()}
function downloadCurrentOrder(){pantazisDocumentMode='download';return printOrder()}
async function previewMeasurement(id){pantazisDocumentMode='preview';return printMeasurement(id)}
async function downloadMeasurement(id){pantazisDocumentMode='download';return printMeasurement(id)}
async function previewAppointment(id){pantazisDocumentMode='preview';return printAppointment(id)}
async function downloadAppointment(id){pantazisDocumentMode='download';return printAppointment(id)}

refreshAgreementStatuses();
render();

async function printMeasurement(id){
 const m=db.measurements.find(x=>x.id===id);if(!m)return;const c=linkedCustomer(m.customerId);
 const person=c?customerName(c):[m.name,m.surname].filter(Boolean).join(' ')||'Χωρίς πελάτη';
 const items=m.items?.length?m.items:[{room:'',category:m.category||'Επιμέτρηση',fields:m.fields||{},notes:''}];
 const sections=items.map((it,i)=>{const rows=Object.entries(it.fields||{}).filter(([k,v])=>v).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('');return `<section style="page-break-inside:avoid;margin:16px 0"><h3>${i+1}. ${esc(it.room||'Χωρίς αναφορά χώρου')} — ${esc(it.category||'Επιμέτρηση')}</h3>${rows?`<table class="dimensions-grid"><thead><tr><th>Πεδίο</th><th>Τιμή</th></tr></thead><tbody>${rows}</tbody></table>`:''}${it.notes?`<p><b>Παρατηρήσεις:</b> ${esc(it.notes)}</p>`:''}</section>`}).join('');
 const photos=(m.photos||[]).map(p=>`<div style="display:inline-block;width:30%;margin:1%;vertical-align:top"><img src="${p.data}" style="width:100%;max-height:180px;object-fit:contain;border:1px solid #aaa"><div style="font-size:8pt">${esc(p.name||'Φωτογραφία')}</div></div>`).join('');
 $('#printArea').innerHTML=`${bizHeader()}<h2 style="text-align:center;margin:10px 0 18px">ΕΠΙΜΕΤΡΗΣΗ</h2><p><b>Πελάτης:</b> ${esc(person)} ${m.phone?` · <b>Τηλέφωνο:</b> ${esc(m.phone)}`:''}</p><p><b>Ημερομηνία:</b> ${fmtDate(m.date)}</p>${sections}<h3>Γενική περιγραφή</h3><div class="offer-intro">${esc(m.details||'').replace(/\r?\n/g,'<br>')}</div>${m.notes?`<h3>Γενικές σημειώσεις</h3><p>${esc(m.notes).replace(/\r?\n/g,'<br>')}</p>`:''}${photos?`<h3>Φωτογραφίες</h3><div>${photos}</div>`:''}`;
 await printCurrentDocument('Pantazis Curtains - Επιμέτρηση');
}
function toggleAppointmentMap(id){const el=$('#map_'+id);if(el)el.hidden=!el.hidden}

function newMeasurementForCustomer(id){measurementPrefillCustomer=id;go('measure')}
function quickCustomerPayment(id){const c=linkedCustomer(id);const raw=prompt('Ποσό είσπραξης από '+customerName(c)+' (€):');if(raw===null)return;const amount=Number(raw.replace(',','.'));if(!(amount>0)){alert('Μη έγκυρο ποσό.');return}db.transactions.push({id:uid(),type:'income',customerId:id,agreementId:'',amount,date:today(),method:'Μετρητά',note:'Άμεση είσπραξη πελάτη',updatedAt:Date.now()});save();renderCustomerProfile(id)}

function saveCustomerEdits(id){const c=linkedCustomer(id);if(!c)return;['name','surname','phone','email','address','area','notes'].forEach(k=>{const el=$('#ce_'+k);if(el)c[k]=el.value.trim()});c.updatedAt=Date.now();save();renderCustomerProfile(id)}


// 2.1.7: ανεξάρτητη επιμέτρηση, έντυπα A4, τοποθετήσεις και υπενθυμίσεις.
function pantazisContactRows(m){
 const fields=[['Επώνυμο',m.surname],['Όνομα',m.name],['Τηλέφωνο',m.phone],['Σταθερό',m.landline],['Οδός',m.street],['Αριθμός',m.number],['Περιοχή',m.area],['Όροφος',m.floor],['Κουδούνι',m.bell],['Ημέρα',fmtDate(m.date)],['Ώρα',m.time]];
 return `<table class="dimensions-grid contact-grid"><tbody>${fields.map(([k,v])=>`<tr><th>${k}</th><td>${esc(v||'')}</td></tr>`).join('')}</tbody></table>`;
}
async function printMeasurement(id){
 const m=db.measurements.find(x=>x.id===id);if(!m)return;
 const items=m.items?.length?m.items:[{room:'',category:m.category||'Επιμέτρηση',fields:m.fields||{},notes:''}];
 const sections=items.map((it,i)=>{const rows=Object.entries(it.fields||{}).filter(([k,v])=>v!==''&&v!=null).map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');const pics=(it.photos||[]).map(p=>`<div class="a4-photo"><img src="${p.data}"><div>${esc(p.name||'Φωτογραφία')}</div></div>`).join('');return `<section class="a4-section"><h3>${i+1}. ${esc(it.room||'Χωρίς αναφορά χώρου')} — ${esc(it.category||'Επιμέτρηση')}</h3>${rows?`<table class="dimensions-grid"><tbody>${rows}</tbody></table>`:''}${it.notes?`<p><b>Παρατηρήσεις:</b> ${esc(it.notes)}</p>`:''}${pics?`<div class="a4-photos">${pics}</div>`:''}</section>`}).join('');
 const legacyPhotos=(m.photos||[]).map(p=>`<div class="a4-photo"><img src="${p.data}"><div>${esc(p.name||'Φωτογραφία')}</div></div>`).join('');const photos=legacyPhotos;
 $('#printArea').innerHTML=`${bizHeader()}<h2 class="a4-title">ΕΠΙΜΕΤΡΗΣΗ</h2>${pantazisContactRows(m)}${sections}${m.details?`<h3>Γενική περιγραφή</h3><div class="offer-intro">${esc(m.details).replace(/\r?\n/g,'<br>')}</div>`:''}${m.notes?`<h3>Γενικές σημειώσεις</h3><p>${esc(m.notes).replace(/\r?\n/g,'<br>')}</p>`:''}${photos?`<h3>Φωτογραφίες</h3><div class="a4-photos">${photos}</div>`:''}`;
 await printCurrentDocument('Pantazis Curtains - Επιμέτρηση');
}
async function printInstallation(id){
 const a=db.installations.find(x=>x.id===id);if(!a)return;
 $('#printArea').innerHTML=`${bizHeader()}<h2 class="a4-title">ΕΝΤΟΛΗ ΤΟΠΟΘΕΤΗΣΗΣ</h2><table class="dimensions-grid"><tbody>${[['Επώνυμο',a.surname],['Όνομα',a.name],['Κινητό',a.mobile],['Σταθερό',a.landline],['Ημερομηνία',fmtDate(a.date)],['Ώρα',a.time],['Οδός',a.street],['Αριθμός',a.number],['Περιοχή',a.area],['Όροφος',a.floor],['Κουδούνι',a.bell],['Κατάσταση',a.status],['Ημερομηνία υπενθύμισης',fmtDate(a.reminderDate)]].map(([k,v])=>`<tr><th>${k}</th><td>${esc(v||'')}</td></tr>`).join('')}</tbody></table><h3>Εργασίες / είδη προς τοποθέτηση</h3><div class="offer-intro">${esc(a.tasks||'').replace(/\r?\n/g,'<br>')}</div>${a.notes?`<h3>Σημειώσεις</h3><p>${esc(a.notes).replace(/\r?\n/g,'<br>')}</p>`:''}`;
 await printCurrentDocument('Pantazis Curtains - Τοποθέτηση');
}
async function previewInstallation(id){pantazisDocumentMode='preview';return printInstallation(id)}
async function downloadInstallation(id){pantazisDocumentMode='download';return printInstallation(id)}
async function pantazisScheduleReminder(kind,record){
 if(!record?.reminderDate)return;
 const when=new Date(`${record.reminderDate}T${record.reminderTime||record.time||'09:00'}:00`);
 if(Number.isNaN(when.getTime())||when.getTime()<=Date.now())return;
 const title=kind==='measurement'?'Υπενθύμιση επιμέτρησης':kind==='installation'?'Υπενθύμιση τοποθέτησης':'Υπενθύμιση ραντεβού';
 const body=[record.surname,record.name,record.tasks||record.details||record.note].filter(Boolean).join(' · ')||'Pantazis Curtains';
 try{
  if(window.PantazisNotifications?.schedule){await window.PantazisNotifications.schedule({id:Math.abs(String(record.id).split('').reduce((a,c)=>a+c.charCodeAt(0),0)),title,body,at:when.toISOString()});return;}
  if('Notification'in window&&Notification.permission==='granted')setTimeout(()=>new Notification(title,{body}),Math.max(0,when.getTime()-Date.now()));
 }catch(e){console.warn('Reminder scheduling failed',e)}
}
const _saveInstallationReminder=addInstallation;
addInstallation=function(){_saveInstallationReminder();const r=db.installations[db.installations.length-1];if(r)pantazisScheduleReminder('installation',r)};

// Include measurement reminders in the reminder centre and badge count.
const _dueCountBeforeMeasurement=dueCount;
dueCount=function(){return _dueCountBeforeMeasurement()+db.measurements.filter(m=>m.reminderDate&&m.reminderDate<=today()&&!m.reminderDone).length};
const _renderRemBeforeMeasurement=renderRem;
renderRem=function(){
 _renderRemBeforeMeasurement();
 const host=$('#app');if(!host)return;
 const list=db.measurements.filter(m=>m.reminderDate&&!m.reminderDone).map(m=>`<div class="card"><b>⏰ ${fmtDate(m.reminderDate)} · Επιμέτρηση</b><div>${esc(m.surname||'')} ${esc(m.name||'')} · ${esc(m.street||'')} ${esc(m.number||'')} · ${esc(m.area||'')}</div><button class="btn sm" onclick="remMeasurementDone('${m.id}')">✓ Ολοκληρώθηκε</button></div>`).join('');
 if(list)host.insertAdjacentHTML('beforeend',list);
};
function remMeasurementDone(id){const m=db.measurements.find(x=>x.id===id);if(m){m.reminderDone=true;m.updatedAt=Date.now();save();render()}}
// Preserve correct record identity when editing and rescheduling a reminder.
const _measurementSaveReminderFix=addMeasurementV2;
addMeasurementV2=function(){const id=measurementEditId;_measurementSaveReminderFix();const r=db.measurements.find(x=>x.id===id)||db.measurements[db.measurements.length-1];if(r)pantazisScheduleReminder('measurement',r)};
const _appointmentSaveReminderFix=addAppointmentV2;
addAppointmentV2=function(){const id=appointmentEditId;_appointmentSaveReminderFix();const r=db.appointments.find(x=>x.id===id)||db.appointments[db.appointments.length-1];if(r)pantazisScheduleReminder('appointment',r)};
