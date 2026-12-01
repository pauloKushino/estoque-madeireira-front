import { Component, input, output } from '@angular/core';
import { InfoPagina } from '../models/pagina.model';
import { IconeComponent } from './icone.component';

// Rodape das tabelas: « Anterior | Pagina X de Y · N itens | Proxima » + itens por pagina.
// Recebe o "page" que o back devolveu e avisa a tela quando a pessoa troca de pagina ou de tamanho.
// Para o back a pagina comeca em 0; na tela mostramos comecando em 1 (por isso o "+ 1").
@Component({
  selector: 'app-paginador',
  imports: [IconeComponent],
  template: `
    <nav class="rodape-tabela d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3"
         aria-label="Paginação">
      <div class="d-flex align-items-center gap-2">
        <label class="text-muted small mb-0" for="tamanho-pagina">Itens por página</label>
        <select
          id="tamanho-pagina"
          class="form-select form-select-sm w-auto"
          [value]="pagina().size"
          (change)="trocarTamanho($event)">
          @for (opcao of tamanhos; track opcao) {
            <option [value]="opcao" [selected]="opcao === pagina().size">{{ opcao }}</option>
          }
        </select>
      </div>

      <div class="d-flex align-items-center gap-2">
        <span class="small text-nowrap text-muted me-1" data-teste="resumo">
          Página {{ paginaNaTela }} de {{ totalPaginas }} · {{ pagina().totalElements }}
          {{ pagina().totalElements === 1 ? 'item' : 'itens' }}
        </span>
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          [disabled]="ehPrimeira"
          (click)="irPara(pagina().number - 1)">
          <app-icone nome="esquerda" [tamanho]="14" /> Anterior
        </button>
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          [disabled]="ehUltima"
          (click)="irPara(pagina().number + 1)">
          Próxima <app-icone nome="direita" [tamanho]="14" />
        </button>
      </div>
    </nav>
  `
})
export class PaginadorComponent {

  readonly tamanhos = [5, 10, 20, 50];

  readonly pagina = input.required<InfoPagina>();
  readonly paginaMudou = output<number>();  // numero da pagina, comecando em 0
  readonly tamanhoMudou = output<number>();

  get paginaNaTela(): number {
    return this.pagina().number + 1;
  }

  // Sem nenhum item o back devolve totalPages = 0; na tela fica "Pagina 1 de 1"
  get totalPaginas(): number {
    return Math.max(this.pagina().totalPages, 1);
  }

  get ehPrimeira(): boolean {
    return this.pagina().number <= 0;
  }

  get ehUltima(): boolean {
    return this.pagina().number + 1 >= this.totalPaginas;
  }

  irPara(numero: number): void {
    this.paginaMudou.emit(numero);
  }

  trocarTamanho(evento: Event): void {
    this.tamanhoMudou.emit(Number((evento.target as HTMLSelectElement).value));
  }
}
