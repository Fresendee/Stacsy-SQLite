/**
 * Rotas de gerenciamento de assinaturas
 * Este arquivo contém todas as rotas relacionadas a assinaturas
 */

import {
  createSubscription,
  getActiveSubscription,
  getUserSubscriptions,
  getAllSubscriptions,
  renewSubscription,
  cancelSubscription,
  checkExpiredSubscriptions,
  getSubscriptionHistory,
  getAllUsersWithSubscriptions,
  countUsers,
  countSubscriptions
} from './db-subscriptions.js';

import { findUserById } from './db-auth.js';

export function setupSubscriptionRoutes(app, authenticateToken, requireAdmin) {
  
  // ==================== ROTAS DE ASSINATURAS (USUÁRIO) ====================
  
  // Obter assinatura ativa do usuário logado
  app.get('/api/subscriptions/my-subscription', authenticateToken, async (req, res) => {
    try {
      const subscription = await getActiveSubscription(req.user.id);
      
      if (!subscription) {
        return res.json({ 
          success: true, 
          subscription: null,
          message: 'Nenhuma assinatura ativa encontrada.' 
        });
      }

      res.json({ success: true, subscription });
    } catch (err) {
      console.error('Erro ao buscar assinatura:', err);
      res.status(500).json({ error: 'Erro ao buscar assinatura.' });
    }
  });

  // Obter histórico de assinaturas do usuário logado
  app.get('/api/subscriptions/my-history', authenticateToken, async (req, res) => {
    try {
      const subscriptions = await getUserSubscriptions(req.user.id);
      res.json({ success: true, subscriptions });
    } catch (err) {
      console.error('Erro ao buscar histórico de assinaturas:', err);
      res.status(500).json({ error: 'Erro ao buscar histórico.' });
    }
  });

  // ==================== ROTAS DE ADMINISTRAÇÃO ====================

  // Obter estatísticas gerais (admin)
  app.get('/api/admin/subscriptions/stats', authenticateToken, requireAdmin, async (req, res) => {
    try {
      const totalUsers = await countUsers();
      const totalSubscriptions = await countSubscriptions();
      const activeSubscriptions = await countSubscriptions('active');
      const expiredSubscriptions = await countSubscriptions('expired');
      const cancelledSubscriptions = await countSubscriptions('cancelled');

      res.json({
        success: true,
        stats: {
          totalUsers,
          totalSubscriptions,
          activeSubscriptions,
          expiredSubscriptions,
          cancelledSubscriptions
        }
      });
    } catch (err) {
      console.error('Erro ao buscar estatísticas:', err);
      res.status(500).json({ error: 'Erro ao buscar estatísticas.' });
    }
  });

  // Listar todos os usuários com suas assinaturas (admin)
  app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 100;
      const offset = parseInt(req.query.offset) || 0;

      const users = await getAllUsersWithSubscriptions(limit, offset);
      const totalUsers = await countUsers();

      res.json({
        success: true,
        users,
        pagination: {
          limit,
          offset,
          total: totalUsers
        }
      });
    } catch (err) {
      console.error('Erro ao buscar usuários:', err);
      res.status(500).json({ error: 'Erro ao buscar usuários.' });
    }
  });

  // Listar todas as assinaturas (admin)
  app.get('/api/admin/subscriptions', authenticateToken, requireAdmin, async (req, res) => {
    try {
      const status = req.query.status || null;
      const limit = parseInt(req.query.limit) || 100;
      const offset = parseInt(req.query.offset) || 0;

      const subscriptions = await getAllSubscriptions(status, limit, offset);
      const total = await countSubscriptions(status);

      res.json({
        success: true,
        subscriptions,
        pagination: {
          limit,
          offset,
          total
        }
      });
    } catch (err) {
      console.error('Erro ao buscar assinaturas:', err);
      res.status(500).json({ error: 'Erro ao buscar assinaturas.' });
    }
  });

  // Criar assinatura para um usuário (admin)
  app.post('/api/admin/subscriptions', authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { userId, durationDays, autoRenew } = req.body;

      if (!userId) {
        return res.status(400).json({ error: 'ID do usuário é obrigatório.' });
      }

      // Verificar se o usuário existe
      const user = await findUserById(userId);
      if (!user) {
        return res.status(404).json({ error: 'Usuário não encontrado.' });
      }

      const subscription = await createSubscription(
        userId,
        durationDays || 30,
        autoRenew || false
      );

      res.status(201).json({
        success: true,
        subscription,
        message: 'Assinatura criada com sucesso.'
      });
    } catch (err) {
      console.error('Erro ao criar assinatura:', err);
      res.status(500).json({ error: err.message || 'Erro ao criar assinatura.' });
    }
  });

  // Renovar assinatura (admin)
  app.post('/api/admin/subscriptions/:id/renew', authenticateToken, requireAdmin, async (req, res) => {
    try {
      const subscriptionId = parseInt(req.params.id);
      const { durationDays } = req.body;

      const subscription = await renewSubscription(
        subscriptionId,
        durationDays || 30,
        req.user.id
      );

      res.json({
        success: true,
        subscription,
        message: 'Assinatura renovada com sucesso.'
      });
    } catch (err) {
      console.error('Erro ao renovar assinatura:', err);
      res.status(500).json({ error: err.message || 'Erro ao renovar assinatura.' });
    }
  });

  // Cancelar assinatura (admin)
  app.post('/api/admin/subscriptions/:id/cancel', authenticateToken, requireAdmin, async (req, res) => {
    try {
      const subscriptionId = parseInt(req.params.id);
      const { notes } = req.body;

      await cancelSubscription(subscriptionId, req.user.id, notes);

      res.json({
        success: true,
        message: 'Assinatura cancelada com sucesso.'
      });
    } catch (err) {
      console.error('Erro ao cancelar assinatura:', err);
      res.status(500).json({ error: err.message || 'Erro ao cancelar assinatura.' });
    }
  });

  // Obter histórico de uma assinatura (admin)
  app.get('/api/admin/subscriptions/:id/history', authenticateToken, requireAdmin, async (req, res) => {
    try {
      const subscriptionId = parseInt(req.params.id);
      const history = await getSubscriptionHistory(subscriptionId);

      res.json({
        success: true,
        history
      });
    } catch (err) {
      console.error('Erro ao buscar histórico:', err);
      res.status(500).json({ error: 'Erro ao buscar histórico.' });
    }
  });

  // Verificar assinaturas expiradas manualmente (admin)
  app.post('/api/admin/subscriptions/check-expired', authenticateToken, requireAdmin, async (req, res) => {
    try {
      const expiredCount = await checkExpiredSubscriptions();

      res.json({
        success: true,
        expiredCount,
        message: `${expiredCount} assinatura(s) expirada(s) atualizada(s).`
      });
    } catch (err) {
      console.error('Erro ao verificar assinaturas expiradas:', err);
      res.status(500).json({ error: 'Erro ao verificar assinaturas expiradas.' });
    }
  });

  // Tornar usuário administrador (admin)
  app.post('/api/admin/users/:id/make-admin', authenticateToken, requireAdmin, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      // Verificar se o usuário existe
      const user = await findUserById(userId);
      if (!user) {
        return res.status(404).json({ error: 'Usuário não encontrado.' });
      }

      // Importar função de atualização
      const { runAsync } = await import('./db.js');
      await runAsync('UPDATE users SET is_admin = 1 WHERE id = ?', [userId]);

      res.json({
        success: true,
        message: 'Usuário promovido a administrador com sucesso.'
      });
    } catch (err) {
      console.error('Erro ao promover usuário:', err);
      res.status(500).json({ error: 'Erro ao promover usuário.' });
    }
  });

  // Remover permissões de administrador (admin)
  app.post('/api/admin/users/:id/remove-admin', authenticateToken, requireAdmin, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      // Verificar se o usuário existe
      const user = await findUserById(userId);
      if (!user) {
        return res.status(404).json({ error: 'Usuário não encontrado.' });
      }

      // Não permitir remover próprias permissões
      if (userId === req.user.id) {
        return res.status(400).json({ error: 'Você não pode remover suas próprias permissões de administrador.' });
      }

      // Importar função de atualização
      const { runAsync } = await import('./db.js');
      await runAsync('UPDATE users SET is_admin = 0 WHERE id = ?', [userId]);

      res.json({
        success: true,
        message: 'Permissões de administrador removidas com sucesso.'
      });
    } catch (err) {
      console.error('Erro ao remover permissões:', err);
      res.status(500).json({ error: 'Erro ao remover permissões.' });
    }
  });

  // Excluir usuário (admin)
  app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      // Não permitir que o admin exclua a si mesmo
      if (userId === req.user.id) {
        return res.status(400).json({ error: 'Você não pode excluir sua própria conta de administrador.' });
      }

      // Importar função de exclusão
      const { deleteUser } = await import('./db-auth.js');
      await deleteUser(userId);

      res.json({
        success: true,
        message: 'Usuário excluído com sucesso.'
      });
    } catch (err) {
      console.error('Erro ao excluir usuário:', err);
      res.status(500).json({ error: err.message || 'Erro ao excluir usuário.' });
    }
  });
}
