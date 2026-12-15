(function (root) {
  'use strict';
  const norm = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const months = 'janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ');
  const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const money = cents => currency.format(cents / 100);
  const pad = n => String(n).padStart(2, '0');
  const br = iso => iso.split('-').reverse().join('/');
  const iso = date => date.toISOString().slice(0, 10);
  const shift = (day, count) => iso(new Date(Date.parse(day) + count * 86400000));
  const nextMonth = (month, count) => iso(new Date(Date.UTC(+month.slice(0, 4), +month.slice(5) - 1 + count, 1))).slice(0, 7);
  const monthRange = month => [month + '-01', shift(nextMonth(month, 1) + '-01', -1)];
  const monday = day => shift(day, -((new Date(day).getUTCDay() + 6) % 7));
  const between = (rows, [start, end]) => rows.filter(r => r.date >= start && r.date <= end);
  const period = ([start, end]) => start === end ? br(start) : br(start) + ' a ' + br(end);
  const amount = row => Math.abs(row.cents);
  const sum = rows => rows.reduce((total, row) => total + amount(row), 0);
  const byValue = (a, b) => amount(b) - amount(a);
  function today() {
    const d = new Date();
    return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
  }
  function statement(db) {
    const rows = db?.extratoDespezzas?.rows;
    return Array.isArray(rows) ? rows.filter(r => r && Number.isSafeInteger(r.cents) && /^\d{4}-\d{2}-\d{2}$/.test(r.date)) : [];
  }
  function categories(rows) {
    const groups = new Map();
    for (const r of rows) {
      const label = r.category || 'Sem categoria';
      const key = norm(label);
      const entry = groups.get(key) || { label, cents: 0 };
      entry.cents += amount(r);
      groups.set(key, entry);
    }
    return [...groups.values()].sort(byValue);
  }

  // Require a single charge per month, close in both day and price.
  function recurring(rows, month) {
    const window = [nextMonth(month, -2), nextMonth(month, -1), month];
    const groups = new Map();
    for (const r of rows) {
      const index = window.indexOf(r.date.slice(0, 7));
      if (index < 0 || r.kind !== 'expense' || !r.label) continue;
      const key = JSON.stringify([norm(r.label).trim(), norm(r.account)]);
      if (!groups.has(key)) groups.set(key, [[], [], []]);
      groups.get(key)[index].push(r);
    }
    const result = [];
    for (const group of groups.values()) {
      if (group.some(bucket => bucket.length !== 1)) continue;
      const charges = group.flat();
      const days = charges.map(r => Number(r.date.slice(-2)));
      const prices = charges.map(amount);
      if (Math.max(...days) - Math.min(...days) > 4 || Math.max(...prices) > Math.min(...prices) * 1.1) continue;
      result.push(charges[2]);
    }
    return result.sort(byValue);
  }

  function report(rows, range, previous) {
    const set = between(rows, range);
    if (!set.length) return ['Sem movimentações importadas neste período.'];
    const expenses = set.filter(r => r.kind === 'expense');
    const spent = sum(expenses);
    const income = sum(set.filter(r => r.kind === 'income'));
    const review = set.filter(r => r.kind === 'review').length;
    const lines = [`Receitas ${money(income)} · Despesas ${money(spent)} · Saldo do período ${money(income - spent)}`];
    if (previous) {
      const before = between(rows, previous).filter(r => r.kind === 'expense');
      if (before.length && expenses.length) {
        const diff = spent - sum(before);
        lines.push(diff ? `Você gastou ${money(Math.abs(diff))} a ${diff > 0 ? 'mais' : 'menos'} que em ${period(previous)}.` : 'Os gastos ficaram iguais aos do período anterior.');
      }
    }
    if (spent) {
      const top = categories(expenses)[0];
      lines.push(`${top.label} concentrou ${Math.round(top.cents * 100 / spent)}% dos gastos (${money(top.cents)}). Se puder reduzir essa categoria em 10%, você economiza cerca de ${money(Math.round(top.cents / 10))}.`);
    }
    if (review) lines.push(`Confira no extrato os registros em “A conferir” (${review}) antes de fechar as contas.`);
    lines.push('Só entram no saldo as receitas e despesas do extrato importado.');
    return lines;
  }

  function dates(q, month) {
    const days = [...q.matchAll(/\b(?:(20\d\d)-(\d\d)-(\d\d)|(\d{1,2})\/(\d{1,2})(?:\/(20\d\d))?)\b/g)]
      .map(([, y, m, d, day, mo, year]) => y ? [y,m,d].join('-') : [year || month.slice(0,4), pad(mo), pad(day)].join('-'));
    if (days.length) {
      if (days.some(day => !Number.isFinite(Date.parse(day)) || shift(day, 0) !== day) || days.length > 2 || days[0] > days[1]) return null;
      return [days[0], days[1] || days[0]];
    }
    if (/todo (o )?(historico|extrato|periodo)|todos os (meses|anos)|desde o inicio|sempre/.test(q)) return ['0000', '9999'];
    if (/\b(hoje|ontem)\b/.test(q)) {
      const day = shift(today(), q.includes('ontem') ? -1 : 0);
      return [day, day];
    }
    const rolling = q.match(/ultimos (\d{1,3}) dias/);
    if (rolling && +rolling[1]) return [shift(today(), 1 - Number(rolling[1])), today()];
    const year = q.match(/\b20\d{2}\b/)?.[0];
    const named = q.split(/\W+/).map(token => months.indexOf(token) + 1).filter(Boolean);
    const explicit = q.match(/\b20\d\d-(0[1-9]|1[012])\b/);
    if (explicit) month = explicit[0];
    else if (named.length) {
      month = (year || month.slice(0, 4)) + '-' + pad(named[0]);
      if (named.length > 1) {
        if (named.length !== 2 || named[0] > named[1] || !/\b(entre|ate|a)\b/.test(q)) return null;
        return [month + '-01', monthRange(month.slice(0,5) + pad(named[1]))[1]];
      }
    } else if (year || /\bano\b/.test(q)) {
      const y = year || Number(month.slice(0, 4)) - Number(/ano (passado|anterior)/.test(q));
      return [y + '-01-01', y + '-12-31'];
    } else if (/mes (passado|anterior)|ultimo mes/.test(q)) month = nextMonth(month, -1);
    const dayOfMonth = q.match(/\bdia (\d{1,2})\b/);
    if (dayOfMonth) {
      const day = month + '-' + pad(dayOfMonth[1]);
      return dayOfMonth[1] > 0 && day <= monthRange(month)[1] ? [day, day] : null;
    }
    if (/semana/.test(q)) {
      const anchor = month === today().slice(0,7) ? today() : monthRange(month)[1];
      const start = shift(monday(anchor), /semana (passada|anterior)|ultima semana/.test(q) ? -7 : 0);
      return [start, shift(start, 6)];
    }
    return monthRange(month);
  }

  // Preserve unknown words as filters so an unmatched store never returns the total for all stores.
  const omit = new Set([...months, ...`
    a o os as ao aos do da dos das no na
    nos nas em por para de com e meu minha meus minhas
    pelo pela conforme segundo eu me que qual quais quanto quanta custa
    foram houve maiores gastos despesas valores valor quantos quantas foi tem tenho
    gastei gasto mais total paguei pagas pagos compras compra vezes despesa saidas
    saida recebi entrou entrada entradas receita receitas ganhei renda saldo sobrou resumo
    relatorio assinatura assinaturas recorrencia recorrencias recorrente recorrentes possiveis gere faca um uma
    semanal mensal onde maior categoria categorias movimentacoes movimentacao registros lancamentos lancamento mostrar
    mostre ver listar liste quero saber extrato importado importada importados importadas despezzas
    historico todo todos periodo desde inicio sempre entre ate este esse neste
    nesse nesta nessa esta essa mes meses ano anos passado passada anterior
    ultima ultimo ultimos dias dia semana hoje ontem transferencia transferencias internas interna
    transferi duplicata duplicidade duplicado duplicada duplicados duplicadas duplicatas duplicidades repetido repetida repetidos
    repetidas conferir revisao investimentos investimento fatura faturas pagamentos pagamento ja representados vinculados
  `.trim().split(/\s+/)]);
  function answer(question, db, month) {
    const q = norm(question);
    if (/\b(registre|registrar|adicione|lance|exclu\w*|apague|marque|alter\w*|edite|remova|importe)\b/.test(q)) return null;
    const subscriptions = /assinaturas?|recorrente|recorrencia/.test(q);
    if (!subscriptions && !/\b(extrato|despezzas|importad[oa]s?|relatorio semanal|relatorio mensal)\b/.test(q)) return null;
    const rows = statement(db);
    if (!rows.length) return 'Ainda não há movimentações importadas no extrato.';
    const range = dates(q, month);
    if (!range) return 'Informe um período válido, por exemplo, de 01/03/2026 a 15/03/2026.';
    const all = range[0] === '0000';
    const title = 'Extrato · ' + (all ? 'todo o histórico' : period(range));
    const set = between(rows, range);
    if (!set.length) return title + '\nSem movimentações importadas neste período.';
    const terms = q.split(/[^a-z0-9]+/).filter(t => t && !omit.has(t) && !/^\d+$/.test(t));
    const matches = r => {
      const text = norm([r.label, r.category, r.account].join(' '));
      return terms.every(t => text.includes(t));
    };
    if (subscriptions) {
      const ref = all ? rows.reduce((last, r) => r.date > last ? r.date : last, '').slice(0,7) : range[1].slice(0,7);
      const list = recurring(rows, ref).filter(matches);
      return `Possíveis assinaturas em ${br(ref)} · três meses consecutivos\n` +
        (list.length ? list.map(r => r.label + ' · ' + money(amount(r))).join('\n') + '\nTotal mensal estimado ' + money(sum(list)) : 'Nenhuma recorrência identificada.');
    }
    if (/relatorio|resumo|saldo|sobrou/.test(q)) {
      const previous = /semana/.test(q) ? range.map(day => shift(day, -7)) : !all && range[0].slice(0,7) === range[1].slice(0,7) && range[0].endsWith('-01') && range[1] === monthRange(range[0].slice(0,7))[1] ? monthRange(nextMonth(range[0].slice(0,7), -1)) : null;
      return [title, ...report(terms.length ? rows.filter(matches) : rows, range, previous)].join('\n');
    }
    const duplicate = /duplic|repetid/.test(q);
    const kind = duplicate ? 'duplicate' : /transfer/.test(q) ? 'transfer' : /investimento/.test(q) ? 'investment' :
      /fatura/.test(q) ? 'cardPayment' : /conferir|revisao/.test(q) ? 'review' : /representad|vinculad/.test(q) ? 'matched' :
      /recebi|receita|ganhei|renda|entrada|entrou/.test(q) ? 'income' : /gast|despesa|paguei|compra|saida|categoria/.test(q) ? 'expense' : null;
    const selected = set.filter(r => (duplicate ? r.copies > 1 : !kind || r.kind === kind) && matches(r)).sort(byValue);
    if (!selected.length) return title + '\nNenhuma movimentação encontrada com esses filtros.';
    const lines = [title, 'Registros encontrados · ' + selected.length];
    if (kind === 'expense' || kind === 'income') lines.push((kind === 'income' ? 'Receitas ' : 'Despesas ') + money(sum(selected)));
    else if (kind === 'transfer') lines.push('Transferências recebidas ' + money(sum(selected.filter(r => r.cents > 0))) + ' · enviadas ' + money(sum(selected.filter(r => r.cents < 0))));
    else if (!kind) lines.push(report(selected, range)[0]);
    if (kind && !['expense','income','duplicate'].includes(kind)) lines.push('Fora do cálculo de receitas e despesas.');
    if (/categoria|onde.*mais/.test(q) && ['expense','income'].includes(kind)) {
      lines.push(...categories(selected).slice(0, 5).map(r => r.label + ' · ' + money(r.cents)));
    } else {
      if (selected.length > 5) lines.push('5 maiores valores');
      for (const r of selected.slice(0, 5)) lines.push(br(r.date) + ' · ' + r.label + ' · ' + money(r.cents) + (r.copies > 1 ? ' · ' + r.copies + ' cópias' : ''));
    }
    return lines.join('\n');
  }

  function render(container, db, month) {
    if (!container) return;
    const rows = statement(db);
    const create = (tag, text, css) => {
      const el = document.createElement(tag);
      if (text) el.textContent = text;
      if (css) el.className = css;
      return el;
    };
    const card = create('section', '', 'fz-insights');
    container.replaceChildren(card);
    const heading = create('header');
    heading.append(create('h3', 'Relatório do extrato'));
    card.append(heading);
    if (!rows.length) {
      card.append(create('p', 'Importe um extrato para ver tendências e possíveis assinaturas.'));
      return;
    }
    const range = monthRange(month);
    const select = create('select');
    select.setAttribute('aria-label', 'Período do relatório');
    select.add(new Option('Mensal · ' + br(month), ''));
    for (let start = monday(range[0]); start <= range[1]; start = shift(start, 7)) {
      select.add(new Option('Semana · ' + period([start, shift(start, 6)]), start));
    }
    heading.append(select);
    const body = create('div');
    body.setAttribute('aria-live', 'polite');
    function draw() {
      const start = select.value;
      const current = start ? [start, shift(start, 6)] : range;
      const previous = start ? current.map(day => shift(day, -7)) : monthRange(nextMonth(month, -1));
      body.replaceChildren(...report(rows, current, previous).map(line => create('p', line, line.includes('R$') ? 'fz-private' : '')));
    }
    select.addEventListener('change', draw);
    draw();
    card.append(body);
    const recurringRows = recurring(rows, month);
    const details = create('details');
    details.append(create('summary', `Possíveis assinaturas · ${br(month)} (${recurringRows.length})`),
      create('p', 'Buscamos uma cobrança por mês na mesma conta, com a mesma descrição, por três meses consecutivos. O dia pode variar até quatro dias e o valor até 10%.'));
    for (const r of recurringRows) details.append(create('p', [br(r.date), r.label, r.account, money(amount(r))].filter(Boolean).join(' · '), 'fz-private'));
    if (recurringRows.length) details.append(create('p', 'Total mensal estimado ' + money(sum(recurringRows)) + '. Confira quais serviços ainda usa.', 'fz-private'));
    card.append(details);
    const form = create('form');
    const input = create('input');
    input.placeholder = 'Quanto gastei com mercado em março?';
    input.setAttribute('aria-label', 'Pergunta sobre o extrato importado');
    input.required = true;
    input.maxLength = 240;
    const output = create('output', '', 'fz-private');
    form.append(input, create('button', 'Consultar'), output);
    form.addEventListener('submit', event => {
      event.preventDefault();
      output.textContent = answer('Extrato ' + input.value, db, month) || 'Esta consulta apenas lê dados do extrato.';
    });
    card.append(form);
  }
  const api = { answer, render, recurring };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FZInsights = api;
})(typeof window === 'undefined' ? globalThis : window);
