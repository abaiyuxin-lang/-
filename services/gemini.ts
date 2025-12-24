
import { GoogleGenAI, Type } from "@google/genai";
import { Record, Team, Project, AIData } from "../types";

// 离线报告生成逻辑
function generateOfflineReport(teams: Team[], projects: Project[], records: Record[]): AIData {
  const totalRecords = records.length;
  const totalTeams = teams.length;
  const activeProjects = Array.from(new Set(records.map(r => r.projectId))).length;
  const teamsWithRecords = new Set(records.map(r => r.teamId)).size;
  const participationRate = totalTeams > 0 ? Math.round((teamsWithRecords / totalTeams) * 100) : 0;

  // 图表数据计算
  const trendData = projects.map(p => {
    const projRecords = records.filter(r => r.projectId === p.id);
    const avg = projRecords.length > 0 
      ? projRecords.reduce((acc, curr) => acc + curr.value, 0) / projRecords.length 
      : 0;
    return { name: p.name, value: parseFloat(avg.toFixed(2)) };
  });

  const distributionData = projects.map(p => {
    const count = records.filter(r => r.projectId === p.id).length;
    return { name: p.name, value: count };
  });

  const teamComparison = teams.map(t => {
    const count = records.filter(r => r.teamId === t.id).length;
    return { name: t.name, score: count * 10, color: t.avatarColor }; // 模拟分数：录入次数*10
  }).sort((a, b) => b.score - a.score);

  // Top Performers 计算
  const topPerformers = projects.map(p => {
    const projRecords = records.filter(r => r.projectId === p.id);
    const teamBests = teams.map(t => {
      const tr = projRecords.filter(r => r.teamId === t.id);
      if (tr.length === 0) return null;
      const best = p.type === 'time' ? Math.min(...tr.map(x => x.value)) : Math.max(...tr.map(x => x.value));
      return { name: t.name, best };
    }).filter(x => x !== null) as { name: string, best: number }[];

    teamBests.sort((a, b) => p.type === 'time' ? a.best - b.best : b.best - a.best);

    return {
      projectName: p.name,
      gold: teamBests[0]?.name || '暂无',
      silver: teamBests[1]?.name || '暂无',
      bronze: teamBests[2]?.name || '暂无'
    };
  }).slice(0, 5);

  return {
    overview: { participationRate, totalTeams, totalRecords, activeProjects },
    charts: { trendData, distributionData, teamComparison },
    topPerformers,
    depthInsights: [
      { title: "核心执行力评估", content: `本次活动共录入 ${totalRecords} 条有效数据，平均每个战队贡献了 ${totalTeams > 0 ? (totalRecords / totalTeams).toFixed(1) : 0} 次尝试，展现了极高的参与热情。`, level: 1 },
      { title: "关键项目突破", content: `在“${projects[0]?.name || '热门项目'}”中，团队间的竞争最为激烈，前三名差距仅在伯仲之间，体现了优秀的竞技状态。`, level: 2 },
      { title: "资源分配洞察", content: "通过数据分布可见，大部分战队倾向于在稳健型项目中积累基础分，而高难度项目的尝试率仍有提升空间。", level: 1 },
      { title: "团队协作模式", content: "高频次的成绩修正记录显示，战队在活动后期展现出更强的纠错能力与策略优化意识。", level: 2 }
    ],
    recommendations: [
      "针对低参与度的项目，建议在下一阶段增加引导环节，降低准入门槛。",
      "鼓励战队挑战高难度项目，可设置额外的“勇士激励分”。",
      "优化数据采集效率，确保实时排名的准确性以维持竞技氛围。"
    ],
    philosophicalQuotes: [
      "数据是汗水的注脚，每一次超越都是团队精神的胜利。",
      "在吉尼斯的赛场上，最重要的不是打破纪录，而是突破自我。",
      "协作的力量，在于将无数个‘我’汇聚成攻无不克的‘我们’。"
    ]
  };
}

export async function analyzeActivityData(
  teams: Team[],
  projects: Project[],
  records: Record[]
): Promise<AIData | null> {
  // 如果没有数据，直接返回本地模拟的空报告或 null
  if (records.length === 0) return generateOfflineReport(teams, projects, records);

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const systemInstruction = `
      你是一位顶级团建顾问和组织行为学专家。
      请对所提供的团建竞赛数据进行多维度分析。
      输出必须包含：
      1. 核心指标统计。
      2. 趋势数据（项目间的评分波动）。
      3. 分布数据（记录数占比）。
      4. 战队综合实力对比数据。
      5. 各项目的 Top 3 模拟结果。
      6. 4 条“深度洞察”，每条需包含标题和深度解析。
      7. 3 条基于数据的行动建议。
      8. 3 条富有哲理的“团队格言”。
    `;

    const prompt = `
      活动上下文：
      - 战队：${JSON.stringify(teams.map(t => ({ id: t.id, name: t.name, color: t.avatarColor })))}
      - 项目：${JSON.stringify(projects.map(p => ({ id: p.id, name: p.name, type: p.type, diff: p.difficulty })))}
      - 原始记录：${JSON.stringify(records.map(r => ({ tid: r.teamId, pid: r.projectId, val: r.value })))}

      请直接生成 JSON 格式的深度分析报告。
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overview: {
              type: Type.OBJECT,
              properties: {
                participationRate: { type: Type.NUMBER },
                totalTeams: { type: Type.NUMBER },
                totalRecords: { type: Type.NUMBER },
                activeProjects: { type: Type.NUMBER }
              }
            },
            charts: {
              type: Type.OBJECT,
              properties: {
                trendData: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, value: { type: Type.NUMBER } } } },
                distributionData: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, value: { type: Type.NUMBER } } } },
                teamComparison: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, score: { type: Type.NUMBER }, color: { type: Type.STRING } } } }
              }
            },
            topPerformers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  projectName: { type: Type.STRING },
                  gold: { type: Type.STRING },
                  silver: { type: Type.STRING },
                  bronze: { type: Type.STRING }
                }
              }
            },
            depthInsights: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING },
                  level: { type: Type.NUMBER }
                }
              }
            },
            recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            philosophicalQuotes: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });

    if (!response.text) throw new Error("AI No Response");
    return JSON.parse(response.text);
  } catch (error) {
    console.warn("AI Analysis failed, falling back to local analysis:", error);
    // AI 失败时，返回本地计算的分析报告
    return generateOfflineReport(teams, projects, records);
  }
}
