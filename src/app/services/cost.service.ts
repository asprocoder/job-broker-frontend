import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CostReport } from '../models/cost.model';

@Injectable({ providedIn: 'root' })
export class CostService {
  private http = inject(HttpClient);

  getCosts(): Observable<CostReport> {
    return this.http.get<CostReport>(`${environment.apiUrl}/costs`);
  }
}