const store = require('./store');

function createRepository(name, fields) {
  const all = () => store.collection(name);
  const nextId = () => all().reduce((max, item) => Math.max(max, item.id), 0) + 1;

  function order(item) {
    const out = { id: item.id };
    for (const f of fields) out[f] = item[f] === undefined ? null : item[f];
    out.createdAt = item.createdAt;
    out.updatedAt = item.updatedAt;
    return out;
  }

  return {
    findAll: () => [...all()],
    findById: (id) => all().find((item) => item.id === id) || null,
    findOne: (predicate) => all().find(predicate) || null,
    filter: (predicate) => all().filter(predicate),

    create(values) {
      const now = new Date().toISOString();
      const item = order({ ...values, id: nextId(), createdAt: now, updatedAt: now });
      all().push(item);
      store.persist();
      return item;
    },

    update(id, values) {
      const list = all();
      const index = list.findIndex((item) => item.id === id);
      if (index === -1) return null;
      const current = list[index];
      list[index] = order({ ...current, ...values, id: current.id, createdAt: current.createdAt, updatedAt: new Date().toISOString() });
      store.persist();
      return list[index];
    },

    remove(id) {
      const list = all();
      const index = list.findIndex((item) => item.id === id);
      if (index === -1) return null;
      const [deleted] = list.splice(index, 1);
      store.persist();
      return deleted;
    },
  };
}

module.exports = {
  members: createRepository('members', ['username', 'fullName', 'role', 'email', 'active']),
  projects: createRepository('projects', ['name', 'client', 'description', 'status', 'owner', 'startDate', 'dueDate']),
  tasks: createRepository('tasks', ['title', 'description', 'status', 'priority', 'assignee', 'projectId', 'category', 'dueDate']),
};
