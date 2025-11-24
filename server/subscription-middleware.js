import { hasActiveSubscription } from './db-subscriptions.js';

/**
 * Middleware para verificar se o usuário tem assinatura ativa.
 * Deve ser usado após o middleware authenticateToken.
 */
export async function requireActiveSubscription(req, res, next) {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ 
        error: 'Autenticação necessária.',
        requiresSubscription: true 
      });
    }

    const hasSubscription = await hasActiveSubscription(req.user.id);
    
    if (!hasSubscription) {
      return res.status(403).json({ 
        error: 'Assinatura ativa necessária para acessar este recurso.',
        requiresSubscription: true,
        subscriptionExpired: true
      });
    }

    next();
  } catch (err) {
    console.error('Erro no middleware de assinatura:', err);
    res.status(500).json({ error: 'Erro ao verificar assinatura.' });
  }
}
