import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InfoPagina } from '../models/pagina.model';
import { Ordenacao } from './ordenacao';
import { PaginadorComponent } from './paginador.component';

describe('PaginadorComponent', () => {
  let fixture: ComponentFixture<PaginadorComponent>;

  function montar(pagina: InfoPagina): HTMLElement {
    fixture = TestBed.createComponent(PaginadorComponent);
    fixture.componentRef.setInput('pagina', pagina);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function botoes(el: HTMLElement): HTMLButtonElement[] {
    return Array.from(el.querySelectorAll('button'));
  }

  it('mostra "Pagina 1 de 2" e o total de itens', () => {
    const el = montar({ size: 10, number: 0, totalElements: 12, totalPages: 2 });

    const resumo = el.querySelector('[data-teste="resumo"]')!.textContent!.replace(/\s+/g, ' ').trim();
    expect(resumo).toBe('Página 1 de 2 · 12 itens');
  });

  it('na primeira pagina desabilita Anterior e habilita Proxima', () => {
    const [anterior, proxima] = botoes(montar({ size: 10, number: 0, totalElements: 12, totalPages: 2 }));

    expect(anterior.disabled).toBeTrue();
    expect(proxima.disabled).toBeFalse();
  });

  it('na ultima pagina desabilita Proxima', () => {
    const [anterior, proxima] = botoes(montar({ size: 10, number: 1, totalElements: 12, totalPages: 2 }));

    expect(anterior.disabled).toBeFalse();
    expect(proxima.disabled).toBeTrue();
  });

  it('sem itens mostra "Pagina 1 de 1" com os dois botoes desabilitados', () => {
    const el = montar({ size: 10, number: 0, totalElements: 0, totalPages: 0 });

    expect(el.querySelector('[data-teste="resumo"]')!.textContent).toContain('Página 1 de 1');
    expect(botoes(el).every((b) => b.disabled)).toBeTrue();
  });

  it('emite a pagina seguinte comecando em 0 (o que o back espera)', () => {
    const el = montar({ size: 10, number: 0, totalElements: 30, totalPages: 3 });
    const emitidas: number[] = [];
    fixture.componentInstance.paginaMudou.subscribe((n) => emitidas.push(n));

    botoes(el)[1].click();

    expect(emitidas).toEqual([1]);
  });

  it('emite o novo tamanho de pagina', () => {
    const el = montar({ size: 10, number: 0, totalElements: 30, totalPages: 3 });
    const emitidos: number[] = [];
    fixture.componentInstance.tamanhoMudou.subscribe((n) => emitidos.push(n));

    const select = el.querySelector('select')!;
    select.value = '20';
    select.dispatchEvent(new Event('change'));

    expect(emitidos).toEqual([20]);
  });
});

describe('Ordenacao', () => {
  it('clicar na mesma coluna inverte a direcao', () => {
    const ordenacao = new Ordenacao('nome');
    ordenacao.alternar('nome');

    expect(ordenacao.sort).toBe('nome,desc');
    expect(ordenacao.seta('nome')).toBe('▼');
  });

  it('clicar em outra coluna comeca em asc', () => {
    const ordenacao = new Ordenacao('nome', 'desc');
    ordenacao.alternar('precoUnitario');

    expect(ordenacao.sort).toBe('precoUnitario,asc');
    expect(ordenacao.seta('nome')).toBe('');
  });
});
