/**
 * NARA NET – WIFI BILLING SYSTEM
 * Google Apps Script backend for Google Sheets.
 *
 * IMPORTANT SECURITY:
 * This starter uses Apps Script deployment access controls. Deploy as
 * "Execute as: User accessing the web app" where practical, and restrict
 * access to your authorized Google Workspace/accounts. Do not publish
 * sensitive customer data to anonymous users. For consumer Gmail deployments,
 * add a verified server-side identity/allowlist layer before production use.
 */
const NARA = {
  APP: 'NARA NET',
  // Spreadsheet ID supplied by the owner. This ID is not an authentication secret.
  DB_SPREADSHEET_ID: '1_QQVN7qAR1elcehUoH-ejlIxGcHC_Qa4xY89gJmdZfw',
  SHEETS: {
    PELANGGAN: ['id','nama','whatsapp','alamat','lokasi_pemasangan','tanggal_pemasangan','paket_id','harga_bulanan','tanggal_jatuh_tempo','status','created_at','updated_at'],
    PAKET: ['id','nama','kecepatan','harga','keterangan','status','created_at','updated_at'],
    TAGIHAN: ['id','pelanggan_id','nama_pelanggan','periode','tanggal_terbit','tanggal_jatuh_tempo','jumlah','jumlah_terbayar','status','created_at'],
    PEMBAYARAN: ['id','tagihan_id','pelanggan_id','nama_pelanggan','tanggal','jumlah','metode','referensi','catatan','petugas','created_at'],
    PENGATURAN: ['key','value','updated_at'],
    PETUGAS: ['id','nama','email','role','status','created_at'],
    LOG_AKTIVITAS: ['id','waktu','pengguna','aksi','detail']
  }
};

function doGet(e) {
  const action = e && e.parameter && e.parameter.action;
  if (action === 'health') return json_({ok:true,data:{application:NARA.APP,version:'0.1.0'}});
  return HtmlService.createHtmlOutput('NARA NET API aktif. Gunakan endpoint POST dari aplikasi.');
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(body.action || '');
    const payload = body.payload || {};
    const data = dispatch_(action, payload);
    return json_({ok:true,data:data});
  } catch (err) {
    return json_({ok:false,error:String(err && err.message || err)});
  }
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function dispatch_(action, payload) {
  // Public actions are deliberately limited to health and login.
  if (action === 'health') return {application:NARA.APP,version:'0.1.0'};
  if (action === 'login') return login_(payload);
  if (action === 'logout') { logout_(payload); return {success:true}; }
  const session = requireSession_(payload.token);
  switch (action) {
    case 'getPageData': return getPageData_(String(payload.page || 'dashboard'));
    case 'saveCustomer':
      requireRole_(session, ['Admin','Petugas']);
      return saveCustomer_(payload);
    case 'savePackage':
      requireRole_(session, ['Admin']);
      return savePackage_(payload);
    case 'generateMonthlyInvoices':
      requireRole_(session, ['Admin']);
      return generateMonthlyInvoices_();
    case 'recordPayment':
      requireRole_(session, ['Admin','Petugas']);
      return recordPayment_(payload);
    default: throw new Error('Aksi tidak dikenal: ' + action);
  }
}

// Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD in Apps Script
// Project Settings > Script Properties, then run this function once.
// The plaintext properties are deleted after the password hash is stored.
function setInitialAdmin() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('ADMIN_PASSWORD_HASH')) throw new Error('Admin sudah diinisialisasi.');
  const email = String(props.getProperty('INITIAL_ADMIN_EMAIL') || '').trim().toLowerCase();
  const password = String(props.getProperty('INITIAL_ADMIN_PASSWORD') || '');
  if (!email || password.length < 12) throw new Error('Isi INITIAL_ADMIN_EMAIL dan password minimal 12 karakter di Script Properties.');
  const salt = Utilities.getUuid();
  props.setProperties({
    ADMIN_EMAIL: email,
    ADMIN_PASSWORD_SALT: salt,
    ADMIN_PASSWORD_HASH: passwordHash_(password, salt),
    ADMIN_ROLE: 'Admin'
  });
  props.deleteProperty('INITIAL_ADMIN_EMAIL');
  props.deleteProperty('INITIAL_ADMIN_PASSWORD');
  log_('SYSTEM','Inisialisasi admin',email);
  return {success:true,email:email};
}

