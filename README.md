# Open View Database

Editor visual de modelos lógicos para bancos de dados relacionais. Monte diagramas com tabelas, atributos e chaves estrangeiras, valide o modelo e gere o DDL do PostgreSQL. O editor roda no navegador e salva as alterações automaticamente no armazenamento local.

## Telas do editor

### Diagrama da loja virtual

O exemplo incluído no aplicativo conecta clientes, pedidos, itens de pedido e produtos. O explorador lista as tabelas, o inspetor mostra os atributos da tabela selecionada e o painel inferior exibe o resultado da validação.

![Editor em tema claro com as quatro tabelas da loja virtual, os relacionamentos entre elas, o inspetor de pedidos e a validação sem erros](docs/screenshots/editor-loja-virtual.png)

### Edição de um relacionamento

O formulário mostra a chave estrangeira de `pedidos.cliente_id` para `clientes.id`, com as opções de cardinalidade e de ações referenciais `ON DELETE` e `ON UPDATE`.

![Editor em tema escuro com o formulário de edição da chave estrangeira entre pedidos e clientes](docs/screenshots/editar-relacionamento.png)

## Como rodar

Use **Node.js 22.12 ou superior** e **npm**. Na pasta do projeto, execute os comandos abaixo.

```sh
npm ci
npm run dev
```

Abra `http://localhost:5173/` ou use o endereço exibido pelo Vite. Na primeira visita, o editor abre o diagrama **Loja virtual · Exemplo**, que você pode editar ou duplicar.

No PowerShell, se a política de execução bloquear `npm.ps1`, use `npm.cmd` no lugar de `npm`.

## Como usar

1. **Gerencie os diagramas.** No seletor ao lado do nome do aplicativo, crie, alterne, renomeie, duplique ou exclua diagramas.
2. **Modele as tabelas.** Use **Tabela** na barra do canvas ou o botão de adição no explorador. Clique em um atributo para editá-lo. Use o inspetor para reordenar atributos, configurar restrições `UNIQUE` e navegar pelos relacionamentos.
3. **Conecte as tabelas.** Arraste o ponto à direita do atributo de origem até o ponto à esquerda do atributo referenciado ou abra **Relacionamento** para preencher o formulário. Para uma chave estrangeira composta, use **Adicionar par**. Para gerar uma tabela associativa, use **Criar associação N:M** no menu ao lado de **Relacionamento**.
4. **Revise o modelo.** Abra **Validação** e selecione um erro ou aviso para localizar o elemento correspondente no canvas.

### Importação e exportação

| Formato | Uso |
| --- | --- |
| JSON | Faça cópias de segurança ou transfira um diagrama. O botão **Importar** abre um JSON exportado pelo editor como um novo diagrama. |
| PNG e SVG | Baixe uma imagem do diagrama completo, com o tema ativo. |
| SQL PostgreSQL | Gere o DDL de um modelo sem erros de validação. |

O armazenamento local é específico do navegador e da origem. Ao mudar de navegador, endereço ou porta, use o JSON para levar seus diagramas.

Na geração de SQL, os valores padrão dos atributos são tratados como expressões do PostgreSQL. A participação mínima no lado de origem de um relacionamento é registrada no modelo lógico. Para impor esse mínimo no banco, é necessário implementá-lo além da chave estrangeira gerada.

### Atalhos

| Atalho | Ação |
| --- | --- |
| Ctrl+Z / Ctrl+Shift+Z | Desfazer / refazer |
| Ctrl+S | Salvar no navegador |
| Ctrl+D | Duplicar a seleção |
| Ctrl+C / Ctrl+V | Copiar / colar no editor |
| Ctrl+A | Selecionar todo o diagrama |
| Delete | Excluir a seleção com confirmação |
| Esc | Cancelar a operação ou limpar a seleção |
| Espaço+arrastar | Mover o canvas |
| Shift+arrastar | Selecionar com um retângulo |
| Ctrl+clique | Adicionar ou remover um elemento da seleção |

No macOS, use Command para os atalhos com Ctrl.

## Desenvolvimento

O projeto usa React, TypeScript e Vite. O canvas usa React Flow, o estado do editor usa Zustand e os dados importados são validados com Zod.

```sh
npm test
npm run build
npm run preview
```

`npm test` executa a suíte do Vitest. `npm run build` verifica os tipos e gera os arquivos estáticos em `dist/`. Após o build, `npm run preview` permite conferir essa versão localmente. Para publicar, sirva `dist/` com um servidor HTTP estático.

| Caminho | Responsabilidade |
| --- | --- |
| [`src/types/model.ts`](src/types/model.ts) | Tipos do modelo e formato versionado do JSON. Cada relacionamento armazena os IDs das tabelas e os pares ordenados de IDs dos atributos. |
| [`src/features/`](src/features/) | Operações de domínio, formulários e exportação. As operações de domínio podem ser usadas sem montar o editor. |
| [`src/stores/workspace.ts`](src/stores/workspace.ts) | Diagramas, preferências, persistência e histórico de até 100 alterações por diagrama na sessão. |
| [`src/editor/`](src/editor/) | Nós, conexões e painéis do editor. A exportação visual reutiliza a geometria das conexões. |
| [`src/services/`](src/services/) | Persistência, validação e geração de SQL por dialeto. O contrato `SqlDialect` permite implementar novos dialetos. |
