import React from 'react';
import { AVATAR_PRESETS } from '../utils/constants';

export default function AvatarBadge({ user, size = 'md', className = '' }) {
  const sizeClass = {
    xs: 'h-7 w-7 text-xs',
    sm: 'h-9 w-9 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-16 w-16 text-xl',
    xl: 'h-24 w-24 text-2xl',
  }[size] || 'h-10 w-10 text-sm';

  const initials = user
    ? `${(user.lastName || '').slice(0, 1)}${(user.firstName || '').slice(0, 1)}` || user.email?.[0]?.toUpperCase() || 'U'
    : 'U';

  if (user?.avatar?.type === 'image' && user.avatar.value) {
    return (
      <img
        src={user.avatar.value}
        alt={initials}
        className={`${sizeClass} rounded-full object-cover ring-2 ring-white shadow-sm ${className}`}
      />
    );
  }

  const preset =
    AVATAR_PRESETS.find((p) => p.id === user?.avatar?.value) || AVATAR_PRESETS[0];

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full font-bold tracking-wide ring-2 ring-white shadow-sm select-none ${className}`}
      style={{ background: preset.bg, color: preset.accent }}
    >
      {initials}
    </div>
  );
}
