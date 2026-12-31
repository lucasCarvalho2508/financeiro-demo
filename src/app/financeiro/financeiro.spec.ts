import {
  Cartao,
  comparativoMesAnterior,
  conjuntoDoLancamento,
  deslocarMes,
  estadoExemplo,
  estadoInicial,
  formatarPercentual,
  formatarReais,
  gerarParcelas,
  lancamentosDoMes,
  Lancamento,
  maioresGastos,
  nomeMes,
  parcelasFuturasComprometidas,
  parseValor,
  percentualDoTotal,
  porCartaoDashboard,
  percentualGasto,
  quantoResta,
  somarMesesData,
  totalGeral,
  totaisPorCartao,
  totaisPorPessoa,
  validarCartao,
  validarLancamento,
  valoresDasParcelas,
} from './financeiro';

const azul: Cartao = { id: 'a', nome: 'Cartão Azul', vencimentoDia: 10 };
const verde: Cartao = { id: 'v', nome: 'Cartão Verde' };
const lanc = (p: Partial<Lancamento>): Lancamento => ({
  id: Math.random().toString(),
  valor: 10,
  cartaoId: 'a',
  descricao: 'teste',
  quem: 'Lucas (demo)',
  data: '2026-12-05',
  ...p,
});

describe('contas do mês', () => {
  const lancamentos = [
    lanc({ valor: 100.5, cartaoId: 'a', data: '2026-12-03' }),
    lanc({ valor: 49.5, cartaoId: 'v', data: '2026-12-10', quem: 'Mãe (demo)' }),
    lanc({ valor: 200, cartaoId: 'a', data: '2026-11-20' }),
  ];

  it('total geral soma todos os cartões só do mês', () => {
    expect(totalGeral(lancamentos, '2026-12')).toBe(150);
    expect(totalGeral(lancamentos, '2026-11')).toBe(200);
    expect(totalGeral(lancamentos, '2026-10')).toBe(0);
  });

  it('total por cartão separa e conta os lançamentos', () => {
    const totais = totaisPorCartao([azul, verde], lancamentos, '2026-12');
    expect(totais[0]).toMatchObject({ total: 100.5, quantidade: 1 });
    expect(totais[1]).toMatchObject({ total: 49.5, quantidade: 1 });
  });

  it('filtro por mês ordena do mais novo para o mais velho', () => {
    const doMes = lancamentosDoMes(lancamentos, '2026-12');
    expect(doMes.map((l) => l.data)).toEqual(['2026-12-10', '2026-12-03']);
  });

  it('quanto resta e percentual, inclusive estourando a renda', () => {
    expect(quantoResta(3000, 150)).toBe(2850);
    expect(quantoResta(100, 130.25)).toBe(-30.25);
    expect(percentualGasto(3000, 1500)).toBe(50);
    expect(percentualGasto(100, 130)).toBe(130);
    expect(percentualGasto(0, 50)).toBe(0);
  });
});

describe('meses', () => {
  it('anda para frente e para trás virando o ano', () => {
    expect(deslocarMes('2026-12', 1)).toBe('2027-01');
    expect(deslocarMes('2026-01', -1)).toBe('2025-12');
    expect(nomeMes('2026-12')).toBe('dezembro de 2026');
  });
});

describe('valores em reais', () => {
  it('formata em pt-BR', () => {
    expect(formatarReais(1234.5)).toContain('1.234,50');
    expect(formatarReais(0)).toContain('0,00');
  });

  it('entende o que se digita no celular', () => {
    expect(parseValor('50')).toBe(50);
    expect(parseValor('50,90')).toBe(50.9);
    expect(parseValor('1.234,56')).toBe(1234.56);
    expect(parseValor('R$ 50,90')).toBe(50.9);
    expect(parseValor('50.90')).toBe(50.9);
    expect(parseValor('')).toBeNull();
    expect(parseValor('abc')).toBeNull();
    expect(parseValor('1,234')).toBeNull();
  });
});

