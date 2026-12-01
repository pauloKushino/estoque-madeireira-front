import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../../environments/environment';
import { salvarSessaoTeste, sessaoTeste } from '../testing/sessao-teste';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('faz POST /auth/login e guarda a sessao', () => {
    const resposta = sessaoTeste('ADMIN');

    service.login('admin', 'admin123').subscribe();

    const req = http.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ username: 'admin', senha: 'admin123' });
    req.flush(resposta);

    expect(service.token).toBe(resposta.token);
    expect(service.nome).toBe('Administrador');
    expect(service.isLogado()).toBeTrue();
    expect(service.isAdmin()).toBeTrue();
  });

  it('sem sessao nao esta logado', () => {
    expect(service.isLogado()).toBeFalse();
    expect(service.isAdmin()).toBeFalse();
  });

  it('token vencido nao conta como logado', () => {
    salvarSessaoTeste('ADMIN', Math.floor(Date.now() / 1000) - 60);
    expect(service.isLogado()).toBeFalse();
    expect(service.isAdmin()).toBeFalse();
  });

  it('token quebrado nao conta como logado', () => {
    localStorage.setItem('estoque_madeireira_sessao', JSON.stringify({ token: 'nao-e-jwt', role: 'ADMIN' }));
    expect(service.isLogado()).toBeFalse();
  });

  it('USER esta logado mas nao e admin', () => {
    salvarSessaoTeste('USER');
    expect(service.isLogado()).toBeTrue();
    expect(service.isAdmin()).toBeFalse();
  });

  it('logout apaga a sessao e volta ao login', () => {
    salvarSessaoTeste('ADMIN');
    const navegar = spyOn(router, 'navigate').and.resolveTo(true);

    service.logout();

    expect(service.token).toBeNull();
    expect(navegar).toHaveBeenCalledWith(['/login']);
  });
});
