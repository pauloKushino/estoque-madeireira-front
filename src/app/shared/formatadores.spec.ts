import { formatarCep, formatarCpfCnpj, formatarTelefone, somenteDigitos } from './formatadores';

describe('formatadores', () => {

  it('somenteDigitos remove tudo que nao e numero', () => {
    expect(somenteDigitos('01.001-000')).toBe('01001000');
    expect(somenteDigitos(undefined)).toBe('');
  });

  it('formata CPF completo e parcial', () => {
    expect(formatarCpfCnpj('12345678901')).toBe('123.456.789-01');
    expect(formatarCpfCnpj('1234567')).toBe('123.456.7');
  });

  it('passa para CNPJ acima de 11 digitos', () => {
    expect(formatarCpfCnpj('11222333000181')).toBe('11.222.333/0001-81');
    expect(formatarCpfCnpj('112223330001')).toBe('11.222.333/0001');
  });

  it('corta CPF/CNPJ em 14 digitos', () => {
    expect(formatarCpfCnpj('112223330001819999')).toBe('11.222.333/0001-81');
  });

  it('formata telefone fixo e celular', () => {
    expect(formatarTelefone('1133445566')).toBe('(11) 3344-5566');
    expect(formatarTelefone('11987654321')).toBe('(11) 98765-4321');
    expect(formatarTelefone('11')).toBe('(11');
    expect(formatarTelefone('')).toBe('');
  });

  it('formata CEP', () => {
    expect(formatarCep('01001000')).toBe('01001-000');
    expect(formatarCep('01001')).toBe('01001');
    expect(formatarCep('01001-000123')).toBe('01001-000');
  });
});
