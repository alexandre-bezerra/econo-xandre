# Capítulo 6 — Engenharia de Dados Econômicos e Financeiros: Python, SQL e Automação de APIs

> *"Os dados sobrevivem ao código. Arquiteturas de software vêm e vão, frameworks nascem e envelhecem, mas a confiabilidade, a auditabilidade e a integridade temporal dos dados determinam se uma instituição toma decisões sólidas ou constrói castelos sobre areia."* — **Martin Kleppmann**, *Designing Data-Intensive Applications*
>
> *"A grande maioria das descobertas falsas em finanças quantitativas não nasce de modelos matemáticos sofisticados demais, mas de dados mal estruturados: vazamento temporal, viés de sobrevivência e ajustes corporativos incorretos."* — **Marcos López de Prado**, *Advances in Financial Machine Learning*
>
> *"Em Deus nós confiamos; todos os outros devem trazer dados."* — **W. Edwards Deming** (lema imortalizado por **Michael Bloomberg** na entrada da Bloomberg LP)

---

## Mapa Arquitetônico do Capítulo

Ao longo das Partes I, II e III desta obra, construímos o edifício teórico completo da decisão econômica e financeira: a dinâmica macroeconômica e monetária (Capítulos 1 e 2), a gramática contábil e a análise forense sob IFRS 18 (Capítulo 3), a engenharia de estrutura de capital e *valuation* (Capítulo 4) e a precificação de ativos, derivativos e gestão de risco (Capítulo 5). Contudo, existe um abismo operacional que separa a elegância das equações no quadro-negro da execução vencedora no mundo real: **a qualidade e a arquitetura da infraestrutura de dados que alimenta cada modelo**.

De nada serve calibrar um modelo DSGE, um *valuation* estocástico por Monte Carlo ou uma carteira de *Black-Litterman* se a série do PIB utilizada no teste histórico contém revisões do futuro que não existiam na data da decisão, se um desdobramento (*split*) de 2:1 em uma ação aparece como uma queda catastrófica de $-50\%$ ou se um erro de digitação em uma planilha silenciosamente exclui cinco países da amostra. Em economia aplicada e finanças modernas, **engenharia de dados não é suporte de TI: é epistemologia aplicada** — é a disciplina que garante que aquilo que o modelo "enxerga" corresponde rigorosamente à realidade informacional do mundo no momento da decisão.

Este capítulo inicia a **Parte IV — Instrumentalização** percorrendo uma escalada rigorosa em três níveis:
1. **Nível Básico (Seção 6.1):** Por que planilhas artesanais colapsam sob escala e complexidade; os pilares de reprodutibilidade (Git e ambientes virtuais); a armadilha da aritmética de ponto flutuante binário IEEE 754 (`float`) frente à precisão contábil (`Decimal`); e a escolha racional de formatos de armazenamento (CSV, JSON, **Apache Parquet** colunar e bancos SQL/OLAP).
2. **Nível Intermediário (Seções 6.2, 6.3 e 6.4):** A arquitetura moderna de dados (*Kleppmann* e *Reis–Housley*) centrada no padrão **Medalhão (Bronze $\rightarrow$ Silver $\rightarrow$ Gold)**, idempotência, *Slowly Changing Dimensions* (SCD Tipo 2) e o conceito sagrado dos **Bancos de Dados *Point-in-Time* (Bi-Temporais)**; o guia prático de ingestão automatizada de APIs reais (BCB/SGS, Olinda/Focus, IBGE SIDRA, IPEADATA, FRED, CVM Dados Abertos e SEC EDGAR/XBRL); e a modelagem dimensional (*Star Schema*) acompanhada de **SQL Analítico avançado** (CTEs, *Window Functions* e *ASOF Joins*).
3. **Nível Avançado e Ciência de Ponta (Seções 6.5 a 6.8):** As armadilhas estatísticas mortais de dados financeiros (*Survivorship Bias*, *Look-Ahead Bias*, ajuste multiplicativo exato de *Corporate Actions*, alinhamento de calendários ANBIMA/NYSE e a proibição de `bfill`); governança moderna via ***Data Contracts***, detecção robusta de outliers (*Modified Z-Score* / MAD) e orquestração (Airflow, Prefect, Dagster); o **Stack Moderno de Engenharia de Dados Financeiros (2025–2026)** — *Lakehouse* (**Apache Iceberg / Delta Lake** com *time-travel* ACID), **DuckDB e Polars** colunares vetorizados, **Streaming Event-Driven (Kafka)**, **Feature Stores Bi-Temporais** e **Observabilidade de Data Drift (PSI e Teste KS)**; quatro **Dossiês Históricos e Culturais** de impacto global; a **Matriz de Decisão Integrada** para os quatro arquétipos decisórios; e o *walkthrough* detalhado do pipeline completo em Python + SQLite ([cap06_pipeline_etl_dados_macro_mercado.py](../projetos_praticos/cap06_pipeline_etl_dados_macro_mercado.py)).

---

## 6.1 Nível Básico — Sistemas de Informação Decisórios e Por Que Planilhas Quebram

### 6.1.1 O Custo Oculto do "Excel Artesanal"

As planilhas eletrônicas — nascidas em 1979 com o *VisiCalc* de Dan Bricklin e Bob Frankston e democratizadas pelo *Lotus 1-2-3* e pelo *Microsoft Excel* — constituem uma das maiores invenções de produtividade da história empresarial. Para prototipagem rápida, comunicação visual com conselhos de administração e modelagem ad hoc de pequeno porte, a planilha continua insubstituível. O desastre ocorre quando organizações promovem planilhas artesanais a **sistemas de produção críticos** para precificação de risco, consolidação contábil, pesquisa econométrica ou execução de investimentos.

Estudos clássicos de auditoria de planilhas conduzidos por Raymond Panko (Universidade do Havaí) ao longo de duas décadas documentaram que **entre $88\%$ e $94\%$ das planilhas corporativas complexas contêm pelo menos um erro material de fórmula, referência ou cópia**. Essa fragilidade não decorre de incompetência individual dos analistas, mas de quatro defeitos arquiteturais intrínsecos ao paradigma de planilha:

1. **Acoplamento Total entre Dados, Lógica e Apresentação:** Em uma célula de planilha, um valor bruto, uma fórmula de cálculo e uma formatação visual coexistem no mesmo espaço bidimensional. Sobrescrever acidentalmente uma fórmula por um número digitado manualmente (*hardcoding*) não dispara nenhum alerta de compilação nem quebra testes unitários.
2. **Ausência de Tipagem Forte e Esquema (*Schema Enforcement*):** Planilhas convertem silenciosamente códigos de ativos ou datas em formatos incorretos (o infame caso de códigos genéticos ou identificadores alfanuméricos convertidos em datas ou notação científica, ou separadores decimais misturando padrão americano `.` e brasileiro `,`).
3. **Invisibilidade de Linhagem (*Data Lineage*) e Auditoria:** Quando um relatório apresenta um número suspeito, rastrear qual aba puxou qual vínculo externo, em qual data e sob qual versão de arquivo torna-se um trabalho arqueológico quase impossível (`Modelo_Valuation_v4_FINAL_revisado_CFO_v2.xlsx`).
4. **Incapacidade de Concorrência, Automação e Escala:** Planilhas degradam severamente acima de algumas centenas de milhares de linhas (o limite físico do Excel é de $1.048.576$ linhas por aba — insuficiente até para um único dia de negociações *tick-by-tick* de um punhado de ações da B3 ou da NYSE).

A história econômica recente oferece alertas milionários e até macroeconômicos dessa vulnerabilidade. Em 2010, os economistas de Harvard **Carmen Reinhart e Kenneth Rogoff** publicaram um dos artigos mais influentes da década defendendo que dívida pública acima de $90\%$ do PIB derrubava o crescimento para terreno negativo — conclusão viciada por um simples erro de intervalo em uma fórmula do Excel (`AVERAGE(L30:L44)` em vez de `L49`), como detalharemos no Dossiê 6.6.3. Dois anos depois, em 2012, na investigação interna sobre o prejuízo de **US\$ 6,2 bilhões** do caso ***London Whale*** no JPMorgan Chase (analisado sob a ótica de gestão de risco no Capítulo 5), descobriu-se que a mudança do modelo de VaR do escritório de investimentos (CIO) operava por meio de uma série de planilhas do Excel atualizadas manualmente por copiar-e-colar, contendo um erro grosseiro em que a fórmula **dividia uma diferença pela soma** em vez de pela média — subestimando o risco da carteira pela metade!

### 6.1.2 Os Quatro Pilares da Reprodutibilidade Científica e Financeira

A transição do "analista de planilhas" para o **cientista e engenheiro de decisão** exige substituir processos manuais efêmeros por artefatos determinísticos, versionados e auditáveis. Essa transição apoia-se em quatro pilares:

1. **Código como Ativo Auditável (*Code as Specification*):** Toda transformação de dado — da leitura da API do Banco Central ao cálculo do WACC ou do *drawdown* — deve estar escrita em código legível (Python e SQL), separando rigorosamente **dados brutos** (imutáveis), **lógica de negócio** (scripts e queries) e **camada de apresentação** (*dashboards*, relatórios ou planilhas geradas automaticamente).
2. **Controle de Versão Distribuído (Git):** O Git funciona como um livro-razão criptográfico (baseado em árvores de *hashes* SHA-1/SHA-256) para o código-fonte. Cada alteração (*commit*) registra *quem* alterou, *quando*, *por quê* e *exatamente quais linhas* mudaram. Em auditorias regulatórias (CVM, SEC, Banco Central ou auditorias independentes sob SOX), poder executar `git checkout <commit_hash>` e reproduzir bit a bit o número apresentado ao Comitê de Risco de 18 meses atrás é o padrão-ouro de governança.
3. **Ambientes Virtuais e Isolamento de Dependências:** Uma análise que funciona hoje no computador de um economista pode produzir resultados distintos (ou falhar) seis meses depois caso uma biblioteca numérica mude sua convenção padrão de interpolação ou arredondamento. Ambientes isolados (`venv`, `conda`, `uv`, `poetry` ou contêineres Docker) acompanhados de arquivos de travamento exato de versões (*lockfiles* como `requirements.txt` com versões fixadas ou `uv.lock`) garantem reprodutibilidade intertemporal e entre máquinas.
4. **Determinismo Explícito:** Todo algoritmo que envolva sorteios estocásticos (como simulações de Monte Carlo, *bootstrapping* ou *cross-validation*) deve declarar explicitamente sua semente aleatória (`seed`), e todo pipeline de dados deve registrar o *timestamp* exato de extração e o *hash* criptográfico da entrada processada.

### 6.1.3 A Armadilha Numérica: Ponto Flutuante IEEE 754 (`float`) vs. `Decimal` em Finanças

Um dos choques mais importantes na formação de economistas e financistas que migram para programação ocorre no primeiro minuto em que executam uma soma elementar em Python, JavaScript, C++ ou Excel:

```python
>>> 0.1 + 0.2 == 0.3
False
>>> f"{0.1 + 0.2:.17f}"
'0.30000000000000004'
```

Por que o computador mais avançado do mundo "erra" $0{,}1 + 0{,}2$? A resposta está no padrão **IEEE 754** de aritmética de ponto flutuante binário de precisão dupla (`float64`, 64 bits), utilizado pelo processador para cálculos científicos rápidos. Um número `float64` é representado na base 2 por:

$$x = (-1)^s \times \left(1 + \sum_{k=1}^{52} b_k \cdot 2^{-k}\right) \times 2^{e - 1023}$$

em que $s \in \{0,1\}$ é o bit de sinal (1 bit), $e \in \{1,\dots,2046\}$ é o expoente enviesado (11 bits, caracterizando os **números normais finitos**; os extremos $e=0$ e $e=2047$ reservam-se respectivamente a $\pm 0$/subnormais e a $\pm\infty$/`NaN`), e os $52$ bits $b_k \in \{0,1\}$ formam a fração da mantissa (*significand*). A distância entre $1$ e o número representável imediatamente superior define o **épsilon de máquina** $\epsilon_{\text{mach}}$ e o **erro unitário de arredondamento** (*unit roundoff*) $u = \frac{1}{2}\epsilon_{\text{mach}}$ sob arredondamento ao par mais próximo (demonstrado no Teorema 6.1):

$$\epsilon_{\text{mach}} = 2^{-52} \approx 2{,}220446 \times 10^{-16}, \qquad u = \frac{1}{2}\epsilon_{\text{mach}} = 2^{-53} \approx 1{,}110223 \times 10^{-16}$$

Assim como a fração $1/3 = 0{,}3333\ldots$ gera uma dízima periódica infinita na base 10, a fração decimal simples $1/10 = 0{,}1_{10}$ gera uma dízima periódica infinita na base 2:

$$0{,}1_{10} = 0{,}000110011001100110011\ldots_2 = (0{,}0\overline{0011})_2$$

Como a mantissa trunca no $52^\circ$ bit, **quase nenhum valor monetário com centavos** ($0{,}10$, $0{,}20$, $0{,}30$, $0{,}01$) possui representação exata em `float64`!

Em cálculos estatísticos, regressões econométricas, simulação de Monte Carlo ou redes neurais, um erro relativo da ordem de $10^{-16}$ é completamente irrelevante — e a velocidade nativa de hardware (instruções AVX/SIMD em `float64` ou `float32`) é indispensável. Porém, em **contabilidade, liquidação de renda fixa, cálculo de juros diários de CDI/Selic, faturamento, impostos e conciliação bancária**, erros binários de representação e arredondamento sub-centavo acumulam-se em milhões de contratos e geram **quebras de conciliação** (diferenças entre o razão contábil e a tesouraria) e falhas em testes de igualdade exata.

Considere um segundo perigo numérico do ponto flutuante conhecido como **cancelamento catastrófico** (*catastrophic cancellation*): ao calcular a variância amostral por meio da fórmula ingênua de passagem única $\frac{1}{n}\sum x_i^2 - \bar{x}^2$ sobre preços elevados com pequena variação (por exemplo, um título público cotado em torno de R\$ $10.000{,}00$ variando centavos), a subtração de dois números grandes quase iguais destrói dígitos significativos e pode produzir até **variância negativa**! Algoritmos numericamente estáveis (como o algoritmo recursivo de **Welford** ou centralização prévia em torno da média) eliminam o problema.

Em Python, a regra de ouro profissional é cristalina:
- **Contabilidade, pagamentos, caixa, preços unitários de liquidação, dividendos e fatores de ajuste de *corporate actions*:** Utilize `decimal.Decimal` (aritmética decimal exata em base 10, construída sempre a partir de *strings*, ex.: `Decimal("10000.10")`, jamais `Decimal(10000.10)`) combinado com arredondamento explícito (`ROUND_HALF_EVEN`, conhecido como arredondamento do banqueiro, que elimina viés sistemático para cima em milhões de operações) ou inteiros representando a menor unidade monetária (centavos ou *basis points* — padrão adotado por motores de bolsa e pelo sistema bancário).
- **Econometria, otimização matricial, séries temporais e Machine Learning:** Utilize `float64` vetorizado (NumPy/Polars/DuckDB/SQL analítico), aplicando algoritmos numericamente estáveis e preservando retornos logarítmicos para estabilidade multiplicativa.

No projeto prático deste capítulo (`cap06_pipeline_etl_dados_macro_mercado.py`), a auditoria numérica da Seção `[1]` demonstra concretamente esse fenômeno em uma carteira de $100.000$ contratos de R\$ $10.000{,}10$ remunerados a $13{,}75\%$ a.a. por $21$ dias úteis: a acumulação ingênua em `float` gera uma **deriva contábil de R\$ $19{,}02$** frente à liquidação exata em `Decimal` com `ROUND_HALF_EVEN`.

#### Dissecação Bit a Bit do `float64` (IEEE 754) na Memória e o Mecanismo do Cancelamento Catastrófico

Para dominar definitivamente por que computadores cometem erros sutis em finanças, é indispensável enxergar o que realmente existe nos **64 bits físicos** de um `float64` na memória RAM. Diferentemente de um inteiro ou de um `Decimal`, o padrão IEEE 754 divide esses 64 bits em três compartimentos rígidos:

```text
Bit 63        Bits 62..52 (11 bits)                 Bits 51..0 (52 bits)
+---+---------------------------------------+----------------------------------------------------+
| s |        e (Expoente enviesado)         |            f (Fração da Mantissa)                  |
| 1 |             bias = 1023               |        1 implícito + 52 bits fracionários          |
+---+---------------------------------------+----------------------------------------------------+
```

A função econômica e computacional de cada compartimento segue uma lógica de notação científica binária:
- **1 bit de sinal ($s$):** `0` indica positivo e `1` indica negativo. (Curiosidade: existem `+0.0` e `-0.0` distintos em bits, embora `-0.0 == +0.0` avalie como verdadeiro!)
- **11 bits de expoente ($e$):** Representam inteiros de $0$ a $2047$. Subtraindo o viés (*bias*) de $1023$, o expoente efetivo varia de $2^{-1022}$ a $2^{+1023}$ (abrangendo magnitudes de $\approx 2{,}2 \times 10^{-308}$ até $\approx 1{,}8 \times 10^{+308}$). Os dois extremos são reservados: $e = 0$ codifica o zero e números *subnormais* (transição suave para *underflow*), enquanto $e = 2047$ codifica $\pm\infty$ (quando $f = 0$) e `NaN` (*Not a Number*, quando $f \neq 0$).
- **52 bits de fração da mantissa ($f$):** Como todo número binário normalizado começa com o dígito `1.` antes da vírgula (ex.: $1{,}100110\ldots_2 \times 2^{-4}$), o IEEE 754 economiza 1 bit deixando esse `1` **implícito** (*hidden bit*). Assim, o `float64` dispõe de **53 bits efetivos de precisão significativa**, equivalentes a $\log_{10}(2^{53}) \approx 15{,}95$ dígitos decimais significativos.

O detalhe mais crucial — e menos compreendido por economistas — é que **a distância entre dois números `float64` consecutivos NÃO é constante**: ela escala proporcionalmente à magnitude do número! Entre $2^k$ e $2^{k+1}$, o passo mínimo representável (chamado **ULP** — *Unit in the Last Place*) vale exatamente $2^{k-52}$:
- Entre $1$ e $2$: $\text{ULP} = 2^{-52} \approx 2{,}22 \times 10^{-16}$;
- Na escala de R\$ $1$ trilhão ($10^{12} \approx 2^{39{,}86}$, logo $k = 39$): $\text{ULP} = 2^{39-52} = 2^{-13} \approx \text{R\$ } 0{,}000122$ — ou seja, na casa do trilhão, o `float64` **já não consegue representar décimos de milésimos de centavo**;
- Na escala de $2^{53} \approx 9{,}007 \times 10^{15}$: $\text{ULP} = 1{,}0$, o que significa que $2^{53} + 1$ arredonda silenciosamente de volta para $2^{53}$!

**Por que $0{,}1_{10}$ não cabe exatamente em 52 bits?** Convertendo $0{,}1_{10}$ para base 2 pelo método de multiplicações sucessivas por 2:
- $0{,}1 \times 2 = \mathbf{0}{,}2 \;\to\; b_1 = 0$
- $0{,}2 \times 2 = \mathbf{0}{,}4 \;\to\; b_2 = 0$
- $0{,}4 \times 2 = \mathbf{0}{,}8 \;\to\; b_3 = 0$
- $0{,}8 \times 2 = \mathbf{1}{,}6 \;\to\; b_4 = 1$ (resta $0{,}6$)
- $0{,}6 \times 2 = \mathbf{1}{,}2 \;\to\; b_5 = 1$ (resta $0{,}2$ — ciclo reinicia!)

Logo, $0{,}1_{10} = 0{,}00011001100110011\ldots_2 = 1{,}1001100110011\ldots_2 \times 2^{-4}$. Ao normalizar e truncar/arredondar no bit $52$ (expoente enviesado $e = 1023 - 4 = 1019 = \texttt{01111111011}_2$), o último bloco `10011...` é arredondado para cima (`1010`), fazendo com que o valor exato armazenado na memória para o literal `0.1` seja:

$$\text{fl}(0{,}1) = 0{,}1000000000000000055511151231257827021181583404541015625$$

Um erro individual de apenas $+5{,}55 \times 10^{-18}$ parece inofensivo até encontrarmos o fenômeno do **cancelamento catastrófico** — quando subtraímos dois números grandes quase iguais e todos os bits líderes corretos se cancelam, deixando apenas o ruído de arredondamento dos últimos bits dominar o resultado!

> #### Exemplo Resolvido em Detalhe 6.1 — Cancelamento Catastrófico em Cálculo de Variância e Deriva de Juros Compostos
>
> **Parte A — Variância de um Título Público de Alto Valor Unitário:**
> Considere três cotações consecutivas de um título público (NTN-B / LFT) de alto valor unitário com pequena variação de centavos:
> $$x_1 = 100.000.000{,}01, \qquad x_2 = 100.000.000{,}02, \qquad x_3 = 100.000.000{,}03$$
>
> A média exata é $\bar{x} = 100.000.000{,}02$ e os desvios exatos em torno da média são $(-0{,}01;\; 0;\; +0{,}01)$. Portanto, a **variância populacional exata** é trivialmente:
> $$\sigma_{\text{exata}}^2 = \frac{(-0{,}01)^2 + 0^2 + (+0{,}01)^2}{3} = \frac{0{,}0002}{3} = 6{,}6666667 \times 10^{-5} \qquad (\sigma_{\text{exato}} = 0{,}008165)$$
>
> Agora veja o que acontece se um analista implementar a famosa "fórmula de uma passada" $\hat{\sigma}_{\text{ingênua}}^2 = \frac{1}{n}\sum_{i=1}^n x_i^2 - \bar{x}^2$ diretamente em `float64` (lembrando que `float64` possui apenas $\approx 15{,}95$ dígitos decimais significativos):
> 1. **Elevação ao quadrado:** Cada $x_i^2$ está na casa de $10^{16}$:
>    - Exato: $x_1^2 = 10.000.000.002.000.000{,}0001$ (21 dígitos necessários para preservar a fração $0{,}0001$!).
>    - Como $10^{16} \approx 2^{53{,}15}$, o passo mínimo representável ($\text{ULP}$) em `float64` nessa escala é **$2^{53-52} = 2{,}0$**!
>    - Consequentemente, os últimos 5 dígitos exatos (incluindo toda a informação dos centavos ao quadrado $0{,}0001$, $0{,}0004$ e $0{,}0009$!) são **completamente destruídos pelo arredondamento binário**:
>      $$\text{fl}(x_1^2) = 10.000.000.002.000.000, \quad \text{fl}(x_2^2) = 10.000.000.004.000.000, \quad \text{fl}(x_3^2) = 10.000.000.006.000.000$$
> 2. **Média dos quadrados vs. quadrado da média:**
>    $$\text{fl}\!\left(\frac{1}{3}\sum x_i^2\right) = 10.000.000.004.000.000, \qquad \text{fl}(\bar{x}^2) = 10.000.000.004.000.000$$
> 3. **Subtração catastrófica:**
>    $$\hat{\sigma}_{\text{ingênua}}^2 = 10.000.000.004.000.000 - 10.000.000.004.000.000 = \mathbf{0{,}0} \quad (\text{erro relativo de } 100\%!)$$
>    E em séries com $x_i$ ligeiramente assimétricos (ex.: $x_1 = 10^8 + 0{,}01$, $x_2 = 10^8 + 0{,}02$, $x_3 = 10^8 + 0{,}04$), o arredondamento em sentidos opostos faz $\text{fl}(\frac{1}{n}\sum x_i^2) < \text{fl}(\bar{x}^2)$, gerando **variância negativa** (ex.: $-2{,}0$) e disparando `ValueError: math domain error` ao executar `sqrt()` no motor de risco!
>
> **Solução Estável — Algoritmo Recursivo de Welford (1962):**
> O algoritmo de Welford atualiza simultaneamente a média $\mu_k$ e a soma de desvios quadráticos $M_{2,k}$ sem jamais somar quadrados de números gigantes:
> $$\delta_k = x_k - \mu_{k-1}, \qquad \mu_k = \mu_{k-1} + \frac{\delta_k}{k}, \qquad M_{2,k} = M_{2,k-1} + \delta_k (x_k - \mu_k)$$
> Executando passo a passo nos mesmos dados:
> - $k=1$: $\mu_1 = 100.000.000{,}01$, $M_{2,1} = 0$.
> - $k=2$: $\delta_2 = +0{,}01$, $\mu_2 = 100.000.000{,}015$, $x_2 - \mu_2 = +0{,}005$, $M_{2,2} = 0 + (0{,}01)(0{,}005) = 5{,}0 \times 10^{-5}$.
> - $k=3$: $\delta_3 = +0{,}015$, $\mu_3 = 100.000.000{,}02$, $x_3 - \mu_3 = +0{,}01$, $M_{2,3} = 5{,}0 \times 10^{-5} + (0{,}015)(0{,}01) = 2{,}0 \times 10^{-4}$.
> - Variância final: $\hat{\sigma}_{\text{Welford}}^2 = M_{2,3}/3 = 6{,}6666667 \times 10^{-5}$ — **exata até o último dígito**!
>
> **Parte B — Acumulação de Juros Compostos Diários (CDI/Selic) em `float` vs. `Decimal`:**
> Considere uma taxa CDI anual de $13{,}75\%$ a.a. na convenção brasileira `BUS/252`. O fator diário teórico é $f_d = (1{,}1375)^{1/252} = 1{,}0005113349017\ldots$ Pela norma oficial da B3/CETIP para contratos DI, o fator diário é **truncado na 8ª casa decimal** (`1.00051133`) e o fator acumulado de $n$ dias úteis é truncado na 8ª casa decimal antes de multiplicar pelo valor nominal de cada contrato, arredondando o pagamento final em centavos via `ROUND_HALF_EVEN`.
> - Em $100.000$ contratos de R\$ $10.000{,}10$ por $21$ dias úteis:
>   - Em **`Decimal` com truncamento normativo**: $F_{21} = (1{,}00051133)^{21} = 1{,}01079325\ldots \implies \text{Valor Unitário} = \text{R\$ } 10.108{,}0335\ldots \to \text{R\$ } 10.108{,}03$. Total exato da carteira $= \text{R\$ } 1.010.803.000{,}00$.
>   - Em **`float64` sem truncamento normativo** (multiplicando iterativamente $P \leftarrow P \times 1{,}0005113349017\ldots$): o valor unitário resulta em R\$ $10.108{,}03369\ldots$, e se somado sem arredondamento por contrato produz R\$ $1.010.803.369{,}02$ — ou, arredondando com `round()` binário em casos de fronteira `.xx5` (como `2.675` que em `float64` é internamente `2.67499999999999982236...` e arredonda para `2.67` em vez de `2.68`!), cria discrepâncias sistemáticas contra a câmera de liquidação (B3/Selic) que paralisam o fechamento contábil diário da tesouraria!

> **Onde 90% dos Analistas Erram em Aritmética Numérica:**
> 1. **Passar `float` para o construtor `Decimal(0.1)`:** Escrever `Decimal(0.1)` em Python **não** cria o decimal exato $0{,}1$ — ele herda o lixo binário do `float` e cria `Decimal('0.1000000000000000055511151231257827021181583404541015625')`! Sempre inicialize a partir de *strings* (`Decimal("0.1")`) ou inteiros.
> 2. **Comparar igualdade exata de `float` (`if preco_a == preco_b`):** Em Python/SQL, `float` deve ser comparado via tolerância relativa/absoluta (`math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-12)`), nunca com `==`.
> 3. **Armazenar valores monetários em colunas `REAL`/`DOUBLE PRECISION` no SQL:** Em bancos relacionais (PostgreSQL/SQLite/Snowflake), valores contábeis, preços unitários e saldos financeiros devem residir em `NUMERIC(18, 6)` / `DECIMAL(18, 6)` (ou `BIGINT` em centavos/micro-reais no SQLite).

### 6.1.4 Taxonomia de Formatos de Armazenamento e Motores Analíticos

A escolha do formato em que os dados econômicos e financeiros residem no disco determina em ordens de grandeza a velocidade de leitura, o custo de nuvem e a integridade dos tipos de dados. A Tabela 6.1 sintetiza a evolução técnica dos principais formatos e motores utilizados no mercado.

| Formato / Motor | Orientação | Preserva Schema/Tipos? | Compressão & Velocidade Analítica | Melhor Caso de Uso em Economia e Finanças |
| :--- | :--- | :--- | :--- | :--- |
| **CSV** (`.csv`) | Linha (*Row-based*, texto) | **Não** (tudo é texto; risco de separador `,`/`;` e datas ambíguas) | Baixa (arquivos grandes; exige leitura sequencial integral) | Troca pontual com sistemas legados, exportação final para inspeção humana rápida. |
| **JSON / NDJSON** | Documento hierárquico (texto) | Parcial (sem `Decimal`, sem data nativa ISO obrigatória) | Baixa-Média (verboso por repetir chaves em cada registro) | Respostas de APIs REST (BCB, CVM, SEC EDGAR), armazenamento bruto na **Camada Bronze**. |
| **Apache Parquet** | **Colunar** (binário) | **Sim** (tipos estritos, `Decimal`, `Timestamp` UTC, aninhamento) | **Altíssima** (5x–20x menor que CSV; compressão RLE/Dictionary/Zstd; *projection & predicate pushdown*) | **Padrão-ouro** para *Data Lakes* (camadas Silver e Gold), histórico de cotações, painéis macro e *feature stores*. |
| **Apache Iceberg / Delta Lake** | **Open Table Format** (Lakehouse sobre Parquet) | **Sim** (ACID, *schema evolution* por ID de coluna, *time-travel* nativo) | **Altíssima** (*metadata pruning*, *hidden partitioning*, leitura paralela *zero-copy*) | **Padrão de produção 2025–2026** para *Lakehouses* financeiros auditáveis, reprodutibilidade *point-in-time* e governança regulatória. |
| **SQLite / PostgreSQL** | Relacional (OLTP, *Row-based*) | **Sim** (ACID, chaves estrangeiras, `CHECK`, índices B-Tree) | Alta para buscas pontuais, junções transacionais e SQL analítico até dezenas de GB | Data marts locais (SQLite), bancos bi-temporais corporativos, sistemas transacionais e governança ACID (PostgreSQL). |
| **DuckDB / Polars / ClickHouse** | **Analítico Colunar Vetorizado (OLAP / Arrow)** | **Sim** (SQL vetorizado / *LazyFrame* Rust + leitura direta de Parquet/Iceberg) | **Extrema** (10x–50x mais rápido que Pandas em agregações e *ASOF Joins* sobre milhões de linhas) | Backtests quantitativos locais/in-process, pesquisa econométrica sobre microdados (PNAD/RAIS/CVM) e *Data Warehouses* modernos. |
| **TimescaleDB / kdb+** | Séries Temporais (*Time-Series*) | **Sim** (particionamento temporal nativo — *hypertables*) | Extrema para séries *tick-by-tick*, livro de ofertas e agregações de janelas temporais | Mesas de *trading* de alta frequência (HFT), telemetria de microestrutura de mercado e precificação em tempo real. |

