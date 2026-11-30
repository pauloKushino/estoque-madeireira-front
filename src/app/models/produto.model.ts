export type UnidadeMedida = 'M3' | 'METRO_LINEAR' | 'UNIDADE';

export interface Produto {
  id: number;
  nome: string;
  unidadeMedida: UnidadeMedida;
  quantidadeEstoque: number;
  precoUnitario: number;
  estoqueMinimo?: number;
  // Nome do arquivo salvo no servidor (ex.: "3f2a...c1.png"); null se o produto nao tem foto.
  // A foto em si vem de GET /produtos/{id}/imagem (ver ProdutoService.buscarImagem)
  imagem?: string | null;
}

export interface ProdutoRequest {
  nome: string;
  unidadeMedida: UnidadeMedida;
  quantidadeEstoque: number;
  precoUnitario: number;
  estoqueMinimo?: number;
}

export interface EstoqueResponse {
  produtoId: number;
  nomeProduto: string;
  quantidadeDisponivel: number;
  unidadeMedida: UnidadeMedida;
}
