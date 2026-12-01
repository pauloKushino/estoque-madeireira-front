import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Pagina, TAMANHO_MAXIMO_PAGINA } from '../models/pagina.model';
import { Produto } from '../models/produto.model';
import { Venda } from '../models/venda.model';
import { ClienteService } from '../services/cliente.service';
import { ProdutoService } from '../services/produto.service';
import { VendaService } from '../services/venda.service';
import { estaComEstoqueBaixo } from '../shared/estoque';
import { IconeComponent } from '../shared/icone.component';

// Tela inicial: um resumo do sistema montado so com os endpoints que ja existem
@Component({
  selector: 'app-inicio',
  imports: [RouterLink, CurrencyPipe, DatePipe, DecimalPipe, IconeComponent],
  templateUrl: './inicio.component.html'
})
export class InicioComponent implements OnInit {

  carregando = false;
  erro = false;

  totalProdutos = 0;
  totalClientes = 0;
  totalVendas = 0;
  faturamento = 0;
  produtosEstoqueBaixo: Produto[] = [];
  ultimasVendas: Venda[] = [];
  // true quando algum cadastro passa de 100 itens: estoque baixo e faturamento olham so os 100 primeiros
  resumoParcial = false;
  private nomesClientes = new Map<number, string>();

  constructor(
    private readonly produtoService: ProdutoService,
    private readonly clienteService: ClienteService,
    private readonly vendaService: VendaService
  ) {
  }

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.erro = false;

    // Com a paginacao (PIC-20/PIC-31) cada chamada traz no maximo 100 itens.
    // Os totais vem de page.totalElements (sempre exatos). Estoque baixo, faturamento
    // e nomes dos clientes usam os itens da pagina: exatos ate 100 registros.
    const todos = { size: TAMANHO_MAXIMO_PAGINA };

    // forkJoin dispara as 3 chamadas ao mesmo tempo e espera todas terminarem
    forkJoin({
      produtos: this.produtoService.listar(undefined, todos),
      clientes: this.clienteService.listar(undefined, todos),
      vendas: this.vendaService.listar(todos) // padrao do back: mais recentes primeiro
    }).subscribe({
      next: ({ produtos, clientes, vendas }) => {
        this.totalProdutos = produtos.page.totalElements;
        this.produtosEstoqueBaixo = produtos.content.filter(estaComEstoqueBaixo);

        this.totalClientes = clientes.page.totalElements;
        this.nomesClientes = new Map(clientes.content.map((cliente) => [cliente.id, cliente.nome]));

        this.totalVendas = vendas.page.totalElements;
        this.faturamento = vendas.content.reduce((soma, venda) => soma + Number(venda.valorTotal), 0);
        // Ja vem da mais recente para a mais antiga: as 5 primeiras sao as ultimas vendas
        this.ultimasVendas = vendas.content.slice(0, 5);

        this.resumoParcial = [produtos, vendas].some(paginaIncompleta);

        this.carregando = false;
      },
      error: () => {
        // O interceptor global ja exibe o alerta; aqui so mostramos o botao de tentar de novo
        this.carregando = false;
        this.erro = true;
      }
    });
  }

  nomeCliente(clienteId: number): string {
    return this.nomesClientes.get(clienteId) ?? `Cliente #${clienteId}`;
  }

  // So para o desenho da barrinha: quanto do estoque minimo ainda resta (0 a 100%)
  nivelEstoque(produto: Produto): number {
    const minimo = Number(produto.estoqueMinimo);
    if (!minimo) {
      return 0;
    }
    return Math.max(0, Math.min(100, (Number(produto.quantidadeEstoque) / minimo) * 100));
  }
}

// A pagina nao trouxe todos os itens que existem (mais de 100 cadastrados)
function paginaIncompleta(pagina: Pagina<unknown>): boolean {
  return pagina.page.totalElements > pagina.content.length;
}
