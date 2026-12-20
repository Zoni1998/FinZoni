import React, {lazy,Suspense,useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../styles.css';
import './gallery.css';
const names: Record<string,[string,string]> = {
 'glass-button-clear':['Botão','Pressione para sentir a resposta do vidro.'],
 'glass-action-button-basic':['Botão de ação','Inicie uma tarefa simulada e veja a transição de espera para sucesso.'],
 'glass-tabs-basic':['Abas','Troque o intervalo e veja a lente viajar. Inclui o Contador.'],
 'glass-badge-basic':['Etiqueta','Veja a cápsula de estado.'],
 'glass-slide-to-confirm-compact':['Deslizar para confirmar','Arraste a alça para confirmar uma ação de teste.'],
 'glass-card-basic':['Cartão','Observe a refração nas bordas do cartão.'],
 'range-slider':['Controle deslizante','Arraste para ajustar o brilho simulado.'],
 'switch':['Interruptor','Ative ou desative o ajuste de exemplo.'],
 'checkbox':['Caixa de seleção','Marque a opção de demonstração.'],
 'glass-select-basic':['Seletor','Abra a lista e escolha uma opção. Inclui o GlassPopup oficial.'],
 'glass-button-group-basic':['Grupo de botões','Passe pelos controles ou abra o menu de ações.'],
 'glass-dropdown-menu-basic':['Menu suspenso','Abra a lista de ações compactas.'],
 'glass-popover-basic':['Janela flutuante','Abra o painel a partir do botão.'],
 'glass-menu-basic':['Menu expansível','Abra o menu e explore o submenu.'],
 'glass-search-basic':['Busca','Pesquise “notas” ou “plano” entre dados fictícios.'],
 'glass-input-basic':['Campo de texto','Teste a digitação e a validação do campo. Use dados fictícios.'],
 'glass-dialog-basic':['Caixa de diálogo','Abra, altere o nome de teste e salve nesta tela.'],
 'glass-accordion-basic':['Seções expansíveis','Expanda ou use as setas para trocar de seção.'],
 'glass-toast-basic':['Notificação breve','Dispare um aviso ilustrativo, sem enviar notificações reais.'],
 'glass-date-reel-basic':['Seletor de data e hora','Arraste as rodas ou escolha um horário sugerido. Nada é agendado.'],
 'glass-sweep-basic':['Onda de transição','Execute uma ação fictícia para ver a transição da página.'],
 'glass-carousel-basic':['Carrossel','Deslize entre os cartões ou use os indicadores.']
};
const demos = Object.fromEntries(Object.entries(import.meta.glob<{default:React.ComponentType}>('./demos/*.tsx')).map(([path,load])=>[path,lazy(load)]));
const demoSlug=(key:string)=>key.replace(/^glass-/,'').replace(/-(basic|clear|compact)$/,'');
function Gallery(){
 const [active,setActive]=useState(Object.keys(names)[0]),[theme,setTheme]=useState('dark');
 const Demo=demos['./demos/'+active+'.tsx'];
 return <main className="fz-lab"><header className="fz-lab-top"><a href="../">← FinZoni</a><button type="button" onClick={()=>{const next=theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;setTheme(next);}}>{theme==='dark'?'Tema claro':'Tema escuro'}</button></header>
 <p className="fz-lab-kicker">FINZONI · LABORATÓRIO VISUAL</p><h1>Liquid Glass</h1><p className="fz-lab-intro">Experimente os componentes oficiais. As demonstrações são fictícias e não alteram sua conta.</p>
 <div className="fz-lab-picker"><label htmlFor="lab-demo">Componente</label><select id="lab-demo" value={active} onChange={e=>setActive(e.target.value)}>{Object.entries(names).map(([key,[name]])=><option key={key} value={key}>{name}</option>)}</select></div>
 <section className="fz-lab-demo" key={active} data-demo={demoSlug(active)}><h2>{names[active][0]}</h2><p>{names[active][1]}</p><div className="fz-lab-stage"><Suspense fallback={<p role="status">Carregando…</p>}><Demo/></Suspense></div></section>
 <footer>Liquid Glass UI · bilalgursen · MIT</footer></main>;
}
createRoot(document.getElementById('gallery')!).render(<Gallery/>);
