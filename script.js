
document.addEventListener('DOMContentLoaded', function () {
  const loginForm = document.getElementById('loginForm');
  const loginBtn = document.getElementById('loginBtn');
  const loginSpin = document.getElementById('loginSpin');
  const authContainer = document.getElementById('authContainer');
  const dashboard = document.getElementById('dashboard');
  const welcomeText = document.getElementById('welcomeText');
  const successModalEl = document.getElementById('successModal');
  const successModal = new bootstrap.Modal(successModalEl);
  const modalTitle = document.getElementById('modalTitle');
  const modalMsg = document.getElementById('modalMsg');
  const dashboardRedirect = document.getElementById('dashboardRedirect');
  const logoutBtn = document.getElementById('logoutBtn');
  const moduleCards = document.querySelectorAll('.module-card');
  const moduleButtons = document.querySelectorAll('.module-enter');
  const moduleContent = document.getElementById('moduleContent');

  // 🔥 GLOBAL Item Master Data
  window.itemsData = JSON.parse(localStorage.getItem('nrispat_items') || '[]');

  // FIXED: Admin with ALL 5 modules
  ensureDefaultAdmin();

  // LOGIN
  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!loginForm.checkValidity()) {
      loginForm.classList.add('was-validated');
      return;
    }

    const email = document.getElementById('loginEmail').value.trim();
    const pass = document.getElementById('loginPass').value;
    showLoading(loginBtn, loginSpin, true);

    setTimeout(() => {
      const users = getUsers();
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === pass);
      showLoading(loginBtn, loginSpin, false);

      if (!user) {
        showModal('Login Failed', 'Invalid credentials', 'Close');
        return;
      }

      localStorage.setItem('currentUser', JSON.stringify(user));
      showModal('Login Success!', 'Welcome to NR Ispat BI Portal', 'Go to Dashboard', onDashboardRedirect);
    }, 800);
  });

  function onDashboardRedirect() {
    successModal.hide();
    authContainer.classList.add('d-none');
    dashboard.classList.remove('d-none');
    loadCurrentUserAndApplyRights();
  }

  logoutBtn.addEventListener('click', function () {
    localStorage.clear();
    moduleContent.innerHTML = '';
    authContainer.classList.remove('d-none');
    dashboard.classList.add('d-none');
    loginForm.reset();
  });

  [...moduleCards, ...moduleButtons].forEach(el => {
    el.addEventListener('click', function () {
      openModule(this.dataset.module);
    });
  });

  // 🔥 FIXED: ALL 5 MODULES + Item Master
  function openModule(key) {
    const user = getCurrentUser();
    if (!user || !user.rights?.[key]) {
      moduleContent.innerHTML = `
        <div class="alert alert-warning mb-0">
          <i class="fas fa-lock me-2"></i>No access to ${key} module
        </div>`;
      return;
    }

    moduleContent.innerHTML = '';
    
    switch(key) {
      case 'sales': renderSalesModule(); break;
      case 'accounts': renderAccountsModule(); break;
      case 'schemes': renderSchemesModule(); break;
      case 'users': user.role === 'admin' ? renderUserManagementModule() : noAccess(); break;
      case 'items': renderItemMasterModule(); break;
    }
  }

  // 🔥 SALES MODULE
  function renderSalesModule() {
    moduleContent.innerHTML = `
      <div class="card border-0 shadow-sm">
        <div class="card-body">
          <h5 class="mb-3"><i class="fas fa-chart-pie me-2"></i>Sales Distribution</h5>
          <canvas id="salesChart" height="300"></canvas>
        </div>
      </div>`;
    setTimeout(() => initPieChart(), 100);
  }

  function initPieChart() {
    const ctx = document.getElementById('salesChart')?.getContext('2d');
    if (!ctx || window.salesChart) {
      window.salesChart?.destroy();
      return;
    }
    window.salesChart = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: ['North', 'South', 'East', 'West'],
        datasets: [{ data: [40, 25, 20, 15], backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0'] }]
      },
      options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });
  }

  // ACCOUNTS MODULE
  function renderAccountsModule() {
    moduleContent.innerHTML = `
      <div class="card border-0 shadow-sm">
        <div class="card-body">
          <h5 class="mb-3"><i class="fas fa-coins me-2"></i>Accounts Dashboard</h5>
          <div class="row g-3">
            <div class="col-md-3"><div class="card bg-primary text-white"><div class="card-body text-center"><h3>₹12.5 Cr</h3><small>Total Revenue</small></div></div></div>
            <div class="col-md-3"><div class="card bg-success text-white"><div class="card-body text-center"><h3>₹8.2 Cr</h3><small>Receivables</small></div></div></div>
          </div>
        </div>
      </div>`;
  }

  // SCHEMES MODULE
  function renderSchemesModule() {
    moduleContent.innerHTML = `
      <div class="card border-0 shadow-sm">
        <div class="card-body">
          <h5 class="mb-3"><i class="fas fa-trophy me-2"></i>Scheme Management</h5>
          <p class="text-muted">Customer schemes & promotions</p>
        </div>
      </div>`;
  }

  // 🔥 COMPLETE ITEM MASTER MODULE (FULL CRUD)
  function renderItemMasterModule() {
    moduleContent.innerHTML = `
    <div id="itemMasterModule">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h5><i class="fas fa-boxes me-2"></i>Item Master (${window.itemsData.length} items)</h5>
        <button class="btn btn-success btn-sm" onclick="testDatabaseConnection()">
          <i class="fas fa-database me-1"></i>DB Status
        </button>
      </div>

      <!-- FORM -->
      <div class="card border-0 shadow-sm mb-4">
        <div class="card-body">
          <form id="itemForm" class="row g-3" novalidate>
            <input type="hidden" id="itemId">
            <div class="col-md-3">
              <label class="form-label fw-bold">Item Code *</label>
              <input type="text" class="form-control" id="itemCode" required maxlength="20">
            </div>
            <div class="col-md-4">
              <label class="form-label fw-bold">Item Name *</label>
              <input type="text" class="form-control" id="itemName" required>
            </div>
            <div class="col-md-2">
              <label class="form-label">Category</label>
              <select class="form-select" id="itemCategory">
                <option value="RM">Raw Material</option>
                <option value="FG">Finished Goods</option>
                <option value="WIP">WIP</option>
                <option value="Stores">Stores</option>
              </select>
            </div>
            <div class="col-md-2">
              <label>UOM</label>
              <select class="form-select" id="itemUOM">
                <option>KG</option><option>MT</option><option>PCS</option><option>LTR</option>
              </select>
            </div>
            <div class="col-md-2">
              <label>HSN</label>
              <input type="text" class="form-control" id="itemHSN" maxlength="8">
            </div>
            <div class="col-md-2">
              <label>GST %</label>
              <input type="number" class="form-control" id="itemGST" min="0" max="28" step="0.5">
            </div>
            <div class="col-md-3">
              <label>Purchase Rate</label>
              <input type="number" class="form-control" id="purchaseRate" step="0.01" min="0">
            </div>
            <div class="col-md-3">
              <label>Sales Rate</label>
              <input type="number" class="form-control" id="salesRate" step="0.01" min="0">
            </div>
            <div class="col-md-2">
              <label>Status</label>
              <select class="form-select" id="itemStatus">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div class="col-md-4">
              <label>Batch Req.</label>
              <div class="form-check mt-1">
                <input class="form-check-input" type="checkbox" id="batchReq">
                <label class="form-check-label" for="batchReq">Yes</label>
              </div>
            </div>
            <div class="col-12 text-end">
              <button type="button" class="btn btn-secondary me-2" onclick="clearItemForm()">Clear</button>
              <button type="submit" class="btn btn-primary">
                <i class="fas fa-save me-1"></i>Save Item
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- SEARCH & FILTER -->
      <div class="row mb-3">
        <div class="col-md-6">
          <input type="text" class="form-control" id="itemSearch" placeholder="🔍 Search code/name/HSN..." onkeyup="loadItems()">
        </div>
        <div class="col-md-3">
          <select class="form-select" id="categoryFilter" onchange="loadItems()">
            <option value="">All Categories</option>
            <option value="RM">Raw Material</option>
            <option value="FG">Finished Goods</option>
          </select>
        </div>
        <div class="col-md-3">
          <button class="btn btn-outline-primary w-100" onclick="loadItems()">
            <i class="fas fa-sync me-1"></i>Refresh
          </button>
        </div>
      </div>

      <!-- TABLE -->
      <div id="itemsGrid" class="table-responsive">
        <table class="table table-striped table-hover">
          <thead class="table-dark">
            <tr><th>Code</th><th>Name</th><th>Category</th><th>UOM</th><th>HSN</th><th>GST</th><th>Sales Rate</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
    </div>`;

    document.getElementById('itemForm').addEventListener('submit', saveItem);
    loadItems();
  }

  function renderUserManagementModule() {
  moduleContent.innerHTML = `
    <div id="userManagementModule">
      <h5 class="mb-3"><i class="fas fa-users-cog me-2"></i>User Management</h5>
      
      <!-- QUICK TEST USERS BUTTON -->
      <div class="alert alert-info mb-4">
        <strong>Quick Test:</strong> 
        <button class="btn btn-sm btn-outline-primary ms-2" onclick="createTestUser()">Create Test User</button>
        <button class="btn btn-sm btn-outline-secondary ms-1" onclick="resetUsers()">Reset All</button>
      </div>

      <form id="createUserForm" class="border rounded p-3 mb-4" novalidate>
        <div class="row g-3">
          <div class="col-md-3">
            <label class="form-label">Full Name *</label>
            <input type="text" class="form-control" id="umName" required>
          </div>
          <div class="col-md-3">
            <label class="form-label">Email *</label>
            <input type="email" class="form-control" id="umEmail" required>
          </div>
          <div class="col-md-3">
            <label class="form-label">Password *</label>
            <input type="password" class="form-control" id="umPass" minlength="6" required>
          </div>
          <div class="col-md-3">
            <label class="form-label">Role</label>
            <select class="form-select" id="umRole">
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div class="col-12">
            <label class="form-label">Module Permissions</label>
            <div class="d-flex flex-wrap gap-2 mt-2">
              <div class="form-check form-check-inline">
                <input class="form-check-input" type="checkbox" id="rightSales" checked>
                <label class="form-check-label small" for="rightSales">Sales</label>
              </div>
              <div class="form-check form-check-inline">
                <input class="form-check-input" type="checkbox" id="rightAccounts" checked>
                <label class="form-check-label small" for="rightAccounts">Accounts</label>
              </div>
              <div class="form-check form-check-inline">
                <input class="form-check-input" type="checkbox" id="rightUsers">
                <label class="form-check-label small" for="rightUsers">Users</label>
              </div>
              <div class="form-check form-check-inline">
                <input class="form-check-input" type="checkbox" id="rightSchemes" checked>
                <label class="form-check-label small" for="rightSchemes">Schemes</label>
              </div>
              <div class="form-check form-check-inline">
                <input class="form-check-input" type="checkbox" id="rightItems" checked>
                <label class="form-check-label small" for="rightItems">Items</label>
              </div>
            </div>
          </div>
        </div>
        <div class="mt-3">
          <button type="submit" class="btn btn-primary">
            <i class="fas fa-user-plus me-1"></i>Create User
          </button>
          <button type="button" class="btn btn-secondary ms-2" onclick="clearUserForm()">
            Clear Form
          </button>
        </div>
      </form>

      <h6>Existing Users (<span id="userCount">0</span>)</h6>
      <div id="userList" class="table-responsive"></div>
    </div>`;

  // FIXED Event Listener
  const form = document.getElementById('createUserForm');
  form.addEventListener('submit', function(e) {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }
    addUserFromForm();
    form.reset();
    form.classList.remove('was-validated');
    renderUserTable();
  });

  renderUserTable();
}

