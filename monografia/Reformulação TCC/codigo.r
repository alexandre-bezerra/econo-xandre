################################################################################
# Script da Execução Empírica da Monografia (CORREÇÕES PÓS-DEFESA)
# Título: Fricções e Heterogeneidade: Análise do Choque Pandêmico no Mercado 
#         de Trabalho Juvenil Brasileiro
#
# Autor: Alexandre Bezerra dos Santos - Economia - UFPE
# Orientador: Prof. Dr. Cristiano da Costa da Silva
# Data: Julho de 2026
################################################################################

# ==========================================
# PACOTES
# ==========================================
library(dplyr)
library(PNADcIBGE)
library(fixest)
library(modelsummary)
library(ggplot2)
library(flextable)
library(tidyr)
library(stringr)
library(purrr)

# Pastas de armazenamento do trabalho
setwd("C:/Users/alexa/Reformulação TCC")
dir.create("data", showWarnings = FALSE)
dir.create("data/checkpoints_tcc", showWarnings = FALSE)
dir.create("graficos", showWarnings = FALSE)
dir.create("tabelas", showWarnings = FALSE)

# ==============================================================================
# 1. Coleta de Dados da PNAD Contínua Trimestral
# ==============================================================================

# Escolha das variáveis
variaveis_alvo <- c(
  
  # Identificadores amostrais
  "Ano", # ano de referência
  "Trimestre", # trimestre de referência (1 a 4) 
  "UF", # unidade federativa (saída em nome extenso)
  "UPA", # unidade primária de amostragem
  "Estrato", # estrato amostral
  "V1028", # peso amostral da pessoa
  "V1008", # número de controle do domicílio
  "V1014", # grupo de rotação da amostra
  "V2003", # número de ordem da pessoa no domicílio
  
  # Variáveis sociodemográficas
  "V2007", # sexo
  "V2009", # idade na data de referência
  "V2010", # cor ou raça
  "V3009A", # curso mais elevado que frequentou (proxy para escolaridade)
  "V1022", # situação do domicílio (urbana ou rural)
  
  # Variáveis de trabalho
  "VD4001", # força de trabalho (dentro ou fora) 
  "VD4002", # ocupação na semana de referência (ocupado ou desocupado)
  "VD4009", # qualidade da ocupação (formal ou informal)
  "VD4005", # desalento (1 ou 0)
  "VD4015", # subutiliação (insuficiência de horas + força potencial)
  "VD4010", # setor de atividade principal
  "VD4011" # categoria do trabalho principal
)

# Função de Coleta
f_cfb <- function(ano, trimestre) {
  
  # Verificação se já existe os dados
  arquivo_checkpoint <- file.path("data/checkpoints_tcc",
                                  sprintf("dados_%d_Q%d.rds", ano, trimestre))
  
  if (file.exists(arquivo_checkpoint)) return(readRDS(arquivo_checkpoint))
  
  # Baixando os dados
  cat(sprintf("Baixando Ano: %d | Trimestre: %d...\n", ano, trimestre))
  
  resultado <- tryCatch({
    
    # Base bruta da PNADC
    base_bruta <- get_pnadc(year = ano,
                            quarter = trimestre,
                            vars = variaveis_alvo,
                            design = FALSE)
    
    # Filtro de idade ativa (>=14)
    base_filtrada <- base_bruta %>%
      select(all_of(variaveis_alvo)) %>%
      filter(V2009 >= 14) 
    
    # Salva arquivo de dados
    saveRDS(base_filtrada, arquivo_checkpoint)
    
    # Limpeza da memória
    rm(base_bruta)
    gc()
    dir_temp <- tempdir()
    arquivos_lixo <- list.files(dir_temp,
                                full.names = TRUE,
                                pattern = "\\.zip$|\\.txt$|PNADC")
    unlink(arquivos_lixo, recursive = TRUE, force = TRUE)
    
    return(base_filtrada)
    
  }, error = function(e) {
    
    cat(sprintf("Erro no trimestre %d Q%d: %s\n", ano, trimestre, e$message))
    
    return(NULL)
  })
  
  return(resultado)
}

# Coleta para 2012T1 a 2025T4
grade_tempo <- expand.grid(trimestre = 1:4, ano = 2012:2025) %>%
  arrange(ano, trimestre)

resultados_completos <- map2(grade_tempo$ano, grade_tempo$trimestre, f_cfb)

# Agregação dos dados de todos os trimestres
base_geral <- bind_rows(compact(resultados_completos))

# Salvando base completa
saveRDS(base_geral, "data/base_geral.RDS")
rm(resultados_completos)
gc()

