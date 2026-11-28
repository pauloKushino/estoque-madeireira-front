import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ConsultaPagina, Pagina } from '../models/pagina.model';
import { paramsDaConsulta } from '../shared/paginacao';
import { EstoqueResponse, Produto, ProdutoRequest } from '../models/produto.model';

@Injectable({ providedIn: 'root' })
export class ProdutoService {

  private readonly baseUrl = `${environment.apiUrl}/produtos`;

  constructor(private readonly http: HttpClient) {
  }

  // Devolve uma pagina (padrao do back: 10 itens, ordenado por nome)
  listar(nome?: string, consulta?: ConsultaPagina): Observable<Pagina<Produto>> {
    return this.http.get<Pagina<Produto>>(this.baseUrl, { params: paramsDaConsulta(consulta, nome) });
  }

  buscarPorId(id: number): Observable<Produto> {
    return this.http.get<Produto>(`${this.baseUrl}/${id}`);
  }

  criar(request: ProdutoRequest): Observable<Produto> {
    return this.http.post<Produto>(this.baseUrl, request);
  }

  atualizar(id: number, request: ProdutoRequest): Observable<Produto> {
    return this.http.put<Produto>(`${this.baseUrl}/${id}`, request);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  consultarEstoque(id: number): Observable<EstoqueResponse> {
    return this.http.get<EstoqueResponse>(`${this.baseUrl}/${id}/estoque`);
  }
}
