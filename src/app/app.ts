import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * Casca do app: só troca de página. A principal fica em "/" e o
 * dashboard em "/dashboard"; os números vivem no
 * EstadoFinanceiroService, compartilhado pelas duas.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class App {}
