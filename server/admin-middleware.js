import { findUserById } from './db-auth.js';

/**
 * Middleware para verificar se o usuário é administrador.
 * Deve ser usado após o middleware authenticateToken.
 */
export async function requireAdmin(req, res, next) {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: 'Autenticação necessária.' });
    }

    // Buscar usuário completo para verificar se é admin
    const user = await findUserById(req.user.id);
    
    if (!user) {
      return res.status(401).json({ error: 'Usuário não encontrado.' });
    }

    if (!user.is_admin) {
      return res.status(403).json({ error: 'Acesso negado. Permissões de administrador necessárias.' });
    }

    // Adicionar informação de admin ao request
    req.isAdmin = true;
    next();
  } catch (err) {
    console.error('Erro no middleware de admin:', err);
    res.status(500).json({ error: 'Erro ao verificar permissões.' });
  }
}
