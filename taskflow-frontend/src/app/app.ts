// src/app/app.ts

import { Component, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';

import { Projects, Project } from './services/projects';
import { AuthService } from './services/auth';

interface PaginatedResponse {
  data: Project[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface AuthResponse {
  message: string;
  access_token?: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {

  private readonly apiUrl = 'http://localhost:3000/api';

  // Authentification
  authMode: 'login' | 'register' = 'login';
  authEmail = '';
  authPassword = '';
  authLoading = false;
  authMessage = '';
  authError = false;

  // Pagination
  currentPage = 1;
  pageSize = 5;
  totalPages = 0;
  totalProjectsCount = 0;

  // Projets
  projects = signal<Project[]>([]);
  errorMessage = signal('');
  loading = signal(false);

  // Ajout
  name = '';
  status = 'En cours';

  // Recherche et filtres
  searchText = '';
  selectedStatus = 'Tous';

  // Modification
  editingId: number | null = null;
  editName = '';
  editStatus = 'En cours';

  constructor(
    private projectsService: Projects,
    private http: HttpClient,
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    if (this.isAuthenticated()) {
      this.loadProjects();
    }
  }

  // Vérifier la connexion
  isAuthenticated(): boolean {
    return this.authService.isAuthenticated();
  }

  // Changer entre Login et Register
  setAuthMode(mode: 'login' | 'register'): void {
    this.authMode = mode;
    this.authMessage = '';
    this.authError = false;
    this.authPassword = '';
  }

  // Connexion ou inscription
  submitAuth(): void {
    const email = this.authEmail.trim();
    const password = this.authPassword;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.authError = true;
      this.authMessage = 'Veuillez saisir une adresse email valide.';
      return;
    }

    if (password.length < 8) {
      this.authError = true;
      this.authMessage =
        'Le mot de passe doit contenir au moins 8 caractères.';
      return;
    }

    this.authLoading = true;
    this.authMessage = '';
    this.authError = false;

    const request =
      this.authMode === 'login'
        ? this.authService.login(email, password)
        : this.authService.register(email, password);

    request.subscribe({
      next: (response: AuthResponse) => {
        this.authLoading = false;
        this.authPassword = '';

        if (this.authMode === 'register' && !response.access_token) {
          this.authMode = 'login';
          this.authMessage =
            'Compte créé. Connectez-vous avec vos identifiants.';
          return;
        }

        if (!this.authService.getToken()) {
          this.authError = true;
          this.authMessage =
            'Authentification réussie, mais aucun token reçu.';
          return;
        }

        this.authMessage = response.message || 'Connexion réussie.';
        this.currentPage = 1;
        this.loadProjects();
      },

      error: (error) => {
        console.error('Erreur authentification :', error);

        this.authLoading = false;
        this.authError = true;

        const message = error.error?.message;

        this.authMessage = Array.isArray(message)
          ? message.join(', ')
          : message || 'Erreur lors de l’authentification.';
      }
    });
  }

  // Déconnexion
  logout(): void {
    this.authService.logout();

    this.projects.set([]);
    this.totalProjectsCount = 0;
    this.totalPages = 0;
    this.currentPage = 1;

    this.authEmail = '';
    this.authPassword = '';
    this.authMode = 'login';
    this.authMessage = '';
    this.authError = false;
    this.errorMessage.set('');
  }

  // Charger les projets
  loadProjects(): void {
    const token = this.authService.getToken();

    if (!token) {
      this.projects.set([]);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    const url =
      `${this.apiUrl}/projects/paginated` +
      `?page=${this.currentPage}&limit=${this.pageSize}`;

    this.http.get<PaginatedResponse>(url, { headers }).subscribe({
      next: (response) => {
        this.projects.set(response.data);
        this.totalProjectsCount = response.total;
        this.totalPages = response.totalPages;
        this.currentPage = response.page;

        this.loading.set(false);
      },

      error: (error) => {
        console.error('Erreur chargement projets :', error);

        this.errorMessage.set(
          error.status === 401
            ? 'Session expirée. Veuillez vous reconnecter.'
            : 'Impossible de charger les projets.'
        );

        if (error.status === 401) {
          this.logout();
        }

        this.loading.set(false);
      }
    });
  }

  // Page précédente
  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadProjects();
    }
  }

  // Page suivante
  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadProjects();
    }
  }

  // Total des projets
  get totalProjects(): number {
    return this.totalProjectsCount;
  }

  // Statistiques
  get inProgressProjects(): number {
    return this.projects().filter(
      project => project.status === 'En cours'
    ).length;
  }

  get completedProjects(): number {
    return this.projects().filter(
      project => project.status === 'Terminé'
    ).length;
  }

  get pendingProjects(): number {
    return this.projects().filter(
      project => project.status === 'En attente'
    ).length;
  }

  // Recherche et filtre
  get filteredProjects(): Project[] {
    const search = this.searchText.trim().toLowerCase();

    return this.projects().filter(project => {
      const matchesName = project.name
        .toLowerCase()
        .includes(search);

      const matchesStatus =
        this.selectedStatus === 'Tous' ||
        project.status === this.selectedStatus;

      return matchesName && matchesStatus;
    });
  }

  // Ajouter un projet
  addProject(): void {
    if (!this.isAuthenticated()) {
      this.errorMessage.set('Veuillez vous connecter.');
      return;
    }

    if (!this.name.trim() || !this.status.trim()) {
      this.errorMessage.set('Veuillez remplir tous les champs.');
      return;
    }

    this.projectsService.createProject(
      this.name.trim(),
      this.status
    ).subscribe({
      next: () => {
        this.name = '';
        this.status = 'En cours';
        this.currentPage = 1;
        this.loadProjects();
      },

      error: (error) => {
        console.error(error);
        this.errorMessage.set(
          'Erreur lors de la création du projet.'
        );
      }
    });
  }

  // Commencer la modification
  startEdit(project: Project): void {
    this.editingId = project.id;
    this.editName = project.name;
    this.editStatus = project.status;
  }

  // Annuler la modification
  cancelEdit(): void {
    this.editingId = null;
    this.editName = '';
    this.editStatus = 'En cours';
  }

  // Enregistrer la modification
  saveEdit(): void {
    if (
      this.editingId === null ||
      !this.editName.trim() ||
      !this.editStatus.trim()
    ) {
      return;
    }

    this.projectsService.updateProject(this.editingId, {
      name: this.editName.trim(),
      status: this.editStatus
    }).subscribe({
      next: () => {
        this.cancelEdit();
        this.loadProjects();
      },

      error: (error) => {
        console.error(error);
        this.errorMessage.set(
          'Erreur lors de la modification du projet.'
        );
      }
    });
  }

  // Modification rapide
  editProject(project: Project): void {
    const newName = prompt(
      'Nouveau nom du projet :',
      project.name
    );

    if (newName === null || !newName.trim()) {
      return;
    }

    const newStatus = prompt(
      'Nouveau statut (En cours, Terminé, En attente) :',
      project.status
    );

    if (
      newStatus === null ||
      !['En cours', 'Terminé', 'En attente'].includes(newStatus.trim())
    ) {
      alert('Statut invalide.');
      return;
    }

    this.projectsService.updateProject(project.id, {
      name: newName.trim(),
      status: newStatus.trim()
    }).subscribe({
      next: () => this.loadProjects(),

      error: (error) => {
        console.error(error);
        this.errorMessage.set(
          'Erreur lors de la modification du projet.'
        );
      }
    });
  }

  // Supprimer un projet
  deleteProject(project: Project): void {
    const confirmed = confirm(
      `Voulez-vous supprimer le projet "${project.name}" ?`
    );

    if (!confirmed) {
      return;
    }

    this.projectsService.deleteProject(project.id).subscribe({
      next: () => {
        if (
          this.projects().length === 1 &&
          this.currentPage > 1
        ) {
          this.currentPage--;
        }

        this.loadProjects();
      },

      error: (error) => {
        console.error(error);
        this.errorMessage.set(
          'Erreur lors de la suppression du projet.'
        );
      }
    });
  }
}