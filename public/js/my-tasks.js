/*
 * my-tasks.js — "My tasks" page: everything assigned to me, in all projects.
 *
 * GET /api/users/me/tasks → one row per task, open ones first, by due date
 * The filter works in the browser on the list we already loaded.
 */
(() => {
  const { el } = Ui;
  const list = document.getElementById('task-list');
  const emptyState = document.getElementById('empty-state');
  const summary = document.getElementById('summary');

  const FILTERS = {
    open: (task) => task.status !== 'done',
    overdue: (task) => Ui.isOverdue(task),
    done: (task) => task.status === 'done',
    all: () => true,
  };

  let tasks = [];

  function taskRow(task) {
    const overdue = Ui.isOverdue(task);
    return el('a', { class: 'list-group-item list-group-item-action d-flex flex-wrap align-items-center gap-2 py-3', href: `task.html?id=${task.id}` },
      el('div', { class: 'me-auto', style: 'min-width: 0' },
        el('div', { class: 'fw-semibold text-truncate', text: task.title }),
        el('div', { class: 'small text-muted text-truncate', text: task.project_name })),
      Ui.priorityBadge(task.priority),
      el('span', { class: 'badge rounded-pill priority-low', text: Ui.STATUS_LABELS[task.status] }),
      task.due_date
        ? el('span', {
          class: `small ${overdue ? 'text-danger fw-semibold' : 'text-muted'}`,
          text: `${overdue ? 'Overdue' : 'Due'} ${Ui.formatDate(task.due_date)}`,
        })
        : null);
  }

  function render() {
    const filter = document.querySelector('input[name="my-filter"]:checked').value;
    const visible = tasks.filter(FILTERS[filter]);

    const open = tasks.filter(FILTERS.open).length;
    const overdue = tasks.filter(FILTERS.overdue).length;
    summary.textContent = `${open} open task${open === 1 ? '' : 's'} · ${overdue} overdue`;

    emptyState.classList.toggle('d-none', tasks.length > 0);
    list.classList.toggle('d-none', tasks.length === 0);
    list.replaceChildren(...(visible.length
      ? visible.map(taskRow)
      : [el('p', { class: 'text-muted mb-0', text: 'No tasks in this view.' })]));
  }

  async function load() {
    try {
      tasks = await Api.get('/users/me/tasks');
      render();
    } catch (error) {
      Ui.showError(list, `Could not load your tasks. ${error.message}`);
    }
  }

  document.querySelectorAll('input[name="my-filter"]').forEach((radio) => radio.addEventListener('change', render));
  load();
})();
