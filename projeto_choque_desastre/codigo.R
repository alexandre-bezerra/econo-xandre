################################################################################
# Pesquisa - O EFEITO DO FPM NA MITIGAÇÃO DE DANOS POR DESASTRE NATURAIS
#
# Autor: Alexandre Bezerra dos Santos - Economia - UFPE
# 
# Data de última edição: 28/05/2026
# Versão: 1.0
################################################################################

# importando bibliotecas necessárias
library(tidyverse)
library(basedosdados)
library(janitor)
library(lubridate)
library(rdrobust)
library(rddensity)
library(ggplot2)
library(modelsummary)
library(gt)

# ------------------------------------------------------------------------------
# 1. COLETA DOS DADOS
# ------------------------------------------------------------------------------

# População do IBGE
set_billing_id("didipdf") 
query_ibge <- "
SELECT 
    ano, 
    id_municipio, 
    populacao
FROM `basedosdados.br_ibge_populacao.municipio`
WHERE ano BETWEEN 2013 AND 2023
"
df_populacao <- read_sql(query_ibge)

# Leitura e empilhamento dos CSV's do S2iD
caminho_pasta <- "dados/dados_s2id/" 
arquivos_s2id <- list.files(path = caminho_pasta, pattern = "\\.csv$", full.names = TRUE)
df_s2id_raw <- map_dfr(arquivos_s2id, ~ {
  read_csv2(.x, 
            skip = 4, 
            locale = locale(encoding = "latin1"),
            col_types = cols(.default = "c"), 
            na = c("", "NA", "null", "NULL"), 
            show_col_types = FALSE) |> 
    clean_names() 
})

# ------------------------------------------------------------------------------
# 2. TRATAMENTO E AGREGAÇÃO
# ------------------------------------------------------------------------------

df_s2id_agg <- df_s2id_raw |> 
  mutate(
    ano = year(dmy(registro)),
    codigo_ibge = str_extract(protocolo, "\\d{7}"),
    dh_desabrigados = suppressWarnings(as.numeric(dh_desabrigados)),
    dh_desalojados  = suppressWarnings(as.numeric(dh_desalojados)),
    dano_infra      = suppressWarnings(as.numeric(str_replace_all(dm_obras_de_infraestrutura_publica_valor, ",", ".")))
  ) |> 
  filter(!is.na(ano) & !is.na(codigo_ibge)) |> 
  group_by(ano, codigo_ibge) |> 
  summarise(
    total_desabrigados = sum(dh_desabrigados, na.rm = TRUE),
    total_desalojados  = sum(dh_desalojados, na.rm = TRUE),
    dano_infra_total   = sum(dano_infra, na.rm = TRUE),
    qtd_desastres      = n(),
    .groups = "drop"
  )

df_populacao <- df_populacao |> 
  mutate(id_municipio = as.character(id_municipio),
                                       ano = as.double(as.character(ano)),
                                       populacao = as.double(as.character(populacao)))

df_painel <- df_populacao |> 
  left_join(df_s2id_agg,
            by = c("ano" = "ano", "id_municipio" = "codigo_ibge")) |> 
  mutate(
    across(c(total_desabrigados, total_desalojados,
             dano_infra_total, qtd_desastres), 
           ~replace_na(., 0))
  )

# ------------------------------------------------------------------------------
# 3. CRIANDO AS VARIÁVEIS PARA O RDD (Corte FPM = 10.188 hab)
# ------------------------------------------------------------------------------
corte_fpm <- 10188

df_painel <- df_painel |> 
  mutate(
    tratamento = ifelse(populacao >= corte_fpm, 1, 0),
    distancia_corte = populacao - corte_fpm,
    log_dano_infra = log(dano_infra_total + 1)
  ) |> 
  filter(populacao <= 20000)

glimpse(df_painel)

saveRDS(df_painel, "dados/df_painel.rds")


# ------------------------------------------------------------------------------
# 4. ESTIMAÇÃO DO EFEITO CAUSAL (LATE)
# ------------------------------------------------------------------------------
modelo_rdd <- rdrobust(
  y = df_painel$log_dano_infra,
  x = df_painel$distancia_corte,
  c = 0,                           
  cluster = df_painel$id_municipio
)
summary(modelo_rdd)

