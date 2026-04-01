const tasks = require('./workflows/tasks');
const { summarizeTodos, findOwner } = require('./utils');

function buildOverview() {
  return {
    app: 'codex-ui-eval-template',
    owners: tasks.map((task) => findOwner(task.id)),
    todoSummary: summarizeTodos(tasks),
  };
}

if (require.main === module) {
  console.log(JSON.stringify(buildOverview(), null, 2));
}

module.exports = {
  buildOverview,
};
