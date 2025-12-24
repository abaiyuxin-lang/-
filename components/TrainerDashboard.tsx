import React, { useState, useEffect, useMemo } from 'react';
import { User, Activity, Project, Team, Record, AIData, Template } from '../types';
import { api } from '../services/api';
import { 
  Plus, LogOut, Trophy, Trash2, Edit3, Share2, ChevronLeft, RefreshCw, MapPin, Zap, Calendar, 
  X, Copy, Library, Database, Search, ArrowUpDown, UserCheck, Globe, Star, Info, FileSpreadsheet,
  Image as ImageIcon, Settings, Save, AlertCircle, AlertTriangle, Check, Loader2
} from 'lucide-react';
import { TEAM_COLORS, TEMPLATES, PRESET_PROJECTS } from '../constants';
import { analyzeActivityData } from '../services/gemini';
import ReportView from './ReportView';
import ScorePoster from './ScorePoster';

interface Props {
  user: User;
  onLogout: () => void;
  onStudentView: (id: string) => void;
}

// 自定义确认弹窗状态接口
interface ConfirmModalState {
  isOpen: boolean;
  title: string;
  message: React.ReactNode;
  isDangerous: boolean;
  onConfirm: () => Promise<void>;
}

const TrainerDashboard: React.FC<Props> = ({ user, onLogout, onStudentView }) => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [activeActivity, setActiveActivity] = useState<Activity | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [records, setRecords] = useState<Record[]>([]);
  const [globalRepo, setGlobalRepo] = useState<any[]>([]);
  const [userTemplates, setUserTemplates] = useState<Template[]>([]);
  
  const [tab, setTab] = useState<'scoring' | 'config'>('scoring');
  const [sortBy, setSortBy] = useState<'date' | 'name'>('date');
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showProjectRepo, setShowProjectRepo] = useState(false);
  const [showRepoAddForm, setShowRepoAddForm] = useState(false);
  
  const [editingRecord, setEditingRecord] = useState<Record | null>(null);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editingActivityInfo, setEditingActivityInfo] = useState<Activity | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showPoster, setShowPoster] = useState(false);
  const [aiReport, setAiReport] = useState<AIData | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // 确认弹窗状态
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState>({
    isOpen: false, title: '', message: '', isDangerous: false, onConfirm: async () => {}
  });
  const [isProcessing, setIsProcessing] = useState(false);

  const [joinId, setJoinId] = useState('');
  const [activityForm, setActivityForm] = useState({
    name: '', theme: '', location: '', date: new Date().toISOString().split('T')[0], templateId: ''
  });
  const [newRec, setNewRec] = useState({ projectId: '', teamId: '', value: '', trainer: user.username });
  const [newRepoItem, setNewRepoItem] = useState({ name: '', type: 'count', difficulty: 3, rules: '' });

  useEffect(() => { loadActivities(); loadTemplates(); }, []);
  useEffect(() => { if (activeActivity) loadDetails(activeActivity.id); }, [activeActivity]);
  useEffect(() => { if (showProjectRepo) loadGlobalRepo(); }, [showProjectRepo]);

  const loadActivities = async () => {
    try {
      const list = await api.activities.list(user.username);
      setActivities(list);
    } catch (e) { console.error(e); }
  };

  const loadTemplates = async () => {
    try {
      const list = await api.templates.list(user.username);
      setUserTemplates(list);
    } catch (e) { console.error(e); }
  };

  const loadDetails = async (id: string) => {
    try {
      const [p, t, r] = await Promise.all([
        api.projects.list(id),
        api.teams.list(id),
        api.records.list(id)
      ]);
      setProjects(p);
      setTeams(t);
      setRecords(r);
    } catch (e) { console.error(e); }
  };

  const loadGlobalRepo = async () => {
    const list = await api.projects.listGlobal();
    setGlobalRepo(list);
  };

  const sortedActivities = useMemo(() => {
    return [...activities].sort((a, b) => {
      if (sortBy === 'date') return new Date(b.date).getTime() - new Date(a.date).getTime();
      return a.name.localeCompare(b.name);
    });
  }, [activities, sortBy]);

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.activities.create({ ...activityForm, owner: user.username });
    
    if (activityForm.templateId) {
      const selectedTpl = userTemplates.find(t => t.id === activityForm.templateId);
      if (selectedTpl) {
        for (const p of selectedTpl.projects) {
          await api.projects.add({ activityId: res.activity.id, ...p, description: p.description || '' } as any);
        }
      }
      const colors = TEAM_COLORS;
      ["红队", "蓝队", "黄队", "绿队"].forEach((n, i) => api.teams.add({ activityId: res.activity.id, name: n, avatarColor: colors[i] }));
    }
    
    setShowCreateModal(false);
    loadActivities();
  };

  // 触发活动删除确认
  const promptDeleteActivity = (e: React.MouseEvent, act: Activity) => {
    e.stopPropagation(); // 关键：阻止进入详情页
    setConfirmModal({
      isOpen: true,
      title: '删除活动确认',
      isDangerous: true,
      message: (
        <div className="space-y-3 text-sm text-slate-300">
          <p>您确定要彻底删除活动 <strong className="text-white">【{act.name}】</strong> 吗？</p>
          <div className="bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl space-y-1">
            <p className="text-rose-400 font-bold flex items-center gap-2"><AlertTriangle size={14}/> 警告：此操作不可恢复</p>
            <ul className="list-disc list-inside text-xs text-rose-300/80 pl-1">
              <li>活动基础信息将被清除</li>
              <li>所有关联的战队分组将被解散</li>
              <li>所有项目的比赛成绩将永久丢失</li>
            </ul>
          </div>
        </div>
      ),
      onConfirm: async () => {
        await api.activities.delete(act.id);
        if (activeActivity?.id === act.id) setActiveActivity(null);
        await loadActivities();
      }
    });
  };

  // 触发成绩删除确认
  const promptDeleteRecord = (e: React.MouseEvent, rec: Record) => {
    e.stopPropagation(); // 关键：阻止冒泡
    const teamName = teams.find(t => t.id === rec.teamId)?.name || '未知战队';
    const projectName = projects.find(p => p.id === rec.projectId)?.name || '未知项目';

    setConfirmModal({
      isOpen: true,
      title: '撤销成绩记录',
      isDangerous: true,
      message: (
        <div className="text-slate-300 text-sm">
          <p className="mb-2">您正在尝试删除一条成绩记录：</p>
          <div className="bg-slate-800 p-3 rounded-xl border border-white/5 space-y-1 mb-2 font-mono">
            <div className="flex justify-between"><span>战队:</span> <span className="text-white">{teamName}</span></div>
            <div className="flex justify-between"><span>项目:</span> <span className="text-white">{projectName}</span></div>
            <div className="flex justify-between"><span>分值:</span> <span className="text-indigo-400 font-bold">{rec.value}</span></div>
          </div>
          <p className="text-xs text-slate-500">删除后该成绩将不再计入总分和排名。</p>
        </div>
      ),
      onConfirm: async () => {
        await api.records.delete(rec.id);
        if (activeActivity) await loadDetails(activeActivity.id);
      }
    });
  };

  // 执行确认操作
  const handleConfirmAction = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      await confirmModal.onConfirm();
      setConfirmModal(prev => ({ ...prev, isOpen: false }));
    } catch (err) {
      console.error(err);
      alert('操作失败，请重试');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveAsTemplate = async () => {
    if (!activeActivity || projects.length === 0) return;
    const name = prompt('请输入模板名称:', `${activeActivity.name}-模板`);
    if (!name) return;

    const tplProjects = projects.map(({ name, type, difficulty, rules, description }) => ({
      name, type, difficulty, rules, description
    }));

    await api.templates.add({
      name,
      description: activeActivity.theme || '自定义模板',
      projects: tplProjects,
      owner: user.username
    });
    alert('模板已存入资源库');
    loadTemplates();
  };

  const handleUpdateActivity = async () => {
    if (!editingActivityInfo) return;
    await api.activities.update(editingActivityInfo.id, editingActivityInfo);
    setActiveActivity(editingActivityInfo);
    setEditingActivityInfo(null);
    loadActivities();
  };

  const handleUpdateTeam = async () => {
    if (!editingTeam) return;
    await api.teams.update(editingTeam.id, editingTeam);
    setEditingTeam(null);
    loadDetails(activeActivity!.id);
  };

  const handleUpdateProject = async () => {
    if (!editingProject) return;
    await api.projects.update(editingProject.id, editingProject);
    setEditingProject(null);
    loadDetails(activeActivity!.id);
  };

  const handleAddRepoItem = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.projects.addToGlobal(newRepoItem);
    setNewRepoItem({ name: '', type: 'count', difficulty: 3, rules: '' });
    setShowRepoAddForm(false);
    loadGlobalRepo();
  };

  const handleJoinActivity = async () => {
    try {
      await api.activities.join(joinId, user.username);
      setShowJoinModal(false);
      loadActivities();
    } catch (e: any) { alert(e.message); }
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeActivity || !newRec.projectId || !newRec.teamId) return;
    await api.records.add({ ...newRec, activityId: activeActivity.id, value: parseFloat(newRec.value), timestamp: Date.now() });
    setNewRec({ ...newRec, value: '' });
    loadDetails(activeActivity.id);
  };

  const handleUpdateRecord = async () => {
    if (!editingRecord) return;
    await api.records.update(editingRecord.id, editingRecord);
    setEditingRecord(null);
    loadDetails(activeActivity!.id);
  };

  const syncToGlobalRepo = async (proj: Project) => {
    const res = await api.projects.addToGlobal({ name: proj.name, type: proj.type, difficulty: proj.difficulty, rules: proj.rules });
    alert(res.success ? '项目已同步至全局仓库' : res.message);
    loadGlobalRepo();
  };

  const runAIAnalysis = async () => {
    setIsAnalyzing(true);
    const data = await analyzeActivityData(teams, projects, records);
    if (data) { setAiReport(data); setShowReport(true); } else { alert('分析生成失败，请检查数据完整性'); }
    setIsAnalyzing(false);
  };

  const getShareUrl = () => {
    if (!activeActivity) return '';
    const base = window.location.href.split('?')[0];
    return `${base}?act=${activeActivity.id}`;
  };

  if (showReport && activeActivity && aiReport) {
    return <ReportView activity={activeActivity} projects={projects} teams={teams} records={records} aiData={aiReport} onClose={() => setShowReport(false)} />;
  }

  return (
    <div className="min-h-screen bg-[#0b1120] flex flex-col text-slate-200 font-sans">
      <header className="bg-slate-800/80 backdrop-blur-xl border-b border-white/5 px-6 py-4 flex justify-between items-center sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-500/20">
            <Trophy className="text-white" size={20} />
          </div>
          <div>
            <h1 className="text-white font-bold text-lg tracking-tight">智管家 (Pro)</h1>
            <p className="text-[9px] text-slate-400 uppercase tracking-widest font-black">Trainer Console</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-slate-400 font-medium">你好, <b className="text-indigo-400">{user.username}</b></span>
          <button onClick={onLogout} className="text-slate-400 hover:text-white flex items-center gap-2 text-sm transition font-medium">
            <LogOut size={16} /> 退出
          </button>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8 relative">
        {!activeActivity ? (
          <div className="animate-fade-in">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
              <h2 className="text-3xl font-black text-white tracking-tight">团建项目管理</h2>
              <div className="flex gap-3">
                <button onClick={() => setSortBy(sortBy === 'date' ? 'name' : 'date')} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-5 py-3 rounded-2xl flex items-center gap-2 transition border border-white/5">
                  <ArrowUpDown size={18} /> {sortBy === 'date' ? '时间排序' : '字母排序'}
                </button>
                <button onClick={() => setShowJoinModal(true)} className="bg-slate-800 hover:bg-slate-700 text-white px-5 py-3 rounded-2xl flex items-center gap-2 transition border border-white/5">
                  <Search size={18} /> 加入活动
                </button>
                <button onClick={() => setShowCreateModal(true)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-xl shadow-indigo-600/30 transition transform active:scale-95">
                  <Plus size={20} /> 创建活动
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {sortedActivities.map(act => (
                <div key={act.id} onClick={() => setActiveActivity(act)} className="bg-slate-800/40 border border-white/10 p-6 rounded-[2.5rem] cursor-pointer hover:border-indigo-500/50 hover:bg-slate-800/80 group transition-all relative overflow-hidden flex flex-col h-full shadow-lg hover:shadow-2xl">
                  <div className="flex justify-between items-start mb-4 relative z-10">
                    <span className="bg-indigo-500/10 text-indigo-400 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tighter">{act.id}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500 font-bold">{act.owner === user.username ? '我的创建' : '协作加入'}</span>
                      {act.owner === user.username && (
                        <button 
                          onClick={(e) => promptDeleteActivity(e, act)} 
                          className="p-2 bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white rounded-xl transition-all duration-200 border border-rose-500/20 hover:shadow-lg hover:shadow-rose-500/30"
                          title="删除活动"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="text-xl font-bold text-white group-hover:text-indigo-400 transition mb-2">{act.name}</h3>
                  <p className="text-slate-400 text-sm line-clamp-2 mb-6">{act.theme || '暂无活动描述'}</p>
                  <div className="mt-auto pt-6 border-t border-white/5 flex justify-between items-center text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                    <span className="flex items-center gap-1.5"><MapPin size={12} className="text-indigo-400" /> {act.location || '线上'}</span>
                    <span className="flex items-center gap-1.5"><Calendar size={12} className="text-indigo-400" /> {act.date}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="animate-fade-in space-y-8">
            <div className="flex flex-col md:flex-row justify-between gap-6 items-start md:items-center">
              <div className="flex items-center gap-5">
                <button onClick={() => setActiveActivity(null)} className="p-3 bg-slate-800 hover:bg-slate-700 rounded-2xl text-slate-400 transition shadow-lg border border-white/5">
                  <ChevronLeft size={24} />
                </button>
                <div className="flex items-center gap-4">
                  <div>
                    <h2 className="text-3xl font-black text-white tracking-tight">{activeActivity.name}</h2>
                    <p className="text-indigo-400 text-xs font-bold uppercase tracking-widest mt-1 flex items-center gap-2">
                      <Database size={12}/> ID: {activeActivity.id}
                    </p>
                  </div>
                  <button onClick={() => setEditingActivityInfo(activeActivity)} className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-lg transition" title="编辑活动信息">
                    <Edit3 size={18} />
                  </button>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowPoster(true)} className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-2xl text-sm font-bold flex items-center gap-2 transition shadow-lg shadow-emerald-600/20">
                  <ImageIcon size={18} /> 成绩海报导出
                </button>
                <button onClick={() => setShowShareModal(true)} className="bg-slate-800 border border-white/5 hover:border-indigo-500/30 text-white px-6 py-3 rounded-2xl text-sm font-bold flex items-center gap-2 transition shadow-lg">
                  <Share2 size={18} /> 分享看板
                </button>
                <button onClick={runAIAnalysis} disabled={isAnalyzing} className="bg-gradient-to-br from-indigo-900 to-slate-900 border border-white/10 hover:border-indigo-400/50 text-white px-6 py-3 rounded-2xl text-sm font-black flex items-center gap-2 shadow-2xl transition transform active:scale-95">
                  {isAnalyzing ? <RefreshCw className="animate-spin text-indigo-400" size={18} /> : <Zap size={18} className="text-indigo-400" />}
                  深度分析报告
                </button>
              </div>
            </div>

            <div className="flex gap-1.5 bg-slate-800/40 p-1.5 rounded-2xl w-fit border border-white/5 backdrop-blur-sm">
              <button onClick={() => setTab('scoring')} className={`px-8 py-3 rounded-xl text-sm font-black transition-all ${tab === 'scoring' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}>成绩录入</button>
              <button onClick={() => setTab('config')} className={`px-8 py-3 rounded-xl text-sm font-black transition-all ${tab === 'config' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}>活动配置</button>
            </div>

            {tab === 'scoring' ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                  <div className="bg-slate-800/40 border border-white/5 p-8 rounded-[2.5rem] shadow-2xl backdrop-blur-md">
                    <h3 className="text-white font-black text-lg mb-8 flex items-center gap-3">
                       <UserCheck size={20} className="text-indigo-400" /> 成绩录入端
                    </h3>
                    <form onSubmit={handleCreateRecord} className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">判分人/端口</label>
                        <input required className="w-full bg-slate-900 border border-white/10 rounded-2xl p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500/50 transition" value={newRec.trainer} onChange={e => setNewRec({...newRec, trainer: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">挑战项目</label>
                        <select required value={newRec.projectId} onChange={e => setNewRec({...newRec, projectId: e.target.value})} className="w-full bg-slate-900 border border-white/10 rounded-2xl p-4 text-white outline-none cursor-pointer">
                          <option value="">点击选择项目</option>
                          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">参与队伍</label>
                        <select required value={newRec.teamId} onChange={e => setNewRec({...newRec, teamId: e.target.value})} className="w-full bg-slate-900 border border-white/10 rounded-2xl p-4 text-white outline-none cursor-pointer">
                          <option value="">点击选择队伍</option>
                          {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">录入分值</label>
                        <input type="number" step="0.01" required placeholder="0.00" className="w-full bg-slate-900 border border-white/10 rounded-2xl p-5 text-white font-mono text-4xl text-center focus:ring-2 focus:ring-indigo-500/50 transition" value={newRec.value} onChange={e => setNewRec({...newRec, value: e.target.value})} />
                      </div>
                      <button className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-5 rounded-2xl transition shadow-xl shadow-indigo-600/30 transform active:scale-95">提交记录</button>
                    </form>
                  </div>
                </div>
                <div className="lg:col-span-2">
                   <div className="bg-slate-800/40 border border-white/5 rounded-[2.5rem] overflow-hidden shadow-2xl backdrop-blur-md h-full">
                    <div className="px-8 py-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                      <h3 className="text-white font-black text-lg">最近录入</h3>
                      <span className="text-[10px] bg-slate-900 text-slate-500 px-4 py-1.5 rounded-full font-black uppercase tracking-widest">{records.length} 条记录</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-900/50 text-slate-500 uppercase text-[10px] font-black tracking-widest">
                          <tr>
                            <th className="px-8 py-5">战队</th>
                            <th className="px-8 py-5">项目</th>
                            <th className="px-8 py-5">分值</th>
                            <th className="px-8 py-5">判分人</th>
                            <th className="px-8 py-5 text-center">操作</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {records.slice().reverse().map(rec => (
                            <tr key={rec.id} className="hover:bg-indigo-500/5 transition group">
                              <td className="px-8 py-6 font-bold text-white">{teams.find(t => t.id === rec.teamId)?.name}</td>
                              <td className="px-8 py-6 text-slate-400">{projects.find(p => p.id === rec.projectId)?.name}</td>
                              <td className="px-8 py-6 font-mono text-indigo-400 text-lg font-black">{rec.value}</td>
                              <td className="px-8 py-6 text-slate-500 text-xs italic">{rec.trainer || 'System'}</td>
                              <td className="px-8 py-6">
                                <div className="flex justify-center gap-3">
                                  <button 
                                    onClick={() => setEditingRecord(rec)} 
                                    className="p-2 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-600 hover:text-white rounded-lg transition border border-indigo-500/20"
                                    title="修改"
                                  >
                                    <Edit3 size={16} />
                                  </button>
                                  <button 
                                    onClick={(e) => promptDeleteRecord(e, rec)} 
                                    className="p-2 bg-rose-500/10 text-rose-400 hover:bg-rose-600 hover:text-white rounded-lg transition border border-rose-500/20"
                                    title="删除"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {records.length === 0 && (
                            <tr><td colSpan={5} className="px-8 py-24 text-center text-slate-600 font-bold italic uppercase tracking-widest">等待第一条记录接入...</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Team Config */}
                <div className="bg-slate-800/40 border border-white/5 p-8 rounded-[2.5rem] shadow-2xl backdrop-blur-md">
                   <div className="flex justify-between items-center mb-8">
                    <h3 className="text-white font-black text-2xl flex items-center gap-4">战队配置</h3>
                    <button onClick={() => api.teams.add({ activityId: activeActivity.id, name: `新战队 ${teams.length + 1}`, avatarColor: TEAM_COLORS[teams.length % TEAM_COLORS.length] }).then(() => loadDetails(activeActivity.id))} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-xs font-black shadow-lg shadow-indigo-600/20"><Plus size={16} /></button>
                  </div>
                  <div className="grid gap-4">
                    {teams.map(t => (
                      <div key={t.id} className="bg-slate-900/40 p-4 rounded-2xl flex justify-between items-center border border-white/5 hover:border-indigo-500/30 transition">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white" style={{backgroundColor: t.avatarColor}}>{t.name.charAt(0)}</div>
                          <span className="font-bold">{t.name}</span>
                        </div>
                        <div className="flex gap-1">
                          <button onClick={() => setEditingTeam(t)} className="p-2.5 bg-slate-800/50 hover:bg-indigo-600/20 text-indigo-400 rounded-xl transition"><Edit3 size={16}/></button>
                          <button onClick={() => api.teams.delete(t.id).then(() => loadDetails(activeActivity.id))} className="p-2.5 bg-slate-800/50 hover:bg-rose-600/20 text-rose-400 rounded-xl transition"><Trash2 size={16}/></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Project Config */}
                <div className="bg-slate-800/40 border border-white/5 p-8 rounded-[2.5rem] shadow-2xl backdrop-blur-md">
                   <div className="flex justify-between items-center mb-8">
                    <h3 className="text-white font-black text-2xl">挑战项目</h3>
                    <div className="flex gap-2">
                      <button onClick={handleSaveAsTemplate} title="将当前项目组合存为模板" className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition shadow-lg"><Save size={16}/> 存为模板</button>
                      <button onClick={() => setShowProjectRepo(true)} className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition"><Library size={16}/> 仓库</button>
                      <button onClick={() => api.projects.add({ activityId: activeActivity.id, name: `新项目`, type: 'count', difficulty: 3, rules: '', description: '' }).then(() => loadDetails(activeActivity.id))} className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-xs font-black shadow-lg shadow-indigo-600/20 transition"><Plus size={16} /></button>
                    </div>
                  </div>
                  <div className="space-y-4">
                    {projects.map(p => (
                      <div key={p.id} className="bg-slate-900/40 p-5 rounded-3xl border border-white/5 group hover:border-indigo-500/30 transition">
                        <div className="flex justify-between items-center">
                          <div>
                            <div className="font-black text-white">{p.name}</div>
                            <div className="text-[9px] text-slate-500 font-black uppercase mt-1">ID: {p.id} · LV.{p.difficulty} · {p.type === 'time' ? '计时' : '计数'}</div>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => syncToGlobalRepo(p)} title="同步到全局仓库" className="p-2.5 bg-slate-800/50 hover:bg-amber-600/20 text-amber-400 rounded-xl transition"><Globe size={16}/></button>
                            <button onClick={() => setEditingProject(p)} className="p-2.5 bg-slate-800/50 hover:bg-indigo-600/20 text-indigo-400 rounded-xl transition"><Edit3 size={16}/></button>
                            <button onClick={() => api.projects.delete(p.id).then(() => loadDetails(activeActivity.id))} className="p-2.5 bg-slate-800/50 hover:bg-rose-600/20 text-rose-400 rounded-xl transition"><Trash2 size={16}/></button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* 确认操作弹窗 (Replace native confirm) */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
           <div className="bg-slate-900 border border-white/10 w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-fade-in-up">
              <div className="flex items-center gap-3 mb-4">
                <div className={`p-3 rounded-full ${confirmModal.isDangerous ? 'bg-rose-500/20 text-rose-500' : 'bg-indigo-500/20 text-indigo-500'}`}>
                  {confirmModal.isDangerous ? <AlertCircle size={24} /> : <Info size={24} />}
                </div>
                <h3 className="text-xl font-bold text-white">{confirmModal.title}</h3>
              </div>
              <div className="mb-8 pl-1">
                 {confirmModal.message}
              </div>
              <div className="flex gap-3">
                 <button 
                    onClick={() => setConfirmModal(prev => ({...prev, isOpen: false}))} 
                    className="flex-1 py-3.5 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold text-slate-400 transition"
                  >
                    取消
                 </button>
                 <button 
                    onClick={handleConfirmAction}
                    disabled={isProcessing}
                    className={`flex-1 py-3.5 rounded-xl font-bold text-white shadow-lg flex items-center justify-center gap-2 transition ${confirmModal.isDangerous ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/20' : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/20'}`}
                  >
                    {isProcessing ? <Loader2 className="animate-spin" size={18}/> : <Check size={18}/>}
                    {isProcessing ? '处理中...' : '确认执行'}
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* Activity Edit Modal */}
      {editingActivityInfo && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[60] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 w-full max-w-lg rounded-[2.5rem] p-8 space-y-8 animate-fade-in-up">
            <h3 className="text-2xl font-black text-white">修改活动信息</h3>
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">活动名称</label>
                <input className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500/50" value={editingActivityInfo.name} onChange={e => setEditingActivityInfo({...editingActivityInfo, name: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">活动日期</label>
                  <input type="date" className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500/50" value={editingActivityInfo.date} onChange={e => setEditingActivityInfo({...editingActivityInfo, date: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">地点</label>
                  <input className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500/50" value={editingActivityInfo.location} onChange={e => setEditingActivityInfo({...editingActivityInfo, location: e.target.value})} />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">活动说明/主题</label>
                <textarea rows={3} className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none" value={editingActivityInfo.theme} onChange={e => setEditingActivityInfo({...editingActivityInfo, theme: e.target.value})} />
              </div>
            </div>
            <div className="flex gap-4">
              <button onClick={() => setEditingActivityInfo(null)} className="flex-1 py-4 bg-slate-800 rounded-2xl font-black text-slate-400">取消</button>
              <button onClick={handleUpdateActivity} className="flex-[1.5] py-4 bg-indigo-600 rounded-2xl font-black text-white">更新信息</button>
            </div>
          </div>
        </div>
      )}

      {/* Show Poster */}
      {showPoster && activeActivity && (
        <ScorePoster 
          activity={activeActivity}
          projects={projects}
          teams={teams}
          records={records}
          onClose={() => setShowPoster(false)}
        />
      )}

      {/* Create Activity Modal with Template Library */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[60] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-white/10 w-full max-w-4xl rounded-[2.5rem] overflow-hidden shadow-2xl my-8">
            <div className="p-8 border-b border-white/5 flex justify-between items-center bg-slate-900/50 sticky top-0 z-10 backdrop-blur">
              <h3 className="text-2xl font-black text-white">策划新活动</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-500 hover:text-white"><X size={24}/></button>
            </div>
            <form onSubmit={handleCreateActivity} className="p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-6">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-500 pl-1 uppercase tracking-widest">活动名称</label>
                    <input required placeholder="例如：2024 春季团建盛典" className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500/50" value={activityForm.name} onChange={e => setActivityForm({...activityForm, name: e.target.value})} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-500 pl-1 uppercase tracking-widest">日期</label>
                      <input type="date" className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none" value={activityForm.date} onChange={e => setActivityForm({...activityForm, date: e.target.value})} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-500 pl-1 uppercase tracking-widest">地点</label>
                      <input placeholder="会展中心" className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none" value={activityForm.location} onChange={e => setActivityForm({...activityForm, location: e.target.value})} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-500 pl-1 uppercase tracking-widest">活动详情/描述</label>
                    <textarea rows={3} placeholder="输入活动的主题、目标或特殊说明" className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none resize-none" value={activityForm.theme} onChange={e => setActivityForm({...activityForm, theme: e.target.value})} />
                  </div>
                </div>
                
                <div className="space-y-6">
                  <label className="text-[10px] font-black text-slate-500 pl-1 uppercase tracking-widest flex items-center gap-2">
                    <Library size={14} className="text-indigo-400"/> 方案模板库 (选择以一键生成项目)
                  </label>
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {userTemplates.map((t) => (
                      <div key={t.id} onClick={() => setActivityForm({...activityForm, templateId: t.id})} className={`p-5 rounded-[2rem] border transition relative overflow-hidden group ${activityForm.templateId === t.id ? 'bg-indigo-600 border-indigo-400 text-white shadow-xl shadow-indigo-600/30' : 'bg-slate-950/50 border-white/5 text-slate-400 hover:border-indigo-500/50 hover:bg-slate-800'}`}>
                        <div className="flex justify-between items-start">
                          <div className="font-black text-base">{t.name}</div>
                          {t.owner !== 'system' && (
                            <button onClick={(e) => {e.stopPropagation(); api.templates.delete(t.id).then(loadTemplates);}} className="text-rose-500 opacity-0 group-hover:opacity-100 p-1 hover:bg-rose-500/10 rounded-lg transition">
                              <Trash2 size={14}/>
                            </button>
                          )}
                        </div>
                        <p className={`text-xs mt-1 ${activityForm.templateId === t.id ? 'text-indigo-200' : 'text-slate-500'}`}>{t.description}</p>
                        <div className="mt-4 flex gap-2 flex-wrap">
                          {t.projects.slice(0, 3).map((p, pi) => (
                            <span key={pi} className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-widest ${activityForm.templateId === t.id ? 'bg-indigo-700/50 text-white' : 'bg-slate-900 text-slate-400'}`}>{p.name}</span>
                          ))}
                          {t.projects.length > 3 && <span className="text-[9px] font-bold">+{t.projects.length - 3}</span>}
                        </div>
                      </div>
                    ))}
                    <div onClick={() => setActivityForm({...activityForm, templateId: ''})} className={`p-5 rounded-[2rem] border cursor-pointer transition ${activityForm.templateId === '' ? 'bg-slate-700 border-slate-500 text-white' : 'bg-slate-950/50 border-white/5 text-slate-400'}`}>
                      <div className="font-black text-sm">自定义 (手动添加项目)</div>
                    </div>
                  </div>
                </div>
              </div>
              <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-500 py-6 rounded-3xl font-black text-xl text-white shadow-2xl shadow-indigo-600/40 transform transition active:scale-95">立即初始化活动</button>
            </form>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && activeActivity && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[60] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 w-full max-w-sm rounded-[2.5rem] p-10 flex flex-col items-center gap-8 shadow-2xl">
            <h3 className="text-2xl font-black text-white">大屏演示分享</h3>
            <div className="bg-white p-4 rounded-3xl overflow-hidden shadow-2xl">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(getShareUrl())}`} 
                alt="QR Code" 
                className="w-full h-auto block"
              />
            </div>
            <div className="w-full space-y-3">
              <div className="bg-slate-950/50 border border-white/5 rounded-xl p-3 truncate text-xs text-indigo-400 text-center select-all">
                {getShareUrl()}
              </div>
              <button 
                onClick={() => { 
                  navigator.clipboard.writeText(getShareUrl()); 
                  alert('分享链接已复制到剪贴板'); 
                }} 
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition"
              >
                <Copy size={18}/> 复制链接
              </button>
            </div>
            <button onClick={() => setShowShareModal(false)} className="text-slate-500 hover:text-white text-sm font-bold transition">返回控制台</button>
          </div>
        </div>
      )}

      {/* Team Edit Modal */}
      {editingTeam && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[60] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 w-full max-w-md rounded-[2.5rem] p-8 space-y-8 animate-fade-in-up">
            <h3 className="text-2xl font-black text-white">编辑战队资料</h3>
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">战队名称</label>
                <input className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500/50" value={editingTeam.name} onChange={e => setEditingTeam({...editingTeam, name: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">主题色</label>
                <div className="flex flex-wrap gap-3">
                  {TEAM_COLORS.map(c => (
                    <button key={c} onClick={() => setEditingTeam({...editingTeam, avatarColor: c})} className={`w-10 h-10 rounded-xl transition-all ${editingTeam.avatarColor === c ? 'ring-4 ring-white scale-110' : 'opacity-40 hover:opacity-100'}`} style={{backgroundColor: c}}></button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-4">
              <button onClick={() => setEditingTeam(null)} className="flex-1 py-4 bg-slate-800 rounded-2xl font-black text-slate-400">取消</button>
              <button onClick={handleUpdateTeam} className="flex-[1.5] py-4 bg-indigo-600 rounded-2xl font-black text-white">完成修改</button>
            </div>
          </div>
        </div>
      )}

      {/* Project Edit Modal */}
      {editingProject && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[60] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 w-full max-w-xl rounded-[2.5rem] p-8 space-y-8 animate-fade-in-up">
            <h3 className="text-2xl font-black text-white">调整项目规则</h3>
            <div className="grid grid-cols-2 gap-6">
              <div className="col-span-2 space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">项目名称</label>
                <input className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500/50" value={editingProject.name} onChange={e => setEditingProject({...editingProject, name: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">评分类型</label>
                <select className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none" value={editingProject.type} onChange={e => setEditingProject({...editingProject, type: e.target.value as any})}>
                  <option value="count">计数 (高分为优)</option>
                  <option value="time">计时 (低分为优)</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">难度系数</label>
                <div className="flex bg-slate-950 border border-white/10 rounded-2xl p-4 gap-4 justify-center">
                  {[1,2,3,4,5].map(n => (
                    <button key={n} onClick={() => setEditingProject({...editingProject, difficulty: n})} className={`${editingProject.difficulty >= n ? 'text-amber-400' : 'text-slate-700'} hover:scale-125 transition`}><Star size={20} fill={editingProject.difficulty >= n ? 'currentColor' : 'none'} /></button>
                  ))}
                </div>
              </div>
              <div className="col-span-2 space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">详细规则</label>
                <textarea rows={4} className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none" value={editingProject.rules} onChange={e => setEditingProject({...editingProject, rules: e.target.value})} />
              </div>
            </div>
            <div className="flex gap-4">
              <button onClick={() => setEditingProject(null)} className="flex-1 py-4 bg-slate-800 rounded-2xl font-black text-slate-400">放弃</button>
              <button onClick={handleUpdateProject} className="flex-[1.5] py-4 bg-indigo-600 rounded-2xl font-black text-white">更新配置</button>
            </div>
          </div>
        </div>
      )}

      {/* Record Edit Modal (New Added) */}
      {editingRecord && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[60] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 w-full max-w-lg rounded-[2.5rem] p-8 space-y-8 animate-fade-in-up shadow-2xl shadow-indigo-500/10">
            <h3 className="text-2xl font-black text-white flex items-center gap-3">
              <Edit3 size={24} className="text-indigo-500" />
              修正成绩记录
            </h3>
            <div className="space-y-6">
              <div className="space-y-2">
                 <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">归属战队</label>
                 <select 
                    className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500/50"
                    value={editingRecord.teamId}
                    onChange={e => setEditingRecord({...editingRecord, teamId: e.target.value})}
                 >
                   {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                 </select>
              </div>
              <div className="space-y-2">
                 <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">挑战项目</label>
                 <select 
                    className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500/50"
                    value={editingRecord.projectId}
                    onChange={e => setEditingRecord({...editingRecord, projectId: e.target.value})}
                 >
                   {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                 </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">修正分值</label>
                <input 
                  type="number" 
                  step="0.01"
                  className="w-full bg-slate-950 border border-white/10 rounded-2xl p-4 text-white outline-none focus:ring-2 focus:ring-indigo-500/50 font-mono text-xl font-bold" 
                  value={editingRecord.value} 
                  onChange={e => setEditingRecord({...editingRecord, value: parseFloat(e.target.value) || 0})} 
                />
              </div>
            </div>
            <div className="flex gap-4">
              <button onClick={() => setEditingRecord(null)} className="flex-1 py-4 bg-slate-800 rounded-2xl font-black text-slate-400 hover:bg-slate-700 transition">取消</button>
              <button onClick={handleUpdateRecord} className="flex-[1.5] py-4 bg-indigo-600 rounded-2xl font-black text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/20 transition transform active:scale-95">确认修正</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainerDashboard;