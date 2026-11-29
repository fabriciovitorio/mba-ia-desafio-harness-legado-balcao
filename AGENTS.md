# Instruções do projeto

## Fluxo de trabalho com Git

- Antes de iniciar uma tarefa, execute git status.
- Verifique a branch atual.
- Nunca desenvolva diretamente na branch main.
- Atualize a main antes de criar uma nova branch.
- Crie uma branch específica para cada tarefa.
- Utilize nomes de branches descritivos.

## Padrão de branches

- feature/nome-da-funcionalidade
- fix/nome-da-correcao
- refactor/nome-da-alteracao
- docs/nome-da-documentacao

## Commits

- Utilize o padrão Conventional Commits.
- Faça commits pequenos e objetivos.
- Revise o git diff antes de realizar commits.
- Não inclua arquivos alheios à tarefa.
- Execute os testes e o lint antes do commit.

## Segurança

- Nunca versione senhas, tokens ou credenciais.
- Nunca execute git push --force.
- Nunca execute git reset --hard sem autorização.
- Não descarte alterações realizadas pelo usuário.
- Não altere o histórico de commits publicados.

## Pull Requests

- Solicite autorização antes de executar push.
- Crie Pull Requests utilizando o GitHub CLI.
- Descreva as alterações e os testes executados.
- Nunca aprove ou realize merge do próprio PR.
- Aguarde a revisão humana antes do merge na main.

## Finalização

- Informe os arquivos modificados.
- Informe os testes executados e seus resultados.
- Informe a branch e os commits realizados.
- Informe eventuais pendências ou riscos.

