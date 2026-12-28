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
      // Banco falso compartilhado entre "celulares" (Map sala -> registro)
      const banco = opcoes.banco || new Map();
      window.fetch = async (url, opts = {}) => {
        // Busca de foto online: teste pode responder como a fonte real.
        if (!/\/salas\//.test(String(url))) {
          if (opcoes.fetchFoto) return opcoes.fetchFoto(String(url));
          return { ok: false, status: 404, json: async () => null };
        }
        const m = String(url).match(/\/salas\/([^/.]+)\.json/);
        const sala = m ? decodeURIComponent(m[1]) : null;
        if ((opts.method || 'GET') === 'PUT')
          banco.set(sala, JSON.parse(opts.body));
        return { ok: true, status: 200,
                 json: async () => banco.has(sala) ? banco.get(sala) : null };
      };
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

const tick = () => new Promise(r => setTimeout(r, 30));
(async () => {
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
  ok(!doc.getElementById('cLink') &&
     !/\?familia=1/.test(doc.getElementById('modal').textContent),
     'compartilhar família não mostra link direto sem senha');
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
  ok(!doc.getElementById('formMinhaLista').hidden, '"Minha lista" abre nome e senha');
  ok(/não tem como recuperar/.test(doc.getElementById('formMinhaLista').textContent) &&
     /senha do banco/.test(doc.getElementById('formMinhaLista').textContent),
     'criação avisa: sem recuperação e nada de senha de banco');
  doc.getElementById('nomePessoa').value = 'Maria';
  doc.getElementById('senhaPessoa').value = '1234';
  clicar(doc.getElementById('btnCriarLista'));
  await tick();
  const reg = JSON.parse(w.localStorage.getItem('compraDoMes.listas.v1'));
  ok(reg && /^l-[a-z0-9]+$/.test(reg.atual), 'criar com nome+senha gera a lista dela');
  ok(reg.listas[0].nomeAcesso === 'Maria' && reg.listas[0].senha === '1234',
     'acesso guardado neste aparelho pra reabrir e compartilhar');
  const salvoMaria = JSON.parse(w.localStorage.getItem('compraDoMes.v1.' + reg.atual));
  ok(salvoMaria && salvoMaria.base.length === 0 && salvoMaria.atual.itens.length === 0,
     'lista dela nasce em branco, sem os 53 itens da família');
  clicar(doc.getElementById('btnEntrarLista'));
  ok(!doc.getElementById('formEntrarLista').hidden, '"Entrar numa lista" abre nome e senha');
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
  ok(!inicio.doc.getElementById('btnListaFamilia') &&
     !/fam[ií]lia/i.test(inicio.doc.getElementById('inicio').textContent),
     'tela inicial de aparelho novo não mostra opção da família');
  ok(inicio.doc.body.classList.contains('escolha') &&
     inicio.doc.querySelectorAll('li.item').length === 0,
     'aparelho novo não entra na família sem nome+senha ou link direto');
  ok(a.erros.length === 0 && b.erros.length === 0 && inicio.erros.length === 0,
     'isolamento: sem erro');
}


/* Nome+senha: duplicado avisa, outro celular entra, senha errada não entra */
{
  const banco = new Map();
  const a = abrir(BASE, { banco });
  a.clicar(a.doc.getElementById('btnMinhaLista'));
  a.doc.getElementById('nomePessoa').value = 'Maria';
  a.doc.getElementById('senhaPessoa').value = '1234';
  a.clicar(a.doc.getElementById('btnCriarLista'));
  await tick();
  const regA = JSON.parse(a.w.localStorage.getItem('compraDoMes.listas.v1'));
  ok(banco.has(regA.atual), 'criar grava a lista no banco sincronizado');

  // Outra pessoa tentando criar com o mesmo nome+senha: avisa, não sobrescreve
  const b = abrir(BASE, { banco });
  b.clicar(b.doc.getElementById('btnMinhaLista'));
  b.doc.getElementById('nomePessoa').value = 'Maria';
  b.doc.getElementById('senhaPessoa').value = '1234';
  b.clicar(b.doc.getElementById('btnCriarLista'));
  await tick();
  ok(/Já existe uma lista/.test(b.doc.getElementById('msgCriar').textContent),
     'nome+senha repetidos avisam na criação');
  ok(!b.doc.getElementById('btnEntrarExistente').hidden,
     'duplicado oferece entrar na lista existente');
  b.clicar(b.doc.getElementById('btnEntrarExistente'));
  await tick();
  const regB = JSON.parse(b.w.localStorage.getItem('compraDoMes.listas.v1'));
  ok(regB && regB.atual === regA.atual, 'entrar na existente cai na mesma lista');

  // Outro celular, sem nada salvo: nome+senha certos entram na lista salva
  const c = abrir(BASE, { banco });
  c.clicar(c.doc.getElementById('btnEntrarLista'));
  c.doc.getElementById('nomeEntrada').value = 'maria';
  c.doc.getElementById('senhaEntrada').value = '1234';
  c.clicar(c.doc.getElementById('btnConfirmarEntrada'));
  await tick();
  const regC = JSON.parse(c.w.localStorage.getItem('compraDoMes.listas.v1'));
  ok(regC && regC.atual === regA.atual, 'outro celular entra com nome+senha certos');

  // Senha errada: mensagem genérica, não entra, não revela a lista
  const d = abrir(BASE, { banco });
  d.clicar(d.doc.getElementById('btnEntrarLista'));
  d.doc.getElementById('nomeEntrada').value = 'Maria';
  d.doc.getElementById('senhaEntrada').value = '9999';
  d.clicar(d.doc.getElementById('btnConfirmarEntrada'));
  await tick();
  ok(/Nome ou senha não conferem/.test(d.doc.getElementById('msgEntrar').textContent),
     'senha errada mostra mensagem genérica');
  const regD = JSON.parse(d.w.localStorage.getItem('compraDoMes.listas.v1') || 'null');
  ok(!regD || regD.atual !== regA.atual, 'senha errada não entra na lista dela');
  // Nome que não existe recebe a mesma mensagem (não vaza quem tem lista)
  const e2 = abrir(BASE, { banco });
  e2.clicar(e2.doc.getElementById('btnEntrarLista'));
  e2.doc.getElementById('nomeEntrada').value = 'Ninguem';
  e2.doc.getElementById('senhaEntrada').value = '1234';
  e2.clicar(e2.doc.getElementById('btnConfirmarEntrada'));
  await tick();
  ok(/Nome ou senha não conferem/.test(e2.doc.getElementById('msgEntrar').textContent),
     'nome inexistente recebe a mesma mensagem');
  // Muitas tentativas: espera antes de tentar de novo
  const f = abrir(BASE, {
    banco,
    preparar: w => w.localStorage.setItem('compraDoMes.tentativas.v1',
      JSON.stringify({ falhas: 4, ate: Date.now() + 30000 }))
  });
  f.clicar(f.doc.getElementById('btnEntrarLista'));
  f.doc.getElementById('nomeEntrada').value = 'Maria';
  f.doc.getElementById('senhaEntrada').value = '1234';
  f.clicar(f.doc.getElementById('btnConfirmarEntrada'));
  await tick();
  ok(/Espera \d+ segundos/.test(f.doc.getElementById('msgEntrar').textContent),
     'tentativas seguidas geram espera');
  ok(a.erros.length === 0 && b.erros.length === 0 && c.erros.length === 0 &&
     d.erros.length === 0 && e2.erros.length === 0 && f.erros.length === 0,
     'nome+senha: sem erro');
}

/* Criar com nome reservado: recusa genérica, sem revelar lista nenhuma */
{
  const { doc, erros, clicar } = abrir(BASE, { banco: new Map() });
  clicar(doc.getElementById('btnMinhaLista'));
  doc.getElementById('nomePessoa').value = 'Família';
  doc.getElementById('senhaPessoa').value = '1234';
  clicar(doc.getElementById('btnCriarLista'));
  await tick();
  ok(/não pode ser usado/.test(doc.getElementById('msgCriar').textContent) &&
     !/fam[ií]lia/i.test(doc.getElementById('msgCriar').textContent),
     'nome reservado recusado sem revelar a lista da família');
  ok(erros.length === 0, 'nome reservado: sem erro');
}

/* Família: pai direto sem senha; outro celular pede nome+senha */
{
  const { doc, erros, clicar } = abrir(BASE + '?familia=1');
  ok(doc.querySelectorAll('li.item').length === 53,
     'pai continua entrando direto pelo link da família, sem digitar nada');
  clicar(doc.getElementById('btnCompartilhar'));
  ok(!!doc.getElementById('cSenha'),
     'compartilhar família sem senha guardada pede a senha pra mensagem');
  ok(!doc.getElementById('cLink') &&
     !/\?familia=1/.test(doc.getElementById('modal').textContent),
     'compartilhar família não oferece acesso sem senha');
  doc.getElementById('cSenha').value = '0000';
  clicar(doc.getElementById('cGerar'));
  ok(/não conferem/.test(doc.getElementById('cMsg').textContent),
     'senha errada não gera mensagem da família');
  ok(erros.length === 0, 'família compartilhar: sem erro');
  // Entrar na família com senha errada: genérico, não entra
  const g = abrir(BASE, { banco: new Map() });
  g.clicar(g.doc.getElementById('btnEntrarLista'));
  g.doc.getElementById('nomeEntrada').value = 'Família';
  g.doc.getElementById('senhaEntrada').value = '0000';
  g.clicar(g.doc.getElementById('btnConfirmarEntrada'));
  await tick();
  ok(/Nome ou senha não conferem/.test(g.doc.getElementById('msgEntrar').textContent),
     'família com senha errada não entra');
  ok(g.erros.length === 0, 'família senha errada: sem erro');
}

/* Compartilhar com senha conhecida: mensagem com link, nome e senha */
{
  const sala = 'l-testecompartilhar';
  const preparar = w => w.localStorage.setItem('compraDoMes.listas.v1', JSON.stringify({
    atual: sala,
    listas: [{ sala, nome: 'Lista de Maria', nomeAcesso: 'Maria',
               senha: '1234', tipo: 'propria', ultimaVez: 1 }]
  }));
  const { doc, erros, clicar } = abrir(BASE + '?sala=' + sala, { preparar });
  clicar(doc.getElementById('btnCompartilhar'));
  const texto = doc.getElementById('cTexto').value;
  ok(texto.includes(BASE) && texto.includes('Nome: Maria') &&
     texto.includes('Senha: 1234') && /mesma lista/.test(texto),
     'compartilhar gera mensagem com link, nome e senha');
  ok(!!doc.getElementById('cWhats'), 'compartilhar tem botão de WhatsApp');
  ok(!doc.getElementById('cLink'),
     'lista com senha não mostra link antigo sem senha no compartilhar');
  ok(!!doc.getElementById('btnEntrarOutra'),
     'trocar de lista oferece entrar em outra por nome+senha');
  clicar(doc.getElementById('btnEntrarOutra'));
  ok(!!doc.getElementById('eNome') && !!doc.getElementById('eSenha'),
     '"Entrar em outra lista" pede nome e senha');
  ok(erros.length === 0, 'compartilhar com senha: sem erro');
}


/* Modo mercado: só o que falta, desfazer, sair sem perder nada */
{
  const { doc, erros, clicar } = abrir(BASE + '?familia=1');
  ok(!!doc.getElementById('btnMercado'), 'mercado: botão Começar a compra existe');
  clicar(doc.getElementById('btnMercado'));
  ok(doc.body.classList.contains('mercado'), 'mercado: modo ligado');
  ok(/Faltam 53 itens/.test(doc.getElementById('mercadoStatus').textContent),
     'mercado: progresso claro, faltam 53');
  ok(doc.getElementById('btnAdicionar').hidden &&
     !doc.getElementById('btnSairMercado').hidden &&
     doc.getElementById('btnMercado').hidden,
     'mercado: tela limpa, sair visível');
  ok(doc.querySelectorAll('li.item').length === 53, 'mercado: todos faltando aparecem');
  clicar(doc.querySelectorAll('li.item')[0]);
  ok(doc.querySelectorAll('li.item').length === 52,
     'mercado: item pego sai da frente');
  ok(/Faltam 52 itens/.test(doc.getElementById('mercadoStatus').textContent),
     'mercado: faltam 52 depois de pegar');
  ok(!doc.getElementById('btnDesfazer').hidden &&
     /Arroz/.test(doc.getElementById('btnDesfazer').textContent),
     'mercado: desfazer aparece com o nome do item');
  clicar(doc.getElementById('btnDesfazer'));
  ok(doc.querySelectorAll('li.item').length === 53 &&
     /Faltam 53 itens/.test(doc.getElementById('mercadoStatus').textContent),
     'mercado: desfazer volta o item pra frente');
  clicar(doc.querySelectorAll('li.item')[0]);
  clicar(doc.getElementById('btnSairMercado'));
  ok(!doc.body.classList.contains('mercado') &&
     doc.querySelectorAll('li.item').length === 53 &&
     doc.querySelectorAll('li.item')[0].classList.contains('pego'),
     'mercado: sair volta pra lista normal sem perder a marcação');
  ok(/Adicionar à tela inicial/.test(doc.getElementById('sync').textContent),
     'atalho: instrução na tela pra adicionar à tela inicial');
  ok(erros.length === 0, 'mercado: sem erro');
}

/* Sem opção Foto na lista (pedido do Mateus com print do celular):
   botão some, botões ficam numa fileira própria e foto já anexada
   continua guardada nos dados, só sem acesso pela lista. */
{
  const { doc, erros, clicar } = abrir(BASE + '?familia=1');
  ok(doc.querySelectorAll('button[data-acao="foto"]').length === 0 &&
     ![...doc.querySelectorAll('li.item button')]
       .some(b => b.textContent.trim() === 'Foto'),
     'sem foto: nenhum botão Foto nos itens da lista');
  const li = doc.querySelector('li.item');
  ok(li.querySelector(':scope > .meio') && li.querySelector(':scope > .direita') &&
     li.querySelector(':scope > .mini'),
     'layout: nome, quantidade/preço e botões em áreas separadas do item');
  ok(!li.querySelector('.meio .mini') && !li.querySelector('.direita button'),
     'layout: botões fora da coluna do nome e da quantidade/preço');
  const rotulos = [...li.querySelectorAll('.mini button')]
    .map(b => b.textContent.trim());
  ok(rotulos.includes('Já tem em casa') &&
     rotulos.includes('Preço e quantidade'),
     'layout: botões que ficam continuam na lista');
  clicar(doc.getElementById('btnMercado'));
  ok(doc.querySelectorAll('button[data-acao="foto"]').length === 0,
     'sem foto: modo mercado também não mostra botão Foto');
  clicar(doc.getElementById('btnSairMercado'));

  const estadoFoto = JSON.stringify({
    versao: 1, atualizadoEm: 1, historico: [], extrasStats: {},
    sugestoesIgnoradas: {}, categoriasAprendidas: {},
    base: [{ id: 'b5', nome: 'Café', qtd: '1', secao: 'Estocáveis', marca: 'Pilão',
             foto: 'data:image/jpeg;base64,fotoDoCafe', ultimosPrecos: [] }],
    atual: { mes: '2026-12', itens: [{ id: 'i1', baseId: 'b5', nome: 'Café',
      secao: 'Estocáveis', qtd: '1', marca: 'Pilão',
      foto: 'data:image/jpeg;base64,fotoDoCafe',
      pego: false, temCasa: false, preco: null, extra: false }] }
  });
  const b = abrir(BASE + '?familia=1', {
    preparar: w => w.localStorage.setItem('compraDoMes.v1', estadoFoto)
  });
  ok(b.doc.querySelectorAll('li.item').length === 1 &&
     b.doc.querySelectorAll('button[data-acao="foto"]').length === 0,
     'sem foto: item com foto anexada renderiza sem botão Foto');
  ok(/fotoDoCafe/.test(b.w.localStorage.getItem('compraDoMes.v1') || ''),
     'sem foto: foto já anexada continua guardada nos dados');
  ok(erros.length === 0 && b.erros.length === 0, 'sem foto: sem erro');
}

/* Aviso de preço subindo ao anotar */
{
  const estadoPreco = JSON.stringify({
    versao: 1, atualizadoEm: 1, historico: [], extrasStats: {},
    sugestoesIgnoradas: {}, categoriasAprendidas: {},
    base: [{ id: 'b5', nome: 'Café', qtd: '1', secao: 'Estocáveis', marca: '',
             ultimosPrecos: [{ mes: '2026-11', preco: 10 }] }],
    atual: { mes: '2026-12', itens: [{ id: 'i1', baseId: 'b5', nome: 'Café',
      secao: 'Estocáveis', qtd: '1', marca: '', foto: '',
      pego: false, temCasa: false, preco: null, extra: false }] }
  });
  const { w, doc, erros, clicar } = abrir(BASE + '?familia=1', {
    preparar: win => win.localStorage.setItem('compraDoMes.v1', estadoPreco)
  });
  clicar(doc.querySelector('button[data-acao="editar"]'));
  const campo = doc.getElementById('fPreco');
  campo.value = '12,20';
  campo.dispatchEvent(new w.Event('input', { bubbles: true }));
  ok(doc.getElementById('fAvisoPreco').classList.contains('visivel') &&
     /Café subiu 22% desde o mês passado/.test(doc.getElementById('fAvisoPreco').textContent),
     'preço: aviso aparece ao digitar preço maior');
  clicar(doc.getElementById('fSalvar'));
  ok(/subiu 22%/.test(doc.getElementById('aviso').textContent),
     'preço: aviso continua depois de salvar, sem bloquear');
  ok(doc.querySelector('li.item').classList.contains('pego'),
     'preço: salvar marca como pego normalmente');
  ok(erros.length === 0, 'preço: sem erro');
}

/* Máscara de preço: 1099 vira R$ 10,99 enquanto digita */
{
  const estadoMascara = JSON.stringify({
    versao: 1, atualizadoEm: 1, historico: [], extrasStats: {},
    sugestoesIgnoradas: {}, categoriasAprendidas: {},
    base: [{ id: 'b5', nome: 'Café', qtd: '1', secao: 'Estocáveis', marca: '',
             ultimosPrecos: [] }],
    atual: { mes: '2026-12', itens: [{ id: 'i1', baseId: 'b5', nome: 'Café',
      secao: 'Estocáveis', qtd: '1', marca: '', foto: '',
      pego: false, temCasa: false, preco: null, extra: false }] }
  });
  const { w, doc, erros, clicar } = abrir(BASE + '?familia=1', {
    preparar: win => win.localStorage.setItem('compraDoMes.v1', estadoMascara)
  });
  const digitar = (campo, texto) => {
    for (const ch of texto) {
      campo.value += ch;
      campo.dispatchEvent(new w.Event('input', { bubbles: true }));
    }
  };
  clicar(doc.querySelector('button[data-acao="editar"]'));
  let campo = doc.getElementById('fPreco');
  ok(campo.getAttribute('inputmode') === 'numeric', 'máscara: teclado numérico no preço');
  digitar(campo, '1099');
  ok(campo.value === 'R$ 10,99', 'máscara: digitar 1099 mostra R$ 10,99');
  campo.value = campo.value.slice(0, -1); // apagar um dígito
  campo.dispatchEvent(new w.Event('input', { bubbles: true }));
  ok(campo.value === 'R$ 1,09', 'máscara: apagar volta dígito a dígito');
  campo.value = '';
  campo.dispatchEvent(new w.Event('input', { bubbles: true }));
  ok(campo.value === '', 'máscara: apagar tudo deixa vazio');
  digitar(campo, '1050');
  ok(campo.value === 'R$ 10,50', 'máscara: digitar 1050 mostra R$ 10,50');
  campo.value = '10,99';
  campo.dispatchEvent(new w.Event('input', { bubbles: true }));
  ok(campo.value === 'R$ 10,99', 'máscara: colar 10,99 com vírgula funciona');
  clicar(doc.getElementById('fSalvar'));
  ok(/R\$ 10,99/.test(doc.querySelector('li.item .preco').textContent) &&
     doc.getElementById('total').textContent === 'R$ 10,99',
     'máscara: salva R$ 10,99 e o total do topo soma certo');
  // reabrir mostra formatado; zero e vazio não quebram
  clicar(doc.querySelector('button[data-acao="editar"]'));
  campo = doc.getElementById('fPreco');
  ok(campo.value === 'R$ 10,99', 'máscara: reabrir mostra o preço formatado');
  campo.value = '0';
  campo.dispatchEvent(new w.Event('input', { bubbles: true }));
  ok(campo.value === 'R$ 0,00', 'máscara: zero vira R$ 0,00');
  clicar(doc.getElementById('fSalvar'));
  ok(doc.getElementById('total').textContent === 'R$ 0,00', 'máscara: preço zero não quebra o total');
  // orçamento usa a mesma máscara
  clicar(doc.getElementById('btnOrcamentoOpcional'));
  const teto = doc.getElementById('oTeto');
  digitar(teto, '120000');
  ok(teto.value === 'R$ 1.200,00', 'máscara: orçamento 120000 vira R$ 1.200,00');
  clicar(doc.getElementById('oSalvar'));
  ok(/de R\$ 1\.200,00/.test(doc.getElementById('orcamento').textContent),
     'máscara: teto salvo certo');
  ok(erros.length === 0, 'máscara: sem erro');
}

/* Resumo no WhatsApp: total e faltou, nunca a senha */
{
  const estadoResumo = JSON.stringify({
    versao: 1, atualizadoEm: 1, historico: [], extrasStats: {},
    sugestoesIgnoradas: {}, categoriasAprendidas: {},
    base: [{ id: 'b0', nome: 'Arroz', qtd: '10kg', secao: 'Estocáveis', ultimosPrecos: [] },
           { id: 'b1', nome: 'Feijão', qtd: '1kg', secao: 'Estocáveis', ultimosPrecos: [] }],
    atual: { mes: '2026-12', itens: [
      { id: 'i1', baseId: 'b0', nome: 'Arroz', secao: 'Estocáveis', qtd: '10kg',
        marca: '', foto: '', pego: true, temCasa: false, preco: 32.5, extra: false },
      { id: 'i2', baseId: 'b1', nome: 'Feijão', secao: 'Estocáveis', qtd: '1kg',
        marca: '', foto: '', pego: false, temCasa: false, preco: null, extra: false }] }
  });
  const { w, doc, erros, clicar } = abrir(BASE + '?familia=1', {
    preparar: win => {
      win.localStorage.setItem('compraDoMes.v1', estadoResumo);
      win.localStorage.setItem('compraDoMes.listas.v1', JSON.stringify({
        atual: 'familia-correa-7k2p9',
        listas: [{ sala: 'familia-correa-7k2p9', nome: 'Lista da família',
                   nomeAcesso: 'Família', senha: '4321', tipo: 'familia', ultimaVez: 1 }]
      }));
      win.__abertos = [];
      win.open = url => { win.__abertos.push(url); };
    }
  });
  clicar(doc.getElementById('btnTerminar'));
  ok(!!doc.getElementById('tWhats'), 'resumo: botão de WhatsApp no resumo final');
  clicar(doc.getElementById('tWhats'));
  const texto = decodeURIComponent(w.__abertos[0] || '');
  ok((w.__abertos[0] || '').startsWith('https://wa.me/?text=') &&
     /Total gasto: R\$ 32,50/.test(texto) &&
     /Itens pegos: 1 de 2/.test(texto) &&
     /Faltou comprar: Feijão/.test(texto),
     'resumo: mensagem leva total, pegos e o que faltou');
  ok(!/4321|senha/i.test(texto), 'resumo: mensagem nunca leva a senha');
  ok(erros.length === 0, 'resumo: sem erro');
}


/* Orçamento opcional, faltou destacado e gráfico de gasto */
{
  const { doc, erros, clicar } = abrir(BASE + '?familia=1');
  ok(doc.getElementById('orcamento').hidden &&
     !doc.getElementById('btnOrcamentoOpcional').hidden,
     'orçamento: sem teto, só botão opcional discreto');
  clicar(doc.getElementById('btnOrcamentoOpcional'));
  doc.getElementById('oTeto').value = '1.200,00';
  clicar(doc.getElementById('oSalvar'));
  ok(!doc.getElementById('orcamento').hidden &&
     doc.getElementById('btnOrcamentoOpcional').hidden &&
     /Já foi R\$ 0,00 de R\$ 1\.200,00/.test(doc.getElementById('orcamento').textContent) &&
     /Faltam R\$ 1\.200,00 pro teto/.test(doc.getElementById('orcamento').textContent),
     'orçamento: teto definido aparece na barra do topo');
  clicar(doc.getElementById('btnEditarOrcamento'));
  clicar(doc.getElementById('oRemover'));
  ok(doc.getElementById('orcamento').hidden &&
     !doc.getElementById('btnOrcamentoOpcional').hidden,
     'orçamento: remover volta a tela ao normal');
  ok(erros.length === 0, 'orçamento: sem erro');
}
{
  const estadoNovo = JSON.stringify({
    versao: 1, atualizadoEm: 1, orcamentoMensal: 100,
    historico: [
      { mes: '2026-10', total: 800, faltou: [] },
      { mes: '2026-11', total: 1000, faltou: [] },
      { mes: '2026-12', total: 900, faltou: [] }
    ],
    extrasStats: {}, sugestoesIgnoradas: {}, categoriasAprendidas: {},
    base: [
      { id: 'b0', nome: 'Arroz', qtd: '10kg', secao: 'Estocáveis', ultimosPrecos: [] },
      { id: 'b1', nome: 'Feijão', qtd: '1kg', secao: 'Estocáveis', ultimosPrecos: [] }
    ],
    atual: { mes: '2027-01', itens: [
      { id: 'i1', baseId: 'b0', nome: 'Arroz', secao: 'Estocáveis', qtd: '10kg',
        marca: '', foto: '', pego: true, temCasa: false, preco: 90, extra: false,
        faltouMesPassado: false },
      { id: 'i2', baseId: 'b1', nome: 'Feijão', secao: 'Estocáveis', qtd: '1kg',
        marca: '', foto: '', pego: false, temCasa: false, preco: null, extra: false,
        faltouMesPassado: true }
    ] }
  });
  const { doc, erros, clicar } = abrir(BASE + '?familia=1', {
    preparar: w => w.localStorage.setItem('compraDoMes.v1', estadoNovo)
  });
  ok(doc.getElementById('orcamento').classList.contains('perto') &&
     /Tá apertando: faltam R\$ 10,00 pro teto/.test(doc.getElementById('orcamento').textContent),
     'orçamento: perto do teto muda a cor e avisa');
  const liFeijao = [...doc.querySelectorAll('li.item')]
    .find(el => /Feijão/.test(el.querySelector('.nome').textContent));
  ok(liFeijao.classList.contains('faltou-passado') &&
     /Faltou mês passado/.test(liFeijao.textContent),
     'faltou: selo aparece no item do mês seguinte');
  clicar(liFeijao.querySelector('button[data-acao="dispensar-faltou"]'));
  const liDepois = [...doc.querySelectorAll('li.item')]
    .find(el => /Feijão/.test(el.querySelector('.nome').textContent));
  ok(!liDepois.classList.contains('faltou-passado') &&
     !/Faltou mês passado/.test(liDepois.textContent),
     'faltou: Entendi dispensa o destaque');
  ok(doc.querySelectorAll('.grafico-coluna').length === 3 &&
     /Histórico de gasto/.test(doc.getElementById('historico').textContent) &&
     /R\$ 100,00 menor/.test(doc.getElementById('historico').textContent),
     'gráfico: três compras guardadas com tendência');
  clicar(doc.getElementById('btnTerminar'));
  ok(/Orçamento do mês/.test(doc.getElementById('modal').textContent) &&
     /Faltou mês passado/.test(doc.getElementById('modal').textContent),
     'resumo: mostra orçamento e explica o destaque do mês seguinte');
  ok(erros.length === 0, 'orçamento/faltou/gráfico: sem erro');
}

console.log('OK — ' + n + ' verificações de página passaram');
})().catch(e => { console.error(e); process.exit(1); });