function login_(p) {
  const props = PropertiesService.getScriptProperties();
  const email = String(p.email || '').trim().toLowerCase();
  const password = String(p.password || '');
  const savedEmail = String(props.getProperty('ADMIN_EMAIL') || '').toLowerCase();
  const salt = props.getProperty('ADMIN_PASSWORD_SALT') || '';
  const expected = props.getProperty('ADMIN_PASSWORD_HASH') || '';
  if (!expected || email !== savedEmail || passwordHash_(password, salt) !== expected) {
    throw new Error('Email atau password salah.');
  }
  const token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g,'');
  const session = {email:email,role:props.getProperty('ADMIN_ROLE') || 'Admin',createdAt:new Date().toISOString()};
  CacheService.getScriptCache().put('nara_session_' + token, JSON.stringify(session), 21600);
  return {token:token,user:{email:session.email,role:session.role},expiresIn:21600};
}

function requireSession_(token) {
  if (!token) throw new Error('Sesi berakhir. Silakan login kembali.');
  const raw = CacheService.getScriptCache().get('nara_session_' + String(token));
  if (!raw) throw new Error('Sesi berakhir. Silakan login kembali.');
  return JSON.parse(raw);
}

function requireRole_(session, allowed) {
  if (allowed.indexOf(session.role) === -1) throw new Error('Anda tidak memiliki izin untuk tindakan ini.');
}

function logout_(p) {
  if (p.token) CacheService.getScriptCache().remove('nara_session_' + String(p.token));
}

function passwordHash_(password, salt) {
  let value = String(salt) + ':' + String(password);
  for (let i = 0; i < 2000; i++) {
    const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8);
    value = Utilities.base64Encode(bytes);
  }
  return value;
}
function setupDatabase() {
  const ss = database_();
  Object.keys(NARA.SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = NARA.SHEETS[name];
    if (sh.getLastRow() === 0) {
      sh.getRange(1,1,1,headers.length).setValues([headers]);
      sh.setFrozenRows(1);
      sh.getRange(1,1,1,headers.length).setFontWeight('bold').setBackground('#101c35').setFontColor('#ffffff');
    } else {
      const current = sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getValues()[0];
      if (headers.some((h,i)=>current[i] !== h)) throw new Error('Header sheet '+name+' tidak sesuai. Periksa sebelum menjalankan setup ulang.');
    }
  });
  log_('SYSTEM','Inisialisasi database','Sheet database diperiksa/dibuat.');
  return {success:true,sheets:Object.keys(NARA.SHEETS)};
}

function getPageData_(page) {
  if (page === 'dashboard') {
    const customers=readObjects_('PELANGGAN'), invoices=readObjects_('TAGIHAN'), payments=readObjects_('PEMBAYARAN');
    const now=new Date(), month=Utilities.formatDate(now,Session.getScriptTimeZone(),'yyyy-MM');
    const monthRevenue=payments.filter(p=>String(p.tanggal).slice(0,7)===month).reduce((s,p)=>s+num_(p.jumlah),0);
    return {
      totalCustomers:customers.length,
      activeCustomers:customers.filter(c=>c.status==='Aktif').length,
      unpaidInvoices:invoices.filter(i=>i.status!=='Lunas').length,
      monthRevenue:monthRevenue,
      recentActivity:readObjects_('LOG_AKTIVITAS').slice(-8).reverse().map(x=>({action:x.aksi,createdAt:x.waktu}))
    };
  }
  if (page === 'customers') return {customers:readObjects_('PELANGGAN').map(mapCustomer_)};
  if (page === 'packages') return {packages:readObjects_('PAKET').map(mapPackage_)};
  if (page === 'invoices') return {invoices:readObjects_('TAGIHAN').map(mapInvoice_)};
  if (page === 'payments') return {payments:readObjects_('PEMBAYARAN').map(mapPayment_)};
  if (page === 'reports') {
    const payments=readObjects_('PEMBAYARAN'), invoices=readObjects_('TAGIHAN'), now=new Date();
    const today=Utilities.formatDate(now,Session.getScriptTimeZone(),'yyyy-MM-dd');
    const month=today.slice(0,7);
    return {
      todayRevenue:payments.filter(p=>String(p.tanggal).slice(0,10)===today).reduce((s,p)=>s+num_(p.jumlah),0),
      monthRevenue:payments.filter(p=>String(p.tanggal).slice(0,7)===month).reduce((s,p)=>s+num_(p.jumlah),0),
      receivable:invoices.reduce((s,i)=>s+Math.max(0,num_(i.jumlah)-num_(i.jumlah_terbayar)),0)
    };
  }
  throw new Error('Halaman tidak dikenal.');
}