describe('validações', () => {
  const hoje = '2026-12-17';

  it('lançamento exige valor maior que zero e cartão escolhido', () => {
    expect(validarLancamento('50,00', 'a', '2026-12-05', { hoje })).toEqual([]);
    expect(validarLancamento('0', 'a', '2026-12-05', { hoje }).join()).toContain('maior que zero');
    expect(validarLancamento('', 'a', '2026-12-05', { hoje }).join()).toContain('valor');
    expect(validarLancamento('50', '', '2026-12-05', { hoje }).join()).toContain('cartão');
    expect(validarLancamento('50', 'a', '', { hoje }).join()).toContain('data');
  });

  it('valor negativo é barrado com mensagem clara', () => {
    expect(validarLancamento('-50,00', 'a', '2026-12-05', { hoje }).join()).toContain(
      'Não pode lançar valor negativo',
    );
    expect(validarLancamento('R$ -10', 'a', '2026-12-05', { hoje }).join()).toContain(
      'negativo',
    );
  });

  it('data futura é barrada no lançamento manual; hoje e passado passam', () => {
    expect(validarLancamento('50', 'a', '2026-12-18', { hoje }).join()).toContain(
      'data futura',
    );
    expect(validarLancamento('50', 'a', '2027-01-01', { hoje }).join()).toContain(
      'data futura',
    );
    expect(validarLancamento('50', 'a', hoje, { hoje })).toEqual([]);
    expect(validarLancamento('50', 'a', '2026-12-01', { hoje })).toEqual([]);
  });

  it('parcelado exige número de parcelas válido', () => {
    const base = { hoje, parcelado: true };
    expect(validarLancamento('300', 'a', hoje, { ...base, parcelasTexto: '3' })).toEqual([]);
    expect(validarLancamento('300', 'a', hoje, { ...base, parcelasTexto: '' }).join()).toContain(
      'número de parcelas',
    );
    expect(validarLancamento('300', 'a', hoje, { ...base, parcelasTexto: '1' }).join()).toContain(
      'número de parcelas',
    );
    expect(validarLancamento('300', 'a', hoje, { ...base, parcelasTexto: '2,5' }).join()).toContain(
      'número de parcelas',
    );
    expect(validarLancamento('300', 'a', hoje, { ...base, parcelasTexto: '61' }).join()).toContain(
      'até 60',
    );
    // Compra parcelada com data da compra futura também é barrada:
    // só as parcelas geradas pelo sistema podem estar no futuro.
    expect(
      validarLancamento('300', 'a', '2026-12-25', { ...base, parcelasTexto: '3' }).join(),
    ).toContain('data futura');
  });
});

describe('parcelamento', () => {
  it('gera uma parcela por mês, ligadas pelo mesmo compraId', () => {
    const parcelas = gerarParcelas(
      {
        valorTotal: 900,
        cartaoId: 'a',
        descricao: 'Geladeira',
        quem: 'Mãe (demo)',
        data: '2026-12-10',
        numeroParcelas: 3,
      },
      'compra-1',
    );
    expect(parcelas.map((p) => p.data)).toEqual(['2026-12-10', '2027-01-10', '2027-02-10']);
    expect(parcelas.map((p) => p.valor)).toEqual([300, 300, 300]);
    expect(parcelas.map((p) => p.parcelaNumero)).toEqual([1, 2, 3]);
    expect(parcelas.every((p) => p.compraId === 'compra-1' && p.parcelaTotal === 3)).toBe(true);
    // Cada mês soma só a sua parcela:
    expect(totalGeral(parcelas, '2026-12')).toBe(300);
    expect(totalGeral(parcelas, '2027-01')).toBe(300);
    expect(totalGeral(parcelas, '2027-02')).toBe(300);
    expect(totaisPorCartao([azul], parcelas, '2027-01')[0].total).toBe(300);
  });

  it('centavos fecham: última parcela absorve a diferença', () => {
    expect(valoresDasParcelas(100, 3)).toEqual([33.33, 33.33, 33.34]);
    expect(valoresDasParcelas(10, 3)).toEqual([3.33, 3.33, 3.34]);
    const valores = valoresDasParcelas(1234.56, 7);
    const soma = Math.round(valores.reduce((s, v) => s + v, 0) * 100) / 100;
    expect(soma).toBe(1234.56);
  });

  it('data da parcela segura o dia no fim do mês', () => {
    expect(somarMesesData('2026-01-31', 1)).toBe('2026-02-28');
    expect(somarMesesData('2026-01-31', 2)).toBe('2026-03-31');
    expect(somarMesesData('2026-12-15', 2)).toBe('2027-02-15');
  });

  it('conjunto reúne todas as parcelas da compra', () => {
    const parcelas = gerarParcelas(
      {
        valorTotal: 200,
        cartaoId: 'a',
        descricao: 'TV',
        quem: 'Lucas (demo)',
        data: '2026-12-05',
        numeroParcelas: 2,
      },
      'compra-2',
    );
    const outro = lanc({ descricao: 'mercado' });
    const conjunto = conjuntoDoLancamento([...parcelas, outro], parcelas[1]);
    expect(conjunto).toHaveLength(2);
    expect(conjunto.map((p) => p.parcelaNumero)).toEqual([1, 2]);
    expect(conjuntoDoLancamento([outro], outro)).toEqual([outro]);
  });
});

