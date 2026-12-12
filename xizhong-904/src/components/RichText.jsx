import React from 'react';
import { useApp } from '../context/AppContext';

// 解析貼文或留言中的 #標籤 與 @提及成員
export default function RichText({ text, onHashtagClick }) {
  const { directoryProfiles, openProfile } = useApp();

  if (!text) return null;

  const tokens = String(text).split(/(#[^\s#@]+|@[^\s#@]+)/g);

  return (
    <>
      {tokens.map((part, idx) => {
        if (part.startsWith('#') && part.length > 1) {
          return (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onHashtagClick?.(part);
              }}
              className="font-semibold text-campus-700 hover:underline dark:text-campus-300"
            >
              {part}
            </button>
          );
        }

        if (part.startsWith('@') && part.length > 1) {
          const name = part.slice(1).toLowerCase();
          const matched = directoryProfiles.find(
            (p) => `${p.lastName}${p.firstName}`.toLowerCase() === name
          );
          if (matched) {
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openProfile(matched.id);
                }}
                className="rounded bg-campus-50 px-1 font-semibold text-campus-800 hover:underline dark:bg-campus-950/70 dark:text-campus-200"
              >
                {part}
              </button>
            );
          }
          return (
            <span key={idx} className="font-semibold text-campus-700 dark:text-campus-300">
              {part}
            </span>
          );
        }

        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}