Por que o **Apache Parquet** revolucionou a ciência de dados econômicos? Considere uma tabela com $50$ milhões de linhas e $80$ colunas (por exemplo, microdados anuais da RAIS ou demonstrações financeiras históricas completas de todas as empresas globais). Se sua pesquisa precisa calcular apenas a média de `ebitda_margin` filtrando `year = 2024` e `sector = 'Industrials'`, um formato orientado a linhas (CSV) obriga o disco a ler todas as $80$ colunas de todas as $50$ milhões de linhas. Em um arquivo **Parquet colunar**, o motor analítico (DuckDB, Spark, Polars ou PyArrow) executa duas otimizações decisivas:
1. ***Projection Pushdown*:** Lê do disco **apenas** os blocos binários das 3 colunas solicitadas (`year`, `sector`, `ebitda_margin`), ignorando as outras 77 colunas.
2. ***Predicate Pushdown* (via *Row Group Statistics*):** Cada bloco de linhas (*Row Group*) armazena no cabeçalho os valores mínimo e máximo (`min/max`) de cada coluna. Se o bloco contém apenas dados de `2018` a `2021`, o motor pula o bloco inteiro sem sequer descompactá-lo! Além disso, como valores de uma mesma coluna compartilham tipo e padrão (ex.: códigos de moeda repetidos `"BRL"`), algoritmos como *Run-Length Encoding* (RLE) e *Dictionary Encoding* comprimem o arquivo em até $90\%$ sem perda de informação.

#### Anatomia Interna do Apache Parquet e Guia de Escolha Arquitetural (Quando Usar Cada Motor)

Para projetar um *Data Lakehouse* econômico rápido e barato, é fundamental compreender o arranjo físico de um arquivo `.parquet` em disco. Um arquivo Parquet é **híbrido (particionado horizontalmente em *Row Groups* e armazenado verticalmente em *Column Chunks*)**:

```text
+-------------------------------------------------------------------+
|  Magic Header: "PAR1"                                             |
+-------------------------------------------------------------------+
|  ROW GROUP 1 (ex.: 1.000.000 linhas / ~128 MB em memória)         |
|   +-- Column Chunk: ticker        [Page 1][Page 2] (Dict + RLE)   |
|   +-- Column Chunk: trade_date    [Page 1][Page 2] (Delta Enc.)   |
|   +-- Column Chunk: adj_close     [Page 1][Page 2] (Zstd)         |
+-------------------------------------------------------------------+
|  ROW GROUP 2 (próximas 1.000.000 linhas)                          |
|   +-- Column Chunks ...                                           |
+-------------------------------------------------------------------+
|  FOOTER (Metadados): Schema completo + Offsets + Zone Maps        |
|  (min, max, null_count de cada coluna em cada Row Group!)         |
+-------------------------------------------------------------------+
|  Magic Footer: "PAR1"                                             |
+-------------------------------------------------------------------+
```

Essa anatomia explica três técnicas de compressão que tornam o Parquet imbatível para dados financeiros e macroeconômicos:
- ***Dictionary Encoding*:** Em uma coluna de 10 milhões de linhas com 500 códigos de ações (`"PETR4"`, `"VALE3"`, `"ITUB4"`), o Parquet cria um pequeno dicionário mapeando cada string a um inteiro de 9 bits (`0`, `1`, `2`, ...) e armazena apenas esses inteiros compactos em vez de repetir texto ASCII milhões de vezes.
- ***Run-Length Encoding (RLE)* + *Bit-Packing*:** Quando a tabela é **ordenada fisicamente por `(ticker, trade_date)` antes de gravar**, milhões de linhas consecutivas pertencem ao mesmo `ticker`. Em vez de gravar `"VALE3"` 5.000 vezes, o RLE grava simplesmente o par `(valor="VALE3", repeticoes=5000)` — ocupando poucos bytes! Mais ainda: ordenar por `(ticker, trade_date)` torna os *Zone Maps* (`min/max`) de cada *Row Group* **disjuntos**, fazendo o *Predicate Pushdown* descartar $99\%$ do arquivo ao buscar um único ativo!
- ***Delta Encoding*:** Para séries temporais (`trade_date` ou *timestamps* de *ticks* espaçados em milissegundos), em vez de gravar *timestamps* de 64 bits inteiros, o Parquet grava o primeiro valor e apenas as pequenas diferenças consecutivas ($\Delta t = 1$ dia ou $3\text{ ms}$), reduzindo drasticamente o espaço em disco.

**Guia Prático de Decisão Arquitetural — Quando Escolher Cada Tecnologia:**
1. **Use CSV** apenas na borda final para humanos (exportar uma tabela resumo de 500 linhas para um CFO abrir no Excel) ou quando obrigado por sistemas legados (CVM/Receita). Jamais use CSV como camada de armazenamento analítico interno.
2. **Use JSON / NDJSON** na **Camada Bronze** para preservar fielmente o *payload* bruto retornado por APIs REST/OData/XBRL (BCB, IBGE, SEC EDGAR), onde esquemas aninhados podem evoluir sem aviso prévio.
3. **Use Apache Parquet (idealmente governado por Apache Iceberg)** como espinha dorsal das camadas **Silver e Gold** para históricos de mercado, painéis macroeconômicos, microdados (RAIS, PNAD, CVM) e *feature stores* a partir de algumas dezenas de megabytes até petabytes.
4. **Use SQLite** para bancos analíticos portáteis *single-file* (até $\sim 10\text{–}30\text{ GB}$), pesquisa individual reproduzível, laboratórios acadêmicos e aplicações *embedded* sem servidor dedicado.
5. **Use PostgreSQL** quando precisar de **governança ACID transacional multiusuário**, chaves estrangeiras rigorosas, *Row-Level Security*, bancos bi-temporais corporativos para equipes de 5 a 100 analistas, carteiras operacionais e sistemas de risco até alguns terabytes.
6. **Use DuckDB / Polars** para análise exploratória ultrarrápida, *backtests* quantitativos locais ou *serverless* lendo diretamente dezenas de GB em Parquet/Iceberg sem custo de infraestrutura de *Data Warehouse* em nuvem.
7. **Use TimescaleDB ou ClickHouse** quando o volume ultrapassar centenas de milhões de eventos por dia com consultas agregadas em tempo real: **TimescaleDB** (extensão do PostgreSQL) brilha quando você precisa de SQL transacional PostgreSQL completo somado a *hypertables* temporais e compressão automática; **ClickHouse** (OLAP colunar distribuído) é imbatível para *analytics* ultraveloz sobre bilhões de *ticks*, livros de ofertas (L2/L3), telemetria de ordens e *dashboards* de liquidez em sub-segundos.

