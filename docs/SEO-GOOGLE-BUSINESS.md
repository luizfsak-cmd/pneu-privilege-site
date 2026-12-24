# SEO, Search Console, Bing e Google Business Profile — guia do proprietário

Estado: o site continua em **modo de teste** (`noindex`, `robots: Disallow /`, contatos fictícios). Nada abaixo deve ser feito antes de colocar os dados reais e abrir o site para indexação (ver «Ligar a indexação»).

## 1. Ligar a indexação (decisão do proprietário)
1. Confirmar telefone, WhatsApp e e-mail reais (`src/content/data/site.json`) e retirar `demoMode`/`testMode`.
2. Com `testMode: false` o site passa a emitir `robots: Allow /`, remove o `noindex` e inclui telefone e e-mail no JSON-LD.
3. **GitHub Pages em subpasta**: o endereço atual é `https://luizfsak-cmd.github.io/pneu-privilege-site/`. Os rastreadores só leem `robots.txt` na **raiz do domínio** (`github.io/robots.txt`, que não é seu). Por isso o `robots.txt` e a linha `Sitemap:` deste projeto não são lidos neste endereço. Dois caminhos: (a) enviar o sitemap manualmente no Search Console/Bing (funciona: está dentro do prefixo da propriedade); (b) **recomendado**: domínio próprio (ex.: pneuprivilege.ca, custo do registro) apontado para o GitHub Pages — aí o robots.txt, o sitemap e o Google Business Profile ficam corretos. Registrar domínio é um gasto: precisa da sua autorização.

## 2. Google Search Console
1. Adicionar propriedade «Prefixo do URL»: `https://luizfsak-cmd.github.io/pneu-privilege-site/` (ou o domínio próprio).
2. Escolher verificação por **tag HTML**: o Google mostra `content="…"`. Copiar só esse valor.
3. GitHub → Settings → Secrets and variables → Actions → **Variables** → `GSC_VERIFICATION` = o valor. Rodar «Deploy Pages». A tag `google-site-verification` passa a sair em todas as páginas.
4. No Search Console clicar em Verificar, depois **Sitemaps** → enviar `sitemap.xml`.
5. Em «Inspeção de URL», pedir indexação da página inicial `/fr/`. Conferir o relatório «Páginas» e «Aprimoramentos» (FAQ, avaliações de empresa não se aplicam).
Exige sua conta Google.

## 3. Bing Webmaster Tools
1. https://www.bing.com/webmasters → adicionar o site (pode importar do Search Console).
2. Verificação por meta tag: copiar o valor de `msvalidate.01` e salvá-lo na variável `BING_VERIFICATION` do GitHub; rodar o deploy.
3. Enviar `sitemap.xml`. Exige sua conta Microsoft.

## 4. Google Analytics 4 (integração direta, sem GTM)
**Configuração do site**: ID de medição `G-YX4QDLHJ7L` (público), stream `16616598846`, moeda CAD, fuso America/Toronto. O ID está em `src/lib/analytics/config.ts` (pode ser trocado pela variável `GA_MEASUREMENT_ID` do GitHub).

**Por que não GTM**: o contêiner `GTM-N7GPJTLV` não pôde ser inspecionado (o ambiente de desenvolvimento não alcança googletagmanager.com), então não há como garantir que ele esteja publicado nem o que contém. Carregar GTM **e** a tag direta do GA4 duplicaria visualizações e eventos. O site usa só o GA4 direto, que já bloqueia tudo antes do consentimento. Se mais tarde quiser migrar para GTM, é preciso remover a tag direta no mesmo dia.