# ==============================================================================
# 2. Panorama Macroeconômico
# ==============================================================================

# Confecção de base macro
base_macro <- base_geral %>%
  mutate(
    
    # geração de tempo absoluto para gráficos
    tempo_absoluto = (as.numeric(Ano) * 4) + as.numeric(Trimestre),
    
    # dummy jovem
    is_jovem = ifelse(V2009 >= 14 & V2009 <= 29, 1, 0),
    
    # variável de Grande Região
    Regiao = case_when(
      
      as.character(UF) %in% c("Rondônia",
                              "Acre",
                              "Amazonas",
                              "Roraima",
                              "Pará",
                              "Amapá",
                              "Tocantins") ~ "Norte",
      
      as.character(UF) %in% c("Maranhão",
                              "Piauí",
                              "Ceará",
                              "Rio Grande do Norte",
                              "Paraíba",
                              "Pernambuco",
                              "Alagoas",
                              "Sergipe",
                              "Bahia") ~ "Nordeste",
      
      as.character(UF) %in% c("Minas Gerais",
                              "Espírito Santo",
                              "Rio de Janeiro",
                              "São Paulo") ~ "Sudeste",
      
      as.character(UF) %in% c("Paraná",
                              "Santa Catarina",
                              "Rio Grande do Sul") ~ "Sul",
      
      as.character(UF) %in% c("Mato Grosso do Sul",
                              "Mato Grosso",
                              "Goiás",
                              "Distrito Federal") ~ "Centro-Oeste",
      
      TRUE ~ NA_character_
      
    ),
    
    # dummies de ocupação
    
    # se está na força de trabalho
    na_forca = ifelse(VD4001 == "Pessoas na força de trabalho", 1, 0),
    
    # se está ocupado
    ocupado = ifelse(VD4002 == "Pessoas ocupadas", 1, 0),
    
    # se está desocupado
    desocupado = ifelse(VD4002 == "Pessoas desocupadas", 1, 0),
    
    # se é informal
    informal = ifelse(ocupado == 1 & grepl("sem carteira|Conta própria|Familiar",
                                           as.character(VD4009),
                                           ignore.case = TRUE), 1, 0),
    
    # se está no desalento
    desalentado = ifelse(VD4005 == "Pessoas desalentadas", 1, 0),
    
    # se está na subutilização
    subutilizado = ifelse(VD4015 == "Pessoas subutilizadas", 1, 0)
    
  )

# Cálculo de Médias Agregadas
macro_nacional <- base_macro %>%
  group_by(Ano, Trimestre, tempo_absoluto) %>%
  summarise(
    
    PEA_Total = sum(V1028[na_forca == 1], na.rm = TRUE),
    Desoc_Total = sum(V1028[desocupado == 1], na.rm = TRUE),
    Tx_Desocupacao_Total = (Desoc_Total / PEA_Total) * 100,
    Pop_Jov = sum(V1028[is_jovem == 1], na.rm = TRUE),
    PEA_Jov = sum(V1028[na_forca == 1 & is_jovem == 1], na.rm = TRUE),
    Desoc_Jov = sum(V1028[desocupado == 1 & is_jovem == 1], na.rm = TRUE),
    Ocup_Jov = sum(V1028[ocupado == 1 & is_jovem == 1], na.rm = TRUE),
    Informal_Jov = sum(V1028[informal == 1 & is_jovem == 1], na.rm = TRUE),
    Forca_Amp_Jov = PEA_Jov + sum(V1028[VD4001 == "Pessoas fora da força de trabalho" & is_jovem == 1], na.rm = TRUE),
    Desalento_Jov = sum(V1028[desalentado == 1 & is_jovem == 1], na.rm = TRUE),
    Tx_Desocupacao_Jov = (Desoc_Jov / PEA_Jov) * 100,
    Tx_Participacao_Jov = (PEA_Jov / Pop_Jov) * 100,
    Tx_Informalidade_Jov = (Informal_Jov / Ocup_Jov) * 100,
    Tx_Desalento_Jov = (Desalento_Jov / Forca_Amp_Jov) * 100,
    .groups = "drop"
    
  )

# Cáculo de Taxa de Participação por Grande Região
macro_regional <- base_macro %>%
  filter(is_jovem == 1 & !is.na(Regiao)) %>%
  group_by(Ano, Trimestre, tempo_absoluto, Regiao) %>%
  summarise(
    
    Tx_Participacao = (sum(V1028[na_forca == 1],
                           na.rm = TRUE) / sum(V1028,
                                               na.rm = TRUE)) * 100,
    .groups = "drop"
    
  )