function saveCustomer_(p) {
  if (!String(p.name||'').trim()) throw new Error('Nama pelanggan wajib diisi.');
  if (!String(p.whatsapp||'').trim()) throw new Error('Nomor WhatsApp wajib diisi.');
  const price=num_(p.monthlyPrice); if(price<=0) throw new Error('Biaya bulanan harus lebih dari nol.');
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const sh=sheet_('PELANGGAN'), rows=readObjects_('PELANGGAN');
    const id=String(p.id||'').trim() || nextId_('PLG',rows);
    const old=rows.find(x=>String(x.id)===id);
    const data={
      id:id,nama:String(p.name).trim(),whatsapp:String(p.whatsapp).trim(),
      alamat:String(p.address||''),lokasi_pemasangan:String(p.installationLocation||''),
      tanggal_pemasangan:String(p.installationDate||''),paket_id:String(p.packageId||''),
      harga_bulanan:price,tanggal_jatuh_tempo:clampDue_(p.dueDay),
      status:validStatus_(p.status),created_at:old?old.created_at:new Date().toISOString(),updated_at:new Date().toISOString()
    };
    upsert_(sh,'id',id,data);
    log_('SYSTEM',old?'Ubah pelanggan':'Tambah pelanggan',id+' – '+data.nama);
    return {id:id};
  } finally {lock.releaseLock();}
}

function savePackage_(p) {
  if(!String(p.name||'').trim()) throw new Error('Nama paket wajib diisi.');
  const price=num_(p.price);if(price<=0)throw new Error('Harga paket harus lebih dari nol.');
  const sh=sheet_('PAKET'),rows=readObjects_('PAKET'),id=String(p.id||'').trim()||nextId_('PKT',rows),old=rows.find(x=>String(x.id)===id);
  upsert_(sh,'id',id,{id:id,nama:String(p.name).trim(),kecepatan:String(p.speed||''),harga:price,keterangan:String(p.description||''),status:'Aktif',created_at:old?old.created_at:new Date().toISOString(),updated_at:new Date().toISOString()});
  log_('SYSTEM','Simpan paket',id+' – '+p.name);return {id:id};
}

function generateMonthlyInvoices_() {
  const lock=LockService.getScriptLock();lock.waitLock(15000);
  try {
    const customers=readObjects_('PELANGGAN').filter(c=>c.status==='Aktif');
    const invoices=readObjects_('TAGIHAN'), sh=sheet_('TAGIHAN');
    const now=new Date(), period=Utilities.formatDate(now,Session.getScriptTimeZone(),'yyyy-MM');
    let created=0,skipped=0;
    customers.forEach(c=>{
      const exists=invoices.some(i=>String(i.pelanggan_id)===String(c.id)&&String(i.periode)===period);
      if(exists){skipped++;return;}
      const day=clampDue_(c.tanggal_jatuh_tempo),due=new Date(now.getFullYear(),now.getMonth(),day);
      const id=nextId_('INV',invoices);
      const rec={id:id,pelanggan_id:c.id,nama_pelanggan:c.nama,periode:period,tanggal_terbit:Utilities.formatDate(now,Session.getScriptTimeZone(),'yyyy-MM-dd'),tanggal_jatuh_tempo:Utilities.formatDate(due,Session.getScriptTimeZone(),'yyyy-MM-dd'),jumlah:num_(c.harga_bulanan),jumlah_terbayar:0,status:due<now?'Jatuh Tempo':'Belum Lunas',created_at:new Date().toISOString()};
      appendObject_(sh,rec);invoices.push(rec);created++;
    });
    log_('SYSTEM','Generate tagihan',period+': dibuat '+created+', dilewati '+skipped);
    return {created:created,skipped:skipped,period:period};
  } finally {lock.releaseLock();}
}

