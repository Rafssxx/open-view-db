# Open View Database — Ferramenta Web de Modelagem de Banco de Dados

## 1. Introdução

Desenvolva o **Open View Database**, uma ferramenta web para criação, edição e visualização de diagramas lógicos de bancos de dados relacionais.

A aplicação deve proporcionar uma experiência visual, intuitiva e interativa, baseada no conceito de **Point and Click**, permitindo que o usuário modele estruturas de bancos de dados sem a necessidade de escrever código SQL.

A ferramenta deve permitir a criação de tabelas, definição de atributos, configuração de tipos de dados, definição de chaves primárias e estrangeiras e estabelecimento de relacionamentos entre tabelas.

O diagrama deve utilizar uma notação de modelagem lógica convencional, com cardinalidades explícitas, **sem utilizar a notação Pé de Galinha (Crow's Foot)**.

## 2. Tecnologias

Utilize as seguintes tecnologias para o desenvolvimento:

- **React:** construção da interface.
- **TypeScript:** tipagem e segurança do código.
- **React Flow (@xyflow/react):** construção e manipulação dos diagramas interativos.
- **Vite:** ambiente de desenvolvimento e build.
- **Tailwind CSS:** estilização da interface.
- **Zustand:** gerenciamento de estado global.
- **Lucide React:** biblioteca de ícones.
- **LocalStorage:** persistência local dos projetos na versão inicial.

A arquitetura deve ser modular, permitindo futuras extensões e integração com um backend.

## 3. Requisitos funcionais

### 3.1. Gerenciamento de diagramas

- Criar novos diagramas.
- Nomear e renomear diagramas.
- Editar diagramas existentes.
- Duplicar diagramas.
- Excluir diagramas.
- Salvar alterações automaticamente.
- Importar e exportar diagramas em JSON.

### 3.2. Gerenciamento de tabelas

Permitir que o usuário crie e manipule tabelas diretamente na área de modelagem.

Cada tabela deverá possuir:

- Identificador único.
- Nome.
- Descrição opcional.
- Lista de atributos.
- Chaves primárias.
- Chaves estrangeiras.
- Restrições de integridade.

As tabelas devem ser representadas por nós personalizados (Custom Nodes) do React Flow.

O usuário deverá conseguir:

- Criar tabelas por meio da barra de ferramentas.
- Arrastar e posicionar tabelas livremente.
- Editar o nome de uma tabela.
- Duplicar tabelas.
- Excluir tabelas.
- Expandir e recolher atributos.
- Adicionar atributos diretamente no componente visual.

### 3.3. Gerenciamento de atributos

Cada atributo deverá permitir a configuração das seguintes propriedades:

| Propriedade | Descrição |
|---|---|
| Nome | Nome da coluna |
| Tipo | Tipo de dado |
| Tamanho | Comprimento máximo, quando aplicável |
| Precisão | Precisão numérica |
| Escala | Quantidade de casas decimais |
| Primary Key | Indica se pertence à chave primária |
| Foreign Key | Indica se pertence a uma chave estrangeira |
| Nullable | Permite valores nulos |
| Unique | Define uma restrição de unicidade |
| Default | Valor padrão |
| Auto Increment | Geração automática de valores, quando suportada |
| Descrição | Documentação do atributo |

Deve ser possível adicionar, editar, remover e reordenar atributos.

### 3.4. Tipos de dados

Disponibilizar inicialmente os principais tipos de dados relacionais:

- INTEGER
- BIGINT
- SMALLINT
- DECIMAL
- NUMERIC
- FLOAT
- DOUBLE PRECISION
- BOOLEAN
- CHAR
- VARCHAR
- TEXT
- DATE
- TIME
- TIMESTAMP
- UUID
- JSON
- BINARY

Os campos de configuração devem se adaptar ao tipo selecionado. Por exemplo, atributos VARCHAR devem permitir a definição de comprimento, enquanto atributos DECIMAL devem permitir precisão e escala.

### 3.5. Relacionamentos

Os relacionamentos devem ser criados visualmente, utilizando os mecanismos de conexão do React Flow.

A conexão deverá ocorrer diretamente entre os atributos das tabelas, e não apenas entre os componentes que representam as tabelas.

Deve contemplar:

- Relacionamento um para um (1:1).
- Relacionamento um para muitos (1:N).
- Relacionamento muitos para muitos (N:M), implementado por meio de uma tabela associativa.
- Relacionamentos opcionais e obrigatórios.
- Relacionamentos autorreferenciais.
- Chaves primárias compostas.
- Chaves estrangeiras compostas.
- Múltiplos relacionamentos entre as mesmas tabelas.

Cada relacionamento deverá permitir configurar:

- Nome da restrição.
- Tabela de origem.
- Atributos de origem.
- Tabela referenciada.
- Atributos referenciados.
- Cardinalidade.
- Ação ON DELETE.
- Ação ON UPDATE.

As ações referenciais disponíveis devem incluir CASCADE, RESTRICT, SET NULL, SET DEFAULT e NO ACTION.

### 3.6. Notação visual dos relacionamentos

Não utilizar a notação Pé de Galinha (Crow's Foot).

Os relacionamentos devem ser representados por linhas simples ou ortogonais, com cardinalidades textuais posicionadas em suas extremidades.

Utilizar as seguintes representações:

- `1` — exatamente um.
- `0..1` — zero ou um.
- `0..N` — zero ou muitos.
- `1..N` — um ou muitos.

As cardinalidades devem ser consistentes com as restrições definidas nas tabelas, especialmente Nullable, Unique e Foreign Key.

Utilizar Custom Edges do React Flow para implementar a representação visual dos relacionamentos.

## 4. Interface e experiência do usuário

A interface deve seguir o padrão de ferramentas profissionais de modelagem de software, priorizando produtividade, organização e facilidade de utilização.

### 4.1. Barra superior

Deve conter:

- Nome e identidade visual do Open View Database.
- Nome do projeto atual.
- Indicador de salvamento.
- Ações de importação e exportação.
- Desfazer e refazer alterações.
- Alternância entre tema claro e escuro.

### 4.2. Barra lateral esquerda

Deve funcionar como um explorador da estrutura do banco de dados, contendo:

- Listagem das tabelas.
- Campo de pesquisa.
- Quantidade de tabelas e relacionamentos.
- Botão para criação de tabelas.
- Navegação até uma tabela no diagrama.
- Ações rápidas de edição e exclusão.

### 4.3. Área central de modelagem

A área central deverá ocupar a maior parte da interface e utilizar o React Flow.

Deve disponibilizar:

- Canvas expansível.
- Movimentação livre.
- Zoom.
- Seleção múltipla.
- Minimapa.
- Grid de posicionamento.
- Snap to Grid.
- Centralização do diagrama.
- Ajuste automático da visualização.
- Criação de conexões por arrastar e soltar.
- Menu de contexto acionado pelo botão direito do mouse.

### 4.4. Painel lateral direito

Deve funcionar como um inspetor de propriedades, sendo atualizado conforme o elemento selecionado.

Ao selecionar uma tabela:

- Exibir suas propriedades.
- Permitir editar atributos.
- Configurar restrições.
- Visualizar relacionamentos existentes.

Ao selecionar um relacionamento:

- Exibir suas propriedades.
- Permitir editar cardinalidades.
- Configurar integridade referencial.
- Alterar atributos relacionados.

### 4.5. Representação visual das tabelas

Cada tabela deverá possuir um componente visual compacto, organizado e de fácil leitura.

O componente deve apresentar:

- Cabeçalho com o nome da tabela.
- Ícone representando a entidade.
- Lista de atributos.
- Tipos de dados.
- Indicadores visuais de PK, FK, UQ e NN.
- Pontos de conexão individuais para cada atributo.
- Destaque visual quando selecionado.
- Destaque dos relacionamentos associados durante a seleção.

Evitar elementos decorativos excessivos que prejudiquem a leitura de diagramas complexos.

## 5. Validação do modelo lógico

A aplicação deve identificar inconsistências estruturais durante a modelagem.

Validar, entre outras situações:

- Tabelas com nomes duplicados.
- Atributos com nomes duplicados dentro da mesma tabela.
- Tabelas sem chave primária.
- Relacionamentos com tipos de dados incompatíveis.
- Chaves estrangeiras inválidas.
- Referências a atributos inexistentes.
- Chaves estrangeiras que não referenciam uma chave primária ou candidata válida.
- Cardinalidades incompatíveis com as restrições dos atributos.
- Configurações inválidas de integridade referencial.
- Restrições inconsistentes em chaves compostas.

Os problemas devem ser apresentados em um painel de validação, classificados como erros ou avisos.

Ao selecionar uma inconsistência, o usuário deve ser direcionado ao elemento correspondente.

## 6. Atalhos de produtividade

Implementar atalhos de teclado para facilitar a utilização:

| Atalho | Ação |
|---|---|
| Ctrl + Z | Desfazer |
| Ctrl + Shift + Z | Refazer |
| Ctrl + S | Salvar |
| Ctrl + D | Duplicar elemento |
| Ctrl + C | Copiar |
| Ctrl + V | Colar |
| Ctrl + A | Selecionar todos os elementos |
| Delete | Excluir elemento selecionado |
| Esc | Cancelar seleção ou operação |
| Espaço + Arrastar | Movimentar o canvas |

## 7. Importação e exportação

Permitir inicialmente:

- Exportação do diagrama em JSON.
- Importação de diagramas JSON.
- Exportação visual em PNG.
- Exportação visual em SVG.
- Geração de scripts SQL DDL para PostgreSQL.

A geração de SQL deverá considerar tabelas, tipos de dados, chaves primárias, chaves estrangeiras, restrições de unicidade, valores padrão e integridade referencial.

A estrutura deverá permitir adicionar suporte futuro a MySQL, MariaDB, SQL Server e SQLite.

## 8. Arquitetura do projeto

Organizar o código seguindo uma estrutura modular e orientada à separação de responsabilidades.

```text
src/
├── components/
│   ├── ui/
│   ├── layout/
│   └── shared/
├── features/
│   ├── diagrams/
│   ├── tables/
│   ├── attributes/
│   ├── relationships/
│   ├── validation/
│   └── export/
├── editor/
│   ├── nodes/
│   ├── edges/
│   ├── canvas/
│   ├── toolbar/
│   └── panels/
├── stores/
├── services/
│   ├── persistence/
│   ├── validation/
│   └── sql/
├── hooks/
├── types/
├── utils/
└── pages/
```

O modelo de domínio do banco de dados deve ser independente da representação visual do React Flow.

Não utilizar os nós e as conexões do React Flow como única fonte de verdade para o modelo lógico. A camada visual deverá representar as entidades e os relacionamentos definidos no domínio da aplicação.

## 9. Requisitos não funcionais

- Interface moderna, minimalista e profissional.
- Suporte aos temas claro e escuro.
- Layout adaptável a diferentes resoluções desktop.
- Componentes reutilizáveis.
- Código fortemente tipado.
- Bom desempenho em diagramas com grande quantidade de tabelas.
- Persistência automática das alterações.
- Separação entre regras de negócio e interface.
- Testes unitários para validação, relacionamentos e geração de SQL.
- Prevenção de perda acidental de dados.
- Acessibilidade dos componentes de interface.

## 10. Identidade visual

A interface deve possuir uma estética técnica e profissional, inspirada em ferramentas como Figma, draw.io, DBeaver e dbdiagram.io, sem reproduzir diretamente suas interfaces.

Priorizar:

- Cores neutras.
- Bordas discretas.
- Tipografia de alta legibilidade.
- Ícones minimalistas.
- Componentes compactos.
- Painéis laterais redimensionáveis.
- Área de trabalho ampla.
- Diferenciação visual entre chaves primárias e estrangeiras.
- Consistência visual entre todos os componentes.

O produto deve transmitir a sensação de uma ferramenta de engenharia de software, evitando a aparência de um dashboard administrativo genérico.

## 11. Escopo inicial — MVP

A primeira versão deverá ser completamente funcional e operar localmente no navegador, sem depender de um backend.

Priorizar:

1. Criação e gerenciamento de diagramas.
2. Criação e edição de tabelas.
3. Gerenciamento de atributos e tipos de dados.
4. Definição de chaves primárias e estrangeiras.
5. Relacionamentos visuais com cardinalidades textuais.
6. Painel de propriedades.
7. Validação do modelo lógico.
8. Histórico de alterações.
9. Persistência local.
10. Importação e exportação JSON.
11. Exportação visual do diagrama.
12. Geração de SQL para PostgreSQL.

## 12. Diretrizes de implementação

Antes de iniciar a implementação, defina a arquitetura da aplicação, os contratos de dados, o modelo de domínio e a estratégia de integração com o React Flow.

Implemente as funcionalidades de maneira incremental, garantindo que cada componente esteja integrado ao fluxo real da aplicação.

Não desenvolva apenas um protótipo visual. Todos os botões, menus, formulários, conexões e operações disponibilizados na interface devem possuir comportamento funcional.

Evite dados estáticos, funcionalidades simuladas, componentes excessivamente grandes e dependências desnecessárias.

Disponibilize um README.md contendo instruções de instalação, execução, arquitetura e funcionalidades implementadas.

O resultado esperado é uma ferramenta web funcional, extensível e preparada para evoluir futuramente para uma plataforma completa de modelagem e documentação de bancos de dados relacionais.
