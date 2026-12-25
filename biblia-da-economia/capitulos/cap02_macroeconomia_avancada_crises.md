# Capítulo 2 — Política Monetária, Fiscal, Economia Aberta, DSGE e Crises Sistêmicas

> *"A política monetária não é primordialmente a arte de controlar a oferta de moeda no curto prazo; é, antes de tudo, a gestão disciplinada das expectativas privadas sobre toda a trajetória futura das taxas de juros."*
> — Síntese do paradigma Novo-Keynesiano de **Michael Woodford** (*Interest and Prices*, 2003; Prêmio Nobel de Economia 2026)

> *"A estabilidade é desestabilizadora."*
> — **Hyman P. Minsky** (*Stabilizing an Unstable Economy*, 1986)

---

## Mapa de Progressão e Objetivos de Aprendizagem

No Capítulo 1 construímos a gramática estrutural da macroeconomia: a contabilidade nacional, o equilíbrio de curto prazo (IS-LM-PC) e os motores de longo prazo do crescimento econômico (Solow, Romer, Schumpeter/Aghion-Howitt e Instituições de Acemoglu-Johnson-Robinson). Neste **Capítulo 2**, atravessamos a fronteira entre a macroeconomia estática de livro-texto e a **macroeconomia dinâmica, estocástica, aberta e financeiramente instável** que governa decisões de trilhões de dólares em bancos centrais, tesouros nacionais, comitês de alocação de portfólio e diretorias financeiras corporativas.

Ao concluir este capítulo e executar seu laboratório quantitativo em Python, você dominará quatro camadas progressivas:

1. **Nível Básico e Intermediário (Política Monetária e Fiscal Aplicadas):** Como bancos centrais operam o regime de metas de inflação via Regra de Taylor, como choques de juros atravessam os cinco canais de transmissão, como avaliar a sustentabilidade da dívida pública pela dinâmica $r - g$ e como a política fiscal pode capturar — ou libertar — a política monetária.
2. **Política Fiscal Operacional, Gestão da Dívida Soberana e Geoeconomia (2025–2026):** A engenharia institucional do Arcabouço Fiscal Brasileiro (LC nº 200/2023), a gestão ativa de indexadores e liquidez da DPF pelo Tesouro Nacional (PAF: LFT, Prefixados, NTN-B e Colchão de Liquidez), os regimes estratégicos Ativo/Passivo de Eric Leeper (1991), choques tarifários/fragmentação geoeconômica e o *playbook* do Secretário da Fazenda em crises de credibilidade.
3. **Nível Intermediário-Avançado (Economia Aberta e Câmbio):** Por que nenhum país consegue simultaneamente fixar o câmbio, abrir a conta de capitais e manter autonomia monetária (Trilema de Mundell-Fleming); como precificar contratos futuros de moedas via Paridade Coberta de Juros (CIP); por que o *Carry Trade* viola a Paridade Descoberta (UIP); e por que taxas de câmbio sofrem *overshooting* violento diante de choques monetários.
4. **Ciência de Ponta até 2026 (Nobel 2026, DSGE e HANK):** A microfundamentação completa do **Modelo Novo-Keynesiano de 3 Equações** — unindo a Equação de Euler do consumo de **Robert E. Hall** à teoria de estabilização e rigidez nominal de **Michael Woodford** (laureados com o Prêmio Nobel de Economia de 2026) —, suas condições exatas de determinância (Blanchard-Kahn / Bullard-Mitra) e sua evolução para modelos **HANK** (*Heterogeneous Agent New Keynesian*).
5. **Anatomia de Crises Sistêmicas e Inteligência Decisória:** A integração entre macroeconomia real e fragilidade financeira — Minsky, corridas bancárias de Diamond-Dybvig, Acelerador Financeiro de Bernanke-Gertler, crises cambiais de 1ª, 2ª e 3ª gerações e evidência histórica de Reinhart & Rogoff — consolidada em quatro dossiês históricos reais (Volcker 1979, Soros 1992, Crise Global 2008 e SVB 2023) e em um simulador quantitativo completo.

---

## 2.1 Nível Básico e Intermediário — Política Monetária Moderna

### 2.1.1 O Regime de Metas de Inflação e a Âncora Nominal

Toda economia monetária fiduciária — na qual a moeda não possui lastro metálico em ouro ou prata — necessita de uma **âncora nominal**: uma variável ou compromisso institucional que fixe o nível de preços no longo prazo e coordene as expectativas de trabalhadores, empresas e investidores. Ao longo do século XX, as economias testaram três grandes famílias de âncoras nominais: (i) **âncoras cambiais** (padrão-ouro, Bretton Woods, *currency boards*), que sacrificam a autonomia monetária; (ii) **metas de agregados monetários** (M1, M2, inspiradas no monetarismo de Milton Friedman), que colapsaram na década de 1980 devido à instabilidade estrutural da velocidade de circulação da moeda provocada por inovações financeiras; e (iii) o **Regime de Metas de Inflação (*Inflation Targeting*)**, inaugurado pela Nova Zelândia em 1990, adotado pelo Reino Unido em 1992, pelo Brasil em junho de 1999 e consolidado como padrão-ouro institucional da banca central moderna (Bernanke, Laubach, Mishkin & Posen, 1999; Svensson, 1997).

Um regime pleno de metas de inflação repousa sobre quatro pilares operacionais:

1. **Meta numérica explícita e pública:** Um alvo pontual (por exemplo, $2{,}0\%$ ao ano no Federal Reserve e no Banco Central Europeu; $3{,}0\%$ ao ano no Brasil com banda de tolerância de $\pm 1{,}5$ ponto percentual) para um índice amplo de preços ao consumidor (PCE/CPI nos EUA, HICP na Zona do Euro, IPCA no Brasil).
2. **Compromisso institucional com a estabilidade de preços como objetivo primário:** Mesmo em bancos centrais de mandato dual (como o Fed, que persegue estabilidade de preços e máximo emprego), a estabilidade das expectativas inflacionárias é condição necessária para o emprego sustentável.
3. **Estratégia prospectiva (*forward-looking*) baseada em múltiplas informações:** Como a política monetária opera com **defasagens longas e variáveis** (tipicamente de 4 a 8 trimestres para o pico de impacto sobre a inflação), o Banco Central não reage apenas à inflação passada, mas à sua **projeção condicional de inflação** no horizonte relevante (o chamado *Inflation Forecast Targeting* de Lars Svensson).
4. **Transparência radical e prestação de contas (*accountability*):** Atas detalhadas (Copom, FOMC), Relatórios de Inflação trimestrais, entrevistas coletivas e cartas abertas ao Ministério da Fazenda quando a meta é descumprida.

### 2.1.2 Os Cinco Canais de Transmissão da Política Monetária

Quando o Comitê de Política Monetária (Copom no Brasil, FOMC nos EUA) eleva a taxa básica de juros nominal de curtíssimo prazo ($i_t$, como a taxa Selic ou os *Fed Funds*), o Banco Central controla diretamente apenas o custo das reservas bancárias *overnight*. Como esse movimento se propaga para toda a economia real e para a inflação? Por meio de **cinco canais interdependentes de transmissão** (Mishkin, 1995; Boivin, Kiley & Mishkin, 2010):

1. **Canal da Taxa de Juros Real (Substituição Intertemporal):** Como os preços são rígidos no curto prazo, um aumento da taxa nominal $i_t$ eleva a taxa de juros real esperada $r_t = i_t - \mathbb{E}_t[\pi_{t+1}]$. Isso aumenta o custo de oportunidade do consumo presente (estimulando a poupança) e eleva o custo de capital das empresas (reduzindo o valor presente líquido de novos projetos de investimento e a demanda por imóveis e bens duráveis).
2. **Canal do Crédito e do Balanço Patrimonial (*Balance Sheet Channel*):** Juros mais altos reduzem o valor de mercado dos ativos dados em garantia (imóveis, títulos, recebíveis) e comprimem o fluxo de caixa das empresas, deteriorando o patrimônio líquido dos tomadores. Em mercados com assimetria de informação, isso amplia o **prêmio de financiamento externo** (Bernanke & Gertler, 1995) e leva bancos a racionar crédito — o *bank lending channel*.
3. **Canal da Taxa de Câmbio:** Em uma economia aberta com câmbio flutuante, juros domésticos maiores atraem fluxos de capital estrangeiro, apreciando a moeda local (queda de $E$, na convenção R\$/US\$). A apreciação reduz diretamente o preço em moeda local de bens importados e *commodities* (efeito *pass-through* direto sobre a inflação) e reduz as exportações líquidas ($NX$), desaquecendo a demanda agregada.
4. **Canal dos Preços de Ativos (Q de Tobin e Efeito Riqueza):** A elevação das taxas de desconto reduz o preço de ações, títulos longos e imóveis. Pela teoria do **$q$ de Tobin** ($q = \text{Valor de Mercado da Firma} / \text{Custo de Reposição do Capital}$), um $q$ menor desestimula investimentos físicos. Simultaneamente, pelo modelo de ciclo de vida de Modigliani, famílias percebem menor riqueza financeira e imobiliária, contraindo o consumo.
5. **Canal das Expectativas:** É o canal mais rápido e, na macroeconomia moderna, o mais decisivo. Se o Banco Central possui alta credibilidade, um sinal firme de aperto monetário ancora imediatamente as expectativas de inflação de médio prazo ($\mathbb{E}_t[\pi_{t+k}]$), moderando reajustes salariais e remarcações preventivas de preços pelas empresas — reduzindo o custo real de produto necessário para desinflacionar (a chamada **taxa de sacrifício**).

#### Dissecação Operacional dos 5 Canais: Defasagens Reais, Assimetrias e Estrutura Financeira (EUA vs. Brasil)

Um erro recorrente na leitura apressada dos cinco canais é tratá-los como válvulas simétricas e instantâneas. Na realidade empírica documentada por modelos SVAR e DSGE de bancos centrais (Christiano, Eichenbaum & Evans, 2005; Banco Central do Brasil, *Relatório de Inflação*), a transmissão monetária possui **geometria temporal bem definida** e **assimetrias estruturais profundas**:

| Canal de Transmissão | Latência Inicial (Impacto) | Pico sobre o PIB | Pico sobre a Inflação | Intensidade nos EUA | Intensidade no Brasil | Fricção Estrutural Crítica |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **1. Taxa de Juros Real** | 1–2 trimestres | 3–5 trimestres | 5–7 trimestres | Alta | Moderada-Alta | Crédito direcionado/subsidiado (BNDES/rural) e hipotecas fixas 30 anos (EUA) |
| **2. Crédito e Balanços** | 1–3 trimestres | 3–6 trimestres | 5–8 trimestres | Muito Alta | Alta | Racionamento de crédito PMEs, garantias imobiliárias e concentração bancária |
| **3. Taxa de Câmbio** | **Imediato (segundos)** | 2–4 trimestres | **2–4 trimestres** | Moderada | **Muito Alta** | *Pass-through* cambial ($\approx 8\%\text{–}15\%$ em 12 meses no Brasil vs. $\approx 2\%\text{–}4\%$ nos EUA) |
| **4. Preços de Ativos / Riqueza** | **Imediato (dias)** | 2–5 trimestres | 4–6 trimestres | **Muito Alta** | **Baixa-Moderada** | Nos EUA, famílias detêm ações/imóveis; no Brasil, alta fração da riqueza está em **LFTs pós-fixadas** |
| **5. Expectativas** | **Imediato (comunicado)** | 1–3 trimestres | **2–5 trimestres** | Alta | Alta (se credível) | Quebra sob ruído fiscal ou questionamento da autonomia do BC |

Compreender **três assimetrias empíricas** separa o macroeconomista sênior do analista mecânico:

1. **A Assimetria do "Empurrar uma Corda" (*Pushing on a String*):** Subir juros para frear uma economia superaquecida (puxar a corda) quase sempre funciona, pois o encarecimento do crédito e o racionamento bancário forçam empresas e famílias a cortar gastos. Reduzir juros para reanimar uma economia em recessão de balanços (empurrar a corda) é frequentemente muito menos eficaz: bancos com capital corroído preferem acumular reservas a emprestar, e empresas superendividadas usam juros menores para desalavancar, não para investir.
2. **A Assimetria da Indexação da Dívida (Hipotecas Fixas nos EUA vs. LFTs no Brasil):** Nos Estados Unidos, entre 2022 e 2024, o Fed elevou os *Fed Funds* em $+525$ bps, mas o consumo das famílias resistiu muito mais do que o previsto pelos modelos históricos porque quase $90\%$ das hipotecas residenciais americanas haviam sido refinanciadas em 2020–2021 a taxas **fixas de 30 anos abaixo de $3{,}5\%$** — blindando o fluxo de caixa das famílias do choque de juros! No Brasil, ocorre uma anomalia simétrica pelo lado dos ativos: como uma fração gigantesca da poupança privada está alocada em títulos pós-fixados indexados à Selic (LFTs e CDBs a 100% do CDI), elevar a Selic **não gera perda de marcação a mercado** sobre esses títulos (anulando parte do canal de riqueza) e **aumenta imediatamente a renda financeira líquida** dos rentistas (*efeito renda perverso*), exigindo uma taxa de juros real neutra mais alta e maior potência do canal de crédito e câmbio para desinflacionar.
3. **A Assimetria entre Oferta e Demanda de Crédito:** Em períodos normais, a transmissão do canal de crédito ocorre pelo preço (juros mais altos reduzem a demanda por empréstimos). Em períodos de estresse financeiro, ocorre **racionamento quantitativo** (Stiglitz & Weiss, 1981): os bancos simplesmente recusam crédito a tomadores de médio risco independentemente da taxa oferecida, fazendo o efeito contracionista multiplicar-se de forma altamente não-linear.

### 2.1.3 A Regra de Taylor e o Princípio de Taylor

Em 1993, **John B. Taylor** (Universidade de Stanford) propôs uma equação surpreendentemente simples que descrevia com notável precisão o comportamento do Federal Reserve sob Alan Greenspan e, mais importante, fornecia uma diretriz normativa robusta para estabilização macroeconômica:

$$i_t = r^* + \pi_t + \phi_\pi (\pi_t - \pi^*) + \phi_y y_t$$

onde:
- $i_t$ é a taxa de juros nominal de política definida pelo Banco Central;
- $r^*$ é a **taxa de juros real neutra** (ou natural, no sentido de Knut Wicksell, 1898) — a taxa real consistente com o produto em seu nível potencial e inflação estável;
- $\pi_t$ é a taxa de inflação observada (ou esperada);
- $\pi^*$ é a meta de inflação;
- $y_t = \frac{Y_t - Y_t^*}{Y_t^*}$ é o **hiato do produto** (*output gap*);
- $\phi_\pi$ e $\phi_y$ são os pesos de reação da política monetária aos desvios da inflação e do produto (na calibração original de Taylor para os EUA, $\phi_\pi = 0{,}5$, $\phi_y = 0{,}5$, $r^* = 2\%$ e $\pi^* = 2\%$).

Observe uma nuance algébrica crucial que frequentemente confunde estudantes e analistas. Podemos reescrever a Regra de Taylor explicitando o coeficiente **total** de resposta da taxa nominal à inflação, $\psi_\pi \equiv 1 + \phi_\pi$:

$$i_t = r^* + \pi^* + \underbrace{(1 + \phi_\pi)}_{\psi_\pi}(\pi_t - \pi^*) + \phi_y y_t$$

Subtraindo $\pi_t$ de ambos os lados da equação original, revelamos a dinâmica da **taxa de juros real** ($r_t \equiv i_t - \pi_t$):

$$r_t = r^* + \phi_\pi (\pi_t - \pi^*) + \phi_y y_t$$

Dessa identidade emerge o celebrado **Princípio de Taylor**:

> **Princípio de Taylor:** Para estabilizar a inflação, o Banco Central deve elevar a taxa de juros nominal **mais do que proporcionalmente** ao aumento da inflação ($\psi_\pi > 1$, o que equivale exatamente a $\phi_\pi > 0$).

A intuição econômica é cristalina e implacável:
- **Se $\phi_\pi > 0$ ($\psi_\pi > 1$, Política Monetária Ativa):** Quando a inflação sobe $1{,}0$ ponto percentual acima da meta, o Banco Central eleva o juro nominal em, digamos, $1{,}5$ p.p. Como resultado, a **taxa de juros real sobe $+0{,}5$ p.p.**, contrai a demanda agregada, abre um hiato negativo do produto e traz a inflação de volta à meta.
- **Se $\phi_\pi < 0$ ($\psi_\pi < 1$, Política Monetária Passiva):** Quando a inflação sobe $1{,}0$ p.p., o Banco Central eleva o juro nominal em apenas $0{,}6$ p.p. A **taxa de juros real cai $-0{,}4$ p.p.**! O estímulo monetário *aumenta* exatamente quando a inflação está acelerando, aquecendo ainda mais a economia e detonando uma espiral inflacionária explosiva ou equilíbrios múltiplos auto-realizáveis (*sunspots*). Estudos empíricos célebres de Clarida, Galí & Gertler (2000) mostraram que o Fed pré-Volcker (1960–1979) operava com $\psi_\pi \approx 0{,}83 < 1$ ($\phi_\pi \approx -0{,}17$), explicando a Grande Inflação dos anos 1970, ao passo que a era Volcker-Greenspan (1979–1996) elevou $\psi_\pi$ para $\approx 2{,}15 > 1$ ($\phi_\pi \approx +1{,}15$).

Na prática operacional, dois refinamentos são amplamente utilizados pelos bancos centrais:
1. **Suavização de Juros (*Interest Rate Smoothing*):** Bancos centrais ajustam os juros gradualmente para preservar estabilidade financeira e testar a resposta da economia: $i_t = \rho_i i_{t-1} + (1 - \rho_i)\big[r^* + \pi_t + \phi_\pi(\pi_t - \pi^*) + \phi_y y_t\big]$, com $\rho_i \in [0{,}7;\, 0{,}85]$.
2. **Incerteza sobre $r^*$ e o Hiato do Produto:** Como $r^*$ e $Y_t^*$ são variáveis **não-observáveis** (estimadas via filtros de Kalman, como no modelo de Holston, Laubach & Williams, 2017/2023), erros persistentes de mensuração do produto potencial podem induzir erros sistemáticos de política monetária — argumento destacado por Athanasios Orphanides (2001) ao reexaminar os anos 1970 com dados em tempo real.

#### Exemplo Resolvido em Detalhe 2.1: Regra de Taylor — Reação Ativa ($\phi_\pi > 0$) vs. Passiva ($\phi_\pi < 0$) sob Choque de $+2{,}0$ p.p. na Inflação

Considere uma economia aberta de metas de inflação inicialmente em pleno equilíbrio estacionário ($t = 0$):
- Taxa de juros real neutra: $r^* = 4{,}50\%$ a.a.;
- Meta de inflação: $\pi^* = 3{,}00\%$ a.a.;
- Inflação inicial $\pi_0 = 3{,}00\%$, hiato do produto $y_0 = 0{,}00\%$ e taxa nominal básica de equilíbrio $i_0 = r^* + \pi^* = 7{,}50\%$ a.a. (juro real $r_0 = 4{,}50\%$).

No período $t = 1$, a economia sofre um **choque adverso que eleva a inflação em $+2{,}00$ pontos percentuais**, levando $\pi_1$ de $3{,}00\%$ para **$5{,}00\%$ a.a.**, mantendo-se inicialmente o hiato em $y_1 = 0{,}00\%$. Para observar tanto o impacto imediato quanto a trajetória nos 5 períodos subsequentes, acoplamos a Regra de Taylor ($i_t = r^* + \pi_t + \phi_\pi(\pi_t - \pi^*) + \phi_y y_t$, com $\phi_y = 0{,}50$) a uma dinâmica macroeconômica estilizada de curto prazo:
- Curva IS com defasagem de 1 período: $y_{t+1} = -0{,}50\,(r_t - r^*)$, onde $r_t = i_t - \pi_t$;
- Curva de Phillips aceleracionista: $\pi_{t+1} = \pi_t + 0{,}40\,y_{t+1}$.

Comparamos dois Bancos Centrais reagindo ao **mesmo choque de $+2{,}00$ p.p.**:

**Caso A — Banco Central Ativo (Princípio de Taylor respeitado: $\phi_\pi = +0{,}50 \implies \psi_\pi = 1{,}50 > 1$):**
1. *Decisão em $t = 1$:*
   $$i_1^{\text{Ativo}} = 4{,}50\% + 5{,}00\% + 0{,}50\,(5{,}00\% - 3{,}00\%) + 0{,}50\,(0{,}00\%) = 9{,}50\% + 1{,}00\% = \mathbf{10{,}50\%}$$
   Note que a inflação subiu $+2{,}00$ p.p., mas o BC elevou a taxa nominal em **$+3{,}00$ p.p.** (de $7{,}50\%$ para $10{,}50\%$).
2. *Taxa de juros real resultante em $t = 1$:*
   $$r_1^{\text{Ativo}} = i_1^{\text{Ativo}} - \pi_1 = 10{,}50\% - 5{,}00\% = \mathbf{5{,}50\%} \quad (\mathbf{+1{,}00\text{ p.p. acima de } r^*!})$$
3. *Propagação para $t = 2$:* O juro real restritivo ($+1{,}00$ p.p. acima do neutro) desaquece a demanda agregada:
   $$y_2 = -0{,}50\,(5{,}50\% - 4{,}50\%) = \mathbf{-0{,}50\%}, \qquad \pi_2 = 5{,}00\% + 0{,}40\,(-0{,}50\%) = \mathbf{4{,}80\%}$$
   A inflação começa a ceder imediatamente; em $t = 2$, a regra define $i_2 = 4{,}50 + 4{,}80 + 0{,}50(1{,}80) + 0{,}50(-0{,}50) = 9{,}95\%$ e $r_2 = 5{,}15\% > r^*$, mantendo a desinflação controlada rumo à meta de $3{,}00\%$.

**Caso B — Banco Central Passivo (Violação do Princípio de Taylor: $\phi_\pi = -0{,}40 \implies \psi_\pi = 0{,}60 < 1$):**
1. *Decisão em $t = 1$:* O BC "teme causar recessão" e sobe o juro nominal apenas $60\%$ do choque inflacionário ($+1{,}20$ p.p., de $7{,}50\%$ para $8{,}70\%$):
   $$i_1^{\text{Passivo}} = 4{,}50\% + 5{,}00\% - 0{,}40\,(5{,}00\% - 3{,}00\%) + 0{,}50\,(0{,}00\%) = 9{,}50\% - 0{,}80\% = \mathbf{8{,}70\%}$$
2. *Taxa de juros real resultante em $t = 1$:*
   $$r_1^{\text{Passivo}} = i_1^{\text{Passivo}} - \pi_1 = 8{,}70\% - 5{,}00\% = \mathbf{3{,}70\%} \quad (\mathbf{-0{,}80\text{ p.p. ABAIXO de } r^*!})$$
   **Eis a armadilha mortal:** embora o noticiário reporte que "o Banco Central subiu os juros em $+120$ bps", na realidade **a política monetária ficou mais expansionista**, pois o juro real *caiu* de $4{,}50\%$ para $3{,}70\%$!
3. *Propagação para $t = 2$:* O juro real estimulativo aquece ainda mais a demanda agregada:
   $$y_2 = -0{,}50\,(3{,}70\% - 4{,}50\%) = \mathbf{+0{,}40\%}, \qquad \pi_2 = 5{,}00\% + 0{,}40\,(+0{,}40\%) = \mathbf{5{,}16\%}$$

A tabela abaixo contrasta a trajetória dinâmica completa dos dois regimes ao longo de 5 períodos:

| Período | **Regime Ativo ($\phi_\pi = +0{,}50$)** $\pi_t$ | $y_t$ | $i_t$ | $r_t$ (vs. $r^*=4{,}50\%$) | **Regime Passivo ($\phi_\pi = -0{,}40$)** $\pi_t$ | $y_t$ | $i_t$ | $r_t$ (vs. $r^*=4{,}50\%$) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$t = 0$** | $3{,}00\%$ | $0{,}00\%$ | $7{,}50\%$ | $4{,}50\%$ (neutro) | $3{,}00\%$ | $0{,}00\%$ | $7{,}50\%$ | $4{,}50\%$ (neutro) |
| **$t = 1$** | **$5{,}00\%$** | $0{,}00\%$ | **$10{,}50\%$** | **$5{,}50\%$ ($+1{,}00$)** | **$5{,}00\%$** | $0{,}00\%$ | **$8{,}70\%$** | **$3{,}70\%$ ($-0{,}80$)** |
| **$t = 2$** | $4{,}80\%$ | $-0{,}50\%$ | $9{,}95\%$ | $5{,}15\%$ ($+0{,}65$) | $5{,}16\%$ | $+0{,}40\%$ | $9{,}00\%$ | $3{,}84\%$ ($-0{,}66$) |
| **$t = 3$** | $4{,}67\%$ | $-0{,}33\%$ | $9{,}84\%$ | $5{,}17\%$ ($+0{,}67$) | $5{,}29\%$ | $+0{,}33\%$ | $9{,}04\%$ | $3{,}75\%$ ($-0{,}75$) |
| **$t = 4$** | $4{,}54\%$ | $-0{,}34\%$ | $9{,}64\%$ | $5{,}10\%$ ($+0{,}60$) | $5{,}44\%$ | $+0{,}38\%$ | $9{,}15\%$ | $3{,}71\%$ ($-0{,}79$) |
| **$t = 5$** | **$4{,}42\%$** | $-0{,}30\%$ | $9{,}47\%$ | $5{,}06\%$ ($+0{,}56$) | **$5{,}60\%$** | $+0{,}39\%$ | $9{,}26\%$ | **$3{,}66\%$ ($-0{,}84$)** |

**Interpretação Decisória:** No Regime Ativo, a inflação recua monotonicamente ($5{,}00\% \to 4{,}42\%$) e convergirá para a meta de $3{,}00\%$ com uma desaceleração branda e controlada ($y \approx -0{,}3\%$). No Regime Passivo, a inflação entra em **trajetória explosiva** ($5{,}00\% \to 5{,}60\% \to \dots \to \infty$): o juro nominal continua subindo atrás da curva (*behind the curve*), mas o juro real afunda ainda mais ($3{,}70\% \to 3{,}66\%$), replicando com fidelidade clínica a estagflação norte-americana de 1973–1979 e os ciclos de desancoragem em economias emergentes!

> [!WARNING]
> **Onde 90% dos Analistas Erram na Regra de Taylor:**
> 1. **Confundir $\phi_\pi$ com $\psi_\pi = 1 + \phi_\pi$:** Ao ler um artigo acadêmico que diz "o coeficiente de reação à inflação é $0{,}5$", verifique imediatamente se a equação tem o termo $\pi_t$ isolado na frente ($i_t = r^* + \pi_t + 0{,}5(\pi_t - \pi^*)$, caso em que $\psi_\pi = 1{,}5 > 1$ — **Ativo**) ou se foi escrita na forma reduzida ($i_t = r^* + \pi^* + 0{,}5(\pi_t - \pi^*)$, caso em que $\psi_\pi = 0{,}5 < 1$ — **Passivo**!).
> 2. **Confundir Corte de Juro Nominal com Afrouxamento Monetário:** Se a inflação esperada cai de $8\%$ para $4\%$ e o Banco Central mantém a Selic parada em $12\%$, o juro real saltou de $4\%$ para $8\%$ — um **aperto monetário violento** disfarçado de "estabilidade"! Cortar juros nominais de $12\%$ para $10\%$ nesse contexto ainda representa um aperto real de $+2$ p.p.
> 3. **Armadilha de Orphanides (Erro de Medição de $r^*$ e $Y_t^*$):** Se o BC acredita que o PIB potencial cresce $3{,}5\%$ a.a. quando na verdade caiu para $1{,}5\%$ a.a., ele interpretará uma economia superaquecida como estando em recessão ($y_t < 0$), fixando juros estruturalmente abaixo do necessário mesmo usando $\phi_\pi = +0{,}50$.

### 2.1.4 Inconsistência Temporal, Viés Inflacionário e Independência do Banco Central

Se o Princípio de Taylor é tão claro, por que governos ao longo da história violaram repetidamente a estabilidade de preços? A resposta revolucionária foi formalizada por **Finn Kydland e Edward Prescott (1977, Prêmio Nobel 2004)** e desenvolvida no modelo estratégico de **Robert Barro e David Gordon (1983)**: o problema da **inconsistência temporal** (*time inconsistency*).

Considere uma autoridade monetária que minimiza uma função de perda social quadrática sobre inflação e desemprego:

$$\mathcal{L}_t = \frac{1}{2} \pi_t^2 + \frac{\lambda}{2} (u_t - u^*)^2, \qquad \text{com } u^* < u_n$$

onde $u_n$ é a taxa natural de desemprego (NAIRU) e o formulador de políticas tenta empurrar o desemprego para um alvo politicamente ambicioso $u^* = u_n - k$ (com $k > 0$, refletindo distorções tributárias ou pressões eleitorais). A economia obedece a uma Curva de Phillips com expectativas:

$$u_t = u_n - \alpha (\pi_t - \pi_t^e)$$

O jogo desenrola-se em dois estágios:
1. O Banco Central anuncia solenemente que perseguirá inflação zero ($\pi_{anunciada} = 0$).
2. Se os sindicatos e empresas acreditam no anúncio e fixam salários nominais com $\pi_t^e = 0$, o Banco Central enfrenta uma tentação irresistível *ex post*: gerar uma **inflação surpresa** ($\pi_t > 0$) para reduzir o salário real e derrubar o desemprego abaixo de $u_n$.

Derivando $\mathcal{L}_t$ em relação a $\pi_t$ tomando $\pi_t^e$ como dado:

$$\frac{\partial \mathcal{L}_t}{\partial \pi_t} = \pi_t - \lambda \alpha \big[u_n - u^* - \alpha(\pi_t - \pi_t^e)\big] = 0$$

Agentes racionais, porém, antecipam o incentivo do Banco Central! Em um equilíbrio de Nash consistente no tempo, não pode haver surpresa sistemática ($\pi_t = \pi_t^e$). Substituindo $\pi_t = \pi_t^e$ na condição de primeira ordem, obtemos o resultado devastador do equilíbrio discricionário:

$$\pi^{disc} = \lambda \alpha (u_n - u^*) = \lambda \alpha k > 0, \qquad u^{disc} = u_n$$

A sociedade termina no pior dos mundos: **o desemprego não cai um único décimo** ($u = u_n$), mas a economia carrega permanentemente um **viés inflacionário positivo** ($\pi^{disc} > 0$). A solução institucional descoberta pela literatura combina três mecanismos de compromisso (*commitment*):

- **Independência do Banco Central (autonomia operacional):** Separar a gestão monetária do ciclo eleitoral e do financiamento do Tesouro, com mandatos fixos e não-coincidentes de diretores (como instituído no Brasil pela Lei Complementar nº 179/2021).
- **Banqueiro Central Conservador (Kenneth Rogoff, 1985):** Delegar a política monetária a um dirigente com aversão relativa à inflação mais alta (ou seja, um $\lambda_{BC} < \lambda_{sociedade}$), reduzindo o viés inflacionário ao custo moderado de menor suavização de choques reais.
- **Regras, Metas Explícitas e Contratos de Desempenho (Carl Walsh, 1995):** Penalizar explicitamente desvios da meta de inflação, alinhando incentivos reputacionais e institucionais.

#### Exemplo Resolvido em Detalhe 2.2: O Jogo de Viés Inflacionário de Kydland–Prescott / Barro–Gordon e a Solução de Rogoff

Suponha uma economia caracterizada pelos seguintes parâmetros estruturais (em pontos percentuais):
- Taxa natural de desemprego (NAIRU): $u_n = 6{,}0\%$;
- Alvo politicamente desejado de desemprego: $u^* = 4{,}0\%$ (logo a ambição excessiva é $k = u_n - u^* = 2{,}0$ p.p.);
- Sensibilidade do desemprego à surpresa inflacionária (inclinação da Curva de Phillips): $\alpha = 0{,}5$;
- Peso relativo do desemprego na função de perda social $\mathcal{L} = \frac{1}{2}\pi^2 + \frac{\lambda}{2}(u - u^*)^2$: $\lambda = 2{,}0$.

Analisemos os **quatro equilíbrios possíveis** passo a passo:

1. **Cenário 1 — Compromisso Pleno com Regra Crível ($\pi = 0\%$):**
   O Banco Central está legalmente amarrado a entregar $\pi = 0\%$ e o público acredita ($\pi^e = 0\%$). Pela Curva de Phillips, $u = 6{,}0 - 0{,}5(0 - 0) = 6{,}0\%$. A perda social é:
   $$\mathcal{L}^{\text{regra}} = \frac{1}{2}(0)^2 + \frac{2{,}0}{2}(6{,}0 - 4{,}0)^2 = 0 + 1{,}0 \times 4{,}0 = \mathbf{4{,}00}$$
