// shared-agent.js — Lógica compartida para todos los agentes

const PRODS  = ["Caja Roja","Caja Azul","Caja Rosada","Caja Blanca","Caja Amarilla"];
const COLORS  = {"Caja Roja":"#E24B4A","Caja Azul":"#378ADD","Caja Rosada":"#E89AB9","Caja Blanca":"#888780","Caja Amarilla":"#EFC027"};
window.PRODS  = PRODS;
window.COLORS = COLORS;

/* ── Display helper: trabajamos en unidades, no en cajas ── */
window.shortProd = function(p) { return (p||"").replace("Caja ",""); };

/* ── renderHeader ── */
window.renderHeader = function(stock, limit, accentColor) {
  const total = PRODS.reduce((a,p)=>a+(stock[p]||0), 0);
  const pct   = limit ? Math.min(100, Math.round(total/limit*100)) : 55;
  const free  = limit ? Math.max(0, limit-total) : null;
  const color = !limit ? accentColor
              : total>=limit ? "#A32D2D"
              : pct>=80     ? "#EF9F27"
              : accentColor;

  const pills = document.getElementById("stockPills");
  if (pills) pills.innerHTML = PRODS.map(p => {
    const v = stock[p]||0;
    const cls = v===0?"empty": (limit && total/limit>0.8)?"low":"ok";
    return `<div class="sp">
      <span class="sp-name">${p.replace("Caja ","")}</span>
      <span class="sp-val ${cls}" style="color:${COLORS[p]}">${v}</span>
    </div>`;
  }).join("");

  const cap = document.getElementById("stockCap");
  if (cap) {
    if (limit) {
      cap.innerHTML = `
        <span class="cap-nums" style="color:${color}">${total} / ${limit}</span>
        <div class="cap-bar-wrap"><div class="cap-bar" style="width:${pct}%;background:${color}"></div></div>
        <span class="cap-sub">${pct}% · ${free} libres</span>`;
    } else {
      cap.innerHTML = `
        <span class="cap-nums" style="color:${color}">${total} uds</span>
        <div class="cap-bar-wrap"><div class="cap-bar" style="width:55%;background:${color};opacity:.6"></div></div>
        <span class="cap-sub">sin límite</span>`;
    }
  }
};

/* ── Modal genérico ── */
window.AgentModal = class {
  constructor(overlayId, rowsContId, notasId, alertId) {
    this.overlay = document.getElementById(overlayId);
    this.rowsContId = rowsContId;
    this.notasId    = notasId;
    this.alertId    = alertId;
    this.rows = [{p: PRODS[0], q: 1}];
    this.overlay.addEventListener("click", e => { if(e.target===this.overlay) this.close(); });
  }
  open(title) {
    this.rows = [{p: PRODS[0], q: 1}];
    this._render();
    const n=document.getElementById(this.notasId); if(n) n.value="";
    const a=document.getElementById(this.alertId); if(a) a.className="alert-banner";
    if(title) { const t=this.overlay.querySelector(".modal-title"); if(t) t.textContent=title; }
    this.overlay.classList.add("open");
  }
  close() { this.overlay.classList.remove("open"); }
  addRow() { this.rows.push({p:PRODS[0],q:1}); this._render(); }
  removeRow(i) { if(this.rows.length>1){ this.rows.splice(i,1); this._render(); } }
  update(i,f,v) { this.rows[i][f] = f==="q"?(parseInt(v)||0):v; }
  alert(msg,err) {
    const el=document.getElementById(this.alertId); if(!el) return;
    el.textContent=msg; el.className="alert-banner show"+(err?" error":"");
    setTimeout(()=>el.className="alert-banner",5000);
  }
  getItems() { return this.rows.filter(r=>r.q>0); }
  getNotes() { return (document.getElementById(this.notasId)?.value||"").trim(); }
  _render() {
    const self=this;
    const id=this.overlay.id;
    document.getElementById(this.rowsContId).innerHTML = this.rows.map((r,i)=>`
      <div class="product-row-m">
        <select onchange="window.__m_${id}.update(${i},'p',this.value)">
          ${PRODS.map(p=>`<option value="${p}" ${r.p===p?"selected":""}>${p.replace("Caja ","")}</option>`).join("")}
        </select>
        <input type="number" min="1" value="${r.q}" placeholder="Uds"
          oninput="window.__m_${id}.update(${i},'q',this.value)"/>
        <button class="remove-row-btn" onclick="window.__m_${id}.removeRow(${i})"
          ${this.rows.length===1?"disabled style='opacity:.25;cursor:default'":""}>×</button>
      </div>`).join("");
  }
};

