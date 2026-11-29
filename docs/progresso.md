# Progresso do harness do Balcão

| Etapa | Situação | Verificação de conclusão |
| --- | --- | --- |
| 1. Linha de base | Concluída | Ambiente original reproduzido e resultados registrados abaixo. |
| 2. Ambiente isolado | Concluída | Clone limpo, duas subidas consecutivas e duas worktrees com isolamento de portas, banco, anexos e worker. Login, triagem e parada independente verificados. |
| 3. Gates e refatoração | Concluída | G1–G10 e duas regras próprias aprovadas, violações detectadas pelo kit, commits inválidos bloqueados pelo hook e contrato HTTP preservado. |
| 4. Documentação e entrega | Validação local concluída | README e AGENTS.md conferidos, três incidentes reais vinculados aos commits de correção e roteiro do avaliador reproduzido com a suíte oficial contra as duas cópias. |

Ao concluir uma etapa, atualizar este arquivo com as evidências, revisar o diff, criar o commit e aguardar autorização para a próxima. O commit da etapa 1 pode ser localizado com `git log -- docs/progresso.md`.

## Etapa 1 — Linha de base

Reprodução em 29/11/2026, a partir de `a81df25`, na branch `feature/harness-balcao`, com Node 24.21.0 e PostgreSQL 16. Os lockfiles foram preservados com `npm ci` na API, no front e no caixa-preta.

| Verificação | Resultado |
| --- | --- |
| `docker compose up -d` | PostgreSQL disponível na porta 5432, banco `balcao`. |
| `npx prisma migrate deploy` e primeira execução de `npm run seed` em `api/` | Quatro migrations aplicadas e três contas de demonstração criadas com a configuração de `api/.env.example`. |
| API, worker e front | API em `http://localhost:4000` com `/api/health` respondendo status e banco `ok`, worker triando em modo fake e front servindo em `http://localhost:5173`. |
| `npm --prefix api test` | 33 testes unitários passaram em quatro arquivos. |
| `API_URL=http://localhost:4000 npm --prefix blackbox test` | 51 testes passaram em oito arquivos, usando a suíte presente no checkout inicial. |
| TypeScript da API e do front e `npm --prefix web run build` | Passaram. O legado ainda não oferece um comando de lint. |
| Segunda execução de `npm run seed` | Falhou com Prisma `P2002` por e-mail duplicado. |
| `npm run migrate` em `api/` | Confirmada a divergência em `CLAUDE.md`. O script não existe e o README usa `npx prisma migrate deploy`. |
| Encerramento | API, worker, front e container do Postgres encerrados. As três portas foram liberadas e o volume local foi preservado. |

O ponto de partida para a etapa 2 inclui portas fixas, CORS limitado a `http://localhost:5173`, fallback da URL da API em diferentes pontos do front e anexos em `/tmp/balcao/uploads`. A reprodução fez apenas a checagem HTTP do front. O login pelo navegador e o isolamento entre cópias foram verificados na etapa 2.

## Referência do curso

O Videomax centraliza subida, parada e gates em scripts, mantém estado das execuções e organiza o trabalho em worktrees com avaliação por critérios. Para o Balcão, o caminho da cópia será a base do isolamento, inclusive entre clones que usam a mesma branch. Os gates devem resumir por regra e arquivo, conforme o contrato do kit.

## Etapa 2 — Ambiente isolado

Na raiz da cópia, rode `node scripts/env.mjs up` para subir o Balcão e `node scripts/env.mjs down` para encerrar os serviços. Use Node.js 22 ou superior e Docker com Compose v2 atualizado. A subida instala as dependências nos containers, aplica migrations e executa a seed. A saída traz as URLs da API e do front, a identificação do Postgres e a pasta de anexos.

O caminho absoluto da cópia identifica o projeto Compose. Cada projeto tem um Postgres, volume e rede próprios. A API e o front recebem portas livres de loopback do Docker, e cada front encaminha `/api` à API da própria rede. A parada preserva o volume e `.balcao/uploads`. A seed usa uma transação, e-mails únicos e IDs determinísticos para manter os exemplos e as respostas sem duplicar dados.

| Verificação | Resultado |
| --- | --- |
| Duas worktrees | API e front publicados nas portas 32778/32779 e 32780/32781. Volumes separados e anexos gravados somente na pasta da cópia correspondente. |
| Subida repetida sem parada | Endereços preservados. Banco com três contas, três chamados de exemplo e três respostas após a repetição, antes dos testes que geram dados. |
| Navegador | Login como cliente nas duas cópias. Chamado da A ausente da B. Ambos os workers classificaram seus chamados como Financeiro / prioridade Urgente em até 15 segundos. Upload e download do arquivo de texto na A conferidos byte a byte, com a pasta da B vazia. |
| Suíte caixa-preta oficial | 51 testes em cada cópia, sem chave de IA, usando o repositório base em `e515681`. |
| Parada independente | A continuou respondendo com a B parada. Após subir a B novamente, o chamado criado antes da parada continuava no banco. |
| Verificações locais | 33 unitários, TypeScript da API e do front, build do front e validação do arquivo Compose passaram. |

