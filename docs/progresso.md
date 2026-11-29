# Progresso do harness do Balcão

| Etapa | Situação | Verificação de conclusão |
| --- | --- | --- |
| 1. Linha de base | Concluída | Ambiente original reproduzido e resultados registrados abaixo. |
| 2. Ambiente isolado | Concluída | Clone limpo, duas subidas consecutivas e duas worktrees com isolamento de portas, banco, anexos e worker. Login, triagem e parada independente verificados. |
| 3. Gates e refatoração | Aguardando autorização | G1–G10 e duas regras próprias aprovadas, violações detectadas pelo kit, commits inválidos bloqueados pelo hook e contrato HTTP preservado. |
| 4. Documentação e entrega | Pendente | README e AGENTS.md conferidos, três incidentes reais vinculados aos commits de correção e roteiro do avaliador reproduzido com a suíte oficial contra as duas cópias. |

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
