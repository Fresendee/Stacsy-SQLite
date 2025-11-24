import jwt from 'jsonwebtoken';
import { findUserById } from './db-auth.js';

const JWT_SECRET = process.env.JWT_SECRET || 'stacsy_jwt_secret_key_2024_secure_production_key';

/**
 * Middleware para verificar o token JWT e autenticar o usuário.
 * O token é esperado no cookie 'token'.
 */
export const authenticateToken = async (req, res, next) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ error: 'Acesso negado. Token não fornecido.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Buscar usuário no banco de dados para garantir que ainda existe
    const user = await findUserById(decoded.userId);
    
    if (!user) {
        return res.status(403).json({ error: 'Token inválido ou usuário não encontrado.' });
    }

    // Anexar o usuário à requisição (sem a senha)
    req.user = user;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Token inválido.' });
  }
};
