// Testes da lógica do Compra do Mês — node testes/teste.js
const fs = require('fs');
const assert = require('assert');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const script = html.match(/<script>\n'use strict';\n\/\* =+ Lógica pura[\s\S]*?<\/script>/)[0]
  .replace(/^<script>|<\/script>$/g, '');
const modulo = { exports: {} };
new Function('module', 'exports', script)(modulo, modulo.exports);
const C = modulo.exports;
let n = 0; const ok = (cond, msg) => { assert(cond, msg); n++; };

// Base: 53 itens, 25/16/12, sem Lohana
ok(C.BASE_INICIAL.length === 53, 'base tem 53 itens');
for (const [secao, qtd] of [['Estocáveis',25],['Geladeira',16],['Hortifruti',12]])
  ok(C.BASE_INICIAL.filter(i => i.secao === secao).length === qtd, secao + ' = ' + qtd);
ok(!C.BASE_INICIAL.some(i => /micelar|oxigenada|paix/i.test(i.nome)), 'parte Lohana fora');
ok(new Set(C.BASE_INICIAL.map(i => i.nome)).size === 53, 'sem nome duplicado');

// Dinheiro e preço
ok(C.dinheiro(0) === 'R$ 0,00' && C.dinheiro(1234.5) === 'R$ 1.234,50', 'formata dinheiro');
ok(C.lerPreco('18,90') === 18.9 && C.lerPreco('R$ 1.234,56') === 1234.56, 'lê preço BR');
ok(C.lerPreco('') === null && C.lerPreco('abc') === null && C.lerPreco('-5') === null, 'preço inválido vira null');
// Máscara de moeda: digita só números, dois últimos são centavos
ok(C.mascararPreco('1099') === 'R$ 10,99', 'máscara: 1099 vira R$ 10,99');
ok(C.mascararPreco('1050') === 'R$ 10,50', 'máscara: 1050 vira R$ 10,50');
ok(C.mascararPreco('10,99') === 'R$ 10,99' && C.mascararPreco('10.99') === 'R$ 10,99' &&
   C.mascararPreco('R$ 1.234,56') === 'R$ 1.234,56', 'máscara: vírgula, ponto e colado caem no formato');
ok(C.mascararPreco('1') === 'R$ 0,01' && C.mascararPreco('12') === 'R$ 0,12' &&
   C.mascararPreco('123') === 'R$ 1,23', 'máscara: digitando dígito a dígito');
ok(C.mascararPreco('') === '' && C.mascararPreco(null) === '' && C.mascararPreco('abc') === '',
   'máscara: vazio continua vazio');
ok(C.mascararPreco('0') === 'R$ 0,00' && C.lerPreco(C.mascararPreco('0')) === 0,
   'máscara: zero não quebra');
ok(C.lerPreco(C.mascararPreco('1099')) === 10.99 &&
   C.lerPreco(C.mascararPreco('120000')) === 1200, 'máscara: valor lido de volta certo');
ok(C.mascararPreco('1234567890123') === 'R$ 1.234.567,89', 'máscara: teto de dígitos');
{ // total soma centavos certos com preço vindo da máscara
  const e2 = C.estadoInicial(new Date(2026, 11, 28).getTime());
  const [a, b] = e2.atual.itens;
  a.pego = true; a.preco = C.lerPreco(C.mascararPreco('1099'));
  b.pego = true; b.preco = C.lerPreco(C.mascararPreco('1050'));
  ok(Math.abs(C.totalAtual(e2) - 21.49) < 0.001 && C.dinheiro(C.totalAtual(e2)) === 'R$ 21,49',
     'máscara: total soma R$ 10,99 + R$ 10,50 = R$ 21,49');
}
ok(C.numeroQtd('10kg') === 10 && C.numeroQtd('a gosto') === null && C.restoQtd('2 cartelas') === 'cartelas', 'quantidade');
ok(C.mesSeguinte('2026-12') === '2027-01' && C.nomeMes('2027-01') === 'janeiro de 2027', 'virada de ano');

// Fluxo de um mês
let e = C.estadoInicial(new Date(2026, 11, 28).getTime());
ok(e.atual.mes === '2026-12' && e.atual.itens.length === 53, 'lista nasce pronta');
ok(C.estadoIntocado(e), 'estado novo é intocado');
const cafe = e.atual.itens.find(i => i.nome === 'Café');
const arroz = e.atual.itens.find(i => i.nome === 'Arroz');
const oleo = e.atual.itens.find(i => i.nome === 'Óleo');
cafe.pego = true; cafe.preco = 18.9; cafe.marca = 'Pilão';
arroz.pego = true; arroz.preco = 32.5;
oleo.temCasa = true;
e.atual.itens.push({ id: C.novoId('i'), baseId: null, nome: 'Leite', secao: 'Geladeira',
  qtd: '2', marca: '', pego: true, temCasa: false, preco: 11, extra: true });
ok(Math.abs(C.totalAtual(e) - 62.4) < 0.001, 'total soma só pegos com preço');
let p = C.progresso(e);
ok(p.pegos === 3 && p.total === 53, 'progresso exclui já-tem-em-casa'); // 54 itens - 1 temCasa
ok(C.faltou(e).includes('Feijão') && !C.faltou(e).includes('Óleo'), 'faltou certo');
ok(!C.estadoIntocado(e), 'estado mexido não é intocado');

