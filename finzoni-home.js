/* Read-only calculations for the web dashboard. All money sums use cents. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FinZoniHome = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
  const cents = value => {
    if (value === null || value === undefined || value === '') return null;
    const n = Number(value);
    return Number.isFinite(n) && Math.abs(n) < 1e12 ? Math.round(n * 100) : null;
  };
  const clean = value => String(value || '').trim();
  const norm = value => clean(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  const validDate = value => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const stamp = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === value;
  };
  const localToday = (now = new Date()) => {
    const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Sao_Paulo' }).formatToParts(now);
    const obj = Object.fromEntries(parts.map(p => [p.type, p.value]));
    return obj.year + '-' + obj.month + '-' + obj.day;
  };
  const shortDate = value => validDate(value) ? value.slice(8, 10) + '/' + value.slice(5, 7) : 'Sem data';
  function billRows(db, month, today) {
    const year = Number(db.year);
    const rows = db.meses?.[month]?.gastosFixos || [];
    return rows.flatMap(item => {
      const full = cents(item?.valor);
      if (full === null || full <= 0) return [];
      const n = /^\d{1,2}$/.test(String(item.vencimento || '').trim()) ? Number(item.vencimento) : 0;
      const date = n >= 1 && n <= 31 && Number.isInteger(year)
        ? year + '-' + String(month).padStart(2, '0') + '-' + String(Math.min(n, new Date(Date.UTC(year, month, 0)).getUTCDate())).padStart(2, '0')
        : null;
      const isPaid = item.pago === true;
      const auto = item.debitoAutomatico === true || item.debitoAutomaticoFatura === true;
      const isOverdue = !isPaid && date && date < today;
      return [{ name: clean(item.descricao) || 'Conta', amount: (item.compartilhado ? Math.round(full / 2) : full) / 100, shared: Boolean(item.compartilhado),
        due: date, paid: isPaid, auto, overdue: Boolean(isOverdue), status: isPaid ? 'Pago' : isOverdue ? 'Vencida' : auto ? 'Débito automático' : 'A pagar' }];
    }).sort((a, b) => Number(a.paid) - Number(b.paid) || (a.due || '9999').localeCompare(b.due || '9999') || a.name.localeCompare(b.name, 'pt-BR'));
  }
  function duplicateRows(month) {
    const byKey = new Map();
    for (const [kind, list] of [['Saída', month.gastosVariaveis], ['Entrada', month.outrasReceitas]]) {
      for (const row of list || []) {
        const value = cents(row.valor);
        if (value === null || value <= 0 || !validDate(row.data) || !norm(row.descricao)) continue;
        const key = JSON.stringify([kind, row.data, norm(row.descricao), value]);
        const prior = byKey.get(key);
        if (prior) prior.count++;
        else byKey.set(key, { kind, label: clean(row.descricao), amount: value / 100, date: row.data, count: 1 });
      }
    }
    return [...byKey.values()].filter(row => row.count > 1).sort((a, b) => b.date.localeCompare(a.date));
  }
  function summary(db, selected, today = localToday()) {
    const month = db.meses?.[selected] || {};
    const bills = billRows(db, selected, today);
    const year = Number(db.year);
    const current = Number(today.slice(0, 4)) === year && Number(today.slice(5, 7)) === selected;
    const cash = cents(db.saldoBancarioConfirmado?.valor);
    const rawDate = db.saldoBancarioConfirmado?.atualizacao || db.saldoBancarioConfirmado?.data;
    const balanceDate = validDate(rawDate) && rawDate <= today ? rawDate : null;
    const age = balanceDate ? Math.round((Date.parse(today) - Date.parse(balanceDate)) / 86400000) : Infinity;
    const fresh = cash !== null && age <= 3;
    const date = db.perfil?.fzProximoPagamento;
    const horizon = validDate(date) && date >= today ? date : null;
    const horizonMonth = horizon ? Number(horizon.slice(5, 7)) : 0;
    const hasCoverage = current && Boolean(horizon) && Number(horizon.slice(0, 4)) === year &&
      Array.from({ length: Math.max(0, horizonMonth - selected) }, (_, i) => selected + i + 1).every(m => Boolean(db.meses?.[m]));
    let dueSoon = null, overdueOutsideCount = 0;
    if (current) {
      const earlier = Array.from({length: selected - 1}, (_, i) => i + 1).flatMap(m => billRows(db, m, today)).filter(b => b.overdue);
      overdueOutsideCount = earlier.length;
      if (hasCoverage) {
        const following = Array.from({length: horizonMonth - selected}, (_, i) => selected + i + 1).flatMap(m => billRows(db, m, today));
        dueSoon = [...earlier, ...bills, ...following].filter(b => !b.paid && b.due && b.due <= horizon).reduce((acc, b) => acc + cents(b.amount), 0);
      }
    }
    const buckets = { salary: 0, benefits: 0, sources: 0, other: 0, total: 0 };
    const sources = (db.clinicas || []).map(source => norm(source.nome)).filter(Boolean);
    for (const row of month.outrasReceitas || []) {
      const value = cents(row.valor);
      if (value === null || !validDate(row.data) || row.data > today || !row.data.startsWith(year + '-' + String(selected).padStart(2, '0'))) continue;
      const name = norm(row.descricao);
      const bucket = /\b(?:vale[- ]?(?:transporte|alimentacao|refeicao)|va|vt)\b/.test(name) ? 'benefits'
        :  /\b(salario|contracheque)\b/.test(name) ? 'salary'
        : sources.some(source => (' ' + name + ' ').includes(' ' + source + ' ')) ? 'sources' : 'other';
      buckets[bucket] += value;
      buckets.total += value;
    }
    const income = Object.fromEntries(Object.entries(buckets).map(([key, val]) => [key, val / 100]));
    return { current, cash: cash === null ? null : cash / 100, balanceDate, age, fresh, horizon, hasCoverage,
      dueSoon: dueSoon === null ? null : dueSoon / 100,
      estimate: current && fresh && dueSoon !== null ? (cash - dueSoon) / 100 : null,
      bills, overdueOutsideCount, undatedCount: bills.filter(b => !b.due && !b.paid).length,
      income, duplicates: duplicateRows(month) };
  }
  return { localToday, shortDate, validDate, summary };
});