window.createModal = function(overlayId, rowsContId, notasId, alertId) {
  const m = new window.AgentModal(overlayId, rowsContId, notasId, alertId);
  window[`__m_${overlayId}`] = m;
  return m;
};

/* ── Timer AUTO (sin botón stop) ── */
window.startAutoTimer = function(oid, createdAt, timersMap, accentColor, onExpire) {
  if(timersMap[oid]) return;
  const dl = createdAt?(createdAt.toDate?createdAt.toDate().getTime():createdAt)+180000:Date.now()+180000;
  timersMap[oid] = setInterval(async()=>{
    const rem = dl-Date.now();
    const el  = document.getElementById("tmr-"+oid);
    if(!el){ clearInterval(timersMap[oid]); delete timersMap[oid]; return; }
    if(rem<=0){
      clearInterval(timersMap[oid]); delete timersMap[oid];
      el.textContent="¡TIEMPO!"; el.className="oc-timer-num expired";
      if(onExpire) await onExpire(oid);
      return;
    }
    const m=Math.floor(rem/60000), s=Math.floor((rem%60000)/1000);
    el.textContent=`${m}:${s.toString().padStart(2,"0")}`;
    el.className="oc-timer-num"+(rem<60000?" warn":"");
    el.style.color = rem<60000 ? "#BA7517" : accentColor;
  }, 500);
};

/* ── Timer STOP (con botón) ── */
window.startStopTimer = function(oid, createdAt, timersMap, btnPrefix, accentColor, onExpire) {
  if(timersMap[oid]) return;
  const dl = createdAt?(createdAt.toDate?createdAt.toDate().getTime():createdAt)+180000:Date.now()+180000;
  timersMap[oid] = setInterval(async()=>{
    const rem = dl-Date.now();
    const el  = document.getElementById("tmr-"+oid);
    if(!el){ clearInterval(timersMap[oid]); delete timersMap[oid]; return; }
    if(rem<=0){
      clearInterval(timersMap[oid]); delete timersMap[oid];
      el.textContent="¡TIEMPO!"; el.className="oc-timer-num expired";
      const btn=document.getElementById(btnPrefix+oid); if(btn) btn.disabled=true;
      if(onExpire) await onExpire(oid);
      return;
    }
    const m=Math.floor(rem/60000), s=Math.floor((rem%60000)/1000);
    el.textContent=`${m}:${s.toString().padStart(2,"0")}`;
    el.className="oc-timer-num"+(rem<60000?" warn":"");
    el.style.color = rem<60000 ? "#BA7517" : accentColor;
  }, 500);
};

/* ── Toast ── */
window.showToast = function(icon, title, body) {
  let c=document.getElementById("toastContainer");
  if(!c){ c=document.createElement("div"); c.id="toastContainer"; c.className="toast-container"; document.body.appendChild(c); }
  const t=document.createElement("div"); t.className="toast";
  t.innerHTML=`<div class="toast-icon">${icon}</div>
    <div style="flex:1"><div class="toast-title">${title}</div><div class="toast-body">${body}</div></div>
    <div class="toast-close" onclick="this.parentElement.remove()">×</div>`;
  c.appendChild(t); setTimeout(()=>t.remove(),6000);
};

