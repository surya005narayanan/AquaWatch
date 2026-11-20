import React from 'react';
import {
  Clock,
  Send,
  Search,
  CheckCircle2,
  UserCheck,
  Wrench,
  CheckCheck,
  XCircle,
  AlertTriangle,
  FileEdit,
} from 'lucide-react';

export const STATUS_CONFIG = {
  DRAFT: {
    label: 'Draft',
    bg: 'bg-slate-100 text-slate-700 border-slate-300',
    icon: FileEdit,
  },
  PENDING_SYNC: {
    label: 'Pending Sync',
    bg: 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse',
    icon: Clock,
  },
  SUBMITTED: {
    label: 'Submitted',
    bg: 'bg-blue-100 text-blue-800 border-blue-300',
    icon: Send,
  },
  UNDER_REVIEW: {
    label: 'Under Review',
    bg: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    icon: Search,
  },
  VERIFIED: {
    label: 'Verified',
    bg: 'bg-sky-100 text-sky-800 border-sky-300',
    icon: CheckCircle2,
  },
  ASSIGNED: {
    label: 'Assigned',
    bg: 'bg-purple-100 text-purple-800 border-purple-300',
    icon: UserCheck,
  },
  IN_PROGRESS: {
    label: 'In Progress',
    bg: 'bg-orange-100 text-orange-800 border-orange-300',
    icon: Wrench,
  },
  RESOLVED: {
    label: 'Resolved',
    bg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    icon: CheckCheck,
  },
  REJECTED: {
    label: 'Rejected',
    bg: 'bg-rose-100 text-rose-800 border-rose-300',
    icon: XCircle,
  },
  NEEDS_ATTENTION: {
    label: 'Needs Attention',
    bg: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    icon: AlertTriangle,
  },
};

export default function ReportStatusBadge({ status, size = 'md' }) {
  const normStatus = (status || 'SUBMITTED').toUpperCase().replace(/\s+/g, '_');
  const config = STATUS_CONFIG[normStatus] || STATUS_CONFIG.SUBMITTED;
  const Icon = config.icon;

  const sizeClasses =
    size === 'sm'
      ? 'px-2 py-0.5 text-xs'
      : size === 'lg'
      ? 'px-3.5 py-1.5 text-sm font-semibold'
      : 'px-2.5 py-1 text-xs font-medium';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${config.bg} ${sizeClasses}`}
    >
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      <span>{config.label}</span>
    </span>
  );
}