# Salvando dados agregados
saveRDS(macro_nacional, "data/macro_nacional.RDS")

# Criação de Eixo Temporal para Gráficos
ticks_anos <- seq(2012, 2024, by = 2)
ticks_pos <- ticks_anos * 4 + 1
pos_pandemia <- 2020 * 4 + 2 # Choque: 2020Q2 (8082)

# Gráfico 1: Taxa de Desocupação Total versus Desocupação Juvenil (2012-2024)
png(filename = "graficos/Grafico1_Desocupacao.png",
    width = 16,
    height = 11,
    units = "cm",
    res = 600)
par(family = "serif",
    mar = c(7.5, 4.5, 4, 2) + 0.1,
    cex.main = 0.95,
    cex.lab = 0.9,
    cex.axis = 0.85)
plot(macro_nacional$tempo_absoluto,
     macro_nacional$Tx_Desocupacao_Jov,
     type = "l", 
     col = "black",
     lwd = 2,
     xaxt = "n",
     xlab = "Ano",
     ylab = "Taxa de Desocupação (%)",
     main = "Gráfico 1 – Taxa de Desocupação Total versus Desocupação Juvenil (2012-2024)",
     ylim = c(0, 35))
lines(macro_nacional$tempo_absoluto, macro_nacional$Tx_Desocupacao_Total,
      col = "gray50",
      lty = 2,
      lwd = 1.8)
axis(1,
     at = ticks_pos,
     labels = ticks_anos)
abline(v = pos_pandemia,
       lty = 3,
       col = "red")
legend("topleft",
       legend = c("Juventude (14 a 29 anos)", "Total (Média Nacional)"), 
       col = c("black", "gray50"),
       lty = c(1, 2),
       lwd = c(2, 1.8),
       bty = "n")
mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua/IBGE.",
      side = 1,
      line = 4.5,
      adj = 0,
      cex = 0.75,
      font = 1)
mtext("Nota: A linha pontilhada vermelha indica o início do choque pandêmico (2020T2).",
      side = 1,
      line = 5.5,
      adj = 0,
      cex = 0.75,
      font = 1)
dev.off()

# Gráfico 2: Taxa de Participação Juvenil por Grande Região
png(filename = "graficos/Grafico2_Participacao_Regiao.png",
    width = 16,
    height = 11,
    units = "cm",
    res = 600)
par(family = "serif",
    mar = c(7.5, 4.5, 4, 2) + 0.1,
    cex.main = 0.95,
    cex.lab = 0.9,
    cex.axis = 0.85)

regioes <- unique(macro_regional$Regiao)
cores_regioes <- c("black", "gray30", "gray50", "gray70", "gray90")
ltys_regioes <- c(1, 2, 3, 4, 5)

plot(NA,
     xlim = range(macro_regional$tempo_absoluto),
     ylim = c(40, 75), xaxt = "n", 
     xlab = "Ano",
     ylab = "Taxa de Participação (%)",
     main = "Gráfico 2 – Taxa de Participação Juvenil por Grande Região")
for(i in seq_along(regioes)) {
  sub_reg <- filter(macro_regional,
                    Regiao == regioes[i])
  lines(sub_reg$tempo_absoluto, sub_reg$Tx_Participacao,
        col = cores_regioes[i],
        lty = ltys_regioes[i],
        lwd = 1.8)
}
axis(1,
     at = ticks_pos,
     labels = ticks_anos)
abline(v = pos_pandemia,
       lty = 3,
       col = "red")
legend("bottomleft",
       legend = regioes,
       col = cores_regioes,
       lty = ltys_regioes,
       lwd = 1.8,
       bty = "n",
       cex = 0.8,
       ncol = 2)

mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua/IBGE.",
      side = 1,
      line = 4.5,
      adj = 0,
      cex = 0.75,
      font = 1)
dev.off()

# Gráfico 3: Evolução da Informalidade e Desalento (14-29 anos)
png(filename = "graficos/Grafico3_Informalidade_Desalento.png",
    width = 16,
    height = 11,
    units = "cm",
    res = 600)
par(family = "serif",
    mar = c(7.5, 4.5, 4, 4.5) + 0.1,
    cex.main = 0.95,
    cex.lab = 0.9,
    cex.axis = 0.85)

# Calculando limites dinâmicos para o eixo Y não cortar as curvas
limite_inf_min <- min(macro_nacional$Tx_Informalidade_Jov, na.rm = TRUE) - 5
limite_inf_max <- max(macro_nacional$Tx_Informalidade_Jov, na.rm = TRUE) + 5
limite_desal_max <- max(macro_nacional$Tx_Desalento_Jov, na.rm = TRUE) + 2

