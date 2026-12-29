window.HANDBOOK_PARTS = window.HANDBOOK_PARTS || [];

window.HANDBOOK_PARTS.push(
  // =========================================================================
  // MÓDULO IV — MESA QUANT, ECONOMETRIA & MAESTRIA (NÍVEL 4)
  // =========================================================================
  {
    id: "cap-09",
    num: 9,
    module: "Módulo IV · Mesa Quant & Maestria (Nível 4)",
    title: "Força Relativa & Rotação Setorial (Gráfico RRG — 4 Quadrantes)",
    readTime: "8 min",
    level: "Nível 4",
    summary: "Como rastrear para onde o dinheiro institucional está migrando usando RS-Ratio, RS-Momentum e o ciclo dos 4 quadrantes do RRG.",
    html: `
      <p>Grandes fundos não entram e saem de todos os setores ao mesmo tempo. Eles rotacionam capital continuamente — saindo de bancos para commodities, de exportadoras para utilidade pública, ou da B3 para ETFs globais. O <strong>RRG (Relative Rotation Graph)</strong>, disponível na <strong>Aba 4</strong>, transforma essa rotação em um radar visual de 4 quadrantes.</p>

      <h2>1. Os Dois Eixos do RRG (Centrados em 100)</h2>
      <ul>
        <li><strong>Eixo X — RS-Ratio (Tendência de Força Relativa):</strong> mede se o setor/ativo está superando (<code>&gt; 100</code>) ou perdendo (<code>&lt; 100</code>) para o benchmark (<code>^BVSP</code>).</li>
        <li><strong>Eixo Y — RS-Momentum (Aceleração da Força Relativa):</strong> mede se a força relativa está <em>acelerando</em> (<code>&gt; 100</code>) ou <em>desacelerando</em> (<code>&lt; 100</code>).</li>
      </ul>

      <h2>2. O Ciclo Horário dos 4 Quadrantes</h2>
      <table class="hb-table">
        <thead>
          <tr><th>Quadrante</th><th>Coordenadas</th><th>Significado Institucional</th><th>Ação do Trader</th></tr>
        </thead>
        <tbody>
          <tr><td><strong style="color:var(--blue);">MELHORANDO</strong></td><td class="mono">X &lt; 100, Y &gt; 100</td><td>Ainda atrás do índice, mas ganhando momentum rápido (dinheiro novo entrando).</td><td><strong>Ponto doce de antecipação:</strong> preparar lista de compras dos melhores papéis do setor.</td></tr>
          <tr><td><strong class="up">LIDERANDO</strong></td><td class="mono">X &gt; 100, Y &gt; 100</td><td>Superando o índice com força crescente (líderes do ciclo).</td><td><strong>Manter / surfar tendência:</strong> operar pullbacks a favor; não vender cedo demais.</td></tr>
          <tr><td><strong style="color:var(--amber);">ENFRAQUECENDO</strong></td><td class="mono">X &gt; 100, Y &lt; 100</td><td>Ainda acima do índice, mas perdendo velocidade (realização institucional).</td><td><strong>Proteger lucros:</strong> subir stops, evitar novas compras agressivas neste setor.</td></tr>
          <tr><td><strong class="down">ATRASADO</strong></td><td class="mono">X &lt; 100, Y &lt; 100</td><td>Perdendo do benchmark e desacelerando.</td><td><strong>Evitar compras</strong> (ou usar como ponta vendida em Long &amp; Short).</td></tr>
        </tbody>
      </table>

      <div class="callout callout-panel">
        <div class="callout-title">Na Prática no eco_workbench (Aba 4 → RRG)</div>
        <p style="margin:0;">Comece com <code>Por Setor</code> para enxergar quais setores estão saindo de <strong>MELHORANDO → LIDERANDO</strong> (a bolinha maior marca a semana atual e a cauda mostra as 5 semanas anteriores). Em seguida, troque o seletor para <code>Por Ativo</code> para encontrar os líderes individuais dentro daquele setor!</p>
      </div>
    `,
    quiz: {
      question: "Um setor estava em ATRASADO há 4 semanas, mas sua trilha no RRG agora aponta para nordeste entrando em MELHORANDO (RS-Momentum > 100). O que isso indica?",
      options: [
        "O setor já subiu tudo que tinha para subir e deve ser vendido imediatamente.",
        "O setor ainda acumula desempenho atrás do benchmark, mas começou a ganhar aceleração relativa — é o momento ideal de colocar seus ativos no radar.",
        "O benchmark caiu para zero.",
        "Indica erro nos dados do DuckDB."
      ],
      correct: 1,
      explanation: "A rotação típica no RRG ocorre no sentido horário (Atrasado → Melhorando → Liderando → Enfraquecendo). Entrar no radar na transição Melhorando → Liderando captura a maior parte do movimento institucional."
    }
  },

  {
    id: "cap-10",
    num: 10,
    module: "Módulo IV · Mesa Quant & Maestria (Nível 4)",
    title: "Quant Lab: Otimização HRP/CVaR, Macro-Fatores (OLS), Pairs & Stress",
    readTime: "12 min",
    level: "Nível 4",
    summary: "Domine os 4 motores quantitativos da Aba 4: alocação robusta HRP/Min-CVaR, decomposição macro OLS HAC, cointegração e Monte Carlo em blocos.",
    html: `
      <p>A <strong>Aba 4 (Quant Lab)</strong> reúne ferramentas originalmente restritas a mesas proprietárias e fundos quantitativos — todas adaptadas para rodar em segundos na sua CPU local.</p>

      <h2>1. Otimização de Carteiras: Por que HRP vence Markowitz Clássico?</h2>
      <p>Na otimização tradicional de Markowitz (<code>Máximo Sharpe</code>), pequenas mudanças nas estimativas de retorno esperado fazem o algoritmo concentrar 80% do dinheiro em apenas 1 ou 2 ativos (fenômeno conhecido como <em>error maximization</em> por inverter a matriz de covariância).</p>
      <ul>
        <li><strong>HRP (Hierarchical Risk Parity — López de Prado):</strong> agrupa os ativos em uma árvore hierárquica por correlação (clusterização de Ward) e distribui o risco recursivamente entre os clusters <em>sem inverter matrizes</em>. Resultado: carteiras muito mais estáveis fora da amostra!</li>
        <li><strong>Min-CVaR (95%):</strong> escolhe pesos que minimizam a perda média nos 5% piores pregões (foco em sobreviver a crises de cauda).</li>
        <li><strong>Mínima Volatilidade:</strong> minimiza o desvio-padrão total da carteira (excelente base defensiva).</li>
      </ul>

      <h2>2. Decomposição Macro-Fatorial (OLS com Erros Robustos Newey-West HAC)</h2>
      <p>Você compra <code>PETR4.SA</code> achando que está apostando só na empresa — mas quanto da variação diária vem do <code>^BVSP</code>, do <code>USDBRL=X</code>, do <code>BZ=F</code> (Brent) ou do <code>^GSPC</code>?</p>
      <div class="callout callout-math">
        <div class="callout-title">Como Ler a Tabela de Regressão OLS HAC</div>
        <ul>
          <li><strong>R² e Adj R²:</strong> fração da variância do ativo explicada pelos fatores macro (ex.: <code>R² = 0,48</code> significa que 48% do movimento vem do macro, e 52% é idiossincrático da empresa).</li>
          <li><strong>Coef (Beta):</strong> sensibilidade a cada fator mantendo os demais constantes.</li>
          <li><strong>p-Valor &lt; 0,05 (em verde):</strong> estatisticamente significativo ao nível de 95% (já corrigido contra autocorrelação e heterocedasticidade via <strong>Newey-West HAC</strong>!).</li>
          <li><strong>Alpha anual (%):</strong> retorno anualizado que sobrou acima do que os fatores macro explicariam.</li>
        </ul>
      </div>

      <h2>3. Pairs Trading &amp; Cointegração (Engle-Granger)</h2>
      <p><strong>Atenção à diferença crucial:</strong> <em>Correlação</em> mede se dois ativos sobem juntos no curto prazo; dois ativos correlacionados ainda podem se afastar para sempre! <strong>Cointegração</strong> testa se existe uma combinação linear estacionária (<code>Spread = log(A) − β·log(B)</code>) que tende a <em>reverter à média</em>.</p>
      <ul>
        <li><strong>p-Valor (Engle-Granger) &lt; 0,05:</strong> forte evidência estatística de cointegração.</li>
        <li><strong>Hedge Ratio (β):</strong> proporção financeira entre a ponta comprada e a ponta vendida.</li>
        <li><strong>Half-Life (dias):</strong> tempo médio (modelo Ornstein-Uhlenbeck) para metade de um desvio do spread fechar. Ideal para swing trade: entre <strong>5 e 30 pregões</strong>.</li>
        <li><strong>Z-Score:</strong> distância atual do spread em desvios-padrão. <code>Z &gt;= +2,0</code> sinaliza <em>SHORT A / LONG B</em>; <code>Z &lt;= -2,0</code> sinaliza <em>LONG A / SHORT B</em>.</li>
      </ul>

      <h2>4. Stress Testing &amp; Monte Carlo (Stationary Block Bootstrap)</h2>
      <p>Simulações de Monte Carlo ingênuas sorteiam retornos de uma curva Normal — subestimando crashes. O <code>eco_workbench</code> usa <strong>Stationary Block Bootstrap</strong>: sorteia <em>blocos consecutivos de dias reais</em> da sua amostra, preservando agrupamento de volatilidade e caudas gordas!</p>
      <ul>
        <li>Olhe sempre a linha <strong>P5 (Cauda)</strong>: representa um cenário ruim realista (5% piores trajetórias) no horizonte escolhido — pergunte-se se você aguentaria psicologicamente ver esse número na sua conta.</li>
        <li>Compare com as badges de <strong>Stress Histórico</strong> (COVID-2020, Joesley Day, Crise 2008, Choque de Juros +300 bps).</li>
      </ul>
    `,
    quiz: {
      question: "No Scanner de Pairs Trading (Aba 4), o par ITUB4 × BBDC4 apresenta p-valor = 0,02, Half-Life = 12 dias e Z-Score = +2,4. Qual a interpretação correta?",
      options: [
        "Os ativos não têm relação estatística.",
        "Há evidência de cointegração (p < 0,05), reversão relativamente rápida (12 dias) e o spread está esticado +2,4 desvios acima da média — sinal de SHORT ITUB4 / LONG BBDC4.",
        "Deve-se comprar ambos os ativos alavancados.",
        "Half-Life de 12 dias significa que o ativo vai falir em 12 dias."
      ],
      correct: 1,
      explanation: "Z-Score >= +2,0 significa que o primeiro ativo (A) está estatisticamente caro em relação ao segundo (B) frente ao equilíbrio histórico, gerando o sinal clássico de convergência SHORT A / LONG B."
    }
  },

  {
    id: "cap-11",
    num: 11,
    module: "Módulo IV · Mesa Quant & Maestria (Nível 4)",
    title: "Diário de Trades, Expectativa Matemática, MAE/MFE & Psicologia",
    readTime: "10 min",
    level: "Nível 4",
    summary: "Como transformar seus próprios erros e acertos em vantagem estatística real usando a Aba 6 (Round-Trip Journal).",
    html: `
      <p>Existe um segredo pouco falado nas mesas profissionais: <strong>você não melhora lendo mais 50 livros de padrões gráficos — você melhora auditando os seus últimos 30 trades</strong>. A <strong>Aba 6 (Diário de Trades)</strong> existe para transformar suas operações em um laboratório científico sobre você mesmo.</p>

      <h2>1. Os 4 Números que Definem se Você Tem Edge Real</h2>
      <div class="callout callout-math">
        <div class="callout-title">Métricas de Qualidade Operacional</div>
        <div class="formula-box">
          R-Multiplo      = P&amp;L_Liquido / Risco_Inicial (1R)<br/>
          Payoff          = Ganho_Medio_dos_Acertos / Perda_Media_dos_Erros<br/>
          Profit_Factor   = Soma_dos_Lucros / |Soma_das_Perdas|<br/>
          Expectativa (E) = (Win_Rate × Ganho_Medio) − ((1 − Win_Rate) × Perda_Media)
        </div>
      </div>
      <table class="hb-table">
        <thead>
          <tr><th>Métrica</th><th>Zona de Perigo</th><th>Zona Saudável</th><th>Excelência Profissional</th></tr>
        </thead>
        <tbody>
          <tr><td><strong>Expectativa (E)</strong></td><td class="down">&lt;= R$ 0</td><td class="up">&gt; R$ 0</td><td class="up">Consistente em +0,3R ou mais por trade</td></tr>
          <tr><td><strong>Profit Factor</strong></td><td class="down">&lt; 1,10</td><td class="up">1,40 – 1,99</td><td class="up">&gt;= 2,00 (com amostra &gt;= 30 trades)</td></tr>
          <tr><td><strong>R-Múltiplo Médio</strong></td><td class="down">&lt; 0,0R</td><td class="up">+0,20R a +0,45R</td><td class="up">&gt; +0,50R</td></tr>
        </tbody>
      </table>

      <h2>2. MAE e MFE: O Raio-X Cirúrgico dos Seus Stops e Alvos</h2>
      <p>O <code>eco_workbench</code> cruza automaticamente cada entrada do Diário com as mínimas e máximas reais gravadas no DuckDB durante o período do trade para calcular:</p>
      <ul>
        <li><strong>MAE (Maximum Adverse Excursion %):</strong> o pior calor que o trade deu antes de encerrar. Se seus trades vencedores raramente passam de <code>-2,5%</code> de MAE, mas você usa stop de <code>-8%</code>, seu stop está largo demais (desperdiçando tamanho de posição). Se você toma muito stop e o papel sobe logo depois, seu stop está curto demais!</li>
        <li><strong>MFE (Maximum Favorable Excursion %):</strong> o máximo de lucro aberto que o trade chegou a atingir. Se seus trades chegam a <code>+10%</code> de MFE mas você fecha com <code>+2%</code>, você está devolvendo lucro demais (precisa melhorar trailing stop ou realização parcial).</li>
      </ul>

      <h2>3. O Custo Financeiro da Indisciplina</h2>
      <div class="callout callout-warn">
        <div class="callout-title">Olhe a Tabela "POR DISCIPLINA" na Aba 6!</div>
        <p style="margin:0;">Ao classificar honestamente cada operação como <code>SEGUIU_PLANO</code>, <code>FOMO</code>, <code>MOVEU_STOP</code>, <code>SAIDA_PREMATURA</code>, <code>SEM_STOP</code> ou <code>OVERTRADING</code>, você descobre rapidamente uma verdade libertadora: muitas vezes sua estratégia <strong>já é lucrativa</strong> quando marcada como <code>SEGUIU_PLANO</code>, e 100% do seu prejuízo está concentrado em 4 ou 5 trades de <code>FOMO</code> ou <code>MOVEU_STOP</code>. Eliminar esses erros dobra seu resultado sem mudar nenhum indicador!</p>
      </div>
    `,
    quiz: {
      question: "Ao revisar a tabela 'POR DISCIPLINA' no Diário de Trades (Aba 6), você percebe que trades 'SEGUIU_PLANO' têm média de +0,6R e lucro de R$ 8.000, enquanto 4 trades de 'FOMO' geraram -R$ 6.500. Qual a conclusão mais eficaz?",
      options: [
        "Trocar imediatamente de indicadores e abandonar o setup.",
        "Sua estratégia tem vantagem estatística real; a prioridade máxima é aplicar o checklist pré-trade e a auditoria do Mentor para eliminar entradas por FOMO.",
        "Aumentar o risco para 5% nos próximos trades para recuperar os R$ 6.500.",
        "Parar de registrar trades ruins no diário."
      ],
      correct: 1,
      explanation: "Separar erro de estratégia de erro de execução é o maior salto de maturidade de um trader. Sem o Diário categorizado, o iniciante joga fora um setup lucrativo achando que 'o mercado não funciona'."
    }
  },

  {
    id: "cap-12",
    num: 12,
    module: "Módulo IV · Mesa Quant & Maestria (Nível 4)",
    title: "Procedimentos Operacionais Padrão (SOPs) & Copiloto IA Local",
    readTime: "9 min",
    level: "Nível 4",
    summary: "Os 3 roteiros oficiais (Diário de 15 min, Semanal e Mensal) + como usar o Copiloto IA CPU, Mentor Pré-Trade, Alertas e Notas BM25.",
    html: `
      <p>Conhecimento sem rotina vira teoria esquecida na hora do pregão. Este capítulo condensa todo o curso em <strong>3 Procedimentos Operacionais Padrão (SOPs)</strong> que você pode seguir mecanicamente todas as semanas usando o <code>eco_workbench</code>.</p>

      <h2>SOP 1 · Rotina Diária de 15 Minutos (Pré ou Pós-Pregão)</h2>
      <ol>
        <li><strong>Atualizar &amp; Medir a Maré (2 min):</strong> abra <code>http://127.0.0.1:8000</code>, clique em <code>↻ Atualizar Mercado</code> e leia o <strong>Semáforo de Regime Macro</strong> + <strong>Briefing Diário</strong> no Copiloto IA (<code>✦ Copiloto IA → ⚡ Gerar Briefing Diário</code>).</li>
        <li><strong>Filtrar Candidatos (4 min):</strong> abra a <strong>Aba 3 (Screener DuckDB)</strong> e rode 1 preset compatível com o regime atual (ex.: <em>Tendência + Pullback</em> ou <em>Rompimento Institucional</em>). Selecione no máximo 2 ou 3 candidatos.</li>
        <li><strong>Validar &amp; Dimensionar (5 min):</strong> clique no candidato para abrir na <strong>Aba 1</strong>. Leia a <em>Leitura Rápida do Ativo</em>, confira SMA 50/200 e Volume, preencha a <strong>Calculadora de Sizing</strong> (risco ≤ 1%), verifique todos os <strong>Guardrails</strong> e rode <code>✦ Auditar c/ Mentor</code>.</li>
        <li><strong>Executar/Simular &amp; Registrar (4 min):</strong> se o plano tirou nota &gt;= 80 no Mentor, execute (ou clique em <code>⚡ Simular no Paper</code>), cadastre alertas de stop/alvo na <strong>Aba 5</strong> e anote sua tese nas <strong>Notas BM25</strong>.</li>
      </ol>

      <h2>SOP 2 · Revisão Semanal (30 Minutos no Fim de Semana)</h2>
      <ul>
        <li><strong>Aba 4 (RRG):</strong> verifique quais setores estão migrando de <em>MELHORANDO → LIDERANDO</em> e quais entraram em <em>ENFRAQUECENDO</em>.</li>
        <li><strong>Aba 1 (Heatmap de Correlação):</strong> cheque se suas posições abertas não ficaram excessivamente correlacionadas (&gt; 0,78).</li>
        <li><strong>Aba 6 (Diário de Trades):</strong> encerre trades fechados na semana, preencha o <em>post-mortem</em> honestamente e revise MAE/MFE e tags de disciplina.</li>
      </ul>

      <h2>SOP 3 · Revisão Mensal Macro-Real (45 Minutos)</h2>
      <ul>
        <li><strong>Aba 2 (Carteira Real):</strong> ative <code>Retorno Real (IPCA)</code>, deixe o Rf em branco (CDI histórico BCB) e compare sua curva <strong>TWR</strong> contra o benchmark e seu <strong>MWR/TIR</strong> real.</li>
        <li><strong>Aba 4 (Curva Tesouro + Otimização HRP + Stress):</strong> reavalie o juro real da NTN-B, compare os pesos atuais da carteira contra o peso sugerido pelo <strong>HRP / Min-CVaR</strong> e rode o <strong>Stress Test + Monte Carlo</strong> para checar seu risco de cauda (P5).</li>
      </ul>

      <h2>Extraindo o Máximo do Copiloto IA Local (100% CPU)</h2>
      <div class="callout callout-panel">
        <div class="callout-title">3 Formas de Usar o Copiloto IA (Gaveta ✦ no Topo)</div>
        <ul>
          <li><strong>Briefing Diário Instantâneo:</strong> resume maiores altas/quedas, ativos sobrevendidos/sobrecomprados por RSI, anomalias de volume (&gt;= 1,8x) e status da sua carteira em 1 clique.</li>
          <li><strong>Perguntas Analíticas (Tool-Calling Zero Alucinação):</strong> pergunte em português (ex.: <em>"Quais ativos estão sobrevendidos com RSI &lt; 35?"</em>). O sistema executa queries reais no DuckDB antes de responder (e se você tiver o <strong>Ollama</strong> rodando localmente com um modelo CPU leve como <code>qwen2.5:3b</code>, ele redige a síntese em cima dos números exatos).</li>
          <li><strong>Memória de Research (Busca BM25):</strong> salve teses de investimento, múltiplos e catalisadores por ticker. Antes de comprar de novo um papel meses depois, busque na barra BM25 para reler o que você mesmo pensava no passado!</li>
        </ul>
      </div>
    `,
    quiz: {
      question: "Por que o Copiloto IA do eco_workbench executa ferramentas determinísticas no DuckDB/SQLite ANTES de formular respostas?",
      options: [
        "Apenas para gastar mais CPU.",
        "Para eliminar alucinação numérica: todos os preços, RSI, retornos e riscos são calculados exatamente em Python/DuckDB, nunca inventados por um modelo de linguagem.",
        "Porque o SQLite não suporta números.",
        "Para exigir uma GPU dedicada de 24 GB."
      ],
      correct: 1,
      explanation: "Em finanças, um único número alucinado invalida a análise. O padrão determinístico (Tool-Calling grounded em DuckDB) garante 100% de precisão numérica rodando instantaneamente apenas em CPU/RAM."
    }
  }
);

