import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Job } from '../models/job.model';

export interface JobSubmission {
  team: string;
  gpus: number;
  estimated_minutes: number;
  priority: 'low' | 'normal' | 'high';
}

@Injectable({ providedIn: 'root' })
export class JobService {
  private http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/jobs`;

  getJobs(): Observable<Job[]> {
    return this.http.get<Job[]>(this.url);
  }

  submitJob(payload: JobSubmission): Observable<Job> {
    const key = `ui-${payload.team}-${Date.now()}`;
    const headers = new HttpHeaders({ 'Idempotency-Key': key });
    return this.http.post<Job>(this.url, payload, { headers });
  }

  cancelJob(jobId: string): Observable<Job> {
    return this.http.post<Job>(`${this.url}/${encodeURIComponent(jobId)}/cancel`, {});
  }
}