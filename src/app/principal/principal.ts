import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  Cartao,
  conjuntoDoLancamento,
  dataCurta,
  EstadoFinanceiro,
  estadoInicial,
  formatarReais,
  gerarParcelas,
  hojeISO,
  Lancamento,
  lancamentosDoMes,
  nomeMes,
  novoId,
  parseParcelas,
  parseValor,
  percentualGasto,
  QuemGastou,
  quantoResta,
  totalGeral,
  totaisPorCartao,
  validarCartao,
  validarLancamento,
  valoresDasParcelas,
} from '../financeiro/financeiro';
import { EstadoFinanceiroService } from '../financeiro/estado.service';

/**
 * Página principal do financeiro da casa: total geral bem grande no
 * topo, total de cada cartão logo abaixo e lançamento em poucos
 * toques. O estado (números e mês) vive no
 * EstadoFinanceiroService, compartilhado com a página do dashboard.
 */
@Component({
  selector: 'app-principal',
  imports: [FormsModule, RouterLink],
  templateUrl: './principal.html',
  styleUrl: './principal.scss',
})
export class Principal {
  protected readonly formatar = formatarReais;
  protected readonly dataCurta = dataCurta;

  private readonly store = inject(EstadoFinanceiroService);
  protected readonly estado = this.store.estado;
  protected readonly mes = this.store.mes;
  protected readonly mensagem = this.store.mensagem;
  protected readonly erro = this.store.erro;

  // Formulário de lançamento
  protected readonly valorTexto = signal('');
  protected readonly cartaoEscolhido = signal(estadoInicial().cartoes[0].id);
  protected readonly quem = signal<QuemGastou>('Lucas (demo)');
  protected readonly descricao = signal('');
  protected readonly data = signal(hojeISO());
  protected readonly hoje = hojeISO();
  protected readonly forma = signal<'avista' | 'parcelado'>('avista');
  protected readonly parcelasTexto = signal('');
  protected readonly editandoId = signal<string | null>(null);
  /** Compra parcelada sendo corrigida inteira (todas as parcelas). */
  protected readonly editandoCompraId = signal<string | null>(null);

  // Renda e cartão novo
  protected readonly rendaTexto = signal('');
  protected readonly nomeCartaoNovo = signal('');
  protected readonly vencimentoNovo = signal('');
  protected readonly editandoCartaoId = signal<string | null>(null);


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
  protected readonly porCartao = computed(() =>
    totaisPorCartao(this.estado().cartoes, this.estado().lancamentos, this.mes()),
  );
  protected readonly lancamentosMes = computed(() =>
    lancamentosDoMes(this.estado().lancamentos, this.mes()),
  );
  protected readonly editando = computed(
    () => this.editandoId() !== null || this.editandoCompraId() !== null,
  );
  /** Prévia do parcelamento: "3x de R$ 33,33 (última de R$ 33,34)". */
  protected readonly previaParcelas = computed(() => {
    if (this.forma() !== 'parcelado') return '';
    const valor = parseValor(this.valorTexto());
    const parcelas = parseParcelas(this.parcelasTexto());
    if (valor === null || valor <= 0 || parcelas === null || parcelas < 2) return '';
    const valores = valoresDasParcelas(valor, parcelas);
    const primeira = valores[0];
    const ultima = valores[valores.length - 1];
    return ultima === primeira
      ? `${parcelas}x de ${formatarReais(primeira)} — cada mês soma uma parcela.`
      : `${parcelas}x de ${formatarReais(primeira)} (última de ${formatarReais(ultima)}) — cada mês soma uma parcela.`;
  });

  constructor() {
    // Trocou o mês (aqui ou no dashboard): a renda do campo acompanha
    // e uma correção em andamento é cancelada, como antes.
    effect(() => {
      const mes = this.mes();
      untracked(() => {
        const renda = this.estado().rendaPorMes[mes];
        this.rendaTexto.set(renda ? String(renda).replace('.', ',') : '');
        this.cancelarEdicao();
      });
    });
    // Cartão escolhido precisa existir na lista atual (ex.: ao carregar
    // restaurar a demo, os ids podem ser outros).
    effect(() => {
      const cartoes = this.estado().cartoes;
      untracked(() => {
        if (!cartoes.some((c) => c.id === this.cartaoEscolhido())) {
          this.cartaoEscolhido.set(cartoes[0]?.id ?? '');
        }
      });
    });
  }

  private aplicar(estado: EstadoFinanceiro): void {
    this.estado.set(estado);
    if (!estado.cartoes.some((c) => c.id === this.cartaoEscolhido())) {
      this.cartaoEscolhido.set(estado.cartoes[0]?.id ?? '');
    }
    const renda = estado.rendaPorMes[this.mes()];
    this.rendaTexto.set(renda ? String(renda).replace('.', ',') : '');
  }

