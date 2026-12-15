(function (root) {
  'use strict';
  const home = typeof module === 'object' ? require('./finzoni-home.js') : root.FinZoniHome;

  function bills(db, month, today = home.localToday()) {
    const key = db.year + '-' + String(month).padStart(2,'0');
    const last = new Date(Date.UTC(db.year,month,0)).getUTCDate();
    const result = [];
    (db.meses?.[month]?.gastosFixos || []).forEach((bill,index) => {
      const day = Number(bill.vencimento);
      if (bill.pago || !(Number(bill.valor)>0) || !Number.isInteger(day) || day<1 || day>31) return;
      const due = key + '-' + String(Math.min(day,last)).padStart(2,'0');
      const diff = (Date.parse(due)-Date.parse(today))/86400000;
      if (diff>3) return;
      const title = diff<0 ? 'Conta vencida' : diff===0 ? 'Vence hoje' : diff===1 ? 'Vence amanhã' : 'Vence em '+diff+' dias';
      result.push({id:['bill',bill.id || bill.descricao, due, Math.sign(diff)], index, due, title,
        message:(bill.descricao || 'Conta') + ' · ' + home.shortDate(due), late:diff<0});
    });
    return result.sort((a,b)=>a.due.localeCompare(b.due));
  }

  // Persist only opaque identifiers and flags in this browser.
  function fingerprint(value) {
    let hash = 2166136261;
    for (const char of JSON.stringify(value)) hash = Math.imul(hash ^ char.codePointAt(0),16777619);
    return (hash>>>0).toString(36);
  }
  let owner, state, undo;
  function render(app, alerts) {
    const el = id=>document.getElementById(id);
    const body = el('notificationsBody'), trigger = el('btnNotifications');
    if (!body || !trigger) return;
    const user = app.dm.userId;
    const key = 'finzoni.alerts.v1.' + user;
    if (!state || owner !== user) {
      owner = user;
      undo = null;
      state = new Map();
      try { if (user) state = new Map(JSON.parse(localStorage.getItem(key) || '[]')); } catch {}
    }
    const items = alerts.map(item=>({...item, key:fingerprint(item.id)}));
    const visible = items.filter(i=>state.get(i.key)!=='deleted');
    const count = visible.filter(i=>state.get(i.key)!=='read').length;
    const badge = el('notificationBadge');
    badge.textContent = String(count);
    badge.style.display = count ? 'block' : 'none';
    const summary = count===1 ? '1 não lida' : count+' não lidas';
    trigger.setAttribute('aria-label','Notificações, '+summary);
    el('fzAlertStatus').textContent = count ? summary : visible.length ? 'Todas lidas' : 'Tudo em dia';
    function save(id,flag,focus) {
      state.delete(id);
      if (flag) state.set(id,flag);
      while (state.size>500) state.delete(state.keys().next().value);
      try { if (user) localStorage.setItem(key, JSON.stringify([...state])); } catch {
        showToast('Preferência válida apenas nesta sessão.', 'info');
      }
      render(app,alerts);
      if (focus) (el(focus)||el('notificationsPanel').querySelector('.notifications-close')).focus({preventScroll:true});
    }
    function button(label,cls,action) {
      const node = document.createElement('button');
      node.type='button';
      node.className=cls;
      node.textContent=label;
      node.onclick=action;
      return node;
    }
    body.replaceChildren();
    if (undo && items.some(i=>i.key===undo.key)) {
      const notice = document.createElement('div');
      notice.className='fz-alert-actions';
      notice.append('Notificação excluída');
      const restore = button('Desfazer','fz-read',()=>{
        const saved=undo;
        undo=null;
        save(saved.key,saved.previous,'read-'+saved.key);
      });
      restore.id='fzRestoreAlert';
      notice.append(restore);
      body.append(notice);
    }
    for (const item of visible) {
      const read = state.get(item.key)==='read';
      const card = document.createElement('article');
      card.className='fz-alert'+(read?' is-read':'')+(item.late?' is-late':'');
      const open = button('','fz-alert-open',()=>{
        save(item.key,'read');
        if (item.view) root.FZWorkspace.open(item.view);
        else app.openNotificationTarget('despesas', item.index);
      });
      const title = document.createElement('strong'), text = document.createElement('span');
      title.textContent=item.title;
      text.textContent=item.message;
      open.append(title,text);
      const actions = document.createElement('div');
      actions.className='fz-alert-actions';
      const mark = button(read?'Marcar como não lida':'Marcar como lida','fz-read',()=>{
        save(item.key,read?null:'read','read-'+item.key);
      });
      mark.id='read-'+item.key;
      const remove = button('Excluir','fz-dismiss',()=>{
        undo={key:item.key,previous:state.get(item.key)};
        save(item.key,'deleted','fzRestoreAlert');
      });
      remove.setAttribute('aria-label','Excluir notificação de '+item.message);
      actions.append(mark,remove);
      card.append(open,actions);
      body.append(card);
    }
    if (!visible.length) {
      const empty = document.createElement('p');
      empty.className='no-notifications';
      empty.textContent='Nenhuma notificação no momento.';
      body.append(empty);
    }
  }
  const api={render,bills,fingerprint};
  if (typeof module==='object') module.exports=api;
  else root.FZAlerts=api;
})(typeof window==='undefined'?globalThis:window);
