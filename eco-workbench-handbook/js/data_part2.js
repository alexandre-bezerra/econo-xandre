window.HANDBOOK_PARTS = window.HANDBOOK_PARTS || [];

window.HANDBOOK_PARTS.push(
  // =========================================================================
  // MÓDULO II — SELEÇÃO, TIMING & DIVERSIFICAÇÃO REAL (NÍVEL 2)
  // =========================================================================
  {
    id: "cap-05",
    num: 5,
    module: "Módulo II · Seleção, Timing & Diversificação (Nível 2)",
    title: "Screening Profissional no DuckDB & Os 4 Playbooks Prontos",
    readTime: "8 min",
    level: "Nível 2",
    summary: "Como varrer centenas de ativos em milissegundos usando filtros objetivos e evitar a 'tela em branco' com os 4 Presets operacionais.",
    html: `
      <p>O maior inimigo da consistência na escolha de ativos é a <strong>atenção guiada por manchetes</strong> (comprar o papel que está nos trending topics depois que já subiu +25%). Um processo profissional inverte essa lógica: você define critérios quantitativos frios e deixa o banco analítico <strong>DuckDB + Parquet</strong> trazer à tona os candidatos em menos de 50 milissegundos.</p>

      <h2>1. Como Funciona o Motor do Screener DuckDB</h2>
      <p>Enquanto ferramentas comuns fazem loops lentos em Python, a Aba 3 (<code>Screener DuckDB</code>) executa janelas SQL vetorizadas (<code>LAG</code>, <code>AVG OVER</code>, <code>STDDEV_SAMP</code>) diretamente sobre os arquivos colunares Parquet. Em uma única passada, ele calcula para cada ativo:</p>
      <ul>
        <li><strong>Retornos multi-horizonte:</strong> <code>1d</code>, <code>5d</code> (semana), <code>21d</code> (1 mês), <code>63d</code> (trimestre) e <code>252d</code> (1 ano).</li>
        <li><strong>Estrutura de tendência:</strong> distância percentual até a <code>SMA 50</code> e a <code>SMA 200</code>.</li>
        <li><strong>Qualidade do movimento:</strong> <code>RSI 14</code>, <code>Volatilidade 60d anualizada</code>, <code>Drawdown da máxima de 52 semanas</code> e <code>Volume Relativo</code>.</li>
      </ul>

      <h2>2. Anatomia dos 4 Presets de 1 Clique</h2>
      <table class="hb-table">
        <thead>
          <tr><th>Preset</th><th>Filtros Aplicados</th><th>Lógica do Trader Sênior</th></tr>
        </thead>
        <tbody>
          <tr><td><strong>🎯 Tendência + Pullback</strong></td><td><code>&gt; SMA 200</code> · <code>RSI 32–52</code> · <code>Vol 60d &lt;= 42%</code></td><td>Captura ativos fortes que deram um respiro temporário — oferece stops curtos com alta probabilidade de retomada.</td></tr>
          <tr><td><strong>🚀 Rompimento Institucional</strong></td><td><code>Ret 21d &gt;= 2%</code> · <code>Vol Rel &gt;= 1,4x</code> · <code>&gt; SMA 200</code></td><td>Detecta aceleração de fluxo comprador entrando no papel. Ideal em regime <strong>RISK-ON</strong>.</td></tr>
          <tr><td><strong>🛡️ Defensivos Baixa Vol</strong></td><td><code>Vol 60d &lt;= 26%</code> · <code>&gt; SMA 200</code></td><td>Anomalia de Baixa Volatilidade: papéis estáveis para proteger a carteira em regimes <strong>NEUTRO / CAUTELA</strong>.</td></tr>
          <tr><td><strong>🔥 Esticados (RSI &gt;= 68)</strong></td><td><code>RSI 14 &gt;= 68</code></td><td><strong>Radar de proteção:</strong> não serve para sair vendendo a descoberto sem critério, mas para evitar compras tardias (FOMO) e planejar parciais em posições abertas.</td></tr>
        </tbody>
      </table>

      <h2>3. Treemap Setorial & Taxonomia Customizada</h2>
      <div class="callout callout-panel">
        <div class="callout-title">Na Prática no eco_workbench</div>
        <ul>
          <li>Na <strong>Aba 3</strong>, clique em qualquer preset e depois clique em uma linha da tabela: o painel abre automaticamente o ativo no gráfico multi-pane da Aba 1!</li>
          <li>Na <strong>Aba 1</strong>, observe o <strong>Treemap Setorial</strong>: se um setor inteiro (ex.: Financeiro ou Commodities) está verde escuro, o fluxo é macro/setorial — muito mais forte do que uma alta isolada.</li>
          <li>Se o Yahoo classificar um ativo brasileiro de forma imprecisa, use os campos <code>Setor custom</code> / <code>Segmento custom</code> abaixo do gráfico para criar sua própria taxonomia (ex.: <em>Elétricas Transmissão</em>, <em>Exportadoras Dólar</em>).</li>
        </ul>
      </div>
    `,
    quiz: {
      question: "Em um mercado em regime NEUTRO/CAUTELA, qual preset do Screener DuckDB oferece a melhor combinação entre tendência positiva e controle de risco?",
      options: [
        "Esticados (RSI >= 68), para comprar no pico de euforia.",
        "Tendência + Pullback ou Defensivos Baixa Vol (acima da SMA 200, sem perseguir ativos esticados).",
        "Qualquer ativo com maior queda em 252 dias.",
        "Filtrar apenas por ordem alfabética do ticker."
      ],
      correct: 1,
      explanation: "Em mercados seletivos, perseguir rompimentos esticados gera muitos stops falsos. Buscar pullbacks em tendências saudáveis (> SMA 200) ou ativos defensivos de baixa volatilidade melhora muito o payoff."
    }
  },

  {
    id: "cap-06",
    num: 6,
    module: "Módulo II · Seleção, Timing & Diversificação (Nível 2)",
    title: "Correlação, Risco de Cauda (VaR/CVaR) & A Ilusão da Diversificação",
    readTime: "9 min",
    level: "Nível 2",
    summary: "Por que ter 10 ações não significa estar diversificado, como ler a Matriz de Correlação Clusterizada (Ward) e o que realmente importa em Drawdown, Beta e CVaR 95%.",
    html: `
      <p>Um dos choques mais comuns de quem começa a montar carteira é ver 8 ações diferentes caírem exatamente no mesmo dia. Isso acontece porque <strong>diversificação não é contar quantos tickers você tem — é combinar fontes de risco com baixa correlação entre si</strong>.</p>

      <h2>1. Lendo a Matriz de Correlação Clusterizada (Ward)</h2>
      <p>Na Aba 1, o Heatmap de Correlação não ordena os ativos alfabeticamente: ele aplica <strong>Clusterização Hierárquica de Ward</strong> para agrupar visualmente blocos de ativos que se movem juntos.</p>
      <table class="hb-table">
        <thead>
          <tr><th>Faixa de Correlação (ρ)</th><th>Significado Prático</th><th>Impacto na Carteira</th></tr>
        </thead>
        <tbody>
          <tr><td class="mono down">+0,75 a +1,00</td><td>Andam quase idênticos (ex.: <code>ITUB4</code> × <code>BBDC4</code>).</td><td><strong>Diversificação ilusória:</strong> ter ambos quase dobra o mesmo risco setorial.</td></tr>
          <tr><td class="mono">+0,30 a +0,74</td><td>Correlação moderada (risco de mercado comum).</td><td>Diversificação parcial; ainda sofrem juntos em crises sistêmicas.</td></tr>
          <tr><td class="mono up">-0,20 a +0,29</td><td>Descorrelacionados (ex.: Ação BR × Ouro / Tesouro).</td><td><strong>Excelente diversificação:</strong> reduz a volatilidade total sem sacrificar retorno.</td></tr>
          <tr><td class="mono" style="color:var(--blue);">-1,00 a -0,21</td><td>Correlação negativa (ex.: <code>^BVSP</code> × <code>USDBRL=X</code> em estresse).</td><td><strong>Hedge natural:</strong> tende a subir justamente quando sua carteira sofre.</td></tr>
        </tbody>
      </table>

      <h2>2. Métricas de Risco Institucional (O que Cada KPI Significa)</h2>
      <ul>
        <li><strong>Volatilidade Anualizada (%):</strong> desvio padrão diário multiplicado por <code>√252</code>. Ações BR típicas oscilam entre 25% e 45%/ano; carteiras equilibradas buscam 12%–20%/ano.</li>
        <li><strong>Max Drawdown &amp; Gráfico Underwater:</strong> a maior queda percentual sofrida do pico ao vale. Mostra a <em>dor máxima real</em> que você teria suportado.</li>
        <li><strong>Beta (β) vs. Benchmark:</strong> mede sensibilidade ao índice. <code>β = 1,3</code> significa que, em média, quando o Ibovespa sobe/cai 1%, o ativo sobe/cai 1,3%.</li>
        <li><strong>VaR 95% (Value at Risk diário):</strong> limiar dos 5% piores pregões. Ex.: <code>VaR 95% = -2,1%</code> significa que, em 19 de cada 20 dias, sua perda não passa de 2,1%.</li>
        <li><strong>CVaR 95% (Expected Shortfall):</strong> <em>muito mais importante que o VaR!</em> Mede a <strong>perda média nos 5% piores dias</strong> (o tamanho real do desastre quando a cauda gorda acontece).</li>
        <li><strong>Contribuição ao Risco (%):</strong> disponível na tabela da carteira por pesos. Mostra que um ativo com 15% do capital pode responder por 35% do risco total se for muito volátil e correlacionado!</li>
      </ul>

      <div class="callout callout-warn">
        <div class="callout-title">Cuidado com Multi-Calendário (B3 vs. EUA)</div>
        <p style="margin:0;">O <code>eco_workbench</code> calcula a correlação usando alinhamento <em>pairwise-complete</em> (sem destruir datas com <code>dropna()</code> global nem criar retornos falsos <code>0.0</code> via <code>ffill</code> em feriados). Ainda assim, lembre-se que ativos americanos e brasileiros têm fusos/feriados distintos — por isso na Aba 1 você pode converter tudo para <strong>BRL</strong> ou <strong>USD</strong> antes de comparar.</p>
      </div>
    `,
    quiz: {
      question: "Por que gestores institucionais olham o CVaR 95% (Expected Shortfall) além do VaR 95%?",
      options: [
        "Porque o VaR só funciona para renda fixa.",
        "Porque o VaR diz apenas onde começam os 5% piores dias, mas o CVaR revela qual é a perda média real dentro dessa cauda extrema.",
        "Porque o CVaR é sempre menor que o VaR.",
        "Porque o CVaR elimina a necessidade de stop-loss."
      ],
      correct: 1,
      explanation: "Em mercados financeiros (caudas gordas), dois ativos podem ter o mesmo VaR 95% (-2%), mas um deles ter CVaR 95% de -2,5% e o outro de -8% (risco de crash severo)."
    }
  },

  // =========================================================================
  // MÓDULO III — VISÃO MACRO-REAL & CONTABILIDADE DE PERFORMANCE (NÍVEL 3)
  // =========================================================================
  {
    id: "cap-07",
    num: 7,
    module: "Módulo III · Visão Macro-Real & Performance (Nível 3)",
    title: "Carteira Real: Proventos, TWR vs. MWR e Retorno Real (IPCA/CDI)",
    readTime: "11 min",
    level: "Nível 3",
    summary: "Como contabilizar compras, vendas, dividendos, JCP e splits na Aba 2, por que TWR difere de MWR/TIR e como desmascarar a ilusão nominal brasileira.",
    html: `
      <p>No Brasil, dizer "minha carteira rendeu +14% no ano" <strong>não significa absolutamente nada</strong> até você responder duas perguntas: (1) <em>Quanto rendeu o CDI livre de risco no mesmo período?</em> e (2) <em>Quanto sobrou acima da inflação (IPCA)?</em> É exatamente aqui que a integração do <code>eco_workbench</code> brilha.</p>

      <h2>1. Contabilidade Real na Aba 2 (Livro-Razão)</h2>
      <p>Diferente de carteiras estáticas por peso, a carteira do tipo <code>transactions</code> (ou <code>paper</code>) processa cada evento cronologicamente:</p>
      <ul>
        <li><code>CASH_IN</code> / <code>CASH_OUT</code>: aportes e resgates externos (controlam o caixa e entram no cálculo do MWR/XIRR, mas <strong>não distorcem o TWR</strong>).</li>
        <li><code>BUY</code> / <code>SELL</code>: atualizam quantidade, <strong>preço médio ponderado</strong> (incluindo taxas/corretagem) e apuram o <strong>P&amp;L Realizado</strong>.</li>
        <li><code>DIVIDEND</code> / <code>JCP</code>: creditam no caixa e são contabilizados no retorno total de cada ativo — vital na B3!</li>
        <li><code>SPLIT</code>: ajusta a quantidade de ações em desdobramentos (ex.: <code>preço = 2.0</code> dobra sua quantidade mantendo o custo total intacto).</li>
      </ul>

      <h2>2. TWR vs. MWR (TIR / XIRR): Qual a Diferença?</h2>
      <div class="vs-grid">
        <div class="vs-card good">
          <h4 class="up">TWR (Time-Weighted Return / Cota)</h4>
          <p>Encadeia os retornos diários eliminando o efeito de aportes e resgates — exatamente como um fundo de investimento calcula sua cota. <strong>É a métrica correta para comparar sua estratégia contra o IBOV ou o CDI.</strong></p>
        </div>
        <div class="vs-card" style="border-top:3px solid var(--blue);">
          <h4 style="color:var(--blue);">MWR / TIR (Money-Weighted / XIRR)</h4>
          <p>Taxa Interna de Retorno dos fluxos de caixa reais do investidor. <strong>Mede o retorno real do seu bolso.</strong> Se você faz aportes pesados no topo e resgata no fundo, seu MWR será muito menor que o TWR (<em>Behavior Gap</em>).</p>
        </div>
      </div>

      <h2>3. Sharpe &amp; Sortino Dinâmicos (Contra CDI Histórico) e Retorno Real</h2>
      <div class="callout callout-math">
        <div class="callout-title">Equações-Chave da Performance Real</div>
        <div class="formula-box">
          Retorno_Real = ((1 + Retorno_Nominal) / (1 + Inflacao_IPCA)) − 1<br/>
          Sharpe       = Media(R_diario − CDI_diario) / Desvio(R_diario − CDI_diario) × √252<br/>
          Sortino      = Media(R_diario − CDI_diario) / Downside_Dev × √252
        </div>
        <p style="margin:0;"><strong>Por que Sortino complementa o Sharpe?</strong> O Sharpe penaliza volatilidade para cima (disparadas positivas) do mesmo jeito que quedas. O <strong>Sortino</strong> penaliza apenas os dias em que o retorno ficou <em>abaixo</em> do CDI.</p>
      </div>

      <h2>4. Laboratório Interativo: Ilusão Nominal vs. Retorno Real &amp; CDI</h2>
      <div class="sim-card" id="simRealLab">
        <strong style="font-size:13.5px;">⚡ Simulador Interativo · Retorno Nominal vs. Real (IPCA) vs. CDI</strong>
        <div class="sim-grid">
          <div class="sim-field"><label>Capital Inicial (R$)</label><input type="number" id="labRInit" value="100000" step="5000" /></div>
          <div class="sim-field"><label>Retorno Nominal (% a.a.)</label><input type="number" id="labRNom" value="14.0" step="0.5" /></div>
          <div class="sim-field"><label>IPCA no Período (% a.a.)</label><input type="number" id="labRIpca" value="5.0" step="0.25" /></div>
          <div class="sim-field"><label>CDI Médio (% a.a.)</label><input type="number" id="labRCdi" value="11.5" step="0.25" /></div>
          <div class="sim-field"><label>Horizonte (Anos)</label><input type="number" id="labRYears" value="5" step="1" min="1" max="30" /></div>
        </div>
        <div class="sim-kpis" id="labRealOut"></div>
      </div>

      <div class="callout callout-panel">
        <div class="callout-title">Na Prática no eco_workbench (Aba 2)</div>
        <p style="margin:0;">Deixe o campo <code>Rf manual</code> <strong>em branco</strong> para o motor buscar automaticamente a série histórica diária do <strong>CDI (BCB SGS 12)</strong>. Marque <code>Retorno Real (IPCA)</code> e clique em <code>Calcular Performance</code> para ver sua curva de patrimônio em poder de compra real!</p>
      </div>
    `,
    quiz: {
      question: "Você ganhou +12% em 1 ano, mas a inflação (IPCA) foi de 6% e o CDI rendeu 11,5%. Qual é o seu retorno REAL aproximado e o que o Sharpe indicaria?",
      options: [
        "Retorno real de +18% e Sharpe excepcional.",
        "Retorno real de ~5,66% ((1,12/1,06)-1), e um Sharpe próximo de zero, pois o prêmio de risco acima do CDI (0,5%) foi mínimo para a volatilidade da bolsa.",
        "Retorno real de exatamente 6% e Sharpe negativo obrigatório.",
        "O CDI não deve ser usado para avaliar carteiras de ações."
      ],
      correct: 1,
      explanation: "Pela equação de Fisher, (1,12 / 1,06) - 1 = +5,66% real. E como o prêmio sobre o CDI foi de apenas 0,5% a.a., se sua carteira teve volatilidade de 20%, o Sharpe ficou ~0,025 — indicando que o risco tomado mal pagou a renda fixa."
    }
  },

  {
    id: "cap-08",
    num: 8,
    module: "Módulo III · Visão Macro-Real & Performance (Nível 3)",
    title: "Macro Core & Curva de Juros Brasil (BCB, IBGE, Tesouro & VPL/TIR)",
    readTime: "8 min",
    level: "Nível 3",
    summary: "Como conectar as séries oficiais do Banco Central, IBGE e a Curva de Juros do Tesouro Direto às suas decisões em bolsa e renda fixa.",
    html: `
      <p>O <code>eco_workbench</code> nasceu como um workbench econômico — e preservar o <strong>Macro Core (Aba 5)</strong> ao lado do Terminal Trader dá a você uma lente que operadores puramente gráficos não enxergam: o <strong>custo de capital da economia</strong>.</p>

      <h2>1. A Curva de Juros (Tesouro IPCA+ e Prefixado) como Bússola</h2>
      <p>Na <strong>Aba 4</strong>, o gráfico <strong>Curva de Juros Oficial Brasil (Tesouro Direto)</strong> plota as taxas reais das NTN-Bs (<code>IPCA+</code>) e nominais das LTNs (<code>Prefixado</code>) por prazo em anos.</p>
      <ul>
        <li><strong>Taxa de Desconto das Ações:</strong> o preço de qualquer empresa é o Valor Presente dos seus lucros futuros. Quando o juro real longo (ex.: <code>IPCA+ 2035</code>) sobe de 5,5% para 7,2%, o valor justo das ações de crescimento e FIIs cai mecanicamente — mesmo que a empresa continue boa!</li>
        <li><strong>Inclinação da Curva:</strong> curva muito inclinada (juros longos muito acima dos curtos) sinaliza prêmio de risco fiscal/inflacionário. Curva achatada ou invertida costuma sinalizar desaceleração econômica e antecipar corte futuro de Selic (gatilho histórico clássico para ações cíclicas domésticas).</li>
        <li><strong>Comparação Direta:</strong> se um título soberano paga <code>IPCA + 7%</code> sem risco de crédito, qualquer ação ou FII que você comprar precisa oferecer um retorno esperado bem superior para compensar o risco de bolsa.</li>
      </ul>

      <h2>2. Séries Essenciais na Aba 5 (BCB SGS &amp; IBGE SIDRA)</h2>
      <table class="hb-table">
        <thead>
          <tr><th>Código / Fonte</th><th>Série</th><th>Uso Prático no Trading / Alocação</th></tr>
        </thead>
        <tbody>
          <tr><td class="mono">BCB 432</td><td>Selic Meta (% a.a.)</td><td>Ciclo monetário: início de cortes costuma favorecer varejo, construção e small caps.</td></tr>
          <tr><td class="mono">BCB 12</td><td>CDI Diário (% a.d.)</td><td>Benchmark automático do motor de Sharpe/Sortino do <code>eco_workbench</code>.</td></tr>
          <tr><td class="mono">BCB 433 / SIDRA 1737</td><td>IPCA Mensal (%)</td><td>Deflator oficial usado no modo <code>Real (IPCA)</code> dos gráficos e carteiras.</td></tr>
          <tr><td class="mono">BCB 1</td><td>Dólar PTAX Venda</td><td>Referência oficial de câmbio para contratos e conversão histórica.</td></tr>
          <tr><td class="mono">BCB 24363</td><td>IBC-Br Dessazonalizado</td><td>Proxy mensal do PIB: mede aceleração ou retração da atividade econômica.</td></tr>
        </tbody>
      </table>

      <h2>3. VPL, TIR e Payback (Valuation de Projetos e Fluxos)</h2>
      <div class="callout callout-panel">
        <div class="callout-title">Na Prática no eco_workbench (Aba 5)</div>
        <p style="margin:0;">Na <strong>Calculadora VPL / TIR</strong>, informe os fluxos separados por vírgula (ex.: <code>-100000, 28000, 32000, 38000, 45000</code>) e a Taxa Mínima de Atratividade (TMA — ex.: <code>0.12</code>). Se <strong>VPL &gt; 0</strong> e <strong>TIR &gt; TMA</strong>, o projeto cria valor acima do custo de oportunidade. Você também pode baixar qualquer série do BCB em CSV com 1 clique.</p>
      </div>
    `,
    quiz: {
      question: "Por que uma disparada forte nas taxas longas do Tesouro IPCA+ costuma pressionar ações de crescimento e FIIs na B3?",
      options: [
        "Porque o Tesouro Direto proíbe a negociação de ações quando a taxa sobe.",
        "Porque o juro real longo eleva a taxa de desconto dos lucros futuros e aumenta a atratividade da renda fixa livre de risco frente à renda variável.",
        "Porque juros mais altos sempre derrubam o dólar para R$ 3,00.",
        "Não existe relação entre curva de juros e ações."
      ],
      correct: 1,
      explanation: "O juro real longo (NTN-B) é a âncora do valuation no Brasil. Quanto maior a taxa livre de risco real, menor o valor presente de fluxos de caixa distantes no tempo."
    }
  }
);