2. **Cenário 2 — A Tentação da Trapaça (*Cheating* de 1 Período se o Público Acreditar em $\pi^e = 0\%$):**
   Suponha que sindicatos assinem contratos salariais confiando na promessa ($\pi^e = 0\%$). Se o Banco Central tiver poder discricionário *ex post*, qual inflação surpresa minimiza $\mathcal{L}$? Igualando a derivada a zero com $\pi^e = 0$:
   $$\pi - \lambda\alpha(k - \alpha\pi) = 0 \implies \pi^{\text{surpresa}} = \frac{\lambda \alpha k}{1 + \lambda \alpha^2} = \frac{2{,}0 \times 0{,}5 \times 2{,}0}{1 + 2{,}0 \times 0{,}25} = \frac{2{,}0}{1{,}5} = \mathbf{1{,}33\%}$$
   Com essa inflação surpresa, o salário real cai e o desemprego recua temporariamente para $u^{\text{surpresa}} = 6{,}0 - 0{,}5(1{,}33) = \mathbf{5{,}33\%}$, derrubando a perda social de curto prazo para:
   $$\mathcal{L}^{\text{surpresa}} = \frac{1}{2}(1{,}33)^2 + \frac{2{,}0}{2}(5{,}33 - 4{,}0)^2 = 0{,}89 + 1{,}78 = \mathbf{2{,}67} < 4{,}00$$
   **Conclusão crucial:** A promessa de $\pi = 0\%$ é **dinamicamente inconsistente** — porque se o público acreditar, o governo sempre ganha ao trapacear ($\mathcal{L}$ cai de $4{,}00$ para $2{,}67$)!
3. **Cenário 3 — O Equilíbrio de Nash Discricionário (Expectativas Racionais, $\pi = \pi^e$):**
   Sindicatos e mercados financeiros conhecem a equação do Cenário 2 e **não se deixam enganar sistematicamente**. Eles elevam $\pi^e$ até o ponto em que o Banco Central não tem mais incentivo marginal para surpreender ($\pi = \pi^e$):
   $$\pi^{\text{disc}} = \lambda \alpha k = 2{,}0 \times 0{,}5 \times 2{,}0 = \mathbf{2{,}00\%}, \qquad u^{\text{disc}} = 6{,}0 - 0{,}5(2{,}0 - 2{,}0) = \mathbf{6{,}00\%}$$
   A perda social explode para:
   $$\mathcal{L}^{\text{disc}} = \frac{1}{2}(2{,}0)^2 + \frac{2{,}0}{2}(6{,}0 - 4{,}0)^2 = 2{,}00 + 4{,}00 = \mathbf{6{,}00} > 4{,}00$$
   Observe a tragédia econômica: **o desemprego permanece exatamente em $6{,}00\%$**, mas a sociedade sofre uma inflação crônica de $+2{,}00\%$ (elevando a perda em $+50\%$, de $4{,}00$ para $6{,}00$) puramente por falta de credibilidade institucional!
4. **Cenário 4 — Delegação a um Banqueiro Central Conservador (Rogoff, 1985):**
   A sociedade (com $\lambda_{\text{soc}} = 2{,}0$) nomeia um presidente de Banco Central independente e conservador com menor tolerância à inflação: $\lambda_{\text{BC}} = 0{,}5$. No novo equilíbrio de Nash:
   $$\pi^{\text{Rogoff}} = \lambda_{\text{BC}} \alpha k = 0{,}5 \times 0{,}5 \times 2{,}0 = \mathbf{0{,}50\%}, \qquad u^{\text{Rogoff}} = \mathbf{6{,}00\%}$$
   Avaliada sob a **própria função de perda da sociedade** ($\lambda_{\text{soc}} = 2{,}0$), a perda desaba de $6{,}00$ para:
   $$\mathcal{L}_{\text{soc}}^{\text{Rogoff}} = \frac{1}{2}(0{,}50)^2 + \frac{2{,}0}{2}(6{,}0 - 4{,}0)^2 = 0{,}125 + 4{,}00 = \mathbf{4{,}13}$$
   O ganho de bem-estar é gigantesco: sem abrir mão de um décimo de emprego estrutural, a delegação a um BC autônomo e conservador elimina $75\%$ do viés inflacionário e captura quase todo o ganho da regra de compromisso pleno!

| Regime Institucional | Inflação ($\pi$) | Expectativa ($\pi^e$) | Desemprego ($u$) | Perda Social ($\mathcal{L}_{\text{soc}}$) | Status de Equilíbrio |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Regra com Compromisso Pleno** | $0{,}00\%$ | $0{,}00\%$ | $6{,}00\%$ | **$4{,}00$** | Ótimo (*First-Best*), mas inconsistente sem âncora legal |
| **Trapaça de 1 Período** | $1{,}33\%$ | $0{,}00\%$ | $5{,}33\%$ | $2{,}67$ | Insustentável (público revisa $\pi^e$ imediatamente) |
| **Discrição Pura (Nash)** | **$2{,}00\%$** | **$2{,}00\%$** | $6{,}00\%$ | **$6{,}00$** | Equilíbrio consistente, porém Pareto-inferior |
| **BC Independente Conservador (Rogoff)** | **$0{,}50\%$** | **$0{,}50\%$** | $6{,}00\%$ | **$4{,}13$** | Equilíbrio institucional robusto |

### 2.1.5 Política Monetária Não-Convencional: ZLB, *Forward Guidance*, QE e QT

A Crise Financeira Global de 2008–2009 e a pandemia de 2020 expuseram um limite físico fundamental da Regra de Taylor: o **Zero Lower Bound (ZLB)** — ou, mais precisamente, o **Effective Lower Bound (ELB)**, dado que bancos centrais europeus e o Banco do Japão conseguiram praticar juros nominais levemente negativos (até $-0{,}50\%$ ou $-0{,}75\%$), mas não muito abaixo disso, pois agentes econômicos simplesmente converteriam depósitos em papel-moeda físico (cujo rendimento nominal é $0\%$).

Quando uma recessão profunda exige, pela Regra de Taylor, uma taxa nominal de $-4\%$, mas a taxa básica trava em $0\%$, a economia cai na **armadilha da liquidez**: se a inflação recua para deflação ($\pi^e < 0$), o juro real $r_t = 0 - \pi^e > 0$ *sobe* perversamente, agravando a contração. Para escapar do ZLB, os bancos centrais desenvolveram um arsenal de **políticas monetárias não-convencionais**:

1. ***Forward Guidance* (Orientação Futura):** Como a demanda agregada depende não apenas da taxa *overnight* de hoje, mas de toda a **estrutura a termo das taxas de juros** (especialmente juros de 2 a 10 anos que precificam hipotecas e crédito corporativo), o Banco Central compromete-se publicamente a manter a taxa básica próxima de zero por um período prolongado — inclusive mantendo-a baixa *mesmo após* o início da recuperação econômica (*Odyssean forward guidance*, no sentido de Ulisses amarrado ao mastro, distinto do *Delphic forward guidance*, que é mera previsão macroeconômica; Campbell et al., 2012).
2. ***Quantitative Easing* (QE — Flexibilização Quantitativa):** Compra em larga escala de ativos de longa maturação (títulos soberanos de 10–30 anos, *Mortgage-Backed Securities* — MBS — e, em episódios extremos, dívida corporativa) financiada pela emissão de reservas bancárias. O QE atua por dois canais principais:
   - **Canal de Rebalanceamento de Portfólio (*Portfolio Balance Channel*):** Ao retirar *duration* (risco de prazo) e risco de crédito do mercado privado, o Banco Central comprime os prêmios a termo (*term premia*), derrubando as taxas longas e empurrando investidores para ativos mais arriscados (crédito corporativo, ações).
   - **Canal de Sinalização:** Um balanço inchado torna caro para o Banco Central subir juros prematuramente (pois incorreria em perdas contábeis de marcação a mercado em sua carteira), reforçando a credibilidade do *Forward Guidance*.
3. ***Yield Curve Control* (YCC):** Adotado pelo Banco do Japão (2016–2024) e temporariamente pelo Banco da Reserva da Austrália, fixa diretamente um teto para o rendimento de títulos públicos de prazo específico (ex: JGB de 10 anos em $0\%$), comprando quantidade ilimitada caso o mercado teste o teto.
4. ***Quantitative Tightening* (QT — Aperto Quantitativo):** O processo reverso, iniciado pelo Fed em 2017–2019 e retomado em grande escala entre 2022 e 2025: o Banco Central deixa títulos vencerem sem reinvestimento (*run-off*) ou os vende ativamente, drenando reservas bancárias. Como demonstrou o episódio de estresse no mercado de *repo* de setembro de 2019 e o aperto de liquidez de 2023, o QT exige calibração cirúrgica para evitar escassez súbita de reservas no sistema interbancário (transição do regime de *reservas abundantes* para *reservas amplas*).

Para mensurar a postura monetária efetiva no ZLB, economistas quantitativos frequentemente empregam a **taxa de juros sombra (*shadow rate*)** de Jing Cynthia Wu e Fan Dora Xia (2016), extraída de modelos dinâmicos de estrutura a termo com opção de limite inferior, que chegou a atingir aproximadamente $-3{,}0\%$ nos EUA durante o auge do QE3 em 2014.

#### Mecânica Contábil de Balanço do Banco Central no QE vs. QT (Partidas Dobradas em T-Accounts)

Poucos temas em macroeconomia geram tantos mitos quanto o *Quantitative Easing* (QE). Comentários superficiais frequentemente afirmam que o QE "imprime dinheiro e entrega aos bancos, gerando hiperinflação automática". A contabilidade exata de partidas dobradas dos balanços mostra o que **realmente** acontece quando o Federal Reserve executa uma compra de **US\$ 100 bilhões em Treasuries de 10 anos** de um **Fundo de Pensão (setor não bancário)** intermediado por um **Banco Comercial**:

| Entidade | Variação no Ativo ($\Delta A$) | Variação no Passivo ($\Delta P$) | Significado Econômico Real |
| :--- | :--- | :--- | :--- |
| **1. Banco Central (Fed)** | `+US\$ 100 bi` Títulos Públicos (10 anos) | `+US\$ 100 bi` Reservas Bancárias (passivo do BC) | O BC troca um título soberano de longa *duration* por um passivo soberano *overnight* (reservas). **A Base Monetária ($M_0$) sobe +US\$ 100 bi.** |
| **2. Banco Comercial** | `+US\$ 100 bi` Reservas no Fed | `+US\$ 100 bi` Depósito à Vista do Fundo de Pensão | O banco serve de tubo de passagem: seu balanço expande, **elevando o M2 em +US\$ 100 bi** (quando o vendedor é não bancário), mas seu Patrimônio Líquido não muda e seu índice de alavancagem (*Leverage Ratio*) fica ligeiramente mais apertado! |
| **3. Fundo de Pensão (Setor Privado)** | `−US\$ 100 bi` Treasuries 10 anos; `+US\$ 100 bi` Depósito Bancário (Caixa) | Sem alteração (`US\$ 0`) | **Eis o coração do QE (*Portfolio Balance Channel*):** o Fundo agora tem excesso de caixa de retorno zero e perdeu US\$ 100 bi de *duration*. Ele sai imediatamente ao mercado para comprar debêntures corporativas, MBS e ações — **derrubando taxas longas e spreads de crédito**! |

Note duas nuances técnicas vitais que explicam por que **US\$ 3,5 trilhões de QE entre 2009 e 2014 NÃO geraram inflação nos EUA, enquanto o QE + estímulo fiscal de 2020–2021 gerou inflação de 9%**:
1. **Reservas bancárias nunca saem do sistema bancário:** Um banco comercial não pode "emprestar suas reservas" para uma empresa da economia real; empresas e famílias não possuem conta no Federal Reserve! Quando o QE compra títulos apenas de *bancos comerciais* (e não de fundos/famílias), ele **sequer aumenta o M2** — apenas troca um ativo seguro (Treasury) por outro ativo seguro remunerado pela taxa **IORB** (*Interest on Reserve Balances*).
2. **QE puro (2009–2014) vs. QE + Transferência Fiscal Direta (2020–2021):** Em 2009–2014, o setor privado estava desalavancando e o QE substituiu títulos por depósitos sem criar renda líquida nova para famílias (*asset swap*). Em 2020–2021, o Tesouro enviou cheques diretos a famílias e empresas (déficit fiscal massivo aumentando riqueza líquida e M2 diretamente nas contas correntes), enquanto o Fed comprava os títulos emitidos — uma combinação fiscal-monetária explosiva sobre a demanda agregada (exatamente como previsto pela FTPL e pelo modelo HANK!).

No processo reverso — ***Quantitative Tightening* (QT)** — o Fed deixa US\$ 100 bi de Treasuries vencerem sem reinvestimento: o Tesouro precisa emitir US\$ 100 bi adicionais de dívida para o setor privado para pagar o Fed. Enquanto houver saldo excessivo na facilidade de *Overnight Reverse Repo* (ON RRP, onde fundos *money market* estacionam liquidez no Fed), o QT drena o ON RRP sem reduzir reservas bancárias. Mas uma vez esgotado o ON RRP, cada dólar adicional de QT **drena diretamente as reservas bancárias** do sistema: se as reservas caírem abaixo do limiar mínimo de demanda precaucional dos bancos (o limite entre *reservas amplas* e *reservas escassas*, estimado em $\approx 10\%\text{–}11\%$ do PIB americano), a taxa *repo overnight* explode verticalmente — exatamente como ocorreu na crise de liquidez de **17 de setembro de 2019**, quando a taxa SOFR saltou de $2{,}4\%$ para mais de $5{,}25\%$ em um único dia, obrigando o Fed a interromper o QT e injetar liquidez emergencial.

---

## 2.2 Ciência de Ponta (Nobel 2026) — Modelos Novo-Keynesianos, DSGE e HANK

### 2.2.1 A Revolução de Robert E. Hall e Michael Woodford (Prêmio Nobel de Economia 2026)

Durante décadas, a macroeconomia viveu uma fratura epistemológica profunda. De um lado, os modelos keynesianos tradicionais (IS-LM) ofereciam prescrições intuitivas de estabilização, mas eram baseados em equações comportamentais *ad hoc*, vulneráveis à célebre **Crítica de Lucas (1976)**: os parâmetros reduzidos dessas equações mudam sempre que o regime de política econômica muda, invalidando simulações contrafactuais. De outro lado, os modelos de Ciclos Reais de Negócios (*Real Business Cycles* — RBC, de Kydland & Prescott) possuíam microfundamentos intertemporais rigorosos, mas assumiam preços perfeitamente flexíveis, tornando a política monetária irrelevante para o produto e o emprego.

A grande síntese que fundou a macroeconomia moderna de bancos centrais — coroada com o **Prêmio Nobel de Economia de 2026 concedido a Robert E. Hall e Michael Woodford** — resolveu exatamente essa fratura ao construir uma teoria **microfundamentada, dinâmica e estocástica** da demanda agregada, da formação de preços e da política monetária ótima:

- **Robert E. Hall** (Universidade de Stanford) revolucionou a modelagem do consumo agregado e da demanda intertemporal ao introduzir a **Equação de Euler estocástica do consumo** (Hall, 1978), mostrando como famílias otimizadoras sob incerteza reagem às taxas de juros reais esperadas e a choques permanentes vs. transitórios de renda, além de investigar rigidez de salários, flutuações no mercado de trabalho e multiplicadores fiscais no ZLB.
- **Michael Woodford** (Universidade de Columbia), em sua obra monumental *Interest and Prices: Foundations of a Theory of Monetary Policy* (2003), provou como a economia funciona em um mundo "sem dinheiro físico" (*cashless limit*), derivou uma função de bem-estar social rigorosa diretamente a partir da utilidade das famílias (mostrando por que a volatilidade da inflação destrói bem-estar ao criar dispersão ineficiente de preços relativos sob rigidez de Calvo) e estabeleceu as condições matemáticas exatas de **determinância do equilíbrio** sob regras de taxa de juros.

Abaixo derivamos, passo a passo, a espinha dorsal matemática desse arcabouço: o **Modelo Novo-Keynesiano de 3 Equações**.

### 2.2.2 Equação de Euler de Hall e a Derivação da Curva IS Dinâmica

Considere uma família representativa que maximiza a utilidade esperada descontada ao longo de um horizonte infinito:

$$\max_{\{C_t, B_t\}_{t=0}^\infty} \; \mathbb{E}_0 \sum_{t=0}^{\infty} \beta^t \, U(C_t), \qquad \text{com } U(C_t) = \begin{cases} \dfrac{C_t^{1-\sigma} - 1}{1 - \sigma}, & \sigma > 0,\ \sigma \neq 1 \\[6pt] \ln C_t, & \sigma = 1 \end{cases}$$

