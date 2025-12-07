import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, tap, throwError, BehaviorSubject } from 'rxjs';
import { environment } from '../../environments/environment';

export interface CreditBalance {
  tier: 'free' | 'paid';
  freeRequestsUsedToday: number;
  freeRequestsLimit: number;
  creditLimit: number;
  usedCredits: number;
  remainingCredits: number;
  hasApiKey: boolean;
}

export interface PricingInfo {
  currency: string;
  models: ModelPricing[];
  packages: CreditPackage[];
}

export interface ModelPricing {
  id: string;
  name: string;
  inputCostPer1M: number;
  outputCostPer1M: number;
  tier: 'free' | 'paid';
}

export interface CreditPackage {
  amount: number;
  description: string;
  popular: boolean;
}

export interface PurchaseResult {
  success: boolean;
  message: string;
  newCreditLimit: number;
  tier: string;
}

@Injectable({
  providedIn: 'root',
})
export class CreditsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/credits`;

  // Signals for reactive state
  private readonly _balance = signal<CreditBalance | null>(null);
  private readonly _pricing = signal<PricingInfo | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  // Public readonly signals
  readonly balance = this._balance.asReadonly();
  readonly pricing = this._pricing.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  // Computed signals
  readonly canMakeRequest = computed(() => {
    const bal = this._balance();
    if (!bal) return true; // Assume yes if not loaded

    if (bal.tier === 'paid') {
      return bal.remainingCredits > 0;
    }
    return bal.freeRequestsUsedToday < bal.freeRequestsLimit;
  });

  readonly usagePercentage = computed(() => {
    const bal = this._balance();
    if (!bal) return 0;

    if (bal.tier === 'paid') {
      if (bal.creditLimit === 0) return 0;
      return (bal.usedCredits / bal.creditLimit) * 100;
    }
    return (bal.freeRequestsUsedToday / bal.freeRequestsLimit) * 100;
  });

  // Subject for credit exhausted events
  private readonly creditExhausted$ = new BehaviorSubject<boolean>(false);
  readonly onCreditExhausted = this.creditExhausted$.asObservable();

  /**
   * Fetch current credit balance
   */
  fetchBalance(): Observable<CreditBalance> {
    this._loading.set(true);
    this._error.set(null);

    return this.http.get<CreditBalance>(this.apiUrl).pipe(
      tap((balance) => {
        this._balance.set(balance);
        this._loading.set(false);
      }),
      catchError((error: HttpErrorResponse) => {
        this._loading.set(false);
        this._error.set('Failed to fetch credit balance');
        return throwError(() => error);
      }),
    );
  }

  /**
   * Fetch pricing information
   */
  fetchPricing(): Observable<PricingInfo> {
    return this.http.get<PricingInfo>(`${this.apiUrl}/pricing`).pipe(
      tap((pricing) => this._pricing.set(pricing)),
    );
  }

  /**
   * Purchase credits
   */
  purchaseCredits(amount: number): Observable<PurchaseResult> {
    this._loading.set(true);

    return this.http.post<PurchaseResult>(`${this.apiUrl}/purchase`, { amount }).pipe(
      tap((result) => {
        this._loading.set(false);
        // Refresh balance after purchase
        this.fetchBalance().subscribe();
      }),
      catchError((error: HttpErrorResponse) => {
        this._loading.set(false);
        this._error.set('Failed to purchase credits');
        return throwError(() => error);
      }),
    );
  }

  /**
   * Simulate payment (for testing)
   */
  simulatePayment(amount: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/simulate-payment`, {
      amount,
      paymentMethod: 'test',
    }).pipe(
      tap(() => this.fetchBalance().subscribe()),
    );
  }

  /**
   * Handle credit exhaustion error from API
   */
  handleCreditError(error: HttpErrorResponse): void {
    if (error.status === 402) {
      this.creditExhausted$.next(true);
      this._error.set(error.error?.message || 'Credits exhausted');
    }
  }

  /**
   * Clear credit exhaustion state
   */
  clearCreditExhausted(): void {
    this.creditExhausted$.next(false);
  }

  /**
   * Check if error is a credit exhaustion error
   */
  isCreditError(error: HttpErrorResponse): boolean {
    return error.status === 402;
  }
}
