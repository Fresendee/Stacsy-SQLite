import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';

let client = null;

export function initMercadoPago() {
  if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
    console.warn('⚠️  MERCADOPAGO_ACCESS_TOKEN não configurado. Pagamentos via Mercado Pago desabilitados.');
    return null;
  }
  
  client = new MercadoPagoConfig({
    accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN,
  });
  
  console.log('✅ Mercado Pago inicializado com sucesso');
  return client;
}

export function getMercadoPagoClient() {
  return client;
}

/**
 * Cria uma preferência de pagamento do Mercado Pago
 * @param {Array} items - Itens do carrinho
 * @param {Object} customerInfo - Informações do cliente
 * @param {string} orderId - ID do pedido
 * @returns {Object} Preferência de pagamento
 */
export async function createMercadoPagoPreference(items, customerInfo, orderId) {
  if (!client) {
    throw new Error('Mercado Pago não está configurado');
  }

  const preference = new Preference(client);

  const preferenceData = {
    items: items.map(item => ({
      id: item.id.toString(),
      title: item.name,
      description: item.description,
      quantity: item.quantity,
      unit_price: parseFloat(item.price),
      currency_id: 'BRL',
    })),
    payer: {
      name: customerInfo.fullName,
      email: customerInfo.email,
      address: {
        street_name: customerInfo.address,
        zip_code: customerInfo.zipCode,
      },
    },
    external_reference: orderId.toString(),
    notification_url: `${process.env.SITE_URL}/api/webhooks/mercadopago`,
    back_urls: {
      success: `${process.env.SITE_URL}/success?order_id=${orderId}`,
      failure: `${process.env.SITE_URL}/cancel?order_id=${orderId}`,
      pending: `${process.env.SITE_URL}/pending?order_id=${orderId}`,
    },
    auto_return: 'approved',
    statement_descriptor: 'STACSY MARKETPLACE',
    payment_methods: {
      excluded_payment_types: [],
      installments: 12, // Até 12x
    },
  };

  const result = await preference.create({ body: preferenceData });
  
  return {
    id: result.id,
    init_point: result.init_point, // URL para redirecionar o cliente
    sandbox_init_point: result.sandbox_init_point,
  };
}

/**
 * Verifica o status de um pagamento
 * @param {string} paymentId - ID do pagamento
 * @returns {Object} Status do pagamento
 */
export async function getMercadoPagoPaymentStatus(paymentId) {
  if (!client) {
    throw new Error('Mercado Pago não está configurado');
  }

  const payment = new Payment(client);
  const result = await payment.get({ id: paymentId });
  
  return {
    status: result.status, // 'approved', 'pending', 'rejected', 'cancelled', 'refunded'
    statusDetail: result.status_detail,
    amount: result.transaction_amount,
    currency: result.currency_id,
    paymentMethod: result.payment_method_id,
    orderId: result.external_reference,
    payer: {
      email: result.payer?.email,
      name: result.payer?.first_name + ' ' + result.payer?.last_name,
    },
  };
}

/**
 * Processa notificação do Mercado Pago (webhook)
 * @param {Object} notification - Dados da notificação
 * @returns {Object} Informações do pagamento
 */
export async function processMercadoPagoNotification(notification) {
  if (!client) {
    throw new Error('Mercado Pago não está configurado');
  }

  // Mercado Pago envia diferentes tipos de notificação
  if (notification.type === 'payment') {
    const paymentId = notification.data?.id || notification.id;
    
    if (!paymentId) {
      throw new Error('ID do pagamento não encontrado na notificação');
    }

    return await getMercadoPagoPaymentStatus(paymentId);
  }

  return null;
}

/**
 * Cria um reembolso
 * @param {string} paymentId - ID do pagamento
 * @param {number} amount - Valor a reembolsar (opcional, reembolsa tudo se não especificado)
 * @returns {Object} Reembolso criado
 */
export async function createMercadoPagoRefund(paymentId, amount = null) {
  if (!client) {
    throw new Error('Mercado Pago não está configurado');
  }

  const payment = new Payment(client);
  
  // Mercado Pago usa o endpoint de refund do Payment
  const refundData = amount ? { amount } : {};
  
  const result = await payment.refund({ id: paymentId, body: refundData });
  
  return {
    id: result.id,
    status: result.status,
    amount: result.amount || result.transaction_amount,
    paymentId: result.payment_id,
  };
}
