import { Directive, HostListener, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';
import { TipoMascara, formatar } from './formatadores';

/**
 * Aplica mascara enquanto o usuario digita.
 * Uso: <input formControlName="cep" appMascara="cep" />
 * O valor guardado no formulario fica formatado (ex.: 01001-000);
 * o back-end aceita com ou sem mascara.
 */
@Directive({
  selector: 'input[appMascara]'
})
export class MascaraDirective {

  readonly appMascara = input.required<TipoMascara>();

  private readonly control = inject(NgControl, { self: true });

  @HostListener('input', ['$event'])
  aoDigitar(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const formatado = formatar(this.appMascara(), campo.value);
    if (formatado !== campo.value) {
      campo.value = formatado;
      this.control.control?.setValue(formatado);
    }
  }
}
