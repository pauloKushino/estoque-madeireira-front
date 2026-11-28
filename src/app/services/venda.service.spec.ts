import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Pagina } from '../models/pagina.model';
import { Venda } from '../models/venda.model';
import { VendaService } from './venda.service';

describe('VendaService', () => {
  let service: VendaService;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/vendas`;

  const pagina: Pagina<Venda> = {
    content: [{ id: 7, clienteId: 1, dataVenda: '2026-11-28T10:00:00', valorTotal: 50, itens: [] }],
    page: { size: 5, number: 0, totalElements: 12, totalPages: 3 }
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(VendaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sem parametros chama GET /vendas sem query string', () => {
    service.listar().subscribe();

    const req = http.expectOne(url);
    expect(req.request.params.keys()).toEqual([]);
    req.flush(pagina);
  });

  it('size=5 traz so a pagina pedida (ultimas vendas da tela inicial)', () => {
    let resposta: Pagina<Venda> | undefined;
    service.listar({ size: 5 }).subscribe((p) => (resposta = p));

    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.get('size')).toBe('5');
    expect(req.request.params.has('page')).toBeFalse();
    req.flush(pagina);

    expect(resposta?.page.totalElements).toBe(12);
  });
});
