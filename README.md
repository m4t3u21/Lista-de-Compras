# Compra do Mês

Lista de compras mensal da família, sem papelzinho. Site simples, letra e botões
grandes, feito pro pai do Mateus (60 anos) usar no mercado junto com ele.

**Abrir:** https://m4t3u21.github.io/Lista-de-Compras/

## Quem abre o quê

- **Pai (lista da família):** mandar o link
  `https://m4t3u21.github.io/Lista-de-Compras/?familia=1` na primeira vez.
  Ele cai direto na lista da família, sem tela de escolha e sem digitar
  nada; depois disso, o link simples também abre direto nela naquele
  celular. Quem já usava antes continua caindo direto.
- **Pessoa nova:** abre o link simples num aparelho sem lista salva e vê
  **"Minha lista"** (digita o nome e define uma **senha de 4 números**;
  a lista nasce **em branco**, só dela, e fica salva naquele celular —
  reabrir cai direto nela, sem pedir a senha de novo) ou
  **"Entrar numa lista"** (digita o nome e a senha que a pessoa passou).
  De qualquer celular, nome+senha certos abrem a mesma lista salva.
  Cada lista é isolada: ninguém vê a lista de outra pessoa sem saber
  nome e senha, e a tela inicial não lista listas de ninguém nem mostra
  opção nenhuma da lista da família — nela só se entra pelo link direto
  que o Mateus manda pro pai ou por nome+senha. Se já
  existir lista com o mesmo nome e senha, o site avisa e oferece entrar
  nela. Senha esquecida não tem recuperação, e a orientação na tela é
  não usar senha de banco: 4 números são só 10 mil combinações, a
  proteção é nome+senha juntos e a espera entre tentativas erradas.
- **Lista da família por nome+senha:** de outro celular, dá pra entrar
  nela por **"Entrar numa lista"** com o nome **Família** e a senha de
  4 números definida pelo Mateus (não fica escrita aqui nem no site).
  No celular do pai, nada muda: link direto, sem digitar nada.
- **Compartilhar:** botão **"Compartilhar esta lista"** dentro da lista
  monta a mensagem pronta (WhatsApp ou copiar) com o link do site, o
  nome da lista e a senha. Quem recebe entra na mesma lista. O link
  antigo com código (`?sala=`, entra sem senha) só aparece no
  compartilhar de lista antiga que ainda não tem senha — na da família
  ele nunca aparece, lá compartilhar é só nome+senha.
- **Trocar de lista:** no fim da página, em "Compartilhar e trocar de
  lista", aparecem as listas salvas naquele celular e o botão de criar
  outra. Trocar não apaga nada.

## Como funciona

- A lista da família nasce pronta todo mês com os 53 itens da casa
  (Estocáveis, Geladeira, Hortifruti). Lista nova de outra pessoa nasce
  **em branco**: ela adiciona o que quiser.
- Antes de sair: tocar em **"Já tem em casa"** no que ainda tem.
- No mercado: tocar no item quando pegar — risca igual papel. Ou tocar em
  **"Começar a compra"** pra entrar no **modo mercado**: a tela mostra só o
  que falta pegar, com "Faltam X itens" bem grande; item pego sai da frente
  e dá pra desfazer se riscar errado. Sair do modo volta pra lista normal
  sem perder nada, e a sincronia continua valendo dentro do modo.
- **Foto do item** (botão em cada item): o site **busca uma foto real do
  alimento/produto na hora**, igual ao modo Duelo do Noite de Jogos —
  fontes públicas sem chave (Wikipédia/Wikimedia Commons e Open Food
  Facts Brasil, que ajuda quando o item tem marca). A foto buscada não
  é salva no aparelho nem no Firebase; é foto do produto em geral, pode
  não ser a marca da prateleira, e a tela credita a fonte. Sem internet
  ou sem foto boa, mostra a ilustração simples desenhada no próprio
  site. Pra ver a marca certa, dá pra **anexar uma foto do produto** do
  celular — ela tem prioridade, é comprimida antes de guardar, fica
  salva na lista, volta no mês seguinte e aparece nos outros celulares
  pela sincronia.
