import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormControl, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MdbFormsModule } from 'mdb-angular-ui-kit/forms';
import { AlertService } from '../core/services/alert.service';
import { InfoPagina } from '../models/pagina.model';
import { Produto, ProdutoRequest, UnidadeMedida } from '../models/produto.model';
import { AuthService } from '../services/auth.service';
import { ProdutoService } from '../services/produto.service';
import { estaComEstoqueBaixo } from '../shared/estoque';
import { ModoFormulario, modoFormularioPelaUrl } from '../shared/formulario-pela-url';
import { Ordenacao } from '../shared/ordenacao';
import { PaginadorComponent } from '../shared/paginador.component';

interface UnidadeMedidaOpcao {
  valor: UnidadeMedida;
  rotulo: string;
}

// Validators.min e inclusivo; aqui o preco precisa ser estritamente maior que zero
function precoPositivo(control: AbstractControl): ValidationErrors | null {
  const valor = control.value;
  if (valor === null || valor === undefined || valor === '') {
    return null; // campo vazio e tratado pelo Validators.required
  }
  return Number(valor) > 0 ? null : { precoPositivo: true };
}

@Component({
  selector: 'app-produtos',
  imports: [ReactiveFormsModule, MdbFormsModule, CurrencyPipe, DecimalPipe, PaginadorComponent],
  templateUrl: './produtos.component.html'
})
export class ProdutosComponent implements OnInit {

  readonly unidadesMedida: UnidadeMedidaOpcao[] = [
    { valor: 'M3', rotulo: 'm³' },
    { valor: 'METRO_LINEAR', rotulo: 'Metro linear' },
    { valor: 'UNIDADE', rotulo: 'Unidade' }
  ];

  readonly filtroNome = new FormControl('', { nonNullable: true });

  readonly form;

  produtos: Produto[] = [];

  // Paginacao (PIC-31): o back devolve uma pagina por vez
  infoPagina: InfoPagina | null = null;
  paginaAtual = 0; // comeca em 0, como no back
  tamanhoPagina = 10;
  readonly ordenacao = new Ordenacao('nome');
  private filtroAplicado?: string; // o filtro da ultima busca (nao o que esta sendo digitado)

  carregando = false;
  salvando = false;
  formVisivel = false;
  produtoEmEdicao: Produto | null = null;