Durante a implementação, o primeiro Compose exportava a imagem da API uma vez por serviço. A compilação agora cria uma única imagem compartilhada por API, worker e setup. A primeira repetição da subida também recriava containers e trocava portas por causa da nova atestação de build. A compilação local usa `--provenance=false` para manter os IDs das imagens e as portas estáveis com as mesmas entradas.

## Etapa 3 — Gates e refatoração

`npm run gates` instala as dependências pelos lockfiles quando necessário, executa todas as verificações e termina com uma linha por violação. A subida configura `.githooks/pre-commit` para executar o mesmo comando antes do commit.

| Regras | Ferramenta |
| --- | --- |
| G1 | TypeScript em API e web. |
| G2 | ESLint com typescript-eslint, tratando warnings como falha. |
| G3 | Vitest com relatório JSON dos unitários da API. |
| G4–G9 e G12 | AST, resolução de módulos do TypeScript e análise dos ciclos. |
| G10 | Knip em cada aplicação. |
| G11 | Regra ESLint sobre os comentários do código-fonte. |

G11 proíbe diretivas de supressão para que erros de tipo e lint permaneçam visíveis. G12 impede que o domínio importe outras camadas da API, inclusive por tipo, para que suas regras e tipos possam evoluir sem depender de adaptadores. Com a árvore limpa, `bash kit-gates/verificar.sh . "npm run gates" G11` ou o mesmo comando com `G12` aplica, verifica e remove o exemplo versionado da regra.

A API passou a compor os serviços e repositórios em `api/src/main.ts`. Rotas traduzem HTTP para chamadas de serviço, o upload passa valores simples e o middleware central converte erros de aplicação em respostas HTTP. O cliente OpenAI fica na integração, a configuração em `src/config/` e a formatação da referência do chamado saiu do ciclo entre serviços. O front declara os tipos do próprio contrato HTTP. O Knip permitiu remover código sem uso e as dependências diretas `lodash` e `axios`.

| Verificação | Resultado |
| --- | --- |
| Gates em código limpo | G1–G12 passaram. |
| Kit | 22 cenários barrados, incluindo o alias de Node.js em G5 e os exemplos de G11 e G12. |
| Variantes fora do kit | Detectados reexport de Prisma, tipo via `import()`, import dinâmico de OpenAI, alias de `node:process`, acesso por colchetes no front, import de tipo de API na web e um tipo exportado sem uso. |
| Hook em clone novo | A subida ativou `.githooks`. Dois commits de teste foram bloqueados, um por erro de tipo e outro por variável sem uso. |
| Contrato HTTP | 51 testes da suíte oficial passaram em ambiente novo, no modo fake. |
| Outras verificações | 33 unitários, 7 testes de integração, build do front e busca por diretivas de supressão. |

A primeira execução do G1 pela API do compilador gerou um falso positivo em `vite/client`. O gate passou a invocar `tsc` com o projeto de cada aplicação, usando o mesmo ponto de entrada da verificação manual. A primeira configuração do G10 indicava um identificador de issue incompatível com a versão instalada do Knip. O executor foi alinhado à CLI e à estrutura do relatório JSON da versão fixada. A revisão também reproduziu a ausência de diagnóstico no G5 para um alias importado de `node:process`; o gate passou a reconhecer esses bindings.

## Etapa 4 — Documentação e reprodução final

O README foi atualizado com o fluxo atual, as contas da seed, a tabela de gates, os exemplos e as decisões. O `AGENTS.md` tem 39 linhas e todos os seus caminhos locais foram conferidos. O `CLAUDE.md` aponta para ele. O [registro de incidentes](incidentes.md) vincula cinco ocorrências observadas aos commits `f5d7818` e `5a6a4d7`.

| Verificação final | Resultado |
| --- | --- |
| Clone limpo e subida repetida | Cópia A inicializada sem `.env` ou `node_modules` locais. A segunda subida manteve as URLs e as contagens da seed. |
| Duas cópias em paralelo | A e B rodaram com redes, PostgreSQL, volumes, workers, portas e diretórios de anexos distintos. |
| Navegador | Login com a conta cliente nas duas cópias. Triagem de ambos os chamados em até 15 segundos. O chamado da A ficou ausente da B e o anexo foi gravado apenas na A. Upload e download conferidos byte a byte. |
| Contrato oficial | 51 testes passaram contra cada API, usando a suíte do repositório base em `e515681`, em modo fake. |
| Gates e kit | G1–G12 passaram na linha de base. O kit detectou as 22 violações e restaurou a árvore ao final. |
| Hook | Em clone novo, a subida configurou o hook. O commit por erro de tipo foi bloqueado com G1, e o de variável sem uso, com G2. |
| Parada e retomada | A respondeu enquanto a B estava parada. A B voltou a subir com o chamado existente. Ambas foram encerradas. |
| Verificações adicionais | 33 testes unitários, 7 testes de integração em banco de testes separado, build do frontend, entradas fixas e ausência de diretivas de supressão. |

A publicação segue pelo fork público, com PR para revisão humana. Use merge que preserve os commits citados no registro de incidentes.
