# Estrutura Modular de Conteúdo — EconQuest Web

Todo o currículo da Faculdade Portátil vive em arquivos JSON desacoplados nesta pasta (`public/content/`):

- `manifest.json`: registra todos os arquivos de Departamentos (`moduleFiles`), o banco de exames (`qualifyingExamsFile`) e a enciclopédia (`glossaryFile`).
- `modules/depto_XX.json`: um arquivo independente por Departamento, contendo suas aulas-chat (`lessons`) e turnos socráticos (`beats`).
- `qualifying_exams.json`: blocos de Exames de Qualificação (5 assertivas `0..4`, V / F / Pular, pontuação `+1 / -1 / 0`).
- `glossary.json`: Enciclopédia & Formulário das Bíblias.

## Como adicionar ou atualizar módulos e questões

1. **Pelo navegador (Estúdio CMS):** abra a aba **Estúdio** no EconQuest Web, crie novos Departamentos, Aulas-Chat, Blocos de Exame ou termos do Glossário — tudo fica ativo imediatamente! Depois clique em **Exportar JSON** para baixar o pacote atualizado ou **Importar JSON** para carregar pacotes externos.
2. **Direto nos arquivos JSON:** crie por exemplo `public/content/modules/depto_09.json` seguindo a estrutura de `depto_08.json` e adicione `"modules/depto_09.json"` ao array `moduleFiles` em `public/content/manifest.json`. Nenhuma linha de código TypeScript/React precisa ser alterada!
