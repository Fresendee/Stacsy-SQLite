import Stripe from 'stripe';

let stripe = null;

export function initStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    console.warn('⚠️  STRIPE_SECRET_KEY não configurada. Pagamentos via Stripe desabilitados.');
    return null;
  }
  
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: '2023-10-16',
  });
  
  console.log('✅ Stripe inicializado com sucesso');
  return stripe;
}

export function getStripe() {
  return stripe;
}

/**
 * Cria uma sessão de checkout do Stripe
 * @param {Array} items - Itens do carrinho
 * @param {Object} customerInfo - Informações do cliente
 * @param {string} orderId - ID do pedido
 * @returns {Object} Sessão de checkout
 */
export async function createStripeCheckoutSession(items, customerInfo, orderId) {
  if (!stripe) {
    throw new Error('Stripe não está configurado');
  }

  const lineItems = items.map(item => ({
    price_data: {
      currency: 'brl',
      product_data: {
        name: item.name,
        description: item.description,
      },
      unit_amount: Math.round(item.price * 100), // Stripe usa centavos
    },
    quantity: item.quantity,
  }));

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: lineItems,
    mode: 'payment',
    customer_email: customerInfo.email,
    client_reference_id: orderId.toString(),
    metadata: {
      orderId: orderId.toString(),
      customerName: customerInfo.fullName,
    },
    success_url: `${process.env.SITE_URL}/success?session_id={CHECKOUT_SESSION_ID}&order_id=${orderId}`,
    cancel_url: `${process.env.SITE_URL}/cancel?order_id=${orderId}`,
  });

  return session;
}

/**
 * Verifica o status de um pagamento
 * @param {string} sessionId - ID da sessão do Stripe
 * @returns {Object} Status do pagamento
 */
export async function getStripePaymentStatus(sessionId) {
  if (!stripe) {
    throw new Error('Stripe não está configurado');
  }

  const session = await stripe.checkout.sessions.retrieve(sessionId);
  
  return {
    status: session.payment_status, // 'paid', 'unpaid', 'no_payment_required'
    amount: session.amount_total / 100,
    currency: session.currency,
    customerEmail: session.customer_email,
    orderId: session.client_reference_id,
  };
}

/**
 * Processa webhook do Stripe
 * @param {string} payload - Corpo da requisição
 * @param {string} signature - Assinatura do webhook
 * @returns {Object} Evento processado
 */
export function processStripeWebhook(payload, signature) {
  if (!stripe) {
    throw new Error('Stripe não está configurado');
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  
  if (!webhookSecret) {
    console.warn('⚠️  STRIPE_WEBHOOK_SECRET não configurado. Processando sem validação.');
    return JSON.parse(payload);
  }

  try {
    const event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    return event;
  } catch (err) {
    throw new Error(`Webhook Error: ${err.message}`);
  }
}

/**
 * Cria um reembolso
 * @param {string} paymentIntentId - ID do PaymentIntent
 * @param {number} amount - Valor a reembolsar (opcional, reembolsa tudo se não especificado)
 * @returns {Object} Reembolso criado
 */
export async function createStripeRefund(paymentIntentId, amount = null) {
  if (!stripe) {
    throw new Error('Stripe não está configurado');
  }

  const refundData = { payment_intent: paymentIntentId };
  
  if (amount) {
    refundData.amount = Math.round(amount * 100);
  }

  const refund = await stripe.refunds.create(refundData);
  
  return {
    id: refund.id,
    status: refund.status,
    amount: refund.amount / 100,
    currency: refund.currency,
  };
}
