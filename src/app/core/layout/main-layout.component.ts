import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MdbCollapseModule } from 'mdb-angular-ui-kit/collapse';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MdbCollapseModule],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss'
})
export class MainLayoutComponent {

  constructor(private readonly authService: AuthService) {
  }

  // Quem esta logado, para mostrar no menu (vem da resposta do login)
  get nome(): string {
    return this.authService.nome ?? '';
  }

  get perfil(): string {
    return this.authService.isAdmin() ? 'ADMIN' : 'USER';
  }

  sair(): void {
    // O logout apaga a sessao e ja volta para a tela de login
    this.authService.logout();
  }
}
