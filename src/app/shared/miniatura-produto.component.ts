import { Component, effect, inject, input, signal } from '@angular/core';
import { ProdutoService } from '../services/produto.service';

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
  template: `
    @if (url(); as src) {
      <img [src]="src" [alt]="'Foto de ' + nome()" class="miniatura" [style.width.px]="tamanho()" [style.height.px]="tamanho()" />
    } @else {
      <div class="miniatura miniatura-vazia" [style.width.px]="tamanho()" [style.height.px]="tamanho()"
           [attr.aria-label]="'Sem foto de ' + nome()" role="img">
        {{ carregando() ? '…' : 'Sem foto' }}
      </div>
    }
  `,
  styles: `
    .miniatura {
      object-fit: cover; /* preenche o quadrado sem distorcer (corta as sobras) */
      border-radius: 0.375rem;
      border: 1px solid var(--mdb-border-color);
      background-color: #fff;
    }
    .miniatura-vazia {
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      font-size: 0.65rem;
      line-height: 1.1;
      color: var(--mdb-secondary-color, #6c757d);
      background-color: var(--madeira-fundo);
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