plot(macro_nacional$tempo_absoluto, macro_nacional$Tx_Informalidade_Jov,
     type = "l", 
     col = "black",
     lwd = 2,
     xaxt = "n",
     yaxt = "n",
     xlab = "Ano",
     ylab = "",
     main = "Gráfico 3 – Evolução da Informalidade e Desalento (14-29 anos)", 
     ylim = c(limite_inf_min, limite_inf_max))
axis(2,
     col = "black")
mtext("Taxa de Informalidade (%) - Eixo Esq.", 
      side = 2,
      line = 2.5,
      cex = 0.9,
      col = "black")
par(new = TRUE)
plot(macro_nacional$tempo_absoluto, macro_nacional$Tx_Desalento_Jov,
     type = "l",
     col = "gray50",
     lty = 2,
     lwd = 1.8,
     axes = FALSE,
     xlab = "",
     ylab = "", 
     ylim = c(0, limite_desal_max))
axis(4,
     col = "gray50",
     col.axis = "gray50")
mtext("Taxa de Desalento (%) - Eixo Dir.",
      side = 4,
      line = 3,
      cex = 0.9,
      col = "gray50")
axis(1,
     at = ticks_pos,
     labels = ticks_anos)
abline(v = pos_pandemia,
       lty = 3,
       col = "red")
legend("topleft",
       legend = c("Informalidade", "Desalento"),
       col = c("black", "gray50"),
       lty = c(1, 2),
       lwd = c(2, 1.8),
       bty = "n")
mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua/IBGE.",
      side = 1,
      line = 4.5,
      adj = 0,
      cex = 0.75,
      font = 1)
dev.off()

rm(base_macro, macro_nacional, macro_regional)
gc()

# ==============================================================================
# 3. Painel Longitudinal (baeado em Ribas & Soares)
# ==============================================================================

# Confecção da base com dados juvenis
base_jovens <- base_geral %>% filter(V2009 >= 14 & V2009 <= 29)

# Limpeza
rm(base_geral)
gc()

# Tratamento da variáveis
base_jovens <- base_jovens %>%
  mutate(
    
    tempo_absoluto = (as.numeric(Ano) * 4) + as.numeric(Trimestre),
    
    # identificação (UPA, N. domicílio, Grupo de rotação, N. ordem no dom.)
    id_pessoa = paste(UPA, V1008, V1014, V2003, sep = '_'),
    
    # dummy de mulher
    mulher = ifelse(V2007 == "Mulher", 1, 0),
    
    # categorias de raça
    raca = case_when(
      V2010 %in% c("Branca") ~ "Branca",
      V2010 %in% c("Preta") ~ "Preta",
      V2010 %in% c("Parda") ~ "Parda",
      TRUE ~ "Outras"
    ),
    raca = factor(raca,
                  levels = c("Branca", "Preta", "Parda", "Outras")),
    
    # categorias de escolaridade
    escolaridade = case_when(
      grepl("médio|2º grau|científico|clássico",
            tolower(V3009A)) ~ "2_Medio",
      grepl("superior|mestrado|doutorado|especialização",
            tolower(V3009A)) ~ "3_Superior",
      is.na(V3009A) ~ "4_Ainda_Estuda_ou_Sem_Info",
      TRUE ~ "1_Fundamental"
    ),
    escolaridade = factor(escolaridade),
    
    # categorias de experiência
    experiencia = case_when(
      V2009 <= 17 ~ "1_Adol",
      V2009 >= 18 & V2009 <= 24 ~ "2_Jovem",
      V2009 >= 25 ~ "3_Adulto"
    ),
    experiencia = factor(experiencia),
    
    # tempo relativo
    tempo_relativo = tempo_absoluto - 8082,
    
    # dummies demográficas
    is_pardo = ifelse(raca == "Parda", 1, 0),
    is_preto = ifelse(raca == "Preta", 1, 0),
    is_superior = ifelse(escolaridade == "3_Superior", 1, 0),
    is_jovem = ifelse(experiencia == "2_Jovem", 1, 0),
    is_adulto = ifelse(experiencia == "3_Adulto", 1, 0),
    
    # categorias ocupacionais
    status_ocupacional = case_when(
      
      # Formal: ocupado e (tem "com carteira" OU "militar" OU "estatutário")
      grepl("ocupadas",
            as.character(VD4002),
            ignore.case = TRUE) & 
        grepl("com carteira|militar|estatutário",
              as.character(VD4009),
              ignore.case = TRUE) ~ "Formal",
      
      # Informal: ocupado, mas não passou na regra do Formal
      grepl("ocupadas",
            as.character(VD4002),
            ignore.case = TRUE) ~ "Informal",
      
      # Desocupado: Procurando ativamente
      grepl("desocupadas",
            as.character(VD4002),
            ignore.case = TRUE) ~ "Desocupado",
      
      # Inativo: Fora da força de trabalho
      grepl("fora da força",
            as.character(VD4001),
            ignore.case = TRUE) ~ "Inativo",
      
      # Segurança contra valores vazios/nulos
      TRUE ~ "Outro"
    )
  ) %>% arrange(id_pessoa, tempo_absoluto)

