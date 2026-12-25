# A Bíblia Integrada da Economia, Finanças e Inteligência Decisória

> **Do Básico à Fronteira Científica: Macroeconomia, Contabilidade (IFRS 18), Finanças Corporativas, Mercados Financeiros, Engenharia de Dados, Econometria Causal e Inteligência Artificial aplicados à Decisão Real.**

---

## Visão Geral da Obra

No século XXI, decisões econômicas e financeiras — de um empreendedor gerindo capital de giro a um diretor de Banco Central calibrando juros, de um CFO estruturando uma aquisição bilionária a um gestor quantitativo validando sinais com Machine Learning — **não cabem mais em silos disciplinares**.

Esta obra foi arquitetada como uma **Bíblia Integrada de Economia e Decisão**, fundindo o rigor dos manuais clássicos de cada disciplina com a ciência de ponta (atualizada até os avanços de 2024–2026: Prêmios Nobel de Acemoglu-Johnson-Robinson, Mokyr-Aghion-Howitt e Hall-Woodford; IFRS 18; Basileia III finalizada; *Double/Debiased Machine Learning*; *Causal Factor Investing* e Agentes de IA).

### Os Três Pilares Pedagógicos desta Obra
1. **Profundidade Progressiva (Do Básico à Fronteira):** Cada capítulo constrói a intuição fundamental antes de avançar para a formalização matemática, os modelos institucionais e a literatura científica de fronteira.
2. **Enriquecimento Cultural e Memória Histórica:** Dossiês reais de empresas, economistas, crises sistêmicas e viradas estratégicas (do Plano Real à Crise de 2008, da Enron e Americanas à Berkshire Hathaway, Renaissance Technologies, TSMC, Nubank e Nvidia).
3. **Aprendizado Ativo de Alta Intensidade (900 Estudos de Caso + 9 Projetos Práticos em Python + 38 Demonstrações Formais):**
   - **100 questões contextualizadas por capítulo (900 ao todo)** baseadas em dilemas reais de 4 perfis decisórios: **Administrador Corporativo**, **Investidor/Gestor**, **Formador de Políticas** e **Consultor/Cientista de Dados**, todas com **Gabarito Comentado**.
   - **9 projetos "mãos-à-obra" em Python** cobrindo microeconomia/jogos/leilões/plataformas, simulação macroeconômica, análise forense contábil, valuation Monte Carlo, otimização de portfólio e precificação de derivativos, pipelines ETL de dados reais, econometria causal/séries temporais e ML financeiro com NLP.
   - **38 Demonstrações Matemáticas Formais ($\blacksquare$)** em apêndices matemáticos dedicados ao final de todos os 9 capítulos.

---

## Estrutura do Repositório

| Diretório / Arquivo | Descrição |
| :--- | :--- |
| [SUMARIO.md](SUMARIO.md) | Sumário analítico completo dos 9 capítulos (Cap. 0 a Cap. 8), bancos de questões e projetos práticos |
| [prefacio_e_metodologia.md](prefacio_e_metodologia.md) | Manifesto interdisciplinar, nota da edição definitiva (Conselho de Especialistas & PhD Matemática), matriz de integração e roteiros |
| [apendice_playbook_consultoria_decisao.md](apendice_playbook_consultoria_decisao.md) | **Apêndice Executivo:** MECE, Árvores de Valor, Pirâmide de Minto (SCQA), CDD, AIR, Antitruste e 20 Testes Fatais de Conselho |
| [bibliografia_canone.md](bibliografia_canone.md) | Catálogo comentado das "bíblias" clássicas e ciência de ponta (2024–2026) |
| `capitulos/` | Os 9 capítulos completos do livro (Cap. 0 a Cap. 8) com fórmulas LaTeX, dossiês históricos e 38 demonstrações formais |
| `questoes/` | Os 9 bancos de **100 questões contextualizadas + gabarito comentado** (total: **900 casos**) |
| `projetos_praticos/` | Os 9 projetos executáveis em Python de modelagem micro/macroeconômica, financeira, econométrica e IA |
| `scripts/build_book.mjs` | Validador de integridade e compilador da edição interativa HTML (`index.html`) |
| `scripts/build_pdf_html.mjs` & `scripts/assemble_pdf.mjs` | Pipeline editorial da **1ª Edição em PDF (Acesso Universal)** com pré-renderização KaTeX, Mermaid SVG e numeração contínua |
| `pdf/Biblia_Integrada_da_Economia_1a_Edicao_Completa.pdf` | **1ª Edição Integral em PDF** (977 páginas · 14,33 MB · 559.887 palavras · Vol. I + Vol. II unificados, texto justificado A4 para acesso universal) |
| `pdf/Biblia_Integrada_da_Economia_1a_Edicao_Vol1_Tratado.pdf` | **1ª Edição PDF — Volume I:** Tratado Exaustivo (Caps. 0–8, 80+ Exemplos Resolvidos), 38 Demonstrações Formais, Apêndice Executivo e Bibliografia (571 páginas · 8,67 MB) |
| `pdf/Biblia_Integrada_da_Economia_1a_Edicao_Vol2_900_Casos.pdf` | **1ª Edição PDF — Volume II:** 900 Estudos de Caso Contextualizados e 900 Gabaritos Comentados (406 páginas · 5,67 MB) |
| `index.html` | Livro completo compilado em leitor interativo HTML (4,43 MB · busca, modo escuro, KaTeX, Mermaid, gabaritos retráteis) |