let reg = C.terminarCompra(e, Date.now());
ok(reg.mes === '2026-12' && Math.abs(reg.total - 62.4) < 0.001, 'registro do mês');
ok(e.atual.mes === '2027-01' && e.atual.itens.length === 53, 'mês novo nasce com a base');
ok(e.atual.itens.every(i => !i.pego && !i.temCasa && !i.preco), 'mês novo limpo');
ok(e.atual.itens.find(i => i.nome === 'Café').marca === 'Pilão', 'marca aprendida volta');
const baseCafe = e.base.find(b => b.nome === 'Café');
ok(baseCafe.ultimosPrecos.length === 1 && baseCafe.ultimosPrecos[0].preco === 18.9, 'histórico de preço');
ok(e.base.find(b => b.nome === 'Óleo').sobraSeguida === 1, 'sobra contada');
ok(e.extrasStats['leite'].vezes === 1, 'extra contado');
ok(C.sugestoes(e).length === 0, 'sem sugestão com 1 mês só');

// Segundo mês: óleo sobra de novo, leite extra de novo, iogurte aumentado
e.atual.itens.find(i => i.nome === 'Óleo').temCasa = true;
e.atual.itens.find(i => i.nome === 'Café').pego = true;
e.atual.itens.find(i => i.nome === 'Café').preco = 21.5;
const iog = e.atual.itens.find(i => i.nome === 'Iogurte');
iog.qtd = '14'; iog.pego = true;
e.atual.itens.push({ id: C.novoId('i'), baseId: null, nome: 'Leite', secao: 'Geladeira',
  qtd: '2', marca: 'Italac', pego: true, temCasa: false, preco: 12, extra: true });
C.terminarCompra(e, Date.now());
let sugs = C.sugestoes(e);
ok(sugs.some(s => s.tipo === 'diminuir' && /Óleo/.test(s.texto) && s.novaQtd === '3'), 'sugere diminuir óleo 4→3');
ok(sugs.some(s => s.tipo === 'extra' && /Leite/.test(s.texto)), 'sugere leite na base');
ok(!sugs.some(s => s.tipo === 'aumentar'), 'aumentar só com 2 meses seguidos');
ok(baseCafe.ultimosPrecos.length === 2, 'histórico acumula');

// Aceitar sugestões
C.aceitarSugestao(e, sugs.find(s => s.tipo === 'diminuir'));
ok(e.base.find(b => b.nome === 'Óleo').qtd === '3', 'óleo virou 3 na base');
ok(e.atual.itens.find(i => i.nome === 'Óleo').qtd === '3', 'óleo virou 3 na lista atual');
C.aceitarSugestao(e, sugs.find(s => s.tipo === 'extra'));
ok(e.base.length === 54 && e.base.some(b => b.nome === 'Leite' && b.marca === 'Italac'), 'leite entrou na base com marca');
ok(e.atual.itens.some(i => i.nome === 'Leite' && !i.extra), 'leite entrou na lista atual');
ok(C.sugestoes(e).length === 0, 'sugestões resolvidas somem');

// Ignorar sugestão
e.base.find(b => b.nome === 'Arroz').sobraSeguida = 2;
sugs = C.sugestoes(e);
ok(sugs.length === 1 && sugs[0].novaQtd === '8 kg', 'arroz 10kg sugere 8 kg');
C.ignorarSugestao(e, sugs[0]);
ok(C.sugestoes(e).length === 0 && e.base.find(b => b.nome === 'Arroz').qtd === '10kg', 'ignorar não muda nada');

// Aumentar 2 meses seguidos
for (let vez = 0; vez < 2; vez++) {
  const it = e.atual.itens.find(i => i.nome === 'Iogurte');
  it.qtd = '14'; it.pego = true;
  C.terminarCompra(e, Date.now());
}
sugs = C.sugestoes(e);
ok(sugs.some(s => s.tipo === 'aumentar' && s.novaQtd === '14'), 'sugere iogurte 10→14');
C.aceitarSugestao(e, sugs.find(s => s.tipo === 'aumentar'));
ok(e.base.find(b => b.nome === 'Iogurte').qtd === '14', 'iogurte virou 14 na base');
ok(e.historico.length === 4, 'histórico com 4 meses');

// Listas separadas por link (?sala=xxxx), família é o padrão
ok(C.resolverSala('', 'familia-correa-7k2p9') === 'familia-correa-7k2p9', 'sem código abre a da família');
ok(C.resolverSala('?sala=outra-lista-9x', 'familia-correa-7k2p9') === 'outra-lista-9x', 'com código abre a outra lista');
ok(C.resolverSala('?sala=', 'padrao') === 'padrao', 'código vazio cai no padrão');
ok(C.resolverSala('?sala=../familia', 'padrao') === 'padrao', 'código com caminho é recusado');
ok(C.resolverSala('?sala=a/b', 'padrao') === 'padrao', 'código com barra é recusado');
ok(C.resolverSala('?outro=1', 'padrao') === 'padrao', 'sem parâmetro sala cai no padrão');
ok(C.chaveLocal('familia-correa-7k2p9', 'familia-correa-7k2p9') === 'compraDoMes.v1', 'família mantém a chave local antiga');
ok(C.chaveLocal('outra-lista-9x', 'familia-correa-7k2p9') === 'compraDoMes.v1.outra-lista-9x', 'outra lista tem chave local própria');
// Marcar numa lista não aparece na outra (estados e chaves separados)
const listaFamilia = C.estadoInicial(Date.now());
const listaOutra = C.estadoInicial(Date.now());
listaFamilia.atual.itens[0].pego = true;
ok(listaOutra.atual.itens.every(i => !i.pego), 'marcação da família não vaza pra outra lista');
const aparelho = {};
aparelho[C.chaveLocal('familia-correa-7k2p9', 'familia-correa-7k2p9')] = JSON.stringify(listaFamilia);
aparelho[C.chaveLocal('outra-lista-9x', 'familia-correa-7k2p9')] = JSON.stringify(listaOutra);
ok(JSON.parse(aparelho['compraDoMes.v1']).atual.itens[0].pego === true &&
   JSON.parse(aparelho['compraDoMes.v1.outra-lista-9x']).atual.itens[0].pego === false,
   'mesmo celular guarda as duas listas sem misturar');

