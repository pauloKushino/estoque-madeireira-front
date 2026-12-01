import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { salvarSessaoTeste } from '../../testing/sessao-teste';
import { AlertService } from '../services/alert.service';
import { authInterceptor } from './auth.interceptor';
import { errorInterceptor } from './error.interceptor';

describe('authInterceptor + errorInterceptor', () => {
  let http: HttpClient;
  let controle: HttpTestingController;
  let alertas: jasmine.SpyObj<AlertService>;
  let authService: AuthService;

  const url = `${environment.apiUrl}/produtos`;

  beforeEach(() => {
    localStorage.clear();
    alertas = jasmine.createSpyObj<AlertService>('AlertService', ['erro', 'sucesso', 'confirmar']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AlertService, useValue: alertas }
      ]
    });
    http = TestBed.inject(HttpClient);
    controle = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
  });

  afterEach(() => {
    controle.verify();
    localStorage.clear();
  });

  it('manda Authorization: Bearer quando ha sessao', () => {
    salvarSessaoTeste('ADMIN');
    http.get(url).subscribe();

    const req = controle.expectOne(url);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${authService.token}`);
    req.flush([]);
  });

  it('nao manda token no proprio login', () => {
    salvarSessaoTeste('ADMIN');
    http.post(`${environment.apiUrl}/auth/login`, {}).subscribe();

    const req = controle.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('nao manda token para outro site', () => {
    salvarSessaoTeste('ADMIN');
    http.get('https://viacep.com.br/ws/01001000/json/').subscribe();

    const req = controle.expectOne('https://viacep.com.br/ws/01001000/json/');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('401 numa tela: faz logout e avisa uma vez so', () => {
    salvarSessaoTeste('ADMIN');
    const logout = spyOn(authService, 'logout').and.callThrough();

    http.get(url).subscribe({ error: () => undefined });
    controle.expectOne(url).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(logout).toHaveBeenCalledTimes(1);
    expect(alertas.erro).toHaveBeenCalledTimes(1);
    expect(alertas.erro).toHaveBeenCalledWith('Sessao expirada', jasmine.any(String));
  });

  it('401 no login: nao faz logout nem mostra aviso (a tela de login avisa)', () => {
    const logout = spyOn(authService, 'logout');

    http.post(`${environment.apiUrl}/auth/login`, {}).subscribe({ error: () => undefined });
    controle.expectOne(`${environment.apiUrl}/auth/login`).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(logout).not.toHaveBeenCalled();
    expect(alertas.erro).not.toHaveBeenCalled();
  });

  it('403: mostra aviso de acesso negado e continua logado', () => {
    salvarSessaoTeste('USER');
    const logout = spyOn(authService, 'logout');

    http.delete(`${url}/1`).subscribe({ error: () => undefined });
    controle.expectOne(`${url}/1`).flush({}, { status: 403, statusText: 'Forbidden' });

    expect(logout).not.toHaveBeenCalled();
    expect(alertas.erro).toHaveBeenCalledWith('Acesso negado', jasmine.stringContaining('permissao'));
  });
});