- **Preço e quantidade** (botão em cada item): anotar quanto custou no total, a
  quantidade e a marca preferida. Tudo opcional. Se o preço anotado for
  maior que o do mês passado, o site avisa na hora ("Café subiu 22% desde
  o mês passado"), sem bloquear a compra.
- **Adicionar item**: é só escrever o nome — o site categoriza sozinho em
  **Hortifruti, Estocáveis, Limpeza ou Geladeira** (desconhecido cai em
  Outros). Dá pra corrigir a categoria com um toque, e o site aprende a
  correção naquela lista.
- **Orçamento do mês (opcional)**: quem quiser pode definir um teto
  (ex.: R$ 1.200). Com teto, a barra no topo mostra quanto já foi, quanto
  falta e muda de cor quando aperta ou estoura. Sem teto, nada muda na
  tela e nenhum aviso aparece. O teto fica salvo na lista, sincroniza
  entre celulares e é lembrado no mês seguinte, sempre editável ou
  removível.
- **Terminar a compra**: resumo com total gasto, o que faltou e comparação com o
  mês passado, com botão pra **enviar o resumo no WhatsApp** da família
  (total, itens pegos e o que faltou — nunca leva a senha da lista). Ao
  guardar, a lista do mês seguinte já nasce pronta e o que faltou volta
  destacado com o selo **"Faltou mês passado"**, sem duplicar item da
  base. O destaque some quando o item é pego ou quando a pessoa toca em
  **"Entendi"**.
- **Histórico de gasto**: gráfico simples das últimas compras guardadas,
  com o total de cada uma e se a última foi maior ou menor que a
  anterior. Mês sem compra guardada não ganha barra inventada.
- **Atalho na tela inicial**: abrir a lista certa uma vez (no celular do
  pai, o link da família) e depois, no Chrome, três pontinhos →
  **Adicionar à tela inicial**. O atalho abre igual aplicativo, direto na
  última lista usada naquele celular — no do pai, a da família, sem
  digitar nada.
- O site **aprende**: marca anotada uma vez volta no mês seguinte; item sobrando
  2 meses seguidos sugere diminuir a quantidade; extra repetido sugere entrar na
  lista de todo mês. Sugestão se aceita ou ignora com um toque.
- Funciona **sem internet** no mercado depois de abrir uma vez. Sem cadastro: a lista é o nome + a senha de 4 números.

## Ligar a sincronia entre os dois celulares (Firebase gratuito)

Decisão: Firebase (Google), plano gratuito Spark — sem cartão, não pausa por
inatividade (a compra é 1x por mês). Supabase foi descartado porque o plano
gratuito pausa após 1 semana sem uso.

Enquanto as chaves não forem coladas, o site funciona completo em cada aparelho,
só sem sincronizar. Pra ligar (uma vez só, ~5 minutos):

1. Entrar em **console.firebase.google.com** com a conta Google do Mateus.
2. **Criar projeto** chamado `compra-do-mes` (pode desligar o Google Analytics).
3. No menu lateral: **Criação → Realtime Database → Criar banco de dados**,
   escolher a localização e começar no **modo de teste**.
4. Na aba **Regras** do banco, colar e publicar:

   ```json
   {
     "rules": {
       "salas": {
         "$sala": { ".read": true, ".write": true }
       }
     }
   }
   ```

> Atenção: com essa regra, quem souber o nome da sala consegue ler e mexer
   > na lista. As salas novas são uma impressão (hash) do nome+senha da
   > lista — a senha não vai pro banco nem fica legível no site — mas
   > 4 números são fracos contra chute insistente fora do site. É uma
   > lista de compras, não dado bancário — a escolha é consciente, e a
   > regra atual já cobre as salas novas, sem mexer no console de novo.

5. Em **Configurações do projeto** (engrenagem) → **Seus apps** → ícone da Web
   (`</>`), registrar o app e copiar o bloco `firebaseConfig`.
6. Colar as chaves em `firebase-config.js` (instruções dentro do arquivo),
   escolhendo a `sala`, e publicar. A sincronia liga sozinha nos dois
   celulares — o pai não digita senha nenhuma, só abre o link.

Se um dia quiserem fechar mais: dá pra trocar a regra por login anônimo do
Firebase, mas aí cada celular precisa de um passo a mais. Não vale a pena pra
lista de compras da família.

## Arquivos

- `index.html` — o site inteiro (tela + lógica).
- `firebase-config.js` — chaves da sincronia (vazio = desligada).
- `sw.js`, `manifest.webmanifest`, `icon.svg`, `icon-maskable.svg` — abrir offline e atalho na tela inicial.
- `lista-base.md` — lista original enviada pelo Mateus em 28/12/2026.
- `testes/teste.js` — testes da lógica (`node testes/teste.js`).
- `testes/teste-pagina.js` — página abre sem erro e os toques respondem
  (precisa de jsdom: `NODE_PATH=... node testes/teste-pagina.js`).