// ===== Entrada fácil: lista própria pelo nome, família direta =====
const FAMILIA = 'familia-correa-7k2p9';
// Criar lista pelo nome gera sala difícil de adivinhar
ok(C.gerarSala('Maria Clara', () => 'x7k2p9q4abzz') === 'maria-clara-x7k2p9q4ab', 'sala própria = nome + sufixo');
ok(C.gerarSala('João', () => 'abc123def456') === 'joao-abc123def4', 'sala própria sem acento');
ok(C.gerarSala('', () => 'abc123def456') === 'lista-abc123def4', 'nome vazio vira lista');
ok(C.gerarSala('Maria', () => 'ab') .length >= 16, 'sufixo completa até 10 caracteres');
// Aparelho novo, link simples, sem nada salvo: tela de escolha
ok(C.decidirEntrada({ busca: '', registro: null, salaPadrao: FAMILIA }).tipo === 'escolha',
   'aparelho novo sem código vê a tela de escolha');
ok(C.decidirEntrada({ busca: '?sala=../x', registro: null, salaPadrao: FAMILIA }).tipo === 'escolha',
   'código inválido em aparelho novo não cai na família');
// Pai: link da família entra direto; depois o link simples também
let entrada = C.decidirEntrada({ busca: '?familia=1', registro: null, salaPadrao: FAMILIA });
ok(entrada.tipo === 'lista' && entrada.sala === FAMILIA, 'link ?familia=1 entra direto na família');
let regPai = C.registrarLista(null, { sala: FAMILIA, nome: 'Lista da família', tipo: 'familia' }, 1000);
entrada = C.decidirEntrada({ busca: '', registro: regPai, salaPadrao: FAMILIA });
ok(entrada.tipo === 'lista' && entrada.sala === FAMILIA, 'pai reabrindo pelo link simples cai na família');
// Quem já usava antes (estado antigo da família) não vê tela de escolha
entrada = C.decidirEntrada({ busca: '', registro: null, temLegadoFamilia: true, salaPadrao: FAMILIA });
ok(entrada.tipo === 'lista' && entrada.sala === FAMILIA, 'aparelho antigo cai direto na família');
// Pessoa nova cria a própria e reabrir cai nela, sem código
const salaMaria = C.gerarSala('Maria', () => 'x7k2p9q4abzz');
let regMaria = C.registrarLista(null, { sala: salaMaria, nome: 'Lista de Maria', tipo: 'propria' }, 2000);
entrada = C.decidirEntrada({ busca: '', registro: regMaria, salaPadrao: FAMILIA });
ok(entrada.tipo === 'lista' && entrada.sala === salaMaria, 'reabrir o site cai na lista própria');
// Entrar pelo link compartilhado vence a lista salva e fica registrado
entrada = C.decidirEntrada({ busca: '?sala=' + salaMaria, registro: regPai, salaPadrao: FAMILIA });
ok(entrada.sala === salaMaria && entrada.origem === 'codigo', 'link compartilhado entra na lista certa');
let regMateus = C.registrarLista(regPai, { sala: salaMaria, nome: '', tipo: 'compartilhada' }, 3000);
ok(regMateus.atual === salaMaria && regMateus.listas.length === 2, 'Mateus fica com família + lista da Maria');
// Trocar de lista sem perder nada: volta pra família e as duas continuam lá
regMateus = C.registrarLista(regMateus, { sala: FAMILIA, nome: 'Lista da família', tipo: 'familia' }, 4000);
ok(regMateus.atual === FAMILIA && regMateus.listas.length === 2, 'trocar de volta mantém as duas listas');
ok(regMateus.listas.find(l => l.sala === salaMaria).tipo === 'compartilhada', 'tipo da outra lista preservado');
regMateus = C.registrarLista(regMateus, { sala: salaMaria, nome: 'Lista de Maria' }, 5000);
ok(regMateus.listas.find(l => l.sala === salaMaria).nome === 'Lista de Maria', 'nome aprendido pelo estado compartilhado');
regMateus = C.registrarLista(regMateus, { sala: salaMaria, nome: '' }, 6000);
ok(regMateus.listas.find(l => l.sala === salaMaria).nome === 'Lista de Maria', 'reabrir sem nome não apaga o nome');
// Registro reconstruído de aparelho antigo
const regAntigo = C.registroDeChaves(['compraDoMes.v1', 'compraDoMes.v1.outra-9x', 'outra-coisa'], FAMILIA);
ok(regAntigo.atual === FAMILIA && regAntigo.listas.length === 2, 'registro antigo reconstruído das chaves');
ok(C.registroDeChaves([], FAMILIA).atual === null, 'aparelho novo sem registro');
// Link de compartilhamento
const baseSite = 'https://m4t3u21.github.io/Lista-de-Compras/';
ok(C.linkCompartilhar(baseSite, FAMILIA, FAMILIA) === baseSite + '?familia=1', 'compartilhar família gera link direto');
ok(C.linkCompartilhar(baseSite, salaMaria, FAMILIA) === baseSite + '?sala=' + salaMaria, 'compartilhar própria gera link com código');
ok(C.linkCompartilhar(baseSite + '?sala=velha', salaMaria, FAMILIA) === baseSite + '?sala=' + salaMaria, 'link novo troca o código velho');
ok(C.textoCompartilhar('Lista de Maria', baseSite + '?sala=' + salaMaria).includes(baseSite + '?sala=' + salaMaria),
   'texto de compartilhar leva o link');
