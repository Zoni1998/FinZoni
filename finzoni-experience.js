/* Device preferences only. No financial records enter storage. */
(() => {
  'use strict';
  const labels = {
    'bills-card': 'Próximas contas',
    'feed-card': 'Últimos lançamentos',
    'month-summary': 'Resumo do mês',
    'income-card': 'Entradas',
    'reconcile-card': 'Conferir',
    'goals-strip': 'Seu dinheiro guardado'
  };
  const ids = Object.keys(labels);
  function normalize(value) {
    const allowed = list => Array.isArray(list) ? list.filter(id => ids.includes(id)) : [];
    return {
      order: [...new Set([...allowed(value?.order), ...ids])],
      hidden: [...new Set(allowed(value?.hidden))],
      haptics: value?.haptics === true,
      privacy: value?.privacy === true
    };
  }
  function move(order, id, delta) {
    const from = order.indexOf(id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= order.length) return;
    [order[from], order[to]] = [order[to], order[from]];
  }

  const user = () => window.app?.dm?.userId || null;
  let owner, prefs, ui;
  const key = () => 'finzoni.experience.v1.' + owner;
  function pulse() {
    if (owner && owner === user() && prefs.haptics && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      navigator.vibrate?.(8);
    }
  }
  function protect() {
    if (owner && owner === user() && prefs.privacy && typeof isPrivacyMode !== 'undefined' && !isPrivacyMode) {
      window.app.togglePrivacy();
    }
  }
  function apply() {
    const custom = prefs.hidden.length > 0 || prefs.order.some((id, i) => ids[i] !== id);
    ui.home.classList.toggle('fz-custom-home', custom);
    for (const id of prefs.order) {
      const { node, anchor } = ui.widgets[id];
      node.hidden = prefs.hidden.includes(id);
      // Follow visual order in the keyboard and accessibility trees too.
      if (custom) ui.home.append(node);
      else anchor.after(node);
    }
    ui.settings.querySelector('[name=haptics]').checked = prefs.haptics;
    ui.settings.querySelector('[name=privacy]').checked = prefs.privacy;
  }
  function save() {
    if (owner && owner === user()) {
      try { localStorage.setItem(key(), JSON.stringify(prefs)); }
      catch { ui.notice.textContent = 'Preferências válidas apenas nesta sessão.'; }
    }
    pulse();
  }
  function rows() {
    ui.list.innerHTML = prefs.order.map((id, i) => `
      <div class="fz-widget-row" data-widget="${id}">
        <label><input type="checkbox" ${prefs.hidden.includes(id) ? '' : 'checked'}>${labels[id]}</label>
        <button type="button" data-step="-1" aria-label="Subir ${labels[id]}" aria-disabled="${i === 0}">↑</button>
        <button type="button" data-step="1" aria-label="Descer ${labels[id]}" aria-disabled="${i === ids.length - 1}">↓</button>
      </div>`).join('');
  }
  function mount(home, config) {
    const widgets = {};
    for (const id of ids) {
      const node = home.querySelector('.fz-' + id);
      const anchor = document.createComment(id);
      node.before(anchor);
      widgets[id] = { node, anchor };
    }
    const settings = document.createElement('section');
    settings.className = 'card mb-3 fz-device-settings';
    settings.innerHTML = `
      <h2 class="card-title">Neste dispositivo</h2>
      <label><input type="checkbox" name="privacy">Ocultar valores ao sair do aplicativo</label>
      <small>Ao voltar, use o ícone de olho para revelar os valores.</small>
      <label><input type="checkbox" name="haptics">Vibração leve ao selecionar</label>
      <small>${typeof navigator.vibrate === 'function' ? 'Desativada com a preferência de movimento reduzido.' : 'Vibração indisponível neste navegador.'}</small>
      <button class="fz-link" type="button">Personalizar início</button>
      <small role="status"></small>`;
    settings.querySelector('[name=haptics]').disabled = typeof navigator.vibrate !== 'function';
    config.querySelector('.section-header').after(settings);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fz-link fz-customize';
    button.textContent = 'Personalizar início';
    home.after(button);
    const dialog = document.createElement('dialog');
    dialog.className = 'fz-home-dialog fz-widget-dialog';
    dialog.setAttribute('aria-labelledby', 'fzWidgetTitle');
    dialog.innerHTML = `
      <h2 id="fzWidgetTitle">Personalizar início</h2>
      <p>Escolha o que mostrar após o saldo e as ações rápidas. Use as setas para mudar a ordem.</p>
      <div class="fz-widget-list"></div>
      <p role="status"></p>
      <footer><button class="fz-link" type="button">Restaurar padrão</button>
      <button class="btn btn-primary" type="button">Concluir</button></footer>`;
    document.body.append(dialog);
    const list = dialog.querySelector('.fz-widget-list');
    const status = dialog.querySelector('[role=status]');
    const open = () => {
      rows();
      status.textContent = '';
      dialog.showModal();
    };
    button.onclick = settings.querySelector('button').onclick = open;
    settings.onchange = ({ target }) => {
      if (!['privacy', 'haptics'].includes(target.name)) return;
      prefs[target.name] = target.checked;
      save();
    };
    list.onchange = ({ target }) => {
      const id = target.closest('[data-widget]').dataset.widget;
      prefs.hidden = prefs.hidden.filter(item => item !== id);
      if (!target.checked) prefs.hidden.push(id);
      apply();
      save();
    };
    list.onclick = event => {
      const control = event.target.closest('[data-step]');
      if (!control || control.getAttribute('aria-disabled') === 'true') return;
      const id = control.parentElement.dataset.widget;
      const step = control.dataset.step;
      move(prefs.order, id, Number(step));
      apply();
      save();
      rows();
      list.querySelector(`[data-widget="${id}"] [data-step="${step}"]`).focus();
      status.textContent = labels[id] + ' na posição ' + (prefs.order.indexOf(id) + 1) + ' de ' + ids.length;
    };
    dialog.querySelector('footer .fz-link').onclick = () => {
      prefs.order = [...ids];
      prefs.hidden = [];
      apply();
      save();
      rows();
      status.textContent = 'Início restaurado.';
    };
    dialog.querySelector('.btn-primary').onclick = () => dialog.close();
    document.addEventListener('visibilitychange', () => { if (document.hidden) protect(); });
    window.addEventListener('pagehide', protect);
    document.addEventListener('click', event => {
      if (event.target.closest('.nav-item[data-tab], .wallet-card-nav, .wallet-credit-card, .fz-home-actions button')) pulse();
    }, true);
    // Selection replaces the rail contents synchronously, including the focused card.
    document.getElementById('cartoesGrid')?.addEventListener('keydown', event => {
      if (!['Enter', ' '].includes(event.key)) return;
      if (event.target.closest('.wallet-card-edit')) {
        event.stopPropagation();
      } else {
        pulse();
        queueMicrotask(() => document.querySelector('#cartoesGrid .is-selected')?.focus({ preventScroll: true }));
      }
    }, true);
    return { home, widgets, settings, dialog, list, notice: settings.querySelector('[role=status]') };
  }

  function refresh(db, month) {
    if (!ui) {
      const home = document.getElementById('summaryCards');
      const config = document.getElementById('tab-configuracoes');
      if (!home || !config) return;
      ui = mount(home, config);
    }
    if (owner === user()) return;
    owner = user();
    if (ui.dialog.open) ui.dialog.close();
    ui.notice.textContent = '';
    prefs = normalize();
    if (owner) {
      try { prefs = normalize(JSON.parse(localStorage.getItem(key()))); }
      catch { /* Blocked storage or malformed settings. */ }
    }
    apply();
  }
  if (typeof module === 'object' && module.exports) module.exports = { normalize, move };
  else window.FZExperience = { refresh, pulse };
})();