**Antes de abrir o site ao público — faça no painel do GA4** (Administrador → Fluxos de dados → o fluxo Web → Medição otimizada → engrenagem):
1. **Desativar «Cliques de saída»**. Obrigatório: os links de WhatsApp e e-mail do calculador carregam o texto do pedido (nome e endereço) na URL, e o GA enviaria essa URL como `link_url`.
2. **Desativar «Interações com formulários»** e **«Pesquisa no site»** (também podem capturar texto digitado ou parâmetros de URL).
3. **Desativar «Alterações de página com base em eventos do histórico do navegador»**: o site já envia o `page_view` de cada navegação; ligado, haveria visualizações duplicadas.
4. Manter «Visualizações de página» e «Rolagens» (opcional).
5. Administrador → Coleta e modificação de dados → **Coleta de dados**: «Google signals» **desativado**; Retenção de dados: 2 meses; **Redação de dados** → adicionar as chaves de URL `coupon`, `token`, `email`, `text`, `body`, `subject`.
6. Administrador → Fluxos → Configurar tag → «Configurar seus domínios»: deixar apenas o domínio do site (e o novo quando migrar).
7. Dimensões personalizadas (escopo Usuário): `site_language` e `site_mode`. O tráfego de demonstração vem com `site_mode = test`: criar um filtro de dados interno/relatórios que o excluam quando o site for oficial (`site_mode = live`).
8. **Eventos-chave (principais)** a marcar: `generate_lead` (solicitação de agendamento enviada), `sign_up` (cadastro), `quote_calculated` (orçamento completo), `coupon_issued` (cupom gerado). Não marcar cliques (`calculate_click`, `booking_cta_click`, `contact_click`, `select_item`).

**Eventos enviados (sem dados pessoais; só com consentimento)**
| Evento | Quando |
|---|---|
| `page_view` | Cada página (URL sem query nem hash) |
| `calculate_click` | Clique em «Calculer mon prix» |
| `booking_cta_click` | Clique em «Prendre rendez-vous» (só intenção) |
| `select_item` (`item_id` = swap/mount/repair/plan) | Clique em «Calculer ce service» no carrossel |
| `quote_calculated` (`value`, `currency=CAD`, `vehicles`, `services`) | Orçamento completo e válido por 1,5 s (nome e endereço nunca são enviados) |
| `generate_lead` (`method` whatsapp/email) | Clique válido no envio da solicitação (não é agendamento confirmado) |
| `sign_up` | Inscrição: formulário /inscription, Club, modal promocional |
| `coupon_issued` | Cupom gerado: o cliente confirmou o e-mail (1 vez por navegador) |
| `coupon_applied` | Código aceito no calculador (não é uso concluído) |
| `contact_click` | Clique em telefone, e-mail ou WhatsApp (fora dos formulários) |
| `language_select` | Troca de idioma pelo menu |

Origem, dispositivo e visitantes são relatórios padrão do GA4; o idioma também vai como propriedade `site_language`.

**O que o site NÃO consegue medir** (precisa de outro mecanismo): **agendamentos confirmados** e **vendas concluídas** acontecem fora do site (WhatsApp, e-mail, painel de faturas). Quando o módulo de faturas estiver ativo, o caminho correto é um envio do servidor (Measurement Protocol, exige um segredo de API do GA4 que fica só no backend) ou importação offline no GA4. Não foi implementado para não contabilizar cliques como vendas.

**Migração para o domínio definitivo**: usar o mesmo fluxo de dados (o ID não muda), então o histórico se mantém: o relatório separa por «Nome do host». Durante a transição defina na variável `GA_LINKER_DOMAINS` (GitHub) os dois domínios, separados por vírgula, para manter a sessão entre eles; depois de migrar, deixe só o novo. Atualize também a propriedade do Search Console e o `origin` em `site.json`.

**Loi 25**: o aviso aparece em todas as páginas até haver escolha; Aceitar, Recusar e Personalizar têm o mesmo peso; antes do consentimento nenhum script, cookie nem requisição do Google é criado; a escolha vale ~13 meses e pode ser revogada pelo link «Mesure d'audience» do rodapé (os cookies `_ga*` são apagados). Sem sinais de publicidade, sem Google signals, `anonymize_ip`. A política de confidentialité tem uma seção própria; **peça revisão a um advogado** (transferência de dados para fora do Québec).

