# Capítulo 0 — Microeconomia Avançada, Teoria dos Jogos, Organização Industrial e Economia de Plataformas

> *"Os mercados não são fenômenos naturais que se auto-organizam no vácuo: são construções institucionais governadas por incentivos, informação assimétrica e interação estratégica. Compreender o desenho desses incentivos é o primeiro passo tanto para criar valor empresarial duradouro quanto para defender o interesse público."*
> — **Jean Tirole**, Prêmio Nobel de Economia (2014), em *Economics for the Common Good* (2017).

---

## Mapa de Aprendizado e Sinopse Estratégica

Por que esta obra começa no **Capítulo 0**? Porque antes de mensurar o Produto Interno Bruto (Capítulo 1), modelar a política monetária (Capítulo 2), auditar demonstrações financeiras (Capítulo 3), precificar empresas e derivativos (Capítulos 4 e 5) ou construir arquiteturas de dados, econometria causal e inteligência artificial (Capítulos 6 a 8), toda a ciência econômica e financeira repousa sobre um alicerce indivisível: **a lógica da escolha racional sob escassez, da interação estratégica entre agentes inteligentes e da formação endógena de preços e poder de mercado**.

Sem esse fundamento microeconômico, um analista de investimentos não distingue um fosso competitivo (*economic moat*) estrutural de um ciclo passageiro de margens; um executivo precifica plataformas digitais como se fossem fábricas lineares e destrói efeitos de rede; um regulador antitruste avalia fusões apenas por fatias de mercado estáticas e ignora desvios de demanda e colusão algorítmica; e um cientista de dados treina algoritmos de precificação dinâmica sem perceber que está violando leis concorrenciais ou induzindo a maldição do vencedor.

Neste capítulo primordial, integramos em uma única progressão coerente as grandes "bíblias" canônicas da profissão — **Mas-Colell, Whinston & Green (MWG)** e **Hal Varian** na microeconomia; **Fudenberg & Tirole**, **Osborne & Rubinstein** e **Milgrom & Wilson** na teoria dos jogos e leilões; **Jean Tirole**, **Belleflamme & Peitz** e **Armstrong & Porter** na organização industrial; **Rochet & Tirole**, **Armstrong** e **Parker, Van Alstyne & Choudary** na economia de plataformas; e **Victor Aguirregabiria**, **Berry, Levinsohn & Pakes (BLP)** e **Bresnahan & Reiss** na organização industrial empírica estrutural — avançando em seis blocos articulados:

1. **Microeconomia do Consumidor, Dualidade e Incerteza (Seção 0.1):** Da axiomatização das preferências e do Teorema de Debreu à trindade da dualidade (Roy, Shephard, Slutsky), medidas exatas de bem-estar ($\text{CV}$ vs. $\text{EV}$) e escolha sob risco (von Neumann–Morgenstern, Arrow–Pratt e ponte para a economia comportamental e precificação de ativos).
2. **Firma, Equilíbrio Geral e Economia da Informação (Seção 0.2):** Tecnologia, funções de custo e lucro, Equilíbrio Geral Walrasiano, Teoremas Fundamentais do Bem-Estar, mercados completos de Arrow–Debreu e falhas de mercado — com foco na revolução da assimetria informacional (Akerlof, Spence, Rothschild–Stiglitz, Holmström–Milgrom e desenho de mecanismos de Myerson).
3. **Teoria dos Jogos Moderna e Design de Leilões (Seção 0.3):** Equilíbrio de Nash, credibilidade em subjogos ($\text{SPE}$), cooperação e cartéis em jogos repetidos (Teorema Folk, Green–Porter), jogos bayesianos ($\text{BNE}$/$\text{PBE}$) e desenho de leilões modernos — da Equivalência de Receitas aos leilões combinatórios de espectro e aos leilões de anúncios digitais ($\text{GSP}$ vs. $\text{VCG}$).
4. **Organização Industrial Clássica e Estratégia Competitiva (Seção 0.4):** Discriminação de preços de 1º, 2º e 3º graus, *bundling* e Conjectura de Coase; oligopólios de Bertrand, Cournot, Stackelberg e diferenciação espacial/vertical; dissuasão à entrada, taxonomia estratégica de Fudenberg–Tirole, relações verticais (dupla marginalização) e economia da inovação.
5. **Economia de Plataformas e Fronteira Digital 2024–2026 (Seção 0.5):** Efeitos de rede diretos e cruzados, precificação bilateral de Rochet–Tirole e Gargalo Competitivo de Armstrong, regulação de *gatekeepers* (EU DMA, CADE, DOJ) e colusão tácita autônoma por *Reinforcement Learning* (Calvano et al., 2020).
6. **Organização Industrial Empírica Estrutural (Seção 0.6):** Estimação de demanda diferenciada via **BLP** e Inversão de Berry, simulação contrafactual de fusões, entrada empírica de Bresnahan–Reiss, leilões estruturais (GPV) e jogos dinâmicos de Equilíbrio de Markov Perfeito (Ericson–Pakes e Aguirregabiria–Mira).

```mermaid
flowchart TD
    A["0.1 Consumidor, Dualidade e Incerteza (MWG / Varian)"] --> B["0.2 Firma, Equilíbrio Geral e Informação (Arrow-Debreu / Myerson)"]
    B --> C["0.3 Teoria dos Jogos e Leilões (Fudenberg-Tirole / Milgrom-Wilson)"]
    C --> D["0.4 Organização Industrial e Estratégia (Tirole / Belleflamme-Peitz)"]
    D --> E["0.5 Plataformas Bilaterais e IA (Rochet-Tirole / Calvano et al.)"]
    D --> F["0.6 IO Empírica Estrutural (BLP / Bresnahan-Reiss / Aguirregabiria)"]
    E --> G["0.7-0.9 Dossiês Reais, Matriz Decisória e Laboratório Python"]
    F --> G
```

Ao final, quatro dossiês históricos quantificados (Seção 0.7), a Matriz de Decisão Integrada para quatro perfis profissionais (Seção 0.8) e o laboratório computacional em Python `cap00_microeconomia_jogos_oi_plataformas.py` (Seção 0.9) traduzem toda a arquitetura matemática em instrumentos práticos de análise e decisão.

---

## 0.1 Nível Básico e Intermediário — Teoria do Consumidor, Dualidade e Escolha sob Incerteza

### 0.1.1 Preferências Racionais, Representação por Utilidade e Preferência Revelada

A teoria moderna da escolha individual, tal como sistematizada em **Mas-Colell, Whinston & Green (1995, Caps. 1–3)** e **Hal Varian (1992, Caps. 7–9)**, não assume que seres humanos carregam uma calculadora hedonista no cérebro. Ela parte de um primitivo comportamental muito mais modesto e disciplinado: uma **relação de preferência** $\succsim$ definida sobre um conjunto de consumo $X \subseteq \mathbb{R}_+^L$ (cestas $x = (x_1, \dots, x_L)$ contendo quantidades não negativas de $L$ bens). Escrevemos $x \succsim y$ para indicar que a cesta $x$ é "pelo menos tão boa quanto" $y$; a partir de $\succsim$, definimos a preferência estrita ($x \succ y \iff x \succsim y \text{ e não } y \succsim x$) e a indiferença ($x \sim y \iff x \succsim y \text{ e } y \succsim x$).

Uma relação de preferência é dita **racional** quando satisfaz dois axiomas fundacionais:
1. **Completude:** Para quaisquer duas cestas $x, y \in X$, ou $x \succsim y$, ou $y \succsim x$ (ou ambas). O agente sempre consegue comparar alternativas, sem paralisia lógica.
2. **Transitividade:** Para quaisquer $x, y, z \in X$, se $x \succsim y$ e $y \succsim z$, então $x \succsim z$. Sem transitividade, um agente poderia ser explorado por uma *money pump* (bomba de dinheiro): pagaria para trocar $z$ por $y$, depois $y$ por $x$, e finalmente $x$ por $z$, empobrecendo indefinidamente em ciclos.

Para que preferências racionais admitam representação analítica tratável e curvas de indiferença bem-comportadas, adicionamos três propriedades geométricas:
- **Continuidade:** Para todo $y \in X$, os conjuntos contorno superior $\{x \in X : x \succsim y\}$ e contorno inferior $\{x \in X : y \succsim x\}$ são fechados em $X$. Essa hipótese exclui saltos abruptos de preferência (como as célebres **preferências lexicográficas**, que ordenam cestas como palavras em um dicionário e não admitem representação por função utilidade contínua).
- **Monotonicidade (ou Não-Saciedade Local — LNS):** Na versão estrita, se $x \ge y$ e $x \neq y$, então $x \succ y$ ("mais é estritamente melhor"). Na versão mais fraca (**LNS**), para todo $x \in X$ e todo $\varepsilon > 0$, existe $y \in B_\varepsilon(x) \cap X$ tal que $y \succ x$ — hipótese suficiente para garantir que o consumidor gaste integralmente sua renda ($p \cdot x = w$, a Lei de Walras individual).
- **Convexidade:** Se $x \succsim y$, então $\alpha x + (1 - \alpha) y \succsim y$ para todo $\alpha \in [0, 1]$ (e **convexidade estrita** se $x \neq y$ e $\alpha \in (0, 1)$ implicarem $\alpha x + (1-\alpha) y \succ y$). Economicamente, convexidade traduz o gosto por **diversificação** (médias são preferíveis a extremos) e equivale à **quase-concavidade** da função utilidade, garantindo (para $u \in C^1$ com $\partial u/\partial x_2 > 0$) que a Taxa Marginal de Substituição ($\text{TMS}_{12} = -\frac{dx_2}{dx_1}\big|_{du=0} = \frac{\partial u/\partial x_1}{\partial u/\partial x_2}$) seja não crescente (e estritamente decrescente sob convexidade estrita) ao longo de uma curva de indiferença.

O elo formal entre preferências ordinais e cálculo diferencial é o **Teorema da Representação de Debreu (1954)**: se $\succsim$ sobre $X = \mathbb{R}_+^L$ é completa, transitiva e contínua, então existe uma **função utilidade contínua** $u : \mathbb{R}_+^L \to \mathbb{R}$ que representa $\succsim$, isto é,
$$x \succsim y \iff u(x) \ge u(y), \qquad \forall x, y \in \mathbb{R}_+^L$$
A representação é puramente **ordinal**: qualquer transformação estritamente crescente $f : \mathbb{R} \to \mathbb{R}$ produz outra função utilidade $\tilde{u}(x) = f(u(x))$ que gera exatamente as mesmas curvas de indiferença e as mesmas demandas observáveis. Níveis absolutos de utilidade não têm significado interpessoal sob certeza — apenas o ordenamento importa (fato que mudará radicalmente sob incerteza na Seção 0.1.4!).

#### A Revolução Empírica da Preferência Revelada (Samuelson, Houthakker e Afriat)

Como testar racionalidade em dados reais de supermercado, cartões de crédito ou *e-commerce* sem nunca observar a função utilidade $u(\cdot)$? **Paul Samuelson (1938)** propôs a abordagem da **Preferência Revelada**: se, sob o vetor de preços $p^t$, o consumidor escolhe a cesta $x^t$ quando uma cesta alternativa $y$ também era financeiramente acessível ($p^t \cdot y \le p^t \cdot x^t$), dizemos que $x^t$ foi **diretamente revelada preferida** a $y$ ($x^t R^D y$).

Três axiomas formam a hierarquia testável de consistência comportamental sobre um conjunto finito de observações $\{(p^t, x^t)\}_{t=1}^T$:
1. **WARP (Axioma Fraco da Preferência Revelada):** Se $x^t$ é diretamente revelada preferida a $x^s$ ($p^t \cdot x^s \le p^t \cdot x^t$ com $x^t \neq x^s$), então $x^s$ não pode ser diretamente revelada preferida a $x^t$ (isto é, exige-se $p^s \cdot x^t > p^s \cdot x^s$). Com apenas $L = 2$ bens, WARP já implica racionalidade; mas para $L \ge 3$ bens, WARP não exclui ciclos intransitivos de comprimento 3!
2. **SARP (Axioma Forte da Preferência Revelada — Houthakker, 1950):** Fecha a transitividade da relação $R^D$ definindo a preferência revelada indireta $R$ (cadeias $x^{t_1} R^D x^{t_2} R^D \dots R^D x^{t_k}$): se $x^t R x^s$ e $x^t \neq x^s$, então não pode ocorrer $x^s R^D x^t$.
3. **GARP (Axioma Generalizado da Preferência Revelada — Afriat, 1967; Varian, 1982):** Generaliza SARP permitindo indiferença (múltiplas cestas ótimas sob um mesmo orçamento): se $x^t R x^s$, então não pode ocorrer preferência estrita reversa ($p^s \cdot x^t < p^s \cdot x^s$). O célebre **Teorema de Afriat** demonstra que um conjunto finito de dados de preço e quantidade $\{(p^t, x^t)\}_{t=1}^T$ é consistente com a maximização de uma função utilidade contínua, estritamente crescente e côncava **se, e somente se**, os dados satisfazem **GARP**! Na prática moderna de ciência de dados e varejo, testes de GARP (e o Índice de Eficiência Crítica de Afriat, que mede o grau de proximidade à racionalidade) são usados para auditar a estabilidade das preferências de domicílios antes de estimar elasticidades contrafactuais.

---

### 0.1.2 Problema Primal vs. Problema Dual do Consumidor

A elegância arquitetônica da microeconomia avançada reside na **dualidade**: o mesmo ponto ótimo de escolha no espaço de bens pode ser caracterizado por dois problemas de otimização simétricos — um que maximiza utilidade sujeito a orçamento, outro que minimiza gasto sujeito a meta de utilidade.

#### 1. O Problema Primal: Maximização da Utilidade ($\text{UMP}$)
Dados preços estritamente positivos $p \in \mathbb{R}_{++}^L$ e riqueza (renda) $w > 0$:
$$v(p, w) \equiv \max_{x \in \mathbb{R}_+^L} \; u(x) \qquad \text{sujeito a} \qquad p \cdot x \le w$$
- A solução $x(p, w) = (x_1(p, w), \dots, x_L(p, w))$ é a **demanda marshalliana** (ou walrasiana). Para $u$ contínua (o que garante existência pelo Teorema de Weierstrass sobre o conjunto orçamentário compacto e não vazio) e estritamente quase-côncava, é uma função unívoca, **homogênea de grau zero** em $(p, w)$ — isto é, $x(\lambda p, \lambda w) = x(p, w)$ para todo $\lambda > 0$ (ausência de ilusão monetária!) — e satisfaz a identidade orçamentária $p \cdot x(p, w) = w$ sob LNS.
- O valor ótimo $v(p, w) = u(x(p, w))$ é a **função utilidade indireta**. Suas propriedades canônicas (MWG, Prop. 3.D.3) são: homogeneidade de grau zero em $(p, w)$, estritamente crescente em $w$ (sob LNS), não crescente em $p$, contínua e **quase-convexa** em $(p, w)$ (cuidado com a intuição: $u(x)$ é quase-côncava em quantidades, mas $v(p, w)$ é quase-convexa em preços porque o consumidor pode *reotimizar* fugindo de bens cujos preços sobem!).

Em solução interior ($x_i > 0$ para todo $i$, com $u \in C^1$, $\partial u/\partial x_i > 0$ e $v$ diferenciável em $w$), o Lagrangiano $\mathcal{L}(x, \lambda) = u(x) + \lambda(w - p \cdot x)$ implica que a utilidade marginal por unidade monetária se iguala entre todos os bens:
$$\frac{\partial u / \partial x_i}{p_i} = \lambda = \frac{\partial v(p, w)}{\partial w} > 0, \qquad \forall i = 1, \dots, L \implies \text{TMS}_{ij} = \frac{\partial u / \partial x_i}{\partial u / \partial x_j} = \frac{p_i}{p_j}$$

#### 2. O Problema Dual: Minimização do Dispêndio ($\text{EMP}$)
Dados preços $p \in \mathbb{R}_{++}^L$ e um nível-alvo atingível de utilidade $u \in u(\mathbb{R}_+^L)$:
$$e(p, u) \equiv \min_{x \in \mathbb{R}_+^L} \; p \cdot x \qquad \text{sujeito a} \qquad u(x) \ge u$$
- A solução $h(p, u) = (h_1(p, u), \dots, h_L(p, u))$ é a **demanda hicksiana** (ou compensada), unívoca sob continuidade e estrita quase-concavidade de $u$. Ela descreve como o consumidor ajusta suas compras diante de variações de preço caso receba compensação monetária exata para permanecer na mesma curva de indiferença $u$. É **homogênea de grau zero em $p$** e satisfaz a **Lei da Demanda Compensada**: $(p' - p) \cdot [h(p', u) - h(p, u)] \le 0$, o que implica inclinação própria sempre não positiva ($\frac{\partial h_i}{\partial p_i} \le 0$).
- O valor ótimo $e(p, u) = p \cdot h(p, u)$ é a **função dispêndio**. Suas propriedades fundamentais (MWG, Prop. 3.E.2) são: **homogênea de grau um em $p$** ($e(\lambda p, u) = \lambda e(p, u)$), estritamente crescente em $u$, não decrescente em $p$, contínua e **côncava em $p$**! A concavidade de $e(p, u)$ em $p$ tem interpretação econômica cristalina: se um preço sobe, o custo de manter a utilidade $u$ cresce no máximo linearmente (mantendo a cesta fixa) e, em geral, **menos que linearmente** porque o consumidor substitui o bem encarecido por alternativas mais baratas.

#### O Fechamento Perfeito da Dualidade
Sob continuidade e LNS de $u$ (e condição de ponto mais barato $u > u(\mathbf{0})$ para o par dual), as quatro funções fundamentais ligam-se por quatro identidades exatas válidas para todo $p \in \mathbb{R}_{++}^L$, $w > 0$ e $u = v(p, w)$:
$$e\big(p, v(p, w)\big) = w, \qquad v\big(p, e(p, u)\big) = u$$
$$x(p, w) = h\big(p, v(p, w)\big), \qquad h(p, u) = x\big(p, e(p, u)\big)$$

---

### 0.1.3 A Trindade da Dualidade: Roy, Shephard, Slutsky e Bem-Estar ($\text{CV}$, $\text{EV}$, $\Delta \text{CS}$)

Das identidades acima e da aplicação direta do Teorema do Envelope emerge a **Trindade da Dualidade**, provavelmente o conjunto mais produtivo de equações da microeconomia aplicada:

1. **Lema de Shephard (na Teoria do Consumidor):** Se $e(p, u)$ é diferenciável em $p$, sua derivada em relação ao preço $p_i$ recupera exatamente a demanda hicksiana:
   $$\frac{\partial e(p, u)}{\partial p_i} = h_i(p, u), \qquad \forall i = 1, \dots, L$$
   Por consequência imediata da concavidade de $e(\cdot, u)$ em $p$ e do Teorema de Schwarz (quando $e(\cdot, u) \in C^2$), a **Matriz de Substituição de Slutsky** $S(p, u) \equiv D_p h(p, u) = D_p^2 e(p, u)$ é **simétrica** ($\frac{\partial h_i}{\partial p_j} = \frac{\partial h_j}{\partial p_i}$) e **semidefinida negativa** ($z^\top S(p, u) z \le 0$ para todo $z \in \mathbb{R}^L$, garantindo $\frac{\partial h_i}{\partial p_i} \le 0$ e, pela homogeneidade de grau zero de $h$ em $p$ via Teorema de Euler, $S(p, u) \cdot p = \mathbf{0}$).

2. **Identidade de Roy:** Se $v(p, w)$ é diferenciável em $(p, w)$ com $\frac{\partial v}{\partial w} > 0$, a demanda marshalliana é obtida diretamente sem resolver nenhum sistema de Lagrange:
   $$x_i(p, w) = -\frac{\partial v(p, w) / \partial p_i}{\partial v(p, w) / \partial w}, \qquad \forall i = 1, \dots, L$$
   Essa identidade é o motor por trás de sistemas flexíveis de demanda estimados em econometria (como o sistema **AIDS — Almost Ideal Demand System** de Deaton & Muellbauer, 1980, vencedor do Nobel 2015).

3. **Equação de Slutsky:** Diferenciando a identidade $h_i(p, u) = x_i(p, e(p, u))$ em relação a $p_j$ pela regra da cadeia e substituindo $\frac{\partial e}{\partial p_j} = h_j(p, u) = x_j(p, w)$, obtemos a decomposição exata de qualquer resposta observável de demanda a um choque de preço:
   $$\underbrace{\frac{\partial x_i(p, w)}{\partial p_j}}_{\text{Efeito Total}} = \underbrace{\frac{\partial h_i(p, u)}{\partial p_j}}_{\text{Efeito Substituição}} - \underbrace{x_j(p, w)\,\frac{\partial x_i(p, w)}{\partial w}}_{\text{Efeito Renda}}$$

A Equação de Slutsky resolve definitivamente o paradoxo dos **bens de Giffen**: para o preço próprio ($i = j$), o efeito substituição $\frac{\partial h_i}{\partial p_i}$ é **sempre negativo ou nulo**. Se o bem $i$ é **normal** ($\frac{\partial x_i}{\partial w} > 0$), o termo $-x_i \frac{\partial x_i}{\partial w}$ também é negativo — ambos empurram o consumo para baixo quando $p_i$ sobe (Lei da Demanda). Somente quando o bem é **fortemente inferior** ($\frac{\partial x_i}{\partial w} < 0$) e representa uma **parcela substancial do orçamento** ($s_i = \frac{p_i x_i}{w}$ grande, como o arroz ou o trigo em famílias em pobreza extrema — empiricamente documentado por Jensen & Miller, 2008, na China!) pode o efeito renda positivo superar em módulo o efeito substituição negativo, produzindo $\frac{\partial x_i}{\partial p_i} > 0$ (curva de demanda positivamente inclinada). Note ainda que, na forma de elasticidades, a equação de Slutsky reescreve-se elegantemente como:
$$\varepsilon_{ij} = \varepsilon_{ij}^{h} - s_j \eta_i$$
onde $\varepsilon_{ij}$ é a elasticidade-preço marshalliana, $\varepsilon_{ij}^h$ é a elasticidade-preço hicksiana (compensada), $s_j = p_j x_j / w$ é a participação do bem $j$ no orçamento e $\eta_i = \frac{\partial x_i}{\partial w}\frac{w}{x_i}$ é a elasticidade-renda do bem $i$.

#### Medidas Exatas de Bem-Estar: Variação Compensadora ($\text{CV}$), Variação Equivalente ($\text{EV}$) e Excedente do Consumidor ($\Delta \text{CS}$)

Quando um imposto, uma tarifa aduaneira ou uma fusão empresarial eleva o vetor de preços de $p^0$ para $p^1$ (mantendo a renda $w$ fixa, com utilidades $u^0 = v(p^0, w) > u^1 = v(p^1, w)$), quanto o consumidor perdeu em termos monetários? A medida popular de livros introdutórios — a área à esquerda da curva de demanda marshalliana, $\Delta \text{CS} = -\int_{p_1^0}^{p_1^1} x_1(p_1, p_{-1}^0, w)\,dp_1$ — sofre de um defeito técnico grave quando múltiplos preços mudam simultaneamente (**dependência de caminho** na integral de linha, exceto sob utilidade quase-linear!).

A dualidade fornece duas métricas monetárias exatas e livres de dependência de caminho, baseadas diretamente na função dispêndio (Hicks, 1943); adotamos aqui a convenção de **perda monetária positiva** diante de um aumento de preço $p^1 = (p_1^1, p_{-1}^0)$ com $p_1^1 > p_1^0$ (correspondente a $-\text{CV}_{\text{MWG}}$ e $-\text{EV}_{\text{MWG}}$):
- **Variação Compensadora ($\text{CV}$):** A transferência monetária necessária *após* a mudança de preços (sob $p^1$) para restaurar o consumidor à sua utilidade original $u^0$:
  $$\text{CV} = e(p^1, u^0) - e(p^0, u^0) = e(p^1, u^0) - w = \int_{p_1^0}^{p_1^1} h_1(p_1, p_{-1}^0, u^0)\,dp_1$$
- **Variação Equivalente ($\text{EV}$):** A quantia monetária que o consumidor aceitaria perder *antes* da mudança de preços (sob $p^0$) para evitar o aumento e ficar igualmente mal quanto em $u^1$ (usando $w = e(p^1, u^1)$):
  $$\text{EV} = e(p^0, u^0) - e(p^0, u^1) = w - e(p^0, u^1) = e(p^1, u^1) - e(p^0, u^1) = \int_{p_1^0}^{p_1^1} h_1(p_1, p_{-1}^0, u^1)\,dp_1$$

Como para um **bem normal** a demanda hicksiana em $u^0$ está estritamente à direita da marshalliana (para $p_1 > p_1^0$), que por sua vez está à direita da hicksiana em $u^1$, estabelece-se a célebre **desigualdade de bem-estar para um aumento de preço de um bem normal**:
$$\text{EV} < |\Delta \text{CS}| < \text{CV}$$
Para bens quase-lineares (efeito renda nulo, $\frac{\partial x_1}{\partial w} = 0$), as três medidas coincidem exatamente ($\text{EV} = |\Delta \text{CS}| = \text{CV}$). Em nosso Módulo 1 do laboratório Python (com preferências CES $\sigma = 2$, $w = \text{R\$ } 1.000$ e choque de $+25\%$ em $p_1$), essa desigualdade é confirmada numericamente ao centavo: $\text{EV} = \text{R\$ } 80{,}20 < |\Delta \text{CS}| = \text{R\$ } 83{,}60 < \text{CV} = \text{R\$ } 87{,}19$. Na avaliação de políticas públicas e processos antitruste, **$\text{EV}$ possui uma vantagem lógica decisiva** sobre $\text{CV}$ ao ranquear múltiplas políticas alternativas ($p^1$ vs. $p^2$): como usa sempre a base de preços constante $p^0$, $\text{EV}$ constitui uma verdadeira função utilidade monetária (*money-metric utility*) imune a reversões de ranking (paradoxo de Boadway).

#### Dissecação Profunda da Intuição Dual: Por que $e(p, u)$ é Côncava e $v(p, w)$ é Quase-Convexa?
Muitos estudantes decoram as propriedades da dualidade sem absorver seu mecanismo econômico. Imagine um consumidor que compra mensalmente uma cesta fixa $\bar{x} = h(p^0, u^0)$ ao custo $p^0 \cdot \bar{x} = e(p^0, u^0)$. Se o preço do bem 1 sobe de $p_1^0$ para $p_1^1$, o custo de **continuar comprando a cesta congelada** cresce em linha reta: $L(p_1) = p_1 \bar{x}_1 + p_2^0 \bar{x}_2$. Mas um agente racional **não congela sua cesta**: ele substitui o bem encarecido (ex.: carne bovina) por alternativas relativamente mais baratas (ex.: frango ou peixe), atingindo a mesma curva de indiferença $u^0$ gastando **menos** que a reta tangente $L(p_1)$. Geometricamente, uma função que permanece sempre abaixo de todas as suas retas tangentes é exatamente a definição de **concavidade**! Assim, a curvatura côncava de $e(p, u)$ em $p$ é a própria medida matemática do poder de substituição do consumidor — e é exatamente por isso que sua matriz Hessiana $D_p^2 e(p, u) = S(p, u)$ é semidefinida negativa.

Simetricamente, na utilidade indireta $v(p, w)$, se os preços oscilam entre dois vetores extremos $p^A$ e $p^B$ que proporcionam a mesma utilidade $u$, um vetor intermediário $\bar{p} = \frac{1}{2}p^A + \frac{1}{2}p^B$ tende a ser **pior** que os extremos (conjuntos de contorno inferior convexos, ou seja, quase-convexidade em $p$): nos extremos, há sempre um bem muito barato no qual o consumidor pode concentrar compras, ao passo que nos preços intermediários "médios" desaparece a barganha relativa!

#### Exemplo Resolvido em Detalhe 0.1 — Decomposição de Slutsky, $\text{CV}$ vs. $\text{EV}$ e Mecanismo de Giffen
Considere um consumidor com preferências Cobb–Douglas simétricas $u(x_1, x_2) = x_1^{1/2} x_2^{1/2}$, renda mensal $w = \text{R\$ } 400{,}00$ e preços iniciais $p^0 = (p_1^0, p_2^0) = (\text{R\$ } 4{,}00;\; \text{R\$ } 4{,}00)$. Suponha que uma quebra de safra eleve o preço do bem 1 em $+125\%$, passando o vetor de preços para $p^1 = (\text{R\$ } 9{,}00;\; \text{R\$ } 4{,}00)$.

**Passo 1 — Cesta inicial ($x^0$) e cesta final ($x^1$) via problema primal:**
Para $u(x_1, x_2) = x_1^{1/2} x_2^{1/2}$, a condição de tangência $\text{TMS}_{12} = \frac{x_2}{x_1} = \frac{p_1}{p_2}$ combinada à restrição orçamentária $p_1 x_1 + p_2 x_2 = w$ gera as demandas marshallianas $x_1(p, w) = \frac{w}{2 p_1}$ e $x_2(p, w) = \frac{w}{2 p_2}$ (o consumidor aloca exatamente $50\%$ da renda em cada bem). Logo:
- Sob $p^0 = (4, 4)$: $x_1^0 = \frac{400}{2(4)} = 50{,}00$ unidades e $x_2^0 = \frac{400}{2(4)} = 50{,}00$ unidades, alcançando utilidade inicial $u^0 = (50)^{1/2}(50)^{1/2} = 50{,}00$.
- Sob $p^1 = (9, 4)$: $x_1^1 = \frac{400}{2(9)} = \frac{200}{9} \approx 22{,}22$ unidades e $x_2^1 = \frac{400}{2(4)} = 50{,}00$ unidades, caindo a utilidade para $u^1 = \left(\frac{200}{9}\right)^{1/2}(50)^{1/2} = \sqrt{\frac{10.000}{9}} = \frac{100}{3} \approx 33{,}33$.
- O **Efeito Total** do choque de preço sobre o bem 1 é $\Delta x_1^{\text{Total}} = x_1^1 - x_1^0 = 22{,}22 - 50{,}00 = \mathbf{-27{,}78\text{ unidades}}$.

**Passo 2 — Problema dual: função dispêndio $e(p, u)$ e demanda hicksiana intermediária $h(p^1, u^0)$:**
No problema dual $\min p_1 x_1 + p_2 x_2$ sujeito a $x_1^{1/2} x_2^{1/2} = u$, a tangência ainda exige $x_2 = \frac{p_1}{p_2} x_1$. Substituindo na restrição de utilidade: $x_1^{1/2} \left(\frac{p_1}{p_2} x_1\right)^{1/2} = u \implies x_1 \sqrt{\frac{p_1}{p_2}} = u$. Obtemos assim as demandas hicksianas e a função dispêndio em forma fechada:
$$h_1(p, u) = u\sqrt{\frac{p_2}{p_1}}, \qquad h_2(p, u) = u\sqrt{\frac{p_1}{p_2}}, \qquad e(p, u) = p_1 h_1 + p_2 h_2 = 2\sqrt{p_1 p_2}\,u$$
Verificação imediata do Lema de Shephard: $\frac{\partial e}{\partial p_1} = 2\sqrt{p_2}\,u \cdot \frac{1}{2\sqrt{p_1}} = u\sqrt{\frac{p_2}{p_1}} = h_1(p, u)$, e $e(p^0, u^0) = 2\sqrt{4 \times 4}\cdot 50 = \text{R\$ } 400{,}00 = w$. Avaliando agora na combinação intermediária de Hicks $(p^1, u^0)$ — preços novos, mas poder de compra compensado para manter a utilidade antiga $u^0 = 50$:
$$h_1(p^1, u^0) = 50\sqrt{\frac{4}{9}} = 50 \times \frac{2}{3} = \mathbf{33{,}33\text{ unid.}}, \qquad h_2(p^1, u^0) = 50\sqrt{\frac{9}{4}} = \mathbf{75{,}00\text{ unid.}}$$
$$e(p^1, u^0) = 2\sqrt{9 \times 4}\cdot 50 = 2(6)(50) = \mathbf{\text{R\$ } 600{,}00}$$

**Passo 3 — Decomposição exata de Slutsky–Hicks (Efeito Substituição vs. Efeito Renda):**
- **Efeito Substituição (puro):** $h_1(p^1, u^0) - x_1^0 = 33{,}33 - 50{,}00 = \mathbf{-16{,}67\text{ unidades}}$ ($60{,}0\%$ da queda total). Mesmo se o consumidor recebesse R\$ 200,00 extras de subsídio para manter intacto seu padrão de vida $u^0$, ele reduziria em $16{,}67$ unidades a compra do bem 1 (e aumentaria o bem 2 de $50$ para $75$ unidades) apenas pela mudança de preços relativos!
- **Efeito Renda:** $x_1^1 - h_1(p^1, u^0) = 22{,}22 - 33{,}33 = \mathbf{-11{,}11\text{ unidades}}$ ($40{,}0\%$ da queda total). Como o consumidor na realidade *não* recebe os R\$ 200,00 de compensação, sua renda real encolhe, reduzindo ainda mais a demanda por um bem normal.
- Verificação da soma: $-16{,}67 + (-11{,}11) = -27{,}78 = \Delta x_1^{\text{Total}}$.

**Passo 4 — Cálculo exato das três medidas de bem-estar ($\text{CV}$, $\text{EV}$ e $|\Delta \text{CS}|$):**
- **Variação Compensadora ($\text{CV}$):** $\text{CV} = e(p^1, u^0) - w = 600{,}00 - 400{,}00 = \mathbf{\text{R\$ } 200{,}00}$. (Seriam necessários R\$ 200,00 extras sob os novos preços para restaurar o bem-estar original.)
- **Variação Equivalente ($\text{EV}$):** Como $e(p^0, u^1) = 2\sqrt{4 \times 4}\cdot \frac{100}{3} = 8 \times \frac{100}{3} = \text{R\$ } 266{,}67$, segue $\text{EV} = w - e(p^0, u^1) = 400{,}00 - 266{,}67 = \mathbf{\text{R\$ } 133{,}33}$. (Antes da alta de preços, o consumidor aceitaria perder até R\$ 133,33 de renda para evitar o choque.)
- **Variação do Excedente do Consumidor ($|\Delta \text{CS}|$):** Integrando a curva de demanda marshalliana $x_1(p_1) = \frac{200}{p_1}$ de $p_1 = 4$ até $p_1 = 9$:
$$|\Delta \text{CS}| = \int_{4}^{9} \frac{200}{p_1}\,dp_1 = 200\,\ln\!\left(\frac{9}{4}\right) = 200 \times 0{,}810930 = \mathbf{\text{R\$ } 162{,}19}$$

| Métrica Econômica | Fórmula Avaliada | Resultado Numérico | Interpretação Decisória |
| :--- | :---: | :---: | :--- |
| Cesta Inicial $\to$ Compensada $\to$ Final ($x_1$) | $50{,}00 \to 33{,}33 \to 22{,}22$ | $-16{,}67$ (Subst.) / $-11{,}11$ (Renda) | $60\%$ do ajuste vem de preços relativos; $40\%$ do empobrecimento real |
| Variação Equivalente ($\text{EV}$) | $w - e(p^0, u^1)$ | **R\$ 133,33** | Limite inferior exato da perda; imune ao paradoxo de Boadway |
| Excedente Marshalliano ($|\Delta \text{CS}|$) | $\int_4^9 (200/p_1)\,dp_1$ | **R\$ 162,19** | Aproximação intermediária; depende do caminho em choques múltiplos |
| Variação Compensadora ($\text{CV}$) | $e(p^1, u^0) - w$ | **R\$ 200,00** | Transferência fiscal exata (voucher) necessária após o choque |

Observe a confirmação rigorosa da hierarquia para bens normais sob alta de preço: $\text{EV} = \text{R\$ } 133{,}33 < |\Delta \text{CS}| = \text{R\$ } 162{,}19 < \text{CV} = \text{R\$ } 200{,}00$. Note quão dramática é a diferença entre $\text{EV}$ e $\text{CV}$ ($50\%$ de distância!) quando o bem representa uma parcela grande do orçamento ($s_1 = 50\%$) e o choque de preço é severo ($+125\%$).

**Passo 5 — Contraste com o Bem de Giffen (quando o efeito renda inverte a Lei da Demanda):**
Agora substitua as preferências por um domicílio em subsistência extrema onde o arroz (bem 1) consome $s_1 = 70\%$ da renda, apresenta baixa substituibilidade nutricional ($\varepsilon_{11}^h = -0{,}25$) e é fortemente inferior ($\eta_1 = -0{,}80$: quando a renda sobe, a família troca arroz por proteína animal). Aplicando a equação de Slutsky em elasticidades:
$$\varepsilon_{11} = \varepsilon_{11}^h - s_1 \eta_1 = -0{,}25 - (0{,}70)(-0{,}80) = -0{,}25 + 0{,}56 = \mathbf{+0{,}31 > 0}$$
Quando o preço do arroz sobe $+10\%$, a família fica tão pobre em termos reais que precisa cortar carne e frutas e comprar **$+3{,}1\%$ mais arroz** para sobreviver! O paradoxo se desfaz inteiramente na aritmética de Slutsky: *todo bem de Giffen é obrigatoriamente inferior, mas a maioria dos bens inferiores (ex.: transporte público urbano com $s_1 = 5\%$ e $\eta_1 = -0{,}5$) NÃO é de Giffen porque o peso orçamentário $s_1$ é pequeno demais para vencer o efeito substituição*.

> [!WARNING]
> **Onde 90% dos Analistas Erram na Teoria do Consumidor:**
> 1. **Usar $\Delta \text{CS}$ em reformas tributárias ou choques simultâneos de energia e alimentos:** Quando dois ou mais preços variam juntos e há efeito renda relevante, a integral $\int x\,dp$ produz números **diferentes** conforme a ordem em que você muda $p_1$ e $p_2$. Apenas $\text{EV}$ e $\text{CV}$ são rigorosamente bem-definidas.
> 2. **Confundir o subsídio que compensa utilidade ($\text{CV}$) com o índice de preços de Laspeyres (cesta fixa):** Se o governo reajusta um benefício social pela inflação da cesta fixa original ($\Delta w_{\text{Lasp}} = (p_1^1 - p_1^0)x_1^0 = (9-4)\times 50 = \text{R\$ } 250{,}00$), ele **supercompensa** o consumidor em R\$ 50,00 acima do $\text{CV}$ exato (R\$ 200,00), exatamente porque ignora que o consumidor substitui o bem encarecido (concavidade de $e(p, u)$)!
> 3. **Projetar elasticidades estimadas em pequenos reajustes ($+3\%$) para choques extremos ($+50\%$):** Em funções de demanda realistas (não isoelásticas), a elasticidade e a participação orçamentária $s_i$ variam fortemente ao longo da curva, invalidando extrapolações lineares ingênuas.

---

### 0.1.4 Escolha sob Incerteza: von Neumann–Morgenstern, Arrow–Pratt e Ponte para Finanças

O mundo real de decisões econômicas e financeiras é governado pelo risco: investir em ações, contratar seguros, perfurar um poço de petróleo ou lançar um novo medicamento envolve escolher entre **loterias** — distribuições de probabilidade $L = (p_1, \dots, p_S)$ sobre resultados monetários ou cestas $(z_1, \dots, z_S)$.

#### Teorema da Utilidade Esperada de von Neumann–Morgenstern (vNM, 1944)
Além de completude, transitividade e continuidade sobre o espaço de loterias $\mathcal{L}$, **von Neumann e Morgenstern** introduziram o poderoso **Axioma da Independência**:
$$L \succsim L' \iff \alpha L + (1 - \alpha) L'' \succsim \alpha L' + (1 - \alpha) L'', \qquad \forall \alpha \in (0, 1),\; \forall L'' \in \mathcal{L}$$
Intuitivamente, misturar duas loterias com uma mesma terceira loteria $L''$ nas mesmas proporções não deve inverter a preferência entre elas — o resultado que ocorre no ramo $L''$ é irrelevante para comparar $L$ e $L'$. Sob esses quatro axiomas, existe uma **função utilidade de Bernoulli** $u : Z \to \mathbb{R}$ tal que o agente ordena loterias pelo seu **valor esperado de utilidade**:
$$U(L) = \mathbb{E}_L[u(z)] = \sum_{s=1}^S p_s u(z_s) \qquad \left(\text{ou } \int u(z)\,dF(z) \text{ no caso contínuo}\right)$$
Diferentemente da utilidade ordinal sob certeza, a função $u(\cdot)$ de vNM é **cardinal até transformações afins estritamente crescentes**: $\tilde{u}(z) = a + b\,u(z)$ com $b > 0$ preserva o ordenamento de todas as loterias, mas transformações não lineares (como $u^3$ ou $\ln u$) alteram a curvatura de $u$ e, portanto, alteram a atitude do agente diante do risco!

#### Aversão ao Risco, Equivalente Certo, Prêmio de Risco e Medidas de Arrow–Pratt
Um agente com riqueza inicial $w$ e utilidade de Bernoulli $u \in C^2$ estritamente crescente ($u'(w) > 0$) enfrenta uma loteria monetária de média zero $\tilde{\varepsilon}$ ($\mathbb{E}[\tilde{\varepsilon}] = 0$, $\operatorname{Var}(\tilde{\varepsilon}) = \sigma_\varepsilon^2 > 0$). Pela **Desigualdade de Jensen**, o agente é:
- **Avesso ao risco** se $\mathbb{E}[u(w + \tilde{\varepsilon})] < u(w)$ para toda loteria não degenerada de média zero $\iff$ **$u$ é estritamente côncava** (condição suficiente sob $u \in C^2$: $u''(w) < 0$ em todo o domínio).
- **Neutro ao risco** se $\mathbb{E}[u(w + \tilde{\varepsilon})] = u(w) \iff u$ é afim ($u''(w) = 0$).
- **Propenso ao risco** se $\mathbb{E}[u(w + \tilde{\varepsilon})] > u(w) \iff u$ é estritamente convexa (condição suficiente sob $u \in C^2$: $u''(w) > 0$ em todo o domínio).

Dois conceitos financeiros vitais quantificam o custo monetário da incerteza para um indivíduo específico:
1. **Equivalente Certo ($\text{CE}$):** A quantia determinística que proporciona exatamente a mesma utilidade que a loteria incerta $\tilde{W}$:
   $$u(\text{CE}) = \mathbb{E}[u(\tilde{W})] \implies \text{CE} = u^{-1}\big(\mathbb{E}[u(\tilde{W})]\big)$$
2. **Prêmio de Risco ($\pi$):** O valor máximo que o agente aceita pagar (acima da perda esperada, ou deduzido do retorno esperado) para eliminar completamente a incerteza:
   $$\pi = \mathbb{E}[\tilde{W}] - \text{CE}, \qquad \text{isto é,} \qquad u\big(\mathbb{E}[\tilde{W}] - \pi\big) = \mathbb{E}[u(\tilde{W})]$$

Expandindo $u(w - \pi)$ em Taylor de 1ª ordem e $\mathbb{E}[u(w + \tilde{\varepsilon})]$ em Taylor de 2ª ordem ao redor de $w$ para riscos pequenos ($\mathbb{E}[\tilde{\varepsilon}] = 0$):
$$u(w) - \pi u'(w) \approx u(w) + \frac{1}{2}\sigma_\varepsilon^2 u''(w) \implies \pi(w, \tilde{\varepsilon}) \approx \frac{1}{2}\sigma_\varepsilon^2 \underbrace{\left(-\frac{u''(w)}{u'(w)}\right)}_{r_A(w)}$$
Eis o nascimento dos coeficientes invariantes a transformações afins de **Kenneth Arrow (1965)** e **John Pratt (1964)**:
- **Coeficiente de Aversão Absoluta ao Risco (ARA):** $r_A(w) \equiv -\dfrac{u''(w)}{u'(w)}$ (mede aversão a apostas de tamanho monetário fixo, em reais).
  - A classe **CARA** (*Constant Absolute Risk Aversion*), $u(w) = -e^{-a w}$ ($a > 0$), tem $r_A(w) = a$ constante — o montante em reais alocado no ativo de risco independe da riqueza (usada em modelos de microestrutura e CARA-Normal em finanças).
  - Na realidade empírica, investidores exibem **DARA** (*Decreasing ARA*, $r_A'(w) < 0$): pessoas mais ricas toleram apostas de maior valor absoluto.
- **Coeficiente de Aversão Relativa ao Risco (RRA):** $r_R(w) \equiv -w\dfrac{u''(w)}{u'(w)} = w\,r_A(w)$ (para $w > 0$; mede aversão a apostas proporcionais à riqueza, $\tilde{W} = w(1 + \tilde{r})$, onde o prêmio proporcional é $\frac{\pi}{w} \approx \frac{1}{2}\sigma_r^2 r_R(w)$).
  - A classe **CRRA** (*Constant Relative Risk Aversion* ou isoelástica), $u(w) = \frac{w^{1-\gamma}}{1-\gamma}$ para $\gamma > 0, \gamma \neq 1$ (e $u(w) = \ln w$ no limite $\gamma = 1$, com $w > 0$), tem $r_R(w) = \gamma$ constante e implica a regra canônica de portfólio de **Merton–Samuelson**: a fração ótima da riqueza investida no ativo de risco é constante em relação ao nível de riqueza, $\omega^* = \frac{\mu - r_f}{\gamma \sigma^2}$! Esse resultado é a ponte direta entre a microeconomia da incerteza deste Capítulo 0 e a fronteira eficiente de Markowitz, o CAPM e o *Equity Premium Puzzle* do **Capítulo 5**.

#### Dominância Estocástica de 1ª e 2ª Ordens
Como comparar dois fundos de investimento ou dois projetos com distribuições acumuladas $F(z)$ e $G(z)$ (com médias finitas) sem conhecer a função utilidade exata do cliente?
- **Dominância Estocástica de 1ª Ordem (FOSD):** $F$ domina $G$ em 1ª ordem ($F \succsim_{\text{FOSD}} G$) se $F(z) \le G(z)$ para todo $z$ (estritamente se $F \neq G$). **Teorema:** $F \succsim_{\text{FOSD}} G \iff \mathbb{E}_F[u(z)] \ge \mathbb{E}_G[u(z)]$ para **toda utilidade não decrescente** ($u' \ge 0$), independentemente da atitude frente ao risco (com desigualdade estrita se $u$ for estritamente crescente e $F \neq G$).
- **Dominância Estocástica de 2ª Ordem (SOSD):** $F$ domina $G$ em 2ª ordem ($F \succsim_{\text{SOSD}} G$) se $\int_{-\infty}^x [G(z) - F(z)]\,dz \ge 0$ para todo $x$. **Teorema (Rothschild & Stiglitz, 1970):** $F \succsim_{\text{SOSD}} G \iff \mathbb{E}_F[u(z)] \ge \mathbb{E}_G[u(z)]$ para **toda utilidade não decrescente e côncava** ($u' \ge 0, u'' \le 0$; com desigualdade estrita para $u$ estritamente côncava quando $F \neq G$). Quando $\mathbb{E}_F[z] = \mathbb{E}_G[z]$, $G$ é obtida de $F$ por um **espalhamento preservador de média** (*mean-preserving spread*), isto é, risco puro adicionado sem retorno adicional.

#### A Fronteira Comportamental: Paradoxos de Allais/Ellsberg e Teoria da Perspectiva (Kahneman & Tversky)
A elegância axiomática da utilidade esperada de vNM enfrentou anomalias experimentais sistemáticas:
- **Paradoxo de Allais (1953):** Sujeitos violam o Axioma da Independência devido ao *efeito certeza* (valorizam desproporcionalmente reduzir um risco de $1\%$ para $0\%$ frente a reduzi-lo de $11\%$ para $10\%$).
- **Paradoxo de Ellsberg (1961):** Agentes distinguem **risco** (probabilidades objetivas conhecidas) de **ambiguidade/incerteza Knightiana** (probabilidades desconhecidas), exibindo *aversão à ambiguidade* (formalizada posteriormente por Gilboa & Schmeidler, 1989, via utilidade esperada *maxmin*).
- **Teoria da Perspectiva (*Prospect Theory*, Kahneman & Tversky, 1979 — Nobel 2002):** Substitui riqueza absoluta por **ganhos e perdas relativos a um ponto de referência**, introduzindo uma função valor em forma de "S" — côncava para ganhos, convexa para perdas (busca de risco no domínio das perdas!) e aproximadamente **2 a 2,25 vezes mais íngreme para perdas que para ganhos** (*aversão à perda*, $\lambda \approx 2,25$) — combinada com ponderação não linear de probabilidades $w(p)$ que sobrepondera caudas raras (explicando simultaneamente por que o mesmo indivíduo compra bilhete de loteria e apólice de seguro!). Em finanças, essa estrutura explica o *efeito disposição* (vender ações vencedoras cedo demais e segurar perdedoras) e ajuda a racionalizar prêmios de risco elevados no mercado acionário.

#### Exemplo Resolvido em Detalhe 0.2 — Aversão ao Risco (Arrow–Pratt), Equivalente Certo e Alocação Ótima de Portfólio
Suponha que um investidor possua riqueza líquida inicial $W_0 = \text{R\$ } 100.000{,}00$ e compare duas alternativas de investimento para 1 ano:
- **Ativo Livre de Risco (Renda Fixa):** paga $r_f = +6\%$ certos, gerando riqueza final determinística $W_{\text{RF}} = \text{R\$ } 106.000{,}00$.
- **Portfólio Arriscado (Ações/Venture):** com $50\%$ de probabilidade rende $+40\%$ ($W_{\text{alta}} = \text{R\$ } 140.000{,}00$) e com $50\%$ de probabilidade rende $-20\%$ ($W_{\text{baixa}} = \text{R\$ } 80.000{,}00$).

Calculemos os momentos estatísticos do portfólio arriscado:
$$\mathbb{E}[\tilde{W}] = 0{,}5(140.000) + 0{,}5(80.000) = \mathbf{\text{R\$ } 110.000{,}00} \quad (\mu = +10\%)$$
$$\operatorname{Var}(\tilde{W}) = 0{,}5(30.000)^2 + 0{,}5(-30.000)^2 = 900.000.000 \implies \sigma_W = \text{R\$ } 30.000{,}00 \quad (\sigma_r = 30\%)$$

O portfólio arriscado oferece um prêmio esperado de $+4$ pontos percentuais acima da renda fixa ($\text{R\$ } 4.000{,}00$ a mais em valor esperado). Isso basta para escolhê-lo? Depende criticamente do coeficiente de aversão relativa ao risco $\gamma = r_R(W)$ na classe CRRA! Comparemos dois investidores:

**1. Investidor A — Utilidade Logarítmica ($\gamma = 1$, $u(W) = \ln W$, $r_A(W) = 1/W$):**
- *Utilidade esperada:* $\mathbb{E}[u(\tilde{W})] = 0{,}5\ln(140.000) + 0{,}5\ln(80.000) = \ln\!\left(\sqrt{140.000 \times 80.000}\right) = \ln(105.830{,}05) \approx 11{,}56959$.
- *Equivalente Certo exato:* $\text{CE}_A = e^{11{,}56959} = \sqrt{140.000 \times 80.000} = \mathbf{\text{R\$ } 105.830{,}05}$.
- *Prêmio de Risco exato:* $\pi_A = \mathbb{E}[\tilde{W}] - \text{CE}_A = 110.000{,}00 - 105.830{,}05 = \mathbf{\text{R\$ } 4.169{,}95}$ ($3{,}79\%$ da riqueza esperada).
- *Conferência pela Aproximação de Arrow–Pratt* (avaliada em $\bar{W} = \text{R\$ } 110.000$):
$$\pi_A^{\text{AP}} \approx \frac{1}{2}\,r_A(\bar{W})\,\operatorname{Var}(\tilde{W}) = \frac{1}{2}\left(\frac{1}{110.000}\right)(30.000)^2 = \mathbf{\text{R\$ } 4.090{,}91}$$
(erro de apenas $1{,}9\%$ mesmo para uma volatilidade elevada de $30\%$!).
- *Decisão binária:* Como $\text{CE}_A = \text{R\$ } 105.830{,}05 < W_{\text{RF}} = \text{R\$ } 106.000{,}00$, o Investidor A **rejeita o portfólio $100\%$ arriscado e prefere a Renda Fixa**, pois o ganho esperado extra (R\$ 4.000,00) não cobre o custo psicológico-econômico do risco (R\$ 4.169,95)!

**2. Investidor B — Conservador CRRA ($\gamma = 3$, $u(W) = \frac{W^{1-3}}{1-3} = -\frac{1}{2} W^{-2}$, $r_A(W) = 3/W$):**
- *Utilidade esperada:* $\mathbb{E}[u(\tilde{W})] = -\frac{1}{2}\left[0{,}5(140.000)^{-2} + 0{,}5(80.000)^{-2}\right] = -\frac{1}{2}\big[0{,}5(5{,}10204 \times 10^{-11}) + 0{,}5(1{,}56250 \times 10^{-10})\big] = -\frac{1}{2}(1{,}036352 \times 10^{-10})$.
- *Equivalente Certo exato:* Igualando $-\frac{1}{2}\text{CE}_B^{-2} = -\frac{1}{2}(1{,}036352 \times 10^{-10})$ obtemos $\text{CE}_B = (1{,}036352 \times 10^{-10})^{-1/2} = \mathbf{\text{R\$ } 98.230{,}50}$.
- *Prêmio de Risco exato:* $\pi_B = 110.000{,}00 - 98.230{,}50 = \mathbf{\text{R\$ } 11.769{,}50}$ (aproximação de Arrow–Pratt: $\frac{1}{2}\frac{3}{110.000}(30.000)^2 = \text{R\$ } 12.272{,}73$).
- *Decisão binária:* Como $\text{CE}_B = \text{R\$ } 98.230{,}50 < W_0 = \text{R\$ } 100.000{,}00$, o Investidor B não apenas rejeita o portfólio arriscado em favor da Renda Fixa — ele aceitaria até **pagar R\$ 1.769,50 do próprio bolso** para não ser forçado a carregar essa aposta!

**3. O Pulo do Gato Financeiro — Por que Diversificação Parcial (Merton–Samuelson) Domina a Escolha "Tudo ou Nada":**
Em finanças reais, o investidor não precisa escolher entre $0\%$ ou $100\%$ no ativo de risco; ele pode alocar uma fração $\omega \in [0, 1]$. Aplicando a regra de Merton–Samuelson $\omega^* = \frac{\mu - r_f}{\gamma \sigma_r^2}$ (com $\mu - r_f = 0{,}04$ e $\sigma_r^2 = 0{,}09$):
$$\omega_A^* = \frac{0{,}04}{1 \times 0{,}09} = \mathbf{44{,}4\%}, \qquad \omega_B^* = \frac{0{,}04}{3 \times 0{,}09} = \mathbf{14{,}8\%}$$
Note a lição profunda: **mesmo investidores que rejeitam veementemente uma aposta de $100\%$ em um ativo arriscado com prêmio positivo ($\mu > r_f$) SEMPRE desejam alocar uma fração estritamente positiva $\omega^* > 0$ nele!** O motivo matemático é cristalino: para $\omega$ pequeno, o ganho esperado cresce linearmente em $\omega$ ($\propto \omega(\mu - r_f)$), enquanto o custo do risco cresce apenas **quadraticamente** em $\omega$ ($\propto \frac{1}{2}\gamma \omega^2 \sigma_r^2$ — propriedade chamada de **aversão ao risco de segunda ordem**!). Somente sob *aversão à perda de primeira ordem* (quina na origem da função valor de Kahneman–Tversky, onde o custo de pequenas perdas é linear) um investidor racionalmente decide manter $\omega = 0\%$ em ações — explicando o famoso enigma empírico da **não participação no mercado acionário (*stock market participation puzzle*)**.

> [!WARNING]
> **Onde 90% dos Analistas Erram sob Incerteza (Casos-Limite e Patologias):**
> 1. **Tratar CARA como realista para gestão de patrimônio:** Sob $u(W) = -e^{-aW}$, um bilionário e um assalariado aplicam exatamente o mesmo número de reais (ex.: R\$ 10.000) em bolsa — contradizendo frontalmente a evidência empírica de DARA/CRRA.
> 2. **Confundir o *Paradoxo de Rabin (2000)*:** Matthew Rabin provou que qualquer agente de utilidade esperada que recuse uma aposta $50/50$ de ganhar US\$ 110 ou perder US\$ 100 em todos os níveis de riqueza teria uma concavidade tão absurda que recusaria uma aposta $50/50$ de ganhar US\$ 1 bilhão ou perder US\$ 1.000! Isso demonstra que a utilidade esperada de riqueza total falha em apostas pequenas (onde vigora *narrow framing* e aversão à perda de Kahneman–Tversky), funcionando muito melhor para grandes decisões patrimoniais de longo prazo.
> 3. **Ignorar a não-linearidade da cauda esquerda:** A aproximação de Arrow–Pratt usa apenas média e variância (2º momento), mas sob distribuições assimétricas ou com caudas gordas (*crash risk* em opções vendidas a descoberto ou crédito alavancado), o 3º momento (*skewness* negativa) e o 4º momento (curtose) podem tornar o prêmio de risco real várias vezes superior ao previsto pela fórmula quadrática $\frac{1}{2} r_A \sigma^2$.

---

## 0.2 Teoria da Firma, Produção, Custos, Equilíbrio Geral e Falhas de Mercado

### 0.2.1 Conjuntos de Produção, Funções de Custo e Lucro, Lemas de Shephard e Hotelling

Se o consumidor escolhe cestas para maximizar utilidade, a firma transforma vetores de insumos em produtos sujeita às leis da física e da tecnologia. Seguindo **MWG (Cap. 5)** e **Varian (Caps. 1–6)**, representamos a tecnologia mais geral por um **conjunto de produção** $Y \subset \mathbb{R}^L$, onde coordenadas negativas representam insumos e coordenadas positivas representam produtos. Para uma firma monoproduto usando insumos $z \in \mathbb{R}_+^K$ para produzir $q \ge 0$, a fronteira eficiente é descrita pela **função de produção** $q = f(z)$ e suas curvas de nível — as **isoquantas** $\{z \in \mathbb{R}_+^K : f(z) = q\}$, cuja inclinação define a **Taxa Marginal de Substituição Técnica** ($\text{TMST}_{ij} = \frac{\partial f/\partial z_i}{\partial f/\partial z_j}$).

A estrutura de escala de uma tecnologia classifica-se pelo comportamento de $f(t z)$ para $t > 1$:
- **Retornos Constantes de Escala (CRS):** $f(tz) = t f(z)$ (homogênea de grau 1) $\implies$ custo médio de longo prazo constante; em competição perfeita, lucro econômico zero e tamanho de firma indeterminado.
- **Retornos Crescentes de Escala (IRS):** $f(tz) > t f(z)$ $\implies$ custo médio estritamente decrescente (motor de monopólios naturais, indústrias de rede e software!).
- **Retornos Decrescentes de Escala (DRS):** $f(tz) < t f(z)$ $\implies$ custo médio crescente (frequentemente oriundo de um fator gerencial ou natural fixo omitido).

#### Dualidade na Produção: Função Custo e Função Lucro
1. **Minimização de Custos e Lema de Shephard:** Dados preços de insumos $w \in \mathbb{R}_{++}^K$ e meta atingível de produção $q \ge 0$ (com $f$ contínua):
   $$c(w, q) \equiv \min_{z \in \mathbb{R}_+^K} \; w \cdot z \qquad \text{sujeito a} \qquad f(z) \ge q$$
   A solução $z(w, q)$ é a **demanda condicional de fatores**. Analogamente à função dispêndio do consumidor, $c(w, q)$ é homogênea de grau 1 em $w$, não decrescente em $(w, q)$ e **côncava em $w$**. Pelo **Lema de Shephard** (quando $c$ é diferenciável em $w$):
   $$\frac{\partial c(w, q)}{\partial w_k} = z_k(w, q), \qquad \forall k = 1, \dots, K$$
   Da concavidade de $c(\cdot, q)$ resulta (para $c(\cdot, q) \in C^2$) que a matriz de substituição de insumos $\frac{\partial z_k}{\partial w_m} = \frac{\partial^2 c}{\partial w_k \partial w_m}$ é simétrica e semidefinida negativa ($\frac{\partial z_k}{\partial w_k} \le 0$: jamais existem "insumos de Giffen" na minimização de custos!).

2. **Maximização de Lucro e Lema de Hotelling:** Para uma firma tomadora de preços de produto $p > 0$ e de insumos $w \in \mathbb{R}_{++}^K$ (assumindo tecnologia que garanta máximo finito, como DRS ou capacidade limitada, pois sob IRS ou sob CRS com margem positiva o problema diverge para $+\infty$):
   $$\pi(p, w) \equiv \max_{z \in \mathbb{R}_+^K} \; \big\{p\,f(z) - w \cdot z\big\} = \max_{q \ge 0} \; \big\{p q - c(w, q)\big\}$$
   A função de lucro $\pi(p, w)$ é homogênea de grau 1 em $(p, w)$, não decrescente em $p$, não crescente em $w$ e **convexa em $(p, w)$** (uma firma lucrativa *gosta* de volatilidade de preços relativos porque pode expandir produção quando $p$ sobe e contrair quando $p$ cai — exatamente a lógica de **opções reais** que reencontraremos no Capítulo 4!). Pelo **Lema de Hotelling** (quando $\pi$ é diferenciável):
   $$\frac{\partial \pi(p, w)}{\partial p} = q^*(p, w) \quad (\text{oferta}), \qquad -\frac{\partial \pi(p, w)}{\partial w_k} = z_k^*(p, w) \quad (\text{demanda incondicional de fatores})$$
   A convexidade de $\pi$ garante imediatamente a **Lei da Oferta**: $\frac{\partial q^*}{\partial p} = \frac{\partial^2 \pi}{\partial p^2} \ge 0$ (a curva de oferta competitiva nunca tem inclinação negativa!).

#### Curto vs. Longo Prazo, Custos Irrecuperáveis (*Sunk Costs*), Escala e Escopo
Na estratégia corporativa e na análise regulatória, três distinções de custos separam análises amadoras de diagnósticos rigorosos:
- **Envoltória de Curto e Longo Prazo:** No curto prazo, um subconjunto de fatores $\bar{z}_F$ está fixo, gerando $c_{\text{CP}}(w, q; \bar{z}_F) \ge c_{\text{LP}}(w, q)$ para todo $q$, com tangência exata no nível de produção para o qual $\bar{z}_F$ é ótimo ($c_{\text{LP}}(w, q) = \min_{\bar{z}_F} c_{\text{CP}}(w, q; \bar{z}_F)$). A firma encerra operações (*shutdown*) no curto prazo apenas se a receita não cobrir os **custos variáveis** ($p < \text{CVMe}_{\min}$); no longo prazo, sai do mercado se $p < \text{CMe}_{\min}$.
- **Custos Fixos vs. Custos Irrecuperáveis (*Sunk Costs*):** Um custo fixo (ex.: o aluguel mensal de um avião que pode ser devolvido ou sublocado ao encerrar a rota) é **evitável** caso a firma feche; um custo irrecuperável (ex.: investimento específico em P&D, campanha de marca ou uma ferrovia dedicada sem uso alternativo) já foi incorrido e **não pode ser recuperado** ao sair. *Regra de ouro:* custos irrecuperáveis são irrelevantes para decisões marginais futuras (*sunk cost fallacy*), mas são **centrais como barreiras à entrada e instrumento de comprometimento estratégico** (como veremos em Dixit e Tirole na Seção 0.4.3!).
- **Economias de Escala, Escopo e Subaditividade de Custos (Baumol, Panzar & Willig, 1982):**
  - **Economias de Escala** (monoproduto, para $q > 0$ e $c'(q) > 0$): $S(q) \equiv \frac{\text{CMe}(q)}{\text{CMg}(q)} = \frac{c(q)}{q\,c'(q)} > 1$ (custo médio decrescente).
  - **Economias de Escopo** (multiproduto): produzir conjuntamente o vetor $(q_1, q_2)$ custa menos do que produzi-los em firmas separadas:

$$c(q_1, q_2) < c(q_1, 0) + c(0, q_2) \iff \text{SC} \equiv \frac{c(q_1, 0) + c(0, q_2) - c(q_1, q_2)}{c(q_1, q_2)} > 0$$

  - **Subaditividade de Custos (Definição Formal de Monopólio Natural):** Uma função de custo $c(\mathbf{q})$ é estritamente subaditiva no vetor de demanda de mercado $\mathbf{Q}$ se, para qualquer partição não trivial $\sum_{m=1}^M \mathbf{q}^m = \mathbf{Q}$ ($M \ge 2$), vale $c(\mathbf{Q}) < \sum_{m=1}^M c(\mathbf{q}^m)$. Note um ponto sutil crucial para reguladores de energia, saneamento e telecomunicações: **economias de escala são suficientes, mas não necessárias** para monopólio natural monoproduto (uma firma pode estar no trecho ligeiramente crescente de seu custo médio e ainda assim ser mais barata que duas firmas dividindo o mercado!), e em firmas multiproduto **nem mesmo economias de escala globais garantem subaditividade** sem economias de escopo suficientes!

---

### 0.2.2 Equilíbrio Geral Walrasiano, Teoremas do Bem-Estar e Ativos de Arrow–Debreu

Até aqui analisamos mercados isolados (*equilíbrio parcial* de Alfred Marshall). Mas um choque no preço do petróleo altera simultaneamente custos de transporte, demanda por carros elétricos, salários de engenheiros e taxas de juros. A **Teoria do Equilíbrio Geral**, inaugurada por **Léon Walras (1874)** e axiomatizada por **Kenneth Arrow** (Nobel 1972) e **Gérard Debreu** (Nobel 1983), estuda a determinação simultânea de preços e alocações em todos os $L$ mercados da economia.

#### Caixa de Edgeworth, Eficiência de Pareto e Lei de Walras
Em uma economia de trocas puras com $I$ consumidores (dotações iniciais $\omega_i \in \mathbb{R}_+^L$) e $L$ bens (ou em 2 consumidores $\times$ 2 bens na geométrica **Caixa de Edgeworth**):
- Uma alocação factível $(x_1, \dots, x_I)$ com $\sum_i x_i = \sum_i \omega_i$ é **eficiente no sentido de Pareto** (ou ótima de Pareto) se não existe outra alocação factível que melhore estritamente pelo menos um agente sem piorar nenhum outro. No interior da Caixa de Edgeworth, a eficiência exige tangência entre curvas de indiferença: $\text{TMS}_{12}^A = \text{TMS}_{12}^B$ (a **Curva de Contrato**).
- Um **Equilíbrio Geral Competitivo (Walrasiano)** é um par $(p^*, x^*)$ tal que cada agente maximiza sua utilidade dado $p^*$ e sua renda de dotação $w_i = p^* \cdot \omega_i$, e todos os mercados se equilibram ($\sum_i x_i^* \le \sum_i \omega_i$, com igualdade sempre que $p_\ell^* > 0$).
- Definindo o vetor de **excesso de demanda agregada** $z(p) \equiv \sum_{i=1}^I [x_i(p, p \cdot \omega_i) - \omega_i]$, a soma das restrições orçamentárias individuais (sob LNS) produz a **Lei de Walras**:
  $$p \cdot z(p) \equiv 0, \qquad \forall p \in \mathbb{R}_{++}^L$$
  Duas consequências imediatas: (i) apenas **preços relativos** são determinados (normaliza-se um bem como *numerário*, ex. $p_1 = 1$, pela homogeneidade de grau zero de $z(p)$); e (ii) se $L - 1$ mercados estão em equilíbrio ($z_\ell(p) = 0$ para $\ell = 1, \dots, L-1$), o $L$-ésimo mercado está **automaticamente** em equilíbrio (pois $p_L > 0$)! Pelo **Teorema do Ponto Fixo de Brouwer/Kakutani**, sob continuidade e convexidade estrita (ou preferências convexas), garante-se a **existência** de pelo menos um equilíbrio competitivo $p^*$ (Arrow & Debreu, 1954; McKenzie, 1954). Note, porém, que o **Teorema de Sonnenschein–Mantel–Debreu (1972–1974)** provou um alerta profundo para a macroeconomia: a racionalidade individual **não** impõe disciplina forte sobre a forma da demanda agregada além de homogeneidade, continuidade e Lei de Walras — razão pela qual equilíbrios gerais podem ser múltiplos ou instáveis sem hipóteses adicionais (como substituição bruta ou agente representativo).

#### Os Dois Teoremas Fundamentais da Economia do Bem-Estar
Os dois resultados mais famosos de toda a ciência econômica formalizam (e delimitam cirurgicamente!) a metáfora da "Mão Invisível" de Adam Smith:

1. **Primeiro Teorema Fundamental do Bem-Estar:** Se as preferências satisfazem **não-saciedade local (LNS)** e $(p^*, x^*, y^*)$ é um equilíbrio walrasiano com mercados completos e ausência de externalidades, então a alocação $(x^*, y^*)$ é **eficiente no sentido de Pareto**. Note o espanto técnico: o Primeiro Teorema **nem sequer exige convexidade**! Contudo, nada diz sobre **equidade distributiva** — uma alocação onde um único indivíduo detém 100% da riqueza mundial é perfeitamente eficiente de Pareto.
2. **Segundo Teorema Fundamental do Bem-Estar:** Se preferências e conjuntos de produção são **convexos** (além de continuidade, LNS e a **condição de ponto mais barato** $w_i > \inf_{x \in X_i} p^* \cdot x$ que garante a passagem de quase-equilíbrio a equilíbrio walrasiano), então **qualquer** alocação eficiente de Pareto $(x^*, y^*)$ pode ser alcançada como um equilíbrio competitivo walrasiano mediante **transferências *lump-sum* (montante fixo não distorcivas)** de riqueza inicial entre os agentes, seguidas da operação livre dos mercados! O teorema justifica conceitualmente a separação entre **eficiência** (confiada ao sistema de preços) e **equidade** (confiada a transferências fiscais) — mas sua aplicabilidade prática esbarra exatamente na **assimetria informacional**: como o governo não observa a habilidade inata dos indivíduos, impostos sobre renda ou consumo são inevitavelmente distorcivos (teoria da tributação ótima de Mirrlees, 1971 — Nobel 1996).

#### Ativos de Arrow–Debreu e Mercados Completos: A Ponte Direta para Derivativos (Cap. 5)
A genialidade de **Kenneth Arrow (1953)** e **Gérard Debreu (1959)** foi estender o Equilíbrio Geral para o **tempo e a incerteza** simplesmente indexando cada bem físico pela data $t$ e pelo **estado da natureza** $s \in \{1, \dots, S\}$ ("guarda-chuva em São Paulo amanhã se chover" é um bem econômico distinto de "guarda-chuva em São Paulo amanhã se fizer sol").

Um **Título (ou Ativo) Elementar de Arrow–Debreu** $e_s$ paga exatamente $\text{R\$ } 1,00$ se o estado da natureza $s$ ocorrer e $\text{R\$ } 0,00$ em todos os demais estados, sendo negociado hoje pelo **preço de estado** (*state price*) $q_s > 0$. Um mercado financeiro é dito **completo** quando qualquer vetor de *payoffs* contingentes $(X_1, \dots, X_S) \in \mathbb{R}^S$ pode ser replicado por uma carteira linear dos ativos negociados (o posto da matriz de *payoffs* iguala $S$). Em mercados completos sem arbitragem:
- O preço único de qualquer ativo ou derivativo com *payoff* $X_s$ é:
  $$P_0(X) = \sum_{s=1}^S q_s X_s = \frac{1}{1 + r_f} \sum_{s=1}^S \pi_s^{\mathbb{Q}} X_s = \frac{1}{1 + r_f}\,\mathbb{E}^{\mathbb{Q}}[X]$$
  onde $\frac{1}{1 + r_f} = \sum_{s=1}^S q_s$ é o preço do título livre de risco e $\pi_s^{\mathbb{Q}} \equiv (1 + r_f) q_s$ define a **medida de probabilidade neutra ao risco $\mathbb{Q}$**!
- Em equilíbrio (para $p_s > 0$, sob utilidade esperada intertemporal aditivamente separável com fator de desconto $\beta > 0$ em solução interior), a razão entre o preço de estado e a probabilidade física $p_s$ define o **Fator de Desconto Estocástico (SDF / Núcleo de Precificação)** $m_s = \frac{q_s}{p_s} = \beta \frac{u'(c_s)}{u'(c_0)}$, unificando em uma única equação a microeconomia walrasiana (Capítulo 0), a avaliação de empresas (Capítulo 4) e a fórmula de Black–Scholes–Merton (Capítulo 5)!

---

### 0.2.3 Falhas de Mercado e a Revolução da Economia da Informação

O Primeiro Teorema do Bem-Estar falha sempre que uma de suas hipóteses estruturais é violada: poder de mercado (Seção 0.4), externalidades, bens públicos ou **assimetria informacional**.

#### 1. Externalidades (Pigou vs. Teorema de Coase)
Há uma **externalidade** quando a ação de um agente $A$ (ex.: emissões de $\text{CO}_2$ de uma siderúrgica ou vacinação de um cidadão) afeta diretamente a função de utilidade ou produção de um agente $B$ fora do mecanismo de preços. No equilíbrio descentralizado, o emissor iguala benefício marginal privado a custo marginal privado ($\text{BMg}_P = \text{CMg}_P$), ignorando o dano marginal externo ($\text{DMgE}$), o que gera produção excessiva ($q_{\text{merc}} > q^*$) quando a externalidade é negativa.
- **Solução Pigouviana (Arthur Pigou, 1920):** Aplicar um imposto corretivo por unidade emitida igual ao dano marginal externo no ótimo social: $t^* = \text{DMgE}(q^*)$, internalizando o custo social ($\text{CMg}_S = \text{CMg}_P + t^*$). Uma alternativa equivalente sob certeza (mas distinta sob incerteza de custos vs. benefícios, pelo teorema *Prices vs. Quantities* de Weitzman, 1974) são mercados de licenças negociáveis (*cap-and-trade*).
- **Teorema de Coase (Ronald Coase, 1960 — Nobel 1991):** Se os **direitos de propriedade estiverem claramente definidos** e os **custos de transação forem nulos** (incluindo informação simétrica e capacidade de barganha sem fricções), as partes negociarão privadamente até alcançar a **mesma alocação eficiente de Pareto** $q^*$, independentemente de quem inicialmente detém o direito (o poluidor ou a vítima)! A alocação inicial do direito afeta a **distribuição de riqueza**, mas não a eficiência (a menos de efeitos renda). O verdadeiro ensinamento de Coase não é que "mercados sempre resolvem externalidades", mas sim o oposto: **em um mundo com custos de transação positivos (milhões de afetados, *hold-out*, assimetria informacional), o desenho institucional e jurídico dos direitos de propriedade importa decisivamente**.

#### 2. Bens Públicos, Condição de Samuelson e Problema do Carona (*Free-Rider*)
Bens econômicos classificam-se em dois eixos ortogonais: **rivalidade** (o consumo por um impede o consumo por outro) e **excludabilidade** (é factível impedir quem não paga de consumir). Um **bem público puro** (defesa nacional, farol, pesquisa científica básica, código *open-source*, estabilidade climática) é simultaneamente **não rival** e **não excludável**.
- Como o mesmo nível $G$ é consumido por todos os $I$ indivíduos, o benefício marginal social é a **soma vertical** dos benefícios marginais individuais, gerando a **Condição de Samuelson (1954)**:
  $$\sum_{i=1}^I \text{TMS}_{G, x}^i = \text{TMT}_{G, x} \quad \left(\text{ou } \sum_{i=1}^I \text{BMg}_i(G^*) = \text{CMg}(G^*)\right)$$
- Na provisão privada voluntária, cada agente iguala apenas seu próprio benefício marginal ao custo total ($\text{BMg}_i = \text{CMg}$), gerando **subprovisão crônica** (*problema do carona* ou *free-rider*) que se agrava à medida que $I$ cresce — e que a teoria dos mecanismos (como o mecanismo **Vickrey–Clarke–Groves / VCG** da Seção 0.3.5) busca mitigar!

#### 3. Economia da Informação (Nobel 2001: Akerlof, Spence & Stiglitz; Nobel 2016: Hart & Holmström; Nobel 2007: Hurwicz, Maskin & Myerson)
Quando uma parte da transação possui informação privada que a outra desconhece, o mercado pode entrar em colapso mesmo sob competição perfeita:

- **Seleção Adversa (*Hidden Information* — George Akerlof, 1970, *The Market for Lemons*):** Antes da contratação, o vendedor de um carro usado (ou o proponente de um plano de saúde ou tomador de crédito) conhece sua qualidade $\theta$ (bom ou "abacaxi"/alto risco), mas o comprador observa apenas o preço. Se o preço ofertado refletir a qualidade média, os proprietários de carros bons retiram-se do mercado; a qualidade média cai, o preço cai ainda mais, e o mercado pode **desmoronar completamente (*unraveling*)** até restarem apenas os piores riscos — mesmo quando todo vendedor de carro bom aceitaria um preço menor que a disposição a pagar de todo comprador!
- **Sinalização (*Signaling* — Michael Spence, 1973):** A parte **informada** age primeiro enviando um sinal custoso observável (ex.: diploma universitário, garantia estendida de produto, retenção de *equity* pelo fundador em um IPO). Um **equilíbrio separador** (em que tipos de alta qualidade $\theta_H$ se distinguem de tipos $\theta_L$) existe se, e somente se, valer a **Condição de Cruzamento Único (*Single-Crossing Property*)**: o custo marginal do sinal deve ser estritamente menor para o tipo de alta qualidade ($c_e(e, \theta_H) < c_e(e, \theta_L)$). Sob essa condição, existe um nível de sinalização $e^*$ barato o bastante para $\theta_H$ adotar, mas caro demais para $\theta_L$ imitar — mesmo que o sinal (como educação no modelo extremo de Spence) não adicione nenhuma produtividade direta!
- **Triagem (*Screening* — Rothschild & Stiglitz, 1976):** A parte **desinformada** (ex.: seguradora, banco ou companhia aérea) age primeiro oferecendo um **menu de contratos** desenhado para induzir autosseleção. No mercado de seguros, oferecer cobertura total a preço alto (para alto risco) e cobertura parcial com **franquia/coparticipação** a preço reduzido (para baixo risco) separa os tipos porque indivíduos de baixo risco valorizam menos a cobertura marginal extra. Surpreendentemente, Rothschild e Stiglitz provaram que, em mercados competitivos com assimetria, **pode não existir equilíbrio de Nash em estratégias puras** (se houver muitos baixos riscos, um contrato *pooling* lucrativo quebra o equilíbrio separador, mas logo é "desnatado" — *cream-skimming* — por um rival!).
- **Risco Moral e Teoria Principal–Agente (*Hidden Action* — Mirrlees, Holmström, 1979; Holmström & Milgrom, 1987):** *Após* a assinatura do contrato, o Principal (acionista, seguradora — neutro ao risco) não observa o esforço $a$ do Agente (CEO, segurado), mas apenas um resultado ruidoso $q = a + \varepsilon$ ($\varepsilon \sim \mathcal{N}(0, \sigma^2)$, $\sigma^2 > 0$). Com agente avesso ao risco (CARA, coeficiente $r > 0$) e custo quadrático de esforço $\frac{1}{2} c a^2$ ($c > 0$), um contrato linear de remuneração $w(q) = \alpha + \beta q$ (salário fixo + participação variável $\beta$) enfrenta o **trade-off clássico entre incentivos e seguro**:
  - Salário puramente fixo ($\beta = 0$) provê seguro ótimo ao agente, mas induz esforço zero ($a^* = 0$).
  - Transferir 100% do risco ao agente ($\beta = 1$, *franchising*/venda da firma ao gestor) induz esforço *first-best*, mas impõe um prêmio de risco proibitivo $\frac{1}{2} r \sigma^2$.
  - A intensidade ótima de incentivos de **Holmström–Milgrom** resolve esse dilema em uma fórmula elegante e inesquecível:

$$\beta^* = \frac{1}{1 + r c \sigma^2}$$

  Quanto maior a aversão ao risco ($r$), a curvatura do custo de esforço ($c$) ou o ruído na métrica de desempenho ($\sigma^2$), **menor deve ser a parcela variável** $\beta^*$! Além disso, pelo **Princípio da Informatividade de Holmström (1979)**, qualquer sinal adicional $y$ (ex.: desempenho relativo aos pares do setor — *relative performance evaluation*) deve entrar no contrato **se, e somente se**, contiver informação estatística incremental sobre o esforço $a$ (isto é, se $q$ não for estatística suficiente para $(q, y)$ com respeito a $a$).
- **Desenho de Mecanismos e Princípio da Revelação (Roger Myerson, 1981; Hurwicz & Maskin):** Em vez de analisar um jogo fixo, o **Desenho de Mecanismos** (*engenharia econômica reversa*) pergunta: dada uma meta social ou de lucro (alocação eficiente, receita máxima, provisão de bem público), qual conjunto de regras do jogo implementa o resultado desejado quando os agentes têm tipos privados $\theta_i$? O **Princípio da Revelação** afirma que qualquer equilíbrio alcançável por *qualquer* mecanismo arbitrariamente complexo pode ser replicado por um **mecanismo direto e veraz (*incentive-compatible*)**, no qual os agentes simplesmente reportam seu tipo verdadeiro $\hat{\theta}_i = \theta_i$ sujeitos às restrições de **Compatibilidade de Incentivos (IC)** e **Participação / Racionalidade Individual (IR)**:
  $$U_i(\theta_i \mid \theta_i) \ge U_i(\hat{\theta}_i \mid \theta_i) \quad (\text{IC}), \qquad U_i(\theta_i \mid \theta_i) \ge \bar{u}_i \quad (\text{IR})$$
  Esse teorema extraordinário reduz problemas institucionais intratáveis (leilões ótimos, regulação de monopólios naturais de Laffont–Tirole, precificação não linear de Mussa–Rosen e *matching* de mercados) a problemas bem-definidos de otimização com restrições!

#### Exemplo Resolvido em Detalhe 0.3 — Seleção Adversa e Colapso Passo a Passo (*Unraveling* de Akerlof)
Para dominar a mecânica destrutiva da seleção adversa — a mesma que provoca espirais de morte (*death spirals*) em planos de saúde, crédito *subprime* e emissões secundárias de ações —, resolvamos um mercado competitivo de veículos seminovos com três tipos de qualidade em proporções iguais ($1/3$ cada) e compradores neutros ao risco:

| Tipo do Veículo | Proporção Inicial | Preço de Reserva do Vendedor ($v_S$) | Disposição Máxima do Comprador ($v_B$) | Ganho Social Potencial ($v_B - v_S$) |
| :--- | :---: | :---: | :---: | :---: |
| **Excelente** ($H$) | $1/3$ | R\$ 60.000 | R\$ 72.000 | **+R\$ 12.000** |
| **Médio** ($M$) | $1/3$ | R\$ 40.000 | R\$ 48.000 | **+R\$ 8.000** |
| **Abacaxi / *Lemon*** ($L$) | $1/3$ | R\$ 18.000 | R\$ 24.000 | **+R\$ 6.000** |

Note o ponto dramático inicial: **sob informação simétrica, $100\%$ dos veículos deveriam ser negociados**, gerando um excedente médio de $\frac{12.000 + 8.000 + 6.000}{3} = \text{R\$ } 8.666{,}67$ por veículo! Veja agora o que acontece quando apenas o vendedor conhece o estado real do carro:

- **Rodada 1 (Hipótese: todos os 3 tipos entram no mercado):** Um comprador racional, incapaz de distinguir os carros, calcula o valor esperado da frota ofertada:
  $$P_{\max}^{(1)} = \frac{1}{3}(72.000) + \frac{1}{3}(48.000) + \frac{1}{3}(24.000) = \mathbf{\text{R\$ } 48.000}$$
  Nenhum comprador aceita pagar mais que R\$ 48.000. Mas os proprietários de carros **Excelentes** só vendem acima de $v_S^H = \text{R\$ } 60.000 > 48.000$. Consequentemente, **100% dos carros Excelentes retiram-se do mercado**!
- **Rodada 2 (Restam apenas carros Médios e Abacaxis, $50\%$ cada):** Os compradores antecipam racionalmente que nenhum carro Excelente está à venda e recalculam o valor esperado da frota remanescente:
  $$P_{\max}^{(2)} = \frac{1}{2}(48.000) + \frac{1}{2}(24.000) = \mathbf{\text{R\$ } 36.000}$$
  Agora o teto de preço cai abaixo do preço de reserva dos carros **Médios** ($v_S^M = \text{R\$ } 40.000 > 36.000$). Portanto, **todos os carros Médios também abandonam o mercado**!
- **Rodada 3 (Equilíbrio de Colapso / *Unraveling*):** Restam exclusivamente os **Abacaxis** ($L$), negociados a qualquer preço no intervalo $[\text{R\$ } 18.000;\; \text{R\$ } 24.000]$ (em mercado competitivo de compradores, $P^* = \text{R\$ } 24.000$). Dois terços do mercado foram aniquilados e **R\$ 20.000 em ganhos sociais a cada 3 carros ($76{,}9\%$ do excedente potencial!) evaporaram no ar** — apesar de todos os agentes serem 100% racionais e o mercado ser perfeitamente competitivo!

**Como instituições reais consertam o colapso de Akerlof?**
1. *Certificação independente* (laudo cautelar, auditoria Big Four, rating de crédito): se uma inspeção crível custa R\$ 3.000, o dono do carro Excelente paga R\$ 3.000, prova que seu carro vale R\$ 72.000 e ainda gera ganho líquido de R\$ 9.000!
2. *Sinalização de Spence (garantia estendida):* se o custo esperado de oferecer 1 ano de garantia total é de R\$ 1.500 para um carro Excelente, R\$ 7.000 para um Médio e R\$ 20.000 para um Abacaxi (*single-crossing!*), apenas vendedores de qualidade alta oferecem garantia, separando perfeitamente os tipos.
3. *Obrigatoriedade regulatória (mandato universal em seguros de saúde):* ao impedir que indivíduos saudáveis abandonem o *pool*, o Estado bloqueia a Rodada 1 da espiral de seleção adversa (a lógica microeconômica exata por trás do seguro obrigatório de saúde ou de sistemas universais).

#### Exemplo Resolvido em Detalhe 0.4 — Contrato Principal–Agente sob Risco Moral (Holmström–Milgrom)
Uma empresa (Principal neutro ao risco) contrata um diretor comercial (Agente com utilidade CARA de coeficiente de aversão ao risco $r = 0{,}05$ e salário de reserva $\bar{u} = \text{R\$ } 25{,}00$ mil/mês). A receita mensal da divisão é $R = q_0 + q$, onde $q_0 = \text{R\$ } 80{,}00$ mil é a base recorrente independente de esforço e $q = a + \varepsilon$ é a receita incremental (em milhares de reais), com esforço $a \ge 0$, custo quadrático de esforço $C(a) = \frac{1}{2} c a^2$ ($c = 0{,}02$) e choque aleatório de mercado $\varepsilon \sim \mathcal{N}(0, \sigma^2)$ não observável separadamente de $a$. O contrato linear tem a forma $w(q) = \alpha + \beta q$ (salário fixo $\alpha$ + comissão $\beta$ sobre a receita incremental).

**Passo 1 — Problema do Agente (Restrição de Compatibilidade de Incentivos — IC):**
Sob utilidade CARA e ruído gaussiano, maximizar a utilidade esperada equivale exatamente a maximizar o **Equivalente Certo** do Agente:
$$\text{CE}_A(\alpha, \beta, a) = \underbrace{\alpha + \beta a}_{\text{Remuneração Esperada}} - \underbrace{\frac{1}{2} c a^2}_{\text{Custo do Esforço}} - \underbrace{\frac{1}{2} r \beta^2 \sigma^2}_{\text{Prêmio de Risco}}$$
Derivando em relação a $a$: $\frac{\partial \text{CE}_A}{\partial a} = \beta - c a = 0 \implies a^*(\beta) = \frac{\beta}{c} = 50\,\beta$.

**Passo 2 — Problema do Principal (Restrição de Participação — IR e Solução Ótima $\beta^*$):**
O Principal ajusta o fixo $\alpha$ para que a restrição de participação seja satisfeita com igualdade ($\text{CE}_A = \bar{u} = 25$), o que fornece:
$$\alpha^*(\beta) = \bar{u} - \beta a^*(\beta) + \frac{1}{2} c \big[a^*(\beta)\big]^2 + \frac{1}{2} r \beta^2 \sigma^2 = 25 - \frac{\beta^2}{2c} + \frac{1}{2} r \beta^2 \sigma^2$$
Substituindo $\alpha^*(\beta)$ no lucro esperado do Principal $\Pi = q_0 + a^*(\beta) - \big[\alpha^*(\beta) + \beta a^*(\beta)\big]$, obtemos o **excedente total líquido** gerado pelo contrato:
$$\Pi(\beta) = q_0 + \frac{\beta}{c} - \frac{\beta^2}{2c} - \frac{1}{2} r \beta^2 \sigma^2 - \bar{u} = 80 + 50\beta - 25\beta^2(1 + r c \sigma^2) - 25$$
Derivando em relação a $\beta$ e igualando a zero ($\frac{d\Pi}{d\beta} = 50 - 50\beta(1 + r c \sigma^2) = 0$), surge exatamente a fórmula de **Holmström–Milgrom** (com $r c = 0{,}05 \times 0{,}02 = 0{,}001$):
$$\beta^* = \frac{1}{1 + r c \sigma^2} = \frac{1}{1 + 0{,}001\,\sigma^2}$$

**Passo 3 — Estática Comparativa em Três Regimes de Ruído ($\sigma^2$):**
Compare o *benchmark* de esforço perfeitamente observável (*First-Best*: $\sigma^2 = 0$, $\beta^{FB} = 1$, $a^{FB} = 50$, lucro $= \text{R\$ } 80{,}00$ mil) com três ambientes reais de mensuração de desempenho:

| Regime de Mensuração | Variância ($\sigma^2$) / Desvio ($\sigma$) | Bônus Ótimo ($\beta^*$) | Esforço ($a^*$) | Fixo Ótimo ($\alpha^*$) | Prêmio de Risco ($\frac{1}{2}r\beta^{*2}\sigma^2$) | Lucro do Principal ($\Pi^*$) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. Baixo Ruído** (SaaS previsível) | $\sigma^2 = 100$ ($\sigma = 10{,}0$) | **$90{,}91\%$** | $45{,}45$ | R\$ 6,41 mil | R\$ 2,07 mil | **R\$ 77,73 mil** |
| **2. Ruído Moderado** (Varejo cíclico) | $\sigma^2 = 1.000$ ($\sigma = 31{,}6$) | **$50{,}00\%$** | $25{,}00$ | R\$ 25,00 mil | R\$ 6,25 mil | **R\$ 67,50 mil** |
| **3. Alto Ruído** (Commodities/Macro) | $\sigma^2 = 5.000$ ($\sigma = 70{,}7$) | **$16{,}67\%$** | $8{,}33$ | R\$ 27,78 mil | R\$ 3,47 mil | **R\$ 59,17 mil** |

**Interpretação Executiva e Casos-Limite ("Onde 90% dos Conselhos Erram"):**
1. **Quanto mais ruidoso o KPI, mais caro fica pagar bônus agressivo:** No Regime 3 ($\sigma^2 = 5.000$), se o Conselho insistisse em um bônus de $90\%$ copiando uma empresa de software, o prêmio de risco exigido pelo executivo explodiria para $\frac{1}{2}(0{,}05)(0{,}90^2)(5.000) = \text{R\$ } 101{,}25$ mil — tornando o lucro do acionista **fortemente negativo**! Por isso o contrato ótimo eleva o salário fixo para R\$ 27,78 mil e comprime o variável para apenas $16{,}67\%$.
2. **Solução prática via Princípio da Informatividade:** Como reduzir $\sigma^2$ no Regime 3? Indexando o bônus ao desempenho **relativo** frente a uma cesta de concorrentes do mesmo setor (*Relative Performance Evaluation — RPE*): subtrair o choque comum de commodities/câmbio derruba $\sigma^2$ de $5.000$ para perto de $500$, elevando $\beta^*$ de $16{,}7\%$ para $66{,}7\%$ e recuperando mais de R\$ 12 mil/mês de lucro!
3. **A Patologia do *Multitasking* (Holmström & Milgrom, 1991):** Quando um executivo (ou professor, ou médico) executa duas tarefas — uma facilmente mensurável (ex.: volume de vendas de curto prazo, nota em prova padronizada) e outra difícil de medir (ex.: qualidade do crédito concedido, reputação da marca, pensamento crítico) —, oferecer bônus altíssimo ($\beta$ alto) apenas sobre a tarefa mensurável induz o agente a **abandonar completamente a tarefa não mensurável** (exatamente o mecanismo por trás das fraudes de contas falsas no Wells Fargo e da originação de hipotecas *subprime* em 2006–2007!). Nesses casos, o contrato ótimo é muitas vezes **$\beta^* \approx 0$ (salário fixo + promoção por carreira)**.

---
## 0.3 Teoria dos Jogos Moderna e Design de Leilões

### 0.3.1 Jogos em Forma Normal, Dominância e Equilíbrio de Nash (Puro e Misto)

Enquanto a teoria walrasiana supõe que cada agente é pequeno demais para afetar preços, o mundo real de negócios, finanças, geopolítica e regulação é feito de **interdependência estratégica**: o melhor movimento de uma empresa depende criticamente do que seus rivais farão — sabendo que seus rivais sabem que ela está pensando nisso. A **Teoria dos Jogos**, consolidada em textos canônicos como **Fudenberg & Tirole (1991)** e **Osborne & Rubinstein (1994)**, fornece a linguagem matemática exata para essas interações.

Um **jogo em forma normal (ou estratégica)** é especificado por uma tripla $\Gamma = \langle \mathcal{N}, \{S_i\}_{i \in \mathcal{N}}, \{u_i\}_{i \in \mathcal{N}} \rangle$, onde $\mathcal{N} = \{1, \dots, N\}$ é o conjunto de jogadores, $S_i$ é o conjunto de estratégias puras do jogador $i$ (com perfil $s = (s_1, \dots, s_N) \in S = \prod_i S_i$ e notação $s_{-i}$ para as estratégias de todos exceto $i$), e $u_i : S \to \mathbb{R}$ é sua função *payoff* (em utilidade vNM).

#### Dominância Estrita e Eliminação Iterada (IESDS)
Uma estratégia $s_i \in S_i$ é **estritamente dominada** por outra estratégia (pura ou mista) $\sigma_i'$ se $u_i(\sigma_i', s_{-i}) > u_i(s_i, s_{-i})$ para **todo** perfil $s_{-i} \in S_{-i}$. Nenhum jogador racional joga uma estratégia estritamente dominada. Se a racionalidade é **conhecimento comum** (*common knowledge*: eu sei que você é racional, você sabe que eu sei que você é racional, *ad infinitum*), podemos aplicar a **Eliminação Iterada de Estratégias Estritamente Dominadas (IESDS)** — cuja ordem de eliminação não altera o conjunto sobrevivente (e coincide com o conceito de **Racionalizabilidade** de Bernheim e Pearce em jogos de dois jogadores). O arquétipo da dominância estrita é o **Dilema dos Prisioneiros**: desviar (*Defect*) domina estritamente cooperar (*Cooperate*) para ambos os jogadores, levando ao resultado único $(D, D)$ que é estritamente dominado no sentido de Pareto por $(C, C)$ — a tensão eterna entre racionalidade individual e eficiência coletiva.

#### Correspondências de Melhor Resposta e Equilíbrio de Nash
A maioria dos jogos econômicos reais não se resolve por dominância. Permita que cada jogador escolha uma **estratégia mista** $\sigma_i \in \Delta(S_i)$ (distribuição de probabilidade sobre suas estratégias puras), com *payoff* esperado $u_i(\sigma_i, \sigma_{-i})$. Definimos a **Correspondência de Melhor Resposta** (*Best-Response Correspondence*) do jogador $i$:
$$BR_i(\sigma_{-i}) \equiv \arg\max_{\sigma_i \in \Delta(S_i)} \; u_i(\sigma_i, \sigma_{-i})$$
Um perfil de estratégias $\sigma^* = (\sigma_1^*, \dots, \sigma_N^*)$ é um **Equilíbrio de Nash (NE)** (John Nash, 1950 — Nobel 1994) se cada jogador joga uma melhor resposta às estratégias de equilíbrio dos demais:
$$\sigma_i^* \in BR_i(\sigma_{-i}^*) \iff u_i(\sigma_i^*, \sigma_{-i}^*) \ge u_i(\sigma_i, \sigma_{-i}^*), \qquad \forall \sigma_i \in \Delta(S_i),\; \forall i \in \mathcal{N}$$
Equivalentemente, $\sigma^*$ é um **ponto fixo** da correspondência combinada $BR(\sigma) = \prod_{i=1}^N BR_i(\sigma_{-i})$. Pelo **Teorema de Existência de Nash (1950)** — provado via **Teorema do Ponto Fixo de Kakutani** (pois o espaço produto $\Sigma = \prod_{i=1}^N \Delta(S_i)$ é não vazio, compacto e convexo, e $BR(\sigma)$ tem valores não vazios, convexos e grafo fechado) — **todo jogo finito possui pelo menos um Equilíbrio de Nash em estratégias mistas**. Em estratégias mistas interiores, vigora o **Princípio da Indiferença**: se o jogador $i$ randomiza com probabilidade positiva entre duas estratégias puras $s_i'$ e $s_i''$, ele precisa ser exatamente indiferente entre ambas dado $\sigma_{-i}^*$ — isto é, **as probabilidades de equilíbrio de um jogador são escolhidas para tornar o rival indiferente**, não para maximizar diretamente seu próprio ganho contra uma ação fixa! Em jogos de soma zero (como *Matching Pennies* ou leilões táticos), o Equilíbrio de Nash coincide com o **Teorema Minimax de von Neumann (1928)**: $\max_{\sigma_1} \min_{\sigma_2} u_1(\sigma_1, \sigma_2) = \min_{\sigma_2} \max_{\sigma_1} u_1(\sigma_1, \sigma_2)$.

#### Exemplo Resolvido em Detalhe 0.5 — Equilíbrio de Nash em Estratégias Mistas (Jogo de Auditoria Fiscal)
Uma das lições mais contraintuitivas da Teoria dos Jogos aparece quando **não existe Equilíbrio de Nash em estratégias puras** — situação ubíqua em auditorias fiscais, fiscalização regulatória, precificação promocional intermitente (*hi-lo pricing* no varejo) e segurança cibernética.

Considere a interação simultânea entre um **Contribuinte** (Jogador 1: *Declarar* ou *Sonegar*) e a **Receita Federal / Fisco** (Jogador 2: *Auditar* ou *Não Auditar*), com os seguintes parâmetros em milhares de reais:
- Imposto devido: $T = \text{R\$ } 100$;
- Multa adicional em caso de flagrante de sonegação: $M = \text{R\$ } 150$ (pagamento total $T + M = \text{R\$ } 250$);
- Custo operacional de realizar uma auditoria fiscal: $c = \text{R\$ } 40$.

Montando a matriz de *payoffs* $(\text{Contribuinte},\; \text{Fisco})$:

| Contribuinte $\backslash$ Fisco | **Auditar** (prob. $p$) | **Não Auditar** (prob. $1 - p$) |
| :--- | :---: | :---: |
| **Declarar** (prob. $1 - q$) | $(-100,\; +60)$ | $(-100,\; +100)$ |
| **Sonegar** (prob. $q$) | $(-250,\; +210)$ | $(0,\; 0)$ |

**Passo 1 — Prova da inexistência de Equilíbrio de Nash em estratégias puras:**
Verificando as melhores respostas célula a célula:
- Se o Fisco audita, o Contribuinte prefere *Declarar* ($-100 > -250$); mas se o Contribuinte declara, o Fisco prefere *Não Auditar* ($100 > 60$); mas se o Fisco não audita, o Contribuinte prefere *Sonegar* ($0 > -100$); e se o Contribuinte sonega, o Fisco prefere *Auditar* ($210 > 0$). O ciclo infinito de melhores respostas prova que não existe equilíbrio puro!

**Passo 2 — Cálculo exato do Equilíbrio de Nash em Estratégias Mistas pelo Princípio da Indiferença:**
- **Probabilidade de auditoria $p^*$ do Fisco** (escolhida para tornar o *Contribuinte* indiferente entre Declarar e Sonegar):
  $$\mathbb{E}[u_1(\text{Declarar})] = \mathbb{E}[u_1(\text{Sonegar})] \iff -100 = (-250)p^* + 0(1 - p^*) \implies p^* = \frac{100}{250} = \frac{T}{T + M} = \mathbf{40{,}0\%}$$
- **Probabilidade de sonegação $q^*$ do Contribuinte** (escolhida para tornar o *Fisco* indiferente entre Auditar e Não Auditar):
  $$\mathbb{E}[u_2(\text{Auditar})] = \mathbb{E}[u_2(\text{Não Auditar})] \iff 60(1 - q^*) + 210 q^* = 100(1 - q^*) + 0\cdot q^*$$
  $$60 + 150 q^* = 100 - 100 q^* \implies 250 q^* = 40 \implies q^* = \frac{40}{250} = \frac{c}{T + M} = \mathbf{16{,}0\%}$$
- **Receita líquida esperada do Fisco no equilíbrio:** $\mathbb{E}[u_2^*] = 100(1 - 0{,}16) = \mathbf{\text{R\$ } 84{,}00\text{ mil}}$ (contra R\$ 100 mil sob conformidade perfeita).

**Passo 3 — Estática Comparativa Contraintuitiva ("Onde 90% dos Gestores Públicos Erram"):**
O que acontece se o governo investir em inteligência de dados e nota fiscal eletrônica, cortando o custo de auditoria $c$ pela metade (de R\$ 40 para R\$ 20)? A intuição ingênua diz: *"o Fisco vai auditar muito mais!"* **Falso!** Olhe as equações de equilíbrio:
1. A frequência de auditorias $p^* = \frac{T}{T + M} = 40\%$ **não depende de $c$ e permanece rigorosamente inalterada** (pois se o Fisco auditasse mais que $40\%$, ninguém sonegaria, fazendo a auditoria voltar a dar prejuízo!).
2. Todo o benefício recai sobre a **taxa de sonegação $q^* = \frac{c}{T + M}$**, que cai pela metade — de **$16\%$ para $8\%$** — elevando a arrecadação líquida de R\$ 84 para R\$ 92 mil!
3. E se o Congresso dobrar a multa de $M = 150$ para $M = 300$ ($T + M = 400$)? Ambos os números caem: a sonegação cai para $q^* = \frac{40}{400} = 10\%$, **e o Fisco audita menos** ($p^* = \frac{100}{400} = 25\%$), economizando custos operacionais de fiscalização! A mesma matemática explica por que grandes redes de supermercados e passagens aéreas variam promoções aleatoriamente (Varian, 1980, *A Model of Sales*): randomizar preços impede que o concorrente dê *undercutting* determinístico todo fim de semana.

---

### 0.3.2 Dinâmica, Credibilidade e Equilíbrio Perfeito em Subjogos ($\text{SPE}$)

Muitas interações econômicas ocorrem **sequencialmente**: uma entrante decide se investe em uma fábrica, e somente depois a incumbente decide se deflagra uma guerra de preços; um banco central anuncia uma meta de inflação antes que sindicatos fixem salários. Tais jogos são descritos em **Forma Extensiva** (árvore de decisão com nós, jogadores ativos, ações, conjuntos de informação e *payoffs* terminais).

O Equilíbrio de Nash em forma normal possui uma fraqueza fatal em jogos dinâmicos: admite **ameaças não críveis** fora do caminho de equilíbrio (*off-equilibrium path*). Considere o clássico **Jogo da Entrada** (Selten): a Entrante escolhe entre *Entrar* ou *Ficar Fora*; se entrar, a Incumbente escolhe entre *Acomodar* (dividindo lucros: $(2, 2)$) ou *Lutar* (guerra de preços ruinosa: $(-1, -1)$); se ficar fora, os *payoffs* são $(0, 5)$. Há **dois** Equilíbrios de Nash:
1. $(\text{Entrar}, \text{Acomodar}) \to (2, 2)$;
2. $(\text{Ficar Fora}, \text{Lutar}) \to (0, 5)$ — tecnicamente um NE porque, se a Entrante fica fora, a Incumbente nunca precisa executar a ameaça de lutar, e se a Entrante acredita na ameaça, prefere ficar fora!

Para eliminar ameaças vazias, **Reinhard Selten (1965, 1975 — Nobel 1994)** definiu o **Equilíbrio Perfeito em Subjogos ($\text{SPE}$)**: um perfil de estratégias $\sigma^*$ é um $\text{SPE}$ se induz um Equilíbrio de Nash em **todos os subjogos próprios** da árvore (inclusive nos subjogos nunca atingidos no equilíbrio!). Em jogos finitos de informação perfeita, o $\text{SPE}$ é encontrado por **Indução Retroativa (*Backward Induction*)**: no subjogo após entrada, Acomodar ($2$) domina Lutar ($-1$); prevendo isso, a Entrante entra ($2 > 0$). Logo, $(\text{Entrar}, \text{Acomodar})$ é o único $\text{SPE}$.

> [!IMPORTANT]
> **O Paradoxo do Comprometimento Estratégico (*Burning Bridges* — Thomas Schelling, 1960, Nobel 2005):** Na teoria da decisão individual, restringir o próprio conjunto de escolhas nunca aumenta o bem-estar. Na teoria dos jogos, **eliminar deliberadamente opções futuras pode elevar drasticamente o seu lucro!** Se a Incumbente conseguir *comprometer-se irreversivelmente* antes da decisão da Entrante — por exemplo, instalando capacidade irrecuperável gigantesca (Dixit, 1980), assinando cláusulas contratuais de "cobrimos qualquer oferta da concorrência" (*meet-the-competition*), ou queimando suas próprias pontes como Hernán Cortés em Veracruz —, ela altera os *payoffs* do subjogo futuro, transforma uma ameaça antes não crível em **crível** e dissuade a entrada no novo $\text{SPE}$. A lógica de credibilidade de Selten e Schelling é o fundamento tanto da estratégia competitiva corporativa quanto da independência de Bancos Centrais (Kydland & Prescott, 1977 — Capítulo 2).

#### Exemplo Resolvido em Detalhe 0.6 — Indução Retroativa em Árvore de Entrada ($\text{SPE}$) e Comprometimento Irreversível
Ampliamos agora o Jogo da Entrada de Selten para três estágios sequenciais, demonstrando algebricamente como um investimento irrecuperável converte uma ameaça vazia em dissuasão crível:
- **Estágio 0 (Comprometimento da Incumbente):** A Incumbente decide se **Não Investe** (custo $0$) ou se **Investe em Capacidade Ociosa Irrecuperável** (custo *sunk* $I = 2{,}5$ milhões). Essa capacidade extra reduz o custo marginal de expandir volume em uma eventual guerra de preços, elevando o lucro operacional da Incumbente em caso de guerra de $-1$ para $+3$ milhões (sem alterar o lucro sob monopólio $= 5$ nem sob acomodação $= 2$).
- **Estágio 1 (Decisão da Entrante):** Após observar a escolha do Estágio 0, a Entrante decide entre **Entrar** ou **Ficar Fora**.
- **Estágio 2 (Reação da Incumbente):** Se houver entrada, a Incumbente escolhe entre **Acomodar** ou **Lutar**.

Resolvendo a árvore completa por **Indução Retroativa (*Backward Induction*)** do fim para o começo:

1. **Subjogo A — Ramo em que a Incumbente escolheu *Não Investir* ($I = 0$):**
   - *Estágio 2 (após Entrada):* Incumbente compara lucro de Acomodar ($+2$) vs. Lutar ($-1$). Como $2 > -1$, a única ação sequencialmente racional é **Acomodar**.
   - *Estágio 1:* Prevendo que a Incumbente acomodará, a Entrante compara Entrar ($+2$) vs. Ficar Fora ($0$) e escolhe **Entrar**.
   - *Resultado do Subjogo A:* $(\text{Entrante}, \text{Incumbente}) = (\mathbf{+2{,}0;\; +2{,}0})$.
2. **Subjogo B — Ramo em que a Incumbente escolheu *Investir* ($I = 2{,}5$ já pago e irrecuperável):**
   - *Estágio 2 (após Entrada):* Como o custo $I = 2{,}5$ já foi incorrido nos dois desfechos, a Incumbente compara o resultado líquido de Lutar ($3 - 2{,}5 = +0{,}5$) contra o de Acomodar ($2 - 2{,}5 = -0{,}5$). Agora $+0{,}5 > -0{,}5$: **Lutar tornou-se a escolha estritamente dominante!**
   - *Estágio 1:* A Entrante observa a nova fábrica/capacidade instalada, sabe que a ameaça de guerra de preços agora é **100% crível** e compara Entrar sob guerra ($-1$) contra Ficar Fora ($0$). Logo, a Entrante escolhe **Ficar Fora**!
   - *Resultado do Subjogo B:* $(\text{Entrante}, \text{Incumbente}) = (\mathbf{0{,}0;\; 5 - 2{,}5 = +2{,}5})$.
3. **Decisão Ótima no Estágio 0:** A Incumbente compara seu lucro líquido no Subjogo B ($+2{,}5$) contra o do Subjogo A ($+2{,}0$). Como $2{,}5 > 2{,}0$, o único **Equilíbrio Perfeito em Subjogos ($\text{SPE}$)** é:
   - *Incumbente:* Investe $2{,}5$ no Estágio 0; joga *Lutar* se houver entrada após investir e *Acomodar* se não tiver investido.
   - *Entrante:* Fica Fora se observar investimento; Entra se não observar investimento.

**Interpretação Estratégica:** A Incumbente gastou R\$ 2,5 milhões em capacidade que **jamais chegará a usar em guerra** no caminho de equilíbrio — e, exatamente por esse sacrifício irreversível, elevou seu lucro líquido de R\$ 2,0 para R\$ 2,5 milhões ($+25\%$). Atenção à condição crítica do caso-limite: se o custo do investimento fosse reversível (ex.: aluguel cancelável), a ameaça voltaria a colapsar; e se o custo irrecuperável fosse $I = 3{,}5$ milhões, o lucro líquido cairia para $5 - 3{,}5 = 1{,}5 < 2{,}0$, tornando mais lucrativo **acomodar a entrada** do que gastar demais para dissuadi-la!

---

### 0.3.3 Jogos Repetidos, Teorema Folk ($\delta^*$) e Instabilidade de Cartéis

Se o Dilema dos Prisioneiros jogado uma única vez condena firmas à guerra de preços, por que observamos cooperação duradoura em parcerias comerciais, acordos tácitos em oligopólios e estabilidade de cartéis? Porque a **sombra do futuro** (interação repetida ao longo de horizontes infinitos — ou finitos com probabilidade constante $\delta \in (0, 1)$ de continuação a cada rodada) permite condicionar ações futuras ao histórico passado!

Considere um jogo de estágio $G$ (ex.: duopólio de preços ou Dilema dos Prisioneiros) repetido infinitamente nos períodos $t = 0, 1, 2, \dots$, onde cada firma maximiza o valor presente descontado dos lucros $\sum_{t=0}^\infty \delta^t \pi_i(a^t)$, com fator de desconto $\delta = \frac{1}{1 + r} \in (0, 1)$. Sejam:
- $\pi^M$: lucro por período sob cooperação/cartel;
- $\pi^N$: lucro no Equilíbrio de Nash estático do jogo de estágio ($\pi^N < \pi^M$);
- $\pi^D$: maior lucro de desvio unilateral em um único período contra o acordo colusivo ($\pi^D > \pi^M$).

Sob a célebre estratégia de gatilho implacável (**Grim Trigger**, Friedman, 1971) — *"coopere enquanto ninguém tiver desviado; ao menor desvio, reverta permanentemente ao Equilíbrio de Nash estático $\pi^N$ para sempre"* —, a cooperação constitui um **Equilíbrio Perfeito em Subjogos ($\text{SPE}$)** se, e somente se, o valor presente de cooperar superar o valor presente de desviar hoje e sofrer punição eterna amanhã:
$$\frac{\pi^M}{1 - \delta} \ge \pi^D + \frac{\delta\,\pi^N}{1 - \delta} \iff \delta \ge \delta^* \equiv \frac{\pi^D - \pi^M}{\pi^D - \pi^N}$$

O limiar crítico $\delta^*$ é um dos números mais poderosos da Economia Industrial e do Antitruste:
- Em um **oligopólio simétrico de Bertrand homogêneo com $N$ firmas** (onde $\pi^N = 0$, $\pi^M = \Pi^M / N$ e um desviante que corta o preço em $\varepsilon$ captura todo o mercado, $\pi^D = \Pi^M$), obtemos a fórmula icônica:
  $$\delta^*(N) = \frac{\Pi^M - \Pi^M/N}{\Pi^M - 0} = 1 - \frac{1}{N}$$
  Para $N = 2$, basta $\delta \ge 0{,}50$; para $N = 5$, exige-se $\delta \ge 0{,}80$; para $N = 10$, exige-se $\delta \ge 0{,}90$. **Quanto maior o número de competidores, mais frágil é o cartel** (e quanto mais frequente o ajuste de preços — encurtando o período entre retaliações, o que aproxima $\delta = e^{-r\Delta t}$ de $1$ — mais fácil é sustentar colusão!).
- **Teorema Folk (Aumann & Shapley; Rubinstein; Fudenberg & Maskin, 1986):** Generalizando o *Grim Trigger*, **qualquer** vetor de *payoffs* factível e estritamente individualmente racional (isto é, estritamente superior ao *payoff minmax* de punição severa $v_i^{\text{minmax}}$ de cada jogador) pode ser sustentado como um **Equilíbrio Perfeito em Subjogos** do jogo infinitamente repetido (sob a condição de dimensionalidade plena para $N \ge 3$), desde que os jogadores sejam suficientemente pacientes ($\delta \to 1$)! Na prática de negociação e torneios de estratégia (Robert Axelrod, 1984), estratégias perdoadoras como **Tit-for-Tat** (*olho por olho*: coopera na primeira rodada e depois replica a última ação do rival) superam o *Grim Trigger* em ambientes sujeitos a ruído acidental, pois evitam guerras eternas disparadas por um erro isolado.

#### Punições Ótimas de Abreu e Monitoramento Imperfeito de Green–Porter
O *Grim Trigger* raramente é a punição mais eficiente disponível:
1. **Punições Ótimas (*Stick-and-Carrot* — Dilip Abreu, 1986, 1988):** Em vez de reverter eternamente ao Nash estático, o cartel pode impor uma **punição brutal e temporária** ("bastão": vender abaixo do custo marginal ou inundar o mercado por 1–2 períodos, reduzindo o lucro abaixo de $\pi^N$), condicionada ao retorno subsequente ao preço colusivo ("cenoura") somente se todos — inclusive o punidor — cumprirem a fase punitiva. Isso reduz ainda mais o limiar crítico $\delta^*$ e torna o cartel sustentável sob taxas de juros mais altas.
2. **Guerras de Preços sob Monitoramento Imperfeito (Green & Porter, 1984):** Em mercados reais (como petróleo, frete marítimo ou cimento), uma firma não observa diretamente se um rival deu descontos secretos ou se a queda nas vendas veio de um choque negativo exógeno de demanda. Green e Porter provaram que, sob **monitoramento público imperfeito**, um cartel ótimo usa um **preço-gatilho** (*trigger price*) $\bar{p}$: sempre que o preço de mercado cai abaixo de $\bar{p}$ (mesmo por mero azar macroeconômico!), o cartel entra deliberadamente em uma **guerra de preços temporária de $T$ períodos** para preservar incentivos contra desvios secretos, restaurando o preço alto após $T$ períodos. Eis a explicação rigorosa para o fato empírico de que cartéis reais (como a OPEC e o antigo cartel ferroviário *Joint Executive Committee*) alternam fases longas de paz com guerras de preços episódicas **no próprio caminho de equilíbrio**!

---

### 0.3.4 Jogos com Informação Incompleta: $\text{BNE}$, $\text{PBE}$, Sinalização e Guerra de Atrito

No mundo real, jogadores frequentemente desconhecem os custos, a qualidade, a urgência ou a aversão ao risco de seus adversários (**informação incompleta**). **John Harsanyi (1967–1968 — Nobel 1994)** resolveu o enigma conceitual de "como jogar sem saber as regras dos outros" por meio da **Transformação de Harsanyi**: introduz-se um lance inicial da "Natureza", que sorteia o vetor de **tipos privados** $\theta = (\theta_1, \dots, \theta_N) \in \Theta$ de acordo com uma distribuição comum (*common prior*) $p(\theta)$. Cada jogador observa apenas seu próprio tipo $\theta_i$ e forma crenças condicionais $p(\theta_{-i} \mid \theta_i)$ sobre os rivais.

#### Equilíbrio Bayesiano de Nash ($\text{BNE}$)
Uma estratégia em um jogo bayesiano estático é uma **função do tipo**, $s_i : \Theta_i \to S_i$. Um perfil $s^* = (s_1^*, \dots, s_N^*)$ é um **Equilíbrio Bayesiano de Nash ($\text{BNE}$)** se, para cada jogador $i$ e cada realização de seu tipo $\theta_i \in \Theta_i$, sua ação $s_i^*(\theta_i)$ maximiza sua utilidade esperada condicional às suas crenças sobre $\theta_{-i}$:
$$s_i^*(\theta_i) \in \arg\max_{a_i \in S_i} \; \mathbb{E}_{\theta_{-i}}\Big[\,u_i\big(a_i, s_{-i}^*(\theta_{-i});\, \theta_i, \theta_{-i}\big) \;\Big|\; \theta_i\,\Big]$$
O $\text{BNE}$ é a ferramenta-padrão em leilões selados, oligopólios com custos privados e barganha bilateral (como o famoso **Teorema de Myerson–Satterthwaite, 1983**, que provou ser impossível garantir comércio *ex post* eficiente sob informação privada bilateral sem subsídio externo!).

#### Equilíbrio Bayesiano Perfeito ($\text{PBE}$), Jogos de Sinalização e Critério Intuitivo de Cho–Kreps
Em jogos **dinâmicos** com informação incompleta, um jogador desinformado observa as ações anteriores do jogador informado e **atualiza suas crenças via Regra de Bayes**. O conceito de solução adequado é o **Equilíbrio Bayesiano Perfeito ($\text{PBE}$)** (Fudenberg & Tirole, 1991, Cap. 8), definido por um par $(\sigma^*, \mu)$ — perfil de estratégias $\sigma^*$ e sistema de crenças $\mu$ em cada conjunto de informação — que satisfaz duas exigências:
1. **Racionalidade Sequencial:** Em *todo* conjunto de informação (no caminho ou fora do caminho de equilíbrio), cada jogador escolhe a ação ótima dadas suas crenças $\mu$ naquele nó e as estratégias futuras dos demais.
2. **Consistência Bayesiana:** Em todo conjunto de informação atingido com probabilidade positiva sob $\sigma^*$ (isto é, $\sum_{\theta'} \mathbb{P}(m \mid \theta')\,\mathbb{P}(\theta') > 0$), as crenças $\mu$ são calculadas estritamente pela **Regra de Bayes**:
   $$\mu(\theta \mid m) = \frac{\mathbb{P}(m \mid \theta)\,\mathbb{P}(\theta)}{\sum_{\theta'} \mathbb{P}(m \mid \theta')\,\mathbb{P}(\theta')}$$

O desafio clássico do $\text{PBE}$ está nos conjuntos de informação **fora do caminho de equilíbrio** ($\mathbb{P}(m) = 0$), onde a Regra de Bayes produz $0/0$ e não restringe as crenças $\mu(\cdot \mid m)$! Em jogos de sinalização — como o célebre jogo **Beer–Quiche** de **Cho & Kreps (1987)** (um indivíduo no bar pode ser *Durão* — que prefere cerveja — ou *Fraco* — que prefere quiche — e quer evitar que um valentão o desafie) —, o $\text{PBE}$ admite equilíbrios *pooling* implausíveis (ambos os tipos comem quiche) sustentados pela crença bizarra de que "quem pedir cerveja certamente é Fraco". **Cho e Kreps** introduziram o **Critério Intuitivo**: se existe uma mensagem fora do equilíbrio $m'$ que é estritamente dominada para o tipo Fraco (mesmo sob a melhor reação possível do receptor), mas lucrativa para o tipo Durão caso o receptor o reconheça como Durão, então o receptor *deve* atribuir probabilidade zero ao tipo Fraco após observar $m'$. O Critério Intuitivo elimina imediatamente o equilíbrio *pooling* absurdo em *Beer–Quiche* e seleciona o equilíbrio separador de custo mínimo (o equilíbrio de Riley) na sinalização de Spence!

#### Guerra de Atrito (*War of Attrition*)
Um aplicativo decisivo de jogos dinâmicos bayesianos em estratégia empresarial e finanças é a **Guerra de Atrito** (Maynard Smith; Riley, 1980; Fudenberg & Tirole, 1986): duas firmas competem em um mercado que só comporta um sobrevivente (padrões tecnológicos como Blu-ray vs. HD-DVD, guerras de subsídios entre aplicativos de *delivery* ou corridas de *startups* em *quick-commerce*). Cada firma tem custo privado por período $c_i$ de queimar caixa esperando a rival desistir e capturar o prêmio monopolista $V$. No $\text{BNE}$ simétrico, a firma com maior custo (menor eficiência ou menos caixa) cede primeiro, mas o tempo ótimo de saída $T^*(c_i)$ cresce exponencialmente à medida que $c_i$ cai — e, sob incerteza completa, a soma do caixa queimado por ambas as firmas pode **dissipar quase integralmente (ou até superar!) o valor do monopólio $V$** (a famosa dissipação de rendas de Tullock).

---

### 0.3.5 Teoria dos Leilões e *Market Design* (Vickrey, Myerson, Milgrom & Wilson — Nobel 2020)

Dos títulos públicos do Tesouro Nacional e concessões de rodovias ao espectro 5G e aos **bilhões de leilões por segundo** que decidem qual anúncio aparece na tela do seu smartphone, os **leilões** são a engrenagem mais sofisticada de descoberta de preços da economia moderna.

#### Os Quatro Formatos Padrão e o Teorema da Equivalência de Receitas
Considere $N \ge 2$ licitantes neutros ao risco competindo por um único objeto indivisível no ambiente **IPV (Valores Privados Independentes)**, onde cada licitante $i$ conhece sua valoração privada $v_i \stackrel{\text{i.i.d.}}{\sim} F$ em $[0, \bar{v}]$, com $F$ absolutamente contínua e densidade contínua $f > 0$ em $[0, \bar{v}]$. Quatro formatos dominam a história econômica:
1. **Leilão Inglês (Ascendente Aberto):** O preço sobe continuamente até restar apenas um licitante; estratégia fracamente dominante é permanecer até o preço atingir $v_i$. Vence o maior $v_{(1)}$, pagando o segundo maior valor $v_{(2)}$.
2. **Leilão de Segundo Preço em Envelope Fechado (Vickrey, 1961 — Nobel 1996):** Lances simultâneos; vence o maior lance, pagando o segundo maior lance. É **estrategicamente equivalente ao Leilão Inglês no ambiente IPV**: declarar a verdade ($b_i = v_i$) é estratégia fracamente dominante!
3. **Leilão Holandês (Descendente Aberto):** Um relógio reduz continuamente o preço (como nas flores de Aalsmeer na Holanda) até o primeiro licitante apertar o botão e pagar o preço corrente.
4. **Leilão de Primeiro Preço em Envelope Fechado (FPA):** Lances simultâneos; vence o maior lance, pagando seu próprio lance. É **estrategicamente equivalente ao Leilão Holandês** (mesma informação disponível no momento da decisão!). Aqui, dizer a verdade gera lucro zero; o licitante precisa aplicar um desconto estratégico (*bid shading*) igualando ganho marginal de menor preço à perda marginal na probabilidade de vencer. No $\text{BNE}$ simétrico (para $v_i > 0$, com $b^*(0) = 0$ no limite):
   $$b^*(v_i) = \mathbb{E}\big[\,v_{(1)}^{-i} \;\big|\; v_{(1)}^{-i} < v_i\,\big] = v_i - \frac{\int_0^{v_i} [F(y)]^{N-1}\,dy}{[F(v_i)]^{N-1}}$$
   No caso uniforme $v_i \sim U[0, \bar{v}]$, obtém-se a regra clássica $b^*(v_i) = \frac{N-1}{N}\,v_i$!

Essa convergência de estratégias culmina no monumental **Teorema da Equivalência de Receitas (Vickrey, 1961; Myerson, 1981 — Nobel 2007; Riley & Samuelson, 1981)**:
> *Se os $N$ licitantes são neutros ao risco, têm valores privados independentes e identicamente distribuídos (IPV), então **qualquer mecanismo de leilão** que aloque o objeto ao licitante de maior valoração (eficiência alocativa) e dê pagamento esperado zero ao licitante de menor tipo possível gera **exatamente a mesma receita esperada** para o vendedor!*

Mais profundamente, **Roger Myerson (1981)** caracterizou o **Leilão Ótimo** que maximiza a receita do vendedor (mesmo sacrificando eficiência!) por meio da **Valoração Virtual**:
$$\psi_i(v_i) \equiv v_i - \frac{1 - F_i(v_i)}{f_i(v_i)}$$
O vendedor maximiza receita esperada alocando o objeto ao licitante com maior **valoração virtual positiva** $\psi_i(v_i) > 0$, o que equivale — no caso simétrico regular ($\psi$ estritamente crescente) — a realizar qualquer um dos quatro leilões padrão com um **preço de reserva ótimo** $r^*$ satisfazendo $\psi(r^*) = 0$ (por exemplo, $r^* = 50$ para $U[0, 100]$, independente de $N$!). Quando as hipóteses de Myerson falham, os formatos se separam com impacto bilionário:
- **Aversão ao risco dos licitantes:** O Leilão de **1º Preço** gera **mais receita esperada** que o de 2º Preço (pois licitantes avessos ao risco aumentam seus lances no 1º Preço como "seguro" para não perder o objeto, além de o 1º Preço entregar **menor variância de receita** para o vendedor — como provamos numericamente no Módulo 4 do nosso script Python!).
- **Assimetria entre licitantes:** O leilão ótimo de Myerson dá *handicap* (vantagem) ao licitante mais fraco para acirrar a competição contra o licitante forte (exatamente a lógica de cotas/bônus para pequenos licitantes ou entrantes em leilões públicos!).

#### Valor Comum, Maldição do Vencedor (*Winner's Curse*) e *Linkage Principle* (Milgrom & Weber, 1982)
Em leilões de blocos de petróleo no pré-sal, direitos minerários, aquisições corporativas (M&A) ou letras do Tesouro, o objeto tem um **valor comum verdadeiro** $V$ igual (ou fortemente correlacionado) para todos, mas cada licitante recebe apenas uma estimativa ruidosa $s_i = V + \varepsilon_i$. Se todos dão lances baseados em sua estimativa não condicionada $\mathbb{E}[V \mid s_i]$, quem vence o leilão é justamente quem cometeu o **maior erro otimista de avaliação** ($\max_i s_i$)! O vencedor descobre *ex post* que pagou mais do que o ativo vale — a célebre **Maldição do Vencedor (*Winner's Curse*)**, descoberta inicialmente por engenheiros da indústria petrolífera no Golfo do México (Capen, Clapp & Campbell, 1971) e formalizada por **Paul Milgrom e Robert Wilson (Nobel 2020)**.

Um licitante bayesiano racional condiciona sua estimativa ao evento de vencer: $\mathbb{E}[V \mid S_i = s_i, \max_{j \neq i} S_j < s_i] < \mathbb{E}[V \mid S_i = s_i]$, aplicando um *shading* severo que cresce com o número de concorrentes $N$! E qual formato gera maior receita sob **valores afiliados** (correlação positiva entre sinais)? Pelo **Princípio da Vinculação (*Linkage Principle*)** de **Milgrom & Weber (1982)**, a receita esperada obedece à ordenação estrita:
$$\mathbb{E}[R_{\text{Inglês}}] \ge \mathbb{E}[R_{\text{2º Preço}}] \ge \mathbb{E}[R_{\text{1º Preço}}]$$
Por quê? Porque no leilão aberto ascendente (Inglês), observar quando os rivais desistem **revela informação pública sobre os sinais dos outros**, reduzindo a incerteza da Maldição do Vencedor e encorajando os licitantes remanescentes a dar lances mais agressivos! Pelo mesmo motivo, o vendedor sempre lucra ao **divulgar transparentemente** todos os laudos técnicos públicos (geológicos, contábeis, *data rooms*) que possuir sobre o ativo!

#### Leilões Combinatórios de Espectro e Leilões de Anúncios Digitais ($\text{GSP}$ vs. $\text{VCG}$)
Duas invenções de engenharia econômica da era moderna transformaram setores inteiros:
1. **Leilões Simultâneos de Múltiplas Rodadas (SMRA) e Leilões Combinatórios (CCA — Milgrom & Wilson):** Quando operadoras de telecomunicações disputam dezenas de licenças regionais de espectro 4G/5G com forte **complementaridade** (uma licença em São Paulo vale muito mais junto com Rio de Janeiro e Minas Gerais — o *exposure problem*), vender blocos sequencialmente gera ineficiência catastrófica. O formato **SMRA** (criado por Milgrom, Wilson e McAfee para a FCC em 1994) leiloa todas as licenças simultaneamente em rodadas abertas com regras de atividade, permitindo descoberta de preços e montagem de pacotes coerentes — e evoluiu para o **Leilão de Relógio Combinatório (CCA)**, que aceita lances sobre *pacotes* completos de licenças.
2. **Leilões de Anúncios Patrocinados — $\text{GSP}$ vs. $\text{VCG}$ (Varian, 2007; Edelman, Ostrovsky & Schwarz, 2007):** Como Google, Meta e Amazon monetizam centenas de bilhões de dólares por ano em milissegundos? Suponha $K$ posições (*slots*) de anúncio com taxas de clique decrescentes $\alpha_1 > \alpha_2 > \dots > \alpha_K > \alpha_{K+1} = 0$ e $N > K$ anunciantes com valores por clique $v_1 \ge v_2 \ge \dots \ge v_N$.
   - No mecanismo **VCG (Vickrey–Clarke–Groves)** (usado amplamente pela **Meta/Facebook** em leilões de anúncios), cada vencedor $k$ paga (por impressão, resultando em custo por clique $\text{CPC}_k^{\text{VCG}} = P_k^{\text{VCG}}/\alpha_k$) exatamente a **externalidade monetária** que sua presença impõe aos demais anunciantes deslocados uma posição abaixo:

$$P_k^{\text{VCG}} = \sum_{j=k+1}^{K+1} v_j (\alpha_{j-1} - \alpha_j)$$

   Sob VCG, **dizer a verdade ($b_i = v_i$) é estratégia dominante** e a alocação é 100% eficiente!
   - No leilão **GSP (Generalized Second Price)** (usado historicamente pelo **Google Search Ads**, ponderado pelo *Quality Score* $q_i$ — ranqueando por $\text{Ad Rank}_i = b_i \cdot q_i$!), o vencedor do *slot* $k$ paga por clique o lance do $(k+1)$-ésimo colocado ($b_{k+1}$, ou $b_{k+1} q_{k+1}/q_k$). Ao contrário do que muitos engenheiros imaginaram inicialmente, **GSP NÃO é equivalente a VCG e NÃO tem dizer a verdade como equilíbrio!** Como demonstramos no Módulo 4 do nosso laboratório Python, se todos declararem $b_i = v_i$, o anunciante 1 tem incentivo estrito a reduzir seu lance para cair ao *slot* 2 pagando muito menos por clique! Contudo, **Edelman, Ostrovsky & Schwarz (2007)** e **Hal Varian (2007)** provaram um resultado notável: nos **equilíbrios sem inveja local (*locally envy-free* / simétricos)** do GSP, a alocação permanece eficiente e a receita do vendedor é **sempre maior ou igual à receita do VCG** (sendo a menor receita entre os equilíbrios *envy-free* exatamente igual à receita VCG!). A introdução do *Quality Score* (relevância e CTR esperado) garante que anúncios de baixa qualidade que irritam o usuário paguem mais caro, alinhando receita de curto prazo com retenção de longo prazo da plataforma de busca.

#### Exemplo Resolvido em Detalhe 0.7 — Comparação Conta por Conta: Leilão de Anúncios VCG vs. GSP em 3 *Slots*
Considere uma palavra-chave altamente comercial (ex.: *"seguro auto"*) com **$K = 3$ posições (*slots*)** cujas taxas de clique (*Click-Through Rates*) por impressão são $\alpha_1 = 0{,}12$ ($12\%$), $\alpha_2 = 0{,}08$ ($8\%$), $\alpha_3 = 0{,}04$ ($4\%$) e $\alpha_4 = 0$. Quatro anunciantes com mesmo *Quality Score* ($q_i = 1$) possuem valores privados por clique $v_1 = \text{R\$ } 10{,}00$, $v_2 = \text{R\$ } 8{,}00$, $v_3 = \text{R\$ } 6{,}00$ e $v_4 = \text{R\$ } 4{,}00$.

**1. Mecanismo VCG (estratégia dominante $b_i = v_i$, alocação eficiente $1 \to \text{Slot } 1$, $2 \to \text{Slot } 2$, $3 \to \text{Slot } 3$):**
Cada vencedor paga exatamente o valor perdido pelos demais anunciantes pelo fato de ele ter participado do leilão:
- **Slot 3 (Anunciante 3, $v_3 = 6$):** Se o Anunciante 3 não existisse, o Anunciante 4 subiria de fora ($\alpha_4 = 0$) para o Slot 3 ($\alpha_3 = 0{,}04$).
  $$P_3^{\text{VCG}} = v_4(\alpha_3 - \alpha_4) = 4{,}00 \times (0{,}04 - 0) = \text{R\$ } 0{,}1600/\text{imp.} \implies \text{CPC}_3^{\text{VCG}} = \frac{0{,}1600}{0{,}04} = \mathbf{\text{R\$ } 4{,}00}$$
  Excedente líquido do Anunciante 3: $U_3^{\text{VCG}} = 0{,}04 \times (6{,}00 - 4{,}00) = \text{R\$ } 0{,}0800/\text{imp.}$
- **Slot 2 (Anunciante 2, $v_2 = 8$):** Sem o Anunciante 2, o Anunciante 3 subiria do Slot 3 para o Slot 2 ($\Delta \alpha = 0{,}04$) e o Anunciante 4 subiria de fora para o Slot 3 ($\Delta \alpha = 0{,}04$).
  $$P_2^{\text{VCG}} = v_3(\alpha_2 - \alpha_3) + v_4(\alpha_3 - \alpha_4) = 6{,}00(0{,}04) + 4{,}00(0{,}04) = 0{,}24 + 0{,}16 = \text{R\$ } 0{,}4000/\text{imp.}$$
  $$\text{CPC}_2^{\text{VCG}} = \frac{0{,}4000}{0{,}08} = \mathbf{\text{R\$ } 5{,}00}, \qquad U_2^{\text{VCG}} = 0{,}08 \times (8{,}00 - 5{,}00) = \text{R\$ } 0{,}2400/\text{imp.}$$
- **Slot 1 (Anunciante 1, $v_1 = 10$):** Sem o Anunciante 1, todos abaixo dele subiriam uma posição ($2$ vai $2 \to 1$, $3$ vai $3 \to 2$, $4$ vai $\text{fora} \to 3$).
  $$P_1^{\text{VCG}} = v_2(\alpha_1 - \alpha_2) + v_3(\alpha_2 - \alpha_3) + v_4(\alpha_3 - \alpha_4) = 8{,}00(0{,}04) + 6{,}00(0{,}04) + 4{,}00(0{,}04) = \text{R\$ } 0{,}7200/\text{imp.}$$
  $$\text{CPC}_1^{\text{VCG}} = \frac{0{,}7200}{0{,}12} = \mathbf{\text{R\$ } 6{,}00}, \qquad U_1^{\text{VCG}} = 0{,}12 \times (10{,}00 - 6{,}00) = \text{R\$ } 0{,}4800/\text{imp.}$$
- **Receita Total da Plataforma sob VCG:** $R^{\text{VCG}} = 0{,}7200 + 0{,}4000 + 0{,}1600 = \mathbf{\text{R\$ } 1{,}2800/\text{imp.}}$

**2. Mecanismo GSP sob Lances Ingênuos ($b_i = v_i$) — Prova do Incentivo ao Desvio:**
No GSP, o vencedor do Slot $k$ paga por clique o lance $b_{k+1}$ do colocado logo abaixo. Se todos declararem ingenuamente $b_i = v_i$:
- $\text{CPC}_1 = b_2 = \text{R\$ } 8{,}00$ (pagamento $0{,}12 \times 8 = \text{R\$ } 0{,}9600$); $\text{CPC}_2 = b_3 = \text{R\$ } 6{,}00$ ($0{,}4800$); $\text{CPC}_3 = b_4 = \text{R\$ } 4{,}00$ ($0{,}1600$). Receita aparente $= \text{R\$ } 1{,}6000/\text{imp.}$
- Olhe porém para o excedente do **Anunciante 1** no Slot 1:
  $$U_1(\text{dizer a verdade}) = 0{,}12 \times (10{,}00 - 8{,}00) = \mathbf{\text{R\$ } 0{,}2400/\text{imp.}}$$
- Agora suponha que o Anunciante 1 **reduza seu lance** de R\$ 10,00 para $b_1' = \text{R\$ } 7{,}00$ (ficando abaixo de $b_2 = 8{,}00$ e acima de $b_3 = 6{,}00$). Ele cai para o **Slot 2** ($\alpha_2 = 0{,}08$), mas passa a pagar apenas $b_3 = \text{R\$ } 6{,}00$ por clique! Seu novo excedente salta para:
  $$U_1(\text{desviar para } b_1' = 7{,}00) = 0{,}08 \times (10{,}00 - 6{,}00) = \mathbf{\text{R\$ } 0{,}3200/\text{imp.}} > \text{R\$ } 0{,}2400/\text{imp.}$$
- **Conclusão fatal:** Mentir para baixo aumenta o lucro do Anunciante 1 em **$+33{,}3\%$**! Logo, $b_i = v_i$ **NÃO é Equilíbrio de Nash** no GSP!

**3. Equilíbrio *Locally Envy-Free* (EOS/Varian) do GSP — Onde o Leilão Estabiliza:**
No GSP real, os anunciantes aplicam *bid shading* até que nenhum anunciante $k$ inveje a posição acima nem a posição abaixo. Na fronteira inferior (*Vickrey-equivalent envy-free equilibrium*), o preço por clique do Slot $k$ é fixado recursivamente de baixo para cima de modo que o anunciante $(k+1)$ fique indiferente a trocar de lugar com $k$:
- $b_4^* = v_4 = \text{R\$ } 4{,}00$ ($\text{CPC}_3^{\text{GSP}} = 4{,}00$);
- Indiferença do Anunciante 3 entre Slot 3 e Slot 2: $0{,}04(6 - 4) = 0{,}08(6 - b_3^*) \implies 0{,}08 = 0{,}48 - 0{,}08\,b_3^* \implies b_3^* = \mathbf{\text{R\$ } 5{,}00}$ ($\text{CPC}_2^{\text{GSP}} = 5{,}00$);
- Indiferença do Anunciante 2 entre Slot 2 e Slot 1: $0{,}08(8 - 5) = 0{,}12(8 - b_2^*) \implies 0{,}24 = 0{,}96 - 0{,}12\,b_2^* \implies b_2^* = \mathbf{\text{R\$ } 6{,}00}$ ($\text{CPC}_1^{\text{GSP}} = 6{,}00$).

| Posição (*Slot*) | CTR ($\alpha_k$) | Vencedor ($v_k$) | CPC sob **VCG** | CPC sob **GSP Ingênuo** | CPC sob **GSP Equilíbrio EOS** | Lucro Anunciante (VCG = EOS) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Slot 1** | $12\%$ | Anunc. 1 (R\$ 10) | R\$ 6,00 | R\$ 8,00 *(instável!)* | R\$ 6,00 | R\$ 0,4800 |
| **Slot 2** | $8\%$ | Anunc. 2 (R\$ 8) | R\$ 5,00 | R\$ 6,00 *(instável!)* | R\$ 5,00 | R\$ 0,2400 |
| **Slot 3** | $4\%$ | Anunc. 3 (R\$ 6) | R\$ 4,00 | R\$ 4,00 | R\$ 4,00 | R\$ 0,0800 |
| **Receita / Imp.** | — | — | **R\$ 1,2800** | *R\$ 1,6000 (colapsa)* | **R\$ 1,2800** *(piso EOS)* | — |

Eis a beleza da teoria de *market design*: o VCG atinge receita R\$ 1,2800 sem exigir nenhuma sofisticação estratégica dos anunciantes (basta dizer a verdade!), enquanto o GSP exige *shading* estratégico (razão do mercado bilionário de robôs de *auto-bidding*), mas em equilíbrios *envy-free* superiores (ex.: $b_2^* = 6{,}67$, onde o Anunciante 1 ainda prefere o Slot 1 ao Slot 2: $0{,}12(10 - 6{,}67) = 0{,}40 = 0{,}08(10 - 5)$) consegue gerar receita ainda maior que o VCG!

---
## 0.4 Organização Industrial Clássica e Estratégia Competitiva

### 0.4.1 Poder de Monopólio, Discriminação de Preços, *Bundling* e Bens Duráveis

A **Organização Industrial (IO)** — cuja arquitetura moderna foi codificada na obra monumental de **Jean Tirole (1988)** e atualizada para o século XXI por **Belleflamme & Peitz (2015)** e pelo *Handbook of Industrial Organization* de **Armstrong & Porter (2007)** — investiga como firmas com poder de mercado fixam preços, diferenciam produtos, erguem barreiras à entrada, estruturam cadeias verticais e investem em inovação.

#### Poder de Monopólio, Índice de Lerner e Peso Morto
Um monopolista enfrentando curva de demanda $Q(P)$ com elasticidade-preço $\varepsilon \equiv \frac{dQ}{dP}\frac{P}{Q} < 0$ e custo marginal $c'(Q)$ maximiza $\Pi(Q) = P(Q)Q - C(Q)$ igualando receita marginal a custo marginal ($\text{RMg} = \text{CMg}$), o que produz a equação fundamental da precificação monopolista — o **Índice de Lerner**:
$$L \equiv \frac{P^* - c'(Q^*)}{P^*} = \frac{1}{|\varepsilon|}$$
Note duas consequências imediatas: (i) um monopolista jamais opera na região inelástica da demanda ($|\varepsilon| < 1$), pois ali aumentar o preço eleva a receita e reduz o custo simultaneamente; e (ii) a restrição de quantidade abaixo do nível eficiente ($P = c'$) cria uma transferência de excedente do consumidor para o produtor mais uma perda líquida irrecuperável para a sociedade — o **Peso Morto (*Deadweight Loss*, $\text{DWL}$)** (o triângulo de Harberger), além do potencial desperdício social de recursos na disputa política pelo monopólio (*rent-seeking*, Tullock, 1967).

#### A Taxonomia de Discriminação de Preços (Arthur Pigou, 1920)
Quando uma firma com poder de mercado possui informação sobre disposições a pagar distintas e consegue limitar a **arbitragem** (revenda entre clientes), abandonar o preço linear único eleva drasticamente seus lucros — e, surpreendentemente, pode até **aumentar o bem-estar social total** se expandir a produção!

1. **Discriminação de 1º Grau (Perfeita ou Personalizada):** A firma conhece exatamente a disposição a pagar $v_i$ de cada consumidor e cobra $p_i = v_i$ por cada unidade (ou cobra o custo marginal por unidade mais uma taxa fixa igual a todo o excedente do consumidor). Resultado: a firma captura **100% do excedente social** ($\text{CS} = 0$), mas **o Peso Morto é rigorosamente zero** ($\text{DWL} = 0$, alocação eficiente de Pareto!). Na era da IA e de dados granulares de navegação (*first-party data*), preços dinâmicos individualizados em passagens aéreas, crédito e *e-commerce* aproximam-se cada vez mais desse limite teórico.

2. **Discriminação de 2º Grau (Autosseleção / Precificação Não Linear):** A firma **não observa** qual cliente é de alta ou baixa disposição a pagar, mas oferece um **menu de tarifas ou versões** desenhado segundo o Princípio da Revelação para que os próprios clientes se revelem:
   - **Tarifa em Duas Partes (*Two-Part Tariff*, Oi, 1971):** $T(q) = A + p \cdot q$ (mensalidade fixa $A$ + preço unitário $p$, clássico em clubes, parques da Disney, maquininhas de cartão, assinaturas *SaaS* e *Amazon Prime*). Com consumidores homogêneos, o ótimo é $p^* = c$ (eficiência alocativa!) e $A^* = \text{CS}(c)$ (extrai 100% do excedente!). Com consumidores heterogêneos, a firma eleva $p^* > c$ e reduz $A^*$ para não expulsar os consumidores leves, equilibrando extração de renda dos pesados com participação dos leves.
   - **Versionamento e Menus de Qualidade (Mussa & Rosen, 1978; Maskin & Riley, 1984):** A firma oferece versões de qualidade $s_L < s_H$ (ex.: classe econômica vs. executiva, software *Basic* vs. *Enterprise*, chips intencionalmente desacelerados). Pela restrição de compatibilidade de incentivos (IC) do tipo alto (que não deve se sentir tentado a migrar para a versão barata), emergem os dois resultados universais do desenho de contratos ótimos:
     - **Sem distorção no topo (*No distortion at the top*):** A versão *premium* $s_H^*$ recebe qualidade socialmente eficiente ($\text{BMg}_H = \text{CMg}$), mas o cliente de tipo alto retém uma **renda informacional positiva**;
     - **Distorção para baixo na base (*Damaged Goods*):** A versão básica $s_L^*$ tem sua qualidade **deliberadamente degradada abaixo do eficiente** (ex.: assentos apertados sem reembolso na classe econômica ou remoção de funções baratas em impressoras/software — Deneckere & McAfee, 1996) exatamente para torná-la menos atraente ao tipo alto e reduzir a renda informacional cedida a ele!

3. **Discriminação de 3º Grau (Segmentação por Características Observáveis):** A firma separa clientes por sinais observáveis exógenos (estudante vs. adulto, país/região, horário de pico vs. vale) e aplica a **Regra da Elasticidade Inversa** em cada segmento $k$:
   $$\frac{p_k^* - c}{p_k^*} = \frac{1}{|\varepsilon_k|}$$
   Cobra-se mais caro no mercado mais inelástico (viajantes a negócios de última hora) e mais barato no mercado mais elástico (turistas com antecedência, meia-entrada). **Teorema de Schmalensee (1981) e Varian (1985):** Uma condição **necessária** para que a discriminação de 3º grau eleve o bem-estar social total em relação ao preço uniforme é que ela **aumente a quantidade total vendida** ($\Delta Q > 0$) — o que ocorre sobretudo quando o preço menor abre mercados inteiros que ficariam excluídos sob preço único (como medicamentos em países de baixa renda!).

#### *Bundling* (Empacotamento) e *Tying* (Venda Casada)
Por que a Microsoft vende Word, Excel e PowerPoint juntos no Microsoft 365, ou o *streaming* empacota dezenas de canais? **Adams & Yellen (1976)** e **McAfee, McMillan & Whinston (1989)** mostraram que o **empacotamento (*bundling*) puro** (vender apenas o pacote $A+B$) reduz a dispersão (variância) das valorações dos consumidores — pela **Lei dos Grandes Números** (especialmente forte quando as valorações de $A$ e $B$ têm **correlação negativa**, mas lucrativa mesmo sob independência!) — permitindo ao monopolista extrair muito mais excedente com um único preço de pacote! O **empacotamento misto** (vender o pacote *e* os itens avulsos a preços mais altos) domina quase sempre tanto a venda separada quanto o pacote puro.

Já a **venda casada (*tying*)** — condicionar a compra do bem principal (impressora, máquina de café Nespresso) à compra exclusiva do consumível (cartucho, cápsula) — serve a dois propósitos profundamente distintos sob a ótica antitruste:
- **Medição de Intensidade de Uso (*Metering*):** Cobrar a impressora perto do custo marginal e lucrar nos cartuchos opera como discriminação de 2º grau perfeita (quem imprime mais paga mais), podendo até aumentar o bem-estar.
- **Alavancagem de Poder de Mercado (*Foreclosure* — Whinston, 1990):** Refutando o antigo argumento da Escola de Chicago do "Lucro de Monopólio Único" (*Single Monopoly Profit Theorem*), Whinston provou que, se o mercado secundário tiver economias de escala ou competição imperfeita, a venda casada compromete o monopolista a lutar agressivamente pelo mercado adjacente, **expulsando rivais eficientes** e monopolizando o segundo mercado (argumento central nos casos antitruste *US vs. Microsoft* e *EU vs. Google Android*!).

#### Bens Duráveis e a Conjectura de Coase (1972)
Um monopolista vendendo um **bem durável** (imóveis, máquinas industriais, livros digitais, diamantes) enfrenta um inimigo inesperado: **seu próprio eu futuro**! Após vender aos compradores de alta valoração hoje a um preço elevado $p_1$, o monopolista tem incentivo irresistível amanhã para baixar o preço para $p_2 < p_1$ e capturar os compradores restantes. Antecipando racionalmente esse corte futuro, os compradores de alta valoração **recusam-se a pagar caro hoje** e esperam a liquidação! **Ronald Coase (1972)** conjecturou — e **Stokey (1981)**, **Bulow (1982)** e **Gul, Sonnenschein & Wilson (1986)** provaram formalmente — que, quando o intervalo entre revisões de preço tende a zero ($\Delta t \to 0$), o monopolista de bem durável perde **todo o seu poder de mercado** e o preço colapsa instantaneamente para o **custo marginal** ($p_1 \to c$)!

Como firmas reais escapam da Conjectura de Coase? Por cinco mecanismos clássicos de comprometimento: (1) **Aluguel / *Leasing* / Assinatura *SaaS*** em vez de venda definitiva (Xerox, Adobe Creative Cloud, software em nuvem — o monopolista internaliza a perda de valor da base instalada!); (2) **Garantia de Recompra ou Cláusula de Cliente Mais Favorecido (*Most-Favored Nation*)** (se baixar o preço no futuro, devolve a diferença aos compradores antigos); (3) **Edições Limitadas** com capacidade verificavelmente restrita (Ferrari, Hermès, arte); (4) **Obsolescência Planejada** (reduzir artificialmente a durabilidade física ou de software); e (5) **Efeito de Reputação** em lançamentos recorrentes.

#### Exemplo Resolvido em Detalhe 0.8 — Discriminação de Preços de 2º Grau (Menu de Qualidade Mussa–Rosen)
Uma empresa monopolista de *software* corporativo em nuvem produz versões com nível de qualidade/funcionalidade $s \ge 0$ ao custo unitário quadrático $C(s) = \frac{1}{2} s^2$. O mercado é dividido em duas metades ($50\%$ cada) de tipos não observáveis pela empresa:
- **Clientes Corporativos (Tipo Alto, $\theta_H = 10$):** utilidade líquida $U_H(s, T) = 10 s - T$;
- **Clientes Individuais (Tipo Baixo, $\theta_L = 6$):** utilidade líquida $U_L(s, T) = 6 s - T$.

**Passo 1 — Referência de Informação Completa (1º Grau / *First-Best*):**
Se a empresa pudesse identificar cada cliente perfeitamente, escolheria a qualidade eficiente ($\theta = C'(s) = s$) e cobraria todo o excedente ($T = \theta s$):
- *Corporativo:* $s_H^{FB} = 10$, preço $T_H^{FB} = 10(10) = \text{R\$ } 100{,}00$, custo $= \frac{1}{2}(10)^2 = 50{,}00$, lucro $= \text{R\$ } 50{,}00$.
- *Individual:* $s_L^{FB} = 6$, preço $T_L^{FB} = 6(6) = \text{R\$ } 36{,}00$, custo $= \frac{1}{2}(6)^2 = 18{,}00$, lucro $= \text{R\$ } 18{,}00$.
- Lucro médio esperado por cliente em 1º Grau: $\Pi^{FB} = 0{,}5(50) + 0{,}5(18) = \mathbf{\text{R\$ } 34{,}00}$.

**Passo 2 — Por que o menu de 1º Grau colapsa sob informação assimétrica:**
Se a empresa ofertar o menu $\{(s_H = 10, T_H = 100);\; (s_L = 6, T_L = 36)\}$ sem identificar quem é quem, o cliente Corporativo ($\theta_H = 10$) ganha excedente $0$ no plano *Enterprise* ($10 \times 10 - 100 = 0$), mas ganha **$10(6) - 36 = +\text{R\$ } 24{,}00$** se disfarçando de cliente Individual! Todos migram para o plano barato, destruindo a margem da empresa.

**Passo 3 — Solução do Menu Ótimo de Autosseleção (Mussa–Rosen):**
Pelo Princípio da Revelação, a empresa desenha dois pacotes $(s_L, T_L)$ e $(s_H, T_H)$ satisfazendo as restrições ativas de **Participação do Tipo Baixo ($\text{IR}_L$)** e **Compatibilidade de Incentivos do Tipo Alto ($\text{IC}_H$)**:
- $\text{IR}_L$: $6 s_L - T_L = 0 \implies T_L = 6 s_L$ (tipo baixo fica com excedente zero).
- $\text{IC}_H$: $10 s_H - T_H = 10 s_L - T_L = 10 s_L - 6 s_L = 4 s_L \implies T_H = 10 s_H - 4 s_L$.
Note o termo **$-4 s_L$**: é a **renda informacional** que a empresa precisa ceder ao cliente Corporativo para convencê-lo a não migrar para o plano básico! Quanto *melhor* for a versão básica $s_L$, maior o desconto que a empresa precisa dar na versão *premium*!

Substituindo $T_L$ e $T_H$ no lucro esperado por cliente $\Pi(s_H, s_L)$:
$$\Pi = 0{,}5\!\left(10 s_H - 4 s_L - \frac{1}{2} s_H^2\right) + 0{,}5\!\left(6 s_L - \frac{1}{2} s_L^2\right) = 0{,}5\!\left(10 s_H - \frac{1}{2} s_H^2\right) + 0{,}5\!\left(2 s_L - \frac{1}{2} s_L^2\right)$$
Derivando em relação a $s_H$ e $s_L$ e igualando a zero:
$$\frac{\partial \Pi}{\partial s_H} = 0{,}5(10 - s_H) = 0 \implies s_H^* = \mathbf{10{,}0} \quad (\text{sem distorção no topo!})$$
$$\frac{\partial \Pi}{\partial s_L} = 0{,}5(2 - s_L) = 0 \implies s_L^* = \mathbf{2{,}0} \quad (\text{corte deliberado de } -66{,}7\% \text{ na qualidade básica!})$$

Calculando preços, rendas e lucros no menu ótimo de 2º Grau:
- **Plano Básico:** $s_L^* = 2{,}0$, preço $T_L^* = 6(2) = \text{R\$ } 12{,}00$, custo $= 2{,}00$, lucro $= \text{R\$ } 10{,}00$ (excedente do cliente Individual $= 0$).
- **Plano *Enterprise*:** $s_H^* = 10{,}0$, preço $T_H^* = 10(10) - 4(2) = \mathbf{\text{R\$ } 92{,}00}$, custo $= 50{,}00$, lucro $= \text{R\$ } 42{,}00$ (cliente Corporativo retém **renda informacional de R\$ 8,00**!).
- **Lucro esperado ótimo:** $\Pi^{2\text{º Grau}} = 0{,}5(42) + 0{,}5(10) = \mathbf{\text{R\$ } 26{,}00}$ — superior tanto a atender exclusivamente o topo ($\Pi_{\text{só } H} = 0{,}5 \times 50 = \text{R\$ } 25{,}00$) quanto a oferecer um único plano intermediário!
- **Caso-limite revelador:** O que ocorreria se a fração de clientes Corporativos subisse de $50\%$ para $70\%$? O termo em $s_L$ viraria $0{,}3(6 s_L - \frac{1}{2} s_L^2) - 0{,}7(4 s_L) = -1{,}0 s_L - 0{,}15 s_L^2$, cuja solução ótima seria **$s_L^* = 0$**: a empresa simplesmente **exclui o segmento básico** (estratégia de marcas de ultraluxo!) porque o custo de ceder renda informacional à maioria *premium* supera todo o lucro extraível da minoria popular!

---

### 0.4.2 Oligopólio e Diferenciação de Produtos

Entre os extremos da competição perfeita e do monopólio vive quase toda a economia corporativa moderna: o **oligopólio**, onde poucas firmas grandes interagem estrategicamente.

#### 1. Competição em Preços: Bertrand e o Paradoxo de Bertrand (1883)
Com apenas **duas** firmas vendendo um produto perfeitamente homogêneo, custo marginal constante idêntico $c$ e sem restrição de capacidade, a competição simultânea em preços colapsa imediatamente para o único Equilíbrio de Nash:
$$p_1^* = p_2^* = c, \qquad \pi_1^* = \pi_2^* = 0$$
Se $p_1 \ge p_2 > c$, a firma 1 lucra estritamente ao cortar seu preço para $p_2 - \varepsilon$ e capturar 100% do mercado. Eis o **Paradoxo de Bertrand**: bastam duas firmas para extinguir o poder de mercado!

Na realidade, duopólios frequentemente auferem lucros bilionários porque pelo menos uma das quatro hipóteses de Bertrand é violada:
1. **Restrições de Capacidade (Edgeworth, 1897; Kreps & Scheinkman, 1983):** Se as firmas escolhem primeiro sua **capacidade produtiva** $K_i$ (estágio 1) e depois competem em **preços** (estágio 2, sob racionamento eficiente), **Kreps & Scheinkman (1983)** provaram um teorema extraordinário: **o resultado do jogo de dois estágios Capacidade $\to$ Preço coincide exatamente com o equilíbrio de Cournot!** Isso reabilitou o modelo de Cournot como a representação reduzida correta de indústrias capital-intensivas (aço, semicondutores, aviação, hotelaria, petróleo), onde capacidade se ajusta lentamente e preços se ajustam rapidamente.
2. **Diferenciação de Produtos** (ver abaixo: preços de equilíbrio ficam estritamente acima de $c$).
3. **Interação Repetida** (colusão tácita sob o Teorema Folk, Seção 0.3.3).
4. **Assimetria de Custos** ($c_1 < c_2$): a firma mais eficiente cobra $p_1^* = c_2 - \varepsilon$, captura todo o mercado e aufere lucro positivo $(c_2 - c_1)Q(c_2)$.

#### 2. Competição em Quantidades: Cournot (1838) e a Ponte Exata com o Índice HHI
Com $N$ firmas escolhendo simultaneamente quantidades $q_i$ diante da demanda inversa $P(Q)$ ($Q = \sum_{i=1}^N q_i$, $P'(Q) < 0$) e custos diferenciáveis $C_i(q_i)$, a CPO da firma $i$ em equilíbrio interior ($q_i > 0$) é:
$$P(Q) + q_i P'(Q) = C_i'(q_i) \implies \frac{P - C_i'(q_i)}{P} = \frac{s_i}{|\varepsilon|}$$
onde $s_i = q_i / Q$ é a participação de mercado da firma $i$ e $|\varepsilon| = -\frac{P}{Q\,P'(Q)}$ é o módulo da elasticidade-preço da demanda de mercado. Multiplicando ambos os lados por $s_i$ e somando sobre todas as $N$ firmas, obtemos a **Equação Fundamental de Cournot–HHI** (Cowling & Waterson, 1976):
$$\bar{L} \equiv \sum_{i=1}^N s_i\,\frac{P - C_i'(q_i)}{P} = \frac{\sum_{i=1}^N s_i^2}{|\varepsilon|} = \frac{\text{HHI}}{|\varepsilon|}$$
onde $\text{HHI} = \sum_{i=1}^N s_i^2 \in [1/N, 1]$ (ou multiplicado por $10.000$ na convenção regulatória do DOJ/FTC/CADE, onde $\text{HHI} < 1.500$ indica desconcentração, $1.500$–$2.500$ concentração moderada e $> 2.500$ alta concentração!). Essa equação liga diretamente concentração industrial ($\text{HHI}$) e elasticidade de demanda ao poder de mercado agregado! No caso simétrico linear $P = a - bQ$ com custo $c$, cada firma produz $q_i^* = \frac{a-c}{b(N+1)}$, o preço é $P^* = \frac{a + Nc}{N+1}$ (convergindo suavemente de monopólio em $N=1$ para competição perfeita quando $N \to \infty$), e — como mostramos no Módulo 2 do Python — em $N=2$ o índice de Lerner ($0{,}571429$) iguala exatamente $\text{HHI}/|\varepsilon|$.

#### 3. Liderança Sequencial: Stackelberg (1934)
Se a Firma 1 (Líder) compromete-se com sua quantidade $q_1$ **antes** da Firma 2 (Seguidora), resolvemos por indução retroativa ($\text{SPE}$): a Seguidora joga sua função de reação de Cournot $q_2^*(q_1) = \frac{a - c - b q_1}{2b}$. Prevendo que expandir $q_1$ forçará a rival a contrair $q_2$ (quantidades são **substitutos estratégicos**!), a Líder produz exatamente a quantidade monopolista $q_1^* = \frac{a-c}{2b}$, a Seguidora recua para $q_2^* = \frac{a-c}{4b}$, o preço cai e o lucro da Líder é o **dobro** do lucro da Seguidora ($\pi_L = \frac{(a-c)^2}{8b} > \pi_{\text{Cournot}} > \pi_F = \frac{(a-c)^2}{16b}$): eis a **vantagem do primeiro entrante** (*first-mover advantage*) sob substitutos estratégicos! *Atenção crítica:* se o jogo sequencial for em **preços diferenciados** (**complementos estratégicos**), ocorre exatamente o oposto — **vantagem do segundo entrante** (*second-mover advantage*), pois a líder eleva o preço e a seguidora posiciona-se logo abaixo dela, roubando *market share* com margem quase tão alta!

#### Exemplo Resolvido em Detalhe 0.9 — Comparação Completa no Mesmo Mercado ($P = 120 - Q$, $c = 20$): Bertrand vs. Cournot vs. Stackelberg vs. Monopólio
Para dominar sem hesitação a mecânica algébrica dos quatro grandes regimes de estrutura de mercado, resolvamos todos eles sobre a mesma curva de demanda inversa $P(Q) = 120 - Q$ (intercepto $a = 120$, inclinação $b = 1$) e custo marginal constante simétrico $c = 20$ (logo $a - c = 100$ e custo fixo $= 0$). Em cada regime, calculamos preço ($P^*$), quantidade ($Q^*$), lucro individual e total ($\Pi$), Índice de Lerner ($L$), Excedente do Consumidor ($\text{CS} = \frac{1}{2}(120 - P^*)Q^*$), Peso Morto ($\text{DWL} = \frac{1}{2}(P^* - 20)(100 - Q^*)$) e $\text{HHI}$ (escala $0\text{–}10.000$):

1. **Regime 1 — Bertrand Homogêneo / Competição Perfeita ($N \ge 2$):**
   - A guerra de preços leva imediatamente a $P^* = c = \mathbf{20{,}00}$ e $Q^* = 120 - 20 = \mathbf{100{,}00}$.
   - Lucro: $\Pi^* = \mathbf{0{,}00}$; Lerner: $L = 0\%$; $\text{CS} = \frac{1}{2}(120 - 20)(100) = \mathbf{5.000{,}00}$; $\text{DWL} = \mathbf{0{,}00}$ (eficiência alocativa máxima!).

2. **Regime 2 — Monopólio (ou Cartel Perfeito, $N = 1$):**
   - Receita Total: $RT(Q) = (120 - Q)Q = 120Q - Q^2 \implies \text{RMg}(Q) = 120 - 2Q$.
   - Igualando $\text{RMg} = \text{CMg}$: $120 - 2Q = 20 \implies Q^M = \mathbf{50{,}00}$ e $P^M = 120 - 50 = \mathbf{70{,}00}$.
   - Lucro: $\Pi^M = (70 - 20)(50) = \mathbf{2.500{,}00}$; Lerner: $L = \frac{70 - 20}{70} = \mathbf{71{,}43\%}$ (verificação: $|\varepsilon| = \frac{70}{50} = 1{,}40 \implies 1/|\varepsilon| = 71{,}43\%$); $\text{HHI} = 10.000$.
   - Bem-estar: $\text{CS} = \frac{1}{2}(120 - 70)(50) = \mathbf{1.250{,}00}$; $\text{DWL} = \frac{1}{2}(70 - 20)(100 - 50) = \mathbf{1.250{,}00}$.

3. **Regime 3 — Duopólio Simultâneo de Cournot ($N = 2$):**
   - A Firma 1 maximiza $\pi_1(q_1, q_2) = (120 - q_1 - q_2 - 20)q_1 = (100 - q_2)q_1 - q_1^2$.
   - CPO ($\frac{\partial \pi_1}{\partial q_1} = 0$): $100 - q_2 - 2q_1 = 0 \implies$ **Função de Melhor Resposta:** $q_1^*(q_2) = 50 - 0{,}5\,q_2$ (e por simetria, $q_2^*(q_1) = 50 - 0{,}5\,q_1$). Note a inclinação negativa ($-0{,}5 < 0$): **substitutos estratégicos!**
   - Resolvendo o sistema de interseção das funções de reação ($q_1 = q_2 = q$): $q = 50 - 0{,}5 q \implies 1{,}5 q = 50 \implies q_1^* = q_2^* = \mathbf{33{,}33}$.
   - Quantidade e preço agregados: $Q^* = \mathbf{66{,}67}$ e $P^* = 120 - 66{,}67 = \mathbf{53{,}33}$.
   - Lucros: $\pi_1^* = \pi_2^* = (53{,}33 - 20)(33{,}33) = \mathbf{1.111{,}11}$ ($\Pi_{\text{tot}} = \mathbf{2.222{,}22}$).
   - Verificação da Identidade de Cournot–HHI: $s_1 = s_2 = 0{,}50 \implies \text{HHI} = 0{,}50^2 + 0{,}50^2 = 0{,}50$ ($5.000$ pontos); $|\varepsilon| = \frac{53{,}33}{66{,}67} = 0{,}80$; logo $L = \frac{53{,}33 - 20}{53{,}33} = \mathbf{62{,}50\%} = \frac{0{,}50}{0{,}80} = \frac{\text{HHI}}{|\varepsilon|}$!
   - Bem-estar: $\text{CS} = \frac{1}{2}(120 - 53{,}33)(66{,}67) = \mathbf{2.222{,}22}$; $\text{DWL} = \frac{1}{2}(53{,}33 - 20)(33{,}33) = \mathbf{555{,}56}$.

4. **Regime 4 — Duopólio Sequencial de Stackelberg ($N = 2$, Firma 1 Líder, Firma 2 Seguidora):**
   - *Estágio 2 (Indução Retroativa):* Dada $q_1$, a Seguidora joga sua curva de reação de Cournot: $q_2^*(q_1) = 50 - 0{,}5\,q_1$.
   - *Estágio 1:* A Líder incorpora $q_2^*(q_1)$ diretamente na sua função lucro:

$$\pi_1(q_1) = \big[100 - q_1 - (50 - 0{,}5\,q_1)\big]q_1 = (50 - 0{,}5\,q_1)q_1 = 50\,q_1 - 0{,}5\,q_1^2$$

   - CPO da Líder ($\frac{d\pi_1}{dq_1} = 50 - q_1 = 0$): $q_1^* = \mathbf{50{,}00}$ (produz exatamente a quantidade monopolista!). A Seguidora acomoda reduzindo sua produção para $q_2^* = 50 - 0{,}5(50) = \mathbf{25{,}00}$.
   - Quantidade e preço agregados: $Q^* = 50 + 25 = \mathbf{75{,}00}$ e $P^* = 120 - 75 = \mathbf{45{,}00}$.
   - Lucros: $\pi_L = (45 - 20)(50) = \mathbf{1.250{,}00}$ (sobe $+12{,}5\%$ frente a Cournot!) e $\pi_F = (45 - 20)(25) = \mathbf{625{,}00}$ (cai $-43{,}8\%$ frente a Cournot!); lucro total $\Pi_{\text{tot}} = \mathbf{1.875{,}00}$.
   - Fatias e concentração: $s_1 = 2/3 = 66{,}7\%$, $s_2 = 1/3 = 33{,}3\% \implies \text{HHI} = (2/3)^2 + (1/3)^2 = 5/9 = \mathbf{5.556}$ pontos!
   - Bem-estar: $\text{CS} = \frac{1}{2}(120 - 45)(75) = \mathbf{2.812{,}50}$; $\text{DWL} = \frac{1}{2}(45 - 20)(25) = \mathbf{312{,}50}$.

| Regime Competitivo ($P = 120 - Q,\; c = 20$) | Preço ($P^*$) | Qtd. ($Q^*$) | Lucro Firma 1 / Firma 2 | Lucro Total ($\Pi$) | HHI | Excedente ($\text{CS}$) | Peso Morto ($\text{DWL}$) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Bertrand / Comp. Perfeita** | R\$ 20,00 | $100{,}00$ | $0{,}00$ / $0{,}00$ | R\$ 0,00 | — | **R\$ 5.000,00** | R\$ 0,00 |
| **Stackelberg ($N=2$)** | **R\$ 45,00** | **$75{,}00$** | **1.250,00** / 625,00 | R\$ 1.875,00 | **5.556** | **R\$ 2.812,50** | **R\$ 312,50** |
| **Cournot ($N=2$)** | R\$ 53,33 | $66{,}67$ | 1.111,11 / 1.111,11 | R\$ 2.222,22 | 5.000 | R\$ 2.222,22 | R\$ 555,56 |
| **Monopólio ($N=1$)** | R\$ 70,00 | $50{,}00$ | 2.500,00 / — | R\$ 2.500,00 | 10.000 | R\$ 1.250,00 | R\$ 1.250,00 |

> [!TIP]
> **O Alerta Antitruste da Tabela Acima ("Onde 90% dos Reguladores Erram"):** Compare **Stackelberg** contra **Cournot**: Stackelberg tem um mercado **mais concentrado** ($\text{HHI} = 5.556 > 5.000$, com líder detendo $66{,}7\%$ de *share*), mas entrega **preço $-15{,}6\%$ menor** (R\$ 45,00 vs. R\$ 53,33), **excedente do consumidor $+26{,}6\%$ maior** e **peso morto $-43{,}8\%$ menor**! Concentração estática ($\text{HHI}$) sozinha não mede perda de bem-estar sem identificar a conduta estratégica e as eficiências de custo!

#### 4. Diferenciação Horizontal (Hotelling & Salop) e Vertical (Shaked–Sutton)
- **Cidade Linear de Hotelling (1929) e d'Aspremont, Gabszewicz & Thisse (1979):** Consumidores distribuem-se uniformemente no segmento $[0, 1]$ (que representa localização geográfica ou variedade de sabor/estilo), incorrendo em custo de transporte quadrático $t(x - x_i)^2$ até a firma $i$ localizada em $x_i$ (sob hipótese de mercado totalmente coberto, com valoração base suficientemente elevada). Com custos quadráticos, duas forças opostas governam a escolha de localização: o **efeito demanda** (mover-se para o centro rouba clientes do rival — *Princípio da Diferenciação Mínima* de Hotelling) versus o **efeito estratégico de preços** (aproximar-se intensifica a guerra de preços de Bertrand!). Sob custo quadrático, o efeito estratégico domina integralmente e as firmas escolhem **Diferenciação Máxima** ($x_1^* = 0$, $x_2^* = 1$), cobrando $p_1^* = p_2^* = c + t$ e lucrando $\pi_i^* = t/2$! O parâmetro $t$ mede o grau de diferenciação: quanto maior $t$, maior o poder de mercado local.
- **Cidade Circular de Salop (1979):** $N$ firmas posicionam-se simetricamente em um círculo de perímetro $1$ com custo fixo de entrada $F$ e custo de transporte linear $t$. No equilíbrio simétrico de livre entrada, o preço é $p^* = c + \frac{t}{N}$, o número de equilíbrio de firmas é $N^* = \sqrt{\frac{t}{F}}$ — que é **estritamente superior** ao ótimo social $N^{\text{soc}} = \frac{1}{2}\sqrt{\frac{t}{F}}$! Esse resultado clássico (**Excesso de Entrada**, Mankiw & Whinston, 1986) decorre do **efeito roubo de negócios (*business-stealing effect*)**: um novo entrante não internaliza que parte de suas vendas apenas desvia lucros dos incumbentes, duplicando custos fixos $F$ além do socialmente eficiente!
- **Diferenciação Vertical e Propriedade da Finitude (Shaked & Sutton, 1982, 1983):** Quando todos os consumidores concordam sobre qual produto é "melhor" (qualidade $s_2 > s_1$), mas diferem em sua disposição marginal a pagar $\theta \sim U[\underline{\theta}, \bar{\theta}]$ ($u = \theta s - p$), mesmo que o custo marginal de qualidade seja zero, as firmas **nunca escolhem qualidades idênticas** (o que levaria ao colapso de Bertrand $p=0$): uma firma se posiciona no topo ($s_2 = \bar{s}$) e a outra escolhe qualidade estritamente inferior ($s_1 < \bar{s}$) para relaxar a competição em preços! Mais surpreendentemente, Shaked e Sutton provaram a **Propriedade da Finitude**: se o suporte de renda $[\underline{\theta}, \bar{\theta}]$ não for excessivamente disperso e o investimento em qualidade for um custo fixo/irrecuperável de P&D (e não custo marginal unitário), existe um **limite máximo finito** de firmas que conseguem sobreviver com lucro positivo — **não importa o quanto o tamanho do mercado cresça** (explicando a concentração global estrutural em aeronaves comerciais — Boeing/Airbus —, chips de ponta e semicondutores!).

---

### 0.4.3 Entrada, Taxonomia Estratégica, Relações Verticais e Economia da Inovação

#### Dissuasão à Entrada (Bain–Sylos–Dixit) e a Taxonomia de Fudenberg & Tirole (1984)
Como uma firma incumbente investe no Estágio 1 (capacidade, P&D, publicidade, contratos de fidelidade) para influenciar o equilíbrio competitivo do Estágio 2? **Avinash Dixit (1980)** formalizou o modelo de **Bain–Sylos-Labini** em forma extensiva: ao instalar capacidade irrecuperável $K_1$ antecipadamente, a incumbente reduz seu custo marginal futuro até $K_1$ (tornando crível a produção agressiva caso haja entrada), deslocando sua curva de reação para fora e podendo dissuadir completamente uma entrante eficiente!

**Bulow, Geanakoplos & Klemperer (1985)** unificaram toda a estratégia competitiva ao definir a inclinação das funções de melhor resposta:
- **Substitutos Estratégicos ($\frac{\partial^2 \pi_i}{\partial a_i \partial a_j} < 0$, ex.: Cournot):** Quando eu sou mais agressivo, meu rival recua ($\frac{d R_j}{d a_i} < 0$).
- **Complementos Estratégicos ($\frac{\partial^2 \pi_i}{\partial a_i \partial a_j} > 0$, ex.: Bertrand diferenciado):** Quando eu corto preços, meu rival também corta preços ($\frac{d R_j}{d a_i} > 0$).

A partir disso, **Fudenberg & Tirole (1984)** construíram a célebre **Matriz de Estratégias Animais** para decisões de sobre-investimento ou sub-investimento em uma variável estratégica $K_1$ no Estágio 1 (que torna a incumbente "forte/agressiva" — *tough*, reduzindo o lucro da entrante — ou "suave/acomodatícia" — *soft*, elevando o lucro da entrante):

| Regime Estratégico | Objetivo: **Dissuadir Entrada** (ou expulsar rival) | Objetivo: **Acomodar Entrada** (maximizar lucro em duopólio) |
| :--- | :--- | :--- |
| **Investimento torna Incumbente *Tough*** (ex.: capacidade, corte de custo) | ***Top Dog* (Sobre-investir):** parecer grande e agressiva para afugentar entrante. | **Subst. Estrat. $\to$ *Top Dog*** (força rival a encolher); **Compl. Estrat. $\to$ *Puppy Dog*** (sub-investir para parecer inofensiva e evitar guerra de preços!). |
| **Investimento torna Incumbente *Soft*** (ex.: base cativa com custo de troca) | ***Lean and Hungry Look* (Sub-investir):** manter-se enxuta e pronta para lutar sem base cativa a proteger! | **Compl. Estrat. $\to$ *Fat Cat*** (sobre-investir para sinalizar que vai cobrar preços altos e induzir rival a cobrar alto também!); **Subst. Estrat. $\to$ *Lean and Hungry***. |

Essa taxonomia é o "bisturi estratégico" mais poderoso da consultoria de alta gestão: explica por que, sob competição em preços com custos de troca (*switching costs*, complementos estratégicos), uma empresa incumbente que já aceitou conviver com um rival adota postura de **Gato Gordo (*Fat Cat*)** — cultivando sua base fiel para sinalizar que não fará guerra de preços —, enquanto uma entrante pequena adota o **Filhote Manso (*Puppy Dog*)**, escolhendo capacidade modesta para não desencadear retaliação mortal da líder!

#### Preços Predatórios: Paradoxo da Cadeia de Lojas vs. Informação Assimétrica
A Escola de Chicago (McGee, 1958) e o **Paradoxo da Cadeia de Lojas de Selten (1978)** argumentaram inicialmente que **preços predatórios** (vender abaixo do custo para quebrar um rival) seriam irracionais sob informação completa (pois, por indução retroativa, o rival sabe que a incumbente prefere acomodar no último mercado e, por conseguinte, em todos os anteriores!). A teoria moderna dos jogos reabilitou racionalmente a predação por meio de três canais de informação assimétrica:
1. **Reputação (*Gang of Four* — Kreps & Wilson, 1982; Milgrom & Roberts, 1982):** Basta uma probabilidade mínima ($\epsilon > 0$) de que a incumbente seja um tipo irracional "durão" (ou tenha custo muito baixo) para que uma incumbente perfeitamente racional lute ferozmente nos primeiros mercados para construir reputação de predadora e dissuadir dezenas de entrantes futuros!
2. **Sinalização de Custo (*Test-Market Predation*):** Baixar preços sinaliza custos baixíssimos ou demanda fraca, desencorajando expansão rival.
3. **Restrição Financeira / *Long-Purse Predation* (Bolton & Scharfstein, 1990):** Como investidores externos não observam perfeitamente se prejuízos decorrem de má gestão ou de ataque predatório, uma incumbente rica em caixa provoca prejuízos na entrante alavancada para que os bancos cortem sua linha de crédito!

#### Relações Verticais: Dupla Marginalização, RPM e Exclusividade
Quando um fabricante monopolista (*upstream*, custo $c$) vende um produto por meio de um varejista monopolista (*downstream*) usando um preço de atacado linear $w$:
1. O varejista maximiza $(p - w)Q(p)$, aplicando sua margem sobre $w$ (em vez de $c$);
2. O fabricante maximiza $(w - c)Q(p(w))$, aplicando uma **segunda margem** sobre a demanda derivada!
O resultado é a **Dupla Marginalização (Spengler, 1950)**: o preço final ao consumidor fica **ainda mais alto** que o de um monopólio integrado ($p^{\text{DM}} > p^M$), o lucro conjunto da cadeia é **menor** ($\Pi_U + \Pi_D < \Pi^M$) e o consumidor perde duplamente! **Consequência surpreendente para o antitruste:** uma **fusão vertical** (integração) ou restrições verticais — como **Tarifas em Duas Partes** ($w = c$ + taxa de franquia fixa $F$), **Fixação de Preço Máximo de Revenda (RPM máximo)** ou **Metas de Quantidade (*Quantity Forcing*)** — **eliminam a dupla marginalização, baixam o preço final e aumentam simultaneamente o lucro das firmas e o excedente do consumidor**!

De modo análogo, o **RPM mínimo** (piso de preço de revenda) pode ser pró-competitivo ao impedir que varejistas *free-riders* sem loja física ou consultoria destruam os incentivos de varejistas de alto serviço (Telser, 1960), mas também pode servir como instrumento anticompetitivo de monitoramento de cartel ou de comprometimento monopolista (*Hart–Tirole, 1990*). Já **contratos de exclusividade** podem ser usados para fechar o acesso a economias de escala para um entrante eficiente (**Naked Exclusion**, Rasmusen, Ramseyer & Wiley, 1991; Segal & Whinston, 2000), explorando falhas de coordenação entre compradores atomizados!

#### Exemplo Resolvido em Detalhe 0.10 — Dupla Marginalização e sua Eliminação por Tarifa em Duas Partes
Considere a mesma demanda final do exemplo anterior, $P(Q) = 120 - Q$, e um fabricante monopolista (*upstream*) com custo marginal $c = \text{R\$ } 20{,}00$, mas agora vendendo ao consumidor final por meio de um distribuidor/varejista monopolista independente (*downstream*, custo próprio de distribuição $= 0$).

**1. Cenário A — Preço Linear de Atacado $w$ (Dupla Marginalização de Spengler):**
- *Estágio 2 (Varejista escolhe $Q$ dado $w$):* Maximiza $\Pi_D(Q) = (120 - Q - w)Q$. A CPO $120 - 2Q - w = 0$ gera a **demanda derivada** enfrentada pelo fabricante:
  $$Q(w) = \frac{120 - w}{2} \iff w(Q) = 120 - 2Q$$
  (Note que a curva de demanda do fabricante tem o **dobro da inclinação** da demanda final!)
- *Estágio 1 (Fabricante escolhe $w$):* Maximiza $\Pi_U(w) = (w - 20)\frac{120 - w}{2}$. A CPO $\frac{120 - 2w + 20}{2} = 0$ fornece o preço atacadista ótimo $w^* = \mathbf{\text{R\$ } 70{,}00}$!
- *Resultado final na ponta:* $Q^{\text{DM}} = \frac{120 - 70}{2} = \mathbf{25{,}00}$ unidades (metade do monopólio integrado!) e preço ao consumidor $P^{\text{DM}} = 120 - 25 = \mathbf{\text{R\$ } 95{,}00}$!
- *Lucros e Bem-Estar sob Dupla Marginalização:*
  - Lucro Fabricante: $\Pi_U = (70 - 20)(25) = \mathbf{\text{R\$ } 1.250{,}00}$;
  - Lucro Varejista: $\Pi_D = (95 - 70)(25) = \mathbf{\text{R\$ } 625{,}00}$;
  - Lucro Total da Cadeia: $\Pi_U + \Pi_D = \mathbf{\text{R\$ } 1.875{,}00}$ (R\$ 625,00 abaixo do monopólio integrado de R\$ 2.500,00!);
  - Excedente do Consumidor: $\text{CS}^{\text{DM}} = \frac{1}{2}(120 - 95)(25) = \mathbf{\text{R\$ } 312{,}50}$ (quatro vezes menor que o monopólio integrado!);
  - Peso Morto: $\text{DWL}^{\text{DM}} = \frac{1}{2}(95 - 20)(100 - 25) = \mathbf{\text{R\$ } 2.812{,}50}$.

**2. Cenário B — Contrato de Tarifa em Duas Partes ($w = c = \text{R\$ } 20{,}00$ + Taxa de Franquia $F = \text{R\$ } 1.700{,}00$):**
O fabricante oferece um contrato de franquia: vende cada unidade pelo seu **custo marginal puro** ($w = \text{R\$ } 20{,}00$, eliminando a margem dupla!) e cobra uma mensalidade fixa $F = \text{R\$ } 1.700{,}00$.
- O varejista maximiza $(120 - Q - 20)Q - 1.700$, escolhendo exatamente $Q^* = \mathbf{50{,}00}$ e $P^* = \mathbf{\text{R\$ } 70{,}00}$ (queda imediata de **$-26{,}3\%$** no preço ao consumidor!).
- **Melhoria Estrita de Pareto para TODOS os agentes:**
  - Lucro do Fabricante salta de $\text{R\$ } 1.250 \to \mathbf{\text{R\$ } 1.700}$ ($+36{,}0\%$);
  - Lucro do Varejista salta de $\text{R\$ } 625 \to 2.500 - 1.700 = \mathbf{\text{R\$ } 800}$ ($+28{,}0\%$);
  - Excedente do Consumidor **quadruplica** de $\text{R\$ } 312{,}50 \to \mathbf{\text{R\$ } 1.250{,}00}$ ($+300\%$);
  - Peso Morto despenca de $\text{R\$ } 2.812{,}50 \to \mathbf{\text{R\$ } 1.250{,}00}$ ($-55{,}6\%$).

Eis a lição antitruste canônica: diferentemente de fusões **horizontais** (entre concorrentes diretos, que tendem a elevar preços), fusões **verticais** e contratos de franquia com preço marginal próximo do custo possuem uma força pró-competitiva poderosa (eliminação da dupla marginalização — *EDM*), que precisa ser contrapesada empiricamente contra eventuais riscos de fechamento de mercado (*input/customer foreclosure*).

#### Economia da Inovação e Corridas de Patentes: Arrow vs. Schumpeter
Quem inova mais: um monopolista protegido ou uma firma sob competição intensa? O debate opõe duas forças fundamentais (Tirole, 1988, Cap. 10; Aghion et al., 2005 — Nobel 2025):
- **Efeito Substituição de Kenneth Arrow (*Replacement Effect*, 1962):** Para uma inovação *não drástica* que reduz o custo marginal, uma firma em mercado competitivo passa de lucro $0$ para o lucro de patente $\Pi^{\text{inov}}$, ganhando $\Pi^{\text{inov}}$. Já o monopolista incumbente já ganha $\Pi^M$ hoje — ao inovar, ele **canibaliza seus próprios lucros atuais**, ganhando apenas o incremento $\Pi^{\text{inov}} - \Pi^M < \Pi^{\text{inov}}$! Logo, **Arrow prevê que entrantes competitivos têm maior incentivo a inovar** que monopolistas acomodados (o dilema do inovador!).
- **Efeito Eficiência de Gilbert & Newbery (1982) e Efeito Schumpeteriano:** Em uma **corrida de patentes com ameaça de entrada**, o monopolista compara manter o monopólio ($\Pi^M$) contra cair em duopólio ($\Pi^D$). Como o lucro de monopólio supera a soma dos lucros de duopólio ($\Pi^M > 2\Pi^D \iff \Pi^M - \Pi^D > \Pi^D$), o monopolista tem **mais a perder** se o entrante vencer do que o entrante tem a ganhar — gerando forte incentivo a **patenteamento preemptivo** (*sleeping patents*)! A síntese empírica moderna de **Aghion, Bloom, Blundell, Griffith & Howitt (2005)** resolve a controvérsia com o célebre **U invertido** entre competição e inovação: competição moderada estimula a inovação pelo efeito "escapar da competição" (firms *neck-and-neck*), enquanto competição extrema destrói as rendas pós-inovação (efeito schumpeteriano).

---
## 0.5 Economia de Plataformas, Mercados de Dois Lados e Mercados Digitais

### 0.5.1 Efeitos de Rede Diretos e Cruzados, *Chicken-and-Egg*, *Tipping* e *Lock-in*

A economia do século XXI foi reconfigurada por empresas que não fabricam produtos lineares, mas **orquestram interações entre grupos distintos de agentes**: redes de cartões (Visa, Mastercard), sistemas operacionais e lojas de aplicativos (Apple iOS, Google Android), *marketplaces* (Amazon, Mercado Livre, Shopee), mobilidade e entregas (Uber, iFood), mídia financiada por anúncios (Google, Meta, YouTube, TikTok) e bolsas de valores (B3, Nasdaq). A sistematização teórica desse universo deve-se aos trabalhos pioneiros de **Jean-Charles Rochet & Jean Tirole (2003, 2006)**, **Mark Armstrong (2006)**, **Belleflamme & Peitz (2015, 2021)** e à síntese estratégica de **Parker, Van Alstyne & Choudary (2016)**.

Quatro forças estruturais distinguem plataformas de negócios tradicionais:
1. **Efeitos de Rede Diretos (*Same-Side Network Effects*):** O valor para um usuário cresce (efeito positivo: WhatsApp, telefone, liquidez de um ativo) ou decresce (efeito negativo / congestionamento: excesso de anúncios ou excesso de motoristas disputando os mesmos passageiros) com o número de usuários do **mesmo** lado.
2. **Efeitos de Rede Cruzados ou Indiretos (*Cross-Side Network Effects*):** O valor para agentes do lado $B$ (ex.: consumidores em um *marketplace*, jogadores em um console de videogame, portadores de cartão) depende positivamente da participação do lado $S$ (lojistas, desenvolvedores de jogos, estabelecimentos credenciados), e reciprocamente!
3. **O Problema do Ovo e da Galinha (*Chicken-and-Egg Problem*):** Se $N_S = 0$, nenhum comprador adere ($N_B = 0$); se $N_B = 0$, nenhum vendedor adere ($N_S = 0$). Logo, $N_B = N_S = 0$ é sempre um equilíbrio estável (o "cemitério de plataformas"!), exigindo estratégias de **ignição** (*seeding* unilateral, subsídios agressivos, criação de valor autônomo — *come for the tool, stay for the network* — ou atração de usuários *marquee* âncora) até cruzar a **massa crítica**.
4. ***Tipping* (*Winner-Take-All*) e *Lock-in*:** Quando efeitos de rede positivos combinam-se com custos de troca elevados e baixa diferenciação horizontal, um pequeno ganho inicial de participação gera um ciclo de retroalimentação positiva (*flywheel*) que faz o mercado **tombar (*tip*)** para uma única plataforma dominante — criando barreiras à entrada baseadas não em fábricas físicas, mas na **coordenação coletiva de expectativas** dos usuários (*lock-in* de rede)!

#### Dissecação Mecânica: Massa Crítica no *Chicken-and-Egg* e os Quatro Freios contra o *Tipping*
Por que tantas *startups* de *marketplace* bem financiadas morrem nos dois primeiros anos enquanto poucas dominam continentes inteiros? A resposta está na **geometria dos equilíbrios múltiplos** sob efeitos de rede cruzados. Trace no plano $(N_B, N_S)$ as duas curvas de participação de equilíbrio: $N_B(N_S)$ (quantos compradores entram dada a expectativa de $N_S$ vendedores) e $N_S(N_B)$ (quantos vendedores entram dada a expectativa de $N_B$ compradores). Quando as funções de adoção são em formato de "S" (logísticas ou normais acumuladas), essas curvas cruzam-se em **três pontos fixos**:
1. **Equilíbrio Trivial Estável $(0, 0)$:** O "cemitério de plataformas". Qualquer lançamento pequeno que não cruze o limiar de massa crítica é puxado de volta para zero porque os primeiros usuários encontram liquidez insuficiente e abandonam o aplicativo (*churn* estrutural).
2. **Ponto Crítico Instável $(N_B^{\text{crit}}, N_S^{\text{crit}})$:** A **Massa Crítica**. Acima desse divisor de águas, cada usuário extra adicionado gera mais valor que o custo de adesão, disparando o crescimento autossustentável (*flywheel*); abaixo dele, o sistema implodirá assim que os cupons de marketing forem desligados!
3. **Equilíbrio Maduro Estável $(N_B^*, N_S^*)$:** A plataforma consolidada.

Entretanto, **nem todo mercado de plataforma sofre *tipping* para um monopólio único** — erro cometido por 90% dos fundos de *Venture Capital* que queimam bilhões perseguindo um "winner-take-all" inexistente! Quatro freios estruturais permitem a **coexistência estável de múltiplas plataformas**:
- **Diferenciação Horizontal Forte:** Quando usuários valorizam curadoria ou estética distintas (ex.: LinkedIn vs. Instagram vs. TikTok; Airbnb vs. Booking), o mercado segmenta-se naturalmente.
- ***Multi-Homing* Bilateral de Baixo Custo:** Quando *ambos* os lados instalam múltiplos apps gratuitamente (passageiros e motoristas usando Uber + 99 + inDrive; restaurantes usando iFood + Rappi), nenhum lado consegue exercer monopólio de gargalo estável sem continuar oferecendo subsídios ou qualidade logística superior.
- **Congestionamento Intra-Lado (*Negative Same-Side Effects*):** Em aplicativos de namoro, *marketplaces* de *freelancers* ou corridas urbanas, usuários demais do mesmo lado elevam o tempo de espera ou reduzem a taxa de conversão, impondo retornos decrescentes de escala local.
- **Interoperabilidade e Portabilidade Regulatória:** Onde protocolos abertos eliminam o *lock-in* de rede (como o **Pix** no Brasil ou a interoperabilidade de mensageiros imposta pelo **EU DMA**), o poder de mercado migra da posse da rede para a qualidade da experiência do usuário e do crédito embarcado.

---

### 0.5.2 Precificação Bilateral (Rochet–Tirole) e Gargalo Competitivo (Armstrong)

A descoberta teórica central de **Rochet & Tirole (2003, 2006)** — laureada no Nobel de 2014 — define formalmente um **mercado de dois lados** pela **não-neutralidade da estrutura de preços**: dado o **nível total de preço** cobrado por uma transação $P \equiv p_B + p_S$, o volume de transações $Q$ depende da **estrutura de preços** (como $P$ é repartido entre $p_B$ e $p_S$)! Quando vale o Teorema de Coase sem fricções entre compradores e vendedores (eles conseguem repassar livremente qualquer tarifa via negociação de preço final — como no caso de lojas que cobram sobretaxa por cartão), o mercado deixa de ser genuinamente bilateral. Na prática, regras de não-discriminação (*no-surcharge rule*), custos de transação e assimetrias bloqueiam esse repasse, tornando a **estrutura de preços** a variável estratégica mais importante da plataforma.

```mermaid
flowchart LR
    B["Lado B: Compradores / Usuários (Alta elasticidade | Gera forte externalidade α_S)"] -->|"Preço p_B < c_B (Subsídio / Preço Zero / Cashback)"| PL["Plataforma Bilateral (Maximiza Π = (p_B - c_B)N_B + (p_S - c_S)N_S)"]
    PL -->|"Acesso à massa crítica N_B (Externalidade cruzada α_S · N_B)"| S["Lado S: Vendedores / Anunciantes (Menor elasticidade | Multi-homing)"]
    S -->|"Preço p_S >> c_S (Lado Monetizado / Financiador)"| PL
    PL -->|"Variedade e liquidez N_S (Externalidade cruzada α_B · N_S)"| B
```

#### A Equação Fundamental de Rochet & Tirole (2003, 2006)
Considere uma plataforma monopolista com custo marginal por interação $c = c_B + c_S$ e demandas quase-independentes de participação $D_B(p_B)$ e $D_S(p_S)$ (log-côncavas, com $D_k > 0$ e $D_k' < 0$) cujo volume de transações é $V = D_B(p_B) \cdot D_S(p_S)$ (modelo de taxas por uso). Maximizando $\Pi = (p_B + p_S - c)\,D_B(p_B)\,D_S(p_S)$ em relação a $p_B$ e $p_S$, as condições de primeira ordem igualam as **semi-elasticidades** de ambos os lados ao inverso da margem total, $-\frac{D_B'}{D_B} = -\frac{D_S'}{D_S} = \frac{1}{p_B + p_S - c}$; definindo a elasticidade algébrica $\eta_k \equiv -\frac{p_k D_k'(p_k)}{D_k(p_k)}$ (que coincide com $|\varepsilon_k|$ quando $p_k > 0$, mas assume sinal negativo sob subsídio $p_k < 0$), obtém-se a elegante regra de **nível** e **estrutura** de preços de Rochet–Tirole:
$$\frac{p_B + p_S - c}{p_B + p_S} = \frac{1}{\eta_B + \eta_S} \qquad \text{e} \qquad \frac{p_B}{p_S} = \frac{\eta_B}{\eta_S} \quad \left(\text{isto é, } \frac{p_B}{\eta_B} = \frac{p_S}{\eta_S} = p_B + p_S - c\right)$$
*(Atenção à sutileza matemática demonstrada rigorosamente no Teorema 0.4: diferentemente da regra inversa de Ramsey em mercados unilaterais, aqui a razão ótima $p_B/p_S$ iguala $\eta_B/\eta_S$ — e não $\eta_S/\eta_B$ — exatamente porque o lado mais sensível ao preço em termos de semi-elasticidade recebe um preço tão baixo que sua elasticidade pontual $\eta_B$ avaliada no ótimo é menor!)* No caso geral com tarifas de adesão (*membership fees*, Armstrong, 2006), onde a utilidade de cada lado é $u_B = \alpha_B N_S - p_B$ e $u_S = \alpha_S N_B - p_S$ com participações $N_B = \phi_B(u_B)$ e $N_S = \phi_S(u_S)$ ($\phi_k' > 0$), a maximização de $\Pi = (p_B - c_B)N_B + (p_S - c_S)N_S$ produz as equações icônicas de precificação ajustadas pela externalidade cruzada (com derivadas parciais tomadas mantendo a participação do outro lado fixa):
$$p_B^* = \underbrace{c_B - \alpha_S N_S^*}_{\text{Custo Marginal Efetivo}} + \frac{N_B^*}{\left|\partial N_B / \partial p_B\big|_{N_S}\right|}, \qquad p_S^* = \underbrace{c_S - \alpha_B N_B^*}_{\text{Custo Marginal Efetivo}} + \frac{N_S^*}{\left|\partial N_S / \partial p_S\big|_{N_B}\right|}$$

> [!IMPORTANT]
> **Por que Preço Zero ou Negativo ($p_B^* < c_B$, ou até $p_B^* < 0$) NÃO é Preço Predatório em Plataformas!**
> Observe o termo $-\alpha_S N_S^*$ na equação de Armstrong: o verdadeiro **custo de oportunidade econômico** de adicionar um usuário no lado $B$ não é $c_B$, mas sim $c_B$ **menos a receita adicional $\alpha_S N_S^*$ que esse usuário gera no lado $S$**! Quando os consumidores são altamente elásticos e geram enorme externalidade sobre anunciantes ou lojistas ($\alpha_S$ elevado), o preço maximizador de lucro satisfaz frequentemente **$p_B^* < c_B$ ou $p_B^* \le 0$** (busca gratuita no Google, redes sociais gratuitas, cartões de crédito com anuidade zero e *cashback* de $1\%$–$2\%$, entregas subsidiadas no iFood/Rappi) — financiado por margens elevadas no lado $S$ ($p_S^* \gg c_S$)! Como demonstramos numericamente no Módulo 5 do nosso laboratório Python, internalizar essa externalidade cruzada produz $p_B^* = -\text{R\$ } 0{,}95 < c_B = \text{R\$ } 4{,}00$, expande a base de compradores em **$+426{,}3\%$** e eleva o lucro total da plataforma em **$+85{,}5\%$** em comparação à gestão em silos! Aplicar o teste antitruste tradicional de predação ($p < c$) a apenas um lado da plataforma seria um erro conceitual catastrófico (como reconheceu a Suprema Corte americana em *Ohio vs. American Express*, 2018).

#### *Single-Homing* vs. *Multi-Homing* e o Gargalo Competitivo (*Competitive Bottleneck* — Armstrong, 2006)
O que acontece quando **duas plataformas competem** (ex.: iOS vs. Android, PlayStation vs. Xbox, cartões concorrentes)? O equilíbrio depende decisivamente de qual lado pratica **single-homing** (adere a apenas uma plataforma) e qual lado pratica **multi-homing** (adere simultaneamente a ambas):
- Se o **lado $B$ (consumidores) faz *single-homing*** e o **lado $S$ (desenvolvedores/lojistas) faz *multi-homing***, emerge o famoso **Gargalo Competitivo (*Competitive Bottleneck*)**:
  1. Como cada plataforma detém acesso **monopolista exclusivo** aos seus próprios consumidores $N_{B,i}$, ela cobra preços de monopólio elevadíssimos do lado $S$ ($p_S^{\text{CB}}$ alto — ex.: a taxa de $30\%$ das lojas de aplicativos sobre desenvolvedores que precisam estar tanto no iOS quanto no Android!).
  2. Contudo, como cada consumidor capturado traz consigo toda essa renda monopolista extraída do lado $S$, as duas plataformas travam uma **competição feroz pelo lado $B$**, repassando grande parte da receita de $S$ na forma de subsídios, descontos, hardware barato ou *cashback* ainda mais agressivo aos consumidores ($p_B^{\text{CB}} = c_B + t_B - \alpha_S N_S^{\text{CB}} < p_B^{\text{monop}}$)!
  3. **Implicação estratégica e regulatória:** Reduzir à força a taxa cobrada do lado $S$ (ex.: teto regulatório para *interchange fee* ou comissão de loja de apps) pode ter o **efeito colateral (*waterbed effect*)** de aumentar preços ou reduzir benefícios/cashback no lado $B$ — um *trade-off* empírico central nos debates de regulação de pagamentos e *Big Techs*.

#### Exemplo Resolvido em Detalhe 0.11 — Precificação Bilateral de Armstrong & Rochet–Tirole: A Matemática Exata do Preço Negativo
Para dominar a engenharia de preços de plataformas digitais — e enxergar no papel por que *dar dinheiro (cashback) ao consumidor maximiza o lucro* — resolvamos numericamente os dois modelos canônicos (Armstrong e Rochet–Tirole).

**Parte A — Modelo de Tarifas de Adesão de Armstrong (2006) vs. Gestão em Silos:**
Considere uma plataforma bilateral (ex.: carteira digital ou clube de descontos) com demandas lineares acopladas por externalidades cruzadas assimétricas:
- **Lado $B$ (Compradores):** $N_B = 4 + 0{,}3\,N_S - p_B \iff p_B = 4 + 0{,}3\,N_S - N_B$, com custo marginal $c_B = \text{R\$ } 4{,}00$ por comprador e externalidade recebida $\alpha_B = 0{,}3$.
- **Lado $S$ (Lojistas):** $N_S = 12 + 1{,}3\,N_B - p_S \iff p_S = 12 + 1{,}3\,N_B - N_S$, com custo marginal $c_S = \text{R\$ } 2{,}00$ por lojista e **forte externalidade recebida $\alpha_S = 1{,}3$** (lojistas valorizam intensamente o fluxo de compradores!).

*1. Otimização Bilateral Integrada (Plataforma Inteligente):*
Substituindo $p_B$ e $p_S$ no lucro total $\Pi(N_B, N_S) = (p_B - 4)N_B + (p_S - 2)N_S$:
$$\Pi(N_B, N_S) = (0{,}3 N_S - N_B)N_B + (10 + 1{,}3 N_B - N_S)N_S = -N_B^2 + 10 N_S - N_S^2 + 1{,}6 N_B N_S$$
*(Verificação de concavidade global:* a Hessiana $H = \begin{pmatrix} -2 & 1{,}6 \\ 1{,}6 & -2 \end{pmatrix}$ tem $H_{11} = -2 < 0$ e $\det H = 4 - 2{,}56 = +1{,}44 > 0$, garantindo máximo global único!*)
Tomando as condições de primeira ordem:
$$\frac{\partial \Pi}{\partial N_B} = -2 N_B + 1{,}6 N_S = 0 \implies N_B = 0{,}8\,N_S$$
$$\frac{\partial \Pi}{\partial N_S} = 10 - 2 N_S + 1{,}6 N_B = 0 \implies 10 - 2 N_S + 1{,}6(0{,}8 N_S) = 0 \implies 0{,}72\,N_S = 10$$
Logo, as bases ótimas são $N_S^* = \frac{10}{0{,}72} = \mathbf{13{,}89}$ e $N_B^* = 0{,}8(13{,}89) = \mathbf{11{,}11}$. Substituindo na equação de Armstrong ($p_B^* = c_B - \alpha_S N_S^* + N_B^*$ e $p_S^* = c_S - \alpha_B N_B^* + N_S^*$, pois $|\partial N_k / \partial p_k| = 1$):
$$p_B^* = 4{,}00 - \underbrace{1{,}3(13{,}89)}_{18{,}06\text{ (ext. cruzada!)}} + 11{,}11 = \mathbf{-\text{R\$ } 2{,}94} \quad (\text{subsídio / cashback explícito!})$$
$$p_S^* = 2{,}00 - 0{,}3(11{,}11) + 13{,}89 = \mathbf{+\text{R\$ } 12{,}56} \quad (\text{lado monetizado!})$$
- **Decomposição do Lucro Bilateral Ótimo:**
  - Resultado direto no Lado $B$: $(-2{,}94 - 4{,}00) \times 11{,}11 = -\text{R\$ } 77{,}16$ *(prejuízo aparente de R\$ 6,94 por comprador!)*
  - Resultado direto no Lado $S$: $(+12{,}56 - 2{,}00) \times 13{,}89 = +\text{R\$ } 146{,}60$ *(margem de +R\$ 10,56 por lojista!)*
  - **Lucro Total Integrado:** $\Pi^* = -77{,}16 + 146{,}60 = \mathbf{+\text{R\$ } 69{,}44}$.

*2. Contraste com a Gestão em Silos ("Onde 90% dos CFOs Tradicionais Erram"):*
Suponha que um CFO oriundo de indústrias lineares exija que *cada diretoria dê lucro isoladamente* (ignorando $-\alpha_S N_S$ e $-\alpha_B N_B$ nas metas de preço: $p_B = c_B + N_B$ e $p_S = c_S + N_S$). Resolvendo o equilíbrio acoplado dessas regras míopes:
- $4 + 0{,}3 N_S - N_B = 4 + N_B \implies N_B = 0{,}15\,N_S$;
- $12 + 1{,}3(0{,}15 N_S) - N_S = 2 + N_S \implies 1{,}805\,N_S = 10 \implies N_S^{\text{silo}} = 5{,}54$ e $N_B^{\text{silo}} = 0{,}83$.
- Preços em silos: $p_B^{\text{silo}} = +\text{R\$ } 4{,}83$ e $p_S^{\text{silo}} = +\text{R\$ } 7{,}54$, gerando lucro total $\Pi^{\text{silo}} = (0{,}83)^2 + (5{,}54)^2 = \mathbf{+\text{R\$ } 31{,}38}$!
- **Veredito numérico:** Exigir margem positiva no lado $B$ **destruiu $54{,}8\%$ do lucro total da plataforma** (de R\$ 69,44 para R\$ 31,38) e encolheu a base de compradores em **$-92{,}5\%$**!

**Parte B — Verificação Exata de Rochet–Tirole (2003) (Taxas por Uso):**
Considere agora uma bandeira de cartões com custo marginal por transação $c = \text{R\$ } 4{,}00$ e demandas lineares por transação $D_B(p_B) = 10 - 2p_B$ (lado comprador muito elástico) e $D_S(p_S) = 20 - p_S$ (lado lojista menos sensível), maximizando $\Pi = (p_B + p_S - 4)(10 - 2p_B)(20 - p_S)$.
Igualando as semi-elasticidades ao inverso da margem total (Teorema 0.4, Parte B):
$$\frac{2}{10 - 2p_B} = \frac{1}{20 - p_S} = \frac{1}{p_B + p_S - 4}$$
Da primeira igualdade: $20 - p_S = 5 - p_B \implies p_S = 15 + p_B$. Substituindo na segunda: $5 - p_B = p_B + (15 + p_B) - 4 \implies 3p_B = -6 \implies \mathbf{p_B^* = -\text{R\$ } 2{,}00}$ (cashback de R\$ 2,00 por transação!) e $\mathbf{p_S^* = +\text{R\$ } 13{,}00}$ (tarifa de R\$ 13,00 ao lojista!). Conferência algébrica das elasticidades pontuais no ótimo: $D_B = 14$, $D_S = 7$, margem total $p_B + p_S - c = 7$, elasticidade do comprador $\eta_B = -\frac{(-2)(-2)}{14} = -\frac{2}{7}$ e do lojista $\eta_S = -\frac{(13)(-1)}{7} = +\frac{13}{7}$. Logo:
$$\frac{p_B^*}{p_S^*} = \frac{-2}{13} = \frac{\eta_B}{\eta_S} \qquad \text{e} \qquad \frac{p_B^* + p_S^* - c}{p_B^* + p_S^*} = \frac{7}{11} = \frac{1}{\eta_B + \eta_S} = \frac{1}{(-2/7) + (13/7)}$$
Tanto Armstrong quanto Rochet–Tirole convergem para o mesmo princípio revolucionário: **em mercados de dois lados, cobrar preço zero ou negativo de um grupo não é filantropia nem predação — é a consequência matemática da internalização de externalidades cruzadas**.

---

### 0.5.3 Fronteira Digital 2024–2026: *Gatekeepers*, Dados e Colusão Algorítmica

A última década deslocou a fronteira da Economia Industrial para três temas críticos que dominam tribunais antitruste, conselhos de administração e revistas científicas de ponta em 2024–2026:

#### 1. *Self-Preferencing* e Regulação *Ex Ante* de *Gatekeepers* (EU DMA, CADE e DOJ)
Quando uma plataforma opera em **modo híbrido** — sendo simultaneamente a dona do *marketplace* e uma vendedora competindo com os lojistas dentro dele (Amazon Basics vs. vendedores terceiros; Apple Music vs. Spotify no iOS; Google Shopping nos resultados do Google Search) —, surge o incentivo ao **self-preferencing**: privilegiar produtos próprios no ranqueamento algorítmico, restringir interoperabilidade ou usar dados privados de vendas de terceiros para copiar produtos vencedores (Hagiu, Teh & Wright, 2022).

Como processos antitruste tradicionais *ex post* levam 5 a 10 anos (quando o mercado já sofreu *tipping* irreversível), a União Europeia promulgou o **Digital Markets Act (DMA, plenamente vigente a partir de março de 2024)**, designando *gatekeepers* (Alphabet, Amazon, Apple, ByteDance, Meta, Microsoft, Booking) sujeitos a obrigações regulatórias *ex ante*: proibição de *self-preferencing* em buscas, permissão obrigatória de lojas de aplicativos alternativas (*sideloading*), proibição de cláusulas *anti-steering* (que impedem desenvolvedores de informar pagamentos mais baratos fora do app), portabilidade de dados em tempo real e interoperabilidade de mensageiros. Movimento paralelo avança nos EUA (processos históricos do DOJ contra Google Search — condenado como monopolista em agosto de 2024 —, Google AdTech e Apple, além da FTC contra Amazon e Meta) e no Brasil (discussão legislativa e notas técnicas do Ministério da Fazenda e do **CADE** sobre regulação sistêmica de plataformas digitais). O grande dilema econômico avaliado por economistas como Jean Tirole e Fiona Scott Morton é calibrar regras que contenham abusos de poder de *gatekeeper* **sem** sufocar economias de escopo, segurança cibernética e incentivos à inovação.

#### 2. Economia de Dados, Privacidade e Retornos de Escala Informacionais
Dados são um recurso econômico peculiar: são **não-rivais** (o mesmo dado pode alimentar múltiplos algoritmos simultaneamente — Jones & Tonetti, 2020), parcialmente **excludáveis** e exibem **externalidades sociais de privacidade** (Acemoglu, Makhdoumi, Malekian & Ozdaglar, 2022): quando você compartilha seus dados, revela informações correlacionadas sobre consumidores parecidos com você, reduzindo o valor de mercado da privacidade de terceiros e gerando **sobre-compartilhamento** ineficiente de dados! Além disso, a pesquisa empírica sobre *data network effects* mostra que retornos de escala de dados tendem a ser **côncavos** (retornos marginais decrescentes) para consultas populares, mas mantêm forte vantagem competitiva em **cauda longa** (*long-tail queries*, personalização fina e treinamento de modelos fundacionais de IA).

#### 3. Precificação Algorítmica e Colusão Tácita por *Reinforcement Learning* (Calvano et al., 2020 — *AER*)
A descoberta mais disruptiva da interseção entre Inteligência Artificial e Organização Industrial nos últimos anos é o artigo seminal de **Emilio Calvano, Giacomo Calzolari, Vincenzo Denicolò & Sergio Pastorello (2020, *American Economic Review*)**: *"Artificial Intelligence, Algorithmic Pricing, and Collusion"*.

Os autores colocaram dois algoritmos autônomos e independentes de **Q-Learning** (aprendizado por reforço livre de modelo, sem nenhum canal de comunicação entre si e sem nenhuma programação para cooperar!) para competir repetidamente em preços em um duopólio diferenciado Logit (com memória de apenas 1 período anterior, $s_t = (p_{1,t-1}, p_{2,t-1})$). A regra de atualização de Bellman de cada agente é simplesmente:
$$Q_i(s_t, a_{i,t}) \leftarrow (1 - \alpha)\,Q_i(s_t, a_{i,t}) + \alpha\,\Big[\,\pi_i(a_{i,t}, a_{-i,t}) + \delta\,\max_{a_i'} Q_i(s_{t+1}, a_i')\,\Big]$$
O resultado abalou o direito concorrencial global:
1. Os algoritmos convergem sistematicamente para **preços fortemente supracompetitivos**, capturando tipicamente **$60\%$ a $85\%$ do ganho de lucro de um cartel perfeito** ($\Delta = \frac{\bar{\pi} - \pi^N}{\pi^M - \pi^N} \in [0{,}60;\, 0{,}85]$ — exatamente o que reproduzimos em nosso Módulo 3 do Python, com média $\Delta = 0{,}739$ em 5 sessões independentes!).
2. **Não se trata de erro de otimização ou lentidão de aprendizado:** quando se força um dos algoritmos a desviar cortando o preço em $t = 0$, o algoritmo rival **retalia automaticamente** em $t = +1$ derrubando seu próprio preço (guerra de preços punitiva finita!) e, após alguns períodos, ambos **restauram sincronizadamente o preço colusivo**! Ou seja, os agentes de *Reinforcement Learning* **redescobriram autonomamente as estratégias de recompensa-punição do Teorema Folk**!
3. **O Dilema Jurídico de 2025–2026:** A legislação antitruste clássica (Seção 1 do *Sherman Act* nos EUA, Art. 101 do TFUE na UE, Lei 12.529/2011 no Brasil) pune **acordo explícito** ("*meeting of the minds*"). Como punir duas empresas que nunca se falaram, mas cujos algoritmos aprenderam sozinhos a coludir? Quando há um **algoritmo terceirizado compartilhado** (*hub-and-spoke*, como no processo emblemático do DOJ contra a **RealPage** no mercado de aluguéis residenciais nos EUA em 2024–2025), o enquadramento clássico aplica-se mais facilmente; já na colusão puramente autônoma de algoritmos independentes, economistas e reguladores (Harrington, 2018; Calvano et al., 2020; Assad et al., 2024 — que documentaram empiricamente aumento de $9\%$ a $28\%$ nas margens de postos de gasolina na Alemanha após a adoção de precificação algorítmica!) debatem auditorias de *black-box* e testes de impulso-resposta contrafactual para certificar algoritmos "antitruste-seguros".

---

## 0.6 Organização Industrial Empírica Estrutural

### 0.6.1 Do Paradigma Estrutura–Conduta–Desempenho (SCP) à Revolução Estrutural

Até a década de 1970, a IO empírica era dominada pelo paradigma **Estrutura–Conduta–Desempenho (SCP)** de Joe Bain: rodavam-se regressões *cross-section* intersetoriais da margem de lucro contábil sobre índices de concentração ($\text{CR}_4$ ou $\text{HHI}$) e barreiras à entrada. A **Revolução da Nova Organização Industrial Empírica (NEIO)** — consolidada por **Timothy Bresnahan (1989)**, **Berry, Levinsohn & Pakes (1995)**, **Reiss & Wolak (2007)** e pelo tratado moderno de **Victor Aguirregabiria (2021)** — demoliu a abordagem SCP por três falhas fatais:
1. **Endogeneidade da Estrutura de Mercado:** Concentração não é exógena! Como observou Harold Demsetz (1973), uma firma mais eficiente (custo menor ou produto superior) simultaneamente ganha *market share* (elevando o $\text{HHI}$) **e** obtém margem maior — gerando correlação positiva entre $\text{HHI}$ e lucro mesmo sob competição feroz!
2. **Inobservabilidade de Custos Marginais:** Dados contábeis medem custos *médios* históricos (e lucro contábil difere do lucro econômico!), nunca o **custo marginal econômico** relevante para a precificação.
3. **Incapacidade Contrafactual (Crítica de Lucas na IO):** Uma regressão reduzida de preço sobre $\text{HHI}$ não consegue responder à pergunta real de executivos e reguladores: *"o que acontecerá com os preços de cada marca e com o bem-estar do consumidor se a Marca 1 comprar a Marca 2, ou se uma nova variedade for lançada?"*

A **IO Empírica Estrutural** resolve esses três problemas escrevendo explicitamente o modelo econômico de escolha do consumidor (demanda) e de equilíbrio de Nash entre firmas (oferta), **identificando os parâmetros primitivos** (preferências, custos marginais, custos fixos) com instrumentos econométricos válidos e usando o modelo estrutural para **simular contrafactuais** (fusões, impostos, regulação, novos produtos).

---

### 0.6.2 Demanda Diferenciada, Inversão de Berry, BLP (1995) e Simulação de Fusões

Como estimar um sistema de demanda para $J = 50$ marcas de automóveis, cervejas ou planos de saúde? Um sistema linear livre exigiria estimar $J^2 = 2.500$ elasticidades próprias e cruzadas (*maldição da dimensionalidade*!). A solução genial da escolha discreta (McFadden, 1974 — Nobel 2000; Berry, 1994; **Berry, Levinsohn & Pakes — BLP, 1995**) projeta os produtos no **espaço de características** de baixa dimensão!

#### 1. Logit Multinomial e a Inversão de Berry (1994)
A utilidade indireta do consumidor $i$ ao escolher o produto $j \in \{1, \dots, J\}$ no mercado $t$ é:
$$u_{ijt} = \underbrace{x_{jt}^\top \beta - \alpha p_{jt} + \xi_{jt}}_{\delta_{jt}\text{ (utilidade média)}} + \varepsilon_{ijt}$$
onde $x_{jt}$ são características observáveis, $p_{jt}$ é o preço, $\xi_{jt}$ é a **qualidade/choque de demanda não observável pelo econometrista** (mas observada por consumidores e firmas — gerando **endogeneidade de preço**, $\operatorname{Cov}(p_{jt}, \xi_{jt}) > 0$!), e $\varepsilon_{ijt} \stackrel{\text{i.i.d.}}{\sim} \text{Valor Extremo Tipo I (Gumbel)}$. O bem externo (*outside good*, não comprar nenhuma marca) tem utilidade normalizada $u_{i0t} = \varepsilon_{i0t}$ ($\delta_{0t} = 0$). Integrando sobre $\varepsilon_{ijt}$, a fatia de mercado prevista assume a forma fechada Logit:
$$s_{jt} = \frac{\exp(\delta_{jt})}{1 + \sum_{k=1}^J \exp(\delta_{kt})}, \qquad s_{0t} = \frac{1}{1 + \sum_{k=1}^J \exp(\delta_{kt})}$$
Tomando o logaritmo da razão $s_{jt} / s_{0t}$, **Steven Berry (1994)** obteve a célebre **Inversão de Berry**, que lineariza exatamente o modelo não linear em termos das fatias observadas:
$$\delta_{jt} = \ln(s_{jt}) - \ln(s_{0t}) = x_{jt}^\top \beta - \alpha p_{jt} + \xi_{jt}$$
Isso permite estimar $(\beta, \alpha)$ via **Variáveis Instrumentais (2SLS/GMM)** usando instrumentos exógenos para o preço $p_{jt}$ — tais como: (i) **deslocadores de custo** (preços de insumos, salários, frete); (ii) **Instrumentos de BLP** (características $x_{kt}$ de produtos rivais e de outros produtos da mesma firma, que alteram o *markup* via competição sem correlacionar-se com $\xi_{jt}$); ou (iii) **Instrumentos de Hausman–Nevo** (preços da mesma marca em outros mercados geográficos, que capturam choques comuns de custo sob a hipótese de independência dos choques de demanda regionais).

#### 2. Do Logit ao *Nested Logit* e ao BLP (Coeficientes Aleatórios — Berry, Levinsohn & Pakes, 1995)
O Logit simples sofre de uma restrição severa: a **Independência de Alternativas Irrelevantes (IIA)**, que implica elasticidades cruzadas idênticas entre todas as marcas (para $k \neq j$, com $\alpha > 0$, $\frac{\partial s_k}{\partial p_j}\frac{p_j}{s_k} = \alpha p_j s_j$ depende apenas da fatia da marca $j$, não de quão parecidas são $j$ e $k$! Uma Porsche e um Fiat Uno sofreriam o mesmo desvio percentual se um Mercedes encarecesse!).
- O **Nested Logit** (McFadden; Cardell; Berry, 1994) agrupa produtos em *ninhos* $g$ (ex.: sedãs, SUVs, compactos) com parâmetro de correlação intra-ninho $\sigma_g \in [0, 1)$, obtendo a inversão linear estendida:
  $$\ln(s_{jt}) - \ln(s_{0t}) = x_{jt}^\top \beta - \alpha p_{jt} + \sigma_g \ln(s_{j \mid g, t}) + \xi_{jt}$$
- O modelo **BLP (Random Coefficients Logit, 1995)** — hoje o padrão-ouro mundial da IO empírica — permite **heterogeneidade contínua nas preferências dos consumidores** $(\beta_i, \alpha_i) = (\beta, \alpha) + \Sigma \nu_i + \Pi D_i$ (onde $D_i$ é demografia/renda e $\nu_i \sim \mathcal{N}(0, I)$). A fatia de mercado torna-se uma integral multidimensional simulada por Monte Carlo:
  $$s_{jt}(\delta_t; \theta_2) = \int \frac{\exp\big(\delta_{jt} + \mu_{ijt}(\theta_2)\big)}{1 + \sum_{k=1}^J \exp\big(\delta_{kt} + \mu_{ikt}(\theta_2)\big)}\,dP(\nu_i, D_i)$$
  Como não há inversão analítica fechada, BLP provaram que o operador de ponto fixo $\delta^{(h+1)} = \delta^{(h)} + \ln(s^{\text{obs}}) - \ln(s(\delta^{(h)}; \theta_2))$ é uma **contração global** (*contraction mapping* de Banach!) que inverte unicamente o vetor $\delta(\theta_2)$ para qualquer candidato aos parâmetros não lineares $\theta_2 = (\Sigma, \Pi)$, alimentando o estimador GMM $\hat{\theta}_2 = \arg\min \xi(\theta)^\top Z W Z^\top \xi(\theta)$ (algoritmo de ponto fixo aninhado — NFP — ou otimização com restrições MPEC de Dubé, Fox & Su, 2012). Assim, consumidores sensíveis a preço que deixam um carro popular migram desproporcionalmente para outro carro popular, gerando padrões de substituição realistas!

#### 3. Recuperação de Custos Marginais e Simulação Contrafactual de Fusões
Uma vez estimada a demanda $\mathbf{s}(\mathbf{p})$ e sua matriz Jacobiana $\mathbf{J}(\mathbf{p})$ ($J_{jk} = \frac{\partial s_j}{\partial p_k}$), assumimos equilíbrio de **Bertrand–Nash multiproduto** onde a firma $f$ maximiza $\sum_{j \in \mathcal{F}_f} (p_j - c_j) M s_j(\mathbf{p})$. Definindo a **matriz de propriedade** $\Omega$ ($\Omega_{jk} = 1$ se $j$ e $k$ pertencem à mesma firma, e $0$ caso contrário), as $J$ condições de primeira ordem empilham-se na equação matricial fundamental da oferta estrutural:
$$\mathbf{s}(\mathbf{p}) + \big(\Omega \odot \mathbf{J}(\mathbf{p})^\top\big)(\mathbf{p} - \mathbf{c}) = \mathbf{0} \implies \widehat{\mathbf{c}} = \mathbf{p}^{\text{obs}} + \big(\Omega^{\text{pré}} \odot \mathbf{J}(\mathbf{p}^{\text{obs}})^\top\big)^{-1}\mathbf{s}(\mathbf{p}^{\text{obs}})$$
(assumindo invertibilidade da matriz $\Omega^{\text{pré}} \odot \mathbf{J}(\mathbf{p}^{\text{obs}})^\top$, garantida sob estrita dominância diagonal/Logit). Sem nunca precisar abrir a contabilidade interna das fábricas, **recuperamos o vetor exato de custos marginais econômicos $\widehat{\mathbf{c}}$**! Agora, para simular uma **fusão entre as Marcas 1 e 2** (como executamos no Módulo 6 do Python):
1. Alteramos a matriz de propriedade de $\Omega^{\text{pré}}$ para $\Omega^{\text{pós}}$ (mudando $\Omega_{12} = \Omega_{21} = 1$, internalizando a **taxa de desvio** $D_{1 \to 2} = -\frac{\partial s_2/\partial p_1}{\partial s_1/\partial p_1}$ e criando a **Pressão Altista sobre Preços** — antes de eficiências de custo, $\text{UPP}_1 = D_{1 \to 2}(p_2 - c_2)$, Farrell & Shapiro, 2010);
2. Resolvemos o novo equilíbrio não linear $\mathbf{p}^{\text{pós}} = \widehat{\mathbf{c}} - (\Omega^{\text{pós}} \odot \mathbf{J}(\mathbf{p}^{\text{pós}})^\top)^{-1}\mathbf{s}(\mathbf{p}^{\text{pós}})$;
3. Avaliamos o impacto exato sobre o bem-estar do consumidor (sob utilidade marginal da renda constante $\alpha > 0$) pela fórmula **log-sum de Small & Rosen (1981)**:
   $$\Delta \text{CS} = \frac{1}{\alpha}\left[\ln\left(1 + \sum_{j=1}^J e^{\delta_j^{\text{pós}}}\right) - \ln\left(1 + \sum_{j=1}^J e^{\delta_j^{\text{pré}}}\right)\right]$$
   e calculamos a redução percentual mínima de custos marginais (**CMCR — Compensating Marginal Cost Reduction**, Werden, 1996) que as sinergias da fusão precisariam entregar para neutralizar o aumento de preços ($\Delta \text{CS} = 0$)!

#### Exemplo Resolvido em Detalhe 0.12 — Inversão de Berry, Elasticidades Logit, Recuperação de Custos e Fusão com Small–Rosen
Imagine um analista do CADE (ou consultor de *pricing* de uma grande varejista) avaliando uma proposta de **fusão entre as duas únicas marcas internas** de uma categoria diferenciada (Marca 1 e Marca 2), competindo também com o bem externo ($j = 0$, não comprar na categoria). Sabe-se por estimação 2SLS prévia que a sensibilidade ao preço é $\alpha = 0{,}20$. Os únicos dados de mercado observados antes da fusão são:
- Marca 1: preço $p_1^{\text{pré}} = \text{R\$ } 10{,}00$, participação $s_1^{\text{pré}} = 30\%$ ($0{,}30$);
- Marca 2: preço $p_2^{\text{pré}} = \text{R\$ } 12{,}00$, participação $s_2^{\text{pré}} = 20\%$ ($0{,}20$);
- Bem externo (*outside good*): participação $s_0^{\text{pré}} = 50\%$ ($0{,}50$).

**Passo 1 — Inversão de Berry (recuperando utilidades médias $\delta_j$ e qualidades intrínsecas $\tilde{\delta}_j$):**
Aplicando $\delta_j = \ln(s_j) - \ln(s_0)$:
$$\delta_1^{\text{pré}} = \ln(0{,}30) - \ln(0{,}50) = \ln(0{,}60) = \mathbf{-0{,}5108}$$
$$\delta_2^{\text{pré}} = \ln(0{,}20) - \ln(0{,}50) = \ln(0{,}40) = \mathbf{-0{,}9163}$$
Como $\delta_j = \tilde{\delta}_j - \alpha p_j$ (onde $\tilde{\delta}_j \equiv x_j^\top \beta + \xi_j$ é a qualidade intrínseca fixa ao longo da fusão):
$$\tilde{\delta}_1 = -0{,}5108 + 0{,}20(10{,}00) = \mathbf{1{,}4892}, \qquad \tilde{\delta}_2 = -0{,}9163 + 0{,}20(12{,}00) = \mathbf{1{,}4837}$$
*(Observe o diagnóstico imediato:* embora a Marca 1 venda $50\%$ mais volume que a Marca 2, as qualidades intrínsecas $\tilde{\delta}_1 \approx 1{,}49$ e $\tilde{\delta}_2 \approx 1{,}48$ são praticamente idênticas — toda a vantagem de fatia da Marca 1 vinha do seu preço R\$ 2,00 menor!*)

**Passo 2 — Matriz de Elasticidades Próprias, Cruzadas e Taxas de Desvio (*Diversion Ratios*):**
No modelo Logit Multinomial ($\frac{\partial s_j}{\partial p_j} = -\alpha s_j(1 - s_j)$ e $\frac{\partial s_k}{\partial p_j} = +\alpha s_j s_k$ para $k \neq j$):
- *Elasticidades próprias:*
  $$\varepsilon_{11} = -\alpha p_1(1 - s_1) = -0{,}20(10)(0{,}70) = \mathbf{-1{,}40}, \qquad \varepsilon_{22} = -\alpha p_2(1 - s_2) = -0{,}20(12)(0{,}80) = \mathbf{-1{,}92}$$
- *Elasticidades cruzadas:*
  $$\varepsilon_{21} = +\alpha p_1 s_1 = 0{,}20(10)(0{,}30) = \mathbf{+0{,}60}, \qquad \varepsilon_{12} = +\alpha p_2 s_2 = 0{,}20(12)(0{,}20) = \mathbf{+0{,}48}$$
- *Taxas de desvio (qual fração dos clientes que abandonam $j$ após alta de preço migra para a rival $k$):*
  $$D_{1 \to 2} = -\frac{\partial s_2/\partial p_1}{\partial s_1/\partial p_1} = \frac{s_2}{1 - s_1} = \frac{0{,}20}{0{,}70} = \mathbf{28{,}57\%}, \qquad D_{2 \to 1} = \frac{s_1}{1 - s_2} = \frac{0{,}30}{0{,}80} = \mathbf{37{,}50\%}$$

**Passo 3 — Recuperação de Custos Marginais Ocultos (Oferta Bertrand–Nash pré-fusão):**
Para firmas monoproduto no Logit, a CPO $s_j + (p_j - c_j)\frac{\partial s_j}{\partial p_j} = 0$ simplifica-se para a fórmula fechada $p_j - c_j = \frac{1}{\alpha(1 - s_j)}$:
$$\widehat{c}_1 = 10{,}00 - \frac{1}{0{,}20(0{,}70)} = 10{,}00 - 7{,}14 = \mathbf{\text{R\$ } 2{,}86} \quad (\text{margem de } \text{R\$ } 7{,}14/\text{unid.})$$
$$\widehat{c}_2 = 12{,}00 - \frac{1}{0{,}20(0{,}80)} = 12{,}00 - 6{,}25 = \mathbf{\text{R\$ } 5{,}75} \quad (\text{margem de } \text{R\$ } 6{,}25/\text{unid.})$$
Sem ter acesso a uma única planilha de fábrica, descobrimos que a Marca 1 tem custo marginal $50\%$ menor que a Marca 2!

**Passo 4 — Simulação Contrafactual da Fusão (Marca 1 + Marca 2) e Excedente Small–Rosen:**
Antes de resolver o novo equilíbrio, o índice de **Pressão Altista sobre Preços (UPP)** já acende o alarme vermelho: $\text{UPP}_1 = D_{1\to 2}(p_2 - \widehat{c}_2) = 0{,}2857 \times 6{,}25 = +\text{R\$ } 1{,}79/\text{unid.}$ e $\text{UPP}_2 = D_{2\to 1}(p_1 - \widehat{c}_1) = 0{,}3750 \times 7{,}14 = +\text{R\$ } 2{,}68/\text{unid.}$

Após a fusão, a empresa combinada controla ambas as marcas ($\Omega_{12} = \Omega_{21} = 1$). No Logit multiproduto onde uma única firma detém as duas marcas, a CPO matricial exige que ambas adotem a **mesma margem absoluta de equilíbrio** $m^{\text{pós}} = \frac{1}{\alpha s_0^{\text{pós}}}$, onde $s_0^{\text{pós}} = \big(1 + e^{\tilde{\delta}_1 - \alpha(\widehat{c}_1 + m)} + e^{\tilde{\delta}_2 - \alpha(\widehat{c}_2 + m)}\big)^{-1}$. Resolvendo esse ponto fixo unidimensional por iteração, obtemos $m^{\text{pós}} = \mathbf{\text{R\$ } 8{,}54}$ (com $s_0^{\text{pós}} = 58{,}57\%$, pois $\frac{1}{0{,}20 \times 0{,}5857} = 8{,}54$):

| Métrica do Mercado | Pré-Fusão (Duopólio) | Pós-Fusão (Sem Sinergias) | Variação Contrafactual |
| :--- | :---: | :---: | :---: |
| Preço Marca 1 ($p_1$) | R\$ 10,00 | **R\$ 11,39** ($\widehat{c}_1 + 8{,}54$) | **$+13{,}93\%$** |
| Preço Marca 2 ($p_2$) | R\$ 12,00 | **R\$ 14,29** ($\widehat{c}_2 + 8{,}54$) | **$+19{,}05\%$** |
| Fatia Marca 1 / Marca 2 / Externa ($s_0$) | $30{,}0\%$ / $20{,}0\%$ / $50{,}0\%$ | $26{,}6\%$ / $14{,}8\%$ / $58{,}6\%$ | $+8{,}6$ p.p. expulsos p/ bem externo |
| **Excedente do Consumidor (Small–Rosen)** | **R\$ 3,4657** / cons. | **R\$ 2,6745** / cons. | **$-$R\$ 0,7913 / cons. ($-22{,}83\%$)** |

*Conferência exata da fórmula log-sum de Small–Rosen:*
$$\text{CS}^{\text{pré}} = \frac{1}{0{,}20}\ln\!\left(\frac{1}{s_0^{\text{pré}}}\right) = 5\ln(2{,}00) = \mathbf{\text{R\$ } 3{,}4657}, \qquad \text{CS}^{\text{pós}} = 5\ln\!\left(\frac{1}{0{,}5857}\right) = 5\ln(1{,}7074) = \mathbf{\text{R\$ } 2{,}6745}$$
Em um mercado de $10$ milhões de consumidores, essa fusão (sem eficiências de custo) transfere e destrói **R\$ 7,91 milhões por período** em excedente do consumidor — fornecendo ao tribunal antitruste uma estimativa objetiva, auditável e imune à arbitrariedade de definir fronteiras binárias de "mercado relevante"!

> [!WARNING]
> **Onde 90% dos Analistas Erram em IO Empírica Estrutural:**
> 1. **Estimar a Inversão de Berry por OLS ignorando a endogeneidade de preço ($\operatorname{Cov}(p_{jt}, \xi_{jt}) > 0$):** Como marcas de maior qualidade não observada ($\xi_{jt}$ alto: campanha viral, prestígio, embalagem superior) cobram preços maiores *e* vendem mais, rodar OLS na equação $\ln s_j - \ln s_0 = x_j^\top \beta - \alpha p_j + \xi_j$ atenua brutalmente $\hat{\alpha}$ (frequentemente chegando a estimar $\hat{\alpha} < 0$, sugerindo absurdamente que aumentar preço aumenta vendas!). Sem instrumentos válidos (custos, BLP ou Hausman–Nevo), toda a simulação de fusão subsequente é lixo estatístico.
> 2. **Confiar cegamente no Logit Simples quando há subsegmentos muito próximos (Armadilha IIA):** No exemplo acima, o Logit impõe que $D_{1\to 2} = \frac{s_2}{1-s_1}$ depende **apenas** das fatias de mercado. Se existisse uma Marca 3 de luxo, o Logit simples preveria a mesma proporção de migração de um carro popular para a Marca 3 de luxo que para outro carro popular — distorção que exige migrar para **Nested Logit** ou **BLP completo** sempre que houver forte heterogeneidade de segmentos!
> 3. **Subestimar o tamanho do mercado potencial $M$ (definição de $s_0$):** Se o analista superestima $M$ (ex.: contando crianças e idosos em um mercado de cerveja), $s_0$ fica artificialmente inchado, o modelo conclui que quase todos os clientes fogem para o bem externo em vez de migrar para o rival, subestimando gravemente as taxas de desvio $D_{1\to 2}$ e aprovando fusões anticompetitivas!

---

### 0.6.3 Entrada Empírica (Bresnahan–Reiss), Leilões Estruturais (GPV) e Jogos Dinâmicos (Ericson–Pakes & Aguirregabiria–Mira)

Além de demanda e fusões, a fronteira da IO empírica estrutural (Aguirregabiria, 2021) abrange três pilares complementares de altíssimo impacto:

1. **Modelos Empíricos de Entrada (Bresnahan & Reiss, 1991):** E quando **não temos dados de preços nem de quantidades**, apenas a contagem $N_m$ de firmas operando em cada cidade isolada $m$ (ex.: farmácias, dentistas, concessionárias, agências bancárias) e a população $S_m$ da cidade? **Timothy Bresnahan e Peter Reiss (1991)** mostraram que a condição de equilíbrio de livre entrada — a $N$-ésima firma entra se e somente se o lucro com $N$ firmas for não negativo ($\Pi_N(S_m) \ge 0 > \Pi_{N+1}(S_m)$) — identifica diretamente a **velocidade com que a entrada destrói margens monopolistas** via *Probit Ordenado*! Definindo o **limiar populacional de entrada** $S_N$ necessário para sustentar $N$ firmas e o limiar *per firma* $s_N \equiv S_N / N = F(N) / V(N)$, se a entrada não alterasse margens ($V(N)$ constante e $F(N)$ constante), a razão $s_N / s_1$ seria sempre igual a $1$. Se $s_N / s_1 > 1$, cada novo competidor requer mais clientes per firma para cobrir seus custos fixos porque **as margens variáveis $V(N)$ caíram**! Em seu estudo empírico clássico sobre serviços locais nos EUA (e reproduzido no Módulo 6 do nosso Python), Bresnahan e Reiss descobriram uma lei empírica notável: **quase toda a convergência para margens competitivas ocorre entre o 1º, o 2º e o 3º entrante**, com $s_N / s_{N-1} \to 1$ rapidamente a partir de $N = 3$ a $5$ firmas!

2. **Econometria Estrutural de Leilões (Guerre, Perrigne & Vuong — GPV, 2000):** Em um leilão de 1º preço com $N \ge 2$ licitantes simétricos (IPV), o econometrista observa apenas os **lances** $b_i$, nunca as **valorações privadas verdadeiras** $v_i$. **Guerre, Perrigne & Vuong (2000)** revolucionaram a área ao inverter diretamente a condição de primeira ordem do $\text{BNE}$ em termos da distribuição observável dos lances $G(b)$ e de sua densidade $g(b) > 0$:
   $$v_i = \xi(b_i;\, G, g) = b_i + \frac{1}{N - 1}\,\frac{G(b_i)}{g(b_i)}$$
   Essa equação mágica de identificação não paramétrica permite estimar $G$ e $g$ por *kernel* em dois estágios a partir dos lances observados, **recuperar a distribuição latente das valorações $F(v)$ sem nenhuma hipótese paramétrica**, detectar *shading* anômalo (indício de cartel em licitações públicas!) e simular o preço de reserva ótimo de Myerson!

3. **Jogos Dinâmicos Empíricos: Equilíbrio de Markov Perfeito (Ericson–Pakes, 1995; Hotz–Miller; Aguirregabiria & Mira, 2007):** Quando decisões de entrada, saída, investimento em capacidade, redes de lojas ou P&D envolvem custos irrecuperáveis e impactos intertemporais duradouros, o equilíbrio estático não basta. O arcabouço dinâmico de **Ericson & Pakes (1995)** modela a indústria como um jogo estocástico de **Equilíbrio de Markov Perfeito (MPE)**, onde cada firma escolhe sua ação $a_{it}$ dado o vetor de estados relevantes $\mathbf{x}_t$ (estoques de capital, qualidade, incumbentes) para maximizar a equação de Bellman:
   $$V_i(\mathbf{x}_t, \varepsilon_{it}) = \max_{a_{it}} \left\{ \pi_i(a_{it}, \mathbf{x}_t) + \varepsilon_{it}(a_{it}) + \beta\,\mathbb{E}\big[V_i(\mathbf{x}_{t+1}, \varepsilon_{i,t+1}) \mid a_{it}, \mathbf{x}_t, \sigma_{-i}\big] \right\}$$
   Resolver o MPE dentro de um algoritmo de estimação (*Nested Fixed Point* de Rust, 1987) era computacionalmente proibitivo devido à maldição da dimensionalidade e à multiplicidade de equilíbrios. A revolução econométrica veio com a representação via **Probabilidades Condicionais de Escolha (CCP — Hotz & Miller, 1993)**, o método em dois estágios de **Bajari, Benkard & Levin (BBL, 2007)** e o **Estimador de Pseudo-Verossimilhança Aninhada (NPL — Aguirregabiria & Mira, 2007)**, que estimam primeiro as probabilidades de escolha observadas nos dados $\hat{P}(a_i \mid \mathbf{x})$ para inverter a função valor $V_i(\mathbf{x})$ diretamente por álgebra linear — viabilizando hoje a estimação estrutural de guerras de expansão varejista (Walmart vs. Kmart — Jia, 2008), investimentos em energia renovável, entrada de redes hospitalares e dinâmica de patentes farmacêuticas!

---
## 0.7 Dossiês Históricos e Culturais — A Teoria em Ação no Mundo Real

### Dossiê 1 — A Guerra das Plataformas Bilaterais: Visa/Mastercard, Mercado Livre, Uber e *Epic Games vs. Apple*

Nenhum setor ilustra melhor a revolução teórica de **Rochet & Tirole (2003, 2006)** e **Armstrong (2006)** do que a arquitetura de preços das grandes plataformas globais:

- **Redes de Cartões (Visa, Mastercard e a *Interchange Fee*):** Como convencer simultaneamente dezenas de milhões de portadores a usar cartão e milhões de lojistas a aceitá-lo? As bandeiras construíram um sistema de quatro partes calibrado pela **tarifa de intercâmbio (*interchange fee*)**: o banco credenciador do lojista paga ao banco emissor do portador uma taxa tipicamente entre **$1{,}5\%$ e $2{,}5\%$** em crédito (nos EUA) ou limitada regulatoriamente ($0{,}2\%$ em débito e $0{,}3\%$ em crédito na União Europeia desde 2015; no Brasil, o Banco Central impôs teto de $0{,}5\%$ no débito em 2018 e $0{,}7\%$ no pré-pago em 2023). Essa transferência financia diretamente o **subsídio ao lado mais elástico** — anuidade zero, 30 dias sem juros, milhas e *cashback* ($p_B < c_B$)! Quando reguladores cortaram o intercâmbio nos EUA (Emenda Durbin de 2010 sobre cartões de débito, reduzindo a taxa média de US\$ 0,44 para cerca de US\$ 0,21), estudos empíricos documentaram o clássico **efeito colchão d'água (*waterbed effect*)**: bancos reduziram contas gratuitas e programas de recompensa no débito, confirmando a não-neutralidade da estrutura de preços!
- **Mercado Livre e Uber (Ignição, *Multi-Homing* e Ecossistemas):** Na América Latina, o **Mercado Livre** superou o problema *chicken-and-egg* e a baixa confiança logística criando seu próprio ecossistema integrado (**Mercado Pago** + **Mercado Envios**), transformando um *marketplace* replicável em um fosso de liquidez e entrega no mesmo dia que movimentou mais de **US\$ 44 bilhões em GMV (volume bruto de mercadorias)** e **US\$ 180 bilhões em TPV (volume de pagamentos)** em 2023–2024. Já a **Uber** demonstrou o limite do poder de mercado quando **ambos os lados fazem *multi-homing***: como passageiros e motoristas instalam simultaneamente Uber, Lyft, 99 e inDrive sem custo de troca elevado, a plataforma queimou mais de **US\$ 30 bilhões acumulados em subsídios** durante sua primeira década numa guerra de atrito até atingir escala crítica, precificação dinâmica (*surge pricing*) e lucratividade operacional sustentável a partir de 2023.
- ***Epic Games vs. Apple* (2020–2025) — O Gargalo Competitivo no Tribunal:** Em agosto de 2020, a criadora do jogo *Fortnite* desafiou frontalmente a **comissão de $30\%$** da App Store da Apple e sua cláusula ***anti-steering*** (proibição de direcionar jogadores para pagamentos mais baratos fora do iOS). O julgamento foi uma aula viva de **Armstrong (2006)**: como usuários de iPhone praticam ***single-homing* estrito** no sistema operacional iOS (alto custo de troca de ecossistema), a Apple detém um **gargalo competitivo monopolista** sobre o acesso dos desenvolvedores (*multi-homing*) a mais de $1{,}4$ bilhão de usuários de alta renda! Embora a Justiça Federal americana tenha rejeitado a tese de que a Apple é um monopolista ilegal no mercado amplo de transações de jogos digitais, condenou permanentemente a cláusula *anti-steering* da Apple sob a lei da Califórnia (confirmada pela Suprema Corte em janeiro de 2024 e reforçada por ordem judicial dura em abril de 2025), enquanto na Europa o **DMA** obrigou a Apple a abrir o iOS para lojas de aplicativos de terceiros e pagamentos alternativos — redesenhando em tempo real a fronteira entre eficiência de ecossistema e abuso de *gatekeeper*.

---

### Dossiê 2 — Leilões que Valem Trilhões: O Espectro da FCC (Milgrom & Wilson) e a Máquina do Google Ads (Hal Varian)

Duas aplicações diretas da Seção 0.3.5 transferiram literalmente **trilhões de dólares** com precisão matemática sem precedentes:

- **O Leilão de Espectro da FCC (1994–presente):** Até 1993, o governo americano distribuía frequências de rádio e telefonia celular por audiências burocráticas lentas ou **loterias** — gerando especulação bilionária sem eficiência alocativa. Em 1994, a *Federal Communications Commission* (FCC) adotou o formato **SMRA (*Simultaneous Multiple-Round Auction*)** desenhado por **Paul Milgrom, Robert Wilson e Preston McAfee**. O primeiro grande leilão (PCS, 1994–1995) arrecadou **US\$ 7,7 bilhões** — muito acima de todas as estimativas oficiais — alocando licenças complementares de forma eficiente. Nos 30 anos seguintes, o formato foi adotado em dezenas de países (incluindo os leilões de 4G e **5G da Anatel no Brasil em 2021**, que movimentaram **R\$ 47,2 bilhões** entre outorga e compromissos de investimento), superando **US\$ 200 bilhões apenas nos EUA** (com destaque para o leilão C-Band 5G em 2021, recorde histórico de **US\$ 81,1 bilhões**!). Em 2016–2017, Milgrom liderou ainda o **Broadcast Incentive Auction** da FCC, um leilão combinatório bilateral inédito que recomprou espectro de emissoras de TV aberta e o revendeu a operadoras móveis usando algoritmos de otimização inteira em tempo real — consagrando o **Prêmio Nobel de 2020**.
- **Google Ads (AdWords) — A Máquina de US\$ 230+ Bilhões/Ano:** Em 2002, o Google contratou **Hal Varian** (autor da bíblia microeconômica citada neste capítulo e hoje economista-chefe da empresa) para analisar e refinar seu leilão de anúncios patrocinados em buscas. Diferentemente de rivais pioneiros (como a Overture/Yahoo, que usava 1º preço puro e sofria serrote constante de lances), o Google combinou o **leilão GSP (*Generalized Second Price*)** com o ***Quality Score*** (ranqueando por $\text{Ad Rank}_i = b_i \cdot \text{CTR}_i^{\text{esp}} \cdot \text{Relevância}_i$ e cobrando apenas o mínimo necessário para vencer o rival imediatamente abaixo). Essa engenhosa síntese microeconômica resolveu três problemas simultâneos: eliminou a instabilidade de lances do 1º preço, impediu anúncios irrelevantes de comprar o topo da página (protegendo o lado gratuito da plataforma bilateral!) e permitiu que milhões de pequenas empresas participassem sem precisar de exércitos de negociadores. Resultado: a receita anual de publicidade da Alphabet ultrapassou **US\$ 237 bilhões em 2023** e superou **US\$ 264 bilhões em 2024**, tornando o mecanismo GSP/VCG provavelmente a aplicação comercial de Teoria dos Jogos mais rentável da história humana.

---

### Dossiê 3 — Anatomia Real de Cartéis: OPEC, De Beers e o Cartel Global das Vitaminas

A teoria dos jogos repetidos (Seção 0.3.3 — **Teorema Folk**, $\delta^*$, **Green–Porter** e **Abreu**) ganha carne e osso quando examinamos a ascensão e a queda dos maiores cartéis da história moderna:

1. **OPEC (Organização dos Países Exportadores de Petróleo):** Criada em 1960 (e ampliada como OPEC+ em 2016), demonstra simultaneamente o poder e a fragilidade do Teorema Folk. Entre 1973 e 1980, cortes coordenados multiplicaram o barril de cerca de **US\$ 3 para mais de US\$ 35**. Porém, como a demanda de petróleo é **muito inelástica no curto prazo** ($|\varepsilon_{\text{CP}}| \approx 0{,}05$–$0{,}10$), mas **elástica no longo prazo** (carros econômicos, energia nuclear, gás natural e *shale oil* americano), cada membro enfrentou um incentivo gigantesco de desvio ($\pi^D \gg \pi^M$) produzindo acima de sua cota! Quando a trapaça generalizada explodiu em 1985–1986 e novamente em março de 2020 (disputa Arábia Saudita vs. Rússia), a Arábia Saudita executou exatamente a **punição de Green–Porter / Abreu**, inundando o mercado para derrubar os preços e restaurar a disciplina das cotas.
2. **De Beers (O Monopólio Centenário dos Diamantes):** Por quase um século (1930–2000), a sul-africana De Beers controlou entre **$80\%$ e $85\%$** da oferta mundial de diamantes brutos por meio de sua *Central Selling Organisation*. Como sobreviveu tanto tempo à **Conjectura de Coase** (diamantes são o bem durável por excelência!)? Por três pilares de IO pura: (i) a lendária campanha de marketing *"A Diamond Is Forever"* (1947), que transformou anéis de noivado em bens emocionalmente **inrevendíveis**, destruindo o mercado secundário; (ii) estoques gigantescos (*buffer stocks*) usados como ameaça crível de punição contra mineradoras rebeldes (como fez contra o Zaire em 1981); e (iii) venda em lotes fechados (*sights*, *bundling* puro obrigatório!). O cartel só perdeu hegemonia na virada dos anos 2000 com descobertas independentes gigantes no Canadá, Rússia (Alrosa) e Austrália (Argyle) — elevando o número $N$ de produtores fora do pacto — e hoje enfrenta a disrupção tecnológica dos diamantes cultivados em laboratório.
3. **O Cartel Global das Vitaminas ("Vitamins Inc.", 1990–1999):** O caso mais famoso da história moderna do antitruste! Executivos seniores da **F. Hoffmann-La Roche** (Suíça), **BASF** (Alemanha), **Rhône-Poulenc** (França), **Takeda** e **Eisai** (Japão) dividiram globalmente fatias de mercado e fixaram preços de 16 vitaminas (A, C, E, B2, B5, betacaroteno) em reuniões secretas em Zurique e Basileia, utilizando planilhas rigorosas de auditoria mensal de vendas (*monitoring* perfeito para evitar o problema de Green–Porter!) e compras compensatórias no fim do ano para quem vendesse acima da cota. O cartel extraiu sobrepreços estimados entre **$25\%$ e $50\%$** (transferência superior a **US\$ 5 bilhões** dos consumidores mundiais). Como desmoronou? Por um desenho brilhante de **Teoria dos Jogos aplicada ao Direito**: o **Programa de Leniência Corporativa do DOJ (reformulado em 1993)** concedia **imunidade criminal e zero multa** exclusivamente ao **primeiro delator** (*race to the courthouse*)! Essa regra transformou a estabilidade cooperativa do cartel em um **Dilema dos Prisioneiros instantâneo**: em 1999, a francesa **Rhône-Poulenc** delatou o esquema para escapar das penas, detonando multas recordes à época — **US\$ 500 milhões para a Hoffmann-La Roche** (e prisão nos EUA para executivos europeus), **US\$ 225 milhões para a BASF** nos EUA e **€ 855 milhões na União Europeia** — consolidando os acordos de leniência (inclusive no **CADE** brasileiro!) como a arma mais letal contra cartéis.

---

### Dossiê 4 — A Nova Fronteira Antitruste e Algorítmica: Fusões com BLP, *RealPage* e Colusão de IA

Na última década, a IO empírica estrutural (Seção 0.6) e a economia da IA (Seção 0.5.3) saíram dos periódicos acadêmicos para o centro das decisões judiciais e regulatórias mais importantes do planeta:

- **BLP nos Tribunais Antitruste:** Desde o caso pioneiro *FTC vs. Staples/Office Depot* (1997) e os estudos seminais de **Aviv Nevo (2000, 2001)** sobre a indústria de cereais matinais (*ready-to-eat cereal*) e de **Miller & Weinberg (2017)** sobre a *joint venture* **MillerCoors** (que documentaram aumentos coordenados de preços de $6\%$ a $8\%$ após a fusão!), simulações contrafactuais de demanda diferenciada (Nested Logit / BLP) + cálculo de **UPP** e **CMCR** tornaram-se rotina obrigatória em análises de atos de concentração no DOJ, FTC, Comissão Europeia e **DEE/CADE** no Brasil (como nos casos *Ambev*, *Kroton–Estácio* — vetado pelo CADE em 2017 —, *Itaú–XP* e *Azzas 2154 / Arezzo–Soma*). Em vez de discutir abstratamente "qual é o mercado relevante?", o modelo estrutural mede diretamente para onde os clientes migram (*diversion ratios*) e quanta eficiência de custos é necessária para proteger o consumidor!
- **O Caso *RealPage* e a Colusão Algorítmica na Prática (2024–2025):** Em agosto de 2024, o Departamento de Justiça dos EUA (DOJ) e 10 procuradores-gerais estaduais processaram a **RealPage**, fornecedora do software de precificação algorítmica *YieldStar/AI Revenue Management* usado por grandes administradoras imobiliárias que controlavam milhões de apartamentos nos EUA. Segundo a acusação, o algoritmo ingeria **dados privados e não públicos** de preços e ocupação de proprietários concorrentes e recomendava aumentos sincronizados de aluguéis (inclusive deixando apartamentos vazios em vez de cortar preços!), punindo gestores que rejeitassem as recomendações do software — um arquétipo moderno de cartel *hub-and-spoke* algorítmico! Paralelamente, o estudo empírico de **Assad, Clark, Ershov & Xu (2024, *Journal of Political Economy*)** sobre o varejo de combustíveis na Alemanha forneceu a primeira grande evidência causal em dados reais da previsão de **Calvano et al. (2020)**: quando **apenas um** posto de um duopólio local adotou software de precificação algorítmica, as margens pouco mudaram; mas quando **ambos os rivais** adotaram precificação algorítmica, as margens saltaram **$28\%$**! Entre 2024 e 2026, autoridades na UE, EUA, Reino Unido (CMA) e Brasil (CADE) passaram a incorporar cientistas de dados especializados em auditoria de algoritmos de precificação e *ranking* para enfrentar essa nova fronteira do poder de mercado.

---

## 0.8 Matriz de Decisão Integrada — Quatro Perfis Profissionais

Como transformar a densidade matemática de MWG, Fudenberg–Tirole, Rochet–Tirole e BLP em vantagem competitiva concreta no dia a dia? A matriz abaixo sintetiza as aplicações imediatas de cada bloco do Capítulo 0 para quatro perfis estratégicos:

| Bloco Teórico do Capítulo 0 | Administrador Corporativo (CEO / CFO / CMO) | Investidor / Analista de Mercado (*Buy-Side* / *Sell-Side*) | Formador de Políticas / Regulador (CADE / BC / Agências) | Consultor / Cientista de Dados (*Pricing* / *Tech*) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1 Dualidade, Slutsky e Incerteza** | Medir elasticidades próprias/cruzadas antes de reajustes; evitar *sunk cost fallacy*; calibrar seguros e *hedges* corporativos. | Quantificar sensibilidade de receita a choques de renda vs. preço; formalizar aversão ao risco ($r_R$) e prêmio de risco exigido em portfólios (ponte p/ Cap. 5). | Avaliar impacto distributivo de impostos indiretos e tarifas via $\text{EV}$ e $\text{CV}$ (em vez de $\Delta \text{CS}$ enviesado); desenhar programas sociais. | Validar racionalidade (GARP) em painéis de consumo; estimar sistemas flexíveis (AIDS/CES) e decompor efeito substituição vs. renda em testes A/B. |
| **0.2 Firma, Equilíbrio Geral e Informação** | Desenhar remuneração variável ótima ($\beta^* = \frac{1}{1+rc\sigma^2}$); usar garantias/sinalização para vencer seleção adversa; explorar economias de escopo. | Avaliar governança corporativa (problemas Principal–Agente); usar ativos de Arrow–Debreu / SDF como base de *valuation* de derivativos e crédito. | Tributar externalidades (Pigou) vs. *cap-and-trade*; desenhar concessões de monopólios naturais subaditivos (Laffont–Tirole) sem captura regulatória. | Construir modelos de *credit scoring* e *pricing* de seguros mitigando seleção adversa; desenhar menus de contratos compatíveis em incentivos (IC/IR). |
| **0.3 Teoria dos Jogos e Leilões** | Evitar Maldição do Vencedor em M&A e licitações; estruturar comprometimentos críveis (*SPE*); otimizar lances em Google/Meta Ads (GSP/VCG). | Modelar guerras de atrito em setores hipercompetitivos; precificar prêmios de aquisição sob valor comum; antecipar retaliações em oligopólios. | Desenhar leilões de espectro 5G, energia e concessões (SMRA/CCA, preço de reserva de Myerson); calibrar programas de leniência para quebrar cartéis. | Programar algoritmos de *auto-bidding* em *ad tech* (VCG/GSP); simular jogos dinâmicos e testar robustez de estratégias contra desvios rivais. |
| **0.4 Organização Industrial Clássica** | Implementar tarifas em duas partes, versionamento (Mussa–Rosen) e *bundling*; eliminar dupla marginalização na cadeia; escolher postura (*Top Dog* vs. *Fat Cat*). | **Formalizar o *Moat* de Buffett/Porter:** traduzir diferenciação (Hotelling/Shaked–Sutton), escala/HHI, *switching costs* e barreiras irrecuperáveis em ROIC sustentável! | Distinguir práticas verticais eficientes (fim da dupla marginalização) de fechamento anticompetitivo (*tying*/exclusividade); monitorar $\text{HHI}/|\varepsilon|$. | Construir motores de precificação não linear e *bundling* ótimo; mapear matrizes de *diversion ratios* entre SKUs para maximizar margem de portfólio. |
| **0.5 Plataformas Bilaterais e IA** | Subsidiar o lado elástico/gerador de externalidade ($p_B < c_B$) e monetizar o lado *multi-homing*; vencer *chicken-and-egg* antes de monetizar; auditar *pricing* de IA. | Avaliar unit economics de plataformas separando *single-homing* (alto poder de preço!) de *multi-homing* bilateral (guerra de subsídios!); monitorar risco regulatório (DMA). | Calibrar regulação *ex ante* de *gatekeepers* considerando *waterbed effects*; proibir *anti-steering*; auditar algoritmos contra colusão autônoma (Calvano et al.). | Modelar elasticidades cruzadas ($\alpha_B, \alpha_S$) em *marketplaces*; executar testes de impulso-resposta em agentes de RL para *compliance* antitruste. |
| **0.6 IO Empírica Estrutural** | Simular contrafactualmente impacto de fusões, aquisições e lançamento de novos produtos antes de alocar bilhões em *CapEx*. | Estimar margens unitárias latentes ($\widehat{c}_j$) de empresas fechadas ou concorrentes a partir de *market shares* e preços observáveis! | Aprovar, restringir ou vetar fusões via BLP, UPP, Small–Rosen ($\Delta \text{CS}$) e CMCR; inferir competição local sem dados de preço via Bresnahan–Reiss. | Implementar *pipelines* estruturais de demanda (Inversão de Berry / BLP / Nested Logit) e estimadores CCP/NPL para decisões dinâmicas de expansão de lojas. |

---

## 0.9 Projeto Prático "Mãos-à-Obra" e Walkthrough (`cap00_microeconomia_jogos_oi_plataformas.py`)

Toda a arquitetura teórica das Seções 0.1 a 0.6 foi traduzida em um laboratório computacional completo, executável e **100% escrito em biblioteca padrão do Python (stdlib pura — zero dependências externas obrigatórias)**: [cap00_microeconomia_jogos_oi_plataformas.py](../projetos_praticos/cap00_microeconomia_jogos_oi_plataformas.py). O diagrama abaixo ilustra o fluxo integrado dos seis módulos implementados e validados:

```mermaid
flowchart TD
    IN["Parâmetros Primitivos (Preferências, Custos, Payoffs, Market Shares)"] --> M1["Módulo 1: Dualidade CES (Roy, Shephard, Slutsky, EV/CS/CV)"]
    IN --> M2["Módulo 2: Nash 2x2 e Oligopólios (Bertrand, Cournot-HHI, Stackelberg)"]
    IN --> M3["Módulo 3: Teorema Folk (delta*) e Q-Learning (Calvano et al.)"]
    IN --> M4["Módulo 4: Leilões Monte Carlo (Myerson, Winner's Curse, VCG vs GSP)"]
    IN --> M5["Módulo 5: Plataformas Bilaterais (Rochet-Tirole e Gargalo de Armstrong)"]
    IN --> M6["Módulo 6: IO Empírica (Inversão de Berry, Fusão Logit, Bresnahan-Reiss)"]
    M1 --> OUT["Validação Quantitativa Integrada (Exit Code 0 | Precisão < 1e-8)"]
    M2 --> OUT
    M3 --> OUT
    M4 --> OUT
    M5 --> OUT
    M6 --> OUT
```

A seguir, documentamos os **resultados numéricos reais** validados na execução direta do script (Python 3.14, `PYTHONIOENCODING="utf-8"`, `exit code 0`), conectando cada saída à teoria canônica do capítulo.

### Módulo 1 — Dualidade do Consumidor (CES) & Decomposição de Slutsky
Calibramos um consumidor com utilidade CES ($\alpha_1 = 0{,}45$, $\alpha_2 = 0{,}55$, elasticidade de substituição $\sigma = 2{,}00$, logo $\rho = 0{,}50$), renda $w = \text{R\$ } 1.000{,}00$ e preços iniciais $p_1^0 = 10{,}00$, $p_2^0 = 10{,}00$, aplicando um **choque de $+25\%$ em $p_1$** ($p_1^1 = 12{,}50$):
- **Verificação numérica da Trindade da Dualidade (em $p^0, w$):**
  - Identidade de Roy: $x_1(p, w) = 40{,}099010$ vs. $-\frac{\partial v/\partial p_1}{\partial v/\partial w} = 40{,}099010$ (**erro = $7{,}17 \times 10^{-8}$**).
  - Lema de Shephard: $h_1(p, u^0) = 40{,}099010$ vs. $\frac{\partial e}{\partial p_1} = 40{,}099010$ (**erro = $7{,}10 \times 10^{-9}$**).
  - Equação de Slutsky Própria: $\frac{\partial x_1}{\partial p_1} = -6{,}411871 = \underbrace{-4{,}803941}_{\partial h_1/\partial p_1} + \underbrace{(-1{,}607931)}_{-x_1 \partial x_1/\partial w}$ (**erro = $3{,}10 \times 10^{-9}$**).
  - Simetria da Matriz de Slutsky: $\frac{\partial h_1}{\partial p_2} = 4{,}803941$ vs. $\frac{\partial h_2}{\partial p_1} = 4{,}803941$ (**erro de simetria = $2{,}49 \times 10^{-9}$**).
- **Decomposição Finita de Hicks e Medidas de Bem-Estar (+25% em $p_1$):**
  - O consumo do bem 1 cai $-12{,}1980$ unidades (de $40{,}0990$ para $27{,}9010$), decompondo-se em **$-9{,}7653$ unidades de Efeito Substituição ($80{,}1\%$)** e **$-2{,}4327$ unidades de Efeito Renda ($19{,}9\%$)**.
  - Ordenação exata de bem-estar para bem normal sob aumento de preço:

$$\text{EV} = \text{R\$ } 80{,}20 \;<\; |\Delta \text{CS}| = \text{R\$ } 83{,}60 \;<\; \text{CV} = \text{R\$ } 87{,}19$$

### Módulo 2 — Teoria dos Jogos (Nash $2 \times 2$) & Comparativo de Oligopólio
Na Parte A, o solucionador $2 \times 2$ identifica exatamente todos os equilíbrios puros e mistos: Dilema dos Prisioneiros (puro único $(1,1)$), *Hawk–Dove* (dois puros assimétricos $(0,1)$ e $(1,0)$ + misto $(0{,}500;\, 0{,}500)$) e *Matching Pennies* (nenhum puro + misto único $(0{,}500;\, 0{,}500)$). Na Parte B, sob demanda linear $P = 100 - Q$ e $c = 20$, comparamos todas as estruturas canônicas:

| Estrutura de Mercado | Preço ($P$) | Quantidade ($Q$) | Lucro Total ($\Pi$) | Índice de Lerner ($L$) | HHI | Excedente ($\text{CS}$) | Peso Morto ($\text{DWL}$) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Comp. Perfeita / Bertrand Homogêneo | 20,00 | 80,00 | 0,00 | 0,000 | 0 | 3.200,00 | 0,00 |
| Bertrand Diferenciado ($\gamma = 0{,}6$) | 42,86 | 71,43 | 1.632,65 | 0,533 | 5.000 | 2.040,82 | 326,53 |
| Cournot ($N = 10$ firmas) | 27,27 | 72,73 | 528,93 | 0,267 | 1.000 | 2.644,63 | 26,45 |
| Cournot ($N = 5$ firmas) | 33,33 | 66,67 | 888,89 | 0,400 | 2.000 | 2.222,22 | 88,89 |
| Cournot ($N = 3$ firmas) | 40,00 | 60,00 | 1.200,00 | 0,500 | 3.333 | 1.800,00 | 200,00 |
| Cournot ($N = 2$ firmas) | 46,67 | 53,33 | 1.422,22 | 0,571 | 5.000 | 1.422,22 | 355,56 |
| Stackelberg (Líder vs. Seguidora) | 40,00 | 60,00 | 1.200,00 | 0,500 | 5.556 | 1.800,00 | 200,00 |
| Monopólio / Cartel Perfeito | 60,00 | 40,00 | 1.600,00 | 0,667 | 10.000 | 800,00 | 800,00 |

- **Verificações analíticas exatas:** Em Cournot $N=2$, $L = 0{,}571429 = \text{HHI}/|\varepsilon| = 0{,}571429$; em Stackelberg, a Líder aufere lucro $\text{R\$ } 800{,}00$ contra $\text{R\$ } 400{,}00$ da Seguidora (razão exata $2:1$, quantificando a vantagem do primeiro entrante sob substitutos estratégicos!).

### Módulo 3 — Teorema Folk ($\delta^*$) & Colusão Algorítmica por Q-Learning (Calvano et al., 2020)
No duopólio diferenciado Logit com os parâmetros exatos de Calvano et al. ($a_1 = a_2 = 2{,}0$, $a_0 = 0{,}0$, $c = 1{,}0$, $\mu = 0{,}25$), obtemos por bisseção exata:
- Equilíbrio de Bertrand–Nash: $p^N = 1{,}4729$, $\pi^N = 0{,}2229$;
- Equilíbrio de Monopólio/Cartel: $p^M = 1{,}9250$, $\pi^M = 0{,}3375$;
- Melhor Desvio Unilateral contra $p^M$: $p^D = 1{,}6617$, $\pi^D = 0{,}4117$;
- **Fator de Desconto Crítico (Teorema Folk / *Grim Trigger*):** $\delta^*_{\text{Logit}} = \frac{0{,}4117 - 0{,}3375}{0{,}4117 - 0{,}2229} = 0{,}3931$.

Em seguida, treinamos dois agentes **Q-Learning independentes** (sem nenhuma comunicação!) por $240.000$ períodos em 5 sessões independentes ($\alpha = 0{,}15$, $\delta = 0{,}95$, grade de $m = 8$ preços):
- **Colusão Tácita Emergente:** O preço médio convergiu para **$\bar{p} = 1{,}7416$** (muito acima de $p^N = 1{,}4729$), com **Índice de Colusão médio $\Delta = 0{,}739$** ($73{,}9\%$ do lucro extra de um cartel perfeito — atingindo $\Delta = 0{,}993$ e $\bar{p} = 1{,}8927$ na Sessão 2!).
- **Prova do Mecanismo de Recompensa–Punição (Teste de Impulso–Resposta na Sessão 2):**
  - Em $t = -1$: ambos praticam preço colusivo $(1{,}8927;\, 1{,}8927)$.
  - Em $t = 0$: forçamos o Agente 1 a desviar para $p_1 = 1{,}5052$ (próximo a $p^N$).
  - Em $t = +1$: o Agente 2 **retalia instantaneamente**, derrubando seu preço em **$-0{,}3875$** para $p_2 = 1{,}5052$!
  - Em $t = +2$: ambos atravessam o segundo período de guerra de preços $(1{,}5052;\, 1{,}5052)$.
  - Em $t = +3$ em diante: ambos **restauram sincronizadamente** o preço colusivo $(1{,}8927;\, 1{,}8927)$! Um algoritmo de 30 linhas de Python redescobriu espontaneamente o Teorema Folk!

### Módulo 4 — Simulador Monte Carlo de Leilões (Myerson, Valor Comum e VCG vs. GSP)
1. **Teorema da Equivalência de Receitas ($25.000$ leilões, $v_i \sim U[0, 100]$, $N = 5$):**
   - Receita teórica exata de Myerson: **R\$ 66,67** ($\frac{N-1}{N+1} \cdot 100$).
   - 1º Preço Selado ($\text{BNE}$): média **R\$ 66,52** | desvio-padrão **R\$ 11,45**.
   - 2º Preço (Vickrey / Inglês): média **R\$ 66,51** | desvio-padrão **R\$ 17,86**.
   - Diferença relativa de receita de apenas **$0{,}016\%$** — confirmando a equivalência de receita esperada *e* provando que o 1º Preço tem variância drasticamente menor!
2. **Maldição do Vencedor (Valor Comum $V \sim U[40, 100]$, ruído $U[-15, +15]$, $N = 6$, 2º Preço):**
   - Licitantes ingênuos ($b_i = s_i$): lucro médio do vencedor de **$-$R\$ 6,35** (prejuízo sistemático garantido!).
   - Licitantes bayesianos (ajuste de Milgrom–Weber): lucro médio positivo de **$+$R\$ 3,65**!
3. **Anúncios Digitais — VCG vs. GSP (3 *slots*, CTRs $= [12\%, 8\%, 4\%]$, valores $v = [10, 8, 6, 4, 2]$):**
   - **VCG** gera CPCs de $[\text{R\$ } 6{,}00;\; \text{R\$ } 5{,}00;\; \text{R\$ } 4{,}00]$ e receita total por impressão de **R\$ 1,2800**, idêntica à receita do **GSP no equilíbrio *locally envy-free* (EOS)** (**R\$ 1,2800**).
   - Se os anunciantes jogassem ingenuamente $b_i = v_i$ no GSP (receita R\$ 1,6000), o script comprova a **não-veracidade do GSP**: o Anunciante 1 ganha $0{,}2400$ no *Slot* 1, mas saltaria para $0{,}3200$ ao rebaixar seu lance para cair ao *Slot* 2!

### Módulo 5 — Motor de Mercados de Dois Lados (Rochet–Tirole & Armstrong)
Com custos marginais $c_B = \text{R\$ } 4{,}00$, $c_S = \text{R\$ } 3{,}00$ e externalidades cruzadas assimétricas ($\alpha_B = 6{,}0$, $\alpha_S = 24{,}0$ — compradores geram altíssimo valor para vendedores):

| Regime de Precificação | $p_B$ (R\$) | $p_S$ (R\$) | Margem $p_B - c_B$ | Base $N_B$ | Base $N_S$ | Lucro Total ($\Pi$) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1. Unilateral Ingênuo (em silos) | $+6{,}20$ | $+9{,}97$ | $+2{,}20$ | $0{,}122$ | $0{,}317$ | $2{,}48$ |
| 2. Bilateral Ótimo (Rochet–Tirole) | **$-0{,}95$** | **$+14{,}29$** | **$-4{,}95$** | **$0{,}643$** | **$0{,}689$** | **$4{,}59$** |
| 3. Gargalo Competitivo (B: SH, S: MH) | **$-2{,}55$** | **$+14{,}50$** | **$-6{,}55$** | $0{,}500$ | $0{,}523$ | $2{,}74$ |

- A precificação bilateral ótima produz **subsídio explícito abaixo de zero ($p_B^* = -\text{R\$ } 0{,}95 < c_B = \text{R\$ } 4{,}00$)** — financiado pela margem de $+\text{R\$ } 11{,}29$ no lado $S$ —, ampliando a base de compradores em **$+426{,}3\%$** e o lucro total em **$+85{,}5\%$** frente à gestão unilateral! E sob o **Gargalo Competitivo de Armstrong (2006)** (compradores *single-homing*, vendedores *multi-homing*), a competição feroz pelos compradores aprofunda ainda mais o subsídio ($p_B = -\text{R\$ } 2{,}55$), enquanto cada plataforma extrai tarifa monopolista ainda maior ($p_S = \text{R\$ } 14{,}50$) dos vendedores!

### Módulo 6 — Organização Industrial Empírica (Inversão de Berry, Simulação de Fusão & Bresnahan–Reiss)
1. **Inversão de Berry + Simulação Contrafactual de Fusão (4 Marcas, $\alpha = 0{,}35$, $s_0 = 30\%$):**
   - A partir apenas dos preços observados ($[10{,}00;\, 11{,}00;\, 12{,}50;\, 9{,}50]$) e *market shares* ($[22\%, 18\%, 14\%, 16\%]$), a Inversão de Berry ($\delta_j = \ln s_j - \ln s_0$) e as CPOs de Bertrand–Nash recuperam os custos marginais latentes: **$[\text{R\$ } 6{,}34;\; \text{R\$ } 7{,}52;\; \text{R\$ } 9{,}18;\; \text{R\$ } 6{,}10]$**.
   - Ao simular a **fusão entre Marca 1 e Marca 2** ($D_{1 \to 2} = 23{,}1\%$, $\text{UPP}_1 = \text{R\$ } 0{,}80/\text{unid.}$), o novo equilíbrio de Bertrand–Nash eleva os preços das fusionadas em **$+6{,}72\%$** (Marca 1: $\text{R\$ } 10{,}00 \to 10{,}67$) e **$+7{,}74\%$** (Marca 2: $\text{R\$ } 11{,}00 \to 11{,}85$), induzindo também leve alta nas rivais ($+0{,}39\%$ e $+0{,}60\%$, efeito *umbrella pricing* por complementariedade estratégica!).
   - O Excedente do Consumidor (*log-sum* de Small–Rosen) cai de $\text{R\$ } 3{,}4399$ para $\text{R\$ } 3{,}1451$ ($\Delta \text{CS} = -\text{R\$ } 0{,}2948/\text{cons.}$). Para neutralizar integralmente esse dano ($\Delta \text{CS} = 0$), as sinergias da fusão precisariam entregar uma **redução compensatória de custos marginais (CMCR) de $-17{,}17\%$** nas Marcas 1 e 2!
2. **Limiares Populacionais de Entrada de Bresnahan & Reiss (1991) (300 mercados simulados):**
   - Os limiares populacionais *per firma* $s_N = S_N / N$ evoluem de $428{,}6$ ($N=1$) para $773{,}7$ ($N=2$), $1.022{,}4$ ($N=3$), $1.221{,}6$ ($N=4$) e $1.394{,}2$ ($N=5$).
   - As razões sequenciais confirmam a lei empírica clássica: $s_2/s_1 = 1{,}805$ (salto brutal de competição na entrada do 2º rival!), $s_3/s_2 = 1{,}321$, $s_4/s_3 = 1{,}195$ e **$s_5/s_4 = 1{,}141$** convergindo rapidamente para $1{,}0$!

---

## 0.10 Demonstrações Formais (Apêndice Matemático do Capítulo)

Neste apêndice, demonstramos com rigor axiomático os cinco pilares matemáticos centrais do Capítulo 0 — da dualidade do consumidor e da existência de equilíbrios estratégicos via ponto fixo até o Teorema Folk, o desenho de leilões, a precificação bilateral de plataformas, a eficiência walrasiana e a avaliação exata de bem-estar em modelos de escolha discreta.

---

### Teorema 0.1 — Dualidade do Consumidor: Lema de Shephard, Identidade de Roy, Equação de Slutsky e Propriedades da Matriz de Slutsky (MWG / Varian)

**Enunciado.** Seja um consumidor com espaço de consumo $X = \mathbb{R}_+^L$, preços $p \in \mathbb{R}_{++}^L$, riqueza $w > 0$, função utilidade indireta $v(p, w)$, demanda marshalliana $x(p, w)$, função dispêndio $e(p, u)$ e demanda hicksiana $h(p, u)$. Sob as hipóteses abaixo, para $u = v(p, w)$, valem exatamente:
1. **Lema de Shephard:** $\dfrac{\partial e(p, u)}{\partial p_i} = h_i(p, u)$ para todo $i \in \{1, \dots, L\}$;
2. **Identidade de Roy:** $x_i(p, w) = -\dfrac{\partial v(p, w)/\partial p_i}{\partial v(p, w)/\partial w}$ para todo $i \in \{1, \dots, L\}$;
3. **Equação de Slutsky:** $\dfrac{\partial x_i(p, w)}{\partial p_j} = \dfrac{\partial h_i(p, u)}{\partial p_j} - x_j(p, w)\,\dfrac{\partial x_i(p, w)}{\partial w}$ para todos $i, j \in \{1, \dots, L\}$;
4. **Estrutura da Matriz de Slutsky:** A matriz $S(p, u) \equiv D_p h(p, u) = D_p^2 e(p, u)$ é **simétrica**, **semidefinida negativa** ($z^\top S(p, u) z \le 0$ para todo $z \in \mathbb{R}^L$) e **singular** com $S(p, u)\,p = \mathbf{0}$.

**Hipóteses.**
- *(H1)* $u : \mathbb{R}_+^L \to \mathbb{R}$ é contínua, estritamente quase-côncava e satisfaz Não-Saciedade Local (LNS), de modo que $x(p, w)$ e $h(p, u)$ são funções unívocas para $(p, w) \in \mathbb{R}_{++}^L \times \mathbb{R}_{++}$ e $u \in u(\mathbb{R}_+^L)$, verificando as identidades de dualidade $e(p, v(p, w)) = w$, $h_i(p, v(p, w)) = x_i(p, w)$ e $h_i(p, u) = x_i(p, e(p, u))$.
- *(H2)* Para as propriedades diferenciais: $e(\cdot, \cdot)$ é diferenciável em $(p, u)$ (e $e(\cdot, u) \in C^2(\mathbb{R}_{++}^L)$ para o item 4), $v(\cdot, \cdot)$ é diferenciável em $(p, w)$ com $\frac{\partial v}{\partial w}(p, w) > 0$, e $x(\cdot, \cdot)$ é diferenciável em $(p, w)$.

**Demonstração.**

*Etapa 1 (Lema de Shephard via Teorema do Envelope / Otimização Sem Restrição Local).* Fixe $(p, u)$ e denote $x^* \equiv h(p, u) \in \mathbb{R}_+^L$, de modo que $u(x^*) \ge u$ e $e(p, u) = p \cdot x^*$. Para qualquer vetor de preços $q \in \mathbb{R}_{++}^L$, a cesta $x^*$ continua factível no problema de minimização do dispêndio sob $q$, pois a restrição $u(x^*) \ge u$ não depende de preços. Logo:
$$e(q, u) \equiv \min_{x \in \mathbb{R}_+^L :\, u(x) \ge u} (q \cdot x) \le q \cdot x^*, \qquad \forall q \in \mathbb{R}_{++}^L$$
Defina a função auxiliar $\phi : \mathbb{R}_{++}^L \to \mathbb{R}$ por $\phi(q) \equiv q \cdot x^* - e(q, u)$. Pelas relações acima, $\phi(q) \ge 0$ para todo $q \in \mathbb{R}_{++}^L$ e $\phi(p) = p \cdot x^* - e(p, u) = 0$. Portanto, $q = p$ é um minimizador global de $\phi$ no conjunto aberto $\mathbb{R}_{++}^L$. Como $e(\cdot, u)$ é diferenciável em $p$, $\phi$ é diferenciável em $p$, e a condição necessária de primeira ordem de Fermat exige $\nabla_q \phi(p) = \mathbf{0}$, isto é:
$$\frac{\partial \phi(p)}{\partial q_i} = x_i^* - \frac{\partial e(p, u)}{\partial p_i} = 0 \implies \frac{\partial e(p, u)}{\partial p_i} = x_i^* = h_i(p, u), \qquad \forall i = 1, \dots, L$$

*Etapa 2 (Identidade de Roy).* Considere a identidade de dualidade $e(p, v(p, w)) = w$, válida para todo $(p, w)$ em uma vizinhança aberta no domínio $\mathbb{R}_{++}^L \times \mathbb{R}_{++}$. Diferenciando ambos os lados em relação a $w$ pela regra da cadeia:
$$\frac{\partial e\big(p, v(p, w)\big)}{\partial u}\,\frac{\partial v(p, w)}{\partial w} = 1$$
Como $\frac{\partial v(p, w)}{\partial w} > 0$, segue que $\frac{\partial e}{\partial u}(p, v(p, w)) = \left(\frac{\partial v(p, w)}{\partial w}\right)^{-1} > 0$. Em seguida, diferenciando a mesma identidade $e(p, v(p, w)) = w$ em relação a $p_i$:
$$\frac{\partial e\big(p, v(p, w)\big)}{\partial p_i} + \frac{\partial e\big(p, v(p, w)\big)}{\partial u}\,\frac{\partial v(p, w)}{\partial p_i} = 0$$
Pela Etapa 1 (Lema de Shephard) e pela identidade de dualidade $h_i(p, v(p, w)) = x_i(p, w)$, substituímos $\frac{\partial e}{\partial p_i}(p, v(p, w)) = x_i(p, w)$ e $\frac{\partial e}{\partial u}(p, v(p, w)) = \left(\frac{\partial v}{\partial w}\right)^{-1}$:
$$x_i(p, w) + \frac{\partial v(p, w)/\partial p_i}{\partial v(p, w)/\partial w} = 0 \implies x_i(p, w) = -\frac{\partial v(p, w)/\partial p_i}{\partial v(p, w)/\partial w}, \qquad \forall i = 1, \dots, L$$

*Etapa 3 (Equação de Slutsky).* Parta agora da identidade dual $h_i(p, u) = x_i(p, e(p, u))$, válida para todo $p \in \mathbb{R}_{++}^L$ com $u = v(p, w)$ fixo. Diferenciando ambos os lados em relação a $p_j$ pela regra da cadeia:
$$\frac{\partial h_i(p, u)}{\partial p_j} = \frac{\partial x_i\big(p, e(p, u)\big)}{\partial p_j} + \frac{\partial x_i\big(p, e(p, u)\big)}{\partial w}\,\frac{\partial e(p, u)}{\partial p_j}$$
Avaliando em $e(p, u) = w$ e aplicando o Lema de Shephard $\frac{\partial e(p, u)}{\partial p_j} = h_j(p, u) = x_j(p, w)$:
$$\frac{\partial h_i(p, u)}{\partial p_j} = \frac{\partial x_i(p, w)}{\partial p_j} + x_j(p, w)\,\frac{\partial x_i(p, w)}{\partial w}$$
Isolando o efeito total $\frac{\partial x_i}{\partial p_j}$:
$$\frac{\partial x_i(p, w)}{\partial p_j} = \frac{\partial h_i(p, u)}{\partial p_j} - x_j(p, w)\,\frac{\partial x_i(p, w)}{\partial w}, \qquad \forall i, j = 1, \dots, L$$

*Etapa 4 (Concavidade de $e(\cdot, u)$ e Propriedades da Matriz de Slutsky).* Primeiro provemos que $e(\cdot, u)$ é **côncava** em $\mathbb{R}_{++}^L$. Sejam quaisquer $p^1, p^2 \in \mathbb{R}_{++}^L$, $\lambda \in [0, 1]$ e $p^\lambda \equiv \lambda p^1 + (1 - \lambda) p^2 \in \mathbb{R}_{++}^L$. Seja $x^\lambda \equiv h(p^\lambda, u)$, que satisfaz $u(x^\lambda) \ge u$. Logo $x^\lambda$ é factível tanto para $p^1$ quanto para $p^2$, implicando $e(p^1, u) \le p^1 \cdot x^\lambda$ e $e(p^2, u) \le p^2 \cdot x^\lambda$. Portanto:
$$\begin{aligned}
e(p^\lambda, u) &= p^\lambda \cdot x^\lambda = \big(\lambda p^1 + (1 - \lambda) p^2\big) \cdot x^\lambda \\
&= \lambda\,(p^1 \cdot x^\lambda) + (1 - \lambda)\,(p^2 \cdot x^\lambda) \ge \lambda\,e(p^1, u) + (1 - \lambda)\,e(p^2, u)
\end{aligned}$$
Logo $e(\cdot, u)$ é côncava em $\mathbb{R}_{++}^L$. Pela Etapa 1, cada elemento da matriz de Slutsky escreve-se como:
$$S_{ij}(p, u) \equiv \frac{\partial h_i(p, u)}{\partial p_j} = \frac{\partial^2 e(p, u)}{\partial p_j \partial p_i} \implies S(p, u) = D_p h(p, u) = D_p^2 e(p, u)$$
Como $e(\cdot, u) \in C^2(\mathbb{R}_{++}^L)$, o **Teorema de Schwarz** (igualdade das derivadas parciais mistas) implica $S_{ij}(p, u) = S_{ji}(p, u)$, ou seja, $S(p, u)$ é **simétrica**. Como $e(\cdot, u)$ é $C^2$ e côncava sobre o domínio aberto e convexo $\mathbb{R}_{++}^L$, sua matriz Hessiana $D_p^2 e(p, u) = S(p, u)$ é **semidefinida negativa**:
$$z^\top S(p, u) z \le 0, \qquad \forall z \in \mathbb{R}^L$$
(em particular, para $z = e_i$, $\frac{\partial h_i}{\partial p_i} \le 0$). Finalmente, como $h(\lambda p, u) = h(p, u)$ para todo $\lambda > 0$ (homogeneidade de grau $0$), derivando em relação a $\lambda$ em $\lambda = 1$ (Teorema de Euler) obtemos $\sum_{j=1}^L \frac{\partial h_i(p, u)}{\partial p_j} p_j = 0$ para todo $i$, isto é, $S(p, u)\,p = \mathbf{0}$, provando que $S(p, u)$ é singular (com autovetor $p$ associado ao autovalor $0$). $\blacksquare$

**Observação de Rigor.** Note a força da demonstração na Etapa 1: ao construir $\phi(q) = q \cdot x^* - e(q, u)$ diretamente sobre $\mathbb{R}_{++}^L$, o Lema de Shephard vale **mesmo em soluções de canto** ($h_i(p, u) = 0$ para algum bem $i$), sem exigir que as restrições de não negatividade $x_i \ge 0$ sejam inativas! Além disso, se $u$ não for estritamente quase-côncava (por exemplo, substitutos perfeitos $u(x_1, x_2) = x_1 + x_2$), $e(p, u) = u \min\{p_1, p_2\}$ perde diferenciabilidade em $p_1 = p_2$, onde $h(p, u)$ torna-se uma correspondência convexa igual ao **superdiferencial** $\partial_p e(p, u)$ (versão não suave do Lema de Shephard em análise convexa).

---

### Teorema 0.2 — Existência de Equilíbrio de Nash em Estratégias Mistas via Teorema do Ponto Fixo de Kakutani (Nash, 1950 / Fudenberg–Tirole)

**Enunciado.** Todo jogo finito em forma normal $G = \big(N, (S_i)_{i=1}^n, (u_i)_{i=1}^n\big)$ possui pelo menos um **Equilíbrio de Nash em estratégias mistas** $\sigma^* \in \Sigma \equiv \prod_{i=1}^n \Delta(S_i)$.

**Hipóteses.**
- *(H1)* O conjunto de jogadores $N = \{1, \dots, n\}$ é finito ($n \ge 1$).
- *(H2)* Para cada $i \in N$, o conjunto de estratégias puras $S_i$ é finito e não vazio, com cardinalidade $m_i = |S_i| \in \mathbb{N}_+$, formando o espaço de perfis puros $S = \prod_{i=1}^n S_i$.
- *(H3)* Cada função *payoff* $u_i : S \to \mathbb{R}$ assume valores reais finitos e estende-se ao espaço de perfis mistos $\Sigma = \prod_{i=1}^n \Delta(S_i)$ por esperança multilinear:
  $$U_i(\sigma_i, \sigma_{-i}) \equiv \sum_{s \in S} \left(\prod_{j=1}^n \sigma_j(s_j)\right) u_i(s) = \sum_{s_i \in S_i} \sigma_i(s_i)\,U_i(s_i, \sigma_{-i})$$
  onde $\Delta(S_i) \equiv \left\{\sigma_i \in \mathbb{R}_+^{m_i} : \sum_{s_i \in S_i} \sigma_i(s_i) = 1\right\}$ é o simplex de probabilidade sobre $S_i$.

**Demonstração.** Definimos a correspondência de melhor resposta do jogador $i$, $BR_i : \Sigma_{-i} \rightrightarrows \Delta(S_i)$, por:
$$BR_i(\sigma_{-i}) \equiv \arg\max_{\tau_i \in \Delta(S_i)} U_i(\tau_i, \sigma_{-i})$$
e a correspondência conjunta de melhor resposta $BR : \Sigma \rightrightarrows \Sigma$ por $BR(\sigma) \equiv \prod_{i=1}^n BR_i(\sigma_{-i})$. Por definição, um perfil $\sigma^* \in \Sigma$ é um Equilíbrio de Nash se, e somente se, $\sigma_i^* \in BR_i(\sigma_{-i}^*)$ para todo $i \in N$, isto é, se e somente se $\sigma^*$ é um **ponto fixo** de $BR$: $\sigma^* \in BR(\sigma^*)$. Verifiquemos uma a uma as quatro hipóteses do **Teorema do Ponto Fixo de Kakutani (1941)** sobre $\Sigma \subset \mathbb{R}^M$ (com $M \equiv \sum_{i=1}^n m_i$):

*Etapa 1 ($\Sigma$ é não vazio, compacto e convexo em $\mathbb{R}^M$).* Para cada $i \in N$, como $S_i \neq \emptyset$, o simplex $\Delta(S_i)$ é não vazio (contém, por exemplo, a distribuição uniforme $\sigma_i(s_i) = 1/m_i$). Ademais, $\Delta(S_i) = \left\{\sigma_i \in \mathbb{R}^{m_i} : \sigma_i(s_i) \ge 0\;\forall s_i \in S_i\right\} \cap \left\{\sigma_i \in \mathbb{R}^{m_i} : \sum_{s_i \in S_i} \sigma_i(s_i) = 1\right\}$ é interseção finita de conjuntos fechados, logo é **fechado**, e satisfaz $\|\sigma_i\|_2 \le \|\sigma_i\|_1 = 1$, logo é **limitado**; pelo Teorema de Heine–Borel, $\Delta(S_i)$ é **compacto**. Para quaisquer $\sigma_i', \sigma_i'' \in \Delta(S_i)$ e $\lambda \in [0, 1]$, a combinação $\tilde{\sigma}_i = \lambda \sigma_i' + (1-\lambda)\sigma_i''$ satisfaz $\tilde{\sigma}_i(s_i) \ge 0$ e $\sum_{s_i} \tilde{\sigma}_i(s_i) = \lambda \cdot 1 + (1-\lambda) \cdot 1 = 1$, logo $\Delta(S_i)$ é **convexo**. Como o produto cartesiano finito de subconjuntos não vazios, compactos e convexos de espaços euclidianos preserva essas três propriedades, $\Sigma = \prod_{i=1}^n \Delta(S_i) \subset \mathbb{R}^M$ é **não vazio, compacto e convexo**.

*Etapa 2 ($BR(\sigma)$ é não vazio para todo $\sigma \in \Sigma$).* Fixado $\sigma \in \Sigma$ e cada $i \in N$, a função $\tau_i \mapsto U_i(\tau_i, \sigma_{-i}) = \sum_{s_i \in S_i} \tau_i(s_i)\,U_i(s_i, \sigma_{-i})$ é linear — portanto **contínua** — sobre o domínio compacto e não vazio $\Delta(S_i)$. Pelo **Teorema de Weierstrass**, $U_i(\cdot, \sigma_{-i})$ atinge seu máximo global em $\Delta(S_i)$, de modo que $BR_i(\sigma_{-i}) \neq \emptyset$. Logo $BR(\sigma) = \prod_{i=1}^n BR_i(\sigma_{-i}) \neq \emptyset$.

*Etapa 3 ($BR(\sigma)$ é convexo para todo $\sigma \in \Sigma$).* Fixe $\sigma \in \Sigma$ e $i \in N$, e denote o valor ótimo $U_i^*(\sigma_{-i}) \equiv \max_{\tau_i \in \Delta(S_i)} U_i(\tau_i, \sigma_{-i})$. Sejam $\sigma_i', \sigma_i'' \in BR_i(\sigma_{-i})$ e $\lambda \in [0, 1]$. Como $\Delta(S_i)$ é convexo, $\tilde{\sigma}_i \equiv \lambda \sigma_i' + (1-\lambda)\sigma_i'' \in \Delta(S_i)$. Pela **linearidade** de $U_i(\cdot, \sigma_{-i})$ em seu primeiro argumento:
$$\begin{aligned}
U_i(\tilde{\sigma}_i, \sigma_{-i}) &= \sum_{s_i \in S_i} \big[\lambda \sigma_i'(s_i) + (1-\lambda)\sigma_i''(s_i)\big]\,U_i(s_i, \sigma_{-i}) \\
&= \lambda\,U_i(\sigma_i', \sigma_{-i}) + (1-\lambda)\,U_i(\sigma_i'', \sigma_{-i}) \\
&= \lambda\,U_i^*(\sigma_{-i}) + (1-\lambda)\,U_i^*(\sigma_{-i}) = U_i^*(\sigma_{-i})
\end{aligned}$$
Logo $\tilde{\sigma}_i \in BR_i(\sigma_{-i})$, provando que $BR_i(\sigma_{-i})$ é convexo. O produto cartesiano de conjuntos convexos é convexo, donde $BR(\sigma)$ é **convexo**.

*Etapa 4 ($BR$ possui grafo fechado).* Precisamos demonstrar que $\operatorname{Gr}(BR) \equiv \{(\sigma, \hat{\sigma}) \in \Sigma \times \Sigma : \hat{\sigma} \in BR(\sigma)\}$ é um subconjunto fechado de $\Sigma \times \Sigma$. Seja $\{(\sigma^{(k)}, \hat{\sigma}^{(k)})\}_{k=1}^\infty$ uma sequência em $\operatorname{Gr}(BR)$ tal que $\lim_{k \to \infty} (\sigma^{(k)}, \hat{\sigma}^{(k)}) = (\sigma, \hat{\sigma}) \in \Sigma \times \Sigma$. Fixe qualquer $i \in N$ e qualquer estratégia alternativa $\tau_i \in \Delta(S_i)$. Como $\hat{\sigma}_i^{(k)} \in BR_i(\sigma_{-i}^{(k)})$ para todo $k \ge 1$, vale a desigualdade:
$$U_i\big(\hat{\sigma}_i^{(k)}, \sigma_{-i}^{(k)}\big) \ge U_i\big(\tau_i, \sigma_{-i}^{(k)}\big), \qquad \forall k \ge 1$$
Como $U_i : \Sigma \to \mathbb{R}$ é um polinômio multilinear nas coordenadas de $\sigma$, $U_i$ é **contínua** em $\Sigma$. Tomando o limite $k \to \infty$ em ambos os lados (e usando a preservação de desigualdades fracas no limite):
$$U_i(\hat{\sigma}_i, \sigma_{-i}) = \lim_{k \to \infty} U_i\big(\hat{\sigma}_i^{(k)}, \sigma_{-i}^{(k)}\big) \ge \lim_{k \to \infty} U_i\big(\tau_i, \sigma_{-i}^{(k)}\big) = U_i(\tau_i, \sigma_{-i})$$
Como isso vale para toda $\tau_i \in \Delta(S_i)$ e todo $i \in N$, concluímos que $\hat{\sigma}_i \in BR_i(\sigma_{-i})$ para todo $i$, isto é, $\hat{\sigma} \in BR(\sigma)$ e $(\sigma, \hat{\sigma}) \in \operatorname{Gr}(BR)$. *(Equivalentemente, pelo Teorema do Máximo de Berge, como $U_i$ é contínua e a correspondência de restrição constante $\sigma_{-i} \mapsto \Delta(S_i)$ é contínua e compacto-valorada, $BR_i$ é hemicontínua superiormente com valores compactos, implicando que $BR$ possui grafo fechado.)*

*Conclusão.* Como $\Sigma \subset \mathbb{R}^M$ é não vazio, compacto e convexo, e $BR : \Sigma \rightrightarrows \Sigma$ é não vazia, convexa-valorada e de grafo fechado, o **Teorema do Ponto Fixo de Kakutani** garante a existência de pelo menos um ponto fixo $\sigma^* \in \Sigma$ tal que $\sigma^* \in BR(\sigma^*)$, constituindo um Equilíbrio de Nash em estratégias mistas do jogo $G$. $\blacksquare$

**Observação de Rigor.** Se o conjunto de estratégias puras for infinito (como no duopólio de Bertrand com preços contínuos e *payoffs* descontínuos na diagonal $p_1 = p_2$), a continuidade de $U_i$ falha e o grafo de $BR$ pode deixar de ser fechado — explicando por que jogos infinitos descontínuos exigem extensões como os teoremas de **Glicksberg (1952)** (para espaços compactos com *payoffs* contínuos) ou **Dasgupta & Maskin (1986)** e **Reny (1999)** (*better-reply security*). Note ainda que $\Sigma = \prod_{i=1}^n \Delta(S_i)$ é estritamente menor que $\Delta(S)$ (o simplex de distribuições conjuntas, que corresponde ao conceito mais amplo de *Equilíbrio Correlacionado* de Aumann, 1974).

---

### Teorema 0.3 — Teorema Folk sob *Grim Trigger* (Limiar Crítico $\delta^*$) e Identidade Exata de Cournot–HHI

**Enunciado.**
1. *(Parte A — Teorema Folk / Grim Trigger):* Em um jogo simétrico infinitamente repetido com monitoramento perfeito e fator de desconto $\delta \in (0, 1)$, o perfil de estratégias *Grim Trigger* que prescreve cooperação $(p^M, p^M)$ (ou perfil colusivo $a^M$) enquanto não houver desvios e punição eterna no Equilíbrio de Nash estático $a^N$ após qualquer desvio é um **Equilíbrio Perfeito em Subjogos ($\text{SPE}$)** se, e somente se:
   $$\delta \ge \delta^* \equiv \frac{\pi^D - \pi^M}{\pi^D - \pi^N}$$
2. *(Parte B — Identidade de Cournot–HHI):* Em qualquer equilíbrio interior de Cournot com $n$ firmas ativas ($q_i^* > 0$), demanda inversa diferenciável $P(Q)$ ($P'(Q^*) < 0$) e custos marginais $c_i \equiv C_i'(q_i^*)$, o índice de Lerner médio ponderado pelas fatias de mercado $s_i = q_i^*/Q^*$ satisfaz exatamente:
   $$\sum_{i=1}^n s_i\,\frac{P(Q^*) - c_i}{P(Q^*)} = \frac{\text{HHI}}{|\varepsilon|}$$
   com a desigualdade estrutural $\dfrac{1}{n|\varepsilon|} \le \sum_{i=1}^n s_i\,\dfrac{P(Q^*) - c_i}{P(Q^*)} \le \dfrac{1}{|\varepsilon|}$.

**Hipóteses.**
- *(Parte A):* Jogo de estágio $G$ com conjunto de ações compacto e *payoffs* uniformemente limitados ($|\pi_i(a)| \le B < \infty$ para todo $a$, garantindo **continuidade no infinito** para $\delta \in (0, 1)$). Existem perfis $a^M$ (cooperativo, *payoff* $\pi^M$) e $a^N$ (Equilíbrio de Nash do jogo de estágio, *payoff* $\pi^N$), com melhor desvio unilateral estático $\pi^D \equiv \max_{a_i} \pi_i(a_i, a_{-i}^M)$ atingido e satisfazendo $\pi^D > \pi^M > \pi^N$.
- *(Parte B):* $n \ge 1$ firmas escolhendo simultaneamente $q_i \ge 0$; $Q^* = \sum_{i=1}^n q_i^* > 0$, $q_i^* > 0$ para todo $i$; $P(Q)$ diferenciável em $Q^*$ com $P(Q^*) > 0$ e $P'(Q^*) < 0$; $C_i(q_i)$ diferenciável em $q_i^*$ com $c_i = C_i'(q_i^*)$ (custo marginal constante ou local no equilíbrio); módulo da elasticidade-preço da demanda $|\varepsilon| \equiv -\frac{dQ}{dP}\frac{P}{Q} = -\frac{P(Q^*)}{Q^* P'(Q^*)} > 0$.

**Demonstração.**

*Parte A (Caracterização de $\text{SPE}$ sob Grim Trigger via Princípio da Desviança de Um Passo).* Formalmente, para cada período $t \ge 0$ e cada história pública $h^t = (a^0, \dots, a^{t-1}) \in \mathcal{H}^t$ (com $\mathcal{H}^0 = \{\emptyset\}$), o perfil *Grim Trigger* $\sigma^{\text{GT}}$ especifica:
$$\sigma_i^{\text{GT}}(h^t) = \begin{cases} a_i^M, & \text{se } t = 0 \text{ ou } a^\tau = a^M\;\forall \tau \in \{0, \dots, t-1\} \quad (\text{fase cooperativa}), \\ a_i^N, & \text{caso contrário} \quad (\text{fase punitiva}). \end{cases}$$
Como $\delta \in (0, 1)$ e os *payoffs* de estágio são uniformemente limitados por $B$, a soma descontada $\sum_{t=0}^\infty \delta^t \pi_i(a^t)$ converge uniformemente (satisfazendo continuidade no infinito). Pelo **Princípio da Desviança de Um Passo (*One-Shot Deviation Principle* — Blackwell; Fudenberg & Tirole, Teorema 4.2)**, $\sigma^{\text{GT}}$ é um $\text{SPE}$ **se, e somente se**, em toda história $h^t$ (alcançada ou não no caminho de equilíbrio), nenhum jogador $i$ consegue aumentar estritamente seu valor presente descontado alterando sua ação exclusivamente no período corrente $t$ e retomando $\sigma_i^{\text{GT}}$ a partir de $t+1$. Como $\sigma^{\text{GT}}$ depende da história apenas pela distinção binária entre as duas fases, há exatamente duas classes de subjogos a testar:

1. *Subjogos na fase punitiva:* Suponha que já ocorreu algum desvio em $\tau < t$. Sob $\sigma^{\text{GT}}$, todos os jogadores executam $a^N$ em $t$ e em todos os períodos futuros, gerando valor presente de continuação:
   $$V_i^{\text{pun}}(\sigma^{\text{GT}}) = \sum_{k=0}^\infty \delta^k \pi^N = \frac{\pi^N}{1 - \delta}$$
   Se o jogador $i$ executa um desvio de um passo jogando $a_i' \neq a_i^N$ no período $t$ e retornando a $\sigma_i^{\text{GT}}$ em $t+1$, a história em $t+1$ permanece na fase punitiva (pois já continha um desvio anterior), logo todos continuam jogando $a^N$ para todo $k \ge 1$. O *payoff* desse desvio é:
   $$V_i^{\text{pun}}(a_i') = \pi_i(a_i', a_{-i}^N) + \sum_{k=1}^\infty \delta^k \pi^N = \pi_i(a_i', a_{-i}^N) + \frac{\delta\,\pi^N}{1 - \delta}$$
   Como $a^N$ é um **Equilíbrio de Nash do jogo de estágio**, vale $\pi_i(a_i', a_{-i}^N) \le \pi_i(a_i^N, a_{-i}^N) = \pi^N$ para toda ação $a_i'$, donde:
   $$V_i^{\text{pun}}(a_i') \le \pi^N + \frac{\delta\,\pi^N}{1 - \delta} = \frac{\pi^N}{1 - \delta} = V_i^{\text{pun}}(\sigma^{\text{GT}})$$
   Portanto, não existe desvio de um passo lucrativo na fase punitiva para **qualquer** $\delta \in (0, 1)$: a punição é sequencialmente racional (crível).

2. *Subjogos na fase cooperativa:* Nenhum desvio ocorreu antes de $t$. Seguindo $\sigma^{\text{GT}}$, todos jogam $a^M$ indefinidamente, obtendo:
   $$V_i^{\text{coop}}(\sigma^{\text{GT}}) = \sum_{k=0}^\infty \delta^k \pi^M = \frac{\pi^M}{1 - \delta}$$
   Se o jogador $i$ desvia unilateralmente no período $t$ para $a_i' \neq a_i^M$, o período $t+1$ entra irreversivelmente na fase punitiva (pois $a^t \neq a^M$), na qual todos jogam $a^N$ perpetuamente. O maior *payoff* obtenível por um desvio de um passo é atingido jogando a melhor resposta estática $a_i^D$:
   $$V_i^{\text{coop}}(a_i^D) = \pi^D + \sum_{k=1}^\infty \delta^k \pi^N = \pi^D + \frac{\delta\,\pi^N}{1 - \delta}$$
   Logo, não há desvio de um passo lucrativo na fase cooperativa se, e somente se:
   $$\frac{\pi^M}{1 - \delta} \ge \pi^D + \frac{\delta\,\pi^N}{1 - \delta}$$
   Multiplicando ambos os lados por $(1 - \delta) > 0$:
   $$\begin{aligned}
   \pi^M &\ge (1 - \delta)\pi^D + \delta\,\pi^N = \pi^D - \delta(\pi^D - \pi^N) \\
   \iff \delta(\pi^D - \pi^N) &\ge \pi^D - \pi^M
   \end{aligned}$$
   Como $\pi^D > \pi^M > \pi^N$, temos $\pi^D - \pi^N > 0$, podendo dividir ambos os lados sem inverter a desigualdade:
   $$\delta \ge \delta^* \equiv \frac{\pi^D - \pi^M}{\pi^D - \pi^N}$$
   Note ainda que $0 < \pi^D - \pi^M < \pi^D - \pi^N$, o que garante $\delta^* \in (0, 1)$. Pelo Princípio da Desviança de Um Passo, $\sigma^{\text{GT}}$ é um $\text{SPE}$ se, e somente se, $\delta \ge \delta^*$.

*Parte B (Identidade Exata de Cournot–HHI e Desigualdade Estrutural).* No oligopólio de Cournot, dada a produção agregada das rivais $Q_{-i}^* \equiv \sum_{j \neq i} q_j^*$, a firma $i$ escolhe $q_i \ge 0$ para maximizar $\pi_i(q_i, Q_{-i}^*) = P(q_i + Q_{-i}^*)\,q_i - C_i(q_i)$. Em equilíbrio interior ($q_i^* > 0$), a condição de primeira ordem impõe:
$$\frac{\partial \pi_i}{\partial q_i}(q_i^*, Q_{-i}^*) = P(Q^*) + q_i^* P'(Q^*) - C_i'(q_i^*) = 0 \implies P(Q^*) - c_i = -q_i^* P'(Q^*)$$
Dividindo ambos os lados por $P(Q^*) > 0$ e multiplicando e dividindo o membro direito por $Q^* > 0$:
$$\frac{P(Q^*) - c_i}{P(Q^*)} = -\frac{q_i^*}{Q^*} \cdot \frac{Q^* P'(Q^*)}{P(Q^*)} = \frac{s_i}{|\varepsilon|}$$
pois $s_i = q_i^*/Q^*$ e $|\varepsilon| = -\frac{P(Q^*)}{Q^* P'(Q^*)} > 0$. Multiplicando ambos os lados por $s_i$ e somando sobre todas as $n$ firmas ativas:
$$\sum_{i=1}^n s_i\,\frac{P(Q^*) - c_i}{P(Q^*)} = \sum_{i=1}^n \frac{s_i^2}{|\varepsilon|} = \frac{1}{|\varepsilon|}\sum_{i=1}^n s_i^2 = \frac{\text{HHI}}{|\varepsilon|}$$
Por fim, como $s_i > 0$ e $\sum_{i=1}^n s_i = 1$, a desigualdade de Cauchy–Schwarz aplicada aos vetores $(s_1, \dots, s_n)$ e $(1, \dots, 1)$ fornece $1 = \left(\sum_{i=1}^n s_i \cdot 1\right)^2 \le \left(\sum_{i=1}^n s_i^2\right)\left(\sum_{i=1}^n 1^2\right) = n\,\text{HHI}$, enquanto $s_i \in (0, 1] \implies s_i^2 \le s_i \implies \text{HHI} \le \sum_{i=1}^n s_i = 1$. Logo $\frac{1}{n} \le \text{HHI} \le 1$, o que resulta imediatamente em:
$$\frac{1}{n|\varepsilon|} \le \sum_{i=1}^n s_i\,\frac{P(Q^*) - c_i}{P(Q^*)} \le \frac{1}{|\varepsilon|} \qquad \blacksquare$$

**Observação de Rigor.** Na Parte A, a hipótese de limitação uniforme dos *payoffs* (continuidade no infinito) é indispensável para que o Princípio da Desviança de Um Passo seja equivalente à perfeição em subjogos — em jogos com *payoffs* ilimitados que crescem mais rápido que $\delta^{-t}$, um desvio perpétuo pode ser lucrativo mesmo sem desvios lucrativos de um único passo. Na Parte B, a identidade $\bar{L} = \text{HHI}/|\varepsilon|$ é exata **mesmo com custos marginais assimétricos** ($c_i \neq c_j$): firmas mais eficientes ($c_i$ menor) obtêm fatias $s_i$ maiores, elevando simultaneamente o $\text{HHI}$ e a margem média ponderada $\bar{L}$ (o ponto preciso da crítica de Demsetz à escola SCP na Seção 0.6.1!).

---

### Teorema 0.4 — Equivalência de Receitas de Myerson/Vickrey e Precificação Bilateral de Rochet–Tirole & Armstrong

**Enunciado.**
1. *(Parte A — Teorema da Equivalência de Receitas de Myerson, 1981):* Em um leilão de objeto único com $n$ licitantes neutros ao risco e valores privados independentes $v_i \stackrel{\text{i.i.d.}}{\sim} F$ em $[\underline{v}, \bar{v}]$, para qualquer mecanismo de leilão e qualquer $\text{BNE}$ com probabilidade esperada interina de alocação $Q_i(v_i)$ e pagamento esperado interino $m_i(v_i)$, o lucro esperado interino e a receita esperada do vendedor satisfazem:
   $$U_i(v_i) = U_i(\underline{v}) + \int_{\underline{v}}^{v_i} Q_i(t)\,dt, \qquad \mathbb{E}[R] = \sum_{i=1}^n \mathbb{E}\!\left[Q_i(v_i)\!\left(v_i - \frac{1 - F(v_i)}{f(v_i)}\right)\right] - \sum_{i=1}^n U_i(\underline{v})$$
   Em particular, dois leilões quaisquer que induzam a mesma regra de alocação $Q_i(\cdot)$ e o mesmo excedente $U_i(\underline{v})$ para o tipo mínimo geram **exatamente a mesma receita esperada** $\mathbb{E}[R]$.
2. *(Parte B — Precificação Bilateral de Rochet–Tirole e Modelo Aditivo de Armstrong):*
   - No modelo de taxas por uso de **Rochet & Tirole (2003)**, $\max_{p_B, p_S} (p_B + p_S - c) D_B(p_B) D_S(p_S)$, todo ótimo interior satisfaz a igualdade de semi-elasticidades e as relações de nível e estrutura de preços:

$$\frac{p_B + p_S - c}{p_B + p_S} = \frac{1}{\eta_B + \eta_S}, \qquad \frac{p_B}{p_S} = \frac{\eta_B}{\eta_S} \quad \left(\text{com } \eta_k \equiv -\frac{p_k D_k'(p_k)}{D_k(p_k)}\right)$$
   - No modelo aditivo de tarifas de adesão de **Armstrong (2006)** com externalidades cruzadas $\alpha_B, \alpha_S > 0$, o preço ótimo do lado $B$ é $p_B^* = c_B - \alpha_S N_S^* + \frac{N_B^*}{\phi_B'(u_B^*)}$ — que, sob normalização/cobertura unitária do lado $S$ ($N_S^* = 1$, escrevendo $D_B \equiv N_B$ e $|D_B'| = \phi_B'$), assume a forma $p_B^* = c_B - \alpha_S + \frac{D_B}{|D_B'|}$, admitindo rigorosamente $p_B^* < c_B$ e até $p_B^* < 0$ em equilíbrio monopolista.

**Hipóteses.**
- *(Parte A):* $v_i \stackrel{\text{i.i.d.}}{\sim} F$ em $[\underline{v}, \bar{v}]$ ($-\infty < \underline{v} < \bar{v} < \infty$), com $F$ absolutamente contínua e densidade contínua $f(v) > 0$ em $[\underline{v}, \bar{v}]$; utilidade quase-linear de cada licitante $u_i = v_i q_i - t_i$ (neutralidade ao risco).
- *(Parte B):* Em Rochet–Tirole, $D_k \in C^2$ com $D_k(p_k) > 0$, $D_k'(p_k) < 0$ e $\ln D_k$ estritamente côncava (garantindo a condição de segunda ordem), com $p_B^* + p_S^* > c$ e $p_S^* \neq 0$. Em Armstrong, $u_B = \alpha_B N_S - p_B$, $u_S = \alpha_S N_B - p_S$, $N_k = \phi_k(u_k)$ com $\phi_k \in C^2$, $\phi_k > 0$, $\phi_k' > 0$, log-côncava, e matriz Hessiana do lucro definida negativa no ótimo interior.

**Demonstração.**

*Parte A (Myerson / Milgrom–Segal).*
1. *Princípio da Revelação:* Fixado qualquer mecanismo de leilão e um $\text{BNE}$ seu, pelo Princípio da Revelação existe um mecanismo direto compatível em incentivos $(q, t)$, onde $q_i : [\underline{v}, \bar{v}]^n \to [0, 1]$ (com $\sum_i q_i \le 1$) e $t_i : [\underline{v}, \bar{v}]^n \to \mathbb{R}$, no qual declarar a verdade ($\hat{v}_i = v_i$) é um $\text{BNE}$ que gera os mesmos resultados e receitas. Defina a probabilidade esperada de alocação e o pagamento esperado interinos quando $i$ declara $\hat{v}_i$ e os rivais declaram a verdade:
   $$Q_i(\hat{v}_i) \equiv \mathbb{E}_{v_{-i}}\big[q_i(\hat{v}_i, v_{-i})\big] \in [0, 1], \qquad m_i(\hat{v}_i) \equiv \mathbb{E}_{v_{-i}}\big[t_i(\hat{v}_i, v_{-i})\big]$$
2. *Compatibilidade de Incentivos e Teorema do Envelope (Milgrom–Segal, 2002):* A restrição de compatibilidade de incentivos (IC) assegura que o lucro esperado verdadeiro $U_i(v_i) \equiv v_i Q_i(v_i) - m_i(v_i)$ satisfaz:
   $$U_i(v_i) = \max_{\hat{v}_i \in [\underline{v}, \bar{v}]} \big\{v_i Q_i(\hat{v}_i) - m_i(\hat{v}_i)\big\}$$
   Para quaisquer dois tipos $v_i, \hat{v}_i \in [\underline{v}, \bar{v}]$, a desigualdade IC de $v_i$ não imitar $\hat{v}_i$ fornece:
   $$U_i(v_i) \ge v_i Q_i(\hat{v}_i) - m_i(\hat{v}_i) = \big[\hat{v}_i Q_i(\hat{v}_i) - m_i(\hat{v}_i)\big] + (v_i - \hat{v}_i) Q_i(\hat{v}_i) = U_i(\hat{v}_i) + (v_i - \hat{v}_i) Q_i(\hat{v}_i)$$
   Trocando os papéis de $v_i$ e $\hat{v}_i$, obtemos $U_i(\hat{v}_i) \ge U_i(v_i) + (\hat{v}_i - v_i) Q_i(v_i)$, donde resulta o duplo enquadramento:
   $$(v_i - \hat{v}_i)\,Q_i(\hat{v}_i) \le U_i(v_i) - U_i(\hat{v}_i) \le (v_i - \hat{v}_i)\,Q_i(v_i)$$
   Duas consequências imediatas seguem:
   - *(Monotonicidade de $Q_i$):* Para $v_i > \hat{v}_i$, dividindo por $v_i - \hat{v}_i > 0$ obtemos $Q_i(\hat{v}_i) \le Q_i(v_i)$ — a regra de alocação $Q_i$ é **não decrescente** (e portanto contínua exceto num conjunto no máximo enumerável).
   - *(Continuidade Lipschitz e Derivada q.t.p.):* Como $0 \le Q_i(\cdot) \le 1$, segue $|U_i(v_i) - U_i(\hat{v}_i)| \le |v_i - \hat{v}_i|$, logo $U_i$ é **Lipschitz-contínua** (em particular, **absolutamente contínua**) em $[\underline{v}, \bar{v}]$. Dividindo o enquadramento por $v_i - \hat{v}_i$ e fazendo $\hat{v}_i \to v_i$, em todo ponto de continuidade de $Q_i$ (ou seja, quase em toda parte em $[\underline{v}, \bar{v}]$), existe a derivada $U_i'(v_i) = Q_i(v_i)$. Pelo Teorema Fundamental do Cálculo de Lebesgue para funções absolutamente contínuas:

$$U_i(v_i) = U_i(\underline{v}) + \int_{\underline{v}}^{v_i} Q_i(t)\,dt, \qquad \forall v_i \in [\underline{v}, \bar{v}]$$
3. *Receita Esperada do Vendedor via Teorema de Fubini–Tonelli:* Como $m_i(v_i) = v_i Q_i(v_i) - U_i(v_i) = v_i Q_i(v_i) - U_i(\underline{v}) - \int_{\underline{v}}^{v_i} Q_i(t)\,dt$, tomamos a esperança sobre $v_i \sim F$:
   $$\mathbb{E}[m_i(v_i)] = \int_{\underline{v}}^{\bar{v}} v_i Q_i(v_i) f(v_i)\,dv_i - U_i(\underline{v}) - \int_{\underline{v}}^{\bar{v}} \left(\int_{\underline{v}}^{v_i} Q_i(t)\,dt\right) f(v_i)\,dv_i$$
   Como $Q_i(t) f(v_i) \ge 0$ na região triangular $\{(\underline{v} \le t \le v_i \le \bar{v})\}$, o **Teorema de Fubini–Tonelli** permite inverter a ordem de integração:
   $$\int_{\underline{v}}^{\bar{v}} \left(\int_{\underline{v}}^{v_i} Q_i(t)\,dt\right) f(v_i)\,dv_i = \int_{\underline{v}}^{\bar{v}} Q_i(t)\left(\int_t^{\bar{v}} f(v_i)\,dv_i\right) dt = \int_{\underline{v}}^{\bar{v}} Q_i(t)\big[1 - F(t)\big]\,dt$$
   Renomeando a variável muda $t \to v_i$ e multiplicando e dividindo o integrando por $f(v_i) > 0$:
   $$\begin{aligned}
   \mathbb{E}[m_i(v_i)] &= \int_{\underline{v}}^{\bar{v}} Q_i(v_i)\!\left(v_i - \frac{1 - F(v_i)}{f(v_i)}\right) f(v_i)\,dv_i - U_i(\underline{v}) \\
   &= \mathbb{E}\!\left[Q_i(v_i)\!\left(v_i - \frac{1 - F(v_i)}{f(v_i)}\right)\right] - U_i(\underline{v})
   \end{aligned}$$
   Somando sobre $i = 1, \dots, n$, resulta a **Fórmula de Receita de Myerson**:
   $$\mathbb{E}[R] = \sum_{i=1}^n \mathbb{E}[m_i(v_i)] = \sum_{i=1}^n \mathbb{E}\!\left[Q_i(v_i)\!\left(v_i - \frac{1 - F(v_i)}{f(v_i)}\right)\right] - \sum_{i=1}^n U_i(\underline{v})$$
   Assim, $\mathbb{E}[R]$ depende **unicamente** das funções de alocação $\{Q_i\}_{i=1}^n$ e das constantes $\{U_i(\underline{v})\}_{i=1}^n$, demonstrando a Equivalência de Receitas.

*Parte B (Rochet–Tirole e Armstrong).*
1. *Modelo de Taxas por Uso (Rochet–Tirole, 2003):* Como $\Pi(p_B, p_S) = (p_B + p_S - c) D_B(p_B) D_S(p_S) > 0$ na vizinhança do ótimo interior, maximizar $\Pi$ equivale a maximizar a transformação estritamente crescente:
   $$\ln \Pi(p_B, p_S) = \ln(p_B + p_S - c) + \ln D_B(p_B) + \ln D_S(p_S)$$
   As condições de primeira ordem em $p_B$ e $p_S$ são:
   $$\frac{\partial \ln \Pi}{\partial p_B} = \frac{1}{p_B + p_S - c} + \frac{D_B'(p_B)}{D_B(p_B)} = 0, \qquad \frac{\partial \ln \Pi}{\partial p_S} = \frac{1}{p_B + p_S - c} + \frac{D_S'(p_S)}{D_S(p_S)} = 0$$
   Definindo as semi-elasticidades $\sigma_k \equiv -\frac{D_k'(p_k)}{D_k(p_k)} > 0$ e as elasticidades pontuais (com sinal algébrico) $\eta_k \equiv -\frac{p_k D_k'(p_k)}{D_k(p_k)} = p_k \sigma_k$, as CPOs reescrevem-se imediatamente como igualdade das semi-elasticidades ao inverso da margem total:
   $$\sigma_B = \sigma_S = \frac{1}{p_B + p_S - c} \iff \frac{\eta_B}{p_B} = \frac{\eta_S}{p_S} = \frac{1}{p_B + p_S - c}$$
   Portanto, $p_B = \eta_B(p_B + p_S - c)$ e $p_S = \eta_S(p_B + p_S - c)$. Somando ambas as identidades:
   $$p_B + p_S = (\eta_B + \eta_S)(p_B + p_S - c) \implies \frac{p_B + p_S - c}{p_B + p_S} = \frac{1}{\eta_B + \eta_S}$$
   E dividindo $p_B = \eta_B(p_B + p_S - c)$ por $p_S = \eta_S(p_B + p_S - c)$ (para $p_S \neq 0$ e $\eta_S \neq 0$):
   $$\frac{p_B}{p_S} = \frac{\eta_B}{\eta_S}$$
   *(Verificação da CSO:* a matriz Hessiana de $\ln \Pi$ é $H = -\frac{1}{(p_B+p_S-c)^2}\mathbf{1}\mathbf{1}^\top + \operatorname{diag}\big((\ln D_B)'',\, (\ln D_S)''\big)$, que é soma de uma matriz semidefinida negativa e de uma matriz diagonal estritamente definida negativa pela log-concavidade estrita de $D_B$ e $D_S$ — logo $H$ é estritamente definida negativa!*)

2. *Modelo Aditivo de Tarifas de Adesão (Armstrong, 2006):* Dado $u_B = \alpha_B N_S - p_B$, $u_S = \alpha_S N_B - p_S$, com $N_B = \phi_B(u_B)$ e $N_S = \phi_S(u_S)$, aplicamos a mudança de variáveis $(p_B, p_S) \mapsto (u_B, u_S)$ invertendo explicitamente os preços:
   $$p_B = \alpha_B \phi_S(u_S) - u_B, \qquad p_S = \alpha_S \phi_B(u_B) - u_S$$
   Substituindo na função de lucro da plataforma $\Pi = (p_B - c_B) N_B + (p_S - c_S) N_S$:
   $$\Pi(u_B, u_S) = \big(\alpha_B \phi_S(u_S) - u_B - c_B\big)\phi_B(u_B) + \big(\alpha_S \phi_B(u_B) - u_S - c_S\big)\phi_S(u_S)$$
   A condição de primeira ordem em relação a $u_B$ é:
   $$\frac{\partial \Pi}{\partial u_B} = -\phi_B(u_B) + \big(\alpha_B \phi_S(u_S) - u_B - c_B\big)\phi_B'(u_B) + \alpha_S \phi_B'(u_B)\,\phi_S(u_S) = 0$$
   Reconhecendo $p_B = \alpha_B \phi_S(u_S) - u_B$, $N_B = \phi_B(u_B)$, $N_S = \phi_S(u_S)$ e dividindo por $\phi_B'(u_B) > 0$:
   $$(p_B - c_B + \alpha_S N_S) = \frac{N_B}{\phi_B'(u_B)} \implies p_B^* = c_B - \alpha_S N_S^* + \frac{N_B^*}{\phi_B'(u_B^*)}$$
   (e simetricamente $p_S^* = c_S - \alpha_B N_B^* + \frac{N_S^*}{\phi_S'(u_S^*)}$), onde $\phi_B'(u_B) = \left|\frac{\partial N_B}{\partial p_B}\Big|_{N_S}\right|$ é a sensibilidade direta da demanda do lado $B$ mantendo $N_S$ constante. No caso particular de cobertura normalizada $N_S^* = 1$ (ou quando $\alpha_S$ denota diretamente o valor marginal agregado gerado no lado $S$ por usuário adicional de $B$, escrevendo $D_B \equiv N_B$ e $|D_B'| \equiv \phi_B'$), obtém-se exatamente:
   $$p_B^* = c_B - \alpha_S + \frac{D_B}{|D_B'|}$$
   Dessa expressão decorrem imediatamente as duas condições rigorosas de subsídio unilateral:
   - **Precificação abaixo do custo marginal ($p_B^* < c_B$):** ocorre se, e somente se, $\alpha_S N_S^* > \dfrac{N_B^*}{\phi_B'(u_B^*)}$ (no caso $N_S^* = 1$: $\alpha_S > \frac{D_B}{|D_B'|}$);
   - **Preço estritamente negativo / subsídio monetário ($p_B^* < 0$):** ocorre se, e somente se, $\alpha_S N_S^* > c_B + \dfrac{N_B^*}{\phi_B'(u_B^*)}$ (no caso $N_S^* = 1$: $\alpha_S > c_B + \frac{D_B}{|D_B'|}$). $\blacksquare$

**Observação de Rigor.** Dois pontos técnicos cruciais emergem desta demonstração. Primeiro, na fórmula de **Rochet & Tirole (2003)**, é comum encontrar na literatura secundária o equívoco de escrever $p_B/p_S = \eta_S/\eta_B$ por analogia falsa com a regra inversa de Ramsey; porém, como demonstrado acima, a CPO iguala as **semi-elasticidades** $\sigma_B = \sigma_S$ ($\eta_B/p_B = \eta_S/p_S$), impondo rigorosamente $p_B/p_S = \eta_B/\eta_S$! O motivo econômico é sutil e fascinante: para demandas log-côncavas (ex.: lineares $D_k(p_k) = a_k - b_k p_k$), o lado mais sensível ao preço (maior $b_k/a_k$) recebe no ótimo um preço $p_B^*$ tão comprimido que sua elasticidade pontual $\eta_B(p_B^*) = \frac{b_B p_B^*}{a_B - b_B p_B^*}$ avaliada no ótimo fica **menor** que $\eta_S(p_S^*)$ (e até negativa se $p_B^* < 0$)! Além disso, demandas isoelásticas ($D_k = p_k^{-\eta_k}$, que não são log-côncavas) possuem $\det H \propto (1 - \eta_B - \eta_S) < 0$ no ponto crítico — isto é, **um ponto de sela**, não um máximo! Segundo, na Parte A, a ausência de hipóteses de diferenciabilidade *a priori* sobre $(Q_i, m_i)$ é superada pela convexidade e continuidade Lipschitz de $U_i$ (Milgrom & Segal, 2002), garantindo rigor total mesmo para leilões com descontinuidades de alocação.

---

### Teorema 0.5 — Primeiro Teorema Fundamental do Bem-Estar, Inversão de Berry e Excedente Log-Sum de Small–Rosen (1981)

**Enunciado.**
1. *(Parte A — Primeiro Teorema Fundamental do Bem-Estar):* Em uma economia de propriedade privada com mercados completos, ausência de externalidades e preferências satisfazendo Não-Saciedade Local (LNS), toda alocação de equilíbrio walrasiano $(x^*, y^*)$ associada a um vetor de preços $p^* \in \mathbb{R}^L$ é **eficiente no sentido de Pareto**.
2. *(Parte B — Inversão de Berry e Fórmula Log-Sum de Small–Rosen):* No modelo de escolha discreta Logit Multinomial com utilidade $u_{ij} = \alpha y_i + \delta_j + \varepsilon_{ij}$ ($\delta_j = x_j^\top \beta - \alpha p_j + \xi_j$, $\delta_0 = 0$, $\alpha > 0$ constante, $\varepsilon_{ij} \stackrel{\text{i.i.d.}}{\sim} \text{Gumbel padrão}$), as fatias de mercado admitem inversão exata (**Inversão de Berry**):
   $$\ln s_j - \ln s_0 = \delta_j, \qquad \forall j = 1, \dots, J$$
   e a variação exata do excedente do consumidor decorrente de uma mudança no vetor de preços/utilidades médias de $\delta^{\text{pré}}$ para $\delta^{\text{pós}}$ (mantendo a renda $y$ fixa) é dada pela fórmula **log-sum de Small & Rosen (1981)**:
   $$\Delta \text{CS} = \frac{1}{\alpha}\left[\ln\!\left(1 + \sum_{j=1}^J e^{\delta_j^{\text{pós}}}\right) - \ln\!\left(1 + \sum_{j=1}^J e^{\delta_j^{\text{pré}}}\right)\right]$$

**Hipóteses.**
- *(Parte A):* Economia com $I$ consumidores (conjuntos de consumo $X_i \subseteq \mathbb{R}^L$, preferências racionais $\succsim_i$ satisfazendo LNS, dotações $\omega_i \in \mathbb{R}^L$ e participações acionárias $\theta_{ij} \ge 0$ com $\sum_{i=1}^I \theta_{ij} = 1$) e $J$ firmas (conjuntos de produção $Y_j \subseteq \mathbb{R}^L$). O equilíbrio walrasiano $(x^*, y^*, p^*)$ satisfaz: (i) otimização de lucro $p^* \cdot y_j^* \ge p^* \cdot y_j$ para todo $y_j \in Y_j$ e todo $j$; (ii) otimização de consumo: $p^* \cdot x_i^* \le w_i^* \equiv p^* \cdot \omega_i + \sum_{j=1}^J \theta_{ij}(p^* \cdot y_j^*)$ e não existe $x_i \in X_i$ com $x_i \succ_i x_i^*$ e $p^* \cdot x_i \le w_i^*$; (iii) equilíbrio de recursos $\sum_{i=1}^I x_i^* = \sum_{i=1}^I \omega_i + \sum_{j=1}^J y_j^*$.
- *(Parte B):* $J \ge 1$ produtos internos e bem externo $j = 0$ ($\delta_0 = 0$); utilidade marginal da renda $\alpha > 0$ constante (preferências quase-lineares, sem efeito renda); choques idiossincráticos $\varepsilon_{ij}$ i.i.d. com distribuição de Valor Extremo Tipo I (Gumbel padrão), cuja CDF é $F(\varepsilon) = \exp(-e^{-\varepsilon})$ e densidade é $f(\varepsilon) = e^{-\varepsilon}\exp(-e^{-\varepsilon})$ em $\mathbb{R}$.

**Demonstração.**

*Parte A (Primeiro Teorema Fundamental do Bem-Estar — Prova por Contradição).* Suponha, por absurdo, que $(x^*, y^*)$ não seja Pareto-eficiente. Então existe uma alocação factível $(\hat{x}, \hat{y})$ — satisfazendo $\hat{x}_i \in X_i$, $\hat{y}_j \in Y_j$ e $\sum_{i=1}^I \hat{x}_i = \sum_{i=1}^I \omega_i + \sum_{j=1}^J \hat{y}_j$ — tal que:
$$\hat{x}_i \succsim_i x_i^*, \quad \forall i \in \{1, \dots, I\}, \qquad \text{e} \qquad \hat{x}_{i_0} \succ_{i_0} x_{i_0}^* \quad \text{para algum } i_0 \in \{1, \dots, I\}$$
- *Passo 1 (Desigualdade estrita para o consumidor $i_0$):* Como $x_{i_0}^*$ maximiza $\succsim_{i_0}$ sobre o conjunto orçamentário $\{x \in X_{i_0} : p^* \cdot x \le w_{i_0}^*\}$ e $\hat{x}_{i_0} \succ_{i_0} x_{i_0}^*$, a cesta $\hat{x}_{i_0}$ não pode ser financeiramente acessível sob $p^*$; logo:
  $$p^* \cdot \hat{x}_{i_0} > w_{i_0}^*$$
- *Passo 2 (Desigualdade fraca para todo consumidor $i$ via LNS):* Afirmamos que $p^* \cdot \hat{x}_i \ge w_i^*$ para todo $i \in \{1, \dots, I\}$. De fato, suponha por absurdo que $p^* \cdot \hat{x}_i < w_i^*$ para algum $i$. Pela continuidade da aplicação linear $x \mapsto p^* \cdot x$, existe $\varepsilon > 0$ tal que todo $x \in B_\varepsilon(\hat{x}_i) \cap X_i$ ainda satisfaz $p^* \cdot x < w_i^*$. Pela hipótese de **Não-Saciedade Local (LNS)** aplicada em $\hat{x}_i$, existe $x' \in B_\varepsilon(\hat{x}_i) \cap X_i$ tal que $x' \succ_i \hat{x}_i$. Como $\hat{x}_i \succsim_i x_i^*$, a transitividade de $\succsim_i$ implica $x' \succ_i x_i^*$ com $p^* \cdot x' < w_i^*$, contradizendo a otimalidade de $x_i^*$ no conjunto orçamentário! Logo $p^* \cdot \hat{x}_i \ge w_i^*$ para todo $i$.
- *Passo 3 (Agregação das restrições e contradição via maximização de lucro):* Somando as desigualdades obtidas nos Passos 1 e 2 sobre todos os $i = 1, \dots, I$ (a desigualdade permanece estrita devido ao índice $i_0$) e usando $\sum_{i=1}^I \theta_{ij} = 1$:
  $$\begin{aligned}
  p^* \cdot \sum_{i=1}^I \hat{x}_i &> \sum_{i=1}^I w_i^* = \sum_{i=1}^I \left(p^* \cdot \omega_i + \sum_{j=1}^J \theta_{ij}\,(p^* \cdot y_j^*)\right) \\
  &= p^* \cdot \sum_{i=1}^I \omega_i + \sum_{j=1}^J \left(\sum_{i=1}^I \theta_{ij}\right)(p^* \cdot y_j^*) = p^* \cdot \sum_{i=1}^I \omega_i + \sum_{j=1}^J p^* \cdot y_j^*
  \end{aligned}$$
  Por outro lado, pela factibilidade de $(\hat{x}, \hat{y})$ e pela condição de maximização de lucro das firmas ($p^* \cdot y_j^* \ge p^* \cdot \hat{y}_j$ para todo $j = 1, \dots, J$):
  $$p^* \cdot \sum_{i=1}^I \hat{x}_i = p^* \cdot \left(\sum_{i=1}^I \omega_i + \sum_{j=1}^J \hat{y}_j\right) = p^* \cdot \sum_{i=1}^I \omega_i + \sum_{j=1}^J p^* \cdot \hat{y}_j \le p^* \cdot \sum_{i=1}^I \omega_i + \sum_{j=1}^J p^* \cdot y_j^*$$
  As duas cadeias produzem a contradição estrita $p^* \cdot \sum_{i=1}^I \hat{x}_i > p^* \cdot \sum_{i=1}^I \hat{x}_i$. Logo, nenhuma alocação factível pode Pareto-dominar $(x^*, y^*)$, provando que $(x^*, y^*)$ é **Pareto-eficiente**.

*Parte B (Inversão de Berry e Excedente Log-Sum de Small–Rosen).*
- *Passo 1 (Derivação fechada das fatias Logit e Inversão de Berry):* Como o termo $\alpha y_i$ é comum a todas as alternativas $j \in \{0, 1, \dots, J\}$, o consumidor $i$ escolhe a alternativa $j$ se, e somente se, $\delta_j + \varepsilon_{ij} \ge \delta_k + \varepsilon_{ik}$ para todo $k \neq j$ (empates têm probabilidade zero por continuidade absoluta). Condicionando em $\varepsilon_{ij} = \varepsilon$ e usando a independência dos choques $\varepsilon_{ik}$:
  $$\begin{aligned}
  s_j &= \int_{-\infty}^{\infty} \left[\prod_{k \neq j} \mathbb{P}\big(\varepsilon_{ik} \le \varepsilon + \delta_j - \delta_k\big)\right] f(\varepsilon)\,d\varepsilon \\
  &= \int_{-\infty}^{\infty} \left[\prod_{k \neq j} \exp\!\left(-e^{-(\varepsilon + \delta_j - \delta_k)}\right)\right] e^{-\varepsilon}\exp\!\left(-e^{-\varepsilon}\right) d\varepsilon \\
  &= \int_{-\infty}^{\infty} \exp\!\left(-e^{-\varepsilon}\sum_{k=0}^J e^{\delta_k - \delta_j}\right) e^{-\varepsilon}\,d\varepsilon
  \end{aligned}$$
  Definindo $A_j \equiv \sum_{k=0}^J e^{\delta_k - \delta_j} = e^{-\delta_j}\sum_{k=0}^J e^{\delta_k} > 0$ e fazendo a substituição $u = e^{-\varepsilon}$ ($du = -e^{-\varepsilon}\,d\varepsilon$, com $u \in (0, \infty)$):
  $$s_j = \int_0^{\infty} e^{-A_j u}\,du = \left[-\frac{e^{-A_j u}}{A_j}\right]_0^{\infty} = \frac{1}{A_j} = \frac{e^{\delta_j}}{\sum_{k=0}^J e^{\delta_k}} = \frac{e^{\delta_j}}{1 + \sum_{k=1}^J e^{\delta_k}}$$
  (usando $\delta_0 = 0 \implies e^{\delta_0} = 1$). Em particular, $s_0 = \left(1 + \sum_{k=1}^J e^{\delta_k}\right)^{-1} > 0$ e $s_j > 0$ para todo $j = 1, \dots, J$. Dividindo $s_j$ por $s_0$ e aplicando o logaritmo natural, obtemos exatamente a **Inversão de Berry (1994)**:
  $$\frac{s_j}{s_0} = e^{\delta_j} \implies \ln s_j - \ln s_0 = \delta_j, \qquad \forall j = 1, \dots, J$$
- *Passo 2 (Função Utilidade Indireta Esperada, Identidade de Roy e Integral de Linha de Small–Rosen):* Defina o máximo estocástico $M \equiv \max_{k \in \{0, \dots, J\}} (\delta_k + \varepsilon_{ik})$. Pela independência dos choques Gumbel, sua distribuição acumulada é:
  $$F_M(z) = \prod_{k=0}^J \mathbb{P}(\varepsilon_{ik} \le z - \delta_k) = \prod_{k=0}^J \exp\!\left(-e^{-(z - \delta_k)}\right) = \exp\!\left(-e^{-z}\sum_{k=0}^J e^{\delta_k}\right) = \exp\!\left(-e^{-(z - \mu)}\right)$$
  onde $\mu \equiv \ln\!\left(\sum_{k=0}^J e^{\delta_k}\right)$. Logo $M$ segue exatamente uma distribuição Gumbel deslocada de parâmetro de locação $\mu$, cuja esperança exata é $\mathbb{E}[M] = \mu + \gamma_E$ (onde $\gamma_E = -\int_0^\infty e^{-u}\ln u\,du \approx 0{,}577216$ é a constante de Euler–Mascheroni). Dividindo a utilidade esperada $\mathbb{E}[\max_k u_{ik}] = \alpha y + \mathbb{E}[M]$ pela utilidade marginal constante da renda $\alpha > 0$, obtemos a função utilidade indireta monetizada:
  $$V(p, y) = y + \frac{1}{\alpha}\ln\!\left(\sum_{k=0}^J e^{\delta_k(p_k)}\right) + \frac{\gamma_E}{\alpha}$$
  Verificamos imediatamente a **Identidade de Roy** para cada produto $j = 1, \dots, J$ (usando $\frac{\partial V}{\partial y} = 1$ e $\frac{\partial \delta_j}{\partial p_j} = -\alpha$):
  $$-\frac{\partial V(p, y)/\partial p_j}{\partial V(p, y)/\partial y} = -\frac{1}{\alpha}\,\frac{e^{\delta_j}\,(-\alpha)}{\sum_{k=0}^J e^{\delta_k}} = \frac{e^{\delta_j}}{1 + \sum_{k=1}^J e^{\delta_k}} = s_j(p)$$
  Logo $-\nabla_p V(p, y) = \mathbf{s}(p)$: o campo vetorial de demandas esperadas $-\mathbf{s}(p)$ é **conservativo** com função potencial exata $V(p, y)$! Aplicando o **Teorema Fundamental do Cálculo para Integrais de Linha** ao longo de qualquer curva suave $\Gamma$ conectando $p^{\text{pré}}$ a $p^{\text{pós}}$ (com $y$ constante), a variação do excedente do consumidor é **independente do caminho** e iguala exatamente:
  $$\begin{aligned}
  \Delta \text{CS} &= -\int_{\Gamma} \mathbf{s}(p) \cdot dp = \int_{\Gamma} \nabla_p V(p, y) \cdot dp = V(p^{\text{pós}}, y) - V(p^{\text{pré}}, y) \\
  &= \left(y + \frac{1}{\alpha}\ln\!\left(1 + \sum_{j=1}^J e^{\delta_j^{\text{pós}}}\right) + \frac{\gamma_E}{\alpha}\right) - \left(y + \frac{1}{\alpha}\ln\!\left(1 + \sum_{j=1}^J e^{\delta_j^{\text{pré}}}\right) + \frac{\gamma_E}{\alpha}\right) \\
  &= \frac{1}{\alpha}\left[\ln\!\left(1 + \sum_{j=1}^J e^{\delta_j^{\text{pós}}}\right) - \ln\!\left(1 + \sum_{j=1}^J e^{\delta_j^{\text{pré}}}\right)\right] \qquad \blacksquare
  \end{aligned}$$

**Observação de Rigor.** Na Parte A, note que **nenhuma hipótese de convexidade** das preferências ou dos conjuntos de produção é utilizada — apenas LNS (sem a qual poderiam existir zonas de saciedade "espessas" onde um consumidor fica indiferente a ceder recursos para outro, violando o Passo 2!). Na Parte B, a constância de $\alpha > 0$ (utilidade quase-linear sem efeito renda) é o que garante que $\Delta \text{CS} = \text{CV} = \text{EV}$ e que a integral de linha independa do caminho; quando há efeitos renda heterogêneos ($\alpha_i$ dependendo da renda $y_i$, como no modelo BLP completo), a fórmula log-sum aplica-se condicionalmente a cada tipo de consumidor $i$ (aproximação de primeira ordem) ou exige simulação numérica da variação compensadora exata via método de McFadden (1999) / Herriges & Kling (1999).

---

### Referências Bibliográficas Canônicas do Capítulo 0

- **Abreu, D. (1988).** *On the Theory of Infinitely Repeated Games with Discounting*. Econometrica, 56(2), 383–396.
- **Acemoglu, D., Makhdoumi, A., Malekian, A., & Ozdaglar, A. (2022).** *Too Much Data: Prices and Inefficiencies in Data Markets*. American Economic Journal: Microeconomics, 14(4), 218–256.
- **Adams, W. J., & Yellen, J. L. (1976).** *Commodity Bundling and the Burden of Monopoly*. Quarterly Journal of Economics, 90(3), 475–498.
- **Afriat, S. N. (1967).** *The Construction of Utility Functions from Expenditure Data*. International Economic Review, 8(1), 67–77.
- **Aghion, P., Bloom, N., Blundell, R., Griffith, R., & Howitt, P. (2005).** *Competition and Innovation: An Inverted-U Relationship*. Quarterly Journal of Economics, 120(2), 701–728.
- **Aguirregabiria, V. (2021).** *Empirical Industrial Organization: Models, Methods, and Applications*. University of Toronto Press / Open Monograph.
- **Aguirregabiria, V., & Mira, P. (2007).** *Sequential Estimation of Dynamic Discrete Games*. Econometrica, 75(1), 1–53.
- **Akerlof, G. A. (1970).** *The Market for "Lemons": Quality Uncertainty and the Market Mechanism*. Quarterly Journal of Economics, 84(3), 488–500. *(Prêmio Nobel 2001)*
- **Armstrong, M. (2006).** *Competition in Two-Sided Markets*. RAND Journal of Economics, 37(3), 668–691.
- **Armstrong, M., & Porter, R. H. (Eds.). (2007).** *Handbook of Industrial Organization* (Vol. 3). Elsevier / North-Holland.
- **Arrow, K. J., & Debreu, G. (1954).** *Existence of an Equilibrium for a Competitive Economy*. Econometrica, 22(3), 265–290. *(Prêmios Nobel 1972 e 1983)*
- **Assad, S., Clark, R., Ershov, D., & Xu, L. (2024).** *Algorithmic Pricing and Competition: Empirical Evidence from the German Retail Gasoline Market*. Journal of Political Economy, 132(3), 723–771.
- **Belleflamme, P., & Peitz, M. (2015).** *Industrial Organization: Markets and Strategies* (2nd ed.). Cambridge University Press.
- **Belleflamme, P., & Peitz, M. (2021).** *The Economics of Platforms: Concepts and Strategy*. Cambridge University Press.
- **Berry, S. T. (1994).** *Estimating Discrete-Choice Models of Product Differentiation*. RAND Journal of Economics, 25(2), 242–262.
- **Berry, S., Levinsohn, J., & Pakes, A. (1995).** *Automobile Prices in Market Equilibrium*. Econometrica, 63(4), 841–890.
- **Bresnahan, T. F., & Reiss, P. C. (1991).** *Entry and Competition in Concentrated Markets*. Journal of Political Economy, 99(5), 977–1009.
- **Bulow, J. I., Geanakoplos, J. D., & Klemperer, P. D. (1985).** *Multimarket Oligopoly: Strategic Substitutes and Complements*. Journal of Political Economy, 93(3), 488–511.
- **Calvano, E., Calzolari, G., Denicolò, V., & Pastorello, S. (2020).** *Artificial Intelligence, Algorithmic Pricing, and Collusion*. American Economic Review, 110(10), 3267–3297.
- **Cho, I.-K., & Kreps, D. M. (1987).** *Signaling Games and Stable Equilibria*. Quarterly Journal of Economics, 102(2), 179–221.
- **Coase, R. H. (1960).** *The Problem of Social Cost*. Journal of Law and Economics, 3, 1–44. *(Prêmio Nobel 1991)*
- **Coase, R. H. (1972).** *Durability and Monopoly*. Journal of Law and Economics, 15(1), 143–149.
- **Edelman, B., Ostrovsky, M., & Schwarz, M. (2007).** *Internet Advertising and the Generalized Second-Price Auction: Selling Billions of Dollars Worth of Keywords*. American Economic Review, 97(1), 242–259.
- **Ericson, R., & Pakes, A. (1995).** *Markov-Perfect Industry Dynamics: A Framework for Empirical Work*. Review of Economic Studies, 62(1), 53–82.
- **Fudenberg, D., & Tirole, J. (1984).** *The Fat-Cat Effect, the Puppy-Dog Ploy, and the Lean and Hungry Look*. American Economic Review, 74(2), 361–366.
- **Fudenberg, D., & Tirole, J. (1991).** *Game Theory*. MIT Press.
- **Green, E. J., & Porter, R. H. (1984).** *Noncooperative Collusion under Imperfect Price Information*. Econometrica, 52(1), 87–100.
- **Guerre, E., Perrigne, I., & Vuong, Q. (2000).** *Optimal Nonparametric Estimation of First-Price Auctions*. Econometrica, 68(3), 525–574.
- **Holmström, B., & Milgrom, P. (1987).** *Aggregation and Linearity in the Provision of Intertemporal Incentives*. Econometrica, 55(2), 303–328. *(Prêmios Nobel 2016 e 2020)*
- **Hotz, V. J., & Miller, R. A. (1993).** *Conditional Choice Probabilities and the Estimation of Dynamic Models*. Review of Economic Studies, 60(3), 497–529.
- **Kahneman, D., & Tversky, A. (1979).** *Prospect Theory: An Analysis of Decision under Risk*. Econometrica, 47(2), 263–291. *(Prêmio Nobel 2002)*
- **Kreps, D. M., & Scheinkman, J. A. (1983).** *Quantity Precommitment and Bertrand Competition Yield Cournot Outcomes*. Bell Journal of Economics, 14(2), 326–337.
- **Mas-Colell, A., Whinston, M. D., & Green, J. R. (1995).** *Microeconomic Theory*. Oxford University Press.
- **Milgrom, P. (2004).** *Putting Auction Theory to Work*. Cambridge University Press. *(Prêmio Nobel 2020)*
- **Milgrom, P. R., & Weber, R. J. (1982).** *A Theory of Auctions and Competitive Bidding*. Econometrica, 50(5), 1089–1122.
- **Mussa, M., & Rosen, S. (1978).** *Monopoly and Product Quality*. Journal of Economic Theory, 18(2), 301–317.
- **Myerson, R. B. (1981).** *Optimal Auction Design*. Mathematics of Operations Research, 6(1), 58–73. *(Prêmio Nobel 2007)*
- **Nash, J. F. (1950).** *Equilibrium Points in $n$-Person Games*. Proceedings of the National Academy of Sciences, 36(1), 48–49. *(Prêmio Nobel 1994)*
- **Osborne, M. J., & Rubinstein, A. (1994).** *A Course in Game Theory*. MIT Press.
- **Parker, G. G., Van Alstyne, M. W., & Choudary, S. P. (2016).** *Platform Revolution: How Networked Markets Are Transforming the Economy*. W. W. Norton.
- **Rochet, J.-C., & Tirole, J. (2003).** *Platform Competition in Two-Sided Markets*. Journal of the European Economic Association, 1(4), 990–1029. *(Prêmio Nobel 2014)*
- **Rochet, J.-C., & Tirole, J. (2006).** *Two-Sided Markets: A Progress Report*. RAND Journal of Economics, 37(3), 645–667.
- **Rothschild, M., & Stiglitz, J. (1976).** *Equilibrium in Competitive Insurance Markets: An Essay on the Economics of Imperfect Information*. Quarterly Journal of Economics, 90(4), 629–649. *(Prêmio Nobel 2001)*
- **Shaked, A., & Sutton, J. (1982).** *Relaxing Price Competition Through Product Differentiation*. Review of Economic Studies, 49(1), 3–13.
- **Small, K. A., & Rosen, H. S. (1981).** *Applied Welfare Economics with Discrete Choice Models*. Econometrica, 49(1), 105–130.
- **Spence, M. (1973).** *Job Market Signaling*. Quarterly Journal of Economics, 87(3), 355–374. *(Prêmio Nobel 2001)*
- **Tirole, J. (1988).** *The Theory of Industrial Organization*. MIT Press.
- **Varian, H. R. (1992).** *Microeconomic Analysis* (3rd ed.). W. W. Norton.
- **Varian, H. R. (2007).** *Position Auctions*. International Journal of Industrial Organization, 25(6), 1163–1178.
- **Vickrey, W. (1961).** *Counterspeculation, Auctions, and Competitive Sealed Tenders*. Journal of Finance, 16(1), 8–37. *(Prêmio Nobel 1996)*

---

### Próximo Passo: Consolidação e Treinamento Intensivo

Teste seu domínio matemático, estratégico, regulatório e computacional dos temas deste capítulo primordial resolvendo o banco completo de exercícios graduados (do nível introdutório ao nível de exame de qualificação de PhD/ANPEC/CFA/CADE):

- **Banco de 100 Questões e Gabarito Comentado do Capítulo 0:** [cap00_100_questoes_e_gabarito.md](../questoes/cap00_100_questoes_e_gabarito.md)
- **Simulador Prático em Python do Capítulo 0:** [cap00_microeconomia_jogos_oi_plataformas.py](../projetos_praticos/cap00_microeconomia_jogos_oi_plataformas.py)
