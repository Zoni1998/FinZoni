(function (root) {
  const statement = () => root.FinZoniStatement || require('./finzoni-statement.js');
  const states = {active:'Ativa', pending:'Aguardando autorização', expired:'Expirada', revoked:'Revogada'};

  function additions(previous, transactions) {
    const api = statement();
    const keys = new Set(previous.map(row => row.key));
    const fresh = [];
    for (const tx of transactions) {
      const key = 'open-finance:' + tx.id;
      if (keys.has(key)) continue;
      const row = api.normalize({date: tx.date, label: tx.description, account: tx.account,
        amount: (tx.cents / 100).toFixed(2), kind: 'review'});
      if (!row) throw Error();
      keys.add(key);
      fresh.push({...row, key, source:'Open Finance', note:'Open Finance'});
    }
    return fresh;
  }

  async function save(dm, rows) {
    const db = dm.data, prior = db.extratoDespezzas;
    const next = {...prior, rows:statement().merge(prior?.rows || [], rows), updatedAt:new Date().toISOString()};
    db.extratoDespezzas = next;
    let saved = false;
    try {
      saved = await dm.saveNow();
      return saved;
    } finally {
      if (!saved && db.extratoDespezzas === next) db.extratoDespezzas = prior;
    }
  }

  let current;
  function refresh(db, month) {
    const csv = document.querySelector('#fzStatement .fz-stmt-import:not(#fzBanking)');
    const dm = root.app?.dm;
    const user = dm?.userId;
    const period = (db?.year || new Date().getFullYear()) + '-' + String(month).padStart(2,'0');
    if (!csv || !user || db !== dm.data) {
      current?.panel.remove();
      current = null;
      return;
    }
    if (current?.db === db && current.period === period && current.user === user) return;
    current?.panel.remove();
    const node = (tag, text) => {
      const item = document.createElement(tag);
      item.textContent = text;
      return item;
    };
    const panel = node('details',''), content = node('div',''), status = node('p','');
    panel.className = 'fz-stmt-import';
    panel.id = 'fzBanking';
    status.className = 'fz-stmt-muted';
    status.setAttribute('role','status');
    panel.append(node('summary','Bancos · Open Finance'), status, content);
    csv.before(panel);
    current = {panel, db, period, user};
    let revision = 0;
    const valid = token => current?.panel === panel && dm.userId === user && dm.data === db && token === revision;
    const unavailable = 'Conexão bancária indisponível no momento. Você pode importar um CSV abaixo.';
    const sessionError = 'Entre novamente para consultar suas conexões.';
    async function session(token) {
      const {data} = await sbClient.auth.getSession();
      if (!valid(token) || data.session?.user.id !== user) throw Error(sessionError);
      return data.session.access_token;
    }
    function button(text, action) {
      const item = node('button',text);
      item.type = 'button';
      item.className = 'btn btn-outline';
      item.onclick = action;
      return item;
    }
    function back() {
      content.append(button('Atualizar conexões', list));
    }
    async function run(input, render) {
      const token = ++revision;
      content.replaceChildren();
      status.textContent = 'Consultando…';
      try {
        const auth = await session(token);
        const response = await fetch('/api/open-finance', {
          method:'POST', cache:'no-store', redirect:'error',
          headers:{Authorization:'Bearer '+auth, 'Content-Type':'application/json'},
          body:JSON.stringify(input)
        });
        if (response.status === 401) throw Error(sessionError);
        if (!response.ok) throw Error();
        const result = await response.json();
        if (valid(token)) render(result);
      } catch (err) {
        if (!valid(token)) return;
        content.replaceChildren();
        status.textContent = err.message === sessionError ? sessionError : unavailable;
        back();
      }
    }
    function preview({transactions}) {
      const rows = additions(db.extratoDespezzas?.rows || [], transactions);
      status.textContent = rows.length + ' novas movimentações. ' + (transactions.length - rows.length) +
        ' repetidas. Verifique se já foram importadas por CSV.';
      if (rows.length) {
        const items = node('ul','');
        items.className = 'fz-private';
        for (const r of rows) items.append(node('li',[r.date.split('-').reverse().join('/'), r.label,
          r.account, formatCurrency(r.cents / 100)].join(' · ')));
        content.append(items, button('Gravar como “A conferir”', async () => {
          const token = ++revision;
          content.replaceChildren();
          status.textContent = 'Salvando…';
          try {
            await session(token);
            if (!await save(dm, rows)) throw Error();
            if (!valid(token)) return;
            document.getElementById('fzStmtSearch')?.dispatchEvent(new Event('input'));
            status.textContent = 'Extrato salvo. O orçamento e os saldos permanecem iguais.';
          } catch {
            if (valid(token)) status.textContent = 'Falha ao salvar. Consulte novamente.';
          }
          if (valid(token)) back();
        }));
      }
      back();
    }
    function list() {
      run({action:'list'}, ({connections}) => {
        status.textContent = 'Acesso somente para leitura. Autorize no ambiente indicado pelo banco e atualize as conexões ao voltar.';
        for (const {id:connectionId, name, status:state} of connections) {
          const row = node('div','');
          row.append(node('strong',name + ' · ' + states[state]));
          if (state === 'active') row.append(button('Revisar ' + period.slice(5) + '/' + period.slice(0,4),
            () => run({action:'transactions', connectionId, month:period}, preview)));
          if (state === 'active' || state === 'pending') row.append(button('Revogar', () => {
            if (root.confirm('Revogar o acesso de ' + name + '? Os lançamentos já importados serão mantidos.')) {
              run({action:'revoke', connectionId}, list);
            }
          }));
          content.append(row);
        }
        content.append(button('Conectar banco', () => run({action:'consent'}, ({url}) => {
          root.location.assign(url);
        })));
        back();
      });
    }
    panel.ontoggle = () => {
      if (panel.open) list();
      else { revision++; content.replaceChildren(); }
    };
  }

  if (typeof module === 'object') module.exports = {additions, save};
  else {
    root.FZBanking = {refresh};
    document.addEventListener('click', event => {
      if (event.target.closest?.('#btnPrivacy') && current?.panel.open) current.panel.open = false;
    });
  }
})(typeof window === 'undefined' ? globalThis : window);
