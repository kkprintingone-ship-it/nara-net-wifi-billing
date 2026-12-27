/* NARA NET frontend
 * Backend endpoint is configured by the operator in Settings.
 * Never place API secrets or admin passwords in this public file.
 */
(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const state = { page: 'dashboard', customers: [], packages: [], invoices: [], payments: [], settings: {} };
  const pageNames = {dashboard:'Dashboard',customers:'Pelanggan',packages:'Paket Internet',invoices:'Tagihan',payments:'Pembayaran',reports:'Laporan',settings:'Pengaturan'};
  const money = value => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(value)||0);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast = message => { const el=$('#toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600); };
  const backendUrl = () => localStorage.getItem('naraBackendUrl') || '';
  const api = async (action,payload={}) => {
    const url=backendUrl();
    if(!url) throw new Error('URL backend belum diatur. Buka menu Pengaturan.');
    const requestPayload={...payload};
    if(action!=='login' && action!=='health') requestPayload.token=sessionStorage.getItem('naraSessionToken')||'';
    const response=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,payload:requestPayload})});
    if(!response.ok) throw new Error('Backend merespons HTTP '+response.status);
    const result=await response.json();
    if(!result.ok) throw new Error(result.error || 'Permintaan gagal.');
    return result.data;
  };
  function navigate(page){
    if(!pageNames[page]) return;
    state.page=page;
    document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id==='page-'+page));
    document.querySelectorAll('.nav-link').forEach(el=>el.classList.toggle('active',el.dataset.page===page));
    $('#pageTitle').textContent=pageNames[page];$('#crumb').textContent=page.toUpperCase();
    $('#sidebar').classList.remove('open');
    if(page!=='settings') loadPage(page);
  }
  async function loadPage(page){
    try{
      const data=await api('getPageData',{page});
      if(page==='dashboard') renderDashboard(data);
      if(page==='customers'){state.customers=data.customers||[];renderCustomers();}
      if(page==='packages'){state.packages=data.packages||[];renderPackages();}
      if(page==='invoices'){state.invoices=data.invoices||[];renderInvoices();}
      if(page==='payments'){state.payments=data.payments||[];renderPayments();}
      if(page==='reports') renderReports(data);
      $('#connectionState').textContent='Backend terhubung';
    }catch(error){$('#connectionState').textContent='Belum terhubung'; if(backendUrl()) toast(error.message);}
  }
  function renderDashboard(data){
    $('#statCustomers').textContent=data.totalCustomers??'0';$('#statActive').textContent=data.activeCustomers??'0';
    $('#statUnpaid').textContent=data.unpaidInvoices??'0';$('#statRevenue').textContent=money(data.monthRevenue||0);
    const items=data.recentActivity||[];
    $('#recentActivity').innerHTML=items.length?items.map(item=>'<div class="activity-row"><b>'+esc(item.action)+'</b><small>'+esc(item.createdAt||'')+'</small></div>').join(''):'Belum ada aktivitas.';
  }
  function renderCustomers(){
    const q=($('#customerSearch').value||'').toLowerCase(),status=$('#customerStatus').value;
    const rows=state.customers.filter(c=>(!status||c.status===status)&&[c.id,c.name,c.whatsapp,c.address,c.packageName].join(' ').toLowerCase().includes(q));
    $('#customersTable').innerHTML=rows.length?rows.map(c=>'<tr><td>'+esc(c.id)+'</td><td><b>'+esc(c.name)+'</b></td><td>'+esc(c.whatsapp)+'</td><td>'+esc(c.packageName)+'</td><td>'+money(c.monthlyPrice)+'</td><td>'+esc(c.dueDay||'—')+'</td><td>'+statusPill(c.status)+'</td><td><button class="text-action" data-edit-customer="'+esc(c.id)+'">Edit</button></td></tr>').join(''):'<tr><td colspan="8" class="table-empty">Data pelanggan tidak ditemukan.</td></tr>';
    $('#customerCount').textContent=rows.length+' pelanggan';
  }
  function statusPill(status){let cls=status==='Aktif'?'good':status==='Isolir'?'warn':'muted';return '<span class="status '+cls+'">'+esc(status||'—')+'</span>';}
  function renderPackages(){const rows=state.packages;$('#packagesTable').innerHTML=rows.length?rows.map(p=>'<tr><td>'+esc(p.id)+'</td><td><b>'+esc(p.name)+'</b></td><td>'+esc(p.speed||'—')+'</td><td>'+money(p.price)+'</td><td>'+statusPill(p.status||'Aktif')+'</td><td><button class="text-action" data-edit-package="'+esc(p.id)+'">Edit</button></td></tr>').join(''):'<tr><td colspan="6" class="table-empty">Belum ada paket internet.</td></tr>';}
  function renderInvoices(){const q=($('#invoiceSearch').value||'').toLowerCase(),filter=$('#invoiceFilter').value;const rows=state.invoices.filter(i=>(!filter||i.status===filter)&&[i.id,i.customerName,i.period].join(' ').toLowerCase().includes(q));$('#invoicesTable').innerHTML=rows.length?rows.map(i=>'<tr><td>'+esc(i.id)+'</td><td>'+esc(i.customerName)+'</td><td>'+esc(i.period)+'</td><td>'+money(i.amount)+'</td><td>'+esc(i.dueDate)+'</td><td>'+statusPill(i.status)+'</td><td><button class="text-action" data-pay-invoice="'+esc(i.id)+'">Bayar</button></td></tr>').join(''):'<tr><td colspan="7" class="table-empty">Belum ada tagihan.</td></tr>';}
  function renderPayments(){const rows=state.payments;$('#paymentsTable').innerHTML=rows.length?rows.map(p=>'<tr><td>'+esc(p.date)+'</td><td>'+esc(p.id)+'</td><td>'+esc(p.customerName)+'</td><td>'+esc(p.method)+'</td><td>'+money(p.amount)+'</td><td>'+esc(p.officer||'—')+'</td><td><button class="text-action" data-receipt="'+esc(p.id)+'">Nota</button></td></tr>').join(''):'<tr><td colspan="7" class="table-empty">Belum ada pembayaran.</td></tr>';}
  function renderReports(data){$('#reportToday').textContent=money(data.todayRevenue||0);$('#reportMonth').textContent=money(data.monthRevenue||0);$('#reportReceivable').textContent=money(data.receivable||0);$('#reportContent').textContent='Laporan diperbarui dari data backend.';}
  function showDialog(title,fields,submit){
    $('#dialogTitle').textContent=title;$('#dialogFields').innerHTML=fields.map(f=>'<label class="field '+(f.full?'full':'')+'">'+esc(f.label)+(f.type==='select'?'<select name="'+esc(f.name)+'" '+(f.required?'required':'')+'>'+f.options.map(o=>'<option value="'+esc(o.value)+'">'+esc(o.label)+'</option>').join('')+'</select>':f.type==='textarea'?'<textarea name="'+esc(f.name)+'" rows="3"></textarea>':'<input name="'+esc(f.name)+'" type="'+esc(f.type||'text')+'" '+(f.required?'required':'')+' '+(f.step?'step="'+esc(f.step)+'"':'')+' placeholder="'+esc(f.placeholder||'')+'">')+'</label>').join('');
    $('#recordForm').onsubmit=async event=>{event.preventDefault();const button=$('#submitRecord');button.disabled=true;try{const values=Object.fromEntries(new FormData(event.target).entries());await submit(values);$('#recordDialog').close();toast('Data berhasil disimpan.');await loadPage(state.page);}catch(error){toast(error.message);}finally{button.disabled=false;}};
    $('#recordDialog').showModal();
  }
  function customerForm(customer={}){
    const packages=state.packages.map(p=>({value:p.id,label:p.name+' — '+money(p.price)}));
    showDialog(customer.id?'Edit Pelanggan':'Pelanggan Baru',[
      {name:'name',label:'Nama pelanggan',required:true},{name:'whatsapp',label:'Nomor WhatsApp',required:true},
      {name:'address',label:'Alamat',type:'textarea',full:true},{name:'installationLocation',label:'Lokasi pemasangan'},
      {name:'installationDate',label:'Tanggal pemasangan',type:'date'},{name:'packageId',label:'Paket internet',type:'select',options:packages},
      {name:'monthlyPrice',label:'Biaya bulanan',type:'number',step:'1',required:true},{name:'dueDay',label:'Tanggal jatuh tempo (1–28)',type:'number'},
      {name:'status',label:'Status',type:'select',options:['Aktif','Isolir','Nonaktif'].map(x=>({value:x,label:x}))}
    ],values=>api('saveCustomer',{...values,id:customer.id||''}));
  }
  function packageForm(){
    showDialog('Tambah Paket Internet',[{name:'name',label:'Nama paket',required:true},{name:'speed',label:'Kecepatan'},{name:'price',label:'Harga per bulan',type:'number',required:true},{name:'description',label:'Keterangan',type:'textarea',full:true}],values=>api('savePackage',values));
  }
  function paymentForm(invoice={}){
    showDialog('Catat Pembayaran',[
      {name:'invoiceId',label:'Nomor tagihan',required:true},{name:'amount',label:'Jumlah dibayar',type:'number',step:'1',required:true},
      {name:'method',label:'Metode pembayaran',type:'select',options:['Tunai','Transfer','QRIS'].map(x=>({value:x,label:x}))},
      {name:'reference',label:'Nomor referensi (opsional)'},{name:'notes',label:'Catatan',type:'textarea',full:true}
    ],values=>api('recordPayment',values));
  }
  async function testConnection(){try{const result=await api('health');$('#connectionHelp').textContent='Terhubung: '+(result.application||'NARA NET');$('#connectionState').textContent='Backend terhubung';toast('Koneksi berhasil.');}catch(e){$('#connectionHelp').textContent=e.message;toast(e.message);}}

  function showAuthenticated(isAuthenticated){
    $('#loginScreen').hidden=isAuthenticated;
    $('#appShell').hidden=!isAuthenticated;
  }
  async function submitLogin(event){
    event.preventDefault();
    const button=$('#loginButton'),message=$('#loginMessage');
    const endpoint=$('#loginBackendUrl').value.trim();
    if(!endpoint){message.textContent='Masukkan URL backend terlebih dahulu.';return;}
    localStorage.setItem('naraBackendUrl',endpoint);
    button.disabled=true;message.textContent='Memeriksa akun...';
    try{
      const result=await api('login',{email:$('#loginEmail').value,password:$('#loginPassword').value});
      sessionStorage.setItem('naraSessionToken',result.token);
      sessionStorage.setItem('naraUser',JSON.stringify(result.user||{}));
      $('#loginPassword').value='';
      showAuthenticated(true);
      $('#connectionState').textContent='Backend terhubung';
      await loadPage('dashboard');
    }catch(error){message.textContent=error.message;}
    finally{button.disabled=false;}
  }
  async function logout(){
    const token=sessionStorage.getItem('naraSessionToken')||'';
    try{await api('logout',{});}catch(_){}
    sessionStorage.removeItem('naraSessionToken');sessionStorage.removeItem('naraUser');
    showAuthenticated(false);$('#loginPassword').value='';$('#loginMessage').textContent='Silakan masuk kembali.';
  }

  $('#loginForm').addEventListener('submit',submitLogin);
  $('#logoutButton').addEventListener('click',logout);
  document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
  document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.go)));
  $('#menuButton').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
  $('#addCustomer').addEventListener('click',()=>customerForm());
  $('#addPackage').addEventListener('click',packageForm);
  $('#addPayment').addEventListener('click',()=>paymentForm());
  $('#customerSearch').addEventListener('input',renderCustomers);$('#customerStatus').addEventListener('change',renderCustomers);
  $('#invoiceSearch').addEventListener('input',renderInvoices);$('#invoiceFilter').addEventListener('change',renderInvoices);
  $('#generateInvoices').addEventListener('click',async()=>{if(!confirm('Buat tagihan untuk pelanggan aktif pada periode berjalan? Tagihan duplikat akan dilewati.'))return;try{const data=await api('generateMonthlyInvoices',{});toast('Tagihan dibuat: '+data.created+', dilewati: '+data.skipped);loadPage('invoices');}catch(e){toast(e.message);}});
  $('#customersTable').addEventListener('click',e=>{const id=e.target.dataset.editCustomer;if(id){const c=state.customers.find(x=>String(x.id)===id);if(c)customerForm(c);}});
  $('#packagesTable').addEventListener('click',e=>{if(e.target.dataset.editPackage)toast('Edit paket tersedia pada tahap backend berikutnya.');});
  $('#invoicesTable').addEventListener('click',e=>{const id=e.target.dataset.payInvoice;if(id)paymentForm({id});});
  $('#saveSettings').addEventListener('click',()=>{localStorage.setItem('naraBackendUrl',$('#backendUrl').value.trim());localStorage.setItem('naraBusinessName',$('#settingBusiness').value.trim());localStorage.setItem('naraWhatsapp',$('#settingPhone').value.trim());toast('Pengaturan browser disimpan.');});
  $('#testConnection').addEventListener('click',testConnection);
  $('#exportReport').addEventListener('click',()=>toast('Ekspor akan aktif setelah data laporan tersedia.'));
  const stored=backendUrl();if(stored){$('#backendUrl').value=stored;$('#loginBackendUrl').value=stored;}
  $('#todayLabel').textContent=new Intl.DateTimeFormat('id-ID',{dateStyle:'full'}).format(new Date());
  $('#year').textContent=new Date().getFullYear();
  const style=document.createElement('style');style.textContent='.status{padding:5px 8px;border-radius:20px;font-size:10px;font-weight:700}.status.good{background:#e7f7f0;color:#18845f}.status.warn{background:#fff3dd;color:#ae761e}.status.muted{background:#eef1f5;color:#758196}.text-action{border:0;background:none;color:#3269d8;font-size:11px;font-weight:700;cursor:pointer}.activity-row{display:flex;justify-content:space-between;padding:11px 0;border-bottom:1px solid #eff2f6}.activity-row small{color:#9aa5b4}';document.head.appendChild(style);
  if(sessionStorage.getItem('naraSessionToken')){showAuthenticated(true);loadPage('dashboard').catch(()=>{});}else{showAuthenticated(false);}
})();