## 5. Google Business Profile — ficha pronta para preencher
Criar o perfil **perto da abertura em 2027**, com telefone real e a empresa já operando. O Google pode suspender perfis de empresas que ainda não funcionam ou cuja verificação (geralmente por vídeo) não consegue ser feita. Não criar com telefone fictício e não comprar nem pedir avaliações falsas.

| Campo | Valor |
|---|---|
| Nome | Pneu Privilège (exatamente o nome da fachada/identidade; sem palavras-chave extras) |
| Tipo | **Empresa de atendimento em domicílio** (service-area business); marcar «Não mostrar meu endereço» — o endereço residencial não é divulgado |
| Categoria principal | Loja de pneus **móvel** / «Mobile tire shop» se existir na sua conta; senão «Tire shop». Conferir o nome exato na interface (as categorias mudam) |
| Categorias secundárias | Serviços de reparo de pneus; Serviço de balanceamento de rodas, se disponível. **Não** adicionar troca de óleo nem freios |
| Área de atendimento | Montréal e arredores até 100 km do ponto de partida. Listar as cidades/bairros que você realmente atende (o GBP aceita até 20 áreas); confirmar a lista da pergunta «Quels secteurs desservez-vous ?» da FAQ |
| Horários | Segunda a sábado, 7 h–19 h; domingo fechado |
| Site | URL oficial do site (domínio próprio quando existir). Link de agendamento: `…/fr/calculateur/` |
| Telefone / e-mail | Os reais (hoje o site usa números fictícios) |
| Idiomas | Francês, inglês, português, espanhol |
| Logo | Original da empresa (`src/assets/logo.webp`, arquivo-mestre do arquivo `LOGO.jpeg` recebido) — sem alterar |
| Fotos | As artes de serviço em `public/img/services/` (pneus, jantes, equilíbrio, reparos, TPMS) e, quando existirem, **fotos reais** de atendimentos (o Google dá preferência a fotos reais; evite imagens geradas) |
| Serviços e preços | Changement sur roues dès 85 $ (auto) / 95 $ / 110 $; Montage et équilibrage dès 110 $ / 135 $ / 155 $; Équilibrage 30 $ / 35 $ / 40 $; Réparation de crevaison 20 $; Capteur TPMS 60 $ / 20 $ / 80 $; déplacement 10 $ + 1,50 $/km (valores = tabela do site; atualizar os dois juntos) |

**Descrição (FR, ≤750 caracteres)**
Pneu Privilège change vos pneus à domicile à Montréal et aux environs: changement sur roues, montage et équilibrage de pneus neufs, réparation de crevaison et service TPMS (diagnostic, programmation et remplacement de capteurs). Nous venons à votre adresse, du lundi au samedi de 7 h à 19 h, dans un rayon de 100 km. Calculez votre prix en ligne; le prix total est confirmé avant le rendez-vous. Rabais pour plusieurs véhicules à la même adresse et plan annuel.

**Descrição (EN)**
Pneu Privilège is a mobile tire service in Montréal and surrounding areas: tire changes on wheels, mounting and balancing of new tires, puncture repair and TPMS service (diagnosis, programming and sensor replacement). We come to your address, Monday to Saturday, 7 a.m. to 7 p.m., within 100 km. Calculate your price online; we confirm the total before the appointment. Discounts for several vehicles at the same address and an annual plan.

**Depois de criar**: usar as «Publicações» para ofertas verdadeiras, responder às avaliações reais com educação, manter nome/telefone/site idênticos ao site (consistência NAP). O JSON-LD do site já declara a mesma área, horário e preços.

## 6. Dados estruturados e IA (GEO/AEO)
- `AutoRepair`/`Organization` + `WebSite` em todas as páginas; `Service`/`OfferCatalog` com `Offer`/`AggregateOffer` (CAD) em Services e Tarifs; `FAQPage` na FAQ, nos 4 idiomas. Sem endereço postal, sem avaliações, sem notas.
- `llms.txt` (em `/llms.txt`): resumo factual opcional para modelos de linguagem. **Não garante** indexação nem recomendação por nenhuma IA.
- Validar depois de publicar: Rich Results Test (search.google.com/test/rich-results) e validator.schema.org com a URL de cada página.
