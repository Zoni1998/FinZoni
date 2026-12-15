// Personalização usa o mesmo documento financeiro e os mesmos IDs do aplicativo.
(function () {
  'use strict';

  const key = value => String(value || '').trim().normalize('NFC').toLocaleLowerCase('pt-BR');

  function append(list = [], nome, properties) {
    if (list.some(item => key(item.nome) === key(nome))) {
      throw new Error('Esse nome já existe na lista. Use outro ou deixe o campo vazio.');
    }
    return [...list, { id: globalThis.crypto?.randomUUID?.() || generateId(), nome, ...properties }];
  }

  function changes(db, fields) {
    const name = fields.name.trim();
    const bank = fields.bank.trim();
    const source = fields.source.trim();
    const category = fields.category.trim();
    const rate = Number(fields.rate);
    if (name.length > 50 || bank.length > 32 || source.length > 50 || category.length > 50) {
      throw new Error('Confira o tamanho dos nomes.');
    }
    const patch = {
      perfil: { ...db.perfil, nome: name || db.perfil?.nome || 'Minha Conta', fzBanco: bank, fzOnboarding: 'done' }
    };
    if (source || fields.rate) {
      if (!source || !Number.isFinite(rate) || rate < 0.01 || rate > 99999999) {
        throw new Error('Informe a fonte e o valor positivo da diária ou deixe os dois campos vazios.');
      }
      patch.clinicas = append(db.clinicas, source, { diariaPadrao: Math.round(rate * 100) / 100, cor: '#448aff' });
    }
    if (category) {
      if (fields.type === 'fixed') {
        patch.categoriasFixas = append(db.categoriasFixas, category, { compartilhado: false });
      } else {
        patch.categoriasVariaveis = append(db.categoriasVariaveis, category, { orcamento: 0 });
      }
    }
    return patch;
  }

  async function persist(dm, patch) {
    const db = dm.data;
    const previous = Object.fromEntries(Object.keys(patch).map(k => [k, db[k]]));
    Object.assign(db, patch);
    let saved = false;
    try {
      saved = await dm.saveNow();
    } finally {
      if (!saved) Object.assign(db, previous);
    }
    return saved;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { changes, persist };
    return;
  }

  const byId = id => document.getElementById(id);
  let dialog, form, active, prompted;

  function mount(settings) {
    const panel = document.createElement('section');
    panel.className = 'card mb-3 fz-preferences';
    panel.innerHTML = `
      <h2 class="card-title">Sua conta</h2>
      <p>Personalize o nome, o banco e as fontes de renda. Você pode ajustar as diárias e categorias nas listas abaixo.</p>
      <div class="fz-preference-actions">
        <button type="button" class="btn btn-primary btn-sm" id="fzCustomize">Personalizar conta</button>
        <button type="button" class="btn btn-outline btn-sm" id="fzPrivacy"></button>
      </div>
      <details>
        <summary>Privacidade e seus direitos (LGPD)</summary>
        <p>O FinZoni usa seu cadastro para autenticar o acesso e seus lançamentos para calcular saldos e previsões. Os dados da conta ficam na nuvem (Supabase). Preferências de exibição ficam neste navegador.</p>
        <p>Ocultar valores afeta a exibição de valores formatados neste navegador. Campos de edição e arquivos exportados ainda podem mostrar dados financeiros.</p>
        <p>Ao usar recursos de IA, mensagens e informações financeiras relevantes podem ser enviadas ao provedor para gerar respostas. Evite incluir senhas, documentos e números de conta.</p>
        <p>Ao conectar um banco via Open Finance, o provedor de conexão processa os dados autorizados para consulta. Confira o escopo e o prazo antes de autorizar e revogue o acesso no banco quando quiser.</p>
        <p>Você pode corrigir dados no perfil e nos lançamentos. Guarde a cópia exportada em local seguro. Limpar lançamentos não exclui seu cadastro.</p>
        <button class="btn btn-outline btn-sm" type="button" id="fzCopyData">Exportar dados financeiros (JSON)</button>
        <p>Para solicitar exclusão, copie o texto abaixo e envie pelo canal de atendimento de quem oferece o serviço, usando o e-mail cadastrado. O pedido não é enviado automaticamente.</p>
        <textarea class="form-input" readonly rows="4" aria-label="Pedido de exclusão">Solicito a exclusão da minha conta FinZoni e dos dados pessoais associados a este e-mail, conforme a LGPD. Peço confirmação da conclusão e informação sobre eventuais dados retidos, motivo e prazo.</textarea>
        <button type="button" class="btn btn-ghost btn-sm" id="fzCopyRequest">Copiar pedido de exclusão</button>
        <span role="status"></span>
      </details>`;
    settings.querySelector('.section-header').after(panel);
    byId('fzCustomize').onclick = () => open(window.app.dm.data);
    byId('fzPrivacy').onclick = () => byId('btnPrivacy').click();
    byId('fzCopyData').onclick = () => byId('btnExportConfig').click();
    byId('fzCopyRequest').onclick = async () => {
      const request = panel.querySelector('textarea');
      const status = panel.querySelector('[role=status]');
      try {
        await navigator.clipboard.writeText(request.value);
        status.textContent = 'Pedido copiado.';
      } catch {
        request.select();
        status.textContent = 'Use a opção Copiar do dispositivo.';
      }
    };

    dialog = document.createElement('dialog');
    dialog.className = 'fz-home-dialog fz-personalize';
    dialog.setAttribute('aria-labelledby', 'fzWelcome');
    dialog.innerHTML = `
      <h2 id="fzWelcome"></h2>
      <p>Tudo é opcional. Você pode mudar suas escolhas em Configurações.</p>
      <form>
        <label>Nome de exibição<input name="name" class="form-input" maxlength="50" placeholder="Como quer ser chamado?"></label>
        <label>Banco ou conta principal<input name="bank" class="form-input" maxlength="32" placeholder="Apenas um apelido"></label>
        <small>O saldo é manual. Não informe números de conta ou senhas.</small>
        <fieldset>
          <legend>Nova fonte de renda por diária</legend>
          <label>Fonte<input name="source" class="form-input" maxlength="50" placeholder="Ex. Projeto de design"></label>
          <label>Diária (R$)<input name="rate" class="form-input" type="number" inputmode="decimal" step="0.01" min="0.01" max="99999999"></label>
        </fieldset>
        <small>As diárias entram no salário do mês seguinte. Para outros rendimentos, registre uma entrada.</small>
        <fieldset>
          <legend>Nova categoria de despesa</legend>
          <label>Nome<input name="category" maxlength="50" class="form-input" placeholder="Ex. Estudos"></label>
          <label>Tipo<select name="type" class="form-select"><option value="variable">Variável</option><option value="fixed">Fixa</option></select></label>
        </fieldset>
        <p role="alert"></p>
        <div class="fz-preference-actions">
          <button type="submit" class="btn btn-primary">Salvar</button>
          <button type="button" class="btn btn-ghost" id="fzLater">Agora não</button>
        </div>
      </form>`;
    document.body.append(dialog);
    form = dialog.querySelector('form');
    form.onsubmit = save;
    byId('fzLater').onclick = () => dialog.close();
    dialog.oncancel = event => { if (form.querySelector('button').disabled) event.preventDefault(); };
    dialog.onclose = () => { form.reset(); active = null; };
  }

  function open(db) {
    active = db;
    const p = db.perfil || {};
    byId('fzWelcome').textContent = p.fzOnboarding === 'pending' ? 'Boas-vindas ao FinZoni' : 'Personalizar conta';
    form.elements.namedItem('name').value = p.nome === 'Minha Conta' ? '' : p.nome || '';
    form.elements.namedItem('bank').value = p.fzBanco || '';
    form.querySelector('[role=alert]').textContent = '';
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  async function save(event) {
    event.preventDefault();
    const app = window.app;
    if (active !== app.dm.data) return dialog.close();
    const alert = form.querySelector('[role=alert]');
    let patch;
    try {
      patch = changes(active, Object.fromEntries(new FormData(form)));
    } catch (error) {
      alert.textContent = error.message;
      return;
    }
    const controls = [...form.elements];
    controls.forEach(el => el.disabled = true);
    alert.textContent = 'Salvando…';
    let ok;
    try {
      ok = await persist(app.dm, patch);
    } catch {
      ok = false;
    } finally {
      controls.forEach(el => el.disabled = false);
    }
    if (!ok) {
      alert.textContent = 'Não foi possível salvar. Confira sua conexão e tente novamente.';
      return;
    }
    dialog.close();
    app.updateProfileUI();
    app.renderAll();
  }

  function refresh(db, month) {
    const settings = byId('tab-configuracoes');
    if (!settings || !db) return;
    if (!dialog) mount(settings);
    if (dialog.open && active !== db) dialog.close();
    const hidden = localStorage.getItem('findash_privacy') === 'true';
    byId('fzPrivacy').textContent = hidden ? 'Mostrar valores' : 'Ocultar valores';
    const bank = String(db.perfil?.fzBanco || '').trim();
    const chip = document.querySelector('#dashSaldoBancoCard .fz-account-chip');
    if (chip) {
      const symbol = chip.querySelector('.fz-bank-symbol');
      const type = chip.querySelector('.fz-account-type');
      const title = document.createElement('span');
      title.className = 'fz-account-name';
      title.textContent = bank || 'Conta principal';
      symbol.textContent = Array.from(bank || 'R$').slice(0, 2).join('').toUpperCase();
      chip.replaceChildren(symbol, title, type);
    }
    if (db.perfil?.fzOnboarding === 'pending' && prompted !== db && !dialog.open) {
      prompted = db;
      open(db);
    }
  }

  window.FZProfile = { refresh };
})();
