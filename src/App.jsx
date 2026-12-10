import React, { useState, useEffect, useMemo, useRef } from 'react';
import './App.css';
import AuthShell from './AuthPages';
import { fetchCurrentUser, logout as apiLogout } from './authApi';
import {
  createBill, createMaintenance, createProperty, createRentRecord, createTenant,
  loadRemoteData, removeProperty, setTenantStatus, updateBill, updateMaintenance, uploadFile,
  updateProperty as persistProperty, updateRentRecord, updateTenant as persistTenant,
} from './dataApi';

const STANDALONE_MODE = import.meta.env?.VITE_STANDALONE_MODE === 'true';


/* =========================================================
   ICONS — small inline SVG set, no external icon library
   ========================================================= */
const ICONS = {
  home: <><path d="M4 11.5 12 5l8 6.5" /><path d="M6 10.5V20h12v-9.5" /><path d="M10 20v-5h4v5" /></>,
  building: <><path d="M5 21V5.5L12 3l7 2.5V21" /><path d="M8 8h1M11.5 8h1M15 8h1M8 12h1M11.5 12h1M15 12h1" /><path d="M10 21v-5h4v5" /></>,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><circle cx="17.5" cy="9.5" r="2.3" /><path d="M15.5 20c0-2.6 1.8-4.3 4.3-4.6" /></>,
  cash: <><path d="M5 7h14v10H5z" /><path d="M8 10.5h5a1.8 1.8 0 1 1 0 3.6H8" /><path d="M8 10.5V16" /><path d="M8 13h6" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></>,
  wrench: <><path d="M14 6a4 4 0 0 0-4.8 5L4 16.2 7.8 20l5.2-5.2A4 4 0 0 0 18 10l-3 2-3-3z" /><path d="m5.5 17.5 1 1" /></>,
  box: <><path d="M5 7.5 12 4l7 3.5v9L12 20l-7-3.5z" /><path d="M5 7.5 12 11l7-3.5" /><path d="M12 11v9" /></>,
  bolt: <><path d="M13.5 2.5 6 12h5l-.8 9.5L18 12h-5z" /></>,
  chart: <><line x1="4" y1="20" x2="4" y2="12" /><line x1="9.3" y1="20" x2="9.3" y2="6" /><line x1="14.6" y1="20" x2="14.6" y2="14" /><line x1="20" y1="20" x2="20" y2="9" /></>,
  bell: <><path d="M18 8.5a6 6 0 0 0-12 0c0 6.5-3 8.5-3 8.5h18s-3-2-3-8.5" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  settings: <><circle cx="12" cy="12" r="3.2" /><line x1="12" y1="2" x2="12" y2="5" /><line x1="12" y1="19" x2="12" y2="22" /><line x1="2" y1="12" x2="5" y2="12" /><line x1="19" y1="12" x2="22" y2="12" /><line x1="4.9" y1="4.9" x2="7" y2="7" /><line x1="17" y1="17" x2="19.1" y2="19.1" /><line x1="4.9" y1="19.1" x2="7" y2="17" /><line x1="17" y1="7" x2="19.1" y2="4.9" /></>,
  search: <><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.6" y2="16.6" /></>,
  plus: <><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></>,
  x: <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4.3 1.3L4 16Z" /></>,
  trash: <><path d="M3.5 6h17" /><path d="M8 6V4h8v2" /><path d="M18.5 6 17.6 20H6.4L5.5 6" /><line x1="10" y1="10" x2="10" y2="16" /><line x1="14" y1="10" x2="14" y2="16" /></>,
  download: <><path d="M12 3v12" /><path d="M7 10l5 5 5-5" /><path d="M5 21h14" /></>,
  eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.6" /></>,
  eyeOff: <><path d="M3 3l18 18" /><path d="M10.6 10.6A2 2 0 0 0 13.4 13.4" /><path d="M9.9 5.2A10.9 10.9 0 0 1 12 5c6 0 9.5 7 9.5 7a17.6 17.6 0 0 1-3.1 4.1" /><path d="M6.2 6.3C3.7 8 2.5 12 2.5 12S6 19 12 19c1.2 0 2.3-.2 3.3-.5" /></>,
  chevronDown: <path d="M6 9l6 6 6-6" />,
  check: <><path d="M5 12.5 9.5 17 19 7.5" /></>,
  alert: <><circle cx="12" cy="12" r="9" /><line x1="12" y1="7.5" x2="12" y2="13" /><circle cx="12" cy="16.5" r="0.9" fill="currentColor" stroke="none" /></>,
  mapPin: <><path d="M12 21s7-6.7 7-12.2A7 7 0 1 0 5 8.8C5 14.3 12 21 12 21Z" /><circle cx="12" cy="8.8" r="2.4" /></>,
  phone: <path d="M21.5 16.7v2.9a1.9 1.9 0 0 1-2.1 1.9 18.8 18.8 0 0 1-8.2-2.9 18.5 18.5 0 0 1-5.7-5.7A18.8 18.8 0 0 1 2.6 4.6 1.9 1.9 0 0 1 4.5 2.5h2.9a1.9 1.9 0 0 1 1.9 1.6c.1.9.3 1.7.6 2.5a1.9 1.9 0 0 1-.4 2L7.8 9.9a15.2 15.2 0 0 0 6 6l1.3-1.3a1.9 1.9 0 0 1 2-.4c.8.3 1.6.5 2.5.6a1.9 1.9 0 0 1 1.9 1.9Z" />,
  file: <><path d="M14 3v5h5" /><path d="M6 3h8l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" /></>,
  archive: <><rect x="3" y="4" width="18" height="4" /><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" /><line x1="10" y1="12.5" x2="14" y2="12.5" /></>,
  arrowLeft: <><path d="M19 12H5" /><path d="M11 18l-6-6 6-6" /></>,
  land: <><rect x="3" y="3" width="8" height="8" /><rect x="13" y="3" width="8" height="8" /><rect x="3" y="13" width="8" height="8" /><rect x="13" y="13" width="8" height="8" /></>,
  calculator: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 11h2m4 0h2M8 15h2m4 0h2M8 18h2m4 0h2" /></>,
  send: <><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4 20-7Z" /></>,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></>,
  circle: <circle cx="12" cy="12" r="9" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  lock: <><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  user: <><circle cx="12" cy="8" r="3.2" /><path d="M5 21c0-3.7 3-6 7-6s7 2.3 7 6" /></>,
  key: <><circle cx="8" cy="16" r="3" /><path d="m10.5 13.5 7-7m-2 0 2 2m-4-4 2 2" /></>,
  shield: <><path d="M12 3 20 6v5c0 5-3.3 8.4-8 10-4.7-1.6-8-5-8-10V6z" /><path d="m9 12 2 2 4-4" /></>,
  refresh: <><path d="M20 11a8 8 0 1 0 1 5" /><path d="M20 4v7h-7" /></>,
  arrowRight: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
  external: <><path d="M14 5h5v5" /><path d="m19 5-8 8" /><path d="M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4" /></>,
  camera: <><path d="M4 7h4l1.5-2h5L16 7h4v12H4z" /><circle cx="12" cy="13" r="3.2" /></>,
  filePlus: <><path d="M14 3v5h5" /><path d="M6 3h8l5 5v13H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" /><path d="M12 12v6M9 15h6" /></>,
  receipt: <><path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 3 2V2l-3 2-3-2-3 2-3-2-3 2-3-2Z" /><line x1="8" y1="8" x2="16" y2="8" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="8" y1="16" x2="12" y2="16" /></>,
};

function Icon({ name, size = 18, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`icon ${className}`}>
      {ICONS[name] || ICONS.circle}
    </svg>
  );
}

/* =========================================================
   HELPERS
   ========================================================= */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const formatCurrency = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;
