import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { AlertService } from '../core/services/alert.service';
import { Cliente } from '../models/cliente.model';
import { InfoPagina, TAMANHO_MAXIMO_PAGINA } from '../models/pagina.model';
import { Produto, UnidadeMedida } from '../models/produto.model';
import { Venda, VendaRequest } from '../models/venda.model';
import { ClienteService } from '../services/cliente.service';
import { ProdutoService } from '../services/produto.service';
import { VendaService } from '../services/venda.service';
import { Ordenacao } from '../shared/ordenacao';
import { IconeComponent } from '../shared/icone.component';
import { PaginadorComponent } from '../shared/paginador.component';

type ItemVendaForm = FormGroup<{
  produtoId: FormControl<number | null>;
  quantidade: FormControl<number | null>;
}>;

// Validators.min e inclusivo; a quantidade precisa ser estritamente maior que zero
function quantidadePositiva(control: AbstractControl): ValidationErrors | null {
  const valor = control.value;
  if (valor === null || valor === undefined || valor === '') {
    return null; // campo vazio e tratado pelo Validators.required
  }
  return Number(valor) > 0 ? null : { quantidadePositiva: true };
}

@Component({
  selector: 'app-vendas',
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe, DecimalPipe, PaginadorComponent, IconeComponent],
  providers: [CurrencyPipe],
  templateUrl: './vendas.component.html',
  styleUrl: './vendas.component.scss'
})
export class VendasComponent implements OnInit {

  private readonly rotulosUnidade: Record<UnidadeMedida, string> = {
    M3: 'm3',
    METRO_LINEAR: 'm linear',
    UNIDADE: 'un'
  };

  readonly form;

  vendas: Venda[] = [];
  clientes: Cliente[] = [];
  produtos: Produto[] = [];
  private nomesClientes = new Map<number, string>();

  // Paginacao (PIC-31): o padrao do back ja e das mais recentes para as mais antigas
  infoPagina: InfoPagina | null = null;
  paginaAtual = 0; // comeca em 0, como no back
  tamanhoPagina = 10;
  readonly ordenacao = new Ordenacao('dataVenda', 'desc');

