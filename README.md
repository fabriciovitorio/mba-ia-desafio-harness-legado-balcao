# Balcão

Central de chamados com API Express e Prisma, frontend React e worker de triagem. Clientes abrem chamados, atendentes respondem e administradores acompanham as estatísticas. A IA roda em modo fake por padrão, sem chave.

## Como rodar

Use Linux, macOS ou WSL com Git, Node.js LTS (22.13+ na série 22 ou uma LTS mais recente) e Docker em execução com o plugin Docker Compose atualizado. Execute na raiz do clone.

```bash
node scripts/env.mjs up
```

A subida monta as imagens, aplica as migrations, carrega a seed, inicia API, worker e frontend e configura o hook de pre-commit. A saída informa as URLs da API e do frontend, a identificação do PostgreSQL e seu volume, e o caminho da pasta de anexos. Abra a URL do frontend e use uma das contas abaixo. Repetir o comando com a cópia no ar mantém os dados e, com as mesmas entradas de build, as portas.

```bash
node scripts/env.mjs down
npm run gates
```

A parada remove os containers e a rede da cópia. O banco e a pasta `.balcao/uploads/` persistem. Os gates funcionam com os serviços parados e instalam as dependências dos lockfiles quando necessário.

Para subir uma segunda cópia em paralelo, mantenha a primeira no ar e rode os comandos abaixo a partir da raiz. O exemplo cria uma worktree com a branch `copia-b`.

```bash
git worktree add ../copia-b
cd ../copia-b
node scripts/env.mjs up
```

## Contas da seed

| Papel | E-mail | Senha de demonstração |
| --- | --- | --- |
| Admin | `admin@balcao.dev` | `Admin@123` |
| Atendente | `agente@balcao.dev` | `Agente@123` |
| Cliente | `cliente@balcao.dev` | `Cliente@123` |

## Gates

`npm run gates` roda todas as verificações e termina com uma linha por violação, como `G4 api/src/http/contagem.ts …`. Dependências sem uso incluem o nome do pacote na linha. Qualquer falha produz código de saída diferente de zero. O [hook de pre-commit](.githooks/pre-commit) executa o mesmo comando.

| Regra | O que bloqueia | Ferramenta |
| --- | --- | --- |
| G1 | Erros de tipo na API ou no frontend. | TypeScript (`tsc --noEmit`) |
| G2 | Erros ou warnings de lint, incluindo variáveis e imports sem uso e `any` explícito. | ESLint e typescript-eslint |
| G3 | Falhas nos testes unitários de `api/src/**/*.test.ts`. | Vitest |
| G4 | HTTP importando Prisma Client ou repositórios. | AST e resolução de módulos do TypeScript |
| G5 | Uso de `process.env` na API ou `import.meta.env` no frontend fora da respectiva pasta `src/config/`. | AST do TypeScript |
| G6 | Serviços importando Express, Multer ou módulos HTTP, inclusive tipos. | AST e resolução de módulos do TypeScript |
| G7 | Import de `openai` fora de `api/src/integrations/`. | AST do TypeScript |
| G8 | Frontend importando arquivos da API, inclusive tipos. | AST e resolução de módulos do TypeScript |
| G9 | Ciclos de import nos fontes da API ou do frontend. | Resolução de módulos do TypeScript e análise do grafo |
| G10 | Arquivos, exports, tipos exportados ou dependências declaradas sem uso. | Knip |
| G11 | Diretivas de supressão de TypeScript e ESLint nos fontes. | Regra própria de ESLint |
| G12 | Domínio da API importando outra camada da API, inclusive tipos. | Regra própria com resolução de módulos do TypeScript |

G11 mantém os diagnósticos visíveis quando o código novo ou legado falha. O [exemplo versionado de G11](kit-gates/violacoes/G11-diretiva-de-supressao/) tenta encobrir uma atribuição inválida com uma diretiva TypeScript.

G12 protege a independência do domínio em relação a serviços, configuração e adaptadores. O [exemplo versionado de G12](kit-gates/violacoes/G12-dominio-depende-de-servico/) importa um tipo de serviço a partir do domínio.

Com a árvore Git limpa, cada comando abaixo aplica o respectivo exemplo, confirma que o gate acusa a regra e o arquivo, e desfaz a alteração.

```bash
bash kit-gates/verificar.sh . "npm run gates" G11
bash kit-gates/verificar.sh . "npm run gates" G12
```

Para verificar todas as regras com os exemplos do repositório, rode o [kit completo](kit-gates/README.md).

```bash
bash kit-gates/verificar.sh . "npm run gates"
```

## Testes caixa-preta

Com API e worker no ar, a suíte oficial verifica o contrato HTTP pelo endereço impresso na subida. No exemplo, troque `<porta-da-api>` pela porta da URL informada e use uma pasta irmã nova para o repositório oficial.

```bash
git clone https://github.com/devfullcycle/mba-ia-desafio-harness-legado.git ../balcao-base
npm --prefix ../balcao-base/blackbox ci
API_URL=http://127.0.0.1:<porta-da-api> npm --prefix ../balcao-base/blackbox test
```

## Decisões

- **Isolamento por caminho.** Cada clone ou worktree tem seu próprio projeto Compose, rede, PostgreSQL, volume e pasta de anexos. O Docker atribui as portas do host. O frontend encaminha `/api` à API da sua rede, e o worker usa o banco da mesma cópia.
- **Seed repetível.** A seed roda em transação e identifica as contas por e-mail e os chamados de demonstração por IDs estáveis. A repetição preserva dados existentes, inclusive respostas e triagem.
- **Camadas e contrato.** A composição em `api/src/main.ts` liga repositórios aos serviços. HTTP traduz a entrada e delega aos serviços, e o middleware de erros preserva códigos e respostas. A configuração tem pontos de leitura próprios, o cliente OpenAI fica na integração e os tipos de resposta pertencem ao frontend. Os gates detectam ciclos, código morto e dependências sem uso.
- **Documentação para agentes.** O [AGENTS.md](AGENTS.md) indexa comandos, regras e detalhes. O [CLAUDE.md](CLAUDE.md) aponta para ele. As verificações e decisões por etapa ficam no [arquivo de progresso](docs/progresso.md).

## Registro de incidentes

Veja os casos observados durante a implementação, as correções no harness e os commits correspondentes. [Registro de incidentes](docs/incidentes.md)
