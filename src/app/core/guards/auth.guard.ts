import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

// So entra quem esta logado com um token ainda valido
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLogado()) {
    return true;
  }

  return router.createUrlTree(['/login']);
};
