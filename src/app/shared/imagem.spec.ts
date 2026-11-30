import { TAMANHO_MAXIMO_IMAGEM, validarImagem } from './imagem';

describe('validarImagem', () => {
  // Cria um File "falso" com o tipo e o tamanho que quisermos (o conteudo nao importa aqui)
  function arquivo(tipo: string, tamanho = 10): File {
    return new File([new Uint8Array(tamanho)], 'foto', { type: tipo });
  }

  it('aceita PNG e JPG', () => {
    expect(validarImagem(arquivo('image/png'))).toBeNull();
    expect(validarImagem(arquivo('image/jpeg'))).toBeNull();
  });

  it('recusa outros formatos (ex.: GIF, PDF)', () => {
    expect(validarImagem(arquivo('image/gif'))).toContain('JPG ou PNG');
    expect(validarImagem(arquivo('application/pdf'))).toContain('JPG ou PNG');
  });

  it('aceita exatamente 2 MB e recusa 1 byte a mais', () => {
    expect(validarImagem(arquivo('image/png', TAMANHO_MAXIMO_IMAGEM))).toBeNull();
    expect(validarImagem(arquivo('image/png', TAMANHO_MAXIMO_IMAGEM + 1))).toContain('2 MB');
  });
});
