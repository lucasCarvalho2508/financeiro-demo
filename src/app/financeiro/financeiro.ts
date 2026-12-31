/**
 * Regras e contas do Gerenciador Financeiro — versão de demonstração pública, só com dados fictícios.
 * Sem tela e sem persistência aqui: só tipos, contas e validações,
 * para dar para testar tudo isolado. Valores em reais (número, 2 casas).
 */

export type QuemGastou = 'Lucas (demo)' | 'Mãe (demo)';

export interface Cartao {
  id: string;
  nome: string;
  /** Dia do vencimento (1–31), opcional. */
  vencimentoDia?: number;
}

export interface Lancamento {
  id: string;
  /** Valor que soma no mês deste lançamento (na compra parcelada, é o valor da parcela). */
  valor: number;
  cartaoId: string;
  descricao: string;
  quem: QuemGastou;
  /** Data ISO curta: AAAA-MM-DD. Parcelas futuras são geradas pelo sistema. */
  data: string;
  /** Liga as parcelas da mesma compra; ausente no lançamento à vista. */
  compraId?: string;
  /** Número desta parcela (1, 2, 3…); ausente no lançamento à vista. */
  parcelaNumero?: number;
  /** Total de parcelas da compra; ausente no lançamento à vista. */
  parcelaTotal?: number;
  /** Valor total da compra parcelada; ausente no lançamento à vista. */
  valorTotalCompra?: number;
}

export interface EstadoFinanceiro {
  cartoes: Cartao[];
  lancamentos: Lancamento[];
  /** Renda configurada por mês, chave AAAA-MM. */
  rendaPorMes: Record<string, number>;
  /** true quando os dados são o exemplo fictício (nunca misturar sem aviso). */
  exemplo: boolean;
}

export const ESTADO_VAZIO: EstadoFinanceiro = {
  cartoes: [],
  lancamentos: [],
  rendaPorMes: {},
  exemplo: false,
};

/**
 * Cartões fictícios da demonstração (nenhum cartão real).
 */
export const CARTOES_INICIAIS: Cartao[] = [
  { id: 'demo-azul', nome: 'Cartão Azul (demo)', vencimentoDia: 10 },
  { id: 'demo-verde', nome: 'Cartão Verde (demo)', vencimentoDia: 15 },
  { id: 'demo-loja', nome: 'Cartão da Loja (demo)', vencimentoDia: 20 },
  { id: 'demo-mercado', nome: 'Cartão do Mercado (demo)', vencimentoDia: 5 },
];

/** Estado da demonstração: seed fictício rico (2 meses passados + mês atual + parcelas futuras). */
export function estadoInicial(): EstadoFinanceiro {
  return estadoDemo(mesAtualISO());
}

export function novoId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

/** Chave do mês (AAAA-MM) de uma data AAAA-MM-DD. */
export function mesDaData(data: string): string {
  return data.slice(0, 7);
}

export function hojeISO(hoje = new Date()): string {
  const mm = String(hoje.getMonth() + 1).padStart(2, '0');
  const dd = String(hoje.getDate()).padStart(2, '0');
  return `${hoje.getFullYear()}-${mm}-${dd}`;
}

export function mesAtualISO(hoje = new Date()): string {
  return hojeISO(hoje).slice(0, 7);
}