// 🔥 NEW HELPER FUNCTIONS - ADD THESE
window.createTestUser = function() {
  const testUser = {
    id: Date.now(),
    name: 'Test User',
    email: 'test@nrispat.com',
    password: 'Test123',
    role: 'user',
    rights: { sales: true, accounts: true, users: false, schemes: true, items: true }
  };
  
  const users = JSON.parse(localStorage.getItem('users.json') || '[]');
  if (!users.find(u => u.email === testUser.email)) {
    users.push(testUser);
    localStorage.setItem('users.json', JSON.stringify(users));
    alert('✅ Test User Created!\nEmail: test@nrispat.com\nPassword: Test123');
    renderUserTable();
  } else {
    alert('Test user already exists!');
  }
};

window.resetUsers = function() {
  if (confirm('Reset all users? Admin will be recreated.')) {
    localStorage.removeItem('users.json');
    ensureDefaultAdmin();
    renderUserTable();
    alert('✅ Users reset. Admin recreated.');
  }
};

window.clearUserForm = function() {
  document.getElementById('createUserForm').reset();
};

function addUserFromForm() {
  const users = JSON.parse(localStorage.getItem('users.json') || '[]');
  const email = document.getElementById('umEmail').value.trim().toLowerCase();
  
  // Check duplicate
  if (users.find(u => u.email.toLowerCase() === email)) {
    alert('❌ Email already exists!');
    return;
  }

  const newUser = {
    id: Date.now(),
    name: document.getElementById('umName').value.trim(),
    email: email,
    password: document.getElementById('umPass').value,
    role: document.getElementById('umRole').value,
    rights: {
      sales: document.getElementById('rightSales').checked,
      accounts: document.getElementById('rightAccounts').checked,
      users: document.getElementById('rightUsers').checked,
      schemes: document.getElementById('rightSchemes').checked,
      items: document.getElementById('rightItems').checked
    }
  };

  users.push(newUser);
  localStorage.setItem('users.json', JSON.stringify(users, null, 2));
  alert('✅ User created successfully!');
}


  // 🔥 UTILITY FUNCTIONS
  function showLoading(btn, spinner, show) {
    spinner.classList.toggle('d-none', !show);
    btn.disabled = show;
  }

  function showModal(title, msg, btnText, callback) {
    modalTitle.textContent = title;
    modalMsg.textContent = msg;
    dashboardRedirect.textContent = btnText;
    dashboardRedirect.onclick = callback || (() => successModal.hide());
    successModal.show();
  }

  function noAccess() {
    moduleContent.innerHTML = '<div class="alert alert-danger mb-0">Admin access required</div>';
  }

  function getUsers() {
    return JSON.parse(localStorage.getItem('users.json') || '[]');
  }

  function getCurrentUser() {
    return JSON.parse(localStorage.getItem('currentUser') || 'null');
  }

  function ensureDefaultAdmin() {
    const users = getUsers();
    if (!users.find(u => u.email === 'admin@nrispat.com')) {
      const admin = {
        id: Date.now(),
        name: 'NR Ispat Admin',
        email: 'admin@nrispat.com',
        password: 'Admin@123',
        role: 'admin',
        rights: { sales: true, accounts: true, users: true, schemes: true, items: true }
      };
      users.push(admin);
      localStorage.setItem('users.json', JSON.stringify(users));
    }
  }

  function loadCurrentUserAndApplyRights() {
    const user = getCurrentUser();
    if (user) {
      welcomeText.textContent = `Welcome, ${user.name} | ${user.role}`;
      ['sales','accounts','users','schemes','items'].forEach(key => {
        document.querySelectorAll(`[data-module="${key}"]`).forEach(el => {
          el.classList.toggle('disabled-module', !user.rights?.[key]);
        });
      });
    }
  }

  // 🔥 ITEM MASTER CRUD FUNCTIONS
  window.testDatabaseConnection = () => alert('✅ LocalStorage Active! ' + window.itemsData.length + ' items');
  
  window.clearItemForm = () => {
    document.getElementById('itemForm').reset();
    document.getElementById('itemId').value = '';
  };

  window.loadItems = () => {
    const search = document.getElementById('itemSearch')?.value.toLowerCase() || '';
    const category = document.getElementById('categoryFilter')?.value || '';
    
    let filtered = window.itemsData;
    if (search) filtered = filtered.filter(i => 
      i.code?.toLowerCase().includes(search) || 
      i.name?.toLowerCase().includes(search) ||
      i.hsn?.includes(search)
    );
    if (category) filtered = filtered.filter(i => i.category === category);
    
    displayItems(filtered);
  };

  window.saveItem = (e) => {
    e.preventDefault();
    const form = document.getElementById('itemForm');
    if (!form.checkValidity()) return form.classList.add('was-validated');
    
    const id = document.getElementById('itemId').value;
    const item = {
      id: id || Date.now().toString(),
      code: document.getElementById('itemCode').value.trim(),
      name: document.getElementById('itemName').value.trim(),
      category: document.getElementById('itemCategory').value,
      uom: document.getElementById('itemUOM').value,
      hsn: document.getElementById('itemHSN').value.trim(),
      gst: parseFloat(document.getElementById('itemGST').value) || 0,
      purchase_rate: parseFloat(document.getElementById('purchaseRate').value) || 0,
      sales_rate: parseFloat(document.getElementById('salesRate').value) || 0,
      status: document.getElementById('itemStatus').value,
      batch_required: document.getElementById('batchReq').checked
    };

    if (id) {
      const index = window.itemsData.findIndex(i => i.id === id);
      window.itemsData[index] = item;
    } else {
      if (window.itemsData.find(i => i.code === item.code)) 
        return alert('❌ Duplicate Item Code!');
      window.itemsData.push(item);
    }

    localStorage.setItem('nrispat_items', JSON.stringify(window.itemsData));
    alert('✅ Item Saved!');
    form.reset();
    document.getElementById('itemId').value = '';
    loadItems();
  };

  window.editItem = (id) => {
    const item = window.itemsData.find(i => i.id === id);
    if (item) {
      document.getElementById('itemId').value = item.id;
      document.getElementById('itemCode').value = item.code;
      document.getElementById('itemName').value = item.name;
      document.getElementById('itemCategory').value = item.category;
      document.getElementById('itemUOM').value = item.uom;
      document.getElementById('itemHSN').value = item.hsn || '';
      document.getElementById('itemGST').value = item.gst || '';
      document.getElementById('purchaseRate').value = item.purchase_rate || '';
      document.getElementById('salesRate').value = item.sales_rate || '';
      document.getElementById('itemStatus').value = item.status || 'Active';
      document.getElementById('batchReq').checked = !!item.batch_required;
    }
  };

  window.deleteItem = (id) => {
    if (confirm('Delete item permanently?')) {
      window.itemsData = window.itemsData.filter(i => i.id !== id);
      localStorage.setItem('nrispat_items', JSON.stringify(window.itemsData));
      alert('✅ Item Deleted!');
      loadItems();
    }
  };

  function displayItems(items) {
    const tbody = document.querySelector('#itemsGrid tbody');
    if (!tbody) return;
    
    tbody.innerHTML = items.length ? items.map(item => `
      <tr ondblclick="editItem('${item.id}')" style="cursor:pointer">
        <td><strong>${item.code}</strong></td>
        <td>${item.name}</td>
        <td><span class="badge bg-${item.category==='RM'?'secondary':item.category==='FG'?'success':'warning'}">${item.category}</span></td>
        <td>${item.uom}</td>
        <td>${item.hsn||'-'}</td>
        <td>${item.gst}%</td>
        <td>₹${(item.sales_rate||0).toLocaleString('en-IN')}</td>
        <td><span class="badge ${item.status==='Active'?'bg-success':'bg-secondary'}">${item.status}</span></td>
        <td>
          <button class="btn btn-sm btn-outline-primary me-1" onclick="editItem('${item.id}');return false">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteItem('${item.id}');return false">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>`).join('') : 
      '<tr><td colspan="9" class="text-center text-muted py-4">No items. Add using form above.</td></tr>';
  }

  function renderUserTable() {
    const users = getUsers();
    document.getElementById('userCount').textContent = users.length;
    const container = document.getElementById('userList');
    container.innerHTML = users.length ? `
      <table class="table table-sm table-striped">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Rights</th></tr></thead>
        <tbody>${users.map(u=>`<tr><td>${u.name}</td><td>${u.email}</td><td>${u.role}</td><td>S:${u.rights?.sales?'Y':'N'} A:${u.rights?.accounts?'Y':'N'} U:${u.rights?.users?'Y':'N'} I:${u.rights?.items?'Y':'N'}</td></tr>`).join('')}</tbody>
      </table>` : '<p class="text-muted">No users</p>';
  }

  function addUserFromForm() {
    const users = getUsers();
    const email = document.getElementById('umEmail').value.trim();
    if (users.find(u => u.email === email)) return alert('Email exists!');
    
    const user = {
      id: Date.now(),
      name: document.getElementById('umName').value,
      email,
      password: document.getElementById('umPass').value,
      role: document.getElementById('umRole').value,
      rights: {
        sales: document.getElementById('rightSales').checked,
        accounts: document.getElementById('rightAccounts').checked,
        users: document.getElementById('rightUsers').checked,
        schemes: document.getElementById('rightSchemes').checked,
        items: document.getElementById('rightItems').checked
      }
    };
    users.push(user);
    localStorage.setItem('users.json', JSON.stringify(users));
  }

  if (getCurrentUser()) {
    authContainer.classList.add('d-none');
    dashboard.classList.remove('d-none');
    loadCurrentUserAndApplyRights();
  }
});
