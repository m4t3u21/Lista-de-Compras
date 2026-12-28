// Teste de página do Compra do Mês: abre sem erro e os toques respondem.
// Uso: NODE_PATH=/caminho/para/node_modules node testes/teste-pagina.js
// (precisa do jsdom; sem ele, pula com aviso — a suíte principal
//  testes/teste.js não depende de nada.)
const fs = require('fs');
const assert = require('assert');
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
catch (e) {
  console.log('PULADO — jsdom não instalado (npm install jsdom pra rodar este teste)');
  process.exit(0);
}
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const BASE = 'https://m4t3u21.github.io/Lista-de-Compras/';
let n = 0;
const ok = (cond, msg) => { assert(cond, msg); n++; };

function abrir(url, opcoes = {}) {
  const erros = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => {
    // Trocar de lista navega de verdade; no jsdom isso é "not implemented".
    if (!/Not implemented: navigation/.test(e.message)) erros.push(e.message);
  });
  vc.on('error', m => erros.push(String(m)));
  const dom = new JSDOM(html, {
    url, runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(window) {
      window.FIREBASE_CONFIG = {
        apiKey: 'teste', databaseURL: 'https://exemplo.firebaseio.com',
        sala: 'familia-correa-7k2p9'
      };
      window.scrollTo = () => {};
      if (opcoes.semStorage) {
        Object.defineProperty(window, 'localStorage', {
          get() { throw new Error('storage bloqueado'); }
        });
      }
      if (opcoes.preparar) opcoes.preparar(window);
    }
  });
  const w = dom.window;
  const clicar = el => el.dispatchEvent(
    new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  return { w, doc: w.document, erros, clicar };
}

/* Pai: link da família entra direto, itens e botões respondem ao toque */
{
  const { doc, erros, clicar } = abrir(BASE + '?familia=1');
  ok(erros.length === 0, 'família: página abre sem erro: ' + erros.join(' | '));
  ok(!doc.body.classList.contains('escolha'), 'família: sem tela de escolha');
  ok(doc.getElementById('nomeLista').textContent === 'Lista da família', 'família: nome da lista');
  const itens = doc.querySelectorAll('li.item');
  ok(itens.length === 53, 'família: 53 itens na tela');
  clicar(itens[0].querySelector('.caixa'));
  ok(doc.querySelectorAll('li.item')[0].classList.contains('pego'), 'toque marca o item');
  ok(doc.getElementById('progresso').textContent.startsWith('1 de'), 'progresso anda ao marcar');
  clicar(doc.querySelectorAll('li.item')[0].querySelector('.caixa'));
  ok(!doc.querySelectorAll('li.item')[0].classList.contains('pego'), 'toque de novo desmarca');
  const btnCasa = doc.querySelectorAll('li.item')[1]
    .querySelector('button[data-acao="casa"]');
  clicar(btnCasa);
  ok(doc.querySelectorAll('li.item')[1].classList.contains('temcasa'), '"Já tem em casa" responde');
  clicar(doc.getElementById('btnAdicionar'));
  ok(doc.getElementById('fundoModal').classList.contains('aberto'), '"Adicionar item" abre');
  clicar(doc.getElementById('aCancelar'));
  clicar(doc.getElementById('btnCompartilhar'));
  ok(doc.getElementById('cLink').value === BASE + '?familia=1',
     'compartilhar família gera link direto');
  clicar(doc.getElementById('cVoltar'));
  clicar(doc.getElementById('btnTerminar'));
  ok(/Resumo da compra/.test(doc.getElementById('modal').textContent),
     '"Terminar a compra" abre o resumo');
  ok(erros.length === 0, 'família: nenhum erro durante os toques');
}

/* Pai de antes / quem já usa: link simples cai direto na família */
{
  const { doc, erros } = abrir(BASE, {
    preparar: w => w.localStorage.setItem('compraDoMes.v1', '{}')
  });
  ok(!doc.body.classList.contains('escolha'), 'legado: link simples direto na família');
  ok(doc.querySelectorAll('li.item').length === 53, 'legado: lista renderiza');
  ok(erros.length === 0, 'legado: sem erro');
}