  carregando = false;
  carregandoProdutos = false;
  registrando = false;
  formVisivel = false;
  vendaExpandidaId: number | null = null;

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly vendaService: VendaService,
    private readonly clienteService: ClienteService,
    private readonly produtoService: ProdutoService,
    private readonly alertService: AlertService,
    private readonly currency: CurrencyPipe
  ) {
    this.form = this.formBuilder.nonNullable.group({
      clienteId: [null as number | null, Validators.required],
      itens: this.formBuilder.nonNullable.array<ItemVendaForm>([], Validators.minLength(1))
    });
  }

  get itens(): FormArray<ItemVendaForm> {
    return this.form.controls.itens;
  }

  ngOnInit(): void {
    this.carregarVendas();
    this.carregarClientes();
  }

  carregarVendas(): void {
    this.carregando = true;
    const consulta = { page: this.paginaAtual, size: this.tamanhoPagina, sort: this.ordenacao.sort };
    this.vendaService.listar(consulta).subscribe({
      next: (pagina) => {
        // A ordem vem pronta do back (nao reordenar aqui, senao mistura as paginas)
        this.vendas = pagina.content;
        this.infoPagina = pagina.page;
        this.carregando = false;
      },
      error: () => {
        // O interceptor global ja exibe o alerta de erro
        this.carregando = false;
      }
    });
  }

  irParaPagina(numero: number): void {
    this.paginaAtual = numero;
    this.carregarVendas();
  }

  mudarTamanhoPagina(tamanho: number): void {
    this.tamanhoPagina = tamanho;
    this.paginaAtual = 0;
    this.carregarVendas();
  }

  ordenarPor(campo: string): void {
    this.ordenacao.alternar(campo);
    this.paginaAtual = 0;
    this.carregarVendas();
  }

  abrirNovaVenda(): void {
    this.form.reset({ clienteId: null });
    this.itens.clear();
    this.adicionarItem();
    this.formVisivel = true;
    this.carregarProdutos();
  }

  fecharFormulario(): void {
    this.formVisivel = false;
    this.form.reset({ clienteId: null });
    this.itens.clear();
  }

  adicionarItem(): void {
    this.itens.push(this.criarItemGroup());
  }

  removerItem(indice: number): void {
    if (this.itens.length > 1) {
      this.itens.removeAt(indice);
    }
  }

  registrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const valores = this.form.getRawValue();
    const request: VendaRequest = {
      clienteId: valores.clienteId as number,
      itens: valores.itens.map((item) => ({
        produtoId: item.produtoId as number,
        quantidade: Number(item.quantidade)
      }))
    };

    this.registrando = true;
    this.vendaService.criar(request).subscribe({
      next: (venda) => {
        this.registrando = false;
        // Mostra o total calculado pelo back-end, que e o valor oficial da venda
        this.alertService.sucesso(
          `Venda #${venda.id} registrada`,
          `Total: ${this.currency.transform(venda.valorTotal, 'BRL')}`
        );
        this.fecharFormulario();
        this.paginaAtual = 0;
        this.carregarVendas();
      },
      error: () => {
        // O interceptor global ja exibe o alerta de erro; o formulario permanece aberto
        this.registrando = false;
      }
    });
  }

  alternarDetalhes(vendaId: number): void {
    this.vendaExpandidaId = this.vendaExpandidaId === vendaId ? null : vendaId;
  }

  nomeCliente(clienteId: number): string {
    return this.nomesClientes.get(clienteId) ?? `Cliente #${clienteId}`;
  }

  subtotalItem(item: ItemVendaForm): number {
    const { produtoId, quantidade } = item.getRawValue();
    const produto = this.produtos.find((p) => p.id === produtoId);
    const qtd = Number(quantidade);
    if (!produto || !qtd || qtd <= 0) {
      return 0;
    }
    return produto.precoUnitario * qtd;
  }

  get totalVenda(): number {
    return this.itens.controls.reduce((total, item) => total + this.subtotalItem(item), 0);
  }

  descricaoEstoque(produto: Produto): string {
    return `${produto.nome} — estoque: ${produto.quantidadeEstoque} ${this.rotulosUnidade[produto.unidadeMedida]}`;
  }

  campoInvalido(campo: string): boolean {
    const control = this.form.get(campo);
    return !!control && control.invalid && control.touched;
  }

  itemInvalido(item: ItemVendaForm, campo: 'produtoId' | 'quantidade'): boolean {
    const control = item.controls[campo];
    return control.invalid && control.touched;
  }

  produtoDoItem(item: ItemVendaForm): Produto | undefined {
    const produtoId = item.controls.produtoId.value;
    return this.produtos.find((p) => p.id === produtoId);
  }

  rotuloUnidade(produto: Produto): string {
    return this.rotulosUnidade[produto.unidadeMedida];
  }

  passoQuantidade(item: ItemVendaForm): string {
    return this.produtoDoItem(item)?.unidadeMedida === 'UNIDADE' ? '1' : '0.001';
  }

  private criarItemGroup(): ItemVendaForm {
    return this.formBuilder.nonNullable.group(
      {
        produtoId: [null as number | null, Validators.required],
        quantidade: [null as number | null, [Validators.required, quantidadePositiva]]
      },
      { validators: (grupo) => this.validarEstoque(grupo as ItemVendaForm) }
    );
  }

  // Confere a quantidade com o produto escolhido: inteira para UNIDADE e sem passar do estoque
  private validarEstoque(item: ItemVendaForm): ValidationErrors | null {
    const produto = this.produtoDoItem(item);
    const quantidade = Number(item.controls.quantidade.value);
    if (!produto || !quantidade || quantidade <= 0) {
      return null;
    }
    if (produto.unidadeMedida === 'UNIDADE' && !Number.isInteger(quantidade)) {
      return { quantidadeInteira: true };
    }
    if (quantidade > produto.quantidadeEstoque) {
      return { estoqueInsuficiente: true };
    }
    return null;
  }

  // Selects da nova venda e nome do cliente na tabela precisam da lista inteira.
  // O back devolve no maximo 100 por pagina; com mais clientes/produtos que isso,
  // os excedentes nao aparecem (limite conhecido do PIC-31, suficiente para o projeto).
  private carregarClientes(): void {
    this.clienteService.listar(undefined, { size: TAMANHO_MAXIMO_PAGINA, sort: 'nome,asc' }).subscribe({
      next: ({ content: clientes }) => {
        this.clientes = clientes;
        this.nomesClientes = new Map(clientes.map((cliente) => [cliente.id, cliente.nome]));
      },
      error: () => {
        // O interceptor global ja exibe o alerta de erro
      }
    });
  }

  private carregarProdutos(): void {
    this.carregandoProdutos = true;
    this.produtoService.listar(undefined, { size: TAMANHO_MAXIMO_PAGINA, sort: 'nome,asc' }).subscribe({
      next: (pagina) => {
        this.produtos = pagina.content;
        this.carregandoProdutos = false;
      },
      error: () => {
        // O interceptor global ja exibe o alerta de erro
        this.carregandoProdutos = false;
      }
    });
  }
}
