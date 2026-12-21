import React from 'react';

// The open pages form the V from the supplied brand artwork.
export function BrandMark({ className = '' }) {
    return <svg className={className} viewBox="0 0 160 144" fill="none" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M19 0 62 20c10 5 14 12 14 23v100L0 10l24 9z" />
        <path fill="#4338CA" d="m141 0-43 20c-10 5-14 12-14 23v100L136 20z" />
        <path fill="#7C3AED" d="m160 10-65 25-11 108z" />
    </svg>;
}

export default function BrandLogo({ markClassName = 'h-9 w-10', className = '' }) {
    return <span className={`inline-flex items-center gap-2.5 font-bold tracking-tight text-[#10182f] dark:text-white ${className}`}>
        <BrandMark className={`shrink-0 ${markClassName}`} />
        <span>Vidyora</span>
    </span>;
}