# Salvando base de jovens
saveRDS(base_jovens, "data/base_jovens.RDS")

# Gerando Painel
painel <- base_jovens %>%
  group_by(id_pessoa) %>%
  mutate(
    
    # lags para comparação temporal
    lag_tempo = lag(tempo_absoluto),
    lag_sexo = lag(V2007),
    lag_raca = lag(V2010),
    lag_idade = lag(V2009),
    lag_status = lag(status_ocupacional),
    idade_diff = V2009 - lag_idade,
    
    # Matching Estrito: autodeclaração de raça invariável e variação de idade = 1
    match_estrito = case_when(
      is.na(lag_tempo) | (tempo_absoluto - lag_tempo != 1) ~ FALSE,
      V2007 != lag_sexo | V2010 != lag_raca ~ FALSE,
      idade_diff < 0 | idade_diff > 1 ~ FALSE,
      TRUE ~ TRUE
    ),
    
    # Matching Flexível
    match_flexivel = case_when(
      is.na(lag_tempo) | (tempo_absoluto - lag_tempo != 1) ~ FALSE,
      V2007 != lag_sexo ~ FALSE,
      idade_diff < -1 | idade_diff > 2 ~ FALSE,
      TRUE ~ TRUE
    ),
    
    # Transição para da desocupação ou inatividade para qualquer ocupação
    transicao_ocupacao = ifelse(
      lag_status %in% c("Desocupado", "Inativo") &
        status_ocupacional %in% c("Formal", "Informal"), 1, 0),
    
    # Transição para a formalidade
    transicao_formal = ifelse(
      lag_status %in% c("Desocupado", "Inativo") &
        status_ocupacional == "Formal", 1, 0),
    
    # Saída do Painel
    saiu_painel = ifelse(
      is.na(lead(tempo_absoluto)) |
        lead(tempo_absoluto) - tempo_absoluto > 1, 1, 0)
  ) %>% ungroup()

# Salvando painel
saveRDS(painel, "data/painel.RDS")

# Amostra com matching estrito
df_estrito <- painel %>% 
  filter(match_estrito == TRUE & lag_status %in% c("Desocupado", "Inativo"))

# Amostra com matching flexível
df_flexivel <- painel %>% 
  filter(match_flexivel == TRUE & lag_status %in% c("Desocupado", "Inativo"))

# Limpeza
rm(base_jovens, painel)
gc()

# =============================================================================
# 4. Estimação de Modelos e Testes de Sensibilidade
# =============================================================================

# Criando variável de distinção dos períodos
df_reg <- df_estrito %>%
  mutate(periodo = case_when(
    tempo_absoluto < 8082 ~ "1_Pre",
    tempo_absoluto >= 8082 & tempo_absoluto <= 8089 ~ "2_Pandemia",
    tempo_absoluto > 8089 ~ "3_Pos"
  ))

# Modelo OLS Simples
m1_simples <- feols(
  transicao_ocupacao ~ periodo * (mulher + raca + escolaridade + experiencia),
  data = df_reg,
  weights = ~V1028)

# Modelo TWFE
m2_twfe <- feols(
  transicao_ocupacao ~ periodo * (mulher + raca + escolaridade + experiencia) |
    UF + tempo_absoluto,
  data = df_reg,
  weights = ~V1028,
  cluster = ~UF)

# Modelo TWFE + Tendências Específicas
m3_tendencia <- feols(
  transicao_ocupacao ~ periodo * (mulher + raca + escolaridade + experiencia) +
    raca:tempo_relativo +
    mulher:tempo_relativo +
    escolaridade:tempo_relativo +
    experiencia:tempo_relativo|
    UF + tempo_absoluto,
  data = df_reg,
  weights = ~V1028,
  cluster = ~UF)

