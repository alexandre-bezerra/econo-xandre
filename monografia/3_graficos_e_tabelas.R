################################################################################
# Monografia - FRICÇÕES E HETEROGENEIDADE: UMA ANÁLISE ESTRUTURAL E CAUSAL 
#              DO CHOQUE PANDÊMICO NO MERCADO DE TRABALHO JUVENIL BRASILEIRO 
#
# Autor: Alexandre Bezerra dos Santos - Economia - UFPE
# Orientador: Prof. Dr. Cristiano da Costa da Silva
# 
# Etapa: Geração de Gráficos e Tabelas
# Data de última edição: 08/07/2026
# Versão: 2.0
################################################################################

# ==========================================
# TABELAS
# ==========================================

# 1. Efeito da Pandemia na Transição para
#    o Emprego

mapa_coeficientes <- c(
  "mulher" = "Mulher",
  "racaPreta" = "Preto",
  "racaParda" = "Pardo",
  "escolaridade2_Medio" = "Ensino Médio",
  "escolaridade3_Superior" = "Ensino Superior",
  "experiencia2_Jovem" = "Jovem (18-24 anos)",
  "experiencia3_Jovem_Adulto" = "Jovem Adulto (25-29 anos)",
  "periodo2_Durante_Pandemia:racaParda" = "Durante Pandemia × Pardo",
  "periodo3_Pos_Pandemia:racaParda" = "Pós-Pandemia × Pardo",
  "periodo2_Durante_Pandemia:racaPreta" = "Durante Pandemia × Preto",
  "periodo3_Pos_Pandemia:racaPreta" = "Pós-Pandemia × Preto",
  "periodo2_Durante_Pandemia:escolaridade3_Superior" = "Durante Pandemia × Ens. Superior",
  "periodo2_Durante_Pandemia:experiencia3_Jovem_Adulto" = "Durante Pandemia × Jovem Adulto"
)

estatisticas_rodape <- list(
  list("raw" = "nobs", "clean" = "Observações", "fmt" = 0),
  list("raw" = "r.squared", "clean" = "R²", "fmt" = 3)
)

modelos_tabela_final <- list(
  "(1) DiD Base (Sem Tendência)" = modelo_did_base,
  "(2) DiD Robusto (Com Tendência)" = modelo_did_robusto
)

tabela1 <- modelsummary(
  list("(1) DiD Base" = modelo_did_base, "(2) DiD Robusto" = modelo_did_robusto),
  estimate = "{estimate}{stars}",
  statistic = "({std.error})",
  stars = c('*' = .1, '**' = .05, '***' = .01),
  coef_map = mapa_coeficientes,
  gof_map = estatisticas_rodape,
  output = "flextable"
)
tabela1 <- tabela1 %>%
  font(fontname = "Times New Roman", part = "all") %>%
  fontsize(size = 10, part = "all") %>%
  autofit() %>%
  set_caption(caption = "Tabela 1 – Efeito da Pandemia na Transição para o Emprego") %>%
  add_footer_lines("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua.") %>%
  border_remove() %>%
  hline_top(border = fp_border_default(width = 1.5), part = "header") %>%
  hline_bottom(border = fp_border_default(width = 1.5), part = "header") %>%
  hline_bottom(border = fp_border_default(width = 1.5), part = "body")
save_as_docx(tabela1, path = "graficos/Tabela1.docx")

# ==========================================
# GRÁFICOS DE ESTUDO DE EVENTOS
# ==========================================

# Padronização dos Gráficos
tema_abnt <- theme_classic(base_size = 12, base_family = "serif") +
  theme(
    plot.title = element_text(face = "bold", size = 12, hjust = 0,
                              margin = margin(b = 5)),
    plot.subtitle = element_text(face = "italic", size = 11, color = "gray30",
                                 margin = margin(b = 10)),
    plot.caption = element_text(size = 10, hjust = 0, margin = margin(t = 15),
                                lineheight = 1.1),
    axis.title = element_text(face = "bold", size = 11),
    axis.text = element_text(color = "black", size = 10),
    axis.line = element_line(color = "black", linewidth = 0.5),
    legend.position = "bottom",
    legend.title = element_text(face = "bold", size = 10),
    legend.text = element_text(size = 10),
    legend.background = element_rect(fill = "white", colour = "black",
                                     linewidth = 0.4),
    legend.key = element_blank(),
    legend.margin = margin(t = 2, r = 6, b = 2, l = 6),
    legend.key.size = unit(0.4, "cm"),
    legend.spacing.x = unit(0.15, "cm"),
    strip.text = element_text(face = "bold", size = 11),
    strip.background = element_blank()
  )

