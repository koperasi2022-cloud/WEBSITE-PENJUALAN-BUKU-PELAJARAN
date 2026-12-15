import { useState } from 'react';
import { Book } from '../types/bookstore';

interface BookCoverVisualProps {
  book: Book;
  className?: string;
}

export function BookCoverVisual({ book, className = '' }: BookCoverVisualProps) {
  const [imageError, setImageError] = useState(false);

  if (book.coverImage && !imageError) {
    return (
      <div
        className={`relative w-full aspect-[3/4] bg-slate-100 flex items-center justify-center p-5 sm:p-6 overflow-hidden ${className}`}
      >
        <img
          src={book.coverImage}
          alt={`Sampul buku ${book.title} ${book.level} ${book.grade}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImageError(true)}
          className="max-w-full max-h-full w-auto h-auto object-contain rounded-xs shadow-md transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full aspect-[3/4] bg-slate-100 flex items-center justify-center p-6 sm:p-8 overflow-hidden ${className}`}
    >
      {/* Editorial Hardcover Book Mockup */}
      <div
        className="relative w-full h-full rounded-r-md rounded-l-xs shadow-md flex flex-col justify-between p-5 transition-transform duration-300 group-hover:-translate-y-0.5"
        style={{
          backgroundColor: book.coverPalette.bg,
          color: book.coverPalette.ink,
        }}
      >
        {/* Spine ridge & paper trim highlight */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-3 bg-black/15 border-r border-white/15 rounded-l-xs"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-1 right-0 w-1 bg-white/80 rounded-r-xs opacity-70"
        />

        {/* Top header */}
        <div className="pl-3 flex items-center justify-between gap-2 text-[11px] font-medium tracking-wide opacity-90">
          <span className="truncate">{book.level}</span>
          <span className="tabular-nums shrink-0">{book.grade}</span>
        </div>

        {/* Center Subject Graphic + Title */}
        <div className="pl-3 my-auto flex flex-col gap-3">
          <SubjectMotif
            motif={book.coverPalette.motif}
            accent={book.coverPalette.accent}
          />
          <div>
            <p
              className="text-[11px] font-medium tracking-wide opacity-80 mb-1 truncate"
              style={{ color: book.coverPalette.accent }}
            >
              {book.subject}
              {book.targetGroup ? ` · ${book.targetGroup}` : ''}
            </p>
            <h4 className="font-display text-base sm:text-lg font-semibold leading-snug line-clamp-3">
              {book.title}
            </h4>
          </div>
        </div>

        {/* Bottom Publisher & Curriculum */}
        <div className="pl-3 pt-3 border-t border-white/20 flex items-center justify-between gap-2 text-[10px] opacity-85">
          <span className="truncate max-w-[70%]">{book.curriculum}</span>
          <span className="tabular-nums shrink-0">
            {book.editionYear ? `Th. ${book.editionYear}` : book.catalogYear ?? 'TA 2027/2028'}
          </span>
        </div>
      </div>
    </div>
  );
}

function SubjectMotif({
  motif,
  accent,
}: {
  motif: Book['coverPalette']['motif'];
  accent: string;
}) {
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      className="opacity-90"
    >
      {motif === 'geometry' && (
        <>
          <rect x="4" y="4" width="22" height="22" stroke={accent} strokeWidth="1.75" />
          <circle cx="28" cy="28" r="11" stroke={accent} strokeWidth="1.75" />
          <line x1="4" y1="38" x2="38" y2="4" stroke={accent} strokeWidth="1.25" />
        </>
      )}
      {motif === 'science' && (
        <>
          <ellipse cx="22" cy="22" rx="18" ry="7" transform="rotate(35 22 22)" stroke={accent} strokeWidth="1.6" />
          <ellipse cx="22" cy="22" rx="18" ry="7" transform="rotate(-35 22 22)" stroke={accent} strokeWidth="1.6" />
          <circle cx="22" cy="22" r="3.5" fill={accent} />
        </>
      )}
      {motif === 'literature' && (
        <>
          <path d="M8 34V10C8 8.89543 8.89543 8 10 8H22V34H10C8.89543 34 8 33.1046 8 32Z" stroke={accent} strokeWidth="1.75" />
          <path d="M36 34V10C36 8.89543 35.1046 8 34 8H22V34H34C35.1046 34 36 33.1046 36 32Z" stroke={accent} strokeWidth="1.75" />
          <line x1="12" y1="15" x2="18" y2="15" stroke={accent} strokeWidth="1.5" />
          <line x1="26" y1="15" x2="32" y2="15" stroke={accent} strokeWidth="1.5" />
        </>
      )}
      {motif === 'religion' && (
        <>
          <rect x="11" y="11" width="22" height="22" stroke={accent} strokeWidth="1.6" />
          <rect x="11" y="11" width="22" height="22" transform="rotate(45 22 22)" stroke={accent} strokeWidth="1.6" />
          <circle cx="22" cy="22" r="4" stroke={accent} strokeWidth="1.6" />
        </>
      )}
      {motif === 'civics' && (
        <>
          <polygon points="22,5 38,14 38,30 22,39 6,30 6,14" stroke={accent} strokeWidth="1.75" />
          <circle cx="22" cy="22" r="6" stroke={accent} strokeWidth="1.75" />
        </>
      )}
      {motif === 'tech' && (
        <>
          <rect x="14" y="14" width="16" height="16" stroke={accent} strokeWidth="1.75" />
          <path d="M22 6V14M22 30V38M6 22H14M30 22H38" stroke={accent} strokeWidth="1.75" />
          <circle cx="22" cy="22" r="3" fill={accent} />
        </>
      )}
      {motif === 'history' && (
        <>
          <line x1="8" y1="36" x2="36" y2="36" stroke={accent} strokeWidth="1.75" />
          <line x1="12" y1="14" x2="12" y2="36" stroke={accent} strokeWidth="1.75" />
          <line x1="22" y1="14" x2="22" y2="36" stroke={accent} strokeWidth="1.75" />
          <line x1="32" y1="14" x2="32" y2="36" stroke={accent} strokeWidth="1.75" />
          <polygon points="6,14 22,6 38,14" stroke={accent} strokeWidth="1.75" />
        </>
      )}
    </svg>
  );
}
