import { Produto } from '../models/produto.model';

// RN04: alerta de estoque baixo quando a quantidade fica menor ou igual ao minimo.
// Produto sem estoque minimo (o back manda null) nunca entra no alerta.
// Usar "!= null" cobre null e undefined; "!== undefined" deixava passar null,
// e como 0 <= null e true em JavaScript, produto zerado sem minimo virava alerta.
export function estaComEstoqueBaixo(produto: Produto): boolean {
  return produto.estoqueMinimo != null && produto.quantidadeEstoque <= produto.estoqueMinimo;
}
