import { Routes } from '@angular/router';
import { Principal } from './principal/principal';

export const routes: Routes = [
  { path: '', component: Principal, title: 'Gerenciador Financeiro — Demonstração' },
  {
    // Dashboard carrega só quando abre (lazy): a página de lançar,
    // que é a do dia a dia, continua leve.
    path: 'dashboard',
    loadComponent: () =>
      import('./dashboard/dashboard').then((m) => m.Dashboard),
    title: 'Dashboard — Demonstração',
  },
  { path: '**', redirectTo: '' },
];
