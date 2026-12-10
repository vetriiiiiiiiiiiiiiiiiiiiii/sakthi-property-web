import { expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App, { buildRentReportRows, calculateLandArea, calculateMonthlyRentStats, currentMonthRecordIndex, calculateTenantBalances, DashboardPage, effectiveRentDue, rentDueReminderMessage, rentPaidMessage, ReportsPage, TenantsPage } from './App';

test('converts length and breadth to acre, cent, square feet, and kuli', () => {
  expect(calculateLandArea(20, 30)).toEqual({
    squareFeet: 600,
    acres: 600 / 43560,
    cents: 600 / 435.6,
    kuli: 600 / 144,
  });
});

test('renders the Sakthi Property brand', () => {
  render(<App />);
  expect(screen.getByText(/sakthi property/i)).toBeDefined();
});

test('starts with no sample properties, tenants, or rent records', () => {
  render(<App />);
  expect(screen.getByText('No properties yet')).toBeDefined();
  expect(screen.queryByText('Sakthi Residency')).toBeNull();
  expect(screen.queryByText('Anitha Kumar')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Rent Management' }));
  expect(screen.getByText('No current rent records')).toBeDefined();
});

test('land and standard calculators are modes within one section', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Calculator' }));
  expect(screen.queryByRole('button', { name: 'Land calculator' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Standard' })).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'Land area' }));

  fireEvent.change(screen.getByLabelText('Length (feet)'), { target: { value: '20' } });
  fireEvent.change(screen.getByLabelText('Breadth (feet)'), { target: { value: '30' } });

  expect(screen.getByRole('heading', { name: 'Calculator' })).toBeDefined();
  expect(screen.getByRole('heading', { name: 'Land area calculator' })).toBeDefined();
  expect(screen.getByText('600')).toBeDefined();
});

test('standard calculator performs basic arithmetic', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Calculator' }));

  fireEvent.click(screen.getByRole('button', { name: '1' }));
  fireEvent.click(screen.getByRole('button', { name: '+' }));
  expect(screen.getByLabelText('Pending calculation').textContent).toBe('1 +');

  fireEvent.click(screen.getByRole('button', { name: '2' }));
  fireEvent.click(screen.getByRole('button', { name: '=' }));

  expect(screen.getByLabelText('Calculator display').textContent).toBe('3');
});

test('Add Property shows land dimensions without embedding the calculator', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Properties' }));
  fireEvent.click(screen.getAllByRole('button', { name: 'Add property' })[0]);
  fireEvent.click(screen.getByRole('button', { name: 'Land / Site' }));

  expect(screen.getByText('Land dimensions')).toBeDefined();
  expect(screen.queryByText('Land area calculator')).toBeNull();
});

test('previous tenants can download an individual PDF with their own details', () => {
  const previousTenant = {
    id: 'tenant-previous',
    propertyId: 'property-previous',
    fullName: 'Previous Tenant',
    phone: '555-0142',
    status: 'Archived',
    familyCount: 0,
    familyMembers: [{ relation: 'Spouse', name: 'Family Member', phone: '555-0143' }],
    rentHistory: [],
  };
  const property = { id: 'property-previous', name: 'Prior House', address: '12 Main Road', ownerName: 'Property Owner' };
  const popup = { opener: null, document: { write: vi.fn(), close: vi.fn() } };
  const openWindow = vi.spyOn(window, 'open').mockReturnValue(popup);

  render(<TenantsPage
    tenants={[previousTenant]}
    properties={[property]}
    onAdd={() => {}}
    onUpdate={() => {}}
    onArchive={() => {}}
    onRestore={() => {}}
    pushToast={() => {}}
  />);

  fireEvent.click(screen.getByRole('checkbox', { name: 'Show previous tenants' }));
  fireEvent.click(screen.getByRole('button', { name: 'Download Previous Tenant details PDF' }));

  const report = popup.document.write.mock.calls[0][0];
  expect(report).toContain('Previous Tenant');
  expect(report).toContain('555-0142');
  expect(report).toContain('Prior House');
  expect(report).toContain('Family Member');
  expect(report).toContain('<strong>1</strong>');
  openWindow.mockRestore();
});

test('dashboard rent totals exclude records from other years', () => {
  const now = new Date();
  const month = now.toLocaleDateString('en-US', { month: 'long' });
  const tenants = [{
    id: 'tenant-1',
    fullName: 'Current Tenant',
    status: 'Active',
    rentAmount: 1500,
    rentHistory: [
      { month, year: now.getFullYear() - 1, amount: 9000, status: 'Paid' },
      { month, year: now.getFullYear(), amount: 1500, paidAmount: 1200, balanceAmount: 300, status: 'Partially Paid' },
    ],
  }];

  render(<DashboardPage properties={[]} tenants={tenants} bills={[]} notifications={[]} setPage={() => {}} />);

  expect(screen.getByRole('button', { name: /Rent Collected/ }).textContent).toContain('₹1,200');
  expect(screen.getByRole('button', { name: /Rent Pending/ }).textContent).toContain('₹300');
});

test('renders login screen when unauthenticated (initialUser={null})', () => {
  render(<App initialUser={null} />);
  expect(screen.getByRole('region', { name: 'Login form' })).toBeDefined();
  expect(screen.getByRole('heading', { name: 'Sign In' })).toBeDefined();
  expect(screen.getByLabelText('Username')).toBeDefined();
  expect(screen.getByPlaceholderText('Enter your password')).toBeDefined();
});

test('toggles password visibility on password toggle click', () => {
  render(<App initialUser={null} />);
  const passwordInput = screen.getByPlaceholderText('Enter your password');
  expect(passwordInput.getAttribute('type')).toBe('password');

  const toggleBtn = screen.getByRole('button', { name: 'Show password' });
  fireEvent.click(toggleBtn);
  expect(passwordInput.getAttribute('type')).toBe('text');

  const hideBtn = screen.getByRole('button', { name: 'Hide password' });
  fireEvent.click(hideBtn);
  expect(passwordInput.getAttribute('type')).toBe('password');
});

test('switches to forgot password screen when clicking Forgot password', () => {
  render(<App initialUser={null} />);
  fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));

  expect(screen.getByRole('region', { name: 'Password recovery' })).toBeDefined();
  expect(screen.getByRole('heading', { name: 'Reset Password' })).toBeDefined();
  expect(screen.getByPlaceholderText('admin@sakthiproperty.com')).toBeDefined();

  // Can navigate back to login
  fireEvent.click(screen.getByRole('button', { name: /Back to Sign In/i }));
  expect(screen.getByRole('region', { name: 'Login form' })).toBeDefined();
});