sujeita a $C_t > 0$, à condição de não-Ponzi ($\lim_{T\to\infty}\mathbb{E}_t[\beta^T U'(C_{t+T}) B_{t+T}/P_{t+T}] \ge 0$) e à restrição orçamentária nominal período a período:

$$P_t C_t + B_t \le (1 + i_{t-1}) B_{t-1} + W_t N_t + \Pi_t - T_t$$

onde $\beta \in (0,1)$ é o fator subjetivo de desconto intertemporal, $\sigma > 0$ é o coeficiente de aversão relativa ao risco (e $1/\sigma$ é a **Elasticidade de Substituição Intertemporal — EIS**), $B_t$ são títulos nominais de um período com rendimento $i_t$, $W_t N_t$ é a renda do trabalho, $\Pi_t$ são lucros distribuídos e $T_t$ são impostos líquidos.

A condição de primeira ordem ótima entre consumir uma unidade marginal hoje versus aplicá-la no título e consumir amanhã gera a célebre **Equação de Euler de Hall**:

$$U'(C_t) = \beta \, \mathbb{E}_t \left[ U'(C_{t+1}) (1 + i_t) \frac{P_t}{P_{t+1}} \right]$$

Para a utilidade CRRA ($U'(C_t) = C_t^{-\sigma}$):

$$C_t^{-\sigma} = \beta \, \mathbb{E}_t \left[ C_{t+1}^{-\sigma} \frac{1 + i_t}{1 + \pi_{t+1}} \right]$$

> **Nota Seminal — A Hipótese do Passeio Aleatório de Hall (1978):** No caso especial de taxa de juros real constante com $\beta(1 + r) = 1$ e utilidade quadrática (equivalência à certeza), a Equação de Euler reduz-se a $\mathbb{E}_t[C_{t+1}] = C_t$, ou seja:
> $$C_{t+1} = C_t + \varepsilon_{t+1}, \qquad \mathbb{E}_t[\varepsilon_{t+1}] = 0$$
> A implicação é revolucionária: o consumo segue um **passeio aleatório (*random walk*)**. Nenhuma informação conhecida em $t$ (como variações *previsíveis* da renda futura já antecipadas pelo consumidor) deveria alterar a variação do consumo entre $t$ e $t+1$; apenas **notícias inesperadas** sobre a renda permanente ($\varepsilon_{t+1}$) deslocam o consumo! Quando evidências empíricas posteriores (Campbell & Mankiw, 1989) detectaram "sensibilidade excessiva" do consumo à renda corrente previsível, isso abriu caminho diretamente para os modelos HANK com restrições de liquidez que estudaremos na Seção 2.2.5.

**A Intuição Profunda por Trás da Equação de Euler de Hall:** Por que uma família racional transforma sua trajetória de consumo em um passeio aleatório em vez de acompanhar as oscilações mensais da sua renda? A resposta reside na **concavidade estrita da função utilidade** ($U''(C) < 0$, aversão ao risco e preferência por suavização). Imagine um trabalhador cuja renda alterna entre R\$ 15.000 em anos bons e R\$ 5.000 em anos ruins. Como o primeiro real consumido gera enorme utilidade marginal (alimentação, moradia) e o décimo quinto milhar gera utilidade marginal muito menor (luxo supérfluo), a família prefere **estabilizar o consumo próximo de R\$ 10.000 em todos os anos**, poupando no ano bom e tomando empréstimo (ou sacando poupança) no ano ruim. A Equação de Euler formaliza exatamente essa condição de arbitragem temporal: se o consumidor já soubesse em janeiro que receberá um bônus certo de R\$ 24.000 em dezembro, ele **não espera dezembro chegar** para aumentar seu padrão de vida — ele já revisa seu consumo para cima **em janeiro**, no exato instante em que a notícia chega! Por isso, em dezembro, quando o dinheiro efetivamente cai na conta, o consumo *não dá salto algum*. Somente **inovações informacionais não antecipadas** ($\varepsilon_{t+1}$) — e especialmente choques **permanentes** (uma promoção de carreira altera o consumo quase $1:1$), em contraste com choques **transitórios** (um prêmio único de loteria ou um cheque fiscal pontual é diluído ao longo de toda a vida, elevando o consumo imediato em apenas $r/(1+r) \approx 4\%\text{–}5\%$!) — movem a trajetória ótima do consumo. Quando o juro real $r_t$ sobe acima da impaciência subjetiva $\rho$, o preço relativo do consumo hoje em termos de consumo amanhã encarece, inclinando a trajetória do consumo para cima ($\mathbb{E}_t[\Delta \ln C_{t+1}] > 0$), o que ocorre mediante **queda imediata do consumo hoje ($C_t \downarrow$)** — exatamente o coeficiente $-1/\sigma$ na Curva IS Dinâmica!

Retornando à derivação do modelo Novo-Keynesiano: aplicando log-linearização em torno do estado estacionário de inflação zero (usando $\ln(1+x) \approx x$ e impondo equilíbrio no mercado de bens fechado sem capital, $C_t = Y_t$), definindo o hiato do produto como $x_t \equiv \hat{y}_t - \hat{y}_t^n$ (desvio do log-produto em relação ao produto natural de preços flexíveis), obtemos a **Curva IS Dinâmica (Equação 1 do Sistema NK)**:

$$x_t = \mathbb{E}_t[x_{t+1}] - \frac{1}{\sigma} \Big( i_t - \mathbb{E}_t[\pi_{t+1}] - r_t^n \Big)$$

onde $r_t^n \equiv \rho + \sigma \mathbb{E}_t[\Delta \hat{y}_{t+1}^n]$ (com $\rho = -\ln \beta$) é a **taxa de juros real natural** de Wicksell-Woodford — uma variável estocástica que flutua com choques de produtividade, preferências e gastos públicos.

Iterando a Curva IS Dinâmica para frente (sob condição de transversalidade $\lim_{k\to\infty} \mathbb{E}_t[x_{t+k}] = 0$), revelamos a essência da afirmação de Woodford na epígrafe deste capítulo:

$$x_t = -\frac{1}{\sigma} \sum_{k=0}^{\infty} \mathbb{E}_t \Big[ i_{t+k} - \mathbb{E}_{t+k}[\pi_{t+k+1}] - r_{t+k}^n \Big]$$

O hiato do produto **hoje** depende da **soma de todos os desvios futuros esperados da taxa de juros real** em relação à taxa natural! É exatamente por isso que a comunicação do Banco Central (*Forward Guidance*) possui poder macroeconômico extraordinário mesmo quando a taxa de juros de hoje está imóvel.

### 2.2.3 Rigidez Nominal de Calvo e a Curva de Phillips Novo-Keynesiana (NKPC)

No lado da oferta, assume-se um contínuo de firmas $j \in [0,1]$ operando sob **competição monopolística** (Dixit-Stiglitz, com elasticidade de substituição $\epsilon > 1$ entre variedades de bens). Se os preços fossem perfeitamente flexíveis, cada firma cobraria um *markup* constante $\mathcal{M} = \frac{\epsilon}{\epsilon - 1}$ sobre seu custo marginal nominal.

Para modelar a rigidez nominal de forma matematicamente tratável, o paradigma Novo-Keynesiano utiliza o mecanismo de **Guillermo Calvo (1983)**: em cada período $t$, uma fração aleatória $(1 - \theta)$ das firmas recebe permissão para reajustar seu preço, enquanto a fração $\theta \in (0,1)$ é obrigada a manter o preço antigo inalterado. A duração média de um preço fixo é $\frac{1}{1-\theta}$ trimestres (por exemplo, $\theta = 0{,}75$ implica preços mantidos fixos por $4$ trimestres em média).

Como uma firma que reajusta hoje sabe que poderá ficar "presa" a esse preço $P_t^*$ por vários trimestres futuros (com probabilidade $\theta^k$ de ainda praticá-lo no período $t+k$), ela escolhe $P_t^*$ de maneira **prospectiva**, maximizando o valor presente esperado dos lucros ponderado pela probabilidade de sobrevivência do preço:

$$\max_{P_t^*} \; \mathbb{E}_t \sum_{k=0}^{\infty} (\beta \theta)^k \, \Lambda_{t,t+k} \Big[ P_t^* Y_{t+k|t} - \Psi_{t+k}(Y_{t+k|t}) \Big], \qquad \text{s.a. } Y_{t+k|t} = \left(\frac{P_t^*}{P_{t+k}}\right)^{-\epsilon} Y_{t+k}$$

*(onde $\Lambda_{t,t+k} \equiv \frac{U'(C_{t+k})}{U'(C_t)}\frac{P_t}{P_{t+k}}$ é o núcleo estocástico de precificação nominal ajustado por $\beta^k$, de modo que $\beta^k \Lambda_{t,t+k}$ desconta fluxos nominais em $t+k$ para valores em $t$, e $\Psi_{t+k}(\cdot)$ é a função de custo nominal).*

Resolvendo a condição de primeira ordem, log-linearizando ao redor do estado estacionário e agregando a dinâmica do índice geral de preços $P_t = \big[\theta P_{t-1}^{1-\epsilon} + (1-\theta)(P_t^*)^{1-\epsilon}\big]^{\frac{1}{1-\epsilon}}$, chega-se à equação da inflação em função do desvio do custo marginal real ($\widehat{mc}_t$):

$$\pi_t = \beta \, \mathbb{E}_t[\pi_{t+1}] + \lambda \, \widehat{mc}_t, \qquad \text{onde } \lambda = \frac{(1-\theta)(1-\beta\theta)}{\theta}\Theta$$

*(em que $\Theta = \frac{1-\alpha}{1-\alpha+\alpha\epsilon} \in (0,1]$ é o fator de complementaridade estratégica sob rendimentos decrescentes ao trabalho $Y_t = A_t N_t^{1-\alpha}$, reduzindo-se a $\Theta = 1$ no caso de produção linear $\alpha = 0$; ver Galí, 2015, Cap. 3).*

Como sob condições padrão de produção e mercado de trabalho o custo marginal real é proporcional ao hiato do produto ($\widehat{mc}_t = \left(\sigma + \frac{\varphi + \alpha}{1 - \alpha}\right) x_t$, reduzindo-se a $\widehat{mc}_t = (\sigma + \varphi) x_t$ quando $\alpha = 0$, onde $\varphi > 0$ é o inverso da elasticidade de Frisch da oferta de trabalho), obtemos a **Curva de Phillips Novo-Keynesiana (NKPC — Equação 2 do Sistema NK)**:

$$\pi_t = \beta \, \mathbb{E}_t[\pi_{t+1}] + \kappa x_t + u_t$$

onde:
- $\kappa = \lambda \left(\sigma + \frac{\varphi + \alpha}{1 - \alpha}\right) > 0$ (ou $\kappa = \lambda(\sigma + \varphi)$ para $\alpha = 0$) mede a **inclinação da Curva de Phillips**: quanto mais rígidos forem os preços (maior $\theta$), menor é $\kappa$ (a curva é mais "achatada", exigindo grandes recessões para reduzir a inflação); quanto mais flexíveis os preços ($\theta \to 0$), maior é $\kappa \to \infty$;
- $u_t$ representa um **choque de custos (*cost-push shock*)** exógeno (choques de petróleo, energia, tributos indiretos, variações de *markup* ou gargalos em cadeias globais de suprimentos).

Iterando a NKPC para frente, percebemos que a inflação corrente é o valor presente descontado de todos os hiatos futuros esperados do produto e choques de custos:

$$\pi_t = \mathbb{E}_t \sum_{k=0}^{\infty} \beta^k \big( \kappa x_{t+k} + u_{t+k} \big)$$

Na empiria de bancos centrais (Galí & Gertler, 1999; Clarida, Galí & Gertler, 1999), uma versão amplamente usada incorpora indexação parcial de preços à inflação passada, originando a **NKPC Híbrida**:

$$\pi_t = \gamma_f \, \mathbb{E}_t[\pi_{t+1}] + \gamma_b \, \pi_{t-1} + \kappa x_t + u_t$$

onde $\gamma_b > 0$ captura a **inércia inflacionária** (especialmente relevante em economias com histórico inflacionário e contratos indexados, como o Brasil).

#### Por que a Rigidez de Calvo Destrói Bem-Estar Real? A Microeconomia da Dispersão de Preços

Uma das descobertas mais profundas de **Michael Woodford (2003, Nobel 2026)** responde a uma pergunta antiga que atormentava gerações de economistas: *por que uma inflação moderada e totalmente antecipada de, digamos, $6\%$ ao ano gera perda real de bem-estar social além dos custos triviais de imprimir cardápios ("menu costs")?*

A resposta nasce diretamente da **assincronia de reajustes de Calvo**. Imagine mil padarias tecnologicamente idênticas produzindo pães equivalentes sob competição monopolística. Se a inflação for zero ($\pi_t = 0$), todas praticam o mesmo preço ótimo relativo ($P_t(j)/P_t = 1$), os consumidores dividem suas compras igualmente entre todas e o trabalho é alocado com eficiência máxima. Agora introduza inflação positiva ($\pi_t > 0$):
- Como apenas uma fração $(1 - \theta)$ das padarias consegue reajustar preços a cada trimestre, as padarias que acabaram de reajustar cobram um preço relativo **acima da média** ($P_t^* / P_t > 1$), enquanto as padarias que deram azar na loteria de Calvo e ficaram sem reajustar há 4 ou 6 trimestres praticam preços reais **corroídos pela inflação** ($P_t(j)/P_t \ll 1$).
- Os consumidores, otimizando seu orçamento, migram em massa para as padarias temporariamente "baratas" e compram de menos das padarias "caras" — **mesmo todas tendo exatamente a mesma tecnologia e produtividade marginal!**
- Algebricamente, integrando a demanda de trabalho $N_t = \int_0^1 N_t(j)\,dj$ sob $Y_t(j) = A_t N_t(j)$, obtemos a função de produção agregada com **distorção de dispersão de preços ($\Delta_t$)**:
  $$Y_t = \frac{A_t N_t}{\Delta_t}, \qquad \text{onde } \Delta_t \equiv \int_0^1 \left(\frac{P_t(j)}{P_t}\right)^{-\epsilon} dj \ge 1$$
  Pela Desigualdade de Jensen (como $x \mapsto x^{-\epsilon}$ é estritamente convexa para $\epsilon > 1$), temos $\Delta_t = 1$ **se e somente se** todos os preços forem iguais ($\pi_t = 0$). Qualquer inflação (ou deflação!) gera $\Delta_t > 1$: a economia precisa trabalhar **mais horas $N_t$** para entregar o **mesmo PIB agregado $Y_t$** — uma perda pura de Produtividade Total dos Fatores! Woodford demonstrou por expansão de Taylor de segunda ordem da utilidade da família representativa que essa dispersão de preços traduz-se exatamente na célebre **função de perda social microfundamentada**:
  $$\mathbb{L}_0 = \frac{1}{2} \mathbb{E}_0 \sum_{t=0}^{\infty} \beta^t \left[ \pi_t^2 + \frac{\kappa}{\epsilon} \, x_t^2 \right]$$
  Note a consequência normativa extraordinária: como $\epsilon$ (elasticidade de substituição entre bens) é tipicamente grande ($\epsilon \approx 6\text{ a }10$) e $\kappa$ é pequeno ($\kappa \approx 0{,}10\text{ a }0{,}20$), o peso relativo do hiato do produto ($\kappa / \epsilon \approx 0{,}015\text{ a }0{,}03$) é **ordens de grandeza menor** do que o peso da inflação ($1{,}0$)! Eis a demonstração microfundamentada rigorosa de por que bancos centrais modernos priorizam ferozmente a estabilidade de preços.

### 2.2.4 O Modelo Novo-Keynesiano de 3 Equações, Coincidência Divina e Determinância

Fechamos o sistema agregando a **Regra de Taylor (Equação 3)**:

$$\begin{cases}
x_t = \mathbb{E}_t[x_{t+1}] - \dfrac{1}{\sigma}\big(i_t - \mathbb{E}_t[\pi_{t+1}] - r_t^n\big) & \text{(IS Dinâmica)} \\[8pt]
\pi_t = \beta \, \mathbb{E}_t[\pi_{t+1}] + \kappa x_t + u_t & \text{(NKPC)} \\[8pt]
i_t = r^* + \pi_t + \phi_\pi (\pi_t - \pi^*) + \phi_y x_t & \text{(Regra de Taylor)}
\end{cases}$$

Esse elegante sistema de 3 equações produz três resultados teóricos de enorme alcance prático:

1. **A "Coincidência Divina" (*Divine Coincidence*, Blanchard & Galí, 2007):** Na ausência de choques de custos ($u_t = 0$), estabilizar a inflação na meta ($\pi_t = 0$) estabiliza *automaticamente* o hiato do produto em zero ($x_t = 0$), desde que o Banco Central rastreie a taxa natural ($i_t = r_t^n$). Sob choques puros de demanda, não existe conflito entre controlar a inflação e sustentar a atividade econômica!
2. **O Dilema dos Choques de Custos ($u_t > 0$):** Quando ocorre um choque adverso de oferta (ex: choque de energia de 2022 ou pandemia), a Coincidência Divina é quebrada. Zerar imediatamente a inflação exigiria uma recessão severa ($x_t < 0$); acomodar totalmente o choque desancora as expectativas. A política ótima de compromisso (*optimal policy under commitment*, Woodford, 2003) "inclina-se contra o vento" (*leans against the wind*), aceitando parte da inflação hoje mas prometendo manter o hiato levemente negativo no futuro para ancorar $\mathbb{E}_t[\pi_{t+1}]$ e reduzir o sacrifício acumulado.
3. **Condição Exata de Determinância (Blanchard-Kahn / Bullard-Mitra-Woodford):** Como o modelo puro possui **duas variáveis *jump* (não pré-determinadas)** — $x_t$ e $\pi_t$ —, o teorema de **Blanchard & Kahn (1980)** exige que o sistema linear de expectativas racionais possua exatamente **dois autovalores fora do círculo unitário** (explosivos na direção *forward*) para que exista um equilíbrio estacionário único. **Bullard & Mitra (2002)** e **Woodford (2003)** demonstraram que, para pesos não negativos de política ($\psi_\pi \equiv 1 + \phi_\pi \ge 0$ e $\phi_y \ge 0$), a condição analítica necessária e suficiente para essa regra contemporânea é:

$$\kappa \phi_\pi + (1 - \beta) \phi_y > 0 \qquad \Longleftrightarrow \qquad \kappa (\psi_\pi - 1) + (1 - \beta)\phi_y > 0$$

Quando $\phi_y = 0$, isso reduz-se exatamente ao **Princípio de Taylor** ($\phi_\pi > 0 \iff \psi_\pi > 1$). Se essa desigualdade for violada, o sistema torna-se **indeterminado**: existem infinitos equilíbrios estacionários movidos puramente por crenças auto-realizáveis (*sunspot shocks*), multiplicando a volatilidade macroeconômica — exatamente o que simularemos numericamente no Módulo 1 do nosso projeto Python!

#### Por que a Coincidência Divina Quebra sob Choques de *Markup* e Custos?

Para dominar profundamente a fronteira Novo-Keynesiana, é essencial distinguir dois conceitos que muitos textos introdutórios confundem:
- **Produto Natural ($y_t^n$):** o PIB que prevaleceria caso os preços fossem perfeitamente flexíveis, *mantidas as distorções reais da economia* (como poder de monopólio, *markups* variáveis e tributos indiretos).
- **Produto Eficiente ($y_t^e$):** o PIB socialmente ótimo do planejador benevolente, livre de rigidez nominal e de variações ineficientes de *markup*.

Sob choques puros de produtividade ($A_t$) ou preferências de demanda, $y_t^n$ e $y_t^e$ movem-se juntos na mesma proporção: a brecha entre ambos ($y_t^e - y_t^n$) é constante. Assim, zerar o hiato relevante para a inflação ($x_t = y_t - y_t^n = 0$) zera simultaneamente o hiato relevante para o bem-estar ($y_t - y_t^e = 0$): eis a **Coincidência Divina**. Contudo, quando ocorre um **choque exógeno de *markup* ou de oferta de insumos importados** (cartel do petróleo, gargalos logísticos da pandemia, elevação abrupta de tarifas comerciais), as empresas elevam suas margens desejadas e reduzem a produção natural $y_t^n$ *sem que a capacidade produtiva eficiente $y_t^e$ tenha caído na mesma magnitude*! A brecha $(y_t^e - y_t^n)$ abre-se positivamente e surge o termo $u_t > 0$ na NKPC. A partir desse instante, **nenhuma taxa de juros no universo consegue zerar simultaneamente $\pi_t$ e o hiato de bem-estar**: o Banco Central é forçado a escolher um ponto ao longo da fronteira de *trade-off* entre variância da inflação e variância do produto.

#### Exemplo Resolvido em Detalhe 2.3: Solução Analítica e Numérica Completa do Sistema Novo-Keynesiano de 3 Equações

Calibremos o Sistema NK trimestral padrão (com variáveis expressas em desvios percentuais em relação ao estado estacionário de inflação zero):
- Fator de desconto trimestral: $\beta = 0{,}99$ (taxa neutra estacionária $r^* \approx 1\%$ ao trimestre, ou $4\%$ a.a.);
- Inverso da elasticidade intertemporal: $\sigma = 1{,}0$ (utilidade logarítmica);
- Inclinação da Curva de Phillips (calibrada para rigidez $\theta \approx 0{,}75$): $\kappa = 0{,}15$;
- Regra de Taylor contemporânea ativa: $\phi_\pi = +0{,}50$ (logo $\psi_\pi = 1 + \phi_\pi = 1{,}50$) e $\phi_y = 0{,}125$ (equivalente a $0{,}50$ em taxa anualizada);
- Persistência dos choques exógenos AR(1): $\rho = 0{,}80$ (isto é, $u_t = 0{,}80\,u_{t-1}$ e $\hat{r}_t^n = 0{,}80\,\hat{r}_{t-1}^n$, logo $\mathbb{E}_t[z_{t+1}] = 0{,}80\,z_t$ para qualquer variável endógena proporcional ao choque!).

**Passo 1 — Verificação da Condição de Determinância (Bullard–Mitra–Woodford):**
$$\kappa \phi_\pi + (1 - \beta)\phi_y = (0{,}15)(0{,}50) + (1 - 0{,}99)(0{,}125) = 0{,}07500 + 0{,}00125 = \mathbf{+0{,}07625 > 0}$$
A condição é satisfeita com folga: existe **um único equilíbrio estacionário determinado** (se o BC fosse passivo com $\phi_\pi = -0{,}20$, o termo cairia para $0{,}15(-0{,}20) + 0{,}00125 = -0{,}02875 < 0$, mergulhando a economia em indeterminância e equilíbrios *sunspot*!).

**Passo 2 — Choque A: Choque Adverso de Custos (*Cost-Push Shock*) $u_0 = +1{,}00\%$ trimestral ($\hat{r}_t^n = 0$):**
Pelo Método dos Coeficientes Indeterminados (*Minimum State Variable — MSV*), postulamos que a solução única é linear no estado $u_t$: $\pi_t = a_\pi u_t$ e $x_t = a_x u_t$, implicando $\mathbb{E}_t[\pi_{t+1}] = \rho a_\pi u_t$ e $\mathbb{E}_t[x_{t+1}] = \rho a_x u_t$. Substituindo na NKPC e na Curva IS acoplada à Regra de Taylor ($i_t = 1{,}50\,\pi_t + 0{,}125\,x_t$):

1. *Na NKPC:*
   $$a_\pi = \beta \rho\, a_\pi + \kappa\, a_x + 1 \implies (1 - 0{,}99 \times 0{,}80)\,a_\pi - 0{,}15\,a_x = 1 \implies \mathbf{0{,}208\,a_\pi - 0{,}150\,a_x = 1}$$
2. *Na IS + Regra de Taylor:*
   $$a_x = \rho\, a_x - \frac{1}{\sigma}\big(\psi_\pi a_\pi + \phi_y a_x - \rho\, a_\pi\big) \implies \big[(1 - \rho) + \phi_y\big]a_x + (\psi_\pi - \rho)a_\pi = 0$$
   Substituindo os números ($\rho = 0{,}80$, $\phi_y = 0{,}125$, $\psi_\pi = 1{,}50$):
   $$(0{,}200 + 0{,}125)\,a_x + (1{,}500 - 0{,}800)\,a_\pi = 0 \implies \mathbf{0{,}325\,a_x + 0{,}700\,a_\pi = 0} \implies a_x = -\frac{0{,}700}{0{,}325}\,a_\pi = -2{,}1538\,a_\pi$$
3. *Resolvendo o sistema $2 \times 2$:* Substituindo $a_x = -2{,}1538\,a_\pi$ na NKPC:
   $$0{,}208\,a_\pi - 0{,}150\,(-2{,}1538\,a_\pi) = 1 \implies (0{,}208 + 0{,}3231)\,a_\pi = 1 \implies 0{,}5311\,a_\pi = 1 \implies \mathbf{a_\pi = +1{,}883}$$
   Logo:
   $$a_x = -2{,}1538 \times 1{,}883 = \mathbf{-4{,}056}$$
   $$a_i = 1{,}50\,(1{,}883) + 0{,}125\,(-4{,}056) = 2{,}825 - 0{,}507 = \mathbf{+2{,}317}$$
   $$a_r = a_i - \mathbb{E}_0[\pi_1] = 2{,}317 - 0{,}80\,(1{,}883) = 2{,}317 - 1{,}506 = \mathbf{+0{,}811}$$

**Passo 3 — Choque B: Choque Negativo de Demanda / Taxa Natural $\hat{r}_0^n = -1{,}00\%$ trimestral ($u_t = 0$):**
- **Subcaso B1 (Regra Ótima de Rastreamento da Taxa Natural, $i_t = \hat{r}_t^n + 1{,}50\pi_t + 0{,}125x_t$):** O BC corta imediatamente $i_0 = -1{,}00\%$; na Curva IS, $(i_0 - \mathbb{E}_0[\pi_1] - \hat{r}_0^n) = 0$, resultando em **$x_t = 0{,}00\%$ e $\pi_t = 0{,}00\%$ em todos os trimestres!** Eis a **Coincidência Divina** provada numericamente.
- **Subcaso B2 (Regra de Taylor Padrão sem Observação Instantânea de $\hat{r}_t^n$, $i_t = 1{,}50\pi_t + 0{,}125x_t$):** Como o BC não observa $\hat{r}_0^n$ diretamente em tempo real, o sistema gera $0{,}208\,b_\pi = 0{,}150\,b_x$ ($b_\pi = 0{,}7212\,b_x$) e $0{,}325\,b_x + 0{,}700(0{,}7212\,b_x) = 1 \implies 0{,}8298\,b_x = 1 \implies b_x = +1{,}205$ e $b_\pi = +0{,}869$. Para $\hat{r}_0^n = -1{,}00\%$, o impacto em $t = 0$ é:
  $$x_0 = \mathbf{-1{,}205\%}, \qquad \pi_0 = \mathbf{-0{,}869\%}, \qquad i_0 = \mathbf{-1{,}454\%}, \qquad r_0 = i_0 - 0{,}80\pi_0 = \mathbf{-0{,}759\%}$$

A tabela abaixo resume a trajetória de resposta ao impulso ($t = 0$ a $t = 4$, decaindo geometricamente à taxa $\rho = 0{,}80$) para o choque estagflacionário de custos ($u_0 = +1{,}00\%$):

| Trimestre ($t$) | Choque $u_t$ | Inflação ($\pi_t$) | Hiato do Produto ($x_t$) | Juro Nominal ($\hat{i}_t$) | Juro Real ($\hat{r}_t$) | Diagnóstico Macroeconômico |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **$t = 0$** | $+1{,}000\%$ | **$+1{,}883\%$** | **$-4{,}056\%$** | **$+2{,}317\%$** | **$+0{,}811\%$** | **Estagflação imediata:** inflação sobe quase $2\times$ o choque pela persistência $\rho = 0{,}80$; BC sobe juro real $+0{,}81$ p.p. abrindo recessão severa. |
| **$t = 1$** | $+0{,}800\%$ | $+1{,}506\%$ | $-3{,}245\%$ | $+1{,}854\%$ | $+0{,}649\%$ | Desinflação gradual sob política restritiva sustentada. |
| **$t = 2$** | $+0{,}640\%$ | $+1{,}205\%$ | $-2{,}596\%$ | $+1{,}483\%$ | $+0{,}519\%$ | Expectativas ancoradas convergem monotonicamente ao equilíbrio. |
| **$t = 3$** | $+0{,}512\%$ | $+0{,}964\%$ | $-2{,}077\%$ | $+1{,}186\%$ | $+0{,}415\%$ | Retorno progressivo ao produto potencial. |
| **$t = 4$** | $+0{,}410\%$ | $+0{,}771\%$ | $-1{,}661\%$ | $+0{,}949\%$ | $+0{,}332\%$ | Sem desancoragem graças ao cumprimento do Princípio de Taylor. |

**Lição Estratégica:** Observe a amplificação causada pela persistência ($\rho = 0{,}80$): um choque de custos de $+1{,}00\%$ gera $+1{,}883\%$ de inflação em $t = 0$ porque firmas que reajustam hoje sob Calvo antecipam que o custo marginal ficará elevado pelos próximos 4 a 5 trimestres! E o juro real só precisa subir $+0{,}811\%$ porque os mercados antecipam que o aperto permanecerá ativo ao longo de toda a trajetória futura (soma descontada na Equação de Euler!).

### 2.2.5 Da Fronteira DSGE (Smets-Wouters) à Revolução HANK

Os modelos **DSGE (*Dynamic Stochastic General Equilibrium*)** de médio porte usados atualmente pelo Banco Central Europeu (NAWM), pelo Federal Reserve (EDO/FRB-US complementar) e pelo Banco Central do Brasil (SAMBA — Castro et al., 2015) expandem o núcleo de 3 equações incorporando a arquitetura de **Christiano, Eichenbaum & Evans (2005)** e **Smets & Wouters (2007)**, estimada via Econometria Bayesiana (Filtro de Kalman + MCMC). Entre as fricções adicionadas estão: formação de hábitos no consumo, rigidez de salários nominais (Calvo salarial), custos de ajustamento do investimento, utilização variável da capacidade instalada, setor fiscal detalhado, economia aberta e setor bancário com acelerador financeiro.

Contudo, após a crise de 2008 e os estímulos fiscais da pandemia de 2020–2021, a fronteira acadêmica deu um salto quântico: a transição dos modelos **RANK** (*Representative Agent New Keynesian*) para os modelos **HANK** (*Heterogeneous Agent New Keynesian*), liderados por **Greg Kaplan, Benjamin Moll e Giovanni Violante (2018)** e **Adrien Auclert (2019)**.

Por que o agente representativo (RANK) é insuficiente? Em um modelo RANK, quase toda a transmissão monetária ocorre pelo **efeito substituição intertemporal direto** na Equação de Euler — implicando que famílias ricas e pobres respondem igualmente a juros e que cheques fiscais temporários têm efeito quase nulo (Equivalência Ricardiana). Os modelos **HANK** substituem o agente único por uma **distribuição contínua de famílias** sujeitas a risco idiossincrático de renda não-segurável, mercados incompletos e dois tipos de ativos: **ativos líquidos** (depósitos/títulos de curto prazo) e **ativos ilíquidos de alto retorno** (imóveis, fundos de pensão).

Essa estrutura revela o fenômeno das famílias **"*wealthy hand-to-mouth*"** (Kaplan, Violante & Weidner, 2014): cerca de $25\%$ a $35\%$ das famílias nas economias avançadas possuem patrimônio líquido relevante (uma casa financiada), mas quase nenhum dinheiro líquido disponível, apresentando uma **Propensão Marginal a Consumir (PMC)** altíssima ($\approx 0{,}4$ a $0{,}7$) diante de transferências fiscais ou variações na renda do trabalho.

A conclusão central da revolução HANK transforma a macroeconomia aplicada:
- Em modelos RANK, a política monetária opera majoritariamente pelo **canal direto** (juro real alterando a poupança).
- Em modelos HANK, o canal direto responde por apenas $\approx 20\%$ do efeito total sobre o consumo; cerca de **$80\%$ da transmissão monetária ocorre via efeitos indiretos de equilíbrio geral** (juros menores elevam o investimento e a demanda das empresas, gerando mais horas trabalhadas e maior renda salarial, que é imediatamente consumida pelos agentes *hand-to-mouth*)!
- Consequentemente, a eficácia da política monetária torna-se **inseparável da postura fiscal** e da **distribuição de renda e liquidez** na economia.

#### Decomposição Prática RANK vs. HANK: Por que Agentes *Hand-to-Mouth* Multiplicam a Política Fiscal e Alteram os Juros

Para tornar tangível a revolução HANK, acompanhe um experimento numérico comparando a reação de dois grupos de famílias a um **cheque fiscal extraordinário de R\$ 1.000** (financiado por dívida pública a ser paga via impostos futuros) e a um **corte de $-1{,}0$ p.p. na taxa de juros real**:

1. **No Modelo RANK (100% Agentes Ricardianos Irrestritos, PMC $\approx 0{,}04$):**
   - *Cheque fiscal de R\$ 1.000:* A família antecipa os impostos futuros e poupa quase tudo (ou, mesmo sob horizonte finito, consome apenas os juros perpétuos $\approx \text{R\$}\,40$ no primeiro trimestre). O multiplicador fiscal de curto prazo aproxima-se de zero ($\approx 0{,}04$ a $0{,}20$).
   - *Corte de juros de $-1{,}0$ p.p.:* A família reduz sua poupança via **substituição intertemporal pura** (Equação de Euler), elevando o consumo presente em $+1{,}0\%$ (assumindo $\sigma = 1$). Quase $100\%$ do efeito vem do canal direto.
2. **No Modelo HANK (30% Agentes *Hand-to-Mouth* com PMC $= 0{,}65$ e 70% Irrestritos com PMC $= 0{,}05$):**
   - *PMC Agregada Média:* $0{,}30 \times 0{,}65 + 0{,}70 \times 0{,}05 = 0{,}195 + 0{,}035 = \mathbf{0{,}23}$ no primeiro trimestre — quase **seis vezes superior** ao modelo RANK!
   - *Efeito Multiplicador Intertemporal (Auclert, Rognlie & Straub, 2024):* Os R\$ 230 consumidos imediatamente tornam-se renda salarial de outros trabalhadores, dos quais $30\%$ também são *hand-to-mouth* e gastam imediatamente $65\%$ da nova renda, realimentando o consumo em cascata e elevando o multiplicador fiscal acima de $1{,}0$–$1{,}5$ quando o Banco Central mantém juros fixos (ZLB)!
   - *Transmissão Monetária Invertida:* Como os $30\%$ de agentes *hand-to-mouth* estão "presos na esquina" de sua restrição de liquidez (sem acesso barato a crédito nem poupança líquida), sua Equação de Euler **não vale com igualdade**! Assim, um corte de juros **não altera diretamente** seu desejo de substituir consumo intertemporalmente. Contudo, quando o corte de juros estimula o investimento corporativo e o consumo dos agentes ricos, a demanda por trabalho aumenta, gerando mais horas extras e salários: **os agentes *hand-to-mouth* gastam imediatamente $65\%$ desse ganho salarial**, produzindo os $\approx 80\%$ de efeito indireto de equilíbrio geral documentados por Kaplan, Moll & Violante (2018)! Ademais, se o governo financiar o menor custo de juros da dívida pública cortando impostos ou ampliando transferências para famílias de alta PMC, a potência do corte de juros multiplica-se; se usar a folga apenas para abater dívida sem redistribuição, a potência reduz-se drasticamente.

> [!WARNING]
> **Onde 90% dos Analistas Erram em Modelos Novo-Keynesianos e DSGE:**
> 1. **Tratar a Inclinação da Curva de Phillips ($\kappa$) como Constante Global:** Entre 2010 e 2019, a Curva de Phillips parecia "morta" ($\kappa \approx 0{,}03$). Em 2021–2022, quando a economia operou acima da plena capacidade com gargalos de oferta, a Curva de Phillips revelou sua **não-linearidade convexa** (Benigno & Eggertsson, 2023): quando o mercado de trabalho fica superaquecido (razão vagas/desempregados $V/U > 1$), $\kappa$ salta abruptamente em $3\times$ a $5\times$, detonando inflação rápida com pequenos excessos adicionais de demanda!
> 2. **Confundir $r^*$ (média secular) com $r_t^n$ (taxa natural de curto prazo):** Em uma recessão pandêmica ou crise bancária, a taxa natural $r_t^n$ pode despencar temporariamente para $-4\%$ mesmo que o $r^*$ de longo prazo continue em $+2\%$.
> 3. **Aplicar Equivalência Ricardiana em Estímulos Direcionados:** Transferências focalizadas em famílias de baixa liquidez (Auxílio Emergencial, cheques fiscais em recessão) possuem PMC 10 vezes maior que cortes de impostos corporativos ou sobre ganhos de capital — gerando impactos inflacionários e de PIB drasticamente distintos por real de déficit público.

---

## 2.3 Política Fiscal, Sustentabilidade da Dívida Pública e Dominância Fiscal

Se a política monetária governa a liquidez e a ancoragem das expectativas no curto e médio prazos, a **política fiscal** determina a solvência intertemporal do Estado soberano — e, em última instância, a própria viabilidade de longo prazo da moeda nacional.

### 2.3.1 A Restrição Orçamentária Intertemporal e a Equação Dinâmica da Dívida/PIB

A restrição orçamentária nominal do governo no período $t$ estabelece que a variação da dívida pública nominal ($B_t - B_{t-1}$) financia o déficit primário ($G_t - T_t$, onde $G_t$ são gastos não-financeiros e $T_t$ receitas tributárias) mais o serviço de juros sobre o estoque de dívida anterior ($i_t B_{t-1}$), descontada a receita de emissão monetária (**senhoriagem**, $\Delta M_t = M_t - M_{t-1}$):

$$B_t = (1 + i_t) B_{t-1} + (G_t - T_t) - \Delta M_t$$

Para analisar a sustentabilidade real sem o efeito da monetização (em regimes modernos com Banco Central independente, $\Delta M_t / (P_t Y_t) \approx 0$), dividimos ambos os lados pelo PIB nominal $P_t Y_t$. Definindo $b_t \equiv \frac{B_t}{P_t Y_t}$ como a razão **Dívida/PIB**, $s_t \equiv \frac{T_t - G_t}{P_t Y_t}$ como o **resultado primário/PIB** (positivo para superávit, negativo para déficit), $1 + \pi_t = \frac{P_t}{P_{t-1}}$ e $1 + g_t = \frac{Y_t}{Y_{t-1}}$, notamos que:

$$\frac{B_{t-1}}{P_t Y_t} = \frac{B_{t-1}}{P_{t-1} Y_{t-1}} \cdot \frac{P_{t-1}}{P_t} \cdot \frac{Y_{t-1}}{Y_t} = \frac{b_{t-1}}{(1 + \pi_t)(1 + g_t)}$$

Pela equação de Fisher exata, $\frac{1 + i_t}{1 + \pi_t} = 1 + r_t$, onde $r_t$ é a **taxa de juros real efetiva** paga sobre a dívida pública. Substituindo na restrição orçamentária, obtemos a equação fundamental das finanças públicas:

$$b_t = \left(\frac{1 + r_t}{1 + g_t}\right) b_{t-1} - s_t$$

Subtraindo $b_{t-1}$ de ambos os lados, chegamos à **Equação Dinâmica da Variação da Dívida/PIB**:

$$\Delta b_t \equiv b_t - b_{t-1} = \left(\frac{r_t - g_t}{1 + g_t}\right) b_{t-1} - s_t$$

Em aproximação de tempo contínuo (quando $g_t$ é pequeno), $\Delta b_t \approx (r_t - g_t) b_{t-1} - s_t$.

Iterando a equação da dívida para o futuro (com $1 + r_{t+j} > 0$ e $1 + g_{t+j} > 0$) e impondo a **Condição de Transversalidade (ou *No-Ponzi Game*)** — a exigência de que o valor presente da dívida no infinito convirja para zero, impedindo o governo de rolar indefinidamente juros com nova dívida sem respaldo fiscal quando $r > g$ — obtemos (sob previsão perfeita ou neutralidade ao risco; em economias estocásticas com aversão ao risco, descontado pelo núcleo estocástico de precificação) a **Restrição Orçamentária Intertemporal do Governo**:

$$b_{t-1} = \mathbb{E}_t \sum_{k=0}^{\infty} \left(\prod_{j=0}^{k} \frac{1 + g_{t+j}}{1 + r_{t+j}}\right) s_{t+k}$$

Em português direto: **um governo é solvente quando o valor presente de todos os seus superávits primários futuros esperados cobre o estoque atual da dívida pública**.

### 2.3.2 O Papel Crítico de $r - g$, Superávit Estabilizador e o Efeito Bola de Neve

A equação $\Delta b_t = \frac{r_t - g_t}{1 + g_t} b_{t-1} - s_t$ revela por que o diferencial **$(r - g)$** é o número mais vigiado por tesouros nacionais, agências de *rating* e gestores de fundos soberanos:

- **Superávit Primário Estabilizador ($s^*$):** Fixando $\Delta b_t = 0$, o resultado primário necessário apenas para *impedir* que a Dívida/PIB continue subindo é:

$$s^* = \left(\frac{r - g}{1 + g}\right) b_{t-1}$$

Considere um exemplo numérico representativo de uma economia emergente como o Brasil: com Dívida Bruta $b_{t-1} = 78\%$ do PIB, juro real médio $r = 6{,}0\%$ e crescimento real $g = 2{,}2\%$, o superávit primário estabilizador é:

$$s^* = \frac{0{,}060 - 0{,}022}{1{,}022} \times 0{,}78 \approx +2{,}90\% \text{ do PIB ao ano}$$

Se o governo, em vez disso, registrar um déficit primário de $s = -0{,}5\%$ do PIB, a dívida cresce $+3{,}40$ pontos percentuais do PIB **em um único ano**! Pior: o sistema contém um perigoso **mecanismo de retroalimentação não-linear** (*efeito bola de neve*). Quando $b_t$ ultrapassa limiares críticos percebidos pelo mercado (por exemplo, $85\%$–$90\%$ do PIB em emergentes), investidores passam a exigir um **prêmio de risco soberano crescente** ($\frac{\partial r_t}{\partial b_{t-1}} > 0$). O aumento de $r_t$ amplia ainda mais $(r_t - g_t)$, que faz $b_t$ acelerar ainda mais rápido, comprimindo o investimento privado e derrubando $g_t$ — um ciclo vicioso clássico de crise soberana.

No extremo oposto, **Olivier Blanchard (2019)**, em seu célebre discurso presidencial à *American Economic Association*, destacou que nas economias avançadas durante a década de 2010 prevaleceu o regime **$r < g$** (juros reais negativos ou próximos de zero abaixo do crescimento do PIB), o que permitia rolar dívidas elevadas sem superávits primários imediatos e com baixos custos fiscais. Contudo, a reversão estrutural dos juros globais após o choque inflacionário de 2022–2024 relembrou a advertência histórica de Mauro & Zhou (2021): regimes de $r < g$ raramente são permanentes, e quando $r$ salta repentinamente acima de $g$ sobre estoques de dívida superiores a $100\%$–$120\%$ do PIB (como nos EUA, França e Itália), a aritmética fiscal volta a impor restrições severas.

#### Exemplo Resolvido em Detalhe 2.4: Trajetória da Dívida/PIB em 5 Anos — Regime Favorável ($r < g$) vs. Bola de Neve Adversa ($r > g$)

Compare dois países que iniciam o Ano 0 com exatamente a **mesma Dívida Bruta $b_0 = 80{,}00\%$ do PIB** e executam exatamente o **mesmo déficit primário moderado de $s = -0{,}50\%$ do PIB ao ano** ($s_t = -0{,}005$). A única diferença reside no diferencial $(r - g)$ e na credibilidade soberana:

- **País A — Regime Favorável ($r < g$):** Juro real efetivo $r = 1{,}50\%$, crescimento real do PIB $g = 3{,}00\%$.
  - *Superávit primário estabilizador inicial ($s^*$):*

$$s_A^* = \frac{0{,}015 - 0{,}030}{1{,}030} \times 80{,}00\% = \frac{-0{,}015}{1{,}030} \times 80{,}00\% = \mathbf{-1{,}17\% \text{ do PIB}}$$

  Interpretação extraordinária: o País A pode rodar um **déficit primário** de até $1{,}17\%$ do PIB e sua dívida permanece estável! Como seu déficit efetivo é de apenas $-0{,}50\%$ (menos negativo que $-1{,}17\%$), a dívida **cai automaticamente todo ano**!
  - *Cálculo do Ano 1:*

$$b_1^A = \left(\frac{1{,}015}{1{,}030}\right) \times 80{,}00\% - (-0{,}50\%) = 78{,}83\% + 0{,}50\% = \mathbf{79{,}33\%}$$

- **País B — Regime Adverso com Prêmio de Risco Endógeno ($r > g$):** Juro real inicial $r_1 = 6{,}50\%$, crescimento real $g = 2{,}00\%$, e regra de mercado em que cada $+1{,}0$ p.p. de dívida acima do limiar crítico de $80\%$ adiciona $+15$ bps ao prêmio de risco soberano ($r_t = 6{,}50\% + 0{,}15\% \cdot \max(0,\, b_{t-1} - 80)$).
  - *Superávit primário estabilizador inicial ($s^*$):*

$$s_{B,1}^* = \frac{0{,}065 - 0{,}020}{1{,}020} \times 80{,}00\% = \frac{+0{,}045}{1{,}020} \times 80{,}00\% = \mathbf{+3{,}53\% \text{ do PIB}}$$

  - *Cálculo do Ano 1:*

$$b_1^B = \left(\frac{1{,}065}{1{,}020}\right) \times 80{,}00\% - (-0{,}50\%) = 83{,}53\% + 0{,}50\% = \mathbf{84{,}03\%}$$
  - *Cálculo do Ano 2 (Efeito Bola de Neve):* Como $b_1^B = 84{,}03\%$ superou o limiar em $+4{,}03$ p.p., o juro real sobe para $r_2 = 6{,}50\% + 0{,}15\% \times 4{,}03 = \mathbf{7{,}10\%}$! O superávit estabilizador salta para $s_{B,2}^* = \frac{0{,}0710 - 0{,}020}{1{,}020} \times 84{,}03\% = \mathbf{+4{,}20\%}$, e a dívida dispara para $b_2^B = \frac{1{,}0710}{1{,}020}(84{,}03\%) + 0{,}50\% = \mathbf{88{,}73\%}$!

A tabela a seguir expõe a divergência dramática ao longo de apenas **5 anos**:

| Ano ($t$) | **País A ($r=1{,}5\%, g=3{,}0\%$)** Dívida $b_t$ | $\Delta b_t$ | **País B ($r_t$ endógeno, $g=2{,}0\%$)** Juro Real $r_t$ | Superávit Estabilizador $s_t^*$ | Dívida $b_t$ | $\Delta b_t$ |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$t = 0$** | $80{,}00\%$ | — | $6{,}50\%$ | $+3{,}53\%$ | $80{,}00\%$ | — |
| **$t = 1$** | $79{,}33\%$ | $-0{,}67$ p.p. | $6{,}50\%$ | $+3{,}53\%$ | $84{,}03\%$ | $+4{,}03$ p.p. |
| **$t = 2$** | $78{,}68\%$ | $-0{,}65$ p.p. | $7{,}10\%$ | $+4{,}20\%$ | $88{,}73\%$ | $+4{,}70$ p.p. |
| **$t = 3$** | $78{,}03\%$ | $-0{,}65$ p.p. | $7{,}85\%$ | $+5{,}09\%$ | $94{,}32\%$ | $+5{,}59$ p.p. |
| **$t = 4$** | $77{,}40\%$ | $-0{,}63$ p.p. | $8{,}60\%$ | $+6{,}10\%$ | $100{,}92\%$ | $+6{,}60$ p.p. |
| **$t = 5$** | **$76{,}77\%$** | $-0{,}63$ p.p. | **$9{,}65\%$** | **$+7{,}57\%$** | **$108{,}99\%$** | **$+8{,}07$ p.p.** |

**Lição Estratégica Brutal:** Com o **mesmo ponto de partida ($80\%$)** e o **mesmo déficit primário ($-0{,}50\%$)**, em apenas cinco anos o País A recua confortavelmente para **$76{,}77\%$** enquanto o País B explode quase $+29$ pontos percentuais do PIB para **$108{,}99\%$**! Mais grave ainda: no Ano 0, um ajuste fiscal crível que entregasse superávit de $+3{,}53\%$ estabilizaria a dívida do País B; ao adiar o ajuste por 5 anos, o esforço primário necessário para apenas *estancar* a dívida dobrou para **impossíveis $+7{,}57\%$ do PIB ao ano** — provando matematicamente por que **adiar ajustes fiscais sob $r > g$ é exponencialmente destrutivo**.

### 2.3.3 Equivalência Ricardiana (Ricardo–Barro) e seus Limites Empíricos

Quando o governo reduz impostos hoje financiando o corte com emissão de dívida pública (mantendo inalterada a trajetória de gastos $G_t$), isso estimula o consumo agregado e a demanda no curto prazo?

A visão keynesiana tradicional responde **sim** (multiplicador tributário positivo). Em 1974, **Robert J. Barro** resgatou e formalizou uma intuição original de David Ricardo (1820) no artigo *Are Government Bonds Net Wealth?*, demonstrando a proposição da **Equivalência Ricardiana**:

> **Teorema da Equivalência Ricardiana:** Sob hipóteses ideais, para uma dada trajetória de gastos públicos $\{G_t\}$, a escolha entre financiar o Estado via impostos correntes ou via emissão de dívida pública é **neutra** para o consumo agregado, para a taxa de juros real e para o produto.

A intuição lógica é impecável: um corte de impostos de R\$ 100 bilhões hoje financiado por títulos públicos significa, pela Restrição Orçamentária Intertemporal, que o governo precisará elevar impostos futuros em exatamente R\$ 100 bilhões em valor presente para resgatar os títulos. Famílias perfeitamente racionais e altruístas em relação aos seus descendentes (dinastias de horizonte infinito) percebem que sua riqueza permanente **não aumentou**; logo, poupam integralmente o corte tributário (comprando os títulos públicos) para pagar os impostos futuros. A queda da poupança pública é compensada em $1:1$ pelo aumento da poupança privada, mantendo a poupança nacional inalterada.

Por que, na prática empírica, a Equivalência Ricardiana falha parcialmente (com compensação parcial típica de $30\%$ a $50\%$, e não $100\%$)? Porque cinco hipóteses críticas são violadas no mundo real:
1. **Restrições de Liquidez e Agentes *Hand-to-Mouth*:** Famílias sem acesso a crédito barato (como nos modelos HANK) consomem grande fração de qualquer alívio tributário imediato.
2. **Horizontes Finitos (Blanchard–Yaari):** Contribuintes vivos hoje sem altruísmo dinástico pleno transferem a conta tributária para gerações futuras ainda não nascidas.
3. **Impostos Distorcivos:** Na realidade, tributos não são *lump-sum* (montante fixo); eles incidem sobre trabalho, consumo e capital, alterando preços relativos e incentivos marginais (teoria da suavização tributária de Barro, 1979).
4. **Incerteza sobre a Renda Futura:** Transferências fiscais atuais reduzem o risco idiossincrático de renda, diminuindo a necessidade de poupança precaucional.
5. **Miopia Comportamental:** Parte dos agentes subestima o passivo tributário implícito em déficits públicos correntes.

### 2.3.4 Aritmética Monetarista Desagradável, FTPL e Dominância Fiscal

O que acontece quando o Banco Central tenta combater a inflação, mas o Tesouro se recusa a ajustar as contas públicas? Três contribuições seminais iluminam essa colisão entre política fiscal e monetária:

1. **"Aritmética Monetarista Desagradável" (*Some Unpleasant Monetarist Arithmetic*, Sargent & Wallace, 1981):** Em um regime de **dominância fiscal**, a autoridade fiscal fixa exogenamente uma trajetória de déficits primários incompatível com a solvência da dívida sob limites de absorção de títulos pelo setor privado. Se o Banco Central tenta segurar a inflação hoje apertando a moeda e emitindo mais dívida a juros reais altos ($r > g$), a dívida pública cresce mais depressa. No futuro, quando o mercado atingir o limite de absorção de títulos, o Banco Central será **forçado a monetizar a dívida** (gerar senhoriagem e inflação ainda mais alta). Pior ainda: se os agentes têm expectativas racionais e antecipam essa monetização futura, **um aperto monetário hoje pode elevar a inflação já no presente**!
2. **Teoria Fiscal do Nível de Preços (*Fiscal Theory of the Price Level* — FTPL; Leeper, 1991; Sims, 1994; Woodford, 1995; Cochrane, 2023):** Em seu tratado *The Fiscal Theory of the Price Level* (2023), John Cochrane reinterpreta a restrição orçamentária intertemporal não como uma restrição contábil que o governo sempre obedece, mas como uma **equação de equilíbrio que determina o nível de preços $P_t$** (onde $B_{t-1}^{\text{face}} \equiv (1+i_{t-1}) B_{t-1}$ denota o valor de face nominal da dívida de um período vencendo em $t$):

$$\frac{B_{t-1}^{\text{face}}}{P_t} = \mathbb{E}_t \sum_{j=0}^{\infty} \beta^j s_{t+j}$$

A dívida pública nominal $B_{t-1}^{\text{face}}$ funciona como uma "ação" (*equity*) sobre os superávits primários futuros do governo! Se o governo anuncia déficits permanentes (queda do lado direito) sem promessa crível de superávits futuros (política fiscal "ativa") e o Banco Central não força um ajuste fiscal (política monetária "passiva"), o mercado equilibra a equação de um único modo: **o nível de preços $P_t$ salta imediatamente para corroer o valor real da dívida $B_{t-1}^{\text{face}}/P_t$** até igualá-lo ao valor presente dos superávits! (Em presença de **dívida de longa maturidade**, como demonstra Cochrane, parte do choque é absorvida imediatamente pela queda do preço de mercado dos títulos longos $Q_t$, distribuindo o surto inflacionário ao longo dos anos seguintes em vez de concentrá-lo todo em um único trimestre.) Sob essa lente, a onda inflacionária global de 2021–2023 é amplamente explicada pelos trilhões de dólares em estímulos fiscais não financiados por impostos futuros durante a pandemia.
3. **Dominância Fiscal em Economias Emergentes (Olivier Blanchard, 2004):** Analisando o episódio brasileiro de 2002–2003 (quando a dívida pública estava fortemente indexada à Selic e ao dólar), Blanchard formalizou um mecanismo devastador para países emergentes com alta dívida e baixa credibilidade fiscal: quando o Banco Central eleva a taxa de juros $i_t$ para conter a inflação, o serviço da dívida pública dispara imediatamente, **elevando a probabilidade de calote percebida pelos investidores estrangeiros**. Em vez de atrair capital e apreciar o câmbio (canal tradicional), a alta de juros provoca **fuga de capitais e depreciação cambial**, que — via *pass-through* — **aumenta ainda mais a inflação**! Quando uma economia cruza a fronteira da Dominância Fiscal, a política monetária perde tração e o único antídoto eficaz passa a ser uma âncora fiscal crível.

#### Exemplo Resolvido em Detalhe 2.5: Simulação Numérica da Dominância Fiscal de Blanchard — Quando Subir a Selic Sobe a Inflação!

Formalizemos o mecanismo de Blanchard (2004) em uma condição estilizada de paridade de juros ajustada pelo risco soberano de calote ($\theta \in [0, 1)$, fração esperada de *default* / *haircut* sobre a dívida pública):
$$(1 - \theta)\,(1 + i_d) = (1 + i_f)\,\frac{\mathbb{E}[E_1]}{E_0} \implies E_0 = \frac{(1 + i_f)\,\mathbb{E}[E_1]}{(1 - \theta)\,(1 + i_d)}$$
Observe o denominador **$(1 - \theta)(1 + i_d)$**, que mede o **retorno esperado bruto ajustado pelo risco de calote** de aplicar na moeda local. A taxa de juros nominal inicial é $i_d = 11{,}00\%$, a taxa americana é $i_f = 4{,}00\%$, a expectativa de longo prazo é $\mathbb{E}[E_1] = \text{R\$}\,5{,}25/\text{US\$}$, a probabilidade inicial de perda soberana é $\theta_0 = 1{,}63\%$ (implicando $(1 - 0{,}0163)(1{,}11) = 1{,}0919$, logo $E_0 = \frac{1{,}04 \times 5{,}25}{1{,}0919} = \mathbf{\text{R\$}\,5{,}00/\text{US\$}}$). O país possui dívida bruta de $b = 90\%$ do PIB com **$60\%$ indexada à taxa básica (LFTs)** e *pass-through* cambial de $0{,}15$ (cada $+10\%$ de depreciação eleva o IPCA em $+1{,}50$ p.p.).

Diante de uma pressão inflacionária, o Banco Central **eleva a taxa básica em $+3{,}00$ p.p.** (de $11{,}00\%$ para **$14{,}00\%$**). Compare os dois regimes:

1. **Regime Normal (Âncora Fiscal Crível — Baixa Sensibilidade do Risco de Calote):**
   - O custo adicional imediato de juros sobre a parcela pós-fixada ($0{,}60 \times 90\% \times 3{,}0\% = +1{,}62\%$ do PIB) é percebido pelo mercado como temporário e coberto por superávits primários futuros. A probabilidade de perda soberana $\theta$ sobe minimamente de $1{,}63\%$ para **$1{,}90\%$** ($+0{,}27$ p.p.).
   - *Novo retorno esperado ajustado pelo risco:* $(1 - 0{,}0190)(1{,}14) = \mathbf{1{,}1183} > 1{,}0919$ (**subiu!**).
   - *Novo câmbio de equilíbrio:* $E_0^{\text{Normal}} = \frac{1{,}04 \times 5{,}25}{1{,}1183} = \mathbf{\text{R\$}\,4{,}88/\text{US\$}}$ (**apreciação cambial de $-2{,}4\%$**!).
   - *Impacto sobre a inflação (canal cambial):* $0{,}15 \times (-2{,}4\%) = \mathbf{-0{,}36\text{ p.p.}}$ (além do desaquecimento da demanda interna). **A política monetária funciona normalmente.**
2. **Regime de Dominância Fiscal (Déficit Primário Sem Âncora — Alta Sensibilidade de $\theta$):**
   - O mercado percebe que o acréscimo imediato de $+1{,}62\%$ do PIB na conta de juros (somado ao aumento no rolamento de prefixados) torna a dívida explosiva sem corte de gastos. A percepção de perda esperada soberana salta de $1{,}63\%$ para **$12{,}00\%$** (equivalente a uma abertura dramática do CDS de 5 anos).
   - *Novo retorno esperado ajustado pelo risco:* $(1 - 0{,}1200)(1{,}14) = \mathbf{1{,}0032} < 1{,}0919$ (**CAIU drasticamente apesar da Selic a $14\%$!**).
   - *Novo câmbio de equilíbrio:* Como o retorno ajustado pelo risco caiu abaixo do necessário, ocorre **fuga de capitais** e o dólar dispara para:

$$E_0^{\text{Dom.Fiscal}} = \frac{1{,}04 \times 5{,}25}{1{,}0032} = \mathbf{\text{R\$}\,5{,}44/\text{US\$}} \quad (\mathbf{+8{,}8\%\text{ de depreciação cambial!}})$$
   - *Impacto perverso sobre a inflação:* Via *pass-through* cambial ($0{,}15 \times +8{,}8\%$), a inflação **SOBE $+1{,}32$ p.p.** exatamente em resposta à alta de juros! Se o BC tentar reagir subindo a Selic para $17\%$, realimenta ainda mais a crise soberana e a inflação.

Algebricamente, a fronteira matemática da Dominância Fiscal ocorre no exato ponto em que a elasticidade do fator de sobrevivência soberana $(1 - \theta)$ em relação aos juros supera $1$:
$$\frac{\partial \big[(1 - \theta)(1 + i_d)\big]}{\partial i_d} < 0 \iff \frac{\partial \theta}{\partial i_d} > \frac{1 - \theta}{1 + i_d}$$

> [!WARNING]
> **Onde 90% dos Analistas Erram em Sustentabilidade Fiscal e Dívida Pública:**
> 1. **A Falácia de que "Dívida em Moeda Própria Nunca Dá Calote":** Tecnicamente, um Estado soberano com moeda fiduciária própria pode sempre imprimir moeda para honrar o valor nominal de face da dívida. Economicamente, porém, isso constitui um **calote real via inflação e depreciação cambial** (exatamente o mecanismo da FTPL de Cochrane!) que destrói o poder de compra dos detentores de títulos e implode a moeda nacional — como atestam Argentina, Turquia e Venezuela.
> 2. **Ilusão do Déficit Nominal sob Inflação Elevada:** Se a inflação sobe de $3\%$ para $10\%$, o juro nominal sobre a dívida sobe $+7$ p.p., fazendo o **déficit nominal** disparar em $+5{,}6\%$ do PIB (para uma dívida de $80\%$), *mesmo que o juro real e a razão Dívida/PIB não tenham mudado um milímetro*! Por isso, comparações rigorosas de trajetória soberana usam sempre a **equação real $(r - g)/(1+g)$** e o resultado primário $s_t$.
> 3. **Confundir Solvência de Longo Prazo com Liquidez de Rolagem:** Um país solvente (com $r \approx g$ e ativos estatais) pode sofrer uma crise aguda se concentrar $35\%$ de sua dívida vencendo nos próximos 12 meses sem Colchão de Liquidez — motivo pelo qual o PAF (Seção 2.4.2) é tão decisivo quanto o superávit primário.

---

## 2.4 Política Fiscal Operacional, Gestão da Dívida Soberana (PAF/Tesouro), Jogo Fiscal-Monetário de Leeper e Fragmentação Geoeconômica

Na teoria pura de livro-texto, a política fiscal reduz-se a um escalar $s_t$ na equação da dívida. Na cadeira do **Secretário do Ministério da Fazenda** e do **Secretário do Tesouro Nacional**, porém, evitar uma crise de solvência e ancorar a curva de juros longa exige dominar quatro engrenagens operacionais concretas: (i) o desenho legal das **regras fiscais** e a **rigidez orçamentária**; (ii) a **gestão ativa da composição e liquidez da dívida soberana (PAF)**; (iii) o equilíbrio estratégico entre Tesouro e Banco Central (**Regimes de Leeper**); e (iv) a blindagem macroeconômica contra **choques geoeconômicos e tarifários** na economia global de 2025–2026.

---

### 2.4.1 Engenharia Institucional do Arcabouço Fiscal Brasileiro (LC nº 200/2023), Rigidez Orçamentária e Estabilização da DBGG

Após o esgotamento do Teto de Gastos original (EC 95/2016, que congelava a despesa real em $0\%$ a.a. mas sofreu sucessivas exceções constitucionais entre 2020 e 2022), o Brasil aprovou o **Regime Fiscal Sustentável** — conhecido como **Novo Arcabouço Fiscal** — por meio da **Lei Complementar nº 200/2023**. Sua arquitetura busca combinar **âncora de solvência de médio prazo** com **flexibilidade contracíclica**, operando sobre quatro engrenagens simultâneas:

1. **Regra de Crescimento Real da Despesa Primária com Gatilho ($70\% \to 50\%$):** O limite de expansão real das despesas primárias federais no exercício $t$ é fixado em **$70\%$ do crescimento real da receita primária** apurada no período anterior ($t-1$). Caso o governo **descumpra a meta de resultado primário** (abaixo do piso da banda de tolerância), dispara-se automaticamente um **gatilho corretivo** que comprime o multiplicador para **$50\%$** no exercício subsequente, acompanhado de vedações legais a reajustes reais de despesas de pessoal e criação de novos gastos obrigatórios.
2. **Banda Anticíclica de $0{,}6\%$ a $2{,}5\%$ a.a. acima do IPCA:** Para evitar tanto a prociclicidade excessiva em *booms* de commodities quanto um colapso de serviços públicos em recessões severas, o crescimento real da despesa primária fica estritamente confinado ao intervalo:
   $$g_{G,t}^{\text{real}} = \min\!\Big(2{,}5\%,\; \max\!\big(0{,}6\%,\; \gamma_t \cdot g_{R,t-1}^{\text{real}}\big)\Big), \qquad \gamma_t = \begin{cases} 0{,}70 & \text{se } s_{t-1} \ge s_{t-1}^{\text{meta}} - 0{,}25\text{ p.p.} \\ 0{,}50 & \text{se } s_{t-1} < s_{t-1}^{\text{meta}} - 0{,}25\text{ p.p.} \end{cases}$$
3. **Meta Anual de Resultado Primário na LDO com Banda de Tolerância ($\pm 0{,}25$ p.p. do PIB):** A Lei de Diretrizes Orçamentárias define uma trajetória plurianual de metas de superávit primário com banda de $\pm 0{,}25\%$ do PIB para absorver volatilidade cíclica. Se o superávit exceder o teto da banda ($+0{,}25$ p.p.), parte do excedente (até $70\%$, respeitado um teto em % do PIB) pode financiar investimentos públicos extras no ano seguinte.
4. **Piso de Investimentos Públicos:** A LC 200/2023 protege a formação de capital público estabelecendo um piso mínimo de investimentos (aproximadamente $0{,}6\%$ do PIB, corrigido anualmente pelo IPCA), impedindo que todo o ajuste fiscal recaia sobre obras de infraestrutura como ocorreu na década de 2010.

#### O Dilema Real da Rigidez Orçamentária: Obrigatórias vs. Discricionárias
Do ponto de vista estritamente aritmético, uma regra que limita a despesa a $70\%$ do crescimento da receita deveria, ao longo de poucos anos, converter déficits em superávits primários robustos e estabilizar a Dívida Bruta do Governo Geral (DBGG). **Por que, então, o mercado financeiro monitora o Arcabouço com tanta apreensão em 2025–2026?** A resposta está na **anatomia estrutural do Orçamento Federal**:

- Mais de **$90\%$ da despesa primária federal brasileira é obrigatória** (Previdência/RGPS, BPC/LOAS, abono salarial, folha de ativos/inativos e os pisos constitucionais de Saúde e Educação vinculados à Receita Corrente Líquida / RLI).
- Impulsionadas pelo envelhecimento demográfico (Seção 1.6.2) e pela política de valorização real do salário mínimo (que indexa diretamente benefícios previdenciários e assistenciais), essas despesas obrigatórias tendem a crescer organicamente a **$3{,}0\%$ a $3{,}5\%$ reais ao ano** — ou seja, **acima do teto global de $2{,}5\%$**!
- Como a soma $\text{Despesa Total} = \text{Obrigatórias} + \text{Piso Investimento} + \text{Discricionárias}$ está limitada ao teto global, qualquer crescimento das obrigatórias acima de $2{,}5\%$ (ou acima de $0{,}6\%$ quando o gatilho de $50\%$ é acionado!) **comprime exponencialmente as despesas discricionárias** (custeio de ministérios, universidades federais, emissão de passaportes, fiscalização). Se não houver reformas estruturais nos indexadores das obrigatórias, o orçamento converge matematicamente para um **risco de paralisação administrativa (*shutdown*)** — exatamente o que demonstramos no Módulo 4A do script Python (onde as discricionárias colapsam para terreno negativo em 2029 se $g_{\text{obrig}} = 3{,}0\%$ sob choque de receita).
- O mercado antecipa esse conflito: se o teto parecer politicamente inviável de cumprir sem estrangular a máquina pública, investidores passam a precificar **exceções extrateto (*waivers*) ou mudança da regra**, elevando a curva de juros real $r_t$ e ampliando a exigência de superávit estabilizador $s^* = \frac{r - g}{1 + g} b_{t-1}$!

---

### 2.4.2 Gestão Ativa da Dívida Pública Soberana (Tesouro Nacional / PAF 2025–2026)

Enquanto a Secretaria de Política Econômica (SPE) e a Secretaria do Orçamento Federal (SOF) lutam pelo resultado primário $s_t$, cabe à **Secretaria do Tesouro Nacional (STN)** executar o **Plano Anual de Financiamento (PAF)** — administrando uma carteira soberana (Dívida Pública Federal — DPF) superior a **R\$ 7,5 trilhões** em 2025–2026 com o mandato formal de *"suprir de forma eficiente as necessidades de financiamento ao menor custo de longo prazo, respeitando níveis prudentes de risco"*.

Essa gestão envolve um ***trade-off* dinâmico clássico de finanças soberanas entre custo esperado e perfil de risco** na composição de quatro grandes famílias de títulos:

| Classe de Título (DPF) | Indexador Principal | Risco Dominante para o Tesouro | Papel Estratégico no PAF e Efeito Macroeconômico |
| :--- | :--- | :--- | :--- |
| **LFT** *(Letra Financeira do Tesouro)* | **Taxa Selic** (pós-fixada diária) | **Risco de Juros / Repasse Instantâneo (100%):** cada $+100$ bps na Selic eleva o custo anual imediatamente sobre todo o estoque. | Alta liquidez e refúgio em crises (*duration* quase zero); porém, excesso de LFT ($>40\%\text{–}48\%$ da DPF) **trava o canal de riqueza da política monetária** (altas da Selic não causam perdas de marcação a mercado nos detentores!) e aproxima a economia da dominância fiscal. |
| **LTN / NTN-F** *(Prefixados)* | **Taxa Nominal Fixa** (sem indexação) | **Risco de Refinanciamento (Rolagem):** prazos médios menores elevam o volume vincendo em 12 meses; caro emitir com juros longos estressados. | Dá previsibilidade nominal absoluta ao serviço da dívida, restaura o canal de riqueza da política monetária e ancora a estrutura a termo nominal de juros. |
| **NTN-B** *(Tesouro IPCA+)* | **IPCA + Cupom Real** | **Risco de Inflação:** choques no IPCA corrigem instantaneamente o Valor Nominal Atualizado (VNA) de 100% do estoque. | **Principal vetor de alongamento de prazo** (vencimentos até 2055–2065, absorvidos por fundos de pensão e seguradoras) e instrumento de credibilidade anti-inflacionária (elimina o incentivo de corroer a dívida via inflação surpresa). |
| **Títulos Cambiais / Externos** | **US\$ / EUR** | **Risco Cambial (3ª Geração):** depreciação de $+30\%$ eleva o estoque em R\$ instantaneamente. | Mantida estruturalmente baixa ($\approx 4\%\text{–}5\%$ da DPF no Brasil) apenas para manter *benchmarks* soberanos no mercado externo sem expor o Tesouro a *Sudden Stops*. |

#### Os Três Indicadores-Chave da Mesa de Operações do Tesouro
Em dias de estresse de mercado, o Secretário do Tesouro acompanha três indicadores de sobrevivência definidos anualmente nas bandas do PAF:

1. **Percentual Vincendo em 12 Meses e Prazo Médio:** Manter os vencimentos de curto prazo idealmente abaixo de **$20\%$ da DPF** (e o prazo médio acima de $4{,}2\text{–}4{,}5$ anos) reduz drasticamente a vulnerabilidade a janelas fechadas de mercado.
2. **Colchão de Liquidez (*Liquidity Buffer*):** É o caixa dedicado exclusivamente ao pagamento de vencimentos da dívida pública depositado na Conta Única do Tesouro no Banco Central (tipicamente mantido entre R\$ 900 bilhões e R\$ 1,1 trilhão em 2025–2026, equivalente a **$6$ a $10+$ meses de vencimentos integrais**). A existência de um colchão robusto transforma a psicologia dos leilões semanais: investidores sabem que, se exigirem taxas abusivas em um episódio de pânico, o Tesouro pode simplesmente **reduzir o volume ofertado, cancelar leilões de títulos longos ou realizar leilões extraordinários de compra/troca**, esperando a tempestade passar sem risco de inadimplência técnica!
3. **Efeito Perverso da Alta Participação de LFTs sob Juros Elevados:** Como demonstraremos quantitativamente no Módulo 4B do código Python, em uma DPF de R\$ 7,5 trilhões com $48\%$ em LFTs (perfil estressado), um choque de $+300$ bps na Selic custa **+R\$ 133 bilhões (+1,07% do PIB) em apenas 12 meses**, contra **+R\$ 84 bilhões (+0,67% do PIB)** em uma carteira alongada com $25\%$ de LFTs — uma diferença de quase **R\$ 50 bilhões por ano** de oxigênio fiscal!

---

### 2.4.3 O Jogo Fiscal–Monetário de Eric Leeper (1991): Regimes Ativo e Passivo

Em um artigo clássico que unificou a teoria da Regra de Taylor com a Teoria Fiscal do Nível de Preços, **Eric M. Leeper (1991)** demonstrou que a estabilidade macroeconômica não depende apenas da regra do Banco Central isolada nem da regra fiscal isolada, mas da **combinação estratégica entre ambas**.

Considere regras lineares estilizadas para as duas autoridades:
- **Autoridade Monetária:** $i_t = \bar{i} + \alpha_\pi (\pi_t - \pi^*)$
  - **Ativa (AM):** $|\alpha_\pi| > 1$ — respeita o Princípio de Taylor, perseguindo a meta de inflação independentemente do impacto sobre o custo da dívida.
  - **Passiva (PM):** $|\alpha_\pi| < 1$ — acomoda choques inflacionários, evitando subir o juro real para não agravar a despesa financeira do Tesouro.
- **Autoridade Fiscal:** $s_t = \bar{s} + \gamma_b (b_{t-1} - \bar{b})$
  - **Passiva (PF):** $\gamma_b > \frac{r - g}{1 + g} \approx r - g$ (e $\gamma_b < \frac{2+r+g}{1+g}$ em tempo discreto) — o Tesouro (e o Congresso) ajustam o superávit primário sempre que a razão Dívida/PIB sobe, garantindo passivamente a solvência intertemporal.
  - **Ativa (AF):** $\gamma_b \le \frac{r - g}{1 + g} \approx r - g$ — o Tesouro fixa déficits primários de forma exógena (por pressão política ou rigidez constitucional), ignorando o crescimento da dívida.

A interação dessas quatro combinações define a famosa **Matriz de Regimes de Leeper (1991)**:

| Política Monetária \ Política Fiscal | **Fiscal Passiva (PF: $\gamma_b > r - g$)** *(Arcabouço Crível / Solvência Garantida)* | **Fiscal Ativa (AF: $\gamma_b \le r - g$)** *(Déficit Exógeno sem Ajuste)* |
| :--- | :--- | :--- |
| **Monetária Ativa (AM: $\alpha_\pi > 1$)** *(Princípio de Taylor / BC Independente)* | **REGIME M (Monetarista / Ricardiano):** **Equilíbrio único e estável.** O BC ancora a inflação na meta; o Tesouro estabiliza a dívida. É o padrão-ouro das economias bem-sucedidas. | **COLISÃO AM/AF (*Game of Chicken*):** **Inexistência de equilíbrio estacionário — DÍVIDA EXPLOSIVA!** Juro real alto do BC sobre déficit fiscal sem ajuste gera bola de neve $(r-g)b$ até que uma autoridade capitule. |
| **Monetária Passiva (PM: $\alpha_\pi < 1$)** *(BC Acomodativo / Capturado)* | **INDETERMINÂNCIA (PM/PF):** **Múltiplos equilíbrios (*sunspots*).** Nenhuma autoridade ancora o nível de preços; inflação flutua erraticamente com crenças auto-realizáveis. | **REGIME F (Fiscal / FTPL):** **Equilíbrio único, mas inflacionário.** O Tesouro determina o nível de preços $P_t$ via erosão real da dívida; o BC passivamente valida a inflação fiscal. |

```mermaid
flowchart TD
    JOGO["Interação Estratégica: Banco Central × Ministério da Fazenda (Leeper, 1991)"] --> AMPF["AM + PF: Equilíbrio Único Estável (Metas de Inflação + Solvência Fiscal)"]
    JOGO --> PMAF["PM + AF: Regime FTPL (Inflação Corrói Dívida Real; BC Passivo)"]
    JOGO --> PMPF["PM + PF: Indeterminância (Manchas Solares e Volatilidade Nominal)"]
    JOGO --> AMAF["AM + AF: Game of Chicken (Dívida Explode via r − g até Capitulação)"]
    AMAF -->|"Ajuste Fiscal Crível (Congresso/Fazenda)"| AMPF
    AMAF -->|"Perda de Autonomia do BC (Dominância Fiscal)"| PMAF
```

> [!CAUTION]
> **O Alerta Máximo da Combinação Ativa–Ativa (AM/AF):** O maior risco macroeconômico de democracias com bancos centrais independentes e orçamentos altamente rígidos (caso de EUA, França e Brasil em episódios de 2024–2026) é deslizar para o quadrante **AM/AF**. Nele, o Banco Central faz exatamente seu dever técnico mantendo juros reais elevados para conter a inflação aquecida pelo impulso fiscal, enquanto o sistema político resiste em cortar gastos obrigatórios. Como a matemática de Leeper prova que **AM/AF não admite equilíbrio estacionário**, o mercado precifica um prêmio crescente na curva longa apostando em *quem vai piscar primeiro*: se o mercado temer que o Banco Central capitulará no futuro (transição para PM/AF), as expectativas de inflação desancoram **hoje mesmo**!

---

### 2.4.4 Geoeconomia e Choques Tarifários (2025–2026): Fragmentação de Cadeias, Câmbio Real e Inflação

Entre 1990 e 2019, a macroeconomia global operou sob um vento de cauda desinflacionário permanente: a integração da China e do Leste Europeu às cadeias produtivas globais derrubou o preço relativo dos bens manufaturados, achatou a Curva de Phillips e permitiu juros neutros baixos. Em **2025–2026**, esse regime sofreu uma inflexão histórica com a escalada de **tarifas comerciais generalizadas, políticas industriais protecionistas, sanções tecnológicas e fragmentação geoeconômica** (*friend-shoring* e *de-risking*).

Nos modelos formais deste capítulo, um **choque tarifário amplo** propaga-se por três canais simultâneos:

1. **Choque Negativo de Oferta na NKPC ($u_t > 0$ e Queda de $Y_t^*$):** Tarifas sobre insumos intermediários e bens finais elevam diretamente o custo marginal das firmas ($\widehat{mc}_t \uparrow$) e forçam a relocalização de fábricas para geografias de custo mais elevado, reduzindo a PTF global. A Curva de Phillips desloca-se para cima e a Coincidência Divina se rompe: os bancos centrais enfrentam um choque **estagflacionário** (inflação mais alta com menor crescimento real). Mesmo que uma tarifa pontual seja teoricamente um choque *de nível de preços* (e não de inflação contínua), quando ocorre com expectativas sensíveis e retaliações em cascata, ela gera efeitos secundários (*second-round effects*) sobre serviços e salários, mantendo as taxas de juros globais (*Fed Funds* e Treasuries de 10 anos) em patamares estruturalmente mais altos.
2. **Apreciação Cambial do País Tarifador e Simetria de Lerner:** Contrariando a intuição ingênua de que tarifas simplesmente "encolhem importações e zeram o déficit comercial", a teoria de economia aberta (Seção 2.5) mostra que, mantendo constante a poupança doméstica menos investimento ($S - I$), a imposição unilateral de tarifas reduz a demanda por moeda estrangeira e **aprecia a taxa de câmbio real do país que impõe a tarifa** — amortecendo parte do repasse inflacionário doméstico, mas **penalizando a competitividade de suas próprias exportações** (o clássico **Teorema da Simetria de Lerner**: uma tarifa sobre importações equivale economicamente a um imposto sobre exportações!).
3. **Efeitos Assimétricos sobre Economias Emergentes e o Brasil:** Para economias emergentes exportadoras de *commodities* e alimentos, a fragmentação geoeconômica cria uma dualidade crítica: (i) pelo canal financeiro, juros americanos mais altos e aversão global ao risco pressionam o câmbio e o custo de financiamento soberano; (ii) pelo canal comercial, a retaliação entre grandes blocos redireciona demanda global (por exemplo, redirecionamento de compras chinesas de grãos, proteínas e minérios para a América do Sul), mas eleva o risco de *dumping* de excedentes manufatureiros asiáticos no mercado interno.

---

### 2.4.5 Playbook do Secretário do Ministério da Fazenda em Crise de Credibilidade Fiscal

Quando expectativas de inflação desancoram, o dólar dispara e os juros reais de 10 anos (NTN-B / Treasuries) rompem patamares de estresse, discursos otimistas pioram a crise. A experiência prática de estabilização soberana consolida um **Playbook de 6 Passos** para reancorar a curva DI longa e preservar a solvência:

1. **Ler o Termômetro Certo em Tempo Real:** Não olhar apenas o juro *overnight* (Selic) ou o PIB do trimestre passado; monitorar diariamente a **curva de juros longa (DI 5–10 anos e NTN-B 2035/2050)**, a **inflação implícita (*breakeven*)**, o **CDS soberano 5 anos** e a razão *bid-to-cover* nos leilões do Tesouro. Uma inclinação acentuada da curva (*bear steepening*) com depreciação cambial simultânea é o sinal inequívoco de prêmio de risco fiscal.
2. **Acionar a Blindagem de Liquidez do Tesouro (Uso Cirúrgico do PAF):** Reduzir imediatamente a oferta de títulos prefixados longos nos momentos de iliquidez aguda, realizar **leilões extraordinários de compra/troca de títulos longos** (aliviando a marcação a mercado das mesas bancárias) e sinalizar a força do **Colchão de Liquidez** (meses de vencimentos cobertos em caixa) para eliminar qualquer pânico de risco de rolagem (*rollover crisis*).
3. **Sair do Quadrante AM/AF com Medidas Permanentes no Lado do Gasto:** O mercado financeiro distingue instantaneamente *receita extraordinária única* (que não altera o valor presente dos superávits futuros na equação da dívida!) de **contenção permanente de despesas obrigatórias** (que reduz o crescimento estrutural de $G_t$ por décadas). Reancorar expectativas exige reformas verificáveis que contenham o crescimento vegetativo das obrigatórias dentro do limite da LC 200/2023 e fechem brechas extrateto.
4. **Blindar Publicamente a Autonomia do Banco Central:** Qualquer ruído político questionando a independência do BC (LC 179/2021) ou a meta de inflação eleva instantaneamente a probabilidade percebida de transição para o regime PM/AF (FTPL), fazendo a curva longa abrir e encarecendo o próprio refinanciamento do Tesouro em dezenas de bilhões de reais. Coordenação técnica intensa a portas fechadas; respeito institucional absoluto em público.
5. **Executar Bloqueios e Contingenciamentos com Transparência Radical:** Nos Relatórios Bimestrais de Avaliação de Receitas e Despesas, adotar premissas conservadoras de arrecadação e executar tempestivamente os bloqueios legais exigidos pelo Arcabouço Fiscal. A credibilidade nasce do cumprimento previsível da regra *especialmente quando ela dói*.
6. **Construir a Ponte Estrutural para Elevar $g$ e Reduzir $r - g$:** Simultaneamente ao ajuste fiscal de curto prazo, liderar no Congresso a agenda microeconômica pró-PTF (implementação limpa da Reforma Tributária sobre o consumo, revisão periódica de gastos tributários/subsídios ineficientes, segurança jurídica em concessões e agenda verde/SBCE). Ao comprimir o prêmio de risco soberano ($r \downarrow$) e elevar o PIB potencial ($g \uparrow$), o diferencial $(r - g)$ fecha-se pelos dois lados — transformando o círculo vicioso da bola de neve em círculo virtuoso de queda da Dívida/PIB.

---

## 2.5 Macroeconomia Aberta e Taxas de Câmbio (Obstfeld-Rogoff & Mundell-Fleming)

Nenhuma economia relevante opera como uma ilha fechada. A interação com o resto do mundo ocorre simultaneamente pelos fluxos de comércio de bens e serviços e pelos fluxos financeiros globais — sistematizados na obra canônica *Foundations of International Macroeconomics* de **Maurice Obstfeld e Kenneth Rogoff (1996)** e no modelo seminal de **Robert Mundell (1963, Nobel 1999) e Marcus Fleming (1962)**.

### 2.5.1 Balanço de Pagamentos e a Identidade Poupança–Investimento

O **Balanço de Pagamentos (BP)** registra sistematicamente, pelo método das partidas dobradas, todas as transações econômicas entre residentes e não-residentes em um período. Sob a convenção didática clássica (BPM5 / Obstfeld–Rogoff), sua identidade contábil fundamental é:

$$CC + CF + \Delta R \equiv 0$$

onde:
- **$CC$ (Conta Corrente):** Balança comercial de bens ($X - M$), balança de serviços (fretes, viagens, *software*), renda primária (juros, lucros e dividendos remetidos/recebidos) e renda secundária (transferências unilaterais).
- **$CF$ (Conta Financeira e de Capital):** Investimento Direto Estrangeiro (IDE), investimento em carteira (ações e títulos de renda fixa), derivativos e outros investimentos (empréstimos bancários), onde entradas líquidas de capital entram com sinal positivo ($CF > 0$) para financiar déficits em conta corrente. *(Nota técnica BPM6: na apresentação estatística atual do FMI — BPM6, adotada pelo BCB —, a Conta Financeira é definida como Aquisição Líquida de Ativos menos Incorrência Líquida de Passivos incluindo reservas, de modo que a identidade equivalente escreve-se $CC + CK - CF_{\text{BPM6}} \equiv 0$.)*
- **$\Delta R$ (Variação das Reservas Internacionais):** Acúmulo ou perda de reservas cambiais pelo Banco Central (com sinal negativo na identidade clássica acima quando há acúmulo de reservas).

Combinando a conta corrente com as identidades de renda nacional do Capítulo 1 ($Y = C + I + G + NX$), derivamos uma das equações mais reveladoras da macroeconomia aberta:

$$CC = S - I = \underbrace{(S_p - I_p)}_{\text{Saldo Privado}} + \underbrace{(T - G)}_{\text{Saldo Fiscal}}$$

Um país com déficit em conta corrente ($CC < 0$) está, por definição contábil exata, **investindo mais do que poupa** — absorvendo poupança externa. Essa identidade desmascara o equívoco popular de atribuir déficits comerciais apenas a tarifas ou produtividade: quando o governo amplia o déficit fiscal ($T - G < 0$) sem que o setor privado eleve proporcionalmente sua poupança líquida, surge o fenômeno dos **Déficits Gêmeos (*Twin Deficits*)** — o déficit fiscal transborda diretamente em déficit em conta corrente. Já o estoque acumulado de fluxos financeiros passados define a **Posição Internacional de Investimentos (PII)**, mostrando se a nação é credora ou devedora líquida frente ao resto do mundo.

#### Exemplo Resolvido em Detalhe 2.6: Fechamento Contábil Integral de um Balanço de Pagamentos (Partidas Dobradas, Clássico vs. BPM6)

A regra de ouro das partidas dobradas no Balanço de Pagamentos é simples: toda transação que **gera entrada de divisas estrangeiras** (ou cria um direito contra não-residentes pago em bens/ativos) entra como **Crédito ($+$)**; toda transação que **consome divisas estrangeiras** entra como **Débito ($-$)**. Considere as cinco transações internacionais da **República do Sul** durante o Ano 1 (em US\$ bilhões):

1. **Exportação de soja para a Ásia (US\$ 50 bi):** Exportadores entregam mercadoria (Crédito na Balança Comercial: `+50`) e recebem US\$ 50 bi em contas bancárias no exterior (Débito na Conta Financeira / aquisição de depósitos externos: `−50`).
2. **Importação de semicondutores e máquinas industriais (US\$ 42 bi):** Importadores recebem máquinas (Débito na Balança Comercial: `−42`) e pagam usando US\$ 42 bi de depósitos externos (Crédito na Conta Financeira / redução de depósitos externos: `+42`).
3. **Pagamento de juros da dívida externa e remessa de dividendos (US\$ 14 bi):** Remuneração de capitais estrangeiros (Débito na Renda Primária: `−14`) paga mediante saída de US\$ 14 bi em divisas (Crédito na Conta Financeira: `+14`).
4. **Entrada de Investimento Direto Estrangeiro — nova fábrica de baterias (US\$ 12 bi):** Multinacional transfere US\$ 12 bi para construir a planta local (Crédito em IDE na Conta Financeira / incorrência de passivo externo: `+12`) em contrapartida ao ingresso de divisas no sistema bancário doméstico (Débito em depósitos externos / aumento de ativos em moeda estrangeira: `−12`).
5. **Intervenção cambial do Banco Central:** Somando os fluxos líquidos privados de dólares das operações 1 a 4, observa-se um **excesso líquido de oferta de divisas** no mercado à vista doméstico igual a $+50 - 42 - 14 + 12 = \mathbf{+\text{US\$}\,6\text{ bi}}$ (exatamente o saldo líquido acumulado nos depósitos bancários externos do setor privado). Para evitar apreciação excessiva do câmbio, o Banco Central compra esses US\$ 6 bi no mercado à vista, acumulando **+US\$ 6 bi em Reservas Internacionais** (que entra como `−6` na convenção clássica $\Delta R$ por ser uma aquisição de ativo externo pelo BC, anulando o saldo líquido privado de depósitos!).

A tabela abaixo exibe o fechamento contábil exato em **ambas** as convenções internacionais:

| Conta do Balanço de Pagamentos | Lançamento (US\$ bi) | Convenção Clássica (Obstfeld–Rogoff / BPM5) | Convenção FMI Atual (BPM6 / BCB) |
| :--- | :---: | :---: | :---: |
| **1. Balança Comercial (Bens):** Exportações ($+50$) − Importações ($-42$) | $+8{,}0$ | $+8{,}0$ | $+8{,}0$ |
| **2. Renda Primária:** Juros e dividendos remetidos ao exterior | $-14{,}0$ | $-14{,}0$ | $-14{,}0$ |
| **$\Rightarrow$ SALDO EM CONTA CORRENTE ($CC$)** | — | **$-6{,}0$** | **$-6{,}0$** |
| **3. Conta Financeira Privada (IDE Líquido)** | Entrada $+12{,}0$ | $+12{,}0$ (entrada = $+$) | $-12{,}0$ (passivo = $-$) |
| **4. Variação de Reservas Internacionais do BC** | Acúmulo $+6{,}0$ | $-6{,}0$ (acúmulo = $-$) | $+6{,}0$ (ativo BC = $+$) |
| **$\Rightarrow$ CONTA FINANCEIRA TOTAL ($CF_{\text{BPM6}}$)** | — | — | **$-6{,}0$** ($= -12 + 6$) |
| **FECHAMENTO CONTÁBIL EXATO** | — | $CC + CF_{\text{priv}} + \Delta R = -6 + 12 - 6 = \mathbf{0{,}0}$ | $CC - CF_{\text{BPM6}} = -6 - (-6) = \mathbf{0{,}0}$ |

**Interpretação Macroeconômica Direta:**
- O país possui **superávit comercial** ($+8$ bi), mas **déficit em Conta Corrente** ($CC = -6$ bi) porque o pagamento de juros/dividendos ($-14$ bi) supera o saldo comercial. Pela identidade $CC = S - I$, a República do Sul está investindo US\$ 6 bi acima de sua poupança doméstica!
- Esse déficit de US\$ 6 bi é **mais do que financiado por capital de longo prazo de alta qualidade** (IDE de $+12$ bi, superávit de financiamento de $+6$ bi), permitindo ao Banco Central **acumular +US\$ 6 bi em reservas internacionais** mesmo rodando déficit em conta corrente! Eis por que olhar apenas o sinal do déficit em conta corrente sem analisar a *qualidade* da conta financeira (IDE vs. capital especulativo de curto prazo) conduz a diagnósticos completamente equivocados.

### 2.5.2 O Modelo Mundell-Fleming e o Trilema da Economia Aberta

O modelo **Mundell-Fleming** estende o arcabouço IS-LM para uma pequena economia aberta com perfeita mobilidade de capitais, em que a taxa de juros doméstica tende a igualar a taxa internacional ($i = i^*$ sob expectativas estáticas). Seus dois resultados clássicos são diametralmente opostos conforme o regime cambial:

| Regime Cambial (com Livre Mobilidade de Capitais) | Eficácia da Política Monetária | Eficácia da Política Fiscal |
| :--- | :--- | :--- |
| **Câmbio Flutuante** | **Máxima:** A expansão monetária reduz $i$, provoca saída de capitais e deprecia a moeda ($E \uparrow$), impulsionando as exportações líquidas ($NX \uparrow$) e amplificando o aumento do PIB. | **Nula (no limite estático):** A expansão fiscal pressiona $i$ para cima, atrai capitais externos e aprecia a moeda ($E \downarrow$), provocando *crowding-out* completo das exportações líquidas ($NX \downarrow$). |
| **Câmbio Fixo** | **Nula:** Se o BC tenta baixar $i$, capitais fogem e pressionam a moeda a depreciar; para defender a paridade fixa, o BC precisa vender reservas e enxugar moeda, anulando totalmente a expansão monetária inicial. | **Máxima:** A expansão fiscal pressiona $i$ para cima e atrai capitais; para impedir a apreciação da moeda, o BC compra dólares e expande a oferta monetária, acomodando e potencializando o estímulo fiscal. |

Dessa lógica férrea nasce a proposição central da economia internacional — o **Trilema da Economia Aberta (ou Trindade Impossível / *Impossible Trinity*)**, formalizado empiricamente por Obstfeld, Shambaugh & Taylor (2005):

> **O Trilema da Economia Aberta:** Um país pode escolher, no máximo, **dois** dos três vértices abaixo simultaneamente — jamais os três:
> 1. **Taxa de câmbio fixa** (estabilidade cambial);
> 2. **Livre mobilidade internacional de capitais** (integração financeira);
> 3. **Política monetária autônoma** (juros voltados a objetivos domésticos).

Exemplos históricos ilustram perfeitamente os três lados do triângulo:
- **EUA, Brasil (pós-1999), Reino Unido (pós-1992):** Escolhem **Livre Mobilidade + Autonomia Monetária**, abdicando do câmbio fixo (câmbio flutuante).
- **Zona do Euro e Hong Kong (*Currency Board*):** Escolhem **Câmbio Fixo + Livre Mobilidade**, abdicando da autonomia monetária (Hong Kong importa integralmente a taxa de juros do Federal Reserve).
- **China (historicamente) e Sistema de Bretton Woods (1944–1971):** Escolhem **Câmbio Administrado/Fixo + Autonomia Monetária**, impondo **controles de capitais**.

Na fronteira da pesquisa internacional, **Hélène Rey (2015)** provocou um intenso debate ao propor que o Trilema estaria se reduzindo a um **"Dilema"**: devido à existência de um **Ciclo Financeiro Global** movido pela política monetária do Federal Reserve e pelo apetite global por risco (índice VIX), países com conta de capitais aberta sofrem fortes ondas de crédito e preços de ativos independentemente de terem câmbio flutuante — exigindo ferramentas **macroprudenciais** (como reservas de capital contracíclicas e limites de *Loan-to-Value*) como complemento indispensável ao câmbio flutuante.

### 2.5.3 Paridade Coberta de Juros (CIP), *Cross-Currency Basis* e Paridade Descoberta (UIP)

Como se relacionam as taxas de juros doméstica ($i_d$), estrangeira ($i_f$), o câmbio à vista ($S_t$, em moeda doméstica por unidade de moeda estrangeira, ex: R\$/US\$) e o câmbio futuro/termo ($F_{t,t+1}$)?

1. **Paridade Coberta de Juros (*Covered Interest Parity* — CIP):** Uma condição pura de **não-arbitragem** sem risco cambial. Um investidor com 1 unidade de moeda doméstica pode (a) aplicar domesticamente e receber $(1 + i_d)$, ou (b) converter em dólares no *spot* ($1/S_t$), aplicar à taxa estrangeira $(1 + i_f)$ e travar simultaneamente a reconversão via contrato futuro $F_{t,t+1}$, recebendo $\frac{F_{t,t+1}}{S_t}(1 + i_f)$. Na ausência de arbitragem:

$$1 + i_d = \frac{F_{t,t+1}}{S_t} (1 + i_f) \qquad \Longrightarrow \qquad F_{t,t+1} = S_t \left(\frac{1 + i_d}{1 + i_f}\right)$$

Em aproximação logarítmica, o prêmio futuro (*forward premium*) iguala exatamente o diferencial de juros: $f_t - s_t \approx i_d - i_f$.

**Descoberta de Fronteira Pós-2008:** Durante décadas, a CIP foi considerada a lei mais exata das finanças internacionais. Entretanto, **Wenxin Du, Alexander Tepper e Adrien Verdelhan (2018)** documentaram que, desde a crise de 2008 e a implementação das regras de alavancagem de **Basileia III**, desvios persistentes da CIP — o chamado ***Cross-Currency Basis* ($x_{t,t+1}$)** — tornaram-se estruturais (frequentemente entre $-20$ e $-80$ bps contra o dólar). Por quê? Porque explorar a arbitragem exige expandir o balanço dos bancos globais, consumindo capital regulatório sob o *Leverage Ratio* de Basileia III; assim, o *basis* mede o preço sombra do balanço bancário e da escassez global de liquidez em dólares!

2. **Paridade Descoberta de Juros (*Uncovered Interest Parity* — UIP) e o Puzzle do *Carry Trade*:** Quando o investidor **não** trava o câmbio futuro, assumindo risco cambial, a condição de indiferença para agentes neutros ao risco exige que a taxa de depreciação esperada compense o diferencial de juros (acrescido de um prêmio de risco cambial $\rho_t$; em aproximação linear de 1ª ordem, sendo a identidade exata sem prêmio $1 + i_d = (1 + i_f)\frac{\mathbb{E}_t[S_{t+1}]}{S_t}$):

$$i_d - i_f = \frac{\mathbb{E}_t[S_{t+1}] - S_t}{S_t} + \rho_t$$

Se a UIP pura ($\rho_t = 0$) valesse, a moeda de juros mais altos deveria se depreciar na média exatamente na magnitude do diferencial de juros, zerando o ganho esperado de tomar empréstimo em moedas baratas (iene japonês, franco suíço) e aplicar em moedas de juros altos (real brasileiro, peso mexicano, dólar australiano) — a estratégia conhecida como ***Carry Trade***.

Contudo, em um artigo lendário, **Eugene Fama (1984, Prêmio Nobel 2013)** testou a regressão $\Delta s_{t+1} = \alpha + \beta (f_t - s_t) + \varepsilon_{t+1}$. Sob a UIP pura, deveríamos encontrar $\beta = +1$. Empiricamente, Fama (e centenas de estudos posteriores) encontrou consistentemente **$\beta < 0$** (frequentemente próximo de $-1$)! Na prática, moedas de juros altos tendem a **apreciar** no curto e médio prazos em vez de depreciar, gerando retornos positivos consistentes para o *Carry Trade* — o famoso **Puzzle do Prêmio a Termo (*Forward Premium Puzzle*)**.

Existe "almoço grátis" no *Carry Trade*? Não! Como demonstraram **Markus Brunnermeier, Stefan Nagel e Lasse Pedersen (2008)**, o retorno do *Carry Trade* apresenta **assimetria fortemente negativa (*crash risk*)**: ele acumula lucros estáveis por meses ou anos ("sobe de escada"), mas sofre desvalorizações abruptas e violentas exatamente durante episódios de estresse de liquidez global e alta do VIX ("desce de elevador"), quando investidores desmontam posições alavancadas simultaneamente.

#### Exemplo Resolvido em Detalhe 2.7: Arbitragem Coberta (CIP) vs. *Carry Trade* Descoberto (UIP) sob *Sudden Stop*

Considere os seguintes parâmetros de mercado no instante $t = 0$ para um horizonte de $1$ ano:
- Taxa de câmbio à vista (*spot*): $S_0 = \text{R\$}\,5{,}0000/\text{US\$}$;
- Taxa de juros doméstica (Brasil, CDI 1 ano): $i_d = 12{,}00\%$ a.a. ($0{,}9489\%$ ao mês);
- Taxa de juros externa (EUA, Treasury 1 ano): $i_f = 5{,}00\%$ a.a. ($0{,}4074\%$ ao mês).

**Parte A — Precificação Justa e Arbitragem Sem Risco (CIP):**
1. *Câmbio futuro teórico livre de arbitragem:*
   $$F_{0,1}^* = S_0 \left(\frac{1 + i_d}{1 + i_f}\right) = 5{,}0000 \times \frac{1{,}1200}{1{,}0500} = \mathbf{\text{R\$}\,5{,}3333/\text{US\$}}$$
   O dólar futuro negocia com um **prêmio futuro de $+6{,}67\%$** acima do *spot* — não porque o mercado "preveja" que o dólar subirá para R\$ 5,33, mas puramente porque o real rende $+7{,}00$ p.p. a mais em juros!
2. *Oportunidade de arbitragem quando o mercado desvia da CIP:* Suponha que, devido à escassez de dólares no mercado *onshore*, o contrato futuro de 1 ano esteja negociando a apenas **$F_{0,1}^{\text{merc}} = \text{R\$}\,5{,}2500/\text{US\$}$** (abaixo de $5{,}3333$, caracterizando um *cross-currency basis* negativo). Uma mesa proprietária com acesso a US\$ 10,00 milhões executa **quatro passos simultâneos no segundo $t = 0$**:
   - Toma empréstimo de **US\$ 10,00 milhões** nos EUA a $5{,}00\%$ a.a. (obrigação exata em $t = 1$: $\text{US\$}\,10{,}5000\text{ milhões}$);
   - Converte no mercado *spot* a R\$ 5,00/US\$ $\implies$ recebe **R\$ 50,00 milhões**;
   - Aplica os R\$ 50,00 milhões no Brasil a $12{,}00\%$ a.a. $\implies$ receberá exatamente **R\$ 56,00 milhões** em $t = 1$;
   - Trava simultaneamente no mercado futuro a compra de dólares (venda de R\$ 56,00 milhões) a $F_{0,1}^{\text{merc}} = \text{R\$}\,5{,}2500/\text{US\$}$, garantindo o recebimento exato de:

$$\frac{\text{R\$}\,56{,}00\text{ milhões}}{5{,}2500} = \mathbf{\text{US\$}\,10{,}6667\text{ milhões}}$$
   - **Lucro líquido puro livre de risco cambial:** $\text{US\$}\,10{,}6667\text{ mi} - \text{US\$}\,10{,}5000\text{ mi} = \mathbf{+\text{US\$}\,166{,}7\text{ mil}}$ ($+1{,}67\%$ sem risco sobre o nocional!). Na prática pós-Basileia III (Du, Tepper & Verdelhan, 2018), essa arbitragem fecha-se apenas até o ponto em que o lucro residual compensa o custo de capital regulatório do balanço bancário (*Leverage Ratio*).

**Parte B — *Carry Trade* Descoberto (UIP) — "Subir de Escada em 11 Meses, Descer de Elevador em 1 Mês":**
Agora suponha que um fundo *hedge* decida **não travar o dólar futuro** (apostando contra a UIP, isto é, na estabilidade ou apreciação do real), financiando-se em US\$ 10,00 milhões a $5{,}00\%$ a.a. e aplicando R\$ 50,00 milhões a $12{,}00\%$ a.a.:
- **Meses 1 a 11 (Regime de baixa volatilidade — "Subindo de Escada"):** Com fluxos estrangeiros atraídos pelo juro alto, o dólar aprecia suavemente de R\$ 5,00 para **R\$ 4,90/US\$**. Ao final do 11º mês:
  - Ativo em reais acumulado: $\text{R\$}\,50{,}00 \times (1{,}12)^{11/12} = \mathbf{\text{R\$}\,55{,}47\text{ milhões}}$;
  - Valor em dólares ao câmbio de R\$ 4,90: $\frac{55{,}47}{4{,}90} = \mathbf{\text{US\$}\,11{,}321\text{ milhões}}$;
  - Dívida acumulada em dólares: $\text{US\$}\,10{,}00 \times (1{,}05)^{11/12} = \mathbf{\text{US\$}\,10{,}457\text{ milhões}}$;
  - **Lucro acumulado em 11 meses:** $11{,}321 - 10{,}457 = \mathbf{+\text{US\$}\,864\text{ mil}}$ (**$+8{,}64\%$** em dólar, parecendo um "dinheiro fácil" com altíssimo Índice de Sharpe!).
- **Mês 12 (Choque Global / *Sudden Stop* — "Descendo de Elevador"):** Um susto fiscal ou aperto súbito do Fed dispara o índice VIX; fundos alavancados zeram posições simultaneamente e o dólar salta em duas semanas de R\$ 4,90 para **R\$ 5,75/US\$** ($+17{,}3\%$):
  - Ativo final em reais no Mês 12: $\text{R\$}\,50{,}00 \times 1{,}12 = \mathbf{\text{R\$}\,56{,}00\text{ milhões}}$;
  - Conversão para dólares a R\$ 5,75: $\frac{56{,}00}{5{,}75} = \mathbf{\text{US\$}\,9{,}739\text{ milhões}}$;
  - Dívida final em dólares: $\mathbf{\text{US\$}\,10{,}500\text{ milhões}}$;
  - **Resultado líquido final do ano:** $9{,}739 - 10{,}500 = \mathbf{-\text{US\$}\,761\text{ mil}}$ (**$-7{,}61\%$**)! Em um único mês de aversão ao risco, o fundo perdeu **US\$ 1,625 milhão** frente ao pico do Mês 11 — evaporando quase dois anos inteiros de diferencial de juros! Eis a assinatura matemática exata do risco de cauda negativa (*crash risk*) no *Carry Trade*.

### 2.5.4 *Overshooting* Cambial de Dornbusch e Taxa de Câmbio Real

Por que as taxas de câmbio nominais são ordens de grandeza mais voláteis do que os fundamentos macroeconômicos subjacentes (inflação, PIB, oferta de moeda)? A resposta genial veio de **Rudiger Dornbusch (1976)** em seu modelo de ***Overshooting* Cambial**:

- Os **mercados financeiros (câmbio e juros)** ajustam-se **instantaneamente** (variáveis *jump*);
- Os **mercados de bens (preços $P_t$)** ajustam-se **lentamente** (preços rígidos no curto prazo).

Imagine um corte inesperado e permanente na taxa de juros doméstica (expansão monetária). No longo prazo, pela neutralidade da moeda, os preços subirão $10\%$ e a moeda nacional deverá depreciar $10\%$ (de $E_0$ para $\bar{E}_1$). No curto prazo, porém, como $P_t$ é rígido, o aumento da oferta real de moeda derruba a taxa de juros doméstica abaixo da taxa externa ($i_d < i_f$). Para que a UIP continue sendo satisfeita ($i_d - i_f = \mathbb{E}_t[\Delta e_{t+1}] < 0$), os investidores precisam **esperar uma apreciação futura da moeda local**! Como o câmbio só pode apreciar rumo a $\bar{E}_1$ se primeiro ultrapassá-lo, a taxa de câmbio **salta instantaneamente acima do novo equilíbrio de longo prazo** (por exemplo, depreciando $+18\%$ no dia do choque — o *overshooting*!) para, nos trimestres seguintes, apreciar gradualmente até $+10\%$ à medida que os preços sobem e o juro retorna a $i_f$.

Por fim, para medir a competitividade real de uma economia no comércio exterior, removemos o ruído inflacionário definindo a **Taxa de Câmbio Real ($\varepsilon_t$)**:

$$\varepsilon_t = \frac{E_t \cdot P_t^*}{P_t}$$

onde $E_t$ é o câmbio nominal (R\$/US\$), $P_t^*$ é o nível de preços externo e $P_t$ o doméstico. Um aumento de $\varepsilon_t$ indica **depreciação real** (bens estrangeiros ficaram relativamente mais caros, aumentando a competitividade das exportações domésticas). Pela **Paridade do Poder de Compra (PPP)** absoluta, $\varepsilon_t = 1$; pela PPP relativa, a taxa de depreciação nominal no longo prazo iguala o diferencial de inflação ($\Delta e \approx \pi - \pi^*$). Desvios seculares da PPP são explicados pelo **Efeito Balassa-Samuelson**: países em rápida convergência experimentam forte crescimento de produtividade no setor de bens comercializáveis (*tradables*), o que eleva salários em toda a economia e encarece o setor de serviços não-comercializáveis (*non-tradables*), causando **apreciação estrutural da taxa de câmbio real** (explicando por que um corte de cabelo custa muito mais caro em Zurique ou Tóquio do que em Bogotá ou Jacarta).

#### Exemplo Resolvido em Detalhe 2.8: A Mecânica Passo a Passo do *Overshooting* Cambial de Dornbusch (4 Instantes de Tempo)

Por que o dólar "exagera" na hora do choque e depois recua lentamente? Acompanhe numericamente uma pequena economia aberta em equilíbrio inicial ($t = 0^-$) com taxa externa constante $i_f = 5{,}00\%$, juros domésticos $i_d = 5{,}00\%$, nível de preços $P_0 = 100{,}0$ e taxa de câmbio $S_{0^-} = \text{R\$}\,5{,}00/\text{US\$}$. No instante $t = 0^+$, o Banco Central anuncia uma **expansão monetária permanente e inesperada de $+10{,}0\%$** na oferta de moeda ($M$ sobe de $100$ para $110$):

| Instante | Oferta Monetária ($M$) | Nível de Preços ($P_t$) | Oferta Real ($M/P$) | Juro Doméstico ($i_d$) | Câmbio Nominal ($S_t$) | Mecanismo Econômico (UIP: $i_d - i_f = \mathbb{E}[\Delta s]$) |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **$t = 0^-$ (Equilíbrio Inicial)** | $100{,}0$ | $100{,}0$ | $1{,}000$ | $5{,}00\%$ | $\text{R\$}\,5{,}00$ | $i_d = i_f = 5{,}00\% \implies \mathbb{E}[\Delta s] = 0\%$. |
| **$t = 0^+$ (Choque — *Overshooting*!)** | **$110{,}0$** | **$100{,}0$** *(rígido!)* | **$1{,}100$** ($+10\%$) | **$2{,}50\%$** ($-2{,}5$ p.p.) | **$\text{R\$}\,5{,}80$** (**$+16\%$!**) | Como $P$ não muda no dia 1, o excesso de liquidez derruba $i_d$ para $2{,}50\% < 5{,}00\%$. Para investidores segurarem reais rendendo $-2{,}5$ p.p. a menos que o dólar, **precisam esperar apreciação futura do real de $-2{,}5\%$ a.a.**! Como o equilíbrio de LP é $\bar{S}_1 = 5{,}50$ ($+10\%$), $S_t$ **pula acima de $5{,}50$** (para $5{,}80$, $+5{,}5\%$ acima do LP!) para poder apreciar a partir dali! |
| **$t = 1$ Ano (Ajuste Intermediário)** | $110{,}0$ | $105{,}0$ | $1{,}048$ | $3{,}75\%$ | $\text{R\$}\,5{,}65$ | A economia aquecida e o câmbio depreciado elevam $P_t$ gradualmente; $M/P$ encolhe, $i_d$ sobe de $2{,}50\%$ para $3{,}75\%$ e o câmbio **aprecia** de $5{,}80$ para $5{,}65$ ($-2{,}6\%$). |
| **$t \to \infty$ (Novo Equilíbrio LP)** | $110{,}0$ | **$110{,}0$** ($+10\%$) | $1{,}000$ | **$5{,}00\%$** | **$\text{R\$}\,5{,}50$** ($+10\%$) | Neutralidade da moeda no LP: $M$, $P$ e $S$ subiram todos exatamente $+10\%$; o câmbio real $\varepsilon$ e o juro $i_d$ voltam aos níveis originais. |

> [!WARNING]
> **Onde 90% dos Analistas Erram em Macroeconomia Aberta e Câmbio:**
> 1. **Ler o Dólar Futuro ($F_{t,t+1}$) como "Previsão do Mercado":** Se o dólar à vista está em R\$ 5,00 e o contrato futuro para daqui a 12 meses negocia a R\$ 5,33, isso **não** significa que os bancos "preveem" o dólar em R\$ 5,33! Pela CIP, $F_{t,t+1}$ é uma identidade mecânica de diferencial de juros ($1{,}12 / 1{,}05$); para extrair previsões puras é preciso usar pesquisas de expectativas ou ajustar pelo prêmio de risco cambial.
> 2. **Ignorar a Curva J e a Condição de Marshall–Lerner:** Acredita-se frequentemente que desvalorizar a moeda melhora instantaneamente a balança comercial. No curtíssimo prazo (1 a 3 trimestres), contratos de importação e exportação já estão firmados em volume fixo: a desvalorização encarece imediatamente a conta de importações em moeda local antes que os volumes exportados cresçam, fazendo a balança comercial **piorar primeiro para só melhorar depois** (formato da letra **J**). No médio prazo, a balança só melhora se a soma das elasticidades-preço das exportações e importações superar a unidade ($\eta_X + \eta_M > 1$, a **Condição de Marshall–Lerner**).
> 3. **Usar PPP Absoluta (Índice Big Mac) em Países Emergentes sem Ajuste de Balassa–Samuelson:** O Big Mac custa menos dólares no Brasil ou na Índia do que na Suíça não necessariamente porque o real ou a rúpia estejam "subvalorizados", mas porque a produtividade — e portanto o salário em dólares — nos serviços locais não-comercializáveis é estruturalmente menor.

---

## 2.6 Anatomia das Crises Financeiras e Sistêmicas

Os modelos macroeconômicos lineares (IS-LM ou DSGE básico sem fricções financeiras) descrevem bem os períodos de calmaria ("tempos normais"), mas falham dramaticamente ao explicar por que economias aparentemente saudáveis implodem em semanas. Para compreender os eventos de cauda que destroem patrimônios e redefinem a história econômica, precisamos integrar quatro pilares da teoria de crises sistêmicas.

### 2.6.1 Hyman Minsky e a Hipótese da Instabilidade Financeira

Economista heterodoxo inicialmente marginalizado pela corrente dominante, **Hyman P. Minsky (1975, 1986)** tornou-se referência obrigatória após 2008. Sua **Hipótese da Instabilidade Financeira (*Financial Instability Hypothesis* — FIH)** afirma que economias capitalistas sofisticadas não sofrem crises apenas por choques exógenos; **a própria tranquilidade prolongada engendra endogenamente a próxima crise**. Em tempos calmos, bancos e empresas subestimam riscos, relaxam padrões de crédito e aumentam a alavancagem, migrando progressivamente através de três estruturas financeiras:

1. **Financiamento *Hedge* (Coberto):** Os fluxos de caixa operacionais esperados cobrem confortavelmente tanto os **juros** quanto a **amortização do principal** em todos os períodos. É um sistema robusto.
2. **Financiamento Especulativo:** Os fluxos de caixa cobrem os **juros**, mas **não o principal** — a empresa ou o Estado precisa rolar continuamente a dívida nos mercados financeiros, ficando vulnerável a aumentos da taxa de juros ou secas de liquidez.
3. **Financiamento *Ponzi*:** Os fluxos de caixa operacionais não cobrem sequer os **juros**! O tomador só sobrevive tomando novos empréstimos para pagar juros antigos ou vendendo ativos cujo preço precisa continuar subindo perpetuamente (como hipotecas *subprime* baseadas na crença de que imóveis nunca caem de preço).

Quando um aperto monetário do Banco Central ou uma decepção de receitas expõe a fragilidade das unidades especulativas e *Ponzi*, ocorre o **"Momento Minsky"** (termo cunhado por Paul McCulley, da PIMCO, em 1998): a venda forçada de ativos colapsa os preços, evapora colaterais e transforma um problema de liquidez em espiral deflacionária de dívidas (a *Debt-Deflation Theory* de Irving Fisher, 1933).

#### Exemplo Resolvido em Detalhe 2.9: A Transição *Hedge* $\to$ *Especulativo* $\to$ *Ponzi* de Minsky na Incorporadora "Horizonte Realty S.A."

Acompanhe a anatomia financeira real de uma incorporadora imobiliária (em R\$ milhões) ao longo de 5 anos de um ciclo de crédito completo, monitorando dois termômetros implacáveis: a **Cobertura de Juros** ($\text{FCO} / \text{Juros}$) e o **Índice de Cobertura do Serviço da Dívida** ($\text{ICSD} = \text{FCO} / (\text{Juros} + \text{Amortização})$):

| Variável Financeira (R\$ mi) | **Ano 1 (Regime *Hedge*)** | **Ano 3 (Regime *Especulativo*)** | **Ano 5 (Regime *Ponzi* — Momento Minsky)** |
| :--- | :---: | :---: | :---: |
| **Contexto Macroeconômico** | Juros baixos ($8\%$), crédito cauteloso | Euforia imobiliária, compra alavancada de terrenos | Aperto monetário ($+400$ bps para $14\%$) + queda nas vendas |
| **Fluxo de Caixa Operacional (FCO)** | $140{,}0$ | $160{,}0$ | **$100{,}0$** *(distratos e estoques encalhados)* |
| **Estoque de Dívida Total ($D$)** | $500{,}0$ | $900{,}0$ | **$1.000{,}0$** *(pós-fixada CDI + spread)* |
| **Taxa Média Efetiva da Dívida** | $8{,}0\%$ | $12{,}0\%$ | **$14{,}0\%$** |
| **Despesa Anual de Juros** | $40{,}0$ | $108{,}0$ | **$140{,}0$** |
| **Amortização Contratual de Principal** | $60{,}0$ | $108{,}0$ | **$160{,}0$** |
| **Serviço Total da Dívida (Juros + Principal)** | $100{,}0$ | $216{,}0$ | **$300{,}0$** |
| **Cobertura de Juros ($\text{FCO} / \text{Juros}$)** | **$3{,}50\times$** ($\ge 1$) | **$1{,}48\times$** ($\ge 1$) | **$0{,}71\times$** (**$< 1$!**) |
| **ICSD ($\text{FCO} / \text{Serviço Total}$)** | **$1{,}40\times$** ($\ge 1$) | **$0{,}74\times$** (**$< 1$!**) | **$0{,}33\times$** (**$< 1$!**) |
| **Necessidade de Nova Dívida (Rolagem)** | **R\$ 0** (gera $+40$ livre) | **R\$ 56,0 mi** (rola parte do principal) | **R\$ 200,0 mi** (**R\$ 40 mi só para pagar juros!**) |

**Diagnóstico Clínico de Minsky:**
- No **Ano 1 (*Hedge*)**, a empresa paga juros ($40$) e principal ($60$) apenas com o próprio caixa operacional ($140$) e ainda sobra R\$ 40 milhões. Mesmo que todos os bancos fechassem as portas amanhã, ela sobreviveria.
- No **Ano 3 (*Especulativo*)**, seduzida pela bonança prolongada ("os imóveis só sobem!"), a Horizonte dobrou sua dívida para comprar terrenos. Seu FCO ($160$) ainda paga com folga os juros ($108$), mas **não cobre a amortização ($108$)** ($\text{ICSD} = 0{,}74 < 1$). A empresa passou a depender permanentemente da disposição dos mercados em rolar sua dívida.
- No **Ano 5 (*Ponzi*)**, o Banco Central eleva juros para combater a inflação e as vendas desaceleram: o FCO cai para $100$ enquanto os juros saltam para $140$! Agora **a operação não cobre sequer os juros** ($\text{FCO} / \text{Juros} = 0{,}71 < 1$): a incorporadora precisa captar R\$ 40 milhões de dívida nova *apenas para pagar juros da dívida velha* (além de rolar os R\$ 160 milhões de principal). Quando os credores percebem essa transição *Ponzi*, recusam a rolagem simultaneamente — obrigando a liquidação desesperada de terrenos com $50\%$ de desconto e detonando a insolvência em cascata do setor!

### 2.6.2 Corridas Bancárias de Diamond & Dybvig (Prêmio Nobel 2022)

Por que instituições financeiras **solventes** podem quebrar em 48 horas? Em 1983, **Douglas Diamond e Philip Dybvig (Prêmio Nobel de Economia 2022)** demonstraram que a vulnerabilidade a corridas bancárias é inerente à função econômica central dos bancos: a **transformação de maturidades** — captar passivos líquidos de curtíssimo prazo (depósitos à vista) para financiar ativos ilíquidos de longo prazo (empréstimos industriais, hipotecas, títulos longos).

No modelo de 3 datas ($t=0, 1, 2$) de Diamond-Dybvig, agentes investem $1$ unidade em $t=0$ em um banco que oferece um contrato de liquidez $c_1 > 1$ para quem saca cedo ("consumidores impacientes" em $t=1$) e $c_2 > c_1$ para quem aguarda a maturação do ativo produtivo em $t=2$ ("consumidores pacientes"). Como o banco atende saques por uma **restrição de serviço sequencial (*first-come, first-served*)** e a liquidação antecipada de ativos longos gera pesada perda de valor ($L < R$), o jogo estratégico entre os depositantes pacientes possui **dois equilíbrios de Nash**:

- **Equilíbrio Bom (Eficiência):** Apenas depositantes genuinamente impacientes sacam em $t=1$; os pacientes aguardam e recebem $c_2 > c_1$.
- **Equilíbrio Ruim (Corrida Bancária Auto-Realizável):** Se um depositante paciente *acredita* que os demais pacientes vão sacar em $t=1$, ele sabe que o banco terá de liquidar todos os seus ativos com prejuízo e ficará sem recursos em $t=2$. Logo, sua melhor resposta estritamente dominante é **correr imediatamente para a fila e sacar em $t=1$** — tornando o pânico uma profecia auto-realizável!

Os dois antídotos institucionais clássicos para eliminar o equilíbrio ruim são: (i) **Seguro-Depósito crível** (FDIC nos EUA, FGC no Brasil), que remove o incentivo de corrida para depositantes segurados, embora introduza **risco moral (*moral hazard*)** que exige regulação prudencial estrita (Basileia III); e (ii) o **Emprestador de Última Instância (*Lender of Last Resort*)** seguindo a célebre **Regra de Walter Bagehot (1873)**: em uma crise de liquidez, o Banco Central deve *"emprestar livremente, contra boas garantias (colateral solvente), a uma taxa punitiva"*.

#### Exemplo Resolvido em Detalhe 2.10: O Jogo de Corrida Bancária de Diamond–Dybvig — Matriz de *Payoffs* e Equilíbrios Múltiplos

Considere um banco perfeitamente **solvente** formado por **dois depositantes pacientes** (Jogador A e Jogador B). Em $t = 0$, cada um deposita **R\$ 100** (capital total de **R\$ 200**), integralmente investidos em empréstimos industriais de longo prazo que geram retorno bruto de **$1{,}50\times$ em $t = 2$** (total de **R\$ 300** na maturação), mas sofrem penalidade de iliquidez de $30\%$ caso sejam liquidados antecipadamente em $t = 1$ (cada R\$ 1 liquidado gera apenas **R\$ 0,70**, ou R\$ 140 no total). O contrato de depósito promete pagar **$c_1 = \text{R\$}\,110$** a quem sacar em $t = 1$ (se houver recursos) e dividir igualmente o patrimônio remanescente em $t = 2$.

Calculemos os *payoffs* exatos de cada combinação de decisões em $t = 1$ (**Esperar até $t=2$** vs. **Sacar em $t=1$**):

1. **(Esperar, Esperar):** Nenhum empréstimo é liquidado cedo. Em $t = 2$, o banco colhe R\$ 300 e divide igualmente $\implies$ **Payoff: $(150{,}00;\; 150{,}00)$**.
2. **(Sacar, Esperar):** O Jogador A exige R\$ 110 em $t = 1$. Para obter R\$ 110 em caixa sob penalidade de $0{,}70$, o banco é forçado a liquidar antecipadamente $\frac{110}{0{,}70} = \text{R\$}\,157{,}14$ de empréstimos! Restam investidos apenas $200{,}00 - 157{,}14 = \text{R\$}\,42{,}86$, que em $t = 2$ rendem $42{,}86 \times 1{,}50 = \mathbf{\text{R\$}\,64{,}29}$ para o Jogador B! $\implies$ **Payoff: $(110{,}00;\; 64{,}29)$**.
3. **(Esperar, Sacar):** Por simetria exata $\implies$ **Payoff: $(64{,}29;\; 110{,}00)$**.
4. **(Sacar, Sacar):** Ambos correm simultaneamente ao caixa em $t = 1$; o banco liquida toda a carteira por R\$ 140 e divide igualmente (ou paga em ordem aleatória com valor esperado de R\$ 70 cada) $\implies$ **Payoff: $(70{,}00;\; 70{,}00)$**.

| Jogador A \ Jogador B | **Esperar ($t = 2$)** | **Sacar ($t = 1$)** |
| :--- | :---: | :---: |
| **Esperar ($t = 2$)** | **$(\underline{150{,}00};\; \underline{150{,}00})$** *(EN #1 — Ótimo)* | $(64{,}29;\; 110{,}00)$ |
| **Sacar ($t = 1$)** | $(110{,}00;\; 64{,}29)$ | **$(\underline{70{,}00};\; \underline{70{,}00})$** *(EN #2 — Corrida!)* |

**Prova dos Dois Equilíbrios de Nash (Jogo de Coordenação Pura):**
- Se A acredita que B vai **Esperar**, a melhor resposta de A é **Esperar** (pois $150{,}00 > 110{,}00$) $\implies$ **(Esperar, Esperar)** é Equilíbrio de Nash.
- Se A acredita que B vai **Sacar** (por um boato nas redes sociais, como no SVB em março de 2023!), a melhor resposta estritamente dominante de A é **Sacar** (pois $70{,}00 > 64{,}29$) $\implies$ **(Sacar, Sacar)** também é Equilíbrio de Nash! Mesmo o banco sendo **100% solvente** (valor dos ativos em $t=2$ = R\$ 300 > R\$ 200 de passivos!), a corrida auto-realizável destrói R\$ 160 de riqueza social em horas!

**Como o Seguro-Depósito (FGC/FDIC) Destrói o Equilíbrio Ruim:** Se o governo garante integralmente o depósito (assegurando pelo menos R\$ 100 ou o contrato em $t = 2$ mesmo que o outro saque), o *payoff* de `(Esperar, Sacar)` para quem espera sobe de `64,29` para `>= 110,00` (acima de `70,00`!). Agora **Esperar torna-se estratégia estritamente dominante** independentemente do que o outro faça — eliminando a corrida bancária sem que o governo precise sequer gastar um centavo do fundo garantidor em equilíbrio! (Por isso o colapso do SVB ocorreu justamente porque **$89\%$ de seus depósitos estavam acima do teto segurado de US\$ 250 mil do FDIC**, deixando o jogo na matriz sem seguro!)

### 2.6.3 O Acelerador Financeiro de Bernanke, Gertler & Gilchrist

Como choques relativamente modestos (como perdas no segmento *subprime*, que representava uma fração limitada da riqueza total americana em 2007) podem derrubar o PIB global em trilhões de dólares? **Ben Bernanke (Prêmio Nobel 2022), Mark Gertler e Simon Gilchrist (1999)** — ao lado de **Nobuhiro Kiyotaki e John Moore (1997)** — responderam a essa pergunta com o mecanismo do **Acelerador Financeiro (*Financial Accelerator*)**:

1. Devido a custos de agência e monitoramento (*costly state verification* de Townsend, 1979), o financiamento externo é mais caro do que o financiamento interno (recursos próprios). A diferença é o **Prêmio de Financiamento Externo ($s_{ext}$)**, que varia inversamente com o patrimônio líquido (*net worth*, $NW$) do tomador: $s_{ext} = \psi\!\left(\frac{NW}{Q K}\right)$, com $\psi' < 0$.
2. Um choque negativo inicial reduz lucros e preços de ativos ($Q \downarrow$). Como a dívida é fixada em termos nominais, o efeito da alavancagem destrói desproporcionalmente o patrimônio líquido $NW$ dos devedores e bancos.
3. A queda de $NW$ dispara o prêmio de financiamento externo ($s_{ext} \uparrow$) e aperta restrições de colateral, cortando bruscamente investimento e crédito.
4. A contração do investimento deprime ainda mais a demanda agregada e os preços dos ativos ($Q \downarrow\downarrow$), forçando vendas desesperadas (*fire sales*, Shleifer & Vishny, 2011) que destroem ainda mais o patrimônio líquido — um loop amplificador que transforma um choque local em depressão sistêmica.

#### Exemplo Resolvido em Detalhe 2.11: A Espiral de Desalavancagem e *Fire Sales* do Acelerador Financeiro em 3 Rodadas

Considere um sistema de bancos de investimento ou fundos alavancados operando com alavancagem-alvo máxima de **$10{,}0\times$** (imposta por limites de VaR ou *haircuts* de *repo*):
- **Estado Inicial ($t = 0$):** Ativos ($A_0 = Q_0 K_0$) = **R\$ 100,0 bi**; Dívida de curto prazo ($D_0$) = **R\$ 90,0 bi**; Patrimônio Líquido ($NW_0$) = **R\$ 10,0 bi**; Alavancagem ($A_0 / NW_0$) = **$10{,}0\times$**; Prêmio de financiamento externo ($s_{\text{ext}}$) = $1{,}0\%$.

Suponha agora um **choque fundamental modesto de apenas $-5{,}0\%$** no preço dos ativos de crédito ($Q$ cai de $1{,}00$ para $0{,}95$), e que cada onda agregada de vendas forçadas no mercado ilíquido provoque uma queda secundária adicional de $-4{,}0\%$ no preço dos ativos remanescentes:

| Rodada da Espiral | Choque de Preço ($\Delta Q / Q$) | Ativos antes da Venda ($A$) | Dívida ($D$) | Patrimônio Líquido ($NW$) | Alavancagem Instantânea | **Venda Forçada (*Fire Sale*) para Voltar a $10\times$** | Ativos Após Ajuste ($A'$) | Nova Dívida ($D'$) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Inicial ($t = 0$)** | — | $100{,}0$ | $90{,}0$ | **$10{,}0$** | $10{,}0\times$ | $0{,}0$ | $100{,}0$ | $90{,}0$ |
| **Rodada 1 (Choque Inicial)** | **$-5{,}0\%$** | $95{,}0$ | $90{,}0$ | **$5{,}0$** ($-50\%$) | **$19{,}0\times$** | **$-45{,}0$ bi** | $50{,}0$ | $45{,}0$ |
| **Rodada 2 (1ª Onda *Fire Sale*)** | **$-4{,}0\%$** | $48{,}0$ | $45{,}0$ | **$3{,}0$** ($-40\%$) | **$16{,}0\times$** | **$-18{,}0$ bi** | $30{,}0$ | $27{,}0$ |
| **Rodada 3 (2ª Onda *Fire Sale*)** | **$-4{,}0\%$** | $28{,}8$ | $27{,}0$ | **$1{,}8$** ($-40\%$) | **$16{,}0\times$** | **$-10{,}8$ bi** | **$18{,}0$** | **$16{,}2$** |

**A Matemática Aterradoramente Não-Linear da Amplificação:**
- Na Rodada 1, um recuo modesto de apenas **$-5\%$** nos preços dos ativos destrói **$50\%$ de todo o patrimônio líquido** ($10 \to 5$), porque a dívida permanece nominalmente fixa em R\$ 90 bi! A alavancagem dispara instantaneamente de $10\times$ para **$19\times$**. Para retornar ao teto prudencial de $10\times$ com apenas R\$ 5 bi de capital, o sistema só pode carregar $10 \times 5 = \text{R\$}\,50$ bi de ativos — logo, é **forçado a despejar R\$ 45 bi de ativos no mercado** ($95 - 50 = 45$)!
- Quando todos os bancos tentam vender simultaneamente, o preço cai mais $-4\%$ na Rodada 2 (sobre os R\$ 50 bi restantes $\implies A = 48{,}0$, $NW = 48{,}0 - 45{,}0 = 3{,}0$, alavancagem pula novamente para $16\times$, exigindo nova venda forçada de R\$ 18 bi!) e mais $-4\%$ na Rodada 3 ($A = 28{,}8$, $NW = 1{,}8$).
- **Resultado acumulado:** Uma queda acumulada de preço de apenas **$-12{,}45\%$** ($0{,}95 \times 0{,}96 \times 0{,}96 = 0{,}8755$) **evaporou $-82\%$ do patrimônio líquido** (de R\$ 10,0 bi para R\$ 1,8 bi) e **contraiu a oferta de crédito/ativos da economia em $-82\%$** (de R\$ 100 bi para R\$ 18 bi, com R\$ 73,8 bi de liquidações forçadas)! Enquanto isso, a razão $NW/(QK)$ desaba, explodindo o prêmio de financiamento externo $s_{\text{ext}}$ e paralisando o crédito para toda a economia real — exatamente a mecânica de setembro–outubro de 2008 após a falência do Lehman Brothers!

> [!WARNING]
> **Onde 90% dos Analistas Erram na Previsão e Gestão de Crises Sistêmicas:**
> 1. **O Paradoxo da Volatilidade de Minsky:** Modelos de risco baseados em volatilidade histórica de 1–2 anos (VaR padrão) indicam "risco mínimo" exatamente no topo da bolha de crédito (quando os preços só sobem e a volatilidade é baixíssima!), autorizando os bancos a *aumentar* a alavancagem na véspera do precipício.
> 2. **Confundir Índice de Basileia (Solvência Contábil) com Liquidez Sob Estresse:** Um banco pode exibir Basileia de $15\%$ na sexta-feira de manhã (mantendo títulos longos contabilizados a "Custo Amortizado / HTM") e sofrer falência técnica na segunda-feira caso depositantes não segurados executem uma corrida digital e forcem a realização a mercado das perdas de *duration* (lição eterna do Silicon Valley Bank em 2023).
> 3. **Subestimar Descasamentos Sintéticos Fora do Balanço:** Em crises de 3ª geração, empresas frequentemente exibem pouca dívida formal em dólar, mas escondem exposição maciça em derivativos cambiais exóticos (como ocorreu com Aracruz e Sadia em 2008 com *target forwards*): sob uma depreciação de $+30\%$, o ajuste diário de margem destrói o caixa em dias.

### 2.6.4 Crises Cambiais (1ª, 2ª e 3ª Gerações) e o Mapa Empírico de Reinhart & Rogoff

A literatura de macroeconomia internacional classifica as crises de balanço de pagamentos em **três gerações teóricas**, correspondentes à evolução histórica dos ataques especulativos:

- **1ª Geração — Incompatibilidade de Fundamentos (Paul Krugman, 1979; Flood & Garber, 1984):** Um governo mantém câmbio fixo enquanto financia déficits fiscais persistentes com expansão de crédito doméstico (monetização). As reservas internacionais caem continuamente até um ponto crítico determinístico em que especuladores racionais percebem que o colapso é inevitável e **antecipam o ataque especulativo**, esgotando todas as reservas restantes em um único dia antes que elas cheguem a zero gradualmente (arquétipo: crises latino-americanas dos anos 1970–1980).
- **2ª Geração — Equilíbrios Múltiplos e Custo Político (Maurice Obstfeld, 1994):** Os fundamentos fiscais não estão necessariamente quebrados, mas o governo enfrenta um *trade-off* político-econômico entre o benefício de manter o câmbio fixo e o **custo recessivo** (altos juros e desemprego) de defendê-lo. Se os especuladores atacam a moeda, forçam o Banco Central a elevar juros a níveis politicamente insuportáveis, induzindo o abandono da paridade — tornando o ataque **auto-realizável** (arquétipo: a Crise do ERM europeu em 1992, protagonizada por George Soros).
- **3ª Geração — Crises Gêmeas e Descasamento de Moedas (Krugman, 1999; Aghion, Bacchetta & Banerjee, 2001):** Inspirada na **Crise Asiática de 1997–1998** (Tailândia, Indonésia, Coreia do Sul), foca nos **balanços patrimoniais do setor privado e bancário**. Empresas e bancos de economias emergentes captam dívida barata em dólar ou iene (*original sin*, Eichengreen & Hausmann), mas possuem receitas em moeda local (**descasamento de moedas / *currency mismatch***) e ativos de longo prazo (**descasamento de prazos**). Quando ocorre uma parada súbita de capitais (*Sudden Stop*, Calvo, 1998) e a moeda deprecia $30\%$–$50\%$, o passivo em moeda local explode da noite para o dia, falindo simultaneamente corporações e bancos (**crise gêmea cambial-bancária**) e contraindo violentamente o PIB — exatamente o estresse corporativo que modelaremos no Módulo 3 do código Python.

Por fim, o monumental levantamento histórico de oito séculos realizado por **Carmen Reinhart e Kenneth Rogoff (2009)** em *This Time Is Different: Eight Centuries of Financial Folly* condensou as regularidades empíricas mais soberbas sobre crises sistêmicas:
1. **A síndrome do "Desta Vez é Diferente":** Quase toda bolha de crédito é justificada por narrativas de nova era tecnológica ou sofisticação financeira que supostamente eliminaram o risco cíclico.
2. **Assinatura Pós-Crise Bancária:** Historicamente, crises bancárias sistêmicas são seguidas por quedas médias de $-35\%$ nos preços reais de imóveis (ao longo de 6 anos), quedas de $-55\%$ nas bolsas reais (3,5 anos), elevação de $+7$ pontos percentuais no desemprego (4 anos), contração de $-9\%$ no PIB per capita e — dado crucial para a Seção 2.3 — um **salto médio de $+86\%$ na dívida pública real em apenas 3 anos**, causado principalmente pelo colapso da arrecadação tributária e pelos custos fiscais de estabilização.
3. **Indicadores Antecedentes (*Early Warning Indicators*):** Os preditores mais confiáveis de crise sistêmica em horizontes de 1 a 3 anos são o desvio da razão **Crédito Privado/PIB** em relação à tendência (o *Credit-to-GDP Gap* adotado por Basileia III), déficits persistentes em conta corrente financiados por capital de curto prazo e apreciação real acelerada de imóveis e câmbio.

---

## 2.7 Dossiês Históricos e Culturais: A Teoria Provada no Fogo da História

A macroeconomia não é uma ciência de laboratório estéril; seus teoremas são forjados — e brutalmente testados — nos momentos em que trilhões de dólares mudam de mãos e instituições inteiras são postas à prova. Os quatro dossiês abaixo conectam cada equação das Seções 2.1 a 2.6 a episódios reais decisivos da história econômica contemporânea.

---

### Dossiê 1 — Paul Volcker e o Choque de Juros de 1979–1982: O Nascimento Prático do Princípio de Taylor

**O Contexto e o Colapso da Âncora:** Ao longo da década de 1970, os Estados Unidos mergulharam na **estagflação** — a coexistência perversa de inflação galopante e estagnação econômica. Três vetores se combinaram: o fim da conversibilidade do dólar em ouro em agosto de 1971 (*Nixon Shock*), dois choques geopolíticos do petróleo (1973 e 1979, que multiplicaram o barril de US\$ 3 para quase US\$ 40) e, crucialmente, uma **política monetária passiva** sob os presidentes do Fed Arthur Burns e G. William Miller, que violava sistematicamente o Princípio de Taylor ($\psi_\pi < 1$). Quando o presidente Jimmy Carter nomeou **Paul Volcker** para a presidência do Federal Reserve em agosto de 1979, a inflação ao consumidor (CPI) já acelerava acima de $11\%$ ao ano (alcançando o pico de **$14{,}8\%$ em março de 1980**), os rendimentos dos Treasuries de 10 anos disparavam e as expectativas inflacionárias encontravam-se completamente desancoradas.

**O "Massacre de Sábado à Noite" (6 de outubro de 1979):** Volcker compreendeu uma verdade que Kydland-Prescott e Woodford formalizariam matematicamente: não era possível derrubar expectativas enraizadas com pequenos aumentos graduais de juros que o mercado interpretava como tímidos. Em uma reunião extraordinária de sábado, 6 de outubro de 1979, Volcker anunciou uma mudança operacional histórica: o Fed abandonaria o controle fino da taxa diária dos *Fed Funds* e passaria a controlar diretamente o crescimento das **reservas não-tomadas (*non-borrowed reserves*)**, deixando as taxas de juros subirem até o nível necessário para esmagar a inflação.

**Os Números do Choque e seus Custos:** A taxa efetiva dos *Fed Funds* saltou de cerca de $11{,}2\%$ em setembro de 1979 para **$\approx 17{,}6\%$ em abril de 1980** e atingiu o patamar extraordinário de **$19{,}1\%$ (com picos intradiários acima de $20\%$) em junho de 1981** — gerando taxas de juros reais ex-post superiores a $+8\%$ ao ano. Os efeitos colaterais foram brutais e globais:
- Os EUA atravessaram uma recessão em "W" (1980 e 1981–1982), com a taxa de desemprego subindo de $5{,}8\%$ para o pico de **$10{,}8\%$ em novembro–dezembro de 1982**. Construtores civis enviaram pranchas de madeira pelos correios ao edifício do Fed em sinal de protesto; agricultores cercaram a sede do banco central em Washington com tratores.
- Na esfera internacional, a disparada dos juros em dólar e a forte apreciação cambial americana detonaram a **Crise da Dívida Latino-Americana** (iniciada pela moratória do México em agosto de 1982), inauguração da "Década Perdida" no Brasil e na região — um exemplo clássico de *spillover* do Ciclo Financeiro Global sobre países com dívida em dólar a taxas flutuantes.

**A Vitória e a Lição Decisória:** Volcker resistiu a imensa pressão política de democratas e republicanos. A inflação desabou de **$13{,}5\%$ na média de 1980 para $3{,}2\%$ em 1983**, inaugurando a **Grande Moderação** (1984–2007) — um quarto de século de inflação baixa, juros cadentes e o maior *bull market* de renda fixa e ações da história moderna. **Lição central:** *A credibilidade de um Banco Central é um ativo de capital difícil de construir e instantâneo para destruir. Quando expectativas desancoram (NKPC com forte componente prospectivo), a desinflação exige quebrar o regime com um compromisso inequívoco acima do Princípio de Taylor ($\phi_\pi \gg 0$).*

---

### Dossiê 2 — George Soros e a "Quarta-Feira Negra" (16 de setembro de 1992): O Trilema de Mundell-Fleming em Tempo Real

**A Armadilha Cambial:** Em outubro de 1990, o Reino Unido aderiu ao **Mecanismo Europeu de Taxas de Câmbio (ERM)**, fixando a Libra Esterlina na paridade central de **DM 2,95 (marcos alemães)** com banda estreita de $\pm 6\%$ (piso em DM 2,778). O objetivo político era importar a credibilidade anti-inflacionária do *Bundesbank* alemão. O problema estrutural, porém, estava escrito nas equações do **Trilema de Mundell-Fleming** (Seção 2.5.2):
- O Reino Unido atravessava uma recessão severa (desemprego rumo a $10\%$, queda acentuada do mercado imobiliário e hipotecas majoritariamente atreladas a juros flutuantes) — precisava urgentemente de **juros mais baixos**.
- A Alemanha, por sua vez, vivia um gigantesco choque fiscal expansionista com a **Reunificação Alemã** (1990). Temendo inflação, o *Bundesbank* elevou as taxas de juros alemãs (taxa de desconto a **$8{,}75\%$** e taxa Lombard a **$9{,}75\%$** em julho de 1992).

Com **livre mobilidade de capitais** e **câmbio fixo ao marco**, o Reino Unido perdeu integralmente sua autonomia monetária: era forçado a manter juros em $10\%$ no meio de uma recessão apenas para impedir que a libra rompesse o piso de DM 2,778.

**O Ataque de 2ª Geração (Soros & Druckenmiller):** **Stanley Druckenmiller**, estrategista-chefe do *Quantum Fund*, e **George Soros** identificaram a assimetria perfeita de risco-retorno (um ataque especulativo clássico de **2ª Geração de Obstfeld**, Seção 2.6.4): se a paridade resistisse, o custo de carregamento da posição vendida era limitado; se o governo britânico capitulasse diante do custo político intolerável de juros altos, a libra desabaria instantaneamente. Em uma frase que entrou para o folclore de Wall Street, quando Druckenmiller propôs apostar US\$ 1,5 bilhão contra a libra, Soros respondeu: *"Isso é ridículo. Vá com tudo para a jugular."* O *Quantum Fund* montou uma posição vendida alavancada de aproximadamente **US\$ 10 bilhões em libras esterlinas** (financiada tomando empréstimos em libras e comprando marcos alemães e títulos europeus).

**O Dia do Colapso (16 de setembro de 1992):** Com ondas massivas de vendas atingindo Londres desde a madrugada, o Banco da Inglaterra interveio pesadamente comprando libras com suas reservas internacionais (gastando cerca de **US\$ 27 bilhões** em poucas horas). Às 11h00, o chanceler Norman Lamont anunciou um aumento emergencial da taxa básica de **$10\%$ para $12\%$**. O mercado não acreditou — interpretou o gesto como desespero, pois hipotecas britânicas não suportariam esse juro. Às 14h15, veio o ato final de desespero: promessa de elevar os juros para **$15\%$** a partir do dia seguinte. A libra continuou afundando. Às 19h30, o Reino Unido anunciou sua saída oficial do ERM e deixou a libra flutuar livremente.

**O Desfecho e a Lição Decisória:** A libra despencou cerca de **$15\%$ contra o marco** nas semanas seguintes; o Tesouro britânico contabilizou perdas diretas estimadas em **£ 3,3 bilhões**; o *Quantum Fund* lucrou aproximadamente **US\$ 1 bilhão** em poucos dias (rendendo a Soros o epíteto de *"o homem que quebrou o Banco da Inglaterra"*). Paradoxalmente, a "Quarta-Feira Negra" revelou-se uma bênção econômica ("Quarta-Feira Branca"): liberto da âncora cambial, o Reino Unido cortou juros, adotou formalmente o regime de **Metas de Inflação** em outubro de 1992 e viveu 15 anos ininterruptos de crescimento sólido. **Lição central:** *Paridades cambiais fixas que entram em conflito aberto com o ciclo doméstico em mercados de capitais abertos são insustentáveis; reservas internacionais não vencem a incoerência do Trilema quando o custo político de defender a moeda torna-se evidente.*

---

### Dossiê 3 — A Crise Financeira Global de 2008: Minsky, Acelerador Financeiro e o Arsenal Não-Convencional de Bernanke

**A Anatomia de um "Momento Minsky" Global:** Entre 2001 e 2006, um longo período de juros baixos, excesso de poupança global (*Global Savings Glut*) e desregulamentação financeira alimentou a maior bolha imobiliária da história moderna dos EUA. Bancos passaram do modelo *originate-to-hold* para o modelo ***originate-to-distribute***: originavam hipotecas *subprime* (para tomadores sem comprovação de renda ou entrada — financiamentos tipicamente **Ponzi** na classificação de Minsky), empacotavam-nas em *Mortgage-Backed Securities* (**MBS**) e reempacotavam as fatias mais arriscadas em *Collateralized Debt Obligations* (**CDOs**) que, por modelos estatísticos de correlação de cópula gaussiana defeituosos, recebiam selo **AAA** das agências de *rating*. Simultaneamente, a seguradora **AIG** vendeu mais de **US\$ 440 bilhões** em *Credit Default Swaps* (CDS) sem reservas adequadas, e grandes bancos de investimento operavam com alavancagem superior a **30:1** (uma queda de meros $3{,}3\%$ nos ativos zerava o patrimônio líquido!), financiados diariamente via mercado de *repo* de curtíssimo prazo (*overnight*).

**O Gatilho e a Corrida no *Shadow Banking*:** Quando o Fed elevou os juros de $1{,}0\%$ (2004) para $5{,}25\%$ (2006) e os preços das casas nos EUA caíram cerca de $30\%$ a partir do pico de 2006, a inadimplência *subprime* disparou. O ponto de ruptura sistêmica ocorreu em **15 de setembro de 2008**, com a falência do **Lehman Brothers** (então com **US\$ 639 bilhões** em ativos e US\$ 613 bilhões em dívidas — a maior quebra corporativa da história americana). No dia seguinte, o fundo monetário *Reserve Primary Fund* "quebrou o dólar" (*broke the buck*, cota caiu de US\$ 1,00 para US\$ 0,97 devido à exposição a papéis do Lehman), desencadeando uma **corrida bancária de Diamond-Dybvig no sistema bancário sombra (*shadow banking*)**: investidores institucionais sacaram mais de US\$ 300 bilhões de fundos monetários em dias, os *haircuts* no mercado de *repo* dispararam de $0\%$–$2\%$ para $20\%$–$50\%$ (Gorton & Metrick, 2012) e o mercado de *commercial paper* congelou completamente. O **Acelerador Financeiro** de Bernanke-Gertler atingiu potência máxima: o índice S&P 500 despencou **$57\%$** do pico ao vale, o PIB americano sofreu a pior contração desde a Grande Depressão e o comércio mundial retraiu-se mais de $12\%$ em 2009.

**A Resposta de Ben Bernanke e o Legado:** Ironicamente, o presidente do Fed em 2008 era **Ben Bernanke**, um dos maiores estudiosos acadêmicos da Grande Depressão de 1929 e coautor do modelo do Acelerador Financeiro. Recusando-se a repetir o erro contracionista do Fed de 1930–1932, Bernanke e o Tesouro (Hank Paulson) acionaram a maior intervenção macro-financeira da história em tempos de paz:
- Corte dos *Fed Funds* para o **Zero Lower Bound ($0{,}00\%$–$0{,}25\%$)** em dezembro de 2008, acompanhado de *Forward Guidance* explícito;
- Aprovação do **TARP** (US\$ 700 bilhões) para recapitalização bancária e resgate da AIG (US\$ 182 bilhões);
- Linhas emergenciais de liquidez globais (*swap lines* de dólares com bancos centrais estrangeiros, superando US\$ 580 bilhões) para conter a explosão do *Cross-Currency Basis*;
- Três rodadas de ***Quantitative Easing*** (QE1, QE2 e QE3 entre 2008 e 2014), expandindo o balanço do Federal Reserve de **US\$ 900 bilhões para US\$ 4,5 trilhões** ($25\%$ do PIB dos EUA).

**Lição Decisória:** *Crises sistêmicas não nascem apenas em bancos comerciais tradicionais com agências; elas migram para qualquer ponto do sistema onde exista transformação de maturidades com alavancagem elevada e colateral ilíquido. Em resposta direta a 2008, o Comitê de Basileia instituiu **Basileia III** (exigindo capital CET1 mais robusto, índice de alavancagem mínimo e os índices de liquidez LCR e NSFR).*

---

### Dossiê 4 — A Corrida Digital do Silicon Valley Bank (Março de 2023): Risco de *Duration* e Diamond-Dybvig à Velocidade da Fibra Ótica

**A Anatomia de um Erro Clássico de ALM (Gestão de Ativos e Passivos):** Durante o *boom* de liquidez da pandemia (2020–2021), o **Silicon Valley Bank (SVB)** — 16º maior banco dos EUA e principal casa bancária de startups de tecnologia e fundos de *Venture Capital* — viu seus depósitos mais do que triplicarem em dois anos: de **US\$ 62 bilhões** no final de 2019 para **US\$ 189 bilhões** no fim de 2021. Esse passivo possuía duas bombas-relógio silenciosas:
1. **Concentração extrema e ausência de seguro:** Mais de **$90\%$ dos depósitos do SVB ultrapassavam o teto de cobertura de US\$ 250 mil do FDIC** (eram contas de tesouraria corporativa de startups de milhões de dólares), tornando os depositantes hipersensíveis a qualquer rumor de insolvência;
2. **Descasamento brutal de *duration* sem hedge:** Sem demanda equivalente de empréstimos, a diretoria do SVB alocou cerca de **US\$ 120 bilhões** em títulos do Tesouro americano e MBS de agências com prazos longos (10+ anos) a rendimentos médios baixíssimos ($\approx 1{,}6\%$–$1{,}8\%$), classificando US\$ 91 bilhões como ***Held-to-Maturity* (HTM)** — uma categoria contábil que **não exige reconhecer perdas de marcação a mercado no lucro ou no capital regulatório** enquanto o título não for vendido — e removendo os *swaps* de proteção (*hedge*) de taxa de juros em 2022 para melhorar a margem de curto prazo!

**O Choque de Juros e a Implosão em 36 Horas:** Para combater a inflação pós-pandemia, o Fed executou o aperto monetário mais rápido em quatro décadas, elevando os *Fed Funds* de **$0{,}00\%$–$0{,}25\%$ (março de 2022) para $4{,}75\%$–$5{,}00\%$ (março de 2023)**. Com a disparada dos juros, o valor de mercado da carteira de títulos longos do SVB despencou, acumulando mais de **US\$ 15 bilhões em perdas não-realizadas** — valor praticamente igual a todo o patrimônio líquido contábil do banco (US\$ 16 bilhões)! Paralelamente, com o arrefecimento do *Venture Capital*, as startups começaram a queimar caixa e sacar depósitos.

Em **8 de março de 2023**, para cobrir saques, o SVB vendeu US\$ 21 bilhões de sua carteira *Available-for-Sale* (AFS) cristalizando um **prejuízo realizado de US\$ 1,8 bilhão** e anunciou uma emissão emergencial de US\$ 2,25 bilhões em ações. O sinal disparou o pânico imediato em grupos privados de WhatsApp, Slack e X (Twitter) da comunidade de *Venture Capital*. Na **quinta-feira, 9 de março de 2023**, depositantes tentaram sacar **US\$ 42 bilhões em um único dia** (quase $25\%$ de todos os depósitos do banco!) via aplicativos móveis e transferências eletrônicas, com mais **US\$ 100 bilhões** programados para sair na sexta-feira. Para comparação histórica, na corrida do Washington Mutual em 2008, levaram-se 10 dias para sacar US\$ 16,7 bilhões. Na manhã de **10 de março de 2023**, reguladores da Califórnia fecharam o SVB e nomearam o FDIC como liquidante.

**A Intervenção Sistêmica e a Lição Decisória:** Para impedir o contágio imediato para dezenas de bancos regionais americanos (Signature Bank caiu no fim de semana; First Republic semanas depois), o Fed, o Tesouro e o FDIC invocaram a exceção de risco sistêmico no domingo, 12 de março: garantiram integralmente todos os depositantes do SVB (inclusive não-segurados) e lançaram o **BTFP (*Bank Term Funding Program*)**, permitindo a bancos tomarem empréstimos de até 1 ano entregando títulos públicos **ao valor de face (par)** e não ao valor de mercado — um uso cirúrgico da função de Emprestador de Última Instância. **Lição central:** *Na era das redes sociais e do mobile banking, a corrida de Diamond-Dybvig não ocorre em filas físicas ao longo de semanas, mas em segundos digitais. Além disso, artifícios contábeis (como HTM) mascaram perdas econômicas de duration no balanço, mas não enganam o mercado quando a liquidez aperta.*

---

## 2.8 Matriz de Decisão Integrada: Da Teoria aos 4 Perfis Decisórios

O conhecimento macroeconômico avançado só cumpre sua missão nesta obra quando se converte em **protocolos concretos de ação** para quem toma decisões reais sob incerteza. A tabela abaixo sintetiza como cada um dos quatro perfis decisórios deve traduzir os modelos do Capítulo 2 em prática cotidiana:

| Dimensão Teórica do Cap. 2 | 1. Administrador Corporativo (CEO / CFO / Tesouraria) | 2. Investidor / Gestor de Portfólio (Buy-Side / Asset) | 3. Formador de Políticas (BC / Tesouro / Regulador) | 4. Consultor Estratégico / Quant / Cientista de Dados |
| :--- | :--- | :--- | :--- | :--- |
| **Regra de Taylor, ZLB e Modelo NK (Woodford-Hall)** | Projetar o ciclo da taxa de juros real (não apenas a taxa nominal de hoje) para definir o *timing* de emissão de debêntures (pré vs. pós-fixada) e travar *capex* antes de ciclos de aperto monetário. | Operar inclinação de curvas de juros (*steepeners/flatteners*) comparando a taxa implícita nos contratos DI/SOFR contra a taxa prescrita pela Regra de Taylor com projeção própria de $r^*$ e hiato. | Comunicar de forma disciplinada (*Forward Guidance*) e respeitar rigorosamente o Princípio de Taylor ($\phi_\pi > 0$) para manter equilíbrio determinado e minimizar a taxa de sacrifício. | Calibrar modelos DSGE/NK semi-estruturais, estimar $r^*$ via Filtro de Kalman (Laubach-Williams) e monitorar a condição de determinância de Bullard-Mitra em cenários contrafactuais. |
| **Dinâmica Fiscal ($r-g$), FTPL e Dominância Fiscal** | Incorporar risco soberano e probabilidade de aumento de carga tributária nos modelos de WACC e planejamento plurianual sempre que o déficit primário exigir $s^* - s > 2\%$ PIB. | Exigir prêmio de risco estrutural em títulos soberanos longos (NTN-B / Treasuries 10–30y) e reduzir exposição a duração nominal quando $r > g$ sem âncora fiscal crível (risco de FTPL / dominância fiscal). | Desenhar regras fiscais anticíclicas críveis (âncora de gasto + meta de primário compatível com $s^*$) e alongar a maturidade da dívida pública para afastar o limiar de dominância fiscal. | Construir simuladores estocásticos (*Fan Charts* Monte Carlo com choques correlacionados via Cholesky e prêmio de risco endógeno) para quantificar a probabilidade de explosão da Dívida/PIB. |
| **Arcabouço Fiscal (LC 200/2023), PAF/Dívida, Leeper & Geoeconomia** | Diversificar cadeias de suprimentos contra choques tarifários, monitorar o risco de *crowding-out* e de aumento tributário quando a rigidez orçamentária aperta o teto de gastos, e usar NTN-B/DI longos como *benchmark* de custo de capital. | Acompanhar mensalmente a participação de LFT na DPF, o Colchão de Liquidez e os leilões do Tesouro (PAF); identificar risco de colisão **AM/AF de Leeper** como gatilho para posições defensivas em câmbio e *steepening* da curva de juros. | Conter o crescimento real das despesas obrigatórias abaixo do teto de $2{,}5\%$ (evitando *shutdown* e *waivers*), reduzir LFT na DPF alongando com NTN-B/Pré, manter colchão de 6–10 meses e preservar o regime **AM/PF** com autonomia do BC. | Implementar simuladores determinísticos e estocásticos do orçamento federal (gatilho $70\%\to 50\%$, banda $[0{,}6\%, 2{,}5\%]$, compressão discricionária) e testes de estresse de composição da DPF sob choques conjuntos de Selic, IPCA e câmbio. |
| **Economia Aberta (Trilema, CIP/UIP, Dornbusch)** | Eliminar **descasamento de moedas**: fazer *hedge* sistemático (NDF/Swap) de dívidas em moeda forte não cobertas por receita exportadora, evitando falência de 3ª geração em choques cambiais. | Explorar o *Carry Trade* apenas com controle rigoroso de risco de cauda (*stop-loss* de volatilidade/VIX) e monitorar o *Cross-Currency Basis* como termômetro de estresse de liquidez em dólares. | Manter reservas internacionais robustas como seguro contra *Sudden Stops*, preservar câmbio flutuante sob metas de inflação e usar instrumentos macroprudenciais contra o Ciclo Financeiro Global. | Precificar *forwards* via CIP ajustada por *basis*, modelar *pass-through* cambial via SVAR e rodar testes de estresse de *overshooting* (+30% a +50%) sobre *covenants* de crédito corporativo. |
| **Crises Sistêmicas (Minsky, Diamond-Dybvig, SVB)** | Auditar o ALM da tesouraria (concentração bancária, liquidez de caixa, *duration* de aplicações financeiras) e manter estrutura de capital *Hedge* (nunca *Ponzi*) antes do topo do ciclo de crédito. | Monitorar indicadores antecedentes de Reinhart-Rogoff (*Credit-to-GDP gap*, alavancagem no *shadow banking*, perdas não-realizadas em carteiras bancárias HTM) para reduzir beta antes do "Momento Minsky". | Aplicar testes de estresse severos de liquidez digital (saques em 24h) e risco de taxa de juros na carteira bancária (IRRBB / Basileia III), mantendo pronto o protocolo de Bagehot para crises sistêmicas. | Implementar sistemas de alerta precoce (*Early Warning Systems*) combinando spreads de crédito, volatilidade de juros (índice MOVE), alavancagem bancária e redes de contágio interbancário. |

---

## 2.9 Walkthrough do Projeto Prático (`cap02_regra_taylor_dsge_estresse.py`)

Para transformar os modelos teóricos deste capítulo em ferramenta operacional executável, desenvolvemos o laboratório quantitativo completo em [`projetos_praticos/cap02_regra_taylor_dsge_estresse.py`](../projetos_praticos/cap02_regra_taylor_dsge_estresse.py).

### 2.9.1 Arquitetura Modular e Compatibilidade

O script foi projetado com arquitetura limpa orientada a objetos e *dataclasses* tipadas, seguindo boas práticas de engenharia financeira:

- **Zero risco de bloqueio por dependências ou rede:** Utiliza `NumPy` automaticamente para vetorização de alto desempenho quando instalado, mas conta com **fallback integral em Python padrão (`stdlib`)** — incluindo uma implementação exata de **Decomposição de Cholesky $3\times 3$** e cálculo de percentis em Python puro — garantindo execução idêntica em qualquer ambiente com Python 3.9+.
- **Camada de Ingestão Real + Modo Offline Determinístico (`MacroDataProvider`):** Incorpora um cliente HTTP real (`urllib.request`) pronto para consultar a API pública **SGS do Banco Central do Brasil** (série `432` Selic, `13522` IPCA 12m, `1` PTAX e `13762` Dívida Bruta/PIB) via flag `--live`. Por padrão (sem `--live`), executa em modo offline determinístico calibrado a um instantâneo realista de economia emergente (Selic $11{,}25\%$, IPCA $4{,}50\%$, Meta $3{,}00\%$, Fed Funds $4{,}50\%$, PTAX R\$ $5{,}60$, DBGG/PIB $78{,}0\%$, PIB $g = 2{,}2\%$, Primário $-0{,}5\%$ PIB).

### 2.9.2 Os Quatro Motores Quantitativos Implementados

1. **Módulo 1 — `NewKeynesianSimulator` (Sistema de 3 Equações + Diagnóstico Blanchard-Kahn):**
   - Recebe os parâmetros estruturais ($\beta = 0{,}99$, $\sigma = 1{,}50$, $\kappa = 0{,}18$, $r^* = 4{,}5\%$, $\pi^* = 3{,}0\%$, persistência do choque $\rho_u = 0{,}70$).
   - Calcula analiticamente a matriz de transição $M = A_0^{-1} A_1$, verifica a **condição exata de Bullard-Mitra-Woodford** ($\kappa \phi_\pi + (1-\beta)\phi_y > 0$) e computa os autovalores do mapa *forward* (exigindo ambos $|\lambda| > 1$ para determinância sob Blanchard-Kahn) bem como a solução fechada de Expectativas Racionais pelo Método dos Coeficientes a Determinar (*Minimum State Variable*).
   - Compara dois regimes diante de um choque de custos de $u_0 = +2{,}0$ p.p. ao longo de $20$ trimestres (5 anos):
     - **Regime Ativo (Princípio de Taylor respeitado: $\phi_\pi = +0{,}75 \implies \psi_\pi = 1{,}75$, $\phi_y = 0{,}25$):** A condição de Woodford resulta em $+0{,}1375 > 0$, ambos os autovalores têm módulo $|\lambda| = 1{,}179 > 1$ (equilíbrio único determinado). Ao elevar os juros reais acima da taxa neutra ($r > 4{,}5\%$), o Banco Central cria um hiato negativo moderado (sacrifício acumulado de $-3{,}30\%$ do PIB) e traz a inflação suavemente de volta à meta de $3{,}01\%$ em T20.
     - **Regime Passivo (Violação do Princípio de Taylor: $\phi_\pi = -0{,}35 \implies \psi_\pi = 0{,}65$, $\phi_y = 0{,}25$):** A condição de Woodford torna-se negativa ($-0{,}0605 < 0$) e um dos autovalores cai para dentro do círculo unitário ($|\lambda_1| = 0{,}898 < 1$) — **indeterminância!** Na simulação dinâmica, quando a inflação sobe para $4{,}87\%$ no 1º trimestre, o juro real **cai** abaixo da taxa neutra (de $4{,}50\%$ para $3{,}67\%$), estimulando a atividade econômica em vez de contê-la e disparando a inflação até o pico de $8{,}45\%$ ($8{,}31\%$ em T20).

2. **Módulo 2 — `DebtSustainabilitySimulator` (Fan Chart Estocástico Monte Carlo):**
   - Simula $N = 5{,}000$ trajetórias ao longo de $10$ anos para a equação exata $b_t = \frac{1 + r_t}{1 + g_t} b_{t-1} - s_t$.
   - Modela **choques macroeconômicos correlacionados** via fatoração de Cholesky: uma recessão (queda de $g_t$) simultaneamente derruba a arrecadação ($\rho_{g,s} = +0{,}60$) e eleva o prêmio de risco ($\rho_{r,g} = -0{,}55$, $\rho_{r,s} = -0{,}40$).
   - Incorpora **feedback não-linear de risco soberano**: sempre que $b_{t-1}$ ultrapassa o limiar de $85\%$ do PIB, o juro real efetivo sofre um adicional endógeno proporcional ao excesso de dívida — reproduzindo matematicamente o efeito bola de neve da Dominância Fiscal.
   - Contrasta o **Cenário Inercial** ($s = -0{,}5\%$ PIB, $r = 6{,}0\%$, $g = 2{,}2\%$, cujo primário estabilizador é $s^* = +2{,}90\%$ PIB — gerando **$95{,}4\%$ de probabilidade** de a Dívida/PIB romper $100\%$ em 10 anos, com mediana em $139{,}0\%$ PIB) contra o **Cenário de Âncora Fiscal Crível** ($s = +2{,}0\%$ PIB, queda do juro real para $4{,}5\%$ e maior crescimento $g = 2{,}7\%$, onde $s^* = +1{,}37\%$ PIB, a probabilidade de romper $100\%$ cai para **$2{,}3\%$** e a mediana recua para $70{,}9\%$ PIB).

3. **Módulo 3 — `OpenEconomyStressEngine` (CIP/UIP, *Carry Trade* e Estresse Cambial Corporativo):**
   - Calcula o câmbio futuro teórico de não-arbitragem (CIP): com Spot R\$ $5{,}60$, Selic $11{,}25\%$ e Fed Funds $4{,}50\%$, o futuro de 1 ano pela CIP é **R\$ 5,9617** (depreciação implícita pela UIP e *breakeven* do *Carry Trade* de $+6{,}46\%$), enquanto o futuro de mercado sob escassez de liquidez em dólar (R\$ $5{,}9409$) revela um ***Cross-Currency Basis* negativo de $-36{,}6$ bps** — fiel à convenção de Du, Tepper & Verdelhan (2018).
   - Executa um teste de estresse sobre o balanço de uma indústria brasileira típica (*Indústria Vértice Brasil S.A.*: EBITDA de R\$ $950$M com $20\%$ de exportação, dívida local de R\$ $1{,}2$ bi, dívida em dólar de US\$ $350$M, caixa de R\$ $650$M e *covenant* bancário de Dívida Líquida/EBITDA $\le 3{,}50\times$).
   - Submete a firma a choques combinados de desvalorização cambial e aperto monetário até um **Sudden Stop de 3ª Geração** ($+50\%$ no câmbio para R\$ $8{,}40$ e $+550$ bps na Selic): sem *hedge*, a empresa sofre perda patrimonial cambial direta de **R\$ 980 milhões** e **quebra o *covenant* bancário** ($3{,}55\times > 3{,}50\times$); com política disciplinada de *hedge* em $80\%$ da dívida externa, a alavancagem permanece sob controle ($2{,}75\times$), preservando a solvência da companhia.

4. **Módulo 4 — `TreasuryPolicySimulator` (Arcabouço Fiscal LC nº 200/2023 + Gestão Ativa da Dívida / PAF):**
   - **Submódulo 4A (Simulador Dinâmico da LC 200/2023 em 10 anos, 2025–2034):** Implementa exatamente o limite de crescimento real da despesa em $70\%$ da receita (com gatilho para $50\%$ se o primário ficar abaixo da meta menos $0{,}25$ p.p.), a banda $[0{,}6\%, 2{,}5\%]$, o piso de investimentos ($0{,}6\%$ PIB) e a dinâmica de rigidez das obrigatórias:
     - *Cenário A (Cumprimento da Meta + Controle de Obrigatórias a $1{,}8\%$ real):* Zero acionamentos do gatilho (`0x`), regime de $70\%$ preservado durante toda a década, primário avança de $+0{,}16\%$ para $+1{,}86\%$ do PIB, espaço discricionário fica preservado ($1{,}71\%$ a $2{,}43\%$ PIB) e a **DBGG estabiliza após pico de $83{,}9\%$ (2029) e cai para $82{,}2\%$ PIB em 2034**.
     - *Cenário B (Choque de Receita + Obrigatórias rígidas crescendo a $3{,}0\%$ real):* Descumpre a banda já em 2025, dispara repetidamente o **gatilho $70\% \to 50\%$ (`10x`)**, atinge o **piso de $0{,}60\%$ real** em 2027–2028, esmaga o espaço discricionário até **ficar negativo em 2029 (`-0,18%` PIB → `-1,89%` PIB em 2034 — `[ALERTA SHUTDOWN!]`)** e leva a **DBGG a $123{,}8\%$ PIB**.
   - **Submódulo 4B (Estresse de Composição da DPF / PAF sobre R\$ 7,5 trilhões | PIB R\$ 12,5 trilhões):** Contrasta três estratégias de composição (Alta LFT $48\%$, Alvo PAF Equilibrada $36\%$ LFT e Alongada $25\%$ LFT):
     - Sob **Choque de Selic (+300 bps)**, a carteira com $48\%$ em LFT sofre aumento imediato de **+R\$ 133 bi (+1,07% PIB)** em 12 meses, contra **+R\$ 109 bi (+0,88% PIB)** no Alvo PAF e apenas **+R\$ 84 bi (+0,67% PIB)** na carteira Alongada — uma economia fiscal de **R\$ 49 bilhões/ano**!
     - Sob **Crise de Confiança (+400 bps Selic / +250 bps IPCA / +25% Câmbio)**, o impacto cai de **+R\$ 314 bi (+2,51% PIB)** na carteira curta/LFT (colchão de **$6{,}7$ meses**) para **+R\$ 265 bi (+2,12% PIB)** na carteira alongada (prazo médio $5{,}3$ anos, vencimento em 12m reduzido para $17\%$ e **colchão de liquidez de $10{,}4$ meses**).

### 2.9.3 Como Executar e Expandir o Laboratório

No terminal, a partir da raiz do projeto, execute:

```bash
# Modo padrão (offline determinístico, 5.000 simulações Monte Carlo, seed=42)
python projetos_praticos/cap02_regra_taylor_dsge_estresse.py

# Personalizando número de trajetórias Monte Carlo e semente
python projetos_praticos/cap02_regra_taylor_dsge_estresse.py --simulations 10000 --seed 2026

# Tentando ingestão em tempo real da API do Banco Central do Brasil (BCB/SGS)
python projetos_praticos/cap02_regra_taylor_dsge_estresse.py --live
```

**Desafios sugeridos para aprofundamento quantitativo:** (a) adicione suavização de juros ($\rho_i = 0{,}80$) à Regra de Taylor no Módulo 1 e observe como a persistência da taxa de juros altera a taxa de sacrifício; (b) no Módulo 2, substitua choques normais por uma distribuição $t$-Student ($\nu = 4$ graus de liberdade) para capturar eventos fiscais de cauda gorda (como pandemias ou crises bancárias de Reinhart-Rogoff); (c) no Módulo 3, introduza o custo de margem de garantia (*margin call*) de derivativos cambiais sobre o caixa da empresa durante o pico do *overshooting*.

---

## 2.10 Demonstrações Formais (Apêndice Matemático do Capítulo)

Nesta seção demonstramos, com rigor completo e sem omitir passagens algébricas, os quatro teoremas estruturais que fundamentam a macroeconomia dinâmica Novo-Keynesiana e a sustentabilidade da dívida soberana.

---

### Teorema 2.1 (Equação de Euler Estocástica de Hall–Woodford e Curva IS Dinâmica)

**Enunciado.** Considere uma família representativa com preferência CRRA $u(C_t) = \frac{C_t^{1-\sigma} - 1}{1 - \sigma}$ ($\sigma > 0, \sigma \neq 1$; ou $u(C_t) = \ln C_t$ para $\sigma = 1$) maximizando a utilidade intertemporal esperada sob incerteza. Então:
1. Toda trajetória ótima interior satisfaz a **Equação de Euler Estocástica de Hall**:
   $$C_t^{-\sigma} = \beta \, \mathbb{E}_t \left[ C_{t+1}^{-\sigma} \frac{1 + i_t}{1 + \pi_{t+1}} \right]$$
2. Em uma economia fechada sem acumulação de capital ($C_t = Y_t$), a expansão log-linear de primeira ordem em torno do estado estacionário de inflação zero gera a **Curva IS Dinâmica de Woodford**:
   $$x_t = \mathbb{E}_t[x_{t+1}] - \frac{1}{\sigma} \Big(i_t - \mathbb{E}_t[\pi_{t+1}] - r_t^n\Big)$$
   onde $x_t \equiv \hat{y}_t - \hat{y}_t^n$ é o hiato do produto e $r_t^n \equiv \rho + \sigma \mathbb{E}_t[\Delta \hat{y}_{t+1}^n]$ (com $\rho \equiv -\ln \beta > 0$) é a taxa real natural de juros.

**Hipóteses.**
- Fator de desconto $\beta \in (0, 1)$, parâmetro de aversão relativa ao risco $\sigma > 0$, espaço de probabilidade filtrado $(\Omega, \mathcal{F}, \{\mathcal{F}_t\}_{t \ge 0}, \mathbb{P})$ com esperança condicional $\mathbb{E}_t[\cdot] \equiv \mathbb{E}[\cdot \mid \mathcal{F}_t]$.
- Solução interior $C_t > 0$ q.c., preços $P_t > 0$, taxa nominal $i_t$ mensurável em $\mathcal{F}_t$ com $1 + i_t > 0$, $1 + \pi_{t+1} \equiv P_{t+1}/P_t > 0$, e condição de transversalidade $\lim_{T\to\infty} \mathbb{E}_t[\beta^T C_{t+T}^{-\sigma} B_{t+T}/P_{t+T}] = 0$.
- Pequenas flutuações em torno do estado estacionário não estocástico ($\bar{C} = \bar{Y} > 0$, $\bar{\pi} = 0$, $1 + \bar{r} = \beta^{-1}$), justificando expansão de Taylor de primeira ordem (ignorando termos de variância condicional de segunda ordem $\mathcal{O}(\|\varepsilon\|^2)$).

**Demonstração.**

*Passo 1 — Derivação da Equação de Euler via Lagrangiano Intertemporal (e Princípio de Bellman).* A família escolhe processos adaptados $\{C_t, B_t\}_{t \ge 0}$ para maximizar $\mathbb{E}_0 \sum_{t=0}^\infty \beta^t u(C_t)$ sujeita à sequência de restrições orçamentárias reais (dividindo a restrição nominal por $P_t$):
$$C_t + \frac{B_t}{P_t} = \frac{1 + i_{t-1}}{1 + \pi_t}\frac{B_{t-1}}{P_{t-1}} + \frac{W_t N_t + \Pi_t - T_t}{P_t}$$
*(Equivalente, na formulação de programação dinâmica de Bellman, a $V_t(b_{t-1}) = \max_{C_t, b_t} \{ u(C_t) + \beta \mathbb{E}_t[V_{t+1}(b_t)] \}$ com $b_t \equiv B_t / P_t$.)*

Formamos o Lagrangiano estocástico com multiplicadores adaptados $\beta^t \lambda_t > 0$:
$$\mathcal{L} = \mathbb{E}_0 \sum_{t=0}^{\infty} \beta^t \left\{ u(C_t) + \lambda_t \left[ (1 + i_{t-1})\frac{B_{t-1}}{P_t} + \frac{W_t N_t + \Pi_t - T_t}{P_t} - C_t - \frac{B_t}{P_t} \right] \right\}$$
Considere uma variação admissível de $C_t$ e $B_t$ mensurável em $\mathcal{F}_t$ (mantendo todas as demais datas fixas exceto $C_{t+1}$). Pelas condições de primeira ordem de otimalidade em $t$:
1. Em relação a $C_t$:
   $$\frac{\partial \mathcal{L}}{\partial C_t} = 0 \implies u'(C_t) - \lambda_t = 0 \implies \lambda_t = u'(C_t) = C_t^{-\sigma}$$
   *(Observação: para $\sigma = 1$, $u(C_t) = \ln C_t$ e $u'(C_t) = C_t^{-1}$, de modo que $u'(C_t) = C_t^{-\sigma}$ vale uniformemente para todo $\sigma > 0$!)*
2. Em relação a $B_t$ (notando que $B_t$ aparece na restrição de $t$ com coeficiente $-\beta^t \lambda_t / P_t$ e na restrição de $t+1$ com coeficiente $+\beta^{t+1} \lambda_{t+1} (1 + i_t) / P_{t+1}$, e tomando esperança condicional $\mathbb{E}_t$):
   $$-\frac{\lambda_t}{P_t} + \beta \, \mathbb{E}_t \left[ \lambda_{t+1} \frac{1 + i_t}{P_{t+1}} \right] = 0$$
Multiplicando ambos os lados por $P_t$, usando $P_t / P_{t+1} = (1 + \pi_{t+1})^{-1}$ e substituindo $\lambda_t = C_t^{-\sigma}$ e $\lambda_{t+1} = C_{t+1}^{-\sigma}$:
$$C_t^{-\sigma} = \beta \, \mathbb{E}_t \left[ C_{t+1}^{-\sigma} \frac{1 + i_t}{1 + \pi_{t+1}} \right]$$

*Passo 2 — Log-Linearização de Primeira Ordem.* Reescrevemos a Equação de Euler usando exponenciais e logaritmos naturais. Defina $c_t \equiv \ln C_t$, $\tilde{i}_t \equiv \ln(1 + i_t) \approx i_t$, $\tilde{\pi}_{t+1} \equiv \ln(1 + \pi_{t+1}) \approx \pi_{t+1}$ e $\rho \equiv -\ln \beta > 0$ (donde $\beta = e^{-\rho}$). Dividindo ambos os lados por $C_t^{-\sigma}$:
$$1 = \mathbb{E}_t \left[ \exp\!\Big( -\rho - \sigma(c_{t+1} - c_t) + \tilde{i}_t - \tilde{\pi}_{t+1} \Big) \right]$$
Defina a variável aleatória $Z_{t+1} \equiv -\rho - \sigma \Delta c_{t+1} + \tilde{i}_t - \tilde{\pi}_{t+1}$. No estado estacionário determinístico ($\Delta c = 0$, $\tilde{\pi} = 0$, $\tilde{i} = \rho$), tem-se $Z = 0$ e $e^Z = 1$. Expandindo $e^{Z_{t+1}} = 1 + Z_{t+1} + \mathcal{O}(Z_{t+1}^2)$ em torno de $Z = 0$ e aplicando a linearidade de $\mathbb{E}_t[\cdot]$:
$$1 = \mathbb{E}_t[1 + Z_{t+1}] + \mathcal{O}(\|Z\|^2) \implies \mathbb{E}_t[Z_{t+1}] = 0 \quad \text{(em 1ª ordem)}$$
Substituindo a expressão de $Z_{t+1}$ (e usando a notação padrão $i_t \equiv \tilde{i}_t$, $\pi_{t+1} \equiv \tilde{\pi}_{t+1}$):
$$-\rho - \sigma \big(\mathbb{E}_t[c_{t+1}] - c_t\big) + i_t - \mathbb{E}_t[\pi_{t+1}] = 0$$
Isolando $c_t$:
$$c_t = \mathbb{E}_t[c_{t+1}] - \frac{1}{\sigma} \Big( i_t - \mathbb{E}_t[\pi_{t+1}] - \rho \Big)$$

*Passo 3 — Equilíbrio de Mercado de Bens e Transição para o Hiato do Produto.* Impondo o equilíbrio de mercado de bens $C_t = Y_t$ (logo $c_t = y_t \equiv \ln Y_t$, ou em desvios do estado estacionário $\hat{c}_t = \hat{y}_t$):
$$\hat{y}_t = \mathbb{E}_t[\hat{y}_{t+1}] - \frac{1}{\sigma} \Big( i_t - \mathbb{E}_t[\pi_{t+1}] - \rho \Big)$$
Subtraia $\hat{y}_t^n$ de ambos os lados e some e subtraia $\mathbb{E}_t[\hat{y}_{t+1}^n]$ no lado direito:
$$\underbrace{\hat{y}_t - \hat{y}_t^n}_{x_t} = \underbrace{\mathbb{E}_t[\hat{y}_{t+1} - \hat{y}_{t+1}^n]}_{\mathbb{E}_t[x_{t+1}]} + \mathbb{E}_t[\hat{y}_{t+1}^n - \hat{y}_t^n] - \frac{1}{\sigma} \Big( i_t - \mathbb{E}_t[\pi_{t+1}] - \rho \Big)$$
Colocando $-\frac{1}{\sigma}$ em evidência:
$$x_t = \mathbb{E}_t[x_{t+1}] - \frac{1}{\sigma} \Big( i_t - \mathbb{E}_t[\pi_{t+1}] - \underbrace{\big(\rho + \sigma \mathbb{E}_t[\Delta \hat{y}_{t+1}^n]\big)}_{r_t^n} \Big) \qquad \blacksquare$$

**Observação de Rigor.** Se $Z_{t+1}$ for condicionalmente Gaussiano ($\Delta c_{t+1} \sim \mathcal{N}$), a identidade exata (sem truncamento de 1ª ordem) da função geradora de momentos log-normal fornece $\mathbb{E}_t[e^{Z_{t+1}}] = \exp\!\left(\mathbb{E}_t[Z_{t+1}] + \frac{1}{2}\operatorname{Var}_t(Z_{t+1})\right) = 1$, donde surge o termo de **poupança precaucional** $-\frac{\sigma}{2}\operatorname{Var}_t(\Delta c_{t+1})$ na taxa natural de juros! A Curva IS linear de Woodford omite esse termo de 2ª ordem sob a aproximação de certeza equivalente (*certainty equivalence*), razão pela qual crises de alta incerteza ($\operatorname{Var}_t \uparrow$) derrubam $r_t^n$ além do previsto pelo modelo linear.

---

### Teorema 2.2 (Curva de Phillips Novo-Keynesiana sob Precificação Escalonada de Calvo)

**Enunciado.** Considere um contínuo $[0, 1]$ de firmas monopolisticamente competitivas (agregador Dixit–Stiglitz com elasticidade $\epsilon > 1$) sujeitas à rigidez de Calvo com probabilidade $\theta \in (0, 1)$ de manter o preço fixo em cada período, tecnologia linear $Y_t(j) = A_t N_t(j)$ (custo marginal real comum $MC_t^r = \frac{W_t}{P_t A_t}$) e custo marginal em desvios proporcionais ao hiato do produto $\widehat{mc}_t = (\sigma + \varphi) x_t$. Então, a dinâmica de primeira ordem da inflação $\pi_t \equiv \ln(P_t / P_{t-1})$ em torno do estado estacionário de inflação zero satisfaz a **Curva de Phillips Novo-Keynesiana (NKPC)**:
$$\pi_t = \beta \, \mathbb{E}_t[\pi_{t+1}] + \kappa x_t, \qquad \text{com } \kappa = \frac{(1 - \theta)(1 - \beta \theta)}{\theta}(\sigma + \varphi) > 0$$

**Hipóteses.**
- Elasticidade de substituição $\epsilon > 1$, parâmetro de rigidez de Calvo $\theta \in (0, 1)$, fator de desconto $\beta \in (0, 1)$, aversão ao risco $\sigma > 0$, inverso da elasticidade de Frisch $\varphi > 0$.
- Demanda por variedade $j$: $Y_{t+k|t} = \left(\frac{P_t^*}{P_{t+k}}\right)^{-\epsilon} Y_{t+k}$, com índice agregado de preços $P_t = \left(\int_0^1 P_t(j)^{1-\epsilon}\,dj\right)^{\frac{1}{1-\epsilon}}$.
- Função de custo nominal linear no produto $\Psi_{t+k}(Y_{t+k|t}) = MC_{t+k}^n \cdot Y_{t+k|t}$, onde $MC_{t+k}^n \equiv P_{t+k} MC_{t+k}^r$ independe do nível de produção individual da firma $j$ (rendimentos constantes ao trabalho, $\alpha = 0$).
- Estado estacionário de inflação zero ($\bar{\pi} = 0$, $\bar{P}^* = \bar{P}$, custo marginal real estacionário $\overline{MC}^r = \frac{\epsilon - 1}{\epsilon} = \mathcal{M}^{-1}$).

**Demonstração.**

*Passo 1 — Problema de Otimização da Firma e Condição de Primeira Ordem.* Uma firma sorteada em $t$ (fração $1 - \theta$) escolhe o preço ótimo $P_t^* > 0$ para maximizar o valor presente esperado dos lucros nominais enquanto $P_t^*$ permanecer vigente (o que ocorre em $t+k$ com probabilidade $\theta^k$):
$$\max_{P_t^*} \; \mathbb{E}_t \sum_{k=0}^{\infty} (\beta \theta)^k \Lambda_{t,t+k} \left[ P_t^* \left(\frac{P_t^*}{P_{t+k}}\right)^{-\epsilon} Y_{t+k} - MC_{t+k}^n \left(\frac{P_t^*}{P_{t+k}}\right)^{-\epsilon} Y_{t+k} \right]$$
onde $\Lambda_{t,t+k} = \frac{U'(C_{t+k})}{U'(C_t)}\frac{P_t}{P_{t+k}}$. Diferenciando termo a termo em relação a $P_t^*$ (a convergência uniforme sob $\beta \theta < 1$ permite derivar sob o somatório) e igualando a zero:
$$\mathbb{E}_t \sum_{k=0}^{\infty} (\beta \theta)^k \Lambda_{t,t+k} \left[ (1 - \epsilon) \left(\frac{P_t^*}{P_{t+k}}\right)^{-\epsilon} Y_{t+k} + \epsilon \, MC_{t+k}^n \frac{1}{P_t^*} \left(\frac{P_t^*}{P_{t+k}}\right)^{-\epsilon} Y_{t+k} \right] = 0$$
Multiplicando por $\frac{P_t^*}{1 - \epsilon}$, notando que $Y_{t+k|t} = (P_t^*/P_{t+k})^{-\epsilon} Y_{t+k}$ e definindo o *markup* desejado $\mathcal{M} \equiv \frac{\epsilon}{\epsilon - 1} > 1$:
$$\mathbb{E}_t \sum_{k=0}^{\infty} (\beta \theta)^k \Lambda_{t,t+k} Y_{t+k|t} \Big( P_t^* - \mathcal{M} \, MC_{t+k}^n \Big) = 0$$
Dividindo por $P_{t-1}$ e usando $MC_{t+k}^n = P_{t+k} MC_{t+k}^r$:
$$\mathbb{E}_t \sum_{k=0}^{\infty} (\beta \theta)^k \Lambda_{t,t+k} Y_{t+k|t} \left( \frac{P_t^*}{P_{t-1}} - \mathcal{M} \, MC_{t+k}^r \frac{P_{t+k}}{P_{t-1}} \right) = 0$$

*Passo 2 — Log-Linearização do Preço Ótimo $p_t^*$.* No estado estacionário de inflação zero, $\frac{\bar{P}^*}{\bar{P}} = 1$, $\frac{\bar{P}_{t+k}}{\bar{P}_{t-1}} = 1$ e $\mathcal{M} \overline{MC}^r = 1$, de modo que o termo entre parênteses se anula exatamente em cada $k$! Portanto, ao expandir em 1ª ordem, todas as derivadas em relação ao peso $\Lambda_{t,t+k} Y_{t+k|t}$ multiplicam zero e desaparecem! Restam apenas as variações de 1ª ordem do fator entre parênteses (com $\bar{\Lambda}\bar{Y} > 0$ cancelando-se):
$$\mathbb{E}_t \sum_{k=0}^{\infty} (\beta \theta)^k \Big[ (p_t^* - p_{t-1}) - \big(\widehat{mc}_{t+k} + p_{t+k} - p_{t-1}\big) \Big] = 0$$
onde $p_t \equiv \ln P_t$, $p_t^* \equiv \ln P_t^*$ e $\widehat{mc}_t \equiv \ln(MC_t^r / \overline{MC}^r)$. Cancelando $-p_{t-1}$ e usando $\sum_{k=0}^{\infty} (\beta\theta)^k = \frac{1}{1 - \beta\theta}$ (já que $0 < \beta\theta < 1$):
$$\frac{p_t^*}{1 - \beta\theta} = \mathbb{E}_t \sum_{k=0}^{\infty} (\beta\theta)^k \big(\widehat{mc}_{t+k} + p_{t+k}\big)$$
Logo, o log-preço ótimo de Calvo é:
$$p_t^* = (1 - \beta\theta) \mathbb{E}_t \sum_{k=0}^{\infty} (\beta\theta)^k \big(\widehat{mc}_{t+k} + p_{t+k}\big)$$
Separando o termo $k = 0$ e reindexando $j = k - 1$ na cauda $k \ge 1$ (e aplicando a Lei das Expectativas Iteradas $\mathbb{E}_t[\mathbb{E}_{t+1}[\cdot]] = \mathbb{E}_t[\cdot]$), obtemos a forma recursiva:
$$p_t^* = (1 - \beta\theta)\big(\widehat{mc}_t + p_t\big) + \beta\theta \, \mathbb{E}_t[p_{t+1}^*]$$
Subtraindo $p_t$ de ambos os lados e somando/subtraindo $\beta\theta \mathbb{E}_t[p_{t+1}]$ no lado direito:
$$p_t^* - p_t = (1 - \beta\theta)\widehat{mc}_t + \beta\theta \, \mathbb{E}_t[p_{t+1}^* - p_{t+1}] + \beta\theta \, \mathbb{E}_t[\pi_{t+1}] \tag{A}$$

*Passo 3 — Agregação do Índice de Preços.* Pela Lei dos Grandes Números sobre o contínuo de firmas, uma fração $\theta$ mantém a distribuição de preços de $t-1$ e uma fração $1 - \theta$ fixa o novo preço $P_t^*$:
$$P_t^{1-\epsilon} = \theta P_{t-1}^{1-\epsilon} + (1 - \theta)(P_t^*)^{1-\epsilon}$$
Dividindo ambos os lados por $P_t^{1-\epsilon}$:
$$1 = \theta \left(\frac{P_{t-1}}{P_t}\right)^{1-\epsilon} + (1 - \theta)\left(\frac{P_t^*}{P_t}\right)^{1-\epsilon} = \theta e^{-(1-\epsilon)\pi_t} + (1 - \theta) e^{(1-\epsilon)(p_t^* - p_t)}$$
Expandindo $e^u = 1 + u + \mathcal{O}(u^2)$ em torno de $\pi = 0$ e $p^* - p = 0$:
$$1 = \theta\big[1 - (1-\epsilon)\pi_t\big] + (1 - \theta)\big[1 + (1-\epsilon)(p_t^* - p_t)\big] + \mathcal{O}(\|\cdot\|^2)$$
Como $\theta + (1-\theta) = 1$ e $1 - \epsilon \neq 0$, dividindo por $(1 - \epsilon)$ obtemos a identidade de agregação de primeira ordem:
$$\theta \pi_t = (1 - \theta)(p_t^* - p_t) \implies p_t^* - p_t = \frac{\theta}{1 - \theta} \pi_t \tag{B}$$

*Passo 4 — Obtenção da NKPC e Forma Fechada de $\kappa$.* Substituindo (B) — tanto em $t$ quanto avançada em $t+1$ — dentro da equação recursiva (A):
$$\frac{\theta}{1 - \theta}\pi_t = (1 - \beta\theta)\widehat{mc}_t + \beta\theta \cdot \frac{\theta}{1 - \theta}\mathbb{E}_t[\pi_{t+1}] + \beta\theta \, \mathbb{E}_t[\pi_{t+1}]$$
Agrupando os coeficientes de $\mathbb{E}_t[\pi_{t+1}]$ no lado direito:
$$\beta\theta\left(\frac{\theta}{1-\theta} + 1\right) = \beta\theta\left(\frac{1}{1-\theta}\right) = \frac{\beta\theta}{1 - \theta}$$
Logo:
$$\frac{\theta}{1 - \theta}\pi_t = (1 - \beta\theta)\widehat{mc}_t + \frac{\beta\theta}{1 - \theta}\mathbb{E}_t[\pi_{t+1}]$$
Multiplicando ambos os lados por $\frac{1 - \theta}{\theta} > 0$:
$$\pi_t = \beta \, \mathbb{E}_t[\pi_{t+1}] + \frac{(1 - \theta)(1 - \beta\theta)}{\theta}\widehat{mc}_t$$
Por fim, substituindo $\widehat{mc}_t = (\sigma + \varphi) x_t$, chegamos à NKPC em forma fechada:
$$\pi_t = \beta \, \mathbb{E}_t[\pi_{t+1}] + \kappa x_t, \qquad \kappa = \frac{(1 - \theta)(1 - \beta\theta)}{\theta}(\sigma + \varphi) > 0 \qquad \blacksquare$$

**Observação de Rigor.** Se a tecnologia exibir rendimentos decrescentes ao trabalho $Y_t(j) = A_t N_t(j)^{1-\alpha}$ ($\alpha \in (0, 1)$), o custo marginal individual depende da produção própria da firma $j$, introduzindo o fator de complementaridade estratégica $\Theta = \frac{1-\alpha}{1-\alpha+\alpha\epsilon} \in (0, 1)$ na inclinação e elevando a elasticidade do custo marginal ao hiato para $\sigma + \frac{\varphi+\alpha}{1-\alpha}$, o que gera $\kappa = \frac{(1-\theta)(1-\beta\theta)}{\theta}\frac{1-\alpha}{1-\alpha+\alpha\epsilon}\left(\sigma + \frac{\varphi+\alpha}{1-\alpha}\right)$. Ademais, note o papel crucial da hipótese de **inflação estacionária zero** ($\bar{\pi} = 0$): com inflação tendencial positiva ($\bar{\pi} > 0$), a dispersão de preços relativos torna-se de primeira ordem e a NKPC adquire termos dinâmicos adicionais (Ascari & Sbordone, 2014).

---

### Teorema 2.3 (Condição de Determinância de Blanchard–Kahn / Princípio de Taylor — Woodford)

**Enunciado.** Considere o sistema Novo-Keynesiano homogêneo de 3 equações (em desvios do estado estacionário, $r_t^n = u_t = 0$) com regra de Taylor contemporânea $i_t = (1 + \phi_\pi)\pi_t + \phi_y x_t$:
$$\begin{cases}
x_t = \mathbb{E}_t[x_{t+1}] - \sigma^{-1}\big(i_t - \mathbb{E}_t[\pi_{t+1}]\big) \\
\pi_t = \beta \mathbb{E}_t[\pi_{t+1}] + \kappa x_t \\
i_t = (1 + \phi_\pi)\pi_t + \phi_y x_t
\end{cases}$$
Reduzindo o sistema à forma canônica $\mathbb{E}_t[z_{t+1}] = A z_t$ com $z_t \equiv (x_t, \pi_t)^\top$: sob pesos $\psi_\pi \equiv 1 + \phi_\pi \ge 0$ e $\phi_y \ge 0$ (em particular para quaisquer $\phi_\pi, \phi_y \ge 0$), **ambos os autovalores $\mu_1, \mu_2 \in \mathbb{C}$ de $A$ situam-se estritamente fora do círculo unitário** ($|\mu_1| > 1$ e $|\mu_2| > 1$ — condição de determinância única de Blanchard–Kahn) **se e somente se**:
$$\kappa \phi_\pi + (1 - \beta)\phi_y > 0$$

**Hipóteses.**
- Parâmetros estruturais estritamente positivos: $\beta \in (0, 1)$, $\sigma > 0$, $\kappa > 0$.
- Pesos de política monetária satisfazendo $\psi_\pi \equiv 1 + \phi_\pi \ge 0$ e $\phi_y \ge 0$ (abrangendo tanto regimes ativos $\phi_\pi \ge 0$ quanto regimes passivos moderados $-1 \le \phi_\pi < 0$).
- Ambas as variáveis em $z_t = (x_t, \pi_t)^\top$ são não pré-determinadas (*jump variables*).

**Demonstração.**

*Passo 1 — Redução à Forma Matricial $\mathbb{E}_t[z_{t+1}] = A z_t$.* Da NKPC $\pi_t = \beta \mathbb{E}_t[\pi_{t+1}] + \kappa x_t$, isolamos $\mathbb{E}_t[\pi_{t+1}]$ (legítimo pois $\beta > 0$):
$$\mathbb{E}_t[\pi_{t+1}] = -\frac{\kappa}{\beta} x_t + \frac{1}{\beta} \pi_t \tag{1}$$
Substituindo a Regra de Taylor $i_t = \psi_\pi \pi_t + \phi_y x_t$ (com $\psi_\pi = 1 + \phi_\pi$) na Curva IS Dinâmica e isolando $\mathbb{E}_t[x_{t+1}]$:
$$\mathbb{E}_t[x_{t+1}] = x_t + \frac{1}{\sigma}\big(\psi_\pi \pi_t + \phi_y x_t - \mathbb{E}_t[\pi_{t+1}]\big)$$
Substituindo (1) nessa expressão:
$$\begin{aligned}
\mathbb{E}_t[x_{t+1}] &= \left(1 + \frac{\phi_y}{\sigma}\right) x_t + \frac{\psi_\pi}{\sigma}\pi_t - \frac{1}{\sigma}\left(-\frac{\kappa}{\beta} x_t + \frac{1}{\beta}\pi_t\right) \\
&= \left(1 + \frac{\phi_y}{\sigma} + \frac{\kappa}{\sigma\beta}\right) x_t + \frac{\beta \psi_\pi - 1}{\sigma\beta}\pi_t
\end{aligned} \tag{2}$$
Reunindo (2) e (1) em notação matricial $\mathbb{E}_t[z_{t+1}] = A z_t$:
$$A = \begin{pmatrix} 1 + \dfrac{\phi_y}{\sigma} + \dfrac{\kappa}{\sigma\beta} & \dfrac{\beta\psi_\pi - 1}{\sigma\beta} \\[10pt] -\dfrac{\kappa}{\beta} & \dfrac{1}{\beta} \end{pmatrix}$$

*Passo 2 — Traço, Determinante e Polinômio Característico.* O polinômio característico de $A$ é $p(\mu) \equiv \det(A - \mu I_2) = \mu^2 - \operatorname{tr}(A)\mu + \det(A)$. Calculamos explicitamente o traço e o determinante:
$$\operatorname{tr}(A) = 1 + \frac{1}{\beta} + \frac{\phi_y}{\sigma} + \frac{\kappa}{\sigma\beta}$$
$$\begin{aligned}
\det(A) &= \frac{1}{\beta}\left(1 + \frac{\phi_y}{\sigma} + \frac{\kappa}{\sigma\beta}\right) - \left(-\frac{\kappa}{\beta}\right)\left(\frac{\beta\psi_\pi - 1}{\sigma\beta}\right) \\
&= \frac{1}{\beta} + \frac{\phi_y}{\sigma\beta} + \frac{\kappa}{\sigma\beta^2} + \frac{\kappa\beta\psi_\pi - \kappa}{\sigma\beta^2} \\
&= \frac{\sigma + \phi_y + \kappa\psi_\pi}{\sigma\beta}
\end{aligned}$$
*(Note o cancelamento algébrico exato do termo $\pm \frac{\kappa}{\sigma\beta^2}$.)*

*Passo 3 — Critério de Schur–Cohn para Raízes Fora do Círculo Unitário.* Como $\beta \in (0, 1)$, $\sigma > 0$, $\kappa > 0$, $\phi_y \ge 0$ e $\psi_\pi \ge 0$, verificamos imediatamente duas desigualdades estritas:
1. $\det(A) = \dfrac{\sigma + \phi_y + \kappa\psi_\pi}{\sigma\beta} \ge \dfrac{\sigma}{\sigma\beta} = \dfrac{1}{\beta} > 1$.
2. $\operatorname{tr}(A) = 1 + \dfrac{1}{\beta} + \dfrac{\phi_y}{\sigma} + \dfrac{\kappa}{\sigma\beta} > 1 + 1 = 2 > 0$, donde $p(-1) = 1 + \operatorname{tr}(A) + \det(A) > 1 + 2 + 1 = 4 > 0$.

Mostremos agora que, dado $\det(A) > 1$ e $p(-1) > 0$, ambas as raízes $\mu_1, \mu_2$ de $p(\mu) = 0$ satisfazem $|\mu_1| > 1$ e $|\mu_2| > 1$ **se e somente se** $p(1) > 0$:
- *Caso 1 (Raízes complexas conjugadas, $\Delta = \operatorname{tr}(A)^2 - 4\det(A) < 0$):* Então $\mu_2 = \bar{\mu}_1$ e $|\mu_1|^2 = |\mu_2|^2 = \mu_1\mu_2 = \det(A) > 1$, logo $|\mu_1| = |\mu_2| > 1$. Simultaneamente, $p(1) = (1 - \mu_1)(1 - \bar{\mu}_1) = |1 - \mu_1|^2 > 0$ (pois $\mu_1 \notin \mathbb{R}$). A equivalência vale trivialmente.
- *Caso 2 (Raízes reais $\mu_1 \le \mu_2$):* Como $\mu_1 \mu_2 = \det(A) > 1$ e $\mu_1 + \mu_2 = \operatorname{tr}(A) > 2$, ambas as raízes são **estritamente positivas** ($\mu_2 \ge \mu_1 > 0$) e pelo menos a maior excede $1$ ($\mu_2 > 1$, pois $\mu_1\mu_2 > 1$). Logo:
  - Se $\mu_1 > 1$ (ambas fora do círculo unitário), então $1 - \mu_1 < 0$ e $1 - \mu_2 < 0$, portanto $p(1) = (1 - \mu_1)(1 - \mu_2) > 0$.
  - Reciprocamente, se $p(1) = (1 - \mu_1)(1 - \mu_2) > 0$, como $\mu_2 > 1 \implies 1 - \mu_2 < 0$, segue obrigatoriamente $1 - \mu_1 < 0$, isto é, $\mu_1 > 1$ (e $\mu_2 \ge \mu_1 > 1$). Se $p(1) \le 0$, então $0 < \mu_1 \le 1 < \mu_2$, gerando uma raiz no disco unitário fechado (indeterminância!).

*Passo 4 — Avaliação Explícita de $p(1) > 0$.* Calculamos $p(1) = 1 - \operatorname{tr}(A) + \det(A)$ com denominador comum $\sigma\beta > 0$:
$$\begin{aligned}
p(1) &= 1 - \left(1 + \frac{1}{\beta} + \frac{\phi_y}{\sigma} + \frac{\kappa}{\sigma\beta}\right) + \frac{\sigma + \phi_y + \kappa(1 + \phi_\pi)}{\sigma\beta} \\
&= \frac{-\sigma - \beta\phi_y - \kappa + \sigma + \phi_y + \kappa + \kappa\phi_\pi}{\sigma\beta} \\
&= \frac{\kappa\phi_\pi + (1 - \beta)\phi_y}{\sigma\beta}
\end{aligned}$$
Como $\sigma\beta > 0$, conclui-se rigorosamente:
$$|\mu_1| > 1 \ \text{e}\ |\mu_2| > 1 \iff p(1) > 0 \iff \kappa\phi_\pi + (1 - \beta)\phi_y > 0 \qquad \blacksquare$$

**Observação de Rigor.** Pelo Teorema de Blanchard & Kahn (1980), como há $2$ variáveis não pré-determinadas ($x_t, \pi_t$) e $0$ variáveis pré-determinadas, a existência de **exatamente 2 autovalores de $A$ com $|\mu| > 1$** garante que $A^{-1}$ tem raio espectral $\rho(A^{-1}) < 1$, assegurando que a única solução limitada de $\mathbb{E}_t[z_{t+1}] = A z_t + c_t$ é $z_t = -\sum_{k=0}^\infty A^{-(k+1)}\mathbb{E}_t[c_{t+k}]$ (equilíbrio determinado). Quando $\kappa\phi_\pi + (1-\beta)\phi_y < 0$, tem-se $0 < \mu_1 < 1 < \mu_2$: o autovetor associado a $\mu_1$ permite acoplar choques arbitrários de crença auto-realizável (*sunspots*) sem violar a estabilidade! Observe ainda o caso limite $\phi_\pi = 0, \phi_y = 0$: então $p(1) = 0$ ($\mu_1 = 1$, raiz unitária) — a indeterminância clássica do nível de preços sob taxa nominal fixa de Sargent–Wallace (1975).

---

### Teorema 2.4 (Dinâmica da Dívida/PIB e Condição de Transversalidade *No-Ponzi*)

**Enunciado.** Considere a restrição orçamentária nominal do governo sem monetização ($\Delta M_t = 0$), $B_t = (1 + i_t) B_{t-1} + G_t - T_t$, e defina $b_t \equiv \frac{B_t}{P_t Y_t}$, $s_t \equiv \frac{T_t - G_t}{P_t Y_t}$, $1 + \pi_t \equiv \frac{P_t}{P_{t-1}}$, $1 + g_t \equiv \frac{Y_t}{Y_{t-1}}$ e $1 + r_t \equiv \frac{1 + i_t}{1 + \pi_t}$. Então:
1. A razão Dívida/PIB obedece exatamente à lei de movimento:
   $$\Delta b_t \equiv b_t - b_{t-1} = \left(\frac{r_t - g_t}{1 + g_t}\right) b_{t-1} - s_t$$
2. Iterando recursivamente a partir de $t = 1$ até um horizonte $T \ge 1$, vale a identidade exata:
   $$b_0 = \sum_{k=1}^{T} \left(\prod_{j=1}^{k} \frac{1 + g_j}{1 + r_j}\right) s_k + \left(\prod_{j=1}^{T} \frac{1 + g_j}{1 + r_j}\right) b_T$$
3. Sob a **Condição de Transversalidade (*No-Ponzi Game*)** $\lim_{T \to \infty} \left(\prod_{j=1}^{T} \frac{1 + g_j}{1 + r_j}\right) b_T = 0$, a solvência soberana equivale à **Restrição Orçamentária Intertemporal**:
   $$b_0 = \sum_{k=1}^{\infty} \left(\prod_{j=1}^{k} \frac{1 + g_j}{1 + r_j}\right) s_k$$

**Hipóteses.**
- Preços e produto real estritamente positivos ($P_t > 0, Y_t > 0$ para todo $t \ge 0$), implicando $1 + \pi_t > 0$ e $1 + g_t > 0$.
- Fatores brutos de juros estritamente positivos: $1 + i_t > 0$, logo $1 + r_t = \frac{1+i_t}{1+\pi_t} > 0$ para todo $t \ge 1$.
- Ausência de senhoriagem ($\Delta M_t = 0$) e trajetória determinística (previsão perfeita) ou, no caso estocástico, tomada de valor esperado sob medida neutra ao risco.

**Demonstração.**

*Passo 1 — Derivação Exata de $\Delta b_t$.* Dividindo ambos os lados da restrição orçamentária nominal $B_t = (1 + i_t) B_{t-1} - (T_t - G_t)$ pelo PIB nominal $P_t Y_t > 0$:
$$\frac{B_t}{P_t Y_t} = (1 + i_t) \frac{B_{t-1}}{P_t Y_t} - \frac{T_t - G_t}{P_t Y_t}$$
Multiplicando e dividindo o primeiro termo do lado direito por $P_{t-1} Y_{t-1} > 0$:
$$b_t = (1 + i_t) \left(\frac{B_{t-1}}{P_{t-1} Y_{t-1}}\right) \left(\frac{P_{t-1}}{P_t}\right) \left(\frac{Y_{t-1}}{Y_t}\right) - s_t = \frac{1 + i_t}{(1 + \pi_t)(1 + g_t)} b_{t-1} - s_t$$
Aplicando a definição exata de taxa real de juros de Fisher $1 + r_t = \frac{1 + i_t}{1 + \pi_t}$:
$$b_t = \left(\frac{1 + r_t}{1 + g_t}\right) b_{t-1} - s_t \tag{I}$$
Subtraindo $b_{t-1}$ de ambos os lados de (I):
$$\Delta b_t = b_t - b_{t-1} = \left(\frac{1 + r_t}{1 + g_t} - 1\right) b_{t-1} - s_t = \left(\frac{r_t - g_t}{1 + g_t}\right) b_{t-1} - s_t$$

*Passo 2 — Iteração Recursiva para a Frente (Prova por Indução Finita).* Defina o fator de desconto ajustado pelo crescimento no período $j$:
$$q_j \equiv \frac{1 + g_j}{1 + r_j} > 0, \qquad Q_k \equiv \prod_{j=1}^{k} q_j = \prod_{j=1}^{k} \frac{1 + g_j}{1 + r_j}$$
Multiplicando (I) por $q_t = \frac{1+g_t}{1+r_t}$ e isolando $b_{t-1}$:
$$b_{t-1} = q_t s_t + q_t b_t \tag{II}$$
Provamos por indução matemática sobre $T \ge 1$ que:
$$b_0 = \sum_{k=1}^{T} Q_k s_k + Q_T b_T \tag{III}$$
- *Base ($T = 1$):* Avaliando (II) em $t = 1$, obtemos $b_0 = q_1 s_1 + q_1 b_1 = Q_1 s_1 + Q_1 b_1$. Verdadeiro.
- *Passo indutivo:* Suponha que (III) vale para um inteiro $T \ge 1$. Aplicando (II) em $t = T + 1$, temos $b_T = q_{T+1} s_{T+1} + q_{T+1} b_{T+1}$. Substituindo na hipótese de indução e observando que $Q_T \cdot q_{T+1} = Q_{T+1}$:
  $$\begin{aligned}
  b_0 &= \sum_{k=1}^{T} Q_k s_k + Q_T \big(q_{T+1} s_{T+1} + q_{T+1} b_{T+1}\big) \\
  &= \sum_{k=1}^{T} Q_k s_k + Q_{T+1} s_{T+1} + Q_{T+1} b_{T+1} \\
  &= \sum_{k=1}^{T+1} Q_k s_k + Q_{T+1} b_{T+1}
  \end{aligned}$$
Logo, (III) vale para todo $T \ge 1$.

*Passo 3 — Passagem ao Limite sob Transversalidade (No-Ponzi).* Tomando o limite quando $T \to \infty$ em (III):
$$b_0 - \lim_{T \to \infty} \sum_{k=1}^{T} Q_k s_k = \lim_{T \to \infty} Q_T b_T$$
Portanto, a série dos superávits primários descontados converge exatamente para $b_0$ **se e somente se** a condição de transversalidade for satisfeita:
$$\lim_{T \to \infty} \left(\prod_{j=1}^{T} \frac{1 + g_j}{1 + r_j}\right) b_T = 0 \iff b_0 = \sum_{k=1}^{\infty} \left(\prod_{j=1}^{k} \frac{1 + g_j}{1 + r_j}\right) s_k \qquad \blacksquare$$

**Observação de Rigor.** O critério de transversalidade ilumina a distinção fundamental entre os regimes $r > g$ e $r < g$:
- Se $r_j \equiv r > g \equiv g_j$ (regime dinamicamente eficiente), então $q = \frac{1+g}{1+r} < 1$ e $Q_T = q^T \to 0$ exponencialmente. Nesse regime, qualquer dívida $b_T$ limitada (ou que cresça a uma taxa estritamente inferior a $\frac{r-g}{1+g}$) satisfaz $Q_T b_T \to 0$, porém um esquema *Ponzi* (em que $s_k = 0$ para todo $k$, logo $b_T = q^{-T} b_0$) resulta em $Q_T b_T = b_0 > 0 \neq 0$, violando a transversalidade e impedindo o equilíbrio com agentes racionais de horizonte infinito.
- Se $r < g$ permanentemente (regime de ineficiência dinâmica à la Blanchard, 2019), então $q = \frac{1+g}{1+r} > 1$ e $Q_T \to +\infty$, de modo que a série intertemporal **diverge** para superávits constantes e $b_0$ pode permanecer positivo mesmo com $s_k \le 0$ eterno — explicando por que a restrição intertemporal padrão requer $r > g$ no longo prazo para se fechar!

---

## 2.11 Síntese, Leituras Canônicas e Banco de Casos

Neste capítulo, integramos os pilares mais profundos da macroeconomia moderna: vimos como bancos centrais ancoram expectativas respeitando o Princípio de Taylor; derivamos a microfundamentação de **Hall e Woodford (Nobel 2026)** por trás das três equações que governam a estabilização moderna; demonstramos por que a aritmética $r - g$, a engenharia do **Arcabouço Fiscal (LC nº 200/2023)**, a gestão ativa da dívida soberana pelo **Tesouro Nacional (PAF)** e o **jogo fiscal-monetário de Leeper (1991)** impõem limites inescapáveis tanto ao Tesouro quanto ao Banco Central; examinamos os choques geoeconômicos e tarifários de 2025–2026; desvendamos o Trilema, a CIP/UIP e o *overshooting* nas economias abertas; e dissecamos a anatomia endógena das crises sistêmicas de Minsky, Diamond-Dybvig, Bernanke-Gertler e Reinhart-Rogoff.

### Referências Canônicas Essenciais do Capítulo 2
- **Woodford, M. (2003).** *Interest and Prices: Foundations of a Theory of Monetary Policy.* Princeton University Press. (O tratado definitivo do paradigma Novo-Keynesiano — base do Nobel 2026).
- **Hall, R. E. (1978).** "Stochastic Implications of the Life Cycle-Permanent Income Hypothesis: Theory and Evidence." *Journal of Political Economy*, 86(6), 971–987. (Equação de Euler e Passeio Aleatório do Consumo — base do Nobel 2026).
- **Galí, J. (2015).** *Monetary Policy, Inflation, and the Business Cycle: An Introduction to the New Keynesian Framework and Its Applications* (2ª ed.). Princeton University Press.
- **Kaplan, G., Moll, B., & Violante, G. L. (2018).** "Monetary Policy According to HANK." *American Economic Review*, 108(3), 697–743.
- **Leeper, E. M. (1991).** "Equilibria under 'Active' and 'Passive' Monetary and Fiscal Policies." *Journal of Monetary Economics*, 27(1), 129–147.
- **Sargent, T. J., & Wallace, N. (1981).** "Some Unpleasant Monetarist Arithmetic." *Federal Reserve Bank of Minneapolis Quarterly Review*, 5(3), 1–17.
- **Blanchard, O. (2004).** "Fiscal Dominance and Inflation Targeting: Lessons from Brazil." *NBER Working Paper 10389*.
- **Cochrane, J. H. (2023).** *The Fiscal Theory of the Price Level.* Princeton University Press.
- **Brasil (2023).** *Lei Complementar nº 200, de 30 de agosto de 2023* — Institui o Regime Fiscal Sustentável (Novo Arcabouço Fiscal).
- **Secretaria do Tesouro Nacional (2025/2026).** *Plano Anual de Financiamento (PAF) — Dívida Pública Federal*. Ministério da Fazenda, Brasília.
- **Obstfeld, M., & Rogoff, K. (1996).** *Foundations of International Macroeconomics.* MIT Press.
- **Du, W., Tepper, A., & Verdelhan, A. (2018).** "Deviations from Covered Interest Rate Parity." *Journal of Finance*, 73(3), 915–957.
- **Minsky, H. P. (1986).** *Stabilizing an Unstable Economy.* Yale University Press.
- **Diamond, D. W., & Dybvig, P. H. (1983).** "Bank Runs, Deposit Insurance, and Liquidity." *Journal of Political Economy*, 91(3), 401–419.
- **Bernanke, B. S., Gertler, M., & Gilchrist, S. (1999).** "The Financial Accelerator in a Quantitative Business Cycle Framework." *Handbook of Macroeconomics*, Vol. 1C, Elsevier.
- **Reinhart, C. M., & Rogoff, K. S. (2009).** *This Time Is Different: Eight Centuries of Financial Folly.* Princeton University Press.

### Prática Intensiva — Banco de 100 Questões e Gabarito Comentado
Consolide seu domínio teórico, matemático e decisório resolvendo a bateria completa de 100 questões progressivas (Nível Básico, Intermediário, Avançado, CFA/ANPEC e Estudos de Caso) com gabarito rigorosamente demonstrado:
- **Acessar:** [Banco de Casos do Capítulo 2 — 100 Questões e Gabarito Comentado](../questoes/cap02_100_questoes_e_gabarito.md)