> **Onde 90% dos Analistas Erram com Parquet e Bancos Analíticos:**
> - **O Problema dos Pequenos Arquivos (*Small Files Problem*):** Gravar um arquivo `.parquet` novo de 15 KB a cada pregão ou para cada ação isolada cria 500.000 arquivos minúsculos no S3/disco. O tempo gasto apenas abrindo metadados e fazendo chamadas HTTP de listagem destrói toda a vantagem colunar! **Regra de ouro:** mire arquivos Parquet consolidados entre **$128\text{ MB}$ e $512\text{ MB}$** (usando compactação periódica automática no Iceberg/Delta).
> - **Gravar Parquet sem ordenação física:** Salvar dados embaralhados faz com que todos os *Row Groups* tenham `min_date = 2010` e `max_date = 2026`, inutilizando completamente o *Predicate Pushdown*. Sempre ordene (`ORDER BY ticker, reference_date` ou use *Z-Ordering*/*Liquid Clustering*) antes de materializar a camada Silver/Gold!

---

## 6.2 Nível Intermediário — Arquitetura Moderna de Dados (Kleppmann & Reis–Housley)

À medida que uma gestora, tesouraria bancária, consultoria econômica ou órgão público passa a consumir dezenas de fontes distintas — cada qual com sua periodicidade, fuso horário, revisões retroativas e falhas ocasionais de API — scripts isolados que "baixam um CSV e geram um gráfico" tornam-se insustentáveis. A engenharia de dados moderna, sistematizada nas obras canônicas de **Martin Kleppmann** (*Designing Data-Intensive Applications*, 2017) e **Joe Reis & Matt Housley** (*Fundamentals of Data Engineering*, 2022), organiza o ciclo de vida dos dados em arquiteturas desacopladas, idempotentes e auditáveis.

### 6.2.1 A Arquitetura Medalhão (*Medallion Architecture*: Bronze $\rightarrow$ Silver $\rightarrow$ Gold)

Popularizada no ecossistema de *Data Lakehouses* (Databricks/Delta Lake, Apache Iceberg e implementável com igual rigor em PostgreSQL, DuckDB ou SQLite), a **Arquitetura Medalhão** divide o repositório de dados em três camadas progressivas de refinamento, qualidade e governança:

```mermaid
flowchart LR
    A["Fontes Externas: BCB SGS, IBGE, FRED, CVM, SEC EDGAR, B3"] -->|"Ingestão Resiliente (Retry/Backoff + Hash)"| B["CAMADA BRONZE (Raw Imutável) — Append-only + Payload JSON + Linhagem"]
    B -->|"Data Contracts, Dedup, Outliers MAD e Corporate Actions"| C["CAMADA SILVER (Curated Bi-Temporal) — Schema Limpo + SCD Tipo 2 + reference_date / available_date"]
    B -->|"Registros Violados"| Q["QUARENTENA (DQ Dead-Letter Audit) — Linhagem + Modified Z-Score/MAD"]
    C -->|"SQL Analítico: CTEs, Window Functions e ASOF Joins"| D["CAMADA GOLD (Analytics e Feature Store) — Painéis Macro, Retornos, Drawdown e Sinais PIT"]
    D --> E["Consumo Decisório — Modelos Econométricos/ML, Relatórios CFO e Backtests"]
```

1. **Camada Bronze (*Raw / Landing Zone*):** É a **memória histórica imutável** da organização. Os dados são gravados exatamente como chegaram da fonte externa (*append-only*), sem sobrescritas destrutivas e sem alterações de valores. Cada registro recebe metadados obrigatórios de auditoria: identificador de lote (`ingestion_batch_id`), carimbo temporal UTC de ingestão (`ingested_at_utc`), sistema de origem (`source_system`) e assinatura criptográfica do conteúdo (`SHA-256 payload_hash`). Se amanhã descobrirmos um bug na lógica de ajuste de dividendos ou se a CVM alterar uma conta contábil, **jamais precisamos baixar tudo novamente da internet**: reprocessamos deterministicamente a Camada Silver a partir da Bronze intacta!
2. **Camada Silver (*Curated / Cleansed / Conformed*):** É a **fonte única de verdade corporativa** (*Single Source of Truth*). Aqui os dados passam pelo funil rigoroso dos *Data Contracts*: conversão de tipos estritos, padronização de chaves e moedas, deduplicação determinística, quarentena de outliers espúrios (enviados a uma tabela de auditoria em vez de apagados silenciosamente), tratamento causal de valores ausentes, ajuste retroativo de *corporate actions* e preservação integral da estrutura **bi-temporal** (`reference_date` e `available_date`).
3. **Camada Gold (*Business / Analytics / Feature Store*):** É a camada orientada ao **consumo decisório de alta performance**. Contém tabelas agregadas, *data marts* temáticos (ex.: `gold_macro_monthly`, `gold_equity_analytics`), indicadores compostos (IPCA 12 meses, juro real ex-post de Fisher, *drawdowns*, volatilidades móveis) e matrizes de *features* prontas para modelos econométricos (Capítulo 7), *valuation* (Capítulo 4) e Machine Learning (Capítulo 8), livres de *Look-Ahead Bias*.

### 6.2.2 ETL vs. ELT, Idempotência, Particionamento e *Slowly Changing Dimensions* (SCD Tipo 2)

#### ETL versus ELT
No paradigma clássico **ETL (*Extract, Transform, Load*)**, os dados eram extraídos das fontes, transformados em um servidor intermediário (ex.: scripts Python ou ferramentas dedicadas) e apenas o resultado limpo era carregado no *Data Warehouse* — arquitetura motivada pelo alto custo histórico de armazenamento e computação em bancos proprietários. No paradigma moderno **ELT (*Extract, Load, Transform*)**, possibilitado pelo barateamento radical de armazenamento em nuvem e motores SQL vetorizados (DuckDB, BigQuery, Snowflake, PostgreSQL), os dados brutos são carregados imediatamente na Camada Bronze e a maior parte das transformações Bronze $\rightarrow$ Silver $\rightarrow$ Gold é executada **dentro do próprio motor SQL** (frequentemente gerenciada via **dbt** — *data build tool*), combinando a expressividade declarativa do SQL com testes automatizados e linhagem de grafos. Na prática quantitativa, adotamos uma arquitetura híbrida inteligente: **Python** orquestra a ingestão resiliente de APIs, validação estatística complexa e cálculos iterativos em `Decimal`, enquanto **SQL analítico** executa agregações, janelas temporais e junções relacionais.

#### O Princípio da Idempotência
Um pipeline de dados é dito **idempotente** quando executá-lo múltiplas vezes sobre o mesmo intervalo temporal produz exatamente o mesmo estado final no banco de dados — sem duplicar registros, inflar somas ou corromper saldos. Matematicamente, uma transformação $f$ é idempotente se:

$$f(f(x)) = f(x)$$

Em engenharia de dados financeiros, falhas de rede, reinicializações de servidor e reprocessamentos parciais (*backfills*) são certezas estatísticas, não exceções. Pipelines que executam `INSERT` cego sem controle de unicidade criam duplicatas silenciosas que dobram receitas, distorcem retornos e contaminam médias móveis. Implementa-se idempotência por meio de dois padrões canônicos:
- **Padrão `DELETE-WRITE` por partição:** Apaga-se a partição específica em reprocessamento (ex.: `reference_date = '2025-11-30'`) e reescreve-se integralmente dentro de uma única transação ACID (`BEGIN ... COMMIT`).
- **Padrão `UPSERT` (`INSERT ... ON CONFLICT DO UPDATE` / `MERGE`):** Atualiza ou insere atomicamente com base na chave primária natural ou composta.

#### Particionamento Temporal e *Slowly Changing Dimensions* (SCD)
Quando tabelas financeiras crescem para dezenas ou centenas de milhões de registros, o armazenamento físico é particionado por data (padrão *Hive*: `silver/market_prices/year=2025/month=11/part-000.parquet` ou particionamento declarativo em PostgreSQL), restringindo consultas históricas estritamente aos diretórios relevantes (*partition pruning*).

Já para atributos cadastrais de empresas, países ou índices que evoluem ao longo do tempo — como a mudança de *ticker* de uma companhia (ex.: `BVMF3` $\rightarrow$ `B3SA3`, ou `FB` $\rightarrow$ `META`), a reclassificação setorial (GICS), a mudança de controlador ou a entrada e saída de empresas no índice Ibovespa/S&P 500 — Ralph Kimball formalizou as ***Slowly Changing Dimensions* (SCD)**:
- **SCD Tipo 1 (Sobrescrita):** Substitui o valor antigo pelo novo. **Perigoso em finanças**, pois destrói a história (faz parecer que uma empresa sempre pertenceu ao setor atual ou ao índice atual).
- **SCD Tipo 2 (Versionamento Histórico com Intervalo de Validade):** É o **padrão obrigatório em finanças quantitativas**. Cada mudança cadastral encerra o registro anterior preenchendo `valid_to` e insere uma nova linha com `valid_from`, `valid_to = '9999-12-31'` e `is_current = 1`. Assim, ao consultar a composição do Ibovespa em `2012-06-15`, o sistema retorna exatamente as empresas que compunham o índice naquele dia — incluindo companhias posteriormente falidas ou fechadas — eliminando o viés de sobrevivência.
- **SCD Tipo 3 (Coluna Anterior):** Mantém apenas o valor atual e o imediatamente anterior em colunas separadas; útil apenas para comparações simples de curto prazo.

### 6.2.3 O Conceito Sagrado: Bancos de Dados *Point-in-Time* (Bi-Temporais)

Se existe um único conceito neste capítulo capaz de separar um pesquisador amador de uma casa quantitativa de classe mundial (como AQR, Two Sigma, Man AHL ou bancos centrais modernos), esse conceito é a **modelagem bi-temporal (*Point-in-Time* — PIT)**.

Em bancos de dados comuns (unitemporais), cada observação econômica possui apenas **uma** coluna de data — geralmente a data do evento ou período econômico (ex.: `2024-12-31` para o PIB do 4º trimestre de 2024 ou para o balanço anual DFP de 2024). Essa simplificação aparentemente inocente comete um **erro epistemológico catastrófico** em economia e finanças, pois ignora dois fatos fundamentais da realidade:

1. **Atraso de Publicação (*Publication Lag*):** O PIB do 4º trimestre encerrado em `2024-12-31` só é divulgado pelo IBGE no início de março de 2025 (~65 dias depois). O balanço anual auditado (DFP na CVM ou Formulário 10-K na SEC) referente a `2024-12-31` só é protocolado entre fevereiro e março de 2025 (até 90 dias depois). O IPCA de um mês só é conhecido por volta do dia 10 do mês seguinte.
2. **Revisões Retroativas (*Data Revisions* e *Restatements*):** Dados macroeconômicos e contábeis não nascem imutáveis. O IBGE e o *Bureau of Economic Analysis* (BEA, nos EUA) revisam o PIB trimestral múltiplas vezes ao longo de até 3 anos à medida que pesquisas estruturais mais completas entram nas Contas Nacionais — revisões que frequentemente alteram a taxa de crescimento em $\pm 0{,}5$ a $\pm 1{,}5$ pontos percentuais, podendo até transformar uma recessão percebida em expansão ou vice-versa! De modo análogo, empresas republicam demonstrações financeiras (*restatements*) após ajustes de *impairment*, auditorias ou adoção de novas normas contábeis (como a transição para IFRS 16 ou IFRS 18).

Para modelar a realidade informacional sem distorção, um **Banco de Dados Bi-Temporal** (teorizado por Richard Snodgrass e C. J. Date e incorporado ao padrão SQL:2011) registra cada fato sobre um plano bidimensional de tempo $(t_{\text{ref}}, t_{\text{avail}})$:

- **Tempo de Referência / Tempo Válido ($t_{\text{ref}}$, `reference_date`):** O período econômico a que o dado se refere (ex.: `2024-12-31` para o 4T24).
- **Tempo de Conhecimento / Disponibilidade ($t_{\text{avail}}$, `available_date` ou `as_of_date`):** O instante exato em que aquela versão específica do dado tornou-se publicamente conhecida e utilizável por um tomador de decisão (ex.: `2025-03-07` para a 1ª divulgação do PIB 4T24; `2025-06-03` para a 2ª revisão; `2025-03-19` para o protocolo do DFP na CVM).

Formalmente, na linguagem da teoria de processos estocásticos e filtragem informacional, seja $\mathcal{F}_\tau$ o conjunto de toda a informação publicamente disponível na data de decisão $\tau$. Um registro $(x, t_{\text{ref}}, t_{\text{avail}}, v)$ — onde $v$ denota o número da revisão (*vintage*) — pertence ao conjunto de informação admissível em $\tau$ se, e somente se:

$$t_{\text{avail}} \le \tau \qquad \text{com a invariante física de causalidade} \qquad t_{\text{avail}} \ge t_{\text{ref}}$$

E o valor **Point-in-Time** $\hat{x}(t_{\text{ref}} \mid \tau)$ da variável referente ao período $t_{\text{ref}}$, visto com os olhos de um agente posicionado no passado na data $\tau$, é formalmente definido como a revisão mais recente já divulgada até $\tau$:

$$\hat{x}(t_{\text{ref}} \mid \tau) = x_{t_{\text{ref}}, \, v^*(\tau)}, \qquad \text{onde} \quad v^*(\tau) = \arg\max_{\substack{v \,:\, t_{\text{avail}}(t_{\text{ref}}, v) \le \tau}} \, t_{\text{avail}}(t_{\text{ref}}, v)$$

*(sempre que o conjunto $\{v : t_{\text{avail}}(t_{\text{ref}}, v) \le \tau\}$ for não vazio — caso contrário, $\hat{x}(t_{\text{ref}} \mid \tau)$ é indefinido/`NULL` — e desempatando eventuais revisões divulgadas no mesmo instante pelo maior índice de revisão $v$).*

```
   Eixo do Conhecimento (available_date / vintage)
        ^
2025-06 |  [PIB 4T24 rev2 = 3,20%]    (visível apenas a partir de jun/2025)
2025-03 |  [PIB 4T24 rev1 = 3,60%]    (visível a partir de mar/2025)
        |  -------------------- linha de corte as-of tau = 2025-04-15 --------->
2024-12 |  [PIB 3T24 rev1 = 4,00%]    (visível em abr/2025)
        +-------------------------------------------------------------->
           2024-09-30     2024-12-31         Eixo da Referência (reference_date)
```

Observe o poder extraordinário dessa abstração:
- Um **economista do Banco Central** avaliando se o Comitê de Política Monetária (Copom) reagiu adequadamente à inflação e ao PIB em abril de 2024 precisa usar os dados **Point-in-Time** que o Copom realmente via naquela reunião — jamais as séries revisadas anos depois (como demonstraram Athanasios Orphanides em seu estudo seminal de 2001 sobre a Regra de Taylor em tempo real, provando que erros de medição do hiato do produto em tempo real explicaram grande parte da Grande Inflação dos anos 1970 nos EUA!).
- Um **gestor quantitativo** fazendo *backtest* de uma estratégia de ações baseada em múltiplo P/L e PIB em abril de 2024 que consulta `is_latest_revision = 1` em vez de `available_date <= '2024-04-30'` cria uma máquina do tempo ilegal: sua simulação compra ou vende ações usando informações do futuro, produzindo um **"Alpha Fantasma"** que evapora instantaneamente quando o fundo entra em operação com dinheiro real. No projeto prático deste capítulo, demonstramos em SQL puro como esse único descuido gera uma ilusão de **$+101{,}95$ pontos percentuais** de retorno fictício ($+10.195\text{ bps}$) em apenas 20 meses!

> #### Estudo de Caso Resolvido em Detalhe 6.2 — Revisão do PIB do IBGE em SCD Tipo 2 + Banco Bi-Temporal (Como Nasce e Como Morre o *Look-Ahead Bias*)
>
> Acompanhe passo a passo a vida real de um único dado macroeconômico na tabela `silver_macro_bitemporal`: a taxa de crescimento interanual do PIB brasileiro do **4º trimestre de 2024 (`reference_date = 2024-12-31`)**, acrescida do **1º trimestre de 2025 (`reference_date = 2025-03-31`)**.
>
> **Cronologia Real das Divulgações do IBGE:**
> - **Em `2025-03-07` ($t+66$ dias):** O IBGE divulga a **1ª estimativa (versão 1)** do PIB do 4T24 em **$+3{,}60\%$** YoY. O mercado interpreta a economia como fortemente aquecida.
> - **Em `2025-06-03` ($t+154$ dias):** Ao divulgar o PIB do 1T25 ($+2{,}90\%$, versão 1), o IBGE incorpora pesquisas trimestrais mais completas de serviços e agropecuária e **revisa o PIB do 4T24 para $+3{,}20\%$** (versão 2).
> - **Em `2026-02-27` ($t+423$ dias):** Na revisão anual das Contas Nacionais (incorporando o censo estrutural anual e notas fiscais eletrônicas definitivas), o IBGE **revisa novamente o PIB do 4T24 para $+2{,}85\%$** (versão 3) e o PIB do 1T25 para $+2{,}45\%$ (versão 2).
>
> **Como Esses Registros Residem Fisicamente na Tabela Bi-Temporal com SCD Tipo 2 (`silver_macro_bitemporal`):**
>
> | `row_id` | `series_code` | `reference_date` ($t_{\text{ref}}$) | `available_date` ($t_{\text{avail}}$) | `version` ($v$) | `valid_from` | `valid_to` | `is_current` | `value_yoy_pct` |
> | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
> | 101 | `BR_PIB_YOY` | `2024-12-31` | `2025-03-07` | 1 | `2025-03-07` | `2025-06-02` | `0` | **`3.60`** |
> | 102 | `BR_PIB_YOY` | `2024-12-31` | `2025-06-03` | 2 | `2025-06-03` | `2026-02-26` | `0` | **`3.20`** |
> | 103 | `BR_PIB_YOY` | `2024-12-31` | `2026-02-27` | 3 | `2026-02-27` | `9999-12-31` | `1` | **`2.85`** |
> | 104 | `BR_PIB_YOY` | `2025-03-31` | `2025-06-03` | 1 | `2025-06-03` | `2026-02-26` | `0` | **`2.90`** |
> | 105 | `BR_PIB_YOY` | `2025-03-31` | `2026-02-27` | 2 | `2026-02-27` | `9999-12-31` | `1` | **`2.45`** |
>
> Observe a disciplina implacável da arquitetura: **nenhuma linha antiga foi apagada ou sobrescrita (`UPDATE` destrutivo no valor)**. Quando a versão 2 chega em `2025-06-03`, a transação ACID apenas encerra a vigência da linha 101 (`valid_to = '2025-06-02'`, `is_current = 0`) e insere a linha 102.
>
> **Experimento Decisório — Regra de Alocação Macro em `tau = 2025-04-15`:**
> Suponha que um fundo multimercado opere uma regra sistemática de *backtest*: *"Se o último PIB interanual disponível superar $3{,}00\%$, fique **comprado em Bolsa (Risk-On)**; se for menor ou igual a $3{,}00\%$, migre para **Prefixado Longo (Risk-Off)**."* Vamos testar o que acontece na data de decisão **$\tau = \text{2025-04-15}$** sob duas consultas SQL diferentes:
>
> 1. **Consulta Ingênua (Viciada em *Look-Ahead Bias*):**
>    ```sql
>    -- ERRO FATAL: Filtra apenas reference_date e is_current = 1!
>    SELECT reference_date, value_yoy_pct
>    FROM silver_macro_bitemporal
>    WHERE series_code = 'BR_PIB_YOY'
>      AND reference_date <= '2025-04-15'
>      AND is_current = 1
>    ORDER BY reference_date DESC
>    LIMIT 1;
>    ```
>    **O que essa consulta retorna?** Ela retorna a **linha 105** (`reference_date = 2025-03-31`, **`value = 2.45%`**)! Cometeu **dois crimes temporais simultâneos**: (i) usou o PIB do 1T25 que **só seria divulgado 49 dias no futuro** (`2025-06-03`); e (ii) pior ainda, pegou a revisão final de **fevereiro de 2026** ($318$ dias no futuro)! Mesmo que o analista filtrasse manualmente `2024-12-31`, `is_current = 1` traria a linha 103 (`2.85%`), fazendo o modelo entrar em **Risk-Off ($\le 3{,}00\%$)** quando na realidade o gestor em abril de 2025 via $+3{,}60\%$!
>
> 2. **Consulta *Point-in-Time* Rigorosa (Estado Exato de $\mathcal{F}_{2025\text{-}04\text{-}15}$):**
>    ```sql
>    -- PADRÃO-OURO: Reconstrói exatamente o que existia na data de decisão tau = 2025-04-15
>    WITH visible_at_tau AS (
>        SELECT
>            reference_date,
>            available_date,
>            version,
>            value_yoy_pct,
>            ROW_NUMBER() OVER (
>                PARTITION BY series_code
>                ORDER BY reference_date DESC, available_date DESC, version DESC
>            ) AS rn
>        FROM silver_macro_bitemporal
>        WHERE series_code = 'BR_PIB_YOY'
>          AND available_date <= '2025-04-15'   -- Barreira física causal!
>    )
>    SELECT reference_date, available_date, version, value_yoy_pct
>    FROM visible_at_tau
>    WHERE rn = 1;
>    ```
>    **O que essa consulta retorna?** Filtrando `available_date <= '2025-04-15'`, apenas a **linha 101** sobrevive (`reference_date = 2024-12-31`, `available_date = 2025-03-07`, `version = 1`, **`value = 3.60%`**). A regra executa corretamente **Risk-On ($3{,}60\% > 3{,}00\%$)** — exatamente a decisão que um gestor real tomaria naquela manhã!
>
> Se quisermos reconstruir a **série histórica inteira do PIB exatamente como era vista pelo Copom na reunião de `2025-06-18`**, trocamos `PARTITION BY series_code` por `PARTITION BY series_code, reference_date` e `available_date <= '2025-06-18'`: o banco devolve automaticamente a **linha 102** (`4T24 = 3.20%`, versão 2) e a **linha 104** (`1T25 = 2.90%`, versão 1) — escondendo rigorosamente as revisões futuras de 2026!

> **Onde 90% dos Analistas Erram na Arquitetura Medalhão e Bi-Temporalidade:**
> 1. **Confundir `ingested_at_utc` com `available_date`:** Se você construir hoje (em 2026) um pipeline que faz o *backfill* histórico da série do IPCA desde 2010, o `ingested_at_utc` será `2026-...` para todos os anos, mas o `available_date` de cada mês deve refletir a **data oficial de divulgação pelo IBGE** (ou, na ausência de safra histórica do fornecedor, uma convenção conservadora documentada de *publication lag*, ex.: 15º dia do mês seguinte para IPCA e 70 dias após o fim do trimestre para o PIB).
> 2. **Aplicar `UPDATE` ou limpeza diretamente na Camada Bronze:** Assim que alguém edita ou deleta linhas na Bronze, perde-se a trilha de auditoria forense e a capacidade de reprocessar a Silver após descobrir um bug de negócio. A Bronze é um **log imutável**.
> 3. **Esquecer o desempate determinístico na cláusula `ORDER BY`:** Quando uma empresa protocola uma DFP original e uma retificação no mesmo dia (`available_date` idêntico), omitir `version DESC` na `ROW_NUMBER()` torna a seleção não-determinística — a query pode devolver resultados diferentes em execuções consecutivas!

---

## 6.3 Ingestão Automatizada de Dados Oficiais e de Mercado (Guia de APIs Reais)

A automação começa na fronteira externa da organização: substituir o ritual frágil de entrar em dez sites governamentais toda segunda-feira, clicar em "Exportar Excel" e colar em planilhas por **clientes programáticos de APIs (*Application Programming Interfaces*)** resilientes, auditáveis e reproduzíveis. Felizmente, tanto o Brasil quanto os principais órgãos internacionais oferecem APIs públicas gratuitas de altíssimo padrão técnico.

### 6.3.1 Ecossistema Macroeconômico Brasileiro

1. **Banco Central do Brasil — API do SGS (Sistema Gerenciador de Séries Temporais):**
   O SGS é a espinha dorsal dos dados macroeconômicos e monetários brasileiros, reunindo mais de $18.000$ séries históricas com acesso REST/JSON gratuito e sem necessidade de chave de autenticação. O padrão de *endpoint* é:
   ```text
   https://api.bcb.gov.br/dados/serie/bcdata.sgs.{codigo}/dados?formato=json&dataInicial=01/01/2020&dataFinal=31/12/2025
   ```
   Códigos canônicos que todo economista e gestor brasileiro deve conhecer de cor:
   - `432`: Taxa de juros — Meta Selic definida pelo Copom (% a.a., diária);
   - `11` e `12`: Selic diária e Taxa CDI diária (% ao dia — base de capitalização de renda fixa);
   - `433`: IPCA — variação mensal (% — divulgado pelo IBGE, replicado no SGS);
   - `1`: Taxa de câmbio — Dólar americano (venda) — PTAX (R\$/US\$);
   - `4380`: PIB mensal — valores correntes estimados pelo BCB (R\$ milhões);
   - `24363` / `24364`: IBC-Br (Índice de Atividade Econômica do Banco Central — sem e com ajuste sazonal, *proxy* mensal do PIB);
   - `4513` e `13762`: Dívida Líquida do Setor Público (DLSP) e Dívida Bruta do Governo Geral (DBGG) em % do PIB.

   *Boas práticas operacionais no SGS:* Para séries diárias longas (mais de 10 anos), a API do BCB impõe limites de janela por requisição; portanto, clientes de produção devem fatiar consultas em blocos de até 5 anos (paginação temporal) e respeitar o formato de data brasileiro `dd/MM/yyyy` na *query string*.

2. **Banco Central do Brasil — API Olinda e Boletim Focus (Expectativas de Mercado):**
   Como vimos nos Capítulos 1 e 2, modelos macroeconômicos modernos e curvas de juros dependem criticamente de **expectativas prospectivas** ($\mathbb{E}_t[\pi_{t+1}]$), não apenas de inflação passada. A plataforma **Olinda** do BCB expõe via protocolo **OData v4** toda a base histórica de expectativas de mercado (Relatório Focus — IPCA, Selic, PIB, Câmbio, 12 meses à frente e anos-calendário), permitindo filtros declarativos diretamente na URL (`$filter`, `$select`, `$orderby`, `$top`, `$format=json`):
   ```text
   https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativaMercadoMensais?$filter=Indicador%20eq%20'IPCA'&$format=json&$top=100
   ```
   Mais importante ainda: o Focus possui data exata da coleta (`Data`), permitindo construir séries *Point-in-Time* perfeitas de surpresa inflacionária ($\pi_t - \mathbb{E}_{t-1}[\pi_t]$) e de juro real *ex-ante*!

3. **IBGE — API SIDRA (Sistema IBGE de Recuperação Automática):**
   É a fonte primária das Contas Nacionais Trimestrais (PIB sob as óticas da produção e da despesa — tabelas `1620`, `1621`, `5932`), do IPCA desagregado por grupos, subgrupos e núcleos (`7060`), da Pesquisa Industrial Mensal (PIM-PF), da PMC (Comércio), PMS (Serviços) e da PNAD Contínua (taxa de desocupação e rendimento real — `6381`). A API REST (`apisidra.ibge.gov.br/values/t/{tabela}/n1/all/v/{variavel}/p/all`) permite extrair cortes específicos diretamente em JSON.

4. **IPEADATA (`ipeadata.gov.br/api/odata4`):**
   Mantida pelo IPEA, expõe via OData mais de $9.000$ séries históricas brasileiras (muitas recuando ao início do século XX — como séries longas de PIB real, IGP-DI desde 1944, EMBI+ Risco-País e estatísticas regionais), ideal para estudos econométricos de longo prazo.

### 6.3.2 Ecossistema Macroeconômico Global

1. **FRED e ALFRED (*Federal Reserve Bank of St. Louis*):**
   O **FRED** (*Federal Reserve Economic Data*) é o padrão global de referência, agregando mais de $800.000$ séries dos EUA e de mais de 100 países. Oferece API JSON oficial (`api.stlouisfed.org/fred/series/observations`, chave gratuita) e acesso direto via CSV público (`https://fred.stlouisfed.org/graph/fredgraph.csv?id={SERIES_ID}`) para séries essenciais como `FEDFUNDS` (juros EUA), `DGS10` e `DGS2` (*Treasuries* 10Y e 2Y — *spread* de inversão da curva), `CPIAUCSL` (CPI), `PCEPI` (inflação preferida do Fed), `UNRATE` (desemprego) e `BAMLH0A0HYM2` (*High Yield Credit Spread*).
   Um tesouro frequentemente desconhecido por iniciantes é o irmão gêmeo do FRED: o **ALFRED (*ArchivaL Federal Reserve Economic Data*)**, que disponibiliza **exatamente as safras históricas (*vintages*) *Point-in-Time*** de cada série macroeconômica americana! Ao passar `realtime_start` e `realtime_end` na API do FRED/ALFRED, o pesquisador recupera o PIB americano exatamente como era conhecido em uma data específica do passado.
2. **Banco Mundial (*World Bank Open Data API*), FMI (*IMF Data API*) e BIS (*Bank for International Settlements*):**
   Indispensáveis para macroeconomia comparada e econometria em painel: a API do Banco Mundial (`api.worldbank.org/v2/country/{iso}/indicator/{code}?format=json`) entrega indicadores de desenvolvimento, comércio e governança; o FMI fornece o *World Economic Outlook* (WEO) e *International Financial Statistics* (IFS); e o **BIS** (*data.bis.org*) é a fonte suprema para estatísticas bancárias transfronteiriças, *credit-to-GDP gap* (indicador-chave de Basileia III para colchão contracíclico de capital) e taxas de câmbio efetivas reais (REER).

### 6.3.3 Dados Corporativos e Regulatórios Oficiais (CVM e SEC EDGAR)

1. **Portal de Dados Abertos da CVM (`dados.cvm.gov.br`):**
   A Comissão de Valores Mobiliários do Brasil mantém um dos portais de dados regulatórios abertos mais completos do mundo, publicando arquivos estruturados (CSV/ZIP) atualizados diariamente para:
   - **DFP (*Demonstrações Financeiras Padronizadas*)** e **ITR (*Informações Trimestrais*)**: Balanço Patrimonial Ativo/Passivo (BPA/BPP), DRE, DFC, DVA e DMPL padronizados para todas as companhias abertas desde 2010 — contendo tanto `DT_REFER` (data de referência contábil) quanto `DT_RECEB` (data exata de protocolo na CVM, essencial para bancos *Point-in-Time*!).
   - **FRE (*Formulário de Referência*)**: estrutura acionária, remuneração de executivos, dívidas e governança.
   - **Fundos de Investimento (Resolução CVM 175 / antiga ICVM 555):** Informes Diários de cotas, patrimônio líquido, captação e resgates de dezenas de milhares de fundos brasileiros, além da composição de carteira (CDA).
2. **SEC EDGAR (*Electronic Data Gathering, Analysis, and Retrieval* — EUA):**
   Para companhias listadas nos Estados Unidos (incluindo ADRs brasileiras), a SEC fornece gratuitamente uma API JSON estruturada baseada em **XBRL** (*eXtensible Business Reporting Language*), sem necessidade de *web scraping* frágil de PDFs:
   ```text
   https://data.sec.gov/api/xbrl/companyfacts/CIK{cik_10_digitos}.json
   ```
   Cada fato contábil US-GAAP (`Revenues`, `OperatingIncomeLoss`, `LongTermDebt`, `CommonStockSharesOutstanding`) traz simultaneamente `end` (fim do período fiscal — `reference_date`), `filed` (data exata do protocolo do 10-K/10-Q na SEC — `available_date`), `form` (`10-K`/`10-Q`) e `accn` (número de acesso único). A SEC impõe duas regras operacionais estritas: **header `User-Agent` declarado** com nome e e-mail do responsável (requisições com *User-Agent* genérico recebem erro HTTP `403 Forbidden`) e limite máximo de **10 requisições por segundo**.

### 6.3.4 Engenharia de Resiliência em Coleta de Dados

Consumir APIs reais em produção significa projetar para a falha inevitável: servidores governamentais entram em manutenção, conexões sofrem *timeout* e limites de taxa (*rate limits*) disparam erros HTTP `429 Too Many Requests`. Um coletor de nível institucional implementa quatro mecanismos obrigatórios (todos presentes na classe `ResilientHTTPClient` do projeto prático deste capítulo):

1. **Classificação Semântica de Erros (*Retryable* vs. *Non-Retryable*):** Nunca repita cegamente erros `400 Bad Request`, `401 Unauthorized`, `403 Forbidden` ou `404 Not Found` (são falhas de cliente ou recurso inexistente). Execute *retry* apenas em erros transitórios: `429` (limite de taxa), `500`, `502`, `503`, `504` e falhas de rede/*timeout*.
2. ***Exponential Backoff* com *Jitter* Aditivo (ou *Full Jitter*):** Se dezenas de clientes falham simultaneamente e tentam reconectar exatamente após 2 segundos, causam uma tempestade de tráfego (*thundering herd*) que derruba novamente a API. A solução canônica combina crescimento exponencial limitado do tempo de espera com ruído aleatório uniforme (*jitter* aditivo; na variante *Full Jitter* da AWS, sorteia-se $U(0, \min(T_{\max}, T_0 \cdot 2^k))$):
   $$t_{\text{espera}}(k) = \min\left(T_{\max}, \; T_0 \cdot 2^k\right) + U(0, \, \delta)$$
   onde $k \in \{0, 1, \dots, K_{\max}\}$ é o número da tentativa, $T_0 > 0$ é o atraso base ($T_{\max} \ge T_0$) e $U(0, \delta)$ (com $\delta > 0$) dispersa as reconexões no tempo.
3. ***Rate Limiting* Cooperativo (*Token Bucket* / Intervalo Mínimo):** Controla proativamente a cadência de requisições por segundo do cliente para nunca violar o contrato de uso da API (ex.: intervalo mínimo de $0{,}15\text{ s}$ a $0{,}35\text{ s}$ entre chamadas).
4. **Cache Local com TTL (*Time-to-Live*) e Paginação Determinística:** Armazena respostas imutáveis (como séries históricas já encerradas) em cache local indexado pelo *hash* SHA-256 da URL, economizando banda, acelerando reexecuções em desenvolvimento e protegendo o pipeline contra indisponibilidades temporárias da fonte.

| Fonte Oficial | Escopo Principal | Protocolo / Formato | Autenticação | Cuidado Crítico *Point-in-Time* |
| :--- | :--- | :--- | :--- | :--- |
| **BCB SGS** | Selic, IPCA, PTAX, IBC-Br, Dívida | REST / JSON | Pública (livre) | Fatiar janelas longas; adicionar lag de divulgação para IPCA/PIB |
| **BCB Olinda (Focus)** | Expectativas de mercado (IPCA, Selic, PIB) | OData v4 / JSON | Pública (livre) | Usar coluna `Data` da pesquisa como `available_date` |
| **IBGE SIDRA** | Contas Nacionais, PNAD, IPCA detalhado | REST / JSON | Pública (livre) | Guardar safras (*vintages*) locais para capturar revisões do PIB |
| **CVM Dados Abertos** | DFP, ITR, FRE, Fundos (175/555) | HTTP / ZIP + CSV | Pública (livre) | Usar `DT_RECEB` (protocolo) como `available_date`, nunca `DT_REFER` |
| **FRED / ALFRED** | Macro EUA e Global (800k+ séries) | REST JSON / CSV | Chave gratuita (JSON) | Usar ALFRED (`realtime_start`/`end`) para revisões históricas |
| **SEC EDGAR (XBRL)** | 10-K, 10-Q, balanços EUA | REST / JSON | Livre (exige `User-Agent`) | Usar campo `filed` como `available_date` e `end` como `reference_date` |
| **B3 / Yahoo / Vendors** | Cotações OHLCV, *splits*, dividendos | REST / FIX / Arquivos | Varia (gratuita a paga) | Ajustar *corporate actions* e incluir ativos deslistados |

### 6.3.5 Anatomia Real dos *Payloads*, Paginação, *Checkpoints* e Arquitetura de Cache Local

Conhecer a URL de uma API é apenas 10% do trabalho; os outros 90% estão nas peculiaridades reais dos *payloads* que quebram *parsers* ingênuos na primeira madrugada em produção. A seguir, dissecamos a estrutura exata retornada pelas seis fontes vitais do economista e *quant*:

1. **BCB / SGS (`api.bcb.gov.br`):**
   Retorna uma lista JSON plana onde **todos os valores chegam como *strings*** (inclusive números com ponto decimal e datas no padrão brasileiro `dd/MM/yyyy`):
   ```json
   [
     {"data": "02/01/2025", "valor": "12.25"},
     {"data": "03/01/2025", "valor": "12.25"}
   ]
   ```
   *Pegadinhas reais e Paginação:* Séries diárias (como `11` Selic, `12` CDI ou `1` PTAX) falham ou retornam erro HTTP `406`/`400` se o intervalo `dataInicial`–`dataFinal` exceder 10 anos numa única chamada. O coletor profissional divide automaticamente o intervalo `[inicio, fim]` em janelas cronológicas de **5 anos**, converte `"valor"` diretamente para `Decimal` (jamais `float` para taxas CDI/Selic!) e converte `"data"` para ISO 8601 (`YYYY-MM-DD`).

2. **BCB / Olinda — Expectativas Focus (OData v4):**
   O protocolo OData encapsula os registros dentro da chave `"value"` e impõe paginação por deslocamento (`$top=1000&$skip=0`, depois `$skip=1000`, até `len(value) < top`):
   ```json
   {
     "@odata.context": "https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/$metadata#ExpectativaMercadoAnuais",
     "value": [
       {
         "Indicador": "IPCA",
         "Data": "2025-03-14",
         "DataReferencia": "2025",
         "Media": 5.6621,
         "Mediana": 5.68,
         "DesvioPadrao": 0.3412,
         "numeroRespondentes": 142,
         "baseCalculo": 0
       }
     ]
   }
   ```
   *Pegadinha fatal do Focus:* O campo **`baseCalculo`** alterna entre `0` (todas as instituições respondentes nos últimos 30 dias) e `1` (apenas atualizações dos últimos 5 dias úteis — mais sensível a choques recentes!). Um analista que ignora `$filter=baseCalculo eq 0` **duplica todas as datas** na tabela e corrompe suas médias móveis de expectativa!

3. **IBGE / SIDRA (`apisidra.ibge.gov.br`):**
   Retorna um array JSON onde **o elemento `0` NÃO é um dado — é o dicionário de cabeçalhos**, e os valores numéricos podem vir como `"..."` (dado não disponível), `"-"` (zero absoluto não aplicável) ou `"X"` (sigilo estatístico):
   ```json
   [
     {"NC": "Nível Territorial (Código)", "D1N": "Brasil", "D2C": "Trimestre (Código)", "V": "Valor"},
     {"NC": "1", "D1N": "Brasil", "D2C": "202404", "V": "3.6"},
     {"NC": "1", "D1N": "Brasil", "D2C": "202501", "V": "..."}
   ]
   ```
   *Regra de ingestão:* Sempre descartar `payload[0]` (ou validar o schema contra ele), mapear `{"...", "-", "X", ""}` explicitamente para `NULL` com flag de motivo, e converter `"202404"` (4º trimestre de 2024) para a data de fechamento trimestral `2024-12-31`.

4. **FRED e ALFRED (`api.stlouisfed.org`):**
   ```json
   {
     "realtime_start": "2025-04-15",
     "realtime_end": "2025-04-15",
     "observations": [
       {"realtime_start": "2025-03-27", "realtime_end": "2025-04-15", "date": "2024-10-01", "value": "2.4"},
       {"realtime_start": "2025-04-15", "realtime_end": "2025-04-15", "date": "2025-01-01", "value": "."}
     ]
   }
   ```
   *Pegadinhas reais:* (i) Valores ausentes (feriados americanos em séries diárias como `DGS10`) chegam como a string **ponto `"."`** — tentar `Decimal(".")` quebra o pipeline se não houver higienização prévia; (ii) datas trimestrais no FRED usam o **início do trimestre** (`2024-10-01` para 4T24), enquanto IBGE/CVM usam o **fim do trimestre** (`2024-12-31`). Padronize toda a Camada Silver para **fim de período**!

5. **CVM Dados Abertos (DFP / ITR em ZIP + CSV):**
   Cada arquivo anual (ex.: `dfp_cia_aberta_DRE_con_2024.csv`, separado por `;` em codificação `ISO-8859-1 / latin1`) contém múltiplas versões e exercícios comparativos na mesma planilha:
   ```text
   CNPJ_CIA;DT_REFER;VERSAO;DENOM_CIA;ORDEM_EXERC;CD_CONTA;DS_CONTA;VL_CONTA;ESCALA_MOEDA;DT_RECEB
   33.592.510/0001-54;2024-12-31;1;VALE S.A.;PENÚLTIMO;3.01;Receita de Venda;208066000;MIL;2025-02-20
   33.592.510/0001-54;2024-12-31;1;VALE S.A.;ÚLTIMO;3.01;Receita de Venda;206005000;MIL;2025-02-20
   33.592.510/0001-54;2024-12-31;2;VALE S.A.;ÚLTIMO;3.01;Receita de Venda;206180000;MIL;2025-03-18
   ```
   *Três armadilhas clássicas da CVM:* (a) Filtrar obrigatoriamente `ORDEM_EXERC = 'ÚLTIMO'` (pois `'PENÚLTIMO'` traz o ano anterior reapresentado para comparação); (b) multiplicar `VL_CONTA` por `1000` sempre que `ESCALA_MOEDA = 'MIL'` (algumas empresas reportam em `'UNIDADE'`, gerando erro de $1.000\times$ se ignorado!); e (c) usar `DT_RECEB` (extraída do arquivo-mestre `dfp_cia_aberta_2024.csv` via `CNPJ_CIA + DT_REFER + VERSAO`) como `available_date` — nunca `DT_REFER`!

6. **SEC EDGAR XBRL (`data.sec.gov/api/xbrl/companyfacts/`):**
   Organiza os fatos em árvore hierárquica `facts -> us-gaap -> <Tag> -> units -> USD`:
   ```json
   {
     "start": "2024-01-01", "end": "2024-12-31", "val": 391035000000,
     "accn": "0000320193-24-000123", "fy": 2024, "fp": "FY",
     "form": "10-K", "filed": "2024-11-01", "frame": "CY2024"
   }
   ```
   *Pegadinha da SEC:* Um único número contábil (ex.: receita do 1T24) aparece **repetido em múltiplos protocolos** (no 10-Q do 1T24, novamente como comparativo no 10-Q do 1T25, e no 10-K anual!). Sempre deduplicar mantendo a primeira disponibilização (`MIN(filed)`) para o fato inicial e registrando retificações apenas quando `val` efetivamente muda!

#### Protocolo Institucional de Resiliência: Erros HTTP, Idempotência, *Checkpoints* e Cache em Duas Camadas

Em pipelines de produção executados diariamente às 06h00 antes da abertura da B3, a arquitetura de ingestão deve ser desenhada para sobreviver a quedas parciais sem perder dados nem duplicar registros:

1. **Tratamento Cirúrgico de Erros HTTP e *Timeouts*:**
   - **Separe *Connect Timeout* de *Read Timeout*** (ex.: `timeout=(5, 30)` em Python `requests`/`httpx`): falhe rápido em 5s se o servidor recusou a conexão TCP, mas conceda até 30s para que APIs governamentais pesadas (como SIDRA ou Olinda) montem o JSON no servidor.
   - **Erro `429 Too Many Requests`:** Antes de aplicar o *exponential backoff*, inspecione o cabeçalho HTTP **`Retry-After`** (em segundos ou data HTTP). Se o servidor declarar `Retry-After: 12`, aguarde exatamente $12\text{ s} + U(0, 1)\text{ s}$ — insistir antes só prolonga o bloqueio do IP!
   - **Erro `503 Service Unavailable` / `504 Gateway Timeout`:** Ative o *backoff* exponencial com *jitter* até `max_retries = 5`. Se persistir após todas as tentativas, abra um **Circuit Breaker** para aquela fonte específica (evitando travar as demais 15 fontes do DAG), registre o alerta de SLA e mantenha a última partição Gold íntegra.
2. **Idempotência de Ingestão e *Checkpoints* Incrementais (*Watermarks*):**
   Mantenha uma tabela de controle `meta_ingestion_watermarks (source_id, series_code, last_success_date, last_payload_sha256, updated_at_utc)`. Ao iniciar uma execução incremental:
   - O coletor consulta `last_success_date` e requisita uma pequena **janela de sobreposição (*lookback overlap*)** (ex.: últimos 30 dias para séries diárias ou últimos 4 trimestres para PIB/CVM, capturando revisões retroativas!).
   - Calcula o `SHA-256` do *payload* bruto recebido. Se o *hash* for idêntico ao último ingerido na Bronze, o pipeline encerra em modo *no-op* (zero escrita redundante). Se for distinto, grava o novo lote na Bronze e só atualiza o *checkpoint* `last_success_date` **após o `COMMIT` bem-sucedido** da gravação (semântica *at-least-once* + deduplicação = *effectively-once*).
3. **Arquitetura de Cache Local em Duas Camadas:**
   - **Camada Fria (*Immutable Historical Cache*, TTL = $\infty$):** Anos fiscais já encerrados há mais de 3 anos (ex.: ZIPs da CVM de 2010–2021, séries BCB de 2000–2020) são gravados em disco/S3 indexados pelo *hash* da requisição e nunca baixados novamente.
   - **Camada Quente (*Mutable Recent Cache*, TTL = 15 min a 24h):** Janela corrente sujeita a atualizações diárias ou revisões; acelera testes locais de desenvolvimento em $100\times$ e impede que erros em scripts de análise disparem centenas de chamadas repetidas que levem ao banimento do IP pela SEC ou pelo BCB.

---

## 6.4 SQL Analítico e Modelagem Dimensional para Economistas e Gestores

Se Python é o canivete suíço da ingestão, modelagem estatística e Machine Learning, o **SQL (*Structured Query Language*)** é a língua franca universal da persistência, modelagem e transformação analítica de dados. Há mais de 50 anos — desde o artigo fundador de **Edgar F. Codd (1970)** sobre o modelo relacional — linguagens de programação nascem e desaparecem, mas o SQL permanece no centro de PostgreSQL, SQLite, DuckDB, Snowflake, BigQuery, Databricks e ClickHouse. Um economista ou gestor que domina SQL analítico moderno realiza em 25 linhas declarativas operações temporais que exigiriam centenas de linhas imperativas cheias de *loops* e erros sutis.

### 6.4.1 Modelagem Dimensional (*Star Schema*), Chaves Substitutas e Índices B-Tree

Para sistemas analíticos (OLAP — *Online Analytical Processing*), **Ralph Kimball** consagrou a **Modelagem Dimensional em Esquema Estrela (*Star Schema*)**, projetada para maximizar simultaneamente a clareza de negócio e a velocidade de consultas agregadas:

- **Tabelas Fato (*Fact Tables*):** Armazenam eventos mensuráveis ou observações temporais no menor nível de granularidade definido (*grain*) — por exemplo, `fact_market_daily` (grão: 1 ativo $\times$ 1 pregão), `fact_macro_observation` (grão: 1 série $\times$ 1 data de referência $\times$ 1 data de divulgação) ou `fact_financial_statement` (grão: 1 companhia $\times$ 1 conta contábil $\times$ 1 exercício $\times$ 1 protocolo). Distinguimos três tipos de medidas nas tabelas fato:
  1. **Aditivas:** Podem ser somadas em todas as dimensões (ex.: receita líquida trimestral, volume negociado em reais, fluxo de caixa operacional).
  2. **Semi-aditivas:** Podem ser somadas entre entidades (empresas ou carteiras), mas **jamais ao longo do tempo** — são variáveis de *estoque* (ex.: saldo de caixa, patrimônio líquido, dívida bruta no balanço). Somar o caixa de Q1 + Q2 + Q3 + Q4 é um erro contábil elementar!
  3. **Não-aditivas:** Razões, preços e taxas (ex.: múltiplo P/L, margem EBITDA, taxa Selic). Nunca se calcula a média simples de margens ou taxas; armazenam-se os numeradores e denominadores separados na tabela fato e calcula-se $\frac{\sum \text{EBITDA}}{\sum \text{Receita}}$ na camada de consulta.
- **Tabelas Dimensão (*Dimension Tables*):** Armazenam o contexto descritivo (*quem, o quê, onde, quando*): `dim_asset` (com **SCD Tipo 2** rastreando mudanças de *ticker*, setor GICS, CNPJ e status de listagem), `dim_calendar` (crucial em finanças: indica `is_b3_business_day`, `is_anbima_holiday`, `is_nyse_business_day`, `is_month_end`, `business_day_seq` para aritmética instantânea de $D+1$ ou $D+252$) e `dim_macro_series` (unidade, frequência, fonte, defasagem típica).
- **Chaves Substitutas (*Surrogate Keys*):** Em vez de usar o *ticker* (`"VALE3"`) ou o nome da empresa como chave estrangeira nas tabelas fato — o que quebra sempre que uma empresa muda de código na bolsa ou passa por fusão — atribui-se um identificador inteiro imutável (`asset_sk` ou identificadores permanentes como **OpenFIGI** / **PERMNO** do CRSP / **LEI**).

#### Engenharia de Índices B-Tree Compostos
Sem índices adequados, uma consulta bi-temporal em uma tabela com 20 milhões de linhas força o banco a ler a tabela inteira (*Full Table Scan*, complexidade $O(N)$). Um **índice B-Tree composto** organiza as chaves em árvore balanceada reduzindo a busca para $O(\log N)$ — de minutos para poucos milissegundos. Em consultas *Point-in-Time*, a **ordem das colunas no índice composto** é decisiva (regra da seletividade e do prefixo mais à esquerda):

```sql
-- Índice composto ótimo para consultas Point-in-Time (igualdade primeiro, intervalo depois)
CREATE INDEX idx_silver_macro_pit
    ON silver_macro_bitemporal (series_code, available_date, reference_date);
```

Como a cláusula `WHERE` filtra por igualdade em `series_code = 'BR_PIB_YOY'` e por desigualdade em `available_date <= '2024-04-30'`, o motor do banco salta diretamente ao ramo exato da série na árvore B-Tree e lê apenas o trecho contínuo até a data de corte — sem tocar nos demais $99\%$ da tabela. Quando o índice inclui ainda a coluna de valor (`COVERING INDEX`), o banco responde à consulta inteira sem sequer acessar as páginas principais da tabela (*Index-Only Scan*).

### 6.4.2 SQL Analítico Avançado Aplicado a Finanças

O SQL moderno (SQL:2003 em diante, suportado nativamente em PostgreSQL, SQLite 3.25+, DuckDB, BigQuery e Snowflake) dispõe de duas armas extraordinárias para economistas e *quants*: **CTEs (*Common Table Expressions*, cláusula `WITH`)**, que quebram cálculos financeiros complexos em etapas encadeadas e legíveis, e **Window Functions (`OVER (...)`)**, que executam cálculos sobre janelas deslizantes, defasagens e rankings **sem colapsar a granularidade das linhas** (diferentemente do `GROUP BY`).

#### 1. Inflação Composta 12 Meses e Juro Real Ex-Post (Equação de Fisher) em SQL Puro
Um erro frequente de iniciantes ao calcular inflação acumulada de 12 meses é somar as taxas mensais ($\sum_{k=0}^{11} \pi_{t-k}$), ignorando a capitalização composta. Como o SQL padrão não possui uma função agregada nativa `PRODUCT()`, exploramos o isomorfismo logarítmico-exponencial:

$$\Pi_{t, 12m} = \prod_{k=0}^{11} \left(1 + \pi_{t-k}\right) - 1 = \exp\!\left(\sum_{k=0}^{11} \ln(1 + \pi_{t-k})\right) - 1 \qquad (\pi_{t-k} > -1 \;\;\forall k)$$

Combinada com a **Equação de Fisher** exata $r_t^{\text{real}} = \frac{1 + i_t^{\text{Selic}}}{1 + \Pi_{t, 12m}} - 1$ (bem definida pois $1 + \Pi_{t, 12m} > 0$), escrevemos uma query analítica limpa e auditável:

```sql
WITH macro_window AS (
    SELECT
        reference_date,
        selic_meta_aa,
        ipca_mom_pct,
        COUNT(ipca_mom_pct) OVER (
            ORDER BY reference_date
            ROWS BETWEEN 11 PRECEDING AND CURRENT ROW
        ) AS obs_12m,
        (EXP(SUM(LN(1.0 + ipca_mom_pct / 100.0)) OVER (
            ORDER BY reference_date
            ROWS BETWEEN 11 PRECEDING AND CURRENT ROW
        )) - 1.0) * 100.0 AS ipca_12m_pct
    FROM silver_macro_pivoted
)
SELECT
    reference_date,
    selic_meta_aa,
    ROUND(ipca_12m_pct, 2) AS ipca_12m_pct,
    ROUND((((1.0 + selic_meta_aa / 100.0) / (1.0 + ipca_12m_pct / 100.0)) - 1.0) * 100.0, 2)
        AS juro_real_ex_post_pct
FROM macro_window
WHERE obs_12m = 12
ORDER BY reference_date;
```

Note o detalhe sutil e crucial de `ROWS BETWEEN 11 PRECEDING AND CURRENT ROW` somado à verificação `WHERE obs_12m = 12`: impede que os primeiros 11 meses da série reportem uma "inflação de 12 meses" falsa acumulada sobre apenas 3 ou 5 meses!

#### 2. Retornos Logarítmicos, Médias Móveis, Volatilidade e *Drawdown* Máximo em SQL
O ***Drawdown*** no instante $t$ mede a perda percentual acumulada desde o pico máximo histórico observado até aquele momento:

$$DD_t = \frac{P_t^{\text{adj}}}{\max_{s \le t} P_s^{\text{adj}}} - 1 \le 0, \qquad \text{MaxDrawdown} = \min_{t} DD_t$$

Em SQL analítico, calculamos simultaneamente o retorno logarítmico diário (`LAG`), as médias móveis de 21 e 63 dias úteis (`AVG() OVER`), o pico corrente (`MAX() OVER (ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`) e o *drawdown* diário particionado por ativo:

```sql
WITH returns AS (
    SELECT
        ticker,
        reference_date,
        adj_close,
        LN(adj_close / LAG(adj_close, 1) OVER (
            PARTITION BY ticker ORDER BY reference_date
        )) AS log_ret
    FROM silver_market_clean
),
metrics AS (
    SELECT
        ticker,
        reference_date,
        adj_close,
        log_ret,
        AVG(adj_close) OVER (
            PARTITION BY ticker ORDER BY reference_date
            ROWS BETWEEN 20 PRECEDING AND CURRENT ROW
        ) AS sma_21d,
        MAX(adj_close) OVER (
            PARTITION BY ticker ORDER BY reference_date
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS running_peak
    FROM returns
)
SELECT
    ticker,
    reference_date,
    ROUND(adj_close, 2) AS adj_close,
    ROUND(sma_21d, 2) AS sma_21d,
    ROUND(((adj_close / running_peak) - 1.0) * 100.0, 2) AS drawdown_pct
FROM metrics;
```

#### 3. Junção Bi-Temporal (*ASOF Join* / *Point-in-Time Join*) em SQL
Como unir uma tabela de preços diários (`silver_market_clean`, na data de rebalanceamento `rebalance_date`) com uma tabela bi-temporal de balanços trimestrais da CVM (`silver_fundamentals_bitemporal`) ou revisões do PIB **sem nenhum *Look-Ahead Bias***?

Em motores analíticos modernos como **DuckDB**, **ClickHouse** e **Snowflake**, existe o operador nativo `ASOF JOIN`, que encontra instantaneamente em tempo linear/logarítmico a observação mais recente anterior ou igual a uma data de corte. Já em qualquer banco SQL padrão (PostgreSQL, SQLite, MySQL 8+, SQL Server), o padrão canônico portável utiliza uma CTE com `ROW_NUMBER()` (ou subconsulta correlacionada indexada / `LATERAL JOIN` no PostgreSQL):

```sql
-- Padrão SQL Portável para ASOF / Point-in-Time Join (Zero Look-Ahead Bias)
WITH pit_ranked AS (
    SELECT
        p.ticker,
        p.reference_date AS decision_date,
        p.adj_close,
        f.reference_date AS fiscal_period_end,
        f.available_date AS cvm_filing_date,
        f.value_num      AS eps_ltm_brl,
        ROW_NUMBER() OVER (
            PARTITION BY p.ticker, p.reference_date
            -- Prioriza o período fiscal mais recente JÁ DIVULGADO e sua última revisão conhecida
            ORDER BY f.reference_date DESC, f.available_date DESC, f.revision_num DESC
        ) AS rn
    FROM silver_market_clean p
    JOIN silver_fundamentals_bitemporal f
      ON f.ticker = p.ticker
     AND f.metric_code = 'EPS_LTM_BRL'
     AND f.available_date <= p.reference_date   -- <-- BARREIRA CAUSAL INVIOLÁVEL!
)
SELECT
    ticker,
    decision_date,
    adj_close,
    fiscal_period_end,
    cvm_filing_date,
    eps_ltm_brl,
    ROUND(adj_close / eps_ltm_brl, 2) AS pe_ratio_point_in_time
FROM pit_ranked
WHERE rn = 1;
```

Observe a diferença cirúrgica entre a cláusula `f.available_date <= p.reference_date` e o erro clássico `f.reference_date <= p.reference_date`: no dia `2025-02-10`, o balanço anual encerrado em `2024-12-31` ainda **não foi protocolado na CVM** (só será entregue em `2025-03-19`). O *ASOF Join* rigoroso automaticamente mantém o balanço do 3T24 (`2024-09-30`, protocolado em `2024-11-12`), exatamente como um investidor real enfrentaria naquele pregão!

### 6.4.3 Laboratório SQL de Produção — 4 Queries Dissecadas Linha por Linha (Com Tabelas de Entrada e Saída)

Para transformar sintaxe SQL em domínio operacional absoluto, dissecamos abaixo as **quatro consultas mais importantes da engenharia quantitativa e macroeconômica**, exibindo explicitamente os dados de entrada, a execução passo a passo de cada cláusula e as tabelas exatas de saída.

---

#### Query de Produção 1 — *Window Functions*: Retorno Acumulado, Média Móvel, Volatilidade Móvel e *Maximum Drawdown*

Suponha a tabela de entrada `silver_market_clean` para o ativo `BOVA11` ao longo de 6 pregões consecutivos:

| `ticker` | `trade_date` | `adj_close` (R\$) |
| :--- | :---: | :---: |
| `BOVA11` | `2025-05-02` | `100.00` |
| `BOVA11` | `2025-05-05` | `105.00` |
| `BOVA11` | `2025-05-06` | `110.25` |
| `BOVA11` | `2025-05-07` | `99.23` |
| `BOVA11` | `2025-05-08` | `93.72` |
| `BOVA11` | `2025-05-09` | `103.09` |

```sql
WITH step1_returns AS (
    -- Linha A: Calcula retorno logarítmico diário e índice de riqueza (base 100 no 1o pregão)
    SELECT
        ticker,
        trade_date,
        adj_close,
        LN(adj_close / LAG(adj_close, 1) OVER (
            PARTITION BY ticker ORDER BY trade_date
        )) AS log_ret,
        (adj_close / FIRST_VALUE(adj_close) OVER (
            PARTITION BY ticker ORDER BY trade_date
        )) * 100.0 AS equity_index
    FROM silver_market_clean
),
step2_rolling AS (
    -- Linha B: Calcula média móvel (3d), volatilidade móvel anualizada (3d) e pico histórico acumulado
    SELECT
        ticker,
        trade_date,
        adj_close,
        log_ret,
        equity_index,
        AVG(adj_close) OVER (
            PARTITION BY ticker ORDER BY trade_date
            ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
        ) AS sma_3d,
        -- Em PostgreSQL/DuckDB usa-se STDDEV_SAMP(log_ret) OVER (...) * SQRT(252)
        STDDEV_SAMP(log_ret) OVER (
            PARTITION BY ticker ORDER BY trade_date
            ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
        ) * SQRT(252.0) AS vol_3d_ann,
        MAX(equity_index) OVER (
            PARTITION BY ticker ORDER BY trade_date
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS running_peak
    FROM step1_returns
)
-- Linha C: Calcula o Drawdown corrente e o Maximum Drawdown observado até cada data
SELECT
    trade_date,
    ROUND(adj_close, 2) AS adj_close,
    ROUND(log_ret * 100.0, 2) AS log_ret_pct,
    ROUND(equity_index - 100.0, 2) AS cum_ret_pct,
    ROUND(sma_3d, 2) AS sma_3d,
    ROUND(vol_3d_ann * 100.0, 1) AS vol_ann_pct,
    ROUND(running_peak, 2) AS peak_equity,
    ROUND(((equity_index / running_peak) - 1.0) * 100.0, 2) AS drawdown_pct,
    ROUND(MIN(((equity_index / running_peak) - 1.0) * 100.0) OVER (
        PARTITION BY ticker ORDER BY trade_date
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ), 2) AS max_dd_so_far_pct
FROM step2_rolling
ORDER BY trade_date;
```

**Tabela de Saída (Passo a Passo Conferido Numericamento):**

| `trade_date` | `adj_close` | `log_ret_pct` | `cum_ret_pct` | `sma_3d` | `vol_ann_pct` | `peak_equity` | `drawdown_pct` | `max_dd_so_far_pct` |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `2025-05-02` | `100.00` | `NULL` | `0.00%` | `100.00` | `NULL` | `100.00` | `0.00%` | `0.00%` |
| `2025-05-05` | `105.00` | `+4.88%` | `+5.00%` | `102.50` | `NULL` | `105.00` | `0.00%` | `0.00%` |
| `2025-05-06` | `110.25` | `+4.88%` | `+10.25%` | `105.08` | `0.0%` | `110.25` | `0.00%` | `0.00%` |
| `2025-05-07` | `99.23` | `-10.53%` | `-0.77%` | `104.83` | `141.3%` | `110.25` | **`-10.00%`** | **`-10.00%`** |
| `2025-05-08` | `93.72` | `-5.71%` | `-6.28%` | `101.07` | `124.2%` | `110.25` | **`-14.99%`** | **`-14.99%`** |
| `2025-05-09` | `103.09` | `+9.53%` | `+3.09%` | `98.68` | `166.9%` | `110.25` | **`-6.49%`** | **`-14.99%`** |

*Dissecação crítica:* Observe como `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` dentro de `MAX(equity_index) OVER (...)` trava o pico em `110.25` após `2025-05-06`, de modo que mesmo quando o ativo recupera para `103.09` (já em território positivo de $+3{,}09\%$ acumulado desde o início!), o `drawdown_pct` acusa rigorosamente $-6{,}49\%$ abaixo do topo e o `max_dd_so_far_pct` preserva a memória do pior vale ($-14{,}99\%$). Note também que usar `ROWS` (contagem física de pregões) em vez de `RANGE` (intervalo de datas com possíveis empates) é boa prática obrigatória em finanças.

---

#### Query de Produção 2 — *ASOF / Point-in-Time Join* (Cotações Diárias $\times$ Balanços CVM)

Considere duas tabelas reais enxutas para a ação `VALE3`:

**Entrada A — `silver_market_clean` (Pregões de Rebalanceamento):**

| `ticker` | `trade_date` | `adj_close` (R\$) |
| :--- | :---: | :---: |
| `VALE3` | `2025-01-15` | `54.00` |
| `VALE3` | `2025-02-10` | `56.00` |
| `VALE3` | `2025-02-25` | `58.00` |
| `VALE3` | `2025-03-20` | `60.00` |

**Entrada B — `silver_cvm_bitemporal` (LPA 12 meses — `EPS_LTM_BRL`):**

| `ticker` | `fiscal_end` ($t_{\text{ref}}$) | `cvm_filed_at` ($t_{\text{avail}}$) | `version` | `eps_ltm_brl` (R\$) | Evento CVM |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `VALE3` | `2024-09-30` | `2024-11-12` | `1` | `9.00` | ITR 3T24 protocolada |
| `VALE3` | `2024-12-31` | `2025-02-20` | `1` | `8.00` | DFP 4T24 original |
| `VALE3` | `2024-12-31` | `2025-03-18` | `2` | `7.50` | DFP 4T24 retificada |

Executando o *ASOF Join* portável da Seção 6.4.2 (`ON f.ticker = p.ticker AND f.cvm_filed_at <= p.trade_date` com `ROW_NUMBER() OVER (PARTITION BY p.ticker, p.trade_date ORDER BY f.fiscal_end DESC, f.cvm_filed_at DESC, f.version DESC) = 1`), obtemos a **Tabela de Saída Livre de Vazamento**:

| `trade_date` | `adj_close` | `fiscal_end` Selecionado | `cvm_filed_at` | `version` | `eps_ltm_brl` | `pe_ratio_pit` (P/L) | Explicação Causal |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `2025-01-15` | `54.00` | `2024-09-30` | `2024-11-12` | `1` | `9.00` | **`6.00x`** | 4T24 ainda não protocolado! |
| `2025-02-10` | `56.00` | `2024-09-30` | `2024-11-12` | `1` | `9.00` | **`6.22x`** | 4T24 só chega em 20/fev! |
| `2025-02-25` | `58.00` | `2024-12-31` | `2025-02-20` | `1` | `8.00` | **`7.25x`** | Entra DFP 4T24 v1! |
| `2025-03-20` | `60.00` | `2024-12-31` | `2025-03-18` | `2` | `7.50` | **`8.00x`** | Atualiza para DFP 4T24 v2! |

*Consequência prática:* Em `2025-02-10`, um analista ingênuo que uniu por `fiscal_end <= trade_date` e `is_current = 1` teria enxergado um P/L de $56{,}00 / 7{,}50 = 7{,}47\text{x}$ em vez dos $6{,}22\text{x}$ reais disponíveis no mercado — um erro de **20% no múltiplo fundamentalista** que distorce completamente o *ranking* de estratégias *Value*!

---

#### Query de Produção 3 — Inflação Composta 12m + Taxa Real de Fisher (Aritmética Exata vs. Aproximações Ingênuas)

Considere um regime de inflação elevada no Brasil com IPCA mensal constante de $\pi_m = +0{,}80\%$ durante 12 meses consecutivos e taxa Meta Selic nominal $i = 14{,}25\%$ a.a. Veja a diferença material entre o cálculo ingênuo (frequente em relatórios gerenciais e queries sem logaritmos) e o cálculo exato executado pela query da Seção 6.4.2:

1. **Inflação 12 meses — Soma Ingênua vs. Capitalização Composta (`EXP(SUM(LN(...)))`):**
   - *Ingênua (`SUM(ipca_mom_pct)`):* $12 \times 0{,}80\% = \mathbf{9{,}60\%}$.
   - *Exata (`EXP(SUM(LN(1 + 0.008))) - 1`):* $(1{,}008)^{12} - 1 = \exp(12 \times 0{,}00796817) - 1 = \mathbf{10{,}03\%}$.
   - **Erro da soma simples:** Subestima a inflação real em **$-43\text{ bps}$** ($0{,}43$ p.p.) em apenas um ano!
2. **Juro Real Ex-Post — Subtração Ingênua ($i - \Pi$) vs. Equação Exata de Fisher:**
   - *Ingênua (`selic - ipca_12m_ingenuo`):* $14{,}25\% - 9{,}60\% = \mathbf{4{,}65\%}$.
   - *Aproximação linear com inflação correta:* $14{,}25\% - 10{,}03\% = \mathbf{4{,}22\%}$.
   - *Equação Exata de Fisher:* $\frac{1 + 0{,}1425}{1 + 0{,}100339} - 1 = \frac{1{,}1425}{1{,}100339} - 1 = \mathbf{3{,}83\%}$.
   - **Erro acumulado total:** Combinar soma simples de inflação com subtração linear superestima o juro real em **$+82\text{ bps}$** ($4{,}65\%$ vs. $3{,}83\%$)! Em uma carteira de tesouraria de R\$ 1 bilhão em NTN-Bs, $82\text{ bps}$ de erro analítico equivalem a **R\$ 8,2 milhões/ano** em distorção de alocação!

---

#### Query de Produção 4 — Otimização de Índices Compostos e Leitura Cirúrgica de `EXPLAIN ANALYZE`

Escrever uma query SQL semanticamente correta é insuficiente se ela demora 45 segundos para rodar dentro de um *backtest* que a executa 1.000 vezes. Em PostgreSQL (e analogamente em SQLite com `EXPLAIN QUERY PLAN`), o comando `EXPLAIN (ANALYZE, BUFFERS)` revela exatamente o que o otimizador físico está fazendo.

Considere a tabela `silver_macro_bitemporal` com **$2.400.000$ linhas** e uma busca pela série `BR_PIB_YOY` até `2025-04-15`.

**Cenário A — Sem Índice Composto (ou com Predicado *Non-SARGable*):**
```sql
-- ERRO DE PERFORMANCE (Non-SARGable): aplicar função sobre a coluna indexada inutiliza o índice B-Tree!
EXPLAIN (ANALYZE, BUFFERS)
SELECT reference_date, available_date, value_yoy_pct
FROM silver_macro_bitemporal
WHERE series_code = 'BR_PIB_YOY'
  AND EXTRACT(YEAR FROM available_date) <= 2025;
```
*Plano de Execução Retornado (Lento):*
```text
Seq Scan on silver_macro_bitemporal  (cost=0.00..58420.00 rows=640 width=24)
                                     (actual time=12.40..1842.15 rows=48 loops=1)
  Filter: ((series_code = 'BR_PIB_YOY') AND (EXTRACT(year FROM available_date) <= 2025))
  Rows Removed by Filter: 2399952
  Buffers: shared hit=120 read=28300
Execution Time: 1842.40 ms
```
**Diagnóstico:** `Seq Scan` leu todas as **28.420 páginas** (2,4 milhões de linhas!) descartando $2.399.952$ registros para aproveitar apenas $48$.

**Cenário B — Índice Composto *Covering* (`INCLUDE`) + Predicado *SARGable*:**
```sql
-- Índice composto com igualdade à esquerda, intervalo em seguida e valor em INCLUDE (Covering Index)
CREATE INDEX idx_macro_pit_cover
    ON silver_macro_bitemporal (series_code, available_date, reference_date)
    INCLUDE (value_yoy_pct, version);

-- Reescrita SARGable (Search ARGument-able): coluna crua à esquerda do operador!
EXPLAIN (ANALYZE, BUFFERS)
SELECT reference_date, available_date, value_yoy_pct
FROM silver_macro_bitemporal
WHERE series_code = 'BR_PIB_YOY'
  AND available_date <= DATE '2025-04-15';
```
*Plano de Execução Retornado (Ultrarrápido):*
```text
Index Only Scan using idx_macro_pit_cover on silver_macro_bitemporal
                (cost=0.43..6.85 rows=52 width=24)
                (actual time=0.04..0.41 rows=48 loops=1)
  Index Cond: ((series_code = 'BR_PIB_YOY') AND (available_date <= '2025-04-15'))
  Heap Fetches: 0
  Buffers: shared hit=4
Execution Time: 0.42 ms
```
**Diagnóstico do Ganho:** De **$1.842{,}40\text{ ms}$** ($28.420$ páginas lidas) para **$0{,}42\text{ ms}$** ($4$ páginas em memória, `Heap Fetches: 0`) — uma aceleração de **$4.386\times$**! Note a regra de ouro de indexação composta: **coloque sempre as colunas filtradas por igualdade (`=`) primeiro, a coluna de intervalo (`<=`, `BETWEEN`) logo depois, e as colunas apenas projetadas no `SELECT` dentro de `INCLUDE (...)`**. Se você inverter a ordem para `(available_date, series_code)`, o banco terá de varrer todas as outras 18.000 séries do BCB anteriores a 2025 antes de filtrar `BR_PIB_YOY`!

---

## 6.5 Nível Avançado e Ciência de Ponta — Armadilhas Estatísticas, *Corporate Actions*, *Data Contracts* e Orquestração

A passagem do nível intermediário para a fronteira quantitativa e institucional exige enfrentar sistematicamente os **vieses ocultos nos dados financeiros**. Enquanto em problemas clássicos de ciência de dados (como visão computacional ou recomendação de filmes) o ruído é relativamente simétrico e estacionário, em mercados financeiros a razão sinal-ruído é diminuta e pequenos defeitos na preparação de dados criam miragens estatísticas que custam milhões.

### 6.5.1 Viés de Sobrevivência (*Survivorship Bias*)

O **viés de sobrevivência** ocorre quando analisamos o desempenho histórico de um universo de ativos, fundos ou empresas utilizando **apenas a lista de entidades que sobreviveram até a data atual**, omitindo aquelas que faliram, foram liquidadas, fecharam o capital ou foram excluídas do índice.

Formalmente, seja $R_i$ o retorno do ativo $i$ e $S_i \in \{0, 1\}$ a variável indicadora de sobrevivência até o final do período amostral, com $0 < \mathbb{P}(S_i = 1) < 1$. Como a probabilidade de sobrevivência é fortemente correlacionada com o desempenho passado ($\text{Cov}(R_i, S_i) > 0$, equivalente a $\mathbb{E}[R_i \mid S_i = 1] > \mathbb{E}[R_i \mid S_i = 0]$), a lei da probabilidade total implica que a esperança condicional em uma base truncada superestima sistematicamente o retorno populacional:

$$\mathbb{E}[R_i] = \mathbb{P}(S_i = 1)\,\mathbb{E}[R_i \mid S_i = 1] + \mathbb{P}(S_i = 0)\,\mathbb{E}[R_i \mid S_i = 0] \implies \mathbb{E}[R_i \mid S_i = 1] - \mathbb{E}[R_i] = \frac{\text{Cov}(R_i, S_i)}{\mathbb{P}(S_i = 1)} > 0$$

Quanto maior o horizonte histórico e maior a volatilidade do segmento (*small caps*, fundos multimercado, *hedge funds*, startups ou ações de *value/distressed*), maior o viés de truncamento:
- Estudos seminais de **Brown, Goetzmann, Ibbotson & Ross (1992)** e **Elton, Gruber & Blake (1996)** demonstraram que o viés de sobrevivência infla artificialmente o retorno médio anual de fundos mútuos entre **$+0{,}9\%$ e $+1{,}5\%$ a.a.**, e de *hedge funds* em até **$+2{,}0\%$ a $+3{,}5\%$ a.a.** (Malkiel & Saha, 2005).
- No Brasil, testar hoje uma estratégia de ações *value* ou *momentum* entre 2010 e 2025 rodando o algoritmo apenas sobre as ~85 empresas que compõem o **Ibovespa atual** exclui automaticamente catástrofes corporativas que figuraram com peso gigantesco no índice passado — como **OGX Petróleo (`OGXP3`)**, **MMX**, **Oi (`OIBR3`)**, **IRB Brasil** no pré-crise, **Saraiva** e **Americanas (`AMER3`)**. Uma estratégia "compre ações baratas (baixo P/VP)" testada em base sem deslistadas parece genial porque o algoritmo compra todas as empresas em crise que *sobreviveram e se recuperaram*, mas jamais enxerga as dezenas que foram a zero!

**Solução de Engenharia:**
1. Manter tabela dimensional **SCD Tipo 2** de composição histórica de índices (`dim_index_constituents` com `valid_from` e `valid_to`).
2. Nunca apagar empresas deslistadas das camadas Bronze/Silver; preservar um identificador permanente (`asset_sk` / PERMNO) e incorporar o **retorno de deslistagem (*delisting return*)** (conforme metodologia de Tyler Shumway, 1997, *Journal of Finance*, que documentou que omitir retornos de deslistagem por falência distorce severamente estudos de anomalia de tamanho e valor).

> #### Exemplo Resolvido em Detalhe 6.3 — Quantificando a Distorção do *Survivorship Bias* no Índice de Sharpe
>
> Suponha que uma gestora teste um modelo *Value* de carteira equiponderada composta originalmente em 01/01/2022 por **5 empresas** (`A`, `B`, `C`, `D` e `E`) com capital inicial de R\$ $100{,}00$ em cada uma (total R\$ $500{,}00$), acompanhada por **3 anos** sob uma taxa livre de risco (CDI) constante de $R_f = 10{,}0\%$ a.a. No final do Ano 2, a empresa `E` pede falência/recuperação judicial catastrófica (perdendo $-90\%$ no Ano 2 e sendo deslistada no início do Ano 3 com valor residual próximo de zero — mantido em caixa a $0\%$ ou encerrado com perda terminal).
>
> **Retornos Anuais Efetivos das 5 Empresas:**
>
> | Empresa | Status no Fim do Ano 3 | Retorno Ano 1 | Retorno Ano 2 | Retorno Ano 3 |
> | :--- | :--- | :---: | :---: | :---: |
> | **A** | Sobrevivente | $+18{,}0\%$ | $+12{,}0\%$ | $+20{,}0\%$ |
> | **B** | Sobrevivente | $+22{,}0\%$ | $+8{,}0\%$ | $+16{,}0\%$ |
> | **C** | Sobrevivente | $+14{,}0\%$ | $+16{,}0\%$ | $+22{,}0\%$ |
> | **D** | Sobrevivente | $+16{,}0\%$ | $+10{,}0\%$ | $+14{,}0\%$ |
> | **E** | **Falida / Deslistada** | $+5{,}0\%$ | **`-90,0%`** | *(deslistada — $0\%$ sobre resto)* |
>
> **Passo 1 — Retorno Anual da Carteira Truncada (Apenas Sobreviventes `A, B, C, D` — *Base Viciada*):**
> Rebalanceando equiponderadamente entre os 4 sobreviventes em cada ano:
> - **Ano 1:** $\bar{R}_1^{\text{surv}} = \frac{18 + 22 + 14 + 16}{4} = \mathbf{+17{,}50\%}$
> - **Ano 2:** $\bar{R}_2^{\text{surv}} = \frac{12 + 8 + 16 + 10}{4} = \mathbf{+11{,}50\%}$
> - **Ano 3:** $\bar{R}_3^{\text{surv}} = \frac{20 + 16 + 22 + 14}{4} = \mathbf{+18{,}00\%}$
> - Média aritmética anual: $\mu_{\text{surv}} = \frac{17{,}50 + 11{,}50 + 18{,}00}{3} = \mathbf{15{,}67\%\text{ a.a.}}$
> - Desvio-padrão amostral ($n-1 = 2$):
>   $$s_{\text{surv}} = \sqrt{\frac{(17{,}50 - 15{,}67)^2 + (11{,}50 - 15{,}67)^2 + (18{,}00 - 15{,}67)^2}{2}} = \sqrt{\frac{3{,}35 + 17{,}39 + 5{,}43}{2}} = \mathbf{3{,}62\%\text{ a.a.}}$$
> - **Índice de Sharpe Ilusório (Base Viciada):**
>   $$\text{Sharpe}_{\text{surv}} = \frac{15{,}67\% - 10{,}00\%}{3{,}62\%} = \mathbf{+1{,}57} \quad \text{(parece um fundo estrelar de elite!)}$$
>
> **Passo 2 — Retorno Anual da Carteira Completa (*Point-in-Time* Real, Incluindo `E` até a Deslistagem):**
> No Ano 1 e no Ano 2, os 5 ativos estão na carteira ($20\%$ de peso cada); no Ano 3, após a deslistagem de `E`, o capital remanescente é alocado nos 4 sobreviventes:
> - **Ano 1:** $\bar{R}_1^{\text{real}} = \frac{18 + 22 + 14 + 16 + 5}{5} = \mathbf{+15{,}00\%}$
> - **Ano 2:** $\bar{R}_2^{\text{real}} = \frac{12 + 8 + 16 + 10 - 90}{5} = \frac{-44}{5} = \mathbf{-8{,}80\%}$
> - **Ano 3:** $\bar{R}_3^{\text{real}} = \frac{20 + 16 + 22 + 14}{4} = \mathbf{+18{,}00\%}$
> - Média aritmética anual: $\mu_{\text{real}} = \frac{15{,}00 - 8{,}80 + 18{,}00}{3} = \mathbf{8{,}07\%\text{ a.a.}}$ *(abaixo do CDI!)*
> - Desvio-padrão amostral ($n-1 = 2$):
>   $$s_{\text{real}} = \sqrt{\frac{(15{,}00 - 8{,}07)^2 + (-8{,}80 - 8{,}07)^2 + (18{,}00 - 8{,}07)^2}{2}} = \sqrt{\frac{48{,}02 + 284{,}60 + 98{,}60}{2}} = \mathbf{14{,}68\%\text{ a.a.}}$$
> - **Índice de Sharpe Verdadeiro (*Point-in-Time*):**
>   $$\text{Sharpe}_{\text{real}} = \frac{8{,}07\% - 10{,}00\%}{14{,}68\%} = \mathbf{-0{,}13} \quad \text{(estratégia que destrói valor frente ao CDI!)}$$
>
> **Lição Quantitativa Devastadora:** O *Survivorship Bias* golpeia o Índice de Sharpe **duas vezes simultaneamente**: (i) infla o numerador (excesso de retorno salta de $-1{,}93\%$ para $+5{,}67\%$, viés de $+7{,}60$ p.p./ano) **e** (ii) comprime drasticamente o denominador (volatilidade cai artificialmente de $14{,}68\%$ para $3{,}62\%$, escondendo $75\%$ do risco real de cauda!). Uma estratégia medíocre com Sharpe real de $-0{,}13$ traveste-se de "máquina de alfa" com Sharpe de $+1{,}57$ apenas porque a base de dados esqueceu uma única empresa falida!

### 6.5.2 Viés de Antecipação (*Look-Ahead Bias*) e Vazamento de Dados (*Data Leakage*)

O ***Look-Ahead Bias*** (viés de antecipação ou vazamento temporal) ocorre sempre que uma decisão, sinal ou transformação estatística no instante $t$ incorpora — direta ou indiretamente — qualquer informação que só pertence ao conjunto $\mathcal{F}_{t + \Delta}$ ($\Delta > 0$). Além das revisões macroeconômicas e atrasos de balanços DFP/10-K já formalizados na Seção 6.2.3, existem **duas formas silenciosas e ubíquas de *Data Leakage*** em pipelines de Python que enganam até analistas experientes:

1. **Normalização, Padronização ou PCA na Amostra Inteira (*Full-Sample Scaling*):** Executar `StandardScaler().fit_transform(X)` ou calcular o Z-score $z_t = \frac{x_t - \bar{x}_{1:T}}{s_{1:T}}$ usando a média e o desvio-padrão de **todo o histórico** $[1, T]$ injeta conhecimento do futuro (por exemplo, o crash de 2020 ou o pico de juros de 2025) nas observações de 2016! Em séries temporais, toda normalização deve ser **estritamente expansiva ou deslizante causal** (*rolling/expanding fit* usando apenas $[t - W + 1, t]$) ou ajustada exclusivamente dentro de cada janela de treino (*train fold*) em validação cruzada purgada (*Purged Cross-Validation*, como aprofundaremos no Capítulo 8 com López de Prado).
2. **Imputação Retroativa (`bfill` — *Backward Fill*) ou Interpolação Linear Bilateral:** Preencher um pregão faltante na quarta-feira usando a cotação da quinta-feira (`df.bfill()`) ou a média entre terça e quinta (`df.interpolate()`) faz o algoritmo conhecer na quarta-feira o movimento de preço da quinta-feira. Como veremos na Seção 6.5.4, em engenharia financeira **`bfill` é crime informacional**.

### 6.5.3 Engenharia Matemática de *Corporate Actions* (Splits, Grupamentos, Bonificações e Dividendos)

Preços brutos coletados diretamente de bolsas (*raw close*) são economicamente descontínuos ao longo do tempo devido a **eventos corporativos (*Corporate Actions*)**:
- **Desdobramento (*Stock Split* $k:1$):** Cada 1 ação antiga se transforma em $k$ ações novas (ex.: 2:1 ou 4:1). Na data-ex ($\tau$), o preço de tela cai mecanicamente para $P_\tau \approx P_{\tau-1}/k$, embora a riqueza do acionista não tenha mudado um centavo.
- **Grupamento (*Reverse Split* $1:m$):** Cada $m$ ações são agrupadas em 1 (equivalente a $k = 1/m$, ex.: grupamento 10:1 da Oi ou Americanas multiplica o preço de tela por $10\times$).
- **Bonificação em Ações ($b\%$):** Distribuição gratuita de novas ações por capitalização de reservas, equivalente a um *split* com fator $k = 1 + b$.
- **Dividendos e Juros sobre Capital Próprio (JCP):** Na data-ex ($\tau$), o valor distribuído $D$ (em reais por ação) é descontado automaticamente do preço de abertura na bolsa: $P_\tau^{\text{ex}} \approx P_{\tau-1}^{\text{com}} - D$.

Como construir uma série histórica contínua de **Retorno Total Ajustado (*Total Return Adjusted Close*)**? Um erro clássico de iniciantes é aplicar um **ajuste aditivo** (subtrair $D$ de todos os preços passados: $P_t - D$). O ajuste aditivo é matematicamente **errado** por duas razões: (i) para empresas pagadoras recorrentes de dividendos ao longo de 15 anos, a soma acumulada dos dividendos excede o preço histórico inicial, gerando **preços ajustados negativos** (um absurdo econômico!); e (ii) distorce o retorno percentual histórico.

A solução canônica internacional (adotada pelo **CRSP**, **Bloomberg**, **Refinitiv** e **B3**) é o **Ajuste Multiplicativo Retroativo**, caminhando de trás para frente a partir da data mais recente $T$ (onde $F_T = 1$, preservando o preço atual igual ao de tela). Para cada pregão $t < T$, o fator de ajuste acumulado $F_t$ incorpora todos os eventos corporativos cuja data-ex $\tau$ ocorreu estritamente *após* $t$:

$$F_t = \prod_{j \,:\, \tau_j^{\text{split}} > t} \left(\frac{1}{k_j}\right) \;\cdot\; \prod_{m \,:\, \tau_m^{\text{div}} > t} \left(\frac{P_{\tau_m - 1}^{\text{raw}} - D_m}{P_{\tau_m - 1}^{\text{raw}}}\right), \qquad P_t^{\text{adj}} = P_t^{\text{raw}} \cdot F_t \qquad \big(k_j > 0,\; 0 \le D_m < P_{\tau_m - 1}^{\text{raw}}\big)$$

Verifique a elegância exata dessa fórmula no dia-ex de um dividendo $\tau_m$ (convenção de **reinvestimento na abertura ex-data**, adotada por B3 e Bloomberg): o retorno total entre $\tau_m - 1$ e $\tau_m$ calculado sobre a série ajustada é:

$$1 + R_{\tau_m}^{\text{total}} = \frac{P_{\tau_m}^{\text{adj}}}{P_{\tau_m - 1}^{\text{adj}}} = \frac{P_{\tau_m}^{\text{raw}} \cdot F_{\tau_m}}{P_{\tau_m - 1}^{\text{raw}} \cdot F_{\tau_m} \cdot \left(\frac{P_{\tau_m - 1}^{\text{raw}} - D_m}{P_{\tau_m - 1}^{\text{raw}}}\right)} = \frac{P_{\tau_m}^{\text{raw}}}{P_{\tau_m - 1}^{\text{raw}} - D_m}$$

e preserva rigorosamente a positividade ($P_t^{\text{adj}} > 0$ sempre) e a continuidade dos retornos logarítmicos! *(No Teorema 6.2 do Apêndice Matemático, demonstramos formalmente por indução retroativa tanto esta convenção de reinvestimento na abertura ex-data quanto a convenção alternativa CRSP de reinvestimento no fechamento ex-data — cujo fator exato $\frac{P_t}{k_t P_t + D_t}$ reproduz exatamente $\frac{k_t P_t + D_t}{P_{t-1}} - 1$ —, conciliando analiticamente a diferença de segunda ordem entre ambas.)* Uma regra operacional vital na Camada Silver: **jamais descarte o `raw_close`**. Mantenha sempre `raw_close`, `adj_close` e `cum_adj_factor` lado a lado — pois `adj_close` é usado para calcular retornos, volatilidade e *drawdowns*, enquanto `raw_close` é indispensável para estimar custos de liquidez, *tick size* real da época, filtros de *penny stocks* e margens de opções históricas.

> #### Exemplo Resolvido em Detalhe 6.4 — Ajuste Multiplicativo Retroativo de *Corporate Actions* (Dividendo de R\$ 2,00 + *Split* 2:1)
>
> Acompanhe a trajetória real de 6 pregões consecutivos da ação `FINA3`, submetida a dois eventos corporativos clássicos:
> - **No Pregão $D_3$ (data-ex de dividendo):** A empresa paga **dividendo em dinheiro de $D = \text{R\$ } 2{,}00$ por ação**. No fechamento anterior ($D_2$, data-com), a ação fechou a $P_2^{\text{raw}} = \text{R\$ } 40{,}00$. Na abertura ex-data de $D_3$, o preço de referência ajusta-se ex-dividendo para $40{,}00 - 2{,}00 = \text{R\$ } 38{,}00$, e o papel sobe $+5{,}00\%$ no pregão fechando a $P_3^{\text{raw}} = 38{,}00 \times 1{,}05 = \text{R\$ } 39{,}90$.
> - **No Pregão $D_5$ (data-ex de *split* 2:1):** Cada 1 ação antiga divide-se em $k = 2$ ações novas. No fechamento anterior ($D_4$), a ação fechou a $P_4^{\text{raw}} = \text{R\$ } 42{,}00$. Na abertura ex-split de $D_5$, o preço teórico cai pela metade para R\$ $21{,}00$, e o papel sobe $+2{,}00\%$ no pregão fechando a $P_5^{\text{raw}} = 21{,}00 \times 1{,}02 = \text{R\$ } 21{,}42$.
>
> **Passo 1 — Cálculo Retroativo dos Fatores Multiplicativos ($t = 6 \to 1$):**
> Começamos no último pregão ($D_6$) com $F_6 = 1{,}000000$ e caminhamos **para trás no tempo**, multiplicando pelo fator do evento sempre que atravessamos uma data-ex:
> - **De $D_6$ para $D_5$:** Nenhum evento em $D_6 \implies F_5 = F_6 = \mathbf{1{,}000000}$.
> - **Atravessando o *split* 2:1 em $D_5$ (para $D_4$ e $D_3$):** Fator do *split* $= \frac{1}{k} = \frac{1}{2} = 0{,}500000$. Logo:
>   $$F_4 = F_3 = 1{,}000000 \times 0{,}500000 = \mathbf{0{,}500000}$$
> - **Atravessando o dividendo de R\$ 2,00 em $D_3$ (para $D_2$ e $D_1$):** Fator do dividendo (convenção B3/Bloomberg de reinvestimento na abertura ex-data) $= \frac{P_2^{\text{raw}} - D}{P_2^{\text{raw}}} = \frac{40{,}00 - 2{,}00}{40{,}00} = \frac{38{,}00}{40{,}00} = 0{,}950000$. Multiplicando pelo fator acumulado até então:
>   $$F_2 = F_1 = 0{,}500000 \times 0{,}950000 = \mathbf{0{,}475000}$$
>
> **Passo 2 — Tabela Dia a Dia Completa (Preço Bruto vs. Preço Ajustado e Retornos):**
>
> | Pregão | Evento na Data-Ex | `raw_close` (R\$) | Fator Acumulado $F_t$ | `adj_close` ($P_t^{\text{raw}} \cdot F_t$) | Retorno Ingênuo (Bruto) | **Retorno Total Real (Ajustado)** |
> | :---: | :--- | :---: | :---: | :---: | :---: | :---: |
> | $D_1$ | — | `38.00` | `0.475000` | **`18.0500`** | — | — |
> | $D_2$ | Data-com dividendo | `40.00` | `0.475000` | **`19.0000`** | $+5{,}26\%$ | **`+5.26%`** |
> | $D_3$ | **Ex-Dividendo R\$ 2,00** | `39.90` | `0.500000` | **`19.9500`** | $-0{,}25\%$ *(erro!)* | **`+5.00%`** |
> | $D_4$ | Data-com *split* 2:1 | `42.00` | `0.500000` | **`21.0000`** | $+5{,}26\%$ | **`+5.26%`** |
> | $D_5$ | **Ex-Split 2:1** | `21.42` | `1.000000` | **`21.4200`** | **`-49.00%`** *(catástrofe falsa!)* | **`+2.00%`** |
> | $D_6$ | — | `22.00` | `1.000000` | **`22.0000`** | $+2{,}71\%$ | **`+2.71%`** |
>
> **Passo 3 — Prova Contábil de Carteira Real (1 Ação Comprada em $D_1$ com Reinvestimento):**
> Acompanhe um investidor real que compra exatamente **1 ação** em $D_1$ gastando **R\$ $38{,}00$**:
> 1. No fechamento de $D_2$, possui 1 ação valendo R\$ $40{,}00$.
> 2. Na abertura ex-data de $D_3$, recebe R\$ $2{,}00$ em dinheiro e **reinveste na abertura ex-data a R\$ $38{,}00$**, comprando $\frac{2{,}00}{38{,}00} = 0{,}0526316$ ações adicionais. Passa a deter **$1{,}0526316$ ações**.
> 3. Na abertura de $D_5$, o *split* 2:1 dobra sua quantidade de ações para $2 \times 1{,}0526316 = \mathbf{2{,}1052632\text{ ações}}$.
> 4. No fechamento de $D_6$ ($P_6^{\text{raw}} = \text{R\$ } 22{,}00$), sua riqueza final é:
>    $$W_6 = 2{,}1052632 \times \text{R\$ } 22{,}00 = \text{R\$ } 46{,}3158 \implies R_{1 \to 6}^{\text{carteira}} = \frac{46{,}3158}{38{,}00} - 1 = \mathbf{+21{,}8837\%}$$
> 5. Agora confira a razão direta na nossa série ajustada:
>    $$\frac{P_6^{\text{adj}}}{P_1^{\text{adj}}} - 1 = \frac{22{,}0000}{18{,}0500} - 1 = \mathbf{+21{,}8837\%}$$
> **Identidade exata até a última casa decimal!** Enquanto o preço bruto mostrava uma perda ilusória de $\frac{22{,}00}{38{,}00} - 1 = -42{,}11\%$ e uma queda falsa de $-49{,}00\%$ no *split* (que dispararia *stop-loss* falsos e destruiria o cálculo de VaR e GARCH), a série multiplicativa ajustada reproduz fielmente o retorno econômico total!
>
> **Nota Brasileira (JCP vs. Dividendo):** No Brasil, Juros sobre Capital Próprio (JCP) sofrem retenção de $15\%$ de IR na fonte para pessoa física/fundos não isentos. Provedores de dados (Economatica, B3, Bloomberg) diferem se ajustam JCP pelo valor **bruto** ou **líquido** ($0{,}85 \times \text{JCP}$). Sempre documente e padronize a convenção líquida ou bruta na camada Silver para evitar divergência de até $15\text{–}30\text{ bps/ano}$ contra o *benchmark*!

### 6.5.4 Alinhamento de Calendários, Convenções de Dias, Fusos Horários e *Missing Values*

Modelos macro-financeiros globais combinam rotineiramente séries com relógios incompatíveis:
- **Calendários de Feriados Assimétricos:** A B3 e o mercado de juros brasileiro operam sob o **calendário de dias úteis ANBIMA ($252$ dias úteis/ano)**, com feriados nacionais (Carnaval, Tiradentes, Consciência Negra) em que a NYSE está aberta; reciprocamente, no *Thanksgiving* ou *Independence Day*, a B3 opera normalmente enquanto os *Treasuries* e o S&P 500 estão fechados.
- **Convenções de Contagem de Dias (*Day-Count Conventions*):** Renda fixa brasileira usa majoritariamente `BUS/252` (taxa exponencial em dias úteis); títulos do Tesouro Americano usam `ACT/ACT`; *swaps* e eurobonds corporativos usam `30/360` ou `ACT/360`. Misturar taxas `BUS/252` com `ACT/365` sem conversão gera erros sistemáticos de precificação e *hedge*.
- **Fusos Horários (*Timezones*):** Armazene **todos os *timestamps* internos em UTC (ISO 8601: `YYYY-MM-DDTHH:MM:SSZ`)** na Camada Bronze e Silver, convertendo para `America/Sao_Paulo` ou `America/New_York` apenas na camada de apresentação. Atenção especial ao fechamento assíncrono de mercados globais: às 17h de São Paulo, a bolsa de Tóquio (TSE) já fechou há 14 horas! Correlacionar retornos diários da B3 e da Bolsa de Tóquio na mesma data calendário sem defasar fuso horário gera falsas correlações ou sinais não negociáveis (*nonsynchronous trading bias*).

**Protocolo Rigoroso para *Missing Values*:**
1. **`bfill` (preenchimento com dado futuro) é estritamente proibido** em qualquer pipeline financeiro — introduz *Look-Ahead Bias* imediato.
2. **`ffill` (*Forward Fill*) limitado (*bounded ffill*):** Aceitável apenas para falhas curtas de *feed* ou alinhamento de feriado estrangeiro (ex.: limite máximo de $1$ a $2$ dias úteis), **sempre acompanhado de uma flag booleana explícita `is_imputed_ffill = 1`**. Jamais faça `ffill` ilimitado sobre um ativo que parou de negociar por suspensão ou falência — isso produzirá meses de retorno artificialmente igual a $0{,}00\%$, derrubando falsamente a volatilidade e o VaR do ativo!
3. **Diferenciar *Missing* de Zero:** Um volume de negociação `NULL` (falha de coleta) não significa liquidez zero; um dividendo `NULL` em tabela de proventos geralmente significa zero, mas um lucro líquido `NULL` em balanço significa ausência de reporte.

### 6.5.5 *Data Contracts*, Detecção Robusta de Outliers (MAD) e Orquestração Moderna

#### Detecção de Outliers: Por Que o Z-Score Clássico Falha e Como o *Modified Z-Score* (MAD) Resolve
Feeds de mercado contêm rotineiramente erros operacionais (*bad ticks*, erros de casa decimal multiplicando o preço por $10\times$ ou $0{,}1\times$, quedas falsas de $-50\%$ que revertem no minuto seguinte). A abordagem ingênua usa o Z-Score gaussiano clássico $Z_i = \frac{x_i - \bar{x}}{s}$. Contudo, média ($\bar{x}$) e desvio-padrão ($s$) possuem **ponto de ruptura igual a $0\%$**: um único erro de casa decimal $10\times$ infla gigantescamente $\bar{x}$ e $s$, mascarando outros outliers menores (*masking effect*)!

A estatística robusta (Iglewicz & Hoaglin, 1993) substitui média e desvio-padrão pela **mediana ($\tilde{x}$)** e pelo **Desvio Absoluto Mediano (MAD — *Median Absolute Deviation*)**, que possuem ponto de ruptura máximo de $50\%$:

$$\text{MAD} = \operatorname{mediana}\!\left(|x_i - \tilde{x}|\right), \qquad M_i = \frac{0{,}6745 \cdot (x_i - \tilde{x})}{\text{MAD}} \qquad (\text{para } \text{MAD} > 0)$$

onde a constante $0{,}6745 \approx \Phi^{-1}(0{,}75)$ garante que $\text{MAD} / \Phi^{-1}(0{,}75)$ seja um estimador consistente do desvio-padrão $\sigma$ sob distribuição normal (caso $\text{MAD} = 0$, o que ocorre em ativos ilíquidos com mais de $50\%$ de retornos exatamente nulos, substitui-se o denominador por $1{,}2533 \cdot \text{MeanAD} = \sqrt{\pi/2}\,\frac{1}{n}\sum |x_i - \tilde{x}|$, conforme Iglewicz & Hoaglin, 1993). Em séries financeiras, aplicamos o *Modified Z-Score* sobre os **retornos logarítmicos diários** $r_t = \ln(P_t / P_{t-1})$ — **excluindo explicitamente datas-ex de *splits* conhecidas** — e sinalizamos valores com $|M_i| > 8\text{ a }10$ para a **tabela de quarentena (`dq_quarantine`)**. No projeto prático deste capítulo, o erro *fat-finger* $10\times$ dispara um alarmante $M_i = +163{,}78$ e a queda falsa de $-46\%$ dispara $M_i = -45{,}37$, sendo ambos isolados com precisão cirúrgica!

> #### Exemplo Resolvido em Detalhe 6.5 — Por Que o Z-Score Clássico Falha no *Masking Effect* e Como o *Modified Z-Score* (MAD) Salva o Pipeline
>
> Considere uma janela de $n = 9$ retornos percentuais diários de uma ação líquida onde o 9º pregão recebeu um erro de *feed* (*fat-finger* de casa decimal) registrando $+85{,}0\%$:
> $$\mathbf{r} = \{-1{,}2\%,\; -0{,}8\%,\; -0{,}3\%,\; +0{,}1\%,\; +0{,}4\%,\; +0{,}6\%,\; +0{,}9\%,\; +1{,}3\%,\; \mathbf{+85{,}0\%}\}$$
>
> **1. Tentativa Ingênua — Z-Score Clássico (Limiar $|Z| > 3{,}0$):**
> - Média contaminada: $\bar{r} = \frac{-1{,}2 - 0{,}8 - 0{,}3 + 0{,}1 + 0{,}4 + 0{,}6 + 0{,}9 + 1{,}3 + 85{,}0}{9} = \frac{86{,}0}{9} = \mathbf{+9{,}56\%}$ *(um único erro puxou a média diária de $+0{,}12\%$ para $+9{,}56\%$!)*
> - Desvio-padrão amostral contaminado ($n-1=8$):
>   $$s = \sqrt{\frac{\sum_{i=1}^9 (r_i - 9{,}56)^2}{8}} = \sqrt{\frac{6.410{,}66}{8}} = \mathbf{28{,}31\%}$$
> - Z-Score do erro absurdo de $+85{,}0\%$:
>   $$Z_9 = \frac{85{,}0 - 9{,}56}{28{,}31} = \mathbf{+2{,}66} \quad \mathbf{(< 3{,}0\text{ — NÃO DETECTADO!})}$$
> **Patologia do *Masking Effect*:** Em amostras pequenas ou janelas móveis curtas (ex.: janela de 9–10 pregões), a desigualdade de Samuelson garante que $|Z_i| \le \frac{n-1}{\sqrt{n}} = \frac{8}{3} = 2{,}67$ para **qualquer** valor — mesmo que o erro fosse $+10.000.000\%$! O outlier inflou tanto a própria média e o próprio desvio-padrão que se tornou matematicamente **invisível** ao corte $|Z| > 3{,}0$!
>
> **2. Solução Robusta — *Modified Z-Score* (MAD) Passo a Passo:**
> - **Passo A (Mediana $\tilde{r}$):** A lista já está ordenada; o $5^\circ$ elemento de 9 é $\tilde{r} = \mathbf{+0{,}4\%}$ (totalmente imune ao $+85{,}0\%$!).
> - **Passo B (Desvios Absolutos $|r_i - \tilde{r}|$):**
>   $$\{1{,}6;\; 1{,}2;\; 0{,}7;\; 0{,}3;\; 0{,}0;\; 0{,}2;\; 0{,}5;\; 0{,}9;\; 84{,}6\}$$
> - **Passo C (Ordenar os Desvios e Tomar a Mediana = MAD):**
>   $$\{0{,}0;\; 0{,}2;\; 0{,}3;\; 0{,}5;\; \mathbf{0{,}7};\; 0{,}9;\; 1{,}2;\; 1{,}6;\; 84{,}6\} \implies \text{MAD} = \mathbf{0{,}7\%}$$
> - **Passo D (*Modified Z-Score* $M_i = \frac{0{,}6745 \cdot (r_i - 0{,}4)}{0{,}7}$):**
>   - Para o maior retorno legítimo ($+1{,}3\%$): $M_8 = \frac{0{,}6745 \times (1{,}3 - 0{,}4)}{0{,}7} = \mathbf{+0{,}87}$ *(absolutamente normal)*.
>   - Para o erro *fat-finger* ($+85{,}0\%$): $M_9 = \frac{0{,}6745 \times (85{,}0 - 0{,}4)}{0{,}7} = \mathbf{+81{,}52} \gg 10{,}0$ *(capturado com margem esmagadora e enviado imediatamente para `dq_quarantine`!)*.

#### *Data Contracts*, Linhagem e Orquestração de Pipelines
Inspirados pela engenharia de software distribuída (Chad Sanderson / Andrew Jones), ***Data Contracts*** são acordos formais, executáveis em código e testados automaticamente na fronteira entre camadas (Bronze $\rightarrow$ Silver $\rightarrow$ Gold). Um *Data Contract* financeiro especifica:
- **Contrato de Esquema:** nomes de colunas, tipos estritos (`Decimal`, `DATE` ISO), nulabilidade (`NOT NULL`) e restrições de domínio (`price > 0`, `volume >= 0`).
- **Contrato Semântico e Bi-Temporal:** invariante causal `available_date >= reference_date`, unicidade da chave primária, continuidade pós-ajuste (ex.: nenhum retorno ajustado diário $> 15\%$ sem alerta de evento corporativo).
- **Contrato de SLA e Frescor (*Freshness*):** ex.: *"A tabela `gold_macro_monthly` deve ser atualizada em até 30 minutos após a divulgação do IPCA às 09h00 pelo IBGE"*.
- **Política de Quarentena (*Dead-Letter Queue*):** quando uma anomalia viola um contrato, o pipeline **não silencia o erro nem corrompe a camada Silver**; o registro defeituoso é desviado para `dq_quarantine` com `bronze_id`, regra violada e métrica diagnóstica, permitindo auditoria humana e rastreabilidade completa (**Linhagem / *OpenLineage***).

Por fim, em produção corporativa, pipelines não são disparados manualmente no computador de um analista. São modelados como **Grafos Acíclicos Direcionados (DAGs)** e agendados por orquestradores modernos:
- **Cron / Systemd Timers:** Excelentes para pipelines enxutos, autocontidos e determinísticos em servidores dedicados.
- **Apache Airflow:** Padrão consolidado em grandes bancos e corporações para orquestração agendada baseada em DAGs Python.
- **Prefect e Dagster:** Nova geração (*data-aware orchestration*) com forte tipagem, observabilidade nativa, *asset lineage* (no Dagster, o grafo modela diretamente ativos de dados como `silver_market_clean` $\rightarrow$ `gold_equity_analytics`), *retries* granulares e integração fluida com **dbt**, DuckDB e bibliotecas de validação como *Great Expectations* ou *Pandera*.

### 6.5.6 Stack Moderno de Engenharia de Dados Financeiros (2025–2026): Lakehouse (Apache Iceberg), DuckDB/Polars, Streaming Event-Driven, Feature Stores Bi-Temporais e Observabilidade de Data Drift (PSI e KS)

Entre 2023 e 2026, a engenharia de dados em bancos globais, fundos quantitativos e grandes tesourarias passou por uma mudança arquitetural silenciosa e profunda. O antigo dilema entre *"Data Warehouses proprietários caríssimos"* e *"Data Lakes de arquivos Parquet soltos sem transações nem governança"* foi resolvido pela consolidação do **Modern Financial Data Stack**, estruturado sobre cinco pilares de produção.

#### 1. Modern Lakehouse com Apache Iceberg (e Delta Lake): ACID, *Time-Travel* Nativo e *Schema Evolution*
Um diretório de arquivos Parquet no S3 ou GCS, por si só, não é um banco de dados: se um processo de escrita falha no meio da atualização diária, leitores enxergam partições corrompidas; se dois pipelines gravam simultaneamente, ocorre condição de corrida; e renomear ou alterar o tipo de uma coluna quebra dezenas de modelos *downstream*.

Os ***Open Table Formats*** — liderados pelo **Apache Iceberg** (adotado como padrão aberto transversal por Snowflake, BigQuery, AWS Athena, Databricks, Spark, DuckDB e Polars) e pelo **Delta Lake** — adicionam uma camada transacional de metadados imutáveis sobre arquivos Parquet comuns, entregando quatro superpoderes vitais para finanças:

1. **Transações ACID com Isolamento *Snapshot*:** Toda atualização (Bronze $\rightarrow$ Silver $\rightarrow$ Gold) cria atomicamente um novo *snapshot* imutável na árvore de manifestos. Modelos de risco ou mesas de *trading* nunca leem tabelas pela metade durante cargas noturnas ou intradiárias.
2. ***Time-Travel* Nativo Anti-*Look-Ahead Bias*:** Como cada *snapshot* histórico é preservado (até a janela de retenção configurada), o cientista de dados ou o auditor regulatório (CVM/SEC/BCB) pode consultar a tabela **exatamente como ela existia em qualquer instante passado** (`VERSION AS OF` ou `TIMESTAMP AS OF`). Combinado com a modelagem bi-temporal (`reference_date`, `available_date`), o *time-travel* garante reprodutibilidade bit a bit de qualquer *backtest* ou cálculo de capital de Basileia III realizado meses ou anos antes.
3. **Evolução Segura de Schema (*Schema Evolution* por ID de Coluna):** Diferentemente de arquivos CSV ou tabelas Hive frágeis que identificam colunas por nome ou posição, o Iceberg atribui um **ID inteiro imutável** a cada coluna. Adicionar uma coluna opcional (`esg_score_msci DOUBLE NULL`) ou promover um tipo com alargamento seguro (`DECIMAL(18,4)` $\rightarrow$ `DECIMAL(28,6)`) ocorre instantaneamente nos metadados sem reescrever terabytes de histórico — enquanto um *Schema Guard* bloqueia automaticamente quebras perigosas (*breaking changes*), como remoção de `available_date` ou estreitamento de precisão (`DECIMAL(18,4)` $\rightarrow$ `FLOAT32`).
4. **Particionamento Oculto (*Hidden Partitioning*):** Evita que analistas precisem lembrar manualmente colunas físicas de partição (`year=2025/month=11`) nas cláusulas `WHERE`; o próprio motor deriva a poda de partições a partir de `reference_date`.

#### 2. Execução Colunar Vetorizada: DuckDB e Polars Superando os Gargalos do Pandas
Durante mais de uma década, o **Pandas** foi o sinônimo de análise tabular em Python. Contudo, sua arquitetura original (dependente de execução *single-threaded*, cópias ansiosas de memória *eager evaluation* e alto consumo de RAM — frequentemente $5\times$ a $10\times$ o tamanho do arquivo em disco) cria gargalos severos em dados financeiros modernos (livros de ofertas, microdados da CVM/RAIS, backtests multiativos com 50 milhões de linhas).

Em 2025–2026, o padrão de alta performance *in-process* (sem a complexidade operacional de manter clusters Spark/Hadoop para conjuntos de 1 GB a 500 GB) consolidou-se na dupla **DuckDB + Polars**, ambos fundamentados no formato de memória colunar **Apache Arrow** (intercâmbio *zero-copy* entre Python, SQL e C++/Rust):

- **DuckDB:** Motor SQL OLAP embutido (o "SQLite da era analítica"), com execução colunar vetorizada usando instruções SIMD da CPU, paralelismo automático em todos os núcleos, leitura direta de arquivos Parquet e tabelas **Apache Iceberg** em nuvem (S3/HTTP) e suporte nativo de altíssima velocidade ao operador **`ASOF JOIN`** (que alinha séries financeiras assíncronas e dados bi-temporais em milissegundos).
- **Polars:** Biblioteca de *DataFrames* escrita em **Rust** com API expressiva em Python. Diferentemente do Pandas, o Polars suporta **avaliação preguiçosa (*LazyFrame*)**: antes de executar qualquer cálculo, seu otimizador lógico reescreve o plano de consulta aplicando *predicate pushdown*, *projection pushdown* e execução em *streaming* fora da memória (*out-of-core*), acelerando entre **$10\times$ e $50\times$** agregações temporais, janelas móveis e junções *ASOF* em comparação ao Pandas tradicional.

Veja abaixo um padrão real de produção integrando **DuckDB + Apache Iceberg *Time-Travel* + `ASOF JOIN` Bi-Temporal** em menos de 25 linhas de SQL declarativo:

```sql
-- Exemplo Real (2025–2026): Consulta Reprodutível DuckDB + Iceberg Time-Travel + ASOF JOIN
-- Reconstitui exatamente o estado do Lakehouse na data do Comitê de Risco (2025-04-30)
-- sem Look-Ahead Bias, unindo cotações ajustadas aos balanços CVM já protocolados.

INSTALL iceberg;
LOAD iceberg;

WITH prices_asof AS (
    SELECT ticker, reference_date AS trade_date, adj_close
    FROM iceberg_scan('s3://fin-lakehouse/silver/market_clean',
                      version => '2025-04-30T21:00:00Z')  -- <-- Time-Travel ACID!
    WHERE reference_date BETWEEN DATE '2024-01-01' AND DATE '2025-04-30'
),
fundamentals_asof AS (
    SELECT ticker, reference_date AS fiscal_end, available_date AS cvm_filed_at, eps_ltm_brl
    FROM iceberg_scan('s3://fin-lakehouse/silver/fundamentals_bitemporal',
                      version => '2025-04-30T21:00:00Z')
    WHERE metric_code = 'EPS_LTM_BRL'
)
SELECT
    p.ticker,
    p.trade_date,
    p.adj_close,
    f.fiscal_end,
    f.cvm_filed_at,
    f.eps_ltm_brl,
    ROUND(p.adj_close / f.eps_ltm_brl, 2) AS pe_ratio_pit
FROM prices_asof p
ASOF JOIN fundamentals_asof f
  ON p.ticker = f.ticker
 AND p.trade_date >= f.cvm_filed_at   -- <-- Barreira causal nativa em tempo O(N log M)!
ORDER BY p.ticker, p.trade_date;
```

#### 3. Feature Stores Bi-Temporais e Eliminação do *Training-Serving Skew*
À medida que modelos de crédito, fraude e *trading* entram em produção, surge um defeito sutil e devastador chamado ***Training-Serving Skew***: a equipe de pesquisa calcula a volatilidade EWMA ou o comprometimento de renda em Python/SQL de uma forma no conjunto histórico de treinamento, enquanto a equipe de engenharia reimplementa a mesma variável em Java/Go na API de produção com uma diferença mínima de janela ou tratamento de nulos — invalidando silenciosamente o modelo.

Uma ***Feature Store* Bi-Temporal** (ex.: Feast, Tecton, Hopsworks ou camada governada sobre Iceberg + Redis) elimina essa divergência centralizando a definição declarativa das variáveis em um único catálogo que alimenta dois motores sincronizados:
- ***Offline Store* (Apache Iceberg / Parquet):** Otimizado para gerar matrizes de treinamento históricas usando *Point-in-Time ASOF Joins* (`available_date <= event_timestamp`), impedindo *data leakage*.
- ***Online Store* (Redis / DynamoDB / Dragonfly):** Armazena apenas o vetor mais recente de *features* por entidade (cliente, CNPJ, ativo) para inferência em tempo real com latência $p99 < 5\text{ ms}$.

#### 4. Streaming Financeiro *Event-Driven* (Apache Kafka / Redpanda)
Pipelines em lote (*batch* D+1) atendem perfeitamente balanços trimestrais e séries macroeconômicas mensais, mas são inadequados para **risco intradiário de tesouraria, prevenção a fraudes no Pix (decisão em $<100\text{ ms}$), monitoramento de limites de crédito em tempo real e consumo de livros de ofertas (B3 UMDF / FIX)**.

A arquitetura ***Event-Driven*** baseada em *logs* distribuídos imutáveis (**Apache Kafka** ou **Redpanda**, combinados com motores de processamento contínuo como **Apache Flink**) resolve esse desafio segundo três princípios fundamentais (Kleppmann):
1. **Desacoplamento Produtor–Consumidor:** Um evento de mercado ou transação Pix é publicado uma única vez em um tópico particionado (ex.: `b3.trades.equities` ou `pix.transactions.settled`), podendo ser consumido independentemente pelo motor antifraude, pelo calculador de exposição de crédito e pelo gravador da Camada Bronze no Iceberg.
2. ***Event Time* versus *Processing Time* e *Watermarks*:** Em redes financeiras, pacotes sofrem atraso (*network jitter*). Agregações em janela (ex.: VWAP de 1 minuto ou contagem de transferências suspeitas em 5 minutos) devem sempre usar o ***Event Time*** (carimbo da bolsa/SPI), aplicando *watermarks* explícitas para lidar com eventos atrasados sem distorcer janelas fechadas.
3. **Semântica *Exactly-Once* e Idempotência:** Chaves de idempotência transacionais garantem que reentregas de rede nunca dupliquem liquidações financeiras nem inflem contadores de risco.

#### 5. Observabilidade de Dados & *Data Drift*: PSI (*Population Stability Index*) e Teste de Kolmogorov-Smirnov (KS)
Contratos de schema e testes de nulidade protegem contra erros sintáticos, mas **não protegem contra mudanças econômicas estruturais nos dados**. Um *feed* de *spreads* de crédito ou volatilidade pode chegar sem um único valor nulo ou outlier *fat-finger* e, ainda assim, ter migrado para um regime completamente distinto daquele em que os modelos de risco e precificação foram calibrados (*Covariate Shift / Data Drift*).

A observabilidade quantitativa moderna monitora continuamente a estabilidade distribucional das *features* da Camada Gold comparando a **janela de referência (*baseline*, $Q$)** contra a **janela de produção atual ($P$)** por meio de duas métricas complementares padrão-ouro no setor bancário e quantitativo:

1. ***Population Stability Index* (PSI):**
   Particiona-se o suporte da variável em $B$ faixas (*bins*, tipicamente decis ajustados **estritamente sobre a janela de referência**, com bordas externas em $-\infty$ e $+\infty$ para capturar extremos de produção). Sendo $Q_i$ a proporção na janela de referência e $P_i$ a proporção na janela atual (com piso numérico $\varepsilon = 10^{-4}$ e renormalização para evitar divergência logarítmica), o PSI é a divergência de Jeffreys (versão simetrizada da divergência de Kullback-Leibler):

   $$\text{PSI} = \sum_{i=1}^{B} \left(P_i - Q_i\right)\ln\!\left(\frac{P_i}{Q_i}\right) \qquad \left(P_i, Q_i > 0, \;\; \sum_{i=1}^B P_i = \sum_{i=1}^B Q_i = 1\right)$$

   As faixas canônicas de interpretação operacional em bancos e comitês de Risco de Modelo (SR 11-7) são:
   - **$\text{PSI} < 0{,}10$:** Distribuição **estável** (sem mudança material; manter modelo em operação normal).
   - **$0{,}10 \le \text{PSI} \le 0{,}25$:** Mudança **moderada** (emitir alerta de observabilidade, inspecionar causas econômicas e monitorar calibração).
   - **$\text{PSI} > 0{,}25$:** ***Drift* crítico** (mudança significativa de regime — acionar recalibração, redução de risco ou quarentena/interrupção conforme política MLOps do Capítulo 8).

   > **Nota Técnica de Cientista de Dados Sênior:** Sob a hipótese nula de distribuições idênticas ($P = Q$), o estimador empírico de PSI possui viés positivo de amostra finita aproximado por $\mathbb{E}[\widehat{\text{PSI}}_{\text{nulo}}] \approx \frac{B - 1}{n_{\text{ref}}} + \frac{B - 1}{n_{\text{atual}}}$. Portanto, usar $B = 10$ *bins* em janelas muito pequenas ($n < 100$) gera falsos alarmes artificiais; em janelas curtas, deve-se reduzir $B$ (ex.: $B = 5\text{ a }8$) ou combinar o PSI com o teste KS!

> #### Exemplo Resolvido em Detalhe 6.6 — Cálculo Passo a Passo do *Population Stability Index* (PSI) em 5 Faixas de *Spread* de Crédito
>
> Suponha que a mesa de crédito corporativo de um banco calibrava seu modelo de precificação e *scoring* sobre uma **janela *baseline* ($Q$, $n_{\text{ref}} = 2.000$ operações em 2023–2024)**, particionando o *spread* de crédito (acima do CDI, em bps) em **$B = 5$ quintis fixos** (cada faixa com exatamente $Q_i = 20{,}0\%$ da massa histórica). No trimestre atual de estresse macroeconômico (**janela de produção $P$, $n_{\text{atual}} = 1.000$ operações**), a distribuição dos novos pedidos deslocou-se fortemente para as faixas de maior risco. Vamos calcular cada termo de $\text{PSI} = \sum_{i=1}^5 (P_i - Q_i)\ln(P_i / Q_i)$:
>
> | Faixa (*Bin*) de *Spread* (bps) | *Baseline* $Q_i$ | Produção $P_i$ | $P_i - Q_i$ | Razão $P_i / Q_i$ | $\ln(P_i / Q_i)$ | Contribuição $(P_i - Q_i)\ln(P_i / Q_i)$ |
> | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
> | **Faixa 1:** $(-\infty,\; 120]$ | `0.200` | `0.080` | `-0.120` | `0.400` | `-0.9163` | **`+0.1100`** |
> | **Faixa 2:** $(120,\; 180]$ | `0.200` | `0.120` | `-0.080` | `0.600` | `-0.5108` | **`+0.0409`** |
> | **Faixa 3:** $(180,\; 260]$ | `0.200` | `0.180` | `-0.020` | `0.900` | `-0.1054` | **`+0.0021`** |
> | **Faixa 4:** $(260,\; 380]$ | `0.200` | `0.260` | `+0.060` | `1.300` | `+0.2624` | **`+0.0157`** |
> | **Faixa 5:** $(380,\; +\infty)$ | `0.200` | `0.360` | `+0.160` | `1.800` | `+0.5878` | **`+0.0940`** |
> | **TOTAL** | **`1.000`** | **`1.000`** | **`0.000`** | — | — | **$\text{PSI} = 0{,}2627$** |
>
> **Verificação e Diagnóstico Decisório:**
> 1. Observe que **toda contribuição individual $(P_i - Q_i)\ln(P_i/Q_i)$ é sempre $\ge 0$** (quando $P_i < Q_i$, ambos os fatores são negativos e o produto é positivo; quando $P_i > Q_i$, ambos são positivos!).
> 2. O viés nulo de amostra finita esperado seria apenas $\frac{5-1}{2000} + \frac{5-1}{1000} = 0{,}0060$ — mais de **43 vezes menor** que o valor observado!
> 3. Como **$\text{PSI} = 0{,}2627 > 0{,}25$ (*Drift* Crítico)**, e a tabela revela que **78% do *drift* total** ($0{,}1100 + 0{,}0940 = 0{,}2040$) concentra-se no esvaziamento da faixa *prime* (Faixa 1 caiu de 20% para 8%) e no inchaço da cauda *high-yield* (Faixa 5 saltou de 20% para 36%), o monitor de observabilidade aciona automaticamente o protocolo SR 11-7: congelar aprovação automática de limites na Faixa 5, revisar o *pricing* de perda esperada (PD/LGD) e disparar recalibração urgente do modelo!

2. **Teste de Kolmogorov-Smirnov (KS) de Duas Amostras:**
   Diferentemente do PSI, o teste KS é **100% não-paramétrico e livre da escolha arbitrária de *bins***. Define-se pela distância vertical máxima (norma do supremo $L_\infty$) entre as funções de distribuição acumulada empíricas (ECDFs) da referência $F_1(x)$ ($n_1$ observações) e da produção $F_2(x)$ ($n_2$ observações):

   $$D_{KS} = \sup_{x \in \mathbb{R}} \left|F_1(x) - F_2(x)\right|$$

   Com tamanho efetivo $n_{\text{eff}} = \frac{n_1 n_2}{n_1 + n_2}$ e estatística corrigida de Stephens $\lambda = \left(\sqrt{n_{\text{eff}}} + 0{,}12 + \frac{0{,}11}{\sqrt{n_{\text{eff}}}}\right) D_{KS}$, obtém-se diretamente o $p$-valor bilateral assintótico $p \approx 2\sum_{k=1}^{\infty} (-1)^{k-1}\exp(-2k^2\lambda^2)$. Enquanto o **KS** oferece máxima sensibilidade para detectar deslocamentos de localização ou escala com rigor inferencial ($p < 0{,}01$), o **PSI** é superior para detectar **concentração de massa nas caudas** (eventos extremos que destroem modelos de risco e crédito). Na prática de produção, ambos operam em conjunto — exatamente como implementado na nova Seção `[7]` do projeto prático deste capítulo!

---

## 6.6 Dossiês Históricos e Culturais

A história das finanças modernas comprova que grandes fortunas, vantagens competitivas duradouras, crises catastróficas e revoluções de políticas públicas nascem frequentemente não de uma nova fórmula econômica, mas de **quem controla a infraestrutura, a velocidade, a padronização e a integridade dos dados**. Os quatro dossiês a seguir ilustram as duas faces dessa moeda.

### Dossiê 6.6.1 — Michael Bloomberg e o Terminal Bloomberg (1981–presente): O Império Construído sobre Dados Estruturados de Renda Fixa

Em 1981, após a fusão da casa de renda fixa **Salomon Brothers** com a Phibro Corporation, um ex-chefe da mesa de ações recém-transferido para o departamento de sistemas de informação foi demitido com uma indenização de **US\$ 10 milhões** por sua participação societária. Seu nome era **Michael Bloomberg**. Enquanto seus antigos sócios de Wall Street enxergavam o departamento de sistemas como um "centro de custo de porão", Bloomberg havia percebido uma falha estrutural gigantesca no mercado de títulos (*bonds*): ao contrário das ações (negociadas em bolsas centralizadas), o mercado trilionário de renda fixa era opaco, fragmentado e analógico. Para calcular o *yield-to-maturity*, a *duration* ou comparar dois títulos corporativos com diferentes prazos e cupons, operadores precisavam consultar manuais impressos de tabelas financeiras, calculadoras HP-12C e telefonemas bilaterais — levando minutos ou horas em análises que escondiam enormes assimetrias de informação.

Com parte dos US\$ 10 milhões, Bloomberg fundou a *Innovative Market Systems* (posteriormente **Bloomberg L.P.**) e apostou tudo em uma tese de engenharia de dados: **integrar em um único terminal dedicado dados limpos e normalizados de renda fixa, motor analítico em tempo real (curvas de juros, *spreads*, *pricing*), notícias financeiras instantâneas e uma rede fechada de comunicação entre operadores**. Em 1982, conquistou seu primeiro cliente transformador: a **Merrill Lynch**, que encomendou 20 terminais (*Market Master*) e investiu US\$ 30 milhões por $30\%$ da companhia — capital decisivo para financiar a coleta obsessiva de prospectos de títulos municipais, corporativos e soberanos em todo o mundo.

O fosso competitivo (*moat*) criado pela Bloomberg não foi apenas *hardware* (o famoso teclado colorido com teclas dedicadas como `<GO>`, `<GOVT>`, `<CORP>`), mas **padronização de dados, qualidade obsessiva e efeito de rede**:
- A empresa empregou milhares de analistas e engenheiros exclusivamente para limpar, validar e estruturar eventos corporativos, *covenants* de debêntures, balanços e séries macroeconômicas em um esquema único e confiável (*Bloomberg Open Symbology / FIGI*).
- O sistema de mensagens instantâneas proprietário (**IB — *Instant Bloomberg***) aprisionou o ecossistema inteiro de bancos, gestoras, tesourarias e bancos centrais em uma rede onde liquidez e informação fluem juntas.
- Em quatro décadas, a companhia cresceu para mais de **350.000 assinaturas ativas de terminais** ao custo aproximado de **US\$ 28.000 a US\$ 32.000 por ano por usuário**, gerando uma receita anual estimada acima de **US\$ 12 bilhões** (detendo cerca de $33\%$ de participação do mercado global de dados e terminais financeiros, superando gigantes históricos como Reuters/LSEG e FactSet) e transformando seu fundador em um dos homens mais ricos do planeta.

> **Lição Decisória:** Em mercados complexos, o valor econômico não reside na posse bruta de arquivos públicos, mas na **curadoria, normalização, confiabilidade e redução do tempo entre dado bruto e decisão acionável**. Quem transforma caos informacional em infraestrutura confiável captura margens extraordinárias por décadas.

---

### Dossiê 6.6.2 — *Flash Boys* e o Cabo Hibernia Express (2010–2015): A Física da Latência e a Economia dos Milissegundos

Em um livro célebre de 2014 (*Flash Boys: A Wall Street Revolt*), Michael Lewis expôs ao grande público uma corrida armamentista silenciosa que redefiniu a microestrutura dos mercados globais: a busca extrema pela redução da **latência** — o tempo físico que um pacote de dados de cotação ou ordem leva para viajar entre dois *data centers* financeiros.

Na década de 2000, a fragmentação das bolsas americanas sob a regulamentação **Reg NMS** (2005) espalhou a negociação de ações e derivativos entre múltiplos centros de dados em Nova Jersey (Mahwah/NYSE, Carteret/Nasdaq, Secaucus/BATS) e Chicago (Aurora/CME, onde negociam os futuros do S&P 500). Como o preço futuro do S&P 500 em Chicago reage milissegundos antes das ações individuais em Nova Jersey, qualquer firma de *High-Frequency Trading* (HFT) capaz de receber o dado de Chicago alguns milissegundos antes da concorrência pode arbitrar a diferença com risco quase zero — e a única barreira limitante deixou de ser financeira para se tornar **as leis da física (a velocidade da luz)**.

Os números dessa corrida são assombrosos:
1. **A Linha Reta da Spread Networks (2010):** Em total sigilo, uma empresa escavou $1.330\text{ km}$ de rocha através das montanhas dos Apalaches para estender uma linha de fibra óptica quase perfeitamente reta entre Chicago e Nova Jersey. Custo da obra: **US\$ 300 milhões**. Ganho obtido: redução do tempo de ida e volta (*round-trip*) de cerca de **$16\text{ milissegundos}$ para $13{,}3\text{ milissegundos}$** — ou seja, **US\$ 100 milhões por milissegundo economizado**! Contudo, apenas dois anos depois, torres de **micro-ondas** superaram a fibra: como a luz viaja na fibra de vidro a aproximadamente $0{,}68 c$ ($\approx 204.000\text{ km/s}$), enquanto micro-ondas viajam pelo ar a praticamente $0{,}999 c$ ($\approx 300.000\text{ km/s}$), o percurso Chicago–Nova Jersey caiu para **~8 milissegundos**, tornando obsoleta em tempo recorde a fibra de US\$ 300 milhões.
2. **O Cabo Submarino Hibernia Express (2015):** A mesma lógica cruzou o Atlântico. Para conectar o polo financeiro de Nova York/Nova Jersey ao polo de Londres (Slough/LD4), o consórcio **Hibernia Networks** investiu cerca de **US\$ 300 milhões** para lançar um cabo submarino de **$4.600\text{ km}$** pela rota geodésica mais curta possível pelo leito do Atlântico Norte (via Halifax, Canadá), inaugurado em setembro de 2015. O resultado reduziu a latência *round-trip* entre Nova York e Londres de **$64{,}8\text{ milissegundos}$ para $58{,}95\text{ milissegundos}$** — um corte de aproximadamente **$5{,}8\text{ milissegundos}$** (piscar os olhos leva $300\text{ ms}$, mais de cinquenta vezes mais!).

A reação institucional também veio da engenharia de dados e redes: Brad Katsuyama e ex-operadores do RBC fundaram a bolsa **IEX (*Investors Exchange*)**, que instalou intencionalmente uma bobina física de **$61\text{ km}$ de cabo de fibra óptica ("*Magic Shoebox*")** na entrada de seus servidores, criando um atraso simétrico (*speed bump*) de exatamente **$350\text{ microssegundos}$** ($0{,}35\text{ ms}$) para neutralizar arbitragem de latência contra ordens institucionais.

> **Lição Decisória:** O valor marginal da velocidade de dados depende rigorosamente do seu horizonte estratégico. Para uma mesa HFT ou *market maker*, $5\text{ ms}$ valem centenas de milhões de dólares; para um gestor fundamentalista, economista macro ou CFO, competir em milissegundos é desperdício de capital — seu retorno marginal está em **profundidade semântica, dados alternativos limpos e ausência absoluta de vieses temporais**.

---

### Dossiê 6.6.3 — Quando a Engenharia de Dados Falha: O Erro de Planilha Reinhart–Rogoff (2010/2013) e o Bug da Knight Capital (2012)

Dois episódios separados por dois anos ilustram como falhas elementares de engenharia — uma em uma planilha de pesquisa acadêmica, outra na automação de *deploy* de produção — causaram prejuízos históricos em escala macroeconômica e corporativa.

#### Caso A: O Erro de Planilha de Reinhart & Rogoff (2010–2013)
Em janeiro de 2010, no auge do debate pós-crise de 2008 sobre estímulo fiscal versus austeridade, dois dos mais prestigiados economistas do mundo — **Carmen Reinhart** e **Kenneth Rogoff** (Universidade de Harvard) — publicaram o influente artigo *"Growth in a Time of Debt"* (*American Economic Review*, Papers & Proceedings). Analisando 20 economias avançadas no pós-guerra (1946–2009), os autores reportaram um resultado dramático: quando a relação Dívida Pública/PIB ultrapassava o limiar de **$90\%$**, o crescimento médio anual do PIB despencava para **$-0{,}1\%$**. O número "$-0{,}1\%$ acima de $90\%$" tornou-se o argumento técnico mais citado por ministros das Finanças na Europa (incluindo o comissário europeu Olli Rehn e o chanceler britânico George Osborne) e no Congresso dos EUA (no plano orçamentário de Paul Ryan) para justificar cortes fiscais severos em economias ainda em recessão.

Em 2013, **Thomas Herndon**, estudante de doutorado de 28 anos da Universidade de Massachusetts Amherst (orientado por Michael Ash e Robert Pollin), recebeu a tarefa de replicar um artigo famoso para uma disciplina de econometria. Após solicitar a planilha Excel original aos autores, Herndon descobriu três falhas técnicas críticas — a mais célebre, um erro mecânico de arraste de fórmula no Excel: a célula de média para países com dívida $> 90\%$ estava escrita como `=AVERAGE(L30:L44)` em vez de `=AVERAGE(L30:L49)`, **excluindo acidentalmente cinco países inteiros no topo alfabético da planilha (Austrália, Áustria, Bélgica, Canadá e Dinamarca)**! Somado à exclusão seletiva de dados do pós-guerra da Nova Zelândia e a uma ponderação não convencional por país, quando Herndon, Ash e Pollin corrigiram os erros em código reproduzível, o crescimento médio real acima de $90\%$ de dívida passou de **$-0{,}1\%$** para **$+2{,}2\%$**! A relação negativa entre dívida alta e crescimento menor continuou existindo de forma gradual, mas o suposto "abismo de $90\%$" era um artefato de planilha artesanal.

#### Caso B: O Colapso de US\$ 440 Milhões em 45 Minutos da Knight Capital Group (1º de agosto de 2012)
A **Knight Capital Group** era uma das maiores formadoras de mercado (*market makers*) de ações dos Estados Unidos, processando cerca de $17\%$ de todo o volume da NYSE e da Nasdaq. Em preparação para o lançamento de um novo programa de liquidez de varejo da NYSE (*Retail Liquidity Program* — RLP) em 1º de agosto de 2012, engenheiros da Knight precisavam atualizar o código de seu roteador automático de ordens **SMARS** (*Smart Market Access Routing System*) em **8 servidores de produção**.

Por falta de automação de *deploy* (CI/CD), revisão automatizada e limpeza de código legado, um técnico **atualizou manualmente apenas 7 dos 8 servidores** — esquecendo o 8º servidor! Pior: o novo código reutilizava uma *flag* booleana antiga que, no código desatualizado do 8º servidor, ainda estava conectada a uma função morta de 2003 chamada **"Power Peg"** (um algoritmo de teste que comprava ações na máxima e vendia na mínima sem trava de limite de posição!).

Às **09h30** da abertura do pregão de 1º de agosto de 2012, o 8º servidor acordou o "Power Peg". Em apenas **45 minutos** (até às 10h15, quando os engenheiros finalmente conseguiram desligar o sistema), o robô enviou **mais de 4 milhões de execuções em 154 ações listadas na NYSE**, movimentando **US\$ 7 bilhões em posições indesejadas** (comprando caro e vendendo barato em milissegundos). Quando a poeira baixou, a Knight Capital havia registrado um **prejuízo líquido de US\$ 440 milhões** — quase **US\$ 10 milhões perdidos por minuto**, montante superior a todo o lucro anual da empresa! Suas ações desabaram **$75\%$ em dois dias**, levando a companhia à beira da insolvência e forçando um resgate emergencial de US\$ 400 milhões seguido de sua aquisição pela concorrente Getco.

> **Lição Decisória:** Tanto no debate de políticas macroeconômicas quanto em operações financeiras críticas, **processos manuais não testados são bombas-relógio**. Código versionado (Git), testes unitários automatizados, *Data Contracts*, revisão por pares, *deploys* reproduzíveis e travas automáticas de risco (*kill switches*) não são burocracia: são seguros de sobrevivência institucional.

---

### Dossiê 6.6.4 — O Pix e o Open Finance no Brasil (Banco Central do Brasil, 2020–2026): Infraestrutura Pública Digital de Dados de Referência Mundial

Enquanto economias avançadas como os Estados Unidos ainda lutavam com sistemas legados de compensação bancária de múltiplos dias (ACH) e o lançamento gradual do FedNow, o **Banco Central do Brasil (BCB)** executou uma das mais bem-sucedidas obras de engenharia de dados e infraestrutura pública digital (*Digital Public Infrastructure* — DPI) do século XXI: a combinação sinérgica entre o **Pix** (lançado em novembro de 2020) e o **Open Finance Brasil** (implementado em fases a partir de 2021).

Do ponto de vista da engenharia de sistemas e dados, o triunfo do Pix e do Open Finance apoiou-se em decisões arquiteturais exemplares:
1. **Padronização Aberta e Interoperabilidade Obrigatória:** Em vez de deixar o mercado fragmentado em carteiras digitais fechadas e incompatíveis (como ocorreu em outros países), o BCB projetou uma arquitetura centralizada de liquidação instantânea (**SPI — Sistema de Pagamentos Instantâneos**) integrada a um diretório padronizado de chaves (**DICT — Diretório de Identificadores de Contas Transacionais**), utilizando mensagens estruturadas no padrão internacional **ISO 20022 (XML)** e participação obrigatória de todas as instituições financeiras com mais de 500 mil contas ativas.
2. **Escala e Latência Institucional:** Em menos de cinco anos, o Pix superou **170 milhões de usuários** (mais de $80\%$ da população adulta brasileira), ultrapassou **60 bilhões de transações anuais** movimentando dezenas de trilhões de reais por ano, com tempo médio de liquidação ponta a ponta de **2 a 3 segundos**, operando 24/7 com custo zero para pessoas físicas e tarifas ínfimas para empresas (reduzindo drasticamente o custo de meios de pagamento frente a cartões e boletos).
3. **Open Finance como Portabilidade Programática de Dados:** Estendendo essa infraestrutura de pagamentos para o universo do crédito, seguros e investimentos, o **Open Finance Brasil** criou um ecossistema de APIs REST padronizadas sob rigorosos protocolos de segurança (**OAuth 2.0**, **OpenID Connect** e **FAPI — *Financial-grade API*** com certificados mTLS). Mediante consentimento explícito e revogável do cliente, seu histórico bancário, faturas, renda e operações de crédito tornam-se portáveis em formato estruturado entre centenas de instituições — superando a marca de **60 milhões de consentimentos ativos**.

Economicamente, o Open Finance ataca diretamente a **assimetria informacional de Stiglitz–Weiss** no mercado de crédito brasileiro (historicamente marcado por altíssima concentração bancária e *spreads* elevados): bancos menores, cooperativas e *fintechs* passam a acessar dados transacionais verificados em tempo real para calibrar modelos de risco de crédito (como veremos nos Capítulos 7 e 8), reduzindo seleção adversa e comprimindo taxas para bons pagadores. Organismos multilaterais como o **BIS** (*Bank for International Settlements*), o **FMI** e o **Banco Mundial** citam hoje a dupla Pix + Open Finance (e sua evolução rumo ao **Drex / Real Digital** e pagamentos programáveis) como o caso-referência global de como **engenharia de dados pública bem desenhada reduz custos de transação e amplia inclusão e competição econômica**.

> **Lição Decisória:** A arquitetura de dados de um país — padrões de APIs, interoperabilidade, identidade digital e governança de consentimento — é hoje tão determinante para a produtividade e a competição quanto rodovias, portos ou redes elétricas.

---

## 6.7 Matriz de Decisão Integrada (4 Perfis Decisórios)

Como os conceitos de arquitetura Medalhão, bancos bi-temporais, APIs resilientes, SQL analítico e *Data Contracts* se traduzem em ações concretas para cada arquétipo decisório desta obra? A Tabela 6.2 consolida o protocolo integrado.

| Perfil Decisório | Problema Real de Dados que Enfrenta | Ferramental & Arquitetura Prioritária | Métrica / *Data Contract* Crítico | Decisão Concreta Aprimorada |
| :--- | :--- | :--- | :--- | :--- |
| **1. Administrador Corporativo (CFO / CDO / Controller)** | Consolidação lenta em dezenas de planilhas Excel, quebras de conciliação de caixa, divergência de KPIs entre áreas ("múltiplas verdades") e atraso no fechamento IFRS 18. | Arquitetura Medalhão (Bronze/Silver/Gold) sobre ERP + APIs BCB/PTAX; aritmética `Decimal` em tesouraria; *Star Schema* com SCD Tipo 2 para centros de custo e filiais. | Taxa de conciliação contábil $100\%$ (deriva $= \text{R\$ } 0{,}00$); SLA de fechamento gerencial $D+3$; $0$ fórmulas manuais em relatórios oficiais. | Fechamento contábil contínuo auditável, gestão em tempo real de capital de giro e *hedge* cambial/juros automatizado sem risco operacional de planilha. |
| **2. Investidor / Gestor de Recursos (*Buy-Side* / *Quant*)** | *Backtests* ilusórios contaminados por *Look-Ahead Bias*, *Survivorship Bias*, *splits* não ajustados e erros de *feed* (*fat-finger*) que evaporam em dinheiro real. | *Lakehouse* **Apache Iceberg** (*time-travel* ACID) + **DuckDB/Polars** (`ASOF JOIN`); banco **Bi-Temporal** (`reference_date` / `available_date`); ajuste multiplicativo CRSP; *Feature Store* bi-temporal. | Diferença zero entre sinal histórico e produção; quarentena automática de outliers ($|M_i| > 10$); $0$ registros imputados com `bfill`; monitor de *Data Drift* ($\text{PSI} < 0{,}25$). | Alocação de capital baseada em *alpha* real e replicável, cálculo fidedigno de *drawdown*/Sharpe e eliminação de estratégias "fantasmas" antes do *go-live*. |
| **3. Formador de Políticas Públicas / Regulador** | Avaliação distorcida de decisões passadas (ex.: Regra de Taylor calibrada com PIB revisado anos depois), bases governamentais fragmentadas e falhas de interoperabilidade. | Repositórios de safras históricas (*vintages* tipo ALFRED/IBGE); APIs abertas padronizadas (SGS, SIDRA, CVM Dados Abertos); infraestrutura pública digital (Pix/Open Finance) e *streaming* auditável. | Cobertura e frescor de séries oficiais; rastreabilidade integral de revisões metodológicas; disponibilidade de APIs ($> 99{,}9\%$). | Decisões monetárias e fiscais avaliadas com honestidade informacional em tempo real; redução de *spreads* e custos de transação na economia real. |
| **4. Consultor Estratégico / *Quant* / Engenheiro de Dados** | Pipelines frágeis que quebram silenciosamente às 03h00, scripts não reproduzíveis sem versionamento, gargalos de Pandas e alto custo de manutenção. | Clientes HTTP resilientes (Retry + Backoff + Jitter + Cache); **Apache Iceberg + DuckDB/Polars**; **Kafka** (*Event-Driven*); *Data Contracts* + *Schema Evolution Guards* + observabilidade **PSI/KS** + Dagster/dbt. | Idempotência verificada ($f(f(x)) = f(x)$); bloqueio automático de *breaking schema changes*; cobertura de testes de domínio e *drift*; linhagem ponta a ponta (*Bronze $\to$ Gold*). | Entrega de sistemas analíticos escaláveis, $10\times$–$50\times$ mais rápidos, auditáveis em minutos, com baixo custo de nuvem e confiança executiva absoluta. |

---

## 6.8 Walkthrough do Projeto Prático, Síntese Canônica e Banco de Questões

### Arquitetura do Projeto Prático (`cap06_pipeline_etl_dados_macro_mercado.py`)

O projeto prático deste capítulo — localizado em [`projetos_praticos/cap06_pipeline_etl_dados_macro_mercado.py`](../projetos_praticos/cap06_pipeline_etl_dados_macro_mercado.py) — implementa um **ecossistema completo de Engenharia de Dados Econômicos e Financeiros em nível de produção**, escrito **100% com a biblioteca padrão do Python** (`sqlite3`, `urllib.request`, `json`, `csv`, `decimal`, `math`, `statistics`, `hashlib`, `datetime`), dispensando qualquer dependência externa para rodar imediatamente em qualquer ambiente.

Sua arquitetura modular compreende seis componentes integrados:

1. **`run_ieee754_vs_decimal_audit` (Auditoria Numérica Contábil):** Compara a representação binária `float` (`0.1 + 0.2 = 0.30000000000000004`) contra `Decimal` exato em uma carteira de $100.000$ contratos de R\$ $10.000{,}10$ remunerados a $13{,}75\%$ a.a. (base 252 d.u.) por $21$ dias úteis, quantificando a deriva contábil acumulada.
2. **`ResilientHTTPClient`, `BCBSGSClient` e `FREDClient` (Ingestão Real de APIs):** Implementa clientes completos para a API REST do **Banco Central do Brasil (SGS: Selic 432, IPCA 433, PTAX 1)** e para o **FRED** (`FEDFUNDS`), equipados com *rate limiting* cooperativo, *retry* seletivo (HTTP 429/5xx), *exponential backoff* com *jitter*, `User-Agent` declarado e cache local em disco indexado por SHA-256. Executando o script com `--online`, tenta-se a coleta real com *fallback* automático para o modo determinístico caso não haja internet.
3. **`OfflineMacroMarketGenerator` (Gerador Realista com Anomalias Injetadas):** Constrói 36 meses (2023–2025) de séries macroeconômicas (Selic, IPCA com lag de divulgação de 10 dias, PTAX, Fed Funds e **PIB Trimestral com 3 safras de revisão bi-temporal** `v1` $\to$ `v2` $\to$ `v3`), fundamentos trimestrais CVM (`EPS_LTM_BRL` de `ALPH3.SA` respeitando atrasos reais de protocolo ITR/DFP e reapresentação contábil) e 504 pregões diários (2024–2025) contendo **deliberadamente cinco armadilhas reais**: (i) 3 cotações duplicadas + 1 duplicata macro; (ii) 2 pregões faltantes; (iii) *split* 2:1 em `2024-09-16` não ajustado no preço bruto; (iv) dividendo de R\$ $2{,}40$ em `2025-04-15`; e (v) 2 outliers espúrios (*fat-finger* $10\times$ em `2024-05-22` e queda falsa de $-46\%$ em `2025-07-09`).
4. **`MedallionWarehouse` (Arquitetura Medalhão em SQLite):**
   - **Camada Bronze (`bronze_macro_raw`, `bronze_market_raw`, `bronze_corp_actions`, `bronze_fundamentals_raw`):** Armazenamento *append-only* imutável com `ingestion_batch_id`, `ingested_at_utc` e `payload_hash` (SHA-256).
   - **Motor de *Data Contracts* & Quarentena (`dq_contract_results`, `dq_quarantine`):** Audita 6 contratos formais (causalidade bi-temporal `available_date >= reference_date`, deduplicação via `ROW_NUMBER()`, detecção de outliers via *Modified Z-Score* / MAD excluindo datas-ex de *split*, preenchimento de calendário via `bounded ffill` causal de até 2 dias proibindo `bfill`, e teste de continuidade pós-ajuste).
   - **Camada Silver (`silver_macro_bitemporal`, `silver_fundamentals_bitemporal`, `silver_market_clean`):** Dados limpos, deduplicados, com índices B-Tree compostos bi-temporais (`idx_silver_macro_pit`, `idx_silver_fund_pit`) e ajuste multiplicativo retroativo exato de *split* e dividendo em aritmética `Decimal`.
   - **Camada Gold (`gold_macro_monthly`, `gold_equity_analytics`):** Construída exclusivamente em **SQL Analítico** com CTEs e *Window Functions* (IPCA 12m composto via `EXP(SUM(LN(...)))`, juro real ex-post de Fisher, PTAX 12m, *spread* BR–US, retornos logarítmicos, médias móveis de 21d/63d, volatilidade móvel anualizada 21d e *drawdown* corrente).
5. **`run_pit_vs_lookahead_experiment` (Auditoria Bi-Temporal em SQL Puro):** Compara lado a lado o desempenho de uma regra quantitativa mensal (*"Alocar 100% em `ALPH3.SA` se PIB YoY $\ge 2{,}50\%$ e P/L $\le 17{,}50\times$; caso contrário, Selic"*) executada sob dois pipelines SQL distintos: **Estratégia A (Ingênua com *Look-Ahead Bias*)** versus **Estratégia B (Rigorosa *Point-in-Time* com *ASOF Join*)**.
6. **`run_drift_and_schema_observability` (Observabilidade 2025–2026: PSI + Teste KS + *Schema Evolution Guard*):** Compara a janela de referência (`2024` — regime base) contra a janela sob estresse de regime (`2S 2025`) em quatro métricas (`log_volume` como controle estável, `adj_log_ret`, `vol_21d_ann` e `credit_spread_bps`) usando **PSI** e **Teste KS de 2 amostras** em biblioteca padrão pura, além de auditar automaticamente uma evolução de *schema* estilo Apache Iceberg (`v1.0 -> v1.1`) distinguindo evoluções retrocompatíveis de quebras bloqueáveis.

### Execução e Interpretação dos Resultados Verificados

Executando o comando padrão no terminal:

```bash
python projetos_praticos/cap06_pipeline_etl_dados_macro_mercado.py
```

(ou com persistência e exportação: `python projetos_praticos/cap06_pipeline_etl_dados_macro_mercado.py --db-path dados_cap06.db --export-dir ./saida_gold`), obtemos os seguintes resultados reais e auditáveis (SQLite 3.50.4, `seed=42`):

1. **Auditoria Numérica (`float` vs. `Decimal`):**
   - Enquanto `0.1 + 0.2` em `float` resulta em `0.30000000000000004` (`== 0.3` é `False`), na simulação de $100.000$ contratos de R\$ $10.000{,}10$ a $13{,}75\%$ a.a. por $21$ dias úteis, o total acumulado em `float` soma **R\$ 1.010.804.019,02** contra **R\$ 1.010.804.000,00** na liquidação exata em `Decimal` (`ROUND_HALF_EVEN`) — uma **deriva contábil de R\$ 19,02** que quebraria instantaneamente a conciliação de uma tesouraria bancária.
2. **Motor de *Data Contracts* e Quarentena:**
   - Todos os 6 contratos executaram com rastreabilidade integral: `macro_bitemporal_causality` (`PASS`, 0 violações), `macro_uniqueness_dedup` (`WARN`, 1 duplicata deduplicada), `market_uniqueness_dedup` (`WARN`, 3 duplicatas enviadas à `dq_quarantine`), `market_calendar_bounded_ffill` (`WARN`, 2 pregões faltantes preenchidos causalmente) e `silver_post_adjustment_continuity` (`PASS`, 0 saltos anômalos $> 15\%$ após limpeza).
   - O detector robusto **MAD / *Modified Z-Score*** isolou cirurgicamente os dois erros espúrios sem tocar no dia do *split*: o erro *fat-finger* $10\times$ de `2024-05-22` (preço R\$ $606{,}13$ frente ao anterior R\$ $60{,}43$, com **$M_i = +163{,}78$**) e a queda falsa de `2025-07-09` (R\$ $26{,}35$ frente a R\$ $49{,}84$, com **$M_i = -45{,}37$**).
3. **Camada Gold Macroeconômica (Dezembro/2025):**
   - Com Selic Meta a $14{,}00\%$ a.a. e IPCA acumulado em 12 meses composto via SQL em $4{,}51\%$, o **Juro Real Ex-Post de Fisher** encerra o período em **$9{,}08\%$ a.a.**, com *spread* de juros Brasil–EUA em **$+10{,}25\text{ p.p.}$** e variação cambial PTAX de 12 meses de **$-14{,}05\%$** (R\$ $5{,}32$).
4. **Impacto do Ajuste de *Corporate Actions* (`ALPH3.SA` — 504 pregões):**
   - **Série Bruta (sem ajuste de *split* 2:1 e dividendo de R\$ 2,40):** Preço aparente cai de R\$ $47{,}20$ para R\$ $34{,}00$ (**retorno falso de $-27{,}96\%$**, *Max Drawdown* ilusório de **$-58{,}99\%$** e pior log-retorno diário fantasma de **$-70{,}18\%$** no dia do *split*!).
   - **Série Ajustada (*Total Return* em `Decimal`):** Preço evolui de R\$ $22{,}49$ para R\$ $34{,}00$ (**retorno total verdadeiro de $+51{,}20\%$**, *Max Drawdown* real de **$-34{,}85\%$**, pior pregão real de **$-4{,}39\%$** e volatilidade média anualizada de $23{,}23\%$ a.a.).
5. **Auditoria Bi-Temporal em SQL (*Point-in-Time* vs. *Look-Ahead Bias*):**
   - **Benchmark *Buy & Hold* (`ALPH3.SA`):** $+39{,}26\%$.
   - **Estratégia A (Ingênua / *Look-Ahead Bias*):** Retorno acumulado de **$+112{,}35\%$**, **Sharpe de $+1{,}75$** e *Max Drawdown* de apenas **$-10{,}29\%$** — números espetaculares que convenceriam qualquer comitê de investimentos a alocar centenas de milhões!
   - **Estratégia B (Rigorosa / *Point-in-Time ASOF Join*):** Retorno acumulado de apenas **$+10{,}39\%$**, **Sharpe negativo de $-0{,}17$** (perdendo para o CDI/Selic!) e *Max Drawdown* de **$-29{,}10\%$**.
   - **Distorção ("Alpha Fantasma"):** Espantosos **$+10.195\text{ bps}$ ($+101{,}95\text{ p.p.}$)** fabricados *exclusivamente* pelo vazamento temporal em **14 dos 20 meses avaliados**! Entre março e agosto de 2024, o pipeline ingênuo "espiou" as revisões futuras para cima do PIB (`2,90%–3,45%` vs. `2,10%–2,20%` conhecidos na época) e comprou a ação antes do rali; inversamente, entre junho e outubro de 2025, espiou as revisões futuras para baixo do PIB (`2,15%–2,05%` vs. `2,95%–2,60%` divulgados inicialmente) e fugiu para a Selic exatamente antes das quedas mensais de $-8{,}50\%$, $-14{,}35\%$, $-6{,}53\%$ e $-7{,}67\%$, enquanto o investidor real *Point-in-Time* absorveu toda a queda!
6. **Observabilidade de *Data Drift* (PSI + Teste KS) e *Schema Evolution* (Seção `[7]`):**
   - **Controle Estável (`log_volume`):** Média de referência `13,997` vs. atual `14,000` $\rightarrow$ **$\text{PSI} = 0{,}091$ (`ESTÁVEL < 0,10`)**, **$D_{KS} = 0{,}065$ ($p = 0{,}75730$)** — zero falso alarme.
   - **Quebra de Regime em Ações (`ALPH3.SA` — `2024` vs. `2S 2025`):** Retorno logarítmico diário (`adj_log_ret`) migra de média `+0,002` para `-0,002` com **$\text{PSI} = 0{,}275$ (`CRÍTICO > 0,25`)** e **$D_{KS} = 0{,}205$ ($p = 0{,}00022$)**; volatilidade realizada 21d (`vol_21d_ann`) sobe de `22,69%` para `24,35%` com **$\text{PSI} = 0{,}344$ (`CRÍTICO > 0,25`)** e **$D_{KS} = 0{,}216$ ($p = 0{,}00008$)**.
   - **Choque de Liquidez e Crédito (`credit_spread_bps`):** Spread médio CDI+ salta de `144,62 bps` para `215,83 bps`, disparando **$\text{PSI} = 6{,}459$** e **$D_{KS} = 0{,}864$ ($p < 0{,}00001$)** — sinal inequívoco de mudança estrutural exigindo recalibração imediata.
   - ***Schema Evolution Guard* (Iceberg/Delta `v1.0` $\to$ `v1.1`):** O auditor classificou corretamente **2 evoluções seguras** (alargamento `adj_close: DECIMAL(18,4) -> DECIMAL(28,6)` e adição de coluna opcional `esg_score_msci: DOUBLE NULL`) e **bloqueou o pipeline (`BLOCK_PIPELINE_BREAKING_CHANGE`)** diante de **2 quebras críticas**: remoção da coluna bi-temporal obrigatória `available_date` (`COLUMN_DROPPED`) e estreitamento de precisão contábil `raw_close: DECIMAL(18,4) -> FLOAT32` (`TYPE_NARROWING_OR_MISMATCH`), registrando os 8 contratos totais em `dq_contract_results`.

---

### Os Cinco Mandamentos da Engenharia de Dados Econômicos e Financeiros

1. **Separe dados imutáveis de lógica versionada:** Abandone planilhas artesanais como infraestrutura crítica; adote Git, ambientes isolados, `Decimal` na contabilidade e a Arquitetura Medalhão (Bronze $\rightarrow$ Silver $\rightarrow$ Gold).
2. **Respeite a flecha do tempo (*Point-in-Time*):** Todo dado macroeconômico ou contábil exige duas datas (`reference_date` e `available_date`). Sem *ASOF Joins* rigorosos e sem exclusão absoluta de `bfill`, seu *backtest* é ficção científica.
3. **Ajuste *corporate actions* multiplicativamente e nunca apague os mortos:** Séries sem ajuste retroativo de *splits*/dividendos distorcem retornos e riscos; bases sem empresas deslistadas fabricam *alpha* ilusório por viés de sobrevivência.
4. **Trate qualidade de dados e observabilidade como contratos executáveis:** Valide unicidade, evolução segura de esquemas (Iceberg/Delta), calendários, outliers via MAD (*Modified Z-Score*) e **estabilidade distribucional (*Data Drift* via PSI e Teste KS)** automaticamente nas fronteiras Bronze $\rightarrow$ Silver $\rightarrow$ Gold, enviando anomalias para quarentena com linhagem preservada.
5. **Projete toda coleta, armazenamento e processamento para escala, baixa latência e reprocessamento:** Combine clientes de APIs resilientes (*rate limiting*, *backoff* + *jitter*, cache), *Open Table Formats* (**Apache Iceberg** com *time-travel*), motores vetorizados (**DuckDB/Polars**), *streaming* orientado a eventos (**Kafka**) e idempotência estrita ($f(f(x)) = f(x)$).

---

## 6.9 Demonstrações Formais (Apêndice Matemático do Capítulo)

Esta seção apresenta as provas completas, passo a passo, dos quatro pilares matemáticos que sustentam a engenharia numérica, contábil, estatística e medida-teórica dos dados econômicos e financeiros discutidos no Capítulo 6.

### Teorema 6.1 — Cota de Erro IEEE 754, Cancelamento Catastrófico e Incomensurabilidade Binária de $0{,}1$

**Enunciado.** Seja $\mathbb{F} \subset \mathbb{R}$ o conjunto dos números finitos normais no padrão IEEE 754 *binary64* (`float64`), com $p = 53$ bits de precisão ($52$ bits fracionários na mantissa), expoente $E \in \{-1022, \dots, 1023\}$, épsilon de máquina $\epsilon_{\text{mach}} = 2^{-52}$ e operador de arredondamento ao par mais próximo (*round-to-nearest-even*) $\text{fl}: \mathbb{R} \to \mathbb{F}$. Então:

1. **Cota de Erro Relativo:** Para todo $x \in \mathbb{R}$ na faixa normal ($2^{-1022} \le |x| \le (2 - 2^{-52})\cdot 2^{1023}$),
   $$|\text{fl}(x) - x| \le \frac{1}{2}\epsilon_{\text{mach}}\,|x| = 2^{-53}|x|$$
   equivalentemente, existe $\delta \in \mathbb{R}$ com $|\delta| \le u := \frac{1}{2}\epsilon_{\text{mach}} = 2^{-53}$ tal que $\text{fl}(x) = x(1 + \delta)$.
2. **Cancelamento Catastrófico:** Para quaisquer $x, y \in \mathbb{R}$ normais distintos ($x \neq y$) com representações $\hat{x} = \text{fl}(x) = x(1 + \delta_x)$ e $\hat{y} = \text{fl}(y) = y(1 + \delta_y)$ ($|\delta_x|, |\delta_y| \le u$), o erro relativo da diferença $\hat{x} - \hat{y}$ satisfaz a cota justa:
   $$\frac{|(\hat{x} - \hat{y}) - (x - y)|}{|x - y|} \le \left(\frac{|x| + |y|}{|x - y|}\right) u$$
   cujo fator de amplificação $\kappa_-(x, y) := \frac{|x| + |y|}{|x - y|}$ diverge para $+\infty$ quando $y \to x$.
3. **Incomensurabilidade Binária (`0.1 + 0.2 != 0.3`):** Em base $2$, $1/10 = (0{,}0\overline{0011})_2$ é dízima periódica infinita e $\text{fl}(\text{fl}(0{,}1) + \text{fl}(0{,}2)) = \text{fl}(0{,}3) + 2^{-54} \neq \text{fl}(0{,}3)$, ao passo que em base $10$ (`Decimal`) $0{,}1$, $0{,}2$ e $0{,}3$ têm representação finita exata.

**Hipóteses.** Aritmética IEEE 754 *binary64* com arredondamento padrão *round-to-nearest-even*, ausência de *overflow* e *underflow* (operandos no intervalo normal $[2^{-1022}, (2 - 2^{-52})2^{1023}]$).

**Demonstração.**

*Parte 1 (Cota Relativa).* Sem perda de generalidade, assuma $x > 0$ (por simetria do bit de sinal $s$). Existe um único inteiro $E \in \{-1022, \dots, 1023\}$ tal que $2^E \le x < 2^{E+1}$, permitindo escrever $x = m \cdot 2^E$ com $m \in [1, 2)$. No intervalo $[2^E, 2^{E+1})$, os elementos de $\mathbb{F}$ têm a forma:

$$f_k = \left(1 + k \cdot 2^{-52}\right) 2^E = 2^E + k \cdot 2^{E - 52}, \qquad k \in \{0, 1, \dots, 2^{52} - 1\}$$

Logo, os pontos representáveis formam uma malha uniforme de espaçamento constante $\Delta_E = 2^{E - 52} = \epsilon_{\text{mach}} \cdot 2^E$. Como $x$ situa-se entre dois pontos consecutivos da malha (ou entre $f_{2^{52}-1}$ e $2^{E+1}$, igualmente espaçados de $\Delta_E$), o ponto mais próximo $\text{fl}(x)$ dista de $x$ no máximo metade do passo da malha:

$$|\text{fl}(x) - x| \le \frac{1}{2}\Delta_E = \frac{1}{2}\epsilon_{\text{mach}} \cdot 2^E$$

Usando a desigualdade $2^E \le m \cdot 2^E = |x|$, obtemos imediatamente:

$$|\text{fl}(x) - x| \le \frac{1}{2}\epsilon_{\text{mach}} \, |x| = u\,|x|$$

Definindo $\delta := \frac{\text{fl}(x) - x}{x}$, segue $\text{fl}(x) = x(1 + \delta)$ com $|\delta| \le u = 2^{-53}$.

*Parte 2 (Cancelamento Catastrófico).* Expandindo a diferença das representações $\hat{x} - \hat{y}$:

$$(\hat{x} - \hat{y}) - (x - y) = x(1 + \delta_x) - y(1 + \delta_y) - (x - y) = x\delta_x - y\delta_y$$

Aplicando a desigualdade triangular e a cota $|\delta_x|, |\delta_y| \le u$, e dividindo por $|x - y| > 0$:

$$\frac{|(\hat{x} - \hat{y}) - (x - y)|}{|x - y|} = \frac{|x\delta_x - y\delta_y|}{|x - y|} \le \frac{|x||\delta_x| + |y||\delta_y|}{|x - y|} \le \left(\frac{|x| + |y|}{|x - y|}\right) u$$

A cota é **exata (atingível)**: escolhendo $\delta_x = u \cdot \text{sgn}(x)$ e $\delta_y = -u \cdot \text{sgn}(y)$, obtém-se $|x\delta_x - y\delta_y| = (|x| + |y|)u$. Ademais, se a própria subtração em ponto flutuante introduzir um arredondamento adicional $\text{fl}(\hat{x} - \hat{y}) = (\hat{x} - \hat{y})(1 + \delta_-)$ com $|\delta_-| \le u$ (note que, pelo Teorema de Sterbenz, quando $\frac{1}{2} \le \frac{\hat{y}}{\hat{x}} \le 2$, tem-se $\delta_- = 0$ exatamente!), o erro relativo total permanece dominado por $\kappa_-(x, y) \cdot u$. Quando $y \to x$ (por exemplo, $\frac{1}{n}\sum x_i^2 - \bar{x}^2$ com $\text{Var}(X) \ll \bar{x}^2$), $\kappa_-(x, y) \to +\infty$, amplificando arbitrariamente os erros de representação pré-existentes.

*Parte 3 (`0.1 + 0.2 != 0.3` em Base 2 vs. Base 10).* Um número racional irredutível $a/b$ ($\gcd(a, b) = 1$, $b \ge 1$) admite expansão finita na base inteira $\beta \ge 2$ se, e somente se, existir $m \in \mathbb{N}$ tal que $b \mid \beta^m$, isto é, se todo fator primo de $b$ dividir $\beta$. Para $1/10$, temos $b = 10 = 2 \cdot 5$:
- Na **base $10$** (`Decimal`), $2 \mid 10$ e $5 \mid 10$, logo $1/10 = 1 \cdot 10^{-1}$, $2/10 = 2 \cdot 10^{-1}$ e $3/10 = 3 \cdot 10^{-1}$ são **exatos**, donde $0{,}1 + 0{,}2 = 0{,}3$ exatamente.
- Na **base $2$**, $5 \nmid 2$, logo $1/10$ não tem expansão binária finita. De fato, somando a série geométrica de razão $2^{-4} = 1/16$ para $(0{,}0\overline{0011})_2$:

$$\begin{aligned}
(0{,}0\overline{0011})_2 &= \sum_{j=0}^{\infty} \left(2^{-4} + 2^{-5}\right) 2^{-4j} = \frac{3}{32}\sum_{j=0}^{\infty}\left(\frac{1}{16}\right)^j \\
&= \frac{3}{32} \cdot \frac{1}{1 - 1/16} = \frac{3}{32} \cdot \frac{16}{15} = \frac{1}{10}
\end{aligned}$$

Normalizando para a forma $m \cdot 2^E$ com $m \in [1, 2)$:
- $0{,}1 = 2^{-4}\left(1 + \frac{3}{5}\right) = 2^{-4}\big(1{,}\overline{1001}\big)_2$. Os $52$ bits fracionários acomodam exatamente $13$ blocos completos de `1001`. O resto truncado na mantissa vale $2^{-52} \cdot (0{,}\overline{1001})_2 = \frac{3}{5}\cdot 2^{-52} > \frac{1}{2}\cdot 2^{-52}$. Logo, *round-to-nearest-even* arredonda **para cima**, somando $\left(1 - \frac{3}{5}\right)2^{-52} = \frac{2}{5}\cdot 2^{-52}$ à mantissa:
  $$\text{fl}(0{,}1) = 0{,}1 + \frac{2}{5}\cdot 2^{-56} = 0{,}1 + \frac{1}{5}\cdot 2^{-55}$$
- $0{,}2 = 2 \cdot 0{,}1$ apenas soma $1$ ao expoente mantendo a mesma mantissa:
  $$\text{fl}(0{,}2) = 2\,\text{fl}(0{,}1) = 0{,}2 + \frac{2}{5}\cdot 2^{-55}$$
- $0{,}3 = 2^{-2}\left(1 + \frac{1}{5}\right) = 2^{-2}\big(1{,}\overline{0011}\big)_2$. Os $52$ bits acomodam $13$ blocos completos de `0011`, e o resto vale $\frac{1}{5}\cdot 2^{-52} < \frac{1}{2}\cdot 2^{-52}$. Logo, arredonda-se **para baixo**:
  $$\text{fl}(0{,}3) = 0{,}3 - \frac{1}{5}\cdot 2^{-54} = 0{,}3 - \frac{2}{5}\cdot 2^{-55}$$

Somando exatamente $\text{fl}(0{,}1) + \text{fl}(0{,}2)$:

$$\text{fl}(0{,}1) + \text{fl}(0{,}2) = 0{,}3 + \frac{3}{5}\cdot 2^{-55} = \text{fl}(0{,}3) + \left(\frac{3}{5} + \frac{2}{5}\right)2^{-55} = \text{fl}(0{,}3) + 2^{-55}$$

Como $0{,}3 \in [2^{-2}, 2^{-1})$, o espaçamento da malha é $\Delta_{-2} = 2^{-2-52} = 2^{-54}$; logo $\text{fl}(0{,}3) + 2^{-55}$ situa-se **exatamente no ponto médio** entre $\text{fl}(0{,}3)$ e $\text{fl}(0{,}3) + 2^{-54}$. Como o $52^\circ$ bit de $\text{fl}(0{,}3)$ é `1` (ímpar, pois o bloco `0011` termina em `1`), a regra *round-to-nearest-even* desempata arredondando **para cima** (último bit par `0`):

$$\text{fl}\!\big(\text{fl}(0{,}1) + \text{fl}(0{,}2)\big) = \text{fl}(0{,}3) + 2^{-54} = 0{,}3 + \frac{4}{5}\cdot 2^{-54} \approx 0{,}30000000000000004441 \neq \text{fl}(0{,}3) \qquad \blacksquare$$

> **Observação de Rigor:** A Parte 2 explica matematicamente por que a variância de passagem única $\frac{1}{n}\sum x_i^2 - \bar{x}^2$ colapsa em preços de renda fixa próximos de R\$ $10.000{,}00$ com desvio-padrão de centavos: $\kappa_- \approx \frac{2\bar{x}^2}{\sigma^2} \sim 10^{12}$, consumindo $12$ dos $16$ dígitos decimais do `float64`. O algoritmo recursivo de Welford ($M_{2,n} = M_{2,n-1} + (x_n - \bar{x}_{n-1})(x_n - \bar{x}_n)$) soma apenas termos não-negativos e elimina integralmente o cancelamento catastrófico.

---

### Teorema 6.2 — Invariância de Retornos sob Fator Multiplicativo de *Corporate Actions*

**Enunciado.** Seja $\{P_t\}_{t=0}^T$ uma sequência de preços de fechamento brutos estritamente positivos ($P_t > 0$) de um ativo sujeito, em cada data-ex $t \in \{1, \dots, T\}$, a um fator de desdobramento/bonificação $k_t > 0$ (com $k_t = 1$ na ausência de *split*) e a um provento em dinheiro $D_t \ge 0$ expresso por ação pré-split (com $D_t = 0$ na ausência de dividendo). Defina retroativamente a sequência de fatores acumulados $F_T := 1$, $F_{t-1} := F_t \cdot f_t$ e os preços ajustados $P_t^{\text{adj}} := P_t \cdot F_t$. Então:

1. **(Convenção de Reinvestimento no Fechamento Ex-Data / CRSP):** Tomando o fator multiplicativo de período
   $$f_t^{\text{close}} := \frac{1}{k_t}\left(1 - \frac{D_t}{k_t P_t + D_t}\right) = \frac{P_t}{k_t P_t + D_t}$$
   tem-se $P_t^{\text{adj}} > 0$ para todo $t$, e o retorno simples composto da série ajustada preserva **exatamente** o retorno total realizado em qualquer período unitário $t$ e em qualquer horizonte arbitrário $[t_1, t_2] \subseteq \{0, \dots, T\}$:
   $$\frac{P_t^{\text{adj}}}{P_{t-1}^{\text{adj}}} - 1 \equiv \frac{k_t P_t + D_t}{P_{t-1}} - 1, \qquad \frac{P_{t_2}^{\text{adj}}}{P_{t_1}^{\text{adj}}} \equiv \prod_{s = t_1 + 1}^{t_2} \left(\frac{k_s P_s + D_s}{P_{s-1}}\right)$$
2. **(Convenção de Reinvestimento na Abertura Ex-Data / B3–Bloomberg):** Sob a restrição adicional $0 \le D_t < P_{t-1}$, tomando o fator
   $$f_t^{\text{open}} := \frac{1}{k_t}\left(1 - \frac{D_t}{P_{t-1}}\right)$$
   preserva-se **exatamente** o retorno total sob reinvestimento imediato do dividendo na abertura ex-data ao preço de referência ex-dividendo $(P_{t-1} - D_t)/k_t$:
   $$\frac{P_t^{\text{adj,open}}}{P_{t-1}^{\text{adj,open}}} - 1 \equiv \frac{k_t P_t}{P_{t-1} - D_t} - 1$$
   Ademais, as duas convenções coincidem identicamente sempre que o retorno ex-data for nulo ($k_t P_t = P_{t-1} - D_t$) e diferem, em geral, apenas por um termo de segunda ordem $\frac{y_t \, r_t^{\text{ex}}}{1 - y_t}$, onde $y_t := \frac{D_t}{P_{t-1}}$ é o *dividend yield* do evento e $r_t^{\text{ex}} := \frac{k_t P_t - (P_{t-1} - D_t)}{P_{t-1}}$ é o retorno de mercado na data-ex.

**Hipóteses.** $P_t > 0$, $k_t > 0$ e $D_t \ge 0$ para todo $t \in \{1, \dots, T\}$ (e $D_t < P_{t-1}$ na Parte 2). Ausência de atritos fiscais sobre o dividendo bruto (para dividendos líquidos de IR/JCP, substitui-se $D_t$ por $(1 - \tau_t)D_t$).

**Demonstração.**

*Parte 1 (Indução Retroativa para $f_t^{\text{close}}$).* Primeiro, verificamos a identidade algébrica do fator: como $k_t > 0, P_t > 0, D_t \ge 0$, o denominador $k_t P_t + D_t > 0$ é estritamente positivo e:

$$f_t^{\text{close}} = \frac{1}{k_t}\left(1 - \frac{D_t}{k_t P_t + D_t}\right) = \frac{1}{k_t}\left(\frac{k_t P_t + D_t - D_t}{k_t P_t + D_t}\right) = \frac{P_t}{k_t P_t + D_t} > 0$$

*(Nota: se o dividendo for cotado por ação pós-split $d_t = D_t / k_t$, obtém-se equivalentemente $f_t^{\text{close}} = \frac{1}{k_t}\left(1 - \frac{d_t}{P_t + d_t}\right)$.)*

Provamos por **indução retroativa** em $t = T, T-1, \dots, 0$ que $F_t = \prod_{s=t+1}^{T} f_s^{\text{close}} > 0$ (com produto vazio igual a $1$ em $t = T$):
- **Base ($t = T$):** $F_T = 1 > 0$, logo $P_T^{\text{adj}} = P_T \cdot 1 = P_T > 0$.
- **Passo indutivo:** Suponha $F_t = \prod_{s=t+1}^T f_s^{\text{close}} > 0$ para algum $t \in \{1, \dots, T\}$. Pela recursão $F_{t-1} = F_t \cdot f_t^{\text{close}}$, segue:
  $$F_{t-1} = f_t^{\text{close}} \prod_{s=t+1}^T f_s^{\text{close}} = \prod_{s=t}^{T} f_s^{\text{close}} > 0$$
  pois é produto de reais estritamente positivos. Logo $P_{t-1}^{\text{adj}} = P_{t-1} F_{t-1} > 0$.

Calculando agora o fator de capitalização ajustado entre $t - 1$ e $t$:

$$\frac{P_t^{\text{adj}}}{P_{t-1}^{\text{adj}}} = \frac{P_t F_t}{P_{t-1} F_{t-1}} = \frac{P_t F_t}{P_{t-1} F_t f_t^{\text{close}}} = \frac{P_t}{P_{t-1} \cdot \frac{P_t}{k_t P_t + D_t}} = \frac{k_t P_t + D_t}{P_{t-1}}$$

onde o cancelamento de $F_t > 0$ e $P_t > 0$ é exato! Subtraindo $1$ de ambos os lados:

$$\frac{P_t^{\text{adj}}}{P_{t-1}^{\text{adj}}} - 1 \equiv \frac{k_t P_t + D_t}{P_{t-1}} - 1$$

Para um horizonte arbitrário $[t_1, t_2]$ com $0 \le t_1 < t_2 \le T$, escrevendo o quociente como produto telescópico:

$$\frac{P_{t_2}^{\text{adj}}}{P_{t_1}^{\text{adj}}} = \prod_{s = t_1 + 1}^{t_2} \frac{P_s^{\text{adj}}}{P_{s-1}^{\text{adj}}} = \prod_{s = t_1 + 1}^{t_2} \left(\frac{k_s P_s + D_s}{P_{s-1}}\right)$$

*Parte 2 (Convenção $f_t^{\text{open}}$ e Conciliação Exata).* Como $0 \le D_t < P_{t-1}$ e $k_t > 0$, temos $f_t^{\text{open}} = \frac{P_{t-1} - D_t}{k_t P_{t-1}} > 0$. Pela mesma indução retroativa, $F_{t-1}^{\text{open}} = F_t^{\text{open}} f_t^{\text{open}} > 0$, donde:

$$\frac{P_t^{\text{adj,open}}}{P_{t-1}^{\text{adj,open}}} = \frac{P_t F_t^{\text{open}}}{P_{t-1} F_t^{\text{open}} \cdot \frac{P_{t-1} - D_t}{k_t P_{t-1}}} = \frac{k_t P_t}{P_{t-1} - D_t}$$

Interpretando economicamente: um acionista que detém $1$ ação no fechamento $t-1$ (riqueza $P_{t-1}$) recebe $k_t$ ações novas e $D_t$ em caixa na abertura de $t$; reinvestindo $D_t$ ao preço ex-abertura $(P_{t-1} - D_t)/k_t$, adquire $\frac{k_t D_t}{P_{t-1} - D_t}$ ações adicionais, encerrando o pregão $t$ com $k_t\left(1 + \frac{D_t}{P_{t-1}-D_t}\right) = \frac{k_t P_{t-1}}{P_{t-1} - D_t}$ ações cotadas a $P_t$, cuja razão pela riqueza inicial $P_{t-1}$ é exatamente $\frac{k_t P_t}{P_{t-1} - D_t}$.

Por fim, subtraindo os dois fatores de retorno total:

$$\begin{aligned}
\frac{k_t P_t}{P_{t-1} - D_t} - \frac{k_t P_t + D_t}{P_{t-1}} &= \frac{k_t P_t P_{t-1} - (k_t P_t + D_t)(P_{t-1} - D_t)}{P_{t-1}(P_{t-1} - D_t)} \\
&= \frac{D_t \big(k_t P_t - P_{t-1} + D_t\big)}{P_{t-1}(P_{t-1} - D_t)} = \frac{\left(\frac{D_t}{P_{t-1}}\right)\left(\frac{k_t P_t - (P_{t-1} - D_t)}{P_{t-1}}\right)}{1 - \frac{D_t}{P_{t-1}}} = \frac{y_t \, r_t^{\text{ex}}}{1 - y_t} \qquad \blacksquare
\end{aligned}$$

> **Observação de Rigor:** A identidade final resolve uma confusão recorrente em bancos de dados quantitativos: para um dividendo trimestral típico ($y_t = 1\%$) em um pregão com variação de $r_t^{\text{ex}} = +2\%$, a divergência entre a convenção CRSP ($f_t^{\text{close}}$) e a convenção B3/Bloomberg ($f_t^{\text{open}}$) é de apenas $0{,}02\text{ bps}$ ($2 \times 10^{-4}$), mas em dividendos extraordinários de $y_t = 20\%$ sob alta volatilidade ($r_t^{\text{ex}} = 10\%$) a diferença atinge $250\text{ bps}$ — razão pela qual *Data Contracts* institucionais devem sempre declarar explicitamente qual convenção de reinvestimento adotam.

---

### Teorema 6.3 — Não-Negatividade do PSI (Divergência de Jeffreys), Consistência Normal do MAD e Ponto de Ruptura de $50\%$

**Enunciado.**

1. **(Não-Negatividade do PSI):** Sejam $P = (P_1, \dots, P_B)$ e $Q = (Q_1, \dots, Q_B)$ distribuições de probabilidade discretas com suporte estrito ($P_i > 0, Q_i > 0$ para todo $i \in \{1, \dots, B\}$, $\sum_{i=1}^B P_i = \sum_{i=1}^B Q_i = 1$). Então a divergência de Kullback–Leibler $D_{KL}(P\|Q) := \sum_{i=1}^B P_i \ln(P_i / Q_i)$ satisfaz $D_{KL}(P\|Q) \ge 0$, e consequentemente:
   $$\text{PSI}(P, Q) := \sum_{i=1}^B (P_i - Q_i)\ln\!\left(\frac{P_i}{Q_i}\right) = D_{KL}(P\|Q) + D_{KL}(Q\|P) \ge 0$$
   valendo a igualdade se, e somente se, $P_i = Q_i$ para todo $i \in \{1, \dots, B\}$.
2. **(Consistência Normal do MAD):** Se $X \sim \mathcal{N}(\mu, \sigma^2)$ com $\sigma > 0$, então o Desvio Absoluto Mediano populacional $\text{MAD}(X) := \operatorname{mediana}(|X - \operatorname{mediana}(X)|)$ satisfaz:
   $$\text{MAD}(X) = \Phi^{-1}(0{,}75)\,\sigma \approx 0{,}67448975\,\sigma$$
   onde $\Phi$ é a função de distribuição acumulada da normal padrão $\mathcal{N}(0, 1)$.
3. **(Ponto de Ruptura de $50\%$):** Para qualquer amostra $\mathbf{x} = (x_1, \dots, x_n) \in \mathbb{R}^n$ de valores distintos ($n \ge 3$), o ponto de ruptura por substituição (*finite-sample replacement breakdown point*) de Donoho–Huber da mediana amostral $\tilde{x}$ e do estimador de escala $\text{MAD}(\mathbf{x})$ converge assintoticamente para $\frac{1}{2} = 50\%$, ao passo que o da média $\bar{x}$ e do desvio-padrão $s$ é $\frac{1}{n} \to 0\%$.

**Hipóteses.** Na Parte 1, $P, Q \in \Delta_{B-1}^\circ$ (interior do simplex). Na Parte 2, $X \sim \mathcal{N}(\mu, \sigma^2)$ com $\sigma > 0$. Na Parte 3, $x_1, \dots, x_n$ são reais distintos (garantindo $\text{MAD}(\mathbf{x}) > 0$).

**Demonstração.**

*Parte 1 (Desigualdade de Gibbs / Jensen e PSI).* A função $\phi(u) := -\ln u$ é **estritamente convexa** em $(0, +\infty)$, pois $\phi''(u) = \frac{1}{u^2} > 0$ para todo $u > 0$. Como $\sum_{i=1}^B P_i = 1$ com $P_i > 0$, a Desigualdade de Jensen aplicada à variável aleatória positiva $U_i = Q_i / P_i$ sob a medida $P$ fornece:

$$D_{KL}(P\|Q) = \sum_{i=1}^B P_i \left(-\ln\frac{Q_i}{P_i}\right) = \mathbb{E}_P\big[\phi(U)\big] \ge \phi\!\big(\mathbb{E}_P[U]\big) = -\ln\!\left(\sum_{i=1}^B P_i \frac{Q_i}{P_i}\right) = -\ln\!\left(\sum_{i=1}^B Q_i\right) = -\ln(1) = 0$$

Como $\phi$ é **estritamente** convexa e $P_i > 0$ para todo $i$, a igualdade na Desigualdade de Jensen ocorre se, e somente se, $U$ for constante igual a $\mathbb{E}_P[U] = 1$, isto é, $Q_i / P_i = 1 \iff P_i = Q_i$ para todo $i \in \{1, \dots, B\}$.

Por simetria, também vale $D_{KL}(Q\|P) \ge 0$ com igualdade sse $P = Q$. Decompondo o PSI:

$$\begin{aligned}
\text{PSI}(P, Q) &= \sum_{i=1}^B (P_i - Q_i)\ln\!\left(\frac{P_i}{Q_i}\right) = \sum_{i=1}^B P_i \ln\!\left(\frac{P_i}{Q_i}\right) - \sum_{i=1}^B Q_i \ln\!\left(\frac{P_i}{Q_i}\right) \\
&= \sum_{i=1}^B P_i \ln\!\left(\frac{P_i}{Q_i}\right) + \sum_{i=1}^B Q_i \ln\!\left(\frac{Q_i}{P_i}\right) = D_{KL}(P\|Q) + D_{KL}(Q\|P) \ge 0
\end{aligned}$$

Como soma de dois termos não-negativos, $\text{PSI}(P, Q) = 0 \iff D_{KL}(P\|Q) = 0 \text{ e } D_{KL}(Q\|P) = 0 \iff P = Q$.

*Parte 2 (Fator de Consistência Normal do MAD).* Se $X \sim \mathcal{N}(\mu, \sigma^2)$, sua densidade é simétrica em torno de $\mu$, logo $\operatorname{mediana}(X) = \mu$. Seja $Z := \frac{X - \mu}{\sigma} \sim \mathcal{N}(0, 1)$. Como $|X - \mu|$ tem função de distribuição estritamente crescente e contínua em $[0, +\infty)$, seu quantil $0{,}5$ (o $\text{MAD}$) é o único real $c > 0$ tal que $\mathbb{P}(|X - \mu| \le c) = \frac{1}{2}$. Padronizando:

$$\frac{1}{2} = \mathbb{P}\!\left(\left|\frac{X - \mu}{\sigma}\right| \le \frac{c}{\sigma}\right) = \mathbb{P}\!\left(-\frac{c}{\sigma} \le Z \le \frac{c}{\sigma}\right) = \Phi\!\left(\frac{c}{\sigma}\right) - \Phi\!\left(-\frac{c}{\sigma}\right)$$

Usando a simetria da normal padrão $\Phi(-z) = 1 - \Phi(z)$:

$$\frac{1}{2} = \Phi\!\left(\frac{c}{\sigma}\right) - \left[1 - \Phi\!\left(\frac{c}{\sigma}\right)\right] = 2\Phi\!\left(\frac{c}{\sigma}\right) - 1 \implies \Phi\!\left(\frac{c}{\sigma}\right) = \frac{3}{4} = 0{,}75$$

Invertendo $\Phi$ (estritamente crescente em $\mathbb{R}$), obtemos:

$$\text{MAD}(X) = c = \Phi^{-1}(0{,}75)\,\sigma \approx 0{,}67448975\,\sigma$$

Logo, $\hat{\sigma}_{\text{MAD}} := \frac{\text{MAD}}{\Phi^{-1}(0{,}75)} \approx 1{,}4826\,\text{MAD}$ é consistente para $\sigma$ sob normalidade, e o *Modified Z-Score* $M_i = \frac{x_i - \tilde{x}}{\hat{\sigma}_{\text{MAD}}} = \frac{0{,}6745\,(x_i - \tilde{x})}{\text{MAD}}$ reduz-se assintoticamente ao Z-Score padrão.

*Parte 3 (Ponto de Ruptura de $50\%$).* Para um estimador de locação $T$ (resp. de escala $S > 0$), seja $\mathcal{C}_m(\mathbf{x})$ o conjunto de todas as amostras $\mathbf{x}' \in \mathbb{R}^n$ obtidas substituindo no máximo $m$ coordenadas de $\mathbf{x}$ por valores arbitrários. O ponto de ruptura finito é $\varepsilon_n^*(T) := \min\left\{\frac{m}{n} : \sup_{\mathbf{x}' \in \mathcal{C}_m(\mathbf{x})} |T(\mathbf{x}')| = +\infty\right\}$ (e para escala, exige-se ausência tanto de explosão $S(\mathbf{x}') \to +\infty$ quanto de implosão $S(\mathbf{x}') \to 0$). Ordenemos a amostra original como $x_{(1)} < x_{(2)} < \dots < x_{(n)}$, definindo sua amplitude $R := x_{(n)} - x_{(1)} > 0$ e o menor espaçamento $\delta_{\min} := \min_{1 \le j \le n-1}(x_{(j+1)} - x_{(j)}) > 0$.

1. **Resistência até $m \le \lfloor (n - 1)/2 \rfloor$:** Ao substituir $m \le \lfloor (n - 1)/2 \rfloor$ pontos, restam $n - m \ge \lceil (n + 1)/2 \rceil > n/2$ observações originais inalteradas em $[x_{(1)}, x_{(n)}]$. Como mais da metade da amostra $\mathbf{x}'$ reside em $[x_{(1)}, x_{(n)}]$, a mediana contaminada satisfaz necessariamente $\tilde{x}' \in [x_{(1)}, x_{(n)}]$ (limitada!). Consequentemente, para todas as $n - m > n/2$ observações originais intactas, temos $|x_i' - \tilde{x}'| \le x_{(n)} - x_{(1)} = R$, donde $\text{MAD}(\mathbf{x}') \le R < +\infty$ (não explode). Ademais, como quaisquer dois pontos originais distintos distam ao menos $\delta_{\min}$, no máximo $1$ ponto original pode coincidir com $\tilde{x}'$; para $m \le \lfloor (n - 1)/2 \rfloor - 1$ (e para implosão exata a $0$, bastam $m = \lfloor n/2 \rfloor$ pontos colocados em $\tilde{x}'$ quando $n$ é par ou $(n-1)/2$ pontos colocados em $x_j = \tilde{x}'$ para produzir $\lceil (n+1)/2 \rceil$ zeros nos desvios), logo a implosão requer ao menos $m \ge \lfloor (n - 1)/2 \rfloor$.
2. **Ruptura em $m = \lfloor n/2 \rfloor + 1$:** Substituindo $m = \lfloor n/2 \rfloor + 1 > n/2$ observações por valores $M, M+1, \dots, M+m-1$ com $M \to +\infty$ (ou metade em $+M$ e os demais fixos), mais da metade da amostra diverge, forçando $\tilde{x}' \to +\infty$; analogamente, enviando $\lfloor n/2 \rfloor + 1$ observações para $+M$ e mantendo $\lfloor (n-1)/2 \rfloor$ em $x_{(1)}$, tem-se $\tilde{x}' \to +\infty$, ou enviando $\lfloor n/2 \rfloor$ pontos para $+M$ e $1$ ponto para $-M$ força $\text{MAD}(\mathbf{x}') \to +\infty$.

Portanto, para ambos $\tilde{x}$ e $\text{MAD}$ (tanto para explosão quanto para implosão), o ponto de ruptura finito situa-se em $\frac{\lfloor (n-1)/2 \rfloor}{n}$ ou $\frac{\lfloor n/2 \rfloor + 1}{n}$, cujo limite exato quando $n \to \infty$ é:

$$\lim_{n \to \infty} \varepsilon_n^*(\tilde{x}) = \lim_{n \to \infty} \varepsilon_n^*(\text{MAD}) = \frac{1}{2} = 50\%$$

Em contraste, para a média $\bar{x}$ e o desvio-padrão $s$, substituir apenas $m = 1$ observação por $M \to +\infty$ faz $|\bar{x}'| \to +\infty$ e $s' \to +\infty$, resultando em $\varepsilon_n^*(\bar{x}) = \varepsilon_n^*(s) = \frac{1}{n} \to 0\%$. $\qquad \blacksquare$

> **Observação de Rigor:** A desigualdade de Jensen utilizada na Parte 1 mostra ainda por que o PSI não é uma métrica estrita no sentido topológico (não satisfaz a desigualdade triangular), mas constitui uma *pré-métrica simétrica* ($f$-divergência gerada por $f(u) = (u - 1)\ln u$) cuja expansão local de segunda ordem coincide com a métrica de informação de Fisher ($\text{PSI}(P, P + \delta) \approx \sum_i \delta_i^2 / P_i$).

---

### Teorema 6.4 — Caracterização Medida-Teórica do *Look-Ahead Bias* via Filtrações Bi-Temporais

**Enunciado.** Seja $(\Omega, \mathcal{F}, \mathbb{P})$ um espaço de probabilidade completo munido de um campo estocástico bi-temporal de observações econômico-financeiras $\{X(t_{\text{ref}}, t_{\text{avail}}) : (t_{\text{ref}}, t_{\text{avail}}) \in \mathbb{T}^2,\; t_{\text{avail}} \ge t_{\text{ref}}\}$ tomando valores em $\mathbb{R}^d$. Para cada instante de decisão $\tau \in \mathbb{T}$, defina a **filtração causal (*Point-in-Time*)**:

$$\mathcal{F}_\tau := \sigma\!\Big(\big\{X(t_{\text{ref}}, t_{\text{avail}}) : t_{\text{avail}} \le \tau\big\}\Big)$$

1. **(Realizabilidade Física $\iff$ Mensurabilidade):** Uma regra de decisão $w_\tau : \Omega \to \mathcal{A}$ (onde $\mathcal{A}$ é um espaço de ações mensurável, ex.: $\mathcal{A} \subset \mathbb{R}^m$) depende exclusivamente do histórico de dados fisicamente disponíveis até o instante $\tau$ se, e somente se, $w_\tau$ for **$\mathcal{F}_\tau$-mensurável**.
2. **(Inflação Artificial de Desempenho / "Alpha Fantasma"):** Seja $\mathcal{A}$ um conjunto finito de ações admissíveis e $R(a) \in L^1(\Omega, \mathcal{F}, \mathbb{P})$ o retorno/recompensa integrável associado a cada ação $a \in \mathcal{A}$. Se um *backtest* violar a mensurabilidade utilizando uma $\sigma$-álgebra ampliada (antecipativa) $\mathcal{G}$ tal que $\mathcal{F}_\tau \subseteq \mathcal{G} \subseteq \mathcal{F}$ (por exemplo, $\mathcal{G} = \sigma(\{X(t_{\text{ref}}, t_{\text{avail}}) : t_{\text{ref}} \le \tau\})$ incorporando revisões futuras do PIB ou *bfill*), então o ganho ótimo esperado sob $\mathcal{G}$ domina sistematicamente o ganho realizável sob $\mathcal{F}_\tau$:
   $$\mathbb{E}\!\left[\max_{a \in \mathcal{A}} \mathbb{E}\big[R(a) \mid \mathcal{G}\big]\right] \ge \mathbb{E}\!\left[\max_{a \in \mathcal{A}} \mathbb{E}\big[R(a) \mid \mathcal{F}_\tau\big]\right]$$
   com **desigualdade estrita** (Alpha Fantasma $> 0$) sempre que existir probabilidade positiva de que a informação antecipativa $\mathcal{G} \setminus \mathcal{F}_\tau$ altere estritamente a ação ótima sob $\mathcal{G}$ com ganho condicional superior ao da ação ótima causal.

**Hipóteses.** Espaço de probabilidade $(\Omega, \mathcal{F}, \mathbb{P})$, invariante física $t_{\text{avail}} \ge t_{\text{ref}}$, conjunto finito de ações $\mathcal{A} = \{a_1, \dots, a_M\}$ (ou compacto com $a \mapsto R(a, \omega)$ contínua e dominada por uma variável integrável) e integrabilidade $\mathbb{E}[|R(a)|] < \infty$ para todo $a \in \mathcal{A}$.

**Demonstração.**

*Parte 1 (Caracterização por Mensurabilidade).* Primeiro, observe que $\{\mathcal{F}_\tau\}_{\tau \in \mathbb{T}}$ é efetivamente uma filtração: se $\tau_1 \le \tau_2$, então $\{t_{\text{avail}} \le \tau_1\} \subseteq \{t_{\text{avail}} \le \tau_2\}$, donde $\mathcal{F}_{\tau_1} \subseteq \mathcal{F}_{\tau_2} \subseteq \mathcal{F}$. Seja $\mathcal{X}_\tau := \big(X(t_{\text{ref}}, t_{\text{avail}})\big)_{t_{\text{avail}} \le \tau}$ o processo colecionando todos os dados disponíveis até $\tau$ (tomando valores no espaço produto $\mathbb{R}^{I_\tau}$ equipado com a $\sigma$-álgebra produto $\mathcal{B}(\mathbb{R}^{I_\tau})$). Pelo **Lema de Doob–Dynkin**, uma aplicação $w_\tau : \Omega \to \mathcal{A}$ (para $\mathcal{A}$ espaço de Borel padrão, como $\mathbb{R}^m$) é $\mathcal{F}_\tau$-mensurável (onde $\mathcal{F}_\tau = \sigma(\mathcal{X}_\tau)$) se, e somente se, existir uma função mensurável determinística $h_\tau : \mathbb{R}^{I_\tau} \to \mathcal{A}$ tal que $w_\tau(\omega) = h_\tau(\mathcal{X}_\tau(\omega))$ para todo $\omega \in \Omega$. Em termos físicos: $w_\tau$ pode ser computada por um algoritmo real no instante $\tau$ **exatamente** quando for $\mathcal{F}_\tau$-mensurável.

*Parte 2 (Dominância do Valor da Informação Antecipativa).* Como $\mathcal{A}$ é finito e cada $R(a) \in L^1$, tanto $U_{\mathcal{G}} := \max_{a \in \mathcal{A}} \mathbb{E}[R(a) \mid \mathcal{G}]$ quanto $U_{\mathcal{F}_\tau} := \max_{a \in \mathcal{A}} \mathbb{E}[R(a) \mid \mathcal{F}_\tau]$ são integráveis (pois $|U_{\mathcal{G}}| \le \sum_{a \in \mathcal{A}} \mathbb{E}[|R(a)| \mid \mathcal{G}] \in L^1$).

Fixe um elemento arbitrário $a \in \mathcal{A}$. Por definição de máximo pontual, vale quase certamente ($\mathbb{P}$-q.c.):

$$\mathbb{E}\big[R(a) \mid \mathcal{G}\big] \le \max_{b \in \mathcal{A}} \mathbb{E}\big[R(b) \mid \mathcal{G}\big]$$

Como $\mathcal{F}_\tau \subseteq \mathcal{G}$, tomamos a esperança condicional $\mathbb{E}[\cdot \mid \mathcal{F}_\tau]$ em ambos os lados. Pela **monotonicidade** da esperança condicional e pela **Propriedade da Torre** ($\mathbb{E}[\mathbb{E}[R(a) \mid \mathcal{G}] \mid \mathcal{F}_\tau] = \mathbb{E}[R(a) \mid \mathcal{F}_\tau]$ q.c.):

$$\mathbb{E}\big[R(a) \mid \mathcal{F}_\tau\big] = \mathbb{E}\!\Big[\mathbb{E}\big[R(a) \mid \mathcal{G}\big] \;\Big|\; \mathcal{F}_\tau\Big] \le \mathbb{E}\!\left[\max_{b \in \mathcal{A}} \mathbb{E}\big[R(b) \mid \mathcal{G}\big] \;\middle|\; \mathcal{F}_\tau\right] \qquad \mathbb{P}\text{-q.c.}$$

*(Equivalentemente, como $g(u_1, \dots, u_M) := \max_{1 \le j \le M} u_j$ é uma função **convexa** em $\mathbb{R}^M$, a desigualdade acima é a Desigualdade de Jensen Condicional aplicada ao vetor aleatório $Y = \big(\mathbb{E}[R(a_1) \mid \mathcal{G}], \dots, \mathbb{E}[R(a_M) \mid \mathcal{G}]\big)$: $g(\mathbb{E}[Y \mid \mathcal{F}_\tau]) \le \mathbb{E}[g(Y) \mid \mathcal{F}_\tau]$ q.c.!)*

Como o lado direito não depende de $a$ e $\mathcal{A}$ é finito, a desigualdade permanece válida quase certamente ao tomarmos o máximo sobre $a \in \mathcal{A}$ no lado esquerdo:

$$\max_{a \in \mathcal{A}} \mathbb{E}\big[R(a) \mid \mathcal{F}_\tau\big] \le \mathbb{E}\!\left[\max_{b \in \mathcal{A}} \mathbb{E}\big[R(b) \mid \mathcal{G}\big] \;\middle|\; \mathcal{F}_\tau\right] \qquad \mathbb{P}\text{-q.c.}$$

Por fim, tomando a esperança incondicional $\mathbb{E}[\cdot]$ em ambos os lados e aplicando novamente a Propriedade da Torre ($\mathbb{E}[\mathbb{E}[\cdot \mid \mathcal{F}_\tau]] = \mathbb{E}[\cdot]$):

$$\mathbb{E}\!\left[\max_{a \in \mathcal{A}} \mathbb{E}\big[R(a) \mid \mathcal{F}_\tau\big]\right] \le \mathbb{E}\!\left[\max_{b \in \mathcal{A}} \mathbb{E}\big[R(b) \mid \mathcal{G}\big]\right]$$

Para caracterizar a desigualdade estrita, seja $a^*_{\mathcal{F}_\tau}$ uma seletora $\mathcal{F}_\tau$-mensurável que atinge o máximo causal e defina a diferença não-negativa:

$$\Delta(\omega) := \max_{b \in \mathcal{A}} \mathbb{E}\big[R(b) \mid \mathcal{G}\big](\omega) - \mathbb{E}\big[R(a^*_{\mathcal{F}_\tau}) \mid \mathcal{G}\big](\omega) \ge 0 \qquad \mathbb{P}\text{-q.c.}$$

Tomando a esperança de $\Delta$ e notando que $\mathbb{E}\big[\mathbb{E}[R(a^*_{\mathcal{F}_\tau}) \mid \mathcal{G}]\big] = \mathbb{E}[R(a^*_{\mathcal{F}_\tau})] = \mathbb{E}\big[\mathbb{E}[R(a^*_{\mathcal{F}_\tau}) \mid \mathcal{F}_\tau]\big] = \mathbb{E}\big[\max_{a \in \mathcal{A}} \mathbb{E}[R(a) \mid \mathcal{F}_\tau]\big]$ (pois $a^*_{\mathcal{F}_\tau}$ é $\mathcal{F}_\tau$-mensurável!), obtemos a fórmula exata do **Alpha Fantasma**:

$$\text{Alpha}_{\text{fantasma}} := \mathbb{E}\!\left[\max_{b \in \mathcal{A}} \mathbb{E}\big[R(b) \mid \mathcal{G}\big]\right] - \mathbb{E}\!\left[\max_{a \in \mathcal{A}} \mathbb{E}\big[R(a) \mid \mathcal{F}_\tau\big]\right] = \mathbb{E}[\Delta] \ge 0$$

Como $\Delta \ge 0$ q.c., tem-se $\text{Alpha}_{\text{fantasma}} > 0$ se, e somente se, $\mathbb{P}(\Delta > 0) > 0$, isto é, sempre que a informação vazada $\mathcal{G}$ identifique, com probabilidade positiva, uma ação com retorno esperado condicional estritamente maior que a escolha causal $a^*_{\mathcal{F}_\tau}$. $\qquad \blacksquare$

> **Observação de Rigor:** O Teorema 6.4 formaliza com total precisão o experimento empírico da Seção 6.8: ao trocar a condição causal `available_date <= decision_date` ($\mathcal{F}_\tau$) por `reference_date <= decision_date` ($\mathcal{G} \supsetneq \mathcal{F}_\tau$), a estratégia adquire acesso ilegal às revisões futuras do PIB que alteram a decisão ótima em $14$ dos $20$ meses ($\mathbb{P}(\Delta > 0) \gg 0$), gerando um $\text{Alpha}_{\text{fantasma}}$ de $+101{,}95\text{ p.p.}$ que jamais poderá ser capturado por qualquer estratégia $\mathcal{F}_\tau$-adaptada no mundo real.

---

### Bibliografia Canônica de Referência
- **Kleppmann, M.** *Designing Data-Intensive Applications: The Big Ideas Behind Reliable, Scalable, and Maintainable Systems*. O'Reilly Media, 2017.
- **Reis, J., & Housley, M.** *Fundamentals of Data Engineering: Plan and Build Robust Data Systems*. O'Reilly Media, 2022.
- **Kimball, R., & Ross, M.** *The Data Warehouse Toolkit: The Definitive Guide to Dimensional Modeling* (3ª ed.). Wiley, 2013.
- **Hughes, T., et al.** *Apache Iceberg: The Definitive Guide — Data Lakehouse Functionality, Performance, and Scalability on the Data Lake*. O'Reilly Media, 2024.
- **Raasveldt, M., & Mühleisen, H.** "DuckDB: An Embeddable Analytical Database." *ACM SIGMOD*, 2019 (e documentação técnica DuckDB / Apache Arrow / Polars, 2024–2026).
- **McKinney, W.** *Python for Data Analysis* (3ª ed.). O'Reilly Media, 2022.
- **López de Prado, M.** *Advances in Financial Machine Learning*. Wiley, 2018.
- **Snodgrass, R. T.** *Developing Time-Oriented Database Applications in SQL*. Morgan Kaufmann, 2000; e **Date, C. J., Darwen, H., & Lorentzos, N.** *Time and Relational Theory* (2ª ed.). Morgan Kaufmann, 2014.
- **Artigos & Casos Seminais:** Codd (1970); Stephens (1970, Teste KS); Brown, Goetzmann, Ibbotson & Ross (1992); Iglewicz & Hoaglin (1993); Elton, Gruber & Blake (1996); Shumway (1997); Orphanides (2001); Siddiqi (2006, PSI em *Credit Risk Scorecards*); Herndon, Ash & Pollin (2014); SEC Release No. 70694 (Knight Capital, 2013).

---

### Treinamento Intensivo e Verificação de Domínio

Para consolidar o domínio técnico, matemático, arquitetural e decisório deste capítulo — abrangendo precisão IEEE 754 vs. `Decimal`, Arquitetura Medalhão, bancos bi-temporais (*Point-in-Time*), APIs oficiais (BCB/SGS, Olinda, SIDRA, FRED, CVM, SEC EDGAR), SQL Analítico (*Window Functions* e *ASOF Joins*), ajuste de *Corporate Actions*, MAD, *Survivorship/Look-Ahead Bias* e os quatro dossiês históricos — avance para o banco completo de exercícios comentados:

➡️ **[Abrir 100 Questões e Gabarito Comentado do Capítulo 6](../questoes/cap06_100_questoes_e_gabarito.md)**
