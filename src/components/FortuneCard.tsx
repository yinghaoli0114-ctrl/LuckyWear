import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, Palette, ShieldCheck } from 'lucide-react';

interface FortuneCardProps {
  score: number;
  summary: string;
  colors: string[];
  accessories: string[];
}

export const FortuneCard: React.FC<FortuneCardProps> = ({ score, summary, colors, accessories }) => {
  // Split bilingual summary if it contains a slash
  const [zhSummary, enSummary] = summary.includes('/') 
    ? summary.split('/').map(s => s.trim()) 
    : [summary, ''];

  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-4 space-y-4">
          <p className="text-white/30 text-[10px] font-bold uppercase tracking-[0.3em]">运势得分 / Fortune Index</p>
          <div className="magazine-title text-8xl lg:text-9xl leading-none">
            {score}
          </div>
        </div>
        
        <div className="md:col-span-8 space-y-6">
          <p className="text-white/30 text-[10px] font-bold uppercase tracking-[0.3em]">今日概览 / Daily Outlook</p>
          <div className="space-y-4">
            <p className="text-white/80 font-serif italic text-2xl leading-relaxed">
              {zhSummary}
            </p>
            {enSummary && (
              <p className="text-white/40 text-sm font-sans uppercase tracking-wider">
                {enSummary}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-12">
        <div className="space-y-6">
          <p className="text-white/30 text-[10px] font-bold uppercase tracking-[0.3em]">开运色系 / Lucky Palette</p>
          <div className="flex flex-wrap gap-4">
            {colors.map((color) => (
              <div key={color} className="flex items-center gap-3 group">
                <div 
                  className="w-8 h-8 rounded-full border border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.1)] group-hover:scale-110 transition-transform"
                  style={{ backgroundColor: color.toLowerCase() }}
                />
                <span className="font-serif italic text-lg">{color}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <p className="text-white/30 text-[10px] font-bold uppercase tracking-[0.3em]">开运配饰 / Lucky Accents</p>
          <div className="flex flex-wrap gap-3">
            {accessories.map((item) => {
              const [zh, en] = item.includes('/') 
                ? item.split('/').map(s => s.trim()) 
                : [item, ''];
              return (
                <div 
                  key={item} 
                  className="px-4 py-2 bg-white/5 border border-white/10 rounded-full flex flex-col items-center hover:bg-white/10 transition-colors"
                >
                  <span className="font-serif italic text-sm">{zh}</span>
                  {en && <span className="text-[8px] text-white/30 uppercase tracking-tighter">{en}</span>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
