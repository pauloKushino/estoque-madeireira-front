export type Direcao = 'asc' | 'desc';

// Guarda por qual coluna a tabela esta ordenada.
// Clicar na mesma coluna inverte (asc <-> desc); clicar em outra comeca em asc.
// Os campos precisam existir na entidade do back, senao ele responde 400.
export class Ordenacao {

  constructor(public campo: string, public direcao: Direcao = 'asc') {
  }

  alternar(campo: string): void {
    if (this.campo === campo) {
      this.direcao = this.direcao === 'asc' ? 'desc' : 'asc';
    } else {
      this.campo = campo;
      this.direcao = 'asc';
    }
  }

  // Formato do parametro ?sort= do back
  get sort(): string {
    return `${this.campo},${this.direcao}`;
  }

  // Setinha mostrada no titulo da coluna
  seta(campo: string): string {
    if (this.campo !== campo) {
      return '';
    }
    return this.direcao === 'asc' ? '▲' : '▼';
  }
}