# 1. Jovens Pardos (Modelo Base)
png(filename = "graficos/Grafico1_EventStudy_PardosBase.png", width = 16,
    height = 11, units = "cm", res = 600)
par(family = "serif", mar = c(7.5, 4, 4, 2) + 0.1, cex.main = 0.95,
    cex.lab = 0.9, cex.axis = 0.85) 
iplot(modelo_event_study_pardo_base, 
      main = "Gráfico 1 – Efeito Dinâmico da Pandemia na Transição para o Emprego",
      xlab = "Trimestres em relação ao início da Pandemia (0 = 2020Q2)",
      ylab = "Efeito na Probabilidade (p.p.)",
      pt.pch = 16, col = "black", ci.col = "gray40", ci.width = 0.2, 
      grid = TRUE, ref.line = 0)
mtext("Evolução do Gap entre Pardos e Brancos (Modelo Base)", side = 3, line = 0.5,
      cex = 0.85, font = 3)
mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua.",
      side = 1, line = 4.5, adj = 0, cex = 0.75, font = 1)
mtext("Nota: Os coeficientes representam a evolução da desigualdade de transição em relação ao período",
      side = 1, line = 5.5, adj = 0, cex = 0.75, font = 1)
mtext("pré-choque (t = -1).", side = 1, line = 6.4, adj = 0,
      cex = 0.75, font = 1)
dev.off()

# 2. Jovens Pardos (Modelo Robusto)
png(filename = "graficos/Grafico2_EventStudy_PardosRobusto.png", width = 16,
    height = 11, units = "cm", res = 600)
par(family = "serif", mar = c(7.5, 4, 4, 2) + 0.1, cex.main = 0.95,
    cex.lab = 0.9, cex.axis = 0.85) 
iplot(modelo_event_study_robusto, 
      main = "Gráfico 2 – Efeito Dinâmico da Pandemia na Transição para o Emprego",
      xlab = "Trimestres em relação ao início da Pandemia (0 = 2020Q2)",
      ylab = "Efeito na Probabilidade (p.p.)",
      pt.pch = 16, col = "black", ci.col = "gray40", ci.width = 0.2, 
      grid = TRUE, ref.line = 0)
mtext("Evolução do Gap entre Pardos e Brancos (Modelo Robusto)", side = 3, line = 0.5,
      cex = 0.85, font = 3)
mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua.",
      side = 1, line = 4.5, adj = 0, cex = 0.75, font = 1)
mtext("Nota: Os coeficientes representam a evolução da desigualdade de transição em relação ao período",
      side = 1, line = 5.5, adj = 0, cex = 0.75, font = 1)
mtext("pré-choque (t = -1).", side = 1, line = 6.4, adj = 0,
      cex = 0.75, font = 1)
dev.off()

# 3. Jovens Adultos
png(filename = "graficos/Grafico3_EventStudy_Adultos.png", width = 16,
    height = 11, units = "cm", res = 600)
par(family = "serif", mar = c(7.5, 4, 4, 2) + 0.1, cex.main = 0.95,
    cex.lab = 0.9, cex.axis = 0.85) 
iplot(modelo_es_jovens_adultos, 
      main = "Gráfico 3 – Efeito Dinâmico da Pandemia na Transição para o Emprego",
      xlab = "Trimestres em relação ao início da Pandemia (0 = 2020Q2)",
      ylab = "Efeito na Probabilidade (p.p.)",
      pt.pch = 16, col = "black", ci.col = "gray40", ci.width = 0.2, 
      grid = TRUE, ref.line = 0)
mtext("Evolução do Gap entre Adultos (25-29) e Adolescentes (14-17)", side = 3, line = 0.5,
      cex = 0.85, font = 3)
mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua.",
      side = 1, line = 4.5, adj = 0, cex = 0.75, font = 1)
mtext("Nota: Os coeficientes representam a evolução da desigualdade de transição em relação ao período",
      side = 1, line = 5.5, adj = 0, cex = 0.75, font = 1)
mtext("pré-choque (t = -1).", side = 1, line = 6.4, adj = 0,
      cex = 0.75, font = 1)
dev.off()

# 4. Ensino Superior
png(filename = "graficos/Grafico4_EventStudy_Superior.png", width = 16,
    height = 11, units = "cm", res = 600)
par(family = "serif", mar = c(7.5, 4, 4, 2) + 0.1, cex.main = 0.95,
    cex.lab = 0.9, cex.axis = 0.85) 
iplot(modelo_es_superior, 
      main = "Gráfico 4 – Efeito Dinâmico da Pandemia na Transição para o Emprego",
      xlab = "Trimestres em relação ao início da Pandemia (0 = 2020Q2)",
      ylab = "Efeito na Probabilidade (p.p.)",
      pt.pch = 16, col = "black", ci.col = "gray40", ci.width = 0.2, 
      grid = TRUE, ref.line = 0)
