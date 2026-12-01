import { DatePipe } from '@angular/common';
import { Component, HostListener } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { IconeComponent } from '../../shared/icone.component';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, DatePipe, IconeComponent],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss'
})
export class MainLayoutComponent {

  // Gaveta do menu no celular (no computador o menu fica sempre aberto)
  menuAberto = false;
  readonly hoje = new Date();

  constructor(private readonly authService: AuthService) {
  }

  // Quem esta logado, para mostrar no topo (vem da resposta do login)
  get nome(): string {
    return this.authService.nome ?? '';
  }

  get perfil(): string {
    return this.authService.isAdmin() ? 'ADMIN' : 'USER';
  }

  // Ate duas letras do nome para o "avatar" redondo (ex.: "Paulo Kushino" -> "PK")
  get iniciais(): string {
    const partes = this.nome.trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) {
      return '?';
    }
    const letras = partes.length === 1 ? partes[0].slice(0, 2) : partes[0][0] + partes[partes.length - 1][0];
    return letras.toUpperCase();
  }

  alternarMenu(): void {
    this.menuAberto = !this.menuAberto;
  }

  fecharMenu(): void {
    this.menuAberto = false;
  }

  // Esc fecha a gaveta do menu no celular
  @HostListener('document:keydown.escape')
  aoApertarEsc(): void {
    this.fecharMenu();
  }

  sair(): void {
    // O logout apaga a sessao e ja volta para a tela de login
    this.authService.logout();
  }
}