test('logs out and returns to login screen', async () => {
  render(<App initialUser={{ username: 'razi', role: 'Administrator' }} />);
  expect(screen.getByText('Good Morning, Admin')).toBeDefined();

  // Click logout in sidebar
  fireEvent.click(screen.getByRole('button', { name: /Logout/i }));
  await waitFor(() => {
    expect(screen.getByRole('region', { name: 'Login form' })).toBeDefined();
  });
});

test('calculates and tallies carried-forward balance for partial rent payments', () => {
  const tenant = {
    id: 't-1',
    fullName: 'Ravi',
    rentAmount: 8000,
    rentHistory: [
      {
        month: 'January',
        year: 2026,
        amount: 8000,
        totalDue: 8000,
        paidAmount: 7500,
        balanceAmount: 500,
        status: 'Partially Paid',
      },
    ],
  };

  // Next transaction: February 2026
  const balanceInfo = calculateTenantBalances(tenant, 'February', 2026);
  expect(balanceInfo.previousOutstanding).toBe(500);
  expect(balanceInfo.previousUnpaidMonths).toEqual([
    { month: 'January', year: 2026, balance: 500, amount: 8000, paidAmount: 7500 },
  ]);

  // Total due for February will be base rent (8000) + carried balance (500) = 8500
  const febTotalDue = Number(tenant.rentAmount) + balanceInfo.previousOutstanding;
  expect(febTotalDue).toBe(8500);
});

test('dashboard includes Godown and Land in Property Type Overview with click navigation', () => {
  const properties = [
    { id: 'p-1', name: 'South Godown', type: 'Godown', status: 'Occupied' },
    { id: 'p-2', name: 'West Land', type: 'Land', status: 'Available' },
    { id: 'p-3', name: 'City House', type: 'House', status: 'Occupied' },
  ];
  const onNavigateToProperties = vi.fn();

  render(
    <DashboardPage
      properties={properties}
      tenants={[]}
      bills={[]}
      notifications={[]}
      setPage={() => {}}
      onNavigateToProperties={onNavigateToProperties}
    />
  );

  // Property type overview should display Godowns and Lands
  expect(screen.getByText('Godowns')).toBeDefined();
  expect(screen.getByText('Lands')).toBeDefined();

  // Click on Godowns legend item to filter
  fireEvent.click(screen.getByTitle('Filter by Godowns'));
  expect(onNavigateToProperties).toHaveBeenCalledWith({ type: 'Godown', status: 'All' });

  // Click on Occupied Properties card
  fireEvent.click(screen.getByRole('button', { name: /Occupied Properties/ }));
  expect(onNavigateToProperties).toHaveBeenCalledWith({ status: 'Occupied' });

  // Click on Vacant Properties card
  fireEvent.click(screen.getByRole('button', { name: /Vacant Properties/ }));
  expect(onNavigateToProperties).toHaveBeenCalledWith({ status: 'Available' });
});


