################################################################################
# Monografia - FRICÇÕES E HETEROGENEIDADE: UMA ANÁLISE ESTRUTURAL E CAUSAL 
#              DO CHOQUE PANDÊMICO NO MERCADO DE TRABALHO JUVENIL BRASILEIRO 
#
# Autor: Alexandre Bezerra dos Santos - Economia - UFPE
# Orientador: Prof. Dr. Cristiano da Costa da Silva
# 
# Etapa: Estimação do DiD, Event Study e DMP
# Data de última edição: 08/07/2026
# Versão: 2.0
################################################################################

# ==========================================
# ESTIMAÇÃO DIF-in-DIF
# ==========================================
library(dplyr)
library(purrr)
library(tidyr)
library(flextable)
library(fixest)
library(stringr)
library(stringr)
library(modelsummary)
library(ggplot2)

# 1. Tratamento variáveis explicativas e de período
dados_transicao <- readRDS("data/base_tcc_pronta_reg.rds")
dados_reg <- dados_transicao %>% 
  mutate(
    # assumido choque a partir de 2020Q2 (8082), ate 2021Q4 (8088)
    periodo = case_when(
      tempo_absoluto < 8082 ~ "1_Pre_Pandemia",
      tempo_absoluto >= 8082 & tempo_absoluto <= 8088 ~ "2_Durante_Pandemia",
      tempo_absoluto > 8088 ~ "3_Pos_Pandemia"
    ),
    
    periodo = as.factor(periodo),
    
    mulher = ifelse(str_detect(V2007, "Mulher"), 1, 0),
    
    raca = case_when(
      str_detect(V2010, "Branca") ~ "Branca",
      str_detect(V2010, "Preta") ~ "Preta",
      str_detect(V2010, "Parda") ~ "Parda",
      TRUE ~ "Outras"
    ),
    raca = factor(raca, levels = c("Branca","Preta","Parda","Outras")),
    
    escolaridade = case_when(
      str_detect(str_to_lower(V3009A),
                 "médio|2º grau|científico|clássico") ~ "2_Medio",
      str_detect(str_to_lower(V3009A),
                 "superior|mestrado|doutorado|especialização") ~ "3_Superior",
      is.na(V3009A)  ~ "4_Ainda_Estuda_ou_Sem_Info",
      TRUE ~ "1_Fundamental"
    ),
    escolaridade = factor(escolaridade),
    
    localidade = ifelse(str_detect(str_to_lower(V1022), "urbana"),
                        "Urbana", "Rural"),
    localidade = factor(localidade, levels=c("Rural","Urbana")),
    
    experiencia = case_when(
      V2009 >= 14 & V2009 <= 17 ~ "1_Adolescente",
      V2009 >= 18 & V2009 <= 24 ~ "2_Jovem",
      V2009 >= 25 & V2009 <= 29 ~ "3_Jovem_Adulto"
    ),
    experiencia = factor(experiencia),
    
    tempo_relativo = tempo_absoluto - 8082,
    
    is_pardo = ifelse(raca == "Parda", 1, 0),
    is_preto = ifelse(raca == "Preta", 1, 0),
    is_superior = ifelse(escolaridade == "3_Superior", 1, 0),
    is_jovem = ifelse(experiencia == "2_Jovem", 1, 0),
    is_jovem_adulto = ifelse(experiencia == "3_Jovem_Adulto", 1, 0)
  )

rm(dados_transicao)

# 2. Estimação dos Modelos de Probabilidade Linear (LPM - DiD)
modelo_did_base <- feols(
  transicao_emprego ~ periodo * (mulher + raca + escolaridade + localidade +
                                   experiencia) | Trimestre_Ano + UF,
  data = dados_reg,
  weights = ~V1028,
  cluster = ~UF
)

modelo_did_robusto <- feols(
  transicao_emprego ~ periodo * (mulher + raca + escolaridade + localidade +
                                   experiencia) +
    raca:tempo_relativo + 
    mulher:tempo_relativo + 
    escolaridade:tempo_relativo + 
    experiencia:tempo_relativo + 
    localidade:tempo_relativo
  | Trimestre_Ano + UF, 
  data = dados_reg, weights = ~V1028, cluster = ~UF 
)

# 3. Estimação dos Estudos de Eventos
dados_grafico <- dados_reg %>%
  filter(tempo_relativo >= -12 & tempo_relativo <= 12)

modelo_event_study_pardo_base <- feols(
  transicao_emprego ~ i(tempo_relativo, is_pardo, ref = -1) + 
    mulher + escolaridade + localidade + experiencia 
  | Trimestre_Ano + UF, 
  data = dados_grafico,
  weights = ~V1028,
  cluster = ~UF 
)

modelo_event_study_robusto <- feols(
  transicao_emprego ~ i(tempo_relativo, is_pardo, ref = -1) + 
    is_pardo:tempo_absoluto + 
    mulher + escolaridade + localidade + experiencia 
  | Trimestre_Ano + UF, 
  data = dados_grafico,
  weights = ~V1028,
  cluster = ~UF 
)

modelo_es_jovens_adultos <- feols(
  transicao_emprego ~ i(tempo_relativo, is_jovem_adulto, ref = -1) + 
    is_jovem_adulto:tempo_absoluto + 
    mulher + raca + escolaridade + localidade 
  | Trimestre_Ano + UF, 
  data = dados_grafico, weights = ~V1028, cluster = ~UF 
)

modelo_es_superior <- feols(
  transicao_emprego ~ i(tempo_relativo, is_superior, ref = -1) + 
    is_superior:tempo_absoluto + 
    mulher + raca + localidade + experiencia 
  | Trimestre_Ano + UF, 
  data = dados_grafico, weights = ~V1028, cluster = ~UF 
)

modelo_es_pretos <- feols(
  transicao_emprego ~ i(tempo_relativo, is_preto, ref = -1) + 
    is_preto:tempo_absoluto +
    mulher + escolaridade + localidade + experiencia 
  | Trimestre_Ano + UF, 
  data = dados_grafico, weights = ~V1028, cluster = ~UF 
)

modelo_es_mulheres <- feols(
  transicao_emprego ~ i(tempo_relativo, mulher, ref = -1) + 
    mulher:tempo_absoluto + 
    raca + escolaridade + localidade + experiencia 
  | Trimestre_Ano + UF, 
  data = dados_grafico, weights = ~V1028, cluster = ~UF 
)

modelo_es_jovem <- feols(
  transicao_emprego ~ i(tempo_relativo, is_jovem, ref = -1) + 
    is_jovem:tempo_absoluto + 
    mulher + raca + escolaridade + localidade 
  | Trimestre_Ano + UF, 
  data = dados_grafico, weights = ~V1028, cluster = ~UF 
)

