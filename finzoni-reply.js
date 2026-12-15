// Format only assistant output. Tool arguments and user text stay untouched.
(function(root) {
  'use strict';
  const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const heading = text => text.normalize('NFD').replace(/[\u0300-\u036f*_`]/g,'').trim().toLowerCase();
  function clean(text) {
    return text.replace(/[`]/g,'')
      .replace(/\(\s*["']?(?:pago|paid|page)["']?\s*[:=]?\s*(true|false)\s*\)/gi,'')
      .replace(/\b(?:page|hasMore|maisPaginas)\b["']?\s*[:=]?\s*(?:false|true|null)\b/gi,'')
      .replace(/\b(?:pago|paid)\b["']?\s*[:=]?\s*(true|false)\b/gi,(_,value)=>value.toLowerCase()==='true'?'Pago':'Pendente')
      .replace(/\b(?:id|identificador)(?: da (?:conta|despesa))?\s*[:=#]\s*[\w-]+/gi,'')
      .replace(/\b[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\b/gi,'')
      .replace(/\bm[a-z0-9]{12}\b/gi,code=>/\d/.test(code)?'':code)
      .replace(/\(\s*\)|\*\*\s*\*\*/g,'').replace(/\s+([.,;:])/g,'$1').trim();
  }
  const inline = text=>escape(clean(text)).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
  const cells = line=>line.trim().replace(/^\||\|$/g,'').split('|').map(s=>s.trim());
  function format(text) {
    const lines=text.replace(/\r/g,'').split('\n'), output=[];
    for(let i=0;i<lines.length;i++) {
      const line=lines[i].trim();
      if (!line || line.startsWith('```')) continue;
      if(line.includes('|') && lines[i+1]?.includes('|') &&
          cells(lines[i+1]).every(c=>/^:?-+:?$/.test(c))) {
        const headers=cells(line), labels=headers.map(heading);
        const fields=labels.map((label,j)=>({label,j})).filter(f=>!/(^id\b|id$|identificador|^codigo\b|^page$)/.test(f.label));
        const payment=labels.findIndex(l=>/^(pago|paga|status|situacao|pagamento)\??$/.test(l));
        const amount=labels.findIndex(l=>/^valor/.test(l));
        const records=[];
        let skipped=0;
        i++;
        while(i+1<lines.length && lines[i+1].includes('|')) {
          const row=cells(lines[++i]);
          if(payment>=0 && amount>=0 && /^(?:R\$\s*)?0+(?:[.,]0+)?$/.test(row[amount]?.replace(/\*/g,''))) {
            skipped++; continue;
          }
          const parts=[];
          for(const {label,j} of fields) {
            let value=row[j] || '';
            if(j===payment) {
              const status=heading(value);
              if (/^(false|nao|❌|pendente|em aberto)$/.test(status)) value='Pendente';
              if (/^(true|sim|✅|pago|paga)$/.test(status)) value='Pago';
            }
            if(j===amount && /r\$/.test(label) && /^-?[\d.,]+$/.test(value)) value='R$ '+value;
            if(!clean(value)) continue;
            const strong=/^(descricao|conta|despesa|nome|item|categoria)$/.test(label);
            const tag=strong?'strong':'span';
            const prefix=strong || j===payment || /^(mes|data|valor|periodo)\b/.test(label)?'':inline(headers[j])+': ';
            parts.push('<'+tag+'>'+prefix+inline(value)+'</'+tag+'>');
          }
          if(parts.length) records.push('<li>'+parts.join('')+'</li>');
        }
        if(records.length) output.push('<ul class="fz-reply-list">'+records.join('')+'</ul>');
        if(skipped) output.push('Itens com valor zero ficaram fora da lista de contas.');
      } else {
        const formatted=inline(line.replace(/^#{1,6}\s+/,'').replace(/^[-*]\s+/,'• '));
        if(formatted) output.push(formatted);
      }
    }
    return output.join('<br>') || 'Não consegui organizar a resposta. Pode reformular a pergunta?';
  }
  function calendar(question,db,plan) {
    const q=heading(question);
    if(!/calendario/.test(q) || !/\b(?:ja (?:foram |estao |foi |esta )?(?:pag[ao]s?|quitad[ao]s?)|paguei|quitei)\b/.test(q) ||
       /\b(mar(car|que)|registr(ar|e)|alter(ar|e)|exclu(ir|a))\b/.test(q)) return null;
    const pending=plan.project(db).days.flatMap(day=>day.events.filter(e=>e.amount<0));
    if(!pending.length) return 'Não encontrei saídas previstas no calendário para os próximos 30 dias. Nenhum registro foi alterado.';
    return 'Entendi. O calendário mostra o que está registrado no FinZoni. Para conferir uma conta que você já pagou, abra **Gastos** no mês do vencimento. Se for uma fatura estimada, confira também **Cartões**.\n\nQual é o nome da conta e o mês? Nenhum pagamento foi alterado.';
  }
  const api={format,calendar};
  if(typeof module==='object') module.exports=api;
  else root.FZReply=api;
})(typeof window==='undefined'?globalThis:window);
