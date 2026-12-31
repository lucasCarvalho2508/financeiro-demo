import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { Dashboard } from './dashboard/dashboard';
import { EstadoFinanceiroService } from './financeiro/estado.service';
import { estadoExemplo, mesAtualISO } from './financeiro/financeiro';
import { Principal } from './principal/principal';

describe('Principal (página de lançar)', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Principal],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('mostra total geral, por cartão e lançar gasto', async () => {
    const fixture = TestBed.createComponent(Principal);
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Gerenciador Financeiro');
    expect(el.textContent).toContain('Já gastou no mês (todos os cartões)');
    expect(el.textContent).toContain('Por cartão');
    expect(el.textContent).toContain('Lançar gasto');
    expect(el.textContent).toContain('Quem gastou');
    const botaoDash = el.querySelector('a[href="/dashboard"]');
    expect(botaoDash?.textContent).toContain('Ver dashboard');
  });

  it('abre com os cartões fictícios da demo e edita o vencimento', async () => {
    const fixture = TestBed.createComponent(Principal);
    const app = fixture.componentInstance as any;
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    for (const nome of ['Cartão Azul (demo)', 'Cartão Verde (demo)', 'Cartão da Loja (demo)', 'Cartão do Mercado (demo)']) {
      expect(el.textContent).toContain(nome);
    }
    expect(el.textContent).toContain('Demonstração — dados fictícios');
    app.editarCartao(app.estado().cartoes[0]);
    app.vencimentoNovo.set('7');
    await app.salvarCartao();
    expect(app.estado().cartoes[0]).toMatchObject({ nome: 'Cartão Azul (demo)', vencimentoDia: 7 });
    expect(app.estado().cartoes).toHaveLength(4);
  });

  it('seed fictício soma o total geral e restaura a demo', async () => {
    const fixture = TestBed.createComponent(Principal);
    const app = fixture.componentInstance as any;
    await fixture.whenStable();
    expect(app.estado().exemplo).toBe(true);
    expect(app.gastoMes()).toBe(2174.25);
    expect(app.resta()).toBe(2325.75);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Demonstração — dados fictícios');
    expect(el.textContent).toContain('Restaurar dados da demo');
    expect(el.textContent).not.toContain('Planilha');
  });

  it('lançar sem cartão escolhido mostra erro claro e não grava', async () => {
    const fixture = TestBed.createComponent(Principal);
    const app = fixture.componentInstance as any;
    await fixture.whenStable();
    app.cartaoEscolhido.set('');
    app.valorTexto.set('50,00');
    await app.lancar();
    expect(app.erro()).toContain('cartão');
    expect(app.estado().lancamentos.length).toBeGreaterThan(0);
  });

  it('valor negativo, zero e data futura não gravam', async () => {
    const fixture = TestBed.createComponent(Principal);
    const app = fixture.componentInstance as any;
    await fixture.whenStable();

    app.valorTexto.set('-50,00');
    await app.lancar();
    expect(app.erro()).toContain('valor negativo');
    expect(app.estado().lancamentos.length).toBeGreaterThan(0);

    app.valorTexto.set('0');
    await app.lancar();
    expect(app.erro()).toContain('maior que zero');
    expect(app.estado().lancamentos.length).toBeGreaterThan(0);

    app.valorTexto.set('50,00');
    app.data.set('2999-01-01');
    await app.lancar();
    expect(app.erro()).toContain('data futura');
    expect(app.estado().lancamentos.length).toBeGreaterThan(0);
  });

  it('compra parcelada gera parcelas nos meses certos e apagar apaga o conjunto', async () => {
    const fixture = TestBed.createComponent(Principal);
    const app = fixture.componentInstance as any;
    await fixture.whenStable();
    // Começa do zero para conferir só a compra do teste (a demo abre com seed):
    app.estado.set({ ...app.estado(), lancamentos: [], rendaPorMes: {} });
    const mesAtual = app.mes();

    app.forma.set('parcelado');
    app.valorTexto.set('100,00');
    app.parcelasTexto.set('3');
    app.descricao.set('Teste parcelado');
    await app.lancar();

    const lancamentos = app.estado().lancamentos;
    expect(lancamentos).toHaveLength(3);
    expect(lancamentos.map((l: any) => l.valor)).toEqual([33.33, 33.33, 33.34]);
    expect(lancamentos.map((l: any) => l.parcelaNumero)).toEqual([1, 2, 3]);
    expect(new Set(lancamentos.map((l: any) => l.compraId)).size).toBe(1);
    // O mês atual soma só a primeira parcela:
    expect(app.gastoMes()).toBe(33.33);
    expect(app.lancamentosMes()).toHaveLength(1);
    expect(mesAtual).toBe(lancamentos[0].data.slice(0, 7));

    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'parcela 1 de 3',
    );

    // Apagar uma parcela apaga a compra inteira (com confirmação):
    (globalThis as any).confirm = () => true;
    await app.apagarLancamento(lancamentos[1]);
    expect(app.estado().lancamentos).toHaveLength(0);
    expect(app.mensagem()).toContain('inteira');
  });

  it('corrigir compra parcelada refaz todas as parcelas', async () => {
    const fixture = TestBed.createComponent(Principal);
    const app = fixture.componentInstance as any;
    await fixture.whenStable();
    // Começa do zero para conferir só a compra do teste (a demo abre com seed):
    app.estado.set({ ...app.estado(), lancamentos: [], rendaPorMes: {} });

    app.forma.set('parcelado');
    app.valorTexto.set('300,00');
    app.parcelasTexto.set('3');
    app.descricao.set('Geladeira teste');
    await app.lancar();
    expect(app.estado().lancamentos).toHaveLength(3);

    app.editar(app.estado().lancamentos[2]);
    expect(app.editandoCompraId()).toBeTruthy();
    expect(app.valorTexto()).toBe('300');
    expect(app.parcelasTexto()).toBe('3');
    app.valorTexto.set('400,00');
    app.parcelasTexto.set('4');
    await app.lancar();

    const lancamentos = app.estado().lancamentos;
    expect(lancamentos).toHaveLength(4);
    expect(lancamentos.every((l: any) => l.valor === 100)).toBe(true);
    expect(lancamentos.map((l: any) => l.parcelaNumero)).toEqual([1, 2, 3, 4]);
  });
});

