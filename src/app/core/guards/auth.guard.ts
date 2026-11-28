import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { AlertService } from '../services/alert.service';

// So entra quem esta logado com um token ainda valido
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLogado()) {
    return true;
  }

  return router.createUrlTree(['/login']);
};

// So entra ADMIN (telas de cadastro). USER que digitar a URL e mandado para o inicio.
export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAdmin()) {
    return true;
  }

  inject(AlertService).erro('Acesso negado', 'So o administrador pode cadastrar, editar ou excluir.');
  return router.createUrlTree(['/inicio']);
};
