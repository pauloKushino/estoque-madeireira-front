import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Pagina } from '../models/pagina.model';
import { Produto } from '../models/produto.model';
import { ProdutoService } from './produto.service';

describe('ProdutoService', () => {
  let service: ProdutoService;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/produtos`;

  const pagina: Pagina<Produto> = {
    content: [{ id: 1, nome: 'Tabua de Pinus', unidadeMedida: 'UNIDADE', quantidadeEstoque: 5, precoUnitario: 10 }],
    page: { size: 10, number: 0, totalElements: 1, totalPages: 1 }
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ProdutoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sem parametros chama GET /produtos sem query string e devolve a pagina', () => {
    let resposta: Pagina<Produto> | undefined;
    service.listar().subscribe((p) => (resposta = p));

    const req = http.expectOne(url);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys()).toEqual([]);
    req.flush(pagina);

    expect(resposta).toEqual(pagina);
  });

  it('manda nome, page, size e sort na URL', () => {
    service.listar('pinus', { page: 2, size: 5, sort: 'precoUnitario,desc' }).subscribe();

    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.get('nome')).toBe('pinus');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('5');
    expect(req.request.params.get('sort')).toBe('precoUnitario,desc');
    req.flush(pagina);
  });

  it('manda page=0 (a primeira pagina tambem vai na URL)', () => {
    service.listar(undefined, { page: 0 }).subscribe();

    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.has('nome')).toBeFalse();
    req.flush(pagina);
  });
});