test('carries a partial rent balance forward once without double counting', () => {
  // Month 1: ₹8,000 due, ₹7,500 paid → ₹500 balance
  const jan = { id: 'r1', month: 'January', year: 2026, amount: 8000, totalDue: 8000, paidAmount: 7500, balanceAmount: 500, status: 'Partially Paid' };
  const afterJan = calculateTenantBalances({ rentHistory: [jan] }, 'February', 2026);
  expect(afterJan.previousOutstanding).toBe(500);

  // Month 2: ₹8,500 due (₹500 carried), ₹8,000 paid → January's balance is rolled into February
  const janCarried = { ...jan, balanceAmount: 0, status: 'Carried Forward' };
  const feb = { id: 'r2', month: 'February', year: 2026, amount: 8000, totalDue: 8500, paidAmount: 8000, balanceAmount: 500, status: 'Partially Paid' };
  const afterFeb = calculateTenantBalances({ rentHistory: [feb, janCarried] }, 'March', 2026);
  expect(afterFeb.previousOutstanding).toBe(500);
  expect(afterFeb.previousUnpaidMonths.map((m) => m.month)).toEqual(['February']);
});

test('builds WhatsApp rent receipt and monthly dues reminder messages', () => {
  const tenant = { fullName: 'Ravi' };
  expect(rentPaidMessage(tenant, { month: 'October', year: 2026, paidAmount: 8000, balanceAmount: 0 })).toMatch(/Ravi.*8,000.*October 2026 in full/);
  expect(rentPaidMessage(tenant, { month: 'October', year: 2026, paidAmount: 7500, balanceAmount: 500 })).toMatch(/Balance remaining: ₹500/);
  expect(rentDueReminderMessage(tenant, { month: 'November', year: 2026, amountDue: 8500 })).toMatch(/reminder.*8,500.*November 2026 is due/);
});

test('expected rent counts each active tenant once at their current rent', () => {
  const tenants = [
    // rent edited from 10,000 to 12,000 after the month's record was created
    { status: 'Active', rentAmount: 12000, rentHistory: [{ month: 'December', year: 2026, amount: 10000, status: 'Pending' }] },
    // two December records for one tenant
    { status: 'Active', rentAmount: 8000, rentHistory: [
      { month: 'December', year: 2026, amount: 8000, status: 'Pending' },
      { month: 'December', year: 2026, amount: 8000, paidAmount: 5000, status: 'Partially Paid' },
    ] },
    // no record yet for this month
    { status: 'Active', rentAmount: 5000, rentHistory: [{ month: 'November', year: 2026, amount: 5000, status: 'Paid' }] },
    // previous tenant must not count
    { status: 'Archived', rentAmount: 9000, rentHistory: [{ month: 'December', year: 2026, amount: 9000, status: 'Pending' }] },
  ];
  expect(calculateMonthlyRentStats(tenants, 'December', 2026)).toEqual({
    expectedRent: 25000, rentCollected: 5000, rentPending: 20000, rentOverdue: 0, overdueTenants: 0,
  });
});

test('tenant form shows occupied properties and does not let them be picked', () => {
  const properties = [
    { id: 'p1', name: '12 HOUSE 1', type: 'House', address: 'Street' },
    { id: 'p2', name: '12 HOUSE 2', type: 'House', address: 'Street' },
  ];
  const tenants = [{ id: 't1', fullName: 'ARUNKUMAR S', propertyId: 'p1', status: 'Active', rentAmount: 13000 }];
  render(<TenantsPage tenants={tenants} properties={properties} onAdd={() => {}} onUpdate={() => {}} onArchive={() => {}} onRestore={() => {}} pushToast={() => {}} />);

  fireEvent.click(screen.getByRole('button', { name: /Add tenant/ }));

  expect(screen.getByRole('button', { name: /12 HOUSE 1.*Occupied/ }).disabled).toBe(true);
  expect(screen.getByRole('button', { name: /12 HOUSE 2/ }).disabled).toBe(false);
});

test('current month rent record ignores duplicates and prefers a paid one', () => {
  const tenant = { rentHistory: [
    { month: 'December', year: 2026, status: 'Pending' },
    { month: 'November', year: 2026, status: 'Paid' },
    { month: 'December', year: 2026, status: 'Partially Paid', paidAmount: 100 },
  ] };
  expect(currentMonthRecordIndex(tenant, 'December', 2026)).toBe(2);
  expect(currentMonthRecordIndex(tenant, 'January', 2027)).toBe(-1);
});

