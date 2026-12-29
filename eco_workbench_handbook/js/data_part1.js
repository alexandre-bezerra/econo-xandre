window.HANDBOOK_PARTS = window.HANDBOOK_PARTS || [];

window.HANDBOOK_PARTS.push(
  // =========================================================================
  // MÓDULO I — FUNDAMENTOS & SOBREVIVÊNCIA (NÍVEL 1)
  // =========================================================================
  {
    id: "cap-01",
    num: 1,
    module: "Módulo I · Fundamentos & Sobrevivência (Nível 1)",
    title: "Filosofia da Mesa Profissional & Arquitetura do eco_workbench",
    readTime: "7 min",
    level: "Nível 1",
    summary: "Por que consistência vem de processo (não de previsões mágicas) e como navegar pelas 6 abas do seu terminal local.",
    html: `
      <p>A maioria das pessoas chega ao mercado financeiro buscando um indicador secreto que "acerte o fundo e venda no topo". Traders institucionais e gestores quantitativos trabalham com uma premissa oposta: <strong>ninguém prevê o próximo pregão com certeza</strong>. O que separa quem sobrevive e multiplica patrimônio de quem devolve tudo em um mês de estresse é um <strong>processo repetível de gestão de risco, seleção estatística e disciplina auditável</strong>.</p>

      <h2>1. Os 4 Pilares do Trader Consistente</h2>
      <ol>
        <li><strong>Contexto Macro (Top-Down):</strong> nunca escolha um papel isolado sem medir antes a direção da maré (juros, câmbio, volatilidade global e amplitude da bolsa).</li>
        <li><strong>Vantagem Estatística (Edge):</strong> opere setups com assimetria favorável — onde você ganha mais quando acerta do que perde quando erra.</li>
        <li><strong>Dimensionamento de Risco (Position Sizing):</strong> nenhuma operação isolada pode ter o poder de machucar seu patrimônio ou abalar sua psicologia.</li>
        <li><strong>Feedback Científico (Contabilidade Real + Diário):</strong> meça seu retorno contra o custo de oportunidade real (<strong>CDI</strong> e <strong>IPCA</strong>) e audite cada trade fechado.</li>
      </ol>

      <div class="vs-grid">
        <div class="vs-card bad">
          <h4 class="down">✕ Postura do Iniciante</h4>
          <ul>
            <li>Abre o gráfico de 5 minutos, vê um candle grande e compra por impulso (FOMO).</li>
            <li>Define o tamanho da compra "pelo saldo livre na corretora".</li>
            <li>Olha só o retorno nominal em reais e ignora inflação e CDI.</li>
            <li>Nunca anota o motivo da entrada nem o custo de ter movido o stop.</li>
          </ul>
        </div>
        <div class="vs-card good">
          <h4 class="up">✓ Postura do Trader Sênior</h4>
          <ul>
            <li>Olha o <strong>Semáforo Macro</strong> e a <strong>Curva de Juros</strong> antes de abrir qualquer ação.</li>
            <li>Filtra líderes de tendência e volume no <strong>Screener DuckDB</strong>.</li>
            <li>Calcula a quantidade exata para arriscar no máximo <strong>1% do capital</strong>.</li>
            <li>Registra tese, stop, alvo e audita Expectativa Matemática no <strong>Diário</strong>.</li>
          </ul>
        </div>
      </div>

      <h2>2. Mapa Completo do eco_workbench (Suas 6 Abas)</h2>
      <table class="hb-table">
        <thead>
          <tr><th>Aba no Painel</th><th>Função Operacional</th><th>Quando Usar</th></tr>
        </thead>
        <tbody>
          <tr><td><strong>1. Terminal Trader</strong></td><td>Grade em tempo real (SSE), gráfico multi-pane LWC v5, Leitura Rápida, Calculadora de Sizing, Treemap e Correlação.</td><td>Todo dia: diagnóstico visual, tamanho de mão e execução simulada.</td></tr>
          <tr><td><strong>2. Carteira Real &amp; Paper</strong></td><td>Livro-razão de transações/proventos, preço médio, P&amp;L, <strong>TWR vs. MWR (TIR)</strong>, Sharpe/CDI e Retorno Real IPCA.</td><td>A cada lançamento real ou simulado (Paper R$ 100k) e fechamento mensal.</td></tr>
          <tr><td><strong>3. Screener DuckDB</strong></td><td>Varredura SQL em milissegundos sobre centenas de ativos + 4 Presets prontos de 1 clique.</td><td>Pré-mercado e pós-mercado para encontrar oportunidades sem achismo.</td></tr>
          <tr><td><strong>4. Quant Lab &amp; RRG</strong></td><td>Otimização HRP/CVaR, Regressão Macro OLS HAC, Pairs/Cointegração, Stress/Monte Carlo, RRG e Curva Tesouro.</td><td>Revisão semanal/mensal e construção estrutural de carteira (Nível 4).</td></tr>
          <tr><td><strong>5. Macro Core &amp; Alertas</strong></td><td>Séries oficiais BCB SGS, IBGE SIDRA, Deflator, VPL/TIR e gerenciador de alertas locais.</td><td>Estudos macroeconômicos, precificação de projetos e criação de gatilhos.</td></tr>
          <tr><td><strong>6. Diário de Trades &amp; Escola</strong></td><td>Trades fechados (Round-Trip), R-Múltiplo, MAE/MFE, Expectativa Matemática e custo da indisciplina.</td><td>Após cada entrada/saída e na auditoria de fim de semana.</td></tr>
        </tbody>
      </table>

      <h2>3. Modo Aprendiz vs. Modo Mesa Sênior e Atalhos</h2>
      <div class="callout callout-panel">
        <div class="callout-title">Na Prática no eco_workbench</div>
        <ul>
          <li>No canto superior direito, mantenha ligado <code>🎓 Modo: Aprendiz</code> nas primeiras semanas: ele ativa a barra <strong>Playbook 15 min</strong> (checklist guiado de 4 passos salvo automaticamente por dia).</li>
          <li>Pressione <code>Ctrl+K</code> em qualquer tela para abrir a <strong>Command Palette</strong> e saltar instantaneamente para qualquer ticker, carteira ou comando (ex.: alternar modo Real IPCA).</li>
          <li>Clique em <code>↻ Atualizar Mercado</code> sempre que quiser puxar novas barras diárias/intraday do Yahoo Finance para o Lakehouse local (DuckDB + Parquet).</li>
        </ul>
      </div>
    `,
    quiz: {
      question: "Qual é a primeira verificação que um trader disciplinado faz ao abrir o eco_workbench antes de escolher qualquer ação para comprar?",
      options: [
        "Procurar a ação que mais caiu no dia com RSI abaixo de 30.",
        "Checar o Semáforo de Regime Macro (Market Pulse) para entender a maré de risco e a amplitude do mercado.",
        "Rodar uma simulação de Monte Carlo com 2.000 cenários.",
        "Apostar o máximo de saldo disponível para recuperar perdas anteriores."
      ],
      correct: 1,
      explanation: "A leitura Top-Down (Regime Macro + Breadth + VIX/Câmbio) vem sempre primeiro. Comprar em regime DEFENSIVO sem ajustar tamanho de mão é uma das principais causas de stops em sequência."
    }
  },

  {
    id: "cap-02",
    num: 2,
    module: "Módulo I · Fundamentos & Sobrevivência (Nível 1)",
    title: "Leitura Top-Down: Dominando o Semáforo de Regime Macro",
    readTime: "8 min",
    level: "Nível 1",
    summary: "Como interpretar VIX, Dólar, Juros, Brent e Amplitude de Mercado (Breadth) para calibrar sua exposição antes de operar.",
    html: `
      <p>Mesmo a melhor empresa da B3 tende a cair quando o mercado global entra em modo de pânico (*Risk-Off*). Estudos empíricos mostram que entre <strong>50% e 70% do movimento de curto prazo</strong> de uma ação individual é explicado pela direção do mercado geral e do seu setor. Por isso o <code>eco_workbench</code> mantém a barra <strong>Regime Macro (Market Pulse)</strong> fixa no topo de todas as abas.</p>

      <h2>1. Os Barômetros da Barra Superior</h2>
      <table class="hb-table">
        <thead>
          <tr><th>Barômetro</th><th>O que mede</th><th>Leitura Prática</th></tr>
        </thead>
        <tbody>
          <tr><td><code>^BVSP</code> (Ibovespa)</td><td>Direção primária das blue chips brasileiras.</td><td>Tendência de alta sustenta compras; quedas bruscas exigem seletividade.</td></tr>
          <tr><td><code>^GSPC</code> (S&amp;P 500)</td><td>Apetite global a risco (liquidez internacional).</td><td>S&amp;P em queda forte costuma drenar fluxo estrangeiro de emergentes.</td></tr>
          <tr><td><code>^VIX</code> (Índice do Medo)</td><td>Volatilidade implícita de 30 dias nas opções do S&amp;P 500.</td><td><strong>&lt; 15:</strong> calmaria · <strong>15–20:</strong> normal · <strong>20–28:</strong> alerta/serrote · <strong>&gt; 28:</strong> estresse agudo (stops largos, mão pequena).</td></tr>
          <tr><td><code>USDBRL=X</code></td><td>Câmbio Dólar / Real.</td><td>Disparada diária (&gt; +1,2%) sinaliza fuga de risco ou estresse fiscal BR: favorece exportadoras (VALE, WEGE) e pressiona varejo/juros.</td></tr>
          <tr><td><code>BZ=F</code> (Brent)</td><td>Petróleo internacional.</td><td>Impacta diretamente Petrobras/petrolíferas e expectativas de inflação global.</td></tr>
          <tr><td><strong>Breadth &gt; SMA200</strong></td><td>% dos ativos do seu universo operando acima da média de 200 dias.</td><td>O termômetro mais honesto da saúde interna da bolsa (evita ilusão de índice carregado por 2 papéis).</td></tr>
        </tbody>
      </table>

      <h2>2. Por que Amplitude (*Breadth*) Vale Mais que o Índice Isolado?</h2>
      <p>Imagine o Ibovespa subindo +1% porque apenas Vale e Petrobras dispararam, enquanto 75% das outras ações estão caindo abaixo da média de 200 dias. Um iniciante olha o índice verde e sai comprando qualquer ação. O indicador <code>Breadth &gt;SMA200</code> revela a verdade: se menos de <strong>40%</strong> dos papéis estão em tendência de alta, a probabilidade estatística de um rompimento falhar é altíssima.</p>

      <h2>3. Matriz de Ação por Regime do Semáforo</h2>
      <div class="callout callout-math">
        <div class="callout-title">Protocolo Operacional por Score de Regime (-100 a +100)</div>
        <table class="hb-table" style="margin-top:8px;">
          <thead>
            <tr><th>Semáforo</th><th>Score</th><th>Risco / Trade</th><th>Postura Recomendada</th></tr>
          </thead>
          <tbody>
            <tr><td><strong class="up">RISK-ON</strong></td><td class="mono">&gt;= +25</td><td class="mono">1,0% – 1,5%</td><td>Operar a favor da tendência, pullbacks e rompimentos com volume.</td></tr>
            <tr><td><strong style="color:var(--blue);">NEUTRO</strong></td><td class="mono">-5 a +24</td><td class="mono">0,75% – 1,0%</td><td>Ser seletivo: priorizar líderes de Força Relativa e evitar perseguir esticados.</td></tr>
            <tr><td><strong style="color:var(--amber);">CAUTELA</strong></td><td class="mono">-35 a -6</td><td class="mono">0,5%</td><td>Reduzir exposição, exigir R:R &gt;= 2,5:1, realizar parciais mais cedo.</td></tr>
            <tr><td><strong class="down">DEFENSIVO</strong></td><td class="mono">&lt; -35</td><td class="mono">0% – 0,25%</td><td>Preservação máxima de capital: caixa em CDI, hedge em dólar/ouro ou esperar o regime virar.</td></tr>
          </tbody>
        </table>
      </div>

      <div class="callout callout-panel">
        <div class="callout-title">Na Prática no eco_workbench</div>
        <p style="margin:0;">Logo ao abrir o terminal, olhe a faixa <strong>Regime Macro</strong> abaixo do cabeçalho. Marque o passo <code>1. Checar Semáforo Macro</code> no Playbook 15 min e ajuste mentalmente (e no campo <code>Risco %</code> da Calculadora de Sizing) quanto capital você aceita arriscar naquele dia.</p>
      </div>
    `,
    quiz: {
      question: "O Semáforo Macro está em DEFENSIVO (-45), VIX está em 31 e apenas 28% dos ativos estão acima da SMA 200. Qual é a postura correta?",
      options: [
        "Dobrar o risco por trade para aproveitar os 'descontos'.",
        "Preservar capital (reduzir risco para 0%–0,25%, priorizar caixa/CDI ou hedges) e evitar compras agressivas.",
        "Ignorar o semáforo porque análise técnica só depende de um candle isolado.",
        "Desligar o stop-loss para não ser estopado pela volatilidade."
      ],
      correct: 1,
      explanation: "Ficar em caixa ou com risco mínimo durante regimes hostis (VIX > 28 e Breadth fraco) é uma posição ativa e lucrativa: protege seu capital psicológico e financeiro para o próximo ciclo de alta."
    }
  },

  {
    id: "cap-03",
    num: 3,
    module: "Módulo I · Fundamentos & Sobrevivência (Nível 1)",
    title: "Preço, Tendência, Volume & Anatomia do Gráfico Multi-Pane",
    readTime: "10 min",
    level: "Nível 1",
    summary: "Como ler Candlesticks, EMA 9/21, SMA 50/200, Volume Relativo, RSI 14, ATR 14 e o gráfico Lightweight Charts v5 sem poluição visual.",
    html: `
      <p>No <code>eco_workbench</code>, o gráfico principal usa o motor <strong>TradingView Lightweight Charts v5</strong> dividido em <strong>3 painéis sincronizados (Multi-Pane)</strong>. Cada elemento foi escolhido por um papel específico — não existe indicador redundante para enfeitar a tela.</p>

      <h2>1. Anatomia dos 3 Painéis do Gráfico</h2>
      <ul>
        <li><strong>Painel 0 (Preço + Médias):</strong> Candlesticks + <code>EMA 9</code> (azul claro, ritmo curtíssimo), <code>EMA 21</code> (âmbar, suporte dinâmico de swing trade), <code>SMA 50</code> (roxo, tendência intermediária) e <code>SMA 200</code> (rosa, divisor institucional entre <em>Bull</em> e <em>Bear market</em>).</li>
        <li><strong>Painel 1 (Volume):</strong> Barras verdes (fechamento &gt;= abertura) e vermelhas (fechamento &lt; abertura). Mostra se há dinheiro institucional validando o movimento.</li>
        <li><strong>Painel 2 (RSI 14 de Wilder):</strong> Oscilador de velocidade/exaustão com linhas de referência em <code>70</code> (sobrecomprado) e <code>30</code> (sobrevendido).</li>
      </ul>

      <h2>2. As 5 Regras de Ouro de Leitura Técnica</h2>
      <table class="hb-table">
        <thead>
          <tr><th>Indicador</th><th>O que revela</th><th>Interpretação Correta</th></tr>
        </thead>
        <tbody>
          <tr><td><strong>Alinhamento SMA 50 &gt; SMA 200</strong></td><td>Estrutura de tendência.</td><td>Quando <code>Preço &gt; SMA 50 &gt; SMA 200</code>, o caminho de menor resistência é para cima. Operar compras aqui coloca a probabilidade a seu favor.</td></tr>
          <tr><td><strong>Pullback na EMA 21</strong></td><td>Respiro em tendência saudável.</td><td>Em vez de comprar longe das médias (esticado), esperar o preço encostar na <code>EMA 21</code> ou <code>SMA 50</code> reduz drasticamente o tamanho do stop.</td></tr>
          <tr><td><strong>Volume Relativo (Vol Rel)</strong></td><td><code>Volume hoje / Média 20 pregões</code>.</td><td><code>&gt;= 1,5x</code> valida rompimentos (institucionais entrando). Rompimento com <code>Vol Rel &lt; 0,8x</code> frequentemente é rompimento falso.</td></tr>
          <tr><td><strong>RSI 14 (Wilder)</strong></td><td>Força dos ganhos vs. perdas recentes.</td><td><strong>Em tendência de alta:</strong> RSI 35–50 costuma ser oportunidade de pullback. <strong>Em tendência de baixa:</strong> RSI &lt; 30 pode permanecer baixo por semanas ("faca caindo"!).</td></tr>
          <tr><td><strong>ATR 14 (Average True Range)</strong></td><td>Oscilação média diária (incluindo gaps).</td><td>É a <strong>régua do ruído normal</strong> do papel. Um stop menor que <code>1,0x ATR</code> tende a ser acionado por oscilação aleatória ("violino").</td></tr>
        </tbody>
      </table>

      <div class="callout callout-danger">
        <div class="callout-title">Armadilha Clássica: A Ilusão da "Faca Caindo"</div>
        <p style="margin:0;">O erro mais caro de iniciantes é ordenar a grade pelo menor RSI (ex.: RSI 22) e comprar achando que "caiu demais, agora vai subir". Em tendência de baixa (abaixo da SMA 200), ativos baratos ficam ainda mais baratos. Sempre cheque o card <strong>Leitura Rápida do Ativo</strong> logo abaixo do gráfico antes de agir!</p>
      </div>

      <h2>3. Controles Especiais do Gráfico no eco_workbench</h2>
      <div class="callout callout-panel">
        <div class="callout-title">Na Prática no eco_workbench (Aba 1)</div>
        <ul>
          <li><strong>Ajustado vs. Não Ajustado:</strong> deixe <code>Ajustado</code> marcado para analisar retorno total real (especialmente na B3, onde dividendos/JCP descontam do preço na data-ex). Desmarque apenas se quiser ver o preço nominal histórico de tela.</li>
          <li><strong>Real (IPCA):</strong> ao marcar <code>Real (IPCA)</code>, o backend deflaciona toda a série OHLC pelo IPCA oficial (BCB 433) — revelando se o ativo realmente ganhou da inflação ou se só subiu nominalmente.</li>
          <li><strong>Em BRL / Em USD:</strong> converte automaticamente qualquer ação via <code>USDBRL=X</code> (útil para ver o Ibovespa ou bancos brasileiros dolarizados).</li>
          <li><strong>Diário (1d) vs. Intraday (15m):</strong> alterne para <code>15m</code> (após baixar com <code>+Intraday 15m</code> marcado) para refinar o timing de entrada.</li>
        </ul>
      </div>
    `,
    quiz: {
      question: "Uma ação rompe uma resistência importante com Volume Relativo de 0,6x e está 18% abaixo da SMA 200. Qual a leitura mais prudente?",
      options: [
        "Excelente sinal de compra forte, pois o volume baixo indica que ninguém está vendendo.",
        "Sinal frágil: baixo volume relativo indica pouca convicção institucional e o ativo ainda está em tendência estrutural de baixa (< SMA 200).",
        "O Volume Relativo não serve para ações brasileiras.",
        "Basta ignorar a SMA 200 e olhar o gráfico de 1 minuto."
      ],
      correct: 1,
      explanation: "Rompimentos confiáveis precisam de participação institucional (Volume Relativo >= 1,5x) e preferencialmente alinhamento com a tendência primária (acima da SMA 200)."
    }
  },

  {
    id: "cap-04",
    num: 4,
    module: "Módulo I · Fundamentos & Sobrevivência (Nível 1)",
    title: "Gestão de Risco Pré-Trade, Position Sizing & R-Multiple",
    readTime: "11 min",
    level: "Nível 1",
    summary: "A matemática que impede a quebra da conta: calcule tamanho de posição pelo risco em R$, entenda o R-Multiple e teste no simulador interativo.",
    html: `
      <p>Você pode errar 55% dos seus trades e ainda assim terminar o ano com lucro excelente — ou acertar 80% das vezes e quebrar a conta em uma única semana. O segredo está na <strong>Assimetria das Perdas</strong> e no <strong>Position Sizing (Dimensionamento pelo Risco)</strong>.</p>

      <h2>1. A Assimetria Matemática do Drawdown</h2>
      <table class="hb-table">
        <thead>
          <tr><th>Perda no Capital (Drawdown)</th><th>Ganho necessário só para voltar ao zero</th><th>Dificuldade Prática</th></tr>
        </thead>
        <tbody>
          <tr><td class="mono">-10%</td><td class="mono up">+11,1%</td><td>Rotina normal de mercado</td></tr>
          <tr><td class="mono">-20%</td><td class="mono up">+25,0%</td><td>Exige disciplina e ajuste</td></tr>
          <tr><td class="mono">-35%</td><td class="mono" style="color:var(--amber);">+53,8%</td><td>Recuperação lenta e desgastante</td></tr>
          <tr><td class="mono down">-50%</td><td class="mono down">+100,0%</td><td>Quase impossível sem risco excessivo</td></tr>
        </tbody>
      </table>

      <h2>2. A Fórmula Sagrada do Position Sizing (Conceito de 1R)</h2>
      <p>Chamamos de <strong>1R</strong> o valor exato em reais que você aceita perder caso sua tese esteja errada e o stop seja atingido. Para iniciantes e mesas disciplinadas, <strong>1R = 0,5% a 1,0% do capital total</strong>.</p>
      <div class="callout callout-math">
        <div class="callout-title">Fórmula de Dimensionamento de Posição</div>
        <div class="formula-box">
          Risco_Maximo (1R) = Capital_Total × (Risco_% / 100)<br/>
          Risco_por_Acao    = |Preco_Entrada − Preco_Stop|<br/>
          Quantidade_Exata  = floor( Risco_Maximo / Risco_por_Acao )
        </div>
        <p style="margin:0;"><strong>Repare no efeito mágico:</strong> se um ativo é muito volátil (stop largo de 10%), você compra <em>menos ações</em>. Se o ativo é calmo (stop de 4%), você compra <em>mais ações</em>. Em ambos os casos, se der errado, você perde exatamente <strong>1R</strong>!</p>
      </div>

      <h2>3. Laboratório Interativo: Position Sizing & Expectativa</h2>
      <p>Teste abaixo como a combinação de <strong>Risco % por Trade</strong>, <strong>Taxa de Acerto</strong> e <strong>Relação Risco/Retorno (R:R)</strong> determina a sobrevivência e o lucro matemático de longo prazo:</p>

      <div class="sim-card" id="simSizingLab">
        <strong style="font-size:13.5px;">⚡ Simulador Interativo · R-Multiple, Expectativa &amp; Sobrevivência</strong>
        <div class="sim-grid">
          <div class="sim-field"><label>Capital Total (R$)</label><input type="number" id="labCap" value="100000" step="5000" /></div>
          <div class="sim-field"><label>Risco por Trade (%)</label><input type="number" id="labRisk" value="1.0" step="0.25" min="0.1" max="15" /></div>
          <div class="sim-field"><label>Preço Entrada (R$)</label><input type="number" id="labEntry" value="38.00" step="0.5" /></div>
          <div class="sim-field"><label>Preço Stop (R$)</label><input type="number" id="labStop" value="36.00" step="0.5" /></div>
          <div class="sim-field"><label>Alvo R:R (ex: 2.5 = 2.5:1)</label><input type="number" id="labRR" value="2.5" step="0.1" min="0.3" /></div>
          <div class="sim-field"><label>Taxa de Acerto (%)</label><input type="number" id="labWin" value="45" step="1" min="5" max="95" /></div>
        </div>
        <div class="sim-kpis" id="labSizingOut"></div>
      </div>

      <h2>4. Entendendo os Guardrails e o Simulador Paper no Painel</h2>
      <div class="callout callout-panel">
        <div class="callout-title">Na Prática no eco_workbench (Aba 1 → Calculadora Pré-Trade)</div>
        <ol>
          <li>Selecione um ativo na grade (ex.: <code>PETR4.SA</code>). O ticker e o preço atual são preenchidos automaticamente.</li>
          <li>Deixe <code>Stop</code> em branco se quiser que o motor calcule <strong>2x ATR(14)</strong> automaticamente.</li>
          <li>Clique em <code>Calcular Sizing</code> e leia cada <strong>Guardrail</strong> (alertas de R:R baixo, stop dentro do ruído &lt; 1x ATR, concentração &gt; 20% ou correlação &gt; 0,78 com sua carteira).</li>
          <li>Clique em <code>✦ Auditar c/ Mentor</code> para receber uma nota de 0 a 100 e perguntas socráticas de um sênior antes de agir.</li>
          <li>Clique em <code>⚡ Simular no Paper</code> para registrar a ordem sem risco na conta <strong>Simulador Paper (R$ 100k)</strong> e simultaneamente abrir o registro no <strong>Diário de Trades</strong>.</li>
        </ol>
      </div>
    `,
    quiz: {
      question: "Com capital de R$ 100.000, risco de 1% (1R = R$ 1.000), entrada em R$ 40,00 e stop em R$ 38,00 (risco de R$ 2,00/ação), quantas ações você deve comprar?",
      options: [
        "2.500 ações (usando 100% do capital).",
        "500 ações (valor financeiro de R$ 20.000 — se bater no stop, perde exatamente R$ 1.000 = 1%).",
        "1.000 ações (pois o risco é R$ 1.000).",
        "100 ações fixas independentemente do stop."
      ],
      correct: 1,
      explanation: "Quantidade = R$ 1.000 / (R$ 40 - R$ 38) = 500 ações. Note que 500 ações custam R$ 20.000 (20% do patrimônio), mas o risco real controlado pelo stop é exatamente 1% (R$ 1.000)."
    }
  }
);
