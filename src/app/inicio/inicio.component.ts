import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Produto } from '../models/produto.model';
import { Venda } from '../models/venda.model';
import { ClienteService } from '../services/cliente.service';
import { ProdutoService } from '../services/produto.service';
import { VendaService } from '../services/venda.service';
import { estaComEstoqueBaixo } from '../shared/estoque';

// Tela inicial: um resumo do sistema montado so com os endpoints que ja existem
@Component({
  selector: 'app-inicio',
  imports: [RouterLink, CurrencyPipe, DatePipe, DecimalPipe],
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

    // forkJoin dispara as 3 chamadas ao mesmo tempo e espera todas terminarem
    forkJoin({
      produtos: this.produtoService.listar(),
      clientes: this.clienteService.listar(),
      vendas: this.vendaService.listar()
    }).subscribe({
      next: ({ produtos: { content: produtos }, clientes: { content: clientes }, vendas: { content: vendas } }) => {
        this.totalProdutos = produtos.length;
        this.produtosEstoqueBaixo = produtos.filter(estaComEstoqueBaixo);

        this.totalClientes = clientes.length;
        this.nomesClientes = new Map(clientes.map((cliente) => [cliente.id, cliente.nome]));

        this.totalVendas = vendas.length;
        this.faturamento = vendas.reduce((soma, venda) => soma + Number(venda.valorTotal), 0);
        this.ultimasVendas = [...vendas].sort((a, b) => b.id - a.id).slice(0, 5);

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
}