describe('Dashboard (/dashboard)', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('rotas: principal na raiz, dash em /dashboard', () => {
    expect(routes.map((r) => r.path)).toEqual(['', 'dashboard', '**']);
  });

  it('com o seed, desenha cartões, pessoas, maiores e comprometido', async () => {
    const fixture = TestBed.createComponent(Dashboard);
    const dash = fixture.componentInstance as any;
    await fixture.whenStable();
    const store = TestBed.inject(EstadoFinanceiroService);
    store.estado.set(estadoExemplo(mesAtualISO()));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Dashboard');
    expect(el.textContent).toContain('Demonstração — dados fictícios');
    expect(dash.gastoMes()).toBe(2174.25);
    expect(dash.resta()).toBe(2325.75);
    expect(dash.porCartao()[0].total).toBeGreaterThan(0);
    expect(dash.porPessoa()).toHaveLength(2);
    expect(dash.maiores()[0].valor).toBe(498.9);
    expect(dash.totalComprometido()).toBeGreaterThan(0);
    expect(el.textContent).toContain('Já comprometido nos próximos meses');
    expect(el.textContent).toContain('Contra o mês anterior');
  });

  it('sem lançamentos, mostra estado vazio amigável', async () => {
    const fixture = TestBed.createComponent(Dashboard);
    await fixture.whenStable();
    const store = TestBed.inject(EstadoFinanceiroService);
    store.estado.set({ cartoes: [], lancamentos: [], rendaPorMes: {}, exemplo: true });
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Nenhum gasto lançado');
    expect(el.textContent).toContain('Nenhuma parcela futura comprometida');
  });
});
