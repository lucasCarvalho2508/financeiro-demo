import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EstadoFinanceiroService } from '../financeiro/estado.service';
import {
  comparativoMesAnterior,
  dataCurta,
  formatarPercentual,
  formatarReais,
  lancamentosDoMes,
  maioresGastos,
  nomeMes,
  parcelasFuturasComprometidas,
  percentualGasto,
  porCartaoDashboard,
  quantoResta,
  totalGeral,
  totaisPorPessoa,
} from '../financeiro/financeiro';

/** Tons de azul elegante para as barras, um por cartão (repete se passar). */
const CORES_CARTOES = ['#0a2e5c', '#164e8a', '#2f7fc4', '#5aa9e6', '#8fc3ee', '#b9d9f5'];

/**
 * Página do dashboard (/dashboard): os mesmos números da principal,
 * desenhados — barras por cartão, rosca por pessoa, maiores gastos,
 * parcelas futuras comprometidas e comparativo com o mês anterior.
 * Gráficos em SVG/CSS na mão, sem biblioteca. Só lê: lançar e
 * corrigir continua na página principal.
 */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  protected readonly formatar = formatarReais;
  protected readonly formatarPct = formatarPercentual;
  protected readonly dataCurta = dataCurta;
  protected readonly nomeMes = nomeMes;

  private readonly store = inject(EstadoFinanceiroService);
  protected readonly estado = this.store.estado;
  protected readonly mes = this.store.mes;

  protected readonly nomeDoMes = computed(() => nomeMes(this.mes()));
  protected readonly gastoMes = computed(() =>
    totalGeral(this.estado().lancamentos, this.mes()),
  );
  protected readonly rendaMes = computed(
    () => this.estado().rendaPorMes[this.mes()] ?? 0,
  );
  protected readonly resta = computed(() =>
    quantoResta(this.rendaMes(), this.gastoMes()),
  );
  protected readonly percentual = computed(() =>
    percentualGasto(this.rendaMes(), this.gastoMes()),
  );
  protected readonly larguraBarra = computed(() =>
    Math.min(100, this.percentual()),
  );
  protected readonly estourou = computed(
    () => this.rendaMes() > 0 && this.gastoMes() > this.rendaMes(),
  );
  protected readonly temLancamentos = computed(
    () => lancamentosDoMes(this.estado().lancamentos, this.mes()).length > 0,
  );

  protected readonly porCartao = computed(() =>
    porCartaoDashboard(this.estado().cartoes, this.estado().lancamentos, this.mes()),
  );
  protected readonly porPessoa = computed(() =>
    totaisPorPessoa(this.estado().lancamentos, this.mes()),
  );
  protected readonly maiores = computed(() =>
    maioresGastos(this.estado().lancamentos, this.mes(), 5),
  );
  protected readonly comprometidos = computed(() =>
    parcelasFuturasComprometidas(this.estado().lancamentos, this.mes()),
  );
  /** Mostra os próximos 12 meses; o resto vira uma linha de resumo. */
  protected readonly comprometidosVisiveis = computed(() =>
    this.comprometidos().slice(0, 12),
  );
  protected readonly comprometidosRestantes = computed(() =>
    this.comprometidos().slice(12),
  );
  protected readonly totalComprometido = computed(() =>
    Math.round(this.comprometidos().reduce((s, c) => s + c.total, 0) * 100) / 100,
  );
  protected readonly totalComprometidoRestante = computed(() =>
    Math.round(
      this.comprometidosRestantes().reduce((s, c) => s + c.total, 0) * 100,
    ) / 100,
  );
  protected readonly comparativo = computed(() =>
    comparativoMesAnterior(this.estado().lancamentos, this.mes()),
  );

  /* Rosca por pessoa: dois arcos de SVG, sem biblioteca de gráficos. */
  private readonly circunferencia = 2 * Math.PI * 54;
  protected readonly arcoLucas = computed(() => {
    const fatia = this.porPessoa()[0].percentualDoTotal / 100;
    return `${fatia * this.circunferencia} ${this.circunferencia}`;
  });
  protected readonly arcoMae = computed(() => {
    const fatia = this.porPessoa()[1].percentualDoTotal / 100;
    return `${fatia * this.circunferencia} ${this.circunferencia}`;
  });
  protected readonly deslocamentoMae = computed(() => {
    const fatiaLucas = this.porPessoa()[0].percentualDoTotal / 100;
    return -fatiaLucas * this.circunferencia;
  });

  protected trocarMes(passos: number): void {
    this.store.trocarMes(passos);
  }

  protected corCartao(indice: number): string {
    return CORES_CARTOES[indice % CORES_CARTOES.length];
  }

  protected nomeCartao(id: string): string {
    return this.estado().cartoes.find((c) => c.id === id)?.nome ?? 'Cartão';
  }
}
