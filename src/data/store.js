const users = new Map();
let nextId = 1;

const userStore = {
  getAll: () => Array.from(users.values()),

  getById: (id) => users.get(id),

  create: (userData) => {
    const user = { id: nextId++, ...userData, createdAt: new Date().toISOString() };
    users.set(user.id, user);
    return user;
  },

  update: (id, userData) => {
    if (!users.has(id)) return null;
    const user = { ...users.get(id), ...userData, updatedAt: new Date().toISOString() };
    users.set(id, user);
    return user;
  },

  delete: (id) => {
    if (!users.has(id)) return false;
    users.delete(id);
    return true;
  },

  clear: () => {
    users.clear();
    nextId = 1;
  },
};

module.exports = userStore;