import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ConsultaPagina, Pagina } from '../models/pagina.model';
import { paramsDaConsulta } from '../shared/paginacao';
import { Venda, VendaRequest } from '../models/venda.model';

@Injectable({ providedIn: 'root' })
export class VendaService {

  private readonly baseUrl = `${environment.apiUrl}/vendas`;

  constructor(private readonly http: HttpClient) {
  }

  // Devolve uma pagina (padrao do back: 10 itens, das mais recentes para as mais antigas)
  listar(consulta?: ConsultaPagina): Observable<Pagina<Venda>> {
    return this.http.get<Pagina<Venda>>(this.baseUrl, { params: paramsDaConsulta(consulta) });
  }

  buscarPorId(id: number): Observable<Venda> {
    return this.http.get<Venda>(`${this.baseUrl}/${id}`);
  }

  criar(request: VendaRequest): Observable<Venda> {
    return this.http.post<Venda>(this.baseUrl, request);
  }
}
