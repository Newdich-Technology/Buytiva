import type { PaymentGateway } from '../../interfaces/payments/paymentGateway.interface.js';
import type { PaymentRepository } from '../../interfaces/payments/paymentRepository.interface.js';
import { createPaymentCheckoutCommand } from '../../services/payments/commands/createPaymentCheckout.command.js';

export class PaymentController {
  constructor(private readonly repository: PaymentRepository, private readonly gateway: PaymentGateway) {}

  createCheckout(customerId: string, orderId: string) {
    return createPaymentCheckoutCommand(this.repository, this.gateway, customerId, orderId);
  }
}