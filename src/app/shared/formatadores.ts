// Funcoes puras de formatacao: recebem qualquer texto, usam so os digitos
// e devolvem o valor com mascara. Servem para o formulario e para a tabela.

export type TipoMascara = 'cpfCnpj' | 'telefone' | 'cep';

export function somenteDigitos(valor: string | null | undefined): string {
  return (valor ?? '').replace(/\D/g, '');
}

// Ate 11 digitos formata como CPF (000.000.000-00); acima, como CNPJ (00.000.000/0000-00)
export function formatarCpfCnpj(valor: string | null | undefined): string {
  const d = somenteDigitos(valor).slice(0, 14);
  if (d.length <= 11) {
    return d
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
  }
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
}

// Fixo (00) 0000-0000 ou celular (00) 00000-0000
export function formatarTelefone(valor: string | null | undefined): string {
  const d = somenteDigitos(valor).slice(0, 11);
  if (d.length <= 2) {
    return d.length ? `(${d}` : '';
  }
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  const corte = resto.length > 8 ? 5 : 4;
  const parte2 = resto.slice(corte);
  return `(${ddd}) ${resto.slice(0, corte)}${parte2 ? '-' + parte2 : ''}`;
}

// 00000-000
export function formatarCep(valor: string | null | undefined): string {
  const d = somenteDigitos(valor).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function formatar(tipo: TipoMascara, valor: string | null | undefined): string {
  switch (tipo) {
    case 'cpfCnpj':
      return formatarCpfCnpj(valor);
    case 'telefone':
      return formatarTelefone(valor);
    case 'cep':
      return formatarCep(valor);
  }
}
