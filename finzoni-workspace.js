// Session-only history. Keep one baseline and bounded snapshots of changed fields.
(function (root) {
  'use strict';
  const labels = {
    year:'Ano', meses:'Lançamentos mensais', perfil:'Preferências', reserva:'Reserva', metas:'Metas',
    saldoBancarioConfirmado:'Saldo', extratoDespezzas:'Extrato', cartoes:'Cartões',
    comprasCartao:'Compras', categoriasFixas:'Categorias', categoriasVariaveis:'Orçamento',
    clinicas:'Fontes de renda', patrimonioMensal:'Patrimônio'
  };
  const byId = id => document.getElementById(id);
  let owner, baseline, history, reverting, view;
  const monthKey = app => app.dm.data.year + '-' + String(app.currentMonth).padStart(2,'0');
  function reset(dm) {
    owner = dm.userId;
    baseline = JSON.parse(JSON.stringify(dm.data));
    history = [];
    reverting = false;
    view = 'fluxo';
  }
  function delta(before, after) {
    return Object.keys(labels).filter(k => JSON.stringify(before[k]) !== JSON.stringify(after[k]));
  }
  function record(dm, payload) {
    if (!owner || dm.userId !== owner) return;
    const next = JSON.parse(payload);
    const keys = delta(baseline, next);
    if (keys.length && !reverting) {
      const previous = Object.fromEntries(keys.map(k => [k, baseline[k]]));
      const size = JSON.stringify(previous).length;
      history.unshift({keys, previous, size, time:new Date().toLocaleTimeString('pt-BR')});
      while (history.length > 10 || history.reduce((n,e) => n + e.size,0) > 8000000) history.pop();
    }
    baseline = next;
    if (typeof document !== 'undefined') list(dm);
  }
  async function undo(dm) {
    if (dm.userId !== owner || reverting || !history.length) return false;
    await dm.savePromise;
    if (dm.userId !== owner || reverting || !history.length) return false;
    const last = history[0];
    if (dm.saveTimeout || delta(baseline,dm.data).length) return false;
    const prev = dm.data;
    const restored = {...prev, ...last.previous};
    dm.data = restored;
    reverting = true;
    try {
      if (!await dm.saveNow()) {
        dm.data = prev;
        return false;
      }
      history.shift();
      return true;
    } finally { reverting = false; }
  }
  function list(dm) {
    const panel = byId('fzUndo');
    if (!panel || !history || owner !== dm.userId) return;
    const button = panel.querySelector('button');
    panel.querySelector('ol').replaceChildren(...history.map(entry => {
      const li = document.createElement('li');
      li.textContent = entry.time + ' · ' + entry.keys.map(k => labels[k]).join(', ');
      return li;
    }));
    button.disabled = !history.length || reverting;
    button.onclick = async () => {
      if (!confirm('Desfazer a última alteração desta aba? Se editou em outro dispositivo, recarregue antes de continuar.')) return;
      button.disabled = true;
      const ok = await undo(dm);
      if (ok) {
        root.app.populateYearSelector();
        root.app.updateProfileUI();
        root.app.renderAll();
        document.dispatchEvent(new Event('fz-refresh-statement'));
      }
      list(dm);
      panel.querySelector('[role=status]').textContent = ok ? 'Alteração desfeita.' : 'Não foi possível desfazer. Aguarde o fim da sincronização.';
    };
  }

  // User-entered balances avoid guessing whether a goal and a bank account overlap.
  function total(entry) {
    const {cash, assets, debt} = entry;
    if (![cash,assets,debt].every(n => Number.isSafeInteger(n) && Math.abs(n) <= 1e14) || assets < 0 || debt < 0) return null;
    return cash + assets - debt;
  }
  function wealth(container, app, month) {
    const db = app.dm.data;
    const snapshots = db.patrimonioMensal || {};
    const saved = snapshots[month];
    const current = root.FinZoniHome.localToday().slice(0,7) === month;
    const cash = current ? db.saldoBancarioConfirmado?.valor : null;
    container.innerHTML = `<section class="fz-wealth card">
      <h3>Patrimônio líquido · ${month.slice(5)}/${Number(db.year)}</h3>
      <p class="fz-note">Some os saldos das contas, os investimentos e os bens. Desconte o total das dívidas, incluindo parcelas futuras. Conte cada valor uma única vez.</p>
      <form class="fz-private">
        <label>Contas (R$)<input name="cash" type="number" step="0.01" required class="form-input"></label>
        <label>Outros ativos (R$)<input name="assets" type="number" min="0" step="0.01" required class="form-input"></label>
        <label>Dívidas (R$)<input name="debt" type="number" min="0" step="0.01" required class="form-input"></label>
        <output aria-live="polite"></output>
        <button type="submit" class="btn btn-primary">Salvar posição do mês</button>
      </form>
      <p class="fz-note" role="status"></p>
      <h3>Evolução mensal</h3><ol class="fz-private"></ol></section>`;
    const form = container.querySelector('form');
    const fields = ['cash','assets','debt'];
    if (saved && total(saved) !== null) {
      for (const key of fields) form.elements[key].value = saved[key]/100;
    } else if (cash != null && Number.isFinite(+cash)) {
      form.elements.cash.value = cash;
      container.querySelector('[role=status]').textContent = 'O saldo anotado foi preenchido como referência. Confirme o valor antes de salvar.';
    }
    const values = () => Object.fromEntries(fields.map(key => [key, Math.round(form.elements[key].valueAsNumber * 100)]));
    form.oninput = () => {
      const net = total(values());
      form.querySelector('output').textContent = net === null ? 'Preencha os três valores.' : 'Total líquido  ' + formatCurrency(net/100);
    };
    form.oninput();
    form.onsubmit = async event => {
      event.preventDefault();
      const entry = values();
      if (total(entry) === null || db !== app.dm.data || monthKey(app) !== month) return;
      if (!confirm(saved ? 'Substituir a posição deste mês?' : 'Salvar esta posição no histórico de patrimônio?')) return;
      form.querySelector('button').disabled = true;
      db.patrimonioMensal = {...snapshots, [month]:entry};
      if (await app.dm.saveNow()) {
        if (form.isConnected) wealth(container,app,month);
      } else {
        db.patrimonioMensal = snapshots;
        form.querySelector('button').disabled = false;
        container.querySelector('[role=status]').textContent = 'Falha ao salvar. Tente novamente.';
      }
    };
    const ol = container.querySelector('ol');
    let previous;
    for (const key of Object.keys(snapshots).sort()) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(key) || !snapshots[key]) continue;
      const n = total(snapshots[key]);
      if (n === null) continue;
      const li = document.createElement('li');
      li.textContent = key.slice(5)+'/'+key.slice(0,4)+' · '+formatCurrency(n/100) +
        (previous === undefined ? '' : ' · Variação '+formatCurrency((n-previous)/100));
      ol.prepend(li);
      previous = n;
    }
    if (!ol.children.length) ol.textContent = 'Salve a primeira posição para começar.';
  }
  function open(next) {
    view = next;
    root.app.closeNotifications();
    byId('nav-planejar').click();
    const focus = view === 'fluxo' ? document.querySelector('.fz-plan section:nth-child(2)') : null;
    (focus || byId('tab-planejar')).scrollIntoView({block:'start'});
  }
  function refresh(app) {
    list(app.dm);
    if (app.activeTab !== 'planejar') return;
    const container = byId('fzPlanningBody');
    const db = app.dm.data, month = monthKey(app);
    for (const btn of document.querySelectorAll('#tab-planejar [data-view]')) {
      btn.setAttribute('aria-pressed', btn.dataset.view === view);
      btn.onclick = () => { view = btn.dataset.view; refresh(app); };
    }
    if (view === 'bens') wealth(container,app,month);
    else if (view === 'relatorio') root.FZInsights.render(container,db,month);
    else root.FZPlan.render(container,db,month);
  }
  function alerts(app) {
    const db = app.dm.data, items = [];
    function add(view, title, message, version) {
      items.push({view, title, message, id:[view, monthKey(app), version]});
    }
    const plan = root.FZPlan.project(db, {days:7});
    if (plan.low.floor !== null && plan.low.floor < 0)
      add('fluxo','Atenção ao saldo','A previsão indica saldo negativo em ' + root.FinZoniHome.shortDate(plan.low.date) + '. Confira as contas.',plan.low.date);
    const rows = db.extratoDespezzas?.rows;
    if (Array.isArray(rows)) {
      const subscriptions = root.FZInsights.recurring(rows.filter(r=>typeof r?.date === 'string'),monthKey(app));
      const count = subscriptions.length;
      if (count) add('relatorio','Possíveis assinaturas',
        count===1 ? 'Revise uma cobrança recorrente deste mês.' : 'Revise as '+count+' cobranças recorrentes deste mês.',
        subscriptions.map(r=>r.key || r.label).sort());
    }
    return items;
  }
  const api = {open, refresh, reset, record, undo, alerts, total, delta};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FZWorkspace = api;
})(typeof window === 'undefined' ? globalThis : window);