# Modelo Flexível
df_flex_reg <- df_flexivel %>%
  mutate(
    periodo = case_when(
      tempo_absoluto < 8082 ~ "1_Pre",
      tempo_absoluto >= 8082 & tempo_absoluto <= 8089 ~ "2_Pandemia",
      TRUE ~ "3_Pos"))

m_flex <- feols(
  transicao_ocupacao ~ periodo * (mulher + raca + escolaridade) |
    UF + tempo_absoluto,
  data = df_flex_reg,
  weights = ~V1028,
  cluster = ~UF)

# Modelo sem Pesos Amostrais
m_sempeso <- feols(
  transicao_ocupacao ~ periodo * (mulher + raca + escolaridade) |
    UF + tempo_absoluto,
  data = df_reg,
  cluster = ~UF)

# Modelo apenas com transições formais
m_formal <- feols(
  transicao_formal ~ periodo * (mulher + raca + escolaridade) |
    UF + tempo_absoluto,
  data = df_reg,
  weights = ~V1028,
  cluster = ~UF)

# Modelo com Placebo
df_placebo <- df_reg %>%
  filter(tempo_absoluto < 8082) %>%
  mutate(
    falso_choque = ifelse(tempo_absoluto >= 8073, 1, 0))

m_placebo <- feols(
  transicao_ocupacao ~ falso_choque * (mulher + raca) |
    UF + tempo_absoluto,
  data = df_placebo,
  weights = ~V1028,
  cluster = ~UF)

# Teste de Atrito
df_atrito <- df_estrito %>% 
  filter(tempo_absoluto >= 8082 & tempo_absoluto <= 8089) %>% 
  droplevels()

variaveis_com_variacao <- sapply(
  df_atrito %>%
    select(mulher, raca, escolaridade, lag_status),
  function(x) length(unique(x)) > 1)

vars_validas <- names(variaveis_com_variacao[variaveis_com_variacao == TRUE])

formula_atrito <- as.formula(paste("saiu_painel ~",
                                   paste(vars_validas, collapse = " + "),
                                   "| UF + tempo_absoluto"))

m_atrito <- feols(formula_atrito,
                  data = df_atrito,
                  weights = ~V1028,
                  cluster = ~UF)

# Gráfico 4: Fluxos Ocupacionais Médios Trimestrais (Série Histórica)
fluxos_macro <- df_reg %>%
  group_by(tempo_absoluto) %>%
  summarise(
    Tx_Trans_Geral = mean(transicao_ocupacao, na.rm = TRUE) * 100,
    Tx_Trans_Formal = mean(transicao_formal, na.rm = TRUE) * 100,
    .groups = "drop"
  ) %>% filter(tempo_absoluto >= 2012*4+1)

png(filename = "graficos/Grafico4_Fluxos_Transicoes.png",
    width = 16,
    height = 11,
    units = "cm",
    res = 600)
par(family = "serif",
    mar = c(7.5, 4.5, 4, 2) + 0.1,
    cex.main = 0.95,
    cex.lab = 0.9,
    cex.axis = 0.85)
plot(fluxos_macro$tempo_absoluto,
     fluxos_macro$Tx_Trans_Geral,
     type = "l",
     col = "black",
     lwd = 2,
     xaxt = "n",
     xlab = "Ano",
     ylab = "Taxa de Transição Média (%)",
     main = "Gráfico 4 – Fluxos Trimestrais de Transição para o Emprego (14-29 anos)",
     ylim = c(0, 40))
lines(fluxos_macro$tempo_absoluto, fluxos_macro$Tx_Trans_Formal,
      col = "gray50",
      lty = 2,
      lwd = 1.8)
axis(1,
     at = ticks_pos,
     labels = ticks_anos)
abline(v = pos_pandemia,
       lty = 3,
       col = "red")
legend("topleft", legend = c("Transição para Qualquer Ocupação", "Transição para Vaga Formal"),
       col = c("black", "gray50"),
       lty = c(1, 2),
       lwd = c(2, 1.8),
       bty = "n")
mtext("Fonte: Elaborado pelo autor (2026) com base no painel longitudinal da PNAD Contínua/IBGE.",
      side = 1,
      line = 4.5,
      adj = 0,
      cex = 0.75,
      font = 1)
dev.off()


# Tabela 1: Atrito
tab_atrito <- modelsummary(
  list("Prob. Sair Painel" = m_atrito),
  estimate = "{estimate}{stars}",
  statistic = "({std.error})",
  output = "flextable"
)

save_as_docx(tab_atrito, path = "tabelas/TabelaA1_Atrito.docx")
save_as_html(tab_atrito, path = "tabelas/TabelaA1_Atrito.html")

