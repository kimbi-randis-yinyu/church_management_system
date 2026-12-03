(function () {
  var modules = {
    members: {
      label: 'member',
      fields: [
        { name: 'name', label: 'Full name', required: true },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'ministry', label: 'Ministry' },
        { name: 'status', label: 'Status', type: 'select', options: ['active', 'pending'] },
        { name: 'joined', label: 'Date joined', type: 'date' }
      ]
    },
    visitors: {
      label: 'visitor',
      fields: [
        { name: 'name', label: 'Full name', required: true },
        { name: 'phone', label: 'Phone' },
        { name: 'date', label: 'Visit date', type: 'date' },
        { name: 'service', label: 'Service' },
        { name: 'status', label: 'Follow-up status', type: 'select', options: ['new', 'contacted', 'interested', 'closed'] },
        { name: 'followUp', label: 'Follow-up owner' }
      ]
    },
    events: {
      label: 'event',
      fields: [
        { name: 'title', label: 'Event name', required: true },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'time', label: 'Time', type: 'time' },
        { name: 'location', label: 'Location' },
        { name: 'status', label: 'Status', type: 'select', options: ['published', 'draft', 'cancelled'] }
      ]
    },
    ministries: {
      label: 'ministry',
      fields: [
        { name: 'name', label: 'Ministry name', required: true },
        { name: 'leader', label: 'Leader' },
        { name: 'members', label: 'Number of members', type: 'number', min: 0 },
        { name: 'meeting', label: 'Meeting time' }
      ]
    },
    tasks: {
      label: 'task',
      fields: [
        { name: 'title', label: 'Task', required: true },
        { name: 'owner', label: 'Assigned to' },
        { name: 'due', label: 'Due date', type: 'date' },
        { name: 'priority', label: 'Priority', type: 'select', options: ['low', 'normal', 'high'] },
        { name: 'status', label: 'Status', type: 'select', options: ['open', 'in progress', 'complete'] }
      ]
    }
  };

  function makeId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function setStatus(element, message, isError) {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle('error', Boolean(isError));
  }

  function createAction(label, action, className) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn ' + className + ' btn-sm';
    button.textContent = label;
    button.setAttribute('data-crud-action', action);
    return button;
  }

  function createModal(moduleConfig) {
    var dialog = document.createElement('div');
    dialog.className = 'crud-dialog';
    dialog.hidden = true;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'crudDialogTitle');

    var panel = document.createElement('div');
    panel.className = 'crud-dialog-panel';
    var header = document.createElement('div');
    header.className = 'crud-dialog-header';
    var title = document.createElement('h2');
    title.id = 'crudDialogTitle';
    var closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'btn btn-ghost btn-sm';
    closeButton.textContent = 'Close';
    closeButton.setAttribute('aria-label', 'Close form');
    closeButton.setAttribute('data-crud-close', '');
    header.append(title, closeButton);

    var form = document.createElement('form');
    var fields = document.createElement('div');
    fields.className = 'crud-dialog-body';
    fields.setAttribute('data-crud-fields', '');
    var message = document.createElement('p');
    message.className = 'crud-dialog-message';
    message.hidden = true;
    message.setAttribute('role', 'alert');
    var footer = document.createElement('div');
    footer.className = 'crud-dialog-footer';
    var cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = 'btn btn-secondary btn-sm';
    cancelButton.textContent = 'Cancel';
    cancelButton.setAttribute('data-crud-close', '');
    var saveButton = document.createElement('button');
    saveButton.type = 'submit';
    saveButton.className = 'btn btn-primary btn-sm';
    saveButton.textContent = 'Save changes';
    saveButton.setAttribute('data-crud-save', '');
    footer.append(cancelButton, saveButton);
    form.append(fields, message, footer);
    panel.append(header, form);
    dialog.appendChild(panel);
    document.body.appendChild(dialog);

    function hideDialog() {
      dialog.hidden = true;
      if (dialog.returnFocus && document.contains(dialog.returnFocus)) dialog.returnFocus.focus();
    }

    dialog.addEventListener('click', function (event) {
      if (event.target === dialog || event.target.closest('[data-crud-close]')) {
        hideDialog();
      }
    });
    dialog.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') hideDialog();
    });
    return { dialog: dialog, title: title, form: form, fields: fields, message: message, saveButton: saveButton };
  }

  function openModal(modal, moduleConfig, mode, record, onSubmit, returnFocus) {
    modal.form.reset();
    if (mode === 'edit' && record) modal.form.setAttribute('data-record-id', record.id);
    else modal.form.removeAttribute('data-record-id');
    modal.fields.replaceChildren();
    modal.message.textContent = '';
    modal.message.hidden = true;
    modal.title.textContent = mode === 'create'
      ? 'Add ' + moduleConfig.label
      : mode === 'view' ? 'View ' + moduleConfig.label : 'Edit ' + moduleConfig.label;
    modal.saveButton.hidden = mode === 'view';
    modal.form.onsubmit = mode === 'view' ? function (event) { event.preventDefault(); } : onSubmit;

    moduleConfig.fields.forEach(function (field) {
      var group = document.createElement('div');
      group.className = 'form-group';
      var label = document.createElement('label');
      label.className = 'form-label';
      label.textContent = field.label;
      label.htmlFor = 'crud-' + field.name;

      var control;
      if (field.type === 'select') {
        control = document.createElement('select');
        control.className = 'form-select';
        var placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Select ' + field.label.toLowerCase();
        control.appendChild(placeholder);
        field.options.forEach(function (option) {
          var optionElement = document.createElement('option');
          optionElement.value = option;
          optionElement.textContent = option.charAt(0).toUpperCase() + option.slice(1);
          control.appendChild(optionElement);
        });
      } else {
        control = document.createElement('input');
        control.type = field.type || 'text';
        control.className = 'form-input';
        if (field.min !== undefined) control.min = String(field.min);
      }
      control.id = 'crud-' + field.name;
      control.name = field.name;
      control.required = Boolean(field.required);
      control.value = record && record[field.name] ? record[field.name] : '';
      control.readOnly = mode === 'view' && control.tagName === 'INPUT';
      control.disabled = mode === 'view' && control.tagName === 'SELECT';

      group.append(label, control);
      modal.fields.appendChild(group);
    });

    modal.dialog.hidden = false;
    modal.returnFocus = returnFocus;
    modal.dialog.returnFocus = returnFocus;
    var firstControl = modal.fields.querySelector('input, select:not(:disabled)');
    if (firstControl) firstControl.focus();
  }

  function closeModal(modal) {
    modal.dialog.hidden = true;
    if (modal.returnFocus && document.contains(modal.returnFocus)) modal.returnFocus.focus();
  }

  function initialiseTable(table) {
    var moduleName = table.getAttribute('data-admin-crud');
    var moduleConfig = modules[moduleName];
    var tbody = table.querySelector('tbody');
    var status = document.querySelector('[data-crud-status="' + moduleName + '"]');
    var search = document.querySelector('[data-crud-search="' + moduleName + '"]');
    var createButton = document.querySelector('[data-crud-create="' + moduleName + '"]');
    if (!moduleConfig || !tbody || !createButton) return;

    var storageKey = 'shepherdex_records_v2_' + moduleName;
    var records;
    try {
      var storedRecords = localStorage.getItem(storageKey);
      if (storedRecords !== null) {
        records = JSON.parse(storedRecords);
        if (!Array.isArray(records)) throw new Error('Stored records are not a list.');
      } else {
        records = Array.from(tbody.querySelectorAll('tr')).map(function (row) {
          var cells = Array.from(row.querySelectorAll('td'));
          var record = { id: makeId() };
          moduleConfig.fields.forEach(function (field, index) {
            record[field.name] = (cells[index] ? cells[index].innerText : '').trim();
          });
          return record;
        });
        localStorage.setItem(storageKey, JSON.stringify(records));
      }
    } catch (error) {
      console.error('Could not load ' + moduleName + ' records:', error);
      setStatus(status, 'Could not load saved records. Check browser storage and reload this page.', true);
      return;
    }

    var modal = createModal(moduleConfig);
    var header = table.querySelector('thead tr');
    var columnCount = header ? header.children.length : moduleConfig.fields.length + 1;
    var searchTerm = '';

    function saveRecords() {
      try {
        localStorage.setItem(storageKey, JSON.stringify(records));
        return true;
      } catch (error) {
        console.error('Could not save ' + moduleName + ' records:', error);
        setStatus(status, 'Could not save changes. Check available browser storage and try again.', true);
        return false;
      }
    }

    function render() {
      tbody.replaceChildren();
      var visibleRecords = records.filter(function (record) {
        return moduleConfig.fields.some(function (field) {
          return String(record[field.name] || '').toLowerCase().indexOf(searchTerm) !== -1;
        });
      });

      if (visibleRecords.length === 0) {
        var emptyRow = document.createElement('tr');
        var emptyCell = document.createElement('td');
        emptyCell.colSpan = columnCount;
        emptyCell.className = 'state-box';
        emptyCell.textContent = searchTerm ? 'No matching records.' : 'No records yet. Use the button above to add one.';
        emptyRow.appendChild(emptyCell);
        tbody.appendChild(emptyRow);
        return;
      }

      visibleRecords.forEach(function (record) {
        var row = document.createElement('tr');
        moduleConfig.fields.forEach(function (field) {
          var cell = document.createElement('td');
          var value = String(record[field.name] || '');
          if (field.name === 'status' && value) {
            var badge = document.createElement('span');
            var badgeTypes = {
              active: 'badge-active', approved: 'badge-approved', published: 'badge-published',
              new: 'badge-pending', pending: 'badge-pending', contacted: 'badge-published',
              interested: 'badge-approved', closed: 'badge-archived', draft: 'badge-draft',
              cancelled: 'badge-rejected', open: 'badge-pending', 'in progress': 'badge-published',
              complete: 'badge-approved'
            };
            badge.className = 'badge ' + (badgeTypes[value.toLowerCase()] || 'badge-draft');
            badge.textContent = value;
            cell.appendChild(badge);
          } else {
            cell.textContent = value || '—';
          }
          row.appendChild(cell);
        });
        var actionCell = document.createElement('td');
        var actions = document.createElement('div');
        actions.className = 'crud-actions';
        actions.append(
          createAction('View', 'view', 'btn-ghost'),
          createAction('Edit', 'edit', 'btn-secondary')
        );
        actions.querySelectorAll('button').forEach(function (button) {
          button.setAttribute('data-record-id', record.id);
        });
        actionCell.appendChild(actions);
        row.appendChild(actionCell);
        tbody.appendChild(row);
      });
    }

    createButton.addEventListener('click', function () {
      setStatus(status, '');
      openModal(modal, moduleConfig, 'create', null, handleSubmit, createButton);
    });

    if (search) {
      search.addEventListener('input', function () {
        searchTerm = search.value.trim().toLowerCase();
        render();
      });
    }

    tbody.addEventListener('click', function (event) {
      var actionButton = event.target.closest('[data-crud-action]');
      if (!actionButton) return;
      var record = records.find(function (item) { return item.id === actionButton.getAttribute('data-record-id'); });
      if (!record) {
        setStatus(status, 'This record is no longer available. Reload the page and try again.', true);
        return;
      }
      setStatus(status, '');
      openModal(modal, moduleConfig, actionButton.getAttribute('data-crud-action'), record, handleSubmit, actionButton);
    });

    modal.form.querySelectorAll('[data-crud-close]').forEach(function (button) {
      button.addEventListener('click', function () { closeModal(modal); });
    });

    function handleSubmit(event) {
      event.preventDefault();
      if (!modal.form.reportValidity()) return;
      var values = Object.fromEntries(new FormData(modal.form).entries());
      var selectedRecordId = modal.form.getAttribute('data-record-id');
      var updatedRecords = records.slice();
      if (selectedRecordId) {
        var selectedRecordIndex = updatedRecords.findIndex(function (item) { return item.id === selectedRecordId; });
        if (selectedRecordIndex === -1) {
          modal.message.textContent = 'This record could not be found. Close this form and reload the page.';
          modal.message.hidden = false;
          return;
        }
        updatedRecords[selectedRecordIndex] = Object.assign({}, updatedRecords[selectedRecordIndex], values);
      } else {
        updatedRecords.push(Object.assign({ id: makeId() }, values));
      }
      var previousRecords = records;
      records = updatedRecords;
      if (!saveRecords()) {
        records = previousRecords;
        return;
      }
      modal.form.removeAttribute('data-record-id');
      closeModal(modal);
      render();
      setStatus(status, selectedRecordId ? 'Changes saved.' : 'Record added.');
    }

    render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('table[data-admin-crud]').forEach(initialiseTable);
  });
}());