  private persistir(): Promise<void> {
    return this.store.persistir();
  }

  protected trocarMes(passos: number): void {
    this.store.trocarMes(passos);
  }

  protected async salvarRenda(): Promise<void> {
    const texto = this.rendaTexto().trim();
    const valor = texto ? parseValor(texto) : 0;
    if (valor === null || valor < 0) {
      this.erro.set('Confira a renda do mês, por exemplo 3.000,00.');
      return;
    }
    const estado = this.estado();
    this.estado.set({
      ...estado,
      rendaPorMes: { ...estado.rendaPorMes, [this.mes()]: valor },
    });
    this.erro.set('');
    this.mensagem.set(`Renda de ${this.nomeDoMes()} salva.`);
    await this.persistir();
  }

  protected async lancar(): Promise<void> {
    const parcelado = this.forma() === 'parcelado';
    const erros = validarLancamento(
      this.valorTexto(),
      this.cartaoEscolhido(),
      this.data(),
      { parcelado, parcelasTexto: this.parcelasTexto() },
    );
    if (erros.length) {
      this.erro.set(erros.join(' '));
      return;
    }
    const valor = parseValor(this.valorTexto())!;
    const estado = this.estado();
    const editandoId = this.editandoId();
    const editandoCompraId = this.editandoCompraId();
    // Corrigindo, o conjunto antigo sai inteiro e entra o novo:
    // compra parcelada nunca fica metade velha, metade nova.
    const restantes = estado.lancamentos.filter(
      (l) =>
        l.id !== editandoId &&
        !(editandoCompraId && l.compraId === editandoCompraId),
    );
    let novos: Lancamento[];
    if (parcelado) {
      novos = gerarParcelas(
        {
          valorTotal: valor,
          cartaoId: this.cartaoEscolhido(),
          descricao: this.descricao().trim(),
          quem: this.quem(),
          data: this.data(),
          numeroParcelas: parseParcelas(this.parcelasTexto())!,
        },
        editandoCompraId ?? undefined,
      );
    } else {
      novos = [
        {
          id: editandoId ?? novoId(),
          valor,
          cartaoId: this.cartaoEscolhido(),
          descricao: this.descricao().trim(),
          quem: this.quem(),
          data: this.data(),
        },
      ];
    }
    this.estado.set({ ...estado, lancamentos: [...restantes, ...novos] });
    this.erro.set('');
    this.mensagem.set(
      editandoCompraId
        ? 'Compra parcelada corrigida inteira. ✓'
        : editandoId
          ? 'Lançamento corrigido. ✓'
          : parcelado
            ? `Compra parcelada lançada em ${novos.length}x — cada mês soma uma parcela. ✓`
            : 'Gasto lançado. ✓',
    );
    this.cancelarEdicao();
    await this.persistir();
  }

