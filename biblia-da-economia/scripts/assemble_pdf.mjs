#!/usr/bin/env node
/**
 * Montador Editorial da 1ª Edição em PDF (Acesso Universal)
 * Une os blocos vetoriais renderizados pelo Chrome, aplica cabeçalhos correntes,
 * numeração contínua de páginas e metadados editoriais oficiais.
 *
 * Uso: node scripts/assemble_pdf.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const PARTS_DIR = path.join(ROOT, "dist", "_pdf_parts");
const DIST_DIR = path.join(ROOT, "dist");

async function buildMergedPdf({ partNames, outFile, title, subject, headerText, coverIndices = new Set([0]) }) {
  const merged = await PDFDocument.create();
  let cursor = 0;
  const coverPageSet = new Set();

  for (let i = 0; i < partNames.length; i++) {
    const p = path.join(PARTS_DIR, partNames[i]);
    if (!fs.existsSync(p)) {
      throw new Error(`Bloco PDF ausente: ${p}`);
    }
    const bytes = fs.readFileSync(p);
    const src = await PDFDocument.load(bytes);
    const pageIndices = src.getPageIndices();
    if (coverIndices.has(i)) {
      coverPageSet.add(cursor); // 1ª página do bloco é capa
    }
    const copied = await merged.copyPages(src, pageIndices);
    for (const page of copied) {
      merged.addPage(page);
    }
    cursor += pageIndices.length;
  }

  const font = await merged.embedFont(StandardFonts.Helvetica);
  const pages = merged.getPages();
  const totalPages = pages.length;

  for (let idx = 0; idx < totalPages; idx++) {
    if (coverPageSet.has(idx)) continue; // Nunca carimbar cabeçalho/rodapé sobre capas
    const page = pages[idx];
    const { width, height } = page.getSize();
    const pageNum = idx + 1;

    // Linha sutil e cabeçalho corrente
    page.drawLine({
      start: { x: 48, y: height - 36 },
      end: { x: width - 48, y: height - 36 },
      thickness: 0.4,
      color: rgb(0.8, 0.84, 0.9),
    });
    page.drawText(headerText, {
      x: 48,
      y: height - 30,
      size: 7.5,
      font,
      color: rgb(0.38, 0.44, 0.52),
    });

    // Linha sutil e rodapé com numeração contínua
    page.drawLine({
      start: { x: 48, y: 38 },
      end: { x: width - 48, y: 38 },
      thickness: 0.4,
      color: rgb(0.8, 0.84, 0.9),
    });
    const leftFoot = "1ª Edição (2026) · Acesso Universal (CC BY-NC-SA 4.0)";
    const rightFoot = `Página ${pageNum} de ${totalPages}`;
    const rightWidth = font.widthOfTextAtSize(rightFoot, 8);
    page.drawText(leftFoot, {
      x: 48,
      y: 25,
      size: 7.5,
      font,
      color: rgb(0.42, 0.47, 0.54),
    });
    page.drawText(rightFoot, {
      x: width - 48 - rightWidth,
      y: 25,
      size: 8,
      font,
      color: rgb(0.15, 0.25, 0.45),
    });
  }

  merged.setTitle(title);
  merged.setAuthor("Conselho Interdisciplinar de Economia, Finanças, Dados, IA e Matemática");
  merged.setSubject(subject);
  merged.setKeywords([
    "Economia",
    "Microeconomia",
    "Macroeconomia",
    "Teoria dos Jogos",
    "Organização Industrial",
    "Contabilidade IFRS 18",
    "Finanças Corporativas",
    "Valuation",
    "Mercado Financeiro",
    "Opções",
    "Hedge",
    "Econometria Causal",
    "Machine Learning Financeiro",
    "Acesso Universal",
  ]);
  merged.setCreator("Bíblia Integrada da Economia — Pipeline Editorial PDF 1ª Edição");
  merged.setProducer("Chromium Vector Engine + pdf-lib");
  merged.setCreationDate(new Date());
  merged.setModificationDate(new Date());

  const outBytes = await merged.save({ useObjectStreams: true });
  const outPath = path.join(DIST_DIR, outFile);
  fs.writeFileSync(outPath, outBytes);
  const sizeMb = (outBytes.length / (1024 * 1024)).toFixed(2);
  console.log(`  [PDF OK] dist/${outFile} -> ${totalPages} páginas | ${sizeMb} MB`);
  return { outFile, totalPages, sizeMb };
}

async function main() {
  console.log("======================================================================");
  console.log("  MONTAGEM EDITORIAL DA 1ª EDIÇÃO EM PDF (ACESSO UNIVERSAL)");
  console.log("======================================================================\n");

  const vol1 = await buildMergedPdf({
    partNames: ["cover_vol1.pdf", "part1_vol1_a.pdf", "part2_vol1_b.pdf", "part2c_vol1_c.pdf"],
    outFile: "Biblia_Integrada_da_Economia_1a_Edicao_Vol1_Tratado.pdf",
    title: "A Bíblia Integrada da Economia — 1ª Edição (Vol. I: Tratado, 38 Demonstrações & Apêndice)",
    subject: "Volume I — Tratado Teórico Completo (Caps. 0 a 8), 38 Demonstrações Formais e Apêndice Executivo",
    headerText: "A Bíblia Integrada da Economia · 1ª Edição — Volume I: Tratado & Demonstrações Formais",
    coverIndices: new Set([0]),
  });

  const vol2 = await buildMergedPdf({
    partNames: ["cover_vol2.pdf", "part3_vol2_a.pdf", "part4_vol2_b.pdf"],
    outFile: "Biblia_Integrada_da_Economia_1a_Edicao_Vol2_900_Casos.pdf",
    title: "A Bíblia Integrada da Economia — 1ª Edição (Vol. II: 900 Estudos de Caso & Gabaritos)",
    subject: "Volume II — 900 Estudos de Caso Contextualizados e 900 Gabaritos Comentados (Caps. 0 a 8)",
    headerText: "A Bíblia Integrada da Economia · 1ª Edição — Volume II: 900 Estudos de Caso & Gabaritos",
    coverIndices: new Set([0]),
  });

  const full = await buildMergedPdf({
    partNames: ["cover_vol1.pdf", "part1_vol1_a.pdf", "part2_vol1_b.pdf", "part2c_vol1_c.pdf", "cover_vol2.pdf", "part3_vol2_a.pdf", "part4_vol2_b.pdf"],
    outFile: "Biblia_Integrada_da_Economia_1a_Edicao_Completa.pdf",
    title: "A Bíblia Integrada da Economia, Finanças e Inteligência Decisória — 1ª Edição Integral (Acesso Universal)",
    subject: "Obra Integral em Volume Único: 9 Capítulos, 38 Demonstrações Formais, Apêndice Executivo e 900 Estudos de Caso",
    headerText: "A Bíblia Integrada da Economia, Finanças e Inteligência Decisória · 1ª Edição (Acesso Universal)",
    coverIndices: new Set([0, 4]),
  });

  console.log("\n======================================================================");
  console.log(`  VOLUME I (TRATADO)    : ${vol1.totalPages} páginas (${vol1.sizeMb} MB)`);
  console.log(`  VOLUME II (900 CASOS) : ${vol2.totalPages} páginas (${vol2.sizeMb} MB)`);
  console.log(`  EDIÇÃO INTEGRAL ÚNICA : ${full.totalPages} páginas (${full.sizeMb} MB)`);
  console.log("======================================================================");
}

main().catch((err) => {
  console.error("ERRO NA MONTAGEM DO PDF:", err);
  process.exitCode = 1;
});