modelo_rdd_leecard <- rdrobust(
  y = df_painel$log_dano_infra,
  x = df_painel$distancia_corte,
  c = 0,
  cluster = df_painel$populacao
)
summary(modelo_rdd_leecard)

# ------------------------------------------------------------------------------
# 5. TESTE DE MANIPULAÇÃO (DENSIDADE DA RUNNING VARIABLE)
# ------------------------------------------------------------------------------
teste_manipulacao <- rddensity(
  X = df_painel$distancia_corte,
  c = 0
)
summary(teste_manipulacao)

# ------------------------------------------------------------------------------
# 6. TESTES DE ROBUSTEZ (PLACEBO)
# ------------------------------------------------------------------------------
modelo_rdd_humanos <- rdrobust(
  y = df_painel$total_desabrigados,
  x = df_painel$distancia_corte,
  c = 0,
  h = modelo_rdd$bws[1,1],        
  cluster = df_painel$id_municipio
)
summary(modelo_rdd_humanos)


# ==============================================================================
# 7. Gráfico da Descontinuidade
# ==============================================================================
grafico_rdd_base <- rdplot(
  y = df_painel$log_dano_infra,
  x = df_painel$distancia_corte,
  c = 0,
  p = 2, 
  title = "", 
  x.label = "Distância para a Linha de Corte (População)",
  y.label = "Log(Dano de Infraestrutura + 1)",
  col.lines = "black",    
  col.dots = "grey40" 
)

grafico_completo <- grafico_rdd_base$rdplot +
  labs(
    title = "Efeito do Salto do FPM no Reporte de Danos de Infraestruturas",
    caption = "Fonte: Elaborado pelo autor com base nos microdados do S2iD e IBGE.\nNota: Estimação via regressão polinomial local. A linha vertical representa a fronteira de 10.188 habitantes."
  ) +
  theme_bw(base_size = 12, base_family = "sans") + 
  theme(
    panel.grid.major = element_blank(), 
    panel.grid.minor = element_blank(),
    plot.title = element_text(face = "bold", size = 14, hjust = 0, margin = margin(b = 15)),
    plot.caption = element_text(color = "grey30", size = 10, hjust = 0, margin = margin(t = 15)),
    axis.text = element_text(color = "black"),
    axis.title = element_text(color = "black", face = "bold"),
    panel.border = element_rect(colour = "black", fill = NA, linewidth = 0.5)
  )
ggsave("resultados/rdd_efeito_causal.png", plot = grafico_completo, width = 18, height = 12, units = "cm", dpi = 300)

grafico_densidade <- rdplotdensity(
  rdd = teste_manipulacao, 
  X = df_painel$distancia_corte,
  title = "Teste de Densidade de McCrary (Atualizado)",
  xlabel = "Distância para a Linha de Corte",
  ylabel = "Densidade Estimada"
)
ggsave("resultados/teste_densidade.png", plot = grafico_densidade$Estplot, width = 18, height = 12, units = "cm", dpi = 300)


# ==============================================================================
# 8. Tabelas
# ==============================================================================
modelos_rdd <- list(
  "(1) Clusterização Padrão" = modelo_rdd,
  "(2) Correção Lee & Card" = modelo_rdd_leecard
)
nomes_coeficientes <- c(
  "Robust" = "Efeito Causal do FPM (LATE)"
)
modelsummary(
  modelos_rdd,
  coef_rename = nomes_coeficientes,
  stars = c('*' = .1, '**' = .05, '***' = .01),
  statistic = "std.error",           
  title = "Tabela 1: Efeito de Choques de Receita na Mitigação de Danos por Desastres",
  notes = list(
    "Nota: Erros-padrão clusterizados reportados entre parênteses.",
    "O Modelo (1) clusteriza ao nível do município. O Modelo (2) aplica a correção de Lee & Card (2008), clusterizando pela running variable (População).",
    "Estimações realizadas via regressão polinomial local com janela (bandwidth) ótima."
  ),
  gof_map = c("nobs", "h_l", "h_r", "N_l", "N_r"), 
  output = "resultados/tabela_resultados.docx"
)