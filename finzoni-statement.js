(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.FinZoniStatement = api; document.addEventListener('DOMContentLoaded', () => api.mount()); }
})(typeof window === 'undefined' ? globalThis : window, function () {
  const kinds = {
    expense:'Despesa', income:'Receita', transfer:'Transferência', investment:'Investimento ou rendimento',
    cardPayment:'Pagamento de fatura', matched:'Já representado no FinZoni', review:'A conferir'
  };
  const clean=(v,max=240)=>String(v??'').trim().replace(/\s+/g,' ').slice(0,max);
  const norm=v=>clean(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  function dateISO(v) {
    const raw=clean(v), br=raw.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
    const iso=br?br[3]+'-'+br[2].padStart(2,'0')+'-'+br[1].padStart(2,'0'):raw;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return null;
    const t=new Date(iso+'T00:00:00Z');
    return Number.isFinite(+t)&&t.toISOString().slice(0,10)===iso?iso:null;
  }
  function amount(v) {
    let x=clean(v).replace(/\s/g,'').replace(/R\$|BRL/gi,'').replace(/^[−–]/,'-');
    if(x.includes(',')) x=x.replace(/\./g,'').replace(',','.');
    if(!/^[+-]?\d+(?:\.\d{1,2})?$/.test(x))return null;
    const number=Number(x);
    return Number.isFinite(number)&&Math.abs(number)<=1e9?Math.round(number*100):null;
  }
  function classify(r) {
    const meta=norm(r.category)+' '+norm(r.label);
    const status=norm(r.status), kind=norm(r.type);
    if (/^(matched|ja representado)$/.test(kind)) return 'matched';
    if (/^(investment|investimento)$/.test(kind)) return 'investment';
    if (/^(cardpayment|pagamento de fatura)$/.test(kind)) return 'cardPayment';
    if (/^(transfer|transferencia interna)$/.test(kind)) return 'transfer';
    if (/^(review|a conferir)$/.test(kind)) return 'review';
    if(/entre (minhas|suas) contas|entre contas proprias|transferencia interna|transferencia para pagbank/.test(meta))return 'transfer';
    if(/pagamento (de|da) fatura|pagamentos[^a-z]+cartao de credito|pgto.*fatura|liquidacao.*cartao/.test(meta))return 'cardPayment';
    if(/investiment|aplicacao|resgate|aporte|provento|rend pago aplic|\bcdb\b/.test(meta))return 'investment';
    if(/pend|agend|pending|overdue|estorno|reembolso|chargeback|refund|cancel/.test(meta+' '+status))return 'review';
    if((r.cents>0||status==='received')&&(/renda|salario|adiantamento salarial|pagamento de servicos|freela/.test(meta)||/^(income|receita)$/.test(kind)))return 'income';
    if((r.cents<0||status==='paid')&&(/alimentacao|mercado|supermercado|transporte|farmacia|moradia|lazer|compras e lazer|assinatura|seguros|educacao|taxas de contas|restaur|lanch|padaria/.test(meta)||/^(expense|despesa)$/.test(kind)))return 'expense';
    return 'review';
  }
  function normalize(raw) {
    const date=dateISO(raw.date), cents=amount(raw.amount), label=clean(raw.label);
    if(date===null||cents===null||!label||!cents)return null;
    const row={date,cents,label,account:clean(raw.account,90),category:clean(raw.category,100),status:clean(raw.status,45), type:clean(raw.type,35),source:'Despezzas',copies:1};
    row.kind=Object.hasOwn(kinds,raw.kind)?raw.kind:classify(row);
    if (row.kind==='expense'||row.kind==='cardPayment')row.cents=-Math.abs(cents);
    if (row.kind==='income')row.cents=Math.abs(cents);
    row.key=JSON.stringify([date,norm(label),row.cents,norm(row.account),norm(row.category),norm(row.status)]);
    if(raw.note)row.note=clean(raw.note,260);
    return row;
  }
  function grouped(rows) {
    const m=new Map();
    for(const r of rows) {
      const prior=m.get(r.key);
      if(!prior)m.set(r.key,{...r});
      else m.set(r.key,{...prior,kind:'review',copies:(prior.copies||1)+1,note:'Linhas iguais no Despezzas. Não entram no total até conferência.'});
    }
    return Array.from(m.values());
  }
  function merge(previous,incoming) {
    const r=new Map(previous.map(x=>[x.key,x]));
    for(const i of incoming){
      const p=r.get(i.key);
      if(!p||i.copies>p.copies)r.set(i.key,i);
    }
    return Array.from(r.values()).sort((a,b)=>b.date.localeCompare(a.date)||a.key.localeCompare(b.key));
  }
  function reviewed(row, kind) {
    if (!Object.hasOwn(kinds,kind) || !(row.kind==='review'||row.reviewed)) return null;
    if ((kind==='income' && row.cents<0) || (kind==='expense' && row.cents>0)) return null;
    return {...row,kind,reviewed:true,note:kind==='review'?'Aguardando revisão.':
      row.copies>1?'Grupo conferido. Considerado uma única vez.':'Classificado manualmente.'};
  }
  function totals(rows) {
    return rows.reduce((t,r)=>{
      if(r.kind==='income')t.income+=Math.abs(r.cents);
      else if(r.kind==='expense')t.expense+=Math.abs(r.cents);
      else if(r.kind==='review')t.review++;
      else t.neutral++;
      return t;
    },{income:0,expense:0,neutral:0,review:0});
  }
  function parseCells(text) {
    const header=text.replace(/^\uFEFF/,'').split(/\r?\n/)[0];
    const sep=header.includes(';')?';':header.includes('\t')?'\t':',';
    const rows=[]; let row=[],field='',quoted=false;
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}
      else if(!quoted&&c===sep){row.push(field);field='';}
      else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(v=>v.trim()))rows.push(row);row=[];field='';}
      else field+=c;
    }
    if(quoted)throw Error('O CSV tem aspas que não foram fechadas.');
    if(row.length||field.trim()){row.push(field);rows.push(row);}
    return rows;
  }
  function preview(text) {
    if(text.length>8_000_000)throw Error('CSV muito grande. Exporte por períodos menores.');
    const [header=[],...body]=parseCells(text);
    const h=header.map(norm);
    const find=(...keys)=>h.findIndex(v=>keys.includes(v));
    const d=find('date','data','data da transacao','data de competencia');
    const l=find('description','descricao','nome','titulo');
    const a=find('amount','value','valor','valor (r$)');
    if(d<0||l<0||a<0)throw Error('O CSV precisa ter as colunas Data, Descrição e Valor.');
    const c=find('category','categoria'), ac=find('account','conta','carteira'), st=find('status','situacao'), t=find('type','tipo'), n=find('note','observacao');
    let invalid=0;
    const normalized=body.flatMap(x=>{
      const item=normalize({date:x[d],label:x[l],amount:x[a],category:x[c],account:x[ac],status:x[st],type:x[t],note:x[n]});
      if(!item){invalid++;return[];}return[item];
    });
    return {rows:merge([],grouped(normalized)),invalid};
  }
  // ISO dates are grouped independently of the viewer's local timezone.
  const dayFormatter = new Intl.DateTimeFormat('pt-BR',{
    day:'numeric',month:'long',year:'numeric',timeZone:'UTC'
  });
  function dayLabel(value) {
    const iso=dateISO(value);
    return iso ? dayFormatter.format(new Date(iso+'T00:00:00Z')) : 'Sem data';
  }
  function groupByDay(rows) {
    const groups=new Map();
    for(const row of rows) {
      const date=row.date || '';
      if(!groups.has(date))groups.set(date,[]);
      groups.get(date).push(row);
    }
    return [...groups].sort(([a],[b])=>b.localeCompare(a)).map(([date,rows])=>({date,rows}));
  }
  function mount() {
    const el=id=>document.getElementById(id);
    if(!el('fzStatement'))return;
    const get=()=>window.app?.dm?.data;
    const dataRows=()=>Array.isArray(get()?.extratoDespezzas?.rows)?get().extratoDespezzas.rows:[];
    const format=c=>formatCurrency(c/100);
    const status=el('fzStmtStatus'), body=el('fzStmtRows'), select=el('fzStmtKind');
    let limit=60, pending=null;
    function draw(){
      const q=norm(el('fzStmtSearch').value), from=el('fzStmtStart').value, to=el('fzStmtEnd').value, k=select.value;
      const all=dataRows(), set=all.filter(r=>(!from||r.date>=from)&&(!to||r.date<=to)&&(!k||r.kind===k)&&(!q||norm(r.label+' '+r.account+' '+r.category).includes(q)));
      const t=totals(set);
      el('fzStmtIncome').textContent=format(t.income);
      el('fzStmtExpense').textContent=format(t.expense);
      el('fzStmtReview').textContent=t.review.toLocaleString('pt-BR');
      el('fzStmtCount').textContent=set.length+' de '+all.length+' movimentações';
      const fragment=document.createDocumentFragment();
      if(!set.length){
        const p=document.createElement('p');
        p.className='fz-stmt-muted fz-stmt-empty';
        p.textContent=all.length?'Nenhuma movimentação com esses filtros.':'Nenhuma movimentação importada ainda.';
        fragment.append(p);
      }
      for(const [i,group] of groupByDay(set.slice(0,limit)).entries()){
        const section=document.createElement('section'), heading=document.createElement('h3'), day=document.createElement('time'), rows=document.createElement('ul');
        section.className='fz-stmt-day';
        heading.id='fz-stmt-day-'+i;
        heading.className='fz-stmt-day-title';
        section.setAttribute('aria-labelledby',heading.id);
        day.dateTime=group.date;
        day.textContent=dayLabel(group.date);
        heading.append(day);
        rows.className='fz-stmt-day-rows';
        for(const row of group.rows){
          const part=document.createElement('li'); part.className='fz-stmt-row';
          const entry=document.createElement('div'),title=document.createElement('strong'),meta=document.createElement('small'),value=document.createElement('span');
          entry.className='fz-stmt-entry';
          title.textContent=row.label;
          meta.textContent=[row.account||'Conta não identificada',kinds[row.kind]||kinds.review,row.copies>1?row.copies+' registros iguais':null].filter(Boolean).join(' · ');
          entry.append(title,meta);
          if(row.note){const note=document.createElement('small');note.textContent=row.note;entry.append(note);}
          if(row.kind==='review'||row.reviewed) {
            const picker=document.createElement('select');
            picker.className='form-input fz-review';
            picker.setAttribute('aria-label','Classificar '+row.label);
            for(const [kind,label] of Object.entries(kinds)) {
              if(reviewed(row,kind)) picker.add(new Option(label,kind));
            }
            picker.value=row.kind;
            picker.onchange=async()=>{
              const dm=window.app?.dm, next=reviewed(row,picker.value);
              picker.value=row.kind;
              if (!dm?.userId || !next || !dataRows().includes(row)) return;
              if (!confirm('Classificar como '+kinds[next.kind]+'? Apenas o extrato será alterado.'+
                  (row.copies>1?' O grupo de registros iguais contará uma única vez.':''))) return;
              const prior=dm.data.extratoDespezzas;
              const update={...prior,rows:prior.rows.map(r=>r===row?next:r),updatedAt:new Date().toISOString()};
              dm.data.extratoDespezzas=update;
              picker.disabled=true;
              if(!await dm.saveNow()){
                if(dm.data.extratoDespezzas===update)dm.data.extratoDespezzas=prior;
                showToast('Não foi possível salvar a classificação.','error');
              }
              draw();
              window.app.checkAlerts();
            };
            entry.append(picker);
          }
          const formatted=format(row.cents);
          value.textContent=row.cents>0&&!formatted.includes('*') ? '+'+formatted : formatted;
          value.className='fz-stmt-value';
          if(row.kind==='income'||row.kind==='expense')value.classList.add('fz-stmt-is-'+row.kind);
          part.append(entry,value);rows.append(part);
        }
        section.append(heading,rows);fragment.append(section);
      }
      body.replaceChildren(fragment);
      el('fzStmtMore').hidden=limit>=set.length;
    }
    for(const id of ['fzStmtSearch','fzStmtStart','fzStmtEnd','fzStmtKind'])el(id).addEventListener('input',()=>{limit=60;draw();});
    el('fzStmtMore').addEventListener('click',()=>{limit+=60;draw();});
    el('nav-movimentacoes')?.addEventListener('click',()=>requestAnimationFrame(()=>{
      draw();
      el('fzStatement').scrollIntoView({block:'start'});
    }));
    document.addEventListener('fz-privacy',draw);
    document.addEventListener('fz-refresh-statement',draw);
    function prepare(text) {
      pending=null;el('fzStmtCommit').disabled=true;
      try {
        const p=preview(text), delta=merge(dataRows(),p.rows);
        const t=totals(p.rows), additions=delta.length-dataRows().length;
        pending=p.rows;
        status.textContent=p.rows.length+' grupos encontrados; '+additions+' novos, '+t.review+' a conferir e '+p.invalid+' linhas inválidas. As contas e o orçamento não serão alterados.';
        el('fzStmtCommit').disabled=!p.rows.length;
      }catch(e){status.textContent=e.message;}
    }
    el('fzStmtFile').addEventListener('change',async()=>{
      const f=el('fzStmtFile').files[0];if(!f)return;
      if(f.size>8_000_000){status.textContent='CSV grande demais. Exporte por períodos menores.';return;}
      try {prepare(await f.text());}catch{status.textContent='Não consegui ler o arquivo.';}
    });
    el('fzStmtPreviewText').addEventListener('click',()=>prepare(el('fzStmtPaste').value));
    el('fzStmtPaste').addEventListener('input',()=>{pending=null;el('fzStmtCommit').disabled=true;status.textContent='Clique em Revisar texto antes de gravar.';});
    el('fzStmtCommit').addEventListener('click',async()=>{
      const dm=window.app?.dm;if(!pending||!dm?.userId)return;
      const rollback=get().extratoDespezzas;
      const updated=merge(dataRows(),pending);
      el('fzStmtCommit').disabled=true;
      get().extratoDespezzas={...rollback,rows:updated,updatedAt:new Date().toISOString()};
      if(await dm.saveNow()){
        pending=null;el('fzStmtFile').value='';el('fzStmtPaste').value='';status.textContent='Extrato salvo na sua conta FinZoni.';draw();
      }else{
        get().extratoDespezzas=rollback;el('fzStmtCommit').disabled=false;status.textContent='Não consegui salvar. Você pode tentar de novo.';
      }
    });
    draw();
  }
  return {normalize,grouped,merge,reviewed,totals,preview,groupByDay,dayLabel,mount};
});
