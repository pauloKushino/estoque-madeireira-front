import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AlertService } from '../services/alert.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const alertService = inject(AlertService);

  return next(req).pipe(
    catchError((erro: HttpErrorResponse) => {
      // 401 nao e tratado aqui, para nao mostrar dois avisos:
      // no login quem avisa e a tela de login; nas outras telas, o authInterceptor (sessao expirada)
      if (erro.status === 401) {
        return throwError(() => erro);
      }

      let titulo = 'Ops, algo deu errado';
      let mensagem: string;

      if (erro.status === 0) {
        // Backend fora do ar ou sem resposta de rede
        mensagem = 'Nao foi possivel conectar ao servidor. Verifique se a API esta no ar.';
      } else if (erro.status === 403) {
        // Logado, mas o perfil nao tem permissao (ex.: USER tentando excluir)
        titulo = 'Acesso negado';
        mensagem = 'Voce nao tem permissao para esta acao. So o administrador pode cadastrar, editar ou excluir.';
      } else {
        // O backend devolve ApiError { timestamp, status, error, message, path }
        mensagem = erro.error?.message ?? `Erro ${erro.status} ao processar a requisicao.`;
      }

      alertService.erro(titulo, mensagem);
      return throwError(() => erro);
    })
  );
};
