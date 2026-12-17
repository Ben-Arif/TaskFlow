import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { App } from './app';
import { Projects } from './services/projects';
import { AuthService } from './services/auth';
import { provideHttpClient } from '@angular/common/http';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideHttpClient(),
        {
          provide: Projects,
          useValue: {
            getAllProjects: () => of([]),
          },
        },
        {
          provide: AuthService,
          useValue: {
            getToken: () => null,
            login: () => of({ message: 'OK', access_token: 'test', user: { id: 1, email: 'test@test.com' } }),
            register: () => of({ message: 'OK', access_token: 'test', user: { id: 1, email: 'test@test.com' } }),
            logout: () => undefined,
          },
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Gérez vos projets.');
  });
});
