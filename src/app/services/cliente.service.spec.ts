import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Cliente } from '../models/cliente.model';
import { Pagina } from '../models/pagina.model';
import { ClienteService } from './cliente.service';

describe('ClienteService', () => {
  let service: ClienteService;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/clientes`;

  const pagina: Pagina<Cliente> = {
    content: [{ id: 1, nome: 'Maria' }],
    page: { size: 10, number: 0, totalElements: 1, totalPages: 1 }
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ClienteService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sem parametros chama GET /clientes sem query string e devolve a pagina', () => {
    let resposta: Pagina<Cliente> | undefined;
    service.listar().subscribe((p) => (resposta = p));

    const req = http.expectOne(url);
    expect(req.request.params.keys()).toEqual([]);
    req.flush(pagina);

    expect(resposta?.content.length).toBe(1);
    expect(resposta?.page.totalElements).toBe(1);
  });

  it('combina o filtro por nome com a paginacao', () => {
    service.listar('maria', { page: 1, size: 20, sort: 'cidade,asc' }).subscribe();

    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.get('nome')).toBe('maria');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('size')).toBe('20');
    expect(req.request.params.get('sort')).toBe('cidade,asc');
    req.flush(pagina);
  });
});