/** Anda `passos` meses a partir de AAAA-MM (pode ser negativo). */
export function deslocarMes(mes: string, passos: number): string {
  const [ano, m] = mes.split('-').map(Number);
  const d = new Date(ano, m - 1 + passos, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

export function nomeMes(mes: string): string {
  const [ano, m] = mes.split('-').map(Number);
  return `${MESES[m - 1]} de ${ano}`;
}

export function dataCurta(data: string): string {
  const [, m, d] = data.split('-');
  return `${d}/${m}`;
}

export function lancamentosDoMes(lancamentos: Lancamento[], mes: string): Lancamento[] {
  return lancamentos
    .filter((l) => mesDaData(l.data) === mes)
    .sort((a, b) => b.data.localeCompare(a.data));
}

function somar(lancamentos: Lancamento[]): number {
  return Math.round(lancamentos.reduce((s, l) => s + l.valor, 0) * 100) / 100;
}

/** Total gasto no mês somando TODOS os cartões — o número que evita se perder. */
export function totalGeral(lancamentos: Lancamento[], mes: string): number {
  return somar(lancamentosDoMes(lancamentos, mes));
}

export interface TotalCartao {
  cartao: Cartao;
  total: number;
  quantidade: number;
}

export function totaisPorCartao(
  cartoes: Cartao[],
  lancamentos: Lancamento[],
  mes: string,
): TotalCartao[] {
  const doMes = lancamentosDoMes(lancamentos, mes);
  return cartoes.map((cartao) => {
    const dele = doMes.filter((l) => l.cartaoId === cartao.id);
    return { cartao, total: somar(dele), quantidade: dele.length };
  });
}

export function quantoResta(renda: number, gasto: number): number {
  return Math.round((renda - gasto) * 100) / 100;
}

/** Percentual gasto da renda (0–100+). Sem renda configurada, devolve 0. */
export function percentualGasto(renda: number, gasto: number): number {
  if (!renda || renda <= 0) return 0;
  return Math.round((gasto / renda) * 1000) / 10;
}

const FORMATADOR = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatarReais(valor: number): string {
  return FORMATADOR.format(valor);
}

/**
 * Aceita o que a pessoa digita no celular: "50", "50,90", "1.234,56",
 * "R$ 50,90", "50.90". Devolve null se não der para entender.
 */
export function parseValor(texto: string): number | null {
  const limpo = texto.replace(/[R$\s]/g, '');
  if (!limpo) return null;
  let normalizado: string;
  if (limpo.includes(',')) {
    normalizado = limpo.replace(/\./g, '').replace(',', '.');
  } else {
    normalizado = limpo;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) return null;
  const valor = Number(normalizado);
  return Number.isFinite(valor) ? Math.round(valor * 100) / 100 : null;
}

export interface OpcoesValidacaoLancamento {
  /** Hoje em AAAA-MM-DD (para testar sem depender do relógio). */
  hoje?: string;
  parcelado?: boolean;
  parcelasTexto?: string;
}

export const MAX_PARCELAS = 60;

/** Número de parcelas digitado; null se não for um inteiro válido. */
export function parseParcelas(texto: string): number | null {
  const limpo = texto.trim();
  if (!/^\d+$/.test(limpo)) return null;
  const n = Number(limpo);
  return Number.isInteger(n) ? n : null;
}

function dataValida(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const [ano, mes, dia] = data.split('-').map(Number);
  const d = new Date(ano, mes - 1, dia);
  return d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia;
}

/**
 * Erros em português simples; lista vazia = lançamento válido.
 * Regras do produto: valor negativo ou zero não entra; data futura não
 * entra no lançamento manual. As parcelas futuras de uma compra
 * parcelada são geradas pelo sistema, então não passam por aqui —
 * só a data da compra (primeira parcela) é conferida.
 */
export function validarLancamento(
  valorTexto: string,
  cartaoId: string,
  data: string,
  opcoes: OpcoesValidacaoLancamento = {},
): string[] {
  const erros: string[] = [];
  const texto = valorTexto.trim();
  const valor = parseValor(valorTexto);
  if (/^-/.test(texto.replace(/^R\$\s*/i, ''))) {
    erros.push('Não pode lançar valor negativo. Digite o valor do gasto sem o sinal de menos.');
  } else if (valor === null) {
    erros.push('Digite o valor do gasto, por exemplo 50,90.');
  } else if (valor <= 0) {
    erros.push('O valor precisa ser maior que zero — não pode ser zero nem negativo.');
  }
  if (!cartaoId) erros.push('Escolha em qual cartão foi o gasto.');
  if (!dataValida(data)) {
    erros.push('Confira a data do gasto.');
  } else if (data > (opcoes.hoje ?? hojeISO())) {
    erros.push('Não pode lançar com data futura. A data do gasto é hoje ou antes.');
  }
  if (opcoes.parcelado) {
    const parcelas = parseParcelas(opcoes.parcelasTexto ?? '');
    if (parcelas === null || parcelas < 2) {
      erros.push('Informe o número de parcelas (2 ou mais) ou escolha "À vista".');
    } else if (parcelas > MAX_PARCELAS) {
      erros.push(`O número de parcelas vai até ${MAX_PARCELAS}. Confira e tente de novo.`);
    } else if (valor !== null && valor > 0 && Math.round(valor * 100) < parcelas) {
      erros.push('O valor total é pequeno demais para esse número de parcelas (cada parcela precisa ser de pelo menos R$ 0,01).');
    }
  }
  return erros;
}

/** Soma meses a uma data AAAA-MM-DD, segurando o dia no fim do mês (31/jan → 28/fev). */
export function somarMesesData(data: string, meses: number): string {
  const [ano, mes, dia] = data.split('-').map(Number);
  const alvo = new Date(ano, mes - 1 + meses, 1);
  const ultimoDia = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
  const dd = String(Math.min(dia, ultimoDia)).padStart(2, '0');
  const mm = String(alvo.getMonth() + 1).padStart(2, '0');
  return `${alvo.getFullYear()}-${mm}-${dd}`;
}

/**
 * Valores das parcelas em reais, sem perder nem inventar centavo:
 * as primeiras são o total ÷ parcelas arredondado para baixo e a
 * última absorve a diferença — a soma fecha exatamente no total.
 */
export function valoresDasParcelas(valorTotal: number, numeroParcelas: number): number[] {
  const totalCentavos = Math.round(valorTotal * 100);
  const baseCentavos = Math.floor(totalCentavos / numeroParcelas);
  const valores: number[] = [];
  for (let i = 0; i < numeroParcelas - 1; i++) valores.push(baseCentavos / 100);
  valores.push((totalCentavos - baseCentavos * (numeroParcelas - 1)) / 100);
  return valores;
}

export interface CompraParcelada {
  valorTotal: number;
  cartaoId: string;
  descricao: string;
  quem: QuemGastou;
  /** Data da compra = mês da primeira parcela. */
  data: string;
  numeroParcelas: number;
}

/**
 * Gera um lançamento por parcela, cada um no seu mês, todos ligados
 * pelo mesmo compraId. É assim que cada mês soma só a sua parcela.
 */
export function gerarParcelas(
  compra: CompraParcelada,
  compraId: string = novoId(),
): Lancamento[] {
  const valores = valoresDasParcelas(compra.valorTotal, compra.numeroParcelas);
  return valores.map((valor, i) => ({
    id: novoId(),
    valor,
    cartaoId: compra.cartaoId,
    descricao: compra.descricao,
    quem: compra.quem,
    data: somarMesesData(compra.data, i),
    compraId,
    parcelaNumero: i + 1,
    parcelaTotal: compra.numeroParcelas,
    valorTotalCompra: Math.round(compra.valorTotal * 100) / 100,
  }));
}

/** Todas as parcelas da mesma compra (ou só o lançamento, se for à vista). */
export function conjuntoDoLancamento(
  lancamentos: Lancamento[],
  lancamento: Lancamento,
): Lancamento[] {
  if (!lancamento.compraId) return [lancamento];
  return lancamentos
    .filter((l) => l.compraId === lancamento.compraId)
    .sort((a, b) => (a.parcelaNumero ?? 0) - (b.parcelaNumero ?? 0));
}

export function validarCartao(nome: string, vencimentoTexto: string): string[] {
  const erros: string[] = [];
  if (!nome.trim()) erros.push('Dê um nome ao cartão, por exemplo "Cartão Azul".');
  if (vencimentoTexto.trim()) {
    const dia = Number(vencimentoTexto);
    if (!Number.isInteger(dia) || dia < 1 || dia > 31) {
      erros.push('O dia de vencimento vai de 1 a 31 (ou deixe em branco).');
    }
  }
  return erros;
}

/**
 * Seed da demonstração pública: valores 100% inventados, pessoas e
 * cartões fictícios. Gera lançamentos relativos ao mês atual (mês
 * atual e os dois anteriores) para o dashboard abrir cheio em
 * qualquer data, com parcelas que seguem para os próximos meses.
 */
export function estadoDemo(mes: string): EstadoFinanceiro {
  const [azul, verde, loja, mercado] = CARTOES_INICIAIS.map((c) => ({ ...c }));
  const mesMenos2 = deslocarMes(mes, -2);
  const mesMenos1 = deslocarMes(mes, -1);
  const dia = (m: string, d: number) => `${m}-${String(d).padStart(2, '0')}`;
  const L = 'Lucas (demo)' as QuemGastou;
  const M = 'Mãe (demo)' as QuemGastou;
  let n = 0;
  const avista = (
    m: string, d: number, valor: number, cartaoId: string, descricao: string, quem: QuemGastou,
  ): Lancamento => ({ id: `demo-${++n}`, valor, cartaoId, descricao, quem, data: dia(m, d) });
  return {
    exemplo: true,
    cartoes: [azul, verde, loja, mercado],
    rendaPorMes: { [mesMenos2]: 4200, [mesMenos1]: 4200, [mes]: 4500 },
    lancamentos: [
      // Dois meses atrás
      avista(mesMenos2, 3, 486.2, mercado.id, 'Mercado do mês (demo)', M),
      avista(mesMenos2, 5, 132.9, azul.id, 'Farmácia (demo)', L),
      avista(mesMenos2, 8, 214.35, verde.id, 'Conta de luz (demo)', M),
      avista(mesMenos2, 11, 89.9, azul.id, 'Internet (demo)', L),
      avista(mesMenos2, 14, 156.0, loja.id, 'Roupas (demo)', M),
      avista(mesMenos2, 18, 64.5, mercado.id, 'Padaria (demo)', L),
      avista(mesMenos2, 21, 230.0, verde.id, 'Combustível (demo)', L),
      avista(mesMenos2, 25, 118.75, azul.id, 'Streaming e apps (demo)', L),
      // Mês passado
      avista(mesMenos1, 2, 512.4, mercado.id, 'Mercado do mês (demo)', M),
      avista(mesMenos1, 6, 97.3, azul.id, 'Farmácia (demo)', M),
      avista(mesMenos1, 9, 188.6, verde.id, 'Conta de luz (demo)', M),
      avista(mesMenos1, 10, 89.9, azul.id, 'Internet (demo)', L),
      avista(mesMenos1, 13, 320.0, loja.id, 'Calçados (demo)', L),
      avista(mesMenos1, 16, 74.8, mercado.id, 'Feira (demo)', M),
      avista(mesMenos1, 19, 145.0, verde.id, 'Manutenção do carro (demo)', L),
      avista(mesMenos1, 23, 59.9, azul.id, 'Livro de estudos (demo)', L),
      avista(mesMenos1, 26, 210.45, mercado.id, 'Mercado — reposição (demo)', M),
      // Mês atual
      avista(mes, 2, 498.9, mercado.id, 'Mercado do mês (demo)', M),
      avista(mes, 4, 121.6, azul.id, 'Farmácia (demo)', L),
      avista(mes, 7, 196.25, verde.id, 'Conta de luz (demo)', M),
      avista(mes, 9, 89.9, azul.id, 'Internet (demo)', L),
      avista(mes, 12, 178.0, loja.id, 'Presente de aniversário (demo)', M),
      avista(mes, 15, 68.4, mercado.id, 'Padaria (demo)', L),
      avista(mes, 18, 240.0, verde.id, 'Combustível (demo)', L),
      avista(mes, 20, 44.9, azul.id, 'Streaming (demo)', L),
      avista(mes, 22, 132.3, mercado.id, 'Feira e hortifruti (demo)', M),
      // Compras parceladas fictícias (parcelas seguem para os próximos meses)
      ...gerarParcelas(
        { valorTotal: 1899.9, cartaoId: loja.id, descricao: 'Geladeira (demo)', quem: M, data: dia(mesMenos1, 12), numeroParcelas: 6 },
        'demo-compra-geladeira',
      ),
      ...gerarParcelas(
        { valorTotal: 1249.0, cartaoId: azul.id, descricao: 'Notebook de estudos (demo)', quem: L, data: dia(mes, 6), numeroParcelas: 10 },
        'demo-compra-notebook',
      ),
      ...gerarParcelas(
        { valorTotal: 649.8, cartaoId: verde.id, descricao: 'Sofá (demo)', quem: M, data: dia(mesMenos2, 15), numeroParcelas: 4 },
        'demo-compra-sofa',
      ),
    ],
  };
}

/** Compatibilidade com o nome antigo usado na tela. */
export function estadoExemplo(mes: string): EstadoFinanceiro {
  return estadoDemo(mes);
}

/* ------------------------------------------------------------------ */
/* Contas do dashboard — reaproveitam as contas acima, sem duplicar.  */
/* ------------------------------------------------------------------ */

/** Percentual de uma parte no total (0–100, 1 casa). Total zero → 0. */
export function percentualDoTotal(parte: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.round((parte / total) * 1000) / 10;
}

/** "68,2%" — percentual do jeito que se lê no Brasil. */
export function formatarPercentual(percentual: number): string {
  return `${percentual.toFixed(1).replace('.', ',')}%`;
}

export interface CartaoDashboard extends TotalCartao {
  /** Fatia deste cartão no total do mês (0–100). */
  percentualDoTotal: number;
  /** Largura da barra (0–100), proporcional ao cartão que mais gastou. */
  largura: number;
}

/**
 * Total por cartão para as barras do dash: maior gasto primeiro,
 * com % do total do mês e largura proporcional ao maior cartão
 * (assim a barra compara cartão com cartão, não some no total).
 */
export function porCartaoDashboard(
  cartoes: Cartao[],
  lancamentos: Lancamento[],
  mes: string,
): CartaoDashboard[] {
  const totais = totaisPorCartao(cartoes, lancamentos, mes);
  const geral = totalGeral(lancamentos, mes);
  const maior = Math.max(0, ...totais.map((t) => t.total));
  return totais
    .map((t) => ({
      ...t,
      percentualDoTotal: percentualDoTotal(t.total, geral),
      largura: maior > 0 ? Math.round((t.total / maior) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export interface TotalPessoa {
  quem: QuemGastou;
  total: number;
  quantidade: number;
  percentualDoTotal: number;
}

/** Quanto cada pessoa fictícia gastou no mês, mesmo se for zero. */
export function totaisPorPessoa(
  lancamentos: Lancamento[],
  mes: string,
): TotalPessoa[] {
  const doMes = lancamentosDoMes(lancamentos, mes);
  const geral = totalGeral(lancamentos, mes);
  return (['Lucas (demo)', 'Mãe (demo)'] as QuemGastou[]).map((quem) => {
    const dele = doMes.filter((l) => l.quem === quem);
    const total = somar(dele);
    return {
      quem,
      total,
      quantidade: dele.length,
      percentualDoTotal: percentualDoTotal(total, geral),
    };
  });
}

/** Maiores gastos do mês (parcela conta pelo valor da parcela). */
export function maioresGastos(
  lancamentos: Lancamento[],
  mes: string,
  limite = 5,
): Lancamento[] {
  return lancamentosDoMes(lancamentos, mes)
    .sort((a, b) => b.valor - a.valor || b.data.localeCompare(a.data))
    .slice(0, limite);
}

export interface ComprometidoMes {
  mes: string;
  /** Soma das parcelas que caem neste mês futuro. */
  total: number;
  quantidade: number;
}

/**
 * Parcelas futuras já comprometidas depois do mês selecionado,
 * somadas mês a mês — para enxergar o que já está comprometido
 * antes de gastar de novo. Só parcelas de compra parcelada;
 * lançamento à vista nunca entra aqui.
 */
export function parcelasFuturasComprometidas(
  lancamentos: Lancamento[],
  mes: string,
): ComprometidoMes[] {
  const porMes = new Map<string, Lancamento[]>();
  for (const l of lancamentos) {
    if (!l.compraId || !l.parcelaNumero) continue;
    const mesParcela = mesDaData(l.data);
    if (mesParcela <= mes) continue;
    porMes.set(mesParcela, [...(porMes.get(mesParcela) ?? []), l]);
  }
  return [...porMes.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mesFuturo, parcelas]) => ({
      mes: mesFuturo,
      total: somar(parcelas),
      quantidade: parcelas.length,
    }));
}

export interface ComparativoMes {
  mesAnterior: string;
  totalAtual: number;
  totalAnterior: number;
  /** Atual − anterior (positivo = gastou mais). */
  diferenca: number;
  /** Variação % sobre o mês anterior; null se o anterior foi zero. */
  percentual: number | null;
  direcao: 'mais' | 'menos' | 'igual';
}

/** Este mês contra o anterior: gastou mais ou menos, quanto e %. */
export function comparativoMesAnterior(
  lancamentos: Lancamento[],
  mes: string,
): ComparativoMes {
  const mesAnterior = deslocarMes(mes, -1);
  const totalAtual = totalGeral(lancamentos, mes);
  const totalAnterior = totalGeral(lancamentos, mesAnterior);
  const diferenca = Math.round((totalAtual - totalAnterior) * 100) / 100;
  return {
    mesAnterior,
    totalAtual,
    totalAnterior,
    diferenca,
    percentual:
      totalAnterior > 0
        ? Math.round((diferenca / totalAnterior) * 1000) / 10
        : null,
    direcao: diferenca > 0 ? 'mais' : diferenca < 0 ? 'menos' : 'igual',
  };
}