describe('validação de cartão', () => {
  it('cartão exige nome e vencimento entre 1 e 31', () => {
    expect(validarCartao('Cartão Azul', '10')).toEqual([]);
    expect(validarCartao('Cartão Azul', '')).toEqual([]);
    expect(validarCartao('  ', '10').join()).toContain('nome');
    expect(validarCartao('X', '32').join()).toContain('1 a 31');
  });
});

describe('seed da demonstração', () => {
  it('vem marcado como exemplo, com cartões fictícios e 3 meses de dados', () => {
    const ex = estadoExemplo('2026-12');
    expect(ex.exemplo).toBe(true);
    expect(ex.cartoes.map((c) => c.nome)).toEqual([
      'Cartão Azul (demo)',
      'Cartão Verde (demo)',
      'Cartão da Loja (demo)',
      'Cartão do Mercado (demo)',
    ]);
    expect(totalGeral(ex.lancamentos, '2026-12')).toBe(2174.25);
    expect(totalGeral(ex.lancamentos, '2026-11')).toBe(2177.45);
    expect(totalGeral(ex.lancamentos, '2026-10')).toBeGreaterThan(0);
    expect(ex.rendaPorMes['2026-12']).toBe(4500);
  });
});

describe('estado inicial', () => {
  it('é o seed fictício da demo (abre cheio, sem dado real)', () => {
    const inicial = estadoInicial();
    expect(inicial.exemplo).toBe(true);
    expect(inicial.cartoes).toHaveLength(4);
    expect(inicial.lancamentos.length).toBeGreaterThan(20);
  });
});

