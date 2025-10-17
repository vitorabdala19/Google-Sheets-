const LANCAMENTOS_SHEET_NAME = 'Lançamentos';
const LANCAMENTOS_START_ROW = 6;
const LANCAMENTOS_START_COLUMN = 3; // Coluna C
const CAMPOS_POR_LANCAMENTO = 7; // Colunas C até I

/**
 * Cria um menu personalizado ao abrir a planilha.
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('Lançamentos')
    .addItem('Registrar lançamento', 'registrarLancamento')
    .addToUi();
}

/**
 * Função principal que coleta os dados da linha ativa e cria lançamentos na
 * aba "Lançamentos" de acordo com as regras de parcelamento e recorrência.
 */
function registrarLancamento() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActive();
  const sheetAtual = ss.getActiveSheet();
  const linhaAtiva = sheetAtual.getActiveRange().getRow();
  const dadosLinha = sheetAtual
    .getRange(linhaAtiva, LANCAMENTOS_START_COLUMN, 1, CAMPOS_POR_LANCAMENTO)
    .getValues()[0];

  const [descricao, dataLancamento, categoria, financeiro, valor, tipo, fluxo] = dadosLinha;

  if (!validarCamposObrigatorios({ descricao, dataLancamento, categoria, financeiro, valor, tipo, fluxo })) {
    ui.alert('Preencha todos os campos (colunas C até I) antes de registrar o lançamento.');
    return;
  }

  const valorNumerico = Number(valor);
  if (Number.isNaN(valorNumerico)) {
    ui.alert('O campo "Valor" deve conter um número válido.');
    return;
  }

  const sheetLancamentos = ss.getSheetByName(LANCAMENTOS_SHEET_NAME);
  if (!sheetLancamentos) {
    ui.alert('A aba "Lançamentos" não foi encontrada.');
    return;
  }

  let registros;
  try {
    registros = construirRegistros({
      descricao,
      dataLancamento,
      categoria,
      financeiro,
      valor: valorNumerico,
      tipo,
      fluxo,
      ui,
    });
  } catch (erro) {
    ui.alert(erro.message);
    return;
  }

  if (!registros.length) {
    return;
  }

  const primeiraLinhaVazia = Math.max(
    LANCAMENTOS_START_ROW,
    sheetLancamentos.getLastRow() + 1
  );

  sheetLancamentos
    .getRange(primeiraLinhaVazia, LANCAMENTOS_START_COLUMN, registros.length, CAMPOS_POR_LANCAMENTO)
    .setValues(registros);

  ui.alert('Lançamento(s) registrado(s) com sucesso!');
}

/**
 * Valida a presença dos campos obrigatórios.
 */
function validarCamposObrigatorios(campos) {
  return Object.values(campos).every((valor) => {
    if (valor === null || valor === undefined || valor === '') {
      return false;
    }
    if (valor instanceof Date) {
      return !isNaN(valor.getTime());
    }
    return true;
  });
}

/**
 * Monta os registros que serão gravados na aba "Lançamentos".
 */
function construirRegistros({ descricao, dataLancamento, categoria, financeiro, valor, tipo, fluxo, ui }) {
  if (tipo === 'Parcelado') {
    return construirParcelamento({
      descricao,
      dataLancamento,
      categoria,
      financeiro,
      valor,
      fluxo,
      ui,
    });
  }

  if (tipo === 'Fixo') {
    return construirLancamentosFixos({
      descricao,
      dataLancamento,
      categoria,
      financeiro,
      valor,
      tipo,
      fluxo,
    });
  }

  return [
    [descricao, normalizarData(dataLancamento), categoria, financeiro, valor, tipo, fluxo],
  ];
}

/**
 * Cria os registros de parcelamento manual ou automático.
 */
function construirParcelamento({ descricao, dataLancamento, categoria, financeiro, valor, fluxo, ui }) {
  const modoParcelamento = solicitarModoParcelamento(ui);
  if (!modoParcelamento) {
    return [];
  }

  const quantidadeParcelas = solicitarQuantidadeParcelas(ui);
  if (!quantidadeParcelas) {
    return [];
  }

  let valoresParcelas;

  if (modoParcelamento === 'MANUAL') {
    valoresParcelas = solicitarValoresDasParcelas(ui, quantidadeParcelas);
    if (!valoresParcelas) {
      return [];
    }
  } else {
    valoresParcelas = calcularParcelasAutomaticas(valor, quantidadeParcelas);
  }

  const dataNormalizada = normalizarData(dataLancamento);

  return valoresParcelas.map((valorParcela, indice) => [
    `${descricao} - Parcela ${indice + 1}/${quantidadeParcelas}`,
    dataNormalizada,
    categoria,
    financeiro,
    valorParcela,
    'Parcelado',
    fluxo,
  ]);
}

