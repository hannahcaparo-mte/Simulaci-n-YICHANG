// shared-modal.js — Helpers compartidos para Trimarine Supply Chain

const PROD_COLORS = {
  "Caja Roja":"#E24B4A","Caja Azul":"#378ADD",
  "Caja Rosada":"#E89AB9","Caja Blanca":"#888780","Caja Amarilla":"#EFC027"
};
const PROD_LIST = ["Caja Roja","Caja Azul","Caja Rosada","Caja Blanca","Caja Amarilla"];
window.PROD_COLORS = PROD_COLORS;
window.PROD_LIST   = PROD_LIST;

/* ══════════════════════════════════════════════════════
   renderStockHeader — pills + barra de capacidad
══════════════════════════════════════════════════════ */
window.renderStockHeader = function(stock, limit, pillsId, capId) {
  const total = PROD_LIST.reduce((a,p) => a+(stock[p]||0), 0);
  const pills = document.getElementById(pillsId);
  if (pills) {
    pills.innerHTML = PROD_LIST.map(p => {
      const v = stock[p]||0;
      const cls = v===0 ? "empty" : (limit && total/limit > 0.8) ? "low" : "ok";
      return `<div class="sp">
        <span class="sp-name">${p.replace("Caja ","")}</span>
        <span class="sp-val ${cls}" style="color:${PROD_COLORS[p]}">${v}</span>
      </div>`;
    }).join("");
  }
  const cap = document.getElementById(capId);
  if (cap) {
    if (limit) {
      const pct   = Math.min(100, Math.round(total/limit*100));
      const free  = Math.max(0, limit-total);
      const color = total>=limit ? "#A32D2D" : pct>=80 ? "#EF9F27" : "#1D9E75";
      cap.innerHTML = `
        <span class="cap-nums" style="color:${color}">${total} / ${limit}</span>
        <div class="cap-bar-wrap"><div class="cap-bar" style="width:${pct}%;background:${color}"></div></div>
        <span class="cap-sub">${pct}% · ${free} libres</span>`;
    } else {
      cap.innerHTML = `
        <span class="cap-nums" style="color:#1D9E75">${total} uds</span>
        <div class="cap-bar-wrap"><div class="cap-bar" style="width:55%;background:#1D9E75;opacity:.5"></div></div>
        <span class="cap-sub">sin límite</span>`;
    }
  }
};

