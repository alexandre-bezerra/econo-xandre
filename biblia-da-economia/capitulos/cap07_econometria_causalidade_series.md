# Capítulo 7 — Econometria Clássica, Inferência Causal e Séries Temporais Avançadas

> *"Correlação não implica causalidade — mas a econometria moderna existe precisamente para responder: sob quais hipóteses exatas, verificáveis e transparentes, podemos transformar dados imperfeitos em conhecimento causal confiável para a tomada de decisão?"*
> — Síntese da **Revolução da Credibilidade** (Joshua Angrist, Guido Imbens e David Card, laureados com o Prêmio Nobel de Economia de 2021).

---

## Mapa de Aprendizado e Sinopse Estratégica

A teoria econômica fornece a gramática dos incentivos, dos equilíbrios e das restrições; a contabilidade e as finanças fornecem o sistema de mensuração do valor. Contudo, entre um modelo teórico elegante e uma decisão de bilhões de reais — seja aprovar uma reforma tributária, alterar a taxa básica de juros, precificar uma carteira de crédito, alocar verba de marketing ou estruturar uma estratégia de *pairs trading* — existe um abismo empírico: **os dados do mundo real são observacionais, ruidosos, endógenos e temporalmente dependentes**.

A **econometria** é a disciplina que constrói a ponte matemática e estatística sobre esse abismo. Nos últimos quarenta anos, ela passou por três revoluções simultâneas: (i) a **Revolução da Credibilidade** na microeconometria causal (experimentos naturais, variáveis instrumentais, diferenças-em-diferenças, regressão descontínua e controle sintético); (ii) a **Revolução das Séries Temporais Dinâmicas** (volatilidade estocástica ARCH/GARCH, vetores autorregressivos estruturais SVAR, cointegração e filtros de estado); e (iii) a **Convergência entre Inferência Causal e Aprendizado de Máquina** (*Double/Debiased Machine Learning* e *Causal Forests*), capaz de domar bancos de dados de altíssima dimensão sem sacrificar a validade inferencial.

Este capítulo conduz o leitor por quatro camadas progressivas de rigor:

