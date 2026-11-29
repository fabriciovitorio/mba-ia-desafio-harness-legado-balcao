# Incidentes do harness do Balcão

Cada caso registra um erro observado durante a implementação por agentes, a correção e o commit que a introduziu.

| Incidente observado | Mudança no harness | Commit |
| --- | --- | --- |
| Na primeira versão do Compose, o agente declarou o mesmo build no setup, na API e no worker. A subida iniciou três exportações da imagem da API com a mesma tag. | O comando de subida compila a imagem da API uma única vez. Os três serviços reutilizam a tag local do projeto Compose. | `f5d7818` |
| Na primeira tentativa de repetir a subida, o build gerou novas atestações e o Compose recriou containers, trocando as portas publicadas mesmo com o código igual. | O build local usa `--provenance=false`. A segunda subida foi verificada comparando as URLs nas duas saídas e as contagens da seed. | `f5d7818` |
| O primeiro G1, implementado com a API do compilador, acusou `vite/client` e `ImportMeta.env` como ausentes. O `tsc` do front passava. | O gate usa o CLI do TypeScript com o projeto de cada aplicação e converte os diagnósticos em linhas por arquivo. | `5a6a4d7` |
| O primeiro G10 passou ao Knip um identificador de regra incompatível com a versão instalada. O executor também pressupunha uma lista para todos os grupos do JSON, embora os membros de enum venham agrupados. | Fixamos a versão, alinhamos os identificadores à CLI instalada e normalizamos os grupos do relatório. O kit valida arquivo, dependência e export sem uso. | `5a6a4d7` |
| Um agente revisor reproduziu um ponto cego do G5. Um alias importado de `node:process` permitia acessar `env` fora da configuração sem diagnóstico. | O gate reconhece os bindings de import de `process` e `node:process`. O kit ganhou um exemplo que acessa `env` por alias e colchetes. | `5a6a4d7` |

Use `git show --stat <hash>` com o valor da última coluna para localizar a mudança.
