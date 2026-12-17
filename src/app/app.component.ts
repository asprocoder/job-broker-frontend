import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, Subscription, timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { Job, } from './models/job.model';
import { BrokerNode } from './models/node.model';
import { CostReport } from './models/cost.model';
import { JobService } from './services/job.service';
import { NodeService } from './services/node.service';
import { CostService } from './services/cost.service';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, CurrencyPipe, DatePipe],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private jobsApi = inject(JobService);
  private nodesApi = inject(NodeService);
  private costsApi = inject(CostService);
  private polling?: Subscription;

  jobs: Job[] = [];
  nodes: BrokerNode[] = [];
  costs: CostReport = { teams: [], total_infrastructure_cost: 0 };
  loading = true;
  submitting = false;
  error = '';
  lastUpdated?: Date;

  jobForm = this.fb.nonNullable.group({
    team: ['', [Validators.required, Validators.maxLength(100)]],
    gpus: [1, [Validators.required, Validators.pattern(/^(1|2|4|8)$/)]],
    estimated_minutes: [30, [Validators.required, Validators.min(1)]],
    priority: ['normal' as 'low' | 'normal' | 'high', Validators.required]
  });

  ngOnInit(): void {
    this.refresh();
    this.polling = timer(environment.refreshIntervalMs, environment.refreshIntervalMs)
      .subscribe(() => this.refresh());
  }

  ngOnDestroy(): void {
    this.polling?.unsubscribe();
  }

  refresh(): void {
    forkJoin({
      jobs: this.jobsApi.getJobs(),
      nodes: this.nodesApi.getNodes(),
      costs: this.costsApi.getCosts()
    }).subscribe({
      next: (data) => {
        this.jobs = data.jobs;
        this.nodes = data.nodes;
        this.costs = data.costs;
        this.loading = false;
        this.error = '';
        this.lastUpdated = new Date();
      },
      error: (err: unknown) => {
        this.loading = false;
        this.error = 'Could not load dashboard data. Check that FastAPI is running and its CORS/API routes are configured.';
        console.error(err);
      }
    });
  }

  submitJob(): void {
    if (this.jobForm.invalid || this.submitting) {
      this.jobForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.jobsApi.submitJob(this.jobForm.getRawValue()).subscribe({
      next: () => {
        this.submitting = false;
        this.jobForm.reset({
          team: '',
          gpus: 1,
          estimated_minutes: 30,
          priority: 'normal'
        });
        this.refresh();
      },
      error: (err: unknown) => {
        this.submitting = false;
        this.error = 'Job submission failed. Verify the request and backend logs.';
        console.error(err);
      }
    });
  }

  cancelJob(job: Job): void {
    const id = job.id || job.job_id;
    if (!id || job.status === 'succeeded' || job.status === 'failed' || job.status === 'cancelled') return;

    this.jobsApi.cancelJob(id).subscribe({
      next: () => this.refresh(),
      error: (err: unknown) => {
        this.error = 'Could not cancel this job.';
        console.error(err);
      }
    });
  }

  get runningNodes(): number {
    return this.nodes.filter(node =>
      ['ready', 'running'].includes(node.status.toLowerCase())
    ).length;
  }

  get queuedJobs(): number {
    return this.jobs.filter(job => job.status.toLowerCase() === 'queued').length;
  }

  jobId(job: Job): string {
    return job.id || job.job_id || '—';
  }

  trackByJob(_index: number, job: Job): string {
    return this.jobId(job);
  }

  trackByNode(_index: number, node: BrokerNode): string {
    return node.id;
  }

  costWidth(cost: number): number {
    const max = Math.max(...this.costs.teams.map(item => item.infrastructure_cost), 1);
    return Math.max(3, (cost / max) * 100);
  }
}