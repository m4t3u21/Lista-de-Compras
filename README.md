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
  **"Minha lista"** (digita só o nome; a lista nasce **em branco**, só
  dela, e fica salva naquele celular — reabrir cai direto nela) ou
  **"Entrar numa lista"** (pede o link de compartilhamento pra quem já
  tem a lista). Cada lista é isolada: quem entra pelo link dela não vê
  a lista de outra pessoa, e a tela inicial não lista listas de ninguém.
- **Compartilhar:** botão **"Compartilhar esta lista"** dentro da lista
  manda o link pronto (WhatsApp ou copiar). Quem toca entra na mesma
  lista, sem digitar código.
- **Trocar de lista:** no fim da página, em "Compartilhar e trocar de
  lista", aparecem as listas salvas naquele celular e o botão de criar
  outra. Trocar não apaga nada.

## Como funciona

- A lista da família nasce pronta todo mês com os 53 itens da casa
  (Estocáveis, Geladeira, Hortifruti). Lista nova de outra pessoa nasce
  **em branco**: ela adiciona o que quiser.
- Antes de sair: tocar em **"Já tem em casa"** no que ainda tem.
- No mercado: tocar no item quando pegar — risca igual papel.
- **Preço e quantidade** (botão em cada item): anotar quanto custou no total, a
  quantidade e a marca preferida. Tudo opcional.
- **Adicionar item**: é só escrever o nome — o site categoriza sozinho em
  **Hortifruti, Estocáveis, Limpeza ou Geladeira** (desconhecido cai em
  Outros). Dá pra corrigir a categoria com um toque, e o site aprende a
  correção naquela lista.
- **Terminar a compra**: resumo com total gasto, o que faltou e comparação com o
  mês passado. Ao guardar, a lista do mês seguinte já nasce pronta.
- O site **aprende**: marca anotada uma vez volta no mês seguinte; item sobrando
  2 meses seguidos sugere diminuir a quantidade; extra repetido sugere entrar na
  lista de todo mês. Sugestão se aceita ou ignora com um toque.
- Funciona **sem internet** no mercado depois de abrir uma vez. Sem cadastro, sem senha.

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
   > na lista. Por isso a sala tem que ser um nome difícil de adivinhar
   > (ex.: `familia-correa-7k2p9`) e o link do site não deve ser espalhado.
   > É uma lista de compras, não dado bancário — mas a escolha é consciente.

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
- `sw.js`, `manifest.webmanifest`, `icon.svg` — abrir offline e atalho na tela inicial.
- `lista-base.md` — lista original enviada pelo Mateus em 28/12/2026.
- `testes/teste.js` — testes da lógica (`node testes/teste.js`).
- `testes/teste-pagina.js` — página abre sem erro e os toques respondem
  (precisa de jsdom: `NODE_PATH=... node testes/teste-pagina.js`).