// =========================================================================
// GLOSSÁRIO A–Z COMPLETO (36 TERMOS ESSENCIAIS DO TERMINAL)
// =========================================================================
window.HANDBOOK_GLOSSARY = [
  { term: "1R (Risco Inicial)", cat: "Risco", tab: "Aba 1 & 6", def: "Valor exato em reais que você aceita perder se o stop-loss for atingido. Base de todo Position Sizing disciplinado (normalmente 0,5% a 1,5% do capital)." },
  { term: "Alpha Anualizado", cat: "Quant", tab: "Aba 2 & 4", def: "Retorno excedente gerado por um ativo ou carteira acima do que seria explicado pela sua exposição ao benchmark (Beta) ou fatores macro." },
  { term: "Amplitude de Mercado (Breadth)", cat: "Macro", tab: "Barra Topo", def: "Percentual de ativos do universo operando acima da SMA 50 ou SMA 200. Mede se uma alta do índice é ampla e saudável ou carregada por poucos papéis." },
  { term: "ATR 14 (Average True Range)", cat: "Técnica", tab: "Aba 1", def: "Média móvel (14 pregões) da oscilação verdadeira diária (incluindo gaps). Serve como régua objetiva para posicionar stops fora do ruído normal (ex.: 2x ATR)." },
  { term: "Beta (β)", cat: "Risco", tab: "Aba 1, 2 & 4", def: "Sensibilidade de um ativo/carteira às oscilações do benchmark (ou fator macro). Beta 1,2 indica oscilação média 20% maior que o índice." },
  { term: "Bollinger Bands (20, 2)", cat: "Técnica", tab: "Aba 1", def: "Bandas superior e inferior a ±2 desvios-padrão da média de 20 pregões. Medem compressão e expansão de volatilidade." },
  { term: "CAGR", cat: "Performance", tab: "Aba 1 & 2", def: "Compound Annual Growth Rate — taxa composta de crescimento anualizado equivalente ao retorno acumulado no período." },
  { term: "CDI (BCB SGS 12)", cat: "Macro", tab: "Aba 2 & 5", def: "Taxa livre de risco de referência no Brasil. Usada dinamicamente dia a dia no cálculo de Sharpe e Sortino das carteiras em BRL." },
  { term: "Cointegração (Engle-Granger)", cat: "Quant", tab: "Aba 4", def: "Propriedade estatística onde dois ativos não-estacionários formam um spread estacionário que reverte à média — base matemática do Pairs Trading." },
  { term: "Corporate Actions", cat: "Dados", tab: "Aba 1 & 2", def: "Eventos societários (dividendos, JCP, desdobramentos/splits, bonificações). Separados no banco para garantir Total Return preciso na B3." },
  { term: "Correlação Clusterizada (Ward)", cat: "Risco", tab: "Aba 1", def: "Matriz de correlação reordenada por clusterização hierárquica para agrupar visualmente ativos que caem e sobem juntos." },
  { term: "Curva de Juros (Tesouro Direto)", cat: "Macro", tab: "Aba 4", def: "Estrutura a termo das taxas reais (Tesouro IPCA+) e nominais (Prefixado) por vencimento. Âncora do custo de capital e valuation de ações." },
  { term: "CVaR 95% (Expected Shortfall)", cat: "Risco", tab: "Aba 1, 2 & 4", def: "Perda média observada nos 5% piores pregões. Mede a severidade real do risco de cauda (superior ao VaR tradicional)." },
  { term: "Deflação (Retorno Real IPCA)", cat: "Macro", tab: "Aba 1, 2 & 5", def: "Desconto da inflação acumulada (IPCA / BCB 433) sobre preços ou patrimônio para revelar o ganho real de poder de compra." },
  { term: "Drawdown & Underwater", cat: "Risco", tab: "Aba 2", def: "Queda percentual a partir da máxima histórica anterior da carteira. O gráfico Underwater mostra quanto tempo você ficou 'debaixo d'água'." },
  { term: "DuckDB + Parquet", cat: "Arquitetura", tab: "Global", def: "Banco analítico colunar embutido no Python (sem servidor) que permite rodar o Screener em centenas de ativos em milissegundos usando apenas CPU." },
  { term: "EMA 9 / EMA 21", cat: "Técnica", tab: "Aba 1", def: "Médias móveis exponenciais (dão mais peso aos pregões recentes). Muito usadas para timing de pullbacks e gestão de tendência curta." },
  { term: "Expectativa Matemática (E)", cat: "Diário", tab: "Aba 6", def: "Lucro médio esperado por operação: E = (Acerto × Ganho Médio) - (Erro × Perda Média). Precisa ser positiva para o sistema ganhar dinheiro." },
  { term: "Faca Caindo", cat: "Psicologia", tab: "Aba 1", def: "Armadilha de comprar um ativo apenas porque está 'barato' ou com RSI < 30 enquanto ainda despenca abaixo da SMA 200." },
  { term: "Gap de Abertura (%)", cat: "Técnica", tab: "Aba 1", def: "Diferença percentual entre o preço de abertura de hoje e o fechamento anterior. Grandes gaps refletem notícias fora do pregão." },
  { term: "Half-Life (Ornstein-Uhlenbeck)", cat: "Quant", tab: "Aba 4", def: "Tempo médio (em pregões) para que metade de um desvio do spread de um par cointegrado retorne à média." },
  { term: "Hedge Ratio (β de Par)", cat: "Quant", tab: "Aba 4", def: "Coeficiente OLS que define quantas unidades do ativo B balanceiam 1 unidade do ativo A numa operação Long & Short." },
  { term: "HRP (Hierarchical Risk Parity)", cat: "Quant", tab: "Aba 4", def: "Método moderno de alocação de carteiras que usa árvores de correlação e paridade de risco recursiva sem inverter matrizes instáveis." },
  { term: "MAE / MFE", cat: "Diário", tab: "Aba 6", def: "Maximum Adverse / Favorable Excursion — maior calor contra e maior lucro a favor que um trade atingiu durante sua vida. Calibra stops e alvos." },
  { term: "MWR / TIR (XIRR)", cat: "Performance", tab: "Aba 2 & 5", def: "Money-Weighted Return — taxa interna de retorno considerando datas exatas dos seus aportes e resgates. Mede o resultado real no seu bolso." },
  { term: "Newey-West HAC", cat: "Econometria", tab: "Aba 4 & 5", def: "Correção robusta dos erros-padrão em regressões OLS de séries financeiras contra autocorrelação e heterocedasticidade." },
  { term: "Paper Trading (Simulador)", cat: "Operação", tab: "Aba 1 & 2", def: "Carteira com capital virtual (R$ 100k) para validar setups, position sizing e disciplina antes de arriscar dinheiro real." },
  { term: "Position Sizing", cat: "Risco", tab: "Aba 1", def: "Cálculo da quantidade exata de ações de modo que a distância entre Entrada e Stop corresponda exatamente ao seu limite de risco (ex.: 1%)." },
  { term: "Profit Factor", cat: "Diário", tab: "Aba 6", def: "Razão entre o lucro bruto de todos os trades vencedores e a perda bruta dos perdedores. Acima de 1,5 é saudável; acima de 2,0 é excelente." },
  { term: "RRG (Relative Rotation Graph)", cat: "Quant", tab: "Aba 4", def: "Mapa de 4 quadrantes (Melhorando, Liderando, Enfraquecendo, Atrasado) que rastreia rotação de força relativa vs. benchmark." },
  { term: "RSI 14 (Wilder)", cat: "Técnica", tab: "Aba 1 & 3", def: "Índice de Força Relativa (0–100). Acima de 70 indica sobrecompra (esticado); abaixo de 30 indica sobrevenda (avaliar sempre junto à SMA 200)." },
  { term: "Sharpe & Sortino", cat: "Performance", tab: "Aba 1 & 2", def: "Retorno excedente sobre o CDI por unidade de risco total (Sharpe) ou risco apenas de queda (Sortino). Quanto maior, melhor a eficiência." },
  { term: "SMA 50 / SMA 200", cat: "Técnica", tab: "Aba 1 & 3", def: "Médias móveis simples institucionais. Preço > SMA 50 > SMA 200 caracteriza tendência primária estrutural de alta." },
  { term: "Stationary Block Bootstrap", cat: "Quant", tab: "Aba 4", def: "Monte Carlo que reamostra blocos reais consecutivos de retornos, preservando agrupamento de volatilidade e crises extremas." },
  { term: "TWR (Time-Weighted Return)", cat: "Performance", tab: "Aba 2", def: "Retorno ponderado pelo tempo (estilo cota de fundo), imune a aportes/resgates. É a métrica justa para comparar sua estratégia contra o IBOV/CDI." },
  { term: "Volume Relativo (Vol Rel)", cat: "Técnica", tab: "Aba 1 & 3", def: "Razão entre o volume do pregão e a média dos últimos 20 dias. Leituras >= 1,5x confirmam interesse institucional relevante." }
];
