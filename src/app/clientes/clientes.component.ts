import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertService } from '../core/services/alert.service';
import { Cliente, ClienteRequest } from '../models/cliente.model';
import { InfoPagina } from '../models/pagina.model';
import { AuthService } from '../services/auth.service';
import { ClienteService } from '../services/cliente.service';
import { ModoFormulario, modoFormularioPelaUrl } from '../shared/formulario-pela-url';
import { EnderecoService } from '../services/endereco.service';
import { formatarCep, formatarCpfCnpj, formatarTelefone, somenteDigitos } from '../shared/formatadores';
import { IconeComponent } from '../shared/icone.component';
import { MascaraDirective } from '../shared/mascara.directive';
import { Ordenacao } from '../shared/ordenacao';
import { PaginadorComponent } from '../shared/paginador.component';

@Component({
  selector: 'app-clientes',
  imports: [ReactiveFormsModule, MascaraDirective, PaginadorComponent, IconeComponent],
  templateUrl: './clientes.component.html'
})
export class ClientesComponent implements OnInit {

  readonly filtroNome = new FormControl('', { nonNullable: true });

  readonly form;

  clientes: Cliente[] = [];

  // Paginacao (PIC-31): o back devolve uma pagina por vez
  infoPagina: InfoPagina | null = null;
  paginaAtual = 0; // comeca em 0, como no back
  tamanhoPagina = 10;
  readonly ordenacao = new Ordenacao('nome');
  private filtroAplicado?: string; // o filtro da ultima busca (nao o que esta sendo digitado)

  carregando = false;
  salvando = false;
  buscandoCep = false;
  formVisivel = false;
  clienteEmEdicao: Cliente | null = null;

