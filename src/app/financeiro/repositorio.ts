import { EstadoFinanceiro, ESTADO_VAZIO } from './financeiro';

/**
 * Persistência da demonstração pública: só localStorage do navegador,
 * com chave própria da demo (não colide com o aplicativo real).
 * Sem planilha, sem Apps Script, sem nenhuma URL ou segredo.
 */
export interface RepositorioFinanceiro {
  carregar(): Promise<EstadoFinanceiro | null>;
  salvar(estado: EstadoFinanceiro): Promise<void>;
}

export const CHAVE_ESTADO = 'financeiro-demo-v1';

function normalizar(bruto: unknown): EstadoFinanceiro | null {
  if (!bruto || typeof bruto !== 'object') return null;
  const e = bruto as Partial<EstadoFinanceiro>;
  if (!Array.isArray(e.cartoes) || !Array.isArray(e.lancamentos)) return null;
  return {
    cartoes: e.cartoes,
    lancamentos: e.lancamentos,
    rendaPorMes: e.rendaPorMes && typeof e.rendaPorMes === 'object' ? e.rendaPorMes : {},
    exemplo: true,
  };
}

export class RepositorioLocal implements RepositorioFinanceiro {
  async carregar(): Promise<EstadoFinanceiro | null> {
    try {
      const texto = localStorage.getItem(CHAVE_ESTADO);
      return texto ? normalizar(JSON.parse(texto)) : null;
    } catch {
      return null;
    }
  }

  async salvar(estado: EstadoFinanceiro): Promise<void> {
    localStorage.setItem(CHAVE_ESTADO, JSON.stringify(estado));
  }
}

export { ESTADO_VAZIO };