1. **Nível Básico (Seção 7.1):** A arquitetura matricial dos Mínimos Quadrados Ordinários (MQO), o Teorema de Gauss-Markov, o diagnóstico cirúrgico das quatro grandes falhas clássicas (viés de variável omitida, erro de medida, multicolinearidade, heterocedasticidade/autocorrelação), erros-padrão robustos (White HC0–HC3 e Newey-West HAC) e os rigores da inferência estatística moderna contra o *p-hacking*.
2. **Nível Intermediário (Seção 7.2):** Econometria de Dados em Painel (Efeitos Fixos, Efeitos Aleatórios, Teste de Hausman e clusterização) e o arsenal completo da **Inferência Causal** — Resultados Potenciais (Rubin), Grafos Acíclicos Direcionados (DAGs de Judea Pearl), Variáveis Instrumentais (2SLS e LATE), Diferenças-em-Diferenças clássico e escalonado (*Staggered DiD* de Callaway & Sant'Anna e Goodman-Bacon), Regressão Descontínua (Sharp e Fuzzy) e Controle Sintético (Abadie).
3. **Fronteira Causal + Machine Learning (Seção 7.3):** Por que algoritmos de ML ingênuos destroem estimativas causais e como o **Double/Debiased Machine Learning (DML)** de Chernozhukov et al. restaura a consistência $\sqrt{N}$ via **Ortogonalização de Neyman** e **Cross-Fitting**, culminando nos efeitos heterogêneos (*Causal Forests* de Wager & Athey).
4. **Econometria de Séries Temporais Avançadas (Seção 7.4):** Estacionariedade e regressão espúria (ADF/KPSS), modelos ARIMA/SARIMAX, volatilidade condicional (ARCH, GARCH, EGARCH, GJR-GARCH), macroeconometria multivariada (VAR, SVAR, Cholesky, sinais, instrumentos externos, IRF, FEVD e Causalidade de Granger), Cointegração/VECM (Engle-Granger e Johansen) e Modelos de Espaço de Estados com o Filtro de Kalman.
5. **Consultoria Econômica de Elite — Antitruste, Cálculo de Danos e Precificação Causal (Seção 7.5):** A ponte direta entre inferência causal e decisões bilionárias em conselhos e tribunais — definição de mercado relevante (*SSNIP*), índices de concentração (**HHI** e $\Delta HHI$), pressão altista de preços (**UPP** e **GUPPI**), simulação de fusões, cálculo econométrico de sobrepreço (*overcharge*) em cartéis via DiD e Controle Sintético, e precificação causal via **IV (Hausman e choques de custo)**, modelo estrutural **BLP**, **Regra de Lerner** e **DML/Causal Forests**.

Encerramos com quatro **Dossiês Históricos e Culturais** quantificados (Seção 7.6), a **Matriz de Decisão Integrada** para os quatro perfis profissionais (Seção 7.7) e o walkthrough completo dos seis módulos do projeto computacional em Python `cap07_econometria_did_var_garch.py` (Seção 7.8).

---

## 7.1 Nível Básico — Fundamentos de Econometria e Mínimos Quadrados Ordinários (MQO)

### 7.1.1 O Modelo de Regressão Linear Clássico e a Geometria do MQO

Toda a econometria contemporânea — mesmo os algoritmos causais mais sofisticados de 2026 — tem como ponto de partida a projeção linear. Considere uma amostra de $N$ observações independentes (empresas, indivíduos, municípios ou períodos) descrita pelo **Modelo de Regressão Linear Clássico (MRLC)** em notação matricial:

$$y = X\beta + \varepsilon$$

onde:
- $y \in \mathbb{R}^{N \times 1}$ é o vetor da **variável dependente** (ou variável de resultado, como receita, log-salário ou retorno de um ativo);
- $X \in \mathbb{R}^{N \times k}$ é a **matriz de regressores** (ou matriz de desenho), tipicamente com a primeira coluna composta de uns ($1$) para capturar o intercepto e $k-1$ variáveis explicativas;
- $\beta \in \mathbb{R}^{k \times 1}$ é o vetor de **parâmetros estruturais desconhecidos** que desejamos estimar;
- $\varepsilon \in \mathbb{R}^{N \times 1}$ é o **termo de erro (perturbação estocástica)**, que encapsula todos os determinantes não-observados de $y$, choques aleatórios e aproximações funcionais.

O método dos **Mínimos Quadrados Ordinários (MQO / OLS)**, concebido independentemente por Legendre (1805) e Gauss (1809), escolhe o vetor $\hat{\beta}$ que minimiza a **Soma dos Quadrados dos Resíduos (SQR)**:

$$\min_{\hat{\beta} \in \mathbb{R}^k} S(\hat{\beta}) = \hat{\varepsilon}^\top \hat{\varepsilon} = (y - X\hat{\beta})^\top (y - X\hat{\beta}) = y^\top y - 2\hat{\beta}^\top X^\top y + \hat{\beta}^\top X^\top X \hat{\beta}$$

Derivando $S(\hat{\beta})$ em relação ao vetor $\hat{\beta}$ e igualando o gradiente a zero (condição de primeira ordem), obtemos as **equações normais**:

$$\frac{\partial S(\hat{\beta})}{\partial \hat{\beta}} = -2X^\top y + 2X^\top X \hat{\beta} = 0 \implies X^\top X \hat{\beta} = X^\top y$$

Sob a hipótese de **posto completo por colunas** ($\text{posto}(X) = k$, exigindo $N \ge k$, isto é, ausência de multicolinearidade perfeita), a matriz simétrica $X^\top X \in \mathbb{R}^{k \times k}$ é positiva-definida e invertível (garantindo que a condição de segunda ordem $\frac{\partial^2 S}{\partial \hat{\beta} \partial \hat{\beta}^\top} = 2 X^\top X \succ 0$ caracterize um mínimo global estrito). Isolando $\hat{\beta}$, chegamos ao estimador canônico de MQO:

$$\hat{\beta}_{\text{MQO}} = (X^\top X)^{-1} X^\top y$$

#### Intuição Geométrica: Projeção Ortogonal e o Teorema de Frisch-Waugh-Lovell (FWL)

Mais do que uma fórmula mecânica, o MQO possui uma geometria cristalina que antecipa até mesmo o *Double Machine Learning* da Seção 7.3. Defina duas matrizes simétricas e idempotentes ($P^2 = P$, $M^2 = M$, $P^\top M = 0$):
- **Matriz de Projeção:** $P_X = X(X^\top X)^{-1}X^\top$, tal que os valores ajustados são $\hat{y} = X\hat{\beta} = P_X y$;
- **Matriz Aniquiladora (Geradora de Resíduos):** $M_X = I_N - P_X$, tal que os resíduos são $\hat{\varepsilon} = y - \hat{y} = M_X y$.

Por construção algébrica, $X^\top \hat{\varepsilon} = X^\top M_X y = 0$: o vetor de resíduos é **exatamente ortogonal** ao subespaço gerado pelas colunas de $X$. Quando o modelo possui intercepto, isso implica imediatamente que a média amostral dos resíduos é zero ($\frac{1}{N}\sum \hat{\varepsilon}_i = 0$) e que os resíduos têm covariância amostral nula com cada regressor.

Dessa ortogonalidade decorre um dos teoremas mais úteis da econometria — o **Teorema de Frisch-Waugh-Lovell (FWL, 1933/1963)**. Particione a regressão em dois blocos de variáveis: $y = X_1 \beta_1 + X_2 \beta_2 + \varepsilon$, onde $X_1$ contém a variável de interesse (ex.: preço ou política) e $X_2$ contém os controles (ex.: efeitos fixos, idade, setor). O estimador $\hat{\beta}_1$ obtido na regressão múltipla completa é **numericamente idêntico** ao estimador obtido pelo seguinte procedimento em três passos (*partialling-out*):
1. Regredir $y$ em $X_2$ e guardar os resíduos $\tilde{y} = M_{X_2} y$;
2. Regredir cada coluna de $X_1$ em $X_2$ e guardar os resíduos $\tilde{X}_1 = M_{X_2} X_1$;
3. Regredir $\tilde{y}$ em $\tilde{X}_1$:

$$\hat{\beta}_1 = (\tilde{X}_1^\top \tilde{X}_1)^{-1} \tilde{X}_1^\top \tilde{y} = (X_1^\top M_{X_2} X_1)^{-1} X_1^\top M_{X_2} y$$

> **Lição Prática Fundamental (Interpretação *Ceteris Paribus*):** Em uma regressão múltipla, o coeficiente $\hat{\beta}_1$ mede a relação entre a **parte de $y$ não explicada pelos controles $X_2$** e a **parte de $X_1$ não explicada pelos controles $X_2$**. Quando você "controla por $X_2$", você está literalmente comparando observações com o mesmo nível de $X_2$ (ou expurgando a variação linear previsível por $X_2$).

#### Dissecação Geométrica Profunda da Projeção Ortogonal no Espaço $\mathbb{R}^N$

A maioria dos estudantes aprende MQO como um problema de cálculo diferencial ("derivar a soma dos quadrados e igualar a zero") e jamais enxerga a imagem geométrica que unifica toda a econometria linear. Pense no vetor de dados observados $y \in \mathbb{R}^N$ como uma seta (vetor) apontando em um espaço euclidiano de $N$ dimensões (uma dimensão para cada observação da amostra). As $k$ colunas da matriz $X$ ($x^{(1)}, x^{(2)}, \dots, x^{(k)} \in \mathbb{R}^N$) geram um subespaço plano de dimensão $k$ chamado **espaço coluna de $X$**, denotado por $\mathcal{C}(X) = \{X b : b \in \mathbb{R}^k\}$ — imagine-o como o "chão" bidimensional de uma sala dentro de um espaço tridimensional.

Qualquer previsão linear possível $\tilde{y} = X b$ é obrigada a viver **sobre esse chão** $\mathcal{C}(X)$. O vetor real $y$, porém, quase sempre aponta "para fora do chão", pois contém o ruído estocástico $\varepsilon$. Minimizar a Soma dos Quadrados dos Resíduos $\|y - Xb\|_2^2$ equivale exatamente a perguntar: **qual é o ponto $\hat{y} = X\hat{\beta}$ sobre o chão $\mathcal{C}(X)$ que está à menor distância euclidiana do topo da seta $y$?**

Pela geometria euclidiana elementar, a menor distância de um ponto até um plano é o **segmento perpendicular (ortogonal)**!
- O vetor ajustado $\hat{y} = P_X y$ é a **sombra ortogonal** de $y$ lançada verticalmente sobre o chão $\mathcal{C}(X)$.
- O vetor de resíduos $\hat{\varepsilon} = y - \hat{y} = M_X y$ é o **pilar perpendicular** que liga o chão $\mathcal{C}(X)$ à ponta de $y$. Por ser perpendicular ao plano inteiro, ele forma ângulo de $90^\circ$ com **todas** as colunas de $X$: $X^\top \hat{\varepsilon} = 0$, e portanto também com o próprio vetor ajustado $\hat{y}^\top \hat{\varepsilon} = \hat{\beta}^\top X^\top \hat{\varepsilon} = 0$.
- **O Teorema de Pitágoras na Econometria:** Como $\hat{y} \perp \hat{\varepsilon}$ e $y = \hat{y} + \hat{\varepsilon}$, o Teorema de Pitágoras em $\mathbb{R}^N$ entrega imediatamente a decomposição fundamental da variância (após centrar nas médias quando há intercepto):
  $$\|y - \bar{y}\mathbf{1}\|_2^2 = \|\hat{y} - \bar{y}\mathbf{1}\|_2^2 + \|\hat{\varepsilon}\|_2^2 \iff \underbrace{\text{SST}}_{\text{Variação Total}} = \underbrace{\text{SSE}}_{\text{Explicada}} + \underbrace{\text{SQR}}_{\text{Residual}}$$
- **O $R^2$ como $\cos^2\theta$:** O coeficiente de determinação $R^2 = \frac{\text{SSE}}{\text{SST}} = \cos^2(\theta)$ é literalmente o **quadrado do cosseno do ângulo $\theta$** entre o vetor centralizado $y - \bar{y}\mathbf{1}$ e sua sombra $\hat{y} - \bar{y}\mathbf{1}$ sobre o plano $\mathcal{C}(X)$! Isso torna trivial entender por que adicionar **qualquer** regressor irrelevante (até números aleatórios!) nunca reduz o $R^2$: ampliar o subespaço $\mathcal{C}(X)$ de dimensão $k$ para $k+1$ só pode aproximar (ou manter igual) a distância mínima de $y$ ao plano — jamais afastá-la! E explica também a **multicolinearidade** geometricamente: quando duas colunas $x^{(1)}$ e $x^{(2)}$ apontam quase na mesma direção (ângulo próximo de $0^\circ$), a sombra $\hat{y}$ continua perfeitamente determinada sobre o chão, mas decompor essa sombra como combinação linear $\hat{\beta}_1 x^{(1)} + \hat{\beta}_2 x^{(2)}$ torna-se extremamente instável — pequenas perturbações em $y$ fazem $\hat{\beta}_1$ e $\hat{\beta}_2$ dispararem em sentidos opostos!

---

### 7.1.2 O Teorema de Gauss-Markov (BLUE) e a Transição para a Teoria Assintótica

Por que o estimador de MQO ocupa lugar central nas finanças, na macroeconomia e na economia aplicada? Porque, sob um conjunto bem definido de hipóteses — as **Hipóteses Clássicas de Gauss-Markov (MLR.1 a MLR.5)** —, ele é ótimo em uma classe inteira de estimadores.

| Código | Hipótese | Expressão Formal | Significado Prático |
| :--- | :--- | :--- | :--- |
| **MLR.1** | Linearidade nos parâmetros | $y = X\beta + \varepsilon$ | Permite termos não-lineares nas variáveis (ex.: $\ln x$, $x^2$), mas deve ser linear em $\beta$. |
| **MLR.2** | Amostragem aleatória | $\{(x_i, y_i)\}_{i=1}^N$ i.i.d. | Garante representatividade populacional (relaxada em séries temporais e painéis). |
| **MLR.3** | Posto completo | $\text{posto}(X) = k$ | Nenhuma coluna de $X$ é combinação linear exata de outras colunas. |
| **MLR.4** | **Exogeneidade Estrita** | $\mathbb{E}[\varepsilon \mid X] = 0$ | **A hipótese rainha da causalidade:** os fatores não-observados em $\varepsilon$ têm média zero para qualquer valor de $X$. |
| **MLR.5** | Erros esféricos (Homocedasticidade + Sem autocorrelação) | $\text{Var}(\varepsilon \mid X) = \sigma^2 I_N$ | Variância condicional constante ($\sigma^2$) e erros não correlacionados entre observações ($\text{Cov}(\varepsilon_i, \varepsilon_j \mid X) = 0, i \neq j$). |

Substituindo $y = X\beta + \varepsilon$ em $\hat{\beta}$, obtemos a identidade mestra da inferência em MQO:

$$\hat{\beta} = (X^\top X)^{-1} X^\top (X\beta + \varepsilon) = \beta + (X^\top X)^{-1} X^\top \varepsilon$$

Tomando a esperança condicional a $X$ sob MLR.1–MLR.4:

$$\mathbb{E}[\hat{\beta} \mid X] = \beta + (X^\top X)^{-1} X^\top \underbrace{\mathbb{E}[\varepsilon \mid X]}_{=0} = \beta$$

Logo, **$\hat{\beta}$ é não-viesado**. Calculando a matriz de variância-covariância condicional sob MLR.5:

$$\text{Var}(\hat{\beta} \mid X) = (X^\top X)^{-1} X^\top \text{Var}(\varepsilon \mid X) X (X^\top X)^{-1} = \sigma^2 (X^\top X)^{-1}$$

**Teorema de Gauss-Markov:** Sob as hipóteses MLR.1–MLR.5, o estimador de MQO é o **BLUE** (*Best Linear Unbiased Estimator* — Melhor Estimador Linear Não-Viesado). Isto significa que, para qualquer outro estimador linear em $y$ ($\tilde{\beta} = C y$) que também seja não-viesado ($\mathbb{E}[\tilde{\beta}\mid X] = \beta$), a diferença entre as matrizes de covariância $\text{Var}(\tilde{\beta}\mid X) - \text{Var}(\hat{\beta}\mid X)$ é **positiva semidefinida**. Em particular, todo coeficiente $\hat{\beta}_j$ possui a menor variância possível dentro da classe linear não-viesada.

E a hipótese de normalidade dos erros (**MLR.6:** $\varepsilon \mid X \sim \mathcal{N}(0, \sigma^2 I_N)$)? Ela **não é necessária** para Gauss-Markov! A normalidade serve apenas para garantir que, em **amostras pequenas**, $\hat{\beta} \mid X \sim \mathcal{N}(\beta, \sigma^2 (X^\top X)^{-1})$ exatamente, justificando distribuições exatas $t$ de Student e $F$ de Fisher. Na prática moderna — com bases de milhares ou milhões de registros — apoiamo-nos na **Teoria Assintótica** (Wooldridge, 2020): bastando a **ortogonalidade populacional** $\mathbb{E}[x_i \varepsilon_i] = 0$ (uma condição mais fraca que MLR.4), a Lei dos Grandes Números garante **consistência** ($\hat{\beta} \xrightarrow{p} \beta$) e o Teorema Central do Limite garante **normalidade assintótica**:

$$\sqrt{N}(\hat{\beta} - \beta) \xrightarrow{d} \mathcal{N}\!\Big(0,\; Q_{XX}^{-1}\,\Omega\,Q_{XX}^{-1}\Big)$$

onde $Q_{XX} = \mathbb{E}[x_i x_i^\top]$ e $\Omega = \mathbb{E}[\varepsilon_i^2 x_i x_i^\top]$ — já antecipando a fórmula sanduíche para erros heterocedásticos.

---

### 7.1.3 As Quatro Grandes Ameaças ao MQO e Seus Diagnósticos

No mundo corporativo e macroeconômico real, as hipóteses MLR.3, MLR.4 e MLR.5 são violadas rotineiramente. Distinguir **quais violações destroem a consistência de $\hat{\beta}$** (tornando a estimativa mentirosa) daquelas que **afetam apenas a variância e os erros-padrão** (tornando a inferência enganosa) é o divisor de águas entre o amador e o econometrista sênior.

#### 1. Viés de Variável Omitida (*Omitted Variable Bias* — OVB) — A Violação Fatal de MLR.4

Suponha que o verdadeiro processo gerador de dados seja:

$$y = \beta_0 + \beta_1 x_1 + \beta_2 x_2 + u, \qquad \mathbb{E}[u \mid x_1, x_2] = 0$$

Porém, o analista não observa $x_2$ (ou esquece de incluí-la) e estima a regressão curta $y = \tilde{\beta}_0 + \tilde{\beta}_1 x_1 + e$. Qual é o valor esperado de $\hat{\beta}_1^{\text{curto}}$? Pela álgebra de projeção (ou FWL), obtemos a **Fórmula Exata do Viés de Variável Omitida**:

$$\mathbb{E}[\hat{\beta}_1^{\text{curto}} \mid X] = \beta_1 + \beta_2 \cdot \delta_{21}, \qquad \text{onde } \delta_{21} = \frac{\widehat{\text{Cov}}(x_1, x_2)}{\widehat{\text{Var}}(x_1)}$$

Em notação matricial geral (quando omitimos um bloco inteiro $X_2$ de um modelo $y = X_1 \beta_1 + X_2 \beta_2 + u$):

$$\mathbb{E}[\hat{\beta}_1^{\text{curto}} \mid X] = \beta_1 + \underbrace{(X_1^\top X_1)^{-1} X_1^\top X_2}_{\text{Regressão auxiliar de } X_2 \text{ em } X_1} \beta_2$$

O viés é **exatamente igual ao produto de dois termos**: (a) o efeito causal da variável omitida sobre o resultado ($\beta_2$) e (b) a relação estatística entre a variável omitida e o regressor incluído ($\delta_{21}$). Portanto, **omitir uma variável só gera viés se ela simultaneamente afetar $y$ ($\beta_2 \neq 0$) E for correlacionada com $x_1$ ($\delta_{21} \neq 0$)**.

**Exemplo Clássico e Corporativo:**
- *Economia do Trabalho (Mincer):* Ao regredir $\ln(\text{Salário})$ em anos de escolaridade ($x_1$) sem medir a habilidade inata/capital familiar ($x_2$), temos $\beta_2 > 0$ (mais habilidade gera maior salário) e $\delta_{21} > 0$ (indivíduos com maior habilidade/suporte estudam mais). Logo, o OVB é **positivo**: o MQO simples superestima o retorno causal da educação.
- *Precificação no Varejo:* Se uma varejista regride vendas ($y$) em preço ($x_1$) omitindo choques de demanda sazonal ($x_2$, como Natal ou ondas de calor), como a empresa sobe preços justamente quando a demanda é alta ($\delta_{21} > 0$) e choques de demanda elevam vendas ($\beta_2 > 0$), o OVB é positivo e pode fazer a elasticidade-preço parecer próxima de zero — ou até **positiva** ("quanto mais caro, mais vende!"), levando o diretor comercial a um erro catastrófico de precificação!

> #### Exemplo Resolvido em Detalhe 7.1 — Verificação Algébrica Exata do Viés de Variável Omitida (Educação vs. Habilidade)
>
> Considere uma amostra didática exata de $N = 6$ trabalhadores onde observamos o salário-hora $y$ (em R\$), os anos de escolaridade $x_1$ e um índice de habilidade cognitiva $x_2$:
>
> | Trabalhador ($i$) | Escolaridade $x_1$ (anos) | Habilidade $x_2$ (pontos) | Salário-hora $y$ (R\$) | $x_1 - \bar{x}_1$ | $x_2 - \bar{x}_2$ | $y - \bar{y}$ |
> | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
> | 1 | `10` | `1` | `37` | `-2` | `-2` | `-13` |
> | 2 | `10` | `3` | `43` | `-2` | `0` | `-7` |
> | 3 | `12` | `2` | `44` | `0` | `-1` | `-6` |
> | 4 | `12` | `4` | `56` | `0` | `+1` | `+6` |
> | 5 | `14` | `3` | `57` | `+2` | `0` | `+7` |
> | 6 | `14` | `5` | `63` | `+2` | `+2` | `+13` |
> | **Média / Soma** | $\bar{x}_1 = 12$ | $\bar{x}_2 = 3$ | $\bar{y} = 50$ | $\sum (x_1-\bar{x}_1)^2 = 16$ | $\sum (x_2-\bar{x}_2)^2 = 10$ | $\sum (x_1-\bar{x}_1)(y-\bar{y}) = 80$ |
>
> **Passo 1 — Regressão Longa (Modelo Completo Controlando por Habilidade $x_2$):**
> Ajustando $y_i = \hat{\beta}_0 + \hat{\beta}_1^{\text{longo}} x_{1i} + \hat{\beta}_2^{\text{longo}} x_{2i} + \hat{u}_i$ pelas equações normais:
> - Somatórios centrados: $S_{11} = 16$, $S_{22} = 10$, $S_{12} = \sum(x_1-\bar{x}_1)(x_2-\bar{x}_2) = (-2)(-2) + 0 + 0 + 0 + 0 + (2)(2) = \mathbf{8}$, $S_{1y} = \mathbf{80}$, $S_{2y} = (-2)(-13) + 0 + (-1)(-6) + (1)(6) + 0 + (2)(13) = 26 + 6 + 6 + 26 = \mathbf{64}$.
> - Determinante da matriz $2 \times 2$ centrada: $\Delta = S_{11}S_{22} - S_{12}^2 = 16(10) - 8^2 = 160 - 64 = \mathbf{96}$.
> - Coeficientes da regressão longa pela Regra de Cramer:
>   $$\hat{\beta}_1^{\text{longo}} = \frac{S_{22} S_{1y} - S_{12} S_{2y}}{\Delta} = \frac{10(80) - 8(64)}{96} = \frac{800 - 512}{96} = \frac{288}{96} = \mathbf{3{,}0000\text{ R\$/hora por ano}}$$
>   $$\hat{\beta}_2^{\text{longo}} = \frac{S_{11} S_{2y} - S_{12} S_{1y}}{\Delta} = \frac{16(64) - 8(80)}{96} = \frac{1024 - 640}{96} = \frac{384}{96} = \mathbf{4{,}0000\text{ R\$/hora por ponto}}$$
>   $$\hat{\beta}_0^{\text{longo}} = \bar{y} - 3\bar{x}_1 - 4\bar{x}_2 = 50 - 36 - 12 = \mathbf{2{,}0000}$$
>   *(Confira os resíduos $\hat{u} = (+1, -1, -2, +2, +1, -1)$: são exatamente ortogonais a $1$, $x_1$ e $x_2$!)*
>
> **Passo 2 — Regressão Auxiliar da Variável Omitida ($x_2$) sobre a Variável Incluída ($x_1$):**
> $$\hat{\delta}_{21} = \frac{S_{12}}{S_{11}} = \frac{8}{16} = \mathbf{0{,}5000\text{ ponto de habilidade por ano de estudo}}$$
>
> **Passo 3 — Regressão Curta (Omitindo Habilidade $x_2$, Estimando $y$ Apenas em $x_1$):**
> $$\hat{\beta}_1^{\text{curto}} = \frac{S_{1y}}{S_{11}} = \frac{80}{16} = \mathbf{5{,}0000\text{ R\$/hora por ano}}$$
>
> **Passo 4 — Verificação da Identidade Exata do OVB:**
> $$\hat{\beta}_1^{\text{curto}} = \hat{\beta}_1^{\text{longo}} + \hat{\beta}_2^{\text{longo}} \cdot \hat{\delta}_{21} \implies 5{,}0000 = 3{,}0000 + (4{,}0000 \times 0{,}5000) = 3{,}0000 + 2{,}0000 = \mathbf{5{,}0000}$$
> **Interpretação Decisória:** A regressão curta atribuiu à educação **+R\$ $2{,}00$/hora de retorno fantasma** (uma superestimação de **$+66{,}7\%$** sobre o efeito real de R\$ $3{,}00$/hora!) que, na verdade, pertence à habilidade cognitiva omitida. Em política educacional ou *valuation* de capital humano, errar o retorno em $+67\%$ transforma projetos deficitários em falsamente lucrativos!

#### 2. Erro de Medida Clássico (*Attenuation Bias*)

Suponha que o modelo verdadeiro dependa da variável latente $x_i^*$ (ex.: renda permanente de uma família, produtividade real de uma firma ou inflação esperada), mas observamos apenas uma versão contaminada por ruído clássico independente:

$$x_i = x_i^* + w_i, \qquad \text{Cov}(x_i^*, u_i) = 0, \quad \text{Cov}(x_i^*, w_i) = 0, \quad \text{Cov}(u_i, w_i) = 0$$

Substituindo $x_i^* = x_i - w_i$ na equação estrutural $y_i = \beta_0 + \beta_1 x_i^* + u_i$, obtemos $y_i = \beta_0 + \beta_1 x_i + (u_i - \beta_1 w_i)$. O novo erro composto $v_i = u_i - \beta_1 w_i$ é **correlacionado com $x_i$** (pois $\text{Cov}(x_i, v_i) = -\beta_1 \sigma_w^2 \neq 0$ sempre que $\beta_1 \neq 0$ e $\sigma_w^2 > 0$). No limite de grandes amostras (com $\sigma_{x^*}^2 > 0$ e $\sigma_w^2 > 0$):

$$\operatorname{plim}_{N \to \infty} \hat{\beta}_1 = \beta_1 \left(\frac{\sigma_{x^*}^2}{\sigma_{x^*}^2 + \sigma_w^2}\right) = \lambda \beta_1, \qquad 0 < \lambda < 1$$

O fator $\lambda = \frac{\sigma_{x^*}^2}{\sigma_{x^*}^2 + \sigma_w^2}$ é chamado de **razão sinal-ruído** (*reliability ratio*). Como $0 < \lambda < 1$, o MQO **atenua sistematicamente o coeficiente estimado em direção a zero** (*attenuation bias*). Se metade da variância de uma *proxy* contábil for ruído ($\sigma_w^2 = \sigma_{x^*}^2$), você subestimará o verdadeiro efeito econômico em **50%**. Em contraste, note a assimetria crucial: erro de medida clássico na **variável dependente** $y$ ($y_i = y_i^* + e_i$, independente de $X$) **não causa viés** em $\hat{\beta}$, apenas infla a variância dos resíduos e reduz a precisão das estimativas.

#### 3. Multicolinearidade e o Fator de Inflação da Variância (VIF)

A multicolinearidade imperfeita ocorre quando dois ou mais regressores são fortemente (mas não perfeitamente) correlacionados — por exemplo, incluir simultaneamente PIB, consumo agregado e arrecadação tributária numa regressão macro, ou tamanho do balanço, receita líquida e número de funcionários numa regressão corporativa.

Sob multicolinearidade imperfeita, **o MQO continua não-viesado e BLUE!** Nenhuma hipótese de Gauss-Markov foi violada. O problema é estritamente de **precisão amostral**. Para qualquer coeficiente $\hat{\beta}_j$ sob homocedasticidade, sua variância é dada exatamente por:

$$\text{Var}(\hat{\beta}_j \mid X) = \frac{\sigma^2}{\text{SST}_j (1 - R_j^2)} = \frac{\sigma^2}{\text{SST}_j} \cdot \text{VIF}_j$$

onde $\text{SST}_j = \sum_{i=1}^N (x_{ij} - \bar{x}_j)^2$ é a variação total da variável $j$, $R_j^2$ é o $R^2$ da regressão auxiliar de $x_j$ em todos os demais regressores, e definimos o **Fator de Inflação da Variância (VIF)**:

$$\text{VIF}_j = \frac{1}{1 - R_j^2}$$

Se $R_j^2 = 0{,}90$, então $\text{VIF}_j = 10$, inflando o erro-padrão em $\sqrt{10} \approx 3{,}16$ vezes! Isso produz o sintoma clássico: o $R^2$ global e o teste $F$ conjunto são altíssimos, mas os testes $t$ individuais parecem insignificantes e os sinais dos coeficientes oscilam violentamente com pequenas mudanças na amostra.

> [!WARNING]
> **Armadilha Clássica de Ciência de Dados:** Um erro frequente de analistas júnior é "deletar automaticamente qualquer variável com $\text{VIF} > 5$ ou $10$". Em econometria causal, **remover uma variável de controle correlacionada com o tratamento apenas por ter VIF alto reintroduz Viés de Variável Omitida!** Se o VIF alto estiver entre variáveis de controle (e não na variável de tratamento principal), não toque nelas; a inferência sobre o efeito causal principal permanece válida. Se o problema estiver em um conjunto redundante para fins de **predição**, prefira regularização (*Ridge* ou *Elastic Net*) ou combinações econômicas fundamentadas (ex.: razão Dívida/EBITDA em vez de Dívida e EBITDA colineares em níveis).

#### 4. Heterocedasticidade e Autocorrelação: White (HC0–HC3) e Newey-West (HAC)

Quando os erros não são esféricos ($\text{Var}(\varepsilon \mid X) = \Sigma \neq \sigma^2 I_N$), o estimador de MQO continua **não-viesado e consistente**, mas deixa de ser eficiente (o BLUE passa a ser Mínimos Quadrados Generalizados, $\hat{\beta}_{\text{GLS}} = (X^\top \Sigma^{-1} X)^{-1} X^\top \Sigma^{-1} y$) e, pior ainda, a fórmula clássica $\hat{\sigma}^2(X^\top X)^{-1}$ torna-se **inconsistente**, invalidando todos os testes $t$, testes $F$ e intervalos de confiança.

Na prática econométrica moderna, a forma exata de $\Sigma$ raramente é conhecida. Em vez de arriscar um GLS mal especificado, a solução padrão-ouro em dados em corte transversal (*cross-section*) é manter o estimador pontual de MQO e substituir a matriz de covariância pelo **Estimador Sanduíche Robusto à Heterocedasticidade de Eicker–Huber–White**:

$$\widehat{\text{Var}}_{\text{HC}}(\hat{\beta}) = (X^\top X)^{-1} \left( \sum_{i=1}^N \omega_i \hat{\varepsilon}_i^2 x_i x_i^\top \right) (X^\top X)^{-1}$$

onde a família **HC0 a HC3** varia apenas no fator de ajuste de graus de liberdade e alavancagem $h_{ii} = x_i^\top (X^\top X)^{-1} x_i$ (o $i$-ésimo elemento diagonal da matriz chapéu $P_X$):
- **HC0 (White original, 1980):** $\omega_i = 1$ — consistente assintoticamente, mas subestima erros-padrão em amostras pequenas;
- **HC1 (padrão do Stata `robust`):** $\omega_i = \frac{N}{N-k}$ — corrige graus de liberdade;
- **HC2:** $\omega_i = \frac{1}{1 - h_{ii}}$ — exato sob homocedasticidade (bem definido sob a condição de regularidade $h_{ii} < 1$);
- **HC3 (MacKinnon & White, 1985 — recomendado em amostras pequenas/médias):** $\omega_i = \frac{1}{(1 - h_{ii})^2}$ (para $h_{ii} < 1$) — aproxima o estimador *jackknife* e penaliza adequadamente observações de alta alavancagem (*outliers* em $X$).

> #### Exemplo Resolvido em Detalhe 7.2 — Como a Heterocedasticidade Cria um Falso Positivo ($t = 2{,}63$) Que Desaparece sob White HC3 ($t = 0{,}93$)
>
> Considere um estudo sobre a sensibilidade de gastos em inovação ($y_i$, em R\$ milhões) ao porte da empresa ($x_i$, índice de faturamento) numa amostra de $N = 10$ companhias. Oito empresas são pequenas/médias ($x \in \{1, 2, 3, 4\}$) com baixa dispersão dos erros ($\hat{\varepsilon}_i \in [\pm 0{,}5;\; \pm 0{,}7]$), enquanto duas grandes corporações ($x = 9$) exibem forte heterocedasticidade ($\hat{\varepsilon}_9 = +3{,}0$, $\hat{\varepsilon}_{10} = -3{,}0$) **e alta alavancagem** ($h_{ii} = \frac{1}{N} + \frac{(x_i - \bar{x})^2}{\sum (x_j - \bar{x})^2}$). Suponha que a inclinação estimada por MQO seja $\hat{\beta}_1 = \mathbf{0{,}4800}$ (com $\bar{x} = 3{,}80$ e $S_{xx} = \sum (x_i - \bar{x})^2 = \mathbf{77{,}60}$).
>
> | Empresa $i$ | $x_i$ | $x_i - \bar{x}$ | Resíduo $\hat{\varepsilon}_i$ | Alavancagem $h_{ii}$ | Termo HC0: $(x_i-\bar{x})^2 \hat{\varepsilon}_i^2$ | Peso HC3: $\frac{1}{(1-h_{ii})^2}$ | Termo HC3: $\frac{(x_i-\bar{x})^2 \hat{\varepsilon}_i^2}{(1-h_{ii})^2}$ |
> | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
> | 1 e 2 (cada) | `1` | `-2,8` | $\pm 0{,}5$ | `0,2010` | `1,96` | `1,566` | `3,07` |
> | 3 e 4 (cada) | `2` | `-1,8` | $\pm 0{,}6$ | `0,1418` | `1,17` | `1,358` | `1,58` |
> | 5 e 6 (cada) | `3` | `-0,8` | $\pm 0{,}5$ | `0,1082` | `0,16` | `1,257` | `0,20` |
> | 7 e 8 (cada) | `4` | `+0,2` | $\pm 0{,}7$ | `0,1005` | `0,02` | `1,236` | `0,02` |
> | **9 e 10 (cada)** | **`9`** | **`+5,2`** | **$\pm 3{,}0$** | **`0,4485`** | **`243,36`** | **`3,287`** | **`799,99`** |
> | **SOMA TOTAL ($N=10$)** | — | $0{,}0$ | $\text{SQR} = 20{,}70$ | $\sum h_{ii} = 2{,}00$ | **`493,34`** | — | **`1.609,72`** |
>
> **Comparação Cirúrgica dos Três Erros-Padrão e Testes $t$ (para $H_0: \beta_1 = 0$, $8$ graus de liberdade, valor crítico $t_{0{,}025;\, 8} = 2{,}306$):**
> 1. **MQO Clássico (Homocedástico — ERRADO aqui):**
>    $$\hat{\sigma}^2 = \frac{\text{SQR}}{N - 2} = \frac{20{,}70}{8} = 2{,}5875 \implies \text{SE}_{\text{MQO}}(\hat{\beta}_1) = \sqrt{\frac{2{,}5875}{77{,}60}} = \mathbf{0{,}1826}$$
>    $$t_{\text{MQO}} = \frac{0{,}4800}{0{,}1826} = \mathbf{2{,}63} \quad (p = 0{,}030 < 0{,}05 \implies \textbf{FALSO POSITIVO!})$$
>    *Por que o MQO enganou o analista?* Porque ele **espalhou a variância igualmente** por todas as 10 empresas, ignorando que os grandes erros ($\pm 3{,}0$) ocorrem justamente nos extremos de $x$ ($x_i - \bar{x} = +5{,}2$), onde cada erro exerce alavanca máxima sobre a inclinação da reta!
> 2. **White HC0 (Assintótico, Sem Correção de Alavancagem):**
>    $$\text{SE}_{\text{HC0}}(\hat{\beta}_1) = \frac{\sqrt{493{,}34}}{77{,}60} = \frac{22{,}211}{77{,}60} = \mathbf{0{,}2862} \implies t_{\text{HC0}} = \frac{0{,}4800}{0{,}2862} = \mathbf{1{,}68} \quad (p = 0{,}13)$$
> 3. **White HC3 (Padrão-Ouro em Amostras Finitas, Penalizando $h_{ii} = 0{,}4485$):**
>    $$\text{SE}_{\text{HC3}}(\hat{\beta}_1) = \frac{\sqrt{1.609{,}72}}{77{,}60} = \frac{40{,}121}{77{,}60} = \mathbf{0{,}5170} \implies t_{\text{HC3}} = \frac{0{,}4800}{0{,}5170} = \mathbf{0{,}93} \quad (p = 0{,}38)$$
> **Lição Prática Inegociável:** O erro-padrão real (`HC3`) é quase **$3\times$ maior** que o erro-padrão clássico do MQO! Um suposto "efeito estatisticamente significante" ($t = 2{,}63$) evapora completamente ($t = 0{,}93$) assim que reconhecemos a heterocedasticidade nas observações de alta alavancagem. Na econometria moderna em corte transversal, **reportar erros-padrão homocedásticos padrão sem justificativa explícita é considerado erro técnico grave**.

Em **séries temporais**, além de heterocedasticidade, os choques econômicos persistem no tempo ($\text{Cov}(\varepsilon_t, \varepsilon_{t-j}) \neq 0$). Para isso, **Whitney Newey e Kenneth West (1987)** desenvolveram o estimador **HAC** (*Heteroskedasticity and Autocorrelation Consistent*):

$$\widehat{\text{Var}}_{\text{HAC}}(\hat{\beta}) = (X^\top X)^{-1} \widehat{\Omega}_{\text{NW}} (X^\top X)^{-1}$$

$$\widehat{\Omega}_{\text{NW}} = \sum_{t=1}^T \hat{\varepsilon}_t^2 x_t x_t^\top + \sum_{\ell=1}^{L} \underbrace{\left(1 - \frac{\ell}{L+1}\right)}_{\text{Kernel de Bartlett } w_\ell} \sum_{t=\ell+1}^T \hat{\varepsilon}_t \hat{\varepsilon}_{t-\ell} \left( x_t x_{t-\ell}^\top + x_{t-\ell} x_t^\top \right)$$

O **kernel de Bartlett** decresce linearmente com a defasagem $\ell$ até o horizonte de truncamento $L$ (regra prática de Stock & Watson: $L = \lfloor 0{,}75 \, T^{1/3} \rfloor$), garantindo matematicamente que a matriz $\widehat{\Omega}_{\text{NW}}$ seja sempre positiva-semidefinida.

---

### 7.1.4 Inferência Estatística Rigorosa, Poder Estatístico e a Anatomia do *p-hacking*

Estimar $\hat{\beta}_j$ é apenas metade do trabalho; a outra metade é quantificar a incerteza inferencial sem cair em autoengano estatístico.

1. **Testes $t$ e $F$ (e Teste de Wald):**
   - Para uma hipótese simples $H_0: \beta_j = \beta_{j,0}$, a estatística $t = \frac{\hat{\beta}_j - \beta_{j,0}}{\text{SE}(\hat{\beta}_j)}$ compara o sinal econômico (distância até $H_0$) contra o ruído amostral ($\text{SE}$).
   - Para $q$ restrições lineares conjuntas $H_0: R\beta = r$, sob erros esféricos e normalidade usa-se a estatística $F = \frac{(\text{SQR}_r - \text{SQR}_{ir})/q}{\text{SQR}_{ir}/(N-k)} \sim F_{q, N-k}$. Sob erros robustos (HC/HAC/clusterizados), utiliza-se a estatística de **Wald**:
     $$W = (R\hat{\beta} - r)^\top \left[ R\,\widehat{\text{Var}}(\hat{\beta})\,R^\top \right]^{-1} (R\hat{\beta} - r) \xrightarrow{d} \chi^2_q$$
2. **O que o p-valor realmente é (e o que ele NÃO é):** O *p-valor* é a probabilidade condicional $P(\text{observar estatística ao menos tão extrema} \mid H_0 \text{ verdadeira})$. Ele **não** é a probabilidade de que $H_0$ seja verdadeira! Além disso, significância estatística ($p < 0{,}05$) **não equivale a relevância econômica**: com $N = 10$ milhões de clientes de cartão de crédito, uma diferença irrelevante de R\$ 0,03 no tíquete médio produzirá $t = 8{,}5$ e $p < 10^{-16}$. Decisões executivas devem olhar sempre para o **intervalo de confiança da magnitude econômica** (ex.: ROI em reais ou elasticidade).
3. **Poder Estatístico e os Erros Tipo S e Tipo M (Gelman & Carlin, 2014):**
   - **Erro Tipo I ($\alpha$):** falso positivo (rejeitar $H_0$ verdadeira — tipicamente fixado em 5%).
   - **Erro Tipo II ($\beta$):** falso negativo (falhar em rejeitar $H_0$ falsa). O **poder estatístico** é $1 - \beta$ (padrão mínimo desejável: 80%).
   - Uma verdade contraintuitiva pouco ensinada: estudos com **baixo poder estatístico** (amostras pequenas ou alta variância) que por acaso cruzam a barreira $p < 0{,}05$ sofrem brutalmente do **Erro Tipo M (Magnitude — "maldição do vencedor")**, exagerando o verdadeiro efeito em 2x a 5x, e do **Erro Tipo S (Sinal)**, onde o efeito "estatisticamente significante" aponta na direção errada!

   > **Exemplo Numérico de Poder Baixo, Erro Tipo M e Erro Tipo S:** Suponha que uma fintech rode um teste A/B subdimensionado para testar um novo *layout* de aplicativo cujo efeito verdadeiro na conversão é $\tau_{\text{real}} = +0{,}50$ p.p., mas o tamanho amostral pequeno produz um erro-padrão grande de $\text{SE} = 0{,}55$ p.p. ($\text{sinal/ruído} = 0{,}50 / 0{,}55 = 0{,}91$, o que gera um poder estatístico minúsculo de apenas **$15\%$**!). Para que o analista declare "sucesso estatístico" a $5\%$ ($|t| > 1{,}96$), a estimativa amostral precisa ultrapassar o limiar $|\hat{\tau}| > 1{,}96 \times 0{,}55 = \mathbf{1{,}08\text{ p.p.}}$!
   > - Consequência 1 (**Erro Tipo M garantido!**): Qualquer teste que "vence" ($p < 0{,}05$) reportará um ganho de no mínimo **$+1{,}08$ p.p.** (média condicional $\approx +1{,}40$ p.p.) — **exagerando o ganho real de $+0{,}50$ p.p. em $2{,}8\times$**! Quando o produto vai para 100% dos clientes, o ROI prometido evapora em $65\%$ e o diretor acha que "o mercado mudou", quando foi pura matemática de baixo poder!
   > - Consequência 2 (**Erro Tipo S**): A cauda negativa ($Z < -1{,}96 - 0{,}91 = -2{,}87$) tem probabilidade $0{,}21\%$, enquanto a cauda positiva ($Z > 1{,}96 - 0{,}91 = 1{,}05$) tem probabilidade $14{,}7\%$; se o efeito verdadeiro fosse menor ($\tau = +0{,}20$ p.p.), quase **$14\%$ de todas as "descobertas significantes" teriam o sinal literalmente invertido** (recomendando cancelar uma melhoria boa!). Por isso, calcular o tamanho amostral mínimo ($N \propto \sigma^2 / \text{MDE}^2$) **antes** de rodar qualquer experimento é regra inegociável.
4. ***p-hacking*, *Data Snooping* e Testes Múltiplos:** Se um analista quantitativo testa $M = 20$ fatores de ações independentes onde **todos** têm alfa verdadeiro igual a zero ($\alpha = 0{,}05$ por teste), a probabilidade de encontrar pelo menos um falso "fator milagroso" significante a 5% é:
   $$P(\text{ao menos 1 falso positivo}) = 1 - (1 - 0{,}05)^{20} = 64{,}15\%$$
   Essa prática — testar dezenas de especificações, subamostras, controles ou transformações até que $p < 0{,}05$ apareça, reportando apenas o "vencedor" — chama-se ***p-hacking*** (ou *specification searching*), e construir uma teoria *a posteriori* para justificar um ruído chama-se **HARKing** (*Hypothesizing After the Results are Known*).
   - **Antídotos Institucionais e Estatísticos:** (i) **Pré-registro** do plano de análise antes de abrir os dados em testes A/B e avaliação de políticas; (ii) Controle da Taxa de Erro Familiar via **Bonferroni** ($\alpha^* = \alpha / M$) ou da Taxa de Falsa Descoberta via **Benjamini-Hochberg (FDR)**; (iii) Em finanças quantitativas, o *Haircut* de **Harvey, Liu & Zhu (2016)** propõe exigir $|t| > 3{,}0$ (não $1{,}96$!) para novos fatores de mercado, e **Marcos López de Prado** introduz o *Deflated Sharpe Ratio* (DSR) corrigido pelo número de *backtests* tentados.

---

## 7.2 Nível Intermediário — Dados em Painel e a Revolução da Credibilidade (Inferência Causal)

Até a década de 1980, grande parte da econometria aplicada sofria de uma crise de credibilidade denunciada por Edward Leamer (*"Let's Take the Con Out of Econometrics"*, 1983): resultados empíricos mudavam de sinal conforme o pesquisador trocava arbitrariamente variáveis de controle em regressões de corte transversal. A resposta da profissão — liderada por **David Card, Joshua Angrist, Guido Imbens** (Prêmio Nobel 2021), **Alan Krueger, Jörn-Steffen Pischke, Alberto Abadie** e **Jeffrey Wooldridge** — ficou conhecida como a **Revolução da Credibilidade**: colocar o **desenho de pesquisa** (*research design*) e a **estratégia de identificação causal** no centro de toda análise empírica.

### 7.2.1 Econometria de Dados em Painel (Wooldridge)

Um **painel** (ou dados longitudinais) acompanha as mesmas $N$ unidades (empresas, trabalhadores, estados ou bancos) ao longo de $T$ períodos. Sua grande vantagem sobre o corte transversal é permitir controlar a **heterogeneidade não-observada invariante no tempo** ($\alpha_i$ — como cultura corporativa, qualidade da gestão fundadora, geografia ou talento inato):

$$y_{it} = x_{it}^\top \beta + \alpha_i + \lambda_t + u_{it}, \qquad i = 1,\dots,N; \quad t = 1,\dots,T$$

onde $\alpha_i$ é o **efeito fixo individual**, $\lambda_t$ é o **efeito fixo temporal** (capturando choques macroeconômicos comuns a todas as unidades no período $t$, como taxa Selic, câmbio ou pandemias) e $u_{it}$ é o erro idiossincrático variante no tempo.

1. **Estimador de Efeitos Fixos (*Within* — FE):**
   Se $\text{Cov}(x_{it}, \alpha_i) \neq 0$ (o caso quase universal em economia e finanças corporativas: firmas mais bem geridas captam dívida mais barata e investem mais), o MQO empilhado (*Pooled OLS*) é severamente viesado. O estimador de Efeitos Fixos elimina $\alpha_i$ subtraindo a média temporal de cada unidade ($\bar{y}_i = \frac{1}{T}\sum_t y_{it}$, transformação *within*):
   $$(y_{it} - \bar{y}_i) = (x_{it} - \bar{x}_i)^\top \beta + (u_{it} - \bar{u}_i)$$
   $$\hat{\beta}_{\text{FE}} = \left(\sum_{i=1}^N \sum_{t=1}^T \ddot{x}_{it}\ddot{x}_{it}^\top\right)^{-1} \left(\sum_{i=1}^N \sum_{t=1}^T \ddot{x}_{it}\ddot{y}_{it}\right)$$
   onde $\ddot{x}_{it} = x_{it} - \bar{x}_i$. Pelo Teorema de Frisch-Waugh-Lovell, isso equivale exatamente a incluir uma *dummy* para cada unidade $i$ (LSDV). Quando adicionamos também *dummies* de tempo $\lambda_t$, temos o famoso estimador ***Two-Way Fixed Effects* (TWFE)**.
   - *Preço a pagar:* Qualquer variável invariante no tempo (setor fixo, gênero, distância ao porto) é absorvida por $\alpha_i$ e seu efeito não pode ser identificado separadamente. Além disso, o FE amplifica o *attenuation bias* se $x_{it}$ tiver erro de medida!

   > #### Exemplo Resolvido em Detalhe 7.3 — Efeitos Fixos (*Within*) vs. MQO *Pooled*: Como $\alpha_i$ Inverte o Sinal do Efeito Causal
   >
   > Suponha que acompanhamos $N = 3$ fábricas (`A`, `B`, `C`) por $T = 2$ anos ($t=1, 2$) para medir o efeito causal de horas de treinamento ($x_{it}$) sobre a produtividade ($y_{it}$, peças/hora). A fábrica `A` tem máquinas modernas ($\alpha_A = 90$), a `B` é mediana ($\alpha_B = 60$) e a `C` tem equipamentos antigos ($\alpha_C = 30$). O efeito causal verdadeiro do treinamento é idêntico em todas elas: **$+2{,}00$ peças/hora por hora adicional de treinamento**. Contudo, a diretoria aloca **mais treinamento remediador justamente às fábricas mais problemáticas** ($\text{Cov}(x_{it}, \alpha_i) < 0$):
   >
   > | Fábrica ($i$) | Ano ($t$) | Treinamento $x_{it}$ | Produtividade $y_{it}$ | Média $\bar{x}_i$ | Média $\bar{y}_i$ | Desvio *Within* $\ddot{x}_{it} = x_{it}-\bar{x}_i$ | Desvio *Within* $\ddot{y}_{it} = y_{it}-\bar{y}_i$ |
   > | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
   > | **A** ($\alpha_A = 90$) | 1 | `1` | `92` | `2` | `94` | `-1` | `-2` |
   > | **A** ($\alpha_A = 90$) | 2 | `3` | `96` | `2` | `94` | `+1` | `+2` |
   > | **B** ($\alpha_B = 60$) | 1 | `4` | `68` | `5` | `70` | `-1` | `-2` |
   > | **B** ($\alpha_B = 60$) | 2 | `6` | `72` | `5` | `70` | `+1` | `+2` |
   > | **C** ($\alpha_C = 30$) | 1 | `7` | `44` | `8` | `46` | `-1` | `-2` |
   > | **C** ($\alpha_C = 30$) | 2 | `9` | `48` | `8` | `46` | `+1` | `+2` |
   >
   > **1. MQO *Pooled* (Ignorando $\alpha_i$, Empilhando as 6 Observações):**
   > As médias globais são $\bar{x} = 5$ e $\bar{y} = 70$. Os pares centrados $(x_{it}-5,\; y_{it}-70)$ são $(-4,+22),\; (-2,+26),\; (-1,-2),\; (+1,+2),\; (+2,-26),\; (+4,-22)$:
   > $$\sum (x_{it} - \bar{x})^2 = 16 + 4 + 1 + 1 + 4 + 16 = 42$$
   > $$\sum (x_{it} - \bar{x})(y_{it} - \bar{y}) = -88 - 52 + 2 + 2 - 52 - 88 = -276$$
   > $$\hat{\beta}_{\text{Pooled}} = \frac{-276}{42} = \mathbf{-6{,}57\text{ peças/hora}} \quad \text{(SINAL INVERTIDO! Parece que treinar destrói produtividade!)}$$
   >
   > **2. Estimador de Efeitos Fixos (*Within*, Expurgando $\alpha_i$):**
   > Usando apenas a variação **dentro** de cada fábrica ($\ddot{x}_{it}$ e $\ddot{y}_{it}$):
   > $$\sum \ddot{x}_{it}^2 = (-1)^2 + 1^2 + (-1)^2 + 1^2 + (-1)^2 + 1^2 = 6, \qquad \sum \ddot{x}_{it}\ddot{y}_{it} = 2 + 2 + 2 + 2 + 2 + 2 = 12$$
   > $$\hat{\beta}_{\text{FE}} = \frac{12}{6} = \mathbf{+2{,}00\text{ peças/hora}} \quad \text{(recupera EXATAMENTE o efeito causal verdadeiro!)}$$
   > **Moral Empírica:** Este é o **Paradoxo de Simpson em Dados em Painel**: sem Efeitos Fixos, comparar empresas diferentes confunde o efeito do treinamento com o nível estrutural $\alpha_i$ das máquinas; com o estimador *Within*, comparamos cada fábrica **contra ela mesma** ao longo do tempo!
2. **Estimador de Efeitos Aleatórios (RE — GLS Factível):**
   Assume a hipótese heroica de ortogonalidade entre o efeito individual e os regressores: $\mathbb{E}[\alpha_i \mid X_i] = 0$. Definindo o erro composto $v_{it} = \alpha_i + u_{it}$ (em um painel balanceado com $\sigma_u^2 > 0$ e $\sigma_\alpha^2 \ge 0$), tanto FE quanto RE são consistentes sob essa hipótese, mas o RE é **mais eficiente** porque aproveita tanto a variação *within* (dentro da unidade) quanto a variação *between* (entre unidades), usando uma transformação *quasi-demeaning*:
   $$y_{it} - \theta \bar{y}_i = (x_{it} - \theta \bar{x}_i)^\top \beta + (v_{it} - \theta \bar{v}_i), \qquad \theta = 1 - \sqrt{\frac{\sigma_u^2}{\sigma_u^2 + T\sigma_\alpha^2}} \in [0, 1)$$
   Note o caso limite elegante: quando $T \to \infty$ ou $\sigma_\alpha^2 \gg \sigma_u^2$, $\theta \to 1$ e o RE converge para o FE!
3. **Teste de Especificação de Hausman (1978):**
   Como decidir estatisticamente entre FE e RE? Sob $H_0: \text{Cov}(\alpha_i, x_{it}) = 0$, $\hat{\beta}_{\text{RE}}$ é consistente e eficiente, enquanto $\hat{\beta}_{\text{FE}}$ é consistente porém ineficiente. Sob $H_1$, apenas $\hat{\beta}_{\text{FE}}$ permanece consistente. O teste compara a distância entre os dois vetores (restritos aos $k$ regressores **variantes no tempo**):
   $$H = (\hat{\beta}_{\text{FE}} - \hat{\beta}_{\text{RE}})^\top \Big[\widehat{\text{Var}}(\hat{\beta}_{\text{FE}}) - \widehat{\text{Var}}(\hat{\beta}_{\text{RE}})\Big]^{-1} (\hat{\beta}_{\text{FE}} - \hat{\beta}_{\text{RE}}) \xrightarrow{d} \chi^2_k$$
   Se $H$ rejeitar $H_0$ ($p < 0{,}05$), descarte o RE e use **Efeitos Fixos** (na prática moderna, com erros robustos, usa-se a versão de **Mundlak-Wooldridge** baseada na inclusão das médias temporais $\bar{x}_i$ na regressão RE, que funciona mesmo sob heterocedasticidade e clusterização).
4. **Erros-Padrão Clusterizados (*Clustered Standard Errors*):**
   Em um artigo lendário, **Bertrand, Duflo e Mullainathan (2004)** mostraram que, ao rodar regressões em painel sobre variáveis persistentes (como emprego estadual ou faturamento mensal de empresas), os erros $u_{it}$ possuem forte autocorrelação serial *dentro* de cada unidade $i$. Usar erros-padrão convencionais ou mesmo White HC1 gerava **taxas de falsos positivos de até 45%** para um nível nominal de 5%! A solução obrigatória é a matriz sanduíche **clusterizada no nível da unidade (ou do tratamento)** de Liang–Zeger / Arellano:
   $$\widehat{\text{Var}}_{\text{cluster}}(\hat{\beta}) = (X^\top X)^{-1} \left( \sum_{g=1}^{G} X_g^\top \hat{u}_g \hat{u}_g^\top X_g \right) (X^\top X)^{-1}$$
   onde $g = 1,\dots,G$ indexa os *clusters* (ex.: estados, empresas ou escolas). Regra de ouro de Abadie et al. (2023): **clusterize no nível em que o tratamento foi designado** e assegure-se de ter um número suficiente de clusters ($G \ge 40$; abaixo disso, utilize *Wild Cluster Bootstrap*).

---

### 7.2.2 Resultados Potenciais (Rubin) e Grafos Causais — DAGs (Judea Pearl)

A linguagem formal da inferência causal moderna repousa sobre dois pilares complementares: o **Modelo de Resultados Potenciais de Rubin (1974)** (popularizado em economia por Angrist & Pischke) e os **Grafos Acíclicos Direcionados (DAGs)** de **Judea Pearl** (Prêmio Turing 2011).

#### O Problema Fundamental da Inferência Causal e o Viés de Seleção

Para cada unidade $i$ e um tratamento binário $D_i \in \{0, 1\}$ (ex.: receber uma linha de crédito subsidiada, cursar ensino superior ou receber uma oferta de desconto), definimos dois **resultados potenciais**:
- $Y_i(1)$: o resultado que ocorreria se a unidade $i$ **recebesse** o tratamento;
- $Y_i(0)$: o resultado que ocorreria se a unidade $i$ **não recebesse** o tratamento.

Sob a hipótese **SUTVA** (*Stable Unit Treatment Value Assumption* — ausência de efeitos de transbordamento/*spillovers* entre unidades e versões únicas de tratamento), o resultado efetivamente observado é:

$$Y_i = D_i Y_i(1) + (1 - D_i) Y_i(0)$$

O **efeito causal individual** é $\tau_i = Y_i(1) - Y_i(0)$. O **Problema Fundamental da Inferência Causal** (Holland, 1986) é que **nunca observamos $Y_i(1)$ e $Y_i(0)$ simultaneamente para o mesmo indivíduo**: um deles é sempre um **contrafactual** não-observado. Por isso, estimamos efeitos médios populacionais:
- **ATE** (*Average Treatment Effect*): $\tau_{\text{ATE}} = \mathbb{E}[Y_i(1) - Y_i(0)]$;
- **ATT** (*Average Treatment Effect on the Treated*): $\tau_{\text{ATT}} = \mathbb{E}[Y_i(1) - Y_i(0) \mid D_i = 1]$.

Por que a comparação simples entre tratados e não-tratados quase sempre mente? Basta somar e subtrair $\mathbb{E}[Y_i(0) \mid D_i = 1]$:

$$\underbrace{\mathbb{E}[Y_i \mid D_i = 1] - \mathbb{E}[Y_i \mid D_i = 0]}_{\text{Diferença Observada (Ingênua)}} = \underbrace{\mathbb{E}[Y_i(1) - Y_i(0) \mid D_i = 1]}_{\text{Efeito Causal Real (ATT)}} + \underbrace{\Big(\mathbb{E}[Y_i(0) \mid D_i = 1] - \mathbb{E}[Y_i(0) \mid D_i = 0]\Big)}_{\text{Viés de Seleção}}$$

**Exemplo Intuitivo (Hospitalização e Saúde):** Pessoas que foram hospitalizadas ($D=1$) apresentam taxa de mortalidade muito maior do que pessoas que não foram ($D=0$). Isso significa que hospitais matam? Não! O termo de **viés de seleção** $\mathbb{E}[Y(0)\mid D=1] - \mathbb{E}[Y(0)\mid D=0]$ é gigantesco porque quem vai ao hospital já estava gravemente doente antes de entrar. Em um **Experimento Aleatório Controlado (RCT / Teste A/B)**, a aleatorização garante $(Y_i(1), Y_i(0)) \perp D_i$, zerando exatamente o viés de seleção. Quando não podemos aleatorizar, precisamos de estratégias quasi-experimentais ou de grafos causais.

#### Grafos Acíclicos Direcionados (DAGs) e o Perigo dos "Bad Controls" (Colisores)

Um **DAG** codifica nosso conhecimento estrutural sobre quais variáveis causam quais outras por meio de setas direcionadas. Para identificar o efeito causal de $D$ sobre $Y$ via regressão ou pareamento, devemos satisfazer o **Critério *Backdoor* (Porta Traseira) de Pearl**: bloquear todos os caminhos não-causais (*backdoor paths*) entre $D$ e $Y$ que começam com uma seta entrando em $D$, **sem abrir caminhos espúrios**.

Existem exatamente **três estruturas canônicas** em qualquer DAG, e confundir as três é a fonte número um de erros causais em econometria e ciência de dados:

```mermaid
flowchart TB
    subgraph S1["1. Confundidor (Confounder) - CONTROLAR!"]
        direction LR
        C1["C (Habilidade / Renda)"] --> D1["D (Tratamento)"]
        C1 --> Y1["Y (Resultado)"]
        D1 --> Y1
    end

    subgraph S2["2. Mediador (Mediator) — NÃO controlar p/ efeito total!"]
        direction LR
        D2["D (Educação)"] --> M2["M (Ocupação / Cargo)"]
        M2 --> Y2["Y (Salário)"]
        D2 --> Y2
    end

    subgraph S3["3. Colisor (Collider / Bad Control) — NUNCA controlar!"]
        direction LR
        D3["D (Talento Técnico)"] --> K3["K (Contratado em Big Tech)"]
        Y3["Y (Carisma / Habilidade Social)"] --> K3
    end
```

1. **Confundidor ($D \leftarrow C \rightarrow Y$):** Causa comum de $D$ e $Y$. Abre um caminho de porta traseira espúrio. **Ação obrigatória:** **CONTROLAR por $C$** (bloqueia o caminho e elimina o OVB).
2. **Mediador ($D \rightarrow M \rightarrow Y$):** É um canal pelo qual o tratamento produz seu efeito (ex.: educação eleva salário *porque* dá acesso a cargos gerenciais $M$). **Ação:** Se você quer o **efeito causal total** de $D$ sobre $Y$, **NÃO controle por $M$** — fazê-lo "bloqueia" parte do efeito real e subestima a eficácia da política (ou do investimento).
3. **Colisor / *Collider* ($D \rightarrow K \leftarrow Y$):** É uma **consequência comum** de $D$ e $Y$ (ou de fatores não-observados ligados a $Y$). Um caminho com um colisor já está **naturalmente bloqueado**. O choque cognitivo da inferência causal moderna é este: **condicionar (controlar ou filtrar a amostra) em um colisor ABRE um caminho espúrio entre $D$ e $Y$!**
   - *Paradoxo de Berkson / Exemplo Corporativo:* Suponha que, na população geral, talento técnico ($D$) e carisma ($Y$) sejam completamente independentes ($\text{Corr}(D,Y) = 0$). Uma consultoria de elite só contrata ($K=1$) quem tem talento excepcional OU carisma excepcional. Se você analisar **apenas os funcionários contratados** (condicionando no colisor $K=1$), descobrirá uma **correlação fortemente negativa** entre talento e carisma: saber que um colega contratado tem pouco carisma implica que ele precisa ser um gênio técnico para ter passado na seleção! Em econometria aplicada, Angrist & Pischke chamam colisores e variáveis pós-tratamento de ***Bad Controls***: incluí-los numa regressão cria viés onde antes não havia nenhum.

> #### Exemplo Resolvido em Detalhe 7.4 — Prova Numérica do *Collider Bias* (*Bad Control* Criando Correlação de $-50$ p.p. Onde o Efeito Real é ZERO)
>
> Considere uma população de **$N = 400$ candidatos** a uma consultoria estratégica de elite, onde **Talento Técnico** ($D \in \{0, 1\}$) e **Carisma** ($Y \in \{0, 1\}$) são **estatisticamente independentes** (exatamente $100$ candidatos em cada uma das 4 células):
>
> | | Carisma Baixo ($Y = 0$) | Carisma Alto ($Y = 1$) | Total | $P(Y = 1 \mid D)$ na População |
> | :--- | :---: | :---: | :---: | :---: |
> | **Talento Técnico Alto ($D = 1$)** | `100` *(contratados: $K=1$)* | `100` *(contratados: $K=1$)* | `200` | $100/200 = \mathbf{50{,}0\%}$ |
> | **Talento Técnico Baixo ($D = 0$)** | `100` *(rejeitados: $K=0$)* | `100` *(contratados: $K=1$)* | `200` | $100/200 = \mathbf{50{,}0\%}$ |
>
> - **Na população completa (sem condicionar no colisor $K$):**
>   $$P(Y=1 \mid D=1) - P(Y=1 \mid D=0) = 50{,}0\% - 50{,}0\% = \mathbf{0{,}0\text{ p.p.}} \quad (\text{efeito causal verdadeiro} = 0!)$$
> - **Agora a empresa adota a regra de seleção (o colisor $D \to K \leftarrow Y$):** contrata ($K = 1$) todo candidato com $D = 1$ **OU** $Y = 1$ (total de $300$ contratados; os $100$ candidatos com $D=0$ e $Y=0$ são descartados!). Se o time de *People Analytics* rodar a análise **apenas dentro da base de funcionários contratados ($K = 1$)** — ou incluir $K$ como controle na regressão:
>   - Entre contratados com Talento Técnico Alto ($D = 1, K = 1$, $200$ pessoas): $P(Y = 1 \mid D = 1, K = 1) = \frac{100}{200} = \mathbf{50{,}0\%}$.
>   - Entre contratados com Talento Técnico Baixo ($D = 0, K = 1$, $100$ pessoas): $P(Y = 1 \mid D = 0, K = 1) = \frac{100}{100} = \mathbf{100{,}0\%}$!
>   - **Diferença espúria induzida pelo colisor:**
>     $$P(Y=1 \mid D=1, K=1) - P(Y=1 \mid D=0, K=1) = 50{,}0\% - 100{,}0\% = \mathbf{-50{,}0\text{ pontos percentuais!}}$$
> **Lição Crucial:** Adicionar mais variáveis de controle a uma regressão **não é sempre melhor**! Controlar por uma variável que é *consequência* do tratamento e do resultado (como *default* aprovado em crédito, cargo ocupado após a faculdade ou sobrevivência da empresa) fabrica viés massivo a partir do nada. Desenhe o DAG **antes** de digitar `ols()`!

---

### 7.2.3 Variáveis Instrumentais (IV / 2SLS) e o LATE (Angrist & Imbens, Nobel 2021)

Quando existe um confundidor não-observado $U$ ($D \leftarrow U \rightarrow Y$) que não pode ser medido nem eliminado por efeitos fixos (como habilidade inata, choques simultâneos de demanda em equações de preço ou seleção adversa em crédito), recorremos ao método das **Variáveis Instrumentais (IV)**.

Um **instrumento válido $Z$** é uma fonte de variação exógena (um "empurrão" quasi-aleatório, como um sorteio, uma regra burocrática, um choque climático ou uma mudança regulatória externa) que satisfaz duas condições clássicas fundamentais:

1. **Relevância (Testável):** O instrumento afeta fortemente o regressor endógeno $D$:
   $$\text{Cov}(Z, D) \neq 0$$
   - *Perigo de Instrumentos Fracos (*Weak Instruments*):* Se $\text{Cov}(Z, D)$ for muito pequena, o estimador IV sofre severo viés em direção ao MQO e seus erros-padrão colapsam. **Regra clássica de Staiger-Stock (1997) e Stock-Yogo (2005):** a estatística **$F$ do primeiro estágio** deve superar **$10$** (na fronteira recente de **Lee, McCrary, Moreira & Porter, 2022 — teste $tF$**, recomenda-se $F > 104{,}7$ para usar o valor crítico usual $1{,}96$ sem ajuste, ou usar intervalos de confiança robustos de Anderson-Rubin).
2. **Restrição de Exclusão (NÃO-testável em modelos exatamente identificados):** O instrumento afeta o resultado $Y$ **única e exclusivamente** através de seu impacto sobre $D$, não sendo correlacionado com o erro estrutural $\varepsilon$:
   $$\text{Cov}(Z, \varepsilon) = 0$$
   A defesa da restrição de exclusão é sempre institucional, econômica e teórica — nunca puramente estatística (mesmo quando há múltiplos instrumentos e rodamos o teste de sobreidentificação $J$ de Hansen-Sargan, ele testa apenas a *consistência mútua* entre instrumentos, não se todos são válidos).

#### Estimador de Wald e Mínimos Quadrados em Dois Estágios (2SLS)

No caso mais simples de um regressor endógeno $D$ e um instrumento binário $Z \in \{0, 1\}$ relevante ($\mathbb{E}[D \mid Z=1] \neq \mathbb{E}[D \mid Z=0]$), o estimando IV reduz-se à elegante **Razão de Wald** (cujo análogo amostral $\hat{\beta}_{\text{Wald}} = \frac{\bar{Y}_{Z=1} - \bar{Y}_{Z=0}}{\bar{D}_{Z=1} - \bar{D}_{Z=0}}$ substitui esperanças por médias amostrais):

$$\beta_{\text{Wald}} = \frac{\mathbb{E}[Y \mid Z=1] - \mathbb{E}[Y \mid Z=0]}{\mathbb{E}[D \mid Z=1] - \mathbb{E}[D \mid Z=0]} = \frac{\text{Forma Reduzida (Intenção de Tratar — ITT)}}{\text{Primeiro Estágio (Compliance)}}$$

No caso geral multivariado com matriz de instrumentos $Z \in \mathbb{R}^{N \times m}$ (incluindo os controles exógenos, sob a condição de ordem $m \ge k$, posto completo $\text{posto}(Z) = m$ e condição de posto $\text{posto}(Z^\top X) = k$) e matriz de regressores $X \in \mathbb{R}^{N \times k}$, o estimador de **Mínimos Quadrados em Dois Estágios (2SLS)** projeta primeiro $X$ no espaço dos instrumentos ($\hat{X} = P_Z X = Z(Z^\top Z)^{-1}Z^\top X$) e depois regride $y$ em $\hat{X}$:

$$\hat{\beta}_{\text{2SLS}} = (\hat{X}^\top \hat{X})^{-1} \hat{X}^\top y = (X^\top P_Z X)^{-1} X^\top P_Z y$$

*(Atenção prática: jamais compute os erros-padrão rodando o segundo estágio manualmente com $\hat{X}$, pois isso substitui o resíduo correto $y - X\hat{\beta}_{\text{2SLS}}$ pelo resíduo incorreto $y - \hat{X}\hat{\beta}_{\text{2SLS}}$!)*

#### A Contribuição do Nobel 2021: LATE (*Local Average Treatment Effect*)

Em um artigo revolucionário (*Econometrica*, 1994), **Guido Imbens e Joshua Angrist** perguntaram: o que o estimador IV realmente estima quando o efeito do tratamento $\tau_i = Y_i(1) - Y_i(0)$ varia de pessoa para pessoa? Classificando a população segundo como o tratamento potencial $D_i(z)$ responde ao instrumento $z \in \{0,1\}$:
- ***Always-takers*** ($D_i(0)=1, D_i(1)=1$): sempre recebem tratamento independentemente de $Z$;
- ***Never-takers*** ($D_i(0)=0, D_i(1)=0$): nunca recebem tratamento independentemente de $Z$;
- ***Compliers*** ($D_i(0)=0, D_i(1)=1$): aderem ao tratamento **por causa** do instrumento $Z$;
- ***Defiers*** ($D_i(0)=1, D_i(1)=0$): fazem o oposto do incentivado pelo instrumento.

Sob a hipótese adicional de **Monotonicidade** ($D_i(1) \ge D_i(0)$ para todo $i$, eliminando *defiers*), Imbens e Angrist demonstraram que o estimador IV identifica exatamente o **LATE** — o efeito causal médio **apenas para a subpopulação de *compliers***:

$$\beta_{\text{IV}} = \frac{\mathbb{E}[Y \mid Z=1] - \mathbb{E}[Y \mid Z=0]}{\mathbb{E}[D \mid Z=1] - \mathbb{E}[D \mid Z=0]} = \mathbb{E}\Big[Y_i(1) - Y_i(0) \;\Big|\; D_i(1) > D_i(0)\Big] = \text{LATE}$$

**Implicação Decisória Profunda:** Dois instrumentos perfeitamente válidos para a mesma política podem gerar estimativas IV diferentes porque ativam grupos distintos de *compliers*! Um sorteio de bolsas universitárias mede o retorno da faculdade para estudantes de baixa renda à margem financeira; uma mudança na idade mínima de evasão escolar (Angrist & Krueger, 1991 — trimestre de nascimento) mede o retorno para alunos propensos a abandonar o ensino médio. O gestor de políticas deve sempre perguntar: *"os compliers deste estudo se parecem com o público-alvo da minha decisão?"*

> #### Exemplo Resolvido em Detalhe 7.5 — 2SLS / Estimador de Wald Passo a Passo e o Perigo Explosivo do Instrumento Fraco
>
> Uma secretaria estadual de desenvolvimento deseja medir o efeito causal de um curso intensivo de programação ($D \in \{0,1\}$) sobre o salário mensal ($Y$, em R\$). Como alunos mais motivados se inscrevem mais no curso, o MQO simples ($Y$ em $D$) está contaminado por viés de seleção positivo. Para identificar o efeito causal, o governo realiza um **sorteio aleatório de *vouchers* gratuitos ($Z \in \{0,1\}$)** entre $N = 1.000$ candidatos ($500$ sorteados com $Z=1$ e $500$ não sorteados com $Z=0$). Contudo, há adesão imperfeita: alguns sorteados não fazem o curso (*never-takers*) e alguns não sorteados pagam do próprio bolso para fazê-lo (*always-takers*). Os resultados observados são:
>
> | Grupo do Sorteio ($Z$) | Tamanho ($n$) | Taxa de Conclusão do Curso ($\bar{D}$) | Salário Mensal Médio ($\bar{Y}$) |
> | :--- | :---: | :---: | :---: |
> | **Sorteados ($Z = 1$)** | `500` | `0,65` ($65\%$, ou $325$ alunos) | R\$ 3.450,00 |
> | **Não Sorteados ($Z = 0$)** | `500` | `0,15` ($15\%$, ou $75$ alunos) | R\$ 3.150,00 |
> | **Diferença ($Z=1$ menos $Z=0$)** | — | **$\hat{\pi}_1 = +0{,}50$** *(1º Estágio)* | **$\widehat{\text{ITT}} = +\text{R\$ } 300{,}00$** *(Forma Reduzida)* |
>
> **Resolução em 3 Etapas (Identificando os 3 Perfis de Imbens–Angrist):**
> 1. **Primeiro Estágio (Relevância e *Compliance*):** $D_i = \pi_0 + \pi_1 Z_i + v_i \implies \hat{\pi}_1 = 0{,}65 - 0{,}15 = \mathbf{0{,}50}$. Sob monotonicidade, exatamente **$50\%$ da população são *compliers*** (fazem o curso se e somente se ganham o *voucher*), $15\%$ são *always-takers* ($\bar{D}_{Z=0}$) e $35\%$ são *never-takers* ($1 - \bar{D}_{Z=1}$). Calculando o erro-padrão da diferença de proporções: $\text{SE}(\hat{\pi}_1) = \sqrt{\frac{0{,}65(0{,}35)}{500} + \frac{0{,}15(0{,}85)}{500}} = \sqrt{0{,}00071} = 0{,}02665 \implies t = \frac{0{,}50}{0{,}02665} = 18{,}76 \implies \mathbf{F = t^2 = 352{,}1 \gg 10}$ (e muito acima até do limiar severo de $104{,}7$ de Lee et al., 2022: **instrumento fortíssimo**!).
> 2. **Forma Reduzida (*Intention-to-Treat* — ITT):** $Y_i = \gamma_0 + \gamma_1 Z_i + w_i \implies \widehat{\text{ITT}} = 3.450 - 3.150 = \mathbf{+\text{R\$ } 300{,}00}$. O simples fato de ganhar o *voucher* elevou o salário médio do grupo sorteado em R\$ $300{,}00$, mesmo com $35\%$ não usando o *voucher*!
> 3. **Segundo Estágio / Razão de Wald (LATE dos *Compliers*):** Como os *always-takers* e *never-takers* não mudaram de comportamento por causa de $Z$, todo o ganho de R\$ $300{,}00$ foi gerado pelos $50\%$ de *compliers*; logo, escalamos o ITT pela fração de *compliers*:
>    $$\hat{\beta}_{\text{Wald}} = \hat{\beta}_{\text{2SLS}} = \frac{\widehat{\text{ITT}}}{\hat{\pi}_1} = \frac{\text{R\$ } 300{,}00}{0{,}50} = \mathbf{+\text{R\$ } 600{,}00/\text{mês}}$$
>
> **Por Que um Instrumento Fraco é uma Bomba-Relógio?** Imagine agora um segundo instrumento $Z'$ muito fraco (ex.: enviar um e-mail de lembrete) que aumenta a adesão em apenas $\hat{\pi}_1' = \mathbf{0{,}02}$ ($2$ p.p., com $F = 2{,}1 < 10$). Suponha que o e-mail viole levemente a restrição de exclusão, elevando o salário diretamente em míseros R\$ $10{,}00$ (por lembrar o candidato de atualizar o currículo). Ao dividir pela minúscula taxa de *compliance* no denominador da razão de Wald:
> $$\text{Viés}_{\text{IV}} = \frac{\text{Violação direta de exclusão}}{\hat{\pi}_1'} = \frac{\text{R\$ } 10{,}00}{0{,}02} = \mathbf{+\text{R\$ } 500{,}00\text{ de viés explosivo!}}$$
> **Regra de Ouro:** Um denominador $\hat{\pi}_1$ próximo de zero age como uma **lupa gigantesca** que amplifica em $50\times$ qualquer imperfeição microscópica na restrição de exclusão! Jamais confie em uma estimativa 2SLS sem exibir explicitamente a regressão do 1º estágio e a estatística $F$ robusta (Kleibergen–Paap / Montiel Olea–Pflueger).

---

### 7.2.4 Diferenças-em-Diferenças (DiD): Do $2\times 2$ Clássico ao *Staggered DiD*

O desenho de **Diferenças-em-Diferenças (DiD)** é hoje o cavalo de batalha da avaliação de políticas públicas e estratégias corporativas. Suponha que um grupo de unidades **tratadas** ($G_i = 1$, ex.: empresas de um estado que adotou isenção fiscal ou lojas piloto de um novo preço) recebe uma intervenção no período pós-tratamento ($T_t = 1$), enquanto um grupo de **controle** ($G_i = 0$) não a recebe.

Na especificação canônica **$2 \times 2$**:

$$Y_{it} = \alpha + \gamma G_i + \lambda T_t + \tau_{\text{DiD}} (G_i \times T_t) + \varepsilon_{it}$$

O estimador $\hat{\tau}_{\text{DiD}}$ toma a diferença temporal do grupo tratado e subtrai a diferença temporal do grupo controle:

$$\hat{\tau}_{\text{DiD}} = \Big(\bar{Y}_{G=1,\, T=1} - \bar{Y}_{G=1,\, T=0}\Big) - \Big(\bar{Y}_{G=0,\, T=1} - \bar{Y}_{G=0,\, T=0}\Big)$$

A dupla diferenciação elimina simultaneamente: (i) diferenças permanentes de nível entre tratados e controles (mesmo que as empresas tratadas sejam maiores ou mais produtivas desde o início) e (ii) choques macroeconômicos comuns a ambos os grupos ao longo do tempo.

#### A Hipótese de Tendências Paralelas e o *Event Study*

A identificação do ATT pelo DiD depende crucialmente da **Hipótese de Tendências Paralelas**: na ausência da intervenção, o grupo tratado teria seguido exatamente a mesma trajetória média temporal que o grupo controle:

$$\mathbb{E}\Big[Y_{i,1}(0) - Y_{i,0}(0) \;\Big|\; G_i = 1\Big] = \mathbb{E}\Big[Y_{i,1}(0) - Y_{i,0}(0) \;\Big|\; G_i = 0\Big]$$

Note que esta hipótese é **sensível à forma funcional** (tendências paralelas em níveis $\neq$ tendências paralelas em logaritmos quando os níveis iniciais diferem!). Embora o contrafactual pós-tratamento seja inobservável, podemos — e devemos — testá-la indiretamente nos períodos **pré-tratamento** por meio de um **Estudo de Eventos (*Event Study*)**:

$$Y_{it} = \alpha_i + \lambda_t + \sum_{\substack{k = -K \\ k \neq -1}}^{L} \delta_k \cdot \mathbf{1}\{t - E_i = k\} + u_{it}$$

onde $E_i$ é a data do evento (tratamento) e normalizamos o período imediatamente anterior $k = -1$ em zero. Se os coeficientes pré-tratamento ($\hat{\delta}_{-K}, \dots, \hat{\delta}_{-2}$) forem estatisticamente indistinguíveis de zero e sem tendência ascendente/descendente (*no pre-trends*), ganhamos forte evidência de suporte às tendências paralelas; já os coeficientes pós-tratamento ($\hat{\delta}_0, \hat{\delta}_1, \dots, \hat{\delta}_L$) revelam a dinâmica de maturação ou decaimento do efeito ao longo do tempo. *(Nota de fronteira: Roth, 2022 e Rambachan & Roth, 2023 alertam contra testar pré-tendências com baixo poder e propõem análise de sensibilidade `HonestDiD` limitando quão grande a violação das tendências paralelas teria de ser para anular a conclusão.)*

#### A Revolução do DiD Escalonado (*Staggered DiD*, 2021–2026)

Durante décadas, quando diferentes estados ou empresas adotavam uma política em **datas diferentes** (adoção escalonada / *staggered adoption*), economistas estimavam simplesmente uma regressão *Two-Way Fixed Effects* (TWFE): $Y_{it} = \alpha_i + \lambda_t + \beta_{\text{TWFE}} D_{it} + u_{it}$.

Entre 2020 e 2022, uma verdadeira revolução metodológica — liderada por **Andrew Goodman-Bacon (2021)**, **Brantly Callaway & Pedro Sant'Anna (2021)**, **de Chaisemartin & D'Haultfœuille (2020)** e **Sun & Abraham (2021)** — revelou um defeito matemático grave no TWFE tradicional. O **Teorema de Decomposição de Goodman-Bacon (2021)** provou que $\hat{\beta}_{\text{TWFE}}$ é uma média ponderada de **todos os possíveis pares DiD $2 \times 2$** nos dados, o que inclui **comparações proibidas (*forbidden comparisons*)** nas quais **unidades que já foram tratadas anteriormente servem como "grupo controle"** para unidades tratadas mais tarde!

Se o efeito do tratamento não for constante no tempo (por exemplo, se crescer gradualmente após a adoção), o grupo "já tratado" ainda está mudando por causa da própria política, o que gera **pesos negativos** na média ponderada — podendo até fazer $\hat{\beta}_{\text{TWFE}}$ apresentar **sinal oposto** ao verdadeiro efeito causal mesmo quando o efeito real é positivo para 100% das unidades!

**A Solução Moderna — Callaway & Sant'Anna (2021):** Em vez de misturar todas as coortes numa única regressão TWFE, estima-se separadamente o efeito médio grupo-tempo $\text{ATT}(g, t)$ para cada coorte $g$ (definida pelo período em que começou o tratamento) em cada período $t$, comparando-a **exclusivamente** com unidades limpas (*never-treated* ou *not-yet-treated*):

$$\text{ATT}(g, t) = \mathbb{E}\Big[Y_t - Y_{g-1} \;\Big|\; G = g\Big] - \mathbb{E}\Big[Y_t - Y_{g-1} \;\Big|\; C = 1\Big] \qquad (t \ge g)$$

onde $C = 1$ denota o grupo nunca tratado (*never-treated*, sob tendências paralelas incondicionais e ausência de antecipação). Em seguida, os $\widehat{\text{ATT}}(g, t)$ são agregados com pesos estritamente não-negativos (por tempo relativo ao evento, por coorte ou em média geral). Alternativas igualmente robustas incluem o estimador de imputação de **Borusyak, Jaravel & Spiess (2024)** e o *Stacked DiD* de Cengiz et al. (2019).

> #### Exemplo Resolvido em Detalhe 7.6 — DiD $2 \times 2$ Clássico e a Patologia dos Pesos Negativos de Goodman–Bacon no *Staggered DiD* (Resolvida por Callaway–Sant'Anna)
>
> **Parte A — DiD $2 \times 2$ Canônico (Campanha de Entrega Grátis em Lojas Piloto):**
> Uma rede de varejo implanta entrega grátis no estado de Minas Gerais ($G=1$, grupo tratado) em julho, mantendo São Paulo ($G=0$, controle) inalterado. As vendas médias mensais (em R\$ mil/loja) são:
> - **Minas Gerais (Tratado):** Antes $= 120$, Depois $= 148 \implies \Delta_{\text{MG}} = 148 - 120 = \mathbf{+28}$.
> - **São Paulo (Controle):** Antes $= 200$, Depois $= 210 \implies \Delta_{\text{SP}} = 210 - 200 = \mathbf{+10}$ *(choque macroeconômico comum do trimestre!)*.
> - **Estimador DiD:** $\hat{\tau}_{\text{DiD}} = \Delta_{\text{MG}} - \Delta_{\text{SP}} = 28 - 10 = \mathbf{+\text{R\$ } 18\text{ mil/loja}}$. Note que, apesar de São Paulo vender muito mais em nível ($200$ vs. $120$), o DiD exige apenas que as **variações** na ausência do programa fossem paralelas ($+10$ em ambos os estados).
>
> **Parte B — Como o TWFE Quebra no *Staggered DiD* (Pesos Negativos de Goodman–Bacon):**
> Agora suponha que a política é adotada em **datas escalonadas** ao longo de $T = 3$ períodos ($t = 1, 2, 3$) por 3 coortes de igual tamanho:
> - **Tendência macro comum (na ausência de tratamento):** todos começam em $10$ no período $t=1$, sobem para $11$ em $t=2$ ($+1$) e para $12$ em $t=3$ ($+1$).
> - **Coorte Precoce ($E$, tratada em $g=2$):** Efeito causal **dinâmico crescente**: **$+2$** no 1º ano pós-adoção ($t=2$) e **$+6$** no 2º ano pós-adoção ($t=3$, aprendizado operacional!).
> - **Coorte Tardia ($L$, tratada em $g=3$):** Efeito causal de **$+2$** no seu 1º ano pós-adoção ($t=3$).
> - **Grupo Nunca Tratado ($U$):** Sempre controle ($D_{Ut} = 0$).
>
> **Média Verdadeira dos Efeitos Causais Tratados:** $\text{ATT}_{\text{verdadeiro}} = \frac{\text{ATT}(E,2) + \text{ATT}(E,3) + \text{ATT}(L,3)}{3} = \frac{2 + 6 + 2}{3} = \mathbf{+3{,}3333}$.
>
> | Coorte ($g$) | $t = 1$ ($Y$ / $D$) | $t = 2$ ($Y$ / $D$) | $t = 3$ ($Y$ / $D$) | Efeitos Causais Verdadeiros |
> | :--- | :---: | :---: | :---: | :--- |
> | **Precoce ($E$, $g=2$)** | `10` ($D=0$) | `13` ($D=1$) | `18` ($D=1$) | $\tau_{E,2} = +2$, $\tau_{E,3} = +6$ |
> | **Tardia ($L$, $g=3$)** | `10` ($D=0$) | `11` ($D=0$) | `14` ($D=1$) | $\tau_{L,3} = +2$ |
> | **Nunca Tratada ($U$)** | `10` ($D=0$) | `11` ($D=0$) | `12` ($D=0$) | — |
>
> **1. O Desastre do TWFE Clássico ($Y_{it} = \alpha_i + \lambda_t + \beta_{\text{TWFE}} D_{it} + u_{it}$):**
> Aplicando a dupla centralização $\ddot{D}_{gt} = D_{gt} - \bar{D}_g - \bar{D}_t + \bar{D}$ e $\ddot{Y}_{gt} = Y_{gt} - \bar{Y}_g - \bar{Y}_t + \bar{Y}$, obtemos exatamente:
> $$\hat{\beta}_{\text{TWFE}} = \frac{\sum \ddot{D}_{gt}\ddot{Y}_{gt}}{\sum \ddot{D}_{gt}^2} = \mathbf{+2{,}0000} \quad (\text{subestima o efeito real } +3{,}3333 \text{ em } \mathbf{-40\%}!)$$
> *Por que isso ocorreu? Veja a Decomposição de Goodman–Bacon nos pares $2\times 2$:*
> - Par limpo 1 ($E$ vs. $U$, $t=1 \to \{2,3\}$): média pós $(13+18)/2 - 10 = 5{,}5$ menos $(11+12)/2 - 10 = 1{,}5 \implies \widehat{\text{DiD}}_1 = \mathbf{+4{,}00}$.
> - Par limpo 2 ($L$ vs. $U$, $\{1,2\} \to 3$): $14 - 10{,}5 = 3{,}5$ menos $12 - 10{,}5 = 1{,}5 \implies \widehat{\text{DiD}}_2 = \mathbf{+2{,}00}$.
> - Par limpo 3 ($E$ vs. $L$ *ainda não tratada*, $t=1 \to 2$): $(13-10) - (11-10) = \mathbf{+2{,}00}$.
> - **PAR PROIBIDO ($L$ usando $E$ *já tratada* como controle, $t=2 \to 3$):**
>   $$\widehat{\text{DiD}}_{\text{proibido}} = (Y_{L,3} - Y_{L,2}) - (Y_{E,3} - Y_{E,2}) = (14 - 11) - (18 - 13) = 3 - 5 = \mathbf{-2{,}00\text{ (NEGATIVO!)}}$$
> O TWFE tratou a variação dinâmica de $E$ ($+4$ de maturação do efeito!) como se fosse uma "tendência de controle" e **subtraiu $-4$** do ganho de $L$, fabricando um efeito negativo de $-2{,}00$! Pior ainda: se o efeito de $E$ saltasse de $+1$ em $t=2$ para $+10$ em $t=3$ (com $L = +1$, média verdadeira $= \mathbf{+4{,}00}$), o par proibido daria $-8{,}00$ e o $\hat{\beta}_{\text{TWFE}}$ colapsaria para **$+1{,}00$** (e, na ausência do grupo $U$, o $\hat{\beta}_{\text{TWFE}}$ ficaria literalmente **negativo**, $-3{,}50$, embora 100% das unidades tivessem efeito positivo!).
>
> **2. A Cura de Callaway & Sant'Anna (2021) Passo a Passo:**
> Estimando cada $\widehat{\text{ATT}}(g, t)$ **apenas** contra o controle limpo nunca tratado ($U$), usando o período $g-1$ imediatamente anterior à adoção como referência:
> - $\widehat{\text{ATT}}(E, 2) = (Y_{E,2} - Y_{E,1}) - (Y_{U,2} - Y_{U,1}) = (13 - 10) - (11 - 10) = \mathbf{+2{,}00}$
> - $\widehat{\text{ATT}}(E, 3) = (Y_{E,3} - Y_{E,1}) - (Y_{U,3} - Y_{U,1}) = (18 - 10) - (12 - 10) = \mathbf{+6{,}00}$
> - $\widehat{\text{ATT}}(L, 3) = (Y_{L,3} - Y_{L,2}) - (Y_{U,3} - Y_{U,2}) = (14 - 11) - (12 - 11) = \mathbf{+2{,}00}$
> - **Agregação simples com pesos positivos ($1/3$ cada):** $\widehat{\text{ATT}}_{\text{CS}} = \frac{2{,}00 + 6{,}00 + 2{,}00}{3} = \mathbf{+3{,}3333}$ — **exatidão cirúrgica com zero contaminação!**

---

### 7.2.5 Regressão Descontínua (RDD) e Controle Sintético (Abadie)

#### Regressão Descontínua (*Regression Discontinuity Design* — RDD)

Muitas regras econômicas, financeiras e regulatórias impõem **limiares arbitrários (*cutoffs*)** sobre uma variável contínua $X_i$ (chamada *running variable*): empresas com faturamento até R\$ 4,8 milhões entram no Simples Nacional; clientes com *credit score* $\ge 700$ recebem aprovação automática de crédito; candidatos que passam de 50% dos votos vencem uma eleição; alunos acima da nota de corte ganham bolsa. A intuição brilhante do RDD é que **unidades imediatamente abaixo ($c - \epsilon$) e imediatamente acima ($c + \epsilon$) do limiar $c$ são estatisticamente idênticas em todas as características observáveis e não-observáveis**, constituindo um **experimento aleatório local** na vizinhança de $c$.

1. **RDD *Sharp* (Nítido):** O tratamento é função determinística do corte: $D_i = \mathbf{1}\{X_i \ge c\}$. O efeito causal local no corte é simplesmente o salto na expectativa condicional:
   $$\tau_{\text{SRD}} = \lim_{x \downarrow c} \mathbb{E}[Y_i \mid X_i = x] - \lim_{x \uparrow c} \mathbb{E}[Y_i \mid X_i = x]$$
2. **RDD *Fuzzy* (Difuso):** Cruzar o corte $c$ apenas **aumenta a probabilidade** de tratamento (por exemplo, elegibilidade a um programa de bolsa eleva a adesão de 20% para 75%, sem atingir 100%). Nesse caso, o indicador $\mathbf{1}\{X_i \ge c\}$ funciona como uma variável instrumental local, e o estimador assume a forma de uma razão de Wald no limite:
   $$\tau_{\text{FRD}} = \frac{\lim_{x \downarrow c} \mathbb{E}[Y_i \mid X_i = x] - \lim_{x \uparrow c} \mathbb{E}[Y_i \mid X_i = x]}{\lim_{x \downarrow c} \mathbb{E}[D_i \mid X_i = x] - \lim_{x \uparrow c} \mathbb{E}[D_i \mid X_i = x]}$$

**Boas Práticas Modernas em RDD (Calonico, Cattaneo & Titiunik — CCT, 2014):**
- **Nunca** ajuste polinômios globais de alta ordem (Gelman & Imbens, 2019 mostraram que polinômios de grau 3–5 geram pesos aberrantes e falsos positivos); utilize **regressão polinomial local linear** (grau 1) com kernel triangular e largura de banda (*bandwidth*) ótima + correção de viés robusto de CCT.
- **Teste de Manipulação (McCrary, 2008 / Cattaneo-Jansson-Ma, 2020):** Se os agentes conseguirem manipular precisamente $X_i$ para cair do lado favorável do corte (ex.: empresas fraudando faturamento para ficar em R\$ 4,79 milhões), haverá um acúmulo anormal (*bunching*) na densidade de $X_i$ logo antes ou depois de $c$, invalidando a identificação. O teste de continuidade da densidade em $c$ é diagnóstico obrigatório.

#### Método de Controle Sintético (Abadie, Diamond & Hainmueller, 2010, 2015)

E quando apenas **uma única unidade agregada** recebe o tratamento — um único país (Reunificação Alemã, Brexit), um único estado (reforma tributária da Califórnia) ou uma única grande metrópole (pedágio urbano em Londres)? O DiD tradicional fica frágil porque a escolha subjetiva de "qual país/estado usar como controle" pode distorcer toda a conclusão, e não há $N$ suficiente para erros-padrão assintóticos usuais.

**Alberto Abadie** e coautores criaram o **Método de Controle Sintético (*Synthetic Control Method* — SCM)**, descrito por Susan Athey e Guido Imbens como *"a inovação mais importante na literatura de avaliação de políticas dos últimos 15 anos"*.

Suponha que a unidade $1$ é tratada no período $T_0 + 1$, e temos um grupo doador (*donor pool*) de $J$ unidades não-tratadas ($j = 2, \dots, J+1$). Em vez de escolher um único controle ou dar peso igual a todos, o SCM constrói um **gêmeo sintético** da unidade tratada como uma **combinação convexa** das unidades doadoras:

$$W = (w_2, \dots, w_{J+1})^\top, \qquad w_j \ge 0 \;\; \forall j, \qquad \sum_{j=2}^{J+1} w_j = 1$$

Os pesos ótimos $W^*$ resolvem um problema de programação quadrática que minimiza a distância entre os preditores pré-tratamento da unidade tratada ($X_1$, incluindo trajetórias pré-tratamento de $Y$ e covariáveis estruturais) e os do controle sintético ($X_0 W$):

$$W^* = \arg\min_{W \in \Delta^{J-1}} (X_1 - X_0 W)^\top V (X_1 - X_0 W)$$

onde $V$ é uma matriz diagonal simétrica positiva-semidefinida que pondera o poder preditivo de cada característica. Uma vez obtido $W^*$, o efeito causal estimado em cada período pós-tratamento $t > T_0$ é a lacuna entre o real e o contrafactual sintético:

$$\hat{\tau}_{1t} = Y_{1t} - \sum_{j=2}^{J+1} w_j^* Y_{jt}$$

Como fazer inferência estatística com apenas 1 unidade tratada? Por **testes de permutação (placebos no espaço)**: aplica-se o mesmo algoritmo de controle sintético fingindo que cada uma das $J$ unidades doadoras não-tratadas recebeu o tratamento em $T_0$, e calcula-se a razão entre o erro quadrático médio pós-tratamento e pré-tratamento ($\text{RMSPE}_{\text{pós}} / \text{RMSPE}_{\text{pré}}$). Se a unidade realmente tratada exibir uma razão maior do que quase todos os placebos (ex.: 1º lugar entre 20 unidades $\implies p = 1/20 = 0{,}05$), temos forte evidência causal. Na fronteira recente, **Arkhangelsky, Athey, Hirshberg, Imbens & Wager (2021)** unificaram DiD e SCM no ***Synthetic Difference-in-Differences* (SDID)**, adicionando pesos temporais e intercepto de nível para máxima robustez.

> #### Exemplo Resolvido em Detalhe 7.7 — RDD *Sharp* vs. *Fuzzy* e Controle Sintético na Prática
>
> **Parte A — RDD *Sharp* vs. *Fuzzy* em Política de Crédito (*Cutoff* de *Score* $c = 700$):**
> Um banco oferece aprovação automática de empréstimo pessoal ($D = 1$) a clientes cujo *credit score* ($X_i$) atinge $c = 700$. Analisando clientes na faixa estreita local $X_i \in [690;\; 710]$ via regressão polinomial local linear, o limite da taxa de compra em loja parceira ($Y$) logo abaixo do corte é $\lim_{x \uparrow 700}\mathbb{E}[Y\mid X=x] = 32{,}0\%$ e logo acima do corte é $\lim_{x \downarrow 700}\mathbb{E}[Y\mid X=x] = 36{,}8\%$ — um salto líquido no resultado de **$+4{,}8$ pontos percentuais**.
> - **Cenário 1 — RDD *Sharp* (Regra 100% Automática):** $0\%$ dos clientes abaixo de 700 recebem crédito e $100\%$ acima de 700 recebem ($\Delta D = 1{,}00$). Logo:
>   $$\hat{\tau}_{\text{SRD}} = +4{,}8\text{ p.p.} \quad (\text{efeito causal local exato no limiar } c = 700!)$$
> - **Cenário 2 — RDD *Fuzzy* (Gerente Pode Contornar a Regra):** Na prática, gerentes abrem exceções para $20\%$ dos clientes logo abaixo de 700, e $20\%$ dos aprovados acima de 700 desistem da proposta (adesão salta de $20\%$ para $80\%$, isto é, $\Delta D = 0{,}80 - 0{,}20 = \mathbf{0{,}60}$). Aplicar a fórmula *Sharp* subestimaria o efeito em $40\%$! Aplicando a razão de Wald local do **RDD *Fuzzy***:
>   $$\hat{\tau}_{\text{FRD}} = \frac{\Delta Y}{\Delta D} = \frac{+4{,}8\text{ p.p.}}{0{,}60} = \mathbf{+8{,}0\text{ p.p.}}$$
>   *(Atenção crítica: essa estimativa vale localmente em torno do score $700$; extrapolar $+8{,}0$ p.p. para clientes com score $400$ ou $900$ exige hipóteses externas de validade!)*
>
> **Parte B — Construção Explícita de um Controle Sintético (Reforma Tributária Estadual):**
> O Estado **A** aprova uma redução estrutural de ICMS industrial no Ano 3 ($T_0 = 2$). Temos três estados doadores não tratados (**B**, **C**, **D**) com crescimento real do PIB industrial (%) nos Anos 1 e 2 (pré-tratamento) e no Ano 3 (pós-tratamento):
>
> | Estado | Ano 1 (Pré) | Ano 2 (Pré) | Ano 3 (Pós) | Peso Ótimo $w_j^*$ |
> | :--- | :---: | :---: | :---: | :---: |
> | **Estado A (Tratado)** | `2,60%` | `3,40%` | **`6,20%`** | — |
> | Estado B (Doador) | `2,00%` | `3,00%` | `2,50%` | **`0,60`** |
> | Estado C (Doador) | `3,50%` | `4,00%` | `3,25%` | **`0,40`** |
> | Estado D (Doador) | `1,00%` | `1,50%` | `1,80%` | **`0,00`** |
> | **Estado A Sintético ($0{,}6 B + 0{,}4 C$)** | **`2,60%`** | **`3,40%`** | **`2,80%`** | $\sum w_j^* = 1{,}00$ |
>
> **Conferência dos Pesos Convexos ($w_j \ge 0, \sum w_j = 1$):**
> - Pré-tratamento Ano 1: $0{,}60(2{,}00) + 0{,}40(3{,}50) = 1{,}20 + 1{,}40 = \mathbf{2{,}60\%}$ (encaixe exato em $A$!).
> - Pré-tratamento Ano 2: $0{,}60(3{,}00) + 0{,}40(4{,}00) = 1{,}80 + 1{,}60 = \mathbf{3{,}40\%}$ (encaixe exato em $A$, $\text{RMSPE}_{\text{pré}} = 0{,}00\%$!).
> - Contrafactual sintético no Ano 3 (o que teria ocorrido em A sem a reforma): $0{,}60(2{,}50) + 0{,}40(3{,}25) = 1{,}50 + 1{,}30 = \mathbf{2{,}80\%}$.
> - **Efeito Causal Estimado da Reforma no Ano 3:** $\hat{\tau}_{A,3} = 6{,}20\% - 2{,}80\% = \mathbf{+3{,}40\text{ p.p.}}$ de crescimento adicional do PIB industrial! Note que se o analista usasse a média simples não ponderada dos três doadores (como em um DiD ingênuo), o controle pré-tratamento teria trajetória incompatível ($2{,}17\%$ e $2{,}83\%$) e produziria um contrafactual distorcido.

---

## 7.3 Fronteira Causal + Machine Learning — Double/Debiased Machine Learning (Chernozhukov et al.)

### 7.3.1 Por que Jogar Machine Learning Ingênuo em Regressões Causais Falha?

Com a explosão de dados corporativos de alta dimensão — milhares de variáveis demográficas, histórico de cliques, texto, balanços contábeis e *features* geoespaciais ($p$ grande, muitas vezes comparável a $N$, com interações fortemente não-lineares) —, surge uma tentação irresistível: *"por que não substituo os controles lineares do MQO por um Lasso, Random Forest, XGBoost ou Rede Neural no modelo $Y = \theta_0 D + g_0(X) + U$?"*

A resposta matemática demonstrada por **Victor Chernozhukov, Denis Chetverikov, Mert Demirer, Esther Duflo (Nobel 2019), Christian Hansen, Whitney Newey e James Robins (2018)** é contundente: **o uso ingênuo (*plug-in*) de Machine Learning para estimar parâmetros causais produz estimadores gravemente viesados e intervalos de confiança completamente inválidos!**

Dois mecanismos destroem o ML ingênuo:

1. **Viés de Regularização (*Regularization Bias*):** Algoritmos modernos de ML (Lasso, Ridge, árvores com poda, redes neurais com *weight decay*) deliberadamente **introduzem viés para reduzir variância**, otimizando o erro quadrático médio de predição $\mathbb{E}[(Y - \hat{Y})^2]$. Ao fazer isso, o Lasso pode zerar — ou o Ridge/Random Forest pode encolher severamente — uma covariável $X_j$ que tem efeito moderado sobre $Y$, mas **forte correlação com o tratamento $D$**. Esse encolhimento vaza diretamente como Viés de Variável Omitida para o parâmetro causal $\hat{\theta}$! Formalmente, enquanto o erro padrão decai à taxa paramétrica $O(N^{-1/2})$, o viés de regularização decai à taxa lenta do ML $O(N^{-\varphi})$ com $\varphi < 1/2$. Logo, o erro escalado $\sqrt{N}(\hat{\theta}_{\text{ingênuo}} - \theta_0) \to \infty$: o estimador **perde a consistência $\sqrt{N}$** e seu intervalo de confiança de 95% pode ter cobertura real de 0%!
2. **Viés de Sobreajuste (*Overfitting Bias*):** Se você treinar uma Random Forest ou Gradient Boosting superflexível $\hat{g}(X)$ nos **mesmos dados** em que estima $\hat{\theta}$, a função $\hat{g}(X)$ memorizará parte do ruído $U_i$, induzindo correlação espúria entre o erro de estimação $(\hat{g} - g_0)$ e o resíduo estrutural $U$.

#### Anatomia Matemática da Falha do Estimador *Plug-In*: Decomposição Exata da $\sqrt{N}$-Inconsistência

Para enxergar com clareza cristalina **por que** o estimador ingênuo (*plug-in*) falha — e por que o DML é uma das maiores conquistas da econometria do século XXI —, escreva o modelo parcialmente linear:

$$Y_i = \theta_0 D_i + g_0(X_i) + U_i, \qquad D_i = m_0(X_i) + V_i$$

onde $V_i$ é a variação exógena (não previsível por $X_i$) do tratamento e $m_0(X_i) = \mathbb{E}[D_i \mid X_i]$ captura como os confundidores $X_i$ determinam quem recebe o tratamento. Imagine agora que o analista tente o caminho "óbvio" (*plug-in* / *single-ML*): estima $\hat{g}(X)$ usando um algoritmo de Machine Learning (ex.: Lasso, Ridge, XGBoost ou Rede Neural), subtrai $\hat{g}(X_i)$ de $Y_i$ e regride $(Y_i - \hat{g}(X_i))$ diretamente em $D_i$:

$$\hat{\theta}_{\text{plug-in}} = \frac{\sum_{i=1}^N D_i \big(Y_i - \hat{g}(X_i)\big)}{\sum_{i=1}^N D_i^2}$$

Substituindo $Y_i = \theta_0 D_i + g_0(X_i) + U_i$ e multiplicando ambos os lados por $\sqrt{N}$, obtemos a **decomposição reveladora do erro escalado**:

$$\sqrt{N}\big(\hat{\theta}_{\text{plug-in}} - \theta_0\big) = \underbrace{\frac{\frac{1}{\sqrt{N}}\sum_{i=1}^N D_i U_i}{\frac{1}{N}\sum_{i=1}^N D_i^2}}_{\text{Termo A: Ruído Gaussiano } O_p(1)} \;+\; \underbrace{\frac{\frac{1}{\sqrt{N}}\sum_{i=1}^N m_0(X_i)\big(g_0(X_i) - \hat{g}(X_i)\big)}{\frac{1}{N}\sum_{i=1}^N D_i^2}}_{\text{Termo B: VIÉS DE REGULARIZAÇÃO } \to \pm\infty!} \;+\; \underbrace{\frac{\frac{1}{\sqrt{N}}\sum_{i=1}^N V_i\big(g_0(X_i) - \hat{g}(X_i)\big)}{\frac{1}{N}\sum_{i=1}^N D_i^2}}_{\text{Termo C: Viés de Overfitting (se in-sample)}}$$

Examine cada um dos três termos como um cirurgião:
- **Termo A (Ruído Amostral Benigno):** Pelo Teorema Central do Limite, converge para uma Normal centrada em zero. É a única parte que deveria existir!
- **Termo B (O Assassino — Viés de Regularização):** Observe o numerador: $\frac{1}{\sqrt{N}}\sum m_0(X_i)(g_0(X_i) - \hat{g}(X_i))$. Como o Machine Learning regulariza $\hat{g}(X)$ (encolhendo coeficientes para zero ou podando folhas de árvores para otimizar a predição fora da amostra), o erro de aproximação $(g_0 - \hat{g})$ decai muito mais devagar do que $N^{-1/2}$ — tipicamente à taxa $O_p(N^{-1/4})$ ou $O_p(N^{-1/3})$! Mas no Termo B esse erro lento é multiplicado por **$\sqrt{N}$** (pois há uma soma de $N$ termos com sinal sistematicamente correlacionado com $m_0(X_i)$)! O resultado é catastrófico:
  $$\sqrt{N} \cdot O_p(N^{-1/4}) = O_p(N^{+1/4}) \longrightarrow \infty!$$
  *Intuição econômica concreta:* Suponha que o modelo verdadeiro tenha um confundidor $X_1$ que explica $10\%$ da receita $Y$ e $80\%$ da decisão de conceder desconto $D$. Um Lasso otimizado para prever $Y$ encolhe o peso de $X_1$ em apenas $15\%$ (reduzindo a variância da predição de $Y$). Esses $15\%$ "sobrando" de $X_1$ no resíduo $Y - \hat{g}(X)$ são imediatamente **absorvidos pelo coeficiente $\hat{\theta}$ de $D$** porque $D$ é altamente correlacionado com $X_1$! O algoritmo de ML acertou fantasticamente a predição de $Y$ ($R^2 = 0{,}92$), mas **destruiu a estimativa causal $\hat{\theta}$** — e pior, como o erro-padrão clássico continua encolhendo como $1/\sqrt{N}$, o intervalo de confiança de $95\%$ fica cada vez mais estreito **em torno do número errado**, atingindo cobertura real próxima de $0\%$!
- **Termo C (O Segundo Assassino — *Own-Observation Overfitting*):** Se $\hat{g}$ foi treinado na mesma amostra em que avaliamos $\hat{\theta}$, uma Random Forest profunda ou Gradient Boosting memoriza os choques individuais $U_i$ (e se $V_i$ e $U_i$ tiverem qualquer flutuação amostral conjunta ou alta dimensionalidade $p \sim N$, $g_0 - \hat{g}$ correlaciona-se diretamente com $V_i$ e $U_i$), violando a ortogonalidade empírica!

#### Como a Ortogonalização de Neyman + *Cross-Fitting* Aniquilam Simultaneamente os Termos B e C

A genialidade de **Chernozhukov et al. (2018)** consiste em atacar os dois assassinos com precisão cirúrgica:
1. **Para matar o Termo B (Viés de Regularização):** Em vez de usar $D_i = m_0(X_i) + V_i$ no estimador, **expurgamos também $m_0(X_i)$ de $D_i$** usando um **segundo modelo de Machine Learning** $\hat{m}(X)$ (daí o nome **Double** Machine Learning!) e expurgamos $\ell_0(X_i) = \mathbb{E}[Y_i \mid X_i]$ de $Y_i$ via $\hat{\ell}(X)$. Assim, o termo problemático $m_0(X_i)$ desaparece do numerador e dá lugar ao **produto de dois erros pequenos**:
   $$\frac{1}{\sqrt{N}}\sum_{i=1}^N \big(m_0(X_i) - \hat{m}(X_i)\big)\big(g_0(X_i) - \hat{g}(X_i)\big) \sim \sqrt{N} \cdot O_p(N^{-1/4}) \cdot O_p(N^{-1/4}) = o_p(1) \longrightarrow 0!$$
   *Intuição aritmética inesquecível:* Se um algoritmo de ML tem um erro de aproximação de **$5\%$** ($0{,}05$), no estimador *plug-in* esse erro entra **linearmente** ($0{,}05$) e contamina gravemente $\hat{\theta}$. Na equação Neyman-ortogonal do DML, esse erro entra **multiplicado pelo erro do segundo algoritmo** ($0{,}05 \times 0{,}05 = \mathbf{0{,}0025}$ — vinte vezes menor!). Em termos de geometria funcional, o DML é a **extensão não-linear exata do Teorema de Frisch–Waugh–Lovell (FWL)**: em vez de projetar $Y$ e $D$ sobre o subespaço linear $\mathcal{C}(X)$ usando matrizes $M_X$, projetamos $Y$ e $D$ sobre o espaço não-linear de funções flexíveis de $X$ usando dois modelos de ML!
2. **Para matar o Termo C (Viés de Sobreajuste):** Ao treinar $\hat{\ell}^{(-k)}$ e $\hat{m}^{(-k)}$ exclusivamente nos outros $K-1$ *folds* ($I_k^c$) e prever **fora da amostra** no *fold* $I_k$, condicional aos dados de treino $I_k^c$ a função $\hat{g}^{(-k)}(\cdot)$ é **determinística** frente às observações independentes $i \in I_k$! Logo, $\mathbb{E}[V_i (g_0(X_i) - \hat{g}^{(-k)}(X_i)) \mid I_k^c, X_i] = (g_0(X_i) - \hat{g}^{(-k)}(X_i)) \cdot \underbrace{\mathbb{E}[V_i \mid X_i]}_{= 0} = \mathbf{0}$ exatamente! E como repetimos o procedimento rotacionando todos os $K$ *folds*, **100% das $N$ observações** contribuem para a estimação final de $\hat{\theta}_{\text{DML}}$, preservando eficiência assintótica plena sem o desperdício de $50\%$ da amostra que ocorreria num simples *train/test split*!

---

### 7.3.2 Os Dois Pilares do Double/Debiased Machine Learning (DML)

O **Double/Debiased Machine Learning (DML)** resolve simultaneamente ambos os problemas por meio de uma arquitetura elegante apoiada em dois pilares matemáticos:

```mermaid
flowchart TD
    DATA["Base de Dados Completa (Y, D, X de Alta Dimensão)"] --> SPLIT["Pilar 2: Cross-Fitting (Partição em K Folds disjuntos)"]
    SPLIT --> TRAIN["Treino nos K−1 Folds (Iₖᶜ): Ajustar dois modelos de ML"]
    TRAIN --> M1["Modelo 1 (Outcome): l̂(X) = 𝔼[Y | X]"]
    TRAIN --> M2["Modelo 2 (Treatment / Propensity): m̂(X) = 𝔼[D | X]"]
    M1 --> PRED["Predição Out-of-Sample no Fold k (Iₖ)"]
    M2 --> PRED
    PRED --> ORTHO["Pilar 1: Ortogonalização de Neyman (Partialling-Out)"]
    ORTHO --> RES["Resíduos Ortogonais: Ỹ = Y − l̂(X) e D̃ = D − m̂(X)"]
    RES --> EST["Estimador Final: Regredir Ỹ em D̃ (Normalidade Assintótica √N)"]
```

#### Pilar 1: Ortogonalização de Neyman (*Neyman Orthogonality*)

Considere o **Modelo Parcialmente Linear (PLM)** de Robinson (1988) em alta dimensão:

$$Y = \theta_0 D + g_0(X) + U, \qquad \mathbb{E}[U \mid D, X] = 0$$
$$D = m_0(X) + V, \qquad \mathbb{E}[V \mid X] = 0$$

Defina $\ell_0(X) = \mathbb{E}[Y \mid X] = \theta_0 m_0(X) + g_0(X)$. Subtraindo a esperança condicional a $X$ da primeira equação, obtemos uma relação puramente entre resíduos — exatamente a **generalização não-linear do Teorema de Frisch-Waugh-Lovell**:

$$Y - \ell_0(X) = \theta_0 \big(D - m_0(X)\big) + U$$

Isto corresponde a construir uma função de momentos (função escore) $\psi(W; \theta, \eta) = \big(Y - \ell(X) - \theta(D - m(X))\big)(D - m(X))$, onde $\eta = (\ell, m)$ são os **parâmetros incômodos (*nuisance parameters*)** estimados via Machine Learning. Esta função satisfaz a condição de **Ortogonalidade de Neyman**: a derivada de Gateaux da esperança do escore em relação aos modelos de ML avaliada no ponto verdadeiro é **identicamente nula**:

$$\partial_\eta \mathbb{E}\Big[\psi(W; \theta_0, \eta_0)\Big][\eta - \eta_0] = 0$$

**A Mágica Matemática da Ortogonalidade:** Porque a derivada de primeira ordem em relação aos erros de ML é **zero**, o viés transmitido a $\hat{\theta}_{\text{DML}}$ não depende do erro linear de cada algoritmo, mas apenas de termos **quadráticos / produtos de erros** dos dois modelos de ML (como demonstrado exatamente no Teorema 7.3):

$$\text{Viés}(\hat{\theta}_{\text{DML}}) = O_p\!\Big(\|\hat{\ell} - \ell_0\|_{L^2} \cdot \|\hat{m} - m_0\|_{L^2} + \|\hat{m} - m_0\|_{L^2}^2\Big)$$

Consequentemente, mesmo que o Lasso, Ridge, Random Forest ou Rede Neural convirja a uma taxa bem mais lenta que $N^{-1/2}$ — bastando que cada modelo de *nuisance* convirja mais rápido que a modestíssima taxa **$o_p(N^{-1/4})$**! — tanto o produto quanto o quadrado dos erros serão $o_p(N^{-1/4}) \cdot o_p(N^{-1/4}) = o_p(N^{-1/2})$, **desaparecendo completamente na escala $\sqrt{N}$!**

#### Pilar 2: *Cross-Fitting* ($K$-Fold Fora da Amostra)

Para eliminar o viés de overfitting sem desperdiçar dados (como ocorreria num simples *sample splitting* 50/50), particionamos a amostra aleatoriamente em $K$ blocos disjuntos $I_1, \dots, I_K$ (tipicamente $K=5$ ou $K=10$). Para cada bloco $k$:
1. Treinamos os modelos flexíveis de ML $\hat{\ell}^{(-k)}(\cdot)$ e $\hat{m}^{(-k)}(\cdot)$ utilizando **apenas os outros $K-1$ blocos** ($I_k^c$);
2. Calculamos os resíduos estritamente **fora da amostra** para todas as observações $i \in I_k$:
   $$\tilde{Y}_i = Y_i - \hat{\ell}^{(-k)}(X_i), \qquad \tilde{D}_i = D_i - \hat{m}^{(-k)}(X_i)$$
3. Agregando todos os $N$ resíduos fora da amostra, obtemos o estimador DML:

$$\hat{\theta}_{\text{DML}} = \frac{\sum_{i=1}^N \tilde{D}_i \tilde{Y}_i}{\sum_{i=1}^N \tilde{D}_i^2}$$

Chernozhukov et al. (2018) provam que, sob condições brandas, $\hat{\theta}_{\text{DML}}$ recupera a **consistência $\sqrt{N}$ e a normalidade assintótica exata**:

$$\sqrt{N}(\hat{\theta}_{\text{DML}} - \theta_0) \xrightarrow{d} \mathcal{N}\!\Big(0,\; \sigma_{\text{DML}}^2\Big), \qquad \widehat{\sigma}_{\text{DML}}^2 = \frac{\frac{1}{N}\sum_{i=1}^N \tilde{D}_i^2 \hat{U}_i^2}{\left(\frac{1}{N}\sum_{i=1}^N \tilde{D}_i^2\right)^2}$$

onde $\hat{U}_i = \tilde{Y}_i - \hat{\theta}_{\text{DML}} \tilde{D}_i$. No Projeto Prático deste capítulo (`cap07_econometria_did_var_garch.py`), veremos esta magia acontecer ao vivo: quando controles entram de forma não-linear em $Y$ e $D$, o MQO falha catastroficamente, o ML ingênuo fica viesado por regularização, e o DML com *cross-fitting* acerta o parâmetro estrutural $\theta_0$ com precisão cirúrgica!

> #### Exemplo Resolvido em Detalhe 7.8 — Algoritmo *Double/Debiased Machine Learning* (DML) Passo a Passo em 5 Etapas ($N = 8$, $K = 2$ Folds)
>
> Para eliminar qualquer mistério operacional sobre como o DML funciona linha a linha, executemos manualmente os **5 passos do algoritmo** sobre uma base sintética de $N = 8$ lojas onde desejamos estimar o efeito causal verdadeiro $\theta_0 = \mathbf{+2{,}00}$ de um desconto promocional ($D$) sobre a receita incremental ($Y$). Existe, porém, um confundidor contínuo $X$ (índice de localização) que afeta **não-linearmente** tanto a receita quanto a política de descontos segundo o processo gerador verdadeiro:
> $$D_i = \underbrace{0{,}5 X_i^2}_{m_0(X_i)} + V_i, \qquad Y_i = \mathbf{2{,}0}\,D_i + \underbrace{X_i^2}_{g_0(X_i)} + U_i \quad \implies \quad \ell_0(X_i) = \mathbb{E}[Y_i \mid X_i] = 2{,}0(0{,}5 X_i^2) + X_i^2 = 2{,}0 X_i^2$$
>
> **Dados Observados ($N = 8$) e Benchmark de Fracasso do MQO Linear:**
> Note que $X$ é simétrico em torno de zero ($\{-2, -1, +1, +2\}$), logo $X$ tem correlação linear **zero** com $X^2$! Se um analista rodar um **MQO linear padrão** $Y \sim 1 + D + X$, o controle linear $X$ não consegue capturar $X^2$ e o coeficiente estimado explode para **$\hat{\theta}_{\text{MQO linear}} = 2{,}7200$** (viés maciço de **$+36{,}0\%$**!). E se o analista usar um **ML *Plug-In* regularizado** que encolhe $\hat{g}(X)$ em $40\%$ (estimando $\hat{g}(X) = 0{,}6 X^2$ em vez de $1{,}0 X^2$) e regredir $(Y - \hat{g}(X))$ em $D$, ainda sofre um viés severo de regularização: **$\hat{\theta}_{\text{plug-in}} = 2{,}2880$** ($+14{,}4\%$ de erro!).
>
> **Agora executemos o DML (Ortogonalização de Neyman + *Cross-Fitting* $K=2$) em 5 passos:**
> - **Passo 1 — Partição Aleatória em $K = 2$ Folds Disjuntos:**
>   - **Fold 1 ($I_1$):** observações $i \in \{1, 2, 3, 4\}$.
>   - **Fold 2 ($I_2$):** observações $i \in \{5, 6, 7, 8\}$.
> - **Passo 2 — Treinamento dos Dois Modelos de ML (*Nuisance*) Fora de Cada Fold:**
>   Usamos um aprendiz flexível capaz de capturar não-linearidade quadrática (como uma árvore de regressão, *spline* ou polinômio regularizado):
>   - Treinando apenas no **Fold 2 ($I_2$)** para prever no **Fold 1**:
>     $$\hat{m}^{(-1)}(X) = 0{,}000 + 0{,}500 X^2, \qquad \hat{\ell}^{(-1)}(X) = +0{,}833 + 1{,}667 X^2$$
>   - Treinando apenas no **Fold 1 ($I_1$)** para prever no **Fold 2**:
>     $$\hat{m}^{(-2)}(X) = 0{,}000 + 0{,}500 X^2, \qquad \hat{\ell}^{(-2)}(X) = -0{,}833 + 2{,}333 X^2$$
>   *(Observe que ambos os modelos $\hat{\ell}^{(-1)}$ e $\hat{\ell}^{(-2)}$ erraram individualmente o coeficiente verdadeiro $2{,}000$ de $X^2$ por causa do ruído amostral pequeno — um subestimou para $1{,}667$ e o outro superestimou para $2{,}333$! Veja agora a magia da ortogonalidade de Neyman absorver esse erro!)*
> - **Passo 3 — Predição *Out-of-Sample* e Resíduos Ortogonais ($\tilde{D}_i = D_i - \hat{m}^{(-k)}(X_i)$ e $\tilde{Y}_i = Y_i - \hat{\ell}^{(-k)}(X_i)$):**
>
> | $i$ | Fold | $X_i$ | $D_i$ | $Y_i$ | $\hat{m}^{(-k)}(X_i)$ | $\hat{\ell}^{(-k)}(X_i)$ | $\tilde{D}_i = D_i - \hat{m}$ | $\tilde{Y}_i = Y_i - \hat{\ell}$ | $\tilde{D}_i \tilde{Y}_i$ | $\tilde{D}_i^2$ |
> | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
> | 1 | $I_1$ | `-2` | `3,00` | `10,50` | `2,00` | `7,50` | **`+1,00`** | **`+3,00`** | `+3,00` | `1,00` |
> | 2 | $I_1$ | `-1` | `-0,50` | `-0,50` | `0,50` | `2,50` | **`-1,00`** | **`-3,00`** | `+3,00` | `1,00` |
> | 3 | $I_1$ | `+1` | `1,50` | `3,50` | `0,50` | `2,50` | **`+1,00`** | **`+1,00`** | `+1,00` | `1,00` |
> | 4 | $I_1$ | `+2` | `1,00` | `6,50` | `2,00` | `7,50` | **`-1,00`** | **`-1,00`** | `+1,00` | `1,00` |
> | 5 | $I_2$ | `-2` | `1,00` | `5,50` | `2,00` | `8,50` | **`-1,00`** | **`-3,00`** | `+3,00` | `1,00` |
> | 6 | $I_2$ | `-1` | `1,50` | `4,50` | `0,50` | `1,50` | **`+1,00`** | **`+3,00`** | `+3,00` | `1,00` |
> | 7 | $I_2$ | `+1` | `-0,50` | `0,50` | `0,50` | `1,50` | **`-1,00`** | **`-1,00`** | `+1,00` | `1,00` |
> | 8 | $I_2$ | `+2` | `3,00` | `9,50` | `2,00` | `8,50` | **`+1,00`** | **`+1,00`** | `+1,00` | `1,00` |
> | **SOMA** | — | $0$ | — | — | — | — | $0{,}00$ | $0{,}00$ | **`+16,00`** | **`8,00`** |
>
> - **Passo 4 — Regressão Final de $\tilde{Y}$ sobre $\tilde{D}$ e Erro-Padrão Robusto:**
>   $$\hat{\theta}_{\text{DML}} = \frac{\sum_{i=1}^8 \tilde{D}_i \tilde{Y}_i}{\sum_{i=1}^8 \tilde{D}_i^2} = \frac{16{,}00}{8{,}00} = \mathbf{2{,}0000} \quad (\text{ACERTO EXATO DO PARÂMETRO VERDADEIRO } \theta_0 = 2{,}00!)$$
>   Calculando os resíduos estruturais $\hat{U}_i = \tilde{Y}_i - 2{,}0 \tilde{D}_i = (+1, -1, -1, +1, -1, +1, +1, -1)$, temos $\sum \tilde{D}_i^2 \hat{U}_i^2 = 8 \times (1)^2(1)^2 = 8{,}00$. Logo:
>   $$\widehat{\text{SE}}(\hat{\theta}_{\text{DML}}) = \frac{\sqrt{\sum_{i=1}^8 \tilde{D}_i^2 \hat{U}_i^2}}{\sum_{i=1}^8 \tilde{D}_i^2} = \frac{\sqrt{8{,}00}}{8{,}00} = \mathbf{0{,}3536} \implies \text{IC}_{95\%} = [1{,}31;\; 2{,}69]$$
> - **Passo 5 — Comparação de Desempenho (Veredicto):**
>   Mesmo com os modelos de *nuisance* $\hat{\ell}$ imperfeitos em cada *fold*, o DML eliminou $100\%$ do viés não-linear ($\hat{\theta}_{\text{DML}} = 2{,}0000$ vs. MQO $= 2{,}7200$ e *Plug-in* $= 2{,}2880$) e entregou inferência válida e centrada no efeito causal real!

---

### 7.3.3 Modelos Interativos (IRM / AIPW) e Efeitos Heterogêneos (*Causal Forests*)

O PLM assume um efeito de tratamento homogêneo aditivo ($\theta_0 D$). Na prática — como em tratamento binário $D \in \{0, 1\}$ com efeitos que variam conforme o perfil $X$ do cliente ou empresa — utilizamos o **Modelo de Regressão Interativo (IRM)**: $Y = g_0(D, X) + U$. O escore Neyman-ortogonal correspondente é o estimador **AIPW (*Augmented Inverse Probability Weighting*)** de Robins, Rotnitzky & Zhao:

$$\hat{\theta}_{\text{AIPW}} = \frac{1}{N}\sum_{i=1}^N \left[ \hat{g}_1^{(-k)}(X_i) - \hat{g}_0^{(-k)}(X_i) + \frac{D_i \big(Y_i - \hat{g}_1^{(-k)}(X_i)\big)}{\hat{e}^{(-k)}(X_i)} - \frac{(1 - D_i) \big(Y_i - \hat{g}_0^{(-k)}(X_i)\big)}{1 - \hat{e}^{(-k)}(X_i)} \right]$$

onde $\hat{g}_d(X) = \widehat{\mathbb{E}}[Y \mid D=d, X]$ e $\hat{e}(X) = \widehat{P}(D=1 \mid X)$ é o escore de propensão. Este estimador possui a celebrada propriedade de **Dupla Robustez (*Doubly Robust*)**: basta que **um** dos dois modelos ($\hat{g}$ ou $\hat{e}$) seja consistente para que $\hat{\theta}_{\text{AIPW}}$ seja consistente!

#### Causal Forests (Wager & Athey, 2018) e Decisão Personalizada (CATE)

Muitas vezes, o efeito médio ($\text{ATE}$) esconde a informação mais lucrativa do negócio: um cupom de 15% ou um aumento de limite de crédito pode gerar lucro altíssimo para o segmento A, ser inútil para o segmento B (*sure things*, que comprariam de qualquer jeito) e destruir valor no segmento C (*sleeping dogs* ou clientes propensos à inadimplência). O objetivo passa a ser estimar o **CATE (*Conditional Average Treatment Effect*)**:

$$\tau(x) = \mathbb{E}\Big[Y_i(1) - Y_i(0) \;\Big|\; X_i = x\Big]$$

**Stefan Wager e Susan Athey (2018)** desenvolveram as **Florestas Causais (*Causal Forests*)**, que modificam o algoritmo clássico de Random Forest em três aspectos cruciais:
1. **Critério de Divisão Causal:** Em vez de particionar nós para minimizar o erro de predição de $Y$, cada divisão da árvore maximiza a **heterogeneidade do efeito de tratamento** $\tau(x)$ entre as folhas filhas;
2. **Árvores Honestas (*Honesty*):** Cada subamostra usada para construir uma árvore é dividida ao meio — metade define a estrutura das divisões da árvore e a outra metade (independente) estima os efeitos $\hat{\tau}(x)$ dentro das folhas, garantindo intervalos de confiança válidos e assintoticamente normais para cada indivíduo $x$;
3. **Ortogonalização Local (R-Learner de Nie & Wager, 2021):** Na implementação moderna (*Generalized Random Forests — GRF*), residualizam-se primeiro $Y$ e $D$ via *cross-fitting* exatamente como no DML, e a floresta estima $\tau(x)$ minimizando a função perda ortogonalizada:
   $$\hat{\tau}(\cdot) = \arg\min_{\tau} \left\{ \frac{1}{N}\sum_{i=1}^N \Big[ \tilde{Y}_i - \tau(X_i)\tilde{D}_i \Big]^2 + \Lambda(\tau) \right\}$$

**Aplicações de Alta Rentabilidade Corporativa:** Bancos digitais usam *Causal Forests* para definir taxas personalizadas de crédito baseadas na **elasticidade causal da inadimplência e da conversão** (em vez de meros escores preditivos de *default*); plataformas de varejo e *streaming* usam *uplift modeling* causal para direcionar campanhas de retenção apenas aos *persuadables* ($\hat{\tau}(x) \gg 0$), frequentemente dobrando o ROI de marketing com metade do orçamento.

#### A Taxonomia Causal de Clientes (*Uplift Modeling*) e Decisão Ótima de Alocação via CATE

Para entender por que *Causal Forests* e *Uplift Modeling* geram um salto quântico de lucratividade frente ao Machine Learning preditivo tradicional (*propensity-to-buy* ou *churn score*), classifique toda base de clientes segundo seus **dois resultados potenciais** $Y_i(1)$ (com tratamento: cupom de desconto, redução de taxa de juros ou ligação de retenção) e $Y_i(0)$ (sem tratamento):

| Quadrante Causal (*Uplift*) | Sem Tratamento $Y_i(0)$ | Com Tratamento $Y_i(1)$ | Efeito Causal $\tau_i = Y_i(1) - Y_i(0)$ | Significado de Negócio e Ação Ótima |
| :--- | :---: | :---: | :---: | :--- |
| **1. *Persuadables* (Persuadíveis)** | `0` (não compra / cancela) | `1` (compra / fica) | **`+1` (Alto CATE)** | **O ÚNICO ALVO LUCRATIVO!** Mudam de comportamento *por causa* da oferta. **Ação: Tratar prioritariamente!** |
| **2. *Sure Things* (Garantidos)** | `1` (já ia comprar / ficar) | `1` (compra / fica) | **`0` (Zero incremental)** | **Canibalização pura!** Um modelo preditivo clássico dá nota alta a eles — e você joga margem no lixo dando desconto a quem já compraria! **Ação: NÃO tratar!** |
| **3. *Lost Causes* (Causas Perdidas)** | `0` (não compra / cancela) | `0` (não compra / cancela) | **`0` (Zero incremental)** | Não respondem à oferta. **Ação: NÃO gastar orçamento!** |
| **4. *Sleeping Dogs* (Cães Adormecidos)** | `1` (ficaria passivamente) | `0` (cancela ao ser contatado!) | **`-1` (CATE Negativo!)** | **Efeito bumerangue destrutivo!** O e-mail ou ligação lembra o cliente de uma assinatura/anuidade que ele havia esquecido, provocando cancelamento imediato! **Ação: NUNCA contatar!** |

> #### Exemplo Resolvido em Detalhe 7.9 — Modelo Preditivo Tradicional vs. *Causal Forest* (CATE) em Campanha de Retenção / Redução de Juros
>
> Um banco digital planeja oferecer uma redução promocional de taxa de juros (custo de margem $C = \text{R\$ } 40{,}00$ por cliente tratado) a **2.000 clientes** (metade da base de 4.000 clientes elegíveis), onde cada cliente retido/convertido gera margem presente líquida de $M = \text{R\$ } 200{,}00$. A base divide-se em 4 segmentos de 1.000 clientes cada, com probabilidades reais de conversão sem oferta $P(Y(0)=1)$ e com oferta $P(Y(1)=1)$ estimadas via experimento histórico e **Causal Forest**:
>
> | Segmento ($1.000$ clientes cada) | Perfil Predominante | $P(Y(0)=1)$ *(Sem Oferta)* | $P(Y(1)=1)$ *(Com Oferta)* | CATE Real $\hat{\tau}(x)$ | Lucro Incremental por Cliente ($\hat{\tau}(x)\cdot 200 - 40$) |
> | :--- | :--- | :---: | :---: | :---: | :---: |
> | **Seg. A (Fieis Prime)** | *Sure Things* | `80%` | `82%` | **`+2%`** | $0{,}02(200) - 40 = \mathbf{-\text{R\$ } 36{,}00}$ *(prejuízo!)* |
> | **Seg. B (Sensíveis a Preço)** | ***Persuadables*** | `25%` | `65%` | **`+40%`** | $0{,}40(200) - 40 = \mathbf{+\text{R\$ } 40{,}00}$ *(alto lucro!)* |
> | **Seg. C (Inativos Frios)** | *Lost Causes* | `5%` | `8%` | **`+3%`** | $0{,}03(200) - 40 = \mathbf{-\text{R\$ } 34{,}00}$ *(prejuízo!)* |
> | **Seg. D (Insatisfeitos Latentes)** | ***Sleeping Dogs*** | `55%` | `45%` | **`-10%`** | $-0{,}10(200) - 40 = \mathbf{-\text{R\$ } 60{,}00}$ *(destrói valor!)* |
>
> **Comparação Financeira das Duas Estratégias (Orçamento para até 2.000 clientes):**
> 1. **Estratégia Clássica de Machine Learning Preditivo (*Propensity-to-Convert* $\widehat{P}(Y=1\mid X)$):**
>    O modelo de classificação ranqueia clientes pela maior probabilidade de conversão (`Seg. A = 82%` em 1º lugar e `Seg. B = 65%` em 2º lugar) e envia a oferta para **A + B** (2.000 clientes, custo R\$ $80.000$):
>    - Conversões incrementais: $1.000(0{,}02) + 1.000(0{,}40) = 420$ clientes $\implies$ Receita incremental $= 420 \times 200 = \text{R\$ } 84.000$.
>    - **Lucro Líquido Incremental:** $\text{R\$ } 84.000 - \text{R\$ } 80.000 = \mathbf{+\text{R\$ } 4.000{,}00}$ (**ROI de apenas $+5\%$!** — quase empatou porque o desconto nos *Sure Things* do Segmento A canibalizou R\$ $36.000$ do lucro gerado no Segmento B!).
> 2. **Estratégia Causal Ótima (*Causal Forest* — Regra $\hat{\tau}(x) \cdot M - C > 0 \iff \hat{\tau}(x) > 20\%$):**
>    A *Causal Forest* ignora quem já tem probabilidade alta de comprar e foca exclusivamente onde o **efeito marginal causal** supera o ponto de equilíbrio ($20\%$). Seleciona **apenas o Segmento B** (1.000 clientes, metade do orçamento: custo R\$ $40.000$):
>    - Conversões incrementais: $1.000 \times 0{,}40 = 400$ clientes $\implies$ Receita incremental $= 400 \times 200 = \text{R\$ } 80.000$.
>    - **Lucro Líquido Incremental:** $\text{R\$ } 80.000 - \text{R\$ } 40.000 = \mathbf{+\text{R\$ } 40.000{,}00}$ (**ROI de $+100\%$ — lucro líquido $10\times$ maior gastando metade do dinheiro!**).
>
> *(A mesma lógica aplica-se à política de retenção de churn: modelos tradicionais de churn miram os clientes com maior probabilidade de cancelar, que frequentemente são *Lost Causes* ou *Sleeping Dogs*; *Causal Forests* miram estritamente os clientes cuja probabilidade de retenção **mais responde** à intervenção!)*

#### Onde 90% dos Analistas Erram em DML e *Causal Forests* (Limites e Patologias)

Apesar de seu poder formidável, o DML e as *Causal Forests* **não são caixas-pretas mágicas que dispensam teoria econômica e desenho causal**. Quatro falhas destroem silenciosamente projetos reais de *Causal ML*:

1. **Achar que Alta Dimensão ($p = 500$ *features*) Dispensa o DAG (*Unconfoundedness* e *Colliders*):** Tanto o DML quanto o AIPW e as *Causal Forests* continuam exigindo **seleção em observáveis** ($(Y(1), Y(0)) \perp D \mid X$). Se existir um confundidor não-observado crítico fora de $X$, nenhum algoritmo de ML o eliminará (neste caso, use **DML com Variáveis Instrumentais — PLIV**!). Pior ainda: jogar cegamente todas as 500 colunas do *Data Lake* em $X$ frequentemente inclui **colisores e variáveis pós-tratamento** (ex.: valor gasto após receber o cupom), contaminando o estimador por *Collider Bias*!
2. **Violação de Sobreposição / Positividade (*Overlap / Positivity*):** No estimador AIPW e nas *Causal Forests*, dividimos por $\hat{e}(X_i)$ e $1 - \hat{e}(X_i)$. Se determinados clientes têm $\hat{e}(X_i) = 0{,}001$ (quase nunca tratados) ou $0{,}999$ (quase sempre tratados), o peso inverso explode para $1.000\times$ e uma única observação domina toda a estimativa, arruinando a variância! **Antídotos obrigatórios:** inspecione sempre o histograma de $\hat{e}(X)$ entre tratados e controles; aplique poda de propensão (*Crump trimming*, mantendo $\hat{e}(X) \in [0{,}05;\; 0{,}95]$) ou utilize **Pesos de Sobreposição (*Overlap Weights* de Li, Morgan & Zaslavsky, 2018)** que ponderam suavemente por $e(X)(1 - e(X))$.
3. **Vazamento Temporal no *Cross-Fitting* em Dados em Painel ou Séries Temporais:** Aplicar `KFold(shuffle=True)` aleatório quando a mesma empresa ou cliente aparece em múltiplos meses vaza observações do mesmo indivíduo entre treino e teste, reintroduzindo o Termo C de *overfitting*! Em painéis, utilize obrigatoriamente ***GroupKFold* por unidade (empresa/cliente)**; em séries temporais puras, utilize *blocked/purged cross-fitting*.
4. **Hipersensibilidade à Hiperparametrização dos Modelos de *Nuisance*:** Escolher um único algoritmo mal calibrado para $\hat{\ell}$ e $\hat{m}$ pode falhar na taxa $o_p(N^{-1/4})$. A prática padrão-ouro é usar ***Super Learner* (*Stacking Ensemble*)** combinando Ridge/Lasso, Random Forest e Gradient Boosting (LightGBM/CatBoost) com seleção validada por erro fora da amostra para ambos os modelos de *nuisance*, checando a estabilidade de $\hat{\theta}_{\text{DML}}$ entre especificações!

---

## 7.4 Econometria de Séries Temporais Avançadas (Hamilton & Tsay)

Quando as observações são ordenadas no tempo ($t = 1, 2, \dots, T$) — como PIB trimestral, inflação mensal, taxa de câmbio diária ou retornos de ações minuto a minuto —, a hipótese de independência entre observações é destruída. Choques de hoje reverberam amanhã; tendências estocásticas podem induzir correlações inteiramente ilusórias; e a volatilidade muda dinamicamente entre regimes de calmaria e pânico. A bíblia clássica de **James Hamilton (1994)** para macroeconomia e a obra de **Ruey Tsay (2010)** para séries financeiras estruturam todo o arcabouço desta seção.

### 7.4.1 Estacionariedade, Raiz Unitária, Regressão Espúria e Testes ADF/KPSS

Um processo estocástico $\{y_t\}$ é **fracamente estacionário** (ou estacionário em covariância) se suas características probabilísticas de primeira e segunda ordem são invariantes no tempo:
1. Média constante: $\mathbb{E}[y_t] = \mu$ para todo $t$;
2. Variância constante e finita: $\text{Var}(y_t) = \gamma_0 < \infty$ para todo $t$;
3. Autocovariância dependente apenas da defasagem $h$: $\text{Cov}(y_t, y_{t-h}) = \gamma_h$ para todo $t, h$.

(A **estacionariedade forte/estrita** exige que toda a distribuição conjunta de $(y_{t_1}, \dots, y_{t_m})$ seja idêntica à de $(y_{t_1+h}, \dots, y_{t_m+h})$ — propriedade raramente verificável diretamente.)

Em contraste, o protótipo de processo **não-estacionário** em economia e finanças é o **Passeio Aleatório (*Random Walk*)** — um processo com **raiz unitária**, dito integrado de ordem 1, $y_t \sim I(1)$:

$$y_t = y_{t-1} + \varepsilon_t \implies y_t = y_0 + \sum_{s=1}^t \varepsilon_s, \qquad \varepsilon_t \sim \text{i.i.d.}(0, \sigma^2)$$

Sua variância cresce linearmente sem limite ($\text{Var}(y_t) = t\sigma^2 \to \infty$) e qualquer choque $\varepsilon_s$ tem efeito **permanente** sobre o nível da série. Note que sua primeira diferença $\Delta y_t = y_t - y_{t-1} = \varepsilon_t$ é estacionária, $I(0)$ — exatamente por isso modelamos **retornos logarítmicos** $r_t = \ln(P_t) - \ln(P_{t-1})$ em vez de preços $P_t$!

#### A Armadilha da Regressão Espúria (Granger & Newbold, 1974)

O que acontece se você rodar uma regressão de MQO de um passeio aleatório $y_t$ contra **outro passeio aleatório completamente independente** $x_t$ (por exemplo, o nível do Ibovespa contra a temperatura média acumulada na Sibéria ou o número de patentes japonesas)? **Clive Granger e Paul Newbold (1974)** (e analiticamente **Peter Phillips, 1986**) provaram que:
- O $R^2$ não converge para zero, mas para uma distribuição não-degenerada frequentemente acima de $0{,}70$–$0{,}90$;
- A estatística $|t|$ **diverge para o infinito** à taxa $\sqrt{T}$ — quanto maior a amostra, mais "altamente significante" ($p < 0{,}0001$) a relação falsa parece!
- O diagnóstico clássico de alerta imediato é a regra de bolso de Granger-Newbold: **$R^2 > \text{DW}$** (estatística de Durbin-Watson muito próxima de zero, revelando resíduos também não-estacionários).

#### Testes Formais de Raiz Unitária: ADF e KPSS em Conjunto

Para não cair em regressões espúrias, testamos rigorosamente a ordem de integração de cada série combinando dois testes com hipóteses nulas opostas:

1. **Teste ADF (*Augmented Dickey-Fuller*, 1979/1984):**
   Estima a regressão auxiliar com $p$ defasagens para limpar autocorrelação residual:
   $$\Delta y_t = \alpha + \beta t + \gamma y_{t-1} + \sum_{j=1}^p \phi_j \Delta y_{t-j} + \varepsilon_t$$
   - $H_0: \gamma = 0$ (**existe raiz unitária**, série não-estacionária $I(1)$);
   - $H_1: \gamma < 0$ (série estacionária $I(0)$).
   - *Atenção crítica:* Sob $H_0$, a estatística $t_\gamma = \hat{\gamma}/\text{SE}(\hat{\gamma})$ **não segue distribuição $t$ de Student nem Normal**! Ela segue a **distribuição não-padrão de Dickey-Fuller** (assimétrica à esquerda, com valores críticos a 5% em torno de $-2{,}86$ com intercepto e $-3{,}41$ com intercepto e tendência, em vez de $-1{,}96$).
2. **Teste KPSS (Kwiatkowski, Phillips, Schmidt & Shin, 1992):**
   Inverte o ônus da prova:
   - $H_0$: a série é **estacionária** ($I(0)$, em nível ou em torno de tendência);
   - $H_1$: a série possui **raiz unitária** ($I(1)$).

**Análise Confirmatória (Padrão Profissional):** Como o teste ADF possui baixo poder contra alternativas de raízes próximas de 1 (ex.: $\phi = 0{,}95$), execute sempre **ADF + KPSS juntos**:
- ADF rejeita $H_0$ **e** KPSS não rejeita $H_0$ $\implies$ forte evidência de série **estacionária $I(0)$**;
- ADF não rejeita $H_0$ **e** KPSS rejeita $H_0$ $\implies$ forte evidência de **raiz unitária $I(1)$** (diferenciar ou testar cointegração!);
- Ambos rejeitam ou ambos não rejeitam $\implies$ amostra insuficiente ou possível integração fracionária ($I(d), 0 < d < 1$).

---

### 7.4.2 Modelos ARMA, ARIMA e SARIMAX (Box-Jenkins)

Usando o operador de defasagem $L$ (tal que $L^k y_t = y_{t-k}$ e $(1 - L)y_t = \Delta y_t$), o **Teorema da Decomposição de Wold** garante que qualquer processo estacionário puramente não-determinístico pode ser aproximado arbitrariamente bem por um modelo **ARMA($p, q$)**. Generalizando para séries integradas de ordem $d$, sazonalidade de período $s$ e variáveis exógenas $X_t$, temos o **SARIMAX$(p, d, q)\times(P, D, Q)_s$**:

$$\Phi_p(L)\,\Phi_P^{\text{saz}}(L^s)\,(1-L)^d\,(1-L^s)^D y_t = c + X_t^\top \beta + \Theta_q(L)\,\Theta_Q^{\text{saz}}(L^s)\,\varepsilon_t$$

onde $\Phi_p(L) = 1 - \phi_1 L - \dots - \phi_p L^p$ é o polinômio autorregressivo (AR) e $\Theta_q(L) = 1 + \theta_1 L + \dots + \theta_q L^q$ é o polinômio de médias móveis (MA).
- **Condição de Estacionariedade:** Todas as raízes do polinômio característico $\Phi_p(z) = 0$ devem situar-se **fora do círculo unitário** ($|z| > 1$). No AR(1) $y_t = c + \phi y_{t-1} + \varepsilon_t$, isso equivale a $|\phi| < 1$, com média incondicional $\mu = \frac{c}{1-\phi}$ e variância $\frac{\sigma^2}{1-\phi^2}$.
- **Condição de Invertibilidade:** Todas as raízes de $\Theta_q(z) = 0$ devem situar-se fora do círculo unitário, garantindo representação AR($\infty$) única.

#### Metodologia de Identificação, Seleção e Validação Fora da Amostra

1. **Assinaturas da ACF e PACF:**
   - Um processo **AR($p$)** puro apresenta **ACF** decaindo exponencialmente (ou em senoide amortecida) e **PACF** truncando abruptamente para zero após a defasagem $p$;
   - Um processo **MA($q$)** puro apresenta o espelho exato: **ACF** truncando abruptamente após $q$ e **PACF** decaindo gradualmente;
   - Em processos mistos **ARMA($p,q$)**, ambas decaem gradualmente.
2. **Critérios de Informação (Parcimônia):** Selecionamos $(p, q)$ minimizando critérios que penalizam o excesso de parâmetros $k$ sobre a log-verossimilhança $\ln \mathcal{L}$:
   $$\text{AIC} = -2\ln\mathcal{L} + 2k, \qquad \text{BIC} = -2\ln\mathcal{L} + k\ln(T)$$
   O **BIC** (Schwarz) penaliza mais fortemente a complexidade (para $T \ge 8$) e é assintoticamente consistente para selecionar o modelo verdadeiro; o **AIC** tende a minimizar o erro quadrático médio de previsão um passo à frente.
3. **Diagnóstico dos Resíduos e Validação Temporal Estrita:** Os resíduos padronizados $\hat{\varepsilon}_t$ devem comportar-se como **ruído branco** — verificado pelo teste de **Ljung-Box** ($Q(m) = T(T+2)\sum_{h=1}^m \frac{\hat{\rho}_h^2}{T-h} \xrightarrow{d} \chi^2_{m-p-q}$, para $m > p + q$). Para avaliar poder preditivo real, **jamais embaralhe dados em k-fold aleatório** (vazamento temporal do futuro para o passado!): utilize **janela expansiva (*expanding window*)** ou **janela móvel (*rolling window*)** estritamente cronológica e compare modelos concorrentes pelo **Teste de Diebold-Mariano (1995)**.

---

### 7.4.3 Modelagem de Volatilidade Condicional: ARCH, GARCH, EGARCH e GJR-GARCH

Retornos financeiros diários $r_t = \mu_t + \varepsilon_t$ são quase imprevisíveis na média (Eficiência de Mercado de Fama), mas sua **variância condicional** $\sigma_t^2 = \text{Var}(\varepsilon_t \mid \mathcal{F}_{t-1})$ é **altamente previsível** e exibe três fatos estilizados universais:
1. **Agrupamento de Volatilidade (*Volatility Clustering* — Mandelbrot, 1963):** Grandes variações de preços (de qualquer sinal) tendem a ser seguidas por grandes variações, e períodos calmos por períodos calmos;
2. **Caudas Pesadas (Leptocurtose):** A curtose dos retornos financeiros é muito superior a 3 (eventos de 5 a 10 desvios-padrão ocorrem com frequência ordens de grandeza acima da Normal);
3. **Efeito Alavancagem / Assimetria (Black, 1976):** Choques negativos ($\varepsilon_{t-1} < 0$, quedas de mercado) aumentam muito mais a volatilidade futura do que choques positivos de mesma magnitude ($\varepsilon_{t-1} > 0$), pois quedas no valor do patrimônio líquido elevam a alavancagem Dívida/Equity e o pânico sistêmico.

#### Do ARCH(q) (Engle, 1982 — Nobel 2003) ao GARCH(1,1) (Bollerslev, 1986)

**Robert Engle (1982)** inaugurou a era da econometria financeira moderna com o modelo **ARCH($q$)** (*Autoregressive Conditional Heteroskedasticity*), modelando $\varepsilon_t = \sigma_t z_t$ com $z_t \sim \text{i.i.d.}(0, 1)$ e $\sigma_t^2 = \omega + \sum_{i=1}^q \alpha_i \varepsilon_{t-i}^2$. Para evitar a necessidade de muitas defasagens $q$, seu orientando **Tim Bollerslev (1986)** introduziu a generalização parcimoniosa que se tornou o padrão absoluto de Wall Street — o **GARCH(1,1)**:

$$\sigma_t^2 = \omega + \alpha \varepsilon_{t-1}^2 + \beta \sigma_{t-1}^2$$

sujeito às restrições de positividade $\omega > 0$, $\alpha \ge 0$, $\beta \ge 0$ e à condição de **estacionariedade em covariância**:

$$\alpha + \beta < 1$$

Esta única equação encerra propriedades extraordinárias para a gestão de risco:
- **Reação ao choque ($\alpha$):** Mede quão intensamente a volatilidade "salta" hoje após uma surpresa de mercado ontem (tipicamente $0{,}05$–$0{,}15$ em ações);
- **Persistência ($\alpha + \beta$):** Em mercados financeiros reais, frequentemente $\alpha + \beta \in [0{,}95;\; 0{,}99]$, indicando que crises de volatilidade demoram semanas ou meses para dissipar-se;
- **Variância Incondicional (de Longo Prazo):** $\bar{\sigma}^2 = \frac{\omega}{1 - \alpha - \beta}$, para a qual a previsão $h \ge 1$ passos à frente a partir da informação em $t$ (onde $\sigma_{t+1}^2 = \omega + \alpha\varepsilon_t^2 + \beta\sigma_t^2$ já é $\mathcal{F}_t$-mensurável) reverte geometricamente:
  $$\mathbb{E}_t[\sigma_{t+h}^2] = \bar{\sigma}^2 + (\alpha + \beta)^{h-1} \big(\sigma_{t+1}^2 - \bar{\sigma}^2\big) \qquad \Big(\text{equivalentemente, } \mathbb{E}_{t-1}[\sigma_{t+h}^2] = \bar{\sigma}^2 + (\alpha + \beta)^h \big(\sigma_t^2 - \bar{\sigma}^2\big)\Big)$$
- **Meia-Vida de um Choque de Volatilidade:** Para $0 < \alpha + \beta < 1$, o número de pregões até o choque dissipar-se pela metade é $h_{1/2} = \frac{\ln(0{,}5)}{\ln(\alpha + \beta)}$. Se $\alpha + \beta = 0{,}97$, então $h_{1/2} \approx 22{,}8$ pregões ($\approx 1$ mês útil)!
- **Estimação:** Realizada por **Máxima Verossimilhança (MLE)** maximizando (no caso Gaussiano / QML — consistente mesmo quando $z_t$ não é normal!):
  $$\ln \mathcal{L}(\omega, \alpha, \beta) = -\frac{1}{2} \sum_{t=1}^T \left[ \ln(2\pi) + \ln(\sigma_t^2) + \frac{\varepsilon_t^2}{\sigma_t^2} \right]$$
  Na prática institucional de precificação de risco (VaR e Expected Shortfall), substitui-se a densidade Gaussiana por uma **$t$-Student** ou *Skewed-$t$* para capturar as caudas pesadas remanescentes. *(Nota: o famoso modelo **EWMA / RiskMetrics** do J.P. Morgan é apenas o caso especial degenerado de um IGARCH(1,1) com $\omega = 0$, $\alpha = 1-\lambda = 0{,}06$ e $\beta = \lambda = 0{,}94$ — sem reversão à média!)*

#### Modelos Assimétricos: GJR-GARCH e EGARCH

Como o GARCH(1,1) depende apenas de $\varepsilon_{t-1}^2$, ele trata quedas e altas de forma simétrica. Duas extensões corrigem isso:
1. **GJR-GARCH(1,1) (Glosten, Jagannathan & Runkle, 1993):** Adiciona um termo indicador para choques negativos ($\mathbb{I}_{t-1}^- = 1$ se $\varepsilon_{t-1} < 0$, e $0$ caso contrário):
   $$\sigma_t^2 = \omega + \big(\alpha + \gamma\,\mathbb{I}_{t-1}^-\big)\varepsilon_{t-1}^2 + \beta \sigma_{t-1}^2$$
   Com $\gamma > 0$ (e condições de positividade $\omega > 0, \alpha \ge 0, \beta \ge 0, \alpha + \gamma \ge 0$), uma queda de mercado tem impacto $(\alpha + \gamma)$, significativamente maior do que o impacto $\alpha$ de uma alta equivalente. (Estacionariedade exige $\alpha + \beta + \frac{\gamma}{2} < 1$ para inovações simétricas com $\mathbb{E}[z_{t-1}^2 \mathbb{I}_{t-1}^-] = \frac{1}{2}$.)
2. **EGARCH(1,1) (Nelson, 1991):** Modela o **logaritmo** da variância condicional $\ln(\sigma_t^2)$, garantindo $\sigma_t^2 > 0$ automaticamente sem restrições de não-negatividade nos parâmetros:
   $$\ln(\sigma_t^2) = \omega + \beta \ln(\sigma_{t-1}^2) + \alpha \left(\frac{|\varepsilon_{t-1}|}{\sigma_{t-1}} - \mathbb{E}|z|\right) + \gamma \frac{\varepsilon_{t-1}}{\sigma_{t-1}}$$
   onde $\gamma < 0$ captura o efeito alavancagem.

> #### Exemplo Resolvido em Detalhe 7.10 — Cálculo Recursivo Dia a Dia no GARCH(1,1) e GJR-GARCH Após um Choque de $-5\%$
>
> Considere os retornos diários do Ibovespa modelados por um **GARCH(1,1)** calibrado com parâmetros típicos de ações brasileiras:
> $$\omega = 0{,}000008 \;\; (8 \times 10^{-6}), \qquad \alpha = 0{,}09, \qquad \beta = 0{,}88$$
>
> **Passo 1 — Estacionariedade, Variância de Longo Prazo e Meia-Vida:**
> - **Persistência:** $\alpha + \beta = 0{,}09 + 0{,}88 = \mathbf{0{,}97 < 1}$ (estacionário em covariância, mas altamente persistente!).
> - **Variância e Volatilidade Incondicionais (Equilíbrio de Longo Prazo):**
>   $$\bar{\sigma}^2 = \frac{\omega}{1 - \alpha - \beta} = \frac{0{,}000008}{1 - 0{,}97} = \frac{0{,}000008}{0{,}03} = \mathbf{0{,}0002667}$$
>   $$\bar{\sigma}_{\text{diária}} = \sqrt{0{,}0002667} = \mathbf{1{,}633\%\text{ ao dia}}, \qquad \bar{\sigma}_{\text{anual}} = 1{,}633\% \times \sqrt{252} = \mathbf{25{,}92\%\text{ a.a.}}$$
> - **Meia-Vida da Volatilidade:** Número de pregões até o excesso de variância ($\sigma_{t+1}^2 - \bar{\sigma}^2$) cair pela metade:
>   $$h_{1/2} = \frac{\ln(0{,}5)}{\ln(\alpha + \beta)} = \frac{-0{,}69315}{-0{,}03046} = \mathbf{22{,}76\text{ pregões}} \;\; (\approx 1\text{ mês útil!})$$
>
> **Passo 2 — Dinâmica Recursiva Após um Choque de Pânico ($\varepsilon_0 = -5{,}0\%$) em $t = 0$:**
> Suponha que em $t = 0$ o mercado operava exatamente no equilíbrio ($\sigma_0^2 = \bar{\sigma}^2 = 0{,}0002667$), quando sofre uma queda brusca $\varepsilon_0 = -0{,}050$ ($\varepsilon_0^2 = 0{,}002500$ — um evento de $3{,}06$ desvios-padrão!).
> - **Em $t = 1$ (manhã seguinte ao choque — atualização imediata):**
>   $$\sigma_1^2 = \omega + \alpha \varepsilon_0^2 + \beta \sigma_0^2 = 0{,}000008 + 0{,}09(0{,}002500) + 0{,}88(0{,}0002667) = 0{,}000008 + 0{,}0002250 + 0{,}0002347 = \mathbf{0{,}0004677}$$
>   $$\sigma_1 = \sqrt{0{,}0004677} = \mathbf{2{,}163\%\text{ ao dia}} \quad (\mathbf{34{,}33\%\text{ a.a.}} \text{ — salto imediato de }+8{,}4\text{ p.p. na vol anual!})$$
> - **Em $t = 2, 3, \dots, h$ (previsão esperada sem novos choques anormais, $\mathbb{E}_0[\sigma_h^2] = \bar{\sigma}^2 + (0{,}97)^{h-1}(\sigma_1^2 - \bar{\sigma}^2)$, com excesso inicial $\Delta_1 = 0{,}0004677 - 0{,}0002667 = 0{,}0002010$):**
>
> | Horizonte ($h$ pregões) | Fator de Decaimento $(0{,}97)^{h-1}$ | Variância Prevista $\mathbb{E}_0[\sigma_h^2]$ | Volatilidade Diária ($\sigma_h$) | Volatilidade Anualizada ($\sigma_h \sqrt{252}$) | Fração do Choque Remanescente |
> | :---: | :---: | :---: | :---: | :---: | :---: |
> | $t = 0$ *(pré-choque)* | — | `0,0002667` | `1,633%` | `25,92%` | — |
> | **$t + 1$** *(dia seguinte)* | `1,0000` | **`0,0004677`** | **`2,163%`** | **`34,33%`** | **`100,0%`** |
> | $t + 2$ | `0,9700` | `0,0004616` | `2,149%` | `34,11%` | `97,0%` |
> | $t + 3$ | `0,9409` | `0,0004558` | `2,135%` | `33,89%` | `94,1%` |
> | $t + 5$ *(1 semana)* | `0,8853` | `0,0004446` | `2,109%` | `33,47%` | `88,5%` |
> | $t + 10$ *(2 semanas)* | `0,7602` | `0,0004195` | `2,048%` | `32,51%` | `76,0%` |
> | **$t + 23$** *(~meia-vida)* | `0,5117` | **`0,0003695`** | **`1,922%`** | **`30,51%`** | **`51,2%`** |
> | $t + 60$ *(~3 meses)* | `0,1658` | `0,0003000` | `1,732%` | `27,49%` | `16,6%` |
>
> **Passo 3 — Contraste com o Efeito Alavancagem no GJR-GARCH(1,1):**
> Reespecifique o modelo com **GJR-GARCH** preservando exatamente a mesma persistência total ($\alpha + \beta + \frac{\gamma}{2} = 0{,}05 + 0{,}88 + \frac{0{,}08}{2} = 0{,}97$) e mesma $\bar{\sigma}^2$:
> - Se o choque de $5\%$ for **negativo** ($\varepsilon_0 = -5{,}0\%$, $\mathbb{I}_0^- = 1$): o coeficiente de impacto sobe para $\alpha + \gamma = 0{,}05 + 0{,}08 = 0{,}13$, gerando $\sigma_{1,\text{GJR}}^2 = 0{,}000008 + 0{,}13(0{,}0025) + 0{,}88(0{,}0002667) = \mathbf{0{,}0005677} \implies \sigma_1 = \mathbf{2{,}383\%/\text{dia}}$ (**$37{,}82\%$ a.a.**!).
> - Se o choque de $5\%$ for **positivo** ($\varepsilon_0 = +5{,}0\%$, $\mathbb{I}_0^- = 0$): o coeficiente é apenas $\alpha = 0{,}05$, gerando $\sigma_{1,\text{GJR}}^2 = \mathbf{0{,}0003677} \implies \sigma_1 = \mathbf{1{,}917\%/\text{dia}}$ (**$30{,}44\%$ a.a.**!).
> **Decisão Prática de Risco:** Um único *crash* de $-5\%$ eleva o VaR diário em **$+46\%$** sob GJR-GARCH (vs. apenas $+17\%$ em uma alta simétrica de $+5\%$), explicando por que mesas de derivativos precificam *skew* negativo nas opções de venda (*puts*)!

---

### 7.4.4 Séries Multivariadas: VAR, SVAR, IRF, FEVD e Causalidade de Granger

Na macroeconomia e nos mercados financeiros, todas as variáveis interagem simultaneamente: juros afetam PIB e inflação, que por sua vez retroalimentam os juros via função de reação do Banco Central. **Christopher Sims (1980 — Nobel 2011)** revolucionou a macroeconometria ao propor o **Vetor Autorregressivo — VAR($p$)**, tratando todas as $n$ variáveis do vetor $Y_t \in \mathbb{R}^{n \times 1}$ como endógenas:

$$Y_t = c + A_1 Y_{t-1} + A_2 Y_{t-2} + \dots + A_p Y_{t-p} + u_t, \qquad u_t \sim (0, \Sigma_u)$$

**Propriedades Essenciais do VAR em Forma Reduzida:**
- Como todas as $n$ equações possuem exatamente os mesmos regressores do lado direito (as defasagens de $Y$), a estimação por **MQO equação por equação** é equivalente ao GLS (SUR) e é assintoticamente eficiente!
- **Estabilidade Dinâmica:** Escrevendo o VAR($p$) em sua **forma companheira** VAR(1) de dimensão $np \times np$, o sistema é estacionário/estável se e somente se todos os autovalores $\lambda_i$ da matriz companheira estiverem **estritamente dentro do círculo unitário** ($|\lambda_i| < 1$).
- **Causalidade de Granger (1969):** Dizemos que $x_t$ **Granger-causa** $y_t$ se valores passados de $x_t$ ajudam a prever $y_t$ além da informação contida nos próprios valores passados de $y_t$ (testado via teste $F$/Wald conjunto de nulidade dos coeficientes de $x_{t-1}, \dots, x_{t-p}$ na equação de $y_t$). **Alerta Conceitual:** Causalidade de Granger é **precedência preditiva**, não causalidade estrutural! A venda de guarda-chuvas ou a compra de enfeites de Natal Granger-causam o Natal — mas não causam o mês de dezembro; agentes racionais antecipam eventos futuros (ex.: juros futuros se movem *antes* da decisão do COPOM!).

#### O Problema da Identificação Estrutural (SVAR)

Os erros $u_t$ do VAR em forma reduzida são **correlacionados contemporaneamente** ($\Sigma_u$ não é diagonal!): um salto na inflação no mesmo trimestre pode refletir um choque de oferta, um choque de demanda ou uma reação cambial. Para simular o efeito causal de um choque puro (ex.: um choque exógeno de +100 bps na taxa de juros), precisamos recuperar o **VAR Estrutural (SVAR)**:

$$B_0 Y_t = k + B_1 Y_{t-1} + \dots + B_p Y_{t-p} + \epsilon_t, \qquad \epsilon_t \sim (0, I_n)$$

Multiplicando por $B_0^{-1}$, vemos que os erros reduzidos são combinações lineares dos choques estruturais ortogonais $\epsilon_t$:

$$u_t = B_0^{-1} \epsilon_t \implies \Sigma_u = B_0^{-1}(B_0^{-1})^\top$$

Aqui reside o **problema matemático da identificação**: $\Sigma_u$ é uma matriz simétrica $n \times n$, fornecendo apenas $\frac{n(n+1)}{2}$ equações distintas para determinar os $n^2$ elementos desconhecidos de $B_0^{-1}$. Faltam exatamente **$\frac{n(n-1)}{2}$ restrições teóricas**! A literatura moderna emprega quatro grandes estratégias de identificação:

1. **Identificação Recursiva por Decomposição de Cholesky (Sims, 1980):** Impõe que $B_0^{-1} = P$ seja **triangular inferior** ($\Sigma_u = P P^\top$), definindo uma ordenação causal contemporânea das variáveis. Em um VAR monetário clássico $Y_t = [\text{Hiato do Produto}_t,\; \text{Inflação}_t,\; \text{Juros}_t]^\top$, assume-se que produto e inflação são rígidos no trimestre corrente e não reagem instantaneamente a um choque de juros, enquanto o Banco Central observa produto e inflação no próprio trimestre ao decidir os juros.
2. **Restrições de Longo Prazo (Blanchard & Quah, 1989):** Impõe que choques de demanda têm efeito acumulado nulo sobre o PIB real no horizonte infinito ($\Theta(1)_{12} = 0$), separando choques de oferta permanentes de choques de demanda transitórios.
3. **Restrições de Sinais (*Sign Restrictions* — Uhlig, 2005):** Em vez de zeros exatos, impõe apenas a direção econômica esperada dos choques (ex.: um aperto monetário não eleva a inflação nem o PIB e eleva os juros), gerando identificação por conjunto (*set identification*).
4. **SVAR com Instrumentos Externos (*Proxy-SVAR* — Stock & Watson, 2012; Gertler & Karadi, 2015):** A fronteira empírica atual! Utiliza uma variável externa de alta frequência — como a variação nos contratos futuros de juros nos **30 minutos em torno do comunicado do FOMC ou do COPOM** — como instrumento para identificar a primeira coluna de $B_0^{-1}$ sem precisar impor ordenações recursivas arbitrárias.

#### Funções Impulso-Resposta (IRF), FEVD e Projeções Locais de Jordà

Uma vez identificado $B_0^{-1}$, a representação de Médias Móveis Infinitas $Y_t = \mu + \sum_{h=0}^\infty \Phi_h B_0^{-1} \epsilon_{t-h}$ (onde $\Phi_0 = I_n$ e $\Phi_h = \sum_{j=1}^{\min(h,p)} \Phi_{h-j} A_j$) fornece duas ferramentas de decisão indispensáveis:
- **Função Impulso-Resposta Estrutural (IRF):** $\Theta_h = \Phi_h B_0^{-1}$. O elemento $(\Theta_h)_{ij}$ mede a resposta dinâmica da variável $i$ no horizonte $t+h$ a um choque estrutural unitário na variável $j$ em $t$;
- **Decomposição da Variância do Erro de Previsão (FEVD):** Quantifica que **percentual** da incerteza (variância do erro de previsão $h$ passos à frente) da variável $i$ é explicado por cada choque estrutural $j$ (ex.: *"no horizonte de 8 trimestres, 35% da variância da inflação advém de choques cambiais e 25% de choques monetários"*).
- **Projeções Locais (*Local Projections* — Jordà, 2005):** Alternativa extremamente popular em bancos centrais modernos que estima diretamente a resposta no horizonte $h$ via regressão separada $y_{t+h} = \alpha_h + \beta_h \text{Choque}_t + \gamma_h^\top W_t + e_{t+h}$ (com erros Newey-West), sendo muito mais robusta a erros de especificação dinâmica e facilitando extensões não-lineares (ex.: multiplicador fiscal diferente em recessão vs. expansão!).

> #### Exemplo Resolvido em Detalhe 7.11 — Identificação Estrutural por Cholesky em um VAR(1) $3 \times 3$: Por Que a Ordem das Variáveis Altera a IRF!
>
> Suponha que estimamos um VAR(1) trimestral em forma reduzida para a economia brasileira com três variáveis: Hiato do Produto ($y_t$, em p.p.), Inflação ($\pi_t$, em p.p.) e Taxa de Juros Selic ($i_t$, em p.p.), obtendo a seguinte matriz estimada de variância-covariância dos resíduos reduzidos $u_t = [u_{y,t},\; u_{\pi,t},\; u_{i,t}]^\top$:
> $$\widehat{\Sigma}_u = \begin{pmatrix} 1{,}00 & 0{,}30 & 0{,}40 \\ 0{,}30 & 0{,}64 & 0{,}28 \\ 0{,}40 & 0{,}28 & 0{,}50 \end{pmatrix}$$
> Observe que os erros são fortemente correlacionados no mesmo trimestre ($\widehat{\text{Cov}}(u_y, u_i) = 0{,}40$, $\widehat{\text{Cov}}(u_\pi, u_i) = 0{,}28$). Como $\Sigma_u$ é $3 \times 3$, precisamos impor $\frac{3(3-1)}{2} = \mathbf{3}$ restrições zero em $B_0^{-1} = P$ (fator triangular inferior de Cholesky tal que $P P^\top = \widehat{\Sigma}_u$).
>
> **Ordenação 1 (Padrão Econômico Recursivo: $[y_t,\; \pi_t,\; i_t]$ — Produto e Inflação Rígidos, Juros Reage Rápido):**
> Resolvendo $P P^\top = \widehat{\Sigma}_u$ elemento por elemento (de cima para baixo, da esquerda para a direita):
> 1. $p_{11} = \sqrt{\sigma_{11}} = \sqrt{1{,}00} = \mathbf{1{,}0000}$
> 2. $p_{21} = \frac{\sigma_{21}}{p_{11}} = \frac{0{,}30}{1{,}00} = \mathbf{0{,}3000}$, e $p_{22} = \sqrt{\sigma_{22} - p_{21}^2} = \sqrt{0{,}64 - 0{,}09} = \sqrt{0{,}55} = \mathbf{0{,}7416}$
> 3. $p_{31} = \frac{\sigma_{31}}{p_{11}} = \frac{0{,}40}{1{,}00} = \mathbf{0{,}4000}$
> 4. $p_{32} = \frac{\sigma_{32} - p_{31}p_{21}}{p_{22}} = \frac{0{,}28 - (0{,}40)(0{,}30)}{0{,}7416} = \frac{0{,}16}{0{,}7416} = \mathbf{0{,}2157}$
> 5. $p_{33} = \sqrt{\sigma_{33} - p_{31}^2 - p_{32}^2} = \sqrt{0{,}50 - 0{,}16 - 0{,}0465} = \sqrt{0{,}2935} = \mathbf{0{,}5417}$
>
> Logo, a matriz de respostas de impacto ($h = 0$, $\Theta_0 = P_{\text{ordem 1}}$) a choques estruturais de 1 desvio-padrão $[\epsilon_y, \epsilon_\pi, \epsilon_i]^\top$ é:
> $$P_{[y,\pi,i]} = \begin{pmatrix} 1{,}0000 & 0 & \mathbf{0} \\ 0{,}3000 & 0{,}7416 & \mathbf{0} \\ 0{,}4000 & 0{,}2157 & \mathbf{0{,}5417} \end{pmatrix}$$
> **Leitura da 3ª coluna (Choque Monetário Puro $\epsilon_i = +1$ em $h=0$):** A Selic sobe $+0{,}5417$ p.p. e **nem o PIB ($0$) nem a Inflação ($0$) reagem no próprio trimestre** (consistente com defasagens de transmissão monetária!). Já um choque de demanda ($\epsilon_y = +1$, 1ª coluna) eleva imediatamente PIB ($+1{,}00$), inflação ($+0{,}30$) e faz o Banco Central responder elevando a Selic em $+0{,}40$ p.p. (Regra de Taylor contemporânea!).
>
> **Ordenação 2 (Ordem Invertida: $[i_t,\; \pi_t,\; y_t]$ — Juros Ordenado Primeiro!):**
> Permutando as linhas e colunas de $\widehat{\Sigma}_u$ para a ordem $[i_t, \pi_t, y_t]$ e repetindo exatamente a mesma álgebra de Cholesky:
> - $q_{11} = \sqrt{0{,}50} = \mathbf{0{,}7071}$; $q_{21} = \frac{0{,}28}{0{,}7071} = \mathbf{0{,}3960}$; $q_{31} = \frac{0{,}40}{0{,}7071} = \mathbf{0{,}5657}$;
> - $q_{22} = \sqrt{0{,}64 - 0{,}3960^2} = \mathbf{0{,}6951}$; $q_{32} = \frac{0{,}30 - (0{,}5657)(0{,}3960)}{0{,}6951} = \mathbf{0{,}1093}$; $q_{33} = \sqrt{1{,}00 - 0{,}5657^2 - 0{,}1093^2} = \mathbf{0{,}8173}$.
> $$P_{[i,\pi,y]} = \begin{pmatrix} \mathbf{0{,}7071} & 0 & 0 \\ \mathbf{0{,}3960} & 0{,}6951 & 0 \\ \mathbf{0{,}5657} & 0{,}1093 & 0{,}8173 \end{pmatrix}$$
> **O Choque Conceitual:** Olhe agora para a **1ª coluna (suposto "choque monetário" $\epsilon_i = +1$ em $h=0$)**! Sob a ordenação invertida, um aperto de juros de $+0{,}71$ p.p. faz a **inflação SUBIR $+0{,}40$ p.p.** (o famoso ***Price Puzzle***!) e o **PIB EXPLODIR $+0{,}57$ p.p.** no mesmo trimestre! Por quê? Porque toda a reação endógena do Banco Central a choques de demanda aquecida foi **rotulada erroneamente** como "choque exógeno de juros"!
> **Lição Prática:** Nunca trate a decomposição de Cholesky como um botão automático de software: **a ordem das variáveis é uma hipótese causal forte sobre quem reage a quem dentro do mesmo período**. Sempre teste sensibilidade a ordenações alternativas e, sempre que possível (como em decisões do Copom/FOMC), substitua Cholesky por **Proxy-SVAR com instrumentos externos de alta frequência**!

---

### 7.4.5 Cointegração, VECM e Arbitragem Estatística (*Pairs Trading*)

Se duas séries $y_t \sim I(1)$ e $x_t \sim I(1)$ possuem raízes unitárias, qualquer combinação linear arbitrária delas também tende a ser $I(1)$ — resultando em regressão espúria. Contudo, existe uma exceção econômica extraordinária descoberta por **Clive Granger (1981)** e formalizada por **Engle & Granger (1987 — Prêmio Nobel 2003)**: se existir um vetor $\beta = (1, -\beta_1)^\top \neq 0$ tal que o desvio de equilíbrio

$$z_t = y_t - \beta_0 - \beta_1 x_t \sim I(0)$$

seja **estacionário**, dizemos que $y_t$ e $x_t$ são **cointegradas**! A metáfora célebre de Michael Murray (1994) é a da *"bêbada e seu cachorro na coleira"*: individualmente, tanto a dona quanto o cachorro vagueiam como passeios aleatórios imprevisíveis ($I(1)$), mas a distância entre eles ($z_t$, o tamanho da coleira) permanece limitada e reverte à média ($I(0)$). Em economia, consumo e renda disponível, preços domésticos e externos corrigidos pelo câmbio (PPP), taxas de juros curtas e longas, ou ações de dois grandes bancos concorrentes (ex.: Itaú e Bradesco, Coca-Cola e Pepsi) caminham juntos no longo prazo.

#### Teorema da Representação de Granger e o VECM

Se um vetor $Y_t \sim I(1)$ possui $r$ vetores de cointegração ($0 < r < n$), então o sistema admite necessariamente uma representação de **Modelo Vetorial de Correção de Erros (VECM)**:

$$\Delta Y_t = c + \underbrace{\alpha \beta^\top}_{\Pi} Y_{t-1} + \sum_{k=1}^{p-1} \Gamma_k \Delta Y_{t-k} + u_t$$

onde:
- $\beta \in \mathbb{R}^{n \times r}$ contém os **$r$ vetores de cointegração** (as relações de equilíbrio de longo prazo $\beta^\top Y_{t-1} = z_{t-1}$);
- $\alpha \in \mathbb{R}^{n \times r}$ contém as **velocidades de ajustamento** (*loadings*): mede quão rápido cada variável corrige desvios do equilíbrio de longo prazo (pelo menos um elemento de $\alpha$ deve ser estatisticamente diferente de zero e com sinal estabilizador!).

#### Como Testar Cointegração: Engle-Granger vs. Johansen

1. **Procedimento em Dois Passos de Engle-Granger (1987 — para 2 variáveis):** (Passo 1) Estime a regressão de longo prazo $y_t = \beta_0 + \beta_1 x_t + z_t$ por MQO (sob cointegração, $\hat{\beta}_1$ é **superconsistente**, convergindo à taxa $T^{-1}$ em vez de $T^{-1/2}$!). (Passo 2) Aplique um teste ADF nos resíduos $\hat{z}_t$ usando os **valores críticos mais severos de Engle-Granger / MacKinnon** (pois $\hat{z}_t$ são resíduos estimados, não dados observados!).
2. **Procedimento de Máxima Verossimilhança de Johansen (1988, 1991 — para $n \ge 2$ variáveis):** Testa diretamente o **posto $r$** da matriz $\Pi = \alpha\beta^\top$ via dois testes de razão de verossimilhança baseados nos autovalores canônicos $\hat{\lambda}_1 > \dots > \hat{\lambda}_n$:
   - **Teste do Traço:** $\lambda_{\text{trace}}(r) = -T \sum_{i=r+1}^n \ln(1 - \hat{\lambda}_i)$ ($H_0$: posto $\le r$ vs. $H_1$: posto $> r$);
   - **Teste do Máximo Autovalor:** $\lambda_{\text{max}}(r, r+1) = -T \ln(1 - \hat{\lambda}_{r+1})$ ($H_0$: posto $= r$ vs. $H_1$: posto $= r+1$).

#### Aplicação Direta em Finanças Quantitativas: *Pairs Trading* (Arbitragem Estatística)

Em uma estratégia de *Pairs Trading* cointegrado entre dois ativos $A$ e $B$ (em log-preços $p_{A,t}$ e $p_{B,t}$):
1. Valida-se a cointegração estimando o *hedge ratio* $\hat{\beta}$ e o *spread* estacionário $s_t = p_{A,t} - \hat{\alpha} - \hat{\beta} p_{B,t}$;
2. Modela-se a dinâmica de reversão à média do *spread* via processo discreto de **Ornstein-Uhlenbeck**: $\Delta s_t = \kappa (\mu_s - s_{t-1}) + \eta_t$ (com $0 < \kappa < 1$), calculando a **meia-vida de reversão** $h_{1/2} = -\frac{\ln(2)}{\ln(1-\kappa)} > 0$ (estratégias viáveis exigem meias-vidas curtas, ex.: 5 a 30 pregões, para não empatar capital indefinidamente);
3. Constrói-se o escore padronizado $Z_t = \frac{s_t - \hat{\mu}_s}{\hat{\sigma}_s}$: quando $Z_t > +2{,}0$, vende-se $1$ unidade de $A$ e compra-se $\hat{\beta}$ unidades de $B$ (*short spread*), encerrando a posição quando $Z_t \to 0$ (com *stop-loss* rígido para proteção contra quebra estrutural da cointegração!).

> #### Exemplo Resolvido em Detalhe 7.12 — Regressão Espúria vs. Cointegração e *Pairs Trading* com Cálculo de *Half-Life*
>
> Considere duas situações empíricas com $T = 250$ pregões diários (1 ano útil):
> - **Caso A — Regressão Espúria ($I(1)$ Independentes):** Regredimos o log-preço do petróleo Brent ($y_t \sim I(1)$) contra o log-preço de uma ação de varejo doméstico totalmente desconectada ($x_t \sim I(1)$). O MQO devolve $R^2 = 0{,}81$ e $t = 32{,}4$ ($p < 10^{-16}$)! Contudo, a estatística de Durbin–Watson vale $\text{DW} = 0{,}04$ ($R^2 \gg \text{DW}$, alarme vermelho de Granger–Newbold!) e o teste ADF nos resíduos $\hat{z}_t$ devolve $\tau_{\text{ADF}} = -1{,}42$ (valor crítico de Engle–Granger a $5\%$ para 2 variáveis é **$-3{,}37$**): **não rejeita raiz unitária**. A relação é 100% ilusória!
> - **Caso B — Par Cointegrado (*Pairs Trading* entre Dois Grandes Bancos, `ITUB4` e `BBDC4`):**
>   1. **1º Passo (Regressão de Longo Prazo e Teste de Cointegração):** Ambas as séries em log-preços são confirmadas como $I(1)$ por ADF + KPSS. Estimando $\ln P_{A,t} = \hat{\alpha} + \hat{\beta} \ln P_{B,t} + s_t$ por MQO obtemos:
>      $$s_t = \ln P_{\text{ITUB4},t} - 0{,}25 - 1{,}10 \ln P_{\text{BBDC4},t}$$
>      O teste ADF sobre os resíduos $s_t$ produz $\tau_{\text{ADF}} = \mathbf{-4{,}18 < -3{,}37}$ ($p < 0{,}01$): **cointegração confirmada!** O *spread* $s_t$ é estacionário $I(0)$ com média $\hat{\mu}_s = 0{,}100$ e desvio-padrão $\hat{\sigma}_s = 0{,}025$.
>   2. **2º Passo (Estimação de Ornstein–Uhlenbeck e Meia-Vida *Half-Life*):**
>      Regredindo a variação diária do *spread* sobre seu nível defasado:
>      $$\Delta s_t = 0{,}0080 - 0{,}0800\, s_{t-1} + \hat{\eta}_t \implies \hat{\kappa} = 0{,}0800, \qquad \hat{\mu}_s = \frac{0{,}0080}{0{,}0800} = 0{,}1000$$
>      A **meia-vida exata de reversão à média** é:
>      $$h_{1/2} = -\frac{\ln(2)}{\ln(1 - \hat{\kappa})} = -\frac{0{,}69315}{\ln(0{,}9200)} = \frac{0{,}69315}{0{,}08338} = \mathbf{8{,}31\text{ pregões}} \;\; (\approx 1{,}7\text{ semana útil!})$$
>      *(Regra de viabilidade operacional: $h_{1/2} = 8{,}3$ pregões é excelente — se $h_{1/2} > 60$ pregões, o capital ficaria preso por meses pagando taxa de aluguel de ações e juros de margem, inviabilizando a arbitragem!)*
>   3. **3º Passo (Sinal de Entrada Z-Score e Dimensionamento *Beta-Neutral*):**
>      Suponha que hoje o *spread* abra para $s_t = 0{,}1550$ (`ITUB4` subiu desproporcionalmente frente a `BBDC4`). O escore padronizado é:
>      $$Z_t = \frac{0{,}1550 - 0{,}1000}{0{,}0250} = \mathbf{+2{,}20 > +2{,}00} \implies \textbf{SINAL DE ENTRADA (Short Spread)!}$$
>      - **Execução:** Vende-se a descoberto (*short*) **R\$ $100.000{,}00$ em `ITUB4`** e compra-se (*long*) **$\hat{\beta} \times \text{R\$ } 100.000 = \text{R\$ } 110.000{,}00$ em `BBDC4`** (pois $\Delta \ln P_A \approx 1{,}10\,\Delta \ln P_B$, neutralizando choques comuns do setor bancário!).
>      - **Alvo e *Stop-Loss*:** Encerrar a operação com lucro esperado de $\approx +5{,}5\%$ sobre o nocional quando $Z_t \le 0{,}00$ (em torno de 1 a 2 meias-vidas), mantendo ***stop-loss* estatístico rígido em $Z_t > +3{,}50$** (ou teste ADF móvel perdendo significância), pois a cointegração entre duas empresas **não é uma lei da física** — uma fraude contábil ou fusão específica quebra permanentemente a "coleira"!

---

### 7.4.6 Modelos de Espaço de Estados e o Filtro de Kalman

Muitas das variáveis mais críticas da macroeconomia e das finanças são **não-observáveis (latentes)**: a taxa real de juros neutra ($r^*$), a taxa natural de desemprego (**NAIRU**), o PIB potencial, a volatilidade estocástica ou o **Beta variante no tempo ($\beta_t$)** de uma ação. O **Modelo de Espaço de Estados (*State-Space Model*)** e o **Filtro de Kalman (1960)** fornecem o algoritmo ótimo para extrair sinais latentes de observações ruidosas em tempo real.

Um sistema linear Gaussiano em espaço de estados compõe-se de duas equações:

$$\underbrace{y_t = Z_t \alpha_t + d_t + \varepsilon_t}_{\text{Equação de Observação (Medida)}}, \qquad \varepsilon_t \sim \mathcal{N}(0, H_t)$$

$$\underbrace{\alpha_{t+1} = T_t \alpha_t + c_t + R_t \eta_t}_{\text{Equação de Transição (Estado)}}, \qquad \eta_t \sim \mathcal{N}(0, Q_t)$$

onde $y_t$ é o vetor de dados observados e $\alpha_t$ é o vetor de **estados latentes**.

#### A Recursão do Filtro de Kalman (Predição $\rightarrow$ Atualização)

Dado o estado estimado anterior $a_{t|t-1} = \mathbb{E}[\alpha_t \mid \mathcal{F}_{t-1}]$ com matriz de covariância do erro $P_{t|t-1}$, quando a nova observação $y_t$ chega:
1. **Inovação (Erro de Previsão):** $v_t = y_t - Z_t a_{t|t-1} - d_t$, com variância $F_t = Z_t P_{t|t-1} Z_t^\top + H_t$;
2. **Ganho de Kalman Ótimo ($K_t$):** Pondera a credibilidade da nova observação contra o ruído de medida $H_t$:
   $$K_t = P_{t|t-1} Z_t^\top F_t^{-1}$$
   *(Intuição: se o ruído de medida $H_t$ é alto, $K_t$ é pequeno e o filtro confia mais na trajetória prevista; se o estado muda rapidamente — $Q_t$ alto —, $K_t$ é grande e o filtro reage rápido aos novos dados!)*
3. **Atualização (Filtragem):**
   $$a_{t|t} = a_{t|t-1} + K_t v_t, \qquad P_{t|t} = (I - K_t Z_t) P_{t|t-1}$$
4. **Predição para $t+1$:**
   $$a_{t+1|t} = T_t a_{t|t} + c_t, \qquad P_{t+1|t} = T_t P_{t|t} T_t^\top + R_t Q_t R_t^\top$$

Além disso, a decomposição do erro de previsão fornece imediatamente a **log-verossimilhança exata** $\ln \mathcal{L} = -\frac{n_y T}{2}\ln(2\pi) - \frac{1}{2}\sum_{t=1}^T \big(\ln|F_t| + v_t^\top F_t^{-1} v_t\big)$ (onde $n_y = \dim(y_t)$ e $F_t \succ 0$) para estimar os hiperparâmetros desconhecidos $(H, Q, T, Z)$ por Máxima Verossimilhança, e o **Suavizador de Kalman (*Kalman Smoother*)** usa a amostra completa ($1,\dots,T$) para reconstruir a trajetória histórica ótima $\alpha_{t|T}$.

**Três Aplicações Icônicas:**
1. **Juro Real Neutro $r^*$ (Holston, Laubach & Williams, 2017 — Federal Reserve):** Estima $r_t^* = g_t + z_t$ (soma do crescimento potencial $g_t$ com outros fatores estruturais $z_t$) acoplando uma Curva IS e uma Curva de Phillips em espaço de estados — referência mundial de Bancos Centrais (incluindo o BCB);
2. **NAIRU Variante no Tempo:** Extrai o desemprego natural $u_t^*$ via Curva de Phillips com expectativas ancoradas, evitando o viés de filtros puramente univariados como o HP;
3. **CAPM Dinâmico e Hedge Ratio Adaptativo ($\beta_t$):** Com $r_{i,t} = \alpha_t + \beta_t r_{m,t} + \varepsilon_t$ e $\beta_{t+1} = \beta_t + \eta_t$, gestores quantitativos rastreiam mudanças de risco sistemático ou do *hedge ratio* de *pairs trading* dia a dia sem janelas móveis arbitrárias.

> #### Exemplo Resolvido em Detalhe 7.13 — Equações Passo a Passo de Predição e Atualização do Filtro de Kalman (Estimando um Beta Variante no Tempo $\beta_t$)
>
> Suponha que monitoramos o risco sistemático variante no tempo ($\beta_t$) de uma ação em um CAPM dinâmico sem intercepto (em excessos de retorno):
> - **Equação de Observação (Medida):** $r_{i,t} = r_{m,t}\,\beta_t + \varepsilon_t$, onde $Z_t = r_{m,t}$ (retorno do mercado no pregão $t$) e variância do ruído idiossincrático $H = 0{,}0004$ ($\sigma_\varepsilon = 2{,}0\%$ ao dia).
> - **Equação de Transição (Estado):** $\beta_{t+1} = \beta_t + \eta_t$ ($T_t = 1$, passeio aleatório do Beta), com variância de evolução $Q = 0{,}0100$ ($\sigma_\eta = 0{,}10$ por pregão).
> - **Estado Inicial (*Prior* antes de $t=1$):** $a_{1|0} = \mathbf{1{,}0000}$ (estimativa inicial de Beta neutro $= 1$) e incerteza $P_{1|0} = \mathbf{0{,}0400}$ (desvio-padrão de $0{,}20$).
>
> Vamos acompanhar o algoritmo recursivo do Filtro de Kalman ao longo de **dois pregões reais consecutivos** onde o Beta verdadeiro subiu estruturalmente para $\approx 1{,}40$:
>
> ---
> **PREGÃO $t = 1$: Mercado sobe $r_{m,1} = +2{,}0\%$ ($Z_1 = 0{,}020$) e a Ação sobe $r_{i,1} = +3{,}4\%$ ($y_1 = 0{,}034$)**
> 1. **Inovação (Erro de Previsão):** Antes de ver $r_{i,1}$, o filtro previa $Z_1 a_{1|0} = 0{,}020 \times 1{,}0000 = +2{,}0\%$. A surpresa observada é:
>    $$v_1 = y_1 - Z_1 a_{1|0} = 0{,}034 - 0{,}020 = \mathbf{+0{,}0140} \;\; (+1{,}40\text{ p.p. acima do previsto!})$$
> 2. **Variância da Inovação ($F_1$):**
>    $$F_1 = Z_1^2 P_{1|0} + H = (0{,}020)^2 (0{,}0400) + 0{,}0004 = 0{,}000016 + 0{,}000400 = \mathbf{0{,}000416}$$
> 3. **Ganho de Kalman Ótimo ($K_1$):**
>    $$K_1 = \frac{P_{1|0} Z_1}{F_1} = \frac{0{,}0400 \times 0{,}020}{0{,}000416} = \frac{0{,}000800}{0{,}000416} = \mathbf{1{,}9231}$$
>    *(Nota intuitiva: como $Z_1^2 P_{1|0} = 0{,}000016$ é muito menor que o ruído idiossincrático $H = 0{,}0004$, o filtro sabe sabiamente que boa parte da surpresa $+1{,}4\%$ em um único dia pode ser ruído da própria empresa, e por isso corrige o Beta de forma **suave** sem pular histericamente para $3{,}4/2{,}0 = 1{,}70$!)*
> 4. **Atualização do Estado e da Variância (Filtragem em $t=1$):**
>    $$a_{1|1} = a_{1|0} + K_1 v_1 = 1{,}0000 + 1{,}9231(0{,}0140) = \mathbf{1{,}0269}$$
>    $$P_{1|1} = (1 - K_1 Z_1) P_{1|0} = \big(1 - 1{,}9231 \times 0{,}020\big)(0{,}0400) = (0{,}96154)(0{,}0400) = \mathbf{0{,}03846}$$
>    *(A chegada de informação reduziu nossa incerteza sobre o Beta de $0{,}04000$ para $0{,}03846$!)*
> 5. **Predição para o Pregão $t = 2$ (Avanço no Tempo):**
>    $$a_{2|1} = a_{1|1} = \mathbf{1{,}0269}, \qquad P_{2|1} = P_{1|1} + Q = 0{,}03846 + 0{,}01000 = \mathbf{0{,}04846}$$
>    *(Ao passar um dia, o ruído estrutural $Q$ volta a aumentar ligeiramente a incerteza sobre o novo Beta de amanhã.)*
>
> ---
> **PREGÃO $t = 2$: Mercado cai $r_{m,2} = -3{,}0\%$ ($Z_2 = -0{,}030$) e a Ação cai $r_{i,2} = -4{,}2\%$ ($y_2 = -0{,}042$)**
> 1. **Inovação:** O filtro previa $(-0{,}030)(1{,}0269) = -3{,}081\%$, mas a ação despencou $-4{,}200\%$:
>    $$v_2 = -0{,}04200 - (-0{,}03081) = \mathbf{-0{,}01119}$$
> 2. **Variância da Inovação:**
>    $$F_2 = (-0{,}030)^2(0{,}04846) + 0{,}000400 = 0{,}0000436 + 0{,}000400 = \mathbf{0{,}0004436}$$
> 3. **Ganho de Kalman Ótimo ($K_2$):**
>    $$K_2 = \frac{P_{2|1} Z_2}{F_2} = \frac{0{,}04846 \times (-0{,}030)}{0{,}0004436} = \mathbf{-3{,}2773}$$
>    *(Repare no sinal negativo de $K_2$! Como o mercado **caiu** e a ação caiu **ainda mais que o previsto** ($v_2 < 0$), o produto $K_2 v_2 = (-3{,}2773)(-0{,}01119) = \mathbf{+0{,}0367}$ é **positivo**, empurrando o Beta novamente **para cima**!)*
> 4. **Atualização Final em $t = 2$:**
>    $$a_{2|2} = 1{,}0269 + (-3{,}2773)(-0{,}01119) = \mathbf{1{,}0636}, \qquad P_{2|2} = \big(1 - (-3{,}2773)(-0{,}030)\big)(0{,}04846) = \mathbf{0{,}04370}$$
> 5. **Predição para $t = 3$:** $a_{3|2} = \mathbf{1{,}0636}$, $P_{3|2} = 0{,}04370 + 0{,}01000 = \mathbf{0{,}05370}$.
>
> **Síntese Decisória:** Em apenas dois pregões de direções opostas (um de alta e um de queda), o Filtro de Kalman extraiu automaticamente o sinal comum (Beta subindo de $1{,}000 \to 1{,}027 \to 1{,}064$ rumo a $1{,}40$) ponderando cada novo dia pela **razão ótima sinal-ruído $Z_t^2 P_{t|t-1} / H$**: dias com grandes movimentos de mercado ($|r_{m,t}|$ grande) fornecem mais informação sobre $\beta_t$ e recebem automaticamente maior peso na atualização, sem precisar escolher janelas móveis arbitrárias de 60 ou 252 dias!

---

## 7.5 Econometria Aplicada à Consultoria Econômica de Elite: Defesa da Concorrência (Antitruste), Cálculo de Danos e Precificação Causal

Onde a econometria causal de fronteira gera seus maiores retornos financeiros — medidos em centenas de milhões ou bilhões de reais por projeto? Em duas arenas centrais da **consultoria econômica de alta complexidade**: (i) a **Defesa da Concorrência (Antitruste)** e o **Cálculo Pericial de Danos** perante autoridades como **CADE** (Brasil), **DOJ/FTC** (Estados Unidos) e **Comissão Europeia**; e (ii) a **Precificação Causal (*Causal Pricing*)** em grandes corporações de consumo, indústria, finanças e plataformas digitais. Em ambos os campos, uma especificação econométrica ingênua custa a aprovação de uma fusão estratégica, uma condenação indenizatória desproporcional ou a destruição silenciosa de dezenas de pontos percentuais de margem EBITDA.

```mermaid
flowchart LR
    subgraph ANTI["1. Defesa da Concorrência (Antitruste)"]
        direction TB
        A1["Mercado Relevante (Teste SSNIP / HMH)"] --> A2["Triagem Estrutural (HHI e ΔHHI)"]
        A2 --> A3["Pressão Altista (GUPPI / UPP / Simulação BLP)"]
        A3 --> A4["Condutas e Danos (Overcharge via DiD / SCM)"]
    end

    subgraph PRICE["2. Precificação Causal (Causal Pricing)"]
        direction TB
        P1["Viés de Simultaneidade (MQO falha!)"] --> P2["Identificação Causal (2SLS/IV: Custos e Hausman)"]
        P2 --> P3["Demanda Estrutural e Heterogênea (BLP / DML / CF)"]
        P3 --> P4["Preço Ótimo (Regra de Lerner e Anti-Canibalização)"]
    end

    ANTI -. "Mesmo Motor Econométrico: Elasticidades Próprias, Cruzadas e Contrafactuais" .- PRICE
```

---

### 7.5.1 Economia Antitruste (CADE, DOJ/FTC e Comissão Europeia) e Cálculo de Danos

A análise antitruste moderna abandonou o estruturalismo puramente formalista dos anos 1960 e tornou-se, essencialmente, **organização industrial empírica aplicada**. Quatro blocos quantitativos estruturam qualquer processo de ato de concentração (fusão/aquisição) ou investigação de cartel.

#### 1. Definição de Mercado Relevante: Teste SSNIP, Monopolista Hipotético e Perda Crítica

Antes de medir poder de mercado, é preciso delimitar o **Mercado Relevante** nas dimensões **produto** e **geográfica**. O padrão global (adotado no *Guia H* do CADE e nos *Merger Guidelines* do DOJ/FTC) é o **Teste do Monopolista Hipotético (HMH)** baseado no **SSNIP** (*Small but Significant and Non-Transitory Increase in Price*): pergunta-se se um monopolista hipotético de um conjunto candidato de produtos/regiões acharia **lucrativo** impor um aumento de preço pequeno, significativo e não-transitório — tipicamente **$t = 5\%$ a $10\%$** por pelo menos um ano —, mantendo constantes os preços de todos os demais bens.

- Se um número grande de consumidores migrar para outros produtos ou cidades, tornando o aumento de $5\%$ não-lucrativo, o mercado candidato é **estreito demais** e deve ser ampliado com o substituto mais próximo até que o SSNIP se torne lucrativo.
- **Análise de Perda Crítica (*Critical Loss Analysis* — Harris & Simons, 1989):** Qual é a queda percentual máxima de volume ($CL$) que um monopolista hipotético pode suportar ao elevar o preço em $t$ sem perder lucro? Sendo $m = \frac{P - MC}{P}$ a margem de contribuição unitária inicial, a variação do lucro $\Delta \Pi = (P(1+t) - MC)Q(1 - CL) - (P - MC)Q = 0$ fornece a fórmula exata da **Perda Crítica** (para demanda linear / *breakeven*):

$$CL = \frac{t}{t + m}$$

Por exemplo, com margem $m = 40\%$ e teste $t = 5\%$, a perda crítica é $CL = \frac{0{,}05}{0{,}05 + 0{,}40} = 11{,}11\%$. Compara-se então $CL$ com a **Perda Efetiva (*Actual Loss* — $AL$)** prevista pela elasticidade própria agregada do grupo de produtos ($AL \approx t \cdot |\varepsilon_{\text{grupo}}|$). Se $AL < CL$, o SSNIP é lucrativo e o mercado relevante está fechado.

> [!CAUTION]
> **A Falácia do Celofane (*Cellophane Fallacy*):** Em processos de conduta unilateral (abuso de posição dominante), aplicar o teste SSNIP sobre o **preço corrente já monopolizado** induz um erro clássico (derivado do caso *U.S. v. E.I. du Pont*, 1956): um monopolista racional já elevou o preço até o ponto em que a elasticidade é alta e substitutos imperfeitos começam a competir à margem! Assim, um aumento adicional de 5% parecerá não-lucrativo, levando a definir um mercado artificialmente amplo e absolver erroneamente o monopolista. Em investigações de conduta, o SSNIP deve ser avaliado a partir do **preço competitivo contrafactual**, nunca do preço já distorcido.

#### 2. Índices de Concentração Estrutural: HHI e $\Delta HHI$

Definido o mercado relevante com $n$ concorrentes de participações de mercado (*market shares*) $s_1, s_2, \dots, s_n$ (expressas de $0$ a $100$), o **Índice Herfindahl-Hirschman (HHI)** mede a concentração estrutural somando os quadrados das quotas (variando de $\approx 0$ em concorrência perfeita a $10.000$ em monopólio puro):

$$\text{HHI} = \sum_{i=1}^{n} s_i^2$$

Quando duas firmas $1$ e $2$ se fundem horizontalmente, sua nova quota combinada é $(s_1 + s_2)$. Como $(s_1 + s_2)^2 - (s_1^2 + s_2^2) = 2 s_1 s_2$, a variação exata da concentração é:

$$\Delta \text{HHI} = 2 \, s_1 \, s_2$$

| Regime Regulatório | Zona Segura (Nexo Causal Improvável) | Presunção de Preocupação Concorrencial / Escrutínio Aprofundado |
| :--- | :--- | :--- |
| **CADE — Guia H (Brasil)** | $\text{HHI}_{\text{pós}} < 1.500$; ou quota combinada $< 20\%$; ou $\Delta \text{HHI} < 100$ (em mercados moderados) / $< 200$ (se quota $< 50\%$). | $\text{HHI}_{\text{pós}} > 2.500$ com $\Delta \text{HHI} > 100$ (ou $1.500 \le \text{HHI}_{\text{pós}} \le 2.500$ com $\Delta \text{HHI} > 200$), acionando análise detalhada de rivalidade, entrada e eficiências. |
| **DOJ & FTC — *Merger Guidelines* (2023, EUA)** | $\text{HHI}_{\text{pós}} < 1.800$ e $\Delta \text{HHI} < 100$ (com quota combinada $< 30\%$). | **Presunção estrutural de ilegalidade** se $\text{HHI}_{\text{pós}} > 1.800$ **e** $\Delta \text{HHI} > 100$, **OU** se a quota combinada $> 30\%$ **e** $\Delta \text{HHI} > 100$ (endurecimento explícito frente aos limiares de 2010!). |
| **Comissão Europeia (DG COMP)** | $\text{HHI}_{\text{pós}} < 1.000$; ou $1.000\text{–}2.000$ com $\Delta \text{HHI} < 250$; ou $> 2.000$ com $\Delta \text{HHI} < 150$. | Acima desses limiares, investigação de Fase II com modelagem de efeitos unilaterais e coordenados. |

#### 3. Efeitos Unilaterais em Mercados Diferenciados: Razão de Desvio, GUPPI, UPP e Simulação de Fusões

Em mercados de bens diferenciados (cervejas, planos de saúde, bancos, varejo alimentar, companhias aéreas, software), o HHI frequentemente engana: duas marcas pequenas podem ser substitutas íntimas uma da outra (gerando forte pressão de alta de preços ao se fundirem), enquanto duas firmas grandes podem atender nichos distantes. Por isso, **Farrell & Shapiro (2010)** e **Salop & Moresi (2009)** introduziram métricas diretas de **pressão altista de preços** baseadas na internalização da concorrência perdida.

Antes da fusão, se a Firma 1 eleva seu preço $P_1$, perde clientes que migram para a Firma 2 — uma perda para a Firma 1. Após a fusão, **essa migração fica dentro do mesmo grupo econômico!** O grau de proximidade competitiva é medido pela **Razão de Desvio (*Diversion Ratio*)** da Firma 1 para a Firma 2:

$$D_{12} = -\frac{\partial Q_2 / \partial P_1}{\partial Q_1 / \partial P_1} = \frac{\text{Unidades ganhas pela Firma 2}}{\text{Unidades perdidas pela Firma 1}}$$

*(Na ausência de estimação econométrica direta da demanda ou de pesquisas de desvio / dados de *win-loss* de licitações, utiliza-se como aproximação inicial a razão proporcional às quotas expressas em fração decimal $s_i \in (0, 1)$: $D_{12}^{\text{prop}} = \frac{s_2}{1 - s_1}$.)*

Combinando a razão de desvio com a margem percentual da Firma 2 ($m_2 = \frac{P_2 - C_2}{P_2}$) e os preços relativos, obtemos o celebradíssimo **GUPPI (*Gross Upward Pricing Pressure Index*)** — o "imposto de oportunidade" percentual bruto que a fusão cria sobre cada unidade vendida pela Firma 1:

$$\text{GUPPI}_{12} = D_{12} \cdot m_2 \cdot \frac{P_2}{P_1}$$

Se incorporarmos ganhos de eficiência específicos à fusão (*merger-specific efficiencies*) que reduzam o custo marginal da Firma 1 na fração $E_1$ (por exemplo, sinergias logísticas ou de compras comprováveis), obtemos o **UPP (*Upward Pricing Pressure*)** líquido em reais por unidade:

$$\text{UPP}_{1} = \underbrace{D_{12}\,(P_2 - C_2)}_{\text{Valor recapturado na Firma 2}} - \underbrace{E_1 \, C_1}_{\text{Redução de custo marginal}}$$

- **Regra Prática de Triagem (CADE / FTC / CMA):** Um **$\text{GUPPI} < 5\%$** geralmente aponta baixo risco unilateral; entre **$5\%$ e $10\%$** exige verificação empírica rigorosa de entrada, rivalidade e eficiências; acima de **$10\%$** acende sinal vermelho severo — pois a eficiência marginal mínima para neutralizar o incentivo altista ($E_1^* = \frac{D_{12}(P_2 - C_2)}{C_1}$) costuma superar $15\%$–$25\%$, patamar raramente aceito como verificável e repassável aos consumidores pelas autoridades.
- **Simulação Completa de Fusões (*Merger Simulation*):** Enquanto GUPPI e UPP medem apenas a pressão de primeira ordem *antes* das reações estratégicas dos concorrentes, a **Simulação de Fusões** calibra um sistema completo de demanda (Logit Aninhado, AIDS ou **BLP**) e resolve numericamente o novo **Equilíbrio de Bertrand-Nash** pós-fusão — encontrando simultaneamente os novos preços ótimos de todas as firmas ($P_1^*, P_2^*, \dots, P_n^*$) e quantificando exatamente a variação no **Excedente do Consumidor ($\Delta CS$)** em reais por ano!

#### 4. Cálculo Econométrico de Sobrepreço (*Overcharge*) e Danos em Cartéis

Quando um cartel (acordo de preços, divisão de mercado ou fraude em licitações) é desmantelado por acordos de leniência ou investigações do CADE/DOJ, inicia-se a disputa bilionária das **ações de reparação de danos (*follow-on private enforcement*)**. O objetivo central da perícia econômica é estimar o **preço contrafactual competitivo (*but-for price*, $P_t^{\text{BF}}$)** — o preço que teria prevalecido na ausência do conluio — para calcular o **sobrepreço (*overcharge*)**.

Os três desenhos econométricos padrão-ouro aceitos por tribunais (Guia de Referência para Cálculo de Danos em Cartéis do CADE e Guia Prático da Comissão Europeia) são:

1. ***Before-During-After* (BDA — Série Temporal):** Compara os preços durante o cartel com os períodos pré-cartel e pós-desmantelamento no mesmo mercado, controlando explicitamente por variáveis de custo (matérias-primas, energia, câmbio, salários) e deslocadores de demanda (PIB setorial, sazonalidade). *Risco:* se houver mudança estrutural macroeconômica coincidente com o cartel ou persistência tácita de preços altos no pós-cartel (*post-cartel overhang*), o BDA simples pode ser viesado.
2. ***Difference-in-Differences* (DiD / Método Comparativo Geográfico ou de Produto — *Yardstick*):** O padrão-ouro em perícias quando existem regiões ou mercados de produtos similares **não afetados pelo cartel** (controle $G_r = 0$). Estima-se em log-preços:
   $$\ln P_{rt} = \alpha_r + \lambda_t + X_{rt}^\top \gamma + \delta_{\text{cartel}} \cdot (\text{Cartel}_r \times \text{Durante}_t) + \delta_{\text{pós}} \cdot (\text{Cartel}_r \times \text{Pós}_t) + u_{rt}$$
   onde $\alpha_r$ são efeitos fixos de mercado/região, $\lambda_t$ são choques temporais comuns e $X_{rt}$ inclui custos de insumos e demanda local. O termo $\hat{\delta}_{\text{pós}}$ serve como **teste diagnóstico de retorno à competitividade** (ou detecção de *overhang* pós-cartel).
3. **Controle Sintético (SCM — Abadie):** Indispensável quando o cartel atuou em **um único mercado nacional ou em um único grande contrato/licitação estadual**, construindo um mercado contrafactual convexo a partir de países ou estados não cartelizados.

> [!IMPORTANT]
> **Conversão Exata de Log-Preços para Sobrepreço e Dano Indenizável (Erro Clássico em Perícias!):** Em uma regressão log-linear com coeficiente estimado $\hat{\delta}$ sobre a *dummy* de cartel, $\hat{\delta}$ é apenas uma aproximação em pontos logarítmicos. A fórmula exata do **sobrepreço relativo ao preço competitivo contrafactual** é:
> $$\text{Overcharge}_{\text{BF}} = \frac{P_{\text{cartel}} - P_{\text{BF}}}{P_{\text{BF}}} = e^{\hat{\delta}} - 1$$
> Contudo, na hora de multiplicar pelo **faturamento efetivamente pago pelas vítimas ($V_{\text{cartel}} = P_{\text{cartel}} \cdot Q_{\text{cartel}}$)**, você **NÃO pode** multiplicar $V_{\text{cartel}}$ por $(e^{\hat{\delta}} - 1)$ — isso superestima o dano! A fração indevida contida no preço efetivamente cobrado é:
> $$\text{Fração sobre o Faturado} = \frac{P_{\text{cartel}} - P_{\text{BF}}}{P_{\text{cartel}}} = \frac{e^{\hat{\delta}} - 1}{e^{\hat{\delta}}} = 1 - e^{-\hat{\delta}} \implies \widehat{\text{Dano}} = V_{\text{cartel}} \cdot \big(1 - e^{-\hat{\delta}}\big)$$
> Por exemplo, um sobrepreço de $+20\%$ sobre o preço competitivo ($\hat{\delta} = \ln 1{,}20 = 0{,}1823$) representa $\frac{0{,}20}{1{,}20} = 16{,}67\%$ ($1 - e^{-0{,}1823}$) do valor faturado nas notas fiscais! Além disso, perícias de alto nível precisam avaliar dois ajustes econômicos adicionais: (a) o **Efeito Guarda-Chuva (*Umbrella Effect*)**, quando concorrentes fora do cartel também elevam preços à sombra do cartel; e (b) a **Defesa de Repasse (*Pass-On Defense*)**, verificando se compradores intermediários (distribuidores/indústrias) repassaram parte do sobrepreço ao consumidor final — o que altera a divisão da legitimidade indenizatória ao longo da cadeia produtiva (e envolve também a perda de volume por peso morto / *volume effect*).

---

### 7.5.2 Precificação Causal (*Causal Pricing*) e Elasticidade-Preço em Grandes Empresas

No setor privado, um ganho de apenas **$+1\%$ em preço líquido realizado** (mantendo volume e custos) tipicamente eleva o lucro operacional (EBIT) de uma grande empresa industrial ou varejista em **$+8\%$ a $+12\%$** — um impacto alavancado muito superior ao corte de custos fixos. Contudo, a maioria das áreas de *Revenue Management* comete o pecado capital de estimar elasticidade-preço via regressão observacional simples (MQO ou modelos preditivos de Machine Learning de $Q$ em $P$).

#### 1. O Viés de Simultaneidade Oferta-Demanda (Por que MQO Gera Elasticidade Positiva!)

Considere um sistema estrutural clássico de demanda e oferta (ou precificação estratégica da firma):

$$\text{Demanda: } \quad \ln Q_t = \alpha_0 + \varepsilon \ln P_t + \gamma \ln Y_t + u_t \qquad (\varepsilon < 0)$$
$$\text{Oferta / Pricing: } \quad \ln P_t = \pi_0 + \pi_1 Z_t + \pi_2 \ln Y_t + \phi u_t + v_t \qquad (\phi > 0)$$

onde $u_t$ representa choques de demanda observados pelo diretor comercial (calor extremo para cervejas, feriados, sucesso viral, falta de estoque do concorrente), mas **não-observados pelo analista na tabela histórica**. Quando $u_t > 0$ (demanda explode), a firma racionalmente **aumenta o preço** ($\phi > 0$) ou reduz descontos promocionais. Consequentemente, $\text{Cov}(\ln P_t, u_t) > 0$, gerando um **viés positivo severo** no MQO:

$$\operatorname{plim} \hat{\varepsilon}_{\text{MQO}} = \varepsilon + \frac{\text{Cov}(\ln P_t, u_t \mid \ln Y_t)}{\text{Var}(\ln P_t \mid \ln Y_t)} > \varepsilon$$

O resultado empírico rotineiro é trágico: um produto cuja verdadeira elasticidade é $\varepsilon = -2{,}20$ (altamente elástico) aparece no MQO com $\hat{\varepsilon}_{\text{MQO}} \approx -0{,}80$ (aparentemente inelástico) — ou até **positivo** ($\hat{\varepsilon}_{\text{MQO}} > 0$: *"quanto mais caro cobramos, mais vendemos!"*, exatamente o que ocorre com passagens aéreas na véspera do Natal!). Se o CFO usar essa elasticidade ilusória para reajustar tabelas, o volume despenca e a margem total colapsa.

#### 2. Identificação Causal via Variáveis Instrumentais (Choques de Custo e Instrumentos de Hausman)

Historicamente, a própria invenção das **Variáveis Instrumentais** nasceu desse exato problema — quando **Philip Wright (1928)** (com seu filho Sewall Wright) usou choques climáticos nas lavouras para identificar a elasticidade da demanda por óleo de linhaça! No ambiente corporativo e de consultoria moderna, duas grandes famílias de instrumentos são empregadas em **2SLS**:

1. **Instrumentos de Choque de Custo Exógeno ($Z_{\text{custo}}$):** Variações de custos marginais que deslocam a curva de oferta/preço mas não afetam diretamente a utilidade do consumidor — como cotações internacionais de commodities (petróleo, resina petroquímica, aço, celulose), taxas de câmbio sobre insumos importados, fretes marítimos, tarifas de energia industrial ou alíquotas tributárias específicas (ex.: mudanças de ICMS/IPI ou transição do IBS/CBS na LC 214/2025).
2. **Instrumentos de Hausman (1996 — Preços em Outras Praças Geográficas):** Quando dados detalhados de custo marginal por SKU não estão disponíveis, **Jerry Hausman (1996)** propôs usar os **preços do mesmo produto da mesma fabricante em outras regiões geográficas distantes** como instrumento para o preço na região $r$.
   - *Racional:* Produtos fabricados na mesma planta compartilham choques comuns de custo industrial (garantindo **relevância**, $F \gg 10$), mas choques locais de demanda na região $r$ (clima local, evento regional) são independentes dos preços na região $r'$ (satisfazendo a **exclusão**).
   - *Alerta Crítico de Consultoria (Bresnahan, 1997):* Os instrumentos de Hausman **falham** se houver **choques nacionais comuns de demanda** (como uma campanha publicitária nacional na TV ou tendência viral simultânea em todo o país), pois nesse caso $P_{r't}$ também se correlaciona com $u_{rt}$! A defesa rigorosa exige incluir efeitos fixos de tempo por categoria e testar robustez contra choques de custo puros.

#### 3. A Fronteira Estrutural: Modelo BLP (Berry, Levinsohn & Pakes, 1995)

Em mercados com dezenas de produtos substitutos (automóveis, telecom, bancos, bens de consumo embalados), estimar uma matriz inteira de elasticidades próprias e cruzadas ($\varepsilon_{jk} = \frac{\partial \ln s_j}{\partial \ln p_k}$) por equações log-log separadas sofre da **maldição da dimensionalidade** ($J^2$ parâmetros!). Um modelo *Multinomial Logit* simples resolve a dimensionalidade, mas impõe a hipótese patológica da **Independência de Alternativas Irrelevantes (IIA)**: se o preço de uma Ferrari dobrar, o Logit simples prevê que os clientes migrem na mesma proporção para um carro popular de entrada e para uma Porsche!

O artigo revolucionário de **Steven Berry, James Levinsohn e Ariel Pakes (*Econometrica*, 1995 — BLP)** resolveu simultaneamente a maldição da dimensionalidade, a endogeneidade de preços e os padrões realistas de substituição. No modelo **BLP (Logit de Coeficientes Aleatórios)**, a utilidade do consumidor $i$ ao escolher o produto $j$ no mercado $t$ é:

$$u_{ijt} = \underbrace{x_{jt}^\top \beta - \alpha p_{jt} + \xi_{jt}}_{\delta_{jt} \text{ (Utilidade Média)}} + \underbrace{\mu_{ijt}(x_{jt}, p_{jt}, \nu_i; \Sigma)}_{\text{Heterogeneidade Individual}} + \epsilon_{ijt}$$

onde $\xi_{jt}$ é a **qualidade não-observada** do produto $j$ (correlacionada com o preço $p_{jt}$!), $\nu_i$ representa gostos individuais aleatórios (como sensibilidade a preço $\alpha_i$ variando com a renda familiar) e $\epsilon_{ijt}$ é um choque extremo Tipo I. O brilhantismo computacional do BLP está em três passos:
1. **Integração sobre os consumidores** para obter as quotas de mercado previstas $s_{jt}(\delta_{\cdot t}, \Sigma)$;
2. **Mapeamento de Contração de Berry** (*Berry Inversion*) que recupera numericamente o vetor único de utilidades médias $\delta_{jt}(\Sigma)$ que iguala as quotas previstas às quotas observadas nos dados de mercado;
3. **Estimação GMM** com a condição de momentos $\mathbb{E}[\xi_{jt} \cdot Z_{jt}] = 0$, usando os **Instrumentos BLP** (características exógenas $x_{kt}$ dos **produtos concorrentes** $k \neq j$ no mesmo mercado, que alteram a intensidade competitiva e os *markups* de equilíbrio sem se correlacionar com $\xi_{jt}$) combinados com deslocadores de custo.

Hoje, o BLP é o padrão absoluto tanto em **Simulações de Fusões** no CADE/DOJ/Comissão Europeia quanto em otimização de portfólio de marcas em multinacionais (via pacote `pyblp` em Python).

#### 4. Regra de Lerner e Otimização de Margens com Heterogeneidade (DML / Causal Forests)

Uma vez estimada a elasticidade-preço causal verdadeira $\hat{\varepsilon}$ (sem viés de simultaneidade), a microeconomia fornece imediatamente o preço ótimo que maximiza o lucro $\Pi(P) = (P - MC)\,Q(P)$. Igualando a derivada $\frac{d\Pi}{dP} = Q(P) + (P - MC)\frac{dQ}{dP} = 0$ e dividindo por $Q(P)$, chegamos à **Regra de Lerner (1934)**:

$$\frac{P^* - MC}{P^*} = -\frac{1}{\varepsilon} \iff P^* = \frac{MC}{1 + 1/\varepsilon} \qquad (\text{válido para } \varepsilon < -1)$$

- Se $\varepsilon = -2{,}20$ e $MC = \text{R\$ } 60{,}00$, a margem ótima de Lerner é $m^* = \frac{1}{2{,}20} = 45{,}45\%$ e o preço ótimo é $P^* = \frac{60}{1 - 1/2{,}20} = \text{R\$ } 110{,}00$.
- **Extensão Contemporânea (Precificação Segmentada e Promoções sem Canibalização):** Nenhuma grande empresa enfrenta uma única elasticidade média $\varepsilon$. Usando **Double Machine Learning (DML)** com instrumentação ortogonal (*DML-IV*) e **Causal Forests** (Seção 7.3), consultorias e times de *Pricing* estimam a **função de elasticidade condicional $\hat{\varepsilon}(x)$** por canal, região, porte de cliente ou momento de compra — aplicando a Regra de Lerner segmentada $P^*(x) = \frac{MC(x)}{1 + 1/\hat{\varepsilon}(x)}$.
- **Auditoria de Promoções (Anti-Canibalização e *Stockpiling*):** Um desconto de 20% em uma rede varejista frequentemente exibe "aumento explosivo de vendas" na semana da promoção, mas **destrói margem líquida** se a alta vier de: (i) **canibalização intra-portfólio** (clientes migrando de outro SKU de maior margem da própria empresa — medido pelas elasticidades cruzadas do BLP); ou (ii) **estocagem intertemporal (*pantry loading / stockpiling*)**, onde o consumidor apenas antecipa a compra da semana seguinte (detectado incluindo preços defasados e futuros em *Event Studies* dinâmicos). Somente o **volume incremental líquido de margem** — medido causalmente — justifica uma promoção.

---

## 7.6 Dossiês Históricos e Culturais

A história da econometria não é uma coleção abstrata de teoremas: cada avanço metodológico nasceu de debates ferozes sobre políticas bilionárias, crises macroeconômicas e estratégias financeiras reais. Os quatro dossiês a seguir ilustram como a escolha da ferramenta econométrica certa alterou o rumo da ciência econômica e dos mercados.

### Dossiê 1 — David Card (Nobel 2021) & Alan Krueger (1994): O Experimento Natural do Salário Mínimo e o Nascimento da Revolução da Credibilidade

Durante décadas, a previsão de livro-texto da microeconomia competitiva parecia dogma inabalável: qualquer elevação exógena do salário mínimo acima do equilíbrio de mercado deveria destruir empregos, especialmente em setores intensivos em mão de obra pouco qualificada, como redes de *fast-food*. Contudo, estudos empíricos tradicionais em séries temporais agregadas sofriam de severa endogeneidade: legisladores costumam elevar o salário mínimo em períodos de expansão econômica (viés positivo) ou sob pressão inflacionária.

Em **1º de abril de 1992**, um evento administrativo abriu uma janela empírica rara: o estado de **Nova Jersey (NJ)** elevou seu salário mínimo estadual em **18,8%**, de **US\$ 4,25 para US\$ 5,05 por hora** — então o maior piso salarial dos Estados Unidos. Do outro lado do rio Delaware, o estado vizinho e economicamente integrado da **Pensilvânia Oriental (PA)** manteve seu salário mínimo congelado em **US\$ 4,25 por hora**.

**David Card** (então em Princeton, laureado com o **Prêmio Nobel de Economia de 2021**) e **Alan Krueger** (falecido em 2019, ex-presidente do Conselho de Assessores Econômicos da Casa Branca) desenharam um estudo pioneiro de **Diferenças-em-Diferenças (DiD)** publicando um dos artigos mais influentes da história econômica (*American Economic Review*, 1994):
- **Coleta Primária:** Em vez de depender apenas de estatísticas agregadas ruidosas, eles entrevistaram por telefone **410 restaurantes de *fast-food*** (Burger King, KFC, Roy Rogers e Wendy's) em duas ondas: **Wave 1** (fevereiro–março de 1992, imediatamente antes do aumento) e **Wave 2** (novembro–dezembro de 1992, oito meses depois).
- **Os Números Reais:** Medido em equivalentes de tempo integral (*Full-Time Equivalent* — FTE):
  - Em **Nova Jersey** (grupo tratado, 331 lojas): o emprego médio passou de **20,44 FTE** antes para **21,03 FTE** depois (**+0,59 FTE**);
  - Na **Pensilvânia Oriental** (grupo controle, 79 lojas): em meio à recessão regional de 1992, o emprego médio caiu de **23,33 FTE** para **21,17 FTE** (**−2,16 FTE**);
  - **Estimativa DiD:** $(+0{,}59) - (-2{,}16) = \mathbf{+2{,}76\;\text{FTE}}$ (erro-padrão $1{,}36$, aproximadamente **+13%** relativo à linha de base!).
- **Verificação Interna (Dose-Resposta):** Mesmo *dentro* de Nova Jersey, lojas que pagavam exatamente US\$ 4,25 antes da lei (e portanto sofreram o choque salarial pleno) expandiram o emprego em relação a lojas de NJ que já pagavam US\$ 5,00 ou mais.

O artigo desencadeou uma tempestade acadêmica — incluindo uma réplica acirrada de David Neumark e William Wascher (2000) usando folhas de pagamento administrativas, respondida por Card & Krueger (2000) com dados oficiais do BLS confirmando a ausência de queda significativa de emprego. Mais importante do que o debate específico sobre o salário mínimo (cujos efeitos, segundo a literatura moderna de monopsônio de mercado de trabalho, dependem criticamente da razão entre o salário mínimo e o salário mediano local — *Kaitz index*!), o estudo de Card & Krueger mudou permanentemente a econometria: demonstrou que **um desenho de pesquisa limpo e transparente vale mais do que equações estruturais gigantescas apoiadas em hipóteses não-verificáveis**.

---

### Dossiê 2 — Alberto Abadie: O Controle Sintético na Proposição 99 da Califórnia e na Reunificação Alemã (1990)

Como quantificar rigorosamente o impacto causal de uma política histórica única, aplicada a um único território, sem cair em comparações subjetivas? Em dois estudos seminais que consolidaram o **Método de Controle Sintético**, **Alberto Abadie** (MIT), **Alexis Diamond** e **Jens Hainmueller** mostraram o poder dos gêmeos sintéticos.

#### Caso A: A Proposição 99 da Califórnia (Abadie, Diamond & Hainmueller, *JASA*, 2010)
Em novembro de 1988, os eleitores da Califórnia aprovaram a **Proposição 99**, um pacote pioneiro antitabaco que elevou o imposto estadual sobre cigarros em **US\$ 0,25 por maço** e destinou receitas para campanhas de mídia educativa e redução do tabagismo. Comparar a Califórnia diretamente com a média dos demais estados americanos era falho: o consumo californiano já caía mais rápido do que a média nacional antes de 1988 (violando tendências paralelas!).
- **A Califórnia Sintética:** Utilizando um *donor pool* de **38 estados americanos** que não adotaram políticas similares até 2000, o algoritmo convexo construiu uma "Califórnia Sintética" que reproduziu quase perfeitamente o consumo californiano de cigarros entre 1970 e 1988 combinando apenas **cinco estados**: **Utah (33,4%)**, **Nevada (23,4%)**, **Montana (19,9%)**, **Colorado (16,4%)** e **Connecticut (6,9%)**.
- **Resultado Quantificado:** Até o ano 2000, o consumo anual caiu para cerca de **41 maços per capita** na Califórnia real, frente a **67 maços per capita** na Califórnia Sintética — uma redução causal de aproximadamente **26 maços per capita por ano** (**−39%** em relação ao contrafactual!). No teste de permutação placebo com todos os 38 estados doadores, a razão $\text{RMSPE}_{\text{pós}}/\text{RMSPE}_{\text{pré}}$ da Califórnia ficou em **1º lugar absoluto** ($p = 1/39 \approx 0{,}026$).

#### Caso B: O Custo Econômico da Reunificação Alemã (Abadie, Diamond & Hainmueller, *AJPS*, 2015)
Em **3 de outubro de 1990**, após a queda do Muro de Berlim, a próspera **Alemanha Ocidental** absorveu a antiga Alemanha Oriental comunista, transferindo mais de **€ 1,5 trilhão** em reconstrução, infraestrutura e seguridade social ao longo das duas décadas seguintes. Qual foi o custo macroeconômico para o PIB per capita da Alemanha Ocidental?
- **A Alemanha Ocidental Sintética:** Entre 16 países desenvolvidos da OCDE no período pré-1990 (1960–1990), o otimizador selecionou cinco doadores com interpretação geopolítica cristalina: **Áustria (42%)**, **Estados Unidos (22%)**, **Japão (16%)**, **Suíça (11%)** e **Holanda (9%)**.
- **Resultado Quantificado:** Nos primeiros dois anos (1990–1992), a Alemanha Ocidental registrou um *boom* temporário de demanda impulsionado pelas compras do Leste. Contudo, entre **1992 e 2003**, o PIB per capita real da Alemanha Ocidental ficou em média **US\$ 1.600 por ano abaixo** da Alemanha Ocidental Sintética — uma perda persistente de cerca de **8% do PIB per capita** (atingindo quase **US\$ 3.500 per capita** ou ~12% de hiato em 2003). Testes de placebo no tempo (fingindo que a reunificação ocorreu em 1975) não mostraram nenhum desvio artificial, validando o modelo.

**Lição Decisória:** Hoje, empresas globais (como Uber, Airbnb, Netflix e grandes varejistas) utilizam variantes do Controle Sintético (*Geo-Experiments* / *CausalImpact*) para medir o ROI real de campanhas de TV, entrada em novas cidades ou mudanças regulatórias quando testes A/B no nível do usuário são impossíveis por contaminação de rede (*spillovers*).

---

### Dossiê 3 — Christopher Sims (Nobel 2011) vs. Robert Lucas (Nobel 1995): A Batalha pela Alma da Macroeconometria

Na década de 1960 e início dos anos 1970, a macroeconometria era dominada pelos gigantescos **modelos de equações simultâneas keynesianos** (da *Cowles Commission* aos modelos Brookings e MPS/FRB, com mais de 200 equações estimadas separadamente). Acreditava-se que o Estado podia "ajustar finamente" (*fine-tuning*) a economia usando multiplicadores fiscais e uma Curva de Phillips estável. Então, a **estagflação dos anos 1970** (inflação acima de 10% nos EUA junto com desemprego elevado) implodiu tanto as previsões quanto a metodologia daquela geração, disparando dois golpes demolidores de direções opostas:

1. **O Golpe Teórico — A Crítica de Lucas (1976):** Em *"Econometric Policy Evaluation: A Critique"*, **Robert E. Lucas Jr.** (Nobel 1995) demonstrou que os parâmetros estimados em regressões macroeconômicas tradicionais (como a inclinação da Curva de Phillips ou a propensão marginal a consumir) **não são constantes estruturais**: são funções das expectativas racionais dos agentes sobre o regime de política econômica vigente. Se o governo tenta explorar uma correlação histórica (ex.: imprimir dinheiro para reduzir o desemprego), os agentes ajustam suas expectativas e os parâmetros do modelo mudam instantaneamente! Lucas exigiu que a macroeconomia abandonasse modelos *ad hoc* e derivasse equações apenas de "parâmetros profundos" de preferências e tecnologia — gerando a linhagem dos modelos **DSGE** (Capítulo 2).
2. **O Golpe Empírico — O Manifesto VAR de Christopher Sims (1980):** Quatro anos depois, em *"Macroeconomics and Reality"* (*Econometrica*, 1980), **Christopher Sims** (Nobel 2011) atacou os grandes modelos estruturais pelo flanco estatístico: para identificar centenas de equações simultâneas, os modeladores excluíam variáveis arbitrariamente de cada equação — o que Sims batizou imortalmente de **"restrições de identificação incríveis"** (*incredible identifying restrictions*). Em seu lugar, Sims propôs os **Vetores Autorregressivos (VARs)**: deixar os dados falarem dinamicamente sem impor falsas exclusões *a priori*, concentrando toda a disciplina teórica em poucas e transparentes restrições de identificação dos choques estruturais (SVARs) para calcular **IRFs** e **FEVDs**.

**A Síntese Contemporânea (2010–2026):** Longe de um anular o outro, Lucas e Sims convergiram para o padrão-ouro dos bancos centrais modernos (Fed, BCE, Banco da Inglaterra e BCB): utiliza-se o **SVAR** (especialmente com instrumentos externos de alta frequência, *Proxy-SVAR*) e **Projeções Locais de Jordà** para estabelecer os fatos empíricos dinâmicos ("como o PIB e a inflação realmente respondem a um choque de +100 bps nos juros?"), e utilizam-se **modelos DSGE / HANK** estimados via inferência Bayesiana para garantir consistência frente à Crítica de Lucas e realizar simulações contrafactuais de mudança de regime (como alterar a meta de inflação ou a regra fiscal).

---

### Dossiê 4 — Robert Engle & Clive Granger (Nobel 2003): Como ARCH e Cointegração Fundaram a Gestão de Risco e o *Statistical Arbitrage* em Wall Street

Poucos prêmios Nobel tiveram impacto financeiro tão imediato e trilionário quanto o de **2003**, concedido conjuntamente a **Robert F. Engle** (pela modelagem da volatilidade variável no tempo — ARCH) e **Clive W. J. Granger** (pela descoberta da Cointegração), colegas de departamento na Universidade da Califórnia em San Diego (UCSD).

#### A Origem Inesperada do ARCH e o Nascimento do RiskMetrics
Curiosamente, Robert Engle **não** inventou o ARCH (1982) estudando ações em Wall Street! Ele estava de ano sabático na *London School of Economics* (LSE) tentando testar uma hipótese de Milton Friedman (Nobel 1976): a de que a **incerteza da inflação** (não apenas seu nível médio) era cíclica e prejudicial à economia britânica. Ao modelar a variância condicional da inflação do Reino Unido como função dos erros passados ao quadrado, nasceu o ARCH.
Quando Tim Bollerslev publicou o **GARCH(1,1)** em 1986, o mercado de derivativos e os bancos de investimento perceberam imediatamente que a hipótese de volatilidade constante de Black-Scholes (1973) estava quebrada — especialmente após o **Crash da Segunda-Feira Negra (19 de outubro de 1987)**, quando o Dow Jones despencou **−22,6% em um único dia** (um evento de mais de 20 desvios-padrão sob volatilidade constante!). Em **1994**, o **J.P. Morgan** publicou abertamente sua metodologia **RiskMetrics** para o cálculo diário do **Value at Risk (VaR)**, baseada em um caso especial de GARCH (EWMA com $\lambda = 0{,}94$). Em seguida, os Acordos de **Basileia II e III** institucionalizaram modelos condicionais de risco (GARCH, VaR e *Expected Shortfall*) para definir o capital regulatório de praticamente todos os bancos globais — uma indústria que hoje gerencia centenas de trilhões de dólares em exposição.

#### Cointegração e os Bilhões do *Statistical Arbitrage*
Na mesma década de 1980, enquanto **Clive Granger** e **Robert Engle** formalizavam a teoria da **Cointegração (1987)** para resolver o problema das regressões espúrias em macroeconomia, um grupo secreto de físicos, matemáticos e cientistas da computação liderado por **Nunzio Tartaglia** e **Gerry Bamberger** no **Morgan Stanley** descobria empiricamente uma mina de ouro: o ***Pairs Trading*** (arbitragem estatística). Em 1987 — ano do crash —, a mesa de Tartaglia reportou lucros da ordem de **US\$ 50 milhões** operando pares de ações que se desviavam temporariamente de sua relação histórica.
A teoria da cointegração e do VECM de Engle, Granger e Johansen forneceu exatamente a matemática rigorosa que faltava para industrializar essa estratégia: em vez de buscar mera "correlação de retornos" (que não garante convergência de preços!), fundos lendários como **D.E. Shaw**, **Renaissance Technologies** (o lendário fundo *Medallion* de Jim Simons, com retornos anualizados brutos acima de 60% por décadas) e **Two Sigma** passaram a decompor cestas de milhares de ativos em combinações lineares estacionárias $I(0)$ com meias-vidas calibradas por Ornstein-Uhlenbeck e filtragem dinâmica de Kalman. Uma descoberta nascida para evitar falsas regressões macroeconômicas tornou-se o motor de uma das estratégias mais lucrativas da história financeira.

---

## 7.7 Matriz de Decisão Integrada (Os 4 Perfis Profissionais)

A econometria só cumpre seu papel quando orienta alocações de recursos sob incerteza. A tabela a seguir traduz cada bloco teórico deste capítulo em decisões concretas para os quatro perfis centrais desta obra:

| Perfil Decisório | Problema Típico de Alto Impacto | Armadilha Econométrica Comum | Ferramenta Padrão-Ouro (Cap. 7) | Critério Prático de Decisão / Ação |
| :--- | :--- | :--- | :--- | :--- |
| **1. Administrador Corporativo** *(CFO, CMO, CRO, Pricing)* | Otimizar tabela de preços, medir retorno de campanhas, aprovar aquisições sem bloqueio regulatório ou estruturar expansão de crédito. | Usar MQO simples em vendas vs. preço (simultaneidade gera elasticidade subestimada ou positiva!), ignorar canibalização/estocagem em promoções ou subestimar risco antitruste em M&A. | **2SLS/IV** (choques de custo / Hausman) + **Regra de Lerner**, **DiD / Staggered DiD** (pilotos), **Controle Sintético**, **DML + Causal Forests** ($\hat{\varepsilon}(x)$) e **GUPPI/HHI** pré-M&A. | Exigir $F_{\text{1º estágio}} \gg 10$ (ideal $> 104{,}7$) em elasticidades; alocar descontos apenas onde $\widehat{\text{CATE}}(x)$ supera custo marginal líquido de canibalização; rodar triagem GUPPI/HHI antes de assinar *SPA* em M&A. |
| **2. Investidor / Gestor de Portfólio** *(Asset, Hedge Fund, Tesouraria)* | Gerir risco de cauda, precificar exposição a fatores macro e construir estratégias sistemáticas neutras ao mercado. | Usar volatilidade histórica fixa (subestima risco em crises), ignorar *p-hacking* em *backtests* ou confundir correlação com cointegração. | **GARCH / GJR-GARCH** ($t$-Student), **Cointegração / VECM** (*Pairs Trading*), **Filtro de Kalman** ($\beta_t$ dinâmico) e **Newey-West HAC** em regressões de fatores. | Reduzir alavancagem dinamicamente quando $\hat{\sigma}_t$ (GJR-GARCH) dispara; exigir $|t| > 3{,}0$ e validação *out-of-sample* rigorosa em novos sinais; encerrar pares se o teste de cointegração quebrar. |
| **3. Formador de Políticas Públicas / Banco Central / Regulador** | Avaliar impacto de reforma tributária, calibrar Selic, julgar atos de concentração (CADE) ou mensurar danos econômicos regulatórios. | Estimar TWFE ingênuo com adoção escalonada (pesos negativos), cair na Falácia do Celofane em mercado relevante ou confundir correlação macro com choque estrutural. | **IV / LATE**, **RDD**, **Callaway-Sant'Anna DiD**, **SVAR / Proxy-SVAR / Local Projections**, **Kalman ($r^*$, NAIRU)** e **SSNIP / GUPPI / BLP** (defesa da concorrência). | Reportar *compliers* (validade externa); ancorar juros nas IRFs de 4–8 trimestres; em fusões com $\text{GUPPI} > 10\%$ e $\text{HHI} > 1.800$, exigir eficiências verificáveis ou remédios estruturais. |
| **4. Consultor Estratégico / Economista Perito / Cientista de Dados** | Estruturar defesa antitruste, calcular *overcharge* de cartéis em juízo ou construir *pipelines* de *pricing* causal e previsão com centenas de *features*. | Jogar XGBoost/Lasso diretamente para ler coeficientes causais (viés de regularização), controlar por colisores (*bad controls*), errar a conversão $1 - e^{-\hat{\delta}}$ em danos ou vazar dados no futuro em séries temporais. | **DAGs (Pearl)** antes de codar, **DML com Cross-Fitting**, **2SLS/BLP**, **DiD / Controle Sintético** para *overcharge*, **SARIMAX / VAR** com *rolling window* e **ADF + KPSS**. | Desenhar o DAG para banir colisores; reportar intervalo de confiança de 95%, bateria de placebos e reprodutibilidade integral em perícias; separar rigorosamente predição ($\hat{Y}$) de causalidade ($\hat{\theta}$). |

---

## 7.8 Walkthrough do Projeto Prático: Laboratório Econométrico Integrado (`cap07_econometria_did_var_garch.py`)

Para transformar toda a matemática deste capítulo em fluência operacional executável, desenvolvemos o laboratório computacional [`cap07_econometria_did_var_garch.py`](../projetos_praticos/cap07_econometria_did_var_garch.py).

### 7.8.1 Arquitetura Modular e Resiliência Numérica

O script foi projetado sob engenharia quantitativa limpa:
- **Zero dependência obrigatória (Modo Offline Determinístico):** Detecta automaticamente se `numpy` está instalado para diagnóstico, mas inclui um **motor próprio de álgebra linear pura em Python** (transposição, multiplicação matricial, eliminação de Gauss-Jordan com pivoteamento parcial para inversão de matrizes $(X^\top X)^{-1}$, estimação **2SLS/IV** com erros-padrão robustos de White HC1 sobre resíduos estruturais corretos, decomposição de Cholesky $P P^\top$, otimizador Nelder-Mead e distribuição normal acumulada via `math.erfc`). Assim, o script executa perfeitamente em qualquer ambiente Python 3.9+!
- **Suporte a Modo Online (`--online`):** Inclui conector HTTP transparente para a API pública do Banco Central do Brasil (SGS — Selic e IPCA) com *fallback* elegante para séries econômicas sintéticas calibradas com semente fixa (`seed=2026`), garantindo 100% de reprodutibilidade didática.

### 7.8.2 Os Seis Módulos Econométricos Implementados e Validados

1. **Módulo 1 — MQO com Erros-Padrão Robustos de White (HC1) e Prova Empírica do OVB:**
   - Simula um painel transversal de $N = 600$ profissionais/firmas onde o verdadeiro retorno causal da escolaridade/capacitação é $\beta_1 = 0{,}10$ (+10% por ano), mas uma variável omitida (*habilidade/gestão latente*, $\beta_2 = 0{,}25$) correlaciona-se positivamente com $x_1$ e apresenta heterocedasticidade condicional.
   - Compara a **regressão curta (omitindo habilidade: $\hat{\beta}_1 = 0{,}1527$, superestimação de $+52{,}7\%$)** contra a **regressão longa completa ($\hat{\beta}_1 = 0{,}1019$)**, comprovando numericamente que $\hat{\beta}_1^{\text{curto}} - \hat{\beta}_1^{\text{longo}} = \hat{\beta}_{\text{hab}} \cdot \hat{\delta}_{\text{hab,educ}} = +0{,}05077$ (discrepância numérica de $1{,}22 \times 10^{-15}$), além de evidenciar que o erro-padrão robusto de White (HC1) é $1{,}24\times$ maior que o clássico sob heterocedasticidade.
2. **Módulo 2 — Diferenças-em-Diferenças (DiD) com Teste de Tendências Paralelas:**
   - Simula um painel corporativo de $N = 160$ empresas ao longo de $T = 8$ trimestres ($1.280$ observações; 4 trimestres pré-tratamento e 4 pós-tratamento), avaliando um programa de **crédito subsidiado / isenção fiscal** com efeito causal verdadeiro $\tau_0 = +12{,}0$ (em firmas tratadas estruturalmente maiores em $+15{,}0$ e sob choque macro comum de $+6{,}5$ no período pós).
   - Demonstra como: (i) a comparação transversal simples distorce o efeito para $+26{,}88$; (ii) o estimador ingênuo antes/depois contamina o efeito com o choque macro ($+25{,}93$); (iii) o **teste de tendências paralelas pré-tratamento** valida $H_0$ ($p = 0{,}7540$); e (iv) o **DiD $2\times 2$** recupera precisamente $\hat{\tau}_{\text{DiD}} = +12{,}27$ ($\text{SE HC1} = 1{,}16$, $p < 0{,}0001$).
3. **Módulo 3 — Double/Debiased Machine Learning (DML) com Ortogonalização de Neyman e Cross-Fitting ($K=5$):**
   - Constrói um Processo Gerador de Dados (DGP) não-linear de alta dimensão ($N = 800$, $p = 25$ *features* polinomiais/interações influenciando $D$ e $Y$), com verdadeiro efeito causal $\theta_0 = 2{,}50$.
   - Contrasta os estimadores na mesma amostra: **MQO Linear Ingênuo** ($\hat{\theta} = 3{,}3782$, viés $+0{,}8782$), **ML Ingênuo *Plug-in Ridge*** ($\hat{\theta} = 2{,}8980$, viés $+0{,}3980$ por regularização) e **DML Completo (CV + Cross-Fitting $K=5$)** ($\hat{\theta}_{\text{DML}} = 2{,}4430$, $\text{SE} = 0{,}0464$, IC 95% $[2{,}3520;\; 2{,}5341]$ contendo exatamente $\theta_0 = 2{,}50$!).
4. **Módulo 4 — GARCH(1,1) por Máxima Verossimilhança (Volatilidade Condicional):**
   - Gera uma série realista de $T = 1.000$ pregões com *volatility clustering* (parâmetros verdadeiros $\omega = 6{,}0 \times 10^{-6}$, $\alpha = 0{,}09$, $\beta = 0{,}88$, persistência $0{,}97$, vol. incondicional anualizada $22{,}45\%$).
   - O otimizador MLE puro Python (busca em grade + refinamento Nelder-Mead) recupera $\hat{\alpha} = 0{,}0747$, $\hat{\beta} = 0{,}9060$, persistência $0{,}9807$ e volatilidade incondicional anualizada de **$22{,}24\%$ a.a.**, computando também a projeção dinâmica multi-horizonte ($h = 1, 5, 21$ dias) com reversão à média.
5. **Módulo 5 — VAR(1) Multivariado + Decomposição de Cholesky + Função Impulso-Resposta (IRF):**
   - Estima um sistema macroeconômico trimestral com $n = 3$ variáveis endógenas na ordenação recursiva de Sims ($Y_t = [\text{Hiato},\; \text{Inflação},\; \text{Juros}]^\top$, $T = 160$ trimestres), valida a estabilidade ($\max |A_1^{24}| < 10^{-2}$) e traça a **IRF de 12 trimestres** após um choque monetário restritivo de **+100 bps**: o hiato do produto atinge pico de contração em **$-0{,}488$ p.p. no trimestre $h = 2$**, seguido pelo pico de desinflação de **$-0{,}334$ p.p. no trimestre $h = 4$** (transmissão com defasagens via Curva de Phillips).
6. **Módulo 6 — Consultoria Econômica Aplicada: Pricing Causal (2SLS/IV + Regra de Lerner), Triagem de Fusão (HHI / GUPPI / UPP) e Cálculo de Danos de Cartel (*Overcharge* via DiD):**
   - **6A (Pricing Causal):** Simula $N = 800$ mercados com elasticidade verdadeira $\varepsilon_0 = -2{,}20$, custo marginal $MC = \text{R\$ } 60{,}00$ ($P^*_{\text{real}} = \text{R\$ } 110{,}00$) e forte viés de simultaneidade. O **MQO ingênuo** estima $\hat{\varepsilon}_{\text{MQO}} = -1{,}178$ — sugerindo um preço catastrófico de **R\$ 397,39** que **destruiria $60{,}0\%$ do lucro ótimo** (perda de R\$ 3,00 milhões/ano por 100 mil unidades). Usando um choque exógeno de custo como instrumento ($F_{\text{robusto}} = 392{,}7 \gg 104{,}7$, padrão Lee et al., 2022), o estimador **2SLS/IV** recupera $\hat{\varepsilon}_{\text{IV}} = -2{,}282$ ($\text{SE HC1} = 0{,}086$) e define $P^*_{\text{IV}} = \text{R\$ } 106{,}80$, capturando **$99{,}88\%$ do lucro ótimo teórico**.
   - **6B (Triagem Antitruste de Fusão Horizontal):** Avalia uma fusão entre a Firma 1 ($s_1 = 28\%$, $P_1 = \text{R\$ } 100$, $m_1 = 40\%$) e a Firma 2 ($s_2 = 22\%$, $P_2 = \text{R\$ } 105$, $m_2 = 44\%$) em um mercado de 5 concorrentes. Calcula $\text{HHI}_{\text{pré}} = 2.136$, $\Delta \text{HHI} = +1.232$, $\text{HHI}_{\text{pós}} = 3.368$ (violando frontalmente as presunções do Guia H do CADE e do DOJ/FTC 2023), razões de desvio proporcionais $D_{12} = 30{,}56\%$ e $D_{21} = 35{,}90\%$, **$\text{GUPPI}_{12} = 14{,}12\%$** e **$\text{GUPPI}_{21} = 13{,}68\%$**. Mesmo com eficiência alegada de $E_1 = 8\%$, o $\text{UPP}_1$ líquido permanece em **$+\text{R\$ } 9{,}32\text{/unid.}$ ($+9{,}32\%$)**, exigindo uma eficiência marginal mínima de **$E_1^* = 23{,}53\%$** para neutralizar a pressão altista.
   - **6C (Cálculo Econométrico de Sobrepreço / *Overcharge* de Cartel):** Estima via DiD com efeitos fixos regionais e controle de custo de insumo um painel de 12 regiões (4 cartelizadas vs. 8 competitivas) ao longo de 48 meses ($576$ obs., $R^2 = 0{,}9608$, repasse de custo $\hat{\gamma} = 0{,}647$ frente ao real $0{,}65$). Identifica $\hat{\delta}_{\text{cartel}} = +0{,}1684$ ($\text{SE HC1} = 0{,}0064$, $t = 26{,}31$, $p < 0{,}0001$) e valida o retorno competitivo pós-desmantelamento ($\hat{\delta}_{\text{pós}} = +0{,}0084$, $p = 0{,}2399$). Converte rigorosamente para um **sobrepreço de $+18{,}34\%$** sobre o preço contrafactual [IC 95%: $+16{,}86\%$ a $+19{,}83\%$] (verdadeiro $+18{,}0\%$), equivalente a **$15{,}50\%$ do valor faturado** ($1 - e^{-\hat{\delta}}$), resultando em um **Dano Indenizável de R\$ 186,0 milhões** [IC 95%: R\$ 173,2 mi a R\$ 198,6 mi] sobre R\$ 1,20 bilhão faturados durante o cartel.

### 7.8.3 Como Executar

```bash
# Modo offline determinístico (padrão — funciona com stdlib pura ou numpy)
python projetos_praticos/cap07_econometria_did_var_garch.py

# Modo online (tenta consultar séries reais do BCB/SGS com fallback automático)
python projetos_praticos/cap07_econometria_did_var_garch.py --online
```

> [!TIP]
> **Leitura Crítica de Produção:** Ao adaptar estes seis módulos para dados reais corporativos, perícias antitruste ou decisões macroeconômicas, lembre-se sempre da trilogia da validação econométrica: (1) inspecione graficamente os resíduos e teste diagnósticos estruturais (pré-tendências no DiD, força do instrumento $F$ no 2SLS, ADF+KPSS em séries temporais, estabilidade de autovalores no VAR); (2) ajuste os erros-padrão à estrutura de dependência real (clusterizados por unidade/região em painéis, Newey-West em séries); e (3) realize testes de sensibilidade (*robustness checks*) variando especificações, janelas e algoritmos de *nuisance* no DML antes de assinar uma recomendação executiva ou laudo judicial.

---

## 7.9 Demonstrações Formais (Apêndice Matemático do Capítulo)

Esta seção reúne as demonstrações rigorosas dos quatro teoremas estruturais que sustentam a econometria clássica, a inferência causal moderna, o *Double/Debiased Machine Learning*, a modelagem de volatilidade condicional e a organização industrial antitruste apresentados no Capítulo 7.

### Teorema 7.1 — Gauss–Markov (BLUE), Teorema de Frisch–Waugh–Lovell (FWL) e Fórmula Exata do OVB

**Enunciado.** Considere o Modelo de Regressão Linear $y = X\beta + \varepsilon$, onde $y \in \mathbb{R}^N$, $X \in \mathbb{R}^{N \times k}$ com $\text{posto}(X) = k$ ($N \ge k$), $\beta \in \mathbb{R}^k$ e $\hat{\beta}_{\text{MQO}} = (X^\top X)^{-1} X^\top y$. Particione conformemente $X = [X_1 \;\; X_2]$ e $\beta = [\beta_1^\top \;\; \beta_2^\top]^\top$ com $X_1 \in \mathbb{R}^{N \times k_1}$, $X_2 \in \mathbb{R}^{N \times k_2}$ ($k_1 + k_2 = k$), e defina a matriz aniquiladora $M_1 := I_N - X_1(X_1^\top X_1)^{-1}X_1^\top$. Então:

1. **(Gauss–Markov BLUE):** Sob $\mathbb{E}[\varepsilon \mid X] = 0$ e $\text{Var}(\varepsilon \mid X) = \sigma^2 I_N$ ($\sigma^2 > 0$), para todo estimador linear em $y$ da forma $\tilde{\beta} = C y$ ($C \in \mathbb{R}^{k \times N}$ função de $X$) que seja não-viesado ($\mathbb{E}[\tilde{\beta} \mid X] = \beta$ para todo $\beta \in \mathbb{R}^k$), escrevendo $D := C - (X^\top X)^{-1}X^\top$, tem-se $D X = 0$ e:
   $$\text{Var}(\tilde{\beta} \mid X) - \text{Var}(\hat{\beta}_{\text{MQO}} \mid X) = \sigma^2 D D^\top \succeq 0$$
   com igualdade se, e somente se, $\tilde{\beta} = \hat{\beta}_{\text{MQO}}$.
2. **(Frisch–Waugh–Lovell):** A matriz $M_1$ é simétrica, idempotente ($M_1^2 = M_1$), satisfaz $M_1 X_1 = 0$, e o subvetor $\hat{\beta}_2$ da regressão múltipla completa coincide numericamente com o MQO da regressão residualizada $\tilde{y} = M_1 y$ sobre $\tilde{X}_2 = M_1 X_2$:
   $$\hat{\beta}_2 = (X_2^\top M_1 X_2)^{-1} X_2^\top M_1 y = (\tilde{X}_2^\top \tilde{X}_2)^{-1}\tilde{X}_2^\top \tilde{y}$$
   com o mesmo vetor de resíduos $\tilde{y} - \tilde{X}_2 \hat{\beta}_2 \equiv y - X_1 \hat{\beta}_1 - X_2 \hat{\beta}_2$. (Analogamente, $\hat{\beta}_1 = (X_1^\top M_2 X_1)^{-1} X_1^\top M_2 y$.)
3. **(Fórmula Exata do OVB):** Sob $\mathbb{E}[\varepsilon \mid X] = 0$, o estimador da regressão curta de $y$ apenas sobre $X_1$, $\hat{\beta}_1^{\text{curto}} := (X_1^\top X_1)^{-1}X_1^\top y$, satisfaz exatamente:
   $$\mathbb{E}\big[\hat{\beta}_1^{\text{curto}} \mid X\big] = \beta_1 + (X_1^\top X_1)^{-1}X_1^\top X_2 \beta_2$$

**Hipóteses.** Linearidade $y = X\beta + \varepsilon$, posto completo $\text{posto}(X) = k$ ($N \ge k$), exogeneidade estrita $\mathbb{E}[\varepsilon \mid X] = 0$ (Partes 1 e 3) e erros esféricos $\text{Var}(\varepsilon \mid X) = \sigma^2 I_N$ com $\sigma^2 > 0$ (Parte 1; a Parte 2 é identidade algébrica pura, exigindo apenas $\text{posto}(X) = k$).

**Demonstração.**

*Parte 1 (Gauss–Markov).* Como $\tilde{\beta} = C y = C(X\beta + \varepsilon) = CX\beta + C\varepsilon$, a condição de não-viesamento condicional impõe:

$$\mathbb{E}[\tilde{\beta} \mid X] = CX\beta + C\,\mathbb{E}[\varepsilon \mid X] = CX\beta = \beta \quad \forall \beta \in \mathbb{R}^k \iff C X = I_k$$

Definindo $D := C - (X^\top X)^{-1}X^\top$, isto é, $C = (X^\top X)^{-1}X^\top + D$, multiplicamos à direita por $X$:

$$D X = C X - (X^\top X)^{-1}(X^\top X) = I_k - I_k = 0_{k \times k}$$

Tomando a transposta, segue também $X^\top D^\top = (D X)^\top = 0_{k \times k}$. Calculando agora a matriz de variância-covariância condicional de $\tilde{\beta}$ sob $\text{Var}(\varepsilon \mid X) = \sigma^2 I_N$:

$$\begin{aligned}
\text{Var}(\tilde{\beta} \mid X) &= C\,\text{Var}(\varepsilon \mid X)\,C^\top = \sigma^2 C C^\top \\
&= \sigma^2 \Big((X^\top X)^{-1}X^\top + D\Big)\Big(X(X^\top X)^{-1} + D^\top\Big) \\
&= \sigma^2 (X^\top X)^{-1}\underbrace{X^\top X(X^\top X)^{-1}}_{= I_k} + \sigma^2 (X^\top X)^{-1}\underbrace{X^\top D^\top}_{= 0} + \sigma^2 \underbrace{D X}_{= 0}(X^\top X)^{-1} + \sigma^2 D D^\top \\
&= \sigma^2 (X^\top X)^{-1} + \sigma^2 D D^\top = \text{Var}(\hat{\beta}_{\text{MQO}} \mid X) + \sigma^2 D D^\top
\end{aligned}$$

Para qualquer vetor arbitrário $v \in \mathbb{R}^k$, a forma quadrática da diferença é:

$$v^\top \Big(\text{Var}(\tilde{\beta} \mid X) - \text{Var}(\hat{\beta}_{\text{MQO}} \mid X)\Big) v = \sigma^2 v^\top D D^\top v = \sigma^2 \|D^\top v\|_2^2 \ge 0$$

Logo $\text{Var}(\tilde{\beta} \mid X) - \text{Var}(\hat{\beta}_{\text{MQO}} \mid X) = \sigma^2 D D^\top \succeq 0$. A igualdade ocorre para todo $v$ sse $D^\top v = 0 \;\forall v \iff D = 0 \iff C = (X^\top X)^{-1}X^\top$, provando a unicidade do BLUE.

*Parte 2 (Frisch–Waugh–Lovell).* Como $\text{posto}(X) = k$, $X_1$ tem posto completo $k_1$, logo $(X_1^\top X_1)^{-1}$ existe e é simétrica. Verificamos diretamente as propriedades de $M_1 = I_N - P_1$, onde $P_1 := X_1(X_1^\top X_1)^{-1}X_1^\top$:
- **Simetria:** $M_1^\top = I_N - X_1\big((X_1^\top X_1)^{-1}\big)^\top X_1^\top = I_N - P_1 = M_1$.
- **Idempotência:** $M_1^2 = (I_N - P_1)(I_N - P_1) = I_N - 2P_1 + X_1(X_1^\top X_1)^{-1}(X_1^\top X_1)(X_1^\top X_1)^{-1}X_1^\top = I_N - 2P_1 + P_1 = M_1$.
- **Aniquilação:** $M_1 X_1 = X_1 - X_1(X_1^\top X_1)^{-1}(X_1^\top X_1) = X_1 - X_1 = 0$.

As equações normais particionadas $X^\top (y - X_1 \hat{\beta}_1 - X_2 \hat{\beta}_2) = 0$ decompõem-se nos dois blocos:

$$\begin{aligned}
\text{(I)} &\quad X_1^\top X_1 \hat{\beta}_1 + X_1^\top X_2 \hat{\beta}_2 = X_1^\top y \\
\text{(II)} &\quad X_2^\top X_1 \hat{\beta}_1 + X_2^\top X_2 \hat{\beta}_2 = X_2^\top y
\end{aligned}$$

De (I), isolamos $\hat{\beta}_1 = (X_1^\top X_1)^{-1}X_1^\top (y - X_2 \hat{\beta}_2)$ e substituímos em (II):

$$X_2^\top X_1 (X_1^\top X_1)^{-1}X_1^\top (y - X_2 \hat{\beta}_2) + X_2^\top X_2 \hat{\beta}_2 = X_2^\top y$$

Reagrupando os termos em $\hat{\beta}_2$ à esquerda e em $y$ à direita:

$$X_2^\top \Big(I_N - X_1(X_1^\top X_1)^{-1}X_1^\top\Big) X_2 \hat{\beta}_2 = X_2^\top \Big(I_N - X_1(X_1^\top X_1)^{-1}X_1^\top\Big) y \iff (X_2^\top M_1 X_2)\hat{\beta}_2 = X_2^\top M_1 y$$

A matriz $X_2^\top M_1 X_2 = (M_1 X_2)^\top (M_1 X_2)$ é invertível: se $M_1 X_2 c = 0$ para algum $c \in \mathbb{R}^{k_2}$, então $X_2 c = P_1 X_2 c = X_1\big[(X_1^\top X_1)^{-1}X_1^\top X_2 c\big]$, implicando dependência linear entre colunas de $X_1$ e $X_2$ e contradizendo $\text{posto}(X) = k$, a menos que $c = 0$. Invertendo e usando $M_1^\top M_1 = M_1$:

$$\hat{\beta}_2 = (X_2^\top M_1 X_2)^{-1}X_2^\top M_1 y = (\tilde{X}_2^\top \tilde{X}_2)^{-1}\tilde{X}_2^\top \tilde{y}$$

Ademais, substituindo $\hat{\beta}_1 = (X_1^\top X_1)^{-1}X_1^\top(y - X_2\hat{\beta}_2)$ no vetor de resíduos completos:

$$\hat{\varepsilon} = y - X_1\hat{\beta}_1 - X_2\hat{\beta}_2 = (I_N - P_1)(y - X_2\hat{\beta}_2) = M_1 y - M_1 X_2 \hat{\beta}_2 = \tilde{y} - \tilde{X}_2 \hat{\beta}_2$$

Por permutação dos blocos $1 \leftrightarrow 2$, obtém-se identicamente $\hat{\beta}_1 = (X_1^\top M_2 X_1)^{-1}X_1^\top M_2 y$.

*Parte 3 (Fórmula Exata do OVB).* Substituindo o modelo verdadeiro $y = X_1\beta_1 + X_2\beta_2 + \varepsilon$ em $\hat{\beta}_1^{\text{curto}} = (X_1^\top X_1)^{-1}X_1^\top y$:

$$\begin{aligned}
\hat{\beta}_1^{\text{curto}} &= (X_1^\top X_1)^{-1}X_1^\top (X_1\beta_1 + X_2\beta_2 + \varepsilon) \\
&= \underbrace{(X_1^\top X_1)^{-1}X_1^\top X_1}_{= I_{k_1}}\beta_1 + (X_1^\top X_1)^{-1}X_1^\top X_2 \beta_2 + (X_1^\top X_1)^{-1}X_1^\top \varepsilon
\end{aligned}$$

Tomando a esperança condicional a $X = [X_1 \;\; X_2]$ e usando $\mathbb{E}[\varepsilon \mid X] = 0$:

$$\mathbb{E}\big[\hat{\beta}_1^{\text{curto}} \mid X\big] = \beta_1 + (X_1^\top X_1)^{-1}X_1^\top X_2 \beta_2 + (X_1^\top X_1)^{-1}X_1^\top \underbrace{\mathbb{E}[\varepsilon \mid X]}_{= 0} = \beta_1 + (X_1^\top X_1)^{-1}X_1^\top X_2 \beta_2 \qquad \blacksquare$$

> **Observação de Rigor:** Note que a matriz $\Delta_{21} := (X_1^\top X_1)^{-1}X_1^\top X_2$ na Parte 3 é exatamente a matriz de coeficientes MQO das regressões auxiliares de cada coluna de $X_2$ em $X_1$. Assim, a ausência de viés de variável omitida requer $\Delta_{21}\beta_2 = 0$, o que ocorre genericamente apenas se $X_1^\top X_2 = 0$ (ortogonalidade experimental/aleatorização) ou $\beta_2 = 0$ ($X_2$ irrelevante para $y$).

---

### Teorema 7.2 — Consistência do Estimador 2SLS/IV e Decomposição Causal do DiD $2 \times 2$

**Enunciado.**

1. **(Consistência do 2SLS/IV):** Considere a amostra i.i.d. $\{(y_i, x_i, z_i)\}_{i=1}^N$ com $y_i = x_i^\top \beta + \varepsilon_i$, $x_i \in \mathbb{R}^k$, $z_i \in \mathbb{R}^m$ ($m \ge k$) e momentos de segunda ordem finitos. Sejam $Q_{ZZ} := \mathbb{E}[z_i z_i^\top] \succ 0$ (positiva definida), **relevância** $\text{posto}(Q_{ZX}) = k$ onde $Q_{ZX} := \mathbb{E}[z_i x_i^\top] \in \mathbb{R}^{m \times k}$, e **restrição de exclusão** $\mathbb{E}[z_i \varepsilon_i] = 0$. Então o estimador $\hat{\beta}_{\text{2SLS}} = (X^\top P_Z X)^{-1} X^\top P_Z y$ (com $P_Z = Z(Z^\top Z)^{-1}Z^\top$) é consistente:
   $$\hat{\beta}_{\text{2SLS}} \xrightarrow{p} \beta \qquad (N \to \infty)$$
2. **(Identificação Causal do DiD $2 \times 2$):** Num painel de dois períodos ($t \in \{0, 1\}$) e dois grupos ($G_i \in \{0, 1\}$), onde o grupo $G_i = 1$ recebe tratamento apenas em $t = 1$, sob SUTVA e ausência de antecipação ($Y_{i,0} = Y_{i,0}(0)$ para ambos os grupos; $Y_{i,1} = G_i Y_{i,1}(1) + (1 - G_i) Y_{i,1}(0)$), o estimando populacional DiD admite a decomposição exata:
   $$\tau_{\text{DiD}} = \underbrace{\mathbb{E}\big[Y_{i,1}(1) - Y_{i,1}(0) \mid G_i = 1\big]}_{\text{ATT}} + \underbrace{\Big(\mathbb{E}\big[Y_{i,1}(0) - Y_{i,0}(0) \mid G_i = 1\big] - \mathbb{E}\big[Y_{i,1}(0) - Y_{i,0}(0) \mid G_i = 0\big]\Big)}_{\text{Viés de Tendências Não-Paralelas}}$$

**Hipóteses.** Na Parte 1: observações i.i.d. (ou estacionárias ergódicas) em $L^2$, $m \ge k$, $Q_{ZZ} \succ 0$, $\text{posto}(Q_{ZX}) = k$ e $\mathbb{E}[z_i \varepsilon_i] = 0$. Na Parte 2: SUTVA, ausência de antecipação em $t = 0$, $0 < \mathbb{P}(G_i = 1) < 1$ e integrabilidade de $Y_{it}(d)$.

**Demonstração.**

*Parte 1 (Consistência do 2SLS/IV).* Substituindo $y = X\beta + \varepsilon$ em $\hat{\beta}_{\text{2SLS}} = (X^\top P_Z X)^{-1}X^\top P_Z y$ (bem definido com probabilidade tendendo a $1$, como mostraremos abaixo):

$$\hat{\beta}_{\text{2SLS}} = (X^\top P_Z X)^{-1} X^\top P_Z (X\beta + \varepsilon) = \beta + \left(\frac{1}{N} X^\top P_Z X\right)^{-1} \left(\frac{1}{N} X^\top P_Z \varepsilon\right)$$

Expandindo $P_Z = Z(Z^\top Z)^{-1}Z^\top$ e inserindo fatores $N^{-1}$ e $N$:

$$\frac{1}{N} X^\top P_Z X = \left(\frac{1}{N} X^\top Z\right)\left(\frac{1}{N} Z^\top Z\right)^{-1}\left(\frac{1}{N} Z^\top X\right)$$

$$\frac{1}{N} X^\top P_Z \varepsilon = \left(\frac{1}{N} X^\top Z\right)\left(\frac{1}{N} Z^\top Z\right)^{-1}\left(\frac{1}{N} Z^\top \varepsilon\right)$$

Pela **Lei Fraca dos Grandes Números** (Khinchin), dada a finitude dos segundos momentos:

$$\frac{1}{N} Z^\top Z = \frac{1}{N}\sum_{i=1}^N z_i z_i^\top \xrightarrow{p} Q_{ZZ}, \qquad \frac{1}{N} Z^\top X = \frac{1}{N}\sum_{i=1}^N z_i x_i^\top \xrightarrow{p} Q_{ZX}, \qquad \frac{1}{N} Z^\top \varepsilon = \frac{1}{N}\sum_{i=1}^N z_i \varepsilon_i \xrightarrow{p} \mathbb{E}[z_i \varepsilon_i] = 0$$

Provemos que a matriz limite $A := Q_{ZX}^\top Q_{ZZ}^{-1} Q_{ZX} \in \mathbb{R}^{k \times k}$ é **estritamente positiva definida** (logo invertível): tome qualquer $v \in \mathbb{R}^k \setminus \{0\}$. Como $\text{posto}(Q_{ZX}) = k$, o vetor $w := Q_{ZX} v \in \mathbb{R}^m$ é não-nulo ($w \neq 0$). Como $Q_{ZZ} \succ 0 \implies Q_{ZZ}^{-1} \succ 0$, segue:

$$v^\top A v = (Q_{ZX} v)^\top Q_{ZZ}^{-1} (Q_{ZX} v) = w^\top Q_{ZZ}^{-1} w > 0$$

Como a inversão matricial $M \mapsto M^{-1}$ é contínua no conjunto aberto das matrizes não-singulares, o **Teorema do Mapeamento Contínuo** assegura $\left(\frac{1}{N}Z^\top Z\right)^{-1} \xrightarrow{p} Q_{ZZ}^{-1}$ e:

$$\frac{1}{N} X^\top P_Z X \xrightarrow{p} Q_{ZX}^\top Q_{ZZ}^{-1} Q_{ZX} = A \implies \left(\frac{1}{N} X^\top P_Z X\right)^{-1} \xrightarrow{p} A^{-1}$$

Aplicando o **Teorema de Slutsky** ao produto:

$$\frac{1}{N} X^\top P_Z \varepsilon \xrightarrow{p} Q_{ZX}^\top Q_{ZZ}^{-1} \cdot 0 = 0 \implies \hat{\beta}_{\text{2SLS}} - \beta = \left(\frac{1}{N} X^\top P_Z X\right)^{-1}\left(\frac{1}{N} X^\top P_Z \varepsilon\right) \xrightarrow{p} A^{-1} \cdot 0 = 0$$

Concluímos $\hat{\beta}_{\text{2SLS}} \xrightarrow{p} \beta$.

*Parte 2 (Decomposição Exata do DiD $2 \times 2$).* Por definição, o estimando populacional de Diferenças-em-Diferenças é:

$$\tau_{\text{DiD}} := \Big(\mathbb{E}[Y_{i,1} \mid G_i = 1] - \mathbb{E}[Y_{i,0} \mid G_i = 1]\Big) - \Big(\mathbb{E}[Y_{i,1} \mid G_i = 0] - \mathbb{E}[Y_{i,0} \mid G_i = 0]\Big)$$

Substituindo os resultados observados pelos resultados potenciais correspondentes sob SUTVA e ausência de antecipação ($Y_{i,1} = Y_{i,1}(1)$ quando $G_i = 1$; $Y_{i,1} = Y_{i,1}(0)$ quando $G_i = 0$; e $Y_{i,0} = Y_{i,0}(0)$ em ambos os grupos):

$$\tau_{\text{DiD}} = \Big(\mathbb{E}[Y_{i,1}(1) \mid G_i = 1] - \mathbb{E}[Y_{i,0}(0) \mid G_i = 1]\Big) - \Big(\mathbb{E}[Y_{i,1}(0) \mid G_i = 0] - \mathbb{E}[Y_{i,0}(0) \mid G_i = 0]\Big)$$

Somando e subtraindo o contrafactual não-observado $\mathbb{E}[Y_{i,1}(0) \mid G_i = 1]$ no primeiro parêntese e reagrupando por linearidade da esperança condicional:

$$\begin{aligned}
\tau_{\text{DiD}} &= \Big(\mathbb{E}[Y_{i,1}(1) \mid G_i = 1] - \mathbb{E}[Y_{i,1}(0) \mid G_i = 1]\Big) \\
&\quad + \Big(\mathbb{E}[Y_{i,1}(0) \mid G_i = 1] - \mathbb{E}[Y_{i,0}(0) \mid G_i = 1]\Big) - \Big(\mathbb{E}[Y_{i,1}(0) \mid G_i = 0] - \mathbb{E}[Y_{i,0}(0) \mid G_i = 0]\Big) \\
&= \underbrace{\mathbb{E}\big[Y_{i,1}(1) - Y_{i,1}(0) \mid G_i = 1\big]}_{\text{ATT}} + \underbrace{\Big(\mathbb{E}\big[Y_{i,1}(0) - Y_{i,0}(0) \mid G_i = 1\big] - \mathbb{E}\big[Y_{i,1}(0) - Y_{i,0}(0) \mid G_i = 0\big]\Big)}_{\text{Viés de Tendências Não-Paralelas}}
\end{aligned}$$

Logo, $\tau_{\text{DiD}} = \text{ATT}$ se, e somente se, o segundo termo se anular (Hipótese de Tendências Paralelas). Ademais, na regressão saturada $Y_{it} = \alpha + \gamma G_i + \lambda T_t + \tau (G_i \times T_t) + \varepsilon_{it}$, as quatro equações normais igualam as previsões médias em cada célula $(g, t) \in \{0,1\}^2$ às médias amostrais $\bar{Y}_{g,t}$: $\hat{\alpha} = \bar{Y}_{0,0}$, $\hat{\alpha} + \hat{\gamma} = \bar{Y}_{1,0}$, $\hat{\alpha} + \hat{\lambda} = \bar{Y}_{0,1}$ e $\hat{\alpha} + \hat{\gamma} + \hat{\lambda} + \hat{\tau} = \bar{Y}_{1,1}$, cuja solução única é $\hat{\tau}_{\text{MQO}} = (\bar{Y}_{1,1} - \bar{Y}_{1,0}) - (\bar{Y}_{0,1} - \bar{Y}_{0,0}) \xrightarrow{p} \tau_{\text{DiD}}$. $\qquad \blacksquare$

> **Observação de Rigor:** Na Parte 1, quando $Q_{ZX}$ está próximo de perder posto (instrumentos fracos, $Q_{ZX} = c/\sqrt{N}$ no regime local-a-zero de Staiger–Stock), a convergência assintótica do Teorema de Slutsky deixa de aproximar bem a distribuição finita: o denominador aleatório não se concentra em $A \succ 0$, justificando o requisito rigoroso $F_{\text{1º estágio}} \gg 10$ (ou $F > 104{,}7$ de Lee et al., 2022).

---

### Teorema 7.3 — Ortogonalidade de Neyman e Normalidade Assintótica $\sqrt{N}$ no *Double/Debiased Machine Learning* (Chernozhukov et al., 2018)

**Enunciado.** Considere o Modelo Parcialmente Linear (PLM) com observações i.i.d. $W_i = (Y_i, D_i, X_i)_{i=1}^N$:

$$Y = \theta_0 D + g_0(X) + U, \qquad \mathbb{E}[U \mid D, X] = 0$$
$$D = m_0(X) + V, \qquad \mathbb{E}[V \mid X] = 0$$

Definindo $\ell_0(X) := \mathbb{E}[Y \mid X] = \theta_0 m_0(X) + g_0(X)$, o vetor de parâmetros incômodos $\eta := (\ell, m)$ com valor verdadeiro $\eta_0 = (\ell_0, m_0)$, e a função escore de Robinson:

$$\psi(W; \theta, \eta) := \Big(Y - \ell(X) - \theta\big(D - m(X)\big)\Big)\big(D - m(X)\big)$$

Então:

1. **(Ortogonalidade de Neyman):** A derivada funcional de Gateaux de $\eta \mapsto \mathbb{E}[\psi(W; \theta_0, \eta)]$ avaliada em $\eta_0$ na direção de qualquer $\eta = (\ell, m) \in L^2(P_X)^2$ é identicamente nula:
   $$\partial_\eta \mathbb{E}\big[\psi(W; \theta_0, \eta_0)\big][\eta - \eta_0] := \left.\frac{d}{dr}\mathbb{E}\big[\psi\big(W; \theta_0, \eta_0 + r(\eta - \eta_0)\big)\big]\right|_{r=0} = 0$$
   e o resto exato de segunda ordem satisfaz $\big|\mathbb{E}[\psi(W; \theta_0, \eta)]\big| \le \|\ell - \ell_0\|_{L^2}\|m - m_0\|_{L^2} + |\theta_0|\,\|m - m_0\|_{L^2}^2$.
2. **(Normalidade Assintótica $\sqrt{N}$ sob Taxas $o_p(N^{-1/4})$):** Seja $\hat{\theta}_{\text{DML}}$ o estimador obtido por *cross-fitting* em $K \ge 2$ blocos disjuntos de igual tamanho ($N = K n$), onde os modelos de ML $\hat{\eta}^{(-k)} = (\hat{\ell}^{(-k)}, \hat{m}^{(-k)})$ treinados em $I_k^c$ satisfazem:
   $$\|\hat{\ell}^{(-k)} - \ell_0\|_{L^2(P_X)} = o_p(N^{-1/4}), \qquad \|\hat{m}^{(-k)} - m_0\|_{L^2(P_X)} = o_p(N^{-1/4})$$
   Então, com $J_0 := \mathbb{E}[V^2] > 0$ e $\mathbb{E}[V^2 U^2] < \infty$:
   $$\sqrt{N}\big(\hat{\theta}_{\text{DML}} - \theta_0\big) \xrightarrow{d} \mathcal{N}\!\left(0,\; \frac{\mathbb{E}[V^2 U^2]}{(\mathbb{E}[V^2])^2}\right)$$

**Hipóteses.** Amostra i.i.d. com $J_0 = \mathbb{E}[V^2] > 0$, $\mathbb{E}[U^2 \mid X] \le C < \infty$, $\mathbb{E}[V^2 \mid X] \le C < \infty$, $\mathbb{E}[V^2 U^2] < \infty$, partição aleatória balanceada em $K$ blocos ($K$ fixo) e convergência dos estimadores *out-of-fold* à taxa $o_p(N^{-1/4})$ na norma $L^2(P_X)$ (onde $\|h\|_{L^2(P_X)} := (\mathbb{E}[h(X)^2])^{1/2}$).

**Demonstração.**

*Passo 1 (Derivada de Gateaux e Resto Exato de 2ª Ordem).* Escreva $Y - \ell_0(X) = \theta_0(D - m_0(X)) + U = \theta_0 V + U$. Fixe $\eta = (\ell, m)$ e defina as perturbações $\Delta_\ell(X) := \ell(X) - \ell_0(X)$ e $\Delta_m(X) := m(X) - m_0(X)$, bem como o caminho $\eta_r := (\ell_0 + r\Delta_\ell,\; m_0 + r\Delta_m)$ para $r \in [0, 1]$. Avaliando os dois fatores de $\psi(W; \theta_0, \eta_r)$:

$$Y - (\ell_0 + r\Delta_\ell) - \theta_0\big(D - (m_0 + r\Delta_m)\big) = \big(Y - \ell_0 - \theta_0 V\big) - r\Delta_\ell + r\theta_0\Delta_m = U - r(\Delta_\ell - \theta_0\Delta_m)$$

$$D - (m_0 + r\Delta_m) = V - r\Delta_m$$

Multiplicando os dois fatores e definindo $f(r) := \mathbb{E}[\psi(W; \theta_0, \eta_r)]$:

$$f(r) = \mathbb{E}[U V] - r\,\mathbb{E}\big[U\Delta_m + V(\Delta_\ell - \theta_0\Delta_m)\big] + r^2\,\mathbb{E}\big[(\Delta_\ell - \theta_0\Delta_m)\Delta_m\big]$$

Aplicamos a **Lei das Expectativas Iteradas** aos dois primeiros termos:
- Como $\mathbb{E}[U \mid D, X] = 0$ e tanto $V = D - m_0(X)$ quanto $\Delta_m(X)$ são funções de $(D, X)$:
  $$\mathbb{E}[U V] = \mathbb{E}\big[V\,\mathbb{E}[U \mid D, X]\big] = 0, \qquad \mathbb{E}[U\Delta_m] = \mathbb{E}\big[\Delta_m\,\mathbb{E}[U \mid D, X]\big] = 0$$
- Como $\mathbb{E}[V \mid X] = 0$ e $\Delta_\ell(X) - \theta_0\Delta_m(X)$ depende apenas de $X$:
  $$\mathbb{E}\big[V(\Delta_\ell - \theta_0\Delta_m)\big] = \mathbb{E}\big[(\Delta_\ell - \theta_0\Delta_m)\,\mathbb{E}[V \mid X]\big] = 0$$

Consequentemente, o termo constante e **todo o termo linear em $r$ anulam-se exatamente**:

$$f(r) = r^2\Big(\mathbb{E}[\Delta_\ell \Delta_m] - \theta_0\,\mathbb{E}[\Delta_m^2]\Big)$$

Derivando em $r = 0$, obtemos a **Ortogonalidade de Neyman**:

$$\partial_\eta \mathbb{E}\big[\psi(W; \theta_0, \eta_0)\big][\eta - \eta_0] = f'(0) = \left.2r\Big(\mathbb{E}[\Delta_\ell\Delta_m] - \theta_0\,\mathbb{E}[\Delta_m^2]\Big)\right|_{r=0} = 0$$

Avaliando em $r = 1$ e aplicando a Desigualdade de Cauchy–Schwarz:

$$\big|\mathbb{E}[\psi(W; \theta_0, \eta)]\big| = |f(1)| = \big|\mathbb{E}[\Delta_\ell \Delta_m] - \theta_0\,\mathbb{E}[\Delta_m^2]\big| \le \|\Delta_\ell\|_{L^2}\|\Delta_m\|_{L^2} + |\theta_0|\,\|\Delta_m\|_{L^2}^2$$

*Passo 2 (Decomposição do Estimador com Cross-Fitting).* Por definição, $\hat{\theta}_{\text{DML}}$ resolve $\frac{1}{N}\sum_{k=1}^K \sum_{i \in I_k} \psi(W_i; \hat{\theta}_{\text{DML}}, \hat{\eta}^{(-k)}) = 0$. Como $\psi$ é linear em $\theta$ ($\psi(W; \theta, \eta) = \psi(W; \theta_0, \eta) - (\theta - \theta_0)(D - m(X))^2$), isolamos exatamente:

$$\sqrt{N}\big(\hat{\theta}_{\text{DML}} - \theta_0\big) = \hat{J}_N^{-1} \cdot \frac{1}{\sqrt{N}}\sum_{k=1}^K \sum_{i \in I_k} \psi\big(W_i; \theta_0, \hat{\eta}^{(-k)}\big), \qquad \hat{J}_N := \frac{1}{N}\sum_{k=1}^K \sum_{i \in I_k} \big(D_i - \hat{m}^{(-k)}(X_i)\big)^2$$

Escreva o numerador somando e subtraindo o escore oráculo $\psi(W_i; \theta_0, \eta_0) = V_i U_i$ e sua esperança condicional a $I_k^c$:

$$\frac{1}{\sqrt{N}}\sum_{k=1}^K \sum_{i \in I_k} \psi\big(W_i; \theta_0, \hat{\eta}^{(-k)}\big) = \underbrace{\frac{1}{\sqrt{N}}\sum_{i=1}^N V_i U_i}_{T_0} + \sum_{k=1}^K \big(R_{1,k} + R_{2,k}\big)$$

onde, para cada bloco $k \in \{1, \dots, K\}$ (com $|I_k| = N/K$):

$$R_{1,k} := \frac{1}{\sqrt{N}}\sum_{i \in I_k} \Big\{\big(\psi(W_i; \theta_0, \hat{\eta}^{(-k)}) - V_i U_i\big) - \mathbb{E}\big[\psi(W_i; \theta_0, \hat{\eta}^{(-k)}) \mid I_k^c\big]\Big\}$$

$$R_{2,k} := \frac{\sqrt{N}}{K}\,\mathbb{E}\big[\psi(W; \theta_0, \hat{\eta}^{(-k)}) \mid I_k^c\big]$$

Analisemos os três termos separadamente:

1. **Termo Oráculo ($T_0$):** Como $\{V_i U_i\}_{i=1}^N$ são i.i.d. com média $0$ e variância finita $\mathbb{E}[V^2 U^2]$, o **Teorema Central do Limite de Lindeberg–Lévy** garante:
   $$T_0 = \frac{1}{\sqrt{N}}\sum_{i=1}^N V_i U_i \xrightarrow{d} \mathcal{N}\big(0,\; \mathbb{E}[V^2 U^2]\big)$$
2. **Termo de Processo Empírico ($R_{1,k} = o_p(1)$):** Graças ao **cross-fitting**, $\hat{\eta}^{(-k)}$ depende exclusivamente de $I_k^c$, sendo **independente** das observações $W_i$ ($i \in I_k$). Logo, condicionalmente a $I_k^c$, as parcelas de $R_{1,k}$ são i.i.d. com média condicional zero! Sua variância condicional é:
   $$\mathbb{E}\big[R_{1,k}^2 \mid I_k^c\big] = \frac{1}{N} \cdot \frac{N}{K}\,\text{Var}\!\Big(\psi(W; \theta_0, \hat{\eta}^{(-k)}) - V U \;\Big|\; I_k^c\Big) \le \frac{1}{K}\,\mathbb{E}\!\Big[\big(\psi(W; \theta_0, \hat{\eta}^{(-k)}) - V U\big)^2 \;\Big|\; I_k^c\Big]$$
   Substituindo $\psi(W; \theta_0, \hat{\eta}^{(-k)}) - V U = -U\hat{\Delta}_m - V(\hat{\Delta}_\ell - \theta_0\hat{\Delta}_m) + (\hat{\Delta}_\ell - \theta_0\hat{\Delta}_m)\hat{\Delta}_m$ e usando os segundos momentos condicionais limitados de $U$ e $V$, o lado direito converge a zero em probabilidade assim que $\|\hat{\Delta}_\ell\|_{L^2} = o_p(1)$ e $\|\hat{\Delta}_m\|_{L^2} = o_p(1)$. Pela Desigualdade de Markov condicional, $R_{1,k} = o_p(1)$.
3. **Termo de Viés de Segunda Ordem ($R_{2,k} = o_p(1)$):** Pelo Passo 1 (condicionado a $I_k^c$, tratando $\hat{\eta}^{(-k)}$ como fixo):
   $$|R_{2,k}| \le \frac{\sqrt{N}}{K}\Big(\|\hat{\ell}^{(-k)} - \ell_0\|_{L^2}\|\hat{m}^{(-k)} - m_0\|_{L^2} + |\theta_0|\,\|\hat{m}^{(-k)} - m_0\|_{L^2}^2\Big)$$
   Sob as taxas $o_p(N^{-1/4})$:
   $$|R_{2,k}| = \sqrt{N} \cdot \Big(o_p(N^{-1/4})\cdot o_p(N^{-1/4}) + o_p(N^{-1/2})\Big) = \sqrt{N}\cdot o_p(N^{-1/2}) = o_p(1)$$

*Passo 3 (Denominador e Teorema de Slutsky).* Expandindo $\hat{J}_N$:

$$\hat{J}_N = \frac{1}{N}\sum_{i=1}^N V_i^2 - \frac{2}{N}\sum_{k=1}^K \sum_{i \in I_k} V_i \hat{\Delta}_m^{(-k)}(X_i) + \frac{1}{N}\sum_{k=1}^K \sum_{i \in I_k} \big(\hat{\Delta}_m^{(-k)}(X_i)\big)^2$$

O primeiro termo converge em probabilidade para $J_0 = \mathbb{E}[V^2] > 0$ pela LGN, o terceiro termo tem esperança condicional a $I_k^c$ dada por $\|\hat{\Delta}_m^{(-k)}\|_{L^2}^2 = o_p(N^{-1/2}) = o_p(1)$, e o termo cruzado é $o_p(1)$ por Cauchy–Schwarz. Logo $\hat{J}_N \xrightarrow{p} J_0$. Combinando os Passos 2 e 3 via **Teorema de Slutsky**:

$$\sqrt{N}\big(\hat{\theta}_{\text{DML}} - \theta_0\big) = \hat{J}_N^{-1}\big(T_0 + o_p(1)\big) \xrightarrow{d} \mathcal{N}\!\left(0,\; \frac{\mathbb{E}[V^2 U^2]}{J_0^2}\right) = \mathcal{N}\!\left(0,\; \frac{\mathbb{E}[V^2 U^2]}{(\mathbb{E}[V^2])^2}\right) \qquad \blacksquare$$

> **Observação de Rigor:** A prova revela com precisão cirúrgica o papel insubstituível de **ambos** os pilares do DML: sem *Ortogonalidade de Neyman*, $f'(0) \neq 0$ introduziria um termo $\sqrt{N}\cdot O_p(\|\hat{\eta} - \eta_0\|_{L^2}) \to \infty$ (viés de regularização); sem *Cross-Fitting*, $\hat{\eta}$ correlacionar-se-ia com os $W_i$ do mesmo bloco e a variância condicional de $R_{1,k}$ não colapsaria sem hipóteses restritivas de classe de Donsker (que falham em alta dimensão para Random Forests e Redes Neurais!).

---

### Teorema 7.4 — Estacionariedade em Covariância do GARCH(1,1), Regra de Lerner e Derivação do GUPPI

**Enunciado.**

1. **(Estacionariedade do GARCH(1,1)):** Considere o processo $\varepsilon_t = \sigma_t z_t$, onde $\{z_t\}_{t \in \mathbb{Z}}$ são variáveis aleatórias i.i.d. com $\mathbb{E}[z_t] = 0$, $\mathbb{E}[z_t^2] = 1$, $z_t$ independente de $\mathcal{F}_{t-1} = \sigma(\varepsilon_s : s \le t - 1)$, e a variância condicional segue a recursão:
   $$\sigma_t^2 = \omega + \alpha \varepsilon_{t-1}^2 + \beta \sigma_{t-1}^2 \qquad (\omega > 0,\;\; \alpha \ge 0,\;\; \beta \ge 0)$$
   Então existe uma solução estacionária em covariância com variância incondicional finita $\sigma_\infty^2 := \text{Var}(\varepsilon_t) < \infty$ se, e somente se, $\alpha + \beta < 1$. Neste caso, a variância incondicional é única e dada por:
   $$\sigma_\infty^2 = \frac{\omega}{1 - \alpha - \beta}$$
2. **(Regra de Lerner e GUPPI em Firma Multiproduto):** Seja uma firma monopolista/diferenciada com custo marginal constante $C_1 > 0$ e demanda $Q_1(P_1) > 0$ duas vezes diferenciável com $Q_1'(P_1) < 0$. No ótimo interior $P_1^* > C_1$, vale a **Regra de Lerner**:
   $$\frac{P_1^* - C_1}{P_1^*} = -\frac{1}{\varepsilon_{11}}, \qquad \varepsilon_{11} := \frac{P_1^*}{Q_1(P_1^*)}Q_1'(P_1^*) < -1$$
   Ademais, se a Firma 1 fundir-se com a Firma 2 (produto substituto com margem percentual $m_2 := \frac{P_2 - C_2}{P_2} > 0$ e $\frac{\partial Q_2}{\partial P_1} > 0$), a condição de primeira ordem do lucro conjunto $\Pi_{12}(P_1, P_2) = (P_1 - C_1)Q_1(P_1, P_2) + (P_2 - C_2)Q_2(P_1, P_2)$ induz exatamente um custo de oportunidade percentual adicional sobre $P_1$ igual a:
   $$\text{GUPPI}_{12} = D_{12} \, m_2 \, \frac{P_2}{P_1}, \qquad \text{onde } D_{12} := -\frac{\partial Q_2 / \partial P_1}{\partial Q_1 / \partial P_1} > 0$$

**Hipóteses.** Na Parte 1: $z_t \sim \text{i.i.d.}(0, 1)$, $\omega > 0, \alpha \ge 0, \beta \ge 0$. Na Parte 2: funções de demanda $C^2$ positivas, bens substitutos ($\frac{\partial Q_1}{\partial P_1} < 0$, $\frac{\partial Q_2}{\partial P_1} > 0$), custos marginais constantes $C_1, C_2 > 0$, equilíbrio interior de Bertrand–Nash satisfazendo condição de segunda ordem estrita ($\Pi_1''(P_1^*) < 0$).

**Demonstração.**

*Parte 1 (Estacionariedade do GARCH(1,1)).* Primeiro, note que para qualquer solução com $\mathbb{E}[\sigma_t^2] < \infty$, pela **Lei das Expectativas Iteradas** e independência de $z_t$ frente a $\mathcal{F}_{t-1}$:

$$\mathbb{E}[\varepsilon_t] = \mathbb{E}\big[\sigma_t\,\mathbb{E}[z_t \mid \mathcal{F}_{t-1}]\big] = 0$$

$$\mathbb{E}[\varepsilon_t^2] = \mathbb{E}\big[\mathbb{E}[\sigma_t^2 z_t^2 \mid \mathcal{F}_{t-1}]\big] = \mathbb{E}\big[\sigma_t^2\,\mathbb{E}[z_t^2]\big] = \mathbb{E}[\sigma_t^2]$$

e, para todo $h \ge 1$, $\text{Cov}(\varepsilon_t, \varepsilon_{t-h}) = \mathbb{E}[\varepsilon_t \varepsilon_{t-h}] = \mathbb{E}\big[\varepsilon_{t-h}\sigma_t\,\mathbb{E}[z_t \mid \mathcal{F}_{t-1}]\big] = 0$.

- *Necessidade ($\implies$):* Suponha que $\{\varepsilon_t\}$ seja estacionário em covariância com $\sigma_\infty^2 := \mathbb{E}[\varepsilon_t^2] = \mathbb{E}[\sigma_t^2] < \infty$ constante para todo $t$. Tomando a esperança incondicional em $\sigma_t^2 = \omega + \alpha\varepsilon_{t-1}^2 + \beta\sigma_{t-1}^2$:
  $$\sigma_\infty^2 = \omega + \alpha\,\mathbb{E}[\varepsilon_{t-1}^2] + \beta\,\mathbb{E}[\sigma_{t-1}^2] = \omega + (\alpha + \beta)\sigma_\infty^2 \implies (1 - \alpha - \beta)\sigma_\infty^2 = \omega$$
  Como $\omega > 0$ e $\sigma_t^2 \ge \omega \implies \sigma_\infty^2 \ge \omega > 0$, o fator $(1 - \alpha - \beta)$ deve ser estritamente positivo, ou seja, $\alpha + \beta < 1$, e:
  $$\sigma_\infty^2 = \frac{\omega}{1 - \alpha - \beta}$$
- *Suficiência ($\Longleftarrow$):* Suponha $\alpha + \beta < 1$. Substituindo $\varepsilon_{t-1}^2 = \sigma_{t-1}^2 z_{t-1}^2$ na recursão, definimos $A_{t-1} := \alpha z_{t-1}^2 + \beta \ge 0$ (variáveis i.i.d. com $\mathbb{E}[A_{t-1}] = \alpha\,\mathbb{E}[z_{t-1}^2] + \beta = \alpha + \beta < 1$), de modo que $\sigma_t^2 = \omega + A_{t-1}\sigma_{t-1}^2$. Iterando $m$ passos para trás:
  $$\sigma_t^2 = \omega\left(1 + \sum_{k=1}^{m-1} \prod_{j=1}^{k} A_{t-j}\right) + \left(\prod_{j=1}^{m} A_{t-j}\right)\sigma_{t-m}^2$$
  Considere a série de termos não-negativos $S_t := \omega\left(1 + \sum_{k=1}^{\infty} \prod_{j=1}^{k} A_{t-j}\right)$. Pelo **Teorema da Convergência Monótona** e independência dos $A_{t-j}$:
  $$\mathbb{E}[S_t] = \omega\left(1 + \sum_{k=1}^{\infty} \prod_{j=1}^{k} \mathbb{E}[A_{t-j}]\right) = \omega\sum_{k=0}^{\infty} (\alpha + \beta)^k = \frac{\omega}{1 - \alpha - \beta} < \infty$$
  Logo $S_t < \infty$ quase certamente e $S_t \in L^1$, definindo o processo estacionário $\sigma_t^2 := S_t$ que satisfaz exatamente $\omega + A_{t-1}S_{t-1} = S_t$, com $\mathbb{E}[\varepsilon_t] = 0$, $\text{Var}(\varepsilon_t) = \mathbb{E}[S_t] = \frac{\omega}{1 - \alpha - \beta}$ constante e $\text{Cov}(\varepsilon_t, \varepsilon_{t-h}) = 0$ ($h \neq 0$). Logo $\{\varepsilon_t\}$ é estacionário em covariância!

*Parte 2 (Regra de Lerner e GUPPI).* Para a firma monoproduto, o lucro é $\Pi_1(P_1) = (P_1 - C_1)Q_1(P_1)$. A condição de primeira ordem (CPO) em um ótimo interior $P_1^* > C_1$ é:

$$\frac{d\Pi_1}{dP_1}(P_1^*) = Q_1(P_1^*) + (P_1^* - C_1)Q_1'(P_1^*) = 0$$

Dividindo ambos os lados por $Q_1(P_1^*) > 0$ e multiplicando e dividindo o segundo termo por $P_1^* > 0$:

$$1 + \left(\frac{P_1^* - C_1}{P_1^*}\right)\underbrace{\left(\frac{P_1^*}{Q_1(P_1^*)}Q_1'(P_1^*)\right)}_{=\, \varepsilon_{11}} = 0 \implies \frac{P_1^* - C_1}{P_1^*} = -\frac{1}{\varepsilon_{11}}$$

Como $P_1^* > C_1 > 0$, a margem percentual satisfaz $0 < \frac{P_1^* - C_1}{P_1^*} < 1$, o que exige $0 < -\frac{1}{\varepsilon_{11}} < 1 \iff \varepsilon_{11} < -1$ (o monopolista opera estritamente no trecho elástico da demanda).

Considere agora a firma fusionada detendo os produtos $1$ e $2$, maximizando o lucro conjunto $\Pi_{12}(P_1, P_2) = (P_1 - C_1)Q_1(P_1, P_2) + (P_2 - C_2)Q_2(P_1, P_2)$ (mantendo preços dos rivais fixos). A CPO em relação a $P_1$ é:

$$\frac{\partial \Pi_{12}}{\partial P_1} = Q_1 + (P_1 - C_1)\frac{\partial Q_1}{\partial P_1} + (P_2 - C_2)\frac{\partial Q_2}{\partial P_1} = 0$$

Como $\frac{\partial Q_1}{\partial P_1} < 0$, colocamos $\frac{\partial Q_1}{\partial P_1}$ em evidência nos dois últimos termos:

$$Q_1 + \left[P_1 - C_1 + (P_2 - C_2)\frac{\partial Q_2 / \partial P_1}{\partial Q_1 / \partial P_1}\right]\frac{\partial Q_1}{\partial P_1} = 0$$

Substituindo a definição da razão de desvio $D_{12} := -\frac{\partial Q_2 / \partial P_1}{\partial Q_1 / \partial P_1} > 0$:

$$Q_1 + \Big[P_1 - \underbrace{\big(C_1 + D_{12}(P_2 - C_2)\big)}_{C_1^{\text{ef}}}\Big]\frac{\partial Q_1}{\partial P_1} = 0$$

A CPO pós-fusão é **algebricamente idêntica** à CPO de uma firma independente cujo custo marginal tivesse aumentado pelo **custo de oportunidade de canibalização internalizada** $\Delta C_1^{\text{opp}} := D_{12}(P_2 - C_2) > 0$. Normalizando esse aumento virtual de custo pelo preço $P_1$ e multiplicando/dividindo por $P_2 > 0$:

$$\text{GUPPI}_{12} := \frac{\Delta C_1^{\text{opp}}}{P_1} = \frac{D_{12}(P_2 - C_2)}{P_1} = D_{12}\left(\frac{P_2 - C_2}{P_2}\right)\frac{P_2}{P_1} = D_{12} \, m_2 \, \frac{P_2}{P_1}$$

Equivalentemente, dividindo a CPO da firma fusionada por $Q_1$, obtemos a **Regra de Lerner Generalizada Pós-Fusão**:

$$\frac{P_1 - C_1}{P_1} - \text{GUPPI}_{12} = -\frac{1}{\varepsilon_{11}} \qquad \blacksquare$$

> **Observação de Rigor:** Na Parte 1, quando $\alpha + \beta = 1$ (IGARCH / *RiskMetrics*), a variância incondicional diverge ($\sigma_\infty^2 = +\infty$), mas — resultado notável de Nelson (1990) — o processo pode ainda ser *estritamente estacionário* desde que o expoente de Lyapunov $\mathbb{E}[\ln(\alpha z_t^2 + \beta)] < 0$. Na Parte 2, a Regra de Lerner Generalizada deixa cristalino por que uma fusão eleva $P_1$: partindo do equilíbrio pré-fusão onde $\frac{P_1 - C_1}{P_1} = -\frac{1}{\varepsilon_{11}}$, o termo $-\text{GUPPI}_{12} < 0$ torna $\frac{\partial \Pi_{12}}{\partial P_1}\big|_{P_1^{\text{pré}}} > 0$, criando incentivo estrito de primeira ordem para elevação de preço — salvo se uma redução verificável de custo marginal $E_1 C_1 \ge D_{12}(P_2 - C_2)$ neutralizar o $\text{UPP}_1$.

---

### Referências Bibliográficas Canônicas do Capítulo 7

- **Abadie, A., Diamond, A., & Hainmueller, J. (2010).** *Synthetic Control Methods for Comparative Case Studies: Estimating the Effect of California's Tobacco Control Program*. Journal of the American Statistical Association, 105(490), 493–505.
- **Abadie, A., Diamond, A., & Hainmueller, J. (2015).** *Comparative Politics and the Synthetic Control Method*. American Journal of Political Science, 59(2), 495–510.
- **Angrist, J. D., & Pischke, J.-S. (2009).** *Mostly Harmless Econometrics: An Empiricist's Companion*. Princeton University Press. *(A bíblia da Revolução da Credibilidade)*
- **Arkhangelsky, D., Athey, S., Hirshberg, D. A., Imbens, G. W., & Wager, S. (2021).** *Synthetic Difference-in-Differences*. American Economic Review, 111(12), 4088–4118.
- **Berry, S., Levinsohn, J., & Pakes, A. (1995).** *Automobile Prices in Market Equilibrium*. Econometrica, 63(4), 841–890. *(O modelo estrutural BLP de demanda diferenciada e simulação de fusões)*
- **Bertrand, M., Duflo, E., & Mullainathan, S. (2004).** *How Much Should We Trust Differences-in-Differences Estimates?* Quarterly Journal of Economics, 119(1), 249–275.
- **Bollerslev, T. (1986).** *Generalized Autoregressive Conditional Heteroskedasticity*. Journal of Econometrics, 31(3), 307–327.
- **CADE — Conselho Administrativo de Defesa Econômica (2016/2020).** *Guia para Análise de Atos de Concentração Horizontal (Guia H)* e *Guia de Referência para Cálculo de Danos em Cartéis*. Brasília: CADE.
- **Callaway, B., & Sant'Anna, P. H. C. (2021).** *Difference-in-Differences with Multiple Time Periods*. Journal of Econometrics, 225(2), 200–230.
- **Card, D., & Krueger, A. B. (1994).** *Minimum Wages and Employment: A Case Study of the Fast-Food Industry in New Jersey and Pennsylvania*. American Economic Review, 84(4), 772–793. *(Prêmio Nobel 2021)*
- **Chernozhukov, V., Chetverikov, D., Demirer, M., Duflo, E., Hansen, C., Newey, W., & Robins, J. (2018).** *Double/Debiased Machine Learning for Treatment and Structural Parameters*. The Econometrics Journal, 21(1), C1–C68.
- **Cunningham, S. (2021).** *Causal Inference: The Mixtape*. Yale University Press.
- **DOJ & FTC — U.S. Department of Justice & Federal Trade Commission (2023).** *Merger Guidelines*. Washington, D.C.
- **Engle, R. F. (1982).** *Autoregressive Conditional Heteroscedasticity with Estimates of the Variance of United Kingdom Inflation*. Econometrica, 50(4), 987–1007. *(Prêmio Nobel 2003)*
- **Engle, R. F., & Granger, C. W. J. (1987).** *Co-Integration and Error Correction: Representation, Estimation, and Testing*. Econometrica, 55(2), 251–276. *(Prêmio Nobel 2003)*
- **Farrell, J., & Shapiro, C. (2010).** *Antitrust Evaluation of Horizontal Mergers: An Economic Alternative to Market Definition*. The B.E. Journal of Theoretical Economics, 10(1). *(Fundamento do UPP)*
- **Goodman-Bacon, A. (2021).** *Difference-in-Differences with Variation in Treatment Timing*. Journal of Econometrics, 225(2), 254–277.
- **Hamilton, J. D. (1994).** *Time Series Analysis*. Princeton University Press. *(A bíblia clássica de Séries Temporais)*
- **Hansen, B. E. (2022).** *Econometrics*. Princeton University Press.
- **Hausman, J. A. (1996).** *Valuation of New Goods under Perfect and Imperfect Competition*. In *The Economics of New Goods*, University of Chicago Press. *(Instrumentos de Hausman em demanda)*
- **Imbens, G. W., & Angrist, J. D. (1994).** *Identification and Estimation of Local Average Treatment Effects*. Econometrica, 62(2), 467–475. *(Prêmio Nobel 2021)*
- **Johansen, S. (1991).** *Estimation and Hypothesis Testing of Cointegration Vectors in Gaussian Vector Autoregressive Models*. Econometrica, 59(6), 1551–1580.
- **Jordà, Ò. (2005).** *Estimation and Inference of Impulse Responses by Local Projections*. American Economic Review, 95(1), 161–182.
- **López de Prado, M. (2018).** *Advances in Financial Machine Learning*. Wiley.
- **Lucas, R. E. Jr. (1976).** *Econometric Policy Evaluation: A Critique*. Carnegie-Rochester Conference Series on Public Policy, 1, 19–46. *(Prêmio Nobel 1995)*
- **Motta, M. (2004).** *Competition Policy: Theory and Practice*. Cambridge University Press. *(A bíblia da Economia Antitruste)*
- **Pearl, J., & Mackenzie, D. (2018).** *The Book of Why: The New Science of Cause and Effect*. Basic Books.
- **Salop, S. C., & Moresi, S. (2009).** *Updating the Merger Guidelines: Comments*. Georgetown University Law Center. *(Introdução do GUPPI)*
- **Sims, C. A. (1980).** *Macroeconomics and Reality*. Econometrica, 48(1), 1–48. *(Prêmio Nobel 2011)*
- **Tsay, R. S. (2010).** *Analysis of Financial Time Series* (3rd ed.). Wiley.
- **Wager, S., & Athey, S. (2018).** *Estimation and Inference of Heterogeneous Treatment Effects using Random Forests*. Journal of the American Statistical Association, 113(523), 1228–1242.
- **Wooldridge, J. M. (2010).** *Econometric Analysis of Cross Section and Panel Data* (2nd ed.). MIT Press.
- **Wooldridge, J. M. (2020).** *Introductory Econometrics: A Modern Approach* (7th ed.). Cengage Learning.

---

### Próximo Passo: Consolidação e Treinamento Intensivo

Teste seu domínio matemático, causal e computacional dos temas deste capítulo resolvendo o banco completo de exercícios graduados (do nível básico ao nível de doutorado/ANPEC/CFA/Quant):

- **Banco de 100 Questões e Gabarito Comentado do Capítulo 7:** [cap07_100_questoes_e_gabarito.md](../questoes/cap07_100_questoes_e_gabarito.md)
- **Laboratório Prático em Python do Capítulo 7:** [cap07_econometria_did_var_garch.py](../projetos_praticos/cap07_econometria_did_var_garch.py)