ok(C.nomeDaLista(FAMILIA, FAMILIA, '', '') === 'Lista da família', 'nome padrão da família');
ok(C.nomeDaLista(salaMaria, FAMILIA, '', '') === 'Lista compartilhada', 'nome padrão de compartilhada');
ok(C.nomeDaLista(salaMaria, FAMILIA, 'Lista de Maria', '') === 'Lista de Maria', 'nome salvo aparece');

// Estado incompleto não derruba a página
const quebrado = C.normalizarEstado({
  atual: { mes: '2026-12', itens: [{ nome: 'Arroz', baseId: 'b0', secao: 'Estocáveis', qtd: '10kg' }] },
  base: [{ id: 'b0', nome: 'Arroz', qtd: '10kg', secao: 'Estocáveis' }]
}, Date.now());
ok(quebrado.extrasStats && quebrado.historico.length === 0, 'estado incompleto ganha campos que faltam');
ok(quebrado.base[0].ultimosPrecos.length === 0, 'base incompleta ganha histórico vazio');
ok(C.sugestoes(quebrado).length === 0 && C.progresso(quebrado).total === 1, 'estado incompleto funciona');
ok(C.normalizarEstado(null, Date.now()).atual.itens.length === 53, 'estado nulo vira lista nova');
ok(C.normalizarEstado({ lixo: true }, Date.now()).atual.itens.length === 53, 'estado inválido vira lista nova');


// ===== Lista em branco + categorização automática + isolamento =====
const branco = C.estadoInicial(Date.now(), { emBranco: true });
ok(branco.base.length === 0 && branco.atual.itens.length === 0, 'lista nova nasce em branco');
ok(C.estadoInicial(Date.now()).atual.itens.length === 53, 'família continua com os 53 itens');
ok(C.normalizarEstado(null, Date.now(), { emBranco: true }).atual.itens.length === 0,
   'aparelho novo em lista própria não ganha a base da família');
ok(C.normalizarEstado(null, Date.now()).atual.itens.length === 53,
   'família sem estado continua nascendo com a base');

const casos = [
  ['Banana','Hortifruti'],['bananas','Hortifruti'],['Tomate','Hortifruti'],
  ['tomates','Hortifruti'],['Cebola roxa','Hortifruti'],['Limões','Hortifruti'],
  ['Ovos','Hortifruti'],['Alface','Hortifruti'],['Cenoura','Hortifruti'],
  ['Arroz','Estocáveis'],['Feijão preto','Estocáveis'],['Café','Estocáveis'],
  ['acucar','Estocáveis'],['Açúcar','Estocáveis'],['Molho de tomate','Estocáveis'],
  ['Leite em pó','Estocáveis'],['Leite condensado','Estocáveis'],['Creme de leite','Estocáveis'],
  ['Batata palha','Estocáveis'],['Pão de forma','Estocáveis'],['Suco de laranja','Estocáveis'],
  ['Sabão em pó','Limpeza'],['Detergente','Limpeza'],['Papel higiênico','Limpeza'],
  ['Água sanitária','Limpeza'],['Shampoo','Limpeza'],['Álcool gel','Limpeza'],
  ['Vinagre de álcool','Limpeza'],['Sacos de lixo','Limpeza'],
  ['Leite','Geladeira'],['Queijo mussarela','Geladeira'],['Peito de frango','Geladeira'],
  ['Carne moída','Geladeira'],['Iogurte','Geladeira'],['Batata congelada','Geladeira'],
  ['Massa de pastel','Geladeira'],['Presunto','Geladeira'],
  ['Batata','Hortifruti'],['Vinagre','Estocáveis'],
  ['Produto misterioso','Outros'],['Ração de cachorro','Outros'],['','Outros']
];
for (const [nome, secao] of casos)
  ok(C.categorizarItem(nome) === secao, 'categoriza ' + nome + ' -> ' + secao);

// Adicionar é só o nome; correção manual é aprendida naquela lista
const listaA = C.estadoInicial(Date.now(), { emBranco: true });
ok(C.adicionarItem(listaA, { nome: 'Banana', qtd: '1 dúzia' }).secao === 'Hortifruti',
   'adicionar banana vai pra Hortifruti sozinho');
ok(C.adicionarItem(listaA, { nome: 'Detergente' }).secao === 'Limpeza',
   'adicionar detergente vai pra Limpeza sozinho');
const misterioso = C.adicionarItem(listaA, { nome: 'Produto misterioso' });
ok(misterioso.secao === 'Outros', 'desconhecido cai em Outros');
C.aprenderCategoria(listaA, 'Produto misterioso', 'Limpeza');
ok(C.adicionarItem(listaA, { nome: 'produto misterioso' }).secao === 'Limpeza',
   'correção aprendida vale na próxima vez');