---

## Mapa dos 9 Capítulos (Cap. 0 a Cap. 8)

0. **Capítulo 0 (Primordial):** [Microeconomia Avançada, Teoria dos Jogos, Organização Industrial e Economia de Plataformas](capitulos/cap00_microeconomia_jogos_oi_plataformas.md) · [100 Questões](questoes/cap00_100_questoes_e_gabarito.md) · [Projeto Python](projetos_praticos/cap00_microeconomia_jogos_oi_plataformas.py)
1. **Capítulo 1:** [Fundamentos de Macroeconomia, Contabilidade Nacional e Dinâmica de Longo Prazo](capitulos/cap01_macroeconomia_fundamentos.md) · [100 Questões](questoes/cap01_100_questoes_e_gabarito.md) · [Projeto Python](projetos_praticos/cap01_simulador_solow_ciclos.py)
2. **Capítulo 2:** [Política Monetária, Fiscal, Economia Aberta, DSGE e Crises Sistêmicas](capitulos/cap02_macroeconomia_avancada_crises.md) · [100 Questões](questoes/cap02_100_questoes_e_gabarito.md) · [Projeto Python](projetos_praticos/cap02_regra_taylor_dsge_estresse.py)
3. **Capítulo 3:** [Contabilidade Financeira, Societária, IFRS 18 e Análise Forense](capitulos/cap03_contabilidade_ifrs_forense.md) · [100 Questões](questoes/cap03_100_questoes_e_gabarito.md) · [Projeto Python](projetos_praticos/cap03_analise_forense_beneish_dupont.py)
4. **Capítulo 4:** [Administração Financeira, Estrutura de Capital, Valuation e M&A](capitulos/cap04_financas_corporativas_valuation.md) · [100 Questões](questoes/cap04_100_questoes_e_gabarito.md) · [Projeto Python](projetos_praticos/cap04_valuation_dcf_monte_carlo.py)
5. **Capítulo 5:** [Mercado Financeiro, Renda Fixa, Portfólios, Derivativos e Gestão de Risco](capitulos/cap05_mercado_financeiro_derivativos_risco.md) · [100 Questões](questoes/cap05_100_questoes_e_gabarito.md) · [Projeto Python](projetos_praticos/cap05_otimizacao_markowitz_black_scholes_var.py)
6. **Capítulo 6:** [Engenharia de Dados Econômicos e Financeiros: Python, SQL e Automação de APIs](capitulos/cap06_engenharia_dados_automacao.md) · [100 Questões](questoes/cap06_100_questoes_e_gabarito.md) · [Projeto Python](projetos_praticos/cap06_pipeline_etl_dados_macro_mercado.py)
7. **Capítulo 7:** [Econometria Clássica, Inferência Causal e Séries Temporais Avançadas](capitulos/cap07_econometria_causalidade_series.md) · [100 Questões](questoes/cap07_100_questoes_e_gabarito.md) · [Projeto Python](projetos_praticos/cap07_econometria_did_var_garch.py)
8. **Capítulo 8:** [Inteligência Artificial, Machine Learning Financeiro, NLP/LLMs e Arquitetura de Decisão Integrada](capitulos/cap08_ia_ml_financeiro_decisao_integrada.md) · [100 Questões](questoes/cap08_100_questoes_e_gabarito.md) · [Projeto Python](projetos_praticos/cap08_ml_financeiro_triple_barrier_nlp.py)

---

## Como Usar os Projetos Práticos e a Edição HTML

```bash
# 1. Instalar dependências Python recomendadas (os scripts também incluem modo offline/fallback)
pip install -r requirements.txt

# 2. Executar qualquer projeto prático (ex.: Capítulo 4 — Valuation DCF + Monte Carlo)
python projetos_praticos/cap04_valuation_dcf_monte_carlo.py

# 3. Recompilar e validar a obra completa em HTML interativo (requer Node.js 18+)
node scripts/build_book.mjs
```

