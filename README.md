# Google Sheets - Automação de Lançamentos

Este repositório contém um script do Google Apps Script que automatiza o envio de lançamentos para a aba **"Lançamentos"** de uma planilha.

## Funcionalidades

- Captura as colunas **C a I** da linha ativa e transfere os dados para a aba `Lançamentos`, sempre a partir da linha 6.
- Respeita o **tipo de fluxo (Receita ou Despesa)** escolhido na coluna I.
- Permite registrar **parcelamentos manuais ou automáticos** quando o tipo (coluna H) for `Parcelado`.
- Duplica automaticamente lançamentos **fixos** pelos próximos seis meses.
- Adiciona um menu "Lançamentos" com a opção **Registrar lançamento** para executar o processo com um clique.

## Uso

1. Copie o conteúdo de [`src/Lancamentos.gs`](src/Lancamentos.gs) para o editor de scripts vinculado à sua planilha do Google Sheets.
2. Atualize as listas de validação e nomes das abas conforme necessário na planilha.
3. Recarregue a planilha para que o menu **Lançamentos** apareça.
4. Selecione a linha que deseja lançar e clique em **Lançamentos → Registrar lançamento**.
5. Siga as instruções na tela para parcelamentos manuais ou automáticos quando aplicável.

## Estrutura das Colunas (C → I)

| Coluna | Campo       | Descrição                                               |
|--------|-------------|---------------------------------------------------------|
| C      | Descrição   | Texto livre                                             |
| D      | Data        | Data do lançamento                                      |
| E      | Categoria   | Lista de validação: `Categorias!B5:B70`                 |
| F      | Financeiro  | Lista de validação: `Base de Dados!A2:A16`              |
| G      | Valor       | Valor numérico                                          |
| H      | Tipo        | Dropdown: `Fixo`, `Variável`, `Parcelado`               |
| I      | Fluxo       | Dropdown: `Receita` ou `Despesa`                        |

## Observações

- Para parcelamentos **manuais**, informe a quantidade de parcelas e os valores de cada uma (separados por ponto e vírgula).
- Para parcelamentos **automáticos**, informe apenas a quantidade de parcelas e o script divide o valor igualmente, ajustando a última parcela para garantir o total.
- Lançamentos fixos replicam a mesma descrição, categoria e valor, alterando somente o mês da data original.

## Requisitos

- A planilha deve possuir uma aba chamada `Lançamentos` com espaço livre a partir da linha 6 para receber os registros.
- O Apps Script precisa de permissões para editar a planilha e exibir diálogos para interação com o usuário.