const manual = C.adicionarItem(listaA, { nome: 'Banana da terra', secao: 'Geladeira' });
ok(manual.secao === 'Geladeira' &&
   C.categorizarItem('Banana da terra', listaA.categoriasAprendidas) === 'Geladeira',
   'escolha manual no adicionar também é aprendida');

// Isolamento: itens e aprendizado de uma lista não aparecem na outra
const listaB = C.estadoInicial(Date.now(), { emBranco: true });
ok(listaB.atual.itens.length === 0, 'outra lista continua vazia');
ok(C.categorizarItem('Produto misterioso', listaB.categoriasAprendidas) === 'Outros',
   'aprendizado de categoria não vaza pra outra lista');
const aparelho2 = {};
aparelho2[C.chaveLocal('maria-abc', FAMILIA)] = JSON.stringify(listaA);
aparelho2[C.chaveLocal('joao-xyz', FAMILIA)] = JSON.stringify(listaB);
ok(JSON.parse(aparelho2['compraDoMes.v1.maria-abc']).atual.itens.length === 5 &&
   JSON.parse(aparelho2['compraDoMes.v1.joao-xyz']).atual.itens.length === 0,
   'mesmo celular guarda listas em branco sem misturar');
ok(C.chaveLocal('maria-abc', FAMILIA) !== C.chaveLocal('joao-xyz', FAMILIA),
   'cada lista tem chave local própria');
// Mês seguinte da lista em branco não ganha a base da família
C.terminarCompra(listaB, Date.now());
ok(listaB.atual.itens.length === 0 && listaB.base.length === 0,
   'virar o mês em lista vazia continua em branco');

// ===== Acesso por nome + senha de 4 números =====
ok(C.senhaValida('1234') && !C.senhaValida('123') && !C.senhaValida('12345') &&
   !C.senhaValida('12a4') && !C.senhaValida(''), 'senha precisa ter 4 números');
const salaSenhaMaria = C.salaPorNomeSenha('Maria', '1234');
ok(/^l-[a-z0-9]+$/.test(salaSenhaMaria), 'nome+senha gera sala válida');
ok(C.salaPorNomeSenha(' maria ', '1234') === salaSenhaMaria,
   'mesmo nome+senha de outro celular cai na mesma lista');
ok(C.salaPorNomeSenha('Maria Clara', '1234') === C.salaPorNomeSenha('maria clara', '1234'),
   'caixa e espaço não mudam a lista');
ok(C.salaPorNomeSenha('Lista de Maria', '1234') === salaSenhaMaria,
   '"Lista de Maria" e "Maria" são a mesma entrada');
ok(C.salaPorNomeSenha('Maria', '9999') !== salaSenhaMaria,
   'senha errada aponta pra outra sala (não entra na dela)');
ok(C.salaPorNomeSenha('João', '1234') !== salaSenhaMaria,
   'outra pessoa com a mesma senha tem lista separada');
ok(C.salaPorNomeSenha('Maria', '12') === null && C.salaPorNomeSenha('', '1234') === null,
   'nome ou senha inválidos não geram sala');
ok(!salaSenhaMaria.includes('1234'), 'senha não aparece legível na sala');
// Família: nome reservado, senha certa entra na sala da família, errada não
ok(C.ehNomeFamilia('Família') && C.ehNomeFamilia('familia') &&
   C.ehNomeFamilia('Lista da família') && !C.ehNomeFamilia('Maria'),
   'nome da família é reservado');
// (a senha certa da família é conferida no teste de página, sem escrevê-la aqui)
ok(C.salaDeAcesso('Família', '0000', FAMILIA) === null,
   'família com senha errada não entra');
ok(C.salaDeAcesso('Maria', '1234', FAMILIA) === salaSenhaMaria,
   'acesso comum resolve pra sala do nome+senha');
// Espera entre tentativas: pouca no começo, cresce no chute, nunca trava
ok(C.esperaTentativas(0) === 0 && C.esperaTentativas(2) === 0,
   'primeiros erros sem espera');
ok(C.esperaTentativas(3) === 5 && C.esperaTentativas(4) === 10 &&
   C.esperaTentativas(6) === 40 && C.esperaTentativas(50) === 60,
   'espera cresce e tem teto');
// Compartilhar leva link + nome + senha
const msgCompartilhar = C.textoCompartilharSenha('Maria', '1234', baseSite);
ok(msgCompartilhar.includes(baseSite) && msgCompartilhar.includes('Nome: Maria') &&
   msgCompartilhar.includes('Senha: 1234') && /mesma lista/.test(msgCompartilhar),
   'mensagem de compartilhar leva link, nome e senha');
// Registro guarda nome de acesso e senha só neste aparelho
let regSenha = C.registrarLista(null,
  { sala: salaSenhaMaria, nome: 'Lista de Maria', nomeAcesso: 'Maria',
    senha: '1234', tipo: 'propria' }, 7000);
ok(regSenha.listas[0].nomeAcesso === 'Maria' && regSenha.listas[0].senha === '1234',
   'registro guarda acesso pra compartilhar depois');