# Tabela 2:  Resultados Principais
tab_principais <- modelsummary(
  
  list("(1) OLS" = m1_simples,
       "(2) TWFE" = m2_twfe,
       "(3) +Tendência" = m3_tendencia),
  
  estimate = "{estimate}{stars}",
  statistic = "({std.error})",
  coef_omit = "Intercep",
  title = "Resultados Principais - Transições Ocupacionais",
  output = "flextable"
)

save_as_docx(tab_principais, path = "tabelas/Tabela2_Principais.docx")
save_as_html(tab_principais, path = "tabelas/Tabela2_Principais.html")

# Tabela 3: Testes de Sensibilidade e Robustez
tab_sensib <- modelsummary(
  
  list("(1) Flexível" = m_flex,
       "(2) Sem Pesos" = m_sempeso,
       "(3) Var: Formal" = m_formal,
       "(4) Placebo" = m_placebo),
  
  estimate = "{estimate}{stars}",
  statistic = "({std.error})",
  coef_omit = "Intercep",
  title = "Testes de Sensibilidade",
  output = "flextable"
)

save_as_docx(tab_sensib, path = "tabelas/Tabela3_Sensibilidade.docx")
save_as_html(tab_sensib, path = "tabelas/Tabela3_Sensibilidade.html")


# ==============================================================================
# 5. Estudos de Evento
# ==============================================================================

# Gráfico 5: Event Study - Diferença Condicional Pardos vs Brancos
df_es <- df_reg %>% filter(tempo_relativo >= -12 & tempo_relativo <= 12)
es_pardo <- feols(
  transicao_ocupacao ~ i(tempo_relativo, is_pardo, ref = -1) +
    is_pardo:tempo_absoluto +
    mulher + escolaridade + experiencia | UF +
    tempo_absoluto,
  data = df_es,
  weights = ~V1028,
  cluster = ~UF)

png(filename = "graficos/Grafico5_EventStudy_Pardo.png",
    width = 16,
    height = 11,
    units = "cm",
    res = 600)
par(family = "serif",
    mar = c(7.5, 4.5, 4, 2) + 0.1,
    cex.main = 0.95,
    cex.lab = 0.9,
    cex.axis = 0.85)
iplot(es_pardo, 
      main = "Gráfico 5 – Event Study - Diferença Condicional Pardos vs Brancos",
      xlab = "Trimestres relativos à pandemia (0 = 2020T2)",
      ylab = "Efeito p.p.",
      pt.pch = 16,
      col = "black",
      ci.col = "gray40",
      ci.width = 0.2,
      grid = TRUE,
      ref.line = 0)

mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua/IBGE.",
      side = 1,
      line = 4.5,
      adj = 0,
      cex = 0.75,
      font = 1)
dev.off()


# Gráfico 6: Event Study - Diferença Condicional Mulheres vs Homens
es_mulher <- feols(
  transicao_ocupacao ~ i(tempo_relativo, mulher, ref = -1) +
    mulher:tempo_absoluto +
    mulher + escolaridade + experiencia | UF +
    tempo_absoluto,
  data = df_es,
  weights = ~V1028,
  cluster = ~UF)

png(filename = "graficos/Grafico6_EventStudy_Mulher.png",
    width = 16,
    height = 11,
    units = "cm",
    res = 600)
par(family = "serif",
    mar = c(7.5, 4.5, 4, 2) + 0.1,
    cex.main = 0.95,
    cex.lab = 0.9,
    cex.axis = 0.85)
iplot(es_mulher, 
      main = "Gráfico 6 – Event Study - Diferença Condicional Mulheres vs Homens",
      xlab = "Trimestres relativos à pandemia (0 = 2020T2)",
      ylab = "Efeito p.p.",
      pt.pch = 16,
      col = "black",
      ci.col = "gray40",
      ci.width = 0.2,
      grid = TRUE,
      ref.line = 0)

mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua/IBGE.",
      side = 1,
      line = 4.5,
      adj = 0,
      cex = 0.75,
      font = 1)
dev.off()


# Gráfico 7: Event Study - Diferença Condicional Ensino Superior vs Básico
es_superior <- feols(
  transicao_ocupacao ~ i(tempo_relativo, is_superior, ref = -1) +
    is_superior:tempo_absoluto +
    mulher + escolaridade + experiencia | UF +
    tempo_absoluto,
  data = df_es,
  weights = ~V1028,
  cluster = ~UF)

png(filename = "graficos/Grafico7_EventStudy_Superior.png",
    width = 16,
    height = 11,
    units = "cm",
    res = 600)
