
import React from 'react';
import { LayoutGrid, Trophy, Activity, Zap, Users, ShieldCheck, MapPin } from 'lucide-react';

export const TEAM_COLORS = [
  "#6366f1", "#a855f7", "#ec4899", "#f43f5e", "#f59e0b", "#10b981", "#06b6d4", "#3b82f6"
];

export const PRESET_PROJECTS = [
  { name: "极速 60 秒", type: "time", difficulty: 4, rules: "全员在 60 秒内，按 1-30 的顺序收集散落在地上的数字卡片。" },
  { name: "鼓动人心", type: "count", difficulty: 3, rules: "团队成员每人牵拉一根绳子支撑起鼓，通过颠球测试团队默契，次数多者胜。" },
  { name: "不倒森林", type: "count", difficulty: 2, rules: "成员围成圈，每人持一根塑料杆，在指令下同时松手并接住前一人的杆，保持不倒。" },
  { name: "达芬奇密码", type: "time", difficulty: 5, rules: "各组通过观察和逻辑推理，猜测对方数字卡片的具体数值和颜色。" },
  { name: "纸飞机梦工厂", type: "count", difficulty: 2, rules: "在规定的纸张和折法限制下，比拼飞机的飞行距离或滞空时间。" },
  { name: "呼吸的力量", type: "time", difficulty: 4, rules: "利用有限的管材搭建呼吸机，最终吹爆气球，考验分工执行力。" },
  { name: "群龙取水", type: "time", difficulty: 3, rules: "在身体不接触地面的情况下，团队协助成员取到远处的饮用水。" },
  { name: "同心协力板", type: "time", difficulty: 3, rules: "全员站在长板上，同步抬脚行走，考验节奏统一性。" }
];

export const TEMPLATES = [
  {
    name: "经典破冰三项",
    description: "最受企业欢迎的开场组合，重在快速熟悉与默契建立。",
    projects: [
      PRESET_PROJECTS[0],
      PRESET_PROJECTS[1],
      PRESET_PROJECTS[2]
    ]
  },
  {
    name: "极限脑力挑战",
    description: "考验逻辑、分工与信息对齐的深度协作方案。",
    projects: [
      PRESET_PROJECTS[3],
      PRESET_PROJECTS[5],
      PRESET_PROJECTS[6]
    ]
  }
];