regSenha = C.registrarLista(regSenha, { sala: salaSenhaMaria, nome: '' }, 8000);
ok(regSenha.listas[0].senha === '1234', 'reabrir não apaga a senha guardada');
// Isolamento: lista por senha não mistura com a da família nem com outra
ok(C.chaveLocal(salaSenhaMaria, FAMILIA) !== C.chaveLocal(FAMILIA, FAMILIA) &&
   C.chaveLocal(salaSenhaMaria, FAMILIA) !==
     C.chaveLocal(C.salaPorNomeSenha('João', '1234'), FAMILIA),
   'cada nome+senha tem chave local própria');

const voltaDoBanco = C.normalizarEstado(
  { versao: 1, nomeLista: 'Lista de Maria', nomeAcesso: 'Maria',
    atual: { mes: '2026-12' } }, Date.now(), { emBranco: true });
ok(voltaDoBanco.base.length === 0 && voltaDoBanco.atual.itens.length === 0 &&
   voltaDoBanco.nomeLista === 'Lista de Maria',
   'lista em branco voltando do Firebase (sem listas vazias) não quebra');

// ===== Modo mercado: só o que falta pegar =====
{
  const m = C.estadoInicial(Date.now());
  m.atual.itens[0].pego = true;
  m.atual.itens[1].temCasa = true;
  const faltando = C.itensFaltando(m);
  ok(faltando.length === 51, 'modo mercado: faltam 51 de 53');
  ok(!faltando.some(i => i.pego || i.temCasa),
     'modo mercado: pego e já-tem-em-casa saem da frente');
  ok(C.faltou(m).length === 51, 'no fim, faltou bate com o modo mercado');
  for (const i of m.atual.itens) if (!i.temCasa) i.pego = true;
  ok(C.itensFaltando(m).length === 0, 'pegou tudo: não falta nada');
}

// ===== Aviso de preço subindo =====
ok(C.avisoPreco('Café', 12.20, 10) ===
   'Café subiu 22% desde o mês passado (de R$ 10,00 para R$ 12,20).',
   'aviso: café subiu 22%');
ok(C.avisoPreco('Café', 10, 10) === null && C.avisoPreco('Café', 9, 10) === null,
   'preço igual ou menor não avisa');
ok(C.avisoPreco('Café', 12, null) === null && C.avisoPreco('Café', null, 10) === null,
   'sem preço anterior não inventa aviso');
ok(/subiu um pouquinho/.test(C.avisoPreco('Arroz', 10.04, 10)),
   'subida mínima avisa sem porcentagem falsa');

// ===== Resumo pra WhatsApp: sem senha nunca =====
{
  const resumo = C.textoResumoCompra({ mes: '2026-12', total: 62.4,
    pegos: 3, totalItens: 53, faltou: ['Feijão', 'Leite'] });
  ok(/Total gasto: R\$ 62,40/.test(resumo) && /Itens pegos: 3 de 53/.test(resumo) &&
     /Faltou comprar: Feijão, Leite/.test(resumo), 'resumo leva total, pegos e faltou');
  ok(!/senha/i.test(resumo), 'resumo nunca leva senha');
  ok(/Não faltou nada/.test(C.textoResumoCompra(
    { mes: '2026-12', total: 10, pegos: 2, totalItens: 2, faltou: [] })),
    'resumo sem falta diz que não faltou nada');
}

// ===== Foto/ilustração do item =====
ok(C.tipoIlustracao('Banana', 'Hortifruti') === 'fruta' &&
   C.tipoIlustracao('Tomate', 'Hortifruti') === 'legume' &&
   C.tipoIlustracao('Ovos', 'Hortifruti') === 'ovo',
   'ilustração: fruta, legume e ovo');
ok(C.tipoIlustracao('Molho de tomate', 'Estocáveis') === 'lata' &&
   C.tipoIlustracao('Leite em pó', 'Estocáveis') === 'caixa' &&
   C.tipoIlustracao('Suco de laranja', 'Estocáveis') === 'garrafa' &&
   C.tipoIlustracao('Arroz', 'Estocáveis') === 'caixa',
   'ilustração: expressão maior vence palavra solta');
ok(C.tipoIlustracao('Queijo mussarela', 'Geladeira') === 'queijo' &&
   C.tipoIlustracao('Peito de frango', 'Geladeira') === 'carne' &&
   C.tipoIlustracao('Papel higiênico', 'Limpeza') === 'rolo' &&
   C.tipoIlustracao('Detergente', 'Limpeza') === 'garrafa' &&
   C.tipoIlustracao('Produto misterioso', 'Outros') === 'caixa',
   'ilustração: geladeira, limpeza e desconhecido honesto');
ok(C.fotoValida('data:image/jpeg;base64,abc') &&
   !C.fotoValida('https://exemplo.com/foto.jpg') &&
   !C.fotoValida('data:image/jpeg;base64,' + 'a'.repeat(200001)) &&
   !C.fotoValida('') && !C.fotoValida(null),
   'foto: só imagem comprimida dentro do teto');
{
  const f = C.estadoInicial(Date.now());
  const item = f.atual.itens.find(i => i.nome === 'Café');
  item.foto = 'data:image/jpeg;base64,fotoDoCafe';
  f.base.find(b => b.nome === 'Café').foto = item.foto;
  item.pego = true; item.preco = 20;
  C.terminarCompra(f, Date.now());
  ok(f.atual.itens.find(i => i.nome === 'Café').foto === item.foto,
     'foto anexada volta no mês seguinte');
  const gigante = C.normalizarEstado(JSON.parse(JSON.stringify(f)), Date.now());
  gigante.atual.itens[0].foto = 'data:image/jpeg;base64,' + 'a'.repeat(300000);
  ok(C.normalizarEstado(gigante, Date.now()).atual.itens[0].foto === '',
     'foto gigante sincronizada é descartada, não quebra a lista');
}

