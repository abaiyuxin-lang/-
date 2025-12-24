
import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { Activity, Team, Project, Record } from '../types';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell, AreaChart, Area, CartesianGrid } from 'recharts';
import { ArrowLeft, Trophy, Activity as ActivityIcon, Users, Clock, Zap } from 'lucide-react';
import { TEAM_COLORS } from '../constants';

interface Props {
  activityId: string;
  onBack: () => void;
}

const StudentView: React.FC<Props> = ({ activityId, onBack }) => {
  const [data, setData] = useState<{
    activity: Activity | null;
    teams: Team[];
    projects: Project[];
    records: Record[];
  }>({ activity: null, teams: [], projects: [], records: [] });

  const [activeProjectId, setActiveProjectId] = useState<string | 'all'>('all');

  useEffect(() => {
    const fetchData = async () => {
      const activities = await api.activities.list();
      const activity = activities.find(a => a.id === activityId) || null;
      if (activity) {
        const [p, t, r] = await Promise.all([
          api.projects.list(activityId),
          api.teams.list(activityId),
          api.records.list(activityId)
        ]);
        setData({ activity, projects: p, teams: t, records: r });
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [activityId]);

  const leaderboard = useMemo(() => {
    if (activeProjectId === 'all') {
      return data.teams.map(t => {
        const count = data.records.filter(r => r.teamId === t.id).length;
        return { name: t.name, score: count * 10, color: t.avatarColor, id: t.id };
      }).sort((a, b) => b.score - a.score);
    } else {
      const proj = data.projects.find(p => p.id === activeProjectId);
      return data.teams.map(t => {
        const tr = data.records.filter(r => r.teamId === t.id && r.projectId === activeProjectId);
        const best = tr.length > 0 ? (proj?.type === 'time' ? Math.min(...tr.map(x => x.value)) : Math.max(...tr.map(x => x.value))) : 0;
        return { name: t.name, score: best, color: t.avatarColor, id: t.id };
      }).sort((a, b) => {
        if (a.score === 0) return 1;
        if (b.score === 0) return -1;
        return proj?.type === 'time' ? a.score - b.score : b.score - a.score;
      });
    }
  }, [data, activeProjectId]);

  if (!data.activity) return <div className="p-20 text-center text-slate-500 animate-pulse">正在链接卫星数据流...</div>;

  return (
    <div className="min-h-screen bg-[#050b14] p-4 md:p-8 font-mono overflow-x-hidden">
      {/* Background Tech Effects */}
      <div className="fixed inset-0 pointer-events-none opacity-20">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:40px_40px]"></div>
      </div>

      <header className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 bg-slate-800 rounded-lg text-slate-400 hover:text-white transition">
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-widest uppercase">{data.activity.name} · 数据中心</h1>
            <div className="flex items-center gap-2 text-[10px] text-cyan-500 mt-1">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
              LIVE DATA STREAMING
            </div>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto max-w-full pb-2">
          <button 
            onClick={() => setActiveProjectId('all')}
            className={`px-4 py-2 rounded border transition min-w-max ${activeProjectId === 'all' ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400' : 'bg-slate-900 border-slate-700 text-slate-500'}`}
          >
            总排名
          </button>
          {data.projects.map(p => (
            <button 
              key={p.id}
              onClick={() => setActiveProjectId(p.id)}
              className={`px-4 py-2 rounded border transition min-w-max ${activeProjectId === p.id ? 'bg-purple-500/20 border-purple-500 text-purple-400' : 'bg-slate-900 border-slate-700 text-slate-500'}`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </header>

      <div className="grid lg:grid-cols-3 gap-8 relative z-10">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-slate-900/80 backdrop-blur border border-slate-800 p-6 rounded-2xl shadow-2xl">
          <div className="flex justify-between items-center mb-8">
             <h3 className="text-white font-bold flex items-center gap-2">
               <Zap className="text-yellow-500" size={18} />
               实时成绩分布
             </h3>
          </div>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leaderboard} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={12} width={100} axisLine={false} tickLine={false} />
                <Tooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                />
                <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={24}>
                  {leaderboard.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} fillOpacity={0.8} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Live Feed */}
        <div className="lg:col-span-1 bg-slate-950/50 border border-slate-800 rounded-2xl flex flex-col h-[524px]">
           <div className="p-4 border-b border-slate-800 flex justify-between items-center">
              <span className="text-xs font-bold text-slate-400 flex items-center gap-2">
                 <ActivityIcon size={14} className="text-cyan-500" /> 最新动态
              </span>
           </div>
           <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {data.records.slice().reverse().map(rec => {
                const team = data.teams.find(t => t.id === rec.teamId);
                const proj = data.projects.find(p => p.id === rec.projectId);
                return (
                  <div key={rec.id} className="bg-slate-900 border-l-2 border-slate-700 p-3 hover:border-cyan-500 transition group">
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-white font-bold group-hover:text-cyan-400 transition" style={{color: team?.avatarColor}}>{team?.name}</span>
                      <span className="text-[10px] text-slate-600">{new Date(rec.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <div className="text-xs text-slate-500 flex justify-between">
                      <span>[{proj?.name}]</span>
                      <span className="text-white font-mono">{rec.value} {proj?.type === 'time' ? 'SEC' : 'PTS'}</span>
                    </div>
                  </div>
                );
              })}
              {data.records.length === 0 && <div className="text-center py-20 text-slate-700 text-sm">等待信号接入...</div>}
           </div>
        </div>
      </div>
    </div>
  );
};

export default StudentView;