  protected editar(l: Lancamento): void {
    const conjunto = conjuntoDoLancamento(this.estado().lancamentos, l);
    if (l.compraId && conjunto.length > 1) {
      // Corrige a compra inteira: valor total, nº de parcelas e data
      // da primeira parcela; salvar regenera todas as parcelas.
      const total =
        l.valorTotalCompra ??
        Math.round(conjunto.reduce((s, p) => s + p.valor, 0) * 100) / 100;
      this.editandoCompraId.set(l.compraId);
      this.editandoId.set(null);
      this.forma.set('parcelado');
      this.parcelasTexto.set(String(l.parcelaTotal ?? conjunto.length));
      this.valorTexto.set(String(total).replace('.', ','));
      this.data.set(conjunto[0].data);
    } else {
      this.editandoId.set(l.id);
      this.editandoCompraId.set(null);
      this.forma.set('avista');
      this.parcelasTexto.set('');
      this.valorTexto.set(String(l.valor).replace('.', ','));
      this.data.set(l.data);
    }
    this.cartaoEscolhido.set(l.cartaoId);
    this.quem.set(l.quem);
    this.descricao.set(l.descricao);
    this.erro.set('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected cancelarEdicao(): void {
    this.editandoId.set(null);
    this.editandoCompraId.set(null);
    this.forma.set('avista');
    this.parcelasTexto.set('');
    this.valorTexto.set('');
    this.descricao.set('');
    this.data.set(hojeISO());
  }

  protected async apagarLancamento(l: Lancamento): Promise<void> {
    const estado = this.estado();
    const conjunto = conjuntoDoLancamento(estado.lancamentos, l);
    const rotulo = l.descricao || 'este gasto';
    if (l.compraId && conjunto.length > 1) {
      const total = Math.round(conjunto.reduce((s, p) => s + p.valor, 0) * 100) / 100;
      if (
        !confirm(
          `Apagar a compra parcelada "${rotulo}" inteira? Todas as ${conjunto.length} parcelas (total de ${formatarReais(total)}) serão apagadas, de todos os meses.`,
        )
      ) {
        return;
      }
    } else if (!confirm(`Apagar "${rotulo}" de ${formatarReais(l.valor)}?`)) {
      return;
    }
    const ids = new Set(conjunto.map((p) => p.id));
    this.estado.set({
      ...estado,
      lancamentos: estado.lancamentos.filter((x) => !ids.has(x.id)),
    });
    if (
      this.editandoId() === l.id ||
      (l.compraId && this.editandoCompraId() === l.compraId)
    ) {
      this.cancelarEdicao();
    }
    this.mensagem.set(
      conjunto.length > 1 ? 'Compra parcelada apagada inteira.' : 'Lançamento apagado.',
    );
    await this.persistir();
  }

  protected editarCartao(cartao: Cartao): void {
    this.editandoCartaoId.set(cartao.id);
    this.nomeCartaoNovo.set(cartao.nome);
    this.vencimentoNovo.set(
      cartao.vencimentoDia ? String(cartao.vencimentoDia) : '',
    );
    this.erro.set('');
  }

  protected cancelarEdicaoCartao(): void {
    this.editandoCartaoId.set(null);
    this.nomeCartaoNovo.set('');
    this.vencimentoNovo.set('');
  }

  protected async salvarCartao(): Promise<void> {
    const erros = validarCartao(this.nomeCartaoNovo(), this.vencimentoNovo());
    if (erros.length) {
      this.erro.set(erros.join(' '));
      return;
    }
    const nome = this.nomeCartaoNovo().trim();
    const estado = this.estado();
    const editandoId = this.editandoCartaoId();
    if (
      estado.cartoes.some(
        (c) =>
          c.id !== editandoId &&
          c.nome.toLowerCase() === nome.toLowerCase(),
      )
    ) {
      this.erro.set(`Já existe um cartão chamado "${nome}".`);
      return;
    }
    const vencimentoDia = this.vencimentoNovo().trim()
      ? Number(this.vencimentoNovo())
      : undefined;
    let cartaoSalvo: Cartao;
    if (editandoId) {
      cartaoSalvo = { id: editandoId, nome, vencimentoDia };
      this.estado.set({
        ...estado,
        cartoes: estado.cartoes.map((c) =>
          c.id === editandoId ? cartaoSalvo : c,
        ),
      });
    } else {
      cartaoSalvo = { id: novoId(), nome, vencimentoDia };
      this.estado.set({ ...estado, cartoes: [...estado.cartoes, cartaoSalvo] });
    }
    this.cartaoEscolhido.set(cartaoSalvo.id);
    this.cancelarEdicaoCartao();
    this.erro.set('');
    this.mensagem.set(
      editandoId
        ? `Cartão "${nome}" atualizado. ✓`
        : `Cartão "${nome}" cadastrado. ✓`,
    );
    await this.persistir();
  }

  protected async apagarCartao(cartao: Cartao): Promise<void> {
    const estado = this.estado();
    const usados = estado.lancamentos.filter((l) => l.cartaoId === cartao.id);
    if (usados.length) {
      this.erro.set(
        `"${cartao.nome}" tem ${usados.length} lançamento(s). Apague ou corrija esses lançamentos antes de apagar o cartão — assim nenhum gasto some da conta.`,
      );
      return;
    }
    if (!confirm(`Apagar o cartão "${cartao.nome}"?`)) return;
    this.estado.set({
      ...estado,
      cartoes: estado.cartoes.filter((c) => c.id !== cartao.id),
    });
    if (this.cartaoEscolhido() === cartao.id) {
      this.cartaoEscolhido.set(this.estado().cartoes[0]?.id ?? '');
    }
    if (this.editandoCartaoId() === cartao.id) this.cancelarEdicaoCartao();
    this.mensagem.set(`Cartão "${cartao.nome}" apagado.`);
    await this.persistir();
  }

  protected nomeCartao(id: string): string {
    return this.estado().cartoes.find((c) => c.id === id)?.nome ?? 'Cartão';
  }

  /** Volta ao seed fictício original da demonstração. */
  protected async restaurarDemo(): Promise<void> {
    if (
      !confirm(
        'Restaurar os dados da demonstração? Suas alterações nesta visita serão descartadas e os valores fictícios originais voltam.',
      )
    ) {
      return;
    }
    await this.store.restaurarDemo();
    this.aplicar(this.estado());
    this.cancelarEdicao();
    this.cancelarEdicaoCartao();
  }
}