// ===== Foto real buscada na hora (Wikipédia/Commons/Open Food Facts) =====
{
  const planoBanana = C.planoFoto('Banana', '', 'Hortifruti');
  ok(planoBanana.wiki === 'Banana' && planoBanana.usarOff === false,
     'foto online: hortifruti solto não vai pro produto embalado');
  ok(C.planoFoto('Café', 'Pilão', 'Estocáveis').usarOff === true &&
     C.planoFoto('Café', 'Pilão', 'Estocáveis').buscaOff === 'Café Pilão',
     'foto online: com marca busca produto da marca');
  const wikiBanana = C.escolherFotoWiki(
    { title: 'Banana', pageimage: 'Bananas.jpg',
      thumbnail: { source: 'https://thumb.wikimedia.org/bananas.jpg' } },
    planoBanana);
  ok(wikiBanana && wikiBanana.fonte === 'Wikipédia',
     'foto online: Wikipédia entrega foto da banana');
  ok(C.escolherFotoWiki(
    { title: 'Ovo', pageimage: 'Anatomy_of_an_amiotic_egg.svg',
      thumbnail: { source: 'https://thumb.wikimedia.org/egg.svg.png' } },
    C.planoFoto('Ovos', '', 'Hortifruti')) === null,
     'foto online: diagrama de ovo é recusado, cai pra ilustração');
  ok(C.escolherFotoWiki(
    { title: 'Cenoura', pageimage: 'Umbella.jpg',
      thumbnail: { source: 'https://thumb.wikimedia.org/umbella.jpg' } },
    C.planoFoto('Cenoura', '', 'Hortifruti')) === null,
     'foto online: flor da cenoura é recusada');
  ok(C.escolherFotoWiki(
    { title: 'Futebol', pageimage: 'Bola.jpg',
      thumbnail: { source: 'https://thumb.wikimedia.org/bola.jpg' } },
    C.planoFoto('Produto misterioso', '', 'Outros')) === null,
     'foto online: título que não bate com item genérico é recusado');
  const offOvos = C.escolherFotoOff([
    { product_name: 'Maionese Not Mayo Alho', brands: 'NotCo',
      image_front_url: 'https://images.openfoodfacts.org/maionese.jpg' },
    { product_name: 'Macarrão Com Ovos Parafuso', brands: 'Renata',
      image_front_url: 'https://images.openfoodfacts.org/macarrao.jpg' },
    { product_name: 'Ovos Tipo Extra Branco 20un', brands: 'Qualitá',
      image_front_url: 'https://images.openfoodfacts.org/ovos.jpg' }
  ], 'Ovos', '');
  ok(offOvos && /ovos\.jpg$/.test(offOvos.url),
     'foto online: Open Food Facts escolhe ovo, não maionese nem macarrão');
  ok(C.escolherFotoOff([
    { product_name: 'Café Torrado e Moído', brands: 'Outra Marca',
      image_front_url: 'https://images.openfoodfacts.org/cafe.jpg' }
  ], 'Café', 'Pilão') === null,
     'foto online: marca errada é recusada');
  const commons = C.escolherFotoCommons([
    { index: 1, title: 'File:Banana tree in field.jpg',
      imageinfo: [{ mime: 'image/jpeg', thumburl: 'https://thumb.wikimedia.org/tree.jpg' }] },
    { index: 2, title: 'File:Bananas bunch.jpg',
      imageinfo: [{ mime: 'image/jpeg', thumburl: 'https://thumb.wikimedia.org/bunch.jpg',
                    descriptionurl: 'https://commons.wikimedia.org/wiki/File:Bananas_bunch.jpg' }] },
    { index: 3, title: 'File:Red apple.jpg',
      imageinfo: [{ mime: 'image/jpeg', thumburl: 'https://thumb.wikimedia.org/apple.jpg' }] }
  ], planoBanana);
  ok(commons && /bunch\.jpg$/.test(commons.url) &&
     commons.fonte === 'Wikimedia Commons',
     'foto online: Commons pula pé de banana e foto de outro produto');
  ok(C.escolherFotoCommons([
    { index: 1, title: 'File:Banana illustration.png',
      imageinfo: [{ mime: 'image/png', thumburl: 'https://thumb.wikimedia.org/i.png' }] }
  ], planoBanana) === null,
     'foto online: ilustração do Commons não passa por foto');
}

// ===== Atalho na tela inicial: manifest certo =====
{
  const manifest = JSON.parse(
    fs.readFileSync(__dirname + '/../manifest.webmanifest', 'utf8'));
  ok(manifest.name === 'Compra do Mês' && manifest.short_name === 'Compra do Mês' &&
     manifest.display === 'standalone' && manifest.start_url === './' &&
     manifest.scope === './', 'manifest: nome, aplicativo e abertura na lista salva');
  ok(manifest.icons.some(i => i.purpose === 'any') &&
     manifest.icons.some(i => i.purpose === 'maskable'),
     'manifest: ícone normal e recortável');
  ok(fs.existsSync(__dirname + '/../icon.svg') &&
     fs.existsSync(__dirname + '/../icon-maskable.svg'), 'ícones existem');
}


