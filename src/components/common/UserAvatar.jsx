import React from 'react';

export default function UserAvatar({
  name = 'Usuario',
  photoURL = '',
  avatarIcon = null,
  sizeClass = 'w-10 h-10',
  textClass = 'text-xs',
  roundedClass = 'rounded-xl',
}) {
  const cleanPhoto = (photoURL || '').trim();

  if (cleanPhoto) {
    return (
      <img
        src={cleanPhoto}
        alt={name}
        className={`${sizeClass} ${roundedClass} object-cover shrink-0 border border-white/20`}
      />
    );
  }

  if (avatarIcon === 'finova-logo' || avatarIcon === 'zenly-logo') {
    return (
      <div
        className={`${sizeClass} ${roundedClass} bg-black border border-emerald-500/30 flex items-center justify-center overflow-hidden shrink-0`}
      >
        <img
          src="/assets/images/Finova.png"
          alt="Finova"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  if (avatarIcon && avatarIcon !== 'user') {
    return (
      <div
        className={`${sizeClass} ${roundedClass} text-white flex items-center justify-center shrink-0 border border-white/20 shadow-sm`}
        style={{ background: 'linear-gradient(135deg, #059669, #064e3b)' }}
      >
        <i className={`fa-solid fa-${avatarIcon} ${textClass}`} aria-hidden="true" />
      </div>
    );
  }

  const parts = String(name || 'F').trim().split(/\s+/);
  let initials = parts[0] ? parts[0][0].toUpperCase() : 'F';
  if (parts.length > 1 && parts[1]) {
    initials += parts[1][0].toUpperCase();
  }

  return (
    <div
      className={`${sizeClass} ${roundedClass} text-white font-extrabold ${textClass} flex items-center justify-center shrink-0 border border-white/20 shadow-sm`}
      style={{ background: 'linear-gradient(135deg, #059669, #064e3b)' }}
    >
      {initials}
    </div>
  );
}

