// Enhance only the dashboard selector; the native select remains the app's adapter.
(() => {
  const select = document.getElementById('mainThemeSelector');
  const trigger = document.getElementById('fzThemeTrigger');
  const picker = document.getElementById('fzThemePicker');
  if (!select || !trigger || typeof picker?.showPopover !== 'function') return;

  const root = document.documentElement;
  const name = document.getElementById('fzCurrentTheme');
  const radios = [...picker.querySelectorAll('input[type=radio]')];
  const update = () => {
    const selected = [...select.options].find(option => option.value === select.value) || select.options[0];
    name.textContent = selected.textContent;
    trigger.dataset.theme = selected.value;
    trigger.setAttribute('aria-label', `Tema da interface: ${selected.textContent}`);
    for (const radio of radios) {
      radio.checked = radio.value === selected.value;
      radio.autofocus = radio.checked;
    }
  };
  const visible = () => picker.matches(':popover-open');
  const position = () => {
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(250, innerWidth - 24);
    const edge = Math.max(12, Math.min(innerWidth - rect.right, innerWidth - width - 12));
    const pivot = rect.left + rect.width / 2 - (innerWidth - edge - width);
    picker.style.setProperty('--fz-theme-edge', `${edge}px`);
    picker.style.setProperty('--fz-theme-pivot', `${Math.max(0, Math.min(width, pivot))}px`);
    picker.style.setProperty('--fz-theme-top', `${Math.round(rect.bottom + 9)}px`);
  };
  picker.addEventListener('beforetoggle', event => { if (event.newState === 'open') position(); });
  picker.addEventListener('toggle', () => {
    trigger.setAttribute('aria-expanded', String(visible()));
    if (visible()) {
      const current = picker.querySelector('input:checked');
      current?.focus({preventScroll:true});
      current?.closest('label')?.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  });
  picker.addEventListener('change', event => {
    if (!radios.includes(event.target) || select.value === event.target.value) return;
    select.value = event.target.value;
    select.dispatchEvent(new Event('change', {bubbles:true}));
    update();
  });
  picker.addEventListener('click', event => {
    // Label default dispatches a click on its input, avoiding double selection.
    if (radios.includes(event.target)) setTimeout(confirm, 0);
  });
  picker.addEventListener('keydown', event => {
    if (event.key === 'Enter' && radios.includes(event.target)) { event.preventDefault(); confirm(); }
  });
  function confirm() {
    if (!visible()) return;
    picker.hidePopover();
    trigger.focus({preventScroll:true});
  }
  window.addEventListener('resize', () => { if (visible()) position(); }, {passive:true});
  window.addEventListener('scroll', () => { if (visible()) position(); }, {passive:true});
  new MutationObserver(update).observe(root, {attributeFilter:['class']});
  select.addEventListener('change', update);
  update();
  picker.hidden = false;
  trigger.hidden = false;
  select.hidden = true;
  trigger.parentElement.classList.add('fz-theme-enhanced');
})();