  // Publico para o template: @if (authService.isAdmin()) esconde os botoes de cadastro do USER
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  // Evita buscar de novo o mesmo CEP (ex.: ao abrir a edicao de um cliente ja cadastrado)
  private ultimoCepBuscado = '';

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly clienteService: ClienteService,
    private readonly enderecoService: EnderecoService,
    private readonly alertService: AlertService
  ) {
    this.form = this.formBuilder.nonNullable.group({
      nome: ['', [Validators.required, Validators.maxLength(120)]],
      cpfCnpj: ['', Validators.maxLength(18)],
      telefone: ['', Validators.maxLength(20)],
      email: ['', Validators.email],
      cep: ['', Validators.pattern('\\d{5}-?\\d{3}')],
      logradouro: [''],
      bairro: [''],
      cidade: [''],
      uf: ['', Validators.pattern('[A-Za-z]{2}')]
    });

    // Busca o endereco sozinho quando o CEP fica completo (8 digitos)
    this.form.controls.cep.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((cep) => {
        const digitos = somenteDigitos(cep);
        if (digitos.length === 8 && digitos !== this.ultimoCepBuscado) {
          this.buscarCep();
        }
      });
  }

  ngOnInit(): void {
    this.carregar();
    // Abre/fecha o formulario conforme a URL (/clientes, /clientes/novo, /clientes/:id/editar)
    modoFormularioPelaUrl(this.route, this.router)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((modo) => this.aplicarModo(modo));
  }

  carregar(): void {
    this.carregando = true;
    const consulta = { page: this.paginaAtual, size: this.tamanhoPagina, sort: this.ordenacao.sort };
    this.clienteService.listar(this.filtroAplicado, consulta).subscribe({
      next: (pagina) => {
        // Pagina ficou vazia (ex.: excluiu o unico item da ultima pagina): volta para a ultima que existe
        if (pagina.content.length === 0 && this.paginaAtual > 0) {
          this.paginaAtual = Math.max(pagina.page.totalPages - 1, 0);
          this.carregar();
          return;
        }
        this.clientes = pagina.content;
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
  // Assim, /clientes/novo e /clientes/:id/editar passam pelo adminGuard.
  abrirNovo(): void {
    this.router.navigate(['/clientes', 'novo']);
  }

  abrirEdicao(cliente: Cliente): void {
    this.router.navigate(['/clientes', cliente.id, 'editar']);
  }

  fecharFormulario(): void {
    this.router.navigate(['/clientes']);
  }

  private aplicarModo(modo: ModoFormulario): void {
    if (modo === null) {
      this.esconderFormulario();
    } else if (modo.tipo === 'novo') {
      this.mostrarFormularioNovo();
    } else {
      // Busca o cliente pelo id da URL (funciona tambem se a pessoa colar o link)
      this.clienteService.buscarPorId(modo.id).subscribe({
        next: (cliente) => this.mostrarFormularioEdicao(cliente),
        error: () => this.fecharFormulario() // o interceptor ja avisa o erro (ex.: 404)
      });
    }
  }

  private mostrarFormularioNovo(): void {
    this.clienteEmEdicao = null;
    this.ultimoCepBuscado = '';
    this.form.reset();
    this.formVisivel = true;
  }

  private mostrarFormularioEdicao(cliente: Cliente): void {
    this.clienteEmEdicao = cliente;
    // O endereco salvo deve ser mantido: marca o CEP atual como ja buscado
    this.ultimoCepBuscado = somenteDigitos(cliente.cep);
    this.form.reset();
    this.form.patchValue({
      nome: cliente.nome,
      cpfCnpj: formatarCpfCnpj(cliente.cpfCnpj),
      telefone: formatarTelefone(cliente.telefone),
      email: cliente.email ?? '',
      cep: formatarCep(cliente.cep),
      logradouro: cliente.logradouro ?? '',
      bairro: cliente.bairro ?? '',
      cidade: cliente.cidade ?? '',
      uf: cliente.uf ?? ''
    });
    this.formVisivel = true;
  }

  private esconderFormulario(): void {
    this.formVisivel = false;
    this.clienteEmEdicao = null;
    this.form.reset();
  }

  buscarCep(): void {
    const cepControl = this.form.controls.cep;
    if (cepControl.invalid) {
      cepControl.markAsTouched();
      return;
    }

    this.ultimoCepBuscado = somenteDigitos(cepControl.value);
    this.buscandoCep = true;
    this.enderecoService.consultarCep(cepControl.value).subscribe({
      next: (endereco) => {
        this.form.patchValue({
          logradouro: endereco.logradouro,
          bairro: endereco.bairro,
          cidade: endereco.cidade,
          uf: endereco.uf
        });
        this.buscandoCep = false;
      },
      error: () => {
        // O interceptor global ja exibe o alerta de erro; os campos nao sao preenchidos
        this.buscandoCep = false;
      }
    });
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const valores = this.form.getRawValue();
    const request: ClienteRequest = { nome: valores.nome.trim() };
    this.preencherOpcional(valores.cpfCnpj, (valor) => request.cpfCnpj = valor);
    this.preencherOpcional(valores.telefone, (valor) => request.telefone = valor);
    this.preencherOpcional(valores.email, (valor) => request.email = valor);
    this.preencherOpcional(valores.cep, (valor) => request.cep = valor);
    this.preencherOpcional(valores.logradouro, (valor) => request.logradouro = valor);
    this.preencherOpcional(valores.bairro, (valor) => request.bairro = valor);
    this.preencherOpcional(valores.cidade, (valor) => request.cidade = valor);
    this.preencherOpcional(valores.uf.toUpperCase(), (valor) => request.uf = valor);

    const emEdicao = this.clienteEmEdicao;
    this.salvando = true;

    const operacao = emEdicao
      ? this.clienteService.atualizar(emEdicao.id, request)
      : this.clienteService.criar(request);

    operacao.subscribe({
      next: () => {
        this.salvando = false;
        this.alertService.sucesso(
          emEdicao ? 'Cliente atualizado' : 'Cliente criado',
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

  async excluir(cliente: Cliente): Promise<void> {
    const confirmado = await this.alertService.confirmar(
      'Excluir cliente',
      `Deseja realmente excluir "${cliente.nome}"?`
    );
    if (!confirmado) {
      return;
    }

    this.clienteService.excluir(cliente.id).subscribe({
      next: () => {
        this.alertService.sucesso('Cliente excluido', `"${cliente.nome}" foi removido.`);
        this.carregar();
      },
      error: () => {
        // O interceptor global ja exibe o alerta de erro
      }
    });
  }

  campoInvalido(campo: string): boolean {
    const control = this.form.get(campo);
    return !!control && control.invalid && control.touched;
  }

  temErro(campo: string, erro: string): boolean {
    return this.form.get(campo)?.hasError(erro) ?? false;
  }

  valorOuTraco(valor?: string): string {
    const texto = valor?.trim();
    return texto ? texto : '-';
  }

  // Mostra CPF/CNPJ e telefone com mascara na tabela, mesmo os cadastrados sem
  cpfCnpjFormatado(cliente: Cliente): string {
    return this.valorOuTraco(formatarCpfCnpj(cliente.cpfCnpj));
  }

  telefoneFormatado(cliente: Cliente): string {
    return this.valorOuTraco(formatarTelefone(cliente.telefone));
  }

  cidadeUf(cliente: Cliente): string {
    const cidade = cliente.cidade?.trim();
    const uf = cliente.uf?.trim();
    if (!cidade && !uf) {
      return '-';
    }
    return `${cidade || '-'}/${uf || '-'}`;
  }

  private preencherOpcional(valor: string, atribuir: (valor: string) => void): void {
    const texto = valor.trim();
    if (texto) {
      atribuir(texto);
    }
  }

  private filtroAtual(): string | undefined {
    const nome = this.filtroNome.value.trim();
    return nome ? nome : undefined;
  }
}
