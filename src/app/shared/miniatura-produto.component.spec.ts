import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { MiniaturaProdutoComponent } from './miniatura-produto.component';

describe('MiniaturaProdutoComponent', () => {
  let fixture: ComponentFixture<MiniaturaProdutoComponent>;
  let http: HttpTestingController;
  const urlImagem = `${environment.apiUrl}/produtos/1/imagem`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    // Nos testes nao queremos criar URLs blob de verdade: trocamos por versoes "espias"
    spyOn(URL, 'createObjectURL').and.returnValue('blob:teste');
    spyOn(URL, 'revokeObjectURL');
  });

  afterEach(() => http.verify());

  function montar(imagem: string | null): HTMLElement {
    fixture = TestBed.createComponent(MiniaturaProdutoComponent);
    fixture.componentRef.setInput('produtoId', 1);
    fixture.componentRef.setInput('imagem', imagem);
    fixture.componentRef.setInput('nome', 'Tabua');
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('produto sem imagem: mostra "Sem foto" e nao chama o back', () => {
    const el = montar(null);

    http.expectNone(urlImagem);
    expect(el.querySelector('img')).toBeNull();
    expect(el.textContent).toContain('Sem foto');
  });

  it('produto com imagem: baixa o Blob e mostra no <img>', () => {
    const el = montar('abc.png');

    http.expectOne(urlImagem).flush(new Blob(['png'], { type: 'image/png' }));
    fixture.detectChanges();

    const img = el.querySelector('img')!;
    expect(img.getAttribute('src')).toBe('blob:teste');
    expect(img.getAttribute('alt')).toBe('Foto de Tabua');
  });

  it('se o download falhar, mostra "Sem foto" (sem quebrar)', () => {
    const el = montar('abc.png');

    http.expectOne(urlImagem).flush(null, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(el.querySelector('img')).toBeNull();
    expect(el.textContent).toContain('Sem foto');
  });

  it('ao destruir, libera a URL blob da memoria', () => {
    montar('abc.png');
    http.expectOne(urlImagem).flush(new Blob(['png']));

    fixture.destroy();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:teste');
  });

  it('quando a imagem muda (foto trocada), baixa de novo e libera a antiga', () => {
    montar('antiga.png');
    http.expectOne(urlImagem).flush(new Blob(['1']));

    fixture.componentRef.setInput('imagem', 'nova.png');
    fixture.detectChanges();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:teste');
    http.expectOne(urlImagem).flush(new Blob(['2']));
  });
});