test('rent reports use tenant monthly rent when rentHistory amounts are 0 or missing', () => {
  const now = new Date();
  const currentMonth = now.toLocaleDateString('en-US', { month: 'long' });
  const currentYear = now.getFullYear();
  const properties = [{ id: 'p1', name: 'Sakthi Homes' }];
  const tenants = [
    // Rent entered on tenant after an initial 0-amount record was created
    {
      id: 't1',
      fullName: 'Abimanyu',
      propertyId: 'p1',
      status: 'Active',
      rentAmount: 5000,
      rentHistory: [{ month: currentMonth, year: currentYear, amount: 0, status: 'Pending' }],
    },
    // Active tenant with no current-month rentHistory record yet, plus older 0-amount record
    {
      id: 't2',
      fullName: 'Karthik',
      propertyId: 'p1',
      status: 'Active',
      rentAmount: 7500,
      rentHistory: [{ month: 'January', year: currentYear - 1, amount: 0, status: 'Pending' }],
    },
    // Archived tenant should not appear in Rent report
    {
      id: 't3',
      fullName: 'Former Tenant',
      propertyId: 'p1',
      status: 'Archived',
      rentAmount: 6000,
      rentHistory: [{ month: currentMonth, year: currentYear, amount: 6000, status: 'Paid' }],
    },
  ];

  const rows = buildRentReportRows(tenants, properties, now);
  expect(rows.find((r) => r.Tenant === 'Abimanyu').Amount).toBe(5000);
  expect(rows.filter((r) => r.Tenant === 'Karthik').map((r) => r.Amount)).toEqual([7500, 7500]);
  expect(rows.some((r) => r.Tenant === 'Former Tenant')).toBe(false);

  render(<ReportsPage tenants={tenants} properties={properties} onBack={() => {}} />);
  expect(screen.getByText('Abimanyu')).toBeDefined();
  expect(screen.getByText('₹5,000')).toBeDefined();
  expect(screen.queryByText('₹0')).toBeNull();

  // Year filter filters Rent rows by year
  fireEvent.change(screen.getByDisplayValue('All years'), { target: { value: String(currentYear - 1) } });
  expect(screen.queryByText('Abimanyu')).toBeNull();
  expect(screen.getByText('Karthik')).toBeDefined();
});

test('calculateTenantBalances excludes future months and effectiveRentDue falls back to tenant rent', () => {
  const tenant = {
    rentAmount: 5000,
    rentHistory: [
      { month: 'October', year: 2026, amount: 0, status: 'Pending' },
      { month: 'November', year: 2026, amount: 5000, status: 'Pending' },
      { month: 'December', year: 2026, amount: 5000, status: 'Pending' },
    ],
  };
  expect(effectiveRentDue(tenant.rentHistory[0], tenant)).toBe(5000);
  // Querying November 2026 should count October (5000), not December
  const novBal = calculateTenantBalances(tenant, 'November', 2026);
  expect(novBal.previousOutstanding).toBe(5000);
  expect(novBal.previousUnpaidMonths.map((m) => m.month)).toEqual(['October']);
});

test('editing a tenant populates ISO date fields in YYYY-MM-DD format', () => {
  const tenant = {
    id: 't1',
    propertyId: 'p1',
    fullName: 'Abimanyu',
    phone: '9876543210',
    dob: '1995-05-15T00:00:00.000Z',
    dateOfComing: '2026-10-03T00:00:00.000Z',
    dateOfLeaving: null,
    rentAmount: 5000,
    status: 'Active',
    rentHistory: [{ month: 'December', year: 2026, amount: 0, status: 'Pending' }],
  };
  const properties = [{ id: 'p1', name: 'Sakthi Homes', type: 'House', address: '12 Main St' }];

  render(<TenantsPage tenants={[tenant]} properties={properties} onAdd={() => {}} onUpdate={() => {}} onArchive={() => {}} onRestore={() => {}} pushToast={() => {}} />);

  // Rent history modal falls back to tenant.rentAmount instead of ₹0 (Rent Due & Balance both ₹5,000)
  fireEvent.click(screen.getByTitle('Rent history'));
  expect(screen.getAllByText('₹5,000', { selector: 'td' })).toHaveLength(3);
  fireEvent.click(document.querySelector('.modal-overlay'));

  // Edit form populates YYYY-MM-DD values for date inputs
  fireEvent.click(screen.getByTitle('Edit'));
  expect(screen.getByLabelText('Date of birth').value).toBe('1995-05-15');
  expect(screen.getByLabelText('Date of coming').value).toBe('2026-10-03');
  expect(screen.getByLabelText('Date of leaving').value).toBe('');
});
