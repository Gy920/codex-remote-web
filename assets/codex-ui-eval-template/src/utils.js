function summarizeTodos(items) {
  return items
    .filter((item) => item.todo)
    .map((item) => `${item.id}:${item.todo}`);
}

function findOwner(taskId) {
  const owners = {
    'audit-layout': 'ui-team',
    'check-transcript': 'sync-team',
    'verify-mobile': 'qa-team',
  };

  return owners[taskId] || 'unassigned';
}

module.exports = {
  summarizeTodos,
  findOwner,
};