par(family = "serif",
    mar = c(7.5, 4.5, 4, 2) + 0.1,
    cex.main = 0.95,
    cex.lab = 0.9,
    cex.axis = 0.85)
iplot(es_superior, 
      main = "Gráfico 7 – Event Study - Diferença Condicional Ensino Superior vs Básico",
      xlab = "Trimestres relativos à pandemia (0 = 2020T2)",
      ylab = "Efeito p.p.",
      pt.pch = 16,
      col = "black",
      ci.col = "gray40",
      ci.width = 0.2,
      grid = TRUE,
      ref.line = 0)

mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua/IBGE.",
      side = 1,
      line = 4.5,
      adj = 0,
      cex = 0.75,
      font = 1)
dev.off()

# Gráfico 8: Event Study - Diferença Condicional Preto vs Branco
es_preto <- feols(
  transicao_ocupacao ~ i(tempo_relativo, is_preto, ref = -1) +
    is_preto:tempo_absoluto +
    mulher + escolaridade + experiencia | UF +
    tempo_absoluto,
  data = df_es,
  weights = ~V1028,
  cluster = ~UF)

png(filename = "graficos/Grafico8_EventStudy_Preto.png",
    width = 16,
    height = 11,
    units = "cm",
    res = 600)
par(family = "serif",
    mar = c(7.5, 4.5, 4, 2) + 0.1,
    cex.main = 0.95,
    cex.lab = 0.9,
    cex.axis = 0.85)
iplot(es_preto, 
      main = "Gráfico 8 – Event Study - Diferença Condicional Preto vs Branco",
      xlab = "Trimestres relativos à pandemia (0 = 2020T2)",
      ylab = "Efeito p.p.",
      pt.pch = 16,
      col = "black",
      ci.col = "gray40",
      ci.width = 0.2,
      grid = TRUE,
      ref.line = 0)

mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua/IBGE.",
      side = 1,
      line = 4.5,
      adj = 0,
      cex = 0.75,
      font = 1)
dev.off()

# Gráfico 9: Event Study - Diferença Condicional Jovem vs Adolescente
es_jovem <- feols(
  transicao_ocupacao ~ i(tempo_relativo, is_jovem, ref = -1) +
    is_jovem:tempo_absoluto +
    mulher + escolaridade + experiencia | UF +
    tempo_absoluto,
  data = df_es,
  weights = ~V1028,
  cluster = ~UF)

png(filename = "graficos/Grafico9_EventStudy_Jovem.png",
    width = 16,
    height = 11,
    units = "cm",
    res = 600)
par(family = "serif",
    mar = c(7.5, 4.5, 4, 2) + 0.1,
    cex.main = 0.95,
    cex.lab = 0.9,
    cex.axis = 0.85)
iplot(es_jovem, 
      main = "Gráfico 9 – Event Study - Diferença Condicional Jovens vs Adolescentes",
      xlab = "Trimestres relativos à pandemia (0 = 2020T2)",
      ylab = "Efeito p.p.",
      pt.pch = 16,
      col = "black",
      ci.col = "gray40",
      ci.width = 0.2,
      grid = TRUE,
      ref.line = 0)

mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua/IBGE.",
      side = 1,
      line = 4.5,
      adj = 0,
      cex = 0.75,
      font = 1)
dev.off()

# Gráfico 10: Event Study - Diferença Condicional Adulto vs Adolescente
es_adulto <- feols(
  transicao_ocupacao ~ i(tempo_relativo, is_adulto, ref = -1) +
    is_adulto:tempo_absoluto +
    mulher + escolaridade + experiencia | UF +
    tempo_absoluto,
  data = df_es,
  weights = ~V1028,
  cluster = ~UF)

png(filename = "graficos/Grafico10_EventStudy_Adulto.png",
    width = 16,
    height = 11,
    units = "cm",
    res = 600)
par(family = "serif",
    mar = c(7.5, 4.5, 4, 2) + 0.1,
    cex.main = 0.95,
    cex.lab = 0.9,
    cex.axis = 0.85)
iplot(es_adulto, 
      main = "Gráfico 10 – Event Study - Diferença Condicional Adulto vs Adolescentes",
      xlab = "Trimestres relativos à pandemia (0 = 2020T2)",
      ylab = "Efeito p.p.",
      pt.pch = 16,
      col = "black",
      ci.col = "gray40",
      ci.width = 0.2,
      grid = TRUE,
      ref.line = 0)

mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua/IBGE.",
      side = 1,
      line = 4.5,
      adj = 0,
      cex = 0.75,
      font = 1)
dev.off()