/* ══════════════════════════════════════════════════════
   Toast de penalización
══════════════════════════════════════════════════════ */
window.showPenaltyToast = function(motivo, detalle, icon) {
  let container = document.getElementById("toastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `
    <div class="toast-icon">${icon||"⚠️"}</div>
    <div style="flex:1">
      <div class="toast-title">Penalización registrada</div>
      <div class="toast-body">${detalle}</div>
    </div>
    <div class="toast-close" onclick="this.parentElement.remove()">×</div>`;
  container.appendChild(t);
  setTimeout(() => t.remove(), 6000);
};

/* ══════════════════════════════════════════════════════
   Modal de penalización (detalle)
══════════════════════════════════════════════════════ */
window.showPenaltyModal = function(motivo, detalle, empresa, hora, total, icon) {
  let overlay = document.getElementById("penModalOverlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.id = "penModalOverlay";
    overlay.innerHTML = `<div class="pen-modal" id="penModalBox"></div>`;
    overlay.addEventListener("click", e => { if(e.target===overlay) overlay.classList.remove("open"); });
    document.body.appendChild(overlay);
  }
  document.getElementById("penModalBox").innerHTML = `
    <div class="pen-modal-top">
      <div class="pen-icon-big">${icon||"⚠️"}</div>
      <div class="pen-modal-title">${motivo}</div>
      <div class="pen-modal-sub">${detalle}</div>
    </div>
    <div class="pen-modal-body">
      <div class="pen-detail-row"><span class="pen-detail-lbl">Empresa</span><span class="pen-detail-val">${empresa||"—"}</span></div>
      <div class="pen-detail-row"><span class="pen-detail-lbl">Hora</span><span class="pen-detail-val">${hora||"—"}</span></div>
      <div class="pen-detail-row"><span class="pen-detail-lbl">Penalizaciones totales</span><span class="pen-detail-val" style="color:#A32D2D">${total||1} en este juego</span></div>
    </div>
    <div class="pen-modal-footer">
      <button class="pen-ok-btn" onclick="document.getElementById('penModalOverlay').classList.remove('open')">Entendido</button>
    </div>`;
  overlay.classList.add("open");
};

/* ══════════════════════════════════════════════════════
   Disparar penalización (toast + modal)
══════════════════════════════════════════════════════ */
window.triggerPenalty = function(motivo, detalle, empresa, penTotal, icon) {
  const hora = new Date().toLocaleTimeString("es-PE", {hour:"2-digit",minute:"2-digit"});
  window.showPenaltyToast(motivo, detalle, icon);
  window.showPenaltyModal(motivo, detalle, empresa, hora, penTotal, icon);
};

/* ══════════════════════════════════════════════════════
   Fábrica de modal simple (salida / OC / llegada)
   makeModal(config) → objeto modal
   config = { overlayId, rowsId, notasId, alertId, accentColor }
══════════════════════════════════════════════════════ */
window.makeModal = function(cfg) {
  const m = {
    overlay : document.getElementById(cfg.overlayId),
    rows    : [{producto: PROD_LIST[0], cantidad: 1}],
    open() {
      this.rows = [{producto: PROD_LIST[0], cantidad: 1}];
      this._render();
      const n = document.getElementById(cfg.notasId); if(n) n.value = "";
      const a = document.getElementById(cfg.alertId); if(a) a.className = "alert-banner";
      this.overlay.classList.add("open");
    },
    close() { this.overlay.classList.remove("open"); },
    addRow() { this.rows.push({producto: PROD_LIST[0], cantidad: 1}); this._render(); },
    removeRow(i) { if(this.rows.length>1){ this.rows.splice(i,1); this._render(); } },
    update(i, f, v) { this.rows[i][f] = f==="cantidad" ? (parseInt(v)||0) : v; },
    _alert(msg, err) {
      const el = document.getElementById(cfg.alertId); if(!el) return;
      el.textContent = msg; el.className = "alert-banner show" + (err?" error":"");
      setTimeout(() => el.className = "alert-banner", 4500);
    },
    _render() {
      const c = document.getElementById(cfg.rowsId); if(!c) return;
      c.innerHTML = this.rows.map((r,i) => `
        <div class="product-row-m">
          <select onchange="window.__m_${cfg.overlayId}.update(${i},'producto',this.value)">
            ${PROD_LIST.map(p=>`<option value="${p}" ${r.producto===p?"selected":""}>${p}</option>`).join("")}
          </select>
          <input type="number" min="1" value="${r.cantidad}" placeholder="Uds"
            oninput="window.__m_${cfg.overlayId}.update(${i},'cantidad',this.value)"/>
          <button class="remove-row-btn"
            onclick="window.__m_${cfg.overlayId}.removeRow(${i})"
            ${this.rows.length===1?"disabled style='opacity:.25;cursor:default'":""}>×</button>
        </div>`).join("");
    },
    getItems() { return this.rows.filter(r=>r.cantidad>0); },
    getNotes() { return (document.getElementById(cfg.notasId)?.value||"").trim(); }
  };
  window[`__m_${cfg.overlayId}`] = m;
  m.overlay.addEventListener("click", e => { if(e.target===m.overlay) m.close(); });
  return m;
};

/* ══════════════════════════════════════════════════════
   startAutoTimer — sin botón stop, penaliza al receptor
   startStopTimer — con botón stop, penaliza al proveedor
══════════════════════════════════════════════════════ */
window.startAutoTimer = function(oid, createdAt, timersMap, db, updateDocFn, addDocFn, collectionFn, serverTimestampFn, penEmpresa, penDetalle, penIcon, timerElId, onExpire) {
  if(timersMap[oid]) return;
  const { doc: _doc } = window.__firestoreRefs || {};
  const dl = createdAt ? (createdAt.toDate ? createdAt.toDate().getTime() : createdAt) + 180000 : Date.now()+180000;
  timersMap[oid] = setInterval(async () => {
    const rem = dl - Date.now();
    const el  = document.getElementById(timerElId + oid);
    if (!el) { clearInterval(timersMap[oid]); delete timersMap[oid]; return; }
    if (rem <= 0) {
      clearInterval(timersMap[oid]); delete timersMap[oid];
      el.textContent = "¡TIEMPO!"; el.className = "oc-timer-num expired";
      if(onExpire) await onExpire(oid);
      return;
    }
    const m = Math.floor(rem/60000), s = Math.floor((rem%60000)/1000);
    el.textContent = `${m}:${s.toString().padStart(2,"0")}`;
    el.className   = "oc-timer-num " + (rem<60000 ? "warn" : (el.dataset.color||""));
  }, 500);
};