const formatCompactCurrency = (v) => {
  const n = Number(v || 0);
  if (Math.abs(n) >= 10000000) return `₹${(n / 10000000).toFixed(n % 10000000 === 0 ? 0 : 2)}Cr`;
  if (Math.abs(n) >= 100000) return `₹${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 2)}L`;
  if (Math.abs(n) >= 1000) return `₹${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}K`;
  return formatCurrency(n);
};
const formatDate = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};
const formatDateTime = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
export function calculateLandArea(length, breadth) {
  const squareFeet = Number(length || 0) * Number(breadth || 0);
  return {
    squareFeet,
    acres: squareFeet / 43560,
    cents: squareFeet / 435.6,
    kuli: squareFeet / 144,
  };
}
function downloadTextFile(filename, text, mime = 'text/plain') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function downloadDocument(doc) {
  if (!doc?.dataUrl && !doc?.fileUrl) return;
  const a = document.createElement('a');
  a.href = doc.fileUrl || doc.dataUrl;
  a.download = doc.name || 'document';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function viewableDocument(doc) { return !!(doc && (doc.dataUrl || doc.fileUrl)); }

const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
const PROFILE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_DOCUMENT_EXTENSIONS = new Set(['jpg','jpeg','png','webp','pdf','doc','docx']);
const IMAGE_EXTENSIONS = new Set(['jpg','jpeg','png','webp']);

function safeFileName(name) {
  return String(name || 'document')
    .replace(/[\\\/\u0000-\u001F<>:"|?*]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120) || 'document';
}

function fileExtension(name) {
  const parts = String(name || '').toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() : '';
}

function validateUpload(file, { imageOnly = false, maxBytes = DOCUMENT_MAX_BYTES } = {}) {
  if (!file) return 'No file selected.';
  if (file.size <= 0) return 'The selected file is empty.';
  if (file.size > maxBytes) return `File is too large. Maximum allowed size is ${Math.round(maxBytes / (1024 * 1024))} MB.`;
  const ext = fileExtension(file.name);
  if (imageOnly && !IMAGE_EXTENSIONS.has(ext)) return 'Use JPG, JPEG, PNG or WEBP for profile photos.';
  if (!imageOnly && !ALLOWED_DOCUMENT_EXTENSIONS.has(ext)) return 'File type not allowed. Use JPG, JPEG, PNG, WEBP, PDF, DOC or DOCX.';
  if (file.type === 'text/html' || file.type === 'image/svg+xml' || /javascript|html|svg/i.test(file.type || '')) return 'This file type is blocked for security.';
  return '';
}

async function makeDocumentRecord(file, options = {}) {
  const error = validateUpload(file, options);
  if (error) throw new Error(error);
  if (!STANDALONE_MODE) {
    const uploaded = await uploadFile(file);
    return { ...uploaded, name: safeFileName(file.name), uploadedAt: new Date().toISOString() };
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({
      id: uid(),
      name: safeFileName(file.name),
      type: file.type || 'application/octet-stream',
      size: file.size,
      dataUrl: reader.result,
      uploadedAt: new Date().toISOString(),
    });
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function normalizeDocumentValue(value) {
  if (!value) return null;
  if (typeof value === 'object') return value;
  return value === true ? { legacy: true } : null;
}

function documentStatus(value) {
  const doc = normalizeDocumentValue(value);
  if (!doc) return 'Not attached';
  if (doc.legacy) return 'Recorded';
  return doc.name || 'Uploaded';
}

function recordAsDownloadText(title, record) {
  function printable(value) {
    if (Array.isArray(value)) return value.map(printable);
    if (value && typeof value === 'object') {
      const out = {};
      Object.entries(value).forEach(([key, val]) => {
        out[key] = key === 'dataUrl' ? '[stored file omitted]' : printable(val);
      });
      return out;
    }
    return value ?? '';
  }
  return `${title}\n${'='.repeat(title.length)}\n\n${Object.entries(record).map(([key, value]) => `${key}: ${typeof value === 'object' ? JSON.stringify(printable(value), null, 2) : (value ?? '')}`).join('\n')}`;
}

function openWhatsAppForTenant(tenant, message) {
  if (!tenant?.phone) return false;
  const digits = String(tenant.phone).replace(/\D/g, '');
  const phone = digits.length === 10 ? `91${digits}` : digits;
  if (!phone) return false;
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

export function rentPaidMessage(tenant, { month, year, paidAmount, balanceAmount }) {
  const period = `${month} ${year || ''}`.trim();
  return balanceAmount > 0
    ? `Hello ${tenant.fullName}, we have received your rent payment of ${formatCurrency(paidAmount)} for ${period}. Balance remaining: ${formatCurrency(balanceAmount)}, which will be carried forward to next month. Thank you - Sakthi Property.`
    : `Hello ${tenant.fullName}, we have received your rent payment of ${formatCurrency(paidAmount)} for ${period} in full. Thank you - Sakthi Property.`;
}

export function rentDueReminderMessage(tenant, { month, year, amountDue }) {
  return `Hello ${tenant.fullName}, this is a friendly reminder that your rent of ${formatCurrency(amountDue)} for ${month} ${year} is due. Kindly pay at your earliest convenience. Thank you - Sakthi Property.`;
}

// The one record that counts for a tenant this month: a paid or part-paid one if any, else the first
export function currentMonthRecordIndex(tenant, currentMonth, currentYear) {
  const history = tenant?.rentHistory || [];
  const indexes = history.map((r, i) => i).filter((i) => history[i].month === currentMonth && Number(history[i].year) === Number(currentYear));
  return indexes.find((i) => history[i].status === 'Paid' || history[i].status === 'Partially Paid') ?? (indexes.length ? indexes[0] : -1);
}

// One entry per active tenant: their current monthly rent, and what this month's record says was paid
export function calculateMonthlyRentStats(tenants, currentMonth, currentYear) {
  let expectedRent = 0;
  let rentCollected = 0;
  let rentPending = 0;
  let rentOverdue = 0;
  let overdueTenants = 0;
  (tenants || []).filter((t) => t.status !== 'Archived').forEach((tenant) => {
    const record = (tenant.rentHistory || [])[currentMonthRecordIndex(tenant, currentMonth, currentYear)];
    const rentAmount = Number(tenant.rentAmount || record?.amount || 0);
    expectedRent += rentAmount;
    const paid = !record ? 0
      : record.status === 'Paid' ? Number(record.paidAmount !== undefined ? record.paidAmount : (record.amount || rentAmount))
      : record.status === 'Partially Paid' ? Number(record.paidAmount || 0)
      : 0;
    const due = Math.max(0, rentAmount - paid);
    rentCollected += paid;
    if (record?.status === 'Overdue') { rentOverdue += due; overdueTenants += 1; }
    else rentPending += due;
  });
  return { expectedRent, rentCollected, rentPending, rentOverdue, overdueTenants };
}

export function effectiveRentDue(record, tenant) {
  const recorded = Number(record?.totalDue || record?.amount || 0);
  if (recorded > 0) return recorded;
  const fallback = Number(record?.paidAmount || 0) || Number(tenant?.rentAmount || 0);
  return fallback;
}

export function calculateTenantBalances(tenant, currentMonth, currentYear) {
  const history = Array.isArray(tenant?.rentHistory) ? tenant.rentHistory : [];
  let previousOutstanding = 0;
  const previousUnpaidMonths = [];
  const currentMonthIdx = currentMonth ? MONTHS.indexOf(currentMonth) : -1;
  const parsedCurrentYear = currentYear ? Number(currentYear) : NaN;

  history.forEach((rec) => {
    const recYear = Number(rec.year);
    const recMonthIdx = MONTHS.indexOf(rec.month);
    if (!Number.isNaN(parsedCurrentYear) && currentMonthIdx >= 0 && !Number.isNaN(recYear) && recMonthIdx >= 0) {
      if (recYear > parsedCurrentYear || (recYear === parsedCurrentYear && recMonthIdx >= currentMonthIdx)) return;
    } else if (currentMonth && currentYear && rec.month === currentMonth && recYear === parsedCurrentYear) {
      return;
    }

    const baseDue = effectiveRentDue(rec, tenant);
    const paid = Number(rec.paidAmount !== undefined ? rec.paidAmount : (rec.status === 'Paid' ? baseDue : 0));
    const balance = Number(rec.balanceAmount !== undefined ? rec.balanceAmount : (rec.status === 'Paid' ? 0 : Math.max(0, baseDue - paid)));

    if (balance > 0 && rec.status !== 'Paid') {
      previousOutstanding += balance;
      previousUnpaidMonths.push({ month: rec.month, year: rec.year, balance, amount: baseDue, paidAmount: paid });
    }
  });

  return { previousOutstanding, previousUnpaidMonths };
}

export function downloadClosingBillPDF(tenant, property, closingData) {
  if (!tenant) return;
  const advance = Number(closingData.advanceAmount ?? tenant.advanceAmount ?? 0);
  const totalRentDue = Number(closingData.totalRentDue || 0);
  const totalDeductions = Number(closingData.totalDeductions || 0);
  const netSettlement = Number(closingData.netSettlement ?? (advance - totalRentDue - totalDeductions));
  const isRefund = netSettlement >= 0;

  const rentRows = (closingData.rentDues || []).map((r) => `
    <tr>
      <td>${escapeHtml(`${r.month || ''} ${r.year || ''}`)}</td>
      <td>${formatCurrency(r.amount || r.totalDue || 0)}</td>
      <td>${formatCurrency(r.paidAmount || 0)}</td>
      <td style="color:#b91c1c;font-weight:700">${formatCurrency(r.balanceAmount ?? r.balance ?? 0)}</td>
      <td>${escapeHtml(r.notes || 'Unpaid / Partial rent balance')}</td>
    </tr>
  `).join('');

  const deductionRows = (closingData.deductions || []).map((d) => `
    <tr>
      <td>${escapeHtml(d.title || d.name || 'Deduction')}</td>
      <td style="text-align:right;color:#b91c1c;font-weight:600">${formatCurrency(d.amount || 0)}</td>
    </tr>
  `).join('');

  const win = window.open('', '_blank', 'width=980,height=820');
  if (!win) return;
  win.opener = null;
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"/><title>${escapeHtml(tenant.fullName)} - Final Closing Bill &amp; Settlement</title>
  <style>
    @page{size:A4;margin:14mm}
    *{box-sizing:border-box}body{font:11px Arial,Helvetica,sans-serif;color:#1e293b;background:#fff;margin:0;line-height:1.45}
    .header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #d7b653;padding-bottom:12px;margin-bottom:16px}
    .brand{font-size:22px;font-weight:800;color:#123f78;letter-spacing:.02em}.sub{font-size:11px;color:#64748b;margin-top:2px}
    h1{font-size:19px;margin:0 0 3px;color:#0f172a}h2{font-size:13px;color:#123f78;margin:16px 0 8px;border-bottom:1px solid #e2e8f0;padding-bottom:4px}
    .meta-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px}
    .box{border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;background:#f8fafc}
    .box span{display:block;font-size:10px;color:#64748b;margin-bottom:2px}.box strong{font-size:12px;color:#0f172a}
    table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:10px;margin-bottom:12px}
    th,td{padding:7px;border:1px solid #e2e8f0;vertical-align:top;overflow-wrap:anywhere}
    th{background:#f1f5f9;color:#475569;font-weight:700;text-align:left}
    .summary-card{border:2px solid ${isRefund ? '#22c55e' : '#ef4444'};background:${isRefund ? '#f0fdf4' : '#fef2f2'};border-radius:10px;padding:14px;margin:16px 0;text-align:center}
    .summary-card .title{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:${isRefund ? '#15803d' : '#b91c1c'}}
    .summary-card .value{font-size:22px;font-weight:800;margin-top:4px;color:${isRefund ? '#15803d' : '#b91c1c'}}
    .calc-table{width:100%;max-width:440px;margin:10px auto;border-collapse:collapse;font-size:11px}
    .calc-table td{border:none;padding:4px 8px}
    .signatures{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:36px;padding-top:14px}
    .sig-line{border-top:1px dashed #94a3b8;padding-top:6px;text-align:center;font-size:11px;color:#475569}
    .footer{margin-top:20px;border-top:1px solid #e2e8f0;padding-top:8px;font-size:9px;color:#94a3b8;text-align:center}
    @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  </style></head><body>
  <div class="header">
    <div><div class="brand">SAKTHI PROPERTY</div><div class="sub">Property &amp; Facility Management</div></div>
    <div style="text-align:right"><div style="font-weight:700;color:#123f78">FINAL CLOSING &amp; SETTLEMENT BILL</div><div class="sub">Date: ${formatDate(closingData.closingDate || new Date())}</div></div>
  </div>
  <h1>${escapeHtml(tenant.fullName)}</h1>
  <div class="meta-grid">
    <div class="box"><span>Rented Property</span><strong>${escapeHtml(property?.name || '—')} (${escapeHtml(property?.type || 'Property')})</strong></div>
    <div class="box"><span>Property Address</span><strong>${escapeHtml(property?.address || '—')}, ${escapeHtml(property?.city || '')}</strong></div>
    <div class="box"><span>Tenant Mobile</span><strong>${escapeHtml(tenant.phone || '—')}</strong></div>
    <div class="box"><span>Tenancy Period</span><strong>${formatDate(tenant.dateOfComing)} &rarr; ${formatDate(closingData.closingDate || tenant.dateOfLeaving || new Date())}</strong></div>
    <div class="box"><span>Property Owner</span><strong>${escapeHtml(property?.ownerName || '—')}</strong></div>
    <div class="box"><span>EB / Electricity Number</span><strong>${escapeHtml(property?.ebNumber || '—')}</strong></div>
  </div>

  <h2>1. Security Deposit / Advance Ledger</h2>
  <table>
    <thead><tr><th>Description</th><th style="text-align:right">Credit Amount (₹)</th></tr></thead>
    <tbody>
      <tr><td>Security Deposit / Advance received at commencement of tenancy</td><td style="text-align:right;font-weight:700;color:#15803d">${formatCurrency(advance)}</td></tr>
    </tbody>
  </table>

  <h2>2. Outstanding Rent Balance Tally</h2>
  ${rentRows ? `
  <table>
    <thead><tr><th>Month &amp; Year</th><th>Monthly Rent</th><th>Amount Paid</th><th style="color:#b91c1c">Balance Due</th><th>Remarks</th></tr></thead>
    <tbody>${rentRows}</tbody>
    <tfoot><tr><th colspan="3">Total Unpaid Rent Dues Tally</th><th colspan="2" style="color:#b91c1c;font-size:11px">${formatCurrency(totalRentDue)}</th></tr></tfoot>
  </table>` : '<div style="color:#64748b;padding:6px 0;font-size:11px">✓ No unpaid rent balance. All rent payments are fully tallied and settled.</div>'}

  <h2>3. Utility, Maintenance &amp; Repair Deductions</h2>
  ${deductionRows ? `
  <table>
    <thead><tr><th>Deduction Item</th><th style="text-align:right">Deduction Amount (₹)</th></tr></thead>
    <tbody>${deductionRows}</tbody>
    <tfoot><tr><th>Total Deductions</th><th style="text-align:right;color:#b91c1c;font-size:11px">${formatCurrency(totalDeductions)}</th></tr></tfoot>
  </table>` : '<div style="color:#64748b;padding:6px 0;font-size:11px">No extra deductions recorded.</div>'}

  <h2>4. Final Settlement Summary</h2>
  <table class="calc-table">
    <tr><td>Advance / Security Deposit Paid:</td><td style="text-align:right;font-weight:700;color:#15803d">+ ${formatCurrency(advance)}</td></tr>
    <tr><td>Less: Tallied Rent Arrears:</td><td style="text-align:right;font-weight:700;color:#b91c1c">- ${formatCurrency(totalRentDue)}</td></tr>
    <tr><td>Less: Maintenance &amp; Repair Deductions:</td><td style="text-align:right;font-weight:700;color:#b91c1c">- ${formatCurrency(totalDeductions)}</td></tr>
  </table>

  <div class="summary-card">
    <div class="title">${isRefund ? 'Net Refund Payable to Tenant' : 'Net Balance Payable by Tenant'}</div>
    <div class="value">${formatCurrency(Math.abs(netSettlement))}</div>
    <div style="font-size:11px;margin-top:6px;color:#64748b">
      ${isRefund ? 'Security deposit covers all dues. Balance amount is to be refunded to the tenant upon vacation.' : 'Outstanding dues exceed security deposit. Tenant is required to settle the remaining balance.'}
    </div>
  </div>

  ${closingData.notes ? `<div style="font-size:10px;color:#475569;margin-bottom:12px"><b>Notes / Observations:</b> ${escapeHtml(closingData.notes)}</div>` : ''}

  <div class="signatures">
    <div class="sig-line">Tenant Signature<br/><small style="color:#94a3b8">${escapeHtml(tenant.fullName)}</small></div>
    <div class="sig-line">Property Manager / Authorized Signatory<br/><small style="color:#94a3b8">Sakthi Property Management</small></div>
  </div>

  <div class="footer">
    This closing bill is an official settlement statement issued by Sakthi Property. Both parties agree that upon execution of this settlement, all tenancy dues and deposit refunds stand completely tallied and discharged.
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print()},250)};<\/script>
  </body></html>`);
  win.document.close();
}

function downloadRentHistoryFile(tenant, property, format = 'pdf') {
  if (!tenant) return;
  const history = Array.isArray(tenant.rentHistory) ? tenant.rentHistory : [];

  const total = history.reduce((sum, r) => sum + effectiveRentDue(r, tenant), 0);
  const paid = history.reduce((sum, r) => {
    const due = effectiveRentDue(r, tenant);
    return sum + Number(r.paidAmount !== undefined ? r.paidAmount : (r.status === 'Paid' ? due : 0));
  }, 0);
  const pending = history.reduce((sum, r) => {
    const due = effectiveRentDue(r, tenant);
    return sum + Number(r.balanceAmount !== undefined ? r.balanceAmount : (r.status === 'Paid' ? 0 : Math.max(0, due - (r.paidAmount || 0))));
  }, 0);

  if (format === 'pdf') {
    const rows = history.map((r) => {
      const due = effectiveRentDue(r, tenant);
      const paidAmt = Number(r.paidAmount !== undefined ? r.paidAmount : (r.status === 'Paid' ? due : 0));
      const bal = Number(r.balanceAmount !== undefined ? r.balanceAmount : (r.status === 'Paid' ? 0 : Math.max(0, due - paidAmt)));
      return `
      <tr>
        <td>${r.month || ''} ${r.year || ''}</td>
        <td>${formatCurrency(due)}</td>
        <td>${formatCurrency(paidAmt)}</td>
        <td style="${bal > 0 ? 'color:#b91c1c;font-weight:700' : ''}">${formatCurrency(bal)}</td>
        <td><span class="status ${String(r.status).toLowerCase().replace(/\s+/g, '-')}">${r.status || 'Pending'}</span></td>
        <td>${escapeHtml(formatDateTime(r.transactionDate || r.paidDate))}</td>
        <td>${formatDate(r.dueDate)}</td>
      </tr>
    `;
    }).join('');
    const win = window.open('', '_blank', 'width=980,height=760');
    if (!win) return;
    win.opener = null;
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"/><title>${tenant.fullName} - Rent History</title>
    <style>
      @page{size:A4;margin:16mm}
      *{box-sizing:border-box} body{font-family:Arial,Helvetica,sans-serif;color:#1d2d43;background:#fff;margin:0}
      .header{border-bottom:2px solid #e8d8ad;padding:0 0 14px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:flex-start}
      .brand{font-size:22px;font-weight:800;color:#123f78;letter-spacing:.02em}.sub{font-size:11px;color:#708096;margin-top:3px}
      h1{font-size:21px;margin:0 0 4px;color:#143c70}.muted{color:#748298;font-size:12px}.meta{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:16px}
      .box{border:1px solid #e1e8ef;border-radius:10px;padding:10px 12px;background:#fbfcfe}.box b{color:#183d6e}.box span{display:block;font-size:11px;color:#7b8798;margin-bottom:3px}.box strong{font-size:13px;color:#1d2d43}
      .summary{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0}.summary .box{text-align:left}.summary .value{font-size:18px;font-weight:800;color:#123f78}
      table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:11px}th{background:#f4f7fb;color:#5d6d82;text-align:left;padding:8px;border-bottom:1px solid #dfe7ef}td{padding:8px;border-bottom:1px solid #e8edf3;color:#2b3a4d;overflow-wrap:anywhere;vertical-align:top}thead{display:table-header-group}tr{break-inside:avoid}
      .status{font-weight:700}.status.paid{color:#4f8b68}.status.partially-paid{color:#c27803}.status.pending{color:#ad7a25}.status.overdue{color:#b76060}
      .footer{margin-top:22px;padding-top:10px;border-top:1px solid #e4e9ef;font-size:10px;color:#8591a1}
      @media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
    </style></head><body>
    <div class="header"><div><div class="brand">SAKTHI PROPERTY</div><div class="sub">Property &amp; Facility Management</div></div><div class="muted">Rent History Report</div></div>
    <h1>${escapeHtml(tenant.fullName)}</h1><div class="muted">Generated on ${formatDateTime(new Date())}</div>
    <div class="meta" style="margin-top:14px">
      <div class="box"><span>Property</span><strong>${escapeHtml(property?.name || '—')}</strong></div>
      <div class="box"><span>Property type</span><strong>${escapeHtml(property?.type || '—')}</strong></div>
      <div class="box"><span>Tenant phone</span><strong>${escapeHtml(tenant.phone || '—')}</strong></div>
      <div class="box"><span>Tenancy period</span><strong>${formatDate(tenant.dateOfComing)} - ${formatDate(tenant.dateOfLeaving)}</strong></div>
      <div class="box"><span>Tenant status</span><strong>${escapeHtml(tenant.status || 'Active')}</strong></div>
      <div class="box"><span>Owner</span><strong>${escapeHtml(property?.ownerName || '—')}</strong></div>
      <div class="box"><span>Property tax number</span><strong>${escapeHtml(property?.taxNumber || '—')}</strong></div>
      <div class="box"><span>Electricity / EB number</span><strong>${escapeHtml(property?.ebNumber || '—')}</strong></div>
    </div>
    <div class="summary">
      <div class="box"><span>Total recorded rent</span><div class="value">${formatCurrency(total)}</div></div>
      <div class="box"><span>Rent paid</span><div class="value">${formatCurrency(paid)}</div></div>
      <div class="box"><span>Outstanding balance</span><div class="value" style="${pending > 0 ? 'color:#b91c1c' : ''}">${formatCurrency(pending)}</div></div>
    </div>
    <table><thead><tr><th>Month</th><th>Rent Due</th><th>Paid</th><th>Balance</th><th>Status</th><th>Transaction date &amp; time</th><th>Due date</th></tr></thead><tbody>${rows || '<tr><td colspan="7">No rent history recorded.</td></tr>'}</tbody></table>
    <div class="footer">Sakthi Property - Tenant rent history. This report contains the rent records currently stored in the application.</div>
    <script>window.onload=function(){setTimeout(function(){window.print()},250)};<\/script>
    </body></html>`);
    win.document.close();
    return;
  }

  const safeName = String(tenant.fullName || 'tenant').replace(/[^a-zA-Z0-9-_ ]/g, '').trim() || 'tenant';
  const rows = history.map((r) => {
    const due = effectiveRentDue(r, tenant);
    const paidAmt = Number(r.paidAmount !== undefined ? r.paidAmount : (r.status === 'Paid' ? due : 0));
    const bal = Number(r.balanceAmount !== undefined ? r.balanceAmount : (r.status === 'Paid' ? 0 : Math.max(0, due - paidAmt)));
    return {
      month: r.month || '',
      year: r.year || '',
      rentDue: due,
      paid: paidAmt,
      balance: bal,
      status: r.status || 'Pending',
      transactionDate: r.transactionDate || r.paidDate || '',
      dueDate: r.dueDate || '',
    };
  });

  if (format === 'csv') {
    const headers = ['Month', 'Year', 'Rent Due', 'Paid', 'Balance', 'Status', 'Transaction date/time', 'Due date'];
    const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => {
      const key = { Month: 'month', Year: 'year', 'Rent Due': 'rentDue', Paid: 'paid', Balance: 'balance', Status: 'status', 'Transaction date/time': 'transactionDate', 'Due date': 'dueDate' }[h];
      const value = r[key] ?? '';
      return `"${String(value).replace(/"/g, '""')}"`;
    }).join(','))].join('\n');
    downloadTextFile(`${safeName}-rent-history.csv`, csv, 'text/csv');
    return;
  }

  if (format === 'json') {
    const payload = {
      tenant: { fullName: tenant.fullName, phone: tenant.phone, status: tenant.status, property: property?.name || '', owner: property?.ownerName || '', totalDue: total, totalPaid: paid, balancePending: pending },
      history: rows,
    };
    downloadTextFile(`${safeName}-rent-history.json`, JSON.stringify(payload, null, 2), 'application/json');
    return;
  }

  const text = [
    `Tenant: ${tenant.fullName}`,
    `Phone: ${tenant.phone || '—'}`,
    `Property: ${property?.name || '—'}`,
    `Total Rent: ${formatCurrency(total)} | Total Paid: ${formatCurrency(paid)} | Outstanding Balance: ${formatCurrency(pending)}`,
    '',
    'Month | Year | Rent Due | Paid | Balance | Status | Paid on | Due date',
    ...rows.map((r) => `${r.month} | ${r.year} | ${formatCurrency(r.rentDue)} | ${formatCurrency(r.paid)} | ${formatCurrency(r.balance)} | ${r.status} | ${formatDateTime(r.transactionDate)} | ${r.dueDate || '—'}`),
  ].join('\n');
  downloadTextFile(`${safeName}-rent-history.txt`, text, 'text/plain');
}

function downloadRentHistoryPDF(tenant, property) {
  downloadRentHistoryFile(tenant, property, 'pdf');
}

export function downloadTenantDetailsPDF(tenant, property) {
  if (!tenant) return;
  const familyRows = (tenant.familyMembers || []).map((member) => `<tr><td>${escapeHtml(member.relation || '—')}</td><td>${escapeHtml(member.name || '—')}</td><td>${escapeHtml(member.phone || '—')}</td></tr>`).join('');
  const documents = [
    ['ID proof', tenant.documents?.idProof],
    ['Address proof', tenant.documents?.addressProof],
    ['PAN proof', tenant.documents?.panProof],
    ...(tenant.documentsList || []).map((doc) => [doc.name || 'Additional document', doc]),
  ].filter(([, value]) => normalizeDocumentValue(value));
  const documentRows = documents.map(([label, value]) => {
    const doc = normalizeDocumentValue(value);
    return `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(doc.name || documentStatus(doc))}</td><td>${escapeHtml(doc.uploadedAt ? formatDateTime(doc.uploadedAt) : '—')}</td><td>${escapeHtml(doc.size ? `${Math.ceil(doc.size / 1024)} KB` : '—')}</td></tr>`;
  }).join('');
  const history = Array.isArray(tenant.rentHistory) ? tenant.rentHistory : [];
  const familyCount = tenant.familyMembers?.length || Number(tenant.familyCount || 0);
  const transactionRows = history.map((record) => {
    const due = effectiveRentDue(record, tenant);
    const paid = Number(record.paidAmount !== undefined ? record.paidAmount : (record.status === 'Paid' ? due : 0));
    const bal = Number(record.balanceAmount !== undefined ? record.balanceAmount : Math.max(0, due - paid));
    return `<tr><td>${escapeHtml(`${record.month || ''} ${record.year || ''}`.trim() || '—')}</td><td>${escapeHtml(formatCurrency(due))}</td><td>${escapeHtml(formatCurrency(paid))}</td><td style="${bal > 0 ? 'color:#b91c1c;font-weight:700' : ''}">${escapeHtml(formatCurrency(bal))}</td><td>${escapeHtml(record.status || 'Pending')}</td><td>${escapeHtml(formatDateTime(record.transactionDate || record.paidDate))}</td><td>${escapeHtml(formatDate(record.dueDate))}</td></tr>`;
  }).join('');
  const win = window.open('', '_blank', 'width=980,height=760');
  if (!win) return;
  win.opener = null;
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"/><title>${escapeHtml(tenant.fullName)} - Tenant Details</title>
  <style>
    @page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:11px Arial,Helvetica,sans-serif;color:#243247;margin:0;line-height:1.45}.header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #d7b653;padding-bottom:12px;margin-bottom:16px}.brand{font-size:20px;font-weight:700;color:#163b70}.muted{color:#718096}h1{font-size:20px;margin:0 0 3px}h2{font-size:13px;color:#163b70;margin:18px 0 8px;border-bottom:1px solid #dfe6ee;padding-bottom:5px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:7px 10px}.item{border:1px solid #dfe6ee;padding:7px;min-width:0;break-inside:avoid}.item span{display:block;color:#718096;font-size:9px}.item strong{display:block;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:9px}th,td{text-align:left;vertical-align:top;padding:6px;border:1px solid #dfe6ee;overflow-wrap:anywhere}th{background:#f2f5f9;color:#41536b}thead{display:table-header-group}tr{break-inside:avoid}.empty{color:#718096;padding:8px 0}.footer{margin-top:18px;border-top:1px solid #dfe6ee;padding-top:8px;color:#718096;font-size:9px}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  </style></head><body>
  <div class="header"><div><div class="brand">SAKTHI PROPERTY</div><div class="muted">Tenant record</div></div><div class="muted">Generated ${escapeHtml(formatDateTime(new Date()))}</div></div>
  <h1>${escapeHtml(tenant.fullName)}</h1>
  <h2>Tenant details</h2><div class="grid">
    ${[['Phone',tenant.phone],['Email',tenant.email],['Date of birth',formatDate(tenant.dob)],['Gender',tenant.gender],['Marital status',tenant.maritalStatus],['Living in house',tenant.livingInHouse],['Education',tenant.education],['Occupation',tenant.occupation],['Religion',tenant.religion],['Status',tenant.status],['Date of coming',formatDate(tenant.dateOfComing)],['Date of leaving',formatDate(tenant.dateOfLeaving)],['Native address',tenant.nativeAddress],['Work address',tenant.workAddress],['Family members',familyCount],['Document type',tenant.rehotraType],['Document number',tenant.rehotraNumber],['Monthly rent',formatCurrency(tenant.rentAmount)],['Advance',formatCurrency(tenant.advanceAmount)],['Maintenance',formatCurrency(tenant.maintenanceFee)],['Brokerage',formatCurrency(tenant.brokerageFee)]].map(([label,value]) => `<div class="item"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value || '—')}</strong></div>`).join('')}
  </div>
  <h2>Property &amp; owner</h2><div class="grid">
    ${[['Property',property?.name],['Type',property?.type],['Address',property?.address],['City / State / PIN',[property?.city,property?.state,property?.pincode].filter(Boolean).join(', ')],['Owner',property?.ownerName],['Owner phone',property?.ownerPhone],['Property tax number',property?.taxNumber],['Electricity / EB number',property?.ebNumber],['Length × breadth',[property?.length,property?.breadth].filter(Boolean).join(' × ')],['Land area',property?.areaSqft ? `${property.areaSqft} sq ft` : '—']].map(([label,value]) => `<div class="item"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value || '—')}</strong></div>`).join('')}
  </div>
  <h2>Family members</h2>${familyRows ? `<table><thead><tr><th>Relation</th><th>Name</th><th>Phone</th></tr></thead><tbody>${familyRows}</tbody></table>` : '<div class="empty">No family members recorded.</div>'}
  <h2>Tenant documents</h2>${documentRows ? `<table><thead><tr><th>Document</th><th>File</th><th>Uploaded</th><th>Size</th></tr></thead><tbody>${documentRows}</tbody></table>` : '<div class="empty">No tenant documents recorded.</div>'}
  <h2>Rent transaction history</h2>${transactionRows ? `<table><thead><tr><th>Month</th><th>Rent Due</th><th>Paid</th><th>Balance</th><th>Status</th><th>Transaction date &amp; time</th><th>Due date</th></tr></thead><tbody>${transactionRows}</tbody></table>` : '<div class="empty">No rent transactions recorded.</div>'}
  <div class="footer">This report contains tenant, property, document and transaction details currently stored in the application.</div>
  <script>window.onload=function(){setTimeout(function(){window.print()},250)};<\/script></body></html>`);
  win.document.close();
}

function DocumentViewer({ documentRecord, title, onClose }) {
  const doc = normalizeDocumentValue(documentRecord);
  const fileUrl = doc?.fileUrl || doc?.dataUrl;
  return (
    <Modal title={title} onClose={onClose} wide>
      {!doc || !fileUrl ? (
        <EmptyState text={doc?.legacy ? 'This document is recorded, but the original file is not stored.' : 'No document file attached.'} />
      ) : (
        <div className="document-preview">
          {doc.type?.startsWith('image/') ? <img src={fileUrl} alt={doc.name} />
            : doc.type === 'application/pdf' ? <iframe title={doc.name} src={fileUrl} />
            : <div className="document-file-fallback"><Icon name="file" size={30} /><p>{doc.name}</p><p className="muted small">Preview is unavailable for this file type.</p></div>}
          <div className="document-preview-actions">
            <button className="btn btn-primary" onClick={() => downloadDocument(doc)}><Icon name="download" size={15} /> Download document</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function getPropertyName(properties, id) {
  const p = properties.find((x) => x.id === id);
  return p ? p.name : '—';
}

/* =========================================================
   CONSTANTS
   ========================================================= */
const PROPERTY_TYPES = ['House', 'Office', 'Godown', 'Complex', 'Land'];
const AMENITIES_LIST = ['Gated Security', 'Lift', 'Power Backup', 'Parking', 'Garden', 'Play Area', 'Gym', 'Swimming Pool', 'Club House', 'Sports Facility'];
const FURNISHED_TYPES = ['Unfurnished', 'Semi-Furnished', 'Fully-Furnished'];
const DIRECTIONS = ['North', 'South', 'East', 'West', 'North-East', 'North-West', 'South-East', 'South-West'];
const RELATIONS = ['Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Sibling', 'Other'];
const DOCUMENT_TYPES = ['Aadhar Card', 'PAN Card', 'Passport', 'Voter ID', 'Driving License'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* =========================================================
   DATA CONFIGURATION

   The application starts empty by design. Records are created by the
   existing CRUD flows and are never populated with demo/seed content.
   ========================================================= */
const CHART_COLORS = ['#214A91', '#6E88B6', '#E3AD42', '#C96B61', '#C7D1DE'];


/* =========================================================
   SMALL UI ATOMS
   ========================================================= */
function EmptyState({ text, actionLabel, onAction }) {
  return (
    <div className="empty-state">
      <Icon name="archive" size={30} />
      <p>{text}</p>
      {actionLabel && <button className="btn btn-primary btn-sm" onClick={onAction}>{actionLabel}</button>}
    </div>
  );
}

function Badge({ text, tone = 'default' }) {
  return <span className={`badge badge-${tone}`}>{text}</span>;
}

function StatCard({ icon, label, value, sub, tone = 'default', onClick }) {
  return (
    <div className={`stat-card tone-${tone} ${onClick ? 'stat-card-clickable' : ''}`} onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') onClick(); } : undefined}>
      <div className="stat-icon"><Icon name={icon} size={22} /></div>
      <div className="stat-info">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{value}</span>
        {sub && <span className="stat-sub">{sub}</span>}
      </div>
    </div>
  );
}

function Modal({ title, onClose, children, footer, wide, small }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal-panel ${wide ? 'modal-wide' : ''} ${small ? 'modal-sm' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose}><Icon name="x" size={16} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

function ConfirmDialog({ title, message, onCancel, onConfirm, danger = true }) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-panel modal-sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header"><h3>{title}</h3></div>
        <div className="modal-body"><p>{message}</p></div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>Confirm</button>
        </div>
      </div>
    </div>
  );
}

function ToastContainer({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map((t) => <div key={t.id} className={`toast toast-${t.type}`}>{t.msg}</div>)}
    </div>
  );
}

function useOutsideClick(ref, handler) {
  useEffect(() => {
    function onClick(e) { if (ref.current && !ref.current.contains(e.target)) handler(); }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [ref, handler]);
}

/* =========================================================
   CHARTS — lightweight SVG, no dependency
   ========================================================= */
function DonutChart({ segments, size = 170, thickness = 24, centerText }) {
  const total = segments.reduce((s, x) => s + (Number(x.value) || 0), 0);
  const center = centerText ?? total;
  const centerFontSize = String(center).length >= 8 ? Math.max(11, Math.round(size * 0.105)) : Math.max(14, Math.round(size * 0.145));
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#dfe5ef" strokeWidth={thickness} />
      {total > 0 && (
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {segments.filter((seg) => Number(seg.value) > 0).map((seg) => {
            const dash = (Number(seg.value) / total) * c;
            const el = (
              <circle key={seg.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={seg.color}
                strokeWidth={thickness} strokeDasharray={`${dash} ${c - dash}`} strokeDashoffset={-offset} />
            );
            offset += dash;
            return el;
          })}
        </g>
      )}
      <text x="50%" y="47%" textAnchor="middle" className="donut-total" style={{ fontSize: centerFontSize }}>{center}</text>
      <text x="50%" y="63%" textAnchor="middle" className="donut-label">Total</text>
    </svg>
  );
}

function BarChart({ data, keys, colors, height = 220 }) {
  const max = Math.max(1, ...data.flatMap((d) => keys.map((k) => d[k] || 0)));
  return (
    <div className="barchart" style={{ height }}>
      {data.map((d) => (
        <div className="barchart-group" key={d.label}>
          <div className="barchart-bars">
            {keys.map((k, i) => (
              <div key={k} className="barchart-bar" style={{ height: `${((d[k] || 0) / max) * 100}%`, background: colors[i] }}
                title={`${k}: ${formatCurrency(d[k])}`} />
            ))}
          </div>
          <span className="barchart-label">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/* =========================================================
   SIDEBAR + TOPBAR
   ========================================================= */
const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: 'home' },
  { key: 'properties', label: 'Properties', icon: 'building' },
  { key: 'calculator', label: 'Calculator', icon: 'calculator' },
  { key: 'tenants', label: 'Tenants', icon: 'users' },
  { key: 'rent', label: 'Rent', icon: 'cash' },
  { key: 'bills', label: 'Bills', icon: 'bolt' },
  { key: 'maintenance', label: 'Maintenance', icon: 'wrench' },
  { key: 'reports', label: 'Reports', icon: 'chart' },
  { key: 'notifications', label: 'Notifications', icon: 'bell' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
];

function Sidebar({ page, setPage, unreadCount, onLogout }) {
  const labels = {
    dashboard: 'Dashboard', properties: 'Properties', calculator: 'Calculator', tenants: 'Tenants', rent: 'Rent Management',
    bills: 'Bills', maintenance: 'Maintenance', reports: 'Reports',
    notifications: 'Notifications', settings: 'Settings'
  };
  const icons = { ...Object.fromEntries(NAV_ITEMS.map((it) => [it.key, it.icon])) };
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><img src="/sakthi-property-icon.png" alt="" /></div>
        <div className="brand-copy"><strong>SAKTHI</strong><span>PROPERTY</span><small>Property &amp; Facility Management</small></div>
      </div>
      <nav className="nav" aria-label="Primary navigation">
        {NAV_ITEMS.map((it) => (
          <button key={it.key} className={`nav-item ${page === it.key ? 'active' : ''}`} onClick={() => setPage(it.key)}>
            <Icon name={icons[it.key]} size={16} />
            <span>{labels[it.key] || it.label}</span>
            {it.key === 'notifications' && unreadCount > 0 && <span className="nav-badge">{unreadCount}</span>}
          </button>
        ))}
      </nav>
      <div className="sidebar-illustration"><div className="cityline" /></div>
      <div className="sidebar-bottom">
        <button className="logout-link" onClick={onLogout}><Icon name="logout" size={15} /> Logout</button>
        <p>Better Properties<br/>Brighter Future</p>
      </div>
    </aside>
  );
}

function Topbar({ notifications, unreadCount, notifOpen, setNotifOpen, onMarkRead, onMarkAllRead, profileOpen, setProfileOpen, user, onLogout, onNavigate }) {
  const notifRef = useRef(null);
  const profileRef = useRef(null);
  useOutsideClick(notifRef, () => setNotifOpen(false));
  useOutsideClick(profileRef, () => setProfileOpen(false));

  return (
    <header className="topbar topbar-no-search">
      <div className="topbar-context">
        <span className="topbar-label">Sakthi Property</span>
      </div>
      <div className="topbar-right">
        <div className="notif-wrap" ref={notifRef}>
          <button className="icon-btn" onClick={() => setNotifOpen((o) => !o)}>
            <Icon name="bell" />
            {unreadCount > 0 && <span className="badge-dot">{unreadCount}</span>}
          </button>
          {notifOpen && (
            <div className="dropdown-panel">
              <div className="dropdown-head"><span>Notifications</span><button className="link-btn" onClick={onMarkAllRead}>Mark all read</button></div>
              <div className="dropdown-list">
                {notifications.length === 0 && <p className="muted small" style={{ padding: '14px' }}>No notifications</p>}
                {notifications.slice(0, 6).map((n) => (
                  <div key={n.id} className={`notif-item ${n.read ? '' : 'unread'}`} onClick={() => onMarkRead(n.id)}>
                    <Icon name={n.type === 'send' ? 'send' : 'alert'} size={15} />
                    <div><p>{n.message}</p><span className="muted small">{formatDate(n.date)}</span></div>
                  </div>
                ))}
              </div>
              <button className="dropdown-footer" onClick={() => { onNavigate('notifications'); setNotifOpen(false); }}>View all</button>
            </div>
          )}
        </div>
        <div className="profile-wrap" ref={profileRef}>
          <div className="profile-trigger" onClick={() => setProfileOpen((o) => !o)}>
            <div className="avatar" aria-hidden="true">{user?.profilePhoto ? <img src={user.profilePhoto} alt="Admin profile" /> : <Icon name="users" size={15} />}</div>
            <div className="profile-text"><strong>{user?.name || user?.username || 'Account'}</strong><span>{user?.role || 'Administrator'}</span></div>
            <Icon name="chevronDown" size={14} />
          </div>
          {profileOpen && (
            <div className="dropdown-panel profile-dropdown">
              <button onClick={() => { onNavigate('settings'); setProfileOpen(false); }}><Icon name="settings" size={14} /> Settings</button>
              <button onClick={() => { setProfileOpen(false); onLogout(); }}><Icon name="logout" size={14} /> Logout</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

/* =========================================================
   DOCUMENT MANAGER
   Unlimited document entries with secure client-side checks.
   ========================================================= */
function normalizeDocumentList(list) {
  return Array.isArray(list) ? list.map((d) => normalizeDocumentValue(d)).filter(Boolean) : [];
}

function legacyDocumentsToList(value, labels) {
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, val]) => {
    const doc = normalizeDocumentValue(val);
    if (!doc) return [];
    if (doc.legacy) return [{ id: uid(), name: labels[key] || key, legacy: true }];
    return [{ ...doc, id: doc.id || uid(), name: doc.name || labels[key] || key }];
  });
}

function DocumentManager({ title, documents, onChange, pushToast, imageOnly = false }) {
  const [draftName, setDraftName] = useState('');
  const [preview, setPreview] = useState(null);
  const [status, setStatus] = useState('');
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const docs = normalizeDocumentList(documents);

  async function addFile(file) {
    if (!file) return;
    setStatus('');
    const error = validateUpload(file, { imageOnly, maxBytes: imageOnly ? PROFILE_PHOTO_MAX_BYTES : DOCUMENT_MAX_BYTES });
    if (error) {
      setStatus(error);
      return;
    }
    try {
      const record = await makeDocumentRecord(file, { imageOnly, maxBytes: imageOnly ? PROFILE_PHOTO_MAX_BYTES : DOCUMENT_MAX_BYTES });
      const named = { ...record, name: safeFileName(draftName || record.name) };
      onChange([...docs, named]);
      setDraftName('');
    } catch (uploadError) {
      setStatus(uploadError.message || 'Could not upload the selected file.');
    }
  }

  function remove(id) {
    onChange(docs.filter((doc) => doc.id !== id));
  }

  return (
    <div className="document-manager">
      <div className="document-manager-head">
        <div>
          <h4>{title}</h4>
          <p className="muted small">Add as many documents as needed. Max {imageOnly ? '5' : '10'} MB per file.</p>
        </div>
        <span className="document-security-note"><Icon name="shield" size={14}/> Secure file checks</span>
      </div>

      <div className="document-add-bar">
        <input className="document-name-input" value={draftName} onChange={(e) => setDraftName(e.target.value)} placeholder="Document name (optional)" maxLength={80} />
        <label className="btn btn-outline btn-sm document-add-btn">
          <input ref={fileInputRef} type="file" accept={imageOnly ? 'image/jpeg,image/png,image/webp' : 'image/jpeg,image/png,image/webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.pdf,.doc,.docx'} onChange={(e) => { const file = e.target.files?.[0]; addFile(file); e.target.value = ''; }} />
          <Icon name="filePlus" size={14}/> Upload file
        </label>
        {!imageOnly && (
          <label className="btn btn-outline btn-sm document-add-btn camera-btn">
            <input ref={cameraInputRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(e) => { const file = e.target.files?.[0]; addFile(file); e.target.value = ''; }} />
            <Icon name="camera" size={14}/> Camera
          </label>
        )}
      </div>

      <div className="document-security-help">Allowed: JPG, PNG, WEBP, PDF, DOC, DOCX. Executable, HTML and SVG files are blocked.</div>
      {status && <div className="document-upload-error" role="alert">{status}</div>}

      {docs.length === 0 ? (
        <div className="document-empty"><Icon name="file" size={20}/><span>No documents added yet.</span></div>
      ) : (
        <div className="document-manager-list">
          {docs.map((doc, index) => (
            <div className="document-manager-row" key={doc.id || `${doc.name}-${index}`}>
              <div className="document-manager-info"><span className="document-manager-index">{index + 1}</span><Icon name="file" size={18}/><div><strong>{doc.name}</strong><small>{doc.legacy ? 'Legacy record' : `${documentStatus(doc)}${doc.size ? ` · ${(doc.size / 1024 / 1024).toFixed(1)} MB` : ''}`}</small></div></div>
              <div className="document-manager-actions">
                {viewableDocument(doc) && <button type="button" className="btn btn-xs btn-outline" onClick={() => setPreview({ doc, title: doc.name })}>View</button>}
                {viewableDocument(doc) && <button type="button" className="btn btn-xs btn-outline" onClick={() => downloadDocument(doc)}><Icon name="download" size={12}/> Download</button>}
                <button type="button" className="btn btn-xs btn-outline" onClick={() => remove(doc.id)} aria-label={`Remove ${doc.name}`}><Icon name="trash" size={12}/></button>
              </div>
            </div>
          ))}
        </div>
      )}
      {preview && <DocumentViewer documentRecord={preview.doc} title={preview.title} onClose={() => setPreview(null)} />}
    </div>
  );
}

/* =========================================================
   PROPERTY FORM
   ========================================================= */
function emptyProperty() {
  return { id: null, mode: 'building', type: 'House', name: '', address: '', state: '', city: '', pincode: '', taxNumber: '', ebNumber: '', length: '', breadth: '', areaSqft: '', lat: '', lng: '', totalFloors: '', floorNumber: '', flatType: '', flatsCount: 1, facingRoad: '', landUse: 'Residential', expectedPrice: '', monthlyMaintenance: '', direction: '', furnished: 'Unfurnished', amenities: [], landmarks: [], additionalDetails: '', ownerName: '', ownerPhone: '', ownerDocuments: { identity: null, ownership: null, addressProof: null }, ownerDocumentsList: [], propertyDocumentsList: [], status: 'Available', rentAmount: '', forSale: false, listed: false };
}

function PropertyForm({ initial, onSave, onCancel, pushToast }) {
  const [form, setForm] = useState(() => {
    const base = emptyProperty();
    if (initial) {
      Object.entries(initial).forEach(([k, v]) => {
        if (v !== null && v !== undefined) base[k] = v;
      });
      base.mode = initial.type === 'Land' ? 'land' : 'building';
    }
    if ((!base.ownerDocumentsList || base.ownerDocumentsList.length === 0) && base.ownerDocuments) base.ownerDocumentsList = legacyDocumentsToList(base.ownerDocuments, { identity: 'Owner ID proof', ownership: 'Ownership / title document', addressProof: 'Owner address proof' });
    return base;
  });
  const [landmarkDraft, setLandmarkDraft] = useState({ name: '', distance: '', type: '' });
  const [amenityDraft, setAmenityDraft] = useState('');
  const landArea = calculateLandArea(form.length, form.breadth);

  function set(field, value) { setForm((f) => ({ ...f, [field]: value })); }
  function toggleAmenity(a) { setForm((f) => ({ ...f, amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a] })); }
  function addAmenity() {
    const value = amenityDraft.trim();
    if (!value) return;
    setForm((f) => ({
      ...f,
      amenities: f.amenities.includes(value) ? f.amenities : [...f.amenities, value],
    }));
    setAmenityDraft('');
  }
  function addLandmark() { if (!landmarkDraft.name) return; setForm((f) => ({ ...f, landmarks: [...f.landmarks, landmarkDraft] })); setLandmarkDraft({ name: '', distance: '', type: '' }); }
  function removeLandmark(i) { setForm((f) => ({ ...f, landmarks: f.landmarks.filter((_, idx) => idx !== i) })); }

  function submit(e) {
    e.preventDefault();
    if (!form.name || !form.address || !form.ownerName || !form.ownerPhone) return;
    onSave({ ...form, areaSqft: form.mode === 'land' ? landArea.squareFeet : form.areaSqft, id: form.id || uid(), type: form.mode === 'land' ? 'Land' : form.type });
  }

  return (
    <form className="form" onSubmit={submit}>
      <div className="segmented">
        <button type="button" className={form.mode === 'building' ? 'active' : ''} onClick={() => set('mode', 'building')}>Building / Flat</button>
        <button type="button" className={form.mode === 'land' ? 'active' : ''} onClick={() => set('mode', 'land')}>Land / Site</button>
      </div>

      <div className="form-section">
        <h4>{form.mode === 'land' ? 'Land details' : 'Building details'}</h4>
        <div className="form-grid">
          <label>{form.mode === 'land' ? 'Site name *' : 'Building name *'}<input required value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
          {form.mode === 'building' && (
            <label>Property type<select value={form.type} onChange={(e) => set('type', e.target.value)}>
              {PROPERTY_TYPES.filter((t) => t !== 'Land').map((t) => <option key={t}>{t}</option>)}
            </select></label>
          )}
          {form.mode === 'land' && (
            <label>Land use<select value={form.landUse} onChange={(e) => set('landUse', e.target.value)}>
              <option>Residential</option><option>Commercial</option><option>Agricultural</option><option>Industrial</option>
            </select></label>
          )}
          <label>
            Occupancy status
            <select value={form.status === 'Occupied' ? 'Occupied' : 'Available'} onChange={(e) => set('status', e.target.value)}>
              <option value="Available">Vacant / Available</option>
              <option value="Occupied">Occupied</option>
            </select>
          </label>
        </div>
      </div>

      <div className="form-section">
        <h4>Property address</h4>
        <div className="form-grid">
          <label className="span-2">Address *<input required value={form.address} onChange={(e) => set('address', e.target.value)} /></label>
          <label>State<input value={form.state} onChange={(e) => set('state', e.target.value)} /></label>
          <label>City<input value={form.city} onChange={(e) => set('city', e.target.value)} /></label>
          <label>Pin code<input value={form.pincode} onChange={(e) => set('pincode', e.target.value)} /></label>
        </div>
      </div>

      <div className="form-section">
        <h4>Property identifiers</h4>
        <div className="form-grid">
          <label>Property tax number<input value={form.taxNumber} onChange={(e) => set('taxNumber', e.target.value)} /></label>
          <label>Electricity / EB number<input value={form.ebNumber} onChange={(e) => set('ebNumber', e.target.value)} /></label>
        </div>
      </div>

      {form.mode === 'land' && (
        <div className="form-section">
          <h4>Land dimensions</h4>
          <div className="form-grid">
            <label>Length (feet)<input type="number" min="0" step="any" value={form.length} onChange={(e) => set('length', e.target.value)} /></label>
            <label>Breadth (feet)<input type="number" min="0" step="any" value={form.breadth} onChange={(e) => set('breadth', e.target.value)} /></label>
          </div>
        </div>
      )}

      {form.mode === 'building' && (
        <div className="form-section">
          <h4>Floor-wise details</h4>
          <div className="form-grid">
            <label>Total floors<input type="number" value={form.totalFloors} onChange={(e) => set('totalFloors', e.target.value)} /></label>
            <label>Floor number<input value={form.floorNumber} onChange={(e) => set('floorNumber', e.target.value)} /></label>
            <label>Flat / unit type<input placeholder="e.g. 2BHK, Shop, Unit A" value={form.flatType} onChange={(e) => set('flatType', e.target.value)} /></label>
            <label>No. of units<input type="number" value={form.flatsCount} onChange={(e) => set('flatsCount', e.target.value)} /></label>
          </div>
        </div>
      )}

      <div className="form-section">
        <h4>Pricing &amp; rent</h4>
        <div className="form-grid">
          <label>Expected price (₹)<input type="number" value={form.expectedPrice} onChange={(e) => set('expectedPrice', e.target.value)} /></label>
          {form.mode === 'building' && (
            <>
              <label>Monthly maintenance (₹)<input type="number" value={form.monthlyMaintenance} onChange={(e) => set('monthlyMaintenance', e.target.value)} /></label>
              <label>Monthly rent (₹)<input type="number" value={form.rentAmount} onChange={(e) => set('rentAmount', e.target.value)} /></label>
              <label>Direction<select value={form.direction} onChange={(e) => set('direction', e.target.value)}><option value="">Select</option>{DIRECTIONS.map((d) => <option key={d}>{d}</option>)}</select></label>
              <label>Furnished type<select value={form.furnished} onChange={(e) => set('furnished', e.target.value)}>{FURNISHED_TYPES.map((f) => <option key={f}>{f}</option>)}</select></label>
            </>
          )}
        </div>
      </div>

      {form.mode === 'building' && (
        <div className="form-section">
          <h4>Amenities</h4>
          <div className="form-grid">
            <label>Custom amenity<input value={amenityDraft} onChange={(e) => setAmenityDraft(e.target.value)} placeholder="e.g. Rooftop deck" /></label>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={addAmenity}><Icon name="plus" size={14} /> Add amenity</button>
          <div className="checkbox-grid">
            {AMENITIES_LIST.map((a) => (
              <label key={a} className="checkbox"><input type="checkbox" checked={form.amenities.includes(a)} onChange={() => toggleAmenity(a)} /> {a}</label>
            ))}
          </div>
          {form.amenities.length > 0 && (
            <ul className="chip-list">
              {form.amenities.map((a, i) => (
                <li key={`${a}-${i}`} className="chip">{a}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="form-section">
        <h4>Nearby landmarks</h4>
        <div className="form-grid">
          <label>Landmark<input value={landmarkDraft.name} onChange={(e) => setLandmarkDraft((d) => ({ ...d, name: e.target.value }))} /></label>
          <label>Distance (km)<input type="number" value={landmarkDraft.distance} onChange={(e) => setLandmarkDraft((d) => ({ ...d, distance: e.target.value }))} /></label>
          <label>Type<input placeholder="Hospital, School..." value={landmarkDraft.type} onChange={(e) => setLandmarkDraft((d) => ({ ...d, type: e.target.value }))} /></label>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={addLandmark}><Icon name="plus" size={14} /> Add landmark</button>
        {form.landmarks.length > 0 && (
          <ul className="chip-list">
            {form.landmarks.map((l, i) => (
              <li key={i} className="chip">{l.name} · {l.distance}km · {l.type}<button type="button" onClick={() => removeLandmark(i)}><Icon name="x" size={11} /></button></li>
            ))}
          </ul>
        )}
      </div>

      <div className="form-section">
        <h4>Owner &amp; additional details</h4>
        <div className="form-grid">
          <label className="span-2">Additional details<textarea rows="2" value={form.additionalDetails} onChange={(e) => set('additionalDetails', e.target.value)} /></label>
          <label>Owner name *<input required value={form.ownerName} onChange={(e) => set('ownerName', e.target.value)} /></label>
          <label>Phone number *<input required value={form.ownerPhone} onChange={(e) => set('ownerPhone', e.target.value)} /></label>
          <label>Status<select value={form.status} onChange={(e) => set('status', e.target.value)}><option>Available</option><option>Occupied</option></select></label>
        </div>
        <div className="form-section documents-subsection">
          <DocumentManager title="Owner documents" documents={form.ownerDocumentsList || []} onChange={(list) => set('ownerDocumentsList', list)} pushToast={pushToast} />
          <DocumentManager title="Property documents" documents={form.propertyDocumentsList || []} onChange={(list) => set('propertyDocumentsList', list)} pushToast={pushToast} />
        </div>
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary">{initial ? 'Save changes' : 'Add property'}</button>
      </div>
    </form>
  );
}

/* =========================================================
   TENANT FORM
   ========================================================= */
function emptyTenant() {
  return { id: null, propertyId: '', fullName: '', dob: '', gender: '', maritalStatus: '', livingInHouse: 'Yes', education: '', occupation: '', religion: '', phone: '', email: '', nativeAddress: '', workAddress: '', familyCount: 0, familyMembers: [], documents: { idProof: null, addressProof: null, panProof: null }, documentsList: [], rehotraType: '', rehotraNumber: '', rentAmount: '', advanceAmount: '', maintenanceFee: '', brokerageFee: '', dateOfComing: '', dateOfLeaving: '', status: 'Active', rentHistory: [] };
}

function toDateInputValue(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const dt = new Date(value);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString().slice(0, 10);
}

function TenantForm({ initial, properties, tenants = [], onSave, onCancel, pushToast }) {
  // A property can only have one active tenant; the tenant being edited keeps their own property
  const occupiedBy = (propertyId) => tenants.find((t) => t.propertyId === propertyId && t.status !== 'Archived' && t.id !== initial?.id);
  const [form, setForm] = useState(() => {
    const base = emptyTenant();
    if (initial) {
      Object.entries(initial).forEach(([k, v]) => {
        if (v !== null && v !== undefined) base[k] = v;
      });
      base.dob = toDateInputValue(initial.dob);
      base.dateOfComing = toDateInputValue(initial.dateOfComing);
      base.dateOfLeaving = toDateInputValue(initial.dateOfLeaving);
    }
    if ((!base.documentsList || base.documentsList.length === 0) && base.documents) base.documentsList = legacyDocumentsToList(base.documents, { idProof: 'ID proof', addressProof: 'Address proof', panProof: 'PAN proof' });
    return base;
  });
  const [memberDraft, setMemberDraft] = useState({ relation: '', name: '', phone: '' });
  const [tenantPhoto, setTenantPhoto] = useState(initial?.profilePhoto || null);
  const [propertySearch, setPropertySearch] = useState('');

  function set(f, v) { setForm((s) => ({ ...s, [f]: v })); }
  async function setDoc(k, event) {
    try {
      const rec = await makeDocumentRecord(event.target.files?.[0]);
      setForm((s) => ({ ...s, documents: { ...s.documents, [k]: rec } }));
    } catch (error) { pushToast(error.message || 'Could not upload the selected file.', 'danger'); }
  }
  async function setProfilePhoto(event) {
    try {
      const rec = await makeDocumentRecord(event.target.files?.[0], { imageOnly: true, maxBytes: PROFILE_PHOTO_MAX_BYTES });
      setTenantPhoto(rec.fileUrl || rec.dataUrl);
    } catch (error) { pushToast(error.message || 'Could not upload the selected photo.', 'danger'); }
  }
  function addMember() { if (!memberDraft.name) return; setForm((s) => ({ ...s, familyMembers: [...s.familyMembers, memberDraft], familyCount: s.familyMembers.length + 1 })); setMemberDraft({ relation: '', name: '', phone: '' }); }
  function removeMember(i) { setForm((s) => ({ ...s, familyMembers: s.familyMembers.filter((_, idx) => idx !== i), familyCount: Math.max(0, s.familyMembers.length - 1) })); }

  function submit(e) {
    e.preventDefault();
    if (!form.fullName || !form.phone || !form.propertyId) return;
    const holder = occupiedBy(form.propertyId);
    if (holder) { pushToast?.(`This property is already occupied by ${holder.fullName || 'another tenant'}`); return; }
    onSave({ ...form, id: form.id || uid(), documents: { ...(form.documents || {}) }, profilePhoto: tenantPhoto || form.profilePhoto || null, rentHistory: form.rentHistory || [] });
  }

  return (
    <form className="form" onSubmit={submit}>
      <div className="form-section">
        <h4>Personal details</h4>
        <div className="tenant-photo-row"><div className="tenant-photo-preview">{tenantPhoto ? <img src={tenantPhoto} alt="Tenant profile" /> : <Icon name="user" size={24} />}</div><label className="file-upload-btn btn btn-outline btn-sm"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={setProfilePhoto} />{tenantPhoto ? 'Change photo' : 'Add profile photo'}</label></div>
        <div className="photo-upload"><div className="photo-circle"><Icon name="users" size={22} /></div><span className="muted small">Tenant profile photo</span></div>
        <div className="form-grid">
          <label>Full name *<input required value={form.fullName} onChange={(e) => set('fullName', e.target.value)} /></label>
          <label>Date of birth<input type="date" value={form.dob} onChange={(e) => set('dob', e.target.value)} /></label>
          <label>Gender<select value={form.gender} onChange={(e) => set('gender', e.target.value)}><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select></label>
          <label>Marital status<select value={form.maritalStatus} onChange={(e) => set('maritalStatus', e.target.value)}><option value="">Select</option><option>Single</option><option>Married</option></select></label>
          <label>Living in house<select value={form.livingInHouse} onChange={(e) => set('livingInHouse', e.target.value)}><option>Yes</option><option>No</option><option>Partially</option></select></label>
          <label>Education<input value={form.education} onChange={(e) => set('education', e.target.value)} /></label>
          <label>Occupation<input value={form.occupation} onChange={(e) => set('occupation', e.target.value)} /></label>
          <label>Religion<input value={form.religion} onChange={(e) => set('religion', e.target.value)} /></label>
          <label>Phone number *<input required value={form.phone} onChange={(e) => set('phone', e.target.value)} /></label>
          <label>Email address<input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></label>
          <label className="span-2">Native address<textarea rows="2" value={form.nativeAddress} onChange={(e) => set('nativeAddress', e.target.value)} /></label>
          <label className="span-2">Work address<textarea rows="2" value={form.workAddress} onChange={(e) => set('workAddress', e.target.value)} /></label>
        </div>
      </div>

      <div className="form-section">
        <h4>Assign property</h4>
        <div className="property-search-row"><div className="search-box property-picker-search"><Icon name="search" size={17}/><input placeholder="Search flat, house, complex..." value={propertySearch} onChange={(e)=>setPropertySearch(e.target.value)} /></div></div>
        <div className="property-picker-list">
          {properties.filter((p)=>{ const q=propertySearch.trim().toLowerCase(); return !q || `${p.name} ${p.type} ${p.address} ${p.city} ${p.flatType||''}`.toLowerCase().includes(q); }).map((p)=>{ const holder = occupiedBy(p.id); return <button type="button" key={p.id} disabled={!!holder} title={holder ? `Occupied by ${holder.fullName || 'another tenant'}` : undefined} className={`property-picker-option ${form.propertyId===p.id?'selected':''} ${holder?'occupied':''}`} onClick={()=>!holder && set('propertyId',p.id)}><span><strong>{p.name}</strong><small>{holder ? `Occupied · ${holder.fullName || 'tenant'}` : `${p.type} · ${p.flatType || 'Property'} · ${p.address}`}</small></span>{holder ? <Badge text="Occupied" tone="default" /> : form.propertyId===p.id && <Icon name="check" size={15}/>}</button>; })}
          {properties.length>0 && properties.filter((p)=>{ const q=propertySearch.trim().toLowerCase(); return !q || `${p.name} ${p.type} ${p.address} ${p.city} ${p.flatType||''}`.toLowerCase().includes(q); }).length===0 && <p className="muted small">No matching property found.</p>}
        </div>
        <input type="hidden" required value={form.propertyId} onChange={()=>{}} />
      </div>

      <div className="form-section">
        <h4>Family details</h4>
        <div className="counter-row">
          <span>Total no. of people</span>
          <div className="counter">
            <button type="button" onClick={() => set('familyCount', Math.max(0, (form.familyCount || 0) - 1))}>−</button>
            <span>{form.familyCount || 0}</span>
            <button type="button" onClick={() => set('familyCount', (form.familyCount || 0) + 1)}>+</button>
          </div>
        </div>
        <div className="form-grid">
          <label>Relation<select value={memberDraft.relation} onChange={(e) => setMemberDraft((d) => ({ ...d, relation: e.target.value }))}><option value="">Select</option>{RELATIONS.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label>Family member name<input value={memberDraft.name} onChange={(e) => setMemberDraft((d) => ({ ...d, name: e.target.value }))} /></label>
          <label>Phone number<input value={memberDraft.phone} onChange={(e) => setMemberDraft((d) => ({ ...d, phone: e.target.value }))} /></label>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={addMember}><Icon name="plus" size={14} /> Add member</button>
        {form.familyMembers.length > 0 && (
          <ul className="chip-list">
            {form.familyMembers.map((m, i) => (
              <li key={i} className="chip">{m.name} ({m.relation}) — {m.phone}<button type="button" onClick={() => removeMember(i)}><Icon name="x" size={11} /></button></li>
            ))}
          </ul>
        )}
      </div>

      <div className="form-section">
        <DocumentManager title="Tenant documents" documents={form.documentsList || []} onChange={(list) => set('documentsList', list)} pushToast={pushToast} />
        <div className="form-grid">
          <label>Rehotra ID type<select value={form.rehotraType} onChange={(e) => set('rehotraType', e.target.value)}><option value="">Select document</option>{DOCUMENT_TYPES.map((d) => <option key={d}>{d}</option>)}</select></label>
          <label>Document number<input value={form.rehotraNumber} onChange={(e) => set('rehotraNumber', e.target.value)} /></label>
        </div>
      </div>

      <div className="form-section">
        <h4>Rent, advance &amp; brokerage</h4>
        <div className="form-grid">
          <label>Rent amount (₹)<input type="number" value={form.rentAmount} onChange={(e) => set('rentAmount', e.target.value)} /></label>
          <label>Advance paid (₹)<input type="number" value={form.advanceAmount} onChange={(e) => set('advanceAmount', e.target.value)} /></label>
          <label>Maintenance fee (₹)<input type="number" value={form.maintenanceFee} onChange={(e) => set('maintenanceFee', e.target.value)} /></label>
          <label>Brokerage fee (₹)<input type="number" value={form.brokerageFee} onChange={(e) => set('brokerageFee', e.target.value)} /></label>
          <label>Date of coming<input type="date" value={form.dateOfComing} onChange={(e) => set('dateOfComing', e.target.value)} /></label>
          <label>Date of leaving<input type="date" value={form.dateOfLeaving} onChange={(e) => set('dateOfLeaving', e.target.value)} /></label>
        </div>
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary">{initial ? 'Save changes' : 'Save tenant'}</button>
      </div>
    </form>
  );
}

/* =========================================================
   DASHBOARD PAGE
   ========================================================= */
export function DashboardPage({ properties, tenants, bills, notifications, setPage, onNavigateToProperties }) {
  const now = new Date();
  const handleNavProps = (filter) => {
    if (onNavigateToProperties) onNavigateToProperties(filter);
    else setPage('properties');
  };

  const stats = useMemo(() => {
    const total = properties.length;
    const occupied = properties.filter((p) => p.status === 'Occupied').length;
    const available = properties.filter((p) => p.status !== 'Occupied').length;
    const totalUnits = properties.reduce((s, p) => s + (Number(p.flatsCount) || 1), 0);
    const totalTenants = tenants.filter((t) => t.status !== 'Archived').length;
    const currentMonth = MONTHS[now.getMonth()];
    const currentYear = now.getFullYear();
    const rent = calculateMonthlyRentStats(tenants, currentMonth, currentYear);
    const { rentCollected, rentPending, rentOverdue, overdueTenants, expectedRent } = rent;
    const electricity = bills.reduce((s, b) => s + Number(b.amount || 0), 0);
    return { total, occupied, available, totalUnits, totalTenants, rentCollected, rentPending, rentOverdue, overdueTenants, expectedRent, electricity };
  }, [properties, tenants, bills, now.getMonth(), now.getFullYear()]);

  const barData = useMemo(() => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const name = MONTHS[d.getMonth()];
      let expected = 0, collected = 0;
      tenants.forEach((t) => (t.rentHistory || []).forEach((r) => {
        if (r.month === name && Number(r.year) === d.getFullYear()) {
          const total = effectiveRentDue(r, t);
          const paid = Number(r.paidAmount !== undefined ? r.paidAmount : (r.status === 'Paid' ? total : 0));
          collected += paid;
          expected += total;
        }
      }));
      // This month follows the live dashboard figures; past months come from rent history
      if (i === 0) { expected = stats.expectedRent; collected = stats.rentCollected; }
      months.push({ label: name.slice(0, 3), expected, collected });
    }
    return months;
  }, [tenants, stats.expectedRent, stats.rentCollected, now.getMonth(), now.getFullYear()]);

  const isType = (p, ...keys) => {
    const t = String(p.type || '').trim().toLowerCase();
    const mode = String(p.mode || '').trim().toLowerCase();
    return keys.some((k) => t === k || t.includes(k) || (k === 'land' && mode === 'land'));
  };

  const propertyTypes = [
    { label: 'Houses', value: properties.filter(p => isType(p, 'house', 'flat', 'apart', 'resident', 'villa')).length, color: '#214a91', type: 'House' },
    { label: 'Offices', value: properties.filter(p => isType(p, 'office', 'commercial', 'shop')).length, color: '#e0a83b', type: 'Office' },
    { label: 'Complexes', value: properties.filter(p => isType(p, 'complex', 'building')).length, color: '#7f8fc8', type: 'Complex' },
    { label: 'Godowns', value: properties.filter(p => isType(p, 'godown', 'warehouse', 'storage', 'shed')).length, color: '#10b981', type: 'Godown' },
    { label: 'Lands', value: properties.filter(p => isType(p, 'land', 'plot', 'site', 'farm')).length, color: '#9333ea', type: 'Land' },
  ];
  const totalType = propertyTypes.reduce((s, x) => s + x.value, 0);
  const rentStatus = [
    { label: 'Paid', value: stats.rentCollected, color: '#214a91' },
    { label: 'Due Soon', value: stats.rentPending, color: '#e0a83b' },
    { label: 'Overdue', value: stats.rentOverdue, color: '#d97979' },
    { label: 'Vacant', value: stats.available, color: '#7f8fc8' },
  ];
  const recent = notifications.slice(0, 4);

  return (
    <div className="dashboard-page">
      <div className="dashboard-topline">
        <div className="welcome-block">
          <div className="welcome-copy"><h1>Good Morning, Admin</h1><p>Here's your property overview</p></div>
        </div>
        <div className="dashboard-actions">
          <div className="today-btn"><span>Today</span><b>{now.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</b></div>
          <button className="property-filter" onClick={() => handleNavProps({ status: 'All', type: 'All' })}><Icon name="building" size={14}/> All Properties</button>
        </div>
      </div>

      <div className="reference-stats">
        <StatCard onClick={() => handleNavProps({ status: 'All', type: 'All' })} icon="building" label="Total Properties" value={stats.total} sub={stats.total ? `${stats.total} properties on record` : 'No properties yet'} tone="gold" />
        <StatCard onClick={() => handleNavProps({ status: 'Occupied' })} icon="users" label="Occupied Properties" value={stats.occupied} sub={stats.total ? `${Math.round(stats.occupied / stats.total * 100)}% occupancy` : '0% occupancy'} tone="green" />
        <StatCard onClick={() => handleNavProps({ status: 'Available' })} icon="home" label="Vacant Properties" value={stats.available} sub={stats.total ? `${Math.round(stats.available / stats.total * 100)}% vacant` : '0% vacant'} tone="purple" />
        <StatCard onClick={() => setPage('tenants')} icon="users" label="Total Tenants" value={stats.totalTenants} sub="Active tenants" tone="blue" />
        <StatCard onClick={() => setPage('rent')} icon="cash" label="Expected Rent" value={formatCurrency(stats.expectedRent)} sub="This month" tone="purple" />
        <StatCard onClick={() => setPage('rent')} icon="check" label="Rent Collected" value={formatCurrency(stats.rentCollected)} sub={stats.rentCollected + stats.rentPending + stats.rentOverdue ? `${Math.round(stats.rentCollected/(stats.rentCollected+stats.rentPending+stats.rentOverdue)*100)}% of expected` : '0% of expected'} tone="green" />
        <StatCard onClick={() => setPage('rent')} icon="cash" label="Rent Pending" value={formatCurrency(stats.rentPending)} sub={stats.rentCollected + stats.rentPending + stats.rentOverdue ? `${Math.round(stats.rentPending/(stats.rentCollected+stats.rentPending+stats.rentOverdue)*100)}% of expected` : '0% of expected'} tone="gold" />
        <StatCard onClick={() => setPage('rent')} icon="alert" label="Overdue Rent" value={formatCurrency(stats.rentOverdue)} sub={`${stats.overdueTenants} tenants`} tone="red" />
      </div>

      <div className="dashboard-grid-three">
        <section className="dash-panel property-overview-panel">
          <div className="panel-title"><div><h3>Property Type Overview</h3><p>Total properties by type</p></div></div>
          <div className="donut-layout">
            <DonutChart segments={propertyTypes.filter(x=>x.value>0)} size={112} thickness={18} centerText={properties.length || totalType}/>
            <div className="reference-legend">{propertyTypes.map((x)=><div key={x.label} className="legend-clickable" title={`Filter by ${x.label}`} onClick={() => handleNavProps({ type: x.type, status: 'All' })}><i style={{background:x.color}}/><span>{x.label}</span><b>{x.value}</b></div>)}</div>
          </div>
        </section>
        <section className="dash-panel monthly-panel">
          <div className="panel-title"><div><h3>Monthly Rent Collection</h3><p>Expected &amp; collected</p></div><div className="mini-legend"><span><i className="expected-dot"/>Expected</span><span><i className="collected-dot"/>Collected</span></div></div>
          <BarChart data={barData} keys={['expected','collected']} colors={['#efb54b','#214a91']} height={145}/>
        </section>
        <section className="dash-panel rent-status-panel">
          <div className="panel-title"><div><h3>Rent Status</h3><p>Current portfolio</p></div></div>
          <div className="rent-status-layout"><DonutChart segments={rentStatus.filter(x=>x.value>0)} size={116} thickness={18} centerText={formatCompactCurrency(rentStatus.reduce((sum, x) => sum + Number(x.value || 0), 0))}/><div className="reference-legend">{rentStatus.map((x)=><div key={x.label} className={(x.label === 'Due Soon' || x.label === 'Overdue') ? 'rent-legend-clickable' : ''} onClick={(x.label === 'Due Soon' || x.label === 'Overdue') ? () => setPage('rent') : (x.label === 'Vacant' ? () => handleNavProps({ status: 'Available' }) : undefined)}><i style={{background:x.color}}/><span>{x.label}</span><b>{x.value}</b></div>)}</div></div>
        </section>
      </div>

      <div className="dashboard-bottom-grid">
        <section className="dash-panel quick-panel">
          <div className="panel-title"><div><h3>Quick Actions</h3><p>Get things done faster</p></div></div>
          <div className="quick-actions">
            <button title="Add Property" onClick={()=>setPage('properties')}>
              <span className="quick-action-icon"><Icon name="building"/></span>
              <span className="quick-action-label">Add Property</span>
              <span className="quick-action-arrow">→</span>
            </button>
            <button title="Add Tenant" onClick={()=>setPage('tenants')}>
              <span className="quick-action-icon"><Icon name="users"/></span>
              <span className="quick-action-label">Add Tenant</span>
              <span className="quick-action-arrow">→</span>
            </button>
            <button title="Record Rent" onClick={()=>setPage('rent')}>
              <span className="quick-action-icon"><Icon name="cash"/></span>
              <span className="quick-action-label">Record Rent</span>
              <span className="quick-action-arrow">→</span>
            </button>
            <button title="Tenant Messages" onClick={()=>setPage('whatsapp')}>
              <span className="quick-action-icon"><Icon name="phone"/></span>
              <span className="quick-action-label">Tenant Messages</span>
              <span className="quick-action-arrow">→</span>
            </button>
            <button title="Generate Report" onClick={()=>setPage('reports')}>
              <span className="quick-action-icon"><Icon name="file"/></span>
              <span className="quick-action-label">Generate Report</span>
              <span className="quick-action-arrow">→</span>
            </button>
          </div>
        </section>
        <section className="dash-panel activity-panel">
          <div className="panel-title"><h3>Recent Activity</h3><button className="link-btn" onClick={()=>setPage('notifications')}>View All</button></div>
          <div className="reference-activity">
            {recent.length ? recent.map(n=><div className="activity-row" key={n.id}><div className="activity-icon"><Icon name={n.type === 'send' ? 'send' : 'check'} size={13}/></div><div><b>{n.message}</b><span>{formatDate(n.date)}</span></div></div>) : <div className="reference-empty"><Icon name="bell" size={22}/><span>No recent activity</span><small>Activities will appear here once there is data.</small></div>}
          </div>
        </section>
      </div>
    </div>
  );
}
function BackButton({ onBack }) {
  return (
    <button type="button" className="btn btn-outline back-button" onClick={onBack}>
      <Icon name="arrowLeft" size={16} /> Back
    </button>
  );
}

function LandCalculatorPanel() {
  const [length, setLength] = useState('');
  const [breadth, setBreadth] = useState('');
  const landArea = calculateLandArea(length, breadth);

  return (
    <section className="card" aria-labelledby="land-calculator-heading">
      <div className="card-head"><h3 id="land-calculator-heading">Land area calculator</h3></div>
      <div className="form-grid">
        <label>Length (feet)<input type="number" min="0" step="any" value={length} onChange={(event) => setLength(event.target.value)} /></label>
        <label>Breadth (feet)<input type="number" min="0" step="any" value={breadth} onChange={(event) => setBreadth(event.target.value)} /></label>
      </div>
      <div className="area-conversion-results" aria-live="polite">
        <span><b>{landArea.squareFeet.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</b> sq ft</span>
        <span><b>{landArea.acres.toLocaleString('en-IN', { maximumFractionDigits: 6 })}</b> acres</span>
        <span><b>{landArea.cents.toLocaleString('en-IN', { maximumFractionDigits: 4 })}</b> cents</span>
        <span><b>{landArea.kuli.toLocaleString('en-IN', { maximumFractionDigits: 4 })}</b> kuli</span>
      </div>
      <p className="muted small">Area is calculated as length × breadth. 1 kuli = 144 sq ft.</p>
    </section>
  );
}

function StandardCalculatorPanel() {
  const [display, setDisplay] = useState('0');
  const [storedValue, setStoredValue] = useState(null);
  const [pendingOperation, setPendingOperation] = useState(null);
  const [replaceDisplay, setReplaceDisplay] = useState(false);

  function enterDigit(digit) {
    if (display === 'Error' || replaceDisplay) {
      setDisplay(digit);
      setReplaceDisplay(false);
      return;
    }
    setDisplay(display === '0' ? digit : display.length < 14 ? `${display}${digit}` : display);
  }

  function enterDecimal() {
    if (display === 'Error' || replaceDisplay) {
      setDisplay('0.');
      setReplaceDisplay(false);
    } else if (!display.includes('.')) {
      setDisplay(`${display}.`);
    }
  }

  function clear() {
    setDisplay('0');
    setStoredValue(null);
    setPendingOperation(null);
    setReplaceDisplay(false);
  }

  function calculate(first, second, operation) {
    const result = operation === '+' ? first + second
      : operation === '−' ? first - second
        : operation === '×' ? first * second
          : second === 0 ? NaN : first / second;
    return Number.isFinite(result) ? String(Number(result.toPrecision(12))) : 'Error';
  }

  function chooseOperation(operation) {
    const current = Number(display);
    const nextDisplay = pendingOperation && !replaceDisplay
      ? calculate(storedValue, current, pendingOperation)
      : display;
    setDisplay(nextDisplay);
    setStoredValue(Number(nextDisplay));
    setPendingOperation(operation);
    setReplaceDisplay(true);
  }

  function showResult() {
    if (!pendingOperation || storedValue === null) return;
    setDisplay(calculate(storedValue, Number(display), pendingOperation));
    setStoredValue(null);
    setPendingOperation(null);
    setReplaceDisplay(true);
  }

  function toggleSign() {
    if (display !== 'Error' && Number(display) !== 0) setDisplay(String(Number(display) * -1));
  }

  function applyPercent() {
    if (display !== 'Error') setDisplay(String(Number(display) / 100));
  }

  function removeDigit() {
    if (display === 'Error' || replaceDisplay) {
      setDisplay('0');
      setReplaceDisplay(false);
      return;
    }
    setDisplay(display.length > 1 ? display.slice(0, -1) : '0');
  }

  const keys = [
    { label: 'AC', action: clear, style: 'utility' },
    { label: '+/−', action: toggleSign, style: 'utility' },
    { label: '%', action: applyPercent, style: 'utility' },
    { label: '÷', action: () => chooseOperation('÷'), style: 'operation' },
    ...['7', '8', '9'].map((digit) => ({ label: digit, action: () => enterDigit(digit) })),
    { label: '×', action: () => chooseOperation('×'), style: 'operation' },
    ...['4', '5', '6'].map((digit) => ({ label: digit, action: () => enterDigit(digit) })),
    { label: '−', action: () => chooseOperation('−'), style: 'operation' },
    ...['1', '2', '3'].map((digit) => ({ label: digit, action: () => enterDigit(digit) })),
    { label: '+', action: () => chooseOperation('+'), style: 'operation' },
    { label: '0', action: () => enterDigit('0'), style: 'zero' },
    { label: '.', action: enterDecimal },
    { label: '⌫', action: removeDigit, style: 'utility', ariaLabel: 'Backspace' },
    { label: '=', action: showResult, style: 'equals' },
  ];

  return (
    <section className="calculator-panel" aria-label="Standard calculator">
      <div className="calculator-expression" aria-label="Pending calculation">
        {pendingOperation && storedValue !== null ? `${storedValue} ${pendingOperation}` : ''}
      </div>
      <output className="calculator-display" aria-label="Calculator display" aria-live="polite">{display}</output>
      <div className="calculator-keys">
        {keys.map((key) => (
          <button
            key={key.label}
            type="button"
            className={`calculator-key ${key.style || ''}`}
            aria-label={key.ariaLabel || key.label}
            onClick={key.action}
          >
            {key.label}
          </button>
        ))}
      </div>
    </section>
  );
}

function CalculatorPage({ onBack }) {
  const [mode, setMode] = useState('standard');

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <BackButton onBack={onBack} />
          <h2>Calculator</h2>
        </div>
      </div>
      <div className="calculator-mode-switch" role="group" aria-label="Calculator mode">
        <button type="button" className={mode === 'standard' ? 'active' : ''} aria-pressed={mode === 'standard'} onClick={() => setMode('standard')}>Standard</button>
        <button type="button" className={mode === 'land' ? 'active' : ''} aria-pressed={mode === 'land'} onClick={() => setMode('land')}>Land area</button>
      </div>
      {mode === 'standard' ? <StandardCalculatorPanel /> : <LandCalculatorPanel />}
    </div>
  );
}

/* =========================================================
   PROPERTIES PAGE
   ========================================================= */
function PropertiesPage({ properties, filter = { status: 'All', type: 'All' }, onFilterChange, onAdd, onUpdate, onDelete, onToggleSale, pushToast, onBack }) {
  const [typeFilter, setTypeFilter] = useState(filter?.type || 'All');
  const [statusFilter, setStatusFilter] = useState(filter?.status || 'All');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    if (filter?.type) setTypeFilter(filter.type);
    if (filter?.status) setStatusFilter(filter.status);
  }, [filter?.type, filter?.status]);

  const search = query.trim().toLowerCase();
  const occupiedCount = properties.filter((p) => String(p.status || '').toLowerCase() === 'occupied').length;
  const vacantCount = properties.length - occupiedCount;

  const filtered = properties.filter((p) => {
    const name = String(p.name || '').toLowerCase();
    const address = String(p.address || '').toLowerCase();
    const pType = String(p.type || '').toLowerCase();
    const fType = String(typeFilter).toLowerCase();
    const matchesType = typeFilter === 'All'
      || p.type === typeFilter
      || pType === fType
      || (fType === 'godown' && (pType.includes('godown') || pType.includes('warehouse') || pType.includes('storage') || pType.includes('shed')))
      || (fType === 'land' && (pType.includes('land') || pType.includes('plot') || pType.includes('site') || pType.includes('farm') || p.mode === 'land'));

    const isOccupied = String(p.status || '').toLowerCase() === 'occupied';
    const matchesStatus = statusFilter === 'All'
      || (statusFilter === 'Occupied' && isOccupied)
      || ((statusFilter === 'Available' || statusFilter === 'Vacant') && !isOccupied);
    const matchesQuery = !search || name.includes(search) || address.includes(search);
    return matchesType && matchesStatus && matchesQuery;
  });

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <BackButton onBack={onBack} />
          <h2>Properties</h2>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setModalOpen(true); }}><Icon name="plus" size={16} /> Add property</button>
      </div>
      <div className="toolbar properties-toolbar">
        <div className="search-box"><Icon name="search" size={16} /><input placeholder="Search by name or address" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <div className="status-filter-pills" role="tablist" aria-label="Filter properties by status">
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'All' ? 'active' : ''}`}
            onClick={() => { setStatusFilter('All'); if (onFilterChange) onFilterChange((f) => ({ ...f, status: 'All' })); }}
          >
            All ({properties.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'Occupied' ? 'active' : ''}`}
            onClick={() => { setStatusFilter('Occupied'); if (onFilterChange) onFilterChange((f) => ({ ...f, status: 'Occupied' })); }}
          >
            Occupied ({occupiedCount})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'Available' || statusFilter === 'Vacant' ? 'active' : ''}`}
            onClick={() => { setStatusFilter('Available'); if (onFilterChange) onFilterChange((f) => ({ ...f, status: 'Available' })); }}
          >
            Vacant ({vacantCount})
          </button>
        </div>
        <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); if (onFilterChange) onFilterChange((f) => ({ ...f, type: e.target.value })); }}>
          <option value="All">All types</option>
          {PROPERTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="grid-cards">
        {filtered.length === 0 && <EmptyState text="No properties found" actionLabel="Add property" onAction={() => { setEditing(null); setModalOpen(true); }} />}
        {filtered.map((p) => {
          const isOccupied = String(p.status || '').toLowerCase() === 'occupied';
          return (
            <div className="property-card" key={p.id}>
              <div className="property-card-top">
                <Badge text={p.type} tone="info" />
                <button
                  type="button"
                  className="status-toggle-btn"
                  title={`Click to mark as ${isOccupied ? 'Vacant' : 'Occupied'}`}
                  onClick={() => {
                    const nextStatus = isOccupied ? 'Available' : 'Occupied';
                    onUpdate({ ...p, status: nextStatus });
                    pushToast(`Property marked as ${nextStatus === 'Occupied' ? 'Occupied' : 'Vacant'}`);
                  }}
                >
                  <Badge text={isOccupied ? 'Occupied' : 'Vacant'} tone={isOccupied ? 'success' : 'default'} />
                </button>
              </div>
            <h3>{p.name}</h3>
            <p className="muted small"><Icon name="mapPin" size={13} /> {p.address}, {p.city}</p>
            <div className="property-card-actions">
              <button className="icon-btn" title="Edit" onClick={() => { setEditing(p); setModalOpen(true); }}><Icon name="edit" size={15} /></button>
              <button className={`btn btn-xs ${p.forSale ? 'btn-warning' : 'btn-outline'}`} onClick={() => onToggleSale(p.id)}>{p.forSale ? 'Listed ✓' : 'List for sale'}</button>
              <button className="icon-btn danger" title="Delete" onClick={() => setConfirmDelete(p)}><Icon name="trash" size={15} /></button>
            </div>
          </div>
          );
        })}
      </div>
      {modalOpen && (
        <Modal title={editing ? 'Edit property' : 'Add property'} onClose={() => setModalOpen(false)} wide>
          <PropertyForm
            initial={editing}
            onCancel={() => setModalOpen(false)}
            pushToast={pushToast}
            onSave={async (obj) => {
              try {
                if (editing) {
                  onUpdate(obj);
                  pushToast('Property updated');
                } else {
                  await onAdd(obj);
                  pushToast('Property added successfully');
                }
                setModalOpen(false);
              } catch (error) {
                console.error('Property save error:', error);
                pushToast(error.message || 'Failed to save property', 'danger');
              }
            }}
          />
        </Modal>
      )}
      {confirmDelete && (
        <ConfirmDialog title="Delete property" message={`Delete ${confirmDelete.name}? This cannot be undone.`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={() => { onDelete(confirmDelete.id); pushToast('Property deleted', 'danger'); setConfirmDelete(null); }} />
      )}
    </div>
  );
}

/* =========================================================
   TENANTS PAGE
   ========================================================= */
export function TenantsPage({ tenants, properties, bills, onAdd, onUpdate, onArchive, onRestore, onSettleAndArchive, pushToast, onBack }) {
  const [buildingFilter, setBuildingFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [historyOf, setHistoryOf] = useState(null);
  const [detailOf, setDetailOf] = useState(null);
  const [viewDocument, setViewDocument] = useState(null);
  const [confirmArchive, setConfirmArchive] = useState(null);
  const [closingBillTenant, setClosingBillTenant] = useState(null);

  const list = tenants
    .filter((t) => (showArchived ? t.status === 'Archived' : t.status !== 'Archived'))
    .filter((t) => buildingFilter === 'All' || t.propertyId === buildingFilter)
    .filter((t) => {
      const search = query.trim().toLowerCase();
      const name = String(t.fullName || '').toLowerCase();
      const phone = String(t.phone || '').toLowerCase();
      return !search || name.includes(search) || phone.includes(search);
    });

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <BackButton onBack={onBack} />
          <h2>Tenants</h2>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setModalOpen(true); }}><Icon name="plus" size={16} /> Add tenant</button>
      </div>
      <div className="toolbar">
        <div className="search-box"><Icon name="search" size={16} /><input placeholder="Search by name or phone" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <select value={buildingFilter} onChange={(e) => setBuildingFilter(e.target.value)}>
          <option value="All">All buildings</option>
          {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <label className="checkbox toggle-archived"><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Show previous tenants</label>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Tenant</th><th>Property</th><th>Phone</th><th>Rent</th><th>Advance</th><th>Date of coming</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan="8"><EmptyState text="No tenants found" /></td></tr>}
            {list.map((t) => (
              <tr key={t.id}>
                <td>{t.fullName}</td>
                <td>{getPropertyName(properties, t.propertyId)}</td>
                <td>{t.phone}</td>
                <td>{formatCurrency(t.rentAmount)}</td>
                <td>{formatCurrency(t.advanceAmount)}</td>
                <td>{formatDate(t.dateOfComing)}</td>
                <td><Badge text={t.status} tone={t.status === 'Active' ? 'success' : 'default'} /></td>
                <td className="row-actions">
                  <button className="icon-btn" title="Download tenant details PDF" aria-label={`Download ${t.fullName} details PDF`} onClick={() => downloadTenantDetailsPDF(t, properties.find((p) => p.id === t.propertyId))}><Icon name="download" size={15} /></button>
                  <button className="icon-btn" title="View details" onClick={() => setDetailOf(t)}><Icon name="eye" size={15} /></button>
                  <button className="icon-btn" title="Rent history" onClick={() => setHistoryOf(t)}><Icon name="clock" size={15} /></button>
                  <button className="icon-btn" title="Final Closing Bill &amp; Settlement" aria-label={`Final Closing Bill for ${t.fullName}`} onClick={() => setClosingBillTenant(t)}><Icon name="receipt" size={15} /></button>
                  <button className="icon-btn" title="Edit" onClick={() => { setEditing(t); setModalOpen(true); }}><Icon name="edit" size={15} /></button>
                  <button className="icon-btn" title="Send reminder" onClick={() => {
                    const now = new Date();
                    const { previousOutstanding } = calculateTenantBalances(t, MONTHS[now.getMonth()], now.getFullYear());
                    const sent = openWhatsAppForTenant(t, rentDueReminderMessage(t, { month: MONTHS[now.getMonth()], year: now.getFullYear(), amountDue: Number(t.rentAmount || 0) + previousOutstanding }));
                    pushToast(sent ? `Rent reminder sent to ${t.fullName}` : `No phone number for ${t.fullName}`);
                  }}><Icon name="send" size={15} /></button>
                  {t.status !== 'Archived'
                    ? <button className="icon-btn" title="Archive" onClick={() => setConfirmArchive(t)}><Icon name="archive" size={15} /></button>
                    : <button className="icon-btn" title="Restore" onClick={() => { if (onRestore(t.id) !== false) pushToast('Tenant restored'); }}><Icon name="check" size={15} /></button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {modalOpen && (
        <Modal title={editing ? 'Edit tenant' : 'Add tenant'} onClose={() => setModalOpen(false)} wide>
          <TenantForm initial={editing} properties={properties} tenants={tenants} pushToast={pushToast} onCancel={() => setModalOpen(false)} onSave={(obj) => {
            if (editing) { onUpdate(obj); pushToast('Tenant updated'); } else { onAdd(obj); pushToast('Tenant added'); }
            setModalOpen(false);
          }} />
        </Modal>
      )}
      {detailOf && (() => {
        const property = properties.find((p) => p.id === detailOf.propertyId);
        const previousTenants = tenants.filter((x) => x.propertyId === detailOf.propertyId && x.status === 'Archived' && x.id !== detailOf.id);
        const docs = detailOf.documents || {};
        return (
          <Modal title={`${detailOf.fullName} — details`} onClose={() => setDetailOf(null)} wide>
            <div className="tenant-detail-grid">
                  <div className="detail-card"><h4>Tenant details</h4><p><b>Name:</b> {detailOf.fullName}</p><p><b>Phone:</b> {detailOf.phone || '—'}</p><p><b>Email:</b> {detailOf.email || '—'}</p><p><b>Status:</b> {detailOf.status}</p><p><b>Date of coming:</b> {formatDate(detailOf.dateOfComing)}</p><p><b>Date of leaving:</b> {formatDate(detailOf.dateOfLeaving)}</p><p><b>Native address:</b> {detailOf.nativeAddress || '—'}</p><p><b>Work address:</b> {detailOf.workAddress || '—'}</p><p><b>Family members:</b> {detailOf.familyCount || detailOf.familyMembers?.length || 0}</p></div>
                  <div className="detail-card"><h4>Property & owner</h4><p><b>Property:</b> {property?.name || '—'}</p><p><b>Address:</b> {property?.address || '—'}</p><p><b>Owner:</b> {property?.ownerName || '—'}</p><p><b>Owner phone:</b> {property?.ownerPhone || '—'}</p><p><b>Tax number:</b> {property?.taxNumber || '—'}</p><p><b>EB number:</b> {property?.ebNumber || '—'}</p></div>
              <div className="detail-card"><h4>Financial details</h4><p><b>Rent:</b> {formatCurrency(detailOf.rentAmount)}</p><p><b>Advance:</b> {formatCurrency(detailOf.advanceAmount)}</p><p><b>Maintenance:</b> {formatCurrency(detailOf.maintenanceFee)}</p><p><b>Brokerage:</b> {formatCurrency(detailOf.brokerageFee)}</p></div>
              <div className="detail-card"><h4>Tenant documents</h4>
                {[['idProof','ID proof'],['addressProof','Address proof'],['panProof','PAN proof']].map(([key,label]) => { const doc=normalizeDocumentValue(docs[key]); return <div className="doc-view-row" key={key}><span>{label} — {documentStatus(doc)}</span><span className="doc-actions">{viewableDocument(doc) && <button className="btn btn-xs btn-outline" onClick={() => setViewDocument({doc,title:`${detailOf.fullName} — ${label}`})}>View</button>} {viewableDocument(doc) && <button className="btn btn-xs btn-outline" onClick={() => downloadDocument(doc)}>Download</button>}</span></div>; })}
              </div>
              <div className="detail-card"><h4>Additional tenant documents</h4>
                {(detailOf.documentsList || []).length === 0 ? <p className="muted">No additional documents uploaded.</p> : detailOf.documentsList.map((doc) => <div className="doc-view-row" key={doc.id || doc.name}><span>{doc.name}</span><span className="doc-actions">{viewableDocument(doc) && <button className="btn btn-xs btn-outline" onClick={() => setViewDocument({doc,title:`${detailOf.fullName} — ${doc.name}`})}>View</button>} {viewableDocument(doc) && <button className="btn btn-xs btn-outline" onClick={() => downloadDocument(doc)}>Download</button>}</span></div>)}
              </div>
              <div className="detail-card"><h4>Property owner documents</h4>
                {['identity','ownership','addressProof'].map((key) => { const labels={identity:'Owner ID proof',ownership:'Ownership / title document',addressProof:'Owner address proof'}; const doc=normalizeDocumentValue(property?.ownerDocuments?.[key]); return <div className="doc-view-row" key={key}><span>{labels[key]} — {documentStatus(doc)}</span><span className="doc-actions">{viewableDocument(doc) && <button className="btn btn-xs btn-outline" onClick={() => setViewDocument({doc,title:`${property?.ownerName || 'Owner'} — ${labels[key]}`})}>View</button>} {viewableDocument(doc) && <button className="btn btn-xs btn-outline" onClick={() => downloadDocument(doc)}>Download</button>}</span></div>; })}
              </div>
              <div className="detail-card"><h4>Additional owner documents</h4>
                {(property?.ownerDocumentsList || []).length === 0 ? <p className="muted">No additional owner documents uploaded.</p> : property.ownerDocumentsList.map((doc) => <div className="doc-view-row" key={doc.id || doc.name}><span>{doc.name}</span><span className="doc-actions">{viewableDocument(doc) && <button className="btn btn-xs btn-outline" onClick={() => setViewDocument({doc,title:`${property?.ownerName || 'Owner'} — ${doc.name}`})}>View</button>} {viewableDocument(doc) && <button className="btn btn-xs btn-outline" onClick={() => downloadDocument(doc)}>Download</button>}</span></div>)}
              </div>
              <div className="detail-card"><h4>Property documents</h4>
                {(property?.propertyDocumentsList || []).length === 0 ? <p className="muted">No additional property documents uploaded.</p> : property.propertyDocumentsList.map((doc) => <div className="doc-view-row" key={doc.id || doc.name}><span>{doc.name}</span><span className="doc-actions">{viewableDocument(doc) && <button className="btn btn-xs btn-outline" onClick={() => setViewDocument({doc,title:`${property.name} — ${doc.name}`})}>View</button>} {viewableDocument(doc) && <button className="btn btn-xs btn-outline" onClick={() => downloadDocument(doc)}>Download</button>}</span></div>)}
              </div>
              <div className="detail-card"><h4>Previous tenants for this property</h4>
                {previousTenants.length === 0 ? <p className="muted">No previous tenant records for this property.</p> : previousTenants.map((prev) => <div className="previous-tenant-row" key={prev.id}><span><b>{prev.fullName}</b><small>{formatDate(prev.dateOfComing)} → {formatDate(prev.dateOfLeaving)}</small></span><div className="row-actions"><button className="btn btn-xs btn-outline" onClick={() => setDetailOf(prev)}>View</button><button className="btn btn-xs btn-outline" aria-label={`Download ${prev.fullName} details PDF`} onClick={() => downloadTenantDetailsPDF(prev, property)}><Icon name="download" size={13}/> PDF</button></div></div>)}
              </div>
            </div>
            <div className="modal-footer-inline" style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline" onClick={() => { const target = detailOf; setDetailOf(null); setClosingBillTenant(target); }}>
                <Icon name="receipt" size={15}/> Final Closing Bill &amp; Settlement
              </button>
              <button className="btn btn-primary" onClick={() => downloadTenantDetailsPDF(detailOf, property)}>
                <Icon name="download" size={15}/> Download tenant details PDF
              </button>
            </div>
            {viewDocument && <DocumentViewer documentRecord={viewDocument.doc} title={viewDocument.title} onClose={() => setViewDocument(null)} />}
          </Modal>
        );
      })()}
      {historyOf && (
        <Modal title={`Rent history — ${historyOf.fullName}`} onClose={() => setHistoryOf(null)} wide>
          <div className="rent-history-toolbar">
            <span className="muted">All recorded rent transactions for this tenant.</span>
            <div className="download-format-row">
              <button className="btn btn-outline btn-sm" onClick={() => downloadRentHistoryFile(historyOf, properties.find((p) => p.id === historyOf.propertyId), 'pdf')}><Icon name="download" size={14}/> PDF</button>
              <button className="btn btn-outline btn-sm" onClick={() => downloadRentHistoryFile(historyOf, properties.find((p) => p.id === historyOf.propertyId), 'csv')}><Icon name="download" size={14}/> CSV</button>
              <button className="btn btn-outline btn-sm" onClick={() => downloadRentHistoryFile(historyOf, properties.find((p) => p.id === historyOf.propertyId), 'json')}><Icon name="download" size={14}/> JSON</button>
              <button className="btn btn-outline btn-sm" onClick={() => downloadRentHistoryFile(historyOf, properties.find((p) => p.id === historyOf.propertyId), 'txt')}><Icon name="download" size={14}/> TXT</button>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Month</th><th>Rent Due</th><th>Paid</th><th>Balance</th><th>Status</th><th>Transaction date &amp; time</th></tr></thead>
              <tbody>
                {(historyOf.rentHistory || []).map((r, i) => {
                  const due = effectiveRentDue(r, historyOf);
                  const paid = Number(r.paidAmount !== undefined ? r.paidAmount : (r.status === 'Paid' ? due : 0));
                  const bal = Number(r.balanceAmount !== undefined ? r.balanceAmount : (r.status === 'Paid' ? 0 : Math.max(0, due - paid)));
                  return (
                    <tr key={i}>
                      <td>{r.month} {r.year}</td>
                      <td>{formatCurrency(due)}</td>
                      <td>{formatCurrency(paid)}</td>
                      <td style={bal > 0 ? { color: '#b91c1c', fontWeight: '700' } : {}}>{formatCurrency(bal)}</td>
                      <td><Badge text={r.status} tone={r.status === 'Paid' ? 'success' : r.status === 'Partially Paid' ? 'warning' : r.status === 'Overdue' ? 'danger' : 'warning'} /></td>
                      <td>{formatDateTime(r.transactionDate || r.paidDate)}</td>
                    </tr>
                  );
                })}
                {(!historyOf.rentHistory || historyOf.rentHistory.length === 0) && <tr><td colSpan="6"><EmptyState text="No rent history yet" /></td></tr>}
              </tbody>
            </table>
          </div>
          <div className="summary-row">
            <span>Advance paid: <b>{formatCurrency(historyOf.advanceAmount)}</b></span>
            <span>Brokerage fee: <b>{formatCurrency(historyOf.brokerageFee)}</b></span>
            <span>Maintenance fee: <b>{formatCurrency(historyOf.maintenanceFee)}</b></span>
          </div>
          <div className="modal-footer-inline">
            <button className="btn btn-primary" onClick={() => downloadRentHistoryFile(historyOf, properties.find((p) => p.id === historyOf.propertyId), 'pdf')}><Icon name="download" size={15}/> Save rent history as PDF</button>
          </div>
        </Modal>
      )}
      {closingBillTenant && (
        <FinalClosingBillModal
          tenant={closingBillTenant}
          properties={properties}
          bills={bills || []}
          onClose={() => setClosingBillTenant(null)}
          onSettleAndArchive={onSettleAndArchive || onArchive}
          pushToast={pushToast}
        />
      )}
      {confirmArchive && (
        <ConfirmDialog title="Archive tenant" message={`Archive ${confirmArchive.fullName}? You can restore them or add a new tenant to this property later.`}
          onCancel={() => setConfirmArchive(null)}
          onConfirm={() => { onArchive(confirmArchive.id); pushToast('Tenant archived'); setConfirmArchive(null); }} />
      )}
    </div>
  );
}

/* =========================================================
   RENT PAYMENT MODAL (COLLECT RENT & TALLY BALANCES)
   ========================================================= */
function RentPaymentModal({ tenant, record, properties, onClose, onSavePayment, pushToast }) {
  const property = properties.find((p) => p.id === (record?.propertyId || tenant?.propertyId));
  const month = record?.month || MONTHS[new Date().getMonth()];
  const year = Number(record?.year) || new Date().getFullYear();

  // Base monthly rent
  const baseRent = Number(record?.amount || tenant?.rentAmount || 0);

  // Calculate prior unpaid balances carried forward
  const balanceInfo = useMemo(() => {
    return calculateTenantBalances(tenant, month, year);
  }, [tenant, month, year]);

  // When re-editing a payment, keep arrears that were already rolled into this record
  const carriedIn = Math.max(0, Number(record?.totalDue || 0) - baseRent);
  const previousBalance = balanceInfo.previousOutstanding + carriedIn;
  const totalDue = baseRent + previousBalance;

  // Initial payment amount: if previously recorded, use paidAmount, else default to totalDue
  const initialPaid = record?.paidAmount !== undefined
    ? Number(record.paidAmount)
    : (record?.status === 'Paid' ? totalDue : totalDue);

  const [amountPaid, setAmountPaid] = useState(String(initialPaid));
  const [paymentMode, setPaymentMode] = useState(record?.paymentMethod || 'UPI');
  const [paymentDate, setPaymentDate] = useState(() => {
    const parsed = record?.paidDate ? new Date(record.paidDate) : new Date();
    return Number.isNaN(parsed.getTime()) ? new Date().toISOString().slice(0, 16) : parsed.toISOString().slice(0, 16);
  });
  const [notes, setNotes] = useState(record?.notes || '');

  const numPaid = Math.max(0, Number(amountPaid) || 0);
  const remainingBalance = Math.max(0, totalDue - numPaid);

  const status = remainingBalance === 0 ? 'Paid' : (numPaid > 0 ? 'Partially Paid' : 'Pending');

  function handleSubmit(e) {
    e.preventDefault();
    const parsedPaymentDate = paymentDate ? new Date(paymentDate) : new Date();
    const safePaidDate = Number.isNaN(parsedPaymentDate.getTime()) ? new Date().toISOString() : parsedPaymentDate.toISOString();
    if (onSavePayment) {
      onSavePayment({
        tenantId: tenant.id,
        recordIdx: record.idx,
        month,
        year,
        baseRent,
        previousBalance,
        totalDue,
        paidAmount: numPaid,
        balanceAmount: remainingBalance,
        status,
        paymentMethod: paymentMode,
        paidDate: safePaidDate,
        notes,
        // Earlier balances are rolled into this record's total due, so they are always cleared from their own months
        clearedMonths: balanceInfo.previousUnpaidMonths,
      });
    }
    onClose();
  }


  return (
    <Modal title={`Record Rent Payment — ${tenant.fullName}`} onClose={onClose} wide>
      <form className="form" onSubmit={handleSubmit}>
        <div className="rent-calc-card">
          <div className="calc-row"><span>Tenant:</span><b>{tenant.fullName} ({tenant.phone || 'No phone'})</b></div>
          <div className="calc-row"><span>Rented Property:</span><b>{property?.name || '—'}</b></div>
          <div className="calc-row"><span>Billing Month:</span><b>{month} {year}</b></div>
          <div className="calc-row"><span>Base Rent for Month:</span><b>{formatCurrency(baseRent)}</b></div>
          {previousBalance > 0 && (
            <div className="calc-row" style={{ color: '#b45309' }}>
              <span>Previous Carried-forward Balance:</span>
              <b>+ {formatCurrency(previousBalance)}</b>
            </div>
          )}
          <div className="calc-row total-due">
            <span>Total Amount Due:</span>
            <b>{formatCurrency(totalDue)}</b>
          </div>
        </div>

        <div className="form-grid">
          <label>
            Amount Paid Now (₹) *
            <input
              required
              type="number"
              min="0"
              step="any"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              placeholder="e.g. 7500"
            />
          </label>
          <label>
            Payment Mode
            <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
              <option value="UPI">UPI / GPay / PhonePe</option>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer / NEFT</option>
              <option value="Cheque">Cheque</option>
            </select>
          </label>
          <label>
            Payment Date &amp; Time
            <input
              type="datetime-local"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </label>
          <label>
            Notes / Remarks
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Balance promised next week"
            />
          </label>
        </div>

        {remainingBalance > 0 ? (
          <div className="balance-alert-box partial">
            <strong>⚠️ Partial Payment:</strong> A balance of <b>{formatCurrency(remainingBalance)}</b> remains due.
            This balance will be notified to the tenant and automatically tallied in the next transaction or final closing bill.
          </div>
        ) : (
          <div className="balance-alert-box paid">
            <strong>✓ Full Payment:</strong> All dues for {month} {year} {previousBalance > 0 ? 'and prior arrears ' : ''}are settled (₹0 balance).
          </div>
        )}


        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">
            <Icon name="check" size={16} /> Save Payment &amp; Record Balance
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* =========================================================
   FINAL CLOSING BILL & SETTLEMENT MODAL
   ========================================================= */
function FinalClosingBillModal({ tenant, properties, bills, onClose, onSettleAndArchive, pushToast }) {
  const property = properties.find((p) => p.id === tenant.propertyId);
  const [closingDate, setClosingDate] = useState(
    tenant.dateOfLeaving ? new Date(tenant.dateOfLeaving).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10)
  );

  const advance = Number(tenant.advanceAmount || 0);

  // Compute all unpaid and partial rent balances across all months
  const rentDues = useMemo(() => {
    const history = Array.isArray(tenant.rentHistory) ? tenant.rentHistory : [];
    const list = [];
    history.forEach((rec) => {
      const due = effectiveRentDue(rec, tenant);
      const paid = Number(rec.paidAmount !== undefined ? rec.paidAmount : (rec.status === 'Paid' ? due : 0));
      const bal = Number(rec.balanceAmount !== undefined ? rec.balanceAmount : (rec.status === 'Paid' ? 0 : Math.max(0, due - paid)));
      if (bal > 0) {
        list.push({
          month: rec.month,
          year: rec.year,
          amount: due,
          paidAmount: paid,
          balanceAmount: bal,
          status: rec.status,
          notes: rec.notes || (paid > 0 ? `Paid ${formatCurrency(paid)} of ${formatCurrency(due)}` : 'Full month rent unpaid'),
        });
      }
    });
    return list;
  }, [tenant]);

  const totalRentDue = rentDues.reduce((s, r) => s + Number(r.balanceAmount || 0), 0);

  // Editable deductions list
  const [deductions, setDeductions] = useState([
    { title: 'Painting & Maintenance charges', amount: '' },
    { title: 'Cleaning & Sanitation charges', amount: '' },
    { title: 'Electricity / EB final meter adjustment', amount: '' },
  ]);
  const [notes, setNotes] = useState('');

  function addDeductionRow() {
    setDeductions((ds) => [...ds, { title: '', amount: '' }]);
  }
  function removeDeductionRow(idx) {
    setDeductions((ds) => ds.filter((_, i) => i !== idx));
  }
  function updateDeduction(idx, field, value) {
    setDeductions((ds) => ds.map((d, i) => i === idx ? { ...d, [field]: value } : d));
  }

  const validDeductions = deductions.filter((d) => d.title && Number(d.amount) > 0).map((d) => ({
    title: d.title,
    amount: Number(d.amount),
  }));
  const totalDeductions = validDeductions.reduce((s, d) => s + d.amount, 0);

  const netSettlement = advance - totalRentDue - totalDeductions;
  const isRefund = netSettlement >= 0;

  const closingData = {
    closingDate,
    advanceAmount: advance,
    rentDues,
    totalRentDue,
    deductions: validDeductions,
    totalDeductions,
    netSettlement,
    notes,
  };

  function handleDownloadPDF() {
    downloadClosingBillPDF(tenant, property, closingData);
  }

  function handleSendWhatsApp() {
    const msg = `Hello ${tenant.fullName},\nHere is your Tenancy Final Closing & Settlement Bill for ${property?.name || 'Property'}:\n\n` +
      `• Tenancy Period: ${formatDate(tenant.dateOfComing)} to ${formatDate(closingDate)}\n` +
      `• Security Deposit / Advance: ${formatCurrency(advance)}\n` +
      `• Outstanding Rent Arrears: -${formatCurrency(totalRentDue)}\n` +
      `• Deductions: -${formatCurrency(totalDeductions)}\n\n` +
      `► NET ${isRefund ? 'REFUNDABLE TO YOU' : 'BALANCE PAYABLE BY YOU'}: ${formatCurrency(Math.abs(netSettlement))}\n\n` +
      `Thank you - Sakthi Property Management.`;
    openWhatsAppForTenant(tenant, msg);
    if (pushToast) pushToast('WhatsApp closing bill prepared');
  }

  function handleCompleteSettlement() {
    if (onSettleAndArchive) {
      onSettleAndArchive(tenant.id, closingData);
    }
    if (pushToast) pushToast(`Tenancy settled for ${tenant.fullName}. Property marked as Vacant.`);
    onClose();
  }

  return (
    <Modal title={`Final Closing Bill & Settlement — ${tenant.fullName}`} onClose={onClose} wide>
      <div className="closing-bill-ledger">
        <div className="closing-section">
          <h4>Tenancy &amp; Property Details</h4>
          <div className="closing-row"><span>Tenant Name:</span><b>{tenant.fullName} ({tenant.phone || '—'})</b></div>
          <div className="closing-row"><span>Rented Property:</span><b>{property?.name || '—'} ({property?.type || 'Property'})</b></div>
          <div className="closing-row">
            <span>Tenancy Period:</span>
            <span>{formatDate(tenant.dateOfComing)} &rarr; <input type="date" value={closingDate} onChange={(e) => setClosingDate(e.target.value)} style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border)' }} /></span>
          </div>
        </div>

        <div className="closing-section">
          <h4>1. Security Deposit / Advance Received</h4>
          <div className="closing-row">
            <span>Advance Deposit (Credited at commencement):</span>
            <b style={{ color: '#166534', fontSize: '1.05rem' }}>+ {formatCurrency(advance)}</b>
          </div>
        </div>

        <div className="closing-section">
          <h4>2. Outstanding Rent Balance Tally ({rentDues.length} {rentDues.length === 1 ? 'record' : 'records'})</h4>
          {rentDues.length === 0 ? (
            <p className="muted small">✓ All previous monthly rent payments are fully settled. No arrears.</p>
          ) : (
            <div className="table-wrap" style={{ marginTop: '8px' }}>
              <table>
                <thead><tr><th>Month &amp; Year</th><th>Rent Due</th><th>Amount Paid</th><th>Balance Due</th><th>Remarks</th></tr></thead>
                <tbody>
                  {rentDues.map((r, i) => (
                    <tr key={i}>
                      <td>{r.month} {r.year}</td>
                      <td>{formatCurrency(r.amount)}</td>
                      <td>{formatCurrency(r.paidAmount)}</td>
                      <td style={{ color: '#b91c1c', fontWeight: '700' }}>{formatCurrency(r.balanceAmount)}</td>
                      <td className="small muted">{r.notes}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th colSpan="3">Total Unpaid Rent Arrears Tally:</th>
                    <th colSpan="2" style={{ color: '#b91c1c', fontSize: '.95rem' }}>- {formatCurrency(totalRentDue)}</th>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        <div className="closing-section">
          <h4>3. Utility, Maintenance &amp; Repair Deductions</h4>
          {deductions.map((d, i) => (
            <div className="deduction-item-row" key={i}>
              <input
                placeholder="Deduction title (e.g. Painting charges)"
                value={d.title}
                onChange={(e) => updateDeduction(i, 'title', e.target.value)}
              />
              <input
                type="number"
                min="0"
                placeholder="Amount (₹)"
                value={d.amount}
                onChange={(e) => updateDeduction(i, 'amount', e.target.value)}
              />
              <button type="button" className="icon-btn danger" onClick={() => removeDeductionRow(i)} title="Remove"><Icon name="x" size={13} /></button>
            </div>
          ))}
          <button type="button" className="btn btn-outline btn-xs" onClick={addDeductionRow} style={{ marginTop: '6px' }}>
            <Icon name="plus" size={12} /> Add deduction item
          </button>
          {totalDeductions > 0 && (
            <div className="closing-row" style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px dashed #cbd5e1' }}>
              <span>Total Deductions:</span>
              <b style={{ color: '#b91c1c' }}>- {formatCurrency(totalDeductions)}</b>
            </div>
          )}
        </div>

        <div className={`settlement-card ${isRefund ? 'refundable' : 'payable'}`}>
          <div className="settlement-title">
            {isRefund ? '✓ Net Refund Payable to Tenant' : '⚠️ Net Balance Due from Tenant'}
          </div>
          <div className="settlement-value">
            {formatCurrency(Math.abs(netSettlement))}
          </div>
          <p className="small">
            {isRefund
              ? `Advance deposit of ${formatCurrency(advance)} exceeds all tallied rent dues and deductions. Refund ${formatCurrency(netSettlement)} to tenant.`
              : `Total rent dues and deductions (${formatCurrency(totalRentDue + totalDeductions)}) exceed advance deposit (${formatCurrency(advance)}). Tenant owes ${formatCurrency(Math.abs(netSettlement))}.`}
          </p>
        </div>

        <div className="form-actions" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="btn btn-outline" onClick={handleDownloadPDF}>
              <Icon name="download" size={15} /> Download Closing Bill PDF
            </button>
            <button type="button" className="btn btn-outline" onClick={handleSendWhatsApp}>
              <Icon name="phone" size={15} /> Send on WhatsApp
            </button>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
            {tenant.status !== 'Archived' && (
              <button type="button" className="btn btn-danger" onClick={handleCompleteSettlement}>
                <Icon name="archive" size={15} /> Settle &amp; Archive Tenant (Free Property)
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* =========================================================
   RENT PAGE
   ========================================================= */
function RentPage({ tenants, properties, onMarkPaid, onSavePayment, pushToast, onBack, onSettleAndArchive, bills }) {
  const [tenantQuery, setTenantQuery] = useState('');
  const [historyOf, setHistoryOf] = useState(null);
  const [paymentModal, setPaymentModal] = useState(null);
  const [closingBillTenant, setClosingBillTenant] = useState(null);
  const [monthFilter, setMonthFilter] = useState(MONTHS[new Date().getMonth()]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [buildingFilter, setBuildingFilter] = useState('All');
  const [showPrevious, setShowPrevious] = useState(false);

  const rows = [];
  const now = new Date();
  const currentMonth = MONTHS[now.getMonth()];
  const currentYear = now.getFullYear();

  tenants.forEach((t) => {
    if (!showPrevious && t.status === 'Archived') return;
    if (showPrevious && t.status !== 'Archived') return;
    const history = t.rentHistory || [];
    const rentAmount = Number(t.rentAmount || 0);
    // Active tenants always have exactly one row for this month, priced at their current rent
    const currentIdx = t.status !== 'Archived' ? currentMonthRecordIndex(t, currentMonth, currentYear) : -2;
    if (currentIdx === -1) {
      rows.push({
        tenantId: t.id,
        tenantName: t.fullName,
        tenantPhone: t.phone,
        propertyId: t.propertyId,
        idx: -1,
        month: currentMonth,
        year: currentYear,
        amount: rentAmount,
        totalDue: rentAmount,
        paidAmount: 0,
        balanceAmount: rentAmount,
        status: 'Pending',
        tenantStatus: t.status,
      });
    }
    history.forEach((r, idx) => {
      const isCurrentMonth = r.month === currentMonth && Number(r.year) === currentYear;
      if (currentIdx >= 0 && isCurrentMonth && idx !== currentIdx) return;
      const unpaid = !(Number(r.paidAmount) > 0) && r.status !== 'Paid' && r.status !== 'Partially Paid';
      const due = idx === currentIdx && unpaid && rentAmount > 0
        ? rentAmount + Math.max(0, Number(r.totalDue || 0) - Number(r.amount || 0))
        : Number(r.totalDue || r.amount || 0);
      const paid = Number(r.paidAmount !== undefined ? r.paidAmount : (r.status === 'Paid' ? due : 0));
      const bal = idx === currentIdx && unpaid ? due : Number(r.balanceAmount !== undefined ? r.balanceAmount : (r.status === 'Paid' ? 0 : Math.max(0, due - paid)));
      rows.push({
        tenantId: t.id,
        tenantName: t.fullName,
        tenantPhone: t.phone,
        propertyId: t.propertyId,
        idx,
        ...r,
        amount: idx === currentIdx && unpaid && rentAmount > 0 ? rentAmount : Number(r.amount || 0),
        totalDue: due,
        paidAmount: paid,
        balanceAmount: bal,
        tenantStatus: t.status,
      });
    });
  });

  const filtered = rows.filter((r) =>
    (!tenantQuery.trim() || String(r.tenantName || '').toLowerCase().includes(tenantQuery.trim().toLowerCase()) || String(r.tenantPhone || '').toLowerCase().includes(tenantQuery.trim().toLowerCase())) &&
    (monthFilter === 'All' || r.month === monthFilter) &&
    (statusFilter === 'All' || r.status === statusFilter) &&
    (buildingFilter === 'All' || r.propertyId === buildingFilter)
  );

  const totalExpected = filtered.reduce((s, r) => s + Number(r.totalDue || r.amount || 0), 0);
  const totalCollected = filtered.reduce((s, r) => s + Number(r.paidAmount || 0), 0);
  const totalBalance = filtered.reduce((s, r) => s + Number(r.balanceAmount || 0), 0);

  function handleRemind(tenant, r) {
    if (r.paidAmount > 0 && r.balanceAmount > 0) {
      const msg = `Hello ${tenant.fullName}, a balance amount of ${formatCurrency(r.balanceAmount)} is remaining for your ${r.month} ${r.year} rent (${formatCurrency(r.paidAmount)} paid of ${formatCurrency(r.totalDue)}). Kindly settle it at your earliest convenience. Thank you - Sakthi Property.`;
      openWhatsAppForTenant(tenant, msg);
      if (pushToast) pushToast(`Balance reminder sent to ${tenant.fullName}`);
    } else {
      const sent = openWhatsAppForTenant(tenant, rentDueReminderMessage(tenant, { month: r.month, year: r.year, amountDue: r.totalDue || r.amount }));
      if (pushToast) pushToast(sent ? `Rent reminder sent to ${tenant.fullName}` : `No phone number for ${tenant.fullName}`);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <BackButton onBack={onBack} />
          <div><h2>Rent collection</h2><p className="muted">Track current and previous tenant rent records.</p></div>
        </div>
      </div>

      <div className="toolbar rent-toolbar">
        <div className="search-box"><Icon name="search" size={16} /><input aria-label="Search rent by tenant name or phone" placeholder="Search tenant by name or phone" value={tenantQuery} onChange={(e) => setTenantQuery(e.target.value)} /></div>
        <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}><option>All</option>{MONTHS.map((m) => <option key={m}>{m}</option>)}</select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option>All</option>
          <option>Paid</option>
          <option>Partially Paid</option>
          <option>Pending</option>
          <option>Overdue</option>
        </select>
        <select value={buildingFilter} onChange={(e) => setBuildingFilter(e.target.value)}><option value="All">All buildings</option>{properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <label className="checkbox previous-rent-toggle"><input type="checkbox" checked={showPrevious} onChange={(e) => setShowPrevious(e.target.checked)} /> Previous tenants</label>
      </div>

      <div className="rent-summary-chips">
        <div className="rent-chip"><span>Expected:</span> <b>{formatCurrency(totalExpected)}</b></div>
        <div className="rent-chip"><span>Collected:</span> <b style={{ color: '#166534' }}>{formatCurrency(totalCollected)}</b></div>
        <div className="rent-chip"><span>Balance Pending:</span> <b style={totalBalance > 0 ? { color: '#b91c1c' } : {}}>{formatCurrency(totalBalance)}</b></div>
      </div>

      <div className="rent-mode-note">{showPrevious ? 'Showing archived / previous tenant rent history.' : 'Showing active tenant rent history.'}</div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Tenant</th>
              <th>Property</th>
              <th>Month</th>
              <th>Rent Due</th>
              <th>Paid</th>
              <th>Balance</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan="8"><EmptyState text={showPrevious ? 'No previous tenant rent records' : 'No current rent records'} /></td></tr>}
            {filtered.map((r, i) => {
              const tenant = tenants.find((t) => t.id === r.tenantId);
              const property = properties.find((p) => p.id === r.propertyId);
              return (
                <tr key={`${r.tenantId}-${r.idx}-${i}`}>
                  <td>
                    <div className="rent-tenant-cell">
                      <button type="button" className="link-btn" aria-label={`View rent history for ${r.tenantName}`} onClick={() => setHistoryOf(tenant)}>
                        {r.tenantName}
                      </button>
                      {showPrevious && <span className="muted small">Previous tenant</span>}
                    </div>
                  </td>
                  <td>{getPropertyName(properties, r.propertyId)}</td>
                  <td>{r.month} {r.year}</td>
                  <td>{formatCurrency(r.totalDue || r.amount)}</td>
                  <td>{formatCurrency(r.paidAmount || 0)}</td>
                  <td>
                    {r.balanceAmount > 0 ? (
                      <span className="badge badge-warning" title="Balance due carried forward">
                        {formatCurrency(r.balanceAmount)}
                      </span>
                    ) : (
                      <span className="muted">₹0</span>
                    )}
                  </td>
                  <td>
                    <Badge
                      text={r.status}
                      tone={r.status === 'Paid' ? 'success' : r.status === 'Partially Paid' ? 'warning' : r.status === 'Overdue' ? 'danger' : 'warning'}
                    />
                  </td>
                  <td className="row-actions rent-row-actions">
                    <button className="btn btn-sm btn-outline" onClick={() => downloadRentHistoryPDF(tenant, property)}><Icon name="download" size={14}/> PDF</button>
                    {!showPrevious && r.status !== 'Paid' && (
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => setPaymentModal({ tenant, record: r, idx: r.idx })}
                      >
                        <Icon name="cash" size={14} /> Record payment
                      </button>
                    )}
                    {!showPrevious && r.status === 'Paid' && (
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => setPaymentModal({ tenant, record: r, idx: r.idx })}
                      >
                        Edit
                      </button>
                    )}
                    {!showPrevious && r.status !== 'Paid' && (
                      <button className="btn btn-sm btn-outline" onClick={() => handleRemind(tenant, r)}>Remind</button>
                    )}
                    <button
                      className="btn btn-sm btn-outline"
                      title="Final Closing Bill &amp; Settlement"
                      onClick={() => setClosingBillTenant(tenant)}
                    >
                      <Icon name="receipt" size={14} /> Closing bill
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {paymentModal && (
        <RentPaymentModal
          tenant={paymentModal.tenant}
          record={paymentModal.record}
          properties={properties}
          onClose={() => setPaymentModal(null)}
          onSavePayment={onSavePayment || ((data) => onMarkPaid(data.tenantId, data.recordIdx))}
          pushToast={pushToast}
        />
      )}

      {closingBillTenant && (
        <FinalClosingBillModal
          tenant={closingBillTenant}
          properties={properties}
          bills={bills || []}
          onClose={() => setClosingBillTenant(null)}
          onSettleAndArchive={onSettleAndArchive}
          pushToast={pushToast}
        />
      )}

      {historyOf && (
        <Modal title={`Rent history — ${historyOf.fullName}`} onClose={() => setHistoryOf(null)} wide>
          <div className="rent-history-toolbar">
            <span className="muted">All recorded rent transactions for this tenant.</span>
            <div className="download-format-row">
              {['pdf', 'csv', 'json', 'txt'].map((format) => (
                <button key={format} className="btn btn-outline btn-sm" onClick={() => downloadRentHistoryFile(historyOf, properties.find((p) => p.id === historyOf.propertyId), format)}>
                  <Icon name="download" size={14} /> {format.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Month</th><th>Rent Due</th><th>Paid</th><th>Balance</th><th>Status</th><th>Transaction date &amp; time</th></tr></thead>
              <tbody>
                {(historyOf.rentHistory || []).map((record, index) => {
                  const due = effectiveRentDue(record, historyOf);
                  const paid = Number(record.paidAmount !== undefined ? record.paidAmount : (record.status === 'Paid' ? due : 0));
                  const bal = Number(record.balanceAmount !== undefined ? record.balanceAmount : (record.status === 'Paid' ? 0 : Math.max(0, due - paid)));
                  return (
                    <tr key={`${record.year}-${record.month}-${index}`}>
                      <td>{record.month} {record.year}</td>
                      <td>{formatCurrency(due)}</td>
                      <td>{formatCurrency(paid)}</td>
                      <td style={bal > 0 ? { color: '#b91c1c', fontWeight: '700' } : {}}>{formatCurrency(bal)}</td>
                      <td><Badge text={record.status} tone={record.status === 'Paid' ? 'success' : record.status === 'Partially Paid' ? 'warning' : record.status === 'Overdue' ? 'danger' : 'warning'} /></td>
                      <td>{formatDateTime(record.transactionDate || record.paidDate)}</td>
                    </tr>
                  );
                })}
                {(!historyOf.rentHistory || historyOf.rentHistory.length === 0) && <tr><td colSpan="6"><EmptyState text="No rent history yet" /></td></tr>}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* =========================================================
   BILLS PAGE
   ========================================================= */
function BillsPage({ bills, properties, onAdd, onMarkPaid, pushToast, onBack }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ propertyId: '', amount: '', month: MONTHS[new Date().getMonth()], dueDate: '' });

  function submit(e) {
    e.preventDefault();
    if (!form.propertyId || !form.amount) return;
    onAdd({ ...form, id: uid(), status: 'Pending' });
    pushToast('Bill added'); setModalOpen(false);
    setForm({ propertyId: '', amount: '', month: MONTHS[new Date().getMonth()], dueDate: '' });
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left"><BackButton onBack={onBack} /><h2>Electricity bills</h2></div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}><Icon name="plus" size={16} /> Add bill</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Property</th><th>Month</th><th>Amount</th><th>Due date</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {bills.length === 0 && <tr><td colSpan="6"><EmptyState text="No bills yet" /></td></tr>}
            {bills.map((b) => (
              <tr key={b.id}>
                <td>{getPropertyName(properties, b.propertyId)}</td><td>{b.month}</td><td>{formatCurrency(b.amount)}</td><td>{formatDate(b.dueDate)}</td>
                <td><Badge text={b.status} tone={b.status === 'Paid' ? 'success' : 'warning'} /></td>
                <td>{b.status !== 'Paid' && <button className="btn btn-sm btn-success" onClick={() => { onMarkPaid(b.id); pushToast('Bill marked paid'); }}>Mark paid</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {modalOpen && (
        <Modal title="Add electricity bill" onClose={() => setModalOpen(false)}>
          <form className="form" onSubmit={submit}>
            <div className="form-grid">
              <label className="span-2">Property *<select required value={form.propertyId} onChange={(e) => setForm((f) => ({ ...f, propertyId: e.target.value }))}><option value="">Select</option>{properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
              <label>Month<select value={form.month} onChange={(e) => setForm((f) => ({ ...f, month: e.target.value }))}>{MONTHS.map((m) => <option key={m}>{m}</option>)}</select></label>
              <label>Amount (₹) *<input required type="number" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} /></label>
              <label>Due date<input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} /></label>
            </div>
            <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button><button type="submit" className="btn btn-primary">Add bill</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}

/* =========================================================
   MAINTENANCE PAGE
   ========================================================= */
function MaintenancePage({ requests, properties, onAdd, onStatusChange, pushToast, onBack }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ propertyId: '', title: '', cost: '' });
  const columns = ['Pending', 'In Progress', 'Resolved'];

  function submit(e) {
    e.preventDefault();
    if (!form.propertyId || !form.title) return;
    onAdd({ ...form, id: uid(), status: 'Pending', date: new Date().toISOString() });
    pushToast('Maintenance request added'); setModalOpen(false);
    setForm({ propertyId: '', title: '', cost: '' });
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left"><BackButton onBack={onBack} /><h2>Maintenance</h2></div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}><Icon name="plus" size={16} /> New request</button>
      </div>
      <div className="kanban">
        {columns.map((col) => (
          <div className="kanban-col" key={col}>
            <h4>{col} <span className="count">{requests.filter((r) => r.status === col).length}</span></h4>
            {requests.filter((r) => r.status === col).map((r) => (
              <div className="kanban-card" key={r.id}>
                <strong>{r.title}</strong>
                <span className="muted small">{getPropertyName(properties, r.propertyId)}</span>
                {r.cost ? <span className="muted small">Cost: {formatCurrency(r.cost)}</span> : null}
                <div className="kanban-actions">
                  {col !== 'Pending' && <button onClick={() => onStatusChange(r.id, columns[columns.indexOf(col) - 1])}>← Back</button>}
                  {col !== 'Resolved' && <button onClick={() => { onStatusChange(r.id, columns[columns.indexOf(col) + 1]); pushToast('Status updated'); }}>Next →</button>}
                </div>
              </div>
            ))}
            {requests.filter((r) => r.status === col).length === 0 && <p className="muted small">No requests</p>}
          </div>
        ))}
      </div>
      {modalOpen && (
        <Modal title="New maintenance request" onClose={() => setModalOpen(false)}>
          <form className="form" onSubmit={submit}>
            <div className="form-grid">
              <label className="span-2">Property *<select required value={form.propertyId} onChange={(e) => setForm((f) => ({ ...f, propertyId: e.target.value }))}><option value="">Select</option>{properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
              <label className="span-2">Issue title *<input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} /></label>
              <label>Estimated cost (₹)<input type="number" value={form.cost} onChange={(e) => setForm((f) => ({ ...f, cost: e.target.value }))} /></label>
            </div>
            <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button><button type="submit" className="btn btn-primary">Create</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}

/* =========================================================
   REPORTS PAGE
   ========================================================= */
export function buildRentReportRows(tenants, properties, now = new Date()) {
  const currentMonth = MONTHS[now.getMonth()];
  const currentYear = now.getFullYear();
  const rows = [];

  (tenants || []).forEach((t) => {
    if (t.status === 'Archived') return;
    const history = Array.isArray(t.rentHistory) ? t.rentHistory : [];
    const rentAmount = Number(t.rentAmount || 0);
    const propertyName = getPropertyName(properties, t.propertyId);
    const currentIdx = currentMonthRecordIndex(t, currentMonth, currentYear);

    if (currentIdx === -1) {
      rows.push({
        Tenant: t.fullName,
        Property: propertyName,
        Month: currentMonth,
        Year: currentYear,
        Amount: rentAmount,
        Status: 'Pending',
        propertyId: t.propertyId,
      });
    }

    history.forEach((r, idx) => {
      const isCurrentMonth = r.month === currentMonth && Number(r.year) === currentYear;
      if (currentIdx >= 0 && isCurrentMonth && idx !== currentIdx) return;
      const unpaid = !(Number(r.paidAmount) > 0) && r.status !== 'Paid' && r.status !== 'Partially Paid';
      const storedAmount = Number(r.amount || 0) || Number(r.totalDue || 0) || Number(r.paidAmount || 0);
      const amount = idx === currentIdx && unpaid && rentAmount > 0
        ? rentAmount
        : (storedAmount > 0 ? storedAmount : rentAmount);
      rows.push({
        Tenant: t.fullName,
        Property: propertyName,
        Month: r.month,
        Year: r.year,
        Amount: amount,
        Status: r.status,
        propertyId: t.propertyId,
      });
    });
  });

  return rows;
}

export function ReportsPage({ tenants, properties, onBack }) {
  const [tab, setTab] = useState('Rent');
  const [year, setYear] = useState('All');
  const [month, setMonth] = useState('All');
  const [buildingFilter, setBuildingFilter] = useState('All');
  const [paidFilter, setPaidFilter] = useState('All');

  let rows = [];
  if (tab === 'Rent') {
    rows = buildRentReportRows(tenants, properties);
  } else if (tab === 'Tenants') {
    rows = tenants.map((t) => ({ Tenant: t.fullName, Property: getPropertyName(properties, t.propertyId), Phone: t.phone, 'Date of coming': t.dateOfComing ? formatDate(t.dateOfComing) : '—', 'Date of leaving': t.dateOfLeaving ? formatDate(t.dateOfLeaving) : '-', Status: t.status, propertyId: t.propertyId }));
  } else {
    rows = tenants.map((t) => ({ Tenant: t.fullName, Property: getPropertyName(properties, t.propertyId), Advance: t.advanceAmount, Brokerage: t.brokerageFee, Maintenance: t.maintenanceFee, propertyId: t.propertyId }));
  }

  const filtered = rows.filter((r) =>
    (tab !== 'Rent' || year === 'All' || Number(r.Year) === Number(year)) &&
    (tab !== 'Rent' || month === 'All' || r.Month === month) &&
    (buildingFilter === 'All' || r.propertyId === buildingFilter) &&
    (tab !== 'Rent' || paidFilter === 'All' || r.Status === paidFilter)
  );
  const columns = filtered[0] ? Object.keys(filtered[0]).filter((k) => k !== 'propertyId') : [];

  function exportCSV() {
    if (filtered.length === 0) return;
    const clean = filtered.map((r) => { const { propertyId, ...rest } = r; return rest; });
    const headers = Object.keys(clean[0]);
    const csv = [headers.join(','), ...clean.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `${tab.toLowerCase()}-report-${year === 'All' ? 'all' : year}.csv`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left"><BackButton onBack={onBack} /><h2>Reports</h2></div>
      </div>
      <div className="tabs">
        {['Rent', 'Tenants', 'Advance'].map((tb) => (<button key={tb} className={tab === tb ? 'active' : ''} onClick={() => setTab(tb)}>{tb}</button>))}
      </div>
      <div className="toolbar">
        <select value={year} onChange={(e) => setYear(e.target.value)}><option value="All">All years</option>{['2024', '2025', '2026', '2027'].map((y) => <option key={y}>{y}</option>)}</select>
        {tab === 'Rent' && <select value={month} onChange={(e) => setMonth(e.target.value)}><option>All</option>{MONTHS.map((m) => <option key={m}>{m}</option>)}</select>}
        <select value={buildingFilter} onChange={(e) => setBuildingFilter(e.target.value)}><option value="All">All buildings</option>{properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        {tab === 'Rent' && <select value={paidFilter} onChange={(e) => setPaidFilter(e.target.value)}><option value="All">All</option><option>Paid</option><option>Partially Paid</option><option>Pending</option><option>Overdue</option></select>}
        <button className="btn btn-outline" onClick={exportCSV}><Icon name="download" size={16} /> Export CSV</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={columns.length || 1}><EmptyState text="No data found" /></td></tr>}
            {filtered.map((r, i) => (
              <tr key={i}>
                {columns.map((c) => (
                  <td key={c}>
                    {['Amount', 'Advance', 'Brokerage', 'Maintenance'].includes(c) ? formatCurrency(r[c])
                      : c === 'Status' ? <Badge text={r[c]} tone={r[c] === 'Paid' || r[c] === 'Active' ? 'success' : r[c] === 'Overdue' ? 'danger' : 'warning'} />
                      : (r[c] || '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =========================================================
   SERVICES PAGE
   ========================================================= */
/* =========================================================
   NOTIFICATIONS PAGE
   ========================================================= */
function NotificationsPage({ notifications, onMarkRead, onMarkAllRead, onBack }) {
  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left"><BackButton onBack={onBack} /><h2>Notifications</h2></div>
        <button className="btn btn-outline btn-sm" onClick={onMarkAllRead}>Mark all read</button>
      </div>
      <div className="notif-list page-notif-list">
        {notifications.length === 0 && <EmptyState text="No notifications" />}
        {notifications.map((n) => (
          <div key={n.id} className={`notif-item ${n.read ? '' : 'unread'}`} onClick={() => onMarkRead(n.id)}>
            <Icon name={n.type === 'send' ? 'send' : 'alert'} size={17} />
            <div><p>{n.message}</p><span className="muted small">{formatDate(n.date)}</span></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   SETTINGS PAGE
   ========================================================= */
function SettingsPage({ managers, onAddManager, onRemoveManager, properties, onToggleListed, onToggleSale, notifPrefs, setNotifPrefs, pushToast, onDeleteAllData, onNavigate, adminProfile, onSaveProfile, onBack }) {
  const [section, setSection] = useState(null);
  const [managerForm, setManagerForm] = useState({ name: '', phone: '', role: 'Manager' });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [profile, setProfile] = useState(() => ({ name: '', email: '', phone: '', bankName: '', accountNumber: '', ifsc: '', profilePhoto: null, ...(adminProfile || {}) }));
  const items = [
    { key: 'profile', icon: 'users', label: 'Profile & bank details' },
    { key: 'buildings', icon: 'building', label: 'Add buildings / flats' },
    { key: 'tenants', icon: 'users', label: 'Assign tenant' },
    { key: 'tolet', icon: 'mapPin', label: 'Online to-let listings' },
    { key: 'managers', icon: 'users', label: 'Add / manage managers' },
    { key: 'sale', icon: 'cash', label: 'Sale online flat / property' },
    { key: 'notif', icon: 'bell', label: 'Notification settings' },
    { key: 'delete', icon: 'trash', label: 'Delete account' },
  ];

  function toggleSection(key) {
    setSection((current) => (current === key ? null : key));
  }

  function addManager(e) {
    e.preventDefault();
    const name = managerForm.name.trim();
    if (!name) {
      pushToast('Manager name is required', 'danger');
      return;
    }
    onAddManager({ ...managerForm, name, id: uid() });
    pushToast('Manager added');
    setManagerForm({ name: '', phone: '', role: 'Manager' });
  }

  function renderSection(sectionKey) {
    if (sectionKey === 'profile') {
      return (
        <div className="settings-panel settings-panel-inline">
          <h4>Profile &amp; bank details</h4>
          <form className="form" onSubmit={(e) => { e.preventDefault(); if (onSaveProfile) onSaveProfile(profile); else pushToast('Profile saved'); }}>
            <div className="admin-profile-editor">
              <div className="admin-profile-preview">
                {profile.profilePhoto ? <img src={profile.profilePhoto} alt="Admin profile" /> : <Icon name="user" size={30} />}
              </div>
              <div className="admin-profile-upload">
                <strong>Admin profile photo</strong>
                <span>JPG, PNG or WEBP</span>
                <label className="file-upload-btn btn btn-outline btn-sm">
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={async (e) => {
                    try {
                      const rec = await makeDocumentRecord(e.target.files?.[0], { imageOnly: true, maxBytes: PROFILE_PHOTO_MAX_BYTES });
                      setProfile((p) => ({ ...p, profilePhoto: rec.fileUrl || rec.dataUrl }));
                    } catch (error) { pushToast(error.message || 'Could not upload the selected photo.', 'danger'); }
                  }} />
                  {profile.profilePhoto ? 'Change photo' : 'Choose photo'}
                </label>
              </div>
            </div>
            <div className="form-grid">
              <label>Full name<input value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} /></label>
              <label>Email<input type="email" value={profile.email} onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))} /></label>
              <label>Phone<input value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} /></label>
              <label>Bank name<input value={profile.bankName} onChange={(e) => setProfile((p) => ({ ...p, bankName: e.target.value }))} /></label>
              <label>Account number<input value={profile.accountNumber} onChange={(e) => setProfile((p) => ({ ...p, accountNumber: e.target.value }))} /></label>
              <label>IFSC code<input value={profile.ifsc} onChange={(e) => setProfile((p) => ({ ...p, ifsc: e.target.value }))} /></label>
            </div>
            <div className="form-actions"><button className="btn btn-primary" type="submit">Save</button></div>
          </form>
        </div>
      );
    }

    if (sectionKey === 'buildings') {
      return (
        <div className="settings-panel settings-panel-inline">
          <h4>Buildings overview</h4>
          <p className="muted">{properties.length} properties are currently on record. Add or edit buildings and flats from Properties.</p>
          <div className="settings-action-row">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('properties')}>Open Properties</button>
          </div>
        </div>
      );
    }

    if (sectionKey === 'tenants') {
      return (
        <div className="settings-panel settings-panel-inline">
          <h4>Assign tenant</h4>
          <p className="muted">Open Tenants to add a tenant or assign an existing tenant to a property unit.</p>
          <div className="settings-action-row">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('tenants')}>Open Tenants</button>
          </div>
        </div>
      );
    }

    if (sectionKey === 'tolet') {
      return (
        <div className="settings-panel settings-panel-inline">
          <h4>Online to-let listings</h4>
          {properties.length === 0 ? (
            <EmptyState text="No properties available" />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Property</th><th>Type</th><th>Listed</th></tr></thead>
                <tbody>{properties.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name || 'Unnamed property'}</td><td>{p.type || '—'}</td>
                    <td><label className="switch"><input type="checkbox" checked={!!p.listed} onChange={() => onToggleListed(p.id)} /><span className="slider" /></label></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>
      );
    }

    if (sectionKey === 'managers') {
      return (
        <div className="settings-panel settings-panel-inline">
          <h4>Add / manage managers</h4>
          <form className="form-inline" onSubmit={addManager}>
            <input placeholder="Name" value={managerForm.name} onChange={(e) => setManagerForm((f) => ({ ...f, name: e.target.value }))} />
            <input placeholder="Phone" value={managerForm.phone} onChange={(e) => setManagerForm((f) => ({ ...f, phone: e.target.value }))} />
            <select value={managerForm.role} onChange={(e) => setManagerForm((f) => ({ ...f, role: e.target.value }))}><option>Manager</option><option>Supervisor</option><option>Accountant</option></select>
            <button className="btn btn-primary btn-sm" type="submit"><Icon name="plus" size={14} /> Add</button>
          </form>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Phone</th><th>Role</th><th></th></tr></thead>
              <tbody>
                {managers.length === 0 && <tr><td colSpan="4"><EmptyState text="No managers yet" /></td></tr>}
                {managers.map((m) => (
                  <tr key={m.id}>
                    <td>{m.name}</td><td>{m.phone || '—'}</td><td>{m.role}</td>
                    <td><button type="button" className="icon-btn danger" onClick={() => { onRemoveManager(m.id); pushToast('Manager removed'); }}><Icon name="trash" size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (sectionKey === 'sale') {
      return (
        <div className="settings-panel settings-panel-inline">
          <h4>Sale online flat / property</h4>
          {properties.length === 0 ? (
            <EmptyState text="No properties available" />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Property</th><th>Expected price</th><th>Listed for sale</th></tr></thead>
                <tbody>{properties.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name || 'Unnamed property'}</td><td>{p.expectedPrice ? formatCurrency(p.expectedPrice) : '—'}</td>
                    <td><label className="switch"><input type="checkbox" checked={!!p.forSale} onChange={() => onToggleSale(p.id)} /><span className="slider" /></label></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>
      );
    }

    if (sectionKey === 'notif') {
      return (
        <div className="settings-panel settings-panel-inline">
          <h4>Notification settings</h4>
          {Object.keys(notifPrefs).map((k) => (
            <div className="pref-row" key={k}>
              <span>{k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}</span>
              <label className="switch"><input type="checkbox" checked={!!notifPrefs[k]} onChange={() => setNotifPrefs((p) => ({ ...p, [k]: !p[k] }))} /><span className="slider" /></label>
            </div>
          ))}
        </div>
      );
    }

    if (sectionKey === 'delete') {
      return (
        <div className="settings-panel settings-panel-inline settings-danger-panel">
          <h4>Delete account</h4>
          <p className="muted">This will permanently remove all properties, tenants and records from this session.</p>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>Delete account</button>
        </div>
      );
    }

    return null;
  }

  return (
    <div className="page settings-page">
      <div className="page-header">
        <div className="page-header-left"><BackButton onBack={onBack} /><h2>Settings</h2></div>
      </div>
      <div className="settings-list">
        {items.map((it) => (
          <div key={it.key} className={`settings-section ${section === it.key ? 'open' : ''}`}>
            <button type="button" className="settings-item" onClick={() => toggleSection(it.key)} aria-expanded={section === it.key}>
              <span className="settings-item-left"><Icon name={it.icon} size={17} /> <span>{it.label}</span></span>
              <Icon name="chevronDown" size={16} className={section === it.key ? 'rotated' : ''} />
            </button>
            {section === it.key && renderSection(it.key)}
          </div>
        ))}
      </div>

      {confirmDelete && (
        <ConfirmDialog title="Delete account" message="Are you absolutely sure? This action cannot be undone."
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => { onDeleteAllData(); setConfirmDelete(false); pushToast('All data cleared', 'danger'); }} />
      )}
    </div>
  );
}


/* =========================================================
   WHATSAPP CONTACTS — frontend-only contact launcher
   ========================================================= */
function normalizeWhatsAppPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `91${digits}` : digits;
}

function openWhatsAppContact(contact, message = '') {
  const phone = normalizeWhatsAppPhone(contact.phone);
  if (!phone) return false;
  const url = `https://wa.me/${phone}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

function buildWhatsAppDirectoryMessage({ tenants = [], properties = [], managers = [], adminProfile = null }) {
  const contacts = [];
  const seen = new Set();
  const add = (contact) => {
    const phone = normalizeWhatsAppPhone(contact.phone);
    if (!phone || seen.has(phone)) return;
    seen.add(phone);
    contacts.push(contact);
  };

  tenants.forEach((tenant) => add({
    name: tenant.fullName || 'Tenant',
    phone: tenant.phone,
    type: 'Tenant',
    property: properties.find((p) => p.id === tenant.propertyId)?.name || 'No property assigned',
  }));

  properties.forEach((property) => add({
    name: property.ownerName || 'Property owner',
    phone: property.ownerPhone,
    type: 'Property owner',
    property: property.name || 'Property',
  }));

  managers.forEach((manager) => add({
    name: manager.name || 'Manager',
    phone: manager.phone,
    type: manager.role || 'Manager',
    property: 'Management',
  }));

  add({
    name: adminProfile?.name || 'Administrator',
    phone: adminProfile?.phone,
    type: 'Admin',
    property: 'Sakthi Property',
  });

  if (!contacts.length) {
    return 'SAKTHI PROPERTY\n\nNo saved phone numbers are available yet.';
  }

  const lines = [
    'SAKTHI PROPERTY — CONTACT DIRECTORY',
    '',
    ...contacts.map((contact, index) => [
      `${index + 1}. ${contact.name}`,
      `Phone: ${contact.phone}`,
      `Type: ${contact.type}`,
      `Property: ${contact.property || '—'}`,
      '',
    ].join('\n')),
  ];

  return lines.join('\n').trim();
}

function openWhatsAppDirectory(data) {
  const message = buildWhatsAppDirectoryMessage(data);
  const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
  window.location.href = url;
}

function WhatsAppPage({ tenants, properties, managers, adminProfile, setPage }) {
  const [search, setSearch] = useState('');

  const contacts = useMemo(() => {
    const list = [];
    const seen = new Set();

    const add = (contact) => {
      const phone = normalizeWhatsAppPhone(contact.phone);
      if (!phone || seen.has(phone)) return;
      seen.add(phone);
      list.push({ ...contact, phone: contact.phone, normalizedPhone: phone });
    };

    tenants.forEach((tenant) => add({
      id: `tenant-${tenant.id}`,
      name: tenant.fullName || 'Tenant',
      phone: tenant.phone,
      type: 'Tenant',
      property: properties.find((p) => p.id === tenant.propertyId)?.name || 'No property assigned',
    }));

    properties.forEach((property) => add({
      id: `owner-${property.id}`,
      name: property.ownerName || 'Property owner',
      phone: property.ownerPhone,
      type: 'Property owner',
      property: property.name || 'Property',
    }));

    managers.forEach((manager) => add({
      id: `manager-${manager.id}`,
      name: manager.name || 'Manager',
      phone: manager.phone,
      type: manager.role || 'Manager',
      property: 'Management',
    }));

    add({
      id: 'admin',
      name: adminProfile?.name || 'Administrator',
      phone: adminProfile?.phone,
      type: 'Admin',
      property: 'Sakthi Property',
    });

    return list;
  }, [tenants, properties, managers, adminProfile]);

  const filtered = contacts.filter((contact) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [contact.name, contact.phone, contact.type, contact.property]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(q));
  });

  return (
    <div className="page whatsapp-page">
      <div className="page-header whatsapp-page-header">
        <div>
          <button type="button" className="btn btn-outline back-button" onClick={() => setPage('dashboard')}>
            <Icon name="arrowLeft" size={16} /> Back
          </button>
          <div className="page-title-row">
            <div className="page-icon whatsapp-page-icon"><Icon name="phone" size={20} /></div>
            <div>
              <h2>WhatsApp Contacts</h2>
              <p className="muted">Every saved contact with a phone number appears here.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="whatsapp-toolbar">
        <div className="search-box whatsapp-search">
          <Icon name="search" size={16} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, phone or type" />
        </div>
        <span className="whatsapp-count">{filtered.length} contact{filtered.length === 1 ? '' : 's'}</span>
      </div>

      <div className="whatsapp-list">
        {filtered.length === 0 ? (
          <div className="empty-state whatsapp-empty">
            <Icon name="phone" size={28} />
            <h3>No phone numbers found</h3>
            <p>Add a tenant, owner, manager or admin phone number to see it here.</p>
          </div>
        ) : filtered.map((contact) => (
          <div className="whatsapp-contact-card" key={contact.id}>
            <div className="whatsapp-avatar"><Icon name="user" size={20} /></div>
            <div className="whatsapp-contact-main">
              <strong>{contact.name}</strong>
              <span>{contact.phone || '—'}</span>
              <small>{contact.type}{contact.property ? ` • ${contact.property}` : ''}</small>
            </div>
            <button type="button" className="btn btn-whatsapp" onClick={() => openWhatsAppContact(contact)}>
              <Icon name="send" size={15} /> Open WhatsApp
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   APP
   ========================================================= */
export default function App({ initialUser }) {
  const [currentUser, setCurrentUser] = useState(() => {
    if (initialUser !== undefined) return initialUser;
    if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test') {
      return { username: 'razi', role: 'Administrator' };
    }
    try {
      const stored = localStorage.getItem('sakthi_user_session');
      if (stored) return JSON.parse(stored);
      return STANDALONE_MODE
        ? { id: 'standalone-admin', username: 'local-admin', role: 'Administrator' }
        : null;
    } catch {
      return null;
    }
  });

  const [isLoadingAuth, setIsLoadingAuth] = useState(() => {
    if (initialUser !== undefined) return false;
    if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test') return false;
    return true;
  });

  const [adminProfile, setAdminProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sakthi_admin_profile_v1')) || { name: 'Administrator', email: '', phone: '', bankName: '', accountNumber: '', ifsc: '', profilePhoto: null };
    } catch {
      return { name: 'Administrator', email: '', phone: '', bankName: '', accountNumber: '', ifsc: '', profilePhoto: null };
    }
  });

  const [properties, setProperties] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [bills, setBills] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [managers, setManagers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [notifPrefs, setNotifPrefs] = useState({ rentReminders: true, maintenanceAlerts: true, newTenantAlerts: true, automaticMessages: true });
  const [toasts, setToasts] = useState([]);
  const [page, setPage] = useState('dashboard');
  const [propertyFilter, setPropertyFilter] = useState({ status: 'All', type: 'All' });
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  function navigateToProperties(filter) {
    if (filter) {
      setPropertyFilter((prev) => ({ ...prev, ...filter }));
    }
    setPage('properties');
  }

  // Browser storage is the offline/standalone data source. A reachable,
  // authenticated API replaces it on load and all writes are mirrored there.
  useEffect(() => {
    const key = 'sakthi_property_data_v1';
    if (STANDALONE_MODE) {
      try {
        const saved = JSON.parse(localStorage.getItem(key) || '{}');
        setProperties(saved.properties || []); setTenants(saved.tenants || []);
        setBills(saved.bills || []); setMaintenance(saved.maintenance || []);
        setManagers(saved.managers || []); setNotifications(saved.notifications || []);
      } catch {}
    }

    if (!currentUser) return undefined;

    let active = true;
    loadRemoteData().then((data) => {
      if (!active) return;
      setProperties(data.properties || []); setTenants(data.tenants || []);
      setBills(data.bills || []); setMaintenance(data.maintenance || []);
      setNotifications((data.notifications || []).map((item) => ({ ...item, date: item.createdAt || item.date })));
    }).catch(() => {});
    return () => { active = false; };
  }, [currentUser]);

  useEffect(() => {
    if (STANDALONE_MODE) {
      try { localStorage.setItem('sakthi_property_data_v1', JSON.stringify({ properties, tenants, bills, maintenance, managers, notifications })); } catch {}
    }
  }, [properties, tenants, bills, maintenance, managers, notifications]);

  useEffect(() => {
    if (initialUser !== undefined || (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test')) {
      return;
    }

    let isMounted = true;
    fetchCurrentUser()
      .then((user) => {
        if (isMounted) {
          if (user) {
            setCurrentUser(user);
            try {
              localStorage.setItem('sakthi_user_session', JSON.stringify(user));
            } catch {}
          } else {
            setCurrentUser(null);
            try {
              localStorage.removeItem('sakthi_user_session');
            } catch {}
          }
        }
      })
      .catch(() => {
        // Network error / offline
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingAuth(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [initialUser]);

  function pushToast(msg, type = 'success') {
    const id = uid();
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }
  function pushNotification(message, type = 'alert') {
    setNotifications((n) => [{ id: uid(), message, type, date: new Date().toISOString(), read: false }, ...n]);
  }

  function handleLoginSuccess(user) {
    setCurrentUser(user);
    try {
      localStorage.setItem('sakthi_user_session', JSON.stringify(user));
    } catch {}
    pushToast(`Welcome, ${user.username || 'Admin'}!`);
  }

  async function handleLogout() {
    setProfileOpen(false);
    try {
      await apiLogout();
    } catch {}
    setCurrentUser(null);
    if (!STANDALONE_MODE) {
      setProperties([]); setTenants([]); setBills([]); setMaintenance([]); setNotifications([]);
    }
    try {
      localStorage.removeItem('sakthi_user_session');
    } catch {}
    setPage('dashboard');
    pushToast('You have been signed out.');
  }

  async function addProperty(p) {
    const data = { ...p, id: p.id || uid() };
    setProperties((ps) => [data, ...ps]);
    pushNotification(`New property added: ${data.name}`);
    try {
      const saved = await createProperty(data);
      setProperties((ps) => ps.map((item) => item.id === data.id ? saved : item));
      return saved;
    } catch {
      return data;
    }
  }
  function updateProperty(p) { setProperties((ps) => ps.map((x) => (x.id === p.id ? p : x))); persistProperty(p.id, p).then((saved) => setProperties((ps) => ps.map((x) => x.id === p.id ? saved : x))).catch(() => {}); }
  function deleteProperty(id) { setProperties((ps) => ps.filter((x) => x.id !== id)); removeProperty(id).catch(() => {}); }
  function toggleSale(id) { const item = properties.find((p) => p.id === id); if (item) updateProperty({ ...item, forSale: !item.forSale }); }
  function toggleListed(id) { const item = properties.find((p) => p.id === id); if (item) updateProperty({ ...item, listed: !item.listed }); }

  function ensureCurrentRentRecord(t) {
    const existing = Array.isArray(t.rentHistory) ? t.rentHistory : [];
    if (existing.length > 0) return existing;
    const now = new Date();
    return [{ month: MONTHS[now.getMonth()], year: now.getFullYear(), amount: Number(t.rentAmount || 0), status: 'Pending', dueDate: null }];
  }
  function addTenant(t) {
    const tenant = { ...t, rentHistory: ensureCurrentRentRecord(t) };
    const leavingDate = new Date().toISOString().slice(0, 10);
    setTenants((ts) => [
      tenant,
      ...ts.map((existing) => existing.propertyId === tenant.propertyId && existing.status === 'Active'
        ? { ...existing, status: 'Archived', dateOfLeaving: existing.dateOfLeaving || leavingDate }
        : existing)
    ]);
    setProperties((ps) => ps.map((p) => (p.id === tenant.propertyId ? { ...p, status: 'Occupied' } : p)));
    pushNotification(`New tenant added: ${tenant.fullName}`);
    createTenant(tenant).then(async (saved) => {
      const records = await Promise.all(tenant.rentHistory.map((record) => createRentRecord(saved.id, record).catch(() => record)));
      setTenants((ts) => ts.map((item) => item.id === tenant.id ? { ...saved, rentHistory: records } : item));
    }).catch(() => {});
  }
  function updateTenant(t) {
    const now = new Date();
    const previous = tenants.find((x) => x.id === t.id);
    const rentAmount = Number(t.rentAmount || 0);
    const history = ensureCurrentRentRecord(t).map((r) => {
      const isUnpaid = r.status !== 'Paid' && r.status !== 'Partially Paid' && !(Number(r.paidAmount) > 0);
      const isCurrentMonth = r.month === MONTHS[now.getMonth()] && Number(r.year) === now.getFullYear();
      if (!isUnpaid || !rentAmount || (!isCurrentMonth && Number(r.amount || 0) > 0) || Number(r.amount) === rentAmount) return r;
      if (r.id) updateRentRecord(r.id, { amount: rentAmount }).catch(() => {});
      const carried = Math.max(0, Number(r.totalDue || 0) - Number(r.amount || 0));
      return { ...r, amount: rentAmount, totalDue: rentAmount + carried, balanceAmount: rentAmount + carried };
    });
    const updated = { ...t, rentHistory: history };
    setTenants((ts) => ts.map((x) => (x.id === updated.id ? updated : x)));
    if (previous && previous.propertyId !== updated.propertyId && updated.status !== 'Archived') {
      const prevOccupied = tenants.some((x) => x.id !== updated.id && x.propertyId === previous.propertyId && x.status !== 'Archived');
      setProperties((ps) => ps.map((p) => {
        if (p.id === updated.propertyId) return { ...p, status: 'Occupied' };
        if (p.id === previous.propertyId && !prevOccupied) return { ...p, status: 'Available' };
        return p;
      }));
    }
    persistTenant(updated.id, updated).then((saved) => setTenants((ts) => ts.map((item) => item.id === updated.id ? { ...saved, rentHistory: updated.rentHistory } : item))).catch(() => {});
  }
  function archiveTenant(id) {
    const target = tenants.find((t) => t.id === id);
    setTenants((ts) => ts.map((t) => (t.id === id ? { ...t, status: 'Archived', dateOfLeaving: t.dateOfLeaving || new Date().toISOString().slice(0, 10) } : t)));
    setTenantStatus(id, 'Archived').catch(() => {});
    if (target?.propertyId) {
      const otherActive = tenants.some((t) => t.id !== id && t.propertyId === target.propertyId && t.status !== 'Archived');
      if (!otherActive) {
        setProperties((ps) => ps.map((p) => (p.id === target.propertyId ? { ...p, status: 'Available' } : p)));
        const prop = properties.find((p) => p.id === target.propertyId);
        if (prop) persistProperty(prop.id, { ...prop, status: 'Available' }).catch(() => {});
      }
    }
  }
  function restoreTenant(id) {
    const target = tenants.find((t) => t.id === id);
    if (target?.propertyId) {
      const holder = tenants.find((t) => t.id !== id && t.propertyId === target.propertyId && t.status !== 'Archived');
      if (holder) {
        pushToast(`This property is already occupied by ${holder.fullName || 'another tenant'}`, 'danger');
        return false;
      }
      setProperties((ps) => ps.map((p) => (p.id === target.propertyId ? { ...p, status: 'Occupied' } : p)));
      const prop = properties.find((p) => p.id === target.propertyId);
      if (prop) persistProperty(prop.id, { ...prop, status: 'Occupied' }).catch(() => {});
    }
    setTenants((ts) => ts.map((t) => (t.id === id ? { ...t, status: 'Active', dateOfLeaving: '' } : t)));
    setTenantStatus(id, 'Active').catch(() => {});
    return true;
  }
  function markRentPaid(tenantId, idx) {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return;
    const existing = Array.isArray(tenant.rentHistory) ? tenant.rentHistory : [];
    const source = idx === -1 ? { month: MONTHS[new Date().getMonth()], year: new Date().getFullYear(), amount: Number(tenant.rentAmount || 0) } : (existing[idx] || {});
    const paidAmount = Number(source.amount || 0);
    const paidMonth = source.month || MONTHS[new Date().getMonth()];
    setTenants((ts) => ts.map((t) => {
      if (t.id !== tenantId) return t;
      const history = Array.isArray(t.rentHistory) ? [...t.rentHistory] : [];
      if (idx === -1) {
        const transactionDate = new Date().toISOString();
        history.unshift({ month: paidMonth, year: source.year || new Date().getFullYear(), amount: paidAmount, status: 'Paid', paidDate: transactionDate, transactionDate, dueDate: null });
      } else if (history[idx]) {
        const transactionDate = new Date().toISOString();
        history[idx] = { ...history[idx], status: 'Paid', paidDate: transactionDate, transactionDate };
      }
      return { ...t, rentHistory: history };
    }));
    const transactionDate = new Date().toISOString();
    if (source.id) updateRentRecord(source.id, { status: 'Paid', paidDate: transactionDate }).catch(() => {});
    else createRentRecord(tenantId, { ...source, month: paidMonth, year: source.year || new Date().getFullYear(), amount: paidAmount, status: 'Paid', paidDate: transactionDate }).catch(() => {});
    openWhatsAppForTenant(tenant, rentPaidMessage(tenant, { month: paidMonth, year: source.year || new Date().getFullYear(), paidAmount, balanceAmount: 0 }));
  }

  function saveRentPayment(paymentData) {
    const {
      tenantId,
      recordIdx,
      month,
      year,
      baseRent,
      totalDue,
      paidAmount,
      balanceAmount,
      status,
      paymentMethod,
      paidDate,
      notes,
      clearedMonths,
    } = paymentData;

    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return;

    const history = Array.isArray(tenant.rentHistory) ? [...tenant.rentHistory] : [];
    const transactionDate = paidDate || new Date().toISOString();

    let targetRecord = null;
    if (recordIdx === -1 || recordIdx === undefined) {
      targetRecord = {
        id: uid(),
        month,
        year,
        amount: baseRent,
        totalDue,
        paidAmount,
        balanceAmount,
        status,
        paymentMethod,
        paidDate: transactionDate,
        transactionDate,
        notes,
      };
      history.unshift(targetRecord);
    } else if (history[recordIdx]) {
      targetRecord = {
        ...history[recordIdx],
        amount: baseRent || history[recordIdx].amount,
        totalDue,
        paidAmount,
        balanceAmount,
        status,
        paymentMethod,
        paidDate: transactionDate,
        transactionDate,
        notes,
      };
      history[recordIdx] = targetRecord;
    }

    if (Array.isArray(clearedMonths) && clearedMonths.length > 0) {
      clearedMonths.forEach((clr) => {
        const pIdx = history.findIndex((h) => h.month === clr.month && Number(h.year) === Number(clr.year) && h !== targetRecord);
        if (pIdx !== -1) {
          const clearedStatus = balanceAmount === 0 ? 'Paid' : 'Carried Forward';
          const clearedNote = balanceAmount === 0 ? `Cleared with ${month} ${year} payment` : `Balance carried forward to ${month} ${year}`;
          history[pIdx] = {
            ...history[pIdx],
            status: clearedStatus,
            balanceAmount: 0,
            notes: history[pIdx].notes ? `${history[pIdx].notes} (${clearedNote})` : clearedNote,
          };
          if (history[pIdx].id) {
            updateRentRecord(history[pIdx].id, { status: clearedStatus }).catch(() => {});
          }
        }
      });
    }

    const updatedTenant = { ...tenant, rentHistory: history };
    setTenants((ts) => ts.map((t) => (t.id === tenantId ? updatedTenant : t)));
    persistTenant(tenantId, updatedTenant).catch(() => {});

    const isNewRecord = recordIdx === -1 || recordIdx === undefined;
    if (targetRecord?.id && !isNewRecord) {
      updateRentRecord(targetRecord.id, {
        status,
        paidAmount,
        balanceAmount,
        paidDate: transactionDate,
        notes,
      }).catch(() => {});
    } else {
      createRentRecord(tenantId, {
        ...targetRecord,
        amount: baseRent,
        month,
        year,
        status,
        paidAmount,
        balanceAmount,
        paidDate: transactionDate,
        notes,
      }).then((saved) => {
        if (!saved?.id || !targetRecord?.id) return;
        setTenants((ts) => ts.map((t) => (t.id === tenantId
          ? { ...t, rentHistory: (t.rentHistory || []).map((r) => (r.id === targetRecord.id ? { ...r, id: saved.id } : r)) }
          : t)));
      }).catch(() => {});
    }

    pushToast(`Payment recorded for ${tenant.fullName}`);
    openWhatsAppForTenant(tenant, rentPaidMessage(tenant, { month, year, paidAmount, balanceAmount }));
  }

  function settleAndArchiveTenant(tenantId, closingData) {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return;

    const leavingDate = closingData?.closingDate || new Date().toISOString().slice(0, 10);
    const updatedTenant = {
      ...tenant,
      status: 'Archived',
      dateOfLeaving: leavingDate,
      closingSettlement: closingData,
    };

    setTenants((ts) => ts.map((t) => (t.id === tenantId ? updatedTenant : t)));
    persistTenant(tenantId, updatedTenant).catch(() => {});
    setTenantStatus(tenantId, 'Archived').catch(() => {});

    if (tenant.propertyId) {
      setProperties((ps) => ps.map((p) => (p.id === tenant.propertyId ? { ...p, status: 'Available' } : p)));
      const property = properties.find((p) => p.id === tenant.propertyId);
      if (property) {
        persistProperty(property.id, { ...property, status: 'Available' }).catch(() => {});
      }
    }

    pushNotification(`Tenancy settled and archived: ${tenant.fullName}`, 'alert');
    pushToast(`Tenancy settled for ${tenant.fullName}. Property marked as Vacant.`);
  }

  function addBill(b) { setBills((bs) => [b, ...bs]); createBill(b).then((saved) => setBills((bs) => bs.map((item) => item.id === b.id ? saved : item))).catch(() => {}); }
  function markBillPaid(id) { setBills((bs) => bs.map((b) => (b.id === id ? { ...b, status: 'Paid' } : b))); updateBill(id, { status: 'Paid' }).catch(() => {}); }

  function addMaintenance(m) { setMaintenance((ms) => [m, ...ms]); createMaintenance(m).then((saved) => setMaintenance((ms) => ms.map((item) => item.id === m.id ? saved : item))).catch(() => {}); }
  function changeMaintenanceStatus(id, status) { setMaintenance((ms) => ms.map((m) => (m.id === id ? { ...m, status } : m))); updateMaintenance(id, { status }).catch(() => {}); }

  function addManager(m) { setManagers((ms) => [m, ...ms]); }
  function removeManager(id) { setManagers((ms) => ms.filter((m) => m.id !== id)); }

  function markRead(id) { setNotifications((n) => n.map((x) => (x.id === id ? { ...x, read: true } : x))); }
  function markAllRead() { setNotifications((n) => n.map((x) => ({ ...x, read: true }))); }

  function deleteAllData() {
    setProperties([]); setTenants([]); setBills([]); setMaintenance([]); setManagers([]);
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  function saveAdminProfile(nextProfile) {
    const next = { ...(adminProfile || {}), ...(nextProfile || {}) };
    setAdminProfile(next);
    localStorage.setItem('sakthi_admin_profile_v1', JSON.stringify(next));
    pushToast('Admin profile updated');
  }

  function renderPage() {
    switch (page) {
      case 'dashboard': return <DashboardPage properties={properties} tenants={tenants} bills={bills} notifications={notifications} setPage={setPage} onNavigateToProperties={navigateToProperties} />;
      case 'properties': return <PropertiesPage properties={properties} filter={propertyFilter} onFilterChange={setPropertyFilter} onAdd={addProperty} onUpdate={updateProperty} onDelete={deleteProperty} onToggleSale={toggleSale} pushToast={pushToast} onBack={() => setPage('dashboard')} />;
      case 'calculator': return <CalculatorPage onBack={() => setPage('dashboard')} />;
      case 'tenants': return <TenantsPage tenants={tenants} properties={properties} bills={bills} onAdd={addTenant} onUpdate={updateTenant} onArchive={archiveTenant} onRestore={restoreTenant} onSettleAndArchive={settleAndArchiveTenant} pushToast={pushToast} onBack={() => setPage('dashboard')} />;
      case 'rent': return <RentPage tenants={tenants} properties={properties} bills={bills} onMarkPaid={markRentPaid} onSavePayment={saveRentPayment} onSettleAndArchive={settleAndArchiveTenant} pushToast={pushToast} onBack={() => setPage('dashboard')} />;
      case 'bills': return <BillsPage bills={bills} properties={properties} onAdd={addBill} onMarkPaid={markBillPaid} pushToast={pushToast} onBack={() => setPage('dashboard')} />;
      case 'maintenance': return <MaintenancePage requests={maintenance} properties={properties} onAdd={addMaintenance} onStatusChange={changeMaintenanceStatus} pushToast={pushToast} onBack={() => setPage('dashboard')} />;
      case 'reports': return <ReportsPage tenants={tenants} properties={properties} onBack={() => setPage('dashboard')} />;
      case 'notifications': return <NotificationsPage notifications={notifications} onMarkRead={markRead} onMarkAllRead={markAllRead} onBack={() => setPage('dashboard')} />;
      case 'whatsapp': return <WhatsAppPage tenants={tenants} properties={properties} managers={managers} adminProfile={adminProfile} setPage={setPage} />;
      case 'settings': return <SettingsPage managers={managers} onAddManager={addManager} onRemoveManager={removeManager} properties={properties} onToggleListed={toggleListed} onToggleSale={toggleSale} notifPrefs={notifPrefs} setNotifPrefs={setNotifPrefs} pushToast={pushToast} onDeleteAllData={deleteAllData} onNavigate={setPage} adminProfile={adminProfile} onSaveProfile={saveAdminProfile} onBack={() => setPage('dashboard')} />;
      default: return <DashboardPage properties={properties} tenants={tenants} bills={bills} notifications={notifications} setPage={setPage} onNavigateToProperties={navigateToProperties} />;
    }
  }

  if (isLoadingAuth) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#082242', color: '#fff', flexDirection: 'column', gap: '16px' }}>
        <div className="brand-mark" style={{ width: '48px', height: '48px' }}>
          <Icon name="home" size={28} />
        </div>
        <div style={{ fontSize: '14px', letterSpacing: '0.05em' }}>Loading Sakthi Property...</div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <AuthShell onLoginSuccess={handleLoginSuccess} />
        <ToastContainer toasts={toasts} />
      </>
    );
  }

  const userProfile = { username: currentUser.username || 'razi', role: currentUser.role || 'Administrator', ...(adminProfile || {}), ...(currentUser || {}) };

  return (
    <div className="app-shell">
      <Sidebar page={page} setPage={setPage} unreadCount={unreadCount} onLogout={handleLogout} />
      <div className="main-area">
        <Topbar notifications={notifications} unreadCount={unreadCount} notifOpen={notifOpen} setNotifOpen={setNotifOpen}
          onMarkRead={markRead} onMarkAllRead={markAllRead} profileOpen={profileOpen} setProfileOpen={setProfileOpen}
          user={userProfile} onLogout={handleLogout} onNavigate={setPage} />
        <main className="content">{renderPage()}</main>
      </div>
      <button
        type="button"
        className="floating-whatsapp"
        onClick={() => openWhatsAppDirectory({ tenants, properties, managers, adminProfile })}
        aria-label="Open WhatsApp with contact details"
        title="Open WhatsApp with saved contact details"
      >
        <Icon name="phone" size={22} />
        <span>WhatsApp</span>
      </button>
      <ToastContainer toasts={toasts} />
    </div>
  );
}