describe('contas do dashboard', () => {
  // Dezembro fictício: geral R$ 1.000 (Azul 700 da Mãe, Verde 300 do Lucas),
  // novembro R$ 800 e uma geladeira de R$ 900 em 3x a partir de dezembro.
  const geladeira = gerarParcelas(
    {
      valorTotal: 900,
      cartaoId: 'a',
      descricao: 'Geladeira',
      quem: 'Mãe (demo)',
      data: '2026-12-10',
      numeroParcelas: 3,
    },
    'compra-dash',
  );
  const lancamentos = [
    lanc({ valor: 400, cartaoId: 'a', quem: 'Mãe (demo)', data: '2026-12-03', descricao: 'Mercado' }),
    lanc({ valor: 300, cartaoId: 'v', quem: 'Lucas (demo)', data: '2026-12-05', descricao: 'Curso' }),
    lanc({ valor: 800, cartaoId: 'a', quem: 'Mãe (demo)', data: '2026-11-15', descricao: 'Novembro' }),
    ...geladeira,
  ];
  // Dezembro soma 400 + 300 + 1ª parcela (300) = 1.000.

  it('por cartão: ordena do maior, % do total e largura proporcional ao maior', () => {
    const dash = porCartaoDashboard([verde, azul], lancamentos, '2026-12');
    expect(dash.map((d) => d.cartao.nome)).toEqual(['Cartão Azul', 'Cartão Verde']);
    expect(dash[0]).toMatchObject({ total: 700, percentualDoTotal: 70, largura: 100 });
    expect(dash[1]).toMatchObject({ total: 300, percentualDoTotal: 30 });
    expect(dash[1].largura).toBeCloseTo(42.9, 1);
    // Mês sem gasto: % e largura zerados, sem dividir por zero.
    const vazio = porCartaoDashboard([azul], lancamentos, '2026-10');
    expect(vazio[0]).toMatchObject({ total: 0, percentualDoTotal: 0, largura: 0 });
  });

  it('por pessoa separa as duas pessoas da demo com % do total', () => {
    const pessoas = totaisPorPessoa(lancamentos, '2026-12');
    expect(pessoas).toEqual([
      { quem: 'Lucas (demo)', total: 300, quantidade: 1, percentualDoTotal: 30 },
      { quem: 'Mãe (demo)', total: 700, quantidade: 2, percentualDoTotal: 70 },
    ]);
    expect(totaisPorPessoa(lancamentos, '2026-10').every((p) => p.total === 0)).toBe(true);
  });

  it('maiores gastos traz o top 5 do mês, maior primeiro', () => {
    const muitos = [10, 90, 50, 70, 30, 110, 20].map((valor, i) =>
      lanc({ valor, data: `2026-12-0${i + 1}`, descricao: `g${valor}` }),
    );
    expect(maioresGastos(muitos, '2026-12').map((l) => l.valor)).toEqual([
      110, 90, 70, 50, 30,
    ]);
    // Empate de valor (300): o mais recente vem primeiro.
    expect(maioresGastos(lancamentos, '2026-12', 2).map((l) => l.descricao)).toEqual([
      'Mercado',
      'Geladeira',
    ]);
    expect(maioresGastos(lancamentos, '2026-10')).toEqual([]);
  });

  it('parcelas futuras comprometidas somam por mês depois do selecionado', () => {
    expect(parcelasFuturasComprometidas(lancamentos, '2026-12')).toEqual([
      { mes: '2027-01', total: 300, quantidade: 1 },
      { mes: '2027-02', total: 300, quantidade: 1 },
    ]);
    // Olhando de janeiro, só fevereiro continua comprometido:
    expect(parcelasFuturasComprometidas(lancamentos, '2027-01')).toEqual([
      { mes: '2027-02', total: 300, quantidade: 1 },
    ]);
    // À vista no futuro (não deveria existir) nunca entra como comprometido:
    const avista = [lanc({ valor: 999, data: '2027-03-01' })];
    expect(parcelasFuturasComprometidas(avista, '2026-12')).toEqual([]);
  });

  it('comparativo com o mês anterior: mais, menos, igual e anterior zerado', () => {
    const mais = comparativoMesAnterior(lancamentos, '2026-12');
    expect(mais).toMatchObject({
      mesAnterior: '2026-11',
      totalAtual: 1000,
      totalAnterior: 800,
      diferenca: 200,
      percentual: 25,
      direcao: 'mais',
    });
    const menos = comparativoMesAnterior(lancamentos, '2027-01');
    expect(menos).toMatchObject({ diferenca: -700, percentual: -70, direcao: 'menos' });
    const igual = comparativoMesAnterior(lancamentos, '2026-10');
    expect(igual).toMatchObject({ diferenca: 0, percentual: null, direcao: 'igual' });
    const anteriorZero = comparativoMesAnterior(lancamentos, '2026-11');
    expect(anteriorZero).toMatchObject({ percentual: null, direcao: 'mais' });
  });

  it('percentual do total e formatação em pt-BR', () => {
    expect(percentualDoTotal(1, 3)).toBe(33.3);
    expect(percentualDoTotal(50, 0)).toBe(0);
    expect(formatarPercentual(68.2)).toBe('68,2%');
    expect(formatarPercentual(100)).toBe('100,0%');
  });
});