  // Publico para o template: @if (authService.isAdmin()) esconde os botoes de cadastro do USER
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly produtoService: ProdutoService,
    private readonly alertService: AlertService
  ) {
    this.form = this.formBuilder.nonNullable.group({
      nome: ['', [Validators.required, Validators.maxLength(120)]],
      unidadeMedida: ['' as UnidadeMedida | '', Validators.required],
      quantidadeEstoque: [null as number | null, [Validators.required, Validators.min(0)]],
      precoUnitario: [null as number | null, [Validators.required, precoPositivo]],
      estoqueMinimo: [null as number | null, Validators.min(0)]
    });
  }

  ngOnInit(): void {
    this.carregar();
    // Abre/fecha o formulario conforme a URL (/produtos, /produtos/novo, /produtos/:id/editar)
    modoFormularioPelaUrl(this.route, this.router)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((modo) => this.aplicarModo(modo));
  }

  carregar(): void {
    this.carregando = true;
    const consulta = { page: this.paginaAtual, size: this.tamanhoPagina, sort: this.ordenacao.sort };
    this.produtoService.listar(this.filtroAplicado, consulta).subscribe({
      next: (pagina) => {
        // Pagina ficou vazia (ex.: excluiu o unico item da ultima pagina): volta para a ultima que existe
        if (pagina.content.length === 0 && this.paginaAtual > 0) {
          this.paginaAtual = Math.max(pagina.page.totalPages - 1, 0);
          this.carregar();
          return;
        }
        this.produtos = pagina.content;
        this.infoPagina = pagina.page;
        this.carregando = false;
      },
      error: () => {
        // O interceptor global ja exibe o alerta de erro
        this.carregando = false;
      }
    });
  }

  // Nova busca, novo tamanho ou nova ordenacao sempre voltam para a primeira pagina
  buscar(): void {
    this.filtroAplicado = this.filtroAtual();
    this.paginaAtual = 0;
    this.carregar();
  }

  limparFiltro(): void {
    this.filtroNome.setValue('');
    this.buscar();
  }

  irParaPagina(numero: number): void {
    this.paginaAtual = numero;
    this.carregar();
  }

  mudarTamanhoPagina(tamanho: number): void {
    this.tamanhoPagina = tamanho;
    this.paginaAtual = 0;
    this.carregar();
  }

  ordenarPor(campo: string): void {
    this.ordenacao.alternar(campo);
    this.paginaAtual = 0;
    this.carregar();
  }

  // Os botoes so mudam a URL; quem abre ou fecha o formulario e aplicarModo().
  // Assim, /produtos/novo e /produtos/:id/editar passam pelo adminGuard.
  abrirNovo(): void {
    this.router.navigate(['/produtos', 'novo']);
  }

  abrirEdicao(produto: Produto): void {
    this.router.navigate(['/produtos', produto.id, 'editar']);
  }

  fecharFormulario(): void {
    this.router.navigate(['/produtos']);
  }

  private aplicarModo(modo: ModoFormulario): void {
    if (modo === null) {
      this.esconderFormulario();
    } else if (modo.tipo === 'novo') {
      this.mostrarFormularioNovo();
    } else {
      // Busca o produto pelo id da URL (funciona tambem se a pessoa colar o link)
      this.produtoService.buscarPorId(modo.id).subscribe({
        next: (produto) => this.mostrarFormularioEdicao(produto),
        error: () => this.fecharFormulario() // o interceptor ja avisa o erro (ex.: 404)
      });
    }
  }

  private mostrarFormularioNovo(): void {
    this.produtoEmEdicao = null;
    this.form.reset();
    this.formVisivel = true;
  }

  private mostrarFormularioEdicao(produto: Produto): void {
    this.produtoEmEdicao = produto;
    this.form.reset();
    this.form.patchValue({
      nome: produto.nome,
      unidadeMedida: produto.unidadeMedida,
      quantidadeEstoque: produto.quantidadeEstoque,
      precoUnitario: produto.precoUnitario,
      estoqueMinimo: produto.estoqueMinimo ?? null
    });
    this.formVisivel = true;
  }

  private esconderFormulario(): void {
    this.formVisivel = false;
    this.produtoEmEdicao = null;
    this.form.reset();
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const valores = this.form.getRawValue();
    const request: ProdutoRequest = {
      nome: valores.nome.trim(),
      unidadeMedida: valores.unidadeMedida as UnidadeMedida,
      quantidadeEstoque: Number(valores.quantidadeEstoque),
      precoUnitario: Number(valores.precoUnitario)
    };
    if (valores.estoqueMinimo !== null) {
      request.estoqueMinimo = Number(valores.estoqueMinimo);
    }

    const emEdicao = this.produtoEmEdicao;
    this.salvando = true;

    const operacao = emEdicao
      ? this.produtoService.atualizar(emEdicao.id, request)
      : this.produtoService.criar(request);

    operacao.subscribe({
      next: () => {
        this.salvando = false;
        this.alertService.sucesso(
          emEdicao ? 'Produto atualizado' : 'Produto criado',
          `"${request.nome}" foi salvo com sucesso.`
        );
        this.fecharFormulario();
        this.carregar();
      },
      error: () => {
        // O interceptor global ja exibe o alerta de erro; o formulario permanece aberto
        this.salvando = false;
      }
    });
  }

  async excluir(produto: Produto): Promise<void> {
    const confirmado = await this.alertService.confirmar(
      'Excluir produto',
      `Deseja realmente excluir "${produto.nome}"?`
    );
    if (!confirmado) {
      return;
    }

    this.produtoService.excluir(produto.id).subscribe({
      next: () => {
        this.alertService.sucesso('Produto excluido', `"${produto.nome}" foi removido.`);
        this.carregar();
      },
      error: () => {
        // O interceptor global ja exibe o alerta de erro
      }
    });
  }

  estoqueBaixo(produto: Produto): boolean {
    return estaComEstoqueBaixo(produto);
  }

  rotuloUnidade(unidade: UnidadeMedida): string {
    return this.unidadesMedida.find((opcao) => opcao.valor === unidade)?.rotulo ?? unidade;
  }

  // Inteiros sem casas decimais; valores fracionados com exatamente 3 casas
  digitosQuantidade(produto: Produto): string {
    return Number.isInteger(produto.quantidadeEstoque) ? '1.0-0' : '1.3-3';
  }

  private filtroAtual(): string | undefined {
    const nome = this.filtroNome.value.trim();
    return nome ? nome : undefined;
  }
}
