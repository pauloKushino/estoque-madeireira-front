import { Component, effect, inject, input, signal } from '@angular/core';
import { ProdutoService } from '../services/produto.service';
import { IconeComponent } from './icone.component';

// Quadradinho com a foto do produto (PIC-32), usado na tabela e no formulario.
//
// Por que nao um simples <img [src]="'http://.../produtos/1/imagem'">?
// Porque essa rota exige token e o <img> nao manda o cabecalho Authorization.
// Entao: 1) baixamos a imagem como Blob pelo HttpClient (que manda o token);
//        2) URL.createObjectURL(blob) gera uma URL local "blob:http://localhost:4200/..."
//           que o <img> consegue exibir;
//        3) quando a miniatura some ou troca de imagem, URL.revokeObjectURL libera a memoria.
@Component({
  selector: 'app-miniatura-produto',
  imports: [IconeComponent],
  template: `
    @if (url(); as src) {
      <img [src]="src" [alt]="'Foto de ' + nome()" class="miniatura" [style.width.px]="tamanho()" [style.height.px]="tamanho()" />
    } @else {
      <div class="miniatura miniatura-vazia" [class.carregando]="carregando()"
           [style.width.px]="tamanho()" [style.height.px]="tamanho()"
           [attr.aria-label]="'Sem foto de ' + nome()" role="img">
        <!-- Icone de imagem no lugar da foto; o texto fica so para leitor de tela -->
        <app-icone nome="imagem" [tamanho]="tamanho() >= 72 ? 28 : 18" [espessura]="1.75" />
        <span class="sr-only">{{ carregando() ? 'Carregando…' : 'Sem foto' }}</span>
      </div>
    }
  `,
  styles: `
    .miniatura {
      display: block;
      object-fit: cover; /* preenche o quadrado sem distorcer (corta as sobras) */
      border-radius: var(--raio-sm);
      border: 1px solid var(--c-borda);
      background-color: var(--c-superficie);
    }
    .miniatura-vazia {
      display: flex;
      align-items: center;
      justify-content: center;
      color: #8a938e;
      background-color: var(--c-superficie-2);
    }
    .carregando {
      animation: pulsar 1.2s ease-in-out infinite;
    }
    @keyframes pulsar {
      50% { opacity: 0.5; }
    }
  `
})
export class MiniaturaProdutoComponent {

  readonly produtoId = input.required<number>();
  // Nome do arquivo (Produto.imagem). Serve de "versao": quando a imagem e trocada o back gera
  // outro nome, o effect abaixo roda de novo e baixa a foto nova. null = produto sem foto.
  readonly imagem = input<string | null | undefined>(null);
  readonly nome = input('');
  readonly tamanho = input(48); // lado do quadrado, em pixels

  protected readonly url = signal<string | null>(null);
  protected readonly carregando = signal(false);

  private readonly produtoService = inject(ProdutoService);

  constructor() {
    // effect: roda agora e de novo sempre que um signal lido aqui dentro mudar (produtoId ou imagem).
    // onCleanup roda antes da proxima execucao e quando o componente e destruido.
    effect((onCleanup) => {
      const id = this.produtoId();
      const imagem = this.imagem();
      this.url.set(null);
      if (!imagem) {
        return; // sem foto: nem chama o back
      }

      this.carregando.set(true);
      let urlLocal: string | null = null;
      const inscricao = this.produtoService.buscarImagem(id).subscribe({
        next: (blob) => {
          urlLocal = URL.createObjectURL(blob);
          this.url.set(urlLocal);
          this.carregando.set(false);
        },
        // Arquivo sumiu no servidor, rede caiu etc.: fica o quadrado "Sem foto", sem alerta
        error: () => this.carregando.set(false)
      });

      onCleanup(() => {
        inscricao.unsubscribe(); // cancela o download se ainda estiver em andamento
        if (urlLocal) {
          URL.revokeObjectURL(urlLocal);
        }
      });
    });
  }
}
