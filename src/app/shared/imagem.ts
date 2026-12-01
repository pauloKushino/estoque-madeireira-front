// Regras do upload de imagem do produto (PIC-32), as MESMAS do back (ProdutoService.salvarImagem):
// so JPG ou PNG, de ate 2 MB. O back continua validando (inclusive o conteudo real do arquivo);
// checar aqui antes so evita mandar um arquivo que com certeza seria recusado.

export const TAMANHO_MAXIMO_IMAGEM = 2 * 1024 * 1024; // 2 MB em bytes (igual ao "2MB" do Spring)

export const TIPOS_IMAGEM_ACEITOS = ['image/jpeg', 'image/png'];

// Devolve a mensagem de erro, ou null se o arquivo pode ser enviado
export function validarImagem(arquivo: File): string | null {
  if (!TIPOS_IMAGEM_ACEITOS.includes(arquivo.type)) {
    return 'Formato inválido: escolha uma imagem JPG ou PNG.';
  }
  if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) {
    return 'A imagem deve ter no máximo 2 MB.';
  }
  return null;
}
