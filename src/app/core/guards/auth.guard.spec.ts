/// <reference types="jasmine" />

import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { salvarSessaoTeste } from '../../testing/sessao-teste';
import { AlertService } from '../services/alert.service';
import { adminGuard, authGuard } from './auth.guard';

describe('authGuard e adminGuard', () => {
  let router: Router;
  let alertas: jasmine.SpyObj<AlertService>;

  const rota = {} as ActivatedRouteSnapshot;
  const estado = {} as RouterStateSnapshot;

  const rodar = (guard: typeof authGuard) => TestBed.runInInjectionContext(() => guard(rota, estado));
  const url = (resultado: unknown) => router.serializeUrl(resultado as UrlTree);

  beforeEach(() => {
    localStorage.clear();
    alertas = jasmine.createSpyObj<AlertService>('AlertService', ['erro']);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([]), { provide: AlertService, useValue: alertas }]
    });
    router = TestBed.inject(Router);
  });

  afterEach(() => localStorage.clear());

  it('authGuard: sem login manda para /login', () => {
    expect(url(rodar(authGuard))).toBe('/login');
  });

  it('authGuard: token vencido manda para /login', () => {
    salvarSessaoTeste('ADMIN', Math.floor(Date.now() / 1000) - 60);
    expect(url(rodar(authGuard))).toBe('/login');
  });

  it('authGuard: USER logado entra', () => {
    salvarSessaoTeste('USER');
    expect(rodar(authGuard)).toBeTrue();
  });

  it('adminGuard: ADMIN entra', () => {
    salvarSessaoTeste('ADMIN');
    expect(rodar(adminGuard)).toBeTrue();
  });

  it('adminGuard: USER e barrado, vai para /inicio e recebe aviso', () => {
    salvarSessaoTeste('USER');
    expect(url(rodar(adminGuard))).toBe('/inicio');
    expect(alertas.erro).toHaveBeenCalledWith('Acesso negado', jasmine.any(String));
  });
});