mtext("Evolução do Gap entre Ensino Superior e Ensino Fundamental", side = 3, line = 0.5,
      cex = 0.85, font = 3)
mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua.",
      side = 1, line = 4.5, adj = 0, cex = 0.75, font = 1)
mtext("Nota: Os coeficientes representam a evolução da desigualdade de transição em relação ao período",
      side = 1, line = 5.5, adj = 0, cex = 0.75, font = 1)
mtext("pré-choque (t = -1).", side = 1, line = 6.4, adj = 0,
      cex = 0.75, font = 1)
dev.off()

# 5. Jovens Pretos
png(filename = "graficos/Grafico5_EventStudy_Pretos.png", width = 16,
    height = 11, units = "cm", res = 600)
par(family = "serif", mar = c(7.5, 4, 4, 2) + 0.1, cex.main = 0.95,
    cex.lab = 0.9, cex.axis = 0.85) 
iplot(modelo_es_pretos, 
      main = "Gráfico 5 – Efeito Dinâmico da Pandemia na Transição para o Emprego",
      xlab = "Trimestres em relação ao início da Pandemia (0 = 2020Q2)",
      ylab = "Efeito na Probabilidade (p.p.)",
      pt.pch = 16, col = "black", ci.col = "gray40", ci.width = 0.2, 
      grid = TRUE, ref.line = 0)
mtext("Evolução do Gap entre Pretos e Brancos", side = 3, line = 0.5,
      cex = 0.85, font = 3)
mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua.",
      side = 1, line = 4.5, adj = 0, cex = 0.75, font = 1)
mtext("Nota: Os coeficientes representam a evolução da desigualdade de transição em relação ao período",
      side = 1, line = 5.5, adj = 0, cex = 0.75, font = 1)
mtext("pré-choque (t = -1).", side = 1, line = 6.4, adj = 0,
      cex = 0.75, font = 1)
dev.off()

# 6. Mulheres
png(filename = "graficos/Grafico6_EventStudy_Mulheres.png", width = 16,
    height = 11, units = "cm", res = 600)
par(family = "serif", mar = c(7.5, 4, 4, 2) + 0.1, cex.main = 0.95,
    cex.lab = 0.9, cex.axis = 0.85) 
iplot(modelo_es_mulheres, 
      main = "Gráfico 6 – Efeito Dinâmico da Pandemia na Transição para o Emprego",
      xlab = "Trimestres em relação ao início da Pandemia (0 = 2020Q2)",
      ylab = "Efeito na Probabilidade (p.p.)",
      pt.pch = 16, col = "black", ci.col = "gray40", ci.width = 0.2, 
      grid = TRUE, ref.line = 0)
mtext("Evolução do Gap entre Mulheres e Homens", side = 3, line = 0.5,
      cex = 0.85, font = 3)
mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua.",
      side = 1, line = 4.5, adj = 0, cex = 0.75, font = 1)
mtext("Nota: Os coeficientes representam a evolução da desigualdade de transição em relação ao período",
      side = 1, line = 5.5, adj = 0, cex = 0.75, font = 1)
mtext("pré-choque (t = -1).", side = 1, line = 6.4, adj = 0,
      cex = 0.75, font = 1)
dev.off()

# 7. Jovem
png(filename = "graficos/Grafico7_EventStudy_Jovem.png", width = 16,
    height = 11, units = "cm", res = 600)
par(family = "serif", mar = c(7.5, 4, 4, 2) + 0.1, cex.main = 0.95,
    cex.lab = 0.9, cex.axis = 0.85) 
iplot(modelo_es_jovem, 
      main = "Gráfico 7 – Efeito Dinâmico da Pandemia na Transição para o Emprego",
      xlab = "Trimestres em relação ao início da Pandemia (0 = 2020Q2)",
      ylab = "Efeito na Probabilidade (p.p.)",
      pt.pch = 16, col = "black", ci.col = "gray40", ci.width = 0.2, 
      grid = TRUE, ref.line = 0)
mtext("Evolução do Gap entre Jovem (18-24) e Adolescentes (14-17)", side = 3, line = 0.5,
      cex = 0.85, font = 3)
mtext("Fonte: Elaborado pelo autor (2026) com base nos microdados da PNAD Contínua.",
      side = 1, line = 4.5, adj = 0, cex = 0.75, font = 1)
mtext("Nota: Os coeficientes representam a evolução da desigualdade de transição em relação ao período",
      side = 1, line = 5.5, adj = 0, cex = 0.75, font = 1)
mtext("pré-choque (t = -1).", side = 1, line = 6.4, adj = 0,
      cex = 0.75, font = 1)
dev.off()