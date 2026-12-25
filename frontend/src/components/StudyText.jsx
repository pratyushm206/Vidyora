import React from 'react';

function inline(text) {
    return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
        if (part.startsWith('`') && part.endsWith('`')) return <code key={index} className="rounded bg-black/10 px-1 dark:bg-white/10">{part.slice(1, -1)}</code>;
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={index}>{part.slice(1, -1)}</em>;
        return part;
    });
}

export default function StudyText({ text }) {
    const lines = String(text || '').split('\n');
    const blocks = [];
    let code = null;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.trim().startsWith('```')) {
            if (code === null) code = [];
            else { blocks.push(<pre key={i} className="overflow-x-auto rounded-lg bg-black/10 p-3 text-sm dark:bg-white/10"><code>{code.join('\n')}</code></pre>); code = null; }
        } else if (code !== null) code.push(line);
        else if (!line.trim()) continue;
        else if (/^#{1,6}\s/.test(line)) blocks.push(<h3 key={i} className="pt-2 text-base font-bold">{inline(line.replace(/^#{1,6}\s+/, ''))}</h3>);
        else if (/^\s*([-*]|\d+\.)\s+/.test(line)) blocks.push(<p key={i} className="pl-4">{inline(line.trim().replace(/^[-*]\s+/, '• '))}</p>);
        else if (/^\s*(\*{3,}|-{3,})\s*$/.test(line)) blocks.push(<hr key={i} className="border-current opacity-20"/>);
        else blocks.push(<p key={i} className="whitespace-pre-wrap">{inline(line)}</p>);
    }
    if (code !== null) blocks.push(<pre key="unfinished" className="overflow-x-auto rounded-lg bg-black/10 p-3"><code>{code.join('\n')}</code></pre>);
    return <div className="space-y-2 text-sm leading-7">{blocks}</div>;
}
