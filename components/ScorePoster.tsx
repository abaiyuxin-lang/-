
import React from 'react';
import { Activity, Team, Project, Record } from '../types';
import { Trophy, Star, Target, Calendar, MapPin, Download, X, Medal } from 'lucide-react';

interface Props {
  activity: Activity;
  projects: Project[];
  teams: Team[];
  records: Record[];
  onClose: () => void;
}

const ScorePoster: React.FC<Props> = ({ activity, projects, teams, records, onClose }) => {
  const [downloading, setDownloading] = React.useState(false);

  const getRankings = (projectId: string) => {
    const proj = projects.find(p => p.id === projectId);
    if (!proj) return [];

    return teams.map(t => {
      const teamRecords = records.filter(r => r.projectId === projectId && r.teamId === t.id);
      if (teamRecords.length === 0) return null;
      
      const bestScore = proj.type === 'time' 
        ? Math.min(...teamRecords.map(r => r.value))
        : Math.max(...teamRecords.map(r => r.value));
      
      return { name: t.name, score: bestScore, color: t.avatarColor };
    })
    .filter((x): x is { name: string, score: number, color: string } => x !== null)
    .sort((a, b) => proj.type === 'time' ? a.score - b.score : b.score - a.score)
    .slice(0, 3);
  };

  const handleDownload = async () => {
    const el = document.getElementById('poster-canvas');
    if (!el) return;
    
    const h2c = (window as any).html2canvas;
    if (!h2c) {
      alert('导出模块加载中，请稍后重试');
      return;
    }

    setDownloading(true);
    try {
      const canvas = await h2c(el, { 
        scale: 2, 
        backgroundColor: '#050b14',
        useCORS: true,
        logging: false
      });
      const link = document.createElement('a');
      link.download = `吉尼斯纪录-${activity.name}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Export failed:', err);
      alert('保存图片失败，请重试');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[200] overflow-y-auto flex flex-col items-center p-4 md:p-10 font-sans">
      <div className="w-full max-w-2xl flex justify-between items-center mb-6">
        <h3 className="text-white font-black text-xl">成绩海报预览</h3>
        <div className="flex gap-3">
          <button 
            onClick={handleDownload}
            disabled={downloading}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-xl flex items-center gap-2 font-bold shadow-lg transition disabled:opacity-50"
          >
            {downloading ? '导出中...' : <><Download size={18}/> 保存高清原图</>}
          </button>
          <button onClick={onClose} className="p-2 bg-slate-800 text-slate-400 hover:text-white rounded-xl">
            <X size={24}/>
          </button>
        </div>
      </div>

      <div id="poster-canvas" className="w-full max-w-2xl bg-[#050b14] border border-white/10 rounded-[3rem] p-10 space-y-8 relative overflow-hidden">
        {/* Poster Header */}
        <div className="text-center space-y-4 relative z-10">
          <div className="inline-block bg-indigo-600/20 px-4 py-1.5 rounded-full border border-indigo-500/30">
            <span className="text-indigo-400 text-[10px] font-black uppercase tracking-[0.3em]">Official Leaderboard</span>
          </div>
          <h1 className="text-5xl font-black text-white tracking-tighter italic underline decoration-indigo-600 decoration-8 underline-offset-4">{activity.name}</h1>
          <div className="flex justify-center gap-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">
            <span className="flex items-center gap-2"><Calendar size={12} className="text-indigo-500" /> {activity.date}</span>
            <span className="flex items-center gap-2"><MapPin size={12} className="text-indigo-500" /> {activity.location || 'CHAMPIONSHIP ARENA'}</span>
          </div>
        </div>

        {/* Project Rankings */}
        <div className="space-y-6">
          {projects.map(proj => {
            const ranks = getRankings(proj.id);
            if (ranks.length === 0) return null;
            return (
              <div key={proj.id} className="bg-white/5 border border-white/5 rounded-[2rem] p-6 space-y-4 hover:border-white/10 transition">
                <div className="flex justify-between items-center">
                  <h4 className="text-white font-black text-lg flex items-center gap-3">
                    <Target size={18} className="text-indigo-400" /> {proj.name}
                  </h4>
                  <span className="text-[9px] font-black text-slate-500 uppercase bg-black/40 px-3 py-1 rounded-full">{proj.type === 'time' ? '计时赛' : '计数赛'}</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {ranks.map((r, idx) => (
                    <div key={idx} className={`relative p-4 rounded-2xl flex flex-col items-center text-center gap-1 ${
                      idx === 0 ? 'bg-amber-400/10 border border-amber-400/20' : 
                      idx === 1 ? 'bg-slate-300/10 border border-slate-300/20' : 
                      'bg-amber-700/10 border border-amber-700/20'
                    }`}>
                      <div className={`absolute -top-3 -left-3 w-8 h-8 rounded-full flex items-center justify-center font-black text-xs ${
                        idx === 0 ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/50' : 
                        idx === 1 ? 'bg-slate-300 text-black shadow-lg shadow-slate-300/50' : 
                        'bg-amber-700 text-white shadow-lg shadow-amber-700/50'
                      }`}>
                        {idx + 1}
                      </div>
                      <span className="text-white font-bold text-sm truncate w-full">{r.name}</span>
                      <span className={`font-mono font-black text-lg ${
                        idx === 0 ? 'text-amber-400' : idx === 1 ? 'text-slate-300' : 'text-amber-700'
                      }`}>{r.score}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Poster Footer */}
        <div className="pt-10 border-t border-white/5 flex justify-between items-center">
          <div className="flex items-center gap-4">
             <Trophy size={32} className="text-indigo-600/50" />
             <div className="text-left">
               <p className="text-[8px] text-slate-600 font-black uppercase tracking-widest">Powered by</p>
               <p className="text-white font-black text-xs">GUINNESS INTEL PRO</p>
             </div>
          </div>
          <div className="text-right">
             <p className="text-slate-600 text-[8px] font-black uppercase tracking-widest">Final Certified Results</p>
             <p className="text-indigo-400 font-black text-[10px]">#TEAMWORK #VICTORY</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScorePoster;
