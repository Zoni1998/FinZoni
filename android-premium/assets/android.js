const find = selector => document.querySelector(selector);
const root = document.documentElement;
const client = window.app;
const actions = find('.main-header .header-actions');
if (actions && find('#btnExport') && find('#btnImport')) {
  const files = document.createElement('button');
  files.className = 'btn btn-ghost btn-icon';
  files.id = 'fzFiles';
  files.setAttribute('aria-label','Arquivos e backup');
  files.setAttribute('aria-haspopup','dialog');
  files.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M2 7V5a2 2 0 012-2h5l3 3h8a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2zM2 10h20"/></svg>';
  const sheet = document.createElement('dialog');
  sheet.id = 'fzFileSheet';
  sheet.setAttribute('aria-labelledby','fzFileTitle');
  sheet.innerHTML = '<h2 id="fzFileTitle">Arquivos</h2><button>Importar extrato<small>Arquivo CSV do Despezzas</small></button><button>Salvar backup<small>Seus dados em um arquivo JSON sem criptografia</small></button><button>Restaurar backup<small>Escolher um arquivo JSON do FinZoni</small></button><button>Cancelar</button>';
  const handlers = [
    () => {
      find('#nav-movimentacoes').click();
      const csv = find('#fzStatement .fz-stmt-import:not(#fzBanking)');
      if (csv) {
        csv.open = true;
        requestAnimationFrame(() => csv.scrollIntoView({block:'center'}));
      }
    },
    () => find('#btnExport').click(),
    () => find('#btnImport').click()
  ];
  sheet.querySelectorAll('button').forEach((button,index) => {
    button.onclick = () => {sheet.close(); handlers[index]?.();};
  });
  sheet.onclick = e => {if (e.target === sheet) sheet.close();};
  files.onclick = () => sheet.showModal();
  document.body.append(sheet);
  actions.append(files);
  const brand = document.createElement('strong');
  brand.className = 'fz-mobile-brand';
  brand.textContent = 'FinZoni';
  actions.prepend(brand);
  actions.classList.add('fz-native-actions');
}
window.fzAndroidBack = () => {
  const dialog = Array.from(document.querySelectorAll('dialog[open]')).pop();
  const modal = Array.from(document.querySelectorAll('.modal-overlay.show')).pop();
  if (dialog) dialog.close();
  else if (modal) window.closeModal(modal.id);
  else if (document.body.classList.contains('notifications-open')) client.closeNotifications();
  else if (document.body.classList.contains('sidebar-open')) client.closeMobileMenu();
  else if (find('#authRegisterView')?.offsetWidth || find('#authResetView')?.offsetWidth) client.showAuthView('login');
  else if (find('#appContainer').offsetWidth && client.activeTab && client.activeTab !== 'dashboard') find('#nav-dashboard').click();
  else return false;
  return true;
};
window.addEventListener('message', function connect(event) {
  if (event.data !== 'finzoni-ready' || !event.ports[0] || (event.source && event.source !== window)) return;
  window.removeEventListener('message',connect);
  const port = event.ports[0];
  const theme = () => port.postMessage('theme:' + (root.classList.contains('theme-light') ? 'light' :
    root.classList.contains('theme-amoled') ? 'amoled' : 'dark'));
  new MutationObserver(theme).observe(root,{attributes:true,attributeFilter:['class']});
  theme();
  window.print = () => port.postMessage('print');
  client.dm.exportData = () => port.postMessage('save:' + JSON.stringify(client.dm.data,
    (key,value) => key === 'nvidiaApiKey' ? undefined : value, 2));
  const mic = find('#btnAudioIA');
  if (!mic) return;
  for (const attr of mic.getAttributeNames()) if (attr.startsWith('on')) mic.removeAttribute(attr);
  mic.title = 'Ditar mensagem';
  mic.setAttribute('aria-label',mic.title);
  mic.onclick = () => port.postMessage('voice');
  port.onmessage = ({data}) => {
    const input = find('#iaChatInput');
    if (typeof data !== 'string' || !input?.offsetWidth) return;
    input.value = [input.value,data].filter(Boolean).join(' ').slice(0,input.maxLength);
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus();
  };
});