function recordPayment_(p) {
  const amount=num_(p.amount);if(amount<=0)throw new Error('Jumlah pembayaran harus lebih dari nol.');
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const invoices=readObjects_('TAGIHAN'),inv=invoices.find(i=>String(i.id)===String(p.invoiceId));
    if(!inv)throw new Error('Tagihan tidak ditemukan.');
    const balance=Math.max(0,num_(inv.jumlah)-num_(inv.jumlah_terbayar));
    if(amount>balance)throw new Error('Pembayaran melebihi sisa tagihan ('+balance+').');
    const sh=sheet_('PEMBAYARAN'),id=nextId_('BYR',readObjects_('PEMBAYARAN')),date=Utilities.formatDate(new Date(),Session.getScriptTimeZone(),'yyyy-MM-dd');
    const data={id:id,tagihan_id:inv.id,pelanggan_id:inv.pelanggan_id,nama_pelanggan:inv.nama_pelanggan,tanggal:date,jumlah:amount,metode:validMethod_(p.method),referensi:String(p.reference||''),catatan:String(p.notes||''),petugas:'',created_at:new Date().toISOString()};
    appendObject_(sh,data);
    const paid=num_(inv.jumlah_terbayar)+amount,updated=Object.assign({},inv,{jumlah_terbayar:paid,status:paid>=num_(inv.jumlah)?'Lunas':'Parsial'});
    upsert_(sheet_('TAGIHAN'),'id',inv.id,updated);
    log_('SYSTEM','Catat pembayaran',id+' untuk '+inv.id+' sebesar '+amount);
    return {id:id,balance:balance-amount,status:updated.status};
  } finally {lock.releaseLock();}
}

function mapCustomer_(r){return{id:r.id,name:r.nama,whatsapp:r.whatsapp,address:r.alamat,installationLocation:r.lokasi_pemasangan,installationDate:r.tanggal_pemasangan,packageId:r.paket_id,packageName:packageName_(r.paket_id),monthlyPrice:r.harga_bulanan,dueDay:r.tanggal_jatuh_tempo,status:r.status};}
function mapPackage_(r){return{id:r.id,name:r.nama,speed:r.kecepatan,price:r.harga,description:r.keterangan,status:r.status};}
function mapInvoice_(r){return{id:r.id,customerId:r.pelanggan_id,customerName:r.nama_pelanggan,period:r.periode,amount:r.jumlah,paid:r.jumlah_terbayar,dueDate:r.tanggal_jatuh_tempo,status:r.status};}
function mapPayment_(r){return{id:r.id,invoiceId:r.tagihan_id,customerName:r.nama_pelanggan,date:r.tanggal,method:r.metode,amount:r.jumlah,officer:r.petugas};}
function packageName_(id){const p=readObjects_('PAKET').find(x=>String(x.id)===String(id));return p?p.nama:'';}
function database_(){return SpreadsheetApp.openById(NARA.DB_SPREADSHEET_ID);}
function sheet_(name){const sh=database_().getSheetByName(name);if(!sh)throw new Error('Sheet '+name+' belum ada. Jalankan setupDatabase.');return sh;}
function readObjects_(name){const sh=sheet_(name),values=sh.getDataRange().getValues();if(values.length<2)return[];const headers=values.shift();return values.filter(row=>row.some(v=>v!==''&&v!==null)).map(row=>headers.reduce((o,h,i)=>{o[h]=row[i] instanceof Date?Utilities.formatDate(row[i],Session.getScriptTimeZone(),'yyyy-MM-dd'):row[i];return o;},{}));}
function upsert_(sh,key,value,obj){const rows=sh.getDataRange().getValues(),headers=rows[0],idx=headers.indexOf(key);for(let i=1;i<rows.length;i++){if(String(rows[i][idx])===String(value)){sh.getRange(i+1,1,1,headers.length).setValues([headers.map(h=>obj[h]??'')]);return;}}appendObject_(sh,obj);}
function appendObject_(sh,obj){const headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];sh.appendRow(headers.map(h=>obj[h]??''));}
function nextId_(prefix,rows){let max=0;rows.forEach(r=>{const m=String(r.id||'').match(/(\d+)$/);if(m)max=Math.max(max,Number(m[1]));});return prefix+'-'+String(max+1).padStart(5,'0');}
function num_(v){const n=Number(v);return Number.isFinite(n)?n:0;}
function clampDue_(v){const n=Math.floor(num_(v));return Math.max(1,Math.min(28,n||10));}
function validStatus_(v){return ['Aktif','Isolir','Nonaktif'].includes(v)?v:'Aktif';}
function validMethod_(v){return ['Tunai','Transfer','QRIS'].includes(v)?v:'Tunai';}
function log_(user,action,detail){const sh=sheet_('LOG_AKTIVITAS');appendObject_(sh,{id:Utilities.getUuid(),waktu:new Date().toISOString(),pengguna:user,aksi:action,detail:detail});}
