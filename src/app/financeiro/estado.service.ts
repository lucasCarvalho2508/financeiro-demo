import { Injectable, signal } from '@angular/core';
import {
  deslocarMes,
  EstadoFinanceiro,
  estadoDemo,
  estadoInicial,
  mesAtualISO,
} from './financeiro';
import { RepositorioLocal } from './repositorio';

/**
 * Estado compartilhado das duas páginas (principal e dashboard) na
 * demonstração pública. Abre com o seed fictício na primeira visita,
 * guarda as alterações só no localStorage deste navegador e pode
 * restaurar os dados da demo a qualquer momento. Sem sincronização.
 */
@Injectable({ providedIn: 'root' })
export class EstadoFinanceiroService {
  readonly estado = signal<EstadoFinanceiro>(estadoInicial());
  readonly mes = signal(mesAtualISO());
  readonly mensagem = signal('');
  readonly erro = signal('');

  private readonly local = new RepositorioLocal();

  constructor() {
    void this.iniciar();
  }

  private async iniciar(): Promise<void> {
    const salvo = await this.local.carregar();
    if (salvo) {
      this.estado.set(salvo);
    } else {
      // Primeira visita: grava o seed fictício para a demo abrir cheia.
      await this.local.salvar(this.estado());
    }
  }

  trocarMes(passos: number): void {
    this.mes.set(deslocarMes(this.mes(), passos));
  }

  /** Salva só neste navegador (chave própria da demo). */
  async persistir(): Promise<void> {
    await this.local.salvar(this.estado());
  }

  /** Volta ao seed fictício original, descartando alterações da visita. */
  async restaurarDemo(): Promise<void> {
    this.estado.set(estadoDemo(mesAtualISO()));
    this.mes.set(mesAtualISO());
    this.erro.set('');
    this.mensagem.set('Dados da demonstração restaurados (valores fictícios).');
    await this.persistir();
  }
}
