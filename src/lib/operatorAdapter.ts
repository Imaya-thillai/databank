/**
 * Single replaceable Operator API contract.
 * Swap MockOperatorAdapter with an authorised live operator client during a pilot.
 */

export type FaultMode = 'ok' | 'fail' | 'timeout' | 'duplicate' | 'missing_link';

export interface DailyUsageResponse {
  simId: string;
  date: string;
  usedMb: number;
  source: 'operator_record' | 'missing_link';
}

export interface RedemptionRequest {
  txId: string;
  simId: string;
  amountMb: number;
}

export interface RedemptionResponse {
  status: 'confirmed' | 'failed' | 'timeout' | 'duplicate_ack';
  operatorAckId?: string;
  errorMessage?: string;
}

export interface OperatorAdapter {
  fetchDailyUsage(simId: string, date: string, fallbackEstimateMb?: number): DailyUsageResponse;
  confirmRedemption(req: RedemptionRequest): RedemptionResponse;
  getOperatorRedeemedTotalMb(simIds?: string[]): number;
}

/**
 * Deterministic mock operator API for local demos and automated fault testing.
 * Supports: ok | fail | timeout | duplicate | missing_link
 */
export class MockOperatorAdapter implements OperatorAdapter {
  private faultMode: FaultMode = 'ok';
  private confirmedByTx = new Map<string, { ackId: string; amountMb: number; simId: string }>();

  setFaultMode(mode: FaultMode): void {
    this.faultMode = mode;
  }

  getFaultMode(): FaultMode {
    return this.faultMode;
  }

  fetchDailyUsage(simId: string, date: string, fallbackEstimateMb = 1200): DailyUsageResponse {
    if (this.faultMode === 'missing_link') {
      return {
        simId,
        date,
        usedMb: fallbackEstimateMb,
        source: 'missing_link',
      };
    }
    return {
      simId,
      date,
      usedMb: fallbackEstimateMb,
      source: 'operator_record',
    };
  }

  confirmRedemption(req: RedemptionRequest): RedemptionResponse {
    // Idempotent duplicate check: if operator already confirmed this tx_id, return duplicate_ack
    const existing = this.confirmedByTx.get(req.txId);
    if (existing) {
      return {
        status: 'duplicate_ack',
        operatorAckId: existing.ackId,
      };
    }

    if (this.faultMode === 'missing_link') {
      return {
        status: 'failed',
        errorMessage: 'Operator link unavailable. Redemption paused until reconnected.',
      };
    }

    if (this.faultMode === 'fail') {
      return {
        status: 'failed',
        errorMessage: 'Operator rejected redemption request (simulated 503).',
      };
    }

    if (this.faultMode === 'timeout') {
      return {
        status: 'timeout',
        errorMessage: 'Operator API timed out before confirming (simulated).',
      };
    }

    const ackId = `ack-${req.txId.slice(-8)}`;
    this.confirmedByTx.set(req.txId, {
      ackId,
      amountMb: req.amountMb,
      simId: req.simId,
    });

    if (this.faultMode === 'duplicate') {
      // Simulate operator delivering a duplicate confirmation for the same tx_id
      return {
        status: 'duplicate_ack',
        operatorAckId: ackId,
      };
    }

    return {
      status: 'confirmed',
      operatorAckId: ackId,
    };
  }

  getOperatorRedeemedTotalMb(simIds?: string[]): number {
    let total = 0;
    for (const rec of this.confirmedByTx.values()) {
      if (!simIds || simIds.includes(rec.simId)) {
        total += rec.amountMb;
      }
    }
    return total;
  }

  seedConfirmedRecord(txId: string, simId: string, amountMb: number): void {
    this.confirmedByTx.set(txId, {
      ackId: `ack-${txId.slice(-8)}`,
      amountMb,
      simId,
    });
  }

  reset(): void {
    this.faultMode = 'ok';
    this.confirmedByTx.clear();
  }
}
