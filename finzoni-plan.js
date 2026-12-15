// Read-only scenarios. Amounts remain integer cents until formatting.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./finzoni-home.js'));
  else root.FZPlan = factory(root.FinZoniHome);
})(typeof window === 'undefined' ? globalThis : window, function (home) {
  'use strict';
  const periods = [7, 15, 30];
  const currency = new Intl.NumberFormat('pt-BR', { style:'currency', currency:'BRL' });
  const money = n => currency.format(n / 100);
  const short = home.shortDate;
  const cents = value => Number.isFinite(+value) && Math.abs(+value) < 1e12 ? Math.round(+value * 100) : 0;
  const pad = n => String(n).padStart(2, '0');
  const iso = time => new Date(time).toISOString().slice(0,10);
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  function installment(total, count, index) {
    return Math.floor(total / count) + (index === count - 1 ? total % count : 0);
  }
  function invoice(db, id, year, month) {
    return (db.comprasCartao || []).reduce((sum, row) => {
      if (String(row.cartaoId) !== String(id)) return sum;
      const start = row.mesInicio || String(row.data || '').slice(0,7);
      if (!home.validDate(start + '-01')) return sum;
      const index = (year - Number(start.slice(0,4))) * 12 + month - Number(start.slice(5));
      const count = Math.max(1, Math.min(600, Math.trunc(+row.parcelas || 1)));
      if (index < 0 || index >= count) return sum;
      const stored = Number(row.valorParcela);
      return sum + (row.valorTotal > 0 && (!Number.isFinite(stored) || Math.abs(stored - row.valorTotal / count) < .011)
        ? installment(cents(row.valorTotal), count, index) : cents(stored));
    }, 0);
  }

  function project(db, options = {}) {
    const today = home.validDate(options.today) ? options.today : home.localToday();
    const count = periods.includes(options.days) ? options.days : 30;
    const days = Array.from({length:count}, (_, i) => ({date:iso(Date.parse(today) + i * 86400000), events:[], income:0, expense:0}));
    const end = days[count - 1].date;
    const month = Number(today.slice(5,7));
    const base = home.summary(db, month, today);
    const warnings = new Set();
    if (!base.fresh) warnings.add('Confirme o saldo bancário com data de hoje ou dos últimos 3 dias para calcular a previsão.');
    const months = new Set(days.map(d => d.date.slice(0,7)));
    for (const key of months) {
      if (Number(key.slice(0,4)) !== Number(db.year) || !db.meses?.[Number(key.slice(5))])
        warnings.add('Faltam registros mensais para parte do período.');
    }
    function add(date, name, amount) {
      const day = days.find(d => d.date === (date < today ? today : date));
      if (!day || !amount) return;
      day.events.push({name:date < today ? name + ' · vencida em ' + short(date) : name, amount});
      if (amount > 0) day.income += amount;
      else day.expense -= amount;
    }
    for (let m = 1; m <= 12; m++) {
      const key = db.year + '-' + pad(m);
      const data = db.meses?.[m];
      if (!data || key > end.slice(0,7)) continue;
      const bills = m === month ? base.bills : home.summary(db, m, today).bills;
      for (const bill of bills) {
        if (bill.paid) continue;
        if (!bill.due) warnings.add('Há contas sem vencimento fora da previsão.');
        else add(bill.due, bill.name, -cents(bill.amount));
      }
      for (const [list, sign] of [[data.outrasReceitas || data.receitas, 1], [data.gastosVariaveis, -1]]) {
        for (const row of list || []) {
          if (home.validDate(row.data) && row.data > today && row.data.startsWith(key) && cents(row.valor) > 0)
            add(row.data, row.descricao || (sign > 0 ? 'Entrada' : 'Despesa'), sign * cents(row.valor));
        }
      }
    }
    // A card purchase does not establish whether a past invoice was paid.
    let estimated = false;
    for (const key of months) {
      const [year,m] = key.split('-').map(Number);
      const fixed = year === Number(db.year) ? db.meses?.[m]?.gastosFixos || [] : [];
      for (const card of db.cartoes || []) {
        const value = invoice(db, card.id, year, m);
        if (!value || fixed.some(b => b.cartaoId != null && String(b.cartaoId) === String(card.id))) continue;
        if (!(Number.isInteger(+card.vencimento) && +card.vencimento >= 1 && +card.vencimento <= 31)) {
          warnings.add('Há faturas sem vencimento fora da previsão.');
          continue;
        }
        const date = key + '-' + pad(Math.min(+card.vencimento, new Date(Date.UTC(year,m,0)).getUTCDate()));
        if (date < today || date > end) continue;
        const name = norm(card.nome);
        if (fixed.some(b => b.cartaoId == null && ((name && norm(b.descricao).includes(name)) ||
            (/fatura|cartao/.test(norm(b.descricao)) && cents(b.valor) === value)))) {
          warnings.add('Possível fatura já lançada em Despesas. Considerei só a conta fixa nesse caso. Confira o vínculo.');
          continue;
        }
        estimated = true;
        add(date, 'Fatura estimada · ' + (card.nome || 'Cartão'), -value);
      }
    }
    let balance = base.fresh ? cents(base.cash) : null;
    let low = days[0];
    for (const day of days) {
      day.floor = balance === null ? null : balance - day.expense;
      balance = day.balance = balance === null ? null : day.floor + day.income;
      if (day.floor < low.floor) low = day;
    }
    const paid = (db.metas || []).flatMap(g => g.historico || [])
      .filter(r => home.validDate(r.data) && r.data.startsWith(today.slice(0,7)) && r.data <= today)
      .reduce((sum,r) => sum + cents(r.valor),0);
    const goal = Math.max(0, cents(db.perfil?.aporteMensal) - paid);
    return {days, today, end, balance, low, goal, estimated, balanceDate:base.balanceDate, warnings:[...warnings]};
  }

  function parseAmount(s) {
    const value = String(s).trim();
    if (!/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(value) && !/^\d+\.\d{1,2}$/.test(value)) return 0;
    return cents(/\.\d{1,2}$/.test(value) ? value : value.replaceAll('.','').replace(',','.'));
  }
  function simulate(plan, amount, count = 1) {
    if (!Number.isInteger(count) || count < 1 || count > 24 || amount < count) return 'Informe um total positivo e de 1 a 24 parcelas de pelo menos um centavo.';
    if (plan.balance === null) return plan.warnings.join(' ');
    const first = installment(amount, count, 0);
    const [year,month,day] = plan.today.split('-').map(Number);
    let spent = 0, index = 0, min = Infinity, lowDate;
    for (const entry of plan.days) {
      const last = new Date(Date.UTC(year, month + index, 0)).getUTCDate();
      const due = iso(Date.UTC(year, month - 1 + index, Math.min(day,last)));
      if (index < count && entry.date === due) spent += installment(amount,count,index++);
      if (entry.floor - spent < min) {
        min = entry.floor - spent;
        lowDate = entry.date;
      }
    }
    const result = [count === 1 ? money(amount) + ' à vista hoje.' :
      count + ' parcelas mensais sem juros, primeira de ' + money(first) + ' hoje.'];
    result.push('Saldo no fim do período sem a compra ' + money(plan.balance) + ' e com a compra ' + money(plan.balance - spent) + '.');
    if (spent < amount) result.push('Restam ' + money(amount - spent) + ' fora desta simulação.');
    result.push('Até ' + short(plan.end) + ', o menor saldo previsto seria ' + money(min) + ' em ' + short(lowDate) + ', antes das entradas do dia.');
    if (min < 0) result.push(count === 1 && plan.low.floor > 0 ? 'Para evitar saldo negativo, reduza o desembolso de hoje para até ' + money(plan.low.floor) + '.' : 'Adie a compra e reveja as contas antes de gastar.');
    else if (plan.goal > min) result.push('A sobra não cobre o aporte mensal restante de ' + money(plan.goal) + '. Considere adiar a compra.');
    else if (!plan.warnings.length) result.push('Cabe na previsão' + (plan.goal ? ', reservando ' + money(plan.goal) + ' para o aporte mensal' : '') + '. Deixe margem para imprevistos.');
    if (plan.estimated) result.push('Inclui faturas estimadas pelas compras.');
    return result.concat(plan.warnings).join(' ');
  }
  function answer(question, db, month, options = {}) {
    const q = norm(question);
    if (/\b(registre|adicione|lance|marque|paguei|exclua|apague)\b/.test(q)) return null;
    if (!/\b(posso (?:gastar|comprar|pagar)|da pra (?:gastar|comprar)|se eu (?:gastar|comprar)|simul(?:e|ar|a) (?:uma )?compra)\b/.test(q)) return null;
    const count = q.match(/\b(\d+)\s*(?:x|parcelas?)\b/);
    const numbers = q.replace(count?.[0] || '', '').match(/\d+(?:[.,]\d+)*/g);
    if (!numbers && /^quanto posso gastar (ate o fim do mes|nos proximos (dias|trinta dias))\??$/.test(q)) {
      const plan = project(db, options);
      if (plan.balance === null) return plan.warnings.join(' ');
      const days = q.includes('fim do mes') ? plan.days.filter(day => day.date.slice(0,7) === plan.today.slice(0,7)) : plan.days;
      if (q.includes('fim do mes') && new Date(Date.parse(days.at(-1).date)+86400000).getUTCDate() !== 1)
        return 'A previsão de 30 dias ainda não cobre o fim do mês. Consulte o calendário em Planejar.';
      const room = Math.max(0, Math.min(...days.map(day => day.floor)) - plan.goal);
      return ['Margem estimada até ' + short(days.at(-1).date) + ' de ' + money(room) + ' após saídas previstas e aporte mensal restante. Reserve uma margem para imprevistos.', ...plan.warnings].join(' ');
    }
    if (numbers?.length !== 1 || /\b(mil|milhao|amanha|juros|cada)\b|(?:parcelas?|x) de /.test(q)) return null;
    return simulate(project(db, options), parseAmount(numbers[0]), count ? Number(count[1]) : 1);
  }

  const value = n => '<strong class="fz-private' + (n < 0 ? ' fp-danger' : '') + '">' + money(n) + '</strong>';
  function graph(plan) {
    const prices = plan.days.map(d => d.balance);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const points = prices.map((p,i) => [4 + i * 592 / (prices.length - 1), max === min ? 60 : 110 - (p-min) * 100 / (max-min)]);
    return `<svg class="fz-private" aria-hidden="true" viewBox="0 0 600 120" preserveAspectRatio="none">
      <path d="M4 10H596 M4 60H596 M4 110H596" stroke="var(--fz-border)" />
      <defs><linearGradient id="fp-fill" x2="0" y2="1">
        <stop stop-color="currentColor" stop-opacity=".25"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/>
      </linearGradient></defs>
      <polygon points="4,120 ${points.join(' ')} 596,120" fill="url(#fp-fill)"/>
      <path data-guide d="M0 0V120" stroke="currentColor" opacity=".5" stroke-dasharray="3 3"/>
      <polyline points="${points.join(' ')}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
      <circle data-point cx="${points[0][0]}" cy="${points[0][1]}" r="5" fill="currentColor"/></svg>
      <input type="range" min="0" max="${prices.length-1}" value="0" aria-label="Dia da projeção">
      <div class="fp-line"><span>${short(plan.today)}</span><span>${short(plan.end)}</span></div>
      <div data-detail class="fp-line" aria-live="polite"></div>`;
  }
  function render(container, db, month, options = {}) {
    let plan = project(db, options);
    container.innerHTML = `<div class="fz-plan">
      <section><div class="fp-line"><h3>Fluxo de caixa</h3>
        <div>${periods.map(n => `<button type="button" data-days="${n}">${n} dias</button>`).join('')}</div></div>
        <div data-flow></div>
      </section>
      <section><h3>Posso gastar?</h3>
        <form><label>Total da compra (R$)<input class="fz-private" inputmode="decimal" placeholder="0,00" required autocomplete="off"></label>
        <label>Pagamento<select><option value="1">À vista</option>${Array.from({length:23},(_,i) => `<option value="${i+2}">${i+2} parcelas</option>`).join('')}</select></label>
        <button type="submit">Simular</button></form>
        <p>Primeiro pagamento hoje. A simulação não altera seus lançamentos.</p>
        <output class="fz-private" aria-live="polite"></output>
      </section>
      <section><h3>Calendário financeiro</h3><div data-agenda></div></section>
    </div>`;
    const find = selector => container.querySelector(selector);
    const buttons = container.querySelectorAll('[data-days]');
    function draw() {
      for (const b of buttons) b.setAttribute('aria-pressed', Number(b.dataset.days) === plan.days.length);
      find('output').textContent = '';
      find('[data-flow]').innerHTML = `<p>${short(plan.today)} a ${short(plan.end)} · ${month !== plan.today.slice(0,7) ? 'A previsão começa hoje, independentemente do mês selecionado.' : 'A partir de hoje.'}</p>
        ${plan.warnings.map(w => '<p class="fp-danger">' + w + '</p>').join('')}
        ${plan.balance === null ? '' : `<div class="fp-line"><div>Saldo em ${short(plan.end)}<br>${value(plan.balance)}</div>
          <div>Mínimo em ${short(plan.low.date)}<br>${value(plan.low.floor)}</div></div>
          ${graph(plan)}
          <p>Saldo informado em ${short(plan.balanceDate)}. O gráfico mostra o fechamento diário. O mínimo considera as saídas antes das entradas.</p>`}`;
      const active = plan.days.filter(d => d.events.length);
      find('[data-agenda]').innerHTML = active.map(d => `<div class="fp-day"><b>${d.date === plan.today ? 'Hoje' : short(d.date)}</b>
        ${d.events.map(e => `<div class="fp-line"><span class="fz-private">${escape(e.name)}</span>${value(e.amount)}</div>`).join('')}</div>`).join('') ||
        '<p>Nenhum lançamento com data neste período.</p>';
      find('[data-agenda]').insertAdjacentHTML('beforeend','<p>Contas pendentes vencidas entram hoje. Receitas e despesas variáveis entram apenas com data futura. Faturas estimadas usam as compras cadastradas e ignoram vencimentos passados.</p>');
      const range = find('[type=range]');
      if (range) {
        const chart = find('svg');
        const scrub = event => {
          const rect = chart.getBoundingClientRect();
          const progress = Math.max(0, Math.min(1,(event.clientX - rect.left) / rect.width));
          range.value = Math.round(progress * (plan.days.length-1));
          range.oninput();
        };
        chart.onpointerdown = event => {
          chart.setPointerCapture(event.pointerId);
          scrub(event);
        };
        chart.onpointermove = event => {
          if (chart.hasPointerCapture(event.pointerId)) scrub(event);
        };
        range.oninput = () => {
          const i = Number(range.value);
          const d = plan.days[i];
          const [x,y] = find('polyline').getAttribute('points').split(' ')[i].split(',');
          find('[data-guide]').setAttribute('transform','translate('+x+',0)');
          find('[data-point]').setAttribute('cx', x);
          find('[data-point]').setAttribute('cy', y);
          range.setAttribute('aria-valuetext', short(d.date));
          find('[data-detail]').innerHTML = `<span>${short(d.date)} · Saldo ${value(d.balance)}</span><span>Entradas ${value(d.income)}</span><span>Saídas ${value(d.expense)}</span>`;
        };
        range.oninput();
      }
    }
    for (const b of buttons) b.onclick = () => {
      plan = project(db, {...options, days:Number(b.dataset.days)});
      draw();
    };
    find('form').oninput = () => { find('output').textContent = ''; };
    find('form').onsubmit = e => {
      e.preventDefault();
      find('output').textContent = simulate(plan, parseAmount(find('form input').value), Number(find('select').value));
    };
    draw();
  }
  return {render, answer, project, simulate};
});
