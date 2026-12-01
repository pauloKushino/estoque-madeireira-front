import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { AlertService } from '../services/alert.service';

const URL_LOGIN = `${environment.apiUrl}/auth/login`;

// Coloca "Authorization: Bearer <token>" em toda requisicao para a nossa API.
// Se o back responder 401 (token ausente, invalido ou vencido), sai do sistema e volta ao login.
// Modelo: repositorio da aula (frota-locadora-aws).
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const alertService = inject(AlertService);
  const token = authService.token;

  // So manda o token para o nosso back (nunca para outro site) e nao manda no proprio login
  const ehNossaApi = req.url.startsWith(environment.apiUrl);
  const ehLogin = req.url === URL_LOGIN;

  if (token && ehNossaApi && !ehLogin) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(req).pipe(
    catchError((erro: HttpErrorResponse) => {
      // No login, 401 = senha errada: quem avisa e a propria tela de login
      if (erro.status === 401 && !ehLogin && authService.token) {
        // So avisa uma vez: depois do logout o token some e os proximos 401 passam direto
        authService.logout();
        alertService.erro('Sessao expirada', 'Faca login novamente para continuar.');
      }
      return throwError(() => erro);
    })
  );
};
