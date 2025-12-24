
import React, { useState } from 'react';
import { Activity, Team, Project, Record, AIData } from '../types';
import { 
  Trophy, FileText, Zap, Users, ShieldCheck, TrendingUp, Download, X, 
  Target, Rocket, CheckCircle, BarChart3, PieChart as PieChartIcon, 
  Lightbulb, BrainCircuit, Quote, ChevronRight, Calendar, MapPin
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, Legend
} from 'recharts';

interface Props {
  activity: Activity;
  projects: Project[];
  teams: Team[];
  records: Record[];
  aiData: AIData;
  onClose: () => void;
}

const ReportView: React.FC<Props> = ({ activity, projects, teams, records, aiData, onClose }) => {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    const el = document.getElementById('report-dashboard');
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
      link.download = `分析报告-${activity.name}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Export failed:', err);
      alert('保存报告失败，请重试');
    } finally {
      setDownloading(false);
    }
  };

  const COLORS = ['#6366f1', '#06b6d4', '#f59e0b', '#ec4899', '#10b981', '#a855f7'];

  return (
    <div className="fixed inset-0 bg-[#050b14] z-[100] overflow-y-auto flex flex-col items-center">
      {/* Navbar */}
      <div className="w-full max-w-5xl p-6 flex justify-between items-center sticky top-0 bg-[#050b14]/80 backdrop-blur-xl z-[110] border-b border-white/5">
        <div className="flex items-center gap-4">
          <div className="bg-indigo-600/20 p-2 rounded-xl">
             <BrainCircuit className="text-indigo-400" size={24} />
          </div>
          <div>
            <h2 className="text-xl font-black text-white tracking-tight">AI 数据驾驶舱</h2>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Guinness Intel Dashboard</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleDownload}
            disabled={downloading}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2.5 rounded-2xl flex items-center gap-2 transition font-bold shadow-xl shadow-indigo-600/20"
          >
            {downloading ? '导出中...' : <><Download size={18}/> 导出全景快照</>}
          </button>
          <button onClick={onClose} className="p-2.5 bg-slate-900 border border-white/10 rounded-2xl text-slate-400 hover:text-white transition">
            <X size={24}/>
          </button>
        </div>
      </div>

      <div id="report-dashboard" className="w-full max-w-5xl bg-[#050b14] p-8 my-8 space-y-10 font-sans">
        
        {/* Header Section */}
        <div className="bg-gradient-to-br from-indigo-600/20 to-transparent p-10 rounded-[3rem] border border-white/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <Rocket size={120} />
          </div>
          <div className="relative z-10 text-center md:text-left space-y-4">
            <h1 className="text-5xl font-black text-white tracking-tighter italic">《{activity.name}》</h1>
            <div className="flex flex-wrap justify-center md:justify-start gap-4">
               <span className="bg-white/5 border border-white/10 px-4 py-2 rounded-xl text-xs font-bold text-slate-400 flex items-center gap-2">
                 <Calendar size={14} className="text-indigo-400" /> {activity.date}
               </span>
               <span className="bg-white/5 border border-white/10 px-4 py-2 rounded-xl text-xs font-bold text-slate-400 flex items-center gap-2">
                 <MapPin size={14} className="text-indigo-400" /> {activity.location || '官方场地'}
               </span>
            </div>
          </div>
        </div>

        {/* Hero Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { label: '参与团队数', val: aiData.overview.totalTeams, icon: Users, color: 'text-indigo-400', bg: 'bg-indigo-400/10' },
            { label: '项目完成率', val: `${aiData.overview.participationRate}%`, icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
            { label: '总记录数', val: aiData.overview.totalRecords, icon: BarChart3, color: 'text-amber-400', bg: 'bg-amber-400/10' },
            { label: '活跃项目', val: aiData.overview.activeProjects, icon: Target, color: 'text-rose-400', bg: 'bg-rose-400/10' },
          ].map((stat, i) => (
            <div key={i} className="bg-slate-900/40 border border-white/5 p-8 rounded-[2.5rem] flex flex-col items-center text-center group hover:border-white/10 transition shadow-2xl">
              <div className={`${stat.bg} ${stat.color} p-4 rounded-2xl mb-4 group-hover:scale-110 transition`}>
                <stat.icon size={28} />
              </div>
              <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-1">{stat.label}</p>
              <p className="text-4xl font-black text-white font-mono italic tracking-tighter">{stat.val}</p>
            </div>
          ))}
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-slate-900/40 border border-white/5 p-8 rounded-[3rem] shadow-2xl">
            <h3 className="text-white font-black text-lg mb-8 flex items-center gap-3">
               <TrendingUp size={20} className="text-indigo-400" /> 各项目平均完成走势
            </h3>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={aiData.charts.trendData}>
                  <defs>
                    <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '12px', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorVal)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-white/5 p-8 rounded-[3rem] shadow-2xl">
            <h3 className="text-white font-black text-lg mb-8 flex items-center gap-3">
               <PieChartIcon size={20} className="text-indigo-400" /> 项目参与度分布
            </h3>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={aiData.charts.distributionData}
                    cx="50%" cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {aiData.charts.distributionData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Leaderboard Chart */}
        <div className="bg-slate-900/40 border border-white/5 p-8 rounded-[3rem] shadow-2xl">
          <h3 className="text-white font-black text-lg mb-8 flex items-center gap-3">
             <Trophy size={20} className="text-amber-400" /> 团队综合排名
          </h3>
          <div className="h-[400px]">
             <ResponsiveContainer width="100%" height="100%">
               <BarChart data={aiData.charts.teamComparison} layout="vertical">
                 <XAxis type="number" hide />
                 <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={12} width={100} axisLine={false} tickLine={false} />
                 <Tooltip />
                 <Bar dataKey="score" radius={[0, 10, 10, 0]} barSize={30}>
                   {aiData.charts.teamComparison.map((entry, index) => (
                     <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                   ))}
                 </Bar>
               </BarChart>
             </ResponsiveContainer>
          </div>
        </div>

        {/* AI Depth Analysis */}
        <div className="space-y-8">
           <div className="flex items-center gap-4 mb-4">
              <div className="bg-indigo-600 p-3 rounded-2xl shadow-xl shadow-indigo-600/30">
                 <BrainCircuit className="text-white" size={24} />
              </div>
              <h2 className="text-3xl font-black text-white italic tracking-tight">AI 团队洞察与发展建议</h2>
           </div>

           <div className="grid gap-6">
             {aiData.depthInsights.map((insight, idx) => (
               <div key={idx} className="bg-slate-900 border border-white/5 p-8 rounded-[2.5rem] relative overflow-hidden group hover:border-indigo-500/30 transition shadow-2xl">
                  <div className="absolute top-0 right-0 p-6 text-indigo-500/10 group-hover:scale-150 transition">
                    <Lightbulb size={64} />
                  </div>
                  <div className="flex items-center gap-3 mb-4">
                     <span className="text-amber-400"><Zap size={20} fill="currentColor" /></span>
                     <h4 className="text-xl font-black text-white italic tracking-tight underline decoration-indigo-500 decoration-4 underline-offset-8">深度洞察 {idx + 1}: {insight.title}</h4>
                  </div>
                  <p className="text-slate-400 leading-relaxed text-sm font-medium pr-10">{insight.content}</p>
               </div>
             ))}
           </div>
        </div>
      </div>
    </div>
  );
};

export default ReportView;