/* Pessoa nova: tela de escolha, criar pelo nome, entrar explicado */
{
  const { w, doc, erros, clicar } = abrir(BASE);
  ok(doc.body.classList.contains('escolha'), 'novo: tela de escolha aparece');
  ok(doc.getElementById('formMinhaLista').hidden, 'novo: formulário começa fechado');
  clicar(doc.getElementById('btnMinhaLista'));
  ok(!doc.getElementById('formMinhaLista').hidden, '"Minha lista" abre o nome');
  doc.getElementById('nomePessoa').value = 'Maria';
  clicar(doc.getElementById('btnCriarLista'));
  const reg = JSON.parse(w.localStorage.getItem('compraDoMes.listas.v1'));
  ok(reg && /^maria-[a-z0-9]{10}$/.test(reg.atual), 'criar pelo nome gera a lista dela');
  const salvoMaria = JSON.parse(w.localStorage.getItem('compraDoMes.v1.' + reg.atual));
  ok(salvoMaria && salvoMaria.base.length === 0 && salvoMaria.atual.itens.length === 0,
     'lista dela nasce em branco, sem os 53 itens da família');
  clicar(doc.getElementById('btnEntrarLista'));
  ok(!doc.getElementById('explicaEntrar').hidden, '"Entrar numa lista" explica o link');
  ok(erros.length === 0, 'novo: sem erro');
}

/* Reabrir cai na própria; link compartilhado entra na lista certa */
{
  const sala = 'maria-x7k2p9q4ab';
  const preparar = w => w.localStorage.setItem('compraDoMes.listas.v1', JSON.stringify({
    atual: sala,
    listas: [{ sala, nome: 'Lista de Maria', tipo: 'propria', ultimaVez: 1 }]
  }));
  const a = abrir(BASE, { preparar });
  ok(a.doc.getElementById('nomeLista').textContent === 'Lista de Maria',
     'reabrir pelo link simples cai na lista própria');
  ok(a.doc.querySelectorAll('li.item').length === 0, 'lista própria abre em branco');
  ok(/em branco/.test(a.doc.getElementById('lista').textContent),
     'lista em branco explica como adicionar');
  a.clicar(a.doc.getElementById('btnCompartilhar'));
  ok(a.doc.getElementById('cLink').value === BASE + '?sala=' + sala,
     'compartilhar própria gera link com código');
  const b = abrir(BASE + '?sala=' + sala);
  ok(b.doc.querySelectorAll('li.item').length === 0,
     'link compartilhado de lista nova abre em branco, não com a base da família');
  ok(b.erros.length === 0 && a.erros.length === 0, 'própria/compartilhada: sem erro');
}

/* Trocar de lista: as duas aparecem, atual marcada, outra clicável */
{
  const preparar = w => w.localStorage.setItem('compraDoMes.listas.v1', JSON.stringify({
    atual: 'familia-correa-7k2p9',
    listas: [
      { sala: 'familia-correa-7k2p9', nome: 'Lista da família', tipo: 'familia', ultimaVez: 2 },
      { sala: 'maria-x7k2p9q4ab', nome: 'Lista de Maria', tipo: 'compartilhada', ultimaVez: 1 }
    ]
  }));
  const { doc, erros } = abrir(BASE + '?familia=1', { preparar });
  const botoes = doc.querySelectorAll('[data-trocar]');
  ok(botoes.length === 2, 'trocar: duas listas no aparelho');
  ok([...botoes].some(b => b.disabled && /aberta agora/.test(b.textContent)),
     'trocar: atual marcada como aberta');
  ok([...botoes].some(b => !b.disabled && /Lista de Maria/.test(b.textContent)),
     'trocar: outra lista clicável');
  ok(!!doc.getElementById('btnCriarOutra'), 'trocar: criar outra lista disponível');
  ok(erros.length === 0, 'trocar: sem erro');
}

/* Armazenamento bloqueado não pode matar a página nem os toques */
{
  const { doc, erros, clicar } = abrir(BASE + '?familia=1', { semStorage: true });
  ok(doc.querySelectorAll('li.item').length === 53,
     'sem storage: lista ainda renderiza');
  clicar(doc.querySelectorAll('li.item')[0].querySelector('.caixa'));
  ok(doc.querySelectorAll('li.item')[0].classList.contains('pego'),
     'sem storage: toque ainda marca');
  ok(erros.length === 0, 'sem storage: sem erro na página');
}

