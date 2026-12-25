# Capítulo 5 — Mercado Financeiro, Renda Fixa, Portfólios, Derivativos e Gestão de Risco

> *"A diversificação é o único almoço grátis em finanças."* — **Harry Markowitz**, Prêmio Nobel de Economia (1990)
>
> *"Os mercados podem permanecer irracionais por mais tempo do que você consegue permanecer solvente."* — **Atribuído a John Maynard Keynes** (citado por Gary Shilling e formalizado por Andrei Shleifer & Robert Vishny nos *Limites à Arbitragem*)
>
> *"Na teoria não há diferença entre teoria e prática. Na prática, há — especialmente quando a volatilidade explode e todas as correlações convergem para um."* — **Emanuel Derman**, *My Life as a Quant*

---

## Mapa Arquitetônico do Capítulo

Nos capítulos anteriores, percorremos a macroeconomia agregada, a contabilidade forense sob o padrão IFRS e a avaliação intrínseca da firma sob a ótica de finanças corporativas. Contudo, as empresas não operam no vácuo: seus títulos de dívida e ações são precificados continuamente em uma teia global de mercados organizados e de balcão, onde bilhões de decisões intertemporais colidem a cada milissegundo.

Este capítulo constrói a ponte definitiva entre o **valor fundamental** e a **precificação de mercado, alocação de capital, infraestrutura de bolsa/clearing, domínio operacional de todas as classes de ativos e proteção contra riscos extremos**. Avançaremos em sete degraus de profundidade progressiva:

1. **Nível Básico — Microestrutura e Eficiência Informacional (Seção 5.1):** Como os preços realmente se formam no livro de ofertas (*Order Book*), por que a liquidez tem custo mensurável (lei da raiz quadrada) e até onde os mercados são eficientes (Fama e o paradoxo de Grossman-Stiglitz).
2. **Renda Fixa e Estrutura a Termo da Taxa de Juros (Seção 5.2 — *Fabozzi* & Mercado Brasileiro):** Matemática de títulos públicos e privados, *bootstrapping* da curva zero-cupom, modelos paramétricos de Nelson-Siegel e Svensson, *Duration*, DV01, Convexidade, imunização de passivos (ALM) e a engenharia específica de LFT, LTN, NTN-F, NTN-B e crédito privado no Brasil.
3. **Teoria Moderna de Portfólios e Precificação Multifatorial (Seção 5.3 — *Bodie-Kane-Marcus*):** Da otimização média-variância de Markowitz e do CAPM aos modelos APT, Fama-French (3 e 5 fatores), Carhart, Black-Litterman e *Risk Parity*.
4. **Derivativos e Engenharia Financeira (Seção 5.4 — *John C. Hull*):** Forwards, futuros (incluindo DI1 e Dólar na B3), swaps, estratégias com opções, Paridade Put-Call, precificação neutra ao risco em árvores binomiais, equação diferencial e fórmula fechada de Black-Scholes-Merton, as Gregas, *delta-hedging* dinâmico, superfície de volatilidade e introdução à volatilidade estocástica de Heston.
5. **Fronteira em Gestão de Risco, Regulação Prudencial e Finanças Comportamentais (Seção 5.5):** VaR versus *Expected Shortfall* (CVaR), Teoria dos Valores Extremos (EVT), a arquitetura da **Basileia III Finalizada ("Endgame" 2025–2028)** — incluindo FRTB, SMA e *Output Floor* — e os vieses cognitivos da Teoria da Perspectiva (Kahneman, Tversky & Thaler).
6. **Infraestrutura de Bolsas, Câmaras de Compensação (CCP / B3 CORE), Liquidação T+1, Opções 0DTE, XVA e Tokenização (RWA) (Seção 5.6):** A engenharia interna de uma bolsa e *clearinghouse* — cascata de salvaguardas (*default waterfall*), *circuit breakers*, metodologia B3 CORE vs. SPAN, migração global T+1 (EUA 2024 $\to$ UE/UK out/2027), mecânica de opções 0DTE e *Gamma Exposure* (GEX), superfícies SVI e SABR, família XVA (CVA/DVA/FVA/MVA), tokenização/DvP atômico e o *Playbook* de Crise Intradiária do Diretor de Bolsa & Risco.
7. **Gestão de Investimentos e Domínio Completo do Mercado de Ativos: Ações, Opções, Hedge e Alocação Multi-Ativos (Seção 5.7):** O manual de guerra do *Chief Investment Officer* (CIO) — estratégias em ações (*Value/Growth/Quality/Momentum/Event-Driven*, *Long/Short*, BTC e execução algorítmica TWAP/VWAP/IS), taxonomia completa das 18 estratégias com opções, Gregas de 2ª e 3ª ordem (**Vanna, Volga, Charm, Speed, Color**), *Gamma Scalping*, *Variance Swaps*, *Dispersion Trading*, *Tail-Risk Hedging*, *hedge* profissional multi-ativos (MVHR, *Tailing the Hedge*, *Stack-and-Roll* / Metallgesellschaft, *Beta/KRD/FX/Commodities Hedge*) e alocação institucional em todas as classes de ativos (Crédito Privado, FIIs/REITs, Commodities/Ouro/Cripto, Alternativos PE/VC/Infra, Modelo *Endowment* de Swensen, *Core-Satellite*, *Portable Alpha* e eficiência tributária no Brasil).

Encerramos com quatro **Dossiês Históricos e Culturais** (LTCM, Medallion Fund, London Whale e GameStop — **Seção 5.8**), a **Matriz de Decisão Integrada** para os quatro arquétipos profissionais (**Seção 5.9**), o **Laboratório Computacional em Python** integrando Markowitz, Nelson-Siegel, Black-Scholes-Merton, VaR/ES, Clearing B3 CORE/XVA/GEX 0DTE e o **Módulo 6** de Estratégias de Opções (Gregas de 2ª Ordem & *Gamma Scalping*), Hedge Multi-Ativos (MVHR/Beta) e *Portable Alpha* (**Seção 5.10**) e as **Demonstrações Formais (Apêndice Matemático do Capítulo — Seção 5.11)** com provas completas passo a passo dos cinco teoremas estruturais do capítulo.

---

## 5.1 Nível Básico — Arquitetura do Sistema Financeiro e Microestrutura de Mercado

### 5.1.1 Intermediação Financeira, Mercados Primário e Secundário

A função econômica primordial do sistema financeiro é **transferir recursos no tempo, no espaço e entre estados da natureza**, conectando agentes superavitários (poupadores, fundos de pensão, seguradoras) a agentes deficitários (empresas investindo em capital físico, governos financiando infraestrutura e famílias adquirindo imóveis). Essa transferência ocorre por duas vias complementares:

- **Financiamento Indireto (Intermediação Bancária):** Bancos comerciais captam depósitos de curto prazo (líquidos e de baixo risco para o depositante) e concedem empréstimos de médio e longo prazo (ilíquidos e sujeitos a risco de crédito). O banco realiza *transformação de prazos, liquidez e risco*, absorvendo assimetrias informacionais (seleção adversa e risco moral) por meio de monitoramento especializado e capital próprio regulatório.
- **Financiamento Direto (Mercado de Capitais):** O tomador emite valores mobiliários (ações, debêntures, notas comerciais, títulos soberanos) diretamente para investidores finais, com auxílio de bancos de investimento (*underwriters*) e infraestrutura de registro, negociação e liquidação (como a B3 e o Selic no Brasil, ou a NYSE, Nasdaq e DTCC nos EUA).

Dentro do mercado de capitais, a distinção funcional entre **mercado primário** e **mercado secundário** é decisiva:

- No **mercado primário** (IPOs, *follow-ons*, leilões do Tesouro Nacional, emissões de debêntures), há efetiva entrada de caixa no balanço do emissor; trata-se de formação nova de capital financeiro.
- No **mercado secundário** (bolsas de valores e mercados de balcão organizado — OTC), investidores trocam títulos já emitidos sem que um centavo novo entre no caixa da empresa. Ainda assim, o mercado secundário é vital para o primário: **sem liquidez secundária e descoberta contínua de preços**, nenhum investidor aceitaria comprar títulos de 10 ou 30 anos no mercado primário sem exigir um prêmio de iliquidez proibitivo.

### 5.1.2 Microestrutura de Mercado: *Order Book*, *Bid-Ask Spread* e Liquidez

Nos manuais introdutórios, assume-se a ficção de um "preço único de mercado" sem custos de transação. Na realidade empírica estudada pela **microestrutura de mercado** (*Maureen O'Hara*, *Larry Harris*, *Albert Kyle*), o preço depende do tamanho da ordem, da urgência do negociador e da assimetria de informação entre participantes.

A maioria das bolsas eletrônicas modernas (incluindo o sistema PUMA da B3) opera como um **Livro Central de Ofertas Limitadas** (*Central Limit Order Book* — CLOB), que organiza continuamente dois tipos fundamentais de ordens:

1. **Ordens Limitadas (*Limit Orders*):** Especificam o preço máximo de compra (*bid*) ou mínimo de venda (*ask*) aceito pelo investidor. Elas **fornecem liquidez** ao livro, mas carregam risco de não execução e risco de seleção adversa (ser "atropelado" por um negociador mais bem informado).
2. **Ordens a Mercado (*Market Orders*):** Instruem execução imediata contra as melhores ofertas disponíveis no livro. Elas **consomem liquidez**, garantindo execução imediata ao custo do *spread* e de eventual deslizamento de preço (*slippage*).

A diferença entre a melhor oferta de venda ($P_{\text{ask}}$) e a melhor oferta de compra ($P_{\text{bid}}$) define o ***Bid-Ask Spread***:

$$S_{\text{abs}} = P_{\text{ask}} - P_{\text{bid}}, \qquad S_{\text{rel}} = \frac{P_{\text{ask}} - P_{\text{bid}}}{P_{\text{mid}}}, \qquad P_{\text{mid}} = \frac{P_{\text{ask}} + P_{\text{bid}}}{2}$$

De acordo com os modelos clássicos de microestrutura (*Glosten-Milgrom, 1985*; *Kyle, 1985*), o *bid-ask spread* não é mero "lucro arbitrário" do formador de mercado (*market maker*), mas a soma de três componentes econômicos:
1. **Custo de processamento de ordens:** taxas de bolsa, liquidação, tecnologia de baixa latência e custódia.
2. **Custo de inventário (*Inventory Risk*):** compensação por carregar posições desbalanceadas enquanto espera a contraparte oposta chegar.
3. **Custo de seleção adversa (*Adverse Selection*):** o formador de mercado sabe que perde dinheiro sempre que negocia contra agentes informados (*informed traders*) e precisa recuperar essas perdas cobrando um *spread* de agentes desinformados ou motivados por liquidez (*noise/liquidity traders*). Quanto maior a probabilidade de informação privilegiada ou choque macroeconômico iminente, mais os *market makers* abrem o *spread* e reduzem a profundidade do livro.

#### Mecânica Real de um Livro de Ofertas (CLOB) e Precificação Bayesiana de Glosten–Milgrom

Em um livro central de ofertas limitadas (CLOB) como o sistema PUMA da B3, as ordens são enfileiradas sob **prioridade estrita de preço-tempo (*price-time priority*)**: quem aceita pagar mais (no lado comprador, *Bid*) ou cobrar menos (no lado vendedor, *Ask*) fica no topo do livro (*Level 1 / Top-of-Book*); empatados no mesmo preço, quem chegou primeiro no relógio da bolsa tem prioridade de execução. O conjunto das ofertas empilhadas em múltiplos níveis de preço define a **profundidade de mercado (*Market Depth*)**, enquanto a velocidade com que novas ordens limitadas reabastecem o livro após uma agressão mede a **resiliência (*Resiliency*)**.

Quando uma ordem a mercado de grande volume agride o lado vendedor (*Ask*), ela consome integralmente o topo do livro e "caminha pelo livro" (*walks the book*) atravessando níveis sucessivamente mais caros. Isso introduz três conceitos fundamentais de custos de execução medidos em *Transaction Cost Analysis* (TCA):
- ***Quoted Spread* (Spread Cotado):** $S_{\text{cot}} = P_{\text{ask},1} - P_{\text{bid},1}$ (o que aparece na tela antes da ordem entrar).
- ***Effective Spread* (Spread Efetivo):** mede o custo real pago em relação ao preço médio inicial (*midpoint* $P_{\text{mid}}$), capturando o impacto de atravessar múltiplos níveis (ou eventual melhoria de preço em *dark pools*):
  $$S_{\text{efetivo}} = 2 \cdot D \cdot \left(P_{\text{exec}} - P_{\text{mid}}\right), \qquad \text{onde } D = +1 \text{ (compra) ou } -1 \text{ (venda)}$$
- ***Slippage* (Deslizamento de Execução):** diferença entre o preço médio efetivamente obtido ($P_{\text{exec}}$) e o melhor preço visível na tela no momento da decisão ($P_{\text{ask},1}$ para compras): $\text{Slippage} = P_{\text{exec}} - P_{\text{ask},1}$.

##### Exemplo Resolvido 5.1A — Execução de Ordem a Mercado de 50.000 Ações Atravessando 4 Níveis do Livro (CLOB)

**Cenário:** Um fundo de ações decide comprar imediatamente **50.000 ações** de uma *blue-chip* na B3 enviando uma única **ordem a mercado (*Market Order*)** em um momento em que o *snapshot* instantâneo do Livro de Ofertas (CLOB) apresenta os 4 melhores níveis abaixo:

| Nível do Livro | Lado Comprador (*Bid*) — Qtd. | Preço *Bid* (R\$) | Preço *Ask* (R\$) | Lado Vendedor (*Ask*) — Qtd. |
| :---: | :---: | :---: | :---: | :---: |
| **Nível 1 (Topo)** | 14.000 | R\$ 38,00 | **R\$ 38,02** | **12.000** |
| **Nível 2** | 18.000 | R\$ 37,98 | **R\$ 38,05** | **15.000** |
| **Nível 3** | 20.000 | R\$ 37,95 | **R\$ 38,09** | **13.000** |
| **Nível 4** | 25.000 | R\$ 37,90 | **R\$ 38,15** | **18.000** |

**Passo 1 — Referências Iniciais antes da Agressão:**
- Melhor *Bid* ($P_{\text{bid},1}$) $= \text{R\$ } 38{,}00$; Melhor *Ask* ($P_{\text{ask},1}$) $= \text{R\$ } 38{,}02$.
- *Mid-price* inicial: $P_{\text{mid}} = \frac{38{,}00 + 38{,}02}{2} = \mathbf{\text{R\$ } 38{,}01}$.
- *Quoted Spread* inicial: $S_{\text{cot}} = 38{,}02 - 38{,}00 = \mathbf{\text{R\$ } 0{,}02}$ (ou apenas $5{,}26\text{ bps}$ — ilusão de altíssima liquidez para quem só olha o topo do livro!).

**Passo 2 — Consumo Sequencial dos 4 Níveis do Lado *Ask* até Completar 50.000 Ações:**

| Nível Consumido | Preço de Execução | Ações Disponíveis | Ações Executadas | Volume Financeiro (R\$) | Acumulado de Ações |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **Nível 1** | R\$ 38,02 | 12.000 | 12.000 | R\$ 456.240,00 | 12.000 |
| **Nível 2** | R\$ 38,05 | 15.000 | 15.000 | R\$ 570.750,00 | 27.000 |
| **Nível 3** | R\$ 38,09 | 13.000 | 13.000 | R\$ 495.170,00 | 40.000 |
| **Nível 4** | R\$ 38,15 | 18.000 | 10.000 (parcial) | R\$ 381.500,00 | **50.000** |
| **Total** | — | — | **50.000** | **R\$ 1.903.660,00** | — |

*(Observação microestrutural: após a varredura, o novo topo vendedor do livro salta imediatamente para R\$ 38,15 com apenas 8.000 ações restantes, alargando o spread instantâneo de R\$ 0,02 para R\$ 0,15!)*

**Passo 3 — Preço Médio, *Slippage*, *Effective Spread* e *Implementation Shortfall*:**
- **Preço Médio Executado ($P_{\text{exec}}$):**
  $$P_{\text{exec}} = \frac{1.903.660{,}00}{50.000} = \mathbf{\text{R\$ } 38{,}0732}$$
- ***Slippage* em relação ao melhor *Ask* (R\$ 38,02):**
  $$\text{Slippage} = 38{,}0732 - 38{,}0200 = \mathbf{\text{R\$ } 0{,}0532 / \text{ação}} \quad \left(\frac{0{,}0532}{38{,}02} = \mathbf{13{,}99\text{ bps}}\right)$$
- ***Effective Spread* (custo *round-trip* implícito):**
  $$S_{\text{efetivo}} = 2 \times (38{,}0732 - 38{,}0100) = \mathbf{\text{R\$ } 0{,}1264 / \text{ação}} \quad \left(\frac{0{,}1264}{38{,}01} = \mathbf{33{,}25\text{ bps}}\right)$$
  Note o choque de realidade: o *Effective Spread* de **$33{,}25\text{ bps}$** é mais de **$6{,}3\times$ superior** ao *Quoted Spread* de $5{,}26\text{ bps}$ exibido na tela!
- **Custo Total de Implementação (*Implementation Shortfall* vs. $P_{\text{mid}}$):**
  $$IS = 1.903.660{,}00 - (50.000 \times 38{,}01) = 1.903.660{,}00 - 1.900.500{,}00 = \mathbf{\text{R\$ } 3.160{,}00}$$

##### Exemplo Resolvido 5.1B — Decomposição da Seleção Adversa no Modelo Bayesiano de Glosten–Milgrom (1985)

**Cenário:** Um *market maker* competitivo (lucro esperado zero, sem custos operacionais) forma mercado para uma ação cujo valor verdadeiro após um balanço iminente será $V_H = \text{R\$ } 110{,}00$ ou $V_L = \text{R\$ } 90{,}00$ com probabilidades prévias iguais ($\mathbb{P}(V_H) = \mathbb{P}(V_L) = 0{,}50$, logo $\mathbb{E}[V] = \text{R\$ } 100{,}00$). Na fila de ordens que chega ao livro, uma fração **$\pi = 20\%$** corresponde a **agentes informados** (que conhecem $V$ com certeza: sempre compram se $V = V_H$ e sempre vendem se $V = V_L$) e **$1 - \pi = 80\%$** são **agentes de liquidez (*noise traders*)** que compram ou vendem com probabilidade $50\%/50\%$.

**Qual deve ser o *Bid* e o *Ask* exatos que o *market maker* precisa apregoar para não falir?**
Ao receber uma ordem de **Compra**, o *market maker* atualiza sua crença pela **Regra de Bayes**:
- Probabilidade de uma compra dado $V = V_H$: $\mathbb{P}(\text{Compra} \mid V_H) = \pi \cdot 1 + (1 - \pi) \cdot 0{,}5 = 0{,}20 + 0{,}40 = \mathbf{0{,}60}$.
- Probabilidade de uma compra dado $V = V_L$: $\mathbb{P}(\text{Compra} \mid V_L) = \pi \cdot 0 + (1 - \pi) \cdot 0{,}5 = \mathbf{0{,}40}$.
- Probabilidade incondicional de compra: $\mathbb{P}(\text{Compra}) = 0{,}5(0{,}60) + 0{,}5(0{,}40) = 0{,}50$.
- Probabilidade *posterior* de que o valor seja alto dado que alguém agrediu o *Ask*:
  $$\mathbb{P}(V_H \mid \text{Compra}) = \frac{0{,}60 \times 0{,}50}{0{,}50} = \mathbf{0{,}60} \implies \mathbb{P}(V_L \mid \text{Compra}) = \mathbf{0{,}40}$$

Logo, para não perder dinheiro em média contra os *informed traders*, o *market maker* apregoa o *Ask* igual à esperança condicional:
$$P_{\text{ask}} = \mathbb{E}[V \mid \text{Compra}] = 0{,}60 \times 110 + 0{,}40 \times 90 = 66 + 36 = \mathbf{\text{R\$ } 102{,}00}$$

Por simetria exata, diante de uma ordem de **Venda** ($\mathbb{P}(V_L \mid \text{Venda}) = 0{,}60$):
$$P_{\text{bid}} = \mathbb{E}[V \mid \text{Venda}] = 0{,}40 \times 110 + 0{,}60 \times 90 = 44 + 54 = \mathbf{\text{R\$ } 98{,}00}$$

**Conclusão Profunda:** O *bid-ask spread* de equilíbrio emerge puramente da seleção adversa como $S = P_{\text{ask}} - P_{\text{bid}} = \pi (V_H - V_L) = 0{,}20 \times 20 = \mathbf{\text{R\$ } 4{,}00}$ ($400\text{ bps}$)! Note o caso-limite dramático: se $\pi \to 1$ (apenas *insiders* no mercado), o *spread* abre até $V_H - V_L$ e **a liquidez colapsa a zero** (congelamento de mercado — *market freeze*, exatamente o que ocorre em ativos ilíquidos segundos antes de fatos relevantes vazados ou crises bancárias).

### 5.1.3 Impacto de Mercado e a Lei da Raiz Quadrada

Para um investidor de varejo negociando R\$ 10 mil em uma ação líquida, o custo explícito de transação resume-se a meio *spread* mais emolumentos. Para um fundo institucional que precisa liquidar R\$ 500 milhões em um papel cujo volume médio diário (*Average Daily Volume* — ADV) é R\$ 250 milhões, o custo dominante é o **impacto de mercado** (*market impact*): a própria pressão compradora ou vendedora move o preço contra a ordem, tanto de forma temporária (esvaziamento local do livro) quanto permanente (sinalização informacional de fluxo institucional).

Uma das regularidades empíricas mais robustas da física financeira (*econophysics* e finanças quantitativas — *Torre, 1997*; *Almgren et al., 2005*; *Bouchaud et al., 2018*) é a **Lei da Raiz Quadrada do Impacto de Mercado** (*Square-Root Law*):

$$\frac{\Delta P_{\text{impacto}}}{P_0} \approx Y \cdot \sigma_D \cdot \sqrt{\frac{Q}{V_D}} \qquad (P_0, \sigma_D, Q, V_D > 0)$$

onde:
- $P_0$ é o preço inicial de referência do ativo e $\Delta P_{\text{impacto}} / P_0$ é o impacto relativo (adimensional, medido em pontos-base);
- $\sigma_D$ é a volatilidade relativa diária do ativo;
- $Q$ é o volume total da meta-ordem (*metaorder*) a ser executada;
- $V_D$ é o volume médio diário negociado no mercado (ADV);
- $Y$ é uma constante adimensional de ordem unitária (tipicamente $Y \in [0{,}5;\; 1{,}0]$ dependendo do ativo e da fração de participação).

**Intuição decisória crucial:** O custo unitário de impacto cresce de forma **côncava** ($\sqrt{Q/V_D}$), e não linearmente. Se um gestor multiplica o tamanho da ordem por $4\times$, o impacto relativo em pontos-base dobra ($2\times$), e o custo financeiro total ($Q \cdot \Delta P_{\text{impacto}} \approx Y \cdot P_0 \sigma_D \cdot Q^{3/2}/\sqrt{V_D}$) escala com $Q^{3/2}$. Essa equação explica por que estratégias de *alpha* brilhantes em *backtests* de pequeno capital colapsam quando escaladas para bilhões de dólares — fenômeno conhecido como **restrição de capacidade de estratégia** (*strategy capacity*) — e fundamenta algoritmos de execução ótima como **VWAP** (*Volume-Weighted Average Price*), **TWAP** (*Time-Weighted Average Price*) e **Implementation Shortfall** (*Almgren-Chriss*).

### 5.1.4 Hipótese dos Mercados Eficientes (Fama) e o Paradoxo de Grossman-Stiglitz

Em 1970, **Eugene Fama** (Nobel de Economia em 2013) sistematizou a **Hipótese dos Mercados Eficientes (EMH)** definindo um mercado eficiente como aquele em que os preços "refletem plenamente toda a informação disponível". Fama classificou a eficiência em três níveis aninhados segundo o conjunto informacional $\Omega_t$:

| Forma de Eficiência | Conjunto Informacional $\Omega_t$ | Implicação Prática para Geração de Alfa |
| :--- | :--- | :--- |
| **Forma Fraca** | Histórico completo de preços, retornos e volumes passados | Análise técnica/gráfica simples não gera retornos anormais consistentes ajustados ao risco após custos de transação. |
| **Forma Semiforte** | Toda informação pública (balanços, fatos relevantes, atas do Copom/Fed, notícias) | Análise fundamentalista baseada apenas em dados já amplamente digeridos não bate o mercado de forma sistemática; preços ajustam-se quase instantaneamente a anúncios. |
| **Forma Forte** | Toda informação pública **e** privada (*insider information*) | Nem mesmo executivos com informação privilegiada obteriam retornos extraordinários (refutada empiricamente — razão pela qual *insider trading* é crime regulatório). |

Contudo, em 1980, **Sanford Grossman e Joseph Stiglitz** (Nobel 2001) expuseram uma contradição lógica elegante: o **Paradoxo de Grossman-Stiglitz (*On the Impossibility of Informationally Efficient Markets*)**. O raciocínio é cirúrgico:
1. Coletar, processar e modelar informações custa dinheiro, tempo e poder computacional ($c > 0$).
2. Se os preços refletissem *instantânea e perfeitamente* toda a informação disponível, o retorno esperado de gastar recursos com pesquisa seria zero.
3. Sem incentivo econômico, nenhum agente investiria em pesquisa — e, sem agentes pesquisando e arbitrando distorções, os preços deixariam de refletir os fundamentos!

Logo, no equilíbrio econômico real, **os mercados precisam ser "eficientemente ineficientes"** (nas palavras de *Lasse Heje Pedersen*): ineficientes o suficiente para remunerar o custo marginal de pesquisa dos gestores mais bem equipados e rápidos, mas eficientes o suficiente para que o investidor médio desinformado que tenta fazer *market timing* perca para um fundo de índice de baixo custo após taxas e impostos.

#### O Problema da Hipótese Conjunta e o Mapa das Anomalias Empíricas da EMH

Em sua revisão magistral de 1991 (*Efficient Capital Markets II*), o próprio Eugene Fama reconheceu que **a EMH jamais pode ser testada isoladamente**: qualquer teste empírico de "retornos anormais" exige um modelo de equilíbrio que defina o que seria o "retorno normal" ajustado ao risco (ex.: CAPM). Isso cria o célebre **Problema da Hipótese Conjunta (*Joint Hypothesis Problem*)**: quando um estudo descobre que ações de alto *Book-to-Market* (Valor) superam o CAPM em $+4\%$ ao ano, existem sempre duas interpretações cientificamente válidas — (i) o mercado é ineficiente (vieses comportamentais) **ou** (ii) o mercado é eficiente, mas o CAPM é um modelo incompleto e o prêmio de Valor remunera um risco econômico real de estresse financeiro (recessões)!

As principais **anomalias empíricas** documentadas em cinco décadas de finanças empíricas dividem-se em três famílias:
1. **Anomalias de Fatores Fundamentais e Comportamentais:** **Efeito Tamanho** (*Banz, 1981*: *small caps* superam *large caps*, em parte por iliquidez), **Efeito Valor** (*Fama-French, 1992*), **Momentum** (*Jegadeesh & Titman, 1993*: continuação de retornos em 6–12 meses seguida de reversão em 3–5 anos), **PEAD (*Post-Earnings Announcement Drift*)** (*Ball & Brown, 1968*; *Bernard & Thomas, 1989*: após surpresas positivas de lucro trimestral, o preço continua subindo lentamente por 60 dias — violação direta da forma semiforte atribuída à desatenção e sub-reação cognitiva) e **Anomalia de Baixa Volatilidade (*Betting Against Beta*, Frazzini & Pedersen, 2014)**: ações de baixo beta entregam retornos ajustados ao risco muito maiores do que o CAPM prevê porque investidores restritos a alavancagem compram ações de alto beta para buscar retorno, encarecendo-as.
2. **Anomalias de Microestrutura e Calendário:** **Reversão de Curto Prazo (1 semana a 1 mês)** causada por pressão temporária de liquidez, **Efeito Janeiro (*January Effect*)** (vendas para prejuízo fiscal em dezembro seguidas de recompra em janeiro em *small caps*) e **Prêmio de Iliquidez** (*Amihud, 2002*).
3. **Bolhas Especulativas e Descolamentos de Lei do Preço Único:** Casos como *Royal Dutch / Shell* (mesmos fluxos de caixa negociando com desvios de até $35\%$ entre Amsterdã e Londres) e *3Com / Palm* (2000, quando a participação da 3Com na Palm valia mais do que a própria 3Com inteira — implicando valor negativo para o resto da empresa!) provam que, quando há barreiras à venda a descoberto (*Limites à Arbitragem*), desvios grosseiros da forma semiforte podem persistir por meses.

> **Onde 90% dos Investidores Erram sobre Eficiência de Mercado:** Cair em um dos dois extremos dogmáticos. O primeiro erro é acreditar que o mercado é "fácil de bater" com gráficos simples ou notícias já publicadas no jornal (ignorando a forma fraca/semiforte e perdendo para custos de transação e impostos). O segundo erro é acreditar que o mercado é "sempre 100% racional", ficando passivo diante de bolhas evidentes ou ignorando que distorções reais florescem justamente nos nichos onde grandes fundos institucionais não podem operar (baixa liquidez, *spin-offs* pequenos, eventos regulatórios complexos e crédito *distressed*).

---

## 5.2 Renda Fixa e Estrutura a Termo da Taxa de Juros (Fabozzi & Mercado Brasileiro)

Se o mercado acionário domina as manchetes jornalísticas, o **mercado de renda fixa** é o verdadeiro gigante estrutural das finanças globais (ultrapassando US\$ 140 trilhões globalmente) e o coração pulsante da economia brasileira. Seguindo o cânone de **Frank J. Fabozzi** (*Bond Markets, Analysis, and Strategies*) e as convenções técnicas da **ANBIMA** e do **Tesouro Nacional**, construímos a matemática exata dos títulos de dívida.

### 5.2.1 Precificação de Títulos, YTM, Taxa *Spot* vs. *Forward* e *Bootstrapping*

Um título de renda fixa sem opcionalidades embutidas (*option-free bond*) promete uma sequência determinística (ou indexada) de fluxos de caixa $CF_1, CF_2, \dots, CF_N$ nas datas $t_1, t_2, \dots, t_N$. Seu preço justo livre de arbitragem é o valor presente desses fluxos descontados pelas respectivas **taxas zero-cupom (*spot rates*)** $z(t_k)$ para cada vencimento $t_k$:

$$P = \sum_{k=1}^{N} \frac{CF_k}{(1 + z(t_k))^{t_k}} \qquad \left(z(t_k) > -1,\; t_k > 0;\; \text{capitalização discreta anual, padrão ANBIMA 252 d.u.}\right)$$

Na prática de mercado, costuma-se resumir a precificação de um título por uma única taxa interna de retorno chamada ***Yield to Maturity* (YTM)**, denotada por $y > -1$, definida implicitamente pela equação (cuja solução é única sempre que $CF_k \ge 0$ com ao menos um fluxo positivo, pois $P(y)$ é estritamente decrescente):

$$P = \sum_{k=1}^{N} \frac{CF_k}{(1 + y)^{t_k}}$$

**Atenção técnica crucial:** A YTM é uma média não linear das taxas *spot* ponderada pelo valor presente dos fluxos. Ela só representará o retorno efetivamente realizado até o vencimento sob duas hipóteses fortes: (i) ausência de calote e (ii) **reinvestimento de todos os cupons intermediários exatamente à mesma taxa $y$**. Quando a curva de juros é muito inclinada, dois títulos com mesmo vencimento, mas cupons diferentes, terão YTMs distintas (fenômeno conhecido como *coupon effect*), mesmo sem nenhuma arbitragem na curva *spot*.

#### Taxas *Forward* Implícitas e *Bootstrapping*

A partir das taxas *spot* $z(t_1)$ e $z(t_2)$ (com $t_2 > t_1$), a condição de não-arbitragem determina unicamente a **taxa *forward* implícita** $f(t_1, t_2)$ para um empréstimo travado hoje com início em $t_1$ e vencimento em $t_2$:

$$(1 + z(t_2))^{t_2} = (1 + z(t_1))^{t_1} \cdot \left(1 + f(t_1, t_2)\right)^{t_2 - t_1} \implies f(t_1, t_2) = \left[\frac{(1 + z(t_2))^{t_2}}{(1 + z(t_1))^{t_1}}\right]^{\frac{1}{t_2 - t_1}} - 1$$

Em tempo contínuo, a relação entre a taxa *spot* contínua $R(\tau)$ e a **taxa *forward* instantânea** $f(\tau)$ é particularmente transparente:

$$R(\tau) = \frac{1}{\tau} \int_{0}^{\tau} f(u)\,du \iff f(\tau) = R(\tau) + \tau \frac{dR(\tau)}{d\tau}$$

Essa identidade implica uma regra visual infalível: **sempre que a curva *spot* é crescente ($dR/d\tau > 0$), a curva *forward* situa-se acima da curva *spot***; quando a curva *spot* é invertida ($dR/d\tau < 0$), a curva *forward* fica abaixo dela.

Como o mercado negocia poucos títulos zero-cupom em prazos longos (e muitos títulos com cupons periódicos, como NTN-Fs e *Treasuries*), extraímos a curva *spot* zero-cupom por meio do método de ***Bootstrapping***:
1. Toma-se o título mais curto (sem cupom, ex.: LTN de 6 meses ou 1 ano) e extrai-se diretamente $z(t_1)$.
2. Toma-se o título seguinte (ex.: vencimento em 1,5 ano com cupom semestral), traz-se os cupons anteriores a valor presente usando as taxas *spot* já conhecidas ($z(0{,}5)$ e $z(1{,}0)$), subtrai-se do preço de mercado e isola-se exatamente $z(1{,}5)$.
3. Repete-se recursivamente até o vértice mais longo da curva.

##### Exemplo Resolvido 5.2A — *Bootstrapping* Passo a Passo da Curva Zero-Cupom (1, 2 e 3 Anos) e Extração de Taxas *Forward*

**Cenário:** Em uma mesa de juros, observamos três títulos públicos soberanos sem opcionalidades, todos com valor de face $VF = \text{R\$ } 1.000{,}00$ e pagamentos anuais:
- **Título 1 (1 ano, zero-cupom):** negociado hoje a $P_1 = \text{R\$ } 900{,}90$.
- **Título 2 (2 anos, cupom anual de $11\%$ = R\$ 110,00):** negociado hoje a $P_2 = \text{R\$ } 983{,}50$.
- **Título 3 (3 anos, cupom anual de $12\%$ = R\$ 120,00):** negociado hoje a $P_3 = \text{R\$ } 980{,}00$.

**Passo 1 — Vértice de 1 Ano ($z_1$):**
Como o Título 1 não tem cupons intermediários, extraímos $z(1)$ diretamente:
$$900{,}9009 = \frac{1.000{,}00}{1 + z(1)} \implies z(1) = \frac{1.000{,}00}{900{,}9009} - 1 = \mathbf{11{,}00\%\text{ a.a.}}$$

**Passo 2 — Vértice de 2 Anos ($z_2$):**
O Título 2 paga R\$ 110,00 no Ano 1 e R\$ 1.110,00 no Ano 2. Trazemos o primeiro cupom a valor presente usando $z(1) = 11{,}00\%$ já conhecido e isolamos $z(2)$:
$$983{,}50 = \frac{110{,}00}{1{,}11} + \frac{1.110{,}00}{(1 + z(2))^2} = 99{,}10 + \frac{1.110{,}00}{(1 + z(2))^2}$$
$$\frac{1.110{,}00}{(1 + z(2))^2} = 983{,}50 - 99{,}10 = 884{,}40 \implies 1 + z(2) = \sqrt{\frac{1.110{,}00}{884{,}40}} = 1{,}1203 \implies z(2) = \mathbf{12{,}03\%\text{ a.a.}}$$

**Passo 3 — Vértice de 3 Anos ($z_3$):**
O Título 3 paga R\$ 120,00 no Ano 1, R\$ 120,00 no Ano 2 e R\$ 1.120,00 no Ano 3. Descontamos os dois primeiros cupons pelas taxas *spot* $z(1) = 11{,}00\%$ e $z(2) = 12{,}03\%$:
$$VP(C_1) = \frac{120{,}00}{1{,}11} = \text{R\$ } 108{,}11, \qquad VP(C_2) = \frac{120{,}00}{(1{,}1203)^2} = \text{R\$ } 95{,}61$$
$$980{,}00 - 108{,}11 - 95{,}61 = \frac{1.120{,}00}{(1 + z(3))^3} \implies 776{,}28 = \frac{1.120{,}00}{(1 + z(3))^3}$$
$$1 + z(3) = \left(\frac{1.120{,}00}{776{,}28}\right)^{1/3} = (1{,}44278)^{1/3} = 1{,}1300 \implies z(3) = \mathbf{13{,}00\%\text{ a.a.}}$$

**Passo 4 — Extração das Taxas *Forward* Implícitas ($f(1,2)$ e $f(2,3)$):**
Pela condição de não-arbitragem, travar 1 ano a $11{,}00\%$ seguido de 1 ano à taxa *forward* $f(1,2)$ deve render o mesmo que travar 2 anos direto a $12{,}03\%$:

$$f(1, 2) = \frac{(1 + z(2))^2}{1 + z(1)} - 1 = \frac{(1{,}1203)^2}{1{,}1100} - 1 = \frac{1{,}25507}{1{,}1100} - 1 = \mathbf{13{,}07\%\text{ a.a.}}$$

$$f(2, 3) = \frac{(1 + z(3))^3}{(1 + z(2))^2} - 1 = \frac{(1{,}1300)^3}{(1{,}1203)^2} - 1 = \frac{1{,}44290}{1{,}25507} - 1 = \mathbf{14{,}95\%\text{ a.a.}}$$

| Vértice ($\tau$) | Taxa *Spot* Zero-Cupom $z(\tau)$ | Taxa *Forward* Anual $f(\tau-1, \tau)$ | Fator de Desconto $DF(\tau)$ |
| :---: | :---: | :---: | :---: |
| **1 ano** | $11{,}00\%$ | $f(0,1) = 11{,}00\%$ | $0{,}9009$ |
| **2 anos** | $12{,}03\%$ | **$f(1,2) = 13{,}07\%$** | $0{,}7968$ |
| **3 anos** | $13{,}00\%$ | **$f(2,3) = 14{,}95\%$** | $0{,}6931$ |

**Leitura de Mesa:** Observe a verificação exata da regra teórica: como a curva *spot* é inclinada positivamente ($11{,}00\% \to 12{,}03\% \to 13{,}00\%$), a curva *forward* situa-se **estritamente acima** da curva *spot* ($13{,}07\%$ e $14{,}95\%$). **Atenção crítica:** uma taxa *forward* de $14{,}95\%$ para o Ano 3 **não significa necessariamente** que o mercado espera Selic de $14{,}95\%$ no Ano 3 — pela Teoria da Preferência pela Liquidez, $f(2,3) = \mathbb{E}[r_3] + \text{Prêmio a Termo}$ (onde o prêmio a termo compensa o investidor pelo risco fiscal/inflacionário de alongar prazo).

### 5.2.2 Parametrização da ETTJ: Nelson-Siegel e Nelson-Siegel-Svensson

Na prática de bancos centrais (como o Banco Central Europeu, o Federal Reserve e a ANBIMA no Brasil), os vértices observados no mercado possuem ruído de liquidez e lacunas entre vencimentos. Para obter uma **Estrutura a Termo da Taxa de Juros (ETTJ)** suave, parcimoniosa e economicamente interpretável, **Charles Nelson e Andrew Siegel (1987)** propuseram a função paramétrica canônica da taxa *spot* em função do prazo $\tau$:

$$y(\tau) = \beta_0 + \beta_1 \left(\frac{1 - e^{-\tau/\lambda}}{\tau/\lambda}\right) + \beta_2 \left(\frac{1 - e^{-\tau/\lambda}}{\tau/\lambda} - e^{-\tau/\lambda}\right), \qquad \tau > 0,\; \lambda > 0$$

cuja taxa *forward* instantânea correspondente é $f(\tau) = \beta_0 + \beta_1 e^{-\tau/\lambda} + \beta_2 (\tau/\lambda)e^{-\tau/\lambda}$. A genialidade do modelo reside na interpretação direta dos seus três fatores dinâmicos (*Diebold & Li, 2006*):

- **$\beta_0$ (Nível / *Level*):** Assíntota de longo prazo ($\lim_{\tau\to\infty} y(\tau) = \beta_0$). Deslocamentos paralelos em $\beta_0$ refletem expectativas de inflação de longo prazo e taxa neutra de juros.
- **$\beta_1$ (Inclinação / *Slope*):** Determina a taxa instantânea de curto prazo via limite lateral ($\lim_{\tau\to 0^+} y(\tau) = \beta_0 + \beta_1$, removendo a indeterminação $0/0$ por L'Hôpital), logo a inclinação longo-curto é $-\beta_1$. Quando $\beta_1 < 0$, a curva é positivamente inclinada (normal); quando $\beta_1 > 0$, a curva está invertida (sinal clássico de aperto monetário severo ou risco recessivo).
- **$\beta_2$ (Curvatura / *Curvature*):** Seu peso inicia em zero ($\lim_{\tau\to 0^+} = 0$), atinge o máximo em prazos intermediários (controlados pelo parâmetro de decaimento $\lambda > 0$) e retorna a zero no longo prazo, criando a "barriga" (*hump*) ou vale no miolo da curva (vértices de 2 a 5 anos).

Para capturar curvas com dupla curvatura (comuns em mercados emergentes e no Brasil, onde a política monetária de curto prazo e o prêmio fiscal de longo prazo geram duas inflexões distintas), **Lars Svensson (1994)** adicionou um quarto fator ($\beta_3, \lambda_2$, com $\lambda_1, \lambda_2 > 0$ e $\lambda_1 \neq \lambda_2$ para identificabilidade), dando origem ao modelo **Nelson-Siegel-Svensson (NSS)** — adotado oficialmente pela **ANBIMA** para publicar diariamente a ETTJ prefixada e de cupom de IPCA no Brasil:

$$y_{\text{NSS}}(\tau) = \beta_0 + \beta_1 \left(\frac{1 - e^{-\tau/\lambda_1}}{\tau/\lambda_1}\right) + \beta_2 \left(\frac{1 - e^{-\tau/\lambda_1}}{\tau/\lambda_1} - e^{-\tau/\lambda_1}\right) + \beta_3 \left(\frac{1 - e^{-\tau/\lambda_2}}{\tau/\lambda_2} - e^{-\tau/\lambda_2}\right)$$

### 5.2.3 *Duration*, DV01, Convexidade e Imunização de Passivos (ALM)

O preço de um título é uma função **decrescente e estritamente convexa** de sua taxa de juros $y$. Para quantificar o risco de taxa de juros (risco de marcação a mercado), expandimos $P(y + \Delta y)$ em série de Taylor de segunda ordem ao redor do rendimento atual $y$:

$$P(y + \Delta y) - P(y) \approx \frac{dP}{dy}\Delta y + \frac{1}{2}\frac{d^2P}{dy^2}(\Delta y)^2$$

Dividindo ambos os lados por $P$, emergem as duas métricas centrais da gestão de renda fixa:

$$\frac{\Delta P}{P} \approx -D_{\text{mod}}\,\Delta y + \frac{1}{2}\,C\,(\Delta y)^2$$

1. ***Duration* de Macaulay ($D_{\text{Mac}}$):** Média ponderada dos prazos $t_k$ de cada fluxo de caixa, em que os pesos são a participação de cada fluxo no valor presente total do título (é o "centro de gravidade temporal" do título, medido em anos):

$$D_{\text{Mac}} = \frac{1}{P}\sum_{k=1}^{N} t_k \cdot \frac{CF_k}{(1 + y)^{t_k}}$$

Para um título **zero-cupom** (como uma LTN brasileira), todos os pesos estão concentrados no vencimento $T$, logo $D_{\text{Mac}} = T$. Quanto maior o cupom ou maior a taxa $y$, menor a *Duration*.

2. ***Duration* Modificada ($D_{\text{mod}}$):** Mede a sensibilidade percentual de primeira ordem do preço do título a uma variação infinitesimal na taxa de juros:

$$D_{\text{mod}} = -\frac{1}{P}\frac{dP}{dy} = \frac{D_{\text{Mac}}}{1 + y}$$

(Na convenção norte-americana com $m$ cupons nominais por ano, $D_{\text{mod}} = D_{\text{Mac}} / (1 + y/m)$; na convenção brasileira de taxa efetiva anual composta em base 252 dias úteis, divide-se por $(1 + y)$.)

3. **DV01 (*Dollar Value of an 01* ou BPV — *Basis Point Value*):** Sensibilidade monetária absoluta da carteira para um aumento de +1 ponto-base ($\Delta y = 0{,}0001$):

$$\text{DV01} = P \cdot D_{\text{mod}} \cdot 0{,}0001$$

Na mesa de renda fixa, o DV01 é a moeda comum de risco: se um gestor possui R\$ 50 milhões em uma NTN-B com $D_{\text{mod}} = 9{,}37$ anos, seu DV01 é de aproximadamente R\$ 46.850 por ponto-base; para neutralizar esse risco, ele vende a quantidade de contratos de Futuro de DI1 (ou paga taxa fixa em um swap) com DV01 equivalente.

4. **Convexidade ($C$):** Mede a curvatura da relação preço-taxa (a derivada segunda normalizada):

$$C = \frac{1}{P}\frac{d^2P}{dy^2} = \frac{1}{P(1+y)^2}\sum_{k=1}^{N} t_k (t_k + 1) \frac{CF_k}{(1+y)^{t_k}}$$

**Por que a convexidade positiva é um "presente matemático" para o investidor?** Como $(\Delta y)^2 > 0$ independentemente do sinal do choque, o termo $+\frac{1}{2}C(\Delta y)^2$ é sempre positivo para títulos sem opcionalidades embutidas:
- Quando os juros **caem** ($\Delta y < 0$), o preço sobe **mais** do que a *Duration* prevê.
- Quando os juros **sobem** ($\Delta y > 0$), o preço cai **menos** do que a *Duration* prevê.

(Atenção: títulos com opção de resgate antecipado pelo emissor — *callable bonds* — ou hipotecas pré-pagáveis como MBS nos EUA possuem **convexidade negativa** em regiões de juros baixos, pois quando as taxas caem, o devedor refinancia a dívida e trava o ganho de capital do investidor.)

##### Exemplo Resolvido 5.2B — Cálculo Manual de *Duration* de Macaulay, *Duration* Modificada, DV01 e Convexidade (Erro sob Choque de +200 bps)

**Cenário:** Considere uma debênture *bullet* sem opcionalidades com prazo de **3 anos**, valor de face **R\$ 1.000,00**, cupom anual de **$10{,}0\%$** (R\$ 100,00 nos Anos 1 e 2; R\$ 1.100,00 no Ano 3), negociada hoje a uma *Yield to Maturity* (YTM) anual efetiva de **$y_0 = 12{,}00\%$ a.a.**

**Passo 1 — Montagem da Tabela de Pesos Temporais e Termos de 2ª Ordem:**

| Ano ($t$) | Fluxo ($CF_t$) | Fator $(1{,}12)^{-t}$ | Valor Presente ($VP_t$) | Peso ($w_t = VP_t / P_0$) | $t \cdot VP_t$ | $t(t + 1) \cdot VP_t$ |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | R\$ 100,00 | $0{,}892857$ | R\$ 89,2857 | $9{,}38\%$ | $89{,}2857$ | $178{,}5714$ |
| **2** | R\$ 100,00 | $0{,}797194$ | R\$ 79,7194 | $8{,}37\%$ | $159{,}4388$ | $478{,}3163$ |
| **3** | R\$ 1.100,00 | $0{,}711780$ | R\$ 782,9583 | $82{,}25\%$ | $2.348{,}8748$ | $9.395{,}4993$ |
| **Soma** | — | — | **$P_0 = \text{R\$ } 951{,}96$** | **$100{,}00\%$** | **$2.597{,}5993$** | **$10.052{,}3870$** |

**Passo 2 — Cálculo Exato das Quatro Métricas de Risco:**
1. ***Duration* de Macaulay:**
   $$D_{\text{Mac}} = \frac{2.597{,}5993}{951{,}9634} = \mathbf{2{,}7287\text{ anos}}$$
   *(Sempre menor que o vencimento de 3 anos por causa dos cupons recebidos em $t=1$ e $t=2$.)*
2. ***Duration* Modificada:**
   $$D_{\text{mod}} = \frac{D_{\text{Mac}}}{1 + y_0} = \frac{2{,}7287}{1{,}12} = \mathbf{2{,}4363\text{ anos}}$$
3. **DV01 (sensibilidade por +1 bp, para 1 título):**
   $$\text{DV01} = P_0 \cdot D_{\text{mod}} \cdot 0{,}0001 = 951{,}96 \times 2{,}4363 \times 0{,}0001 = \mathbf{\text{R\$ } 0{,}2319 / \text{bp}}$$
   *(Para um lote institucional de 100.000 títulos — R\$ 95,2 mi —, o DV01 é R\$ 23.193 por ponto-base!)*
4. **Convexidade ($C$):**
   $$C = \frac{\sum t(t+1)\,VP_t}{P_0 (1 + y_0)^2} = \frac{10.052{,}3870}{951{,}9634 \times (1{,}12)^2} = \frac{10.052{,}3870}{1.194{,}1429} = \mathbf{8{,}4181}$$

**Passo 3 — Teste de Estresse sob Choque Paralelo de $\Delta y = +200\text{ bps}$ ($y: 12{,}00\% \to 14{,}00\%$):**
- **Preço Exato Reprecificado a $14{,}00\%$:**
  $$P_{\text{exato}} = \frac{100}{1{,}14} + \frac{100}{1{,}14^2} + \frac{1.100}{1{,}14^3} = 87{,}72 + 76{,}95 + 742{,}47 = \mathbf{\text{R\$ } 907{,}13} \quad (\text{queda real de }\mathbf{-4{,}71\%})$$
- **Aproximação Linear (Apenas *Duration* Modificada):**
  $$\frac{\Delta P}{P_0} \approx -2{,}4363 \times (+0{,}02) = -4{,}8726\% \implies P_{\text{linear}} = 951{,}96 \times (1 - 0{,}048726) = \mathbf{\text{R\$ } 905{,}58}$$
  **Erro da aproximação linear:** $905{,}58 - 907{,}13 = \mathbf{-\text{R\$ } 1{,}56}$ (superestima a perda porque a reta tangente fica sempre **abaixo** da curva preço-taxa convexa!).
- **Aproximação de 2ª Ordem (*Duration* + Convexidade):**
  $$\frac{\Delta P}{P_0} \approx -2{,}4363(0{,}02) + \frac{1}{2}(8{,}4181)(0{,}02)^2 = -4{,}8726\% + 0{,}1684\% = -4{,}7042\%$$
  $$P_{\text{quad}} = 951{,}96 \times (1 - 0{,}047042) = \mathbf{\text{R\$ } 907{,}18}$$
  **Erro residual:** apenas **+R\$ 0,05** — uma **redução de 97% no erro de aproximação**! Em títulos longos (como NTN-B 2055 com $C > 180$), ignorar convexidade sob choques de $+200\text{ bps}$ gera erros milionários na marcação de risco e no dimensionamento de *hedges* de passivos.

#### Imunização de Passivos (*Asset-Liability Management* — ALM)

Fundos de pensão (EFPCs) e seguradoras enfrentam passivos atuariais de longuíssimo prazo (ex.: pagamento de aposentadorias corrigidas pelo IPCA pelos próximos 30 anos). Pela teoria clássica da **imunização local de Redington (1952)** (demonstrada formalmente no Teorema 5.3), uma carteira de ativos $A$ fica localmente imune a pequenos choques paralelos $\Delta y \neq 0$ na taxa de juros frente a um passivo $L$ quando três condições são satisfeitas simultaneamente no rendimento inicial $y_0$:
1. **Igualdade de Valor Presente:** $VP(A) = VP(L)$ (ou, na imunização de superávit com $VP(A) \ge VP(L)$, casamento da *Dollar Duration* $VP(A)\,D_{\text{mod}}(A) = VP(L)\,D_{\text{mod}}(L)$);
2. **Casamento de *Duration*:** $D_{\text{mod}}(A) = D_{\text{mod}}(L)$ (eliminação exata do risco de 1ª ordem, $S'(y_0) = 0$);
3. **Superioridade Estrita de Convexidade:** $C(A) > C(L)$ (condição suficiente de 2ª ordem que garante $S''(y_0) > 0$, assegurando superávit líquido estritamente positivo $\Delta(V_A - V_L) > 0$ para qualquer pequeno choque paralelo $\Delta y \neq 0$).

### 5.2.4 Títulos Públicos Brasileiros e Crédito Privado

O mercado de dívida soberana do Brasil possui uma taxonomia singular, altamente sofisticada e líquida, cuja compreensão precisa é obrigatória para qualquer financista atuante no país:

| Título (Sigla) | Nome Tesouro Direto | Indexador / Fluxo | *Duration* e Risco de Marcação a Mercado (MaM) |
| :--- | :--- | :--- | :--- |
| **LFT** | Tesouro Selic | 100% Taxa Selic diária (pós-fixado) + pequeno ágio/deságio | $D_{\text{mod}} \approx 0$ (risco de juros próximo de zero). Risco residual apenas no deságio de liquidez em estresse severo (ex.: set/2020). |
| **LTN** | Tesouro Prefixado | Zero-cupom; valor de face fixo de R\$ 1.000 no vencimento | $D_{\text{Mac}} = T$. Alta sensibilidade a choques na curva nominal de juros (DI Futuro). |
| **NTN-F** | Tesouro Prefixado c/ Juros Semestrais | Cupom fixo de 10% a.a. pago semestralmente (4,8809%/sem) + R\$ 1.000 | $D_{\text{Mac}} < T$ devido aos cupons intermediários. Exposta à curva nominal longa. |
| **NTN-B** | Tesouro IPCA+ c/ Juros Semestrais | Cupom real de 6% a.a. (2,9563%/sem) sobre o **VNA** corrigido pelo IPCA | Protege contra surpresas inflacionárias, mas **sofre forte MaM se o juro real subir** ($D_{\text{mod}}$ entre 8 e 13 anos nos vértices longos). |
| **NTN-B Principal** | Tesouro IPCA+ | Zero-cupom real; paga o VNA corrigido pelo IPCA integralmente no vencimento | Altíssima *Duration* ($D_{\text{Mac}} = T$) e altíssima convexidade; instrumento predileto para ALM de longo prazo e apostas direcionais em queda de juro real. |

Na precificação da **NTN-B**, o investidor recebe no vencimento o **Valor Nominal Atualizado (VNA)** — definido na data-base de 15/07/2000 como R\$ 1.000,00 e corrigido mensalmente pelo IPCA acumulado (superando R\$ 4.450,00 no ciclo 2025–2026). A cotação do título é expressa como percentual do VNA (cotação base 100), obtida descontando os fluxos reais pela taxa real de mercado $y_{\text{real}}$ na convenção de dias úteis ($du/252$):

$$\text{PU}_{\text{NTN-B}} = \text{VNA}_{\text{projetado}} \times \left[\sum_{k=1}^{N} \frac{(1{,}06)^{1/2} - 1}{(1 + y_{\text{real}})^{du_k / 252}} + \frac{1}{(1 + y_{\text{real}})^{du_N / 252}}\right]$$

Uma armadilha psicológica recorrente entre investidores iniciantes é acreditar que "NTN-B não perde dinheiro porque paga IPCA + 6,6%". Como comprovaremos numericamente no Módulo 2 do nosso código Python, em uma NTN-B de 15 anos ($D_{\text{mod}} \approx 9{,}37$ anos), uma abertura de +200 bps no juro real (de IPCA+6,60% para IPCA+8,60%) provoca uma queda imediata de **-16,54%** no preço de marcação a mercado — perda comparável à de uma carteira de ações!

##### Exemplo Resolvido 5.2C — Precificação Exata de LTN (Base 252 d.u.) e NTN-B (VNA + Cotação) no Mercado Brasileiro

**Parte 1 — Precificação Exata de uma LTN (Tesouro Prefixado):**
Suponha uma **LTN** com exatamente **$du = 504$ dias úteis** até o vencimento ($504 / 252 = 2{,}00$ anos úteis), valor de face fixo de **R\$ 1.000,00**, negociada hoje à taxa indicativa ANBIMA de **$y = 12{,}40\%$ a.a.** (base exponencial 252 d.u.):
- **Preço Unitário (PU):**
  $$\text{PU}_{\text{LTN}} = \frac{1.000{,}00}{(1 + 0{,}1240)^{504/252}} = \frac{1.000{,}00}{(1{,}1240)^2} = \frac{1.000{,}00}{1{,}263376} = \mathbf{\text{R\$ } 791{,}53}$$
- **Sensibilidade (*Duration*):** Por ser zero-cupom, $D_{\text{Mac}} = 2{,}0000\text{ anos}$ e $D_{\text{mod}} = 2{,}00 / 1{,}1240 = \mathbf{1{,}7794\text{ anos}}$. Se a curva de juros abrir $+100\text{ bps}$ ($12{,}40\% \to 13{,}40\%$) no mesmo dia, o novo PU cai imediatamente para $1.000 / 1{,}1340^2 = \mathbf{\text{R\$ } 777{,}63}$ (**-1,76%**).

**Parte 2 — Precificação Exata de uma NTN-B (Tesouro IPCA+ com Juros Semestrais):**
Considere uma **NTN-B** com vencimento em exatamente **2 anos** (4 cupons semestrais remanescentes em $du = 126,\; 252,\; 378,\; 504$ dias úteis), **VNA projetado na data de liquidação = R\$ 4.500,00**, negociada à taxa real de **$y_{\text{real}} = 6{,}80\%$ a.a.**
1. **Taxa do cupom semestral fixo da NTN-B** (6% a.a. capitalizado semestralmente na convenção do Tesouro Nacional):
   $$c_{\text{sem}} = (1{,}06)^{1/2} - 1 = \mathbf{2{,}9563\%\text{ do VNA}}$$
2. **Tabela de Fluxos em % do VNA e Cotação Base 100:**

| Fluxo ($k$) | Dias Úteis ($du_k$) | Prazo ($t_k = du_k/252$) | Fluxo Real (% do VNA) | Fator $(1{,}0680)^{-t_k}$ | VP (% do VNA) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | 126 | 0,5 ano | $2{,}9563\%$ | $0{,}967641$ | $2{,}8606\%$ |
| **2** | 252 | 1,0 ano | $2{,}9563\%$ | $0{,}936330$ | $2{,}7681\%$ |
| **3** | 378 | 1,5 ano | $2{,}9563\%$ | $0{,}906031$ | $2{,}6785\%$ |
| **4** | 504 | 2,0 anos | $102{,}9563\%$ | $0{,}876713$ | $90{,}2631\%$ |
| **Total** | — | — | — | **Cotação Base 100:** | **$98{,}5704\%$** |

3. **Cálculo do PU em Reais:**
   $$\text{PU}_{\text{NTN-B}} = \text{VNA} \times \text{Cotação} = 4.500{,}00 \times 0{,}985704 = \mathbf{\text{R\$ } 4.435{,}67}$$
   *(Note o sinal intuitivo: como a taxa de mercado $6{,}80\%$ supera a taxa de cupom de $6{,}00\%$, o título negocia com **deságio** abaixo de 100% do VNA!)*
4. **Impacto de Choque de $+150\text{ bps}$ no Juro Real ($6{,}80\% \to 8{,}30\%$):** Recalculando a cotação a $8{,}30\%$, ela cai para **$95{,}9736\%$**, levando o PU para $4.500{,}00 \times 0{,}959736 = \mathbf{\text{R\$ } 4.318{,}81}$ — uma **perda imediata de marcação a mercado de -2,63%** mesmo em um título curto de apenas 2 anos!

> **Onde 90% dos Investidores Erram na Renda Fixa Brasileira:** (i) confundir a cotação percentual da NTN-B com preço absoluto e esquecer o **IPCA pro-rata** embutido no VNA projetado entre a última data-base dia 15 e a data de liquidação; (ii) ignorar o **IR regressivo sobre o ganho nominal total** (inclusive sobre a inflação embutida no VNA!), o que reduz a taxa real líquida de uma NTN-B quanto maior for a inflação; e (iii) tratar fundos de crédito privado (*High Yield*) como "renda fixa conservadora" sem calcular a probabilidade implícita de *default* e a iliquidez de resgate em ciclos de estresse.

#### Crédito Privado: Debêntures, CRI/CRA e Probabilidade de Default Implícita

No mercado brasileiro de crédito privado — que inclui **Debêntures** (comuns e incentivadas de infraestrutura sob a Lei 12.431/2011, isentas de IR para pessoa física), **CRI** (Certificados de Recebíveis Imobiliários) e **CRA** (do Agronegócio) — o investidor exige um **prêmio de risco de crédito (*credit spread*)** $s$ acima do título público equivalente de mesma *duration*.

Em uma aproximação de primeira ordem em tempo contínuo (modelo de forma reduzida de *Duffie & Singleton* / *Jarrow-Turnbull*), sob a medida neutra ao risco, o *credit spread* compensa a perda esperada por inadimplência — dada pelo produto entre a **intensidade/probabilidade anual de *default* ($\lambda$ ou $PD$)** e a **severidade da perda dado o *default* ($LGD = 1 - R$, onde $R$ é a taxa de recuperação)** — mais um prêmio de liquidez e risco sistêmico ($s_{\text{liq}}$):

$$s \approx \lambda^{\mathbb{Q}} \cdot (1 - R) + s_{\text{liq}} \approx PD^{\mathbb{Q}} \cdot (1 - R) + s_{\text{liq}} \implies PD^{\mathbb{Q}}_{\text{implícita}} \approx \frac{s - s_{\text{liq}}}{1 - R} \qquad (R \in [0, 1),\; s \ge s_{\text{liq}})$$

Por exemplo, se uma debênture corporativa paga CDI + 2,40% a.a. ($s = 240\text{ bps}$), dos quais estimamos $60\text{ bps}$ de prêmio de iliquidez, e a taxa média histórica de recuperação para crédito quirografário é $R = 40\%$ ($LGD = 60\%$), a probabilidade anual neutra ao risco de *default* implícita pelo mercado é $PD^{\mathbb{Q}} \approx 1{,}80\% / 0{,}60 = 3{,}00\%$ ao ano. Se a análise fundamentalista de crédito (cobertura de juros, alavancagem Dívida Líquida/EBITDA, *covenants* e garantias reais) indicar probabilidade real muito inferior, o título oferece assimetria favorável; se indicar deterioração acelerada (como nos casos históricos de Americanas e Light em 2023), o *spread* está subprecificando o risco de cauda do crédito (cuja distribuição de retornos é fortemente assimétrica à esquerda: ganha-se o cupom aos poucos e perde-se 50% a 80% do principal de uma só vez).

---

## 5.3 Teoria Moderna de Portfólios e Precificação de Ativos (Bodie-Kane-Marcus)

### 5.3.1 Otimização Média-Variância de Markowitz (1952) e Teorema da Separação de Tobin

Antes do artigo seminal de **Harry Markowitz (1952)** — *Portfolio Selection* —, investidores avaliavam ativos isoladamente. A revolução de Markowitz foi demonstrar matematicamente que o risco de um ativo não deve ser medido por sua variância individual, mas por sua **contribuição marginal à variância do portfólio total**, governada pela matriz de covariâncias $\Sigma$.

Considere $N$ ativos arriscados com vetor de retornos esperados $\boldsymbol{\mu} \in \mathbb{R}^N$, matriz de covariâncias simétrica e definida positiva $\Sigma \in \mathbb{R}^{N \times N}$ e vetor de pesos $\mathbf{w} \in \mathbb{R}^N$ sujeito à restrição orçamentária $\mathbf{w}^\top \mathbf{1} = 1$. O retorno esperado $\mu_p$ e a variância $\sigma_p^2$ do portfólio são:

$$\mu_p = \mathbf{w}^\top \boldsymbol{\mu}, \qquad \sigma_p^2 = \mathbf{w}^\top \Sigma \mathbf{w} = \sum_{i=1}^{N} w_i^2 \sigma_i^2 + \sum_{i=1}^{N}\sum_{j \ne i} w_i w_j \rho_{ij} \sigma_i \sigma_j$$

Note o poder da diversificação: em um portfólio igualmente ponderado ($w_i = 1/N$), a variância média individual cai à taxa $1/N$, desaparecendo para $N$ grande (risco idiossincrático/diversificável), enquanto a variância do portfólio converge para a **covariância média entre os ativos** $\bar{\sigma}_{ij}$ (risco sistemático/não diversificável).

#### Fronteira Eficiente, GMVP e Portfólio Tangente

Para qualquer retorno esperado alvo $\mu^*$ (assumindo $\Sigma \succ 0$ e $\boldsymbol{\mu} \notin \text{span}(\mathbf{1})$, isto é, retornos esperados não idênticos entre todos os ativos), o problema de Markowitz busca minimizar a variância:

$$\min_{\mathbf{w} \in \mathbb{R}^N} \; \frac{1}{2}\mathbf{w}^\top \Sigma \mathbf{w} \quad \text{sujeito a} \quad \mathbf{w}^\top \boldsymbol{\mu} = \mu^*, \quad \mathbf{w}^\top \mathbf{1} = 1$$

No caso irrestrito (permitindo venda a descoberto), a solução via multiplicadores de Lagrange (provada rigorosamente no Teorema 5.1) produz duas carteiras canônicas de importância fundamental:

1. **Portfólio de Mínima Variância Global (GMVP):** Minimiza $\mathbf{w}^\top \Sigma \mathbf{w}$ sujeito apenas a $\mathbf{w}^\top \mathbf{1} = 1$ (independe das estimativas ruidosas de retorno esperado $\boldsymbol{\mu}$!):

$$\mathbf{w}_{\text{GMVP}} = \frac{\Sigma^{-1} \mathbf{1}}{\mathbf{1}^\top \Sigma^{-1} \mathbf{1}}, \qquad \mu_{\text{GMVP}} = \frac{\mathbf{1}^\top \Sigma^{-1} \boldsymbol{\mu}}{\mathbf{1}^\top \Sigma^{-1} \mathbf{1}}$$

2. **Portfólio Tangente (Máximo Índice de Sharpe):** Quando introduzimos um ativo livre de risco com retorno $r_f < \mu_{\text{GMVP}}$ (condição necessária e suficiente para que $\mathbf{1}^\top \Sigma^{-1}(\boldsymbol{\mu} - r_f \mathbf{1}) > 0$ e o ponto de tangência pertença ao ramo eficiente superior da hipérbole), qualquer combinação entre o ativo livre de risco e um portfólio arriscado $P$ traça uma linha reta no plano $(\sigma, \mu)$ chamada **Linha de Alocação de Capital (CAL)**, cuja inclinação é o **Índice de Sharpe** $S_P = (\mu_p - r_f)/\sigma_p$. O portfólio arriscado que maximiza essa inclinação — o **Portfólio Tangente** — possui solução analítica fechada:

$$\mathbf{w}_{\text{tan}} = \frac{\Sigma^{-1}(\boldsymbol{\mu} - r_f \mathbf{1})}{\mathbf{1}^\top \Sigma^{-1}(\boldsymbol{\mu} - r_f \mathbf{1})} \qquad \left(r_f < \mu_{\text{GMVP}}\right)$$

Essa geometria dá origem ao **Teorema da Separação de Dois Fundos de James Tobin (1958)** (Nobel 1981): a decisão de investimento separa-se em duas etapas independentes:
- **Decisão Técnica (Objetiva):** Todos os investidores com expectativas homogêneas escolhem **exatamente a mesma composição relativa de ativos de risco** — o Portfólio Tangente $\mathbf{w}_{\text{tan}}$.
- **Decisão de Preferência (Subjetiva):** Cada investidor ajusta seu grau pessoal de aversão ao risco $A$ combinando esse único fundo tangente (fração $y^*$) com o ativo livre de risco (fração $1 - y^*$), maximizando a utilidade média-variância $U = \mu_c - \frac{1}{2}A\sigma_c^2$, o que gera a fração ótima $y^* = \frac{\mu_{\text{tan}} - r_f}{A \sigma_{\text{tan}}^2}$.

##### Exemplo Resolvido 5.3A — Otimização Completa de Markowitz (2 Ativos Arriscados + Ativo Livre de Risco e Alocação Ótima na CML)

**Cenário:** Um alocador brasileiro constrói uma carteira estratégica combinando dois ativos arriscados e o ativo livre de risco (Tesouro Selic/CDI, **$r_f = 8{,}00\%$ a.a.**):
- **Ativo A (Ações Brasil):** retorno esperado $\mu_A = 16{,}00\%$ a.a., volatilidade $\sigma_A = 24{,}00\%$ ($\sigma_A^2 = 0{,}0576$).
- **Ativo B (Renda Fixa Longa / IMA-B):** retorno esperado $\mu_B = 11{,}00\%$ a.a., volatilidade $\sigma_B = 10{,}00\%$ ($\sigma_B^2 = 0{,}0100$).
- **Correlação entre A e B:** $\rho_{AB} = 0{,}20$ $\implies$ Covariância:
  $$\sigma_{AB} = \rho_{AB}\,\sigma_A\,\sigma_B = 0{,}20 \times 0{,}24 \times 0{,}10 = \mathbf{0{,}00480}$$

**Passo 1 — Portfólio de Mínima Variância Global (GMVP):**
Para 2 ativos, derivando $\sigma_p^2(w_A) = w_A^2\sigma_A^2 + (1-w_A)^2\sigma_B^2 + 2w_A(1-w_A)\sigma_{AB}$ em relação a $w_A$ e igualando a zero:

$$w_A^{\text{GMVP}} = \frac{\sigma_B^2 - \sigma_{AB}}{\sigma_A^2 + \sigma_B^2 - 2\sigma_{AB}} = \frac{0{,}01000 - 0{,}00480}{0{,}05760 + 0{,}01000 - 2(0{,}00480)} = \frac{0{,}00520}{0{,}05800} = \mathbf{8{,}97\%}$$

$$w_B^{\text{GMVP}} = 1 - 8{,}97\% = \mathbf{91{,}03\%}$$

Retorno e risco do GMVP:
- $\mu_{\text{GMVP}} = 0{,}0897(16\%) + 0{,}9103(11\%) = \mathbf{11{,}45\%\text{ a.a.}}$
- $\sigma_{\text{GMVP}} = \sqrt{(0{,}0897)^2(0{,}0576) + (0{,}9103)^2(0{,}0100) + 2(0{,}0897)(0{,}9103)(0{,}00480)} = \sqrt{0{,}009534} = \mathbf{9{,}76\%}$!
*(Observe o "almoço grátis" da diversificação de Markowitz: adicionar $8{,}97\%$ de ações de altíssima volatilidade ($24\%$) a uma carteira $100\%$ de renda fixa ($10\%$) **REDUZIU** o risco total de $10{,}00\%$ para $9{,}76\%$ enquanto **AUMENTOU** o retorno esperado de $11{,}00\%$ para $11{,}45\%$!)*

**Passo 2 — Portfólio Tangente (Máximo Índice de Sharpe):**
Com retornos excedentes $e_A = \mu_A - r_f = 8{,}00\%$ e $e_B = \mu_B - r_f = 3{,}00\%$, a solução analítica para 2 ativos ($\Sigma^{-1}(\boldsymbol{\mu} - r_f\mathbf{1})$ normalizado) é:

$$w_A^{\text{tan}} = \frac{e_A \sigma_B^2 - e_B \sigma_{AB}}{e_A \sigma_B^2 + e_B \sigma_A^2 - (e_A + e_B)\sigma_{AB}}$$

Calculando numerador e denominador passo a passo:
- Numerador de $A$: $0{,}08(0{,}0100) - 0{,}03(0{,}00480) = 0{,}000800 - 0{,}000144 = 0{,}000656$.
- Numerador de $B$: $0{,}03(0{,}0576) - 0{,}08(0{,}00480) = 0{,}001728 - 0{,}000384 = 0{,}001344$.
- Soma (denominador): $0{,}000656 + 0{,}001344 = 0{,}002000$.

Logo, os pesos exatos do **Portfólio Tangente** são:
$$w_A^{\text{tan}} = \frac{0{,}000656}{0{,}002000} = \mathbf{32{,}80\%}, \qquad w_B^{\text{tan}} = \frac{0{,}001344}{0{,}002000} = \mathbf{67{,}20\%}$$

Desempenho do Portfólio Tangente:
- $\mu_{\text{tan}} = 0{,}3280(16\%) + 0{,}6720(11\%) = \mathbf{12{,}64\%\text{ a.a.}}$
- $\sigma_{\text{tan}} = \sqrt{(0{,}3280)^2(0{,}0576) + (0{,}6720)^2(0{,}0100) + 2(0{,}3280)(0{,}6720)(0{,}00480)} = \sqrt{0{,}012829} = \mathbf{11{,}33\%}$
- **Índice de Sharpe Máximo (inclinação da CML):**
  $$\text{Sharpe}_{\max} = \frac{12{,}64\% - 8{,}00\%}{11{,}33\%} = \frac{4{,}64\%}{11{,}33\%} = \mathbf{0{,}4097}$$
  *(Supera tanto o Sharpe isolado das Ações, $8\%/24\% = 0{,}333$, quanto o da Renda Fixa Longa, $3\%/10\% = 0{,}300$!)*

**Passo 3 — Alocação Ótima na CML para um Investidor com Aversão ao Risco $\gamma = 4{,}0$:**
Pelo Teorema da Separação de Tobin, a fração ótima $y^*$ alocada no Portfólio Tangente é:

$$y^* = \frac{\mu_{\text{tan}} - r_f}{\gamma \cdot \sigma_{\text{tan}}^2} = \frac{0{,}1264 - 0{,}0800}{4{,}0 \times 0{,}012829} = \frac{0{,}0464}{0{,}051316} = \mathbf{90{,}42\%}$$

Portanto, o investidor mantém $1 - y^* = \mathbf{9{,}58\%}$ no ativo livre de risco (CDI/Selic) e aloca $90{,}42\%$ no Portfólio Tangente. A **Carteira Final Completa** é:
- **Ações Brasil ($A$):** $0{,}9042 \times 32{,}80\% = \mathbf{29{,}66\%}$
- **Renda Fixa Longa ($B$):** $0{,}9042 \times 67{,}20\% = \mathbf{60{,}76\%}$
- **Tesouro Selic / CDI ($r_f$):** $\mathbf{9{,}58\%}$
- **Perfil Final:** Retorno esperado $\mu_c = 8{,}00\% + 0{,}9042(4{,}64\%) = \mathbf{12{,}20\%\text{ a.a.}}$ e volatilidade $\sigma_c = 0{,}9042 \times 11{,}33\% = \mathbf{10{,}24\%}$ (com o mesmo Sharpe máximo $0{,}4097$!). Se um investidor mais agressivo tivesse $\gamma = 2{,}5$, obteria $y^* = 144{,}7\%$ — ou seja, alavancaria $44{,}7\%$ a taxa $r_f$ para investir $144{,}7\%$ no mesmo Portfólio Tangente!

### 5.3.2 CAPM, *Security Market Line* e Métricas Avançadas de Performance

Ao impor equilíbrio geral de mercado sobre o universo de Markowitz-Tobin (se todos os investidores detêm o portfólio tangente, pela lei de limpeza de mercado o portfólio tangente tem de ser o próprio **Portfólio de Mercado $M$** ponderado por valor de mercado), **William Sharpe (1964)** (Nobel 1990), **John Lintner (1965)** e **Jan Mossin (1966)** derivaram o ***Capital Asset Pricing Model* (CAPM)**:

$$\mathbb{E}[R_i] = r_f + \beta_i \left(\mathbb{E}[R_M] - r_f\right), \qquad \text{onde} \quad \beta_i = \frac{\text{Cov}(R_i, R_M)}{\text{Var}(R_M)}$$

Graficamente, o CAPM é representado pela ***Security Market Line* (SML)** no plano $(\beta, \mathbb{E}[R])$. Todo ativo em equilíbrio deve situar-se exatamente sobre a SML. Se um gestor identifica um ativo cuja expectativa de retorno situa-se acima da SML, esse excesso é o **Alfa de Jensen ($\alpha_i$)** — a medida clássica de habilidade (*skill*) ou subavaliação após ajustar pelo risco sistemático $\beta_i$:

$$\alpha_i = \mathbb{E}[R_i] - \left[r_f + \beta_i(\mathbb{E}[R_M] - r_f)\right]$$

Na prática institucional de avaliação de gestores (*Bodie-Kane-Marcus*), o Índice de Sharpe isolado é insuficiente, pois penaliza igualmente a volatilidade positiva (altas rápidas) e a negativa (quedas) e ignora a dependência de trajetória. Por isso, emprega-se um painel complementar de métricas:

- ***Information Ratio* (IR):** Mede a consistência da geração de retorno ativo em relação a um *benchmark* $B$, dividindo o retorno ativo pelo *Tracking Error* ($TE = \sigma(R_p - R_B)$):
  $$\text{IR} = \frac{\mathbb{E}[R_p - R_B]}{\sigma(R_p - R_B)}$$
  Pela **Lei Fundamental da Gestão Ativa** (*Grinold & Kahn, 1999*), $\text{IR} \approx \text{IC} \cdot \sqrt{\text{BR}}$, onde $\text{IC}$ é o coeficiente de informação (habilidade de previsão) e $\text{BR}$ é a amplitude (*breadth* — número de apostas independentes por ano). Um fundo quantitativo de alta frequência consegue IR elevadíssimo mesmo com $\text{IC} = 0{,}03$ porque executa dezenas de milhares de apostas independentes ($\sqrt{\text{BR}}$ imenso).
- ***Sortino Ratio*:** Refinamento do Sharpe que substitui o desvio-padrão total pelo **semidesvio negativo (*downside deviation*)** $\sigma_D$ abaixo de um retorno mínimo aceitável ($MAR$, tipicamente $r_f$ ou $0$):
  $$\text{Sortino} = \frac{\mathbb{E}[R_p] - MAR}{\sigma_D}, \qquad \sigma_D = \sqrt{\frac{1}{T}\sum_{t=1}^{T} \min(0,\; R_{p,t} - MAR)^2}$$
- ***Maximum Drawdown* (MDD) e *Calmar Ratio*:** O *Maximum Drawdown* mede a maior queda percentual acumulada de um pico histórico até o fundo subsequente antes de nova máxima:
  $$\text{MDD} = \max_{t \in [0, T]} \left(\frac{\max_{s \le t} V_s - V_t}{\max_{s \le t} V_s}\right)$$
  O *Calmar Ratio* divide o retorno anualizado composto (CAGR) pelo MDD. Para fundos alavancados ou com resgates de cotistas, o MDD é uma métrica de sobrevivência existencial: um fundo que cai 50% precisa subir **100%** apenas para voltar ao zero a zero — e raramente os cotistas aguardam essa recuperação.

### 5.3.3 Modelos Multifatoriais: APT, Fama-French (3 e 5 Fatores) e Carhart

Testes empíricos rigorosos nas décadas de 1970 a 1990 (como *Fama & French, 1992*) mostraram que o Beta de mercado isolado explica mal a seção transversal dos retornos acionários: empresas pequenas e empresas baratas (baixo múltiplo P/VP) entregavam retornos sistematicamente maiores do que o CAPM previa.

A resposta teórica e empírica veio em duas ondas:

1. ***Arbitrage Pricing Theory* (APT — Stephen Ross, 1976):** Sem exigir utilidade quadrática nem distribuição normal, Ross assumiu que os retornos seguem uma estrutura fatorial linear $R_i = \mathbb{E}[R_i] + \sum_{k=1}^{K} \beta_{ik} F_k + \varepsilon_i$. Sob a condição minimalista de **ausência de oportunidades de arbitragem assintótica**, o retorno esperado de qualquer ativo deve ser função linear de suas exposições aos $K$ fatores sistemáticos:
   $$\mathbb{E}[R_i] = r_f + \sum_{k=1}^{K} \beta_{ik}\,\lambda_k$$
   onde $\lambda_k$ é o prêmio de risco do fator $k$.

2. **Modelos Empíricos de Fatores (Fama-French e Carhart):** Enquanto a APT deixa os fatores em aberto, **Eugene Fama e Kenneth French (1993)** construíram fatores empíricos negociáveis (*long-short portfolios*) que se tornaram o padrão-ouro da academia e da gestão *Smart Beta*:
   - **Fama-French 3 Fatores (1993):** Adiciona ao fator Mercado ($R_M - r_f$) o fator **Tamanho (*Small Minus Big* — SMB)** e o fator **Valor (*High Minus Low Book-to-Market* — HML)**.
   - **Carhart 4 Fatores (1997):** Incorpora o fator **Momentum (*Winners Minus Losers* — WML ou MOM)** documentado por *Jegadeesh & Titman (1993)* — ações que mais subiram nos últimos 12 meses (excluindo o último mês) tendem a continuar superando as perdedoras no curto prazo.
   - **Fama-French 5 Fatores (2015):** Expande o modelo com dois fatores fundamentados na equação de *valuation* de dividendos: **Rentabilidade Operacional (*Robust Minus Weak* — RMW)** e **Investimento Conservador (*Conservative Minus Aggressive* — CMA)**, gerando a especificação:

$$R_{i,t} - r_{f,t} = \alpha_i + \beta_i^{\text{MKT}}(R_{M,t} - r_{f,t}) + \beta_i^{\text{SMB}}\text{SMB}_t + \beta_i^{\text{HML}}\text{HML}_t + \beta_i^{\text{RMW}}\text{RMW}_t + \beta_i^{\text{CMA}}\text{CMA}_t + \varepsilon_{i,t}$$

**Lição prática de alocação:** Boa parte do que gestores ativos vendiam historicamente como "alfa caro" (cobrando 2% de taxa de administração e 20% de performance) revelou-se, sob regressão multifatorial, simples exposição passiva a fatores sistemáticos (Valor, Qualidade/RMW, Momentum e Baixa Volatilidade) que hoje podem ser capturados a baixo custo via ETFs fatoriais.

##### Exemplo Resolvido 5.3B — Regressão Multifatorial Fama–French 5 Fatores + Momentum: Desmascarando o "Alfa" de um Fundo de Ações Brasileiro

**Cenário:** O fundo ativo **Brasil Alpha FIA** (taxa de administração $2{,}0\%$ + performance $20\%$ sobre o Ibovespa) apresenta ao comitê de investimentos seu histórico de 5 anos: retorno médio anual líquido de **$18{,}50\%$ a.a.** frente a um CDI médio de **$10{,}50\%$ a.a.** (retorno excedente realizado de **$+8{,}00\%$ a.a.**), enquanto o Ibovespa entregou **$14{,}50\%$ a.a.** (prêmio de mercado $\text{MKT} = +4{,}00\%$ a.a.). No material comercial, o gestor celebra **"um alfa de $+4{,}00\%$ ao ano acima do Ibovespa!"**.

O analista institucional de seleção de fundos roda a regressão temporal dos retornos mensais excedentes do fundo contra os **6 fatores de Fama–French (5) + Carhart (Momentum)** calibrados para a B3 (NEFIN-USP), encontrando os seguintes *betas* estatisticamente significativos ($R^2 = 0{,}89$) e prêmios médios realizados no período:

| Fator Sistemático | Beta Estimado ($\hat{\beta}_k$) | Prêmio Anual do Fator ($\bar{F}_k$) | Contribuição ao Retorno ($\hat{\beta}_k \cdot \bar{F}_k$) | Interpretação Econômica do Estilo |
| :--- | :---: | :---: | :---: | :--- |
| **Mercado (MKT = $R_M - r_f$)** | $+1{,}15$ | $+4{,}00\%$ | **$+4{,}60\%$** | Carteira mais agressiva que o Ibovespa |
| **Tamanho (SMB — *Small Caps*)** | $+0{,}44$ | $+2{,}50\%$ | **$+1{,}10\%$** | Forte viés em empresas médias e pequenas |
| **Valor (HML — Baixo P/VP)** | $+0{,}50$ | $+3{,}00\%$ | **$+1{,}50\%$** | Preferência por empresas cíclicas/baratas |
| **Qualidade / Rentabilidade (RMW)** | $+0{,}35$ | $+2{,}20\%$ | **$+0{,}77\%$** | Empresas com alta margem operacional |
| **Investimento Conservador (CMA)** | $-0{,}10$ | $+1{,}00\%$ | **$-0{,}10\%$** | Leve exposição a empresas de alto Capex |
| **Momentum (MOM / WML)** | $+0{,}20$ | $+3{,}50\%$ | **$+0{,}70\%$** | Carregamento de ações vencedoras recentes |
| **Soma Explicada pelos Fatores** | — | — | **$+8{,}57\%$** | **Retorno replicável via ETFs/Fatores** |

**Passo 1 — Comparação entre "Excesso Bruto", Alfa CAPM e Alfa Multifatorial Verdadeiro:**
1. **Excesso bruto sobre o Ibovespa (ilusão comercial):** $18{,}50\% - 14{,}50\% = \mathbf{+4{,}00\%\text{ a.a.}}$
2. **Alfa de Jensen (CAPM de 1 fator):** Descontando apenas o fato de o fundo rodar com $\beta_{\text{MKT}} = 1{,}15$:
   $$\hat{\alpha}_{\text{CAPM}} = 8{,}00\% - (1{,}15 \times 4{,}00\%) = 8{,}00\% - 4{,}60\% = \mathbf{+3{,}40\%\text{ a.a.}}$$
3. **Alfa Verdadeiro de 6 Fatores (Fama–French 5 + Momentum):**
   $$\hat{\alpha}_{\text{6F}} = 8{,}00\% - 8{,}57\% = \mathbf{-0{,}57\%\text{ a.a.}} \quad (t\text{-stat} = -0{,}42,\; \text{estatisticamente indistinguível de zero!})$$

**Veredito Decisório ("Onde 90% dos Investidores Erram"):** O "gênio selecionador de ações" não gerou um único ponto-base de alfa puro! Na verdade, antes de taxas ($2{,}0\%$ + performance), o fundo apenas manteve uma inclinação sistemática para *Small Caps* baratas, rentáveis e com *Momentum* — uma combinação de fatores replicável em ETFs *Smart Beta* por $0{,}40\%$ ao ano! Ao cobrar $2\% + 20\%$ por exposição passiva a fatores, o fundo entregou **alfa líquido negativo de $-0{,}57\%$ a.a.** — e, se os fatores SMB e HML entrarem em ciclo de baixo desempenho (como em regimes de juro real alto), o fundo despencará muito abaixo do Ibovespa. Todo processo rigoroso de *Due Diligence* de fundos ativos deve exigir regressão multifatorial antes de pagar taxas de performance.

### 5.3.4 Fronteira de Alocação: Modelo Black-Litterman e *Risk Parity*

Na prática corporativa e de fundos multimercado, a otimização pura de Markowitz sofre de uma fragilidade infame (*Michaud, 1989* chamou-a de **"maximizador de erros de estimação"**): pequenas perturbações de 0,5% nas estimativas de $\boldsymbol{\mu}$ provocam saltos extremos nos pesos ótimos, gerando carteiras concentradas e instáveis. Duas arquiteturas modernas superam essa patologia:

#### 1. Modelo Black-Litterman (1992)

Desenvolvido por **Fischer Black e Robert Litterman** na Goldman Sachs, o modelo aplica inferência **Bayesiana** em duas etapas elegantes:
- **Etapa 1 (*Prior* de Equilíbrio — Otimização Reversa):** Em vez de adivinhar $\boldsymbol{\mu}$, parte-se dos pesos observados de capitalização de mercado $\mathbf{w}_{\text{mkt}}$ e extrai-se o vetor de **retornos excedentes** implícitos de equilíbrio $\boldsymbol{\Pi} = \mathbb{E}[\mathbf{R}]_{\text{eq}} - r_f\mathbf{1}$ que tornariam o portfólio de mercado ótimo:
  $$\boldsymbol{\Pi} = \delta\,\Sigma\,\mathbf{w}_{\text{mkt}}$$
  onde $\delta > 0$ é o coeficiente de aversão ao risco do mercado.
- **Etapa 2 (*Posterior* Combinado com Visões Subjetivas):** O gestor expressa $K$ visões absolutas ou relativas sobre os retornos excedentes na forma $P\boldsymbol{\mu}_{\text{exc}} = \mathbf{Q} + \boldsymbol{\epsilon}$ (com matriz de incerteza das visões $\Omega \succ 0$ e escalar de confiança no *prior* $\tau > 0$). Sob $\Sigma \succ 0$ e $\Omega \succ 0$, a matriz de precisão posterior $(\tau\Sigma)^{-1} + P^\top \Omega^{-1} P$ é estritamente definida positiva (logo invertível), e o vetor combinado de retornos excedentes esperados *posterior* $\mathbb{E}[\mathbf{R}_{\text{exc}}]_{\text{BL}}$ é a média ponderada pela precisão matricial:

$$\mathbb{E}[\mathbf{R}_{\text{exc}}]_{\text{BL}} = \left[(\tau\Sigma)^{-1} + P^\top \Omega^{-1} P\right]^{-1}\left[(\tau\Sigma)^{-1}\boldsymbol{\Pi} + P^\top \Omega^{-1}\mathbf{Q}\right]$$

Se o gestor não tiver nenhuma visão sobre um ativo, o modelo mantém suavemente o peso de equilíbrio de mercado; quando introduz uma visão com convicção calibrada, apenas os ativos direta ou indiretamente correlacionados a essa visão ajustam seus pesos, eliminando soluções de canto aberrantes.

#### 2. *Risk Parity* (Paridade de Risco / *Equal Risk Contribution* — ERC)

Popularizada pelo fundo *All Weather* da **Bridgewater Associates (Ray Dalio)** e formalizada matematicamente por **Maillard, Roncalli & Teïletche (2010)**, a abordagem *Risk Parity* observa que uma carteira tradicional "60% Ações / 40% Renda Fixa" é uma ilusão de diversificação: como ações são 3 a 4 vezes mais voláteis que títulos públicos, **cerca de 90% da variância total de uma carteira 60/40 vem das ações**.

Pelo Teorema de Euler para funções homogêneas de grau 1, a volatilidade total do portfólio $\sigma_p(\mathbf{w}) = \sqrt{\mathbf{w}^\top \Sigma \mathbf{w}}$ decompõe-se exatamente na soma das contribuições individuais de risco $RC_i$:

$$\sigma_p(\mathbf{w}) = \sum_{i=1}^{N} w_i \frac{\partial \sigma_p}{\partial w_i} = \sum_{i=1}^{N} \underbrace{w_i \frac{(\Sigma \mathbf{w})_i}{\sqrt{\mathbf{w}^\top \Sigma \mathbf{w}}}}_{RC_i}$$

O portfólio **ERC (*Equal Risk Contribution*)** dispensa completamente estimativas de retorno esperado $\boldsymbol{\mu}$ e escolhe os pesos $\mathbf{w}$ tais que cada classe de ativo contribua com exatamente a mesma fração de risco total:

$$RC_1 = RC_2 = \dots = RC_N = \frac{\sigma_p(\mathbf{w})}{N}$$

Como demonstraremos no Módulo 1 do nosso script Python, o portfólio ERC reduz drasticamente a concentração de risco (elevando a razão de diversificação) e exibe desempenho extraordinariamente resiliente em regimes macroeconômicos distintos — com a ressalva prática de que, para atingir metas elevadas de retorno absoluto, estratégias puras de *Risk Parity* costumam aplicar alavancagem moderada sobre ativos de renda fixa (o que exige rigorosa gestão de liquidez em ciclos simultâneos de alta de juros e queda de bolsas, como em 2022).

---

## 5.4 Derivativos e Engenharia Financeira (John C. Hull)

Um **derivativo** é um instrumento financeiro cujo valor deriva do preço de um ou mais ativos subjacentes (*underlying assets*): ações, taxas de juros, moedas, *commodities*, índices de crédito ou até clima e criptoativos. Seguindo a bíblia de **John C. Hull** (*Options, Futures, and Other Derivatives*), os derivativos cumprem três papéis econômicos insubstituíveis: **proteção (*hedging*)**, **alavancagem direcional/transferência de risco (*speculation*)** e **descoberta de preços e arbitragem (*arbitrage*)**.

### 5.4.1 Forwards, Futuros (DI1 e Dólar na B3) e Swaps

#### Contratos a Termo (*Forwards*) versus Contratos Futuros (*Futures*)

Ambos representam a obrigação legal de comprar (posição *long*) ou vender (posição *short*) um ativo em data futura $T$ por um preço pactuado hoje $F_0$. Pela condição de ausência de arbitragem (*Cash-and-Carry*), para um ativo que paga rendimento contínuo $q$ (dividendos, juro estrangeiro ou *convenience yield* líquido de estocagem), o preço futuro justo é:

$$F_0 = S_0 \, e^{(r - q)T}$$

Apesar da semelhança econômica na precificação, sua engenharia operacional diverge radicalmente:
- ***Forwards* (NDFs, Termo de Ações):** Negociados em mercado de balcão (OTC), customizados, sem ajuste diário de caixa, liquidados apenas no vencimento e sujeitos a **risco de crédito bilateral** entre as partes.
- **Futuros (Negociados em Bolsa — B3, CME):** Contratos padronizados com uma **Câmara de Compensação (*Clearinghouse* / CCP)** atuando como contraparte central. Para eliminar virtualmente o risco de inadimplência, exigem **depósito de margem de garantia** (inicial e de manutenção) e **ajuste diário em dinheiro (*marking-to-market*)**: lucros e prejuízos são liquidados diariamente em D+1. A diferença entre o preço à vista e o preço futuro define a **base (*basis*)**, $b_t = S_t - F_t$, que converge obrigatoriamente para zero no vencimento ($b_T = 0$), fenômeno chamado de **convergência de base**.

#### Os Dois Grandes Motores da B3: Futuro de DI1 e Dólar Futuro

No Brasil, a B3 opera alguns dos contratos futuros mais líquidos do planeta:
1. **Futuro de Taxa Média de Depósitos Interfinanceiros de Um Dia (DI1):** Seu ativo subjacente é a taxa DI acumulada até o vencimento, com **PU (Preço Unitário) no vencimento fixo em R\$ 100.000,00**. Negocia-se a taxa efetiva anual $i$ em base 252 dias úteis, relacionada ao PU por:
   $$\text{PU}_t = \frac{100.000}{(1 + i_t)^{du/252}}$$
   **Regra fundamental de sinal na B3:** Como o preço (PU) é inversamente proporcional à taxa $i$, **comprar taxa DI1 ("tomar taxa" / apostar na alta dos juros) equivale a estar VENDIDO em PU**; **vender taxa DI1 ("aplicar taxa" / apostar na queda dos juros) equivale a estar COMPRADO em PU**. Cada contrato permite construir curvas prefixadas e realizar *hedge* de DV01 com liquidez instantânea.

##### Exemplo Resolvido 5.4A — Ajuste Diário Real de um Contrato Futuro de DI1 na B3 (PU, Taxa, Carrego de CDI, DV01 e P&L)

**Cenário:** Um gestor de renda fixa acredita que o Copom cortará juros mais rápido do que a curva precifica e monta uma posição **"aplicada" (vendida em taxa = comprada em PU)** em **100 contratos de DI1** com exatamente **$du_0 = 504$ dias úteis** até o vencimento ($2{,}00$ anos úteis), fechando o negócio à taxa de **$i_0 = 12{,}50\%$ a.a.** No final do dia seguinte (restam agora **$du_1 = 503$ dias úteis**), após uma surpresa baixista de IPCA, a taxa de ajuste oficial da B3 fecha em **$i_1 = 12{,}25\%$ a.a.** (queda de **$-25\text{ bps}$**). A taxa CDI oficial apurada no dia da operação foi **$i_{\text{CDI}} = 10{,}65\%$ a.a.**

**Passo 1 — Cálculo do PU de Entrada ($PU_0$) e do DV01 por Contrato:**
$$\text{PU}_0 = \frac{100.000{,}00}{(1 + 0{,}1250)^{504/252}} = \frac{100.000{,}00}{(1{,}1250)^2} = \frac{100.000{,}00}{1{,}265625} = \mathbf{\text{R\$ } 79.012{,}35}$$

Como o DI1 é matematicamente idêntico a um título zero-cupom de $du_0 / 252 = 2{,}00$ anos, sua *Duration* Modificada é $D_{\text{mod}} = 2{,}00 / 1{,}1250 = 1{,}7778$ anos e seu DV01 por contrato é:
$$\text{DV01}_{\text{1 ctr}} = 79.012{,}35 \times 1{,}7778 \times 0{,}0001 = \mathbf{\text{R\$ } 14{,}05 / \text{bp}}$$
Logo, a posição de 100 contratos possui um **DV01 total de R\$ 1.404,66 por ponto-base**.

**Passo 2 — A Pegadinha Operacional da B3: Correção do $PU_0$ por 1 Dia Útil de CDI!**
Em livros didáticos simplificados, calcula-se $PU_1 - PU_0$ diretamente. **Na B3 real, isso está errado!** Pela especificação oficial do contrato DI1, o ajuste diário corrige o preço do dia anterior pelo fator diário do CDI efetivo de 1 dia útil antes de compará-lo ao novo PU de ajuste ($AD_t = PU_t - PU_{t-1} \times FC_{\text{CDI}}$):
- Fator de 1 dia útil de CDI:
  $$FC_{\text{CDI}} = (1 + 0{,}1065)^{1/252} = \mathbf{1{,}0004016}$$
- $PU_0$ corrigido pelo CDI de 1 dia:
  $$\text{PU}_{0,\text{corr}} = 79.012{,}35 \times 1{,}0004016 = \mathbf{\text{R\$ } 79.044{,}08}$$
- Novo PU de ajuste em $t = 1$ ($du_1 = 503$ d.u., $i_1 = 12{,}25\%$):
  $$\text{PU}_1 = \frac{100.000{,}00}{(1 + 0{,}1225)^{503/252}} = \frac{100.000{,}00}{(1{,}1225)^{1{,}996032}} = \mathbf{\text{R\$ } 79.401{,}09}$$

**Passo 3 — Ajuste Diário em Reais (Creditado em D+1):**
Como o gestor está **comprado em PU** (vendido em taxa), ganha quando o PU sobe acima do carrego do CDI:
$$\text{Ajuste por Contrato} = \text{PU}_1 - \text{PU}_{0,\text{corr}} = 79.401{,}09 - 79.044{,}08 = \mathbf{+\text{R\$ } 357{,}00}$$
$$\text{Ganho Total (100 contratos)} = 100 \times 357{,}0049 = \mathbf{+\text{R\$ } 35.700{,}49}$$

**Interpretação Financeira Profunda (Carrego + Fechamento de Curva):** Repare por que o ganho real (**+R\$ 35.700,49**) superou ligeiramente o produto $-25\text{ bps} \times \text{DV01} \approx +\text{R\$ } 35.117$! A diferença positiva (+R\$ 584) vem do **carrego positivo da posição (*positive carry*)**: como a taxa prefixada travada no DI1 ($12{,}50\%$) era **maior** que o CDI diário ($10{,}65\%$), mesmo que a taxa de mercado não tivesse se movido um único ponto-base, o gestor comprado em PU ganharia o diferencial de juros diário! Inversamente, quem está "tomado em taxa" em curva inclinada para cima sofre **carrego negativo** todos os dias em que o choque de juros não acontece.
2. **Dólar Futuro (DOL / WDO):** Negocia a taxa de câmbio USD/BRL futura (lote padrão de US\$ 50.000 no DOL e US\$ 10.000 no minicontrato WDO), precificado pela paridade coberta de juros entre o juro interno brasileiro ($r_{\text{BRL}}$) e o **Cupom Cambial** (taxa de juros em dólares dentro do Brasil, $r_{\text{cupom}}$, negociada nos contratos DDI):
   $$F_{\text{USD/BRL}} = S_{\text{PTAX}} \cdot \frac{(1 + r_{\text{BRL}})^{du/252}}{1 + r_{\text{cupom}} \cdot (dc/360)}$$

#### Swaps: Troca de Fluxos de Caixa

Um **Swap** é um acordo contratual (tipicamente OTC, registrado na B3 no Brasil) em que duas contrapartes trocam fluxos de caixa futuros vinculados a indexadores distintos sobre um valor nocional $N$:
- **Swap DI $\times$ Pré:** Uma ponta paga taxa prefixada fixa e recebe taxa flutuante CDI (e vice-versa). Uma empresa endividada em CDI+2% que teme um choque inflacionário entra na ponta "paga Pré / recebe DI", transformando sinteticamente sua dívida pós-fixada em dívida prefixada — sem renegociar o contrato original com o banco credor.
- **Swap Cambial (e Swap Tradicional do Banco Central):** Troca a variação do Dólar + Cupom Cambial pela variação da taxa Selic/DI. O Banco Central do Brasil utiliza amplamente leilões de swap cambial (com liquidação financeira em reais, sem queimar reservas internacionais em espécie) para fornecer *hedge* cambial ao mercado em momentos de estresse de liquidez externa.

### 5.4.2 Opções: *Payoffs*, Estratégias Clássicas e Paridade Put-Call

Diferentemente de futuros e swaps (simétricos), uma **opção** confere ao titular (*comprador/long*) o **direito, mas não a obrigação**, de comprar (**Call**) ou vender (**Put**) o ativo subjacente pelo preço de exercício (*strike*) $K$, pagando um prêmio inicial ao lançador (*vendedor/short*), que assume a obrigação correspondente. Em opções **europeias** o exercício ocorre apenas no vencimento $T$; em **americanas**, a qualquer momento até $T$.

Os *payoffs* no vencimento $T$ são funções lineares por partes (não lineares/convexas para o comprador):

$$\text{Payoff}_{\text{Call}}(S_T) = \max(S_T - K,\; 0), \qquad \text{Payoff}_{\text{Put}}(S_T) = \max(K - S_T,\; 0)$$

Combinando ações, calls e puts de diferentes *strikes*, engenheiros financeiros moldam qualquer perfil de risco-retorno desejado:

| Estratégia | Estrutura de Montagem | Perfil de Risco / Uso Decisório |
| :--- | :--- | :--- |
| **Covered Call** (Financiamento) | Long Ação + Short Call OTM | Gera renda extra (prêmio) em mercados laterais ou de leve alta; abre mão de ganhos acima de $K$. |
| **Protective Put** (Seguro de Carteira) | Long Ação + Long Put OTM | Cria um piso garantido de perda ($K$) mantendo ganho ilimitado na alta (custa o prêmio da put). |
| **Collar** (*Zero-Cost Collar*) | Long Ação + Long Put OTM ($K_1$) + Short Call OTM ($K_2$) | Financia o seguro contra quedas (Put) vendendo o potencial extremo de alta (Call), reduzindo o custo líquido a quase zero. Amplamente usado por CFOs em *hedge* cambial e de *commodities*. |
| **Long Straddle** | Long Call ATM ($K$) + Long Put ATM ($K$) | Aposta pura em **alta da volatilidade** (*long gamma/vega*): ganha se o ativo explodir fortemente para cima OU para baixo (ex.: véspera de eleição ou decisão do Copom). |
| **Iron Condor** | Short Put ($K_2$) + Long Put ($K_1$) + Short Call ($K_3$) + Long Call ($K_4$) com $K_1 < K_2 < K_3 < K_4$ | Estratégia de risco limitado que lucra com a **passagem do tempo (Theta)** se o ativo permanecer dentro da faixa $[K_2, K_3]$. |

#### A Lei de Ferro das Opções: Paridade Put-Call

Considere dois portfólios com opções europeias de mesmo ativo subjacente $S$, mesmo *strike* $K$ e mesmo vencimento $T$:
- Portfólio A: 1 Call Europeia + caixa $K e^{-rT}$ aplicado à taxa livre de risco.
- Portfólio B: 1 Put Europeia + $e^{-qT}$ unidades do ativo subjacente (com dividendos contínuos $q$ reinvestidos).

No vencimento $T$, em ambos os cenários ($S_T \ge K$ ou $S_T < K$), o valor final de A e de B é **rigorosamente idêntico**: $\max(S_T, K)$. Pela Lei do Preço Único (ausência de arbitragem), seus preços hoje devem ser idênticos — estabelecendo a célebre **Paridade Put-Call** (para $q = 0$, $C - P = S_0 - K e^{-rT}$; com *dividend yield* $q$):

$$C - P = S_0 e^{-qT} - K e^{-rT}$$

**Implicação prática poderosa:** Qualquer Call pode ser replicada sinteticamente com uma Put, o ativo e renda fixa; e a volatilidade implícita de uma Call europeia e de uma Put europeia de mesmo $(K, T)$ **deve ser matematicamente igual** — qualquer divergência aciona arbitragem instantânea de *conversion/reversal* pelos algoritmos de *market makers*.

### 5.4.3 Precificação Neutra ao Risco (Árvores Binomiais) e Black-Scholes-Merton (1973)

Como precificar uma opção *antes* do vencimento sem saber o retorno esperado real $\mu$ da ação nem o grau de aversão ao risco dos investidores? A resposta — que rendeu o Prêmio Nobel de Economia de 1997 a **Robert Merton** e **Myron Scholes** (em memória de **Fischer Black**, falecido em 1995) — é o conceito de **replicação dinâmica e precificação neutra ao risco**.

#### Árvore Binomial (Cox-Ross-Rubinstein, 1979)

Em um passo de tempo $\Delta t$, suponha que o ativo $S_0$ possa subir para $S_u = u S_0$ ou cair para $S_d = d S_0$, onde $u = e^{\sigma\sqrt{\Delta t}}$ e $d = 1/u$. Construímos um portfólio composto por $\Delta$ ações e venda de 1 opção, escolhendo $\Delta = \frac{f_u - f_d}{S_u - S_d}$ para que o valor final seja idêntico nos estados de alta e baixa (portfólio localmente **livre de risco**). Para evitar arbitragem, esse portfólio sem risco tem de render exatamente $r$, levando à fórmula de precificação neutra ao risco:

$$f_0 = e^{-r\Delta t}\left[p\,f_u + (1 - p)\,f_d\right], \qquad \text{onde} \quad p = \frac{e^{(r - q)\Delta t} - d}{u - d} \in (0, 1) \iff d < e^{(r - q)\Delta t} < u$$

Note o milagre conceitual: **a probabilidade real de alta do ativo desapareceu completamente da fórmula!** Precificamos derivativos atribuindo ao ativo uma **probabilidade artificial (medida neutra ao risco $\mathbb{Q}$)** sob a qual todos os ativos crescem em média à taxa livre de risco $r - q$, e descontando o *payoff* esperado a $r$. Árvores binomiais com $N$ passos são flexíveis e permitem precificar **opções americanas** (verificando a cada nó se o exercício antecipado excede o valor de continuação) e opções exóticas com barreiras.

##### Exemplo Resolvido 5.4B — Precificação Completa de Call e Put Europeias via Árvore Binomial de 2 Passos (Portfólio Replicante $\Delta$ e Probabilidade Neutra ao Risco $p$)

**Cenário:** Precificamos uma **Call** e uma **Put** europeias ATM sobre uma ação sem dividendos ($q = 0$) com $S_0 = \text{R\$ } 100{,}00$, *strike* $K = \text{R\$ } 100{,}00$, prazo total $T = 1{,}0$ ano dividido em **2 passos** ($\Delta t = 0{,}5$ ano), taxa livre de risco contínua $r = 10{,}0\%$ a.a. e volatilidade $\sigma = 25{,}0\%$ a.a.

**Passo 1 — Fatores $u, d$, Fator de Desconto e Probabilidade Neutra ao Risco $p$:**
$$u = e^{\sigma\sqrt{\Delta t}} = e^{0{,}25\sqrt{0{,}5}} = e^{0{,}17678} = \mathbf{1{,}1934}, \qquad d = \frac{1}{u} = \mathbf{0{,}8380}$$
$$e^{r\Delta t} = e^{0{,}05} = 1{,}05127, \qquad e^{-r\Delta t} = e^{-0{,}05} = \mathbf{0{,}95123}$$
$$p = \frac{e^{r\Delta t} - d}{u - d} = \frac{1{,}05127 - 0{,}8380}{1{,}1934 - 0{,}8380} = \frac{0{,}21330}{0{,}35539} = \mathbf{0{,}6002}, \qquad 1 - p = \mathbf{0{,}3998}$$

**Passo 2 — Evolução do Ativo Subjacente ($S$):**
- Em $t=0$: $S_0 = 100{,}00$.
- Em $t=0{,}5$: $S_u = 119{,}34$; $\quad S_d = 83{,}80$.
- Em $t=1{,}0$: $S_{uu} = 142{,}41$; $\quad S_{ud} = 100{,}00$; $\quad S_{dd} = 70{,}22$.

**Passo 3 — Indução Retroativa da Call Europeia e Portfólio Replicante ($\Delta, B$):**
- **Nós terminais ($t=1{,}0$):** $C_{uu} = \max(142{,}41 - 100,\; 0) = \mathbf{42{,}41}$; $\quad C_{ud} = \mathbf{0{,}00}$; $\quad C_{dd} = \mathbf{0{,}00}$.
- **Nós intermediários ($t=0{,}5$):**
  $$C_u = 0{,}95123 \times [0{,}6002(42{,}41) + 0{,}3998(0)] = \mathbf{\text{R\$ } 24{,}21}, \qquad \Delta_u = \frac{42{,}41 - 0}{142{,}41 - 100{,}00} = \mathbf{1{,}0000}$$
  $$C_d = 0{,}95123 \times [0{,}6002(0) + 0{,}3998(0)] = \mathbf{\text{R\$ } 0{,}00}, \qquad \Delta_d = \frac{0 - 0}{100{,}00 - 70{,}22} = \mathbf{0{,}0000}$$
- **Nó inicial ($t=0$):**
  $$C_0 = 0{,}95123 \times [0{,}6002(24{,}21) + 0{,}3998(0)] = \mathbf{\text{R\$ } 13{,}82}$$
  $$\Delta_0 = \frac{C_u - C_d}{S_u - S_d} = \frac{24{,}21 - 0{,}00}{119{,}34 - 83{,}80} = \mathbf{0{,}6813}, \qquad B_0 = C_0 - \Delta_0 S_0 = 13{,}82 - 68{,}13 = \mathbf{-\text{R\$ } 54{,}31}$$
  **Prova da Replicação Perfeita:** Comprar $0{,}6813$ ações por R\$ 68,13 tomando emprestado R\$ 54,31 à taxa $r=10\%$ (custo líquido inicial $= \text{R\$ } 13{,}82$) gera em $t=0{,}5$: no estado $u$, $0{,}6813(119{,}34) - 54{,}31 e^{0{,}05} = 81{,}31 - 57{,}10 = \mathbf{\text{R\$ } 24{,}21} = C_u$; no estado $d$, $0{,}6813(83{,}80) - 57{,}10 = 57{,}10 - 57{,}10 = \mathbf{\text{R\$ } 0{,}00} = C_d$! Qualquer preço de mercado diferente de R\$ 13,82 permite lucro infinito sem risco!

**Passo 4 — Indução Retroativa da Put Europeia e Checagem da Paridade Put–Call:**
- **Nós terminais ($t=1{,}0$):** $P_{uu} = 0{,}00$; $\quad P_{ud} = 0{,}00$; $\quad P_{dd} = \max(100 - 70{,}22,\; 0) = \mathbf{29{,}78}$.
- **Nós intermediários ($t=0{,}5$):** $P_u = 0{,}00$; $\quad P_d = 0{,}95123 \times [0{,}3998(29{,}78)] = \mathbf{\text{R\$ } 11{,}33}$.
- **Nó inicial ($t=0$):** $P_0 = 0{,}95123 \times [0{,}3998(11{,}33)] = \mathbf{\text{R\$ } 4{,}31}$.
- **Verificação da Paridade Put–Call:**
  $$C_0 - P_0 = 13{,}82 - 4{,}31 = \mathbf{9{,}516}, \qquad S_0 - K e^{-rT} = 100{,}00 - 100{,}00\,e^{-0{,}10} = 100{,}00 - 90{,}484 = \mathbf{9{,}516} \quad (\text{Erro} = 0{,}0000!)$$

#### Equação Diferencial Parcial e Fórmula Fechada de Black-Scholes-Merton (1973)

No limite contínuo ($\Delta t \to 0$), assumindo que o preço do ativo segue um **Movimento Browniano Geométrico (GBM)** sob a medida física $\mathbb{P}$:

$$dS_t = \mu S_t\,dt + \sigma S_t\,dW_t$$

aplicando o **Lema de Itô** ao valor do derivativo $V(S, t) \in C^{2,1}((0,\infty)\times[0,T))$ (com $S > 0$, $\sigma > 0$, $T > 0$) e formando o portfólio autofinanciado instantaneamente livre de risco $\Pi = V - \frac{\partial V}{\partial S}S$ (contabilizando o fluxo contínuo de dividendos $q S\,dt$ e eliminando o termo estocástico $dW_t$), chega-se à **Equação Diferencial Parcial (PDE) de Black-Scholes-Merton** (derivada passo a passo no Teorema 5.2):

$$\frac{\partial V}{\partial t} + (r - q)S\frac{\partial V}{\partial S} + \frac{1}{2}\sigma^2 S^2 \frac{\partial^2 V}{\partial S^2} - rV = 0$$

Observe que o *drift* $\mu$ (expectativa subjetiva de retorno da ação) novamente se cancela por completo! Resolvendo essa PDE (equivalente à equação do calor na física) com as condições de contorno de uma Call e de uma Put europeias no vencimento $T$, obtemos as célebres fórmulas fechadas:

$$C = S_0 e^{-qT}\Phi(d_1) - K e^{-rT}\Phi(d_2), \qquad P = K e^{-rT}\Phi(-d_2) - S_0 e^{-qT}\Phi(-d_1)$$

onde $\Phi(\cdot)$ é a função distribuição acumulada da Normal Padrão e:

$$d_1 = \frac{\ln(S_0/K) + (r - q + \frac{1}{2}\sigma^2)T}{\sigma\sqrt{T}}, \qquad d_2 = d_1 - \sigma\sqrt{T}$$

**Intuição probabilística:** Sob a medida neutra ao risco $\mathbb{Q}$, $\Phi(d_2)$ é exatamente a probabilidade de a Call terminar *in-the-money* ($S_T > K$); já $\Phi(d_1)$ (ajustado por $e^{-qT}$) é o **Delta** da opção — a fração exata do ativo subjacente necessária para replicar localmente a opção.

### 5.4.4 As Gregas, *Delta-Hedging* Dinâmico, Sorriso de Volatilidade e Modelo de Heston

Na mesa de tesouraria de um banco de investimentos, ninguém olha apenas para o preço $V$ de uma opção — gerencia-se continuamente um livro inteiro por meio de suas derivadas parciais, chamadas de **As Gregas**:

| Grega | Definição Matemática | Significado Econômico e Gestão na Mesa |
| :--- | :--- | :--- |
| **Delta ($\Delta$)** | $\frac{\partial V}{\partial S}$ | Sensibilidade direcional de 1ª ordem ao ativo subjacente ($\Delta_{\text{Call}} \in [0, 1]$, $\Delta_{\text{Put}} \in [-1, 0]$). Define a razão de *hedge* (*hedge ratio*). |
| **Gamma ($\Gamma$)** | $\frac{\partial^2 V}{\partial S^2}$ | Curvatura do preço (velocidade de variação do Delta). Máxima em opções ATM próximas do vencimento. É a "convexidade" das opções: comprador é *Long Gamma* ($\Gamma > 0$); vendedor é *Short Gamma* ($\Gamma < 0$). |
| **Vega ($\mathcal{V}$)** | $\frac{\partial V}{\partial \sigma}$ | Derivada em relação à volatilidade implícita $\sigma$ (por unidade $\Delta\sigma = 1$; na convenção de mesa por 1 ponto percentual, $\mathcal{V}_{1\%} = 0{,}01\,\frac{\partial V}{\partial \sigma}$). Sempre positiva para compradores de Call e Put europeias. |
| **Theta ($\Theta$)** | $\frac{\partial V}{\partial t}$ | Decaimento temporal (*time decay*). Geralmente negativo para compradores (o "aluguel diário" pago pela convexidade do Gamma) e positivo para vendedores. |
| **Rho ($\rho$)** | $\frac{\partial V}{\partial r}$ | Sensibilidade à taxa de juros livre de risco (positiva para Calls, negativa para Puts; muito relevante no Brasil devido aos juros altos). |

#### *Delta-Hedging* Dinâmico e o *Trade-off* Fundamental Gamma vs. Theta

Quando um *market maker* vende uma Call e compra $\Delta$ ações para neutralizar o risco direcional ($\Delta_{\text{carteira}} = 0$), ele permanece exposto à variação de 2ª ordem. Pela expansão de Itô-Taylor em um pequeno intervalo $\delta t$ para um portfólio delta-neutro (com $r = q = 0$):

$$\delta \Pi \approx \Theta\,\delta t + \frac{1}{2}\Gamma\,(\delta S)^2 = \frac{1}{2}\Gamma S^2 \left[\left(\frac{\delta S}{S}\right)^2 - \sigma_{\text{impl}}^2\,\delta t\right]$$

Essa identidade é uma das equações mais profundas de toda a engenharia financeira! Ela prova que o lucro ou prejuízo de uma posição *delta-hedged* depende diretamente da diferença entre a **variância realizada** $(\delta S/S)^2$ e a **variância implícita precificada na opção** $\sigma_{\text{impl}}^2\,\delta t$:
- Quem está **comprado em opção (*Long Gamma / Short Theta*)** paga um pequeno Theta todo dia, mas lucra toda vez que o mercado se move violentamente ($\sigma_{\text{realizada}} > \sigma_{\text{implícita}}$).
- Quem está **vendido em opção (*Short Gamma / Long Theta*)** coleta o "carrego" do Theta em dias calmos, mas sangra pesadamente se a volatilidade explodir ($\sigma_{\text{realizada}} > \sigma_{\text{implícita}}$) ou se houver *gaps* bruscos antes de conseguir rebalancear o Delta — exatamente o mecanismo que testaremos por simulação Monte Carlo no Módulo 3 do nosso código Python.

##### Exemplo Resolvido 5.4C — Cálculo Passo a Passo de Black–Scholes–Merton e Mesa Simulada de *Delta-Hedging* por 3 Dias (Gamma vs. Theta)

**Parte 1 — Precificação Fechada BSM e Todas as 5 Gregas:**
Precificamos uma **Call** e uma **Put** europeias ATM ($q = 0$) com $S_0 = \text{R\$ } 100{,}00$, $K = \text{R\$ } 100{,}00$, prazo de 3 meses úteis ($T = 63/252 = 0{,}25$ ano, $\sqrt{T} = 0{,}50$), taxa contínua $r = 10{,}0\%$ a.a. e volatilidade implícita $\sigma = 30{,}0\%$ a.a.

1. **Cálculo de $d_1$ e $d_2$:**
   $$\sigma\sqrt{T} = 0{,}30 \times 0{,}50 = 0{,}1500$$
   $$d_1 = \frac{\ln(100/100) + (0{,}10 + \frac{1}{2}(0{,}30)^2) \times 0{,}25}{0{,}1500} = \frac{0 + 0{,}145 \times 0{,}25}{0{,}1500} = \frac{0{,}03625}{0{,}1500} = \mathbf{0{,}2417}$$
   $$d_2 = d_1 - \sigma\sqrt{T} = 0{,}2417 - 0{,}1500 = \mathbf{0{,}0917}$$
2. **Probabilidades Normais e Densidade $\phi(d_1)$:**
   $$\Phi(d_1) = \Phi(0{,}2417) = \mathbf{0{,}5955}, \qquad \Phi(d_2) = \Phi(0{,}0917) = \mathbf{0{,}5365}, \qquad \phi(d_1) = \frac{e^{-0{,}2417^2/2}}{\sqrt{2\pi}} = \mathbf{0{,}3875}$$
3. **Prêmios da Call ($C_0$) e da Put ($P_0$) e Paridade:**
   $$K e^{-rT} = 100 \times e^{-0{,}025} = 97{,}5310$$
   $$C_0 = 100(0{,}5955) - 97{,}5310(0{,}5365) = 59{,}55 - 52{,}33 = \mathbf{\text{R\$ } 7{,}2209}$$
   $$P_0 = 97{,}5310(1 - 0{,}5365) - 100(1 - 0{,}5955) = 45{,}20 - 40{,}45 = \mathbf{\text{R\$ } 4{,}7519}$$
   *(Checagem de Paridade: $C_0 - P_0 = 7{,}2209 - 4{,}7519 = 2{,}4690 = 100 - 97{,}5310$, exato! Note por que a Call ATM vale R\$ 2,47 a mais que a Put ATM no Brasil: juros altos $r = 10\%$ barateiam o valor presente do strike $K e^{-rT}$!)*
4. **As 5 Gregas da Call em $t=0$:**
   - $\Delta = \Phi(d_1) = \mathbf{0{,}5955}$;
   - $\Gamma = \frac{\phi(d_1)}{S_0 \sigma \sqrt{T}} = \frac{0{,}3875}{100 \times 0{,}15} = \mathbf{0{,}02583}$;
   - $\mathcal{V}_{1\%} = 0{,}01 \cdot S_0 \phi(d_1)\sqrt{T} = 0{,}01(100)(0{,}3875)(0{,}50) = \mathbf{\text{R\$ } 0{,}1937}$ por $+1\text{ pp}$ de vol;
   - $\Theta_{\text{1 d.u.}} = \frac{1}{252}\left[-\frac{S_0 \phi(d_1)\sigma}{2\sqrt{T}} - r K e^{-rT}\Phi(d_2)\right] = \frac{-11{,}625 - 5{,}233}{252} = \mathbf{-\text{R\$ } 0{,}0669 / \text{dia útil}}$;
   - $\rho_{1\%} = 0{,}01 \cdot K T e^{-rT}\Phi(d_2) = \mathbf{+\text{R\$ } 0{,}1308}$ por $+1\text{ pp}$ de taxa $r$.

**Parte 2 — Mesa Simulada de *Delta-Hedging* por 3 Dias Úteis (Short Gamma vs. Long Theta):**
Suponha que um *market maker* **vende 10.000 Calls ATM** em $t=0$ (recebendo prêmio de **+R\$ 72.209,00**), ficando **Short Gamma / Long Theta**, e neutraliza imediatamente o Delta comprando $10.000 \times 0{,}5955 = \mathbf{5.955\text{ ações}}$ a R\$ 100,00 (financiando a diferença em caixa negativo de **-R\$ 523.271,93** à taxa $r = 10\%$ a.a.). Acompanhe o P&L diário da mesa ao rebalancear o Delta no fechamento de 3 dias consecutivos (mantendo $\sigma_{\text{imp}} = 30\%$ constante, equivalente a um movimento diário esperado de $30\%/\sqrt{252} = 1{,}89\%$/dia):

| Dia | Preço $S_t$ ($\Delta S$) | Prêmio $C_t$ | Novo $\Delta_t$ | Rebalanceamento (Ações) | **P&L Diário Real** | P&L Gamma ($-\frac{N}{2}\Gamma \Delta S^2$) | Carrego Líquido Theta+Juros | Aprox. $\Gamma + \Theta$ | **P&L Acumulado** |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **0** | R\$ 100,00 | R\$ 7,2209 | 0,5955 | Compra 5.955 | R\$ 0,00 | — | — | — | R\$ 0,00 |
| **1** | R\$ 100,40 ($+0{,}40$) | R\$ 7,3938 | 0,6051 | Compra +96 | **+R\$ 445,41** | -R\$ 20,66 | +R\$ 461,26 | +R\$ 440,60 | **+R\$ 445,41** |
| **2** | R\$ 96,90 ($-3{,}50$) | R\$ 5,3743 | 0,5098 | Vende -953 | **-R\$ 1.194,92** | -R\$ 1.578,47 | +R\$ 464,06 | -R\$ 1.114,41 | **-R\$ 749,50** |
| **3** | R\$ 99,60 ($+2{,}70$) | R\$ 6,7833 | 0,5826 | Compra +728 | **-R\$ 501,87** | -R\$ 1.016,41 | +R\$ 467,25 | -R\$ 549,15 | **-R\$ 1.251,37** |

**A Lição de Ouro da Mesa de Derivativos (Por que o *Short Gamma* Perdeu Dinheiro Mesmo com a Ação Voltando a Quase R\$ 100!):**
1. **Dia 1 (Mercado calmo, $+0{,}40\% < 1{,}89\%$):** A variância realizada foi minúscula; o custo de Gamma (-R\$ 20,66) foi irrelevante diante do carrego líquido de Theta (+R\$ 461,26), rendendo **+R\$ 445,41** limpos!
2. **Dia 2 (Choque brusco, $-3{,}49\% > 1{,}89\%$):** O salto quadrático $(\Delta S)^2 = 12{,}25$ fez a perda de Gamma explodir para **-R\$ 1.578,47**, esmagando o Theta e gerando prejuízo de **-R\$ 1.194,92**. Pior: para voltar a ficar delta-neutro, a mesa foi **forçada a vender 953 ações no fundo** a R\$ 96,90!
3. **Dia 3 (Repique forte, $+2{,}79\% > 1{,}89\%$):** A ação voltou quase ao preço inicial (R\$ 99,60), mas a mesa **perdeu mais -R\$ 501,87** porque teve de **recomprar 728 ações caras** a R\$ 99,60! Quem é *Short Gamma* faz *delta-hedging* **vendendo na baixa e comprando na alta**; quem é *Long Gamma* faz o oposto — **compra na baixa e vende na alta** (*Gamma Scalping*). Por isso, o P&L de uma posição *delta-hedged* não depende de *para onde* o ativo vai, mas de **quanto ele oscila** ($\sigma_{\text{realizada}}$ vs. $\sigma_{\text{implícita}}$)!

#### Volatilidade Implícita, *Volatility Smile/Skew* e Modelo de Heston

Na fórmula de Black-Scholes-Merton, todos os parâmetros $(S_0, K, T, r, q)$ são diretamente observáveis no mercado — exceto a volatilidade futura $\sigma$. Invertendo numericamente a equação de BSM a partir do preço de mercado observado $V_{\text{mkt}}$ (via algoritmo de Newton-Raphson usando a Vega analítica $\sigma_{n+1} = \sigma_n - \frac{V(\sigma_n) - V_{\text{mkt}}}{\mathcal{V}(\sigma_n)}$), obtemos a **Volatilidade Implícita ($\sigma_{\text{imp}}$)**.

Se as premissas ideais de BSM (volatilidade constante e retornos log-normais sem saltos) fossem verdadeiras, $\sigma_{\text{imp}}$ seria uma linha horizontal idêntica para todos os *strikes* $K$ e vencimentos $T$. Empiricamente — sobretudo após o *crash* de outubro de 1987 ("Segunda-Feira Negra", quando o S&P 500 caiu 20,5% em um único dia) — observa-se uma **superfície de volatilidade** fortemente estruturada:
- ***Volatility Skew* (Assimetria em Ações e Índices):** Puts *out-of-the-money* ($K < S_0$) negociam com volatilidade implícita muito mais alta do que Calls OTM ($K > S_0$). Duas razões econômicas explicam esse "sorriso torto": (i) **efeito alavancagem** (quando a ação cai, a alavancagem financeira da empresa sobe e sua volatilidade aumenta) e (ii) **aversão a choques extremos (*crashophobia*)** — gestores institucionais pagam prêmios elevados por Puts profundas como seguro contra crises de cauda esquerda.
- ***Volatility Smile* (Sorriso Simétrico em Moedas/FX):** Tanto Puts quanto Calls OTM apresentam volatilidade implícita maior que o ATM, refletindo saltos bilaterais e caudas pesadas (curtose elevada) em taxas de câmbio.

Para precificar consistentemente derivativos exóticos e capturar essa dinâmica sem depender de remendos estáticos, a fronteira quantitativa avançou para modelos de **Volatilidade Local (*Dupire, 1994*)**, **Salto-Difusão (*Merton, 1976*)**, **Volatilidade Estocástica** — cujo ícone canônico é o **Modelo de Heston (1993)** — e, mais recentemente, **Volatilidade Rugosa (*Rough Volatility*, Gatheral et al., 2018)**. No modelo de Heston sob a medida neutra ao risco $\mathbb{Q}$, a própria variância instantânea $v_t = \sigma_t^2$ segue um processo estocástico de reversão à média (CIR) correlacionado com o preço do ativo:

$$dS_t = (r - q)S_t\,dt + \sqrt{v_t}\,S_t\,dW_t^{(1)}$$
$$dv_t = \kappa(\theta - v_t)\,dt + \xi\sqrt{v_t}\,dW_t^{(2)}, \qquad \mathbb{E}[dW_t^{(1)} dW_t^{(2)}] = \rho\,dt$$

Aqui, $\theta > 0$ é a variância de longo prazo, $\kappa > 0$ a velocidade de reversão à média, $\xi > 0$ a "volatilidade da volatilidade" (*vol-of-vol*, que controla a curtose/sorriso) e $\rho \in [-1, 1]$ (tipicamente $\rho < 0$) a correlação negativa preço-volatilidade (que gera naturalmente o *skew* assimétrico observado nos mercados acionários). A **condição de Feller** $2\kappa\theta > \xi^2$ garante que o processo de variância permaneça estritamente positivo quase certamente ($v_t > 0$ q.c. para todo $t > 0$).

---

## 5.5 Gestão de Risco Quantitativa, Regulação Prudencial (Basileia III Finalizada 2025–2028) e Finanças Comportamentais

### 5.5.1 *Value at Risk* (VaR) e suas Falhas Estruturais

Popularizado pelo sistema *RiskMetrics* do J.P. Morgan em 1994, o ***Value at Risk* (VaR)** responde a uma pergunta intuitiva para conselhos de administração e reguladores: *"Qual é a perda máxima esperada de um portfólio ao longo de um horizonte $h$ (ex.: 1 dia ou 10 dias úteis), a um nível de confiança $\alpha$ (ex.: 95% ou 99%), sob condições normais de mercado?"*

Formalmente, definindo a perda aleatória do portfólio como $L = -\Delta V$, o VaR no nível $\alpha \in (0, 1)$ é simplesmente o **quantil $\alpha$ da distribuição de perdas**:

$$\text{VaR}_{\alpha}(L) = \inf \{ x \in \mathbb{R} : \mathbb{P}(L \le x) \ge \alpha \} = F_L^{-1}(\alpha)$$

Na indústria financeira, três metodologias principais estimam o VaR:
1. **VaR Paramétrico (Delta-Normal / Variância-Covariância):** Assume que os retornos dos fatores de risco seguem uma distribuição normal multivariada e que os ativos são lineares (ou aproximados por seus Deltas). Para média $\mu_p$ e volatilidade $\sigma_p$:
   $$\text{VaR}_{\alpha}^{\text{Normal}} = -\left(\mu_p - z_{\alpha}\sigma_p\right)$$
   (onde $z_\alpha = \Phi^{-1}(\alpha)$, com $z_{99\%} \approx 2{,}3263$ e $z_{95\%} \approx 1{,}6449$). É rapidíssimo computacionalmente, mas falha miseravelmente com opções (não linearidade de Gamma) e retornos com **caudas pesadas (*leptocurtose*)**. Uma correção semi-paramétrica amplamente usada é a **Expansão de Cornish-Fisher**: usando a assimetria empírica $S$ e o excesso de curtose $K$ dos **retornos** $R_p$, o quantil inferior ajustado dos retornos (com $z = \Phi^{-1}(1 - \alpha) = -z_\alpha < 0$) é $z_{\text{CF}} = z + \frac{1}{6}(z^2 - 1)S + \frac{1}{24}(z^3 - 3z)K - \frac{1}{36}(2z^3 - 5z)S^2$ (dando $\text{VaR}_\alpha^{\text{CF}} = -(\mu_p + z_{\text{CF}}\sigma_p)$); equivalentemente, em termos do quantil positivo $z_\alpha > 0$:
   $$z_{\text{CF}}^* = z_\alpha - \frac{1}{6}(z_\alpha^2 - 1)S + \frac{1}{24}(z_\alpha^3 - 3z_\alpha)K - \frac{1}{36}(2z_\alpha^3 - 5z_\alpha)S^2, \qquad \text{VaR}_{\alpha}^{\text{CF}} = -\mu_p + z_{\text{CF}}^*\,\sigma_p$$
   Note o sinal coerente de $-S$: assimetria negativa nos retornos ($S < 0$) e excesso de curtose ($K > 0$) **aumentam** o VaR (com a ressalva de que, para combinações extremas de $S$ e $K$, o polinômio de Cornish-Fisher pode perder monotonicidade).
2. **Simulação Histórica:** Aplica as variações diárias observadas nos últimos $T$ dias (ex.: 252 a 1.260 dias) à carteira atual, sem impor normalidade, e toma diretamente o percentil empírico. Captura caudas pesadas passadas e correlações não lineares, mas sofre do "efeito fantasma" (quando uma crise sai da janela rolante, o risco parece despencar artificialmente) e não prevê choques inéditos.
3. **Simulação de Monte Carlo:** Gera milhares ou milhões de trajetórias estocásticas correlacionadas (podendo usar cópulas *Student-t*, volatilidade estocástica GARCH/Heston e reprecificação completa — *full revaluation* — de derivativos não lineares). É o método mais poderoso, ao custo de risco de modelo (*model risk*) e carga computacional.

#### As Duas Falhas Mortais do VaR

Apesar de sua popularidade histórica, **Philippe Artzner, Freddy Delbaen, Jean-Marc Eber e David Heath (1999)** demonstraram que o VaR **não é uma medida coerente de risco** por falhar em dois pontos críticos:
1. **Cegueira de Cauda (*Tail Blindness*):** O VaR 99% informa o limiar do 1% pior cenário, mas nada diz sobre o **tamanho da catástrofe além desse limiar**. Um gestor inescrupuloso (ou mal incentivado por bônus assimétricos) pode vender opções profundamente *out-of-the-money* que rendem lucro constante em 99,2% dos dias e levam o banco à falência no 0,8% restante — registrando um VaR 99% artificialmente minúsculo ("pegando moedas na frente de um rolo compressor").
2. **Violação da Subaditividade:** Uma medida de risco coerente $\rho(\cdot)$ deve satisfazer quatro axiomas: monotonicidade, invariância por translação, homogeneidade positiva e **subaditividade** ($\rho(X + Y) \le \rho(X) + \rho(Y)$ — a diversificação não pode *aumentar* o risco medido). Em carteiras com títulos de crédito inadimplentes ou opções assimétricas, o VaR pode violar a subaditividade: combinar dois títulos arriscados pode produzir um VaR *maior* do que a soma dos VaRs individuais, incentivando perversamente a desagregação de mesas ou a concentração de risco.

### 5.5.2 *Expected Shortfall* (CVaR), Teoria dos Valores Extremos (EVT) e Testes de Estresse

A resposta rigorosa às falhas do VaR é o ***Expected Shortfall* (ES)** — também chamado de ***Conditional Value at Risk* (CVaR)** ou *Tail VaR* — que mede a **perda média condicional dado que a perda ultrapassou o limiar do VaR**:

$$\text{ES}_{\alpha}(L) = \frac{1}{1 - \alpha}\int_{\alpha}^{1} \text{VaR}_{u}(L)\,du \;\overset{\text{cont.}}{=}\; \mathbb{E}\left[\,L \;\middle|\; L \ge \text{VaR}_{\alpha}(L)\,\right]$$

(A forma integral acima é a definição geral coerente válida para qualquer perda integrável $L \in L^1(\Omega, \mathcal{F}, \mathbb{P})$, inclusive distribuições discretas com saltos; quando $F_L$ é contínua, ela coincide exatamente com a esperança condicional $\mathbb{E}[L \mid L \ge \text{VaR}_\alpha(L)]$. Veja a demonstração completa no Teorema 5.5.)

Para uma distribuição normal, o Expected Shortfall possui expressão fechada $\text{ES}_{\alpha}^{\text{Normal}} = -\mu_p + \sigma_p \frac{\phi(z_\alpha)}{1 - \alpha}$ (a 99%, $\text{ES}_{99\%}/\text{VaR}_{99\%} \approx 2{,}665 / 2{,}326 \approx 1{,}15\times$). Sob caudas pesadas reais, porém, essa razão salta facilmente para $1{,}35\times$ a $2{,}0\times$, expondo instantaneamente o risco de ruína. **O Expected Shortfall satisfaz integralmente os quatro axiomas de Artzner et al.** (é coerente e convexo, permitindo otimização direta de portfólios sob restrição de CVaR — *Rockafellar & Uryasev, 2000*).

#### Teoria dos Valores Extremos (EVT) e Testes de Estresse

Como observações na cauda extrema (eventos de 1 em 100 anos) são escassas em séries históricas curtas, a **Teoria dos Valores Extremos (*Extreme Value Theory* — EVT)** modela especificamente a cauda acima de um limiar alto $u$ (*Peaks Over Threshold* — POT). Pelo **Teorema de Pickands-Balkema-de Haan**, os excessos acima de um limiar suficientemente elevado convergem universalmente para a **Distribuição Generalizada de Pareto (GPD)**:

$$G_{\xi, \beta}(y) = \begin{cases} 1 - \left(1 + \xi \dfrac{y}{\beta}\right)^{-1/\xi}, & \text{se } \xi \neq 0 \\ 1 - e^{-y/\beta}, & \text{se } \xi = 0 \end{cases}$$

com parâmetro de escala $\beta > 0$ e suporte $y \ge 0$ quando $\xi \ge 0$, ou $0 \le y \le -\beta/\xi$ quando $\xi < 0$. Aqui, $\xi$ é o **índice de cauda (*tail index*)**: $\xi = 0$ corresponde a caudas exponenciais leves (como a Normal); **$\xi > 0$ caracteriza caudas pesadas de lei de potência (*Fréchet*)**, onipresentes em retornos financeiros, crédito e perdas operacionais. Quanto maior $\xi$, mais severos os "cisnes negros" (*Nassim Taleb*).

Por fim, modelos estatísticos sempre assumem certa estacionariedade passada. Por isso, instituições sólidas complementam VaR/ES/EVT com **Testes de Estresse (*Stress Testing*)** — históricos (ex.: reaplicar o choque de outubro de 2008, a greve dos caminhoneiros de 2018 ou o *lockdown* de março de 2020 à carteira atual), hipotéticos prospectivos (choque simultâneo de +400 bps na curva de juros, +35% no dólar e -40% na bolsa) e ***Reverse Stress Testing*** (partir da pergunta inversa: *"qual combinação plausível de choques quebraria o banco ou acionaria chamadas de margem impagáveis?"*).

##### Exemplo Resolvido 5.5A — VaR 99% Delta-Normal vs. Cornish–Fisher vs. VaR Histórico vs. *Expected Shortfall* (Carteira de R\$ 100 Milhões)

**Cenário:** Um *Chief Risk Officer* (CRO) avalia o risco diário (horizonte de 1 dia útil, confiança $\alpha = 99\%$, $z_{99\%} = 2{,}3263$) de uma carteira multimercado de **$W_0 = \text{R\$ } 100{,}00\text{ milhões}$** (ações, juros prefixados e crédito corporativo). Nos últimos **$T = 500$ pregões**, os retornos diários da carteira apresentaram:
- Média diária $\mu_d = +0{,}04\%$; volatilidade diária $\sigma_d = 1{,}40\%$;
- **Assimetria negativa** $S = -0{,}85$ (quedas são mais abruptas que altas) e **excesso de curtose** $K = +4{,}20$ (caudas pesadas típicas de mercados emergentes);
- **Os 6 piores retornos históricos observados nos 500 pregões:** $-7{,}80\%$, $-6{,}40\%$, $-5{,}50\%$, $-4{,}90\%$, **$-4{,}50\%$** (5º pior = exatamente o 1º percentil de 500 dias!) e $-4{,}15\%$.

**Passo 1 — VaR 99% Paramétrico (Delta-Normal):**
$$\text{VaR}_{99\%}^{\text{Normal}} = 100 \times \left[-0{,}0004 + 2{,}3263 \times 0{,}0140\right] = 100 \times 0{,}032168 = \mathbf{\text{R\$ } 3{,}22\text{ milhões}}$$

**Passo 2 — *Expected Shortfall* (CVaR) 99% sob Hipótese Normal:**
Com densidade normal padrão $\phi(2{,}3263) = 0{,}026652$:
$$\text{ES}_{99\%}^{\text{Normal}} = 100 \times \left[-0{,}0004 + 0{,}0140 \times \frac{0{,}026652}{0{,}01}\right] = 100 \times 0{,}036913 = \mathbf{\text{R\$ } 3{,}69\text{ milhões}}$$

**Passo 3 — VaR 99% Ajustado por Expansão de Cornish–Fisher (Incorporando $S = -0{,}85$ e $K = 4{,}20$):**
Calculando termo a termo o quantil modificado $z_{\text{CF}}^*$ (com $z = 2{,}3263$, $z^2 = 5{,}4119$, $z^3 = 12{,}5900$):
- Termo base (Normal): $+2{,}3263$
- Correção de assimetria $-\frac{1}{6}(z^2 - 1)S$: $-\frac{1}{6}(4{,}4119)(-0{,}85) = \mathbf{+0{,}6250}$
- Correção de curtose $+\frac{1}{24}(z^3 - 3z)K$: $+\frac{1}{24}(12{,}5900 - 6{,}9790)(4{,}20) = \mathbf{+0{,}9819}$
- Termo quadrático de assimetria $-\frac{1}{36}(2z^3 - 5z)S^2$: $-\frac{1}{36}(25{,}180 - 11{,}632)(0{,}7225) = \mathbf{-0{,}2719}$
- Soma: $z_{\text{CF}}^* = 2{,}3263 + 0{,}6250 + 0{,}9819 - 0{,}2719 = \mathbf{3{,}6614}$ (salto de $+57\%$ no fator de desvio-padrão!).

$$\text{VaR}_{99\%}^{\text{CF}} = 100 \times \left[-0{,}0004 + 3{,}6614 \times 0{,}0140\right] = 100 \times 0{,}05086 = \mathbf{\text{R\$ } 5{,}09\text{ milhões}}$$

**Passo 4 — VaR 99% Histórico e *Expected Shortfall* (CVaR) 99% Histórico:**
- **VaR 99% Histórico:** Como $1\% \times 500 = 5$, o limiar do 1% pior cenário é o 5º pior pregão ($-4{,}50\%$):
  $$\text{VaR}_{99\%}^{\text{Hist}} = 100 \times 4{,}50\% = \mathbf{\text{R\$ } 4{,}50\text{ milhões}}$$
- ***Expected Shortfall* 99% Histórico (média dos 5 piores pregões além/no limiar de 1%):**
  $$\text{ES}_{99\%}^{\text{Hist}} = 100 \times \frac{7{,}80\% + 6{,}40\% + 5{,}50\% + 4{,}90\% + 4{,}50\%}{5} = 100 \times 5{,}82\% = \mathbf{\text{R\$ } 5{,}82\text{ milhões}}$$

| Métrica de Risco (1 dia, 99%, Carteira R\$ 100 mi) | Perda em % | Perda em R\$ milhões | Razão vs. VaR Normal | Diagnóstico do CRO |
| :--- | :---: | :---: | :---: | :--- |
| **VaR 99% Delta-Normal** | $3{,}22\%$ | **R\$ 3,22 mi** | $1{,}00\times$ | **Perigosamente otimista** (ignora caudas) |
| **ES 99% Normal** | $3{,}69\%$ | **R\$ 3,69 mi** | $1{,}15\times$ | Ainda preso à hipótese gaussiana |
| **VaR 99% Histórico (500 d.u.)** | $4{,}50\%$ | **R\$ 4,50 mi** | $1{,}40\times$ | Captura limiar empírico, cego além de 1% |
| **VaR 99% Cornish–Fisher** | $5{,}09\%$ | **R\$ 5,09 mi** | $1{,}58\times$ | Penaliza assimetria negativa e curtose |
| **ES 99% Histórico (CVaR)** | **$5{,}82\%$** | **R\$ 5,82 mi** | **$1{,}81\times$** | **Padrão prudencial (expõe risco de ruína)** |

**Onde 90% dos Gestores de Risco Erram:** Dimensionar alavancagem e limites de *stop-loss* pelo **VaR Delta-Normal** (R\$ 3,22 mi) quando a perda média real em dias de cauda é **R\$ 5,82 mi ($+81\%$ maior!)** — e, em choques de correlação extrema onde a liquidez desaparece simultaneamente em todas as classes (como março de 2020), a regra da raiz quadrada do tempo ($\text{VaR}_{10d} = \text{VaR}_{1d}\sqrt{10}$) também falha porque retornos em crise exibem autocorrelação positiva e *volatility clustering*! Por isso, Basileia III Finalizada (FRTB) substituiu o VaR 99% pelo **Expected Shortfall** com horizontes de liquidez diferenciados.

### 5.5.3 Regulação Prudencial Global: Basileia III Finalizada ("Basileia IV" / *Endgame* 2025–2028)

A Crise Financeira Global de 2008 revelou que bancos sistêmicos operavam com capital de baixa qualidade, alavancagem superior a $30\times$, descasamento extremo de liquidez e modelos internos que subestimavam drasticamente os ativos ponderados pelo risco (*Risk-Weighted Assets* — RWA). A resposta do Comitê de Supervisão Bancária de Basileia (BCBS) foi o arcabouço de **Basileia III** e sua reforma conclusiva de dezembro de 2017 — conhecida na indústria como **Basileia III Finalizada**, **"Basileia IV"** ou **Basel III Endgame** — cuja implementação global entrou em sua fase decisiva no ciclo **2025–2028**.

#### 1. Pilares de Solvência (Capital) e Liquidez

O índice de solvência central (Índice de Basileia) exige que o capital regulatório exceda percentuais mínimos dos RWAs (soma dos ativos ponderados por risco de crédito, mercado e operacional):

$$\text{Índice de Capital Total} = \frac{\text{CET1} + \text{AT1} + \text{Tier 2}}{\text{RWA}_{\text{crédito}} + \text{RWA}_{\text{mercado}} + \text{RWA}_{\text{operacional}}} \ge 8{,}0\% + \text{Buffers}$$

- **CET1 (*Common Equity Tier 1* — Capital Principal):** Ações ordinárias e lucros retidos (o único capital que absorve perdas em regime de continuidade). Mínimo regulatório de **4,5%**, acrescido de *buffers* (Conservação de Capital de **2,5%**, Contracíclico de **0% a 2,5%** e Adicional de Importância Sistêmica **G-SIB/D-SIB** de **1% a 3,5%**), elevando o piso efetivo de CET1 dos grandes bancos para **10% a 13%+** (no Brasil, o Banco Central adota exigências conservadoras e os grandes bancos operam tipicamente com CET1 entre 11% e 14%).
- **Tier 1 (Nível I = CET1 + AT1):** Mínimo de **6,0%** (+ *buffers*), complementado pelo **Índice de Alavancagem (*Leverage Ratio*)** não ponderado pelo risco ($\text{Tier 1} / \text{Exposição Total} \ge 3{,}0\%$), impedindo manipulação de ponderações.
- **Índices de Liquidez Estruturais:**
  - **LCR (*Liquidity Coverage Ratio*):** Estoque de ativos líquidos de alta qualidade (HQLA) dividido pelas saídas líquidas de caixa estressadas em **30 dias** ($\text{LCR} \ge 100\%$). Garante sobrevivência a uma corrida bancária de curto prazo.
  - **NSFR (*Net Stable Funding Ratio*):** Financiamento estável disponível dividido pelo financiamento estável requerido no horizonte de **1 ano** ($\text{NSFR} \ge 100\%$). Evita financiar ativos ilíquidos de 10 anos com *overnight* volátil (a falha clássica de Northern Rock, Lehman Brothers e Silicon Valley Bank em 2023).

#### 2. As Três Grandes Reformas da Basileia III Finalizada (2025–2028)

1. **FRTB (*Fundamental Review of the Trading Book* — Risco de Mercado):**
   - **Migração oficial do VaR 99% para o *Expected Shortfall* a 97,5%** (que coincide em ordem de grandeza com o VaR 99% sob normalidade, mas captura integralmente a severidade da cauda sob não-normalidade).
   - **Horizontes de liquidez diferenciados** por fator de risco (10, 20, 40, 60 ou 120 dias úteis — acabando com a ficção de que derivativos de crédito ilíquidos podem ser zerados em 10 dias como câmbio EUR/USD).
   - Fronteira rígida entre *Trading Book* e *Banking Book* para impedir arbitragem regulatória e aprovação de modelos internos (IMA) em nível granular de mesa (*trading desk*), com testes rigorosos de atribuição de P&L (PLAT).
2. **SMA (*Standardized Measurement Approach* — Risco Operacional):**
   - Elimina todos os modelos internos avançados (AMA) de risco operacional — considerados opacos e incomparáveis entre bancos — substituindo-os por uma fórmula padronizada única baseada no **Indicador de Negócio (*Business Indicator Component* — BIC)** multiplicado por um **Multiplicador de Perdas Internas (*Internal Loss Multiplier* — ILM)** calibrado no histórico de perdas operacionais dos últimos 10 anos (fraudes, falhas de TI, litígios e conduta).
3. **O *Output Floor* de 72,5% e o Calendário Global Divergente (2025–2030):**
   - Para impedir que bancos reduzam excessivamente seus RWAs usando modelos internos otimistas (IRB/IMA), Basileia III Finalizada impõe um piso agregado: o RWA total calculado por modelos internos **não pode ser inferior a 72,5% do RWA calculado pelas abordagens padronizadas**.
   - A cronologia de transição tornou-se um tema estratégico crucial de competitividade bancária global:
     - **União Europeia (CRR3):** Entrou em vigor em **1º de janeiro de 2025**, com escalonamento gradual do *Output Floor* de 50% (2025) até **72,5% em janeiro de 2030** (com adiamento da aplicação vinculante do FRTB para 2026/2027 a fim de manter simetria competitiva).
     - **Reino Unido (PRA):** Adiamento estratégico da implementação central da Basileia 3.1 para **1º de janeiro de 2027**, com transição até 2030.
     - **Estados Unidos (Fed / FDIC / OCC — *Basel III Endgame*):** Após intensa contestação da proposta original de 2023 e re-proposta revisada, a vigência plena dos novos padrões de capital e *Output Floor* projeta-se para o ciclo **2027–2028**, com transição plurianual.
     - **Brasil (BCB):** O Banco Central do Brasil já incorporou grande parte do arcabouço (Resoluções CMN/BCB para Risco Operacional sob abordagem padronizada BCB 356/2023 com transição 2025–2028, revisão de crédito e convergência progressiva ao FRTB).

##### Exemplo Resolvido 5.5B — Cálculo Completo do Índice de Basileia III Finalizada (CET1, RWA e Impacto do *Output Floor* de 72,5%)

**Cenário:** O **Banco Atlântico S.A.** (banco sistêmico doméstico — D-SIB — sujeito a piso regulatório de CET1 de $8{,}0\%$ [$4{,}5\%$ mínimo + $2{,}5\%$ conservação + $1{,}0\%$ D-SIB] e meta interna de gestão do Conselho de **$13{,}00\%$ de CET1**) apresenta a seguinte estrutura patrimonial e de risco (em **R\$ bilhões**):
- **Capital Regulatório:**
  - Capital Principal (**CET1**): **R\$ 32,0 bi**;
  - Capital Complementar (**AT1**, dívida perpétua conversível *CoCo*): **R\$ 4,0 bi** $\implies$ **Tier 1 = R\$ 36,0 bi**;
  - Capital Nível II (**Tier 2**, dívida subordinada elegível): **R\$ 6,0 bi** $\implies$ **Patrimônio de Referência (Capital Total) = R\$ 42,0 bi**.
- **Ativos Ponderados pelo Risco (RWA) antes do *Output Floor* (Modelos Internos IRB/IMA):**
  - $\text{RWA}_{\text{crédito}}^{\text{IRB}} = \text{R\$ } 175{,}0\text{ bi}$; $\quad \text{RWA}_{\text{mercado}}^{\text{IMA}} = \text{R\$ } 25{,}0\text{ bi}$; $\quad \text{RWA}_{\text{operacional}}^{\text{SMA}} = \text{R\$ } 30{,}0\text{ bi}$.
  - **Total $\text{RWA}_{\text{interno}}$:** $175 + 25 + 30 = \mathbf{\text{R\$ } 230{,}0\text{ bi}}$.
- **RWA Calculado pelas Abordagens Padronizadas (SA):**
  - $\text{RWA}_{\text{crédito}}^{\text{SA}} = \text{R\$ } 290{,}0\text{ bi}$; $\quad \text{RWA}_{\text{mercado}}^{\text{SA}} = \text{R\$ } 40{,}0\text{ bi}$; $\quad \text{RWA}_{\text{operacional}}^{\text{SMA}} = \text{R\$ } 30{,}0\text{ bi}$.
  - **Total $\text{RWA}_{\text{padronizado}}$:** $290 + 40 + 30 = \mathbf{\text{R\$ } 360{,}0\text{ bi}}$.

**Passo 1 — Índices de Basileia ANTES do *Output Floor* (Regime Antigo de Modelos Internos):**
$$\text{CET1}_{\text{pré}} = \frac{32{,}0}{230{,}0} = \mathbf{13{,}91\%}, \qquad \text{Tier 1}_{\text{pré}} = \frac{36{,}0}{230{,}0} = \mathbf{15{,}65\%}, \qquad \text{Basileia Total}_{\text{pré}} = \frac{42{,}0}{230{,}0} = \mathbf{18{,}26\%}$$
À primeira vista, o banco parece nadar em excesso de capital ($13{,}91\% > 13{,}00\%$ de meta), levando o CFO a planejar um programa agressivo de dividendos extraordinários!

**Passo 2 — Aplicação do *Output Floor* de 72,5% (Basileia III Finalizada):**
O piso regulatório exige que o RWA efetivo não seja inferior a $72{,}5\%$ do RWA padronizado:
$$\text{RWA}_{\text{piso}} = 72{,}5\% \times 360{,}0 = \mathbf{\text{R\$ } 261{,}0\text{ bi}}$$
$$\text{RWA}_{\text{efetivo}} = \max(\text{RWA}_{\text{interno}},\; \text{RWA}_{\text{piso}}) = \max(230{,}0,\; 261{,}0) = \mathbf{\text{R\$ } 261{,}0\text{ bi}}$$

O *Output Floor* é **vinculante**, criando um acréscimo compulsório de **+R\$ 31,0 bilhões em RWA** ($+13{,}5\%$) sem que o banco tenha concedido um único empréstimo novo!

**Passo 3 — Índices de Basileia APÓS o *Output Floor* e Ação Estratégica do CFO:**
$$\text{CET1}_{\text{pós}} = \frac{32{,}0}{261{,}0} = \mathbf{12{,}26\%} \; (-165\text{ bps!}), \qquad \text{Tier 1}_{\text{pós}} = \frac{36{,}0}{261{,}0} = \mathbf{13{,}79\%}, \qquad \text{Basileia Total}_{\text{pós}} = \frac{42{,}0}{261{,}0} = \mathbf{16{,}09\%}$$

Embora ainda acima do mínimo regulatório ($8{,}0\%$), o CET1 caiu abaixo da meta interna de $13{,}00\%$! Para recompor a meta de $13{,}00\%$ sobre o novo $\text{RWA}_{\text{efetivo}} = \text{R\$ } 261{,}0\text{ bi}$, o banco precisa de:
$$\text{CET1}_{\text{necessário}} = 13{,}00\% \times 261{,}0 = \text{R\$ } 33{,}93\text{ bi} \implies \Delta\text{CET1} = 33{,}93 - 32{,}00 = \mathbf{+\text{R\$ } 1{,}93\text{ bilhão}}$$

**Impacto Real nos Mercados Globais:** Em vez de distribuir dividendos extras, o Banco Atlântico precisará reter R\$ 1,93 bi de lucros **ou** reduzir seu RWA padronizado em $\approx \text{R\$ } 20{,}5\text{ bi}$ por meio de **Transferências Sintéticas de Risco (SRT / *Significant Risk Transfer*)** e securitização de carteiras corporativas de baixo *spread* (empresas *investment grade* sem *rating* externo, que sofrem ponderação de 100% na abordagem padronizada contra apenas 25%–40% no IRB!). Isso explica por que o mercado global de SRTs e crédito privado (*private credit*) explodiu de forma estrutural com a chegada da Basileia III Finalizada.

### 5.5.4 Finanças Comportamentais (Kahneman, Tversky & Thaler) e Limites à Arbitragem

Os modelos clássicos de Markowitz, CAPM e Black-Scholes assumem o *Homo Economicus*: maximizador bayesiano de utilidade esperada sem vieses emocionais. As **Finanças Comportamentais** — consagradas pelos Prêmios Nobel de **Daniel Kahneman (2002)** (em parceria histórica com **Amos Tversky**) e **Richard Thaler (2017)** — demonstraram que os desvios humanos em relação à racionalidade não são ruído aleatório que se cancela na média; são **vieses sistemáticos, previsíveis e exploráveis**.

#### Teoria da Perspectiva (*Prospect Theory*, Kahneman & Tversky, 1979)

Em vez de avaliar riqueza final absoluta, humanos avaliam **ganhos e perdas relativos a um ponto de referência** (como o preço de compra de uma ação) por meio de uma função de valor em formato de "S" assimétrico:

$$v(x) = \begin{cases} x^{\alpha}, & \text{se } x \ge 0 \\ -\lambda (-x)^{\beta}, & \text{se } x < 0 \end{cases}$$

Calibrações experimentais clássicas (*Tversky & Kahneman, 1992*) encontram $\alpha \approx \beta \approx 0{,}88$ e coeficiente de **aversão à perda $\lambda \approx 2{,}25$**. Isso gera três consequências financeiras dramáticas:
1. **A dor de perder R\$ 1.000 é aproximadamente $2{,}25\times$ mais intensa do que o prazer de ganhar R\$ 1.000.** (Explica, junto com a avaliação frequente de carteiras — *myopic loss aversion* de Benartzi & Thaler —, grande parte do *Equity Premium Puzzle*.)
2. **Aversão ao risco no domínio dos ganhos, mas propensão ao risco (*risk-seeking*) no domínio das perdas:** A função é côncava para ganhos e **convexa para perdas**.
3. **Ponderamento não linear de probabilidades:** Humanos superestimam probabilidades minúsculas (compram bilhetes de loteria e opções OTM caríssimas de "virada milionária") e subestimam probabilidades moderadas a altas.

##### Exemplo Resolvido 5.5C — Dissecação Matemática da Função Valor da Teoria da Perspectiva ($\lambda = 2{,}25$) e a Prova do Efeito Disposição

**Cenário:** Um investidor comprou duas ações (Ação Vencedora e Ação Perdedora) por **R\$ 20.000** cada (esse preço de compra torna-se seu **ponto de referência psicológico**, $x = 0$). Usando a função de valor calibrada por Tversky & Kahneman ($\alpha = \beta = 0{,}88$, $\lambda = 2{,}25$):
$$v(x) = \begin{cases} x^{0{,}88}, & x \ge 0 \\ -2{,}25\,(-x)^{0{,}88}, & x < 0 \end{cases}$$

**Situação 1 — Domínio dos Ganhos (Por que o Investidor Vende a Vencedora Cedo Demais):**
A Ação Vencedora subiu para R\$ 25.000 (lucro não realizado de **+R\$ 5.000**). O investidor tem duas opções com **exatamente o mesmo valor esperado financeiro (+R\$ 5.000)**:
- **Opção A (Vender hoje — ganho certo):** receber $+5.000$ com $100\%$ de probabilidade.
  $$v(+5.000) = (5.000)^{0{,}88} = \mathbf{+1.799{,}26}$$
- **Opção B (Segurar a posição — loteria justa 50/50):** $50\%$ de chance de subir para $+10.000$ e $50\%$ de devolver tudo e voltar a $0$.
  $$\mathbb{E}[v(B)] = 0{,}5 \times (10.000)^{0{,}88} + 0{,}5 \times 0 = 0{,}5 \times 3.311{,}31 = \mathbf{+1.655{,}66}$$

Como **$1.799{,}26 > 1.655{,}66$**, a **concavidade** da função valor no domínio dos ganhos ($\alpha = 0{,}88 < 1$) faz o investidor ser **avesso ao risco**: ele prefere liquidar a ação vencedora imediatamente para garantir o prazer de R\$ 5.000 — mesmo que ela continue em tendência de alta (*Momentum*) ou com fundamentos excepcionais!

**Situação 2 — Domínio das Perdas (Por que o Investidor Segura a Perdedora e Dobra a Aposta):**
A Ação Perdedora caiu para R\$ 15.000 (prejuízo não realizado de **-R\$ 5.000**). Novamente há duas opções com **exatamente o mesmo valor esperado (-R\$ 5.000)**:
- **Opção C (Realizar o *stop-loss* — perda certa):** assumir $-5.000$ com $100\%$ de probabilidade.
  $$v(-5.000) = -2{,}25 \times (5.000)^{0{,}88} = \mathbf{-4.048{,}33}$$
- **Opção D (Segurar na esperança do "zero a zero" — loteria justa 50/50):** $50\%$ de chance de cair mais para $-10.000$ e $50\%$ de recuperar e empatar em $0$.
  $$\mathbb{E}[v(D)] = 0{,}5 \times \left[-2{,}25 \times (10.000)^{0{,}88}\right] + 0{,}5 \times 0 = 0{,}5 \times (-7.450{,}45) = \mathbf{-3.725{,}23}$$

Como **$-3.725{,}23 > -4.048{,}33$** (menos dor psicológica!), a **convexidade** da função valor no domínio das perdas torna o mesmo investidor **propenso ao risco (*risk-seeking*)**! Ele recusa-se a acionar o *stop-loss*, aceita risco de ruína dobrado apenas para manter viva a esperança de voltar ao preço médio de compra — explicando por que carteiras de pessoas físicas (e de *traders* indisciplinados como Nick Leeson no Barings Bank) acumulam empresas em deterioração estrutural enquanto cortam cedo suas maiores vencedoras.

**Passo 3 — O Limiar Mínimo para uma Aposta Justa 50/50 (Assimetria da Aversão à Perda):**
Qual é o ganho mínimo $G$ que um investidor regido por $\lambda = 2{,}25$ e $\alpha = \beta = 0{,}88$ exige para aceitar uma aposta de moeda honesta ($50\%$ ganha $G$, $50\%$ perde $L = \text{R\$ } 1.000$)?
$$0{,}5\,G^{0{,}88} - 0{,}5 \times 2{,}25\,(1.000)^{0{,}88} = 0 \implies \frac{G}{1.000} = (2{,}25)^{1/0{,}88} = \mathbf{2{,}51\times} \implies G \ge \mathbf{\text{R\$ } 2.514}$$
Ou seja, mesmo diante de uma aposta com **valor esperado altamente positivo** (ganhar R\$ 2.000 vs. perder R\$ 1.000, $VPL = +\text{R\$ } 500$), o investidor humano rejeita a oportunidade! É essa recusa sistemática que explica por que investidores que olham o extrato da corretora todos os dias exigem prêmios gigantescos para carregar ações (*Myopic Loss Aversion*) — e por que **regras pré-comprometidas de rebalanceamento sistemático, *stop-loss* algorítmico e horizonte de avaliação anual** são antídotos institucionais indispensáveis contra a psicologia humana.

#### Os Principais Vieses e os Limites à Arbitragem

- **Efeito Disposição (*Shefrin & Statman, 1985*; *Odean, 1998*):** Derivado direto da Teoria da Perspectiva — investidores **vendem rápido demais ações vencedoras** (para travar a alegria do ganho) e **seguram tempo demais ações perdedoras** (para evitar "realizar a dor" da perda, aceitando risco extra na esperança de voltar ao preço de compra).
- **Excesso de Confiança (*Overconfidence*):** Investidores superestimam a precisão de suas previsões, giram a carteira em excesso (*Barber & Odean, 2000*: *"Trading is Hazardous to Your Wealth"*) e subestimam a largura dos intervalos de confiança.
- **Ancoragem (*Anchoring*):** Fixação irracional em números irrelevantes (como a máxima histórica de 52 semanas de uma ação ou o preço pago originalmente), distorcendo a revisão bayesiana de novas informações.
- **Contabilidade Mental (*Mental Accounting*, Thaler):** Compartimentalização arbitrária do dinheiro ("dinheiro de dividendos pode gastar, principal não se toca"; "dinheiro ganho no mercado é *house money* e pode ser apostado em alto risco"), violando a fungibilidade básica da moeda.
- **Limites à Arbitragem (*Shleifer & Vishny, 1997*):** Por que arbitradores racionais não corrigem instantaneamente as distorções criadas por investidores comportamentais (*noise traders*)? Porque a arbitragem real **não é sem risco nem tem horizonte infinito**: (i) **risco fundamental** (falta de substitutos perfeitos), (ii) **risco de *noise traders*** (a distorção pode ficar *ainda maior* no curto prazo), (iii) **custos e restrições de venda a descoberto** (aluguel caro ou *recall* de ações) e (iv) **risco de agência/resgate** (justamente quando o desvio de preço fica mais atraente, os cotistas do fundo arbitrador entram em pânico e sacam recursos, forçando o gestor a liquidar no pior momento possível).

---

## 5.6 Infraestrutura de Bolsas, Câmaras de Compensação (CCP / B3 CORE), Liquidação T+1, Opções 0DTE, XVA e Tokenização (RWA)

Os livros-texto tradicionais tratam bolsas de valores e câmaras de compensação como "encanamento invisível" que nunca entope. Quem opera a infraestrutura de mercados por dentro — da mesa de risco de uma **Contraparte Central (CCP)** ao motor de casamento de ordens de bolsas como B3, CME ou NYSE — sabe que **a arquitetura de negociação, margem e liquidação é o verdadeiro sistema imunológico do capitalismo financeiro**. Em dias calmos, ela comprime custos em centésimos de ponto-base; em dias de pânico sistêmico, ela separa um reajuste ordenado de preços de um colapso em cadeia.

### 5.6.1 Anatomia Interna de uma Bolsa e Câmara de Compensação (CCP)

Uma infraestrutura integrada de mercado financeiro moderno (modelo verticalizado como a **B3** e a **CME Group**, ou desacoplado como **NYSE/Nasdaq + DTCC/OCC** nos EUA) articula quatro engrenagens críticas em sequência:

1. **Negociação Contínua, Leilão de Fechamento e *Circuit Breakers*:**
   - Durante o pregão contínuo, o motor de casamento (*matching engine*, como o PUMA na B3) executa ordens no **CLOB** segundo prioridade estrita de preço e tempo, protegido por filtros pré-negociação (*pre-trade risk controls*, como o sistema **LiNe** na B3, que bloqueia instantaneamente ordens errôneas ou que excedam limites de exposição por conta/corretora antes mesmo de atingirem o livro).
   - **Leilão de Fechamento (*Closing Call Auction*):** Concentra entre 15% e 35% de todo o volume diário de ações em uma janela de chamada única (ex.: últimos 5 minutos do pregão na B3, com prorrogação automática diante de desequilíbrio extremo). Ao agregar ordens de fundos passivos (ETFs/índices) e institucionais em um único preço de equilíbrio que maximiza o volume negociado, o leilão de fechamento minimiza a manipulabilidade do preço de referência usado na marcação a mercado de trilhões em fundos e na liquidação de derivativos.
   - ***Circuit Breakers* e Túneis de Negociação:** Em oscilações atípicas de um ativo isolado, **túneis de leilão** (rejeição, leilão estático e leilão dinâmico) suspendem a negociação contínua por minutos para absorver choques de liquidez ou erros operacionais (*fat finger*). Em quedas sistêmicas do índice de referência, entra em ação o ***Circuit Breaker*** de mercado: na **B3**, a queda de **-10%** no Ibovespa interrompe o pregão por **30 minutos** (Nível 1); **-15%** interrompe por **1 hora** (Nível 2); e **-20%** suspende os negócios por prazo definido pela própria Bolsa (Nível 3). Nos EUA (NYSE/Nasdaq), os gatilhos análogos sobre o S&P 500 são **-7% (15 min)**, **-13% (15 min)** e **-20% (encerramento do dia)**. O *circuit breaker* não impede que preços ajustem a novos fundamentos — ele **compra tempo cognitivo e operacional** para que comitês de risco reavaliem garantias e liquidez contrária retorne ao livro.
   - **Formadores de Mercado (*Market Makers*):** Participantes credenciados que assumem obrigação contratual de manter ofertas firmes simultâneas de compra e venda (*bid/ask*) dentro de *spreads* máximos e lotes mínimos por uma fração elevada do pregão (ex.: $\ge 85\%$ do tempo), recebendo em troca isenção/desconto de emolumentos (*maker-taker* ou *rebates*). Sem *market makers* incentivados e capitalizados, ativos *mid-caps*, ETFs e séries de opções perdem continuidade de preço.

2. **Novação e a Cascata de Salvaguardas (*Default Waterfall*) da CCP:**
   - Milissegundos após o fechamento do negócio no livro, ocorre a **novação jurídica**: a **Câmara de Compensação (CCP)** extingue a relação bilateral entre comprador e vendedor e interpõe-se como **compradora para todo vendedor e vendedora para todo comprador**.
   - Além de eliminar o risco de crédito bilateral, a CCP realiza ***Multilateral Netting*** (compensação multilateral): se um banco compra R\$ 10 bilhões e vende R\$ 9,6 bilhões em ações ao longo do dia frente a 40 contrapartes diferentes, sua obrigação líquida de liquidação financeira junto à CCP cai para apenas **R\$ 400 milhões** — uma compressão de **85% a 95%** na necessidade bruta de caixa e títulos do sistema.
   - Para garantir a liquidação mesmo diante da falência simultânea dos **dois maiores membros de compensação sob condições extremas mas plausíveis** (padrão internacional **Cover-2** dos *Princípios para Infraestruturas do Mercado Financeiro — PFMI / CPMI-IOSCO*), a CCP estrutura a **Cascata de Salvaguardas (*Default Waterfall*)**:

```mermaid
flowchart TD
    A["Evento de Inadimplencia de Participante / Membro de Compensacao"] --> B["1. Margem Inicial + Margem de Variacao do Inadimplente (Defaulter Pays)"]
    B --> C{"Perda de Close-Out excede a Margem?"}
    C -- "Nao" --> Z["Encerramento Concluido sem Contagio ao Mercado"]
    C -- "Sim" --> D["2. Contribuicao do Inadimplente ao Fundo de Liquidacao"]
    D --> E{"Ainda ha Deficit Residual?"}
    E -- "Nao" --> Z
    E -- "Sim" --> F["3. Skin-in-the-Game (Capital Proprio Dedicado da CCP)"]
    F --> G{"Ainda ha Deficit?"}
    G -- "Nao" --> Z
    G -- "Sim" --> H["4. Mutualizacao do Fundo de Liquidacao dos Membros Sobreviventes (Padrao Cover-2)"]
    H --> I{"Evento Catastrofico alem do Cover-2?"}
    I -- "Nao" --> Z
    I -- "Sim" --> J["5. Chamadas Adicionais (Assessments), VMGH e Plano de Recuperacao / Resolucao da CCP"]
```

   - **Por que o *Skin-in-the-Game* (camada 3) é vital na governança?** Porque posiciona o capital dos próprios acionistas da Bolsa/CCP **antes** do fundo mutualizado dos demais bancos adimplentes (camada 4). Se a CCP relaxar sua exigência de margem para atrair mais volume de negociação, seu próprio patrimônio absorve a primeira perda após os recursos do inadimplente — alinhando rigorosamente o incentivo comercial ao rigor prudencial.

---

### 5.6.2 Gestão de Margem em CCP: B3 CORE (*Close-Out Risk Evaluation*) vs. SPAN/VaR, *Haircuts* e *Wrong-Way Risk*

O coração matemático de qualquer CCP é o **motor de cálculo de margem inicial**. Historicamente, a maioria das bolsas globais de derivativos utilizou o algoritmo **SPAN (*Standard Portfolio Analysis of Risk*, CME 1988)** ou modelos paramétricos de **VaR/ES**. Embora eficaz para mercados líquidos homogêneos, o SPAN clássico baseia-se em uma grade estática de 16 cenários de preço/volatilidade com compensações interprodutos pré-parametrizadas, apresentando três limitações severas em crises modernas: (i) trata a liquidação da carteira inadimplente como instantânea ou em horizonte fixo, ignorando a **iliquidez de posições concentradas**; (ii) separa artificialmente o risco de caixa do risco de mercado; e (iii) pode cobrar margens excessivamente baixas para opções *deep out-of-the-money* vendidas em regimes de baixa volatilidade.

Para superar essas fragilidades, a **Câmara B3** desenvolveu e opera internacionalmente como referência a metodologia **CORE (*Close-Out Risk Evaluation*)** — uma das arquiteturas de risco de *clearing* mais avançadas do mundo. Em vez de perguntar *"qual a perda em 1 dia?"*, o modelo **CORE** simula diretamente o **processo real de encerramento da carteira do participante inadimplente** (*close-out*) integrando simultaneamente três dimensões de risco:

$$\text{Margem}_{\text{CORE}} = \max_{s \in \mathcal{S}} \left[ \underbrace{\text{Perda de Mercado}(s; H_i)}_{\text{Risco de Mercado + Full Reval.}} + \underbrace{\text{Custo de Liquidez}(Q_i, \text{ADV}_i, H_i)}_{\text{Impacto no Livro + Spread Estressado}} + \underbrace{\text{Risco de Fluxo de Caixa}(s; \Delta t)}_{\text{Descasamento na Janela de Liquidacao}} \right] + \text{Add-ons}$$

1. **Risco de Mercado com Estratégia Otimizada de Encerramento (*Close-Out Strategy*):** O motor gera um vasto conjunto de cenários estressados conjuntos de fatores de risco (ações, curvas de juros DI1/NTN-B, câmbio, *commodities* e superfícies de volatilidade) e calcula a **estratégia ótima de encerramento** (quais posições desmontar primeiro, quais *hedges* manter acoplados até o fim) para minimizar a perda máxima na cauda, com reprecificação completa (*full revaluation*) de derivativos não lineares.
2. **Risco de Liquidez Integrado ao Horizonte de Encerramento ($H_i$):** Se um participante detém uma posição que representa 60% do volume médio diário (ADV) de uma ação *mid-cap*, a CCP sabe que não conseguirá liquidá-la em 2 dias sem demolir o livro. O CORE estende automaticamente o horizonte de encerramento ($H_i \ge 2$ dias úteis) segundo a liquidez do ativo e adiciona o **custo explícito de impacto de mercado** (Lei da Raiz Quadrada + *bid-ask spread* em estresse).
3. **Risco de Fluxo de Caixa e Pisos Mínimos Reforçados para Opções (Manual Câmara B3, Cap. 7):** O modelo captura descasamentos de fluxo de caixa financeiro na janela de liquidação e aplica **pisos mínimos reforçados de margem para posições vendidas em opções** (*short options minimum charge*, detalhado no **Capítulo 7 do Manual de Administração de Risco da Câmara B3**), impedindo que vendedores de opções *deep-OTM* acumulem risco catastrófico de cauda pagando margem irrisória em tempos calmos — exatamente como demonstraremos numericamente no Módulo 5 do script Python.

| Dimensão Comparativa | VaR Delta-Normal | SPAN Clássico (CME 1988) | B3 CORE (*Close-Out Risk Evaluation*) |
| :--- | :--- | :--- | :--- |
| **Não linearidade de Opções ($\Gamma, \mathcal{V}$)** | Fraca (linear / cego a caudas) | Moderada (grade de 16 cenários) | **Alta (*Full Revaluation* em múltiplos cenários + Piso Cap. 7)** |
| **Risco de Liquidez e Concentração (ADV)** | Ausente | *Add-on* externo ad hoc | **Endógeno (horizonte $H_i$ dinâmico + custo de encerramento)** |
| **Risco de Fluxo de Caixa / Liquidação** | Ausente | Separado do motor | **Integrado simultaneamente na janela de *close-out*** |
| **Integração Multiativo (Ações + Futuros + RF + OTC)** | Limitada | Focado em derivativos listados | **Nativa em câmara única integrada (cross-margining real)** |

#### Gestão de Colateral, *Haircuts* e *Wrong-Way Risk* (WWR)

De nada adianta calcular a margem com perfeição se a garantia depositada pelo participante desvalorizar justamente no dia em que ele quebrar. Por isso, toda CCP aplica **deságios prudenciais (*haircuts*)** sobre o valor de mercado do colateral:
- **Caixa e Títulos Soberanos Pós-Fixados (LFT / *T-Bills*):** *Haircut* mínimo (tipicamente **1% a 2%**), pois preservam liquidez imediata e têm *duration* próxima de zero.
- **Títulos Públicos Prefixados / IPCA+ Longos (NTN-F / NTN-B):** *Haircut* moderado (**5% a 12%**), refletindo o risco de marcação a mercado sob abertura violenta de juros em crise.
- **Ações *Blue-Chip* e CDBs Elegíveis:** *Haircut* elevado (**20% a 35%+**), com limites estritos de concentração por emissor.
- **Controle de *Wrong-Way Risk* (WWR — Risco de Correlação Adversa):** Ocorre quando o valor da garantia cai **exatamente** no estado do mundo em que o participante entra em *default* (ou sua posição perde valor). O **WWR Específico** (ex.: um banco entregar ações de sua própria instituição ou de empresas do mesmo grupo econômico como margem) é estritamente proibido por CCPs; já o **WWR Geral** (ex.: entregar ações de bancos ou petroleiras como margem para cobrir uma carteira comprada em Ibovespa ou vendida em Puts de índice) sofre penalidade adicional de *haircut* ou limitação de aceitação.

---

### 5.6.3 A Migração Global para Liquidação T+1 (EUA 2024 $\to$ UE/UK Outubro de 2027) e Desafios de Tesouraria/FX

O intervalo $\Delta t$ entre a data da negociação ($T$) e a liquidação definitiva de dinheiro contra títulos (*Delivery versus Payment* — DvP) define o horizonte de exposição de reposição que a CCP precisa colateralizar. Como demonstrado pela difusão estocástica de preços, o risco de mercado pendente na câmara escala com $\sigma \sqrt{\Delta t}$ e o volume bruto acumulado de operações pendentes escala linearmente com $\Delta t$.

A redução do ciclo padrão de **T+2 para T+1** tornou-se a maior reforma estrutural de pós-negociação da década:
- **América do Norte (Maio de 2024):** **Estados Unidos, Canadá e México** migraram simultaneamente para **T+1 em 27–28 de maio de 2024** (impulsionados diretamente pelas lições do choque de margem de US\$ 3 bilhões na NSCC/DTCC no episódio GameStop em 2021). O resultado imediato nos EUA foi uma redução estrutural próxima de **29,3%** ($1 - 1/\sqrt{2}$) na exigência de risco de mercado de reposição na NSCC, acompanhada de queda expressiva do volume pendente de liquidação e manutenção de baixíssimas taxas de falha (*settlement fails* abaixo de 2%) graças à automação de afirmação (*same-day affirmation* acima de 94%).
- **Europa e Reino Unido (11 de Outubro de 2027):** Após extensa consulta técnica sob a revisão do **CSDR** (*Central Securities Depositories Regulation* — liderada pela ESMA) e do grupo **UK Accelerated Settlement Taskforce (UK AST)**, a **União Europeia, o Reino Unido e a Suíça** alinharam sua transição coordenada para **T+1 em 11 de outubro de 2027**. A sincronização tripartite europeia foi considerada indispensável para evitar a fragmentação de liquidez entre bolsas europeias, ETFs listados em múltiplas praças e títulos com dupla listagem.

**Os quatro gargalos reais de tesouraria e pós-negociação em T+1 (e o debate no Brasil/B3):**
1. **Descasamento de Câmbio (*FX Settlement Mismatch*):** O mercado global de câmbio *spot* opera historicamente em **T+2**. Um fundo europeu ou asiático que compra ações nos EUA (ou um investidor estrangeiro na B3, responsável por >50% do volume acionário brasileiro) precisa fechar o câmbio na tarde do próprio dia $T$ para liquidar em T+1 — comprimindo drasticamente a janela de *FX matching* antes do corte do sistema **CLS** e elevando custos de *funding* *overnight* e linhas de crédito intradiárias.
2. **Alocação e Afirmação (*Trade Allocation & Affirmation*):** Gestores institucionais que operam contas *master* divididas entre dezenas de fundos têm menos de 4 horas após o fechamento do pregão (em vez de 24 horas) para alocar e confirmar operações via ***Straight-Through Processing* (STP)** automatizado; qualquer processo manual em planilha ou e-mail dispara falhas de liquidação e multas automáticas sob o regime CSDR.
3. **Empréstimo de Ações (*Securities Lending / BTC*) e *Recalls*:** Quando um investidor vende uma ação que estava emprestada a um *short seller*, o prazo de devolução (*recall*) encurta-se drasticamente, elevando o risco de falhas de entrega ou forçando fundos a manter maior parcela ociosa sem empréstimo.
4. **ETFs Multijurisdicionais:** Um ETF listado na Europa (T+2 até 2027) composto por ações dos EUA (já em T+1 desde 2024) enfrenta um descasamento de 1 dia no processo de criação e resgate de cotas (*Authorized Participants*), elevando o custo de capital de giro dos formadores de mercado e alargando temporariamente o *spread* dos ETFs até o alinhamento de outubro de 2027.

---

### 5.6.4 Opções 0DTE (*Zero Days to Expiration*), *Gamma Exposure (GEX)* e Superfícies de Volatilidade (SVI & SABR)

Nenhuma transformação recente alterou tanto a microestrutura intradiária de bolsas quanto a explosão das **opções 0DTE (*Zero Days to Expiration*)** — contratos listados com vencimento no próprio dia de negociação (hoje representando mais de **50% do volume diário total de opções sobre o S&P 500 na CBOE** e expandindo-se rapidamente para vencimentos semanais e diários em índices e ações globais).

#### Por que o 0DTE muda a física do pregão: *Gamma Exposure* (GEX) e *Gamma Flip*

Pela fórmula de Black-Scholes-Merton, o **Gamma** de uma opção *At-The-Money* escala inversamente com a raiz quadrada do tempo restante até o vencimento:

$$\Gamma_{\text{ATM}} = \frac{e^{-qT}\,\phi(d_1)}{S\,\sigma\,\sqrt{T}} \propto \frac{1}{\sqrt{T}}$$

Quando faltam apenas **4 horas** para o encerramento do pregão ($T \approx 0{,}00244$ ano), o Gamma de uma opção ATM é cerca de **$10\times$ maior** do que o de uma opção com vencimento de 3 meses! Isso significa que pequenas variações de 0,5% no índice fazem o Delta da opção saltar violentamente de $0{,}20$ para $0{,}80$, obrigando os *market makers* (que mantêm carteiras *delta-neutras*) a executar bilhões de dólares em ordens mecânicas de futuros e ações no mercado à vista em questão de minutos.

Para mensurar esse impacto sistêmico, mesas quantitativas e diretorias de risco de bolsa monitoram em tempo real o ***Gamma Exposure* (GEX)** agregado dos *dealers* — o volume financeiro de ativo subjacente que os formadores de mercado são obrigados a comprar ou vender a cada variação de 1% no índice:

$$\text{GEX}_{1\%}(S) = \sum_{i} \Gamma_i(S) \cdot \text{OI}_i^{\text{dealer}} \cdot M \cdot S^2 \cdot 0{,}01$$

onde $\text{OI}_i^{\text{dealer}}$ é o estoque líquido de contratos na carteira dos *dealers* (positivo quando o *dealer* está **comprado em opção / *Long Gamma***; negativo quando está **vendido em opção / *Short Gamma***) e $M$ é o multiplicador do contrato. O nível de preço $S_{\text{flip}}$ no qual $\text{GEX}(S_{\text{flip}}) = 0$ denomina-se ***Gamma Flip*** e divide o mercado em **dois regimes físicos opostos**:

- **Regime de GEX Positivo ($\text{GEX} > 0$, *Dealers Long Gamma* — tipicamente acima do *Gamma Flip*):** Quando o índice cai, o Delta da carteira dos *dealers* cai e eles precisam **COMPRAR** futuros/ações para reequilibrar o *hedge*; quando o índice sobe, precisam **VENDER**. O fluxo mecânico atua como **amortecedor contracíclico** (*mean-reverting*), comprimindo a volatilidade intradiária e frequentemente "pregando" o preço de fechamento próximo ao *strike* de maior *open interest* (fenômeno de ***pinning***).
- **Regime de GEX Negativo ($\text{GEX} < 0$, *Dealers Short Gamma* — tipicamente abaixo do *Gamma Flip*, onde clientes compram Puts de proteção):** Quando o índice cai, o Delta dos *dealers* sobe e eles são forçados mecanicamente a **VENDER** futuros/ações na queda; quando o índice sobe, são forçados a **COMPRAR** na alta. O *delta-hedging* transforma-se em **amplificador pró-cíclico**, multiplicando a volatilidade realizada e podendo deflagrar ***flash crashes* intradiários** na queda ou ***gamma squeezes*** violentos na alta.

#### Parametrização de Superfícies de Volatilidade Livres de Arbitragem: SVI e SABR

Tanto a mesa de derivativos quanto o motor de risco da CCP precisam interpolar e extrapolar continuamente a volatilidade implícita entre *strikes* e vencimentos sem introduzir **arbitragem estática** (arbitragem de *calendar spread* ou de *butterfly*, que geraria densidades probabilísticas negativas). Dois modelos paramétricos dominam a indústria global:

1. **Parametrização SVI (*Stochastic Volatility Inspired* — Jim Gatheral, 2004):** Padrão-ouro para mercados de ações e índices. Em vez de modelar $\sigma_{\text{imp}}$ diretamente, modela a **variância implícita total** $w(k) = \sigma_{\text{imp}}^2(k)\,T$ em função do *log-moneyness* $k = \ln(K / F_T)$ por uma hipérbole de 5 parâmetros $\{a, b, \rho, m, \sigma\}$:
   $$w(k) = a + b \left[\,\rho (k - m) + \sqrt{(k - m)^2 + \sigma^2}\,\right], \qquad b \ge 0,\; |\rho| < 1,\; \sigma > 0,\; a + b\sigma\sqrt{1 - \rho^2} \ge 0$$
   A SVI possui propriedades matemáticas notáveis: (i) comporta-se linearmente nas asas extremas ($|k| \to \infty$), respeitando o limite teórico de **Roger Lee (2004)** de que a variância total cresce no máximo linearmente com inclinação $\le 2|k|$ (assegurado por $b(1 + |\rho|) \le 2$); (ii) $\rho$ controla a rotação/*skew*, $b$ o ângulo das asas e $\sigma$ a curvatura ATM; e (iii) sua extensão temporal **SSVI (*Surface SVI*, Gatheral & Jacquier, 2014)** garante ausência simultânea de arbitragem de *butterfly* e de calendário em toda a superfície.
2. **Modelo SABR (*Stochastic Alpha, Beta, Rho* — Hagan, Kumar, Lesniewski & Woodward, 2002):** Padrão-ouro global para **derivativos de taxas de juros** (*swaptions*, *caps/floors*, opções de IDI/SOFR) e **câmbio (FX)**. Especifica a dinâmica conjunta do preço *forward* $F_t$ e de sua volatilidade estocástica $\sigma_t$:
   $$dF_t = \sigma_t F_t^{\beta}\,dW_t^{(1)}, \qquad d\sigma_t = \nu \sigma_t\,dW_t^{(2)}, \qquad \mathbb{E}\left[dW_t^{(1)} dW_t^{(2)}\right] = \rho\,dt$$
   Sua grande força prática é possuir uma **fórmula assintótica fechada** para $\sigma_{\text{imp}}(K, F_0)$ que prevê com precisão como o *smile* se desloca quando o *forward* $F_t$ se move — corrigindo o grave defeito de *hedging* de Delta dos modelos de volatilidade local estática (*Dupire*), nos quais o *smile* se move na direção errada (*sticky-strike* vs. *sticky-delta*).

---

### 5.6.5 Ajustes de Valoração de Derivativos (XVA) e Tokenização de Ativos (RWA) / Liquidação Atômica (DvP)

#### A Revolução XVA na Precificação Pós-2008

Antes da crise de 2008, bancos precificavam derivativos OTC descontando fluxos pela curva LIBOR como se não houvesse risco de inadimplência nem custo de financiamento de colateral. A falência do Lehman Brothers destruiu essa ilusão e inaugurou a **precificação completa por ajustes de valoração (XVA)**, na qual o preço econômico real de um derivativo OTC é o preço livre de risco ($V_0$) ajustado por um vetor de custos de crédito, liquidez e capital:

$$V_{\text{real}} = V_{\text{livre de risco}} - \text{CVA} + \text{DVA} - \text{FVA} - \text{MVA} - \text{KVA}$$

| Componente XVA | Definição Econômica e Fórmula Estrutural | Implicação Prática na Mesa e Regulação |
| :--- | :--- | :--- |
| **CVA** (*Credit Valuation Adjustment*) | Valor presente da perda esperada por *default* da contraparte (sob independência exposição–*default*): $\text{CVA} = \text{LGD} \int_0^T DF(t)\,\mathbb{E}^{\mathbb{Q}}[V_t^+]\,dPD_{\text{cpty}}(t) \ge 0$, com $V_t^+ = \max(V_t, 0)$ | Obrigatório no IFRS 13 e sujeito a encargo específico de capital em Basileia III (risco de variação de CVA — **BA-CVA / SA-CVA**). Muito maior em *Cross-Currency Swaps* (troca de principal) do que em IRS. |
| **DVA** (*Debit Valuation Adjustment*) | Simétrico do CVA: valor esperado da "economia" caso a própria instituição quebre ($\text{DVA} = \text{LGD}_{\text{própria}} \int_0^T DF(t)\,\mathbb{E}^{\mathbb{Q}}[V_t^-]\,dPD_{\text{própria}}(t) \ge 0$, com $V_t^- = \max(-V_t, 0)$) | Gera paradoxo contábil (piora de crédito do banco gera "lucro" de DVA na DRE); por isso, **Basileia III exige dedução integral dos ganhos de DVA do capital CET1**. |
| **FVA** (*Funding Valuation Adjustment*) | Custo líquido de financiar exposições positivas sem colateral (ou descasamento entre o *spread* de captação do banco $s_F$ e a taxa livre de risco OIS/DI) | Incentiva fortemente a migração de derivativos bilaterais sem colateral para acordos **CSA diários** ou compensação em **CCP**. |
| **MVA** (*Margin Valuation Adjustment*) | Custo presente de financiar a **Margem Inicial (IM)** imobilizada ao longo da vida do derivativo em CCPs ou sob as regras bilaterais ***UMR* (*Uncleared Margin Rules* / ISDA SIMM)** | Revela o *trade-off* moderno: colateralizar via CSA/CCP derruba o CVA em >80%, mas cria um custo permanente de financiamento de margem (MVA) que precisa ser otimizado via compressão de carteiras (*portfolio compression*). |

#### Tokenização de Ativos do Mundo Real (RWA) e Liquidação Atômica (DvP em DLT)

Na fronteira da engenharia de infraestrutura financeira, a **tokenização de ativos do mundo real (*Real-World Assets* — RWA)** — representação digital nativa de títulos públicos, fundos de mercado monetário (*tokenized Treasuries/MMFs*), debêntures, crédito privado e recebíveis em registros distribuídos programáveis (**DLT** / *blockchains* permissionadas reguladas, como o ecossistema **Drex** do Banco Central do Brasil, *Project Guardian* da Autoridade Monetária de Singapura e plataformas institucionais de *intraday repo* em DLT) — promete duas evoluções concretas:

1. **Liquidação Atômica (*Atomic DvP*) em T+0:** Por meio de contratos inteligentes (*smart contracts*), a transferência do ativo tokenizado (*Delivery*) e a transferência da moeda de liquidação (moeda digital de banco central de atacado — *wCBDC* — ou depósitos tokenizados — *Payment*) ocorrem em **uma única transação criptográfica indivisível**. Se uma ponta falha, a outra não se executa — eliminando o risco de principal (*Herstatt risk*) e o risco de reposição interdiário.
2. **Mobilidade Instantânea de Colateral 24/7:** Títulos públicos e cotas de fundos DI tokenizados podem ser movimentados como garantia entre tesourarias e CCPs em segundos (inclusive em operações de *repo* intradiário medidas em horas, não dias), reduzindo capital ocioso e falhas operacionais de reconciliação entre custodiantes.

**O Olhar Realista do Diretor de Clearing — O Paradoxo do T+0 Atômico vs. *Multilateral Netting*:** Apesar do entusiasmo tecnológico, um erro recorrente de analistas sem vivência de *clearing* é assumir que a liquidação atômica em T+0 tornará as CCPs obsoletas. Existe um **trade-off econômico inescapável**: a liquidação bruta atômica em tempo real exige **pré-financiamento integral (100% *pre-funding*)** de dinheiro e títulos *antes* de cada negócio — destruindo a economia de liquidez de **85% a 95%** gerada pelo ***multilateral netting*** em lote das CCPs e fragmentando a formação de preços para formadores de mercado (*market makers* que compram e vendem milhares de vezes ao dia com capital enxuto). Consequentemente, a arquitetura vencedora para 2026–2030 não é a abolição das câmaras, mas **CCPs Híbridas Programáveis**: *netting* multilateral em ciclos curtos (T+1 ou janelas intradiárias) acoplado a colateral tokenizado com mobilidade 24/7 e liquidação DvP atômica dos saldos líquidos.

---

### 5.6.6 Playbook de Crise Intradiária do Diretor de Bolsa & Risco

Quando um choque exógeno severo atinge o pregão (ex.: crise pandêmica de março de 2020, choque geopolítico ou falência súbita de um grande banco), a estabilidade do sistema depende menos de equações sofisticadas e mais de **disciplina de execução sob pressão extrema**. O protocolo abaixo condensa o *playbook* real de comando de uma Diretoria de Bolsa e Risco de CCP:

| Janela Temporal | Fase do Protocolo | Ações Obrigatórias do Comitê de Crise (Bolsa + CCP + Reguladores) |
| :--- | :--- | :--- |
| **T+0 a T+15 min** | **Contenção de Microestrutura & Integridade** | Verificar saúde tecnológica do *matching engine* e *feeds* de dados (descartar falha de TI/ciberataque); monitorar túneis de leilão e gatilhos de ***Circuit Breaker*** (-10% / -15% / -20%); checar consumo instantâneo de limites pré-negociação (*LiNe*) e detectar eventual regime de **GEX Negativo** amplificando o fluxo em derivativos. |
| **T+15 a T+45 min** | **Reavaliação Intradiária (*Intraday Risk Run*)** | Rodar o motor **CORE** com preços e superfícies de volatilidade atualizados em tempo real para **todos** os membros de compensação; identificar participantes cuja erosão de marcação a mercado consumiu $>50\%$ da margem depositada ou cujos colaterais sofrem *Wrong-Way Risk*; ativar linha direta com **CVM** e **Banco Central** (monitoramento de liquidez no STR/SPB). |
| **T+45 a T+120 min** | **Chamada de Margem Extraordinária (*Intraday Margin Call*)** | Emitir chamadas intradiárias cirúrgicas (janela típica de liquidação em **60 a 90 minutos** em moeda de banco central ou LFT elegível); calibrar buffers anticíclicos (**APC**) para não drenar liquidez de membros solventes desnecessariamente, mas **jamais conceder tolerância informal (*forbearance*)** a um membro sem capacidade comprovada de pagamento. |
| **T+2h a D+1** | **Processo de Gestão de Inadimplência (*DMP*)** | Em caso de não pagamento dentro do prazo: (1) declarar formalmente o *default* e desconectar os acessos de negociação do inadimplente; (2) acionar a **portabilidade (*porting*)** imediata das posições e garantias dos **clientes adimplentes** daquela corretora para membros de compensação solventes (preservando a confiança do investidor final); (3) convocar o *Default Management Group* (DMG) para executar **macro-hedge** das exposições residuais e conduzir o **leilão fechado de encerramento (*close-out auction*)** respeitando estritamente a **Cascata de Salvaguardas** (Margem $\to$ Fundo do Inadimplente $\to$ *Skin-in-the-Game* $\to$ Mutualização). |

**Regra de Ouro do Gestor de Bolsa em Crise:** *A pior decisão possível em um dia de pânico é fechar o mercado arbitrariamente sem falha técnica ou mudar as regras de liquidação no meio do jogo.* Mercados que permanecem abertos sob *circuit breakers* previsíveis, chamadas de margem transparentes e portabilidade rápida de clientes saem da crise com credibilidade reforçada; mercados que improvisam congelamentos destróem o prêmio de confiança institucional por décadas.

---

## 5.7 Gestão de Investimentos e Domínio Completo do Mercado de Ativos: Ações, Opções, Hedge e Alocação Multi-Ativos

Dominar equações isoladas de precificação não faz um grande gestor de investimentos. A excelência em gestão de recursos — seja comandando um fundo multimercado macro, uma mesa institucional de volatilidade, uma tesouraria corporativa ou um *endowment* bilionário — exige integrar quatro competências de execução real: **(i) extração sistemática de retorno em ações**, **(ii) engenharia completa de opções e volatilidade (1ª, 2ª e 3ª ordens)**, **(iii) *hedge* multi-ativos livre de armadilhas de liquidez e base** e **(iv) arquitetura institucional abrangendo todas as classes de ativos líquidos, ilíquidos e tributariamente eficientes**.

---

### 5.7.1 Ações (*Equities*) — Domínio Operacional, Estratégias *Long/Short* e Execução Algorítmica (TCA)

#### 1. Filosofias de Investimento e Motores Econômicos de Retorno

No mercado acionário, estilos de gestão não são rótulos de *marketing*: são **fontes estruturalmente distintas de prêmio de risco e anomalias comportamentais**, com ciclos econômicos de desempenho frequentemente assíncronos:

- ***Value* (Valor — Graham, Dodd & Deep Value):** Compra empresas negociando com desconto substancial em relação ao valor intrínseco ou patrimonial (baixos múltiplos P/L, EV/EBITDA, P/VP ou elevado *Free Cash Flow Yield*). Captura a sobre-reação pessimista do mercado e o prêmio de risco de empresas em reestruturação; seu maior perigo operacional é a ***Value Trap*** (armadilha de valor — empresa aparentemente barata cujo modelo de negócio sofre obsolescência estrutural e destrói lucro ano após ano).
- ***Growth* (Crescimento):** Prioriza empresas com forte expansão de receita, mercados endereçáveis crescentes e escalabilidade tecnológica. Possui **alta *duration* implícita de fluxos de caixa** (grande parte do valor está em lucros distantes no futuro), tornando o estilo extremamente sensível a altas na taxa de juros real (como evidenciado no colapso de ações de tecnologia em 2022).
- ***Quality / Compounders* (Qualidade Composta — Buffett/Munger pós-1970):** Foca em empresas com fossos competitivos duráveis (*economic moats*), retorno sobre o capital investido consistentemente acima do custo de capital ($\text{ROIC} \gg \text{WACC}$), baixa alavancagem, alta conversão de lucro em caixa e capacidade de reinvestir lucros a taxas elevadas por décadas. Tende a apresentar menor *drawdown* em recessões e altíssima eficiência de juros compostos no longo prazo.
- ***Momentum* (Tendência / *Trend-Following*):** Explora a sub-reação inicial do mercado a revisões de lucros (*Post-Earnings Announcement Drift* — PEAD) e o comportamento de manada subsequente, comprando vencedoras dos últimos 6–12 meses (tipicamente excluindo o último mês para evitar reversão de microestrutura) e vendendo perdedoras. Carrega o risco clássico de ***Momentum Crash***: em reversões violentas pós-crise (como março de 2009 ou novembro de 2020), ações de baixa qualidade que haviam despencado disparam violentamente e esmagam a ponta vendida.
- ***Special Situations* e *Event-Driven* (Situações Especiais e Eventos Corporativos):** Busca retornos **descorrelacionados do ciclo macroeconômico** catalisados por eventos societários definidos:
  - **Arbitragem de Fusões (*Merger Arbitrage*):** Em uma oferta pública de aquisição em dinheiro (*cash deal*) pelo preço $P_{\text{oferta}}$, a ação-alvo negocia a um desconto $P_0 < P_{\text{oferta}}$ refletindo o risco de bloqueio antitruste (CADE/FTC/DOJ) ou quebra do negócio. Se o negócio fecha em $T$ anos com probabilidade $p$ (e cai para o preço pré-anúncio $P_{\text{falha}}$ com probabilidade $1 - p$), o retorno esperado no horizonte da operação (anualizado aproximadamente por $\mathbb{E}[R_{\text{arb}}]/T$) e o limiar de probabilidade implícita (para $r_f \approx 0$) são:

  $$\mathbb{E}[R_{\text{arb}}] = p \cdot \frac{P_{\text{oferta}} - P_0}{P_0} - (1 - p) \cdot \frac{P_0 - P_{\text{falha}}}{P_0}, \qquad p_{\text{implícita}} = \frac{P_0 - P_{\text{falha}}}{P_{\text{oferta}} - P_{\text{falha}}}$$

  Note o perfil de risco assimétrico (análogo a vender uma Put OTM): ganha-se um *spread* pequeno e previsível (ex.: +4% a +8%) na maioria das operações, mas perde-se -25% a -40% se o regulador vetar a fusão.
  - ***Spin-offs* (Cisões Societárias):** Quando um conglomerado distribui aos acionistas ações de uma subsidiária menor ou fora do setor principal, fundos institucionais e ETFs frequentemente sofrem **venda forçada não fundamentalista** (por mandato de índice ou tamanho mínimo), gerando subavaliação temporária explorada por gestores *event-driven* (*Joel Greenblatt*).
  - **Ativismo Societário (*Activism*):** Fundos adquirem participações relevantes (5%–15%) em empresas subavaliadas e atuam no Conselho de Administração para destravar valor via corte de *CapEx* ineficiente, venda de ativos não essenciais, recompra de ações ou troca de diretoria.

#### 2. *Long/Short Equity*, *Short Selling* e Mecânica Real de Aluguel de Ações (BTC)

Em fundos *Long/Short Equity*, o gestor combina uma carteira comprada ($L > 0$, em % do patrimônio líquido) e uma carteira vendida a descoberto ($S > 0$). Dois indicadores governam o risco da estrutura:
- **Exposição Bruta (*Gross Exposure*):** $G = L + S$ (mede a alavancagem operacional total e o tamanho da aposta em geração de alfa).
- **Exposição Líquida (*Net Exposure*):** $N = L - S$ (mede a exposição direcional nominal ao mercado).

A distinção operacional crucial é entre neutralidade financeira e neutralidade de risco sistemático:
- ***Dollar-Neutral*:** $L = S$ (ex.: +100% comprado e -100% vendido $\implies N = 0$, $G = 200\%$). **Atenção:** Uma carteira *Dollar-Neutral* raramente é livre de risco de mercado! Se a ponta comprada tem $\beta_L = 1{,}30$ (ex.: varejo/tecnologia) e a ponta vendida tem $\beta_S = 0{,}70$ (ex.: elétricas/bancos), o portfólio ainda carrega um **Beta líquido positivo de $+0{,}60$**.
- ***Beta-Neutral*:** Ajusta os pesos de modo que $\beta_{\text{líquido}} = L \cdot \beta_L - S \cdot \beta_S = 0$ (e frequentemente *Sector-Neutral* e *Factor-Neutral* via otimizador de risco Barra/Axioma), isolando o **alfa puro de seleção de papéis** de movimentos da bolsa.
- ***Pairs Trading* (Arbitragem Estatística de Pares):** Seleciona dois ativos economicamente ligados e estatisticamente **cointegrados** (ex.: `ITUB4` vs. `BBDC4`, `PETR3` vs. `PETR4`, ou *holding* vs. controlada como `ITSA4` vs. `ITUB4`) cujo *spread* logarítmico $z_t = \ln(P_{A,t}) - \gamma \ln(P_{B,t})$ é estacionário (teste ADF/Johansen). Quando o *z-score* padronizado $Z_t = (z_t - \mu_z)/\sigma_z$ ultrapassa $+2{,}0$, vende-se o ativo caro e compra-se o barato apostando na reversão à média — com *stop-loss* rígido (ex.: $|Z_t| > 3{,}5$) para evitar falência em **quebras estruturais de cointegração** (ex.: fraude ou reprecificação regulatória permanente de uma das firmas).

##### Mecânica Real do *Short Selling*: BTC (B3), *Prime Brokerage*, *Recall* e *Short Squeeze*

Vender a descoberto exige **tomar a ação emprestada** de um investidor de longo prazo (doador: fundos de pensão, ETFs ou seguradoras) para entregá-la ao comprador na liquidação. No Brasil, o empréstimo é centralizado e garantido pela câmara central via sistema **BTC (Banco de Títulos B3)**; no exterior, é intermediado por mesas de ***Prime Brokerage*** (Goldman Sachs, Morgan Stanley, J.P. Morgan). O gestor *short* enfrenta quatro fricções reais ausentes em *backtests* ingênuos:
1. **Taxa de Aluguel (*Borrow Fee*):** Ações líquidas abundantes (*General Collateral* — GC) custam de **0,25% a 1,5% a.a.**; papéis congestionados (*Hard-to-Borrow* / *Specials*) atingem facilmente **15% a 80%+ a.a.**, corroendo rapidamente o carrego da tese vendida.
2. **Reembolso de Proventos (*Dividend Compensation*):** Todo dividendo ou JCP pago pela empresa enquanto a posição está vendida é debitado diretamente do caixa do tomador (*short*) e repassado ao doador.
3. **Risco de *Recall* e Falha de Entrega:** Em contratos reversíveis ao doador (padrão majoritário no BTC e *Prime Brokerage*), o doador pode exigir a devolução das ações a qualquer momento (com prazo reduzido em ciclos T+1). Se não houver outro doador disponível, o *short* é forçado a recomprar a ação a mercado no pior momento possível (*buy-in* compulsório).
4. **Gestão de *Short Squeeze*:** Como a perda de uma venda a descoberto é teoricamente ilimitada (enquanto o lucro máximo é 100%), mesas profissionais monitoram religiosamente o ***Short Interest*** (% do *free float* alugado) e o ***Days to Cover*** ($\text{DTC} = \text{Ações Alugadas} / \text{ADV}$). Quando $\text{Short Interest} > 20\%$ ou $\text{DTC} > 5$ dias, limita-se o tamanho da posição individual (ex.: $\le 1{,}5\%$–$2{,}0\%$ do PL) ou substitui-se o *short* direto por **compra de Puts / *Bear Put Spreads*** para travar a perda máxima contra *squeezes* (como no Dossiê da GameStop).

#### 3. Execução Algorítmica e Análise de Custos de Transação (*Transaction Cost Analysis* — TCA)

Para fundos institucionais que movimentam centenas de milhões de reais, uma execução amadora pode destruir **50 a 200 bps por giro**, anulando integralmente o alfa da equipe de análise. A execução moderna baseia-se em quatro algoritmos-padrão e na métrica canônica de **André Perold (1988)**:

| Algoritmo / Benchmark | Mecânica de Execução no Livro (CLOB) | Cenário Ideal de Uso | Risco Principal |
| :--- | :--- | :--- | :--- |
| **TWAP** (*Time-Weighted Average Price*) | Fatia a meta-ordem $Q$ em lotes iguais distribuídos uniformemente ao longo da janela de tempo $[t_0, t_1]$. | Ordens sem urgência informacional em ativos com liquidez relativamente homogênea ou recompras corporativas (*buybacks*). | Previsibilidade do padrão (pode ser detectado por algoritmos predatórios de HFT) e excesso de impacto em horários de baixa liquidez (almoço). |
| **VWAP** (*Volume-Weighted Average Price*) | Distribui os lotes proporcionalmente à **curva histórica intradiária de volume** (formato em "U": mais volume na abertura e no fechamento). | Fluxos passivos (ETFs, rebalanceamentos de fundos de pensão) cujo objetivo é minimizar desvio contra o preço médio ponderado do dia. | Sofre forte *slippage* em dias de notícias inesperadas quando o perfil real de volume diverge do histórico. |
| **POV** (*Percentage of Volume* / *Participation*) | Participa dinamicamente de uma fração fixa $\phi$ (ex.: 8%–15%) do volume real negociado em tempo real no mercado. | Ativos de liquidez incerta ou *mid-caps* onde o gestor quer evitar dominar o livro e sinalizar fluxo. | Risco de não completar a ordem dentro do pregão se a liquidez secar. |
| ***Implementation Shortfall* (IS / *Arrival Price*)** | Resolve a fronteira ótima de **Almgren-Chriss (2000)** equilibrando urgência (*front-loaded*) contra impacto de mercado ($\sqrt{Q/V_D}$). | **Ordens com alfa de curto prazo** (resultados, sinais quantitativos), onde esperar demais custa mais caro (fuga de preço) do que pagar impacto imediato. | Se calibrado com aversão ao risco excessiva, paga *spread* e impacto desnecessários. |

Na auditoria pós-negociação (**TCA**), decompõe-se o ***Implementation Shortfall*** — a diferença (por ação-alvo, para uma ordem de compra; invertem-se os sinais das diferenças de preço em ordem de venda) entre o retorno de um "portfólio de papel" executado instantaneamente ao preço de decisão $P_{\text{dec}}$ e o retorno real líquido — em quatro parcelas auditáveis cuja soma algébrica é exata:

$$\text{IS} = \underbrace{\text{Taxas + Emolumentos}}_{\text{Custo Explícito}} + \underbrace{\frac{Q_{\text{exec}}}{Q}\,(P_{\text{chegada}} - P_{\text{dec}})}_{\text{Delay Cost}} + \underbrace{\frac{Q_{\text{exec}}}{Q}\,(P_{\text{médio}} - P_{\text{chegada}})}_{\text{Market Impact + Timing Risk}} + \underbrace{\frac{Q - Q_{\text{exec}}}{Q}\,(P_{\text{fech}} - P_{\text{dec}})}_{\text{Opportunity Cost (Não Exec.)}}$$

---

### 5.7.2 Engenharia Completa de Opções e Volatilidade (Nível Mesa Institucional)

Se na Seção 5.4 apresentamos os fundamentos de Black-Scholes-Merton, nesta subseção subimos ao andar da **mesa proprietária de derivativos e volatilidade**. Dominar opções profissionalmente significa escolher a estrutura exata para o vetor $(\text{Direção}, \text{Volatilidade Implícita}, \text{Skew}, \text{Curva Temporal}, \text{Custo de Carrego})$ e gerenciar as derivadas cruzadas que governam o P&L sob choques conjuntos.

#### 1. Matriz Enciclopédica das 18 Estratégias Clássicas e Institucionais com Opções

A tabela a seguir reúne o arsenal completo de **18 estruturas operacionais** (agrupadas em três famílias: Direcionais & Renda; Proteção & Hedge de Cauda; Volatilidade, *Term-Structure* & *Skew*), com montagem, *payoffs*, *breakeven*, sinais iniciais das Gregas ($\Delta, \Gamma, \mathcal{V}, \Theta$) e cenário ideal de uso:

| # | Estratégia | Montagem Operacional | Lucro Máx. / Perda Máx. | *Breakeven* ($S_T$) | $\Delta / \Gamma / \mathcal{V} / \Theta$ | Cenário Ideal de Mercado |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| **1** | **Long Call** | `+1 Call(K)` | Ilimitado / Prêmio $C$ | $K + C$ | $+ / + / + / -$ | Alta forte e rápida + vol implícita barata. |
| **2** | **Long Put** | `+1 Put(K)` | $K - P$ / Prêmio $P$ | $K - P$ | $- / + / + / -$ | Queda acentuada + explosão de vol implícita. |
| **3** | ***Covered Call*** (Financiamento) | `+1 Ação` + `-1 Call(K)` OTM | $(K - S_0) + C$ / $S_0 - C$ | $S_0 - C$ | $+ / - / - / +$ | Mercado lateral ou leve alta; monetiza vol cara. |
| **4** | ***Cash-Secured Put*** (*The Wheel*) | `Caixa (K)` + `-1 Put(K)` OTM | Prêmio $P$ / $K - P$ | $K - P$ | $+ / - / - / +$ | Compra disciplinada com desconto + renda de Theta (ao ser exercido, gira para *Covered Call*). |
| **5** | ***Bull Call Spread*** (Trava Alta Débito) | `+1 Call(K_1)` + `-1 Call(K_2)` ($K_1 < K_2$) | $(K_2 - K_1) - D$ / Débito $D$ | $K_1 + D$ | $+ / \approx 0 / \approx 0 / -$ | Alta moderada com custo reduzido e menor exposição a *vega/theta*. |
| **6** | ***Bear Put Spread*** (Trava Baixa Débito) | `+1 Put(K_2)` + `-1 Put(K_1)` ($K_1 < K_2$) | $(K_2 - K_1) - D$ / Débito $D$ | $K_2 - D$ | $- / \approx 0 / \approx 0 / -$ | Queda moderada mitigando o custo elevado do *skew* de Puts. |
| **7** | ***Credit Spreads*** (*Bull Put* / *Bear Call*) | `-1 Put(K_2) + 1 Put(K_1)` (ou inverso em Calls) | Crédito $Cr$ / $(K_2 - K_1) - Cr$ | $K_2 - Cr$ (Put) / $K_1 + Cr$ (Call) | $\pm / - / - / +$ | Renda com risco travado sob visão neutra-direcional e vol alta. |
| **8** | ***Protective Put*** (Seguro de Carteira) | `+1 Ação` + `+1 Put(K)` OTM | Ilimitado / $(S_0 - K) + P$ | $S_0 + P$ | $+ / + / + / -$ | Proteção absoluta de piso mantendo *upside* integral. |
| **9** | ***Zero-Cost Collar*** | `+1 Ação` + `+1 Put(K_1)` + `-1 Call(K_2)` ($P \approx C$) | $K_2 - S_0$ / $S_0 - K_1$ | $S_0$ | $+ / \approx 0 / \approx 0 / \approx 0$ | *Hedge* corporativo ou patrimonial sem desembolso líquido de caixa. |
| **10** | ***Put Spread Collar*** | `+1 Ação` + `+1 Put(K_2)` + `-1 Put(K_1)` + `-1 Call(K_3)` | $K_3 - S_0$ / Perda reaberta abaixo de $K_1$ | $S_0$ | $+ / \approx 0 / \approx 0 / \approx 0$ | Protege quedas moderadas (ex.: -5% a -20%) mantendo *upside* mais alto ($K_3$ mais distante). |
| **11** | ***Put Ratio Backspread*** | `-1 Put(K_2)` + `+2` (ou `+3`) `Puts(K_1)` ($K_1 < K_2$) | Muito alto na queda / $(K_2 - K_1) \pm \text{Custo}$ em $K_1$ | Abaixo de $K_1$ (convexo) | $- / + / + / -$ | ***Crash* súbito:** custo inicial quase nulo e explosão de *Volga/Gamma* em quedas severas. |
| **12** | ***Tail-Risk Hedging*** (Universa / Spitznagel) | Alocação contínua (1%–3% a.a.) em Puts *Deep-OTM* (30–60d, $\Delta \approx -0{,}05$) roladas sistematicamente | Explosivo ($10\times$–$50\times$) em crise $3\sigma+$ / *Theta bleed* anual limitado | Queda extrema + salto de IV | $- / ++ / ++ / --$ | **Convexidade de Cauda:** permite manter portfólio central mais agressivo (maior CAGR geométrico!). |
| **13** | ***Long / Short Straddle*** | $\pm 1 \text{ Call}(K_{\text{ATM}}) \pm 1 \text{ Put}(K_{\text{ATM}})$ | Long: Ilimit. / $C+P$ (Short: inverso) | $K \pm (C + P)$ | $0 / \pm / \pm / \mp$ | Aposta pura em explosão de vol (*Long*) ou estagnação total (*Short* — risco ilimitado!). |
| **14** | ***Long / Short Strangle*** | $\pm 1 \text{ Put}(K_1) \pm 1 \text{ Call}(K_2)$ ($K_1 < S_0 < K_2$) | Long: Ilimit. / $P+C$ (Short: inverso) | $K_1 - D$ e $K_2 + D$ | $0 / \pm / \pm / \mp$ | Mais barato que *Straddle*, mas exige movimento mais amplo (*Long*) ou dá faixa maior (*Short*). |
| **15** | ***Long Butterfly*** | `+1 C(K_1) - 2 C(K_2) + 1 C(K_3)` (equidistantes) | $(K_2 - K_1) - D$ / Débito $D$ | $K_1 + D$ e $K_3 - D$ | $0 / - / - / +$ | Aposta cirúrgica de risco mínimo no *pinning* do preço próximo a $K_2$ no vencimento. |
| **16** | ***Iron Condor*** | `+P(K_1) - P(K_2) - C(K_3) + C(K_4)` | Crédito $Cr$ / Largura asa $- Cr$ | $K_2 - Cr$ e $K_3 + Cr$ | $0 / - / - / +$ | Coleta consistente de Theta e queda de vol dentro de intervalo $[K_2, K_3]$ com perda travada. |
| **17** | ***Iron Butterfly*** | `+P(K_1) - P(K_2) - C(K_2) + C(K_3)` | Crédito $Cr$ (maior) / Largura asa $- Cr$ | $K_2 \pm Cr$ | $0 / - / - / +$ | Maximiza crédito ATM com asas de proteção; excelente após picos de vol implícita (*IV crush*). |
| **18** | ***Calendar* / *Diagonal* & *Risk Reversal*** | *Calendar:* `-1 Op(T_1) + 1 Op(T_2)`; *Diagonal:* $K$ e $T$ distintos; *Risk Reversal:* `-1 Put(K_1) + 1 Call(K_2)` | *Calendar:* ganha em $S \approx K$ e alta de vol longa; *RR:* opera *skew* direcional | Depende da curva de IV | *Cal:* $0 / - / + / +$; *RR:* $+ / 0 / \text{Skew} / 0$ | *Calendar/Diagonal* operam inclinação da *term-structure*; *Risk Reversal* arbitra *skew* extremo (Puts caras vs. Calls baratas). |

> **Nota Institucional sobre *Tail-Risk Hedging* (O Paradoxo de Spitznagel / Universa):** Investidores focados apenas em retorno aritmético rejeitam seguros de cauda porque eles perdem dinheiro em 90% dos meses (*theta bleed*). Contudo, a riqueza real cresce por **composição geométrica** — e grandes *drawdowns* destroem drasticamente a média geométrica ($\mu_g \approx \mu_a - \frac{1}{2}\sigma^2$). Ao alocar 97% em ações e 3% em uma estratégia ativa de Puts *deep-OTM* (monetizadas nos picos de crise para comprar ações baratas no fundo), o investidor reduz o *drawdown* extremo de -50% para -15% e frequentemente supera em CAGR líquido de longo prazo uma carteira 60/40 defensiva!

#### 2. Gregas de 2ª e 3ª Ordem: O Que Separa o Amador do *Market Maker*

Na Seção 5.4 analisamos as cinco Gregas de 1ª ordem ($\Delta, \Gamma, \mathcal{V}, \Theta, \rho$). Porém, **nenhuma Grega é constante**: em dias de estresse, Spot ($S$), Volatilidade Implícita ($\sigma$) e Tempo ($t$) movem-se **simultaneamente**. O *market maker* institucional controla cinco derivadas cruzadas e superiores sob Black-Scholes-Merton (com dividendo contínuo $q$ e prazo residual $\tau = T - t > 0$, denotado abreviadamente por $T$ nas fórmulas abaixo, onde $\frac{\partial}{\partial t} = -\frac{\partial}{\partial \tau}$):

| Grega Superior | Definição Matemática | Fórmula Fechada BSM | Significado Prático na Mesa de Derivativos |
| :--- | :---: | :--- | :--- |
| **Vanna** | $\dfrac{\partial \Delta}{\partial \sigma} = \dfrac{\partial \mathcal{V}}{\partial S}$ | $-e^{-qT}\,\phi(d_1)\,\dfrac{d_2}{\sigma}$ | Mede quanto o **Delta muda quando a volatilidade implícita sobe** (ou quanto o Vega muda com o Spot). Em uma queda de mercado com explosão de IV, posições com *Vanna* negativa veem seu Delta despencar — gerando fluxos mecânicos violentos de compra/venda (*Vanna Flows*). |
| **Volga** (*Vomma*) | $\dfrac{\partial^2 V}{\partial \sigma^2} = \dfrac{\partial \mathcal{V}}{\partial \sigma}$ | $\mathcal{V}\,\dfrac{d_1 d_2}{\sigma}$ | É a **convexidade em relação à volatilidade** ("o Gamma da vol"). Máxima em opções **OTM** (onde $d_1 d_2 > 0$). Compradores de Puts *deep-OTM* (*Tail-Risk / Put Backspread*) possuem **Volga altamente positiva**: se a vol explode de 20% para 60%, seu Vega cresce continuamente, multiplicando o lucro exponencialmente! |
| **Charm** (*Delta Decay*) | $\dfrac{\partial \Delta}{\partial t} = -\dfrac{\partial \Delta}{\partial \tau}$ | $\pm q e^{-qT}\Phi(\pm d_1) - e^{-qT}\phi(d_1)\dfrac{2(r-q)T - d_2\sigma\sqrt{T}}{2T\sigma\sqrt{T}}$ *(sinal $+$ para Call, $-$ para Put)* | Mede o **deslizamento automático do Delta com a passagem do tempo** (mesmo se o preço $S$ não se mover!). Conforme o vencimento se aproxima, o Delta de opções OTM colapsa para $0$ e o de opções ITM converge para $\pm 1$. Na semana do vencimento (*OpEx*), o *Charm* força *dealers* a ajustar bilhões em futuros mesmo em pregões parados. |
| **Speed** (3ª ordem) | $\dfrac{\partial \Gamma}{\partial S} = \dfrac{\partial^3 V}{\partial S^3}$ | $-\dfrac{\Gamma}{S}\left(\dfrac{d_1}{\sigma\sqrt{T}} + 1\right)$ | Taxa de variação do Gamma com o preço Spot. Crucial para gerenciar *gamma-hedging* próximo a barreiras e *strikes* de opções 0DTE. |
| **Color** (3ª ordem) | $\dfrac{\partial \Gamma}{\partial t} = -\dfrac{\partial \Gamma}{\partial \tau}$ | $e^{-qT}\dfrac{\phi(d_1)}{2 S T \sigma \sqrt{T}}\left[2qT + 1 + \dfrac{2(r-q)T - d_2\sigma\sqrt{T}}{\sigma\sqrt{T}} d_1\right]$ | Mede a aceleração explosiva do Gamma de opções ATM nos últimos dias antes do vencimento (explica o salto de Gamma em 0DTE). |

> **Dinâmica Institucional de *Vanna & Charm Rally*:** Em mercados calmos pós-evento (ex.: após reunião do Fed ou eleição sem surpresas), ocorre simultaneamente queda brusca da volatilidade implícita (**IV crush**) e passagem de tempo. Como os *dealers* frequentemente carregam estoque líquido *Short Puts* OTM de clientes institucionais, a queda da IV (via **Vanna**) e o decaimento temporal (via **Charm**) reduzem o Delta dessas Puts em direção a zero — obrigando os *dealers* a **recomprar futuros/ações** para desmontar seus *short hedges*, alimentando ralis lentos e persistentes de baixa volatilidade.

#### 3. Operações Institucionais de Volatilidade Pura

Mesas proprietárias e *hedge funds* especialistas em volatilidade vão muito além de comprar ou vender calls direcionais — eles negociam **variância e correlação como classes de ativos autônomas**:

1. ***Gamma Scalping* (Negociando Volatilidade Realizada vs. Implícita):**
   - O gestor compra volatilidade (ex.: *Long Straddle* ATM, sendo *Long Gamma* e *Short Theta*) e executa *delta-hedging* sistemático: quando o ativo sobe, o Delta do *Straddle* fica positivo e o gestor **vende ações na alta**; quando o ativo cai, o Delta fica negativo e ele **compra ações na baixa** — "escalpando" lucro realizado a cada oscilação.
   - Integrando a identidade de Itô-Taylor (Seção 5.4.4) ao longo da vida da opção até o vencimento $T$, o lucro líquido acumulado de *Gamma Scalping* (sob $r \approx q \approx 0$, rebalanceamento contínuo à volatilidade implícita $\sigma_{\text{imp}}$ e sem custos de transação) é:
     $$\text{PnL}_{\text{GS}} \approx \int_{0}^{T} \frac{1}{2}\,\Gamma(S_t, t)\,S_t^2 \left(\sigma_{\text{real}, t}^2 - \sigma_{\text{imp}}^2\right) dt$$
   - **Trade-off de execução (*Whalley-Wilmott, 1997*):** Rebalancear a cada minuto captura mais variância, mas destrói o P&L em *bid-ask spread*; rebalancear raramente expõe o livro a risco de trajetória (*path-dependency*). Mesas quantitativas operam com **bandas ótimas de não-negociação** proporcionais a $(\text{custo} / \Gamma)^{1/3}$, rebalanceando apenas quando o Delta escapa da banda. Como validaremos no Módulo 6 do código Python, em um *Long Straddle* comprado a $\sigma_{\text{imp}} = 24\%$, um regime calmo ($\sigma_{\text{real}} = 16\%$) gera prejuízo de **-33,6%** (*theta bleed*), enquanto um regime turbulento ($\sigma_{\text{real}} = 34\%$) entrega lucro líquido de **+36,7%**.

2. ***Variance Swaps* e Replicação Estática do Log-Contrato:**
   - Um problema operacional do *Gamma Scalping* com opções tradicionais é que $\Gamma(S_t, t)$ desaparece se o preço Spot fugir muito do *strike* $K$ (risco de trajetória). Para obter **exposição pura, constante e independente de trajetória à variância realizada**, instituições negociam ***Variance Swaps*** (OTC), cujo *payoff* no vencimento é linear na diferença entre a variância realizada anualizada e o *variance strike* $K_{\text{var}} = \sigma_{\text{strike}}^2$:
     $$\text{Payoff}_{\text{VarSwap}} = N_{\text{var}} \left(\sigma_{\text{real}}^2 - K_{\text{var}}\right), \qquad \text{onde } N_{\text{var}} = \frac{N_{\text{vega}}}{2\,\sigma_{\text{strike}}}$$
   - Em um artigo seminal do Goldman Sachs, **Demeterfi, Derman, Kamal & Zou (1999)** provaram que, para processos difusivos contínuos sem saltos, um *Variance Swap* pode ser replicado **estaticamente** (sem depender de modelo de volatilidade!) por uma carteira contínua de opções OTM de todos os *strikes* ponderadas por $1/K^2$ (o chamado **log-contrato**):
     $$K_{\text{var}} = \frac{2 e^{rT}}{T} \left[ \int_{0}^{F_0} \frac{P(K)}{K^2}\,dK + \int_{F_0}^{\infty} \frac{C(K)}{K^2}\,dK \right]$$
   - É exatamente essa integral discretizada sobre opções OTM do S&P 500 de 30 dias que define matematicamente o famoso índice **VIX** da CBOE ($\text{VIX} = 100 \sqrt{K_{\text{var}, 30d}}$)! Note o peso $1/K^2$: Puts *deep-OTM* (pequeno $K$) recebem peso muito maior, razão pela qual o *strike* de variância situa-se sempre acima da volatilidade implícita ATM sempre que há *skew* negativo.

3. ***Dispersion Trading* (Arbitragem de Correlação Implícita vs. Realizada):**
   - A variância de um índice acionário $I$ com pesos $w_i$ de seus $N$ constituintes satisfaz exatamente:
     $$\sigma_I^2 = \sum_{i=1}^{N} w_i^2 \sigma_i^2 + \sum_{i=1}^{N} \sum_{j \ne i} w_i w_j \rho_{ij} \sigma_i \sigma_j \implies \bar{\rho}_{\text{imp}} \approx \frac{\sigma_{I,\text{imp}}^2 - \sum w_i^2 \sigma_{i,\text{imp}}^2}{\sum_{i \ne j} w_i w_j \sigma_{i,\text{imp}} \sigma_{j,\text{imp}}}$$
   - Como gestores institucionais compram maciçamente Puts de proteção sobre o **índice** (S&P 500, Ibovespa, EuroStoxx) e vendem Calls cobertas sobre **ações individuais**, a **correlação implícita ($\bar{\rho}_{\text{imp}}$) precificada nas opções costuma ser estruturalmente superior à correlação realizada média** (prêmio de risco de correlação).
   - No ***Dispersion Trade*** clássico (*Short Correlation*), a mesa **VENDE volatilidade/variância do índice** e **COMPRA volatilidade/variância da cesta de ações componentes** (tipicamente vega-neutro ou *variance-weighted*). Em mercados saudáveis (onde ações sobem e caem por balanços idiossincráticos com baixa correlação $\rho_{\text{real}} < \rho_{\text{imp}}$), as opções individuais explodem em ganho enquanto o índice mal se move. **O risco de cauda:** em crises sistêmicas agudas (março/2020, outubro/2008), todas as ações caem em uníssono ($\rho_{\text{real}} \to 0{,}90+$) e a perna vendida no índice explode em perda.

---

### 5.7.3 Hedge Profissional Multi-Ativos (Corporativo e de Fundos)

Fazer *hedge* com precisão matemática raramente significa "vender 1 para 1". Na realidade corporativa e institucional, quase todo *hedge* enfrenta **descasamento de ativo (*Cross-Hedge*)**, **descasamento temporal (*Rollover*)**, **risco de base (*Basis Risk*)** e **efeito caixa da marcação diária**.

#### 1. *Minimum-Variance Hedge Ratio* (MVHR), Eficiência ($R^2$), *Basis Risk* e *Tailing the Hedge*

Suponha que uma tesouraria detenha exposição a um ativo à vista $S$ (ex.: Querosene de Aviação — QAV — que não possui contrato futuro líquido) e utilize um contrato futuro correlacionado $F$ (ex.: Petróleo Brent ou *Heating Oil* — ***Cross-Hedging***). Para uma razão de *hedge* $h$ (unidades de futuro por unidade de exposição spot), a variação do portfólio protegido é $\Delta V = \Delta S - h\,\Delta F$, cuja variância é:

$$\text{Var}(\Delta V) = \sigma_S^2 + h^2 \sigma_F^2 - 2 h \rho \sigma_S \sigma_F$$

Derivando em relação a $h$ e igualando a zero, obtemos o ***Minimum-Variance Hedge Ratio* (MVHR)** — que coincide exatamente com o coeficiente angular $\beta$ da regressão linear (OLS) de $\Delta S$ contra $\Delta F$:

$$h^* = \rho \frac{\sigma_S}{\sigma_F}, \qquad \text{Eficiência do Hedge} = R^2 = \rho^2, \qquad \text{Redução de Volatilidade} = 1 - \sqrt{1 - \rho^2}$$

Note duas sutilezas vitais que separam uma tesouraria amadora de uma tesouraria de classe mundial:
1. ***Basis Risk* (Risco de Base):** A base $b_t = S_t - F_t$ captura tanto o custo de carrego quanto a diferença de qualidade/localização entre QAV e Brent. O *hedge* **não elimina o risco total** — ele substitui o risco direcional de preço ($\sigma_S$) pelo **risco de base** ($\sigma_b$), reduzindo a variância em exatos $\rho^2$ (se $\rho = 0{,}88$, $R^2 = 77{,}44\%$, restando ainda $22{,}56\%$ de variância residual de base!).
2. ***Tailing the Hedge* (Ajuste por Valor e Marcação Diária):** Quando trabalhamos com retornos percentuais ($\sigma_S, \sigma_F$) em vez de variações absolutas, o número ótimo de contratos futuros deve ser ponderado pela razão entre o **valor financeiro da exposição** ($V_S = Q_S S_0$) e o **valor nocional de um contrato futuro** ($V_F = Q_F F_0$). Além disso, como futuros sofrem **ajuste diário em caixa** (ganhos/perdas imediatos que rendem ou custam juros $r$ durante o horizonte $T$), enquanto a posição física só se liquida em $T$, multiplicamos pelo fator de desconto $e^{-rT}$ — o ajuste denominado ***Tailing the Hedge***:
   $$N^*_{\text{tailed}} = h^* \cdot \frac{V_S}{V_F} \cdot e^{-rT}$$
   Ignorar o fator de valor ($V_S/V_F$) e o *tailing* gera sobre-hedge ou sub-hedge sistemático (como quantificaremos no Módulo 6 do script Python).

#### 2. *Stack-and-Roll* e o Caso Real da Metallgesellschaft (1993 — Prejuízo de US\$ 1,3 Bilhão)

O que acontece quando uma empresa possui uma exposição longa (5 a 10 anos), mas os mercados futuros só têm liquidez nos vencimentos curtos (1 a 3 meses)? A técnica usada é o ***Stack-and-Roll***: empilha-se (*stack*) toda a posição de *hedge* no contrato futuro mais líquido de curto prazo e, próximo ao vencimento, encerra-se a posição curta e rola-se (*roll*) o saldo remanescente para o vencimento seguinte.

O episódio da **Metallgesellschaft Refining & Marketing (MGRM, 1993)** tornou-se o estudo de caso definitivo dos perigos fatais do *Stack-and-Roll*:
- **A Arquitetura:** A subsidiária americana do conglomerado industrial alemão Metallgesellschaft vendeu a clientes comerciais contratos de fornecimento de gasolina e óleo combustível a **preços fixos por até 10 anos** totalizando **150 milhões de barris**. Para se proteger de altas do petróleo, a MGRM montou um *hedge* 1:1 via *Stack-and-Roll* comprando futuros curtos de petróleo na NYMEX e *swaps* curtos.
- **A Armadilha Dupla (*Contango* + Liquidez de Margem):** O plano pressupunha que o mercado de petróleo permaneceria em ***backwardation*** (preço futuro abaixo do spot, gerando lucro positivo de rolagem a cada mês). Em 1993, porém, os preços do petróleo despencaram de US\$ 20 para US\$ 14/barril e a curva inverteu-se para ***contango*** (preço futuro acima do spot). A MGRM sofreu **dois golpes simultâneos**: (i) **perdas reais de rolagem** a cada mês (vendendo futuros curtos baratos e recomprando futuros seguintes mais caros) e (ii) **chamadas diárias de margem em dinheiro vivo ultrapassando US\$ 1 bilhão** na NYMEX. Embora os contratos de longo prazo com os clientes tivessem se valorizado em valor presente na mesma ordem de grandeza, esse ganho era **ilíquido e só entraria em caixa ao longo de 10 anos** — enquanto as chamadas de margem da bolsa exigiam dólares *em D+1*! Em pânico, o conselho alemão liquidou o *hedge* no fundo do poço, cristalizando um prejuízo real de **US\$ 1,3 bilhão** que quase faliu o grupo centenário.
- **Lição de Ouro do CFO:** *Um hedge que casa o valor presente contábil mas descasa o fluxo de caixa (liquidez de margem diária vs. recebível ilíquido de longo prazo) não é um hedge — é uma bomba-relógio de liquidez.* Além disso, o *tailing* ótimo teria reduzido substancialmente o tamanho da pilha de futuros curtos.

#### 3. *Beta Hedge*, *Duration / KRD Hedge*, *FX Hedge* e *Commodities*

Cada grande classe de ativo exige sua própria engenharia de *hedge* no dia a dia institucional:

1. ***Beta Hedging* de Carteiras de Ações (Futuros `IND`/`WIN` na B3 e `ES` na CME):**
   Para ajustar instantaneamente o Beta sistemático de uma carteira de ações de valor $V_p$ e Beta atual $\beta_p$ para um Beta-alvo $\beta^*$ (ex.: $\beta^* = 0$ para proteção total durante risco eleitoral, ou $\beta^* = 1{,}5$ para alavancagem tática) sem precisar vender suas ações de alta convicção (evitando impacto de mercado e imposto sobre ganho de capital), negocia-se $N^*$ contratos futuros de índice de cotação $F$ e multiplicador $M$:
   $$N^* = (\beta^* - \beta_p) \cdot \frac{V_p}{F \cdot M}$$
   Se $N^* < 0$, vendem-se contratos futuros; se $N^* > 0$, compram-se. Na B3, o Futuro de Ibovespa cheio (`IND`) possui $M = \text{R\$ } 1{,}00/\text{ponto}$ e o minicontrato (`WIN`) possui $M = \text{R\$ } 0{,}20/\text{ponto}$ (permitindo ajuste fino cirúrgico, como demonstraremos no Módulo 6).

2. ***Duration* e *Key Rate Duration* (KRD) *Hedging* (DI1 / *US Treasuries*):**
   Neutralizar o DV01 agregado ($\sum \text{DV01}_i = 0$) usando um único contrato futuro (ex.: DI1 de 5 anos) protege apenas contra **deslocamentos paralelos** da curva de juros. Se a carteira é um *barbell* (NTN-B de 2 anos + NTN-B de 20 anos) protegida por um *bullet* de 5 anos, um movimento de **inclinação (*steepening*)** ou **achatamento (*flattening*)** da curva causa perdas severas mesmo com $\text{DV01}_{\text{total}} = 0$. Mesas institucionais de renda fixa neutralizam o vetor de ***Key Rate Durations* (KRDs)** — sensibilidades parciais a choques em cada vértice-chave (1y, 2y, 5y, 10y, 20y) — zerando o DV01 vértice a vértice com uma escada de futuros de **DI1** (ou futuros de *Treasuries* 2Y/5Y/10Y/30Y na CME).

3. ***FX Hedging* (NDF, DDI/Cupom Cambial e a Física do *Carry* no Hedge):**
   Pela Paridade Coberta de Juros (Seção 5.4.1), a taxa futura de câmbio embute integralmente o **diferencial de taxas de juros** entre a moeda doméstica ($r_{\text{BRL}}$) e a moeda estrangeira ($r_{\text{USD}}$):
   $$\frac{F - S}{S} \approx (r_{\text{BRL}} - r_{\text{USD}})T \qquad \text{(ou } \approx r_{\text{BRL}} - r_{\text{USD}} \text{ para } T = 1\text{ ano)}$$
   Isso produz uma consequência contra-intuitiva frequentemente ignorada: **o custo ou ganho do *hedge* cambial (via NDF — *Non-Deliverable Forward* — ou Dólar Futuro `DOL`/`WDO` + Cupom Cambial `DDI`) é governado pelo diferencial de juros (*carry*), não pelo preço da volatilidade!**
   - **Investidor brasileiro fazendo *hedge* de um ativo em dólar (ex.: S&P 500 ou *Treasuries* em USD) para BRL:** vende dólar futuro e, como $r_{\text{BRL}} > r_{\text{USD}}$ (ex.: 10,5% vs. 4,5%), **RECEBE um *carry* positivo de ~+6,0% a.a.** sobre o valor protegido!
   - **Investidor estrangeiro (ou empresa com receita em USD e dívida em BRL) fazendo *hedge* de BRL para USD:** compra dólar futuro e **PAGA esse diferencial de ~6,0% a.a.** — motivo pelo qual exportadores brasileiros costumam alternar NDFs, *Zero-Cost Collars* e dívida natural em dólar (*hedge natural* via *bonds* / ACC / PPE) para otimizar custo de carrego.

4. **Commodities: *Cost of Carry*, *Convenience Yield*, *Contango*, *Backwardation* e *Spreads* Industriais:**
   Diferentemente de ativos financeiros, *commodities* físicas (petróleo, soja, cobre, minério de ferro) têm **custo de armazenagem e seguro ($u$)** e um benefício implícito de posse física imediata para não parar linhas de produção em momentos de escassez — o ***Convenience Yield* ($y$)**:
   $$F_0 = S_0 \, e^{(r + u - y)T}$$
   - ***Contango* ($F_0 > S_0$, ocorre quando $r + u > y$):** Estoques abundantes; a curva futura é ascendente. Investidores passivos comprados em futuros sofrem ***roll yield* negativo** (vendem o contrato vencendo barato e compram o próximo mais caro).
   - ***Backwardation* ($F_0 < S_0$, ocorre quando $y > r + u$):** Escassez física imediata eleva o *convenience yield*; a curva futura é descendente e o investidor comprado coleta ***roll yield* positivo**.
   - ***Spreads* de Margem Industrial (*Crack Spread* e *Crush Spread*):** Refinarias de petróleo protegem sua margem de refino operando o ***Crack Spread*** (ex.: padrão `3:2:1` — vendendo futuros de 2 barris de gasolina + 1 barril de diesel contra a compra de 3 barris de petróleo bruto); processadoras de soja operam o ***Crush Spread*** (vendendo futuros de farelo e óleo de soja contra a compra de soja em grão).

---

### 5.7.4 Universo Completo de Classes de Ativos, Modelo de *Endowment* e Arquitetura de Portfólio Institucional

Um CIO verdadeiro não enxerga o mercado como "ações versus renda fixa": ele orquestra um **ecossistema de sete classes complementares de ativos**, calibrando prêmios de risco, liquidez, correlação em crises e eficiência tributária.

#### 1. Crédito Privado (*Investment Grade*, *High Yield*, *Distressed* e *Convertible Arbitrage*)

- **Espectro Global de Risco-Retorno:** Vai de títulos ***Investment Grade* (IG — AAA a BBB-)**, sensíveis sobretudo à taxa livre de risco (*duration*), até ***High Yield* (HY — BB+ ou inferior)**, cuja sensibilidade dominante é o *credit spread* (comportamento híbrido entre renda fixa e ações *small-cap*), chegando a ***Distressed Debt*** (empresas em estresse severo ou recuperação judicial negociando a 20–60 centavos por dólar), onde gestores especializados identificam a ***fulcrum security*** — a tranche de dívida que será convertida no controle acionário após a reestruturação.
- ***Convertible Arbitrage*:** Consiste em comprar uma debênture conversível (título de crédito + Call embutida sobre a ação do emissor, frequentemente subprecificada na emissão primária) e vender a descoberto $\Delta$ ações do mesmo emissor. A posição captura o cupom de crédito + *Long Gamma* barato (lucra tanto em saltos de volatilidade quanto na compressão do *spread* de crédito).
- **Ecossistema Brasileiro e Engenharia de *Covenants*:** No Brasil, o crédito privado ganhou protagonismo via **Debêntures Incentivadas de Infraestrutura** (Lei nº 12.431/2011, isentas de IR para PF, e a nova geração da **Lei nº 14.801/2024**, que beneficia emissores corporativos com dedutibilidade fiscal extra), **CRI/CRA** (recebíveis imobiliários e do agronegócio, isentos de IR para PF, com restrição recente de lastro pelo CMN em 2024) e **FIDCs** (Fundos de Investimento em Direitos Creditórios, com subordinação de cotas júnior absorvendo primeiras perdas). Na análise de crédito institucional, a proteção contra perdas reside na qualidade jurídica dos ***covenants*** (limites de Dívida Líquida/EBITDA, cobertura de juros EBITDA/Despesa Financeira, *cross-default*, restrição de dividendos e garantias reais com alienação fiduciária) — pois, em crédito, a assimetria é desfavorável e um único *default* sem garantia pode apagar cinco anos de *spread*.

#### 2. Imobiliário Listado (FIIs no Brasil e REITs Globais)

Os **Fundos de Investimento Imobiliário (FIIs)** no Brasil (regulamentados pela Lei nº 8.668/1993 e Resolução CVM 175) e os **REITs (*Real Estate Investment Trusts*)** nos EUA/Europa democratizam o acesso a galpões logísticos, lajes corporativas, *shopping centers*, *data centers* e carteiras de recebíveis (CRIs) com distribuição obrigatória de $\ge 95\%$ do lucro caixa semestral (FIIs) ou $\ge 90\%$ do lucro tributável (REITs).

Quatro métricas substituem o P/L contábil tradicional (que é distorcido pela depreciação não-caixa de imóveis):
- **P/VP (Preço / Valor Patrimonial):** Compara a cotação em bolsa ao laudo de avaliação dos imóveis (ou valor de marcação dos CRIs nos "fundos de papel"). Descontos profundos (P/VP $< 0{,}85$) em portfólios *AAA* sinalizam oportunidade ou risco oculto de vacância/alavancagem.
- ***Cap Rate* (*Capitalization Rate*):** Retorno operacional líquido anual do imóvel dividido pelo seu valor de mercado: $\text{Cap Rate} = \text{NOI} / V_{\text{imóvel}}$.
- **FFO (*Funds From Operations*) e AFFO (*Adjusted FFO*):** Padrão global de fluxo de caixa recorrente para REITs:
  $$\text{FFO} = \text{Lucro Líquido} + \text{Depreciação/Amortização} - \text{Ganhos de Venda de Imóveis}, \qquad \text{AFFO} = \text{FFO} - \text{CapEx de Manutenção}$$
- **Sensibilidade à NTN-B:** Como imóveis alugados geram renda real corrigida por IPCA/IGP-M, FIIs de tijolo precificam-se como um ***spread* sobre a NTN-B longa** (historicamente 200 a 350 bps acima do juro real soberano). Quando a NTN-B abre +200 bps, o preço de tela dos FIIs corrige para restaurar esse *spread* — criando janelas contracíclicas excepcionais para compradores de longo prazo, desde que auditados rigorosamente a **vacância física/financeira**, a qualidade dos inquilinos, a **alavancagem via CRIs de aquisição** (risco de refinanciamento) e conflitos de interesse em emissões abaixo do VP.

#### 3. Commodities, Ouro e Ativos Digitais / Cripto Institucional

- **Commodities & Ouro:** Ativos reais oferecem proteção estrutural contra **inflação não antecipada e choques de oferta geopolíticos** (cenário em que tanto ações quanto títulos nominais caem juntos, como nos anos 1970 e em 2022). O **ouro** ocupa papel singular: sem risco de crédito de contraparte e sem fluxo de caixa, seu preço real move-se historicamente em correlação negativa com a taxa de juros real (TIPS 10y / NTN-B) e atua como seguro monetário contra expansão fiscal extrema e congelamento de reservas soberanas (razão da forte compra estrutural por bancos centrais emergentes em 2022–2026).
- **Ativos Digitais e Criptoativos Institucionais:** Com a aprovação histórica dos **ETFs *spot* de Bitcoin e Ethereum nos EUA (2024)** e veículos regulados na B3 (`HASH11`, `IBIT39`, `BITH11`), os ativos digitais ingressaram definitivamente no universo alocável institucional, ancorados em três pilares:
  1. **Escassez Programada e Propriedade de Rede:** O Bitcoin combina oferta terminal fixa de 21 milhões de unidades (com choques de oferta cíclicos via *halving*) e liquidação global sem intermediários, funcionando como ativo monetário digital de altíssima convexidade; redes de contratos inteligentes (*Ethereum*, *Solana*) precificam-se como infraestrutura programável geradora de taxas (*network fee cash flows*).
  2. **Custódia Qualificada e Governança:** Instituições jamais deixam chaves privadas em corretoras não segregadas (lição do colapso da FTX em 2022); exigem custodiantes qualificados regulados, arquitetura *cold storage* multiassinatura ou **MPC (*Multi-Party Computation*)** e auditoria contínua de prova de reservas.
  3. **Perfil Empírico de Correlação em Crises:** Apesar da narrativa de "ouro digital", empiricamente o Bitcoin ainda exibe volatilidade anualizada de **50% a 75%** e correlação positiva com **liquidez global e ações de tecnologia (*Nasdaq*)** durante choques agudos de liquidez (março/2020 e 2022). Por isso, sob um orçamento rigoroso de risco (*risk budgeting*), CIOs disciplinados dimensionam criptoativos entre **1% e 5% da carteira**, com **rebalanceamento sistemático** para monetizar a volatilidade extrema sem comprometer a solvência do portfólio.

#### 4. Alternativos (*Private Equity*, *Venture Capital*, *Private Credit*, Infraestrutura) e o Modelo de *Endowment* de Swensen

Investidores de longo prazo com passivos previsíveis ou horizontes perpétuos podem converter sua **tolerância à iliquidez** em retorno excedente (**prêmio de iliquidez** — historicamente +200 a +400 bps/ano sobre mercados listados):

- ***Private Equity* (*Buyout* / *Growth Equity*) e *Venture Capital*:** Operam sob estrutura fechada de 8 a 12 anos (*Limited Partners* — LPs — comprometem capital chamado gradualmente pelo *General Partner* — GP). Nos primeiros 3 a 4 anos, o fundo exibe retornos contábeis negativos devido às taxas de administração sobre o capital comprometido e ao tempo de maturação operacional das investidas — fenômeno conhecido como ***J-Curve*** — antes das saídas (IPOs ou vendas estratégicas) multiplicarem o capital. Avaliam-se por quatro métricas padronizadas:
  $$\text{TVPI} = \frac{\text{Valor Residual (RV)} + \text{Distribuições (D)}}{\text{Capital Chamado (PIC)}}, \qquad \text{DPI} = \frac{D}{\text{PIC}}$$
  complementadas pela **TIR (*IRR*)** — que pode ser distorcida por linhas de crédito de chamada (*subscription lines*) — e pelo **PME (*Public Market Equivalent* — Kaplan & Schoar)**, que compara os mesmos fluxos de caixa contra um investimento equivalente em um índice listado (S&P 500).
- ***Private Credit* (*Direct Lending*) e Infraestrutura:** Com bancos globais restringidos por Basileia III/IV, fundos de *Private Credit* assumiram o financiamento direto de empresas *middle-market* com empréstimos sêniores garantidos pós-fixados (SOFR + 500 a 700 bps; no Brasil, CDI + 4% a 7% via FIDCs/FIPs estruturados), entregando alto carrego e baixíssima sensibilidade a juros. Já fundos de **Infraestrutura** (rodovias, transmissão elétrica, saneamento, *data centers*) oferecem fluxos regulados de 20–30 anos indexados à inflação.
- **O Modelo de *Endowment* de David Swensen (Universidade de Yale):** Entre 1985 e 2021, **David Swensen** transformou o *endowment* de Yale de US\$ 1,3 bilhão para mais de US\$ 40 bilhões (retorno anualizado superior a 13% a.a.) rompendo o dogma do 60/40 com três princípios revolucionários: (i) **forte viés para ativos de crescimento/reais** (reduzindo renda fixa nominal de baixo retorno a $<10\%$); (ii) **exploração agressiva da iliquidez** (*Private Equity*, *Venture Capital*, ativos reais e *Absolute Return* somando $>60\%$); e (iii) **seleção obsessiva de gestores *top-quartile*** — pois, em alternativos, a dispersão entre o 1º e o 4º quartil de gestores ultrapassa **15 pontos percentuais ao ano** (enquanto em ações *large-cap* líquidas é inferior a 2%).

#### 5. Arquitetura de Portfólio Institucional: SAA vs. TAA, *Core-Satellite*, *Portable Alpha*, Rebalanceamento e Eficiência Tributária

Para integrar todas essas peças em uma máquina coesa de composição de riqueza, a gestão institucional organiza-se em cinco pilares de governança:

1. **SAA (*Strategic Asset Allocation*) vs. TAA (*Tactical Asset Allocation*):** A **SAA** define os pesos estruturais de longo prazo ancorados nos objetivos, horizonte, perfil de passivos e tolerância a risco do investidor (estudos clássicos de *Brinson, Hood & Beebower* e *Ibbotson* demonstram que a SAA explica mais de **80% a 90% da variabilidade temporal dos retornos** de portfólios diversificados). A **TAA** consiste em desvios disciplinados e limitados por bandas (ex.: $\pm 5\%$ por classe) em torno da SAA para explorar distorções extremas de *valuation* ou ciclo macroeconômico.
2. ***Core-Satellite*:** Aloca **60% a 80%** da carteira no **Núcleo (*Core*)** composto por instrumentos líquidos, diversificados e de custo baixíssimo (ETFs amplos, títulos públicos, fatores *Smart Beta*), concentrando o orçamento de taxas e *tracking error* nos **Satélites (20% a 40%)** — estratégias especializadas com genuína ineficiência de mercado (*Long/Short*, crédito estruturado, *special situations*, *Private Equity* *top-quartile* ou *Tail-Risk*).
3. ***Portable Alpha* (Separação Completa entre *Beta* e *Alpha*):** Por que aceitar que um gestor brilhante de *Alpha* esteja preso a uma classe de ativo cujo *Beta* você não deseja? Na arquitetura ***Portable Alpha***, o investidor replica o *Beta* desejado (ex.: 60% Ações / 40% Renda Fixa) usando **derivativos líquidos de altíssima eficiência de capital** (futuros de índice `IND`/`ES` e futuros de juros `DI1`/`UST`, que exigem apenas ~15% do patrimônio em margem remunerada em LFT/T-Bills). Os **85% de caixa remanescentes** (que já rendem CDI/SOFR, pagando automaticamente o custo de financiamento embutido nos futuros!) são alocados em uma estratégia ***Market-Neutral* ($\beta \approx 0$)** (ex.: *Long/Short Beta-Neutral*, *Dispersion Trading* ou arbitragem estatística). O retorno total torna-se aditivo:
   $$R_{\text{Portable Alpha}} = \underbrace{R_{\text{Beta (Futuros)}}}_{\text{Exposição Estratégica}} + \underbrace{\alpha_{\text{Market-Neutral}} - c_{\text{rolagem}}}_{\text{Alfa Portátil Puro}}$$
   **Cuidado vital de risco:** Na crise de 2008, falsas estratégias de *Portable Alpha* que usavam crédito ilíquido (MBS/CDOs) como "motor de alfa" sofreram colapso duplo (*double whammy*) porque o suposto "alfa" tinha Beta oculto de liquidez e correlação $1{,}0$ com as ações. *Portable Alpha* verdadeiro exige estrita liquidez de margem e *Alpha* genuinamente ortogonal ao *Beta*.
4. **Rebalanceamento Sistemático (Calendário vs. Bandas de Tolerância):** Em vez de rebalancear arbitrariamente por emoção, instituições adotam **rebalanceamento por bandas de tolerância** (ex.: $\pm 20\%$ relativo ao peso-alvo, ou $\pm 5$ pontos percentuais absolutos). O rebalanceamento por bandas vende automaticamente ativos que subiram em excesso e compra ativos deprimidos — capturando um **bônus de rebalanceamento** (*volatility harvesting*) com menor giro e menor imposto do que o rebalanceamento mensal fixo.
5. **Eficiência Tributária (Brasil & Global — O "Alfa Silencioso"):** Em horizontes de 15 a 30 anos, impostos mal estruturados corroem mais patrimônio do que taxas de administração:
   - **Isenções Estruturais no Brasil (PF):** **Debêntures Incentivadas (Lei 12.431/2011)**, **CRI**, **CRA**, **LCI/LCA** e **dividendos de FIIs/Fiagros** (observados os requisitos legais de dispersão e listagem) entregam retorno líquido equivalente a taxas brutas **18% a 29% mais altas** (*gross-up* frente a títulos tributados em 15%–22,5%).
   - **O Efeito Composto do Come-Cotas vs. Previdência:** Fundos multimercado e de renda fixa abertos sofrem tributação semestral antecipada (**come-cotas** de 15% em longo prazo ou 20% em curto prazo), reduzindo a base de juros compostos a cada maio e novembro. Em contraste, fundos de ações (FIA — 15% apenas no resgate), ETFs de acumulação e planos **PGBL/VGBL sob Tabela Regressiva** (alíquota terminal de **10% após 10 anos**, sem come-cotas, com diferimento fiscal no PGBL até 12% da renda bruta tributável) maximizam dramaticamente o patrimônio líquido final.
   - **Novo Regime da Lei nº 14.754/2023 (*Offshore* e Fundos Exclusivos):** Alterou estruturalmente o planejamento patrimonial brasileiro ao instituir **alíquota fixa anual de 15%** sobre lucros apurados no exterior (incluindo *offshores*/PICs pelo regime de transparência ou apuração anual de balanço, eliminando o diferimento indefinido) e estender o **come-cotas semestral** aos fundos fechados/exclusivos domésticos (com exceções preservadas para FIPs, FIDCs e FIAs qualificados como entidades de investimento).
   - ***Tax-Loss Harvesting*:** Consiste em realizar estrategicamente prejuízos em posições temporariamente negativas (mantendo a exposição econômica via substituto altamente correlacionado — respeitando regras antielisão / *wash-sale* nos EUA) para gerar **crédito fiscal compensável** contra ganhos futuros na mesma classe (ex.: compensação de prejuízos em ações comuns, FIIs ou sob a cesta consolidada de ativos no exterior da Lei nº 14.754/2023).

#### 6. Arquitetura Visual Integrada Multi-Ativos: Alocação, Opções e Hedge

O diagrama abaixo sintetiza o fluxo decisório completo do CIO institucional — conectando a política estratégica (SAA), os motores de retorno multi-ativos, a camada de sobreposição de opções/volatilidade e a blindagem contínua de *hedge* e governança de risco:

```mermaid
flowchart TD
    A["Política de Investimentos e Mandato Institucional (SAA · Horizonte · Passivos · Impostos)"] --> B["Núcleo Estratégico — Core (60%–80%)"]
    A --> C["Satélites de Alfa e Alternativos (20%–40%)"]

    B --> B1["Ações Globais e Locais (β de Mercado · Fatores FF5)"]
    B --> B2["Renda Fixa Soberana e Real (LFT · NTN-B · Treasuries)"]
    B --> B3["Crédito Privado IG · FIIs/REITs · Ouro/Commodities"]

    C --> C1["Long/Short Equity (β-Neutral · Pairs · Event-Driven)"]
    C --> C2["Alternativos Ilíquidos — Endowment (PE · VC · Private Credit · Infra)"]
    C --> C3["Cripto Institucional (1%–5% · Custódia MPC) e Portable Alpha (α Puro)"]

    B1 & B2 & B3 & C1 & C2 & C3 --> D["Camada de Sobreposição — Overlay de Opções e Volatilidade"]

    D --> D1["Renda e Assimetria (Covered Call · Zero-Cost Collar · Spreads)"]
    D --> D2["Volatilidade Institucional (Gamma Scalping · Variance Swaps · Dispersion)"]
    D --> D3["Hedge de Cauda — Tail-Risk (Put Backspread · Puts Deep-OTM · +Volga)"]

    D1 & D2 & D3 --> E["Blindagem Multi-Ativos e Controle de Risco"]

    E --> E1["Hedge Quantitativo (MVHR h* = ρ·σS/σF · Tailing · Beta IND/ES · KRD DI1 · FX NDF)"]
    E --> E2["Execução TCA (TWAP · VWAP · IS) · Liquidez de Margem (CORE) · ES 97,5%"]
    E1 & E2 --> F["Rebalanceamento Sistemático por Bandas + Eficiência Tributária (α Líquido Composto)"]
```

---

## 5.8 Dossiês Históricos e Culturais

A história dos mercados financeiros é o laboratório empírico mais brutal da economia. Os quatro dossiês a seguir ilustram, com números reais, cada engrenagem teórica estudada neste capítulo.

### Dossiê 1 — Long-Term Capital Management (LTCM, 1998): Quando a Alavancagem Encontra Correlação = 1

Fundado em 1994 por **John Meriwether** (lendário ex-chefe de arbitragem de renda fixa da Salomon Brothers), o *hedge fund* **LTCM** reuniu o mais brilhante corpo intelectual da história de Wall Street — incluindo os futuros prêmios Nobel de 1997 **Myron Scholes** e **Robert C. Merton**, além do ex-vice-presidente do Federal Reserve, David Mullins.

- **A Estratégia e os Números:** O LTCM especializou-se em **arbitragem de convergência de renda fixa** (*relative value*), comprando títulos levemente ilíquidos (*off-the-run Treasuries*, dívida soberana europeia) e vendendo títulos líquidos equivalentes (*on-the-run*) para capturar *spreads* de poucos pontos-base. Como esses *spreads* eram minúsculos, o fundo multiplicou os retornos via alavancagem colossal: no início de 1998, detinha **US\$ 4,7 bilhões de capital próprio**, controlava mais de **US\$ 125 bilhões em ativos no balanço** (alavancagem contábil de **26,5x**) e mantinha uma carteira de derivativos OTC (swaps e opções de volatilidade) com **valor nocional de US\$ 1,25 trilhão**. Entre 1994 e 1997, entregou retornos líquidos espetaculares de 21%, 43%, 41% e 17%.
- **O Colapso:** Em **17 de agosto de 1998**, a Rússia declarou moratória de sua dívida doméstica (GKOs) e desvalorizou o rublo. O choque desencadeou uma fuga global por liquidez (*flight to quality*). Modelos de VaR baseados em correlações históricas falharam catastroficamente: operações geograficamente "não correlacionadas" (títulos russos, swaps americanos, arbitragem de ações europeias e venda de volatilidade de índices) passaram a perder dinheiro **simultaneamente** — as correlações convergiram para $1{,}0$ porque outros bancos possuíam as mesmas posições e liquidavam tudo ao mesmo tempo.
- **O Desfecho e a Lição:** Em menos de quatro meses, o LTCM perdeu **US\$ 4,6 bilhões** (mais de 90% do patrimônio), chegando a menos de US\$ 400 milhões em setembro de 1998. Temendo um colapso em cadeia nos balanços das grandes contrapartes de derivativos, o **Federal Reserve de Nova York** orquestrou um resgate privado de **US\$ 3,625 bilhões** por um consórcio de 14 bancos. **Lição decisória:** Em crise sistêmica, o risco de liquidez e financiamento (*funding liquidity*) domina a matemática de convergência; o mercado é solvente no longo prazo, mas um fundo alavancado 25x com posições ilíquidas pode quebrar no caminho (*limites à arbitragem*).

### Dossiê 2 — Jim Simons e o Medallion Fund (Renaissance Technologies): O Triunfo da Disciplina Quantitativa

Enquanto o LTCM implodia apostando em convergência macro alavancada, um ex-matemático premiado (coautor da forma de Chern-Simons em geometria diferencial) e ex-criptoanalista da NSA, **Jim Simons** (1938–2024), construía em Long Island a máquina de geração de alfa mais extraordinária da história financeira: o **Medallion Fund** da **Renaissance Technologies**.

- **Os Números Impressionantes:** Entre **1988 e 2018** (30 anos consecutivos), o Medallion Fund entregou um retorno médio anual **bruto de 66,1% a.a.** e **líquido de 39,1% a.a.** (mesmo cobrando taxas lendárias de 5% de administração e até 44% de performance!), acumulando mais de **US\$ 100 bilhões em lucros comerciais** e atravessando crises como 1998, 2000 e 2008 (quando subiu cerca de +82% líquido!) sem um único ano negativo desde 1989.
- **A Arquitetura Científica:** Simons rejeitou contratar analistas tradicionais de Wall Street e recrutou físicos teóricos, matemáticos, astrônomos e pioneiros de processamento de linguagem natural e modelos ocultos de Markov (como *Elwyn Berlekamp*, *Robert Mercer* e *Peter Brown*). O fundo não fazia previsões macroeconômicas de longo prazo; focava em **microestrutura de mercado, anomalias estatísticas fugazes e execução algorítmica de altíssima amplitude**.
- **A Lei Fundamental na Prática:** Segundo relatos documentados (*Gregory Zuckerman, The Man Who Solved the Market*), o Medallion acerta apenas cerca de **50,75% de suas operações** — uma vantagem microscópica por operação ($\text{IC}$ baixo). Porém, executando **milhões de operações curtas e diversificadas por ano** (amplitude $\text{BR}$ gigantesca), controlando obsessivamente o **impacto de mercado** (lei da raiz quadrada) e **limitando rigidamente o tamanho do fundo** (cerca de US\$ 10 bilhões, fechado a investidores externos desde 1993 e devolvendo lucros todo ano para não destruir a capacidade da estratégia), o fundo atingiu um Índice de Sharpe anualizado estimado acima de **2,5 a 6,0** em diversos períodos. **Lição decisória:** Pequenas vantagens estatísticas replicadas sistematicamente, com respeito religioso à capacidade de liquidez e zero interferência emocional, superam qualquer gênio discricionário.

### Dossiê 3 — O "London Whale" do JPMorgan Chase (2012): Quando Mudar o Modelo de VaR Mascara a Catástrofe

No início de 2012, o JPMorgan Chase — então o banco americano mais admirado pela qualidade de sua gestão de risco após atravessar 2008 ileso — protagonizou um prejuízo de **US\$ 6,2 bilhões** causado por uma única mesa de tesouraria em Londres (*Chief Investment Office* — CIO), apelidada pelos *hedge funds* rivais de **"London Whale"** (*Baleia de Londres*, referência ao operador **Bruno Iksil**).

- **A Operação:** Originalmente criada para fazer *hedge* do risco de crédito do balanço do banco, a Carteira de Crédito Sintético do CIO transformou-se em um centro de lucro especulativo gigante, acumulando posições colossais (superando **US\$ 157 bilhões de nocional**) em índices de derivativos de crédito corporativo (**CDX.NA.IG.9**). O tamanho da posição era tão desproporcional em relação à liquidez do mercado que *hedge funds* (como Saba Capital e BlueMountain) identificaram as pegadas da "baleia" no livro de ofertas e montaram posições contrárias para espremê-la.
- **A Manipulação do VaR:** Em janeiro de 2012, o modelo de VaR do CIO violou seu limite diário de risco de US\$ 95 milhões diversas vezes. Em vez de encerrar ou reduzir a posição tóxica, a gestão do CIO aprovou pressurosamente um **novo modelo de VaR** — mais tarde descoberto pela auditoria interna e pelo Senado dos EUA (Relatório Levin-Coburn) como contendo erros elementares de planilha (divisão por soma em vez de média em fórmulas de Excel!) e premissas que **cortaram instantaneamente o VaR reportado pela metade (de US\$ 132 milhões para US\$ 67 milhões)** sem que o risco econômico real houvesse diminuído um único centavo!
- **Desfecho e Lição:** Quando o JPMorgan finalmente admitiu o problema em maio de 2012 (inicialmente estimando US\$ 2 bi, que triplicaram para US\$ 6,2 bi), sofreu multas regulatórias de quase **US\$ 1 bilhão** e deu munição decisiva para o endurecimento do **FRTB** sob Basileia III. **Lição decisória:** Modelos quantitativos nunca substituem governança independente de risco; quando a remuneração incentiva ocultar risco e o comitê permite trocar a régua sempre que ela acusa febre, o VaR vira um instrumento de autoengano institucional.

### Dossiê 4 — O *Short Squeeze* da GameStop (2021): *Gamma Squeeze*, PFOF e Microestrutura Moderna

Em janeiro de 2021, a varejista americana de jogos físicos **GameStop (GME)** — cuja ação negociava em torno de **US\$ 4** em meados de 2020 e **US\$ 17,25** no encerramento de 2020 — disparou de forma parabólica até atingir o pico intradiário de **US\$ 483,00** em 28 de janeiro de 2021 (valorização de **+2.700%** em menos de um mês), transformando-se no estudo de caso definitivo de microestrutura moderna, derivativos e finanças comportamentais.

- **A Ignição Técnica (*Short Interest* > 140%):** *Hedge funds* institucionais (destacadamente a **Melvin Capital**, que acabou perdendo **53% de seu patrimônio — cerca de US\$ 6,8 bilhões — em janeiro de 2021** e fechou as portas em 2022) apostavam fortemente na falência da empresa. Por meio do mecanismo de re-hipoteca e empréstimo em cadeia de ações, o *short interest* atingiu espantosos **140% do *free float*** — havia mais ações vendidas a descoberto do que ações livres no mercado.
- **O Combustível dos Derivativos (*Gamma Squeeze*):** Investidores de varejo coordenados no fórum *r/WallStreetBets* (Reddit) não compraram apenas ações; compraram volumes maciços de **Calls *out-of-the-money* de curtíssimo prazo**. Os *market makers* de opções (que ficaram *Short Call / Short Gamma*) foram forçados mecanicamente pelo *delta-hedging* dinâmico a comprar quantidades crescentes de ações no mercado à vista à medida que o preço subia e o Delta das Calls acelerava rumo a $1{,}0$ — retroalimentando a alta em espiral explosiva.
- **O Gargalo da Câmara de Compensação (DTCC) e PFOF:** Na manhã de 28 de janeiro, corretoras de varejo sem corretagem como a **Robinhood** (cujo modelo de receita dependia pesadamente de ***Payment for Order Flow* — PFOF**, vendendo o fluxo de ordens de varejo a grandes *wholesalers* como Citadel Securities) bloquearam temporariamente novas compras de GME. O motivo estrutural não foi uma conspiração secreta, mas um choque real de microestrutura e risco de liquidação: sob o ciclo então vigente de **T+2**, a câmara central **NSCC/DTCC** emitiu uma chamada emergencial de margem de **US\$ 3 bilhões** contra a Robinhood para cobrir o risco de inadimplência durante os dois dias de liquidação de um ativo com volatilidade superior a 400% a.a. O episódio acelerou diretamente a reforma histórica da SEC que reduziu o ciclo de liquidação americano para **T+1 em maio de 2024**.
- **Lição decisória:** Mesmo quando uma tese fundamentalista de venda a descoberto está "correta" no longo prazo, posições *short* possuem perda teoricamente ilimitada, risco de *squeeze* por mecânica de Gamma e risco de liquidez de margem. Em finanças modernas, **fluxo, microestrutura e derivativos podem dominar os fundamentos por semanas ou meses**.

---

## 5.9 Matriz de Decisão Integrada (4 Perfis Decisórios)

A teoria financeira quantitativa só cumpre sua vocação quando se traduz em protocolos práticos de decisão sob incerteza. A matriz a seguir sintetiza como cada um dos quatro arquétipos decisórios converte os modelos deste capítulo em ação concreta:

| Dimensão / Ferramenta do Capítulo | Administrador Corporativo (CFO / Tesoureiro) | Investidor (Alocador / Gestor de Patrimônio) | Formador de Políticas (Banco Central / Regulador) | Consultor Estratégico / Quant / Cientista de Risco |
| :--- | :--- | :--- | :--- | :--- |
| **Microestrutura e Liquidez (5.1)** | Escolher janelas de emissão primária (debêntures/IPOs) e recompras de ações (*buybacks*) usando algoritmos VWAP/TWAP para minimizar impacto de mercado ($\sqrt{Q/V_D}$). | Avaliar o custo oculto de *spread* e capacidade de estratégia antes de investir em fundos *small caps* ou crédito privado ilíquido; preferir execução paciente via ordens limitadas. | Regular transparência pré e pós-negociação, conflitos de PFOF, *circuit breakers* e encurtamento de ciclos de liquidação (T+2 $\to$ T+1) para conter risco sistêmico de contraparte. | Construir modelos de *slippage* e impacto de mercado (Almgren-Chriss), otimizar roteamento inteligente de ordens (SOR) e medir capacidade máxima real de estratégias *alpha*. |
| **Renda Fixa & ETTJ (5.2)** | Estruturar passivos (prazo médio, indexador CDI vs. IPCA+ vs. Pré), emitir dívida nos vértices de menor prêmio da curva NSS e gerenciar o DV01 da tesouraria e do caixa aplicado. | Usar *Duration* e Convexidade para calibrar exposição em NTN-Bs e prefixados; separar retorno de carrego de risco de marcação a mercado; exigir *spread* de crédito acima de $PD^{\mathbb{Q}} \cdot LGD + s_{\text{liq}}$. | Monitorar a curva *forward* e a inflação implícita (*breakeven* = NTN-F $-$ NTN-B) para aferir ancoragem das expectativas monetárias; administrar o perfil de vencimentos da Dívida Pública Federal. | Ajustar curvas Nelson-Siegel-Svensson diárias, executar *bootstrapping* livre de arbitragem, construir carteiras de imunização (ALM) para fundos de pensão e precificar crédito estruturado. |
| **Portfólios & Fatores (5.3)** | Avaliar custo de oportunidade do capital (CAPM/multifatorial) e estruturar planos de previdência patrocinados com diversificação real de fatores de risco (não apenas de nomes de fundos). | Combinar núcleo de baixo custo (*core* indexado/fatorial Fama-French) com satélite ativo de alto *Information Ratio*; adotar Black-Litterman ou *Risk Parity* para evitar instabilidade de Markowitz puro. | Estabelecer limites prudenciais de alocação e diversificação para fundos de pensão (CMN 4.994/2022 no Brasil) e fundos soberanos, mitigando concentração pró-cíclica. | Implementar otimizadores robustos (*shrinkage* de matriz de covariância Ledoit-Wolf, Black-Litterman, ERC/HRP de López de Prado) e decompor performance via regressões multifatoriais. |
| **Derivativos & Gregas (5.4)** | Montar *hedges* de fluxo de caixa e balanço (Swaps DI $\times$ Pré, NDFs, *Zero-Cost Collars* de câmbio e *commodities*) aderentes às regras de *Hedge Accounting* (IFRS 9 / CPC 48). | Usar opções para moldar assimetria (*Protective Put* em caudas, *Covered Call* em mercados laterais); jamais vender volatilidade descoberta (*Short Gamma*) sem dimensionamento rigoroso de margem. | Operar leilões de swap cambial para prover liquidez sem queimar reservas; exigir compensação central (CCP) e margens iniciais/variação em derivativos OTC (reformas pós-2008). | Calibrar superfícies de volatilidade implícita (SVI/SABR/Heston), automatizar *delta-gamma hedging* em mesas de derivativos e auditar modelos de precificação (*Model Risk Management*). |
| **Risco, Basileia III & Comportamental (5.5)** | Monitorar *covenants* sob cenários extremos (*Stress Testing* e *Reverse Stress*), mitigar risco de contraparte bancária e criar políticas formais de *hedge* que bloqueiem decisões emocionais de *timing*. | Substituir decisões emocionais (efeito disposição, ancoragem) por regras pré-comprometidas de rebalanceamento sistemático; dimensionar posições por *Expected Shortfall* e *Max Drawdown* tolerável. | Implementar integralmente **Basileia III Finalizada** (CET1, LCR/NSFR, FRTB com ES 97,5%, SMA e *Output Floor* de 72,5%) e conduzir testes de estresse macroprudenciais bancários. | Construir motores de VaR/Cornish-Fisher/ES/EVT com *backtesting* estatístico (Kupiec/Christoffersen), validar arquiteturas FRTB e desenhar mecanismos de governança imunes ao risco "London Whale". |
| **Infraestrutura de Bolsa, CCP, T+1, 0DTE & XVA (5.6)** | Precificar explicitamente **CVA/FVA/MVA** ao contratar swaps bilaterais vs. compensados; otimizar colateral elegível (LFT vs. ativos com alto *haircut*) e adaptar tesouraria/FX ao ciclo **T+1** (EUA 2024; UE/UK out/2027). | Monitorar o regime de ***Gamma Exposure* (GEX)** e o ponto de *Gamma Flip* em opções **0DTE** para calibrar execução e *hedges* de cauda; evitar risco de concentração em ativos sujeitos a penalidade de liquidez no **B3 CORE**. | Supervisionar o padrão **Cover-2**, *skin-in-the-game* e medidas anticíclicas (APC) das CCPs; coordenar migração **T+1** (CSDR/UK AST) e pilotos regulados de **RWA / DvP atômico** preservando *multilateral netting*. | Desenvolver motores de margem **CORE** (*close-out* + liquidez + piso de opções), calibradores SVI/SABR livres de arbitragem, motores XVA (CVA/MVA/SIMM) e sistemas de monitoramento intradiário de GEX e *circuit breakers*. |
| **Gestão de Investimentos, Opções, Hedge & Multi-Ativos (5.7)** | Calcular **MVHR ($h^* = \rho\sigma_S/\sigma_F$)** com ***Tailing the Hedge*** em *cross-hedges* de *commodities*/FX; evitar a armadilha de liquidez de ***Stack-and-Roll*** (Metallgesellschaft); casar risco de curva por **KRD** e estruturar *Zero-Cost Collars* e *Crack/Crush Spreads*. | Construir arquitetura **SAA + *Core-Satellite* / *Endowment* / *Portable Alpha*** integrando ações, crédito privado, FIIs/REITs, alternativos e 1%–5% cripto regulado; usar *Tail-Risk* (+Volga), rebalanceamento por bandas e eficiência tributária (incentivados, PGBL/VGBL, Lei nº 14.754/2023). | Monitorar risco de alavancagem oculta em *Private Credit*, *hedge funds* *Long/Short* e fundos *Portable Alpha*; supervisionar custódia qualificada de criptoativos/ETFs *spot*, transparência de *short interest* (BTC) e regras tributárias neutras. | Programar motores de **Gregas de 2ª/3ª ordem (Vanna/Volga/Charm/Speed/Color)**, robôs de ***Gamma Scalping***, *Variance Swaps* (log-contrato), *Dispersion Trading*, execução TCA (*Implementation Shortfall*) e otimização de *Beta/KRD Hedge*. |

---

## 5.10 Projeto Prático "Mãos-à-Obra": Motor Integrado de Portfólios, Renda Fixa, Black-Scholes, Risco, Clearing (B3 CORE / XVA / 0DTE GEX) e Gestão Multi-Ativos (Opções 2ª Ordem / Hedge / *Portable Alpha*) em Python

Para transformar cada equação deste capítulo em competência operacional auditável, construímos o script modular completo em:

- **Arquivo:** [`projetos_praticos/cap05_otimizacao_markowitz_black_scholes_var.py`](../projetos_praticos/cap05_otimizacao_markowitz_black_scholes_var.py)

### 5.10.1 Arquitetura do Código e Execução

O script foi projetado com arquitetura limpa em sete camadas desacopladas (dados + seis módulos quantitativos), **100% executável sem dependências externas obrigatórias** (implementação própria determinística de inversão Gauss-Jordan, decomposição de Cholesky, projeção exata no simplex de Duchi et al., função quantil de Acklam, Newton-Raphson com salvaguarda de bisseção, motor simplificado B3 CORE, integrador de XVA/CVA, simulador de GEX 0DTE, motor de Gregas de 2ª/3ª ordem e *Gamma Scalping*, otimizador de *Cross-Hedge* MVHR/*Beta Hedge* e simulador institucional *Endowment*/*Portable Alpha*) e com suporte opcional ao modo `--live` (que consulta a taxa Selic Meta via API pública do Banco Central SGS-432 e o preço de `BOVA11.SA` via Yahoo Finance Chart API, realizando *fallback* transparente para o modo offline calibrado caso o ambiente esteja sem rede):

```bash
# Execução determinística offline padrão (Notional = R$ 10 milhões, seed = 2026)
python projetos_praticos/cap05_otimizacao_markowitz_black_scholes_var.py

# Execução tentando coletar Selic (BCB) e BOVA11 ao vivo com fallback automático
python projetos_praticos/cap05_otimizacao_markowitz_black_scholes_var.py --live --notional 25000000
```

### 5.10.2 Walkthrough dos Resultados Numéricos e Interpretação Decisória

Abaixo sintetizamos os resultados exatos produzidos na execução padrão (`--seed 2026`, capital de R\$ 10.000.000,00, taxa livre de risco $r_f = 10{,}50\%$ a.a.) e extraímos as lições quantitativas de cada módulo:

#### Módulo 1 — Markowitz, Fronteira Eficiente e *Risk Parity* (5 Classes de Ativos)

Calibrando cinco classes institucionais representativas do alocador brasileiro (`IBOV`, `S&P 500 BRL`, `NTN-B Longa`, `CDI/LFT` e `Ouro/Dólar`, com matriz de covariância estritamente definida positiva validada por Cholesky):

| Portfólio | Retorno (% a.a.) | Volatilidade (% a.a.) | Índice de Sharpe | Razão de Diversificação | IBOV | S&P 500 | NTN-B Longa | CDI/LFT | Ouro/USD |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **GMVP (Long-Only)** | 10,84% | 2,18% | 0,156 | 1,18 | 0,3% | 0,6% | 0,6% | 97,4% | 1,2% |
| **Portfólio Tangente (Long-Only)** | 13,03% | 5,94% | **0,425** | 1,80 | 12,9% | 7,9% | 21,3% | 40,5% | 17,4% |
| ***Risk Parity* (ERC)** | 11,99% | 3,67% | 0,407 | **1,90** | 5,7% | 6,0% | 11,0% | 66,5% | 10,8% |

**Insight Quantitativo Fundamental:** Observe o contraste na decomposição de risco! No **Portfólio Tangente**, embora `IBOV` (12,9%) e `NTN-B Longa` (21,3%) representem apenas 34,2% do capital financeiro, eles concentram **63,6% de toda a variância da carteira** (35,81% + 27,81%), enquanto `CDI/LFT` com 40,5% do capital contribui com apenas 4,03% do risco. Já no algoritmo iterativo de ***Risk Parity* (ERC)**, todas as cinco classes convergem com precisão numérica exata para **20,00% de contribuição marginal de risco cada**, elevando a razão de diversificação para **1,90** sem precisar adivinhar um único retorno esperado $\mu_i$.

#### Módulo 2 — Curva Nelson-Siegel, *Duration*, DV01 e Convexidade em NTN-B

Com os parâmetros nominais $\beta_0 = 12{,}80\%$, $\beta_1 = -2{,}05\%$, $\beta_2 = +1{,}85\%$ e $\lambda = 2{,}40$ anos, a curva *spot* eleva-se suavemente de **11,12%** (0,5 ano) até **12,78%** (30 anos), enquanto a taxa *forward* instantânea atinge pico de **13,02%** no vértice de 5 anos (refletindo a "barriga" de curvatura positiva $\beta_2 > 0$).

Na análise de uma **NTN-B de 15 anos** (cupom real de 6,00% a.a., VNA = R\$ 4.450,00, YTM = IPCA + 6,60% a.a.):
- **PU Base:** R\$ 4.204,13 | ***Duration* de Macaulay:** 9,9915 anos | ***Duration* Modificada:** 9,3729 anos | **Convexidade:** 121,08 | **DV01:** R\$ 937,29 por R\$ 1 milhão.
- **Choque de Estresse de +200 bps (IPCA+6,60% $\to$ IPCA+8,60%):**
  - Variação **Exata** de Marcação a Mercado: **-16,54%** (PU cai para R\$ 3.508,57).
  - Aproximação de **1ª Ordem** ($-D_{\text{mod}}\Delta y$): **-18,75%** $\to$ **erro de -220,1 bps** (superestima a queda por ignorar a curvatura).
  - Aproximação de **2ª Ordem** ($-D_{\text{mod}}\Delta y + \frac{1}{2}C(\Delta y)^2$): **-16,32%** $\to$ erro despenca em **10x**, para apenas **+22,0 bps**.
- **Choque Simétrico de -200 bps (IPCA+6,60% $\to$ IPCA+4,60%):** O preço salta **+21,43%** (PU vai a R\$ 5.104,93) contra uma queda de apenas -16,54% na alta de juros — uma **assimetria favorável pura de +489 bps** gerada exclusivamente pela convexidade positiva do título longo.

#### Módulo 3 — Black-Scholes-Merton, Paridade Put-Call, *Skew* e Monte Carlo de *Delta-Hedging*

Para uma opção europeia ATM sobre proxy de ETF de ações (`BOVA11`, $S_0 = K = \text{R\$ } 130{,}00$, $T = 63$ d.u., $r = 9{,}98\%$ contínuo, $q = 2{,}50\%$, $\sigma = 24{,}0\%$):
- **Call:** R\$ 7,3953 ($\Delta = +0{,}5818$, $\Gamma = 0{,}02483$, $\mathcal{V}_{1\%} = 0{,}2518$, $\Theta_{\text{dia}} = -0{,}0675$).
- **Put:** R\$ 5,0005 ($\Delta = -0{,}4119$, $\Gamma = 0{,}02483$, $\mathcal{V}_{1\%} = 0{,}2518$, $\Theta_{\text{dia}} = -0{,}0301$).
- **Verificação da Paridade Put-Call:** $(C - P) = 2{,}394843 = S_0 e^{-qT} - K e^{-rT}$, com erro de ponto flutuante de **$1{,}42 \times 10^{-14}$**.
- **Solver de Volatilidade Implícita (Newton-Raphson):** Recupera com exatidão de 4 casas decimais um *volatility skew* realista (31,50% na Put OTM de *strike* R\$ 110,50 até 21,80% na Call OTM de *strike* R\$ 143,00) em apenas **3 a 5 iterações**.
- **Simulação Monte Carlo de *Delta-Hedging* (200 trajetórias, *Short* 10.000 Calls ATM, prêmio total R\$ 78.777,63):**
  - **Rebalanceamento Diário ($\sigma_{\text{real}} = \sigma_{\text{impl}} = 24\%$):** P&L médio praticamente nulo (+R\$ 568,52), desvio-padrão do erro de replicação = **R\$ 6.167,07** (7,83% do prêmio).
  - **Rebalanceamento Semanal ($\sigma_{\text{real}} = \sigma_{\text{impl}} = 24\%$):** O desvio-padrão do erro salta para **R\$ 13.783,57** (17,50% do prêmio) — exatamente **$2{,}235\times$ maior**, confirmando a lei teórica de escalonamento $\sqrt{\Delta t_{\text{sem}}/\Delta t_{\text{dia}}} = \sqrt{5} \approx 2{,}236$!
  - **Choque de Volatilidade Realizada ($\sigma_{\text{real}} = 34\% > \sigma_{\text{impl}} = 24\%$):** Mesmo rebalanceando todos os dias, a posição *Short Gamma* sofre um **prejuízo médio sistemático de -R\$ 24.140,55** (-30,6% do prêmio coletado), validando numericamente a equação do *trade-off* Gamma-Theta da Seção 5.4.4.

#### Módulo 4 — Motor de Risco: VaR 99%, Cornish-Fisher e *Expected Shortfall* sob Caudas Pesadas

Auditando o Portfólio Tangente (R\$ 10 milhões) ao longo de 2.520 dias úteis (10 anos) sob distribuição Normal Multivariada versus distribuição com Caudas Pesadas (*Student-t* $\nu = 4$ + choques sistêmicos raros de correlação sincronizada):

| Métrica de Risco (Horizonte = 1 dia útil) | Cenário Normal (Gaussiano) | Caudas Pesadas (*Student-t* + Crises) |
| :--- | :---: | :---: |
| Volatilidade Diária | 0,369% | 0,406% |
| Assimetria (*Skewness*) / Excesso de Curtose | +0,063 / -0,176 | **-0,445 / +5,438** |
| **VaR 99% Paramétrico (Delta-Normal)** | 0,806% (R\$ 80.600) | 0,902% (**R\$ 90.196**) |
| **VaR 99% Histórico (Empírico)** | 0,756% | 1,221% |
| **VaR 99% Cornish-Fisher (Ajustado)** | 0,773% | **1,520%** |
| ***Expected Shortfall* 99% Histórico (CVaR)** | 0,863% (R\$ 86.254) | **1,650% (R\$ 164.951)** |
| ***Expected Shortfall* 97,5% (Padrão FRTB)** | 0,772% | **1,251%** |
| Razão de Severidade ($\text{ES}_{99}/\text{VaR}_{99}$) | 1,14x | **1,35x** |
| Violações do VaR Normal (Esperado = 25,2 dias) | 17 (Zona Verde) | **50 (Zona Vermelha / Reprovado)** |

**Conclusão do Módulo 4:** Em um mundo com caudas pesadas realistas (excesso de curtose $+5{,}44$ e assimetria negativa $-0{,}45$), o VaR 99% Paramétrico Delta-Normal (R\$ 90.196) **subestima em 82,9% a perda média real nos dias extremos medida pelo *Expected Shortfall* 99% (R\$ 164.951)** e sofre **50 violações** (quase o dobro do esperado estatisticamente). Essa demonstração numérica confirma por que a fronteira da regulação prudencial sob **Basileia III Finalizada / FRTB** abandonou o VaR gaussiano como métrica soberana de solvência.

#### Módulo 5 — Motor de Clearing (B3 CORE Simplificado), Precificação de XVA/CVA e Simulador de *Gamma Exposure* (0DTE GEX)

O quinto módulo traduz em números auditáveis a operação interna de uma bolsa e *clearinghouse* moderna:

1. **Margem B3 CORE Simplificada vs. VaR/SPAN Ingênuo (Carteira Multiativo com Concentração e Opção *Deep-OTM*):**
   - **Carteira avaliada:** Long `PETR4` (R\$ 12 mi, ADV R\$ 1,5 bi $\to$ $H = 2$ d.u.), Long `MIDC3` concentrada (R\$ 18 mi, ADV R\$ 30 mi $\to$ **$H = 4$ d.u.**), Short Futuro `IND` (-R\$ 14 mi, $H = 2$ d.u.) e Short 600.000 Puts *Deep-OTM* sobre `BOVA11` ($K = \text{R\$ } 104{,}00$, -20% OTM, $T = 15$ d.u., $H = 3$ d.u.).
   - **Margem VaR 99% / SPAN Ingênuo (sem liquidez nem piso):** apenas **R\$ 1.646.491**.
   - **Decomposição CORE (Ciclo T+2):** Risco de Mercado em Estresse (*Full Revaluation*) = **R\$ 4.979.397** + **Piso Mínimo Reforçado de Opções (Manual Câmara B3 Cap. 7)** = **+R\$ 1.469.928** + **Penalidade de Liquidez (*Close-Out* / ADV)** = **+R\$ 1.207.156** (dos quais **R\$ 1.025.485**, ou 85%, vêm exclusivamente da posição concentrada em `MIDC3`!) + **Risco de Fluxo de Caixa (T+2)** = **+R\$ 606.698** $\implies$ **Margem Total CORE (T+2) = R\$ 8.263.178** (**5,02x** o VaR ingênuo!).
   - **Impacto da Migração para T+1:** O encurtamento do ciclo de liquidação corta o risco de fluxo de caixa em exatamente **29,3%** ($1 - 1/\sqrt{2}$), reduzindo a chamada total para **R\$ 8.085.481** (alívio de **R\$ 177.698** / -2,15% na margem total).
   - **Custo de Colateral (*Haircuts* & *Wrong-Way Risk*):** Para cobrir R\$ 8.085.481 de margem, depositar **LFT** (*haircut* 1,5%) exige **R\$ 8.208.610** (apenas R\$ 123.129 imobilizados em excesso); **NTN-B Longa** (9,5%) exige **R\$ 8.934.233**; **Ações Blue-Chip** (25,0%) exigem **R\$ 10.780.641**; e **Ações Correlacionadas com penalidade WWR** (35,0%) exigem **R\$ 12.439.201** (+R\$ 4.353.720 de capital preso!).

2. **Motor de XVA (CVA, BCVA e FVA/MVA para Derivativo OTC de 5 Anos | Notional R\$ 100 milhões | LGD = 60%):**

| Estrutura OTC / Contraparte | Pico $EE$ (R\$) | CVA (R\$) | BCVA (R\$) | FVA / MVA (R\$) | Custo XVA (bps/ano) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **IRS 5y Sem CSA — Banco AAA (45 bps)** | R\$ 3.173.103 | R\$ 37.720 | -R\$ 62.554 | R\$ 79.781 | **3,06 bps** |
| **IRS 5y Sem CSA — Banco BBB- (260 bps)** | R\$ 3.173.103 | R\$ 203.334 | R\$ 108.940 | R\$ 75.103 | **7,25 bps** |
| **IRS 5y COM CSA (MPOR = 10 d.u.) — BBB-** | R\$ 698.353 | **R\$ 36.272** | R\$ 19.434 | R\$ 78.123 | **2,98 bps** |
| **Cross-Currency Swap 5y Sem CSA — BBB-** | **R\$ 14.351.965** | **R\$ 821.974** | R\$ 440.388 | R\$ 303.602 | **29,32 bps** |

   - **Insight Decisório de Tesouraria:** Migrar o IRS BBB- para **CSA bilateral** (MPOR de 10 dias úteis) derruba o CVA em **82,2%** (de R\$ 203.334 para R\$ 36.272), substituindo risco de crédito por custo de financiamento de margem inicial (**MVA = R\$ 78.123**). Já no *Cross-Currency Swap* sem colateral, a troca de principal no vencimento eleva o pico de exposição $EE$ em **4,5x** e quadruplica o CVA para **R\$ 821.974** (29,32 bps/ano em XVA!).

3. **Simulador de *Gamma Exposure* (GEX) de Opções 0DTE (Índice Ref. 5.500 pts | $T = 4\text{h}$ até o fechamento):**
   - **Ponto Crítico de *Gamma Flip* ($\text{GEX} = 0$):** localizado numericamente em **5.495,48 pontos**.
   - **Acima do *Gamma Flip* (Spot = 5.550 pts — Regime de GEX Positivo):** $\text{GEX} = \mathbf{+\text{US\$ } 3.548{,}9\text{ mi / 1\%}}$. Diante de uma queda súbita de -1%, o *delta-hedging* mecânico obriga os *market makers* a **COMPRAR US\$ 3.548,9 milhões**, reduzindo o impacto efetivo da volatilidade para um fator de **0,65x** (efeito amortecedor / *pinning*).
   - **Abaixo do *Gamma Flip* (Spot = 5.425 pts — Regime de GEX Negativo):** $\text{GEX} = \mathbf{-\text{US\$ } 2.984{,}7\text{ mi / 1\%}}$. Diante de exatamente a mesma queda de -1%, os *market makers* são forçados a **VENDER US\$ 2.984,7 milhões** na baixa, amplificando o movimento de mercado por um fator de **1,85x** e criando a mecânica endógena de *flash crash* intradiário.

#### Módulo 6 — Estratégias de Opções (Gregas de 2ª Ordem & *Gamma Scalping*), Hedge Multi-Ativos (MVHR/*Beta Hedge*) e Alocação Institucional (*Endowment* & *Portable Alpha*)

O sexto módulo consolida em números auditáveis (com todas as cinco Gregas de 2ª/3ª ordem — **Vanna, Volga, Charm, Speed e Color** — validadas contra diferenças finitas com precisão $< 10^{-7}$) o arsenal operacional do CIO e da mesa institucional:

1. **Comparador de 6 Estratégias de Opções com *Skew* e Gregas de 2ª Ordem (`BOVA11` proxy, $S_0 = \text{R\$ } 130{,}00$, $T = 63$ d.u., $\sigma_{\text{ATM}} = 24\%$):**

| Estratégia | Custo Op. (R\$) | $\Delta$ | $\Gamma$ | $\mathcal{V}_{1\%}$ | $\Theta$/dia | $\text{Vanna}_{1\%}$ | $\text{Volga}_{1\%}$ | P&L `-20%` | P&L `-10%` | P&L `0%` | P&L `+10%` | P&L `+20%` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| ***Covered Call*** (`+S / -C140`) | -2,74 | +0,685 | -0,0249 | -0,230 | +0,0510 | -0,0095 | -0,0029 | -23,26 | -10,26 | +2,74 | +13,14 | +13,14 |
| ***Zero-Cost Collar*** (`+S / +P117 / -C144,4`) | **0,00** | +0,613 | -0,0077 | -0,032 | +0,0122 | -0,0196 | -0,0013 | **-13,00** | -13,00 | 0,00 | +13,00 | +14,42 |
| ***Bull Call Spread*** (`+C130 / -C146`) | +5,96 | +0,384 | +0,0046 | +0,072 | -0,0303 | -0,0141 | -0,0067 | -5,96 | -5,96 | -5,96 | +7,04 | +9,64 |
| ***Iron Condor*** (`110/118/142/150`) | -2,46 | -0,070 | -0,0143 | -0,143 | +0,0278 | +0,0029 | +0,0065 | -5,34 | +1,16 | **+2,46** | +1,16 | -5,34 |
| ***Long Straddle*** (`+C130 / +P130`) | +12,40 | +0,170 | **+0,0497** | **+0,504** | -0,0976 | -0,0031 | +0,0004 | **+13,60** | +0,60 | -12,40 | +0,60 | **+13,60** |
| ***Tail-Risk Put Backspread*** (`-P124 / +3 P112`) | **+0,26** | -0,057 | +0,0095 | +0,149 | -0,0386 | -0,0144 | **+0,0140** | **+3,64** | -6,76 | -0,26 | -0,26 | -0,26 |

   - **Insight de Mesa Institucional:** Observe o ***Tail-Risk Put Backspread***: por apenas **R\$ 0,26** de desembolso líquido, exibe a **maior Volga positiva da tabela (`+0,0140`)** combinada com **Vanna negativa (`-0,0144`)** — em um choque de -20% com salto de volatilidade, seu *payoff* explode para **+R\$ 3,64** ($14\times$ o desembolso inicial), enquanto o ***Zero-Cost Collar*** (cuja Call OTM foi resolvida exatamente em R\$ 144,4 via bisseção sobre o *skew*) limita a perda a exatos **-10% (-R\$ 13,00)** sem gastar um centavo de prêmio líquido.

2. **Simulação Monte Carlo de *Gamma Scalping* (Long 10.000 *Straddles* ATM | Custo = R\$ 123.959 | $\sigma_{\text{imp}} = 24\%$ | 200 trajetórias):**
   - **Regime Calmo ($\sigma_{\text{real}} = 16\% < 24\%$):** P&L Real = **-R\$ 41.617** (Teórico = -R\$ 39.785 | ROI = **-33,57%** — sangria de *Theta*).
   - **Regime Neutro ($\sigma_{\text{real}} = 24\% = 24\%$):** P&L Real = **-R\$ 2.705** (Teórico = R\$ 0 | ROI = **-2,18%** — erro residual de discretização diária).
   - **Regime Turbulento ($\sigma_{\text{real}} = 34\% > 24\%$):** P&L Real = **+R\$ 45.455** (Teórico = +R\$ 50.309 | ROI = **+36,67%** — captura pura de variância realizada acima da implícita).

3. **Otimizador de Hedge Multi-Ativos (MVHR + *Tailing* e *Beta Hedge* com Futuros `IND`/`WIN`):**
   - ***Cross-Hedge* Corporativo (500.000 bbl de QAV a US\$ 98/bbl = US\$ 49 mi vs. Futuro Brent a US\$ 84/bbl $\times$ 1.000 = US\$ 84.000 | $\rho = 0{,}88$):** $h^* = \mathbf{1{,}0057}$, eficiência teórica $R^2 = \mathbf{77{,}44\%}$ (redução de volatilidade de **-52,5%**). O hedge ingênuo 1:1 compraria 500 contratos; o MVHR ajustado por valor financeiro exige 586,7 contratos e, após ***Tailing the Hedge*** ($e^{-rT} = 0{,}9778$), converge para **574 contratos**. Em teste empírico de 252 dias úteis, a volatilidade anualizada do P&L despenca de **US\$ 13.796.275** (sem hedge) e **US\$ 6.904.503** (ingênuo 1:1) para **US\$ 6.582.817** ($R^2$ empírico = **77,2%**).
   - ***Beta Hedge* de Carteira de Ações (R\$ 50 milhões | $\beta = 1{,}25$ | Futuro `IND` = 132.000 pts) sob choque de -15% no IBOV com +1,5% de *alpha* idiossincrático:**
     - **Beta-Neutral ($\beta^* = 0{,}00$):** Vender **473 `IND` + 2 `WIN`** ($\beta_{\text{efet}} = 0{,}0002$). As ações perdem **-R\$ 8.625.000**, os futuros rendem **+R\$ 9.373.320**, e o portfólio encerra com lucro líquido de **+R\$ 748.320 (+1,50%)** — isolando com precisão cirúrgica o *alpha* puro da equipe de análise!
     - **Redução Tática ($\beta^* = 0{,}50$):** Vender **284 `IND`** $\to$ P&L líquido de **-R\$ 3.001.800 (-6,00%)** em vez de -17,25%.
     - **Alavancagem Tática ($\beta^* = 1{,}50$):** Comprar **94 `IND` + 3 `WIN`** $\to$ P&L líquido de **-R\$ 10.498.080 (-21,00%)**.

4. **Simulador de Alocação Institucional Multi-Ativos (Média Monte Carlo — 40 trajetórias $\times$ 10 Anos com Choques Macro):**

| Arquitetura de Portfólio | CAGR (% a.a.) | Volatilidade (% a.a.) | Índice de Sharpe | *Sortino Ratio* | *Max Drawdown* | *Calmar Ratio* | Múltiplo (10 anos) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **60/40 Clássico (Ações/RF)** | 13,95% | 13,19% | 0,260 | 0,378 | -18,95% | 0,85 | 4,11x |
| ***Endowment* Institucional (Swensen)** | 15,94% | **9,83%** | **0,554** | **0,804** | **-12,30%** | **1,45** | 4,64x |
| ***Portable Alpha* (60/40 + MN)** | **17,67%** | 14,36% | 0,499 | 0,723 | -19,94% | 0,99 | **5,71x** |

   - **Insight Decisório de Alocação:** Frente ao 60/40 clássico, o **Modelo *Endowment* (Swensen)** corta a volatilidade em **-25,5%** (de 13,19% para 9,83%) e o *Maximum Drawdown* em um terço (para -12,30%), **mais que dobrando o Índice de Sharpe (0,554 vs. 0,260)** e elevando o *Calmar Ratio* para **1,45**. Já a arquitetura ***Portable Alpha*** eleva o CAGR em **+372 bps/ano** (para **17,67% a.a.**), multiplicando o capital inicial por **5,71x** em 10 anos (vs. 4,11x do 60/40) com Sharpe quase dobrado (0,499) — comprovando matematicamente o poder de desacoplar *Beta* líquido de *Alpha* puro.

**Conclusão Final do Laboratório Computacional:** Dos pesos *Risk Parity* à convexidade de NTN-Bs, do *delta-hedging* de opções ao *Expected Shortfall* de caudas pesadas, do motor **B3 CORE / XVA / 0DTE GEX** às **Gregas de 2ª Ordem, *Gamma Scalping*, MVHR/*Beta Hedge* e *Portable Alpha***, a gestão financeira de classe mundial prova-se na integração disciplinada entre **matemática rigorosa, domínio operacional multi-ativos, infraestrutura de mercado e governança anticíclica**.

---

## 5.11 Demonstrações Formais (Apêndice Matemático do Capítulo)

As cinco demonstrações a seguir estabelecem, em nível de rigor de pós-graduação em Análise Real, Otimização Convexa, Cálculo Estocástico de Itô e Teoria da Medida, os pilares matemáticos que sustentam todo o Capítulo 5 — sem omitir hipóteses de regularidade nem passagens algébricas essenciais.

---

### Teorema 5.1 — Fronteira Eficiente de Markowitz, GMVP, Portfólio Tangente e Derivação do CAPM

**Enunciado (Teorema 5.1).** Considere um mercado com $N \ge 2$ ativos arriscados de vetor de retornos aleatórios $\mathbf{R} \in L^2(\Omega, \mathcal{F}, \mathbb{P})^N$, vetor de retornos esperados $\boldsymbol{\mu} = \mathbb{E}[\mathbf{R}] \in \mathbb{R}^N$ e matriz de covariâncias $\Sigma = \text{Cov}(\mathbf{R}) \in \mathbb{R}^{N \times N}$. Defina os escalares:

$$A := \boldsymbol{\mu}^\top \Sigma^{-1} \boldsymbol{\mu}, \qquad B := \mathbf{1}^\top \Sigma^{-1} \boldsymbol{\mu}, \qquad C := \mathbf{1}^\top \Sigma^{-1} \mathbf{1}, \qquad D := AC - B^2$$

Então:
1. Para todo retorno-alvo $\mu_p \in \mathbb{R}$, o problema de variância mínima $\min_{\mathbf{w} \in \mathbb{R}^N} \frac{1}{2}\mathbf{w}^\top \Sigma \mathbf{w}$ sujeito a $\mathbf{w}^\top \boldsymbol{\mu} = \mu_p$ e $\mathbf{w}^\top \mathbf{1} = 1$ admite solução global única em forma fechada:
   $$\mathbf{w}^*(\mu_p) = \frac{C\mu_p - B}{D}\Sigma^{-1}\boldsymbol{\mu} + \frac{A - B\mu_p}{D}\Sigma^{-1}\mathbf{1}$$
2. A fronteira de variância mínima no plano $(\sigma_p, \mu_p)$ é a hipérbole canônica:
   $$\frac{\sigma_p^2}{1/C} - \frac{(\mu_p - B/C)^2}{D/C^2} = 1$$
   cujo vértice é o **Portfólio de Mínima Variância Global (GMVP)** $\mathbf{w}_{\text{GMVP}} = \frac{\Sigma^{-1}\mathbf{1}}{\mathbf{1}^\top\Sigma^{-1}\mathbf{1}}$, com $\mu_{\text{GMVP}} = \frac{B}{C}$ e $\sigma_{\text{GMVP}} = \frac{1}{\sqrt{C}}$.
3. Existindo um ativo livre de risco com taxa $R_f < \mu_{\text{GMVP}}$, o único portfólio arriscado que maximiza o Índice de Sharpe é o **Portfólio Tangente**:
   $$\mathbf{w}_{\text{tan}} = \frac{\Sigma^{-1}(\boldsymbol{\mu} - R_f\mathbf{1})}{\mathbf{1}^\top \Sigma^{-1}(\boldsymbol{\mu} - R_f\mathbf{1})}$$
4. Em equilíbrio de mercado ($\mathbf{w}_{\text{tan}} = \mathbf{w}_M$), todo ativo $i \in \{1, \dots, N\}$ satisfaz a ***Security Market Line* (CAPM)**:
   $$\mathbb{E}[R_i] - R_f = \beta_i\left(\mathbb{E}[R_M] - R_f\right), \qquad \text{onde } \beta_i := \frac{\text{Cov}(R_i, R_M)}{\text{Var}(R_M)}$$

**Hipóteses.**
- *(H1)* $\Sigma$ é simétrica e estritamente definida positiva ($\Sigma = \Sigma^\top \succ 0$), garantindo que $\Sigma^{-1}$ existe e é também simétrica definida positiva ($\Sigma^{-1} \succ 0$).
- *(H2)* Não colinearidade: $\boldsymbol{\mu} \notin \text{span}(\mathbf{1})$ (nem todos os ativos têm o mesmo retorno esperado).
- *(H3)* Mercado sem fricções e sem restrição de venda a descoberto ($\mathbf{w} \in \mathbb{R}^N$).
- *(H4)* Para os itens 3 e 4: taxa livre de risco $R_f < \mu_{\text{GMVP}} = B/C$; para o item 4, expectativas homogêneas e condição de limpeza de mercado ($\mathbf{w}_{\text{tan}} = \mathbf{w}_M$).

**Demonstração.**

*Passo 1 — Positividade estrita de $C$ e $D$.* Como $\Sigma^{-1} \succ 0$ e $\mathbf{1} \neq \mathbf{0}$, segue imediatamente que $C = \mathbf{1}^\top \Sigma^{-1} \mathbf{1} > 0$. Defina o produto interno $\langle \mathbf{u}, \mathbf{v} \rangle_{\Sigma^{-1}} := \mathbf{u}^\top \Sigma^{-1} \mathbf{v}$ em $\mathbb{R}^N$. Pela desigualdade de Cauchy–Schwarz estrita (uma vez que $\boldsymbol{\mu}$ e $\mathbf{1}$ são linearmente independentes por *(H2)*):

$$B^2 = \langle \mathbf{1}, \boldsymbol{\mu} \rangle_{\Sigma^{-1}}^2 < \langle \mathbf{1}, \mathbf{1} \rangle_{\Sigma^{-1}}\langle \boldsymbol{\mu}, \boldsymbol{\mu} \rangle_{\Sigma^{-1}} = AC \implies D = AC - B^2 > 0$$

*Passo 2 — Otimização via Multiplicadores de Lagrange.* A função objetivo $f(\mathbf{w}) = \frac{1}{2}\mathbf{w}^\top \Sigma \mathbf{w}$ possui Hessiana $\nabla^2 f(\mathbf{w}) = \Sigma \succ 0$, sendo estritamente convexa sobre o conjunto viável afim $\mathcal{C} = \{\mathbf{w} \in \mathbb{R}^N : \mathbf{w}^\top \boldsymbol{\mu} = \mu_p,\; \mathbf{w}^\top \mathbf{1} = 1\}$. Logo, as condições de primeira ordem (KKT/Lagrange) são necessárias e suficientes para o mínimo global único. Formando o Lagrangiano:

$$\mathcal{L}(\mathbf{w}, \lambda_1, \lambda_2) = \frac{1}{2}\mathbf{w}^\top \Sigma \mathbf{w} - \lambda_1(\mathbf{w}^\top \boldsymbol{\mu} - \mu_p) - \lambda_2(\mathbf{w}^\top \mathbf{1} - 1)$$

Igualando o gradiente em relação a $\mathbf{w}$ a zero:

$$\nabla_{\mathbf{w}}\mathcal{L} = \Sigma \mathbf{w}^* - \lambda_1 \boldsymbol{\mu} - \lambda_2 \mathbf{1} = \mathbf{0} \implies \mathbf{w}^* = \lambda_1 \Sigma^{-1}\boldsymbol{\mu} + \lambda_2 \Sigma^{-1}\mathbf{1}$$

Impondo as duas restrições lineares:

$$\begin{aligned}
\boldsymbol{\mu}^\top \mathbf{w}^* &= \lambda_1 (\boldsymbol{\mu}^\top \Sigma^{-1} \boldsymbol{\mu}) + \lambda_2 (\boldsymbol{\mu}^\top \Sigma^{-1} \mathbf{1}) = \lambda_1 A + \lambda_2 B = \mu_p \\
\mathbf{1}^\top \mathbf{w}^* &= \lambda_1 (\mathbf{1}^\top \Sigma^{-1} \boldsymbol{\mu}) + \lambda_2 (\mathbf{1}^\top \Sigma^{-1} \mathbf{1}) = \lambda_1 B + \lambda_2 C = 1
\end{aligned}$$

Em forma matricial, $\begin{pmatrix} A & B \\ B & C \end{pmatrix}\begin{pmatrix} \lambda_1 \\ \lambda_2 \end{pmatrix} = \begin{pmatrix} \mu_p \\ 1 \end{pmatrix}$. Como o determinante da matriz é $D = AC - B^2 > 0$, invertendo o sistema $2 \times 2$:

$$\begin{pmatrix} \lambda_1 \\ \lambda_2 \end{pmatrix} = \frac{1}{D}\begin{pmatrix} C & -B \\ -B & A \end{pmatrix}\begin{pmatrix} \mu_p \\ 1 \end{pmatrix} \implies \lambda_1 = \frac{C\mu_p - B}{D}, \qquad \lambda_2 = \frac{A - B\mu_p}{D}$$

Substituindo $\lambda_1$ e $\lambda_2$ em $\mathbf{w}^*$, obtém-se exatamente a fórmula fechada do item 1:

$$\mathbf{w}^*(\mu_p) = \frac{C\mu_p - B}{D}\Sigma^{-1}\boldsymbol{\mu} + \frac{A - B\mu_p}{D}\Sigma^{-1}\mathbf{1}$$

*Passo 3 — Geometria hiperbólica e GMVP.* A variância mínima correspondente a $\mu_p$ é:

$$\sigma_p^2 = (\mathbf{w}^*)^\top \Sigma \mathbf{w}^* = (\mathbf{w}^*)^\top (\lambda_1 \boldsymbol{\mu} + \lambda_2 \mathbf{1}) = \lambda_1 (\mathbf{w}^*)^\top \boldsymbol{\mu} + \lambda_2 (\mathbf{w}^*)^\top \mathbf{1} = \lambda_1 \mu_p + \lambda_2$$

Substituindo $\lambda_1$ e $\lambda_2$:

$$\sigma_p^2 = \frac{C\mu_p^2 - B\mu_p + A - B\mu_p}{D} = \frac{C\mu_p^2 - 2B\mu_p + A}{D}$$

Completando o quadrado no numerador:

$$C\mu_p^2 - 2B\mu_p + A = C\left(\mu_p - \frac{B}{C}\right)^2 + A - \frac{B^2}{C} = C\left(\mu_p - \frac{B}{C}\right)^2 + \frac{AC - B^2}{C} = C\left(\mu_p - \frac{B}{C}\right)^2 + \frac{D}{C}$$

Dividindo por $D > 0$:

$$\sigma_p^2 = \frac{1}{C} + \frac{C}{D}\left(\mu_p - \frac{B}{C}\right)^2 \iff \frac{\sigma_p^2}{1/C} - \frac{(\mu_p - B/C)^2}{D/C^2} = 1$$

Logo, a fronteira de variância mínima no plano $(\sigma_p, \mu_p)$ (com $\sigma_p > 0$) é o ramo direito de uma **hipérbole** com assíntotas $\mu_p = \frac{B}{C} \pm \sqrt{\frac{D}{C}}\,\sigma_p$. O mínimo global de $\sigma_p^2$ em relação a $\mu_p$ ocorre unicamente quando o termo quadrático se anula, isto é, em $\mu_{\text{GMVP}} = \frac{B}{C}$, produzindo $\sigma_{\text{GMVP}} = \frac{1}{\sqrt{C}}$, $\lambda_1 = 0$, $\lambda_2 = \frac{A - B^2/C}{D} = \frac{D/C}{D} = \frac{1}{C}$ e:

$$\mathbf{w}_{\text{GMVP}} = \mathbf{w}^*\!\left(\frac{B}{C}\right) = \frac{1}{C}\Sigma^{-1}\mathbf{1} = \frac{\Sigma^{-1}\mathbf{1}}{\mathbf{1}^\top \Sigma^{-1}\mathbf{1}}$$

*Passo 4 — Portfólio Tangente (Máximo Índice de Sharpe).* Buscamos maximizar o Índice de Sharpe $S(\mathbf{w}) = \frac{\mathbf{w}^\top(\boldsymbol{\mu} - R_f\mathbf{1})}{\sqrt{\mathbf{w}^\top \Sigma \mathbf{w}}}$ sobre o semiespaço de excesso de retorno positivo $\{\mathbf{w} \in \mathbb{R}^N : \mathbf{w}^\top \mathbf{1} = 1,\; \mathbf{w}^\top(\boldsymbol{\mu} - R_f\mathbf{1}) > 0\}$. Escrevendo $\mathbf{v} = \Sigma^{1/2}\mathbf{w}$ e $\mathbf{e} = \Sigma^{-1/2}(\boldsymbol{\mu} - R_f\mathbf{1})$ (bem definidos pois $\Sigma \succ 0$), a desigualdade de Cauchy–Schwarz fornece um limitante superior global exato:

$$S(\mathbf{w}) = \frac{\langle \Sigma^{1/2}\mathbf{w},\; \Sigma^{-1/2}(\boldsymbol{\mu} - R_f\mathbf{1}) \rangle}{\|\Sigma^{1/2}\mathbf{w}\|_2} \le \|\Sigma^{-1/2}(\boldsymbol{\mu} - R_f\mathbf{1})\|_2 = \sqrt{(\boldsymbol{\mu} - R_f\mathbf{1})^\top \Sigma^{-1}(\boldsymbol{\mu} - R_f\mathbf{1})}$$

A igualdade é atingida se, e somente se, $\Sigma^{1/2}\mathbf{w} = \gamma\,\Sigma^{-1/2}(\boldsymbol{\mu} - R_f\mathbf{1})$ para algum escalar $\gamma > 0$, isto é, $\mathbf{w}_{\text{tan}} = \gamma\,\Sigma^{-1}(\boldsymbol{\mu} - R_f\mathbf{1})$. Impondo $\mathbf{1}^\top \mathbf{w}_{\text{tan}} = 1$:

$$\gamma\,\mathbf{1}^\top \Sigma^{-1}(\boldsymbol{\mu} - R_f\mathbf{1}) = 1$$

Pela hipótese *(H4)*, o denominador vale $\mathbf{1}^\top \Sigma^{-1}(\boldsymbol{\mu} - R_f\mathbf{1}) = B - C R_f = C(\mu_{\text{GMVP}} - R_f) > 0$, logo $\gamma = \left[\mathbf{1}^\top \Sigma^{-1}(\boldsymbol{\mu} - R_f\mathbf{1})\right]^{-1} > 0$ está bem definido e produz o único maximizador global:

$$\mathbf{w}_{\text{tan}} = \frac{\Sigma^{-1}(\boldsymbol{\mu} - R_f\mathbf{1})}{\mathbf{1}^\top \Sigma^{-1}(\boldsymbol{\mu} - R_f\mathbf{1})}$$

*Passo 5 — Derivação da Security Market Line (CAPM) diretamente da CPO do Portfólio Tangente.* A condição de primeira ordem $\nabla S(\mathbf{w}_{\text{tan}}) = \mathbf{0}$ (equivalente à relação de proporcionalidade acima) escreve-se diretamente como:

$$\frac{(\boldsymbol{\mu} - R_f\mathbf{1})\,\sigma_{\text{tan}} - (\mu_{\text{tan}} - R_f)\,\frac{\Sigma \mathbf{w}_{\text{tan}}}{\sigma_{\text{tan}}}}{\sigma_{\text{tan}}^2} = \mathbf{0} \iff \boldsymbol{\mu} - R_f\mathbf{1} = \frac{\mu_{\text{tan}} - R_f}{\sigma_{\text{tan}}^2}\,\Sigma \mathbf{w}_{\text{tan}}$$

Sob a condição de equilíbrio *(H4)* ($\mathbf{w}_{\text{tan}} = \mathbf{w}_M$, logo $\mu_{\text{tan}} = \mathbb{E}[R_M]$ e $\sigma_{\text{tan}}^2 = \text{Var}(R_M)$), a $i$-ésima coordenada do vetor $\Sigma \mathbf{w}_M$ é exatamente a covariância do ativo $i$ com o portfólio de mercado:

$$(\Sigma \mathbf{w}_M)_i = \sum_{j=1}^{N} \text{Cov}(R_i, R_j)\,w_{M,j} = \text{Cov}\!\left(R_i,\; \sum_{j=1}^{N} w_{M,j} R_j\right) = \text{Cov}(R_i, R_M)$$

Substituindo na $i$-ésima equação da CPO obtém-se, para todo $i \in \{1, \dots, N\}$:

$$\mathbb{E}[R_i] - R_f = \frac{\mathbb{E}[R_M] - R_f}{\text{Var}(R_M)}\,\text{Cov}(R_i, R_M) = \beta_i\left(\mathbb{E}[R_M] - R_f\right) \qquad \blacksquare$$

**Observação de Rigor.** A hipótese *(H4)* ($R_f < \mu_{\text{GMVP}}$) é matematicamente insubstituível: se $R_f = \mu_{\text{GMVP}}$, a reta partindo de $(0, R_f)$ é paralela à assíntota superior da hipérbole e não existe portfólio tangente finito; se $R_f > \mu_{\text{GMVP}}$, o denominador $B - C R_f$ torna-se negativo e a fórmula normalizada localiza o ponto de tangência sobre o ramo *ineficiente* inferior (mínimo Índice de Sharpe). Além disso, na demonstração do CAPM fica evidente a crítica de *Roll (1977)*: a equação da SML é uma equivalência algébrica exata da eficiência média-variância de $\mathbf{w}_M$.

---

### Teorema 5.2 — Paridade Put–Call, EDP e Fórmula Fechada de Black–Scholes–Merton + Gregas de 1ª e 2ª Ordem

**Enunciado (Teorema 5.2).** Em um mercado contínuo livre de arbitragem sem dividendos ($q = 0$), com taxa livre de risco constante $r \in \mathbb{R}$ e ativo subjacente $S_t$ seguindo um Movimento Browniano Geométrico $dS_t = \mu S_t\,dt + \sigma S_t\,dW_t^{\mathbb{P}}$ ($\sigma > 0$, $S_0 > 0$), considere opções europeias Call ($C$) e Put ($P$) de *strike* $K > 0$ e vencimento $T > 0$. Então:
1. *(Paridade Put–Call)* $C_0 - P_0 = S_0 - K e^{-rT}$.
2. *(EDP de Black–Scholes–Merton)* O preço $V(S, t)$ de qualquer derivativo europeu suficientemente regular satisfaz em $(0, \infty) \times [0, T)$:
   $$\frac{\partial V}{\partial t} + \frac{1}{2}\sigma^2 S^2 \frac{\partial^2 V}{\partial S^2} + r S \frac{\partial V}{\partial S} - rV = 0$$
3. *(Fórmula Fechada)* Para a Call europeia com condição terminal $C(S_T, T) = (S_T - K)_+$:
   $$C_0 = S_0 N(d_1) - K e^{-rT} N(d_2), \qquad d_1 = \frac{\ln(S_0/K) + \left(r + \frac{1}{2}\sigma^2\right)T}{\sigma\sqrt{T}}, \qquad d_2 = d_1 - \sigma\sqrt{T}$$
   onde $N(x) = \int_{-\infty}^{x} \phi(u)\,du$ e $\phi(u) = \frac{1}{\sqrt{2\pi}}e^{-u^2/2}$.
4. *(Gregas de 1ª e 2ª Ordem)* Para a Call europeia:
   $$\Delta = N(d_1), \qquad \Gamma = \frac{\phi(d_1)}{S_0\sigma\sqrt{T}}, \qquad \text{Vanna} = -\phi(d_1)\frac{d_2}{\sigma}, \qquad \text{Volga} = \mathcal{V}\frac{d_1 d_2}{\sigma}$$
   com $\mathcal{V} = S_0\phi(d_1)\sqrt{T}$.

**Hipóteses.**
- *(H1)* Espaço de probabilidade filtrado $(\Omega, \mathcal{F}, \{\mathcal{F}_t\}_{t \in [0,T]}, \mathbb{P})$ suportando um Movimento Browniano padrão $W_t^{\mathbb{P}}$ sob as condições usuais.
- *(H2)* Mercado sem fricções (sem custos de transação, impostos ou restrições de venda a descoberto), negociação contínua, ativo perfeitamente divisível sem dividendos ($q = 0$), parâmetros $r \in \mathbb{R}$, $\mu \in \mathbb{R}$ e $\sigma > 0$ constantes, e ausência de oportunidades de arbitragem.
- *(H3)* Regularidade de Itô: $V \in C^{2,1}((0,\infty) \times [0, T)) \cap C([0,\infty) \times [0, T])$, com crescimento no máximo polinomial em $S$ (condição de unicidade de Feynman–Kac).

**Demonstração.**

*Passo 1 — Paridade Put–Call por Arbitragem Estática.* Em $t = 0$, construa dois portfólios:
- Portfólio $A$: $+1$ Call europeia e caixa $K e^{-rT}$ aplicado continuamente à taxa livre de risco $r$; custo inicial $V_A(0) = C_0 + K e^{-rT}$.
- Portfólio $B$: $+1$ Put europeia e $+1$ unidade do ativo subjacente; custo inicial $V_B(0) = P_0 + S_0$.

Na data de vencimento $T$, o caixa em $A$ acumula exatamente $K e^{-rT} \cdot e^{rT} = K$, de modo que em todo estado $\omega \in \Omega$:

$$V_A(T) = (S_T - K)_+ + K = \max(S_T, K), \qquad V_B(T) = (K - S_T)_+ + S_T = \max(K, S_T)$$

Como $V_A(T) = V_B(T)$ quase certamente e não há fluxos intermediários, pela Lei do Preço Único (ausência de arbitragem estática) devemos ter $V_A(0) = V_B(0)$, ou seja, $C_0 + K e^{-rT} = P_0 + S_0 \iff C_0 - P_0 = S_0 - K e^{-rT}$.

*Passo 2 — Derivação da EDP de BSM via Lema de Itô e Portfólio Delta-Hedged.* Como $dS_t = \mu S_t\,dt + \sigma S_t\,dW_t^{\mathbb{P}}$, a variação quadrática é $d\langle S \rangle_t = \sigma^2 S_t^2\,dt$. Aplicando o **Lema de Itô** a $V(S_t, t) \in C^{2,1}$:

$$dV_t = \left(\frac{\partial V}{\partial t} + \mu S_t\frac{\partial V}{\partial S} + \frac{1}{2}\sigma^2 S_t^2\frac{\partial^2 V}{\partial S^2}\right)dt + \sigma S_t\frac{\partial V}{\partial S}\,dW_t^{\mathbb{P}}$$

Construímos uma estratégia autofinanciada $\Pi_t = V(S_t, t) - \Delta_t S_t$ (comprado em 1 derivativo e vendido em $\Delta_t$ ações). Pela condição de autofinanciamento (mantendo $\Delta_t$ fixo no instante infinitesimal $[t, t+dt)$):

$$d\Pi_t = dV_t - \Delta_t\,dS_t = \left[\frac{\partial V}{\partial t} + \left(\frac{\partial V}{\partial S} - \Delta_t\right)\mu S_t + \frac{1}{2}\sigma^2 S_t^2\frac{\partial^2 V}{\partial S^2}\right]dt + \left(\frac{\partial V}{\partial S} - \Delta_t\right)\sigma S_t\,dW_t^{\mathbb{P}}$$

Escolhendo a razão de *hedge* dinâmica $\Delta_t := \frac{\partial V}{\partial S}(S_t, t)$, tanto o coeficiente difusivo em $dW_t^{\mathbb{P}}$ quanto o *drift* real $\mu$ se anulam simultaneamente:

$$d\Pi_t = \left(\frac{\partial V}{\partial t} + \frac{1}{2}\sigma^2 S_t^2\frac{\partial^2 V}{\partial S^2}\right)dt$$

Como $\Pi_t$ é localmente livre de risco (variação quadrática nula), a ausência de arbitragem exige que seu retorno instantâneo iguale a taxa livre de risco $r$:

$$d\Pi_t = r\Pi_t\,dt = r\left(V - S_t\frac{\partial V}{\partial S}\right)dt$$

Igualando os coeficientes de $dt$ obtém-se a EDP de Black–Scholes–Merton:

$$\frac{\partial V}{\partial t} + \frac{1}{2}\sigma^2 S^2 \frac{\partial^2 V}{\partial S^2} + r S\frac{\partial V}{\partial S} - rV = 0$$

*Passo 3 — Solução Fechada via Medida Neutra ao Risco $\mathbb{Q}$ (Teorema de Girsanov).* Defina o preço de mercado do risco constante $\theta := \frac{\mu - r}{\sigma}$ e o processo de densidade de Radon–Nikodym:

$$Z_t := \left.\frac{d\mathbb{Q}}{d\mathbb{P}}\right|_{\mathcal{F}_t} = \exp\!\left(-\theta W_t^{\mathbb{P}} - \frac{1}{2}\theta^2 t\right), \qquad t \in [0, T]$$

Como $\theta$ é constante, a **condição de Novikov** $\mathbb{E}^{\mathbb{P}}\!\left[\exp\!\left(\frac{1}{2}\int_0^T \theta^2\,ds\right)\right] = e^{\frac{1}{2}\theta^2 T} < \infty$ é trivialmente satisfeita; logo $Z_t$ é uma $\mathbb{P}$-martingale estritamente positiva com $\mathbb{E}^{\mathbb{P}}[Z_T] = 1$, definindo uma medida de probabilidade equivalente $\mathbb{Q} \sim \mathbb{P}$. Pelo **Teorema de Girsanov**, o processo $W_t^{\mathbb{Q}} := W_t^{\mathbb{P}} + \theta t$ é um Movimento Browniano padrão sob $\mathbb{Q}$, sob o qual $S_t$ obedece a:

$$dS_t = \mu S_t\,dt + \sigma S_t\left(dW_t^{\mathbb{Q}} - \frac{\mu - r}{\sigma}\,dt\right) = r S_t\,dt + \sigma S_t\,dW_t^{\mathbb{Q}}$$

Aplicando o Lema de Itô a $\ln S_t$ (com $\frac{d}{dS}\ln S = S^{-1}$ e $\frac{d^2}{dS^2}\ln S = -S^{-2}$):

$$d(\ln S_t) = \left(r - \frac{1}{2}\sigma^2\right)dt + \sigma\,dW_t^{\mathbb{Q}} \implies S_T = S_0\exp\!\left[\left(r - \frac{1}{2}\sigma^2\right)T + \sigma\sqrt{T}\,Z\right]$$

onde $Z := W_T^{\mathbb{Q}} / \sqrt{T} \sim \mathcal{N}(0, 1)$ sob $\mathbb{Q}$. Pela representação de Feynman–Kac (equivalente à propriedade de martingale de $e^{-rt}V(S_t, t)$ sob $\mathbb{Q}$):

$$C_0 = e^{-rT}\mathbb{E}^{\mathbb{Q}}\!\left[(S_T - K)_+\right] = e^{-rT}\mathbb{E}^{\mathbb{Q}}\!\left[(S_T - K)\,\mathbf{1}_{\{S_T > K\}}\right]$$

Determinemos a região de exercício $\{S_T > K\}$ em termos de $Z$:

$$S_0\exp\!\left[\left(r - \frac{1}{2}\sigma^2\right)T + \sigma\sqrt{T}\,Z\right] > K \iff Z > -\frac{\ln(S_0/K) + \left(r - \frac{1}{2}\sigma^2\right)T}{\sigma\sqrt{T}} = -d_2$$

Dividindo a esperança em duas integrais $C_0 = I_1 - I_2$:
- Para $I_2$, usando a simetria da Normal Padrão ($-Z \sim \mathcal{N}(0, 1)$):
  $$I_2 = K e^{-rT}\,\mathbb{Q}(Z > -d_2) = K e^{-rT}\,\mathbb{Q}(-Z < d_2) = K e^{-rT} N(d_2)$$
- Para $I_1$, completando o quadrado no expoente da densidade gaussiana:
  $$\begin{aligned}
  I_1 &= e^{-rT}\int_{-d_2}^{\infty} S_0\exp\!\left[\left(r - \frac{1}{2}\sigma^2\right)T + \sigma\sqrt{T}\,z\right]\frac{1}{\sqrt{2\pi}}e^{-z^2/2}\,dz \\
  &= S_0\int_{-d_2}^{\infty} \frac{1}{\sqrt{2\pi}}\exp\!\left(-\frac{z^2 - 2\sigma\sqrt{T}\,z + \sigma^2 T}{2}\right)dz = S_0\int_{-d_2}^{\infty} \frac{1}{\sqrt{2\pi}}\exp\!\left(-\frac{(z - \sigma\sqrt{T})^2}{2}\right)dz
  \end{aligned}$$
  Realizando a substituição $u = z - \sigma\sqrt{T}$ ($du = dz$, limite inferior $-d_2 - \sigma\sqrt{T} = -d_1$):
  $$I_1 = S_0\int_{-d_1}^{\infty} \phi(u)\,du = S_0\left[1 - N(-d_1)\right] = S_0 N(d_1)$$

Logo, $C_0 = I_1 - I_2 = S_0 N(d_1) - K e^{-rT} N(d_2)$.

*Passo 4 — Identidade Gaussiana Fundamental e Derivação Explícita de $\Delta$, $\Gamma$, Vanna e Volga.* Provemos primeiramente a identidade-chave $S_0 \phi(d_1) = K e^{-rT} \phi(d_2)$. Como $d_1 - d_2 = \sigma\sqrt{T}$ e $d_1 + d_2 = \frac{2\ln(S_0/K) + 2rT}{\sigma\sqrt{T}}$, temos:

$$d_1^2 - d_2^2 = (d_1 - d_2)(d_1 + d_2) = 2\ln\!\left(\frac{S_0}{K}\right) + 2rT$$

Portanto:

$$\frac{\phi(d_1)}{\phi(d_2)} = \exp\!\left(-\frac{d_1^2 - d_2^2}{2}\right) = \exp\!\left(-\ln\!\left(\frac{S_0}{K}\right) - rT\right) = \frac{K e^{-rT}}{S_0} \implies S_0\phi(d_1) = K e^{-rT}\phi(d_2)$$

Agora derivamos diretamente as Gregas:
1. **Delta ($\Delta$):** Como $\frac{\partial d_1}{\partial S_0} = \frac{\partial d_2}{\partial S_0} = \frac{1}{S_0\sigma\sqrt{T}}$, diferenciando $C_0$ pela regra do produto e da cadeia:
   $$\Delta = \frac{\partial C_0}{\partial S_0} = N(d_1) + S_0\phi(d_1)\frac{\partial d_1}{\partial S_0} - K e^{-rT}\phi(d_2)\frac{\partial d_2}{\partial S_0}$$
   Usando $\frac{\partial d_1}{\partial S_0} = \frac{\partial d_2}{\partial S_0}$ e a identidade $S_0\phi(d_1) = K e^{-rT}\phi(d_2)$, ocorre o **cancelamento exato**:
   $$S_0\phi(d_1)\frac{\partial d_1}{\partial S_0} - K e^{-rT}\phi(d_2)\frac{\partial d_2}{\partial S_0} = \underbrace{\left[S_0\phi(d_1) - K e^{-rT}\phi(d_2)\right]}_{=\,0}\frac{1}{S_0\sigma\sqrt{T}} = 0 \implies \Delta = N(d_1)$$
2. **Gamma ($\Gamma$):** Diferenciando $\Delta = N(d_1)$ em relação a $S_0$:
   $$\Gamma = \frac{\partial \Delta}{\partial S_0} = \phi(d_1)\frac{\partial d_1}{\partial S_0} = \frac{\phi(d_1)}{S_0\sigma\sqrt{T}}$$
3. **Vanna:** Escrevendo $d_1 = \frac{\ln(S_0/K) + rT}{\sigma\sqrt{T}} + \frac{1}{2}\sigma\sqrt{T}$ e derivando em relação a $\sigma$:
   $$\frac{\partial d_1}{\partial \sigma} = -\frac{\ln(S_0/K) + rT}{\sigma^2\sqrt{T}} + \frac{1}{2}\sqrt{T} = -\frac{d_1 - \frac{1}{2}\sigma\sqrt{T}}{\sigma} + \frac{1}{2}\sqrt{T} = -\frac{d_1 - \sigma\sqrt{T}}{\sigma} = -\frac{d_2}{\sigma}$$
   Logo:
   $$\text{Vanna} = \frac{\partial \Delta}{\partial \sigma} = \phi(d_1)\frac{\partial d_1}{\partial \sigma} = -\phi(d_1)\frac{d_2}{\sigma}$$
4. **Vega ($\mathcal{V}$) e Volga:** Como $d_2 = d_1 - \sigma\sqrt{T}$, temos $\frac{\partial d_1}{\partial \sigma} - \frac{\partial d_2}{\partial \sigma} = \sqrt{T}$. Aplicando novamente a identidade $S_0\phi(d_1) = K e^{-rT}\phi(d_2)$:
   $$\mathcal{V} = \frac{\partial C_0}{\partial \sigma} = S_0\phi(d_1)\frac{\partial d_1}{\partial \sigma} - K e^{-rT}\phi(d_2)\frac{\partial d_2}{\partial \sigma} = S_0\phi(d_1)\left(\frac{\partial d_1}{\partial \sigma} - \frac{\partial d_2}{\partial \sigma}\right) = S_0\phi(d_1)\sqrt{T}$$
   Usando $\phi'(x) = -x\phi(x)$ e $\frac{\partial d_1}{\partial \sigma} = -\frac{d_2}{\sigma}$:
   $$\text{Volga} = \frac{\partial \mathcal{V}}{\partial \sigma} = S_0\sqrt{T}\left(-d_1\phi(d_1)\frac{\partial d_1}{\partial \sigma}\right) = \left(S_0\phi(d_1)\sqrt{T}\right)(-d_1)\left(-\frac{d_2}{\sigma}\right) = \mathcal{V}\frac{d_1 d_2}{\sigma} \qquad \blacksquare$$

**Observação de Rigor.** Para um ativo com rendimento contínuo de dividendos $q \in \mathbb{R}$, substitui-se $S_0 \mapsto S_0 e^{-qT}$ e $r \mapsto r - q$ em $d_1, d_2$, mantendo exatamente os mesmos passos (com $S_0 e^{-qT}\phi(d_1) = K e^{-rT}\phi(d_2)$). Note ainda que o cancelamento $S_0\phi(d_1)\frac{\partial d_1}{\partial S_0} - K e^{-rT}\phi(d_2)\frac{\partial d_2}{\partial S_0} = 0$ não é coincidência algébrica: ele decorre diretamente do Teorema do Envelope / diferenciabilidade da fronteira ótima de exercício $\{S_T = K\}$, onde o integrando $(S_T - K)$ se anula identicamente!

---

### Teorema 5.3 — Expansão de Taylor de 2ª Ordem para Renda Fixa, Convexidade Estrita e Imunização de Redington

**Enunciado (Teorema 5.3).** Seja $P(y) = \sum_{k=1}^{N} CF_k (1 + y)^{-t_k}$ o preço de um título livre de opcionalidades com fluxos positivos $CF_k > 0$ nos prazos $0 < t_1 < t_2 < \dots < t_N$ e rendimento $y > -1$. Então:
1. *(Expansão de Taylor de 2ª Ordem)* A variação percentual do preço frente a um choque paralelo $\Delta y$ satisfaz:
   $$\frac{P(y + \Delta y) - P(y)}{P(y)} = -D_{\text{mod}}\,\Delta y + \frac{1}{2}\,C\,(\Delta y)^2 + o\!\left((\Delta y)^2\right)$$
   com $D_{\text{mod}} = -\frac{P'(y)}{P(y)} = \frac{D_{\text{Mac}}}{1+y} > 0$ e $C = \frac{P''(y)}{P(y)} = \frac{1}{P(y)(1+y)^2}\sum_{k=1}^{N} t_k(t_k + 1)\frac{CF_k}{(1+y)^{t_k}}$.
2. *(Desigualdade de Convexidade Estrita)* A convexidade obedece estritamente à cota inferior:
   $$C \ge D_{\text{mod}}^2 + \frac{D_{\text{mod}}}{1 + y} > D_{\text{mod}}^2 > 0$$
   com desigualdade estrita na primeira relação sempre que $N \ge 2$.
3. *(Condições de Imunização Local de Redington, 1952)* Sejam $V_A(y)$ e $V_L(y)$ os valores presentes de uma carteira de ativos e de uma carteira de passivos (ambas com fluxos positivos) avaliados à taxa inicial $y_0 > -1$. Se:
   $$\text{(i) } V_A(y_0) = V_L(y_0), \qquad \text{(ii) } D_{\text{mod}, A}(y_0) = D_{\text{mod}, L}(y_0), \qquad \text{(iii) } C_A(y_0) > C_L(y_0)$$
   então existe $\delta > 0$ tal que, para todo choque paralelo $0 < |\Delta y| < \delta$, o superávit líquido aumenta estritamente: $\Delta(V_A - V_L) = \left[V_A(y_0 + \Delta y) - V_L(y_0 + \Delta y)\right] - \left[V_A(y_0) - V_L(y_0)\right] > 0$.

**Hipóteses.**
- *(H1)* Fluxos de caixa determinísticos estritamente positivos $CF_k > 0$ em datas $t_k > 0$ ($k = 1, \dots, N$, $N \ge 1$), sem opcionalidades embutidas (fluxos independentes de $y$).
- *(H2)* Taxa de juros $y > -1$ (logo $1 + y > 0$ e $P(y) > 0$), assegurando $P \in C^\infty((-1, \infty))$.
- *(H3)* Deslocamento paralelo infinitesimal/local $\Delta y$ na curva plana de rendimentos ($y_0 + \Delta y > -1$).

**Demonstração.**

*Passo 1 — Derivação analítica de $D_{\text{mod}}$, $C$ e Expansão de Taylor.* Como $P(y) = \sum_{k=1}^{N} CF_k (1+y)^{-t_k}$ é soma finita de funções $C^\infty$ em $(-1, \infty)$, derivamos termo a termo:

$$\begin{aligned}
P'(y) &= -\sum_{k=1}^{N} t_k\,CF_k (1 + y)^{-t_k - 1} = -\frac{1}{1+y}\sum_{k=1}^{N} t_k \frac{CF_k}{(1+y)^{t_k}} < 0 \\
P''(y) &= \sum_{k=1}^{N} t_k(t_k + 1)\,CF_k (1 + y)^{-t_k - 2} = \frac{1}{(1+y)^2}\sum_{k=1}^{N} t_k(t_k + 1)\frac{CF_k}{(1+y)^{t_k}} > 0
\end{aligned}$$

Definindo os pesos normalizados de valor presente $w_k := \frac{CF_k (1+y)^{-t_k}}{P(y)} > 0$ (satisfazendo $\sum_{k=1}^{N} w_k = 1$), temos $D_{\text{Mac}} = \sum_{k=1}^{N} w_k t_k > 0$ e:

$$D_{\text{mod}} = -\frac{P'(y)}{P(y)} = \frac{1}{1+y}\sum_{k=1}^{N} w_k t_k = \frac{D_{\text{Mac}}}{1+y} > 0, \qquad C = \frac{P''(y)}{P(y)} = \frac{1}{(1+y)^2}\sum_{k=1}^{N} w_k t_k(t_k + 1) > 0$$

Pelo Teorema de Taylor com resto de Peano em torno de $y$, para $y + \Delta y > -1$:

$$P(y + \Delta y) - P(y) = P'(y)\Delta y + \frac{1}{2}P''(y)(\Delta y)^2 + o\!\left((\Delta y)^2\right)$$

Dividindo ambos os lados por $P(y) > 0$ obtém-se exatamente:

$$\frac{P(y + \Delta y) - P(y)}{P(y)} = -D_{\text{mod}}\,\Delta y + \frac{1}{2}\,C\,(\Delta y)^2 + o\!\left((\Delta y)^2\right)$$

*Passo 2 — Prova da Desigualdade de Convexidade Estrita via Cauchy–Schwarz.* Defina em $\mathbb{R}^N$ os vetores $\mathbf{u} = (\sqrt{w_1}\,t_1, \dots, \sqrt{w_N}\,t_N)$ e $\mathbf{v} = (\sqrt{w_1}, \dots, \sqrt{w_N})$. Pela desigualdade de Cauchy–Schwarz:

$$D_{\text{Mac}}^2 = \left(\sum_{k=1}^{N} w_k t_k\right)^2 = \left(\sum_{k=1}^{N} u_k v_k\right)^2 \le \left(\sum_{k=1}^{N} u_k^2\right)\left(\sum_{k=1}^{N} v_k^2\right) = \left(\sum_{k=1}^{N} w_k t_k^2\right)\underbrace{\left(\sum_{k=1}^{N} w_k\right)}_{=\,1} = \sum_{k=1}^{N} w_k t_k^2$$

Se $N \ge 2$, os tempos $t_1 < \dots < t_N$ são distintos e $w_k > 0$, logo $\mathbf{u}$ não é múltiplo escalar de $\mathbf{v}$ e a desigualdade é **estrita**: $\sum_{k=1}^{N} w_k t_k^2 - D_{\text{Mac}}^2 = \sum_{k=1}^{N} w_k(t_k - D_{\text{Mac}})^2 > 0$. Substituindo essa cota em $C$:

$$C = \frac{1}{(1+y)^2}\left(\sum_{k=1}^{N} w_k t_k^2 + \sum_{k=1}^{N} w_k t_k\right) \ge \frac{D_{\text{Mac}}^2 + D_{\text{Mac}}}{(1+y)^2} = D_{\text{mod}}^2 + \frac{D_{\text{mod}}}{1+y} > D_{\text{mod}}^2 > 0$$

onde a última desigualdade estrita vale mesmo para títulos zero-cupom ($N = 1$), pois $D_{\text{mod}} > 0$ e $1 + y > 0$.

*Passo 3 — Prova das Condições de Imunização Local de Redington.* Defina a função superávit líquido $S(y) := V_A(y) - V_L(y) \in C^\infty((-1, \infty))$. Denote $V_0 := V_A(y_0) = V_L(y_0) > 0$ pela condição (i) e $D_0 := D_{\text{mod}, A}(y_0) = D_{\text{mod}, L}(y_0)$ pela condição (ii). Avaliando $S$ e suas duas primeiras derivadas em $y_0$:

$$\begin{aligned}
S(y_0) &= V_A(y_0) - V_L(y_0) = 0 \\
S'(y_0) &= V_A'(y_0) - V_L'(y_0) = -V_A(y_0)\,D_{\text{mod}, A}(y_0) + V_L(y_0)\,D_{\text{mod}, L}(y_0) = -V_0 D_0 + V_0 D_0 = 0 \\
S''(y_0) &= V_A''(y_0) - V_L''(y_0) = V_A(y_0)\,C_A(y_0) - V_L(y_0)\,C_L(y_0) = V_0\left(C_A(y_0) - C_L(y_0)\right) > 0
\end{aligned}$$

onde a desigualdade estrita decorre de $V_0 > 0$ e da condição (iii) $C_A(y_0) > C_L(y_0)$. Expandindo $S(y_0 + \Delta y)$ em Taylor de 2ª ordem em torno de $y_0$:

$$\Delta(V_A - V_L) = S(y_0 + \Delta y) - S(y_0) = \frac{1}{2}V_0\left(C_A(y_0) - C_L(y_0)\right)(\Delta y)^2 + r(\Delta y)$$

onde $\lim_{\Delta y \to 0} \frac{r(\Delta y)}{(\Delta y)^2} = 0$. Escrevendo $\varepsilon := \frac{1}{4}V_0(C_A(y_0) - C_L(y_0)) > 0$, pela definição de limite existe $\delta > 0$ (com $y_0 - \delta > -1$) tal que $\left|\frac{r(\Delta y)}{(\Delta y)^2}\right| < \varepsilon$ sempre que $0 < |\Delta y| < \delta$. Logo, para todo $0 < |\Delta y| < \delta$:

$$\Delta(V_A - V_L) = (\Delta y)^2\left[2\varepsilon + \frac{r(\Delta y)}{(\Delta y)^2}\right] > \varepsilon\,(\Delta y)^2 > 0 \qquad \blacksquare$$

**Observação de Rigor.** A condição estrita $C_A(y_0) > C_L(y_0)$ é indispensável para imunização local: se $C_A(y_0) = C_L(y_0)$, o termo quadrático se anula e o sinal de $\Delta(V_A - V_L)$ passa a ser governado pela derivada terceira $S'''(y_0)(\Delta y)^3/6$, que muda de sinal com $\Delta y$ (ponto de inflexão!). Ademais, a decomposição $C = D_{\text{mod}}^2 + \frac{D_{\text{mod}}}{1+y} + \frac{\text{Var}_w(t)}{(1+y)^2}$ demonstra matematicamente por que uma carteira *barbell* (maior dispersão temporal $\text{Var}_w(t)$) sempre domina em convexidade um título *bullet* de mesma *duration*.

---

### Teorema 5.4 — Otimização do *Minimum-Variance Hedge Ratio* e Eficiência $R^2$ em $L^2(\Omega, \mathcal{F}, \mathbb{P})$

**Enunciado (Teorema 5.4).** Sejam $\Delta S, \Delta F \in L^2(\Omega, \mathcal{F}, \mathbb{P})$ as variações aleatórias do ativo à vista e do contrato futuro no horizonte de *hedge*, com variâncias finitas e estritamente positivas $\sigma_S^2, \sigma_F^2 \in (0, \infty)$ e correlação de Pearson $\rho = \frac{\text{Cov}(\Delta S, \Delta F)}{\sigma_S \sigma_F} \in [-1, 1]$. Considere a função objetivo variância do portfólio protegido $g(h) := \text{Var}(\Delta S - h\,\Delta F)$ para $h \in \mathbb{R}$. Então:
1. $g$ é estritamente convexa em $\mathbb{R}$ (com $g''(h) = 2\sigma_F^2 > 0$) e admite minimizador global único:
   $$h^* = \frac{\text{Cov}(\Delta S, \Delta F)}{\text{Var}(\Delta F)} = \rho\,\frac{\sigma_S}{\sigma_F}$$
2. A variância mínima atingida é $g(h^*) = \sigma_S^2(1 - \rho^2)$, de modo que a redução proporcional de variância (eficiência do *hedge*) iguala exatamente o coeficiente de determinação $R^2$:
   $$\frac{\sigma_S^2 - g(h^*)}{\sigma_S^2} = \rho^2 = R^2$$

**Hipóteses.**
- *(H1)* Integrabilidade quadrática: $\Delta S, \Delta F \in L^2(\Omega, \mathcal{F}, \mathbb{P})$, garantindo existência e finitude de $\mathbb{E}[\Delta S]$, $\mathbb{E}[\Delta F]$, $\sigma_S^2$, $\sigma_F^2$ e $\text{Cov}(\Delta S, \Delta F)$ (pela desigualdade de Cauchy–Schwarz em $L^2$).
- *(H2)* Não degenerescência: $\sigma_S > 0$ e $\sigma_F > 0$ (nenhum dos dois instrumentos é constante quase certamente).

**Demonstração.**

*Passo 1 — Expansão quadrática e convexidade estrita.* Denote as variáveis centradas $\widetilde{\Delta S} := \Delta S - \mathbb{E}[\Delta S]$ e $\widetilde{\Delta F} := \Delta F - \mathbb{E}[\Delta F]$, ambas em $L^2(\Omega, \mathcal{F}, \mathbb{P})$. Pela bilinearidade do produto interno $\langle X, Y \rangle_{L^2} = \mathbb{E}[XY]$:

$$\begin{aligned}
g(h) &= \text{Var}(\Delta S - h\,\Delta F) = \mathbb{E}\!\left[(\widetilde{\Delta S} - h\,\widetilde{\Delta F})^2\right] \\
&= \mathbb{E}\!\left[\widetilde{\Delta S}^2\right] - 2h\,\mathbb{E}\!\left[\widetilde{\Delta S}\,\widetilde{\Delta F}\right] + h^2\,\mathbb{E}\!\left[\widetilde{\Delta F}^2\right] \\
&= \sigma_S^2 - 2h\,\text{Cov}(\Delta S, \Delta F) + h^2\sigma_F^2
\end{aligned}$$

Como $g$ é um polinômio quadrático em $h$, é de classe $C^\infty(\mathbb{R})$ com derivadas:

$$g'(h) = -2\,\text{Cov}(\Delta S, \Delta F) + 2h\,\sigma_F^2, \qquad g''(h) = 2\sigma_F^2 > 0 \quad \forall h \in \mathbb{R}$$

Pela condição de segunda ordem estrita ($g''(h) = 2\sigma_F^2 > 0$ em todo $\mathbb{R}$, pois $\sigma_F > 0$ por *(H2)*), $g$ é **estritamente convexa** e coerciva ($\lim_{|h|\to\infty} g(h) = +\infty$). Logo, o único ponto estacionário obtido por $g'(h^*) = 0$ é o **minimizador global único**:

$$-2\,\text{Cov}(\Delta S, \Delta F) + 2h^*\sigma_F^2 = 0 \implies h^* = \frac{\text{Cov}(\Delta S, \Delta F)}{\sigma_F^2} = \frac{\rho\,\sigma_S\sigma_F}{\sigma_F^2} = \rho\,\frac{\sigma_S}{\sigma_F}$$

*Passo 2 — Projeção ortogonal em $L^2$, variância mínima e eficiência $R^2$.* Definindo o resíduo ótimo $e^* := \widetilde{\Delta S} - h^*\widetilde{\Delta F}$, verifica-se diretamente sua ortogonalidade em $L^2$ em relação ao instrumento de *hedge*:

$$\langle e^*, \widetilde{\Delta F} \rangle_{L^2} = \mathbb{E}\!\left[(\widetilde{\Delta S} - h^*\widetilde{\Delta F})\widetilde{\Delta F}\right] = \text{Cov}(\Delta S, \Delta F) - \frac{\text{Cov}(\Delta S, \Delta F)}{\sigma_F^2}\sigma_F^2 = 0$$

Pelo Teorema de Pitágoras no espaço de Hilbert $L^2(\Omega, \mathcal{F}, \mathbb{P})$ (ou substituindo diretamente $h^* = \rho\frac{\sigma_S}{\sigma_F}$ em $g(h)$):

$$\begin{aligned}
g(h^*) &= \sigma_S^2 - 2\left(\rho\frac{\sigma_S}{\sigma_F}\right)\left(\rho\sigma_S\sigma_F\right) + \left(\rho\frac{\sigma_S}{\sigma_F}\right)^2\sigma_F^2 \\
&= \sigma_S^2 - 2\rho^2\sigma_S^2 + \rho^2\sigma_S^2 = \sigma_S^2(1 - \rho^2)
\end{aligned}$$

Como $\sigma_S^2 > 0$, a redução proporcional de variância (eficiência do *hedge*) é exatamente:

$$\frac{\sigma_S^2 - g(h^*)}{\sigma_S^2} = \frac{\sigma_S^2 - \sigma_S^2(1 - \rho^2)}{\sigma_S^2} = \rho^2 = R^2$$

(e, tomando raízes quadradas, a redução proporcional de volatilidade é $\frac{\sigma_S - \sqrt{g(h^*)}}{\sigma_S} = 1 - \sqrt{1 - \rho^2}$). $\blacksquare$

**Observação de Rigor.** Do ponto de vista da Análise Funcional, $h^*\widetilde{\Delta F}$ é a projeção ortogonal de $\widetilde{\Delta S}$ sobre o subespaço unidimensional $\text{span}\{\widetilde{\Delta F}\} \subset L^2(\Omega, \mathcal{F}, \mathbb{P})$ — o que explica por que o estimador amostral de $h^*$ coincide com o coeficiente angular de Mínimos Quadrados Ordinários (OLS) de $\Delta S$ contra $\Delta F$. Em *hedges* multi-instrumento com $m$ futuros $\Delta\mathbf{F} \in L^2(\Omega)^m$ de matriz de covariâncias $\Sigma_F \succ 0$, a mesma projeção ortogonal generaliza-se imediatamente para $\mathbf{h}^* = \Sigma_F^{-1}\,\text{Cov}(\Delta\mathbf{F}, \Delta S)$.

---

### Teorema 5.5 — Falha de Subaditividade do VaR vs. Coerência do *Expected Shortfall* / CVaR (Artzner et al., 1999; Rockafellar & Uryasev, 2000)

**Enunciado (Teorema 5.5).** Trabalhando na convenção de **variáveis aleatórias de perda** $L \in L^1(\Omega, \mathcal{F}, \mathbb{P})$ (em que $L > 0$ indica perda e $L < 0$ indica ganho), diz-se que uma medida de risco $\rho: L^1 \to \mathbb{R}$ é **coerente** (*Artzner, Delbaen, Eber & Heath, 1999*) se satisfizer os quatro axiomas:
- *(A1 — Monotonicidade)* $L_1 \le L_2$ q.c. $\implies \rho(L_1) \le \rho(L_2)$;
- *(A2 — Invariância Translacional)* $\rho(L + c) = \rho(L) + c$ para todo $c \in \mathbb{R}$;
- *(A3 — Homogeneidade Positiva)* $\rho(\lambda L) = \lambda\,\rho(L)$ para todo $\lambda \ge 0$;
- *(A4 — Subaditividade)* $\rho(L_1 + L_2) \le \rho(L_1) + \rho(L_2)$ para todos $L_1, L_2 \in L^1$.

Então:
1. *(Incoerência do VaR)* Para $\alpha \in (0, 1)$, $\text{VaR}_\alpha(L) := \inf\{x \in \mathbb{R} : \mathbb{P}(L \le x) \ge \alpha\}$ **não é uma medida coerente de risco**, pois viola o axioma *(A4)* da subaditividade. Em particular, para dois títulos de crédito independentes $X_1, X_2$ com probabilidade de *default* $p = 4\%$ (perda $100$ em *default* e $0$ caso contrário) ao nível $\alpha = 95\%$, tem-se $\text{VaR}_{0{,}95}(X_1) = \text{VaR}_{0{,}95}(X_2) = 0$, mas $\text{VaR}_{0{,}95}(X_1 + X_2) = 100 > 0 + 0$.
2. *(Coerência do Expected Shortfall / CVaR)* Para todo $\alpha \in (0, 1)$ e todo $L \in L^1(\Omega, \mathcal{F}, \mathbb{P})$, o *Expected Shortfall* admite a representação variacional de **Rockafellar & Uryasev (2000)**:
   $$\text{ES}_\alpha(L) := \frac{1}{1 - \alpha}\int_{\alpha}^{1} \text{VaR}_u(L)\,du = \inf_{z \in \mathbb{R}} \left\{ z + \frac{1}{1 - \alpha}\mathbb{E}\!\left[(L - z)_+\right] \right\}$$
   e satisfaz integralmente os quatro axiomas de coerência *(A1)–(A4)*.

**Hipóteses.**
- *(H1)* Espaço de probabilidade $(\Omega, \mathcal{F}, \mathbb{P})$ e perdas integráveis $L, L_1, L_2 \in L^1(\Omega, \mathcal{F}, \mathbb{P})$ (assegurando $\mathbb{E}[|L|] < \infty$ e finitude de $\text{ES}_\alpha(L)$ para todo $\alpha \in (0, 1)$).
- *(H2)* Nível de confiança $\alpha \in (0, 1)$.

**Demonstração.**

*Parte 1 — Contraexemplo explícito violando a subaditividade do VaR.* Considere dois títulos de crédito independentes cujas perdas aleatórias no vencimento são $X_1, X_2$ com lei comum:

$$X_i = \begin{cases} 100, & \text{com probabilidade } p = 0{,}04 \\ 0, & \text{com probabilidade } 1 - p = 0{,}96 \end{cases}, \qquad i \in \{1, 2\}, \quad X_1 \perp X_2$$

e fixe o nível de confiança $\alpha = 0{,}95$.

1. *Cálculo do VaR individual:* Para cada $i \in \{1, 2\}$:
   - Se $x < 0$, então $\mathbb{P}(X_i \le x) = 0 < 0{,}95$.
   - Se $x \ge 0$, então $\mathbb{P}(X_i \le x) \ge \mathbb{P}(X_i \le 0) = 0{,}96 \ge 0{,}95$.
   Logo:
   $$\text{VaR}_{0{,}95}(X_1) = \text{VaR}_{0{,}95}(X_2) = \inf\{x \in \mathbb{R} : \mathbb{P}(X_i \le x) \ge 0{,}95\} = 0$$

2. *Cálculo do VaR da carteira combinada $X_1 + X_2$:* Pela independência de $X_1$ e $X_2$, a distribuição exata da perda agregada é:
   $$\begin{aligned}
   \mathbb{P}(X_1 + X_2 = 0) &= (0{,}96)^2 = 0{,}9216 \\
   \mathbb{P}(X_1 + X_2 = 100) &= 2 \cdot (0{,}04)(0{,}96) = 0{,}0768 \\
   \mathbb{P}(X_1 + X_2 = 200) &= (0{,}04)^2 = 0{,}0016
   \end{aligned}$$
   Avaliando a função de distribuição acumulada $F_{X_1 + X_2}(x)$:
   - Para todo $x < 100$, tem-se $\mathbb{P}(X_1 + X_2 \le x) \le 0{,}9216 < 0{,}95$.
   - Para $x = 100$, tem-se $\mathbb{P}(X_1 + X_2 \le 100) = 0{,}9216 + 0{,}0768 = 0{,}9984 \ge 0{,}95$.
   Consequentemente:
   $$\text{VaR}_{0{,}95}(X_1 + X_2) = 100 > 0 + 0 = \text{VaR}_{0{,}95}(X_1) + \text{VaR}_{0{,}95}(X_2)$$
   o que prova rigorosamente a violação da subaditividade pelo VaR.

*Parte 2 — Prova da Representação Variacional de Rockafellar & Uryasev (2000).* Para $L \in L^1$, defina a função auxiliar $F_\alpha(L, z) := z + \frac{1}{1-\alpha}\mathbb{E}[(L - z)_+]$ para $z \in \mathbb{R}$, onde $(x)_+ := \max(x, 0)$. Como $z \mapsto (L(\omega) - z)_+$ é convexa em $\mathbb{R}$ para cada $\omega$ e $L \in L^1$, $F_\alpha(L, \cdot)$ é convexa e finita em $\mathbb{R}$. Além disso, para $h > 0$, o quociente diferencial $\left|\frac{(L - (z \pm h))_+ - (L - z)_+}{h}\right| \le 1$ é dominado pela constante integrável $1$; aplicando o **Teorema da Convergência Dominada de Lebesgue**, obtemos as derivadas laterais exatas:

$$\partial_+ F_\alpha(L, z) = 1 - \frac{1}{1-\alpha}\mathbb{P}(L > z) = \frac{F_L(z) - \alpha}{1-\alpha}, \qquad \partial_- F_\alpha(L, z) = 1 - \frac{1}{1-\alpha}\mathbb{P}(L \ge z) = \frac{F_L(z^-) - \alpha}{1-\alpha}$$

Uma função convexa em $\mathbb{R}$ atinge mínimo global em $z^*$ se, e somente se, $0 \in [\partial_- F_\alpha(L, z^*),\; \partial_+ F_\alpha(L, z^*)]$, isto é, $F_L((z^*)^-) \le \alpha \le F_L(z^*)$. Pela definição de quantil generalizado, $z^* := \text{VaR}_\alpha(L)$ satisfaz exatamente essa inclusão. Agora, usando a representação quantílica $L \stackrel{d}{=} \text{VaR}_U(L)$ com $U \sim \text{Uniforme}(0, 1)$, e observando que $u \mapsto \text{VaR}_u(L)$ é não decrescente com $\text{VaR}_u(L) \le z^*$ para $u \le \alpha$ e $\text{VaR}_u(L) \ge z^*$ para $u \ge \alpha$:

$$\mathbb{E}\!\left[(L - z^*)_+\right] = \int_{0}^{1} \left(\text{VaR}_u(L) - z^*\right)_+ du = \int_{\alpha}^{1} \left(\text{VaR}_u(L) - z^*\right) du = \int_{\alpha}^{1} \text{VaR}_u(L)\,du - (1 - \alpha)z^*$$

Substituindo em $F_\alpha(L, z^*)$:

$$\inf_{z \in \mathbb{R}} F_\alpha(L, z) = F_\alpha(L, z^*) = z^* + \frac{1}{1-\alpha}\left[\int_{\alpha}^{1} \text{VaR}_u(L)\,du - (1-\alpha)z^*\right] = \frac{1}{1-\alpha}\int_{\alpha}^{1} \text{VaR}_u(L)\,du = \text{ES}_\alpha(L)$$

*Parte 3 — Prova dos Quatro Axiomas de Coerência para $\text{ES}_\alpha$.* Partindo da representação variacional $\text{ES}_\alpha(L) = \inf_{z \in \mathbb{R}} F_\alpha(L, z)$:

1. **Monotonicidade *(A1)*:** Se $L_1 \le L_2$ q.c., então para todo $z \in \mathbb{R}$, $L_1 - z \le L_2 - z$ q.c. Como $x \mapsto x_+$ é não decrescente, $(L_1 - z)_+ \le (L_2 - z)_+$ q.c. Pela monotonicidade da esperança (e $1 - \alpha > 0$), $F_\alpha(L_1, z) \le F_\alpha(L_2, z)$ para todo $z \in \mathbb{R}$. Tomando o ínfimo em $z \in \mathbb{R}$ em ambos os lados:
   $$\text{ES}_\alpha(L_1) = \inf_{z \in \mathbb{R}} F_\alpha(L_1, z) \le \inf_{z \in \mathbb{R}} F_\alpha(L_2, z) = \text{ES}_\alpha(L_2)$$

2. **Invariância Translacional *(A2)*:** Seja $c \in \mathbb{R}$. Fazendo a substituição bijetiva $z' := z - c$ sobre $\mathbb{R}$:
   $$\begin{aligned}
   \text{ES}_\alpha(L + c) &= \inf_{z \in \mathbb{R}} \left\{ z + \frac{1}{1-\alpha}\mathbb{E}\!\left[(L + c - z)_+\right] \right\} \\
   &= \inf_{z' \in \mathbb{R}} \left\{ (z' + c) + \frac{1}{1-\alpha}\mathbb{E}\!\left[(L - z')_+\right] \right\} = c + \inf_{z' \in \mathbb{R}} F_\alpha(L, z') = \text{ES}_\alpha(L) + c
   \end{aligned}$$

3. **Homogeneidade Positiva *(A3)*:**
   - Para $\lambda = 0$: $\text{ES}_\alpha(0) = \inf_{z \in \mathbb{R}} \left\{z + \frac{(-z)_+}{1-\alpha}\right\}$. Para $z \ge 0$, a expressão vale $z \ge 0$; para $z < 0$, vale $z - \frac{z}{1-\alpha} = \frac{-\alpha z}{1-\alpha} > 0$. Logo o mínimo é $0$ (atingido em $z = 0$), confirmando $\text{ES}_\alpha(0) = 0 = 0 \cdot \text{ES}_\alpha(L)$.
   - Para $\lambda > 0$: usando a homogeneidade positiva pontual $(\lambda x)_+ = \lambda x_+$ e a mudança de variável bijetiva $z = \lambda u$ ($u \in \mathbb{R}$):
     $$\begin{aligned}
     \text{ES}_\alpha(\lambda L) &= \inf_{z \in \mathbb{R}} \left\{ z + \frac{1}{1-\alpha}\mathbb{E}\!\left[(\lambda L - z)_+\right] \right\} = \inf_{u \in \mathbb{R}} \left\{ \lambda u + \frac{1}{1-\alpha}\mathbb{E}\!\left[\lambda(L - u)_+\right] \right\} \\
     &= \lambda \inf_{u \in \mathbb{R}} \left\{ u + \frac{1}{1-\alpha}\mathbb{E}\!\left[(L - u)_+\right] \right\} = \lambda\,\text{ES}_\alpha(L)
     \end{aligned}$$

4. **Subaditividade *(A4)*:** Para quaisquer $z_1, z_2 \in \mathbb{R}$, usando a subaditividade pontual $(a + b)_+ \le a_+ + b_+$ com $a = L_1 - z_1$ e $b = L_2 - z_2$:
   $$\left((L_1 + L_2) - (z_1 + z_2)\right)_+ = \left((L_1 - z_1) + (L_2 - z_2)\right)_+ \le (L_1 - z_1)_+ + (L_2 - z_2)_+$$
   Tomando a esperança, dividindo por $1 - \alpha > 0$ e somando $z_1 + z_2$:
   $$\text{ES}_\alpha(L_1 + L_2) = \inf_{z \in \mathbb{R}} F_\alpha(L_1 + L_2, z) \le F_\alpha(L_1 + L_2, z_1 + z_2) \le F_\alpha(L_1, z_1) + F_\alpha(L_2, z_2)$$
   Como o lado esquerdo independe de $z_1$ e $z_2$, tomando o ínfimo independentemente sobre $z_1 \in \mathbb{R}$ e $z_2 \in \mathbb{R}$ concluímos:
   $$\text{ES}_\alpha(L_1 + L_2) \le \inf_{z_1 \in \mathbb{R}} F_\alpha(L_1, z_1) + \inf_{z_2 \in \mathbb{R}} F_\alpha(L_2, z_2) = \text{ES}_\alpha(L_1) + \text{ES}_\alpha(L_2) \qquad \blacksquare$$

**Observação de Rigor.** Aplicando o *Expected Shortfall* ao exato contraexemplo da Parte 1, obtém-se $\text{ES}_{0{,}95}(X_1) = \text{ES}_{0{,}95}(X_2) = \frac{0{,}04 \times 100}{0{,}05} = 80$ e $\text{ES}_{0{,}95}(X_1 + X_2) = \frac{0{,}0484 \times 100 + 0{,}0016 \times 200}{0{,}05} = 103{,}20 \le 80 + 80 = 160$, quantificando tanto o risco de cauda quanto o genuíno ganho de diversificação ($103{,}20 < 160$). Note ainda que a formulação de Artzner et al. (1999) em termos de *riqueza/payoff* $W = -L$ é estritamente equivalente via $\tilde{\rho}(W) := \rho(-W)$ (invertendo o sentido da monotonicidade e o sinal em $\tilde{\rho}(W + c) = \tilde{\rho}(W) - c$). Por fim, a representação variacional de Rockafellar & Uryasev revela que $\text{ES}_\alpha$ é **convexo em $\mathbf{w}$**, permitindo formular a otimização de portfólios de mínimo CVaR como um **Programa Linear (LP)** tratável em larga escala.

---

## Prática e Verificação de Domínio

Para consolidar cada modelo, fórmula e caso histórico estudado neste capítulo, prossiga para a bateria completa de exercícios comentados (Níveis Básico, Intermediário, Avançado, Quantitativo e Estudo de Caso):

- **Banco de Questões do Capítulo 5:** [`../questoes/cap05_100_questoes_e_gabarito.md`](../questoes/cap05_100_questoes_e_gabarito.md)
- **Laboratório Computacional Python:** [`../projetos_praticos/cap05_otimizacao_markowitz_black_scholes_var.py`](../projetos_praticos/cap05_otimizacao_markowitz_black_scholes_var.py)
