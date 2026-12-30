const clients = new Map();

const addClient = (userId, res) => {
  const key = String(userId);

  if (!clients.has(key)) {
    clients.set(key, new Set());
  }

  clients.get(key).add(res);
};

const removeClient = (userId, res) => {
  const key = String(userId);
  const userClients = clients.get(key);

  if (!userClients) return;

  userClients.delete(res);

  if (userClients.size === 0) {
    clients.delete(key);
  }
};

const broadcastToUser = (userId, event, data) => {
  const key = String(userId);
  const userClients = clients.get(key);

  if (!userClients || userClients.size === 0) {
    return false;
  }

  const payload = [
    `event: ${event}`,
    `data: ${JSON.stringify(data)}`,
    "",
    "",
  ].join("\n");

  let delivered = false;

  for (const res of userClients) {
    if (res.destroyed || res.writableEnded) {
      removeClient(key, res);
      continue;
    }

    try {
      res.write(payload);
      delivered = true;
    } catch (error) {
      removeClient(key, res);
    }
  }

  return delivered;
};

const getUserConnectionCount = (userId) => {
  return clients.get(String(userId))?.size ?? 0;
};

module.exports = {
  addClient,
  removeClient,
  broadcastToUser,
  getUserConnectionCount,
};