/**
 * Solicita ao usuário o modo de parcelamento.
 */
function solicitarModoParcelamento(ui) {
  const resposta = ui.prompt(
    'Parcelamento',
    'Digite "M" para parcelamento manual ou "A" para parcelamento automático.',
    ui.ButtonSet.OK_CANCEL
  );

  if (resposta.getSelectedButton() !== ui.Button.OK) {
    return null;
  }

  const texto = resposta.getResponseText().trim().toUpperCase();
  if (texto === 'M') {
    return 'MANUAL';
  }
  if (texto === 'A') {
    return 'AUTOMATICO';
  }

  ui.alert('Opção inválida. Tente novamente.');
  return solicitarModoParcelamento(ui);
}

/**
 * Solicita ao usuário a quantidade de parcelas.
 */
function solicitarQuantidadeParcelas(ui) {
  const resposta = ui.prompt(
    'Quantidade de parcelas',
    'Informe o número de parcelas (ex.: 3).',
    ui.ButtonSet.OK_CANCEL
  );

  if (resposta.getSelectedButton() !== ui.Button.OK) {
    return null;
  }

  const quantidade = parseInt(resposta.getResponseText(), 10);
  if (!Number.isInteger(quantidade) || quantidade <= 0) {
    ui.alert('Informe um número inteiro positivo para a quantidade de parcelas.');
    return solicitarQuantidadeParcelas(ui);
  }

  return quantidade;
}

/**
 * Solicita ao usuário os valores de cada parcela manualmente.
 */
function solicitarValoresDasParcelas(ui, quantidadeParcelas) {
  const resposta = ui.prompt(
    'Valores das parcelas',
    `Informe os valores das ${quantidadeParcelas} parcelas separados por ponto e vírgula.`,
    ui.ButtonSet.OK_CANCEL
  );

  if (resposta.getSelectedButton() !== ui.Button.OK) {
    return null;
  }

  const valores = resposta
    .getResponseText()
    .split(/[;,]/)
    .map((valor) => Number(valor.trim()))
    .filter((valor) => !Number.isNaN(valor));

  if (valores.length !== quantidadeParcelas) {
    ui.alert('A quantidade de valores informados não corresponde ao número de parcelas.');
    return solicitarValoresDasParcelas(ui, quantidadeParcelas);
  }

  return valores;
}

/**
 * Calcula os valores de parcelas automáticas com ajuste na última parcela.
 */
function calcularParcelasAutomaticas(valorTotal, quantidadeParcelas) {
  const valorBase = Math.round((valorTotal / quantidadeParcelas) * 100) / 100;
  const valores = Array(quantidadeParcelas).fill(valorBase);
  const soma = valores.reduce((total, atual) => total + atual, 0);
  const diferenca = Math.round((valorTotal - soma) * 100) / 100;
  valores[valores.length - 1] = Math.round((valores[valores.length - 1] + diferenca) * 100) / 100;
  return valores;
}

/**
 * Constrói os registros para lançamentos fixos pelos próximos 6 meses.
 */
function construirLancamentosFixos({ descricao, dataLancamento, categoria, financeiro, valor, tipo, fluxo }) {
  const dataBase = normalizarData(dataLancamento);
  const registros = [];

  for (let i = 0; i <= 6; i += 1) {
    const dataAtualizada = new Date(dataBase);
    dataAtualizada.setMonth(dataAtualizada.getMonth() + i);
    registros.push([descricao, dataAtualizada, categoria, financeiro, valor, tipo, fluxo]);
  }

  return registros;
}

/**
 * Converte valores de data em objetos Date válidos.
 */
function normalizarData(valor) {
  if (valor instanceof Date) {
    return valor;
  }

  const convertido = new Date(valor);
  if (!Number.isNaN(convertido.getTime())) {
    return convertido;
  }

  throw new Error('Não foi possível interpretar a data informada.');
}
