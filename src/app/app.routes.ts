import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/guards/auth.guard';
import { MainLayoutComponent } from './core/layout/main-layout.component';
import { LoginComponent } from './auth/login/login.component';
import { InicioComponent } from './inicio/inicio.component';
import { ProdutosComponent } from './produtos/produtos.component';
import { ClientesComponent } from './clientes/clientes.component';
import { VendasComponent } from './vendas/vendas.component';

export const routes: Routes = [
  // Login fica FORA do layout principal
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'inicio', pathMatch: 'full' },
      { path: 'inicio', component: InicioComponent },
      // Cadastro (novo/editar) abre o formulario na mesma tela, mas so para ADMIN (adminGuard)
      {
        path: 'produtos',
        component: ProdutosComponent,
        children: [
          { path: 'novo', canActivate: [adminGuard], children: [] },
          { path: ':id/editar', canActivate: [adminGuard], children: [] }
        ]
      },
      {
        path: 'clientes',
        component: ClientesComponent,
        children: [
          { path: 'novo', canActivate: [adminGuard], children: [] },
          { path: ':id/editar', canActivate: [adminGuard], children: [] }
        ]
      },
      { path: 'vendas', component: VendasComponent }
    ]
  },
  { path: '**', redirectTo: '' }
];
