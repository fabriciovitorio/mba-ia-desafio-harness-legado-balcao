# Balcão

Central de chamados com API Express, front React e worker de triagem separado.
Leia o [README](README.md) para detalhes de ambiente, gates e testes.

## Comandos na raiz

- `node scripts/env.mjs up` sobe a cópia, aplica migrations e carrega a seed.
- `node scripts/env.mjs down` encerra os serviços da cópia e preserva os dados.
- `npm run gates` roda G1–G12. A subida ativa o [hook de pre-commit](.githooks/pre-commit).

Abra a URL do front informada na subida. A IA usa o modo fake por padrão.

| Papel | E-mail | Senha de demonstração |
| --- | --- | --- |
| Admin | `admin@balcao.dev` | `Admin@123` |
| Atendente | `agente@balcao.dev` | `Agente@123` |
| Cliente | `cliente@balcao.dev` | `Cliente@123` |

## Limites de camada

- [Composição da API](api/src/main.ts) conecta serviços e repositórios.
- [HTTP](api/src/http/) delega aos serviços. Prisma e repositórios ficam fora do HTTP.
- [Serviços](api/src/services/) recebem dados comuns, sem importar HTTP, Express ou Multer.
- [Domínio](api/src/domain/) independe das outras camadas da API.
- Leia o ambiente apenas em [api/src/config/](api/src/config/) e [web/src/config/](web/src/config/).
- Importe OpenAI somente em [api/src/integrations/](api/src/integrations/).
- O front declara seus contratos HTTP em [web/src/api/](web/src/api/) e independe dos módulos da API.
- Preserve o contrato HTTP, os testes e as entradas fixas do [enunciado](ENUNCIADO.md).

## Git e evidências

- Rode `git status`, confira a branch e atualize a `main` antes de iniciar uma branch de tarefa.
- Desenvolva fora da `main`, em `feature/*`, `fix/*`, `refactor/*` ou `docs/*`, com Conventional Commits pequenos.
- Revise o diff e os testes antes de commitar. Preserve alterações do usuário e mantenha credenciais reais fora do Git.
- Preserve o histórico publicado. Nunca faça push forçado e só use operações destrutivas com autorização.
- Peça autorização antes do push. Abra o PR pelo GitHub CLI, descreva mudanças e testes e aguarde revisão e merge humanos.
- Registre etapas e resultados em [docs/progresso.md](docs/progresso.md) e erros reais em [docs/incidentes.md](docs/incidentes.md).
- Ao finalizar, informe os arquivos alterados, testes, branch, commits e pendências.