/* ── Modal de penalización ── */
window.showPenModal = function(motivo, detalle, empresa, hora, total, icon) {
  const box=document.getElementById("penModalBox");
  if(!box) return;
  box.innerHTML=`
    <div class="pen-modal-top">
      <div class="pen-icon-big">${icon||"⚠️"}</div>
      <div class="pen-modal-title">${motivo}</div>
      <div class="pen-modal-sub">${detalle}</div>
    </div>
    <div class="pen-modal-body">
      <div class="pen-detail-row"><span class="pen-detail-lbl">Empresa</span><span class="pen-detail-val">${empresa}</span></div>
      <div class="pen-detail-row"><span class="pen-detail-lbl">Hora</span><span class="pen-detail-val">${hora}</span></div>
      <div class="pen-detail-row"><span class="pen-detail-lbl">Total penalizaciones</span><span class="pen-detail-val" style="color:#A32D2D">${total}</span></div>
    </div>
    <div class="pen-modal-footer">
      <button class="pen-ok-btn" onclick="document.getElementById('mPen').classList.remove('open')">Entendido</button>
    </div>`;
  document.getElementById("mPen").classList.add("open");
};

/* ── Render lista de penalizaciones ── */
window.renderPens = function(rows, empresa) {
  document.getElementById("penBadge").textContent = rows.length||"0";
  const c=document.getElementById("penListContainer");
  if(!rows.length){ c.innerHTML='<p style="font-size:13px;color:#b4b2a9;padding:1rem 0;">Sin penalizaciones.</p>'; return; }
  c.innerHTML=rows.map(r=>{
    const t=r.timestamp?new Date(r.timestamp.toDate()).toLocaleTimeString("es-PE"):"—";
    const icon=r.motivo.toLowerCase().includes("tiempo")?"⏰":"📦";
    const det=(r.detalle||"").replace(/'/g,"&#39;");
    return `<div class="pen-list-item" onclick="window.showPenModal('${r.motivo}','${det}','${empresa}','${t}',${rows.length},'${icon}')">
      <div class="pen-list-motivo">${r.motivo}</div>
      <div class="pen-list-detail">${t} · ${r.detalle||""}</div>
    </div>`;
  }).join("");
};

/* ── Switch tab ── */
window.switchTab = function(name, el) {
  document.querySelectorAll(".tab").forEach(t=>t.classList.remove("active"));
  document.querySelectorAll(".tab-content").forEach(t=>t.classList.remove("active"));
  el.classList.add("active");
  document.getElementById("tab-"+name).classList.add("active");
};

/* ── Render llegadas panel ── */
/* NOTA: el panel es solo informativo. NUNCA registra stock automáticamente.
   Para sumar al stock, el usuario debe usar el modal manual "Registrar llegada". */
window.renderLlegadasPanel = function(rows, origen, onConfirmar) {
  const c=document.getElementById("llegadasContainer");
  if(!c) return;
  if(!rows.length){ c.innerHTML='<p style="font-size:13px;color:#b4b2a9;text-align:center;padding-top:.5rem;">Sin llegadas.</p>'; return; }
  c.innerHTML=rows.map(o=>{
    const t=o.timestamp?new Date(o.timestamp.toDate()).toLocaleTimeString("es-PE"):"—";
    const prod = window.shortProd(o.producto);
    if(o.estado==="registrado" || o.estado==="confirmada") return `<div class="order-item" style="border-left:3px solid #0F6E56;opacity:.75">
      <div class="order-title" style="color:#0F6E56">✓ ${prod} — ${o.cantidad} uds</div>
      <div class="order-detail">${t} · recepción física confirmada</div>
      <p style="font-size:11px;color:#888780;margin-top:6px;font-style:italic;">Para sumarlo al stock, usa el botón "Registrar llegada" arriba.</p>
    </div>`;
    return `<div class="order-item">
      <div class="order-title" style="color:#A32D2D">● ${prod} — ${o.cantidad} uds</div>
      <div class="order-detail">De: ${origen} · ${t}</div>
      <button class="btn success" style="width:100%;margin-top:6px" onclick="${onConfirmar}('${o.id}')">Confirmar recepción física</button>
      <p style="font-size:11px;color:#888780;margin-top:6px;font-style:italic;">El stock NO se suma aquí. Hazlo manualmente en "Registrar llegada".</p>
    </div>`;
  }).join("");
};
