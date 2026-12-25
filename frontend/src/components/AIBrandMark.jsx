import React from 'react';
import { BrandMark } from './BrandLogo';

export default function AIBrandMark() {
    return <span className="relative block h-9 w-9" aria-label="Vidyora AI" role="img">
        <BrandMark className="absolute left-[7px] top-[7px] h-[23px] w-[23px] text-white"/>
        <svg viewBox="0 0 36 36" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <path d="M6 1.5 7.2 5l3.3 1.3-3.3 1.2L6 11 4.8 7.5 1.5 6.3 4.8 5z" fill="#D4F26A"/>
            <path d="m30 25 1.2 3.3 3.3 1.2-3.3 1.2L30 34l-1.2-3.3-3.3-1.2 3.3-1.2z" fill="#D4F26A"/>
        </svg>
    </span>;
}