/* Estado salvo incompleto: lista renderiza e toque responde */
{
  const preparar = w => w.localStorage.setItem('compraDoMes.v1', JSON.stringify({
    atual: { mes: '2026-12', itens: [{ nome: 'Arroz', baseId: 'b0', secao: 'Estocáveis', qtd: '10kg' }] },
    base: [{ id: 'b0', nome: 'Arroz', qtd: '10kg', secao: 'Estocáveis' }]
  }));
  const { doc, erros, clicar } = abrir(BASE + '?familia=1', { preparar });
  ok(doc.querySelectorAll('li.item').length === 1, 'estado incompleto: item renderiza');
  clicar(doc.querySelector('li.item .caixa'));
  ok(doc.querySelector('li.item').classList.contains('pego'),
     'estado incompleto: toque marca');
  ok(erros.length === 0, 'estado incompleto: sem erro');
}


/* Adicionar categoriza sozinho; correção com um toque é aprendida */
{
  const sala = 'maria-x7k2p9q4ab';
  const preparar = w => w.localStorage.setItem('compraDoMes.listas.v1', JSON.stringify({
    atual: sala,
    listas: [{ sala, nome: 'Lista de Maria', tipo: 'propria', ultimaVez: 1 }]
  }));
  const { w, doc, erros, clicar } = abrir(BASE, { preparar });
  const adicionar = nome => {
    clicar(doc.getElementById('btnAdicionar'));
    const campo = doc.getElementById('aNome');
    campo.value = nome;
    campo.dispatchEvent(new w.Event('input', { bubbles: true }));
    const dica = doc.getElementById('aDicaCategoria').textContent;
    clicar(doc.getElementById('aSalvar'));
    return dica;
  };
  ok(/Hortifruti/.test(adicionar('Banana')), 'adicionar: banana mostra Hortifruti sozinho');
  ok(/Limpeza/.test(adicionar('Detergente')), 'adicionar: detergente mostra Limpeza sozinho');
  ok(/Geladeira/.test(adicionar('Leite')), 'adicionar: leite mostra Geladeira sozinho');
  ok(/Outros/.test(adicionar('Produto misterioso')), 'adicionar: desconhecido mostra Outros');
  const secoes = [...doc.querySelectorAll('h2.secao')].map(h => h.textContent);
  ok(secoes.includes('Hortifruti') && secoes.includes('Limpeza') &&
     secoes.includes('Geladeira') && secoes.includes('Outros'),
     'itens caem nas seções certas na tela: ' + secoes.join(','));
  // Corrigir com um toque no editar e o site aprende
  const li = [...doc.querySelectorAll('li.item')]
    .find(el => /Produto misterioso/.test(el.textContent));
  clicar(li.querySelector('button[data-acao="editar"]'));
  clicar(doc.querySelector('#fCategorias [data-categoria="Limpeza"]'));
  clicar(doc.getElementById('fCancelar'));
  ok(/Limpeza/.test(adicionar('Produto misterioso')),
     'correção aprendida: próximo igual já nasce em Limpeza');
  ok(erros.length === 0, 'categorização: sem erro');
}

/* Isolamento na tela: cada link mostra só a própria lista */
{
  const estadoCom = nome => JSON.stringify({
    versao: 1, atualizadoEm: 1, base: [], historico: [], extrasStats: {},
    sugestoesIgnoradas: {}, categoriasAprendidas: {},
    atual: { mes: '2026-12', itens: [{ id: 'i1', baseId: null, nome, secao: 'Outros',
      qtd: '1', marca: '', pego: false, temCasa: false, preco: null, extra: true }] }
  });
  const preparar = w => {
    w.localStorage.setItem('compraDoMes.v1.maria-abc', estadoCom('Item da Maria'));
    w.localStorage.setItem('compraDoMes.v1.joao-xyz', estadoCom('Item do Joao'));
  };
  const a = abrir(BASE + '?sala=maria-abc', { preparar });
  ok(/Item da Maria/.test(a.doc.getElementById('lista').textContent) &&
     !/Item do Joao/.test(a.doc.body.textContent),
     'link da Maria não mostra item do João');
  const b = abrir(BASE + '?sala=joao-xyz', { preparar });
  ok(/Item do Joao/.test(b.doc.getElementById('lista').textContent) &&
     !/Item da Maria/.test(b.doc.body.textContent),
     'link do João não mostra item da Maria');
  const inicio = abrir(BASE);
  ok(!/Maria|Joao|família-correa/.test(inicio.doc.getElementById('inicio').textContent),
     'tela inicial não lista listas de outras pessoas');
  ok(a.erros.length === 0 && b.erros.length === 0 && inicio.erros.length === 0,
     'isolamento: sem erro');
}

console.log('OK — ' + n + ' verificações de página passaram');