// ===== Orçamento opcional, faltou destacado e histórico visual =====
{
  const o = C.estadoInicial(new Date(2026, 11, 28).getTime());
  ok(o.orcamentoMensal === null && C.estadoOrcamento(o) === null,
     'orçamento: sem teto, nenhum aviso');
  ok(C.definirOrcamento(o, '1.200,00') === 1200, 'orçamento: define teto em reais');
  const itemOrcamento = o.atual.itens.find(i => i.nome === 'Arroz');
  itemOrcamento.pego = true; itemOrcamento.preco = 600;
  let dadosOrcamento = C.estadoOrcamento(o);
  ok(dadosOrcamento.gasto === 600 && dadosOrcamento.falta === 600 &&
     dadosOrcamento.nivel === 'ok' && /Faltam R\$ 600,00/.test(dadosOrcamento.texto),
     'orçamento: barra mostra gasto e quanto falta');
  itemOrcamento.preco = 1000;
  dadosOrcamento = C.estadoOrcamento(o);
  ok(dadosOrcamento.nivel === 'perto' && /Tá apertando/.test(dadosOrcamento.texto),
     'orçamento: perto do teto muda o nível');
  itemOrcamento.preco = 1250;
  dadosOrcamento = C.estadoOrcamento(o);
  ok(dadosOrcamento.nivel === 'estourou' && dadosOrcamento.estourou === 50 &&
     /Passou do orçamento em R\$ 50,00/.test(dadosOrcamento.texto),
     'orçamento: estouro mostra quanto passou');
  const registroOrcamento = C.terminarCompra(o, Date.now());
  ok(registroOrcamento.orcamentoMensal === 1200 && o.orcamentoMensal === 1200,
     'orçamento: teto lembrado no mês seguinte');
  ok(C.definirOrcamento(o, null) === null && C.estadoOrcamento(o) === null,
     'orçamento: dá pra remover e voltar ao normal');
  ok(C.normalizarEstado({ ...o, orcamentoMensal: -10 }, Date.now()).orcamentoMensal === null,
     'orçamento: valor inválido sincronizado vira sem teto');
  const soOrcamento = C.estadoInicial(Date.now());
  C.definirOrcamento(soOrcamento, 1200);
  ok(!C.estadoIntocado(soOrcamento),
     'orçamento: definir teto conta como mexer na lista pra sincronia não apagar');
}
{
  const f = C.estadoInicial(new Date(2026, 11, 28).getTime(), { emBranco: true });
  const banana = C.adicionarItem(f, { nome: 'Banana', qtd: '1 dúzia' });
  const leite = C.adicionarItem(f, { nome: 'Leite', qtd: '2' });
  leite.pego = true;
  const registroFaltou = C.terminarCompra(f, Date.now());
  ok(registroFaltou.faltou.join(',') === 'Banana', 'faltou: resumo guarda o que faltou');
  const bananaNova = f.atual.itens.filter(i => i.nome === 'Banana');
  ok(bananaNova.length === 1 && bananaNova[0].faltouMesPassado === true,
     'faltou: extra volta destacado uma vez só no mês seguinte');
  ok(!f.atual.itens.some(i => i.nome === 'Leite'),
     'faltou: item pego não volta como destaque');
  C.dispensarFaltou(bananaNova[0]);
  ok(bananaNova[0].faltouMesPassado === false, 'faltou: pessoa pode dispensar o destaque');

  const familiaFaltou = C.estadoInicial(new Date(2026, 11, 28).getTime());
  for (const item of familiaFaltou.atual.itens)
    if (item.nome !== 'Feijão') item.pego = true;
  C.terminarCompra(familiaFaltou, Date.now());
  const feijoes = familiaFaltou.atual.itens.filter(i => i.nome === 'Feijão');
  ok(familiaFaltou.atual.itens.length === 53 && feijoes.length === 1 &&
     feijoes[0].faltouMesPassado === true,
     'faltou: item da base destacado sem duplicar a lista');
  ok(familiaFaltou.atual.itens.filter(i => i.faltouMesPassado).length === 1,
     'faltou: só quem faltou ganha destaque');
}
{
  const h = C.estadoInicial(Date.now(), { emBranco: true });
  ok(C.historicoGrafico(h).barras.length === 0, 'gráfico: sem compra guardada, sem barra inventada');
  h.historico = [
    { mes: '2026-09', total: 800 },
    { mes: '2026-10', total: 1000 },
    { mes: '2026-12', total: 900 },
    { mes: 'lixo', total: 9999 },
    { mes: '2027-01', total: -5 }
  ];
  const grafico = C.historicoGrafico(h, 6);
  ok(grafico.barras.length === 3 &&
     grafico.barras.map(b => b.mes).join(',') === '2026-09,2026-10,2026-12',
     'gráfico: só meses reais guardados, sem inventar mês vazio');
  ok(grafico.barras[1].altura === 100 && grafico.barras[0].altura === 80,
     'gráfico: altura proporcional ao maior total');
  ok(/R\$ 100,00 menor/.test(grafico.tendencia),
     'gráfico: tendência compara última compra com a anterior');
  h.historico = [{ mes: '2026-12', total: 0 }];
  ok(C.historicoGrafico(h).barras[0].altura === 0 &&
     /primeira compra guardada/.test(C.historicoGrafico(h).tendencia),
     'gráfico: primeira compra e total zero sem inventar comparação');
}

console.log('OK — ' + n + ' verificações passaram');
