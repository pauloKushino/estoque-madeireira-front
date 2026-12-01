import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormControl, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { of, switchMap, tap } from 'rxjs';
import { AlertService } from '../core/services/alert.service';
import { InfoPagina } from '../models/pagina.model';
import { Produto, ProdutoRequest, UnidadeMedida } from '../models/produto.model';
import { AuthService } from '../services/auth.service';
import { ProdutoService } from '../services/produto.service';
import { estaComEstoqueBaixo } from '../shared/estoque';
import { ModoFormulario, modoFormularioPelaUrl } from '../shared/formulario-pela-url';
import { TIPOS_IMAGEM_ACEITOS, validarImagem } from '../shared/imagem';
import { IconeComponent } from '../shared/icone.component';
import { MiniaturaProdutoComponent } from '../shared/miniatura-produto.component';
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
  imports: [ReactiveFormsModule, CurrencyPipe, DecimalPipe, PaginadorComponent, MiniaturaProdutoComponent, IconeComponent],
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

  // Imagem (PIC-32). O <input type="file"> fica FORA do FormGroup: um FormControl guardaria so o
  // texto "C:\fakepath\foto.png", nao o arquivo. Entao guardamos o File aqui, na mao.
  readonly tiposImagemAceitos = TIPOS_IMAGEM_ACEITOS.join(','); // vira o accept="..." do input
  arquivoImagem: File | null = null; // escolhido, mas ainda nao enviado
  previewImagem: string | null = null; // URL local (blob:) para mostrar a miniatura antes de salvar
  erroImagem: string | null = null;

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
    // Ao sair da tela, libera a URL da pre-visualizacao (se houver)
    this.destroyRef.onDestroy(() => this.limparImagemEscolhida());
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
    this.limparImagemEscolhida();
    this.formVisivel = true;
  }

  private mostrarFormularioEdicao(produto: Produto): void {
    this.produtoEmEdicao = produto;
    this.form.reset();
    this.limparImagemEscolhida();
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
    this.limparImagemEscolhida();
  }

  // (change) do <input type="file">: valida e gera a pre-visualizacao. Nada vai para o back ainda.
  selecionarImagem(input: HTMLInputElement): void {
    const arquivo = input.files?.[0];
    this.limparImagemEscolhida();
    if (!arquivo) {
      return; // a pessoa abriu a janela e cancelou
    }

    const erro = validarImagem(arquivo);
    if (erro) {
      this.erroImagem = erro;
      input.value = ''; // esvazia o campo, para nao parecer que o arquivo foi aceito
      return;
    }

    this.arquivoImagem = arquivo;
    // URL que aponta para o arquivo na memoria do navegador: o <img> exibe sem chamar o servidor
    this.previewImagem = URL.createObjectURL(arquivo);
  }

  // Botao "Remover" da imagem escolhida (so desfaz a escolha; a foto ja salva no back continua)
  removerImagemEscolhida(input: HTMLInputElement): void {
    this.limparImagemEscolhida();
    input.value = ''; // sem isso, escolher o MESMO arquivo de novo nao dispararia o (change)
  }

  private limparImagemEscolhida(): void {
    if (this.previewImagem) {
      URL.revokeObjectURL(this.previewImagem); // cada createObjectURL ocupa memoria ate ser revogado
    }
    this.arquivoImagem = null;
    this.previewImagem = null;
    this.erroImagem = null;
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
    const arquivo = this.arquivoImagem;
    this.salvando = true;

    const operacao = emEdicao
      ? this.produtoService.atualizar(emEdicao.id, request)
      : this.produtoService.criar(request);

    // Duas requisicoes em sequencia: 1) salva os dados (JSON)  2) se escolheu foto, envia a foto.
    // A foto precisa do id, e no cadastro novo o id so existe depois do passo 1.
    // switchMap: "quando a primeira responder, troque pela segunda". of(produto): "nao ha foto,
    // siga em frente com o produto que ja temos".
    let produtoSalvo: Produto | null = null;
    operacao.pipe(
      tap((produto) => (produtoSalvo = produto)),
      switchMap((produto) => (arquivo ? this.produtoService.enviarImagem(produto.id, arquivo) : of(produto)))
    ).subscribe({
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
        // O interceptor global ja exibe o alerta de erro (ex.: 413 "A imagem deve ter no maximo 2 MB")
        this.salvando = false;
        const salvo: Produto | null = produtoSalvo;
        if (salvo && !emEdicao) {
          // Os dados foram salvos e so a foto falhou: o produto JA existe. Abre a edicao dele
          // para a pessoa tentar outra foto (senao "Salvar" de novo criaria um produto repetido).
          this.carregar();
          this.router.navigate(['/produtos', salvo.id, 'editar']);
        }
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
