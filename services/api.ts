import { Activity, Project, Team, Record, User, Template } from '../types';

const DB_KEYS = {
  USERS: 'guinness_users',
  ACTIVITIES: 'guinness_activities',
  PROJECTS: 'guinness_projects',
  GLOBAL_PROJECTS: 'guinness_global_projects',
  TEAMS: 'guinness_teams',
  RECORDS: 'guinness_records',
  TEMPLATES: 'guinness_user_templates'
};

const initMockData = () => {
  if (!localStorage.getItem(DB_KEYS.USERS)) {
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify([
      { username: 'admin', password: '123', role: 'trainer', company: '吉尼斯官方' }
    ]));
  }
  if (!localStorage.getItem(DB_KEYS.ACTIVITIES)) localStorage.setItem(DB_KEYS.ACTIVITIES, '[]');
  if (!localStorage.getItem(DB_KEYS.PROJECTS)) localStorage.setItem(DB_KEYS.PROJECTS, '[]');
  if (!localStorage.getItem(DB_KEYS.GLOBAL_PROJECTS)) localStorage.setItem(DB_KEYS.GLOBAL_PROJECTS, '[]');
  if (!localStorage.getItem(DB_KEYS.TEAMS)) localStorage.setItem(DB_KEYS.TEAMS, '[]');
  if (!localStorage.getItem(DB_KEYS.RECORDS)) localStorage.setItem(DB_KEYS.RECORDS, '[]');
  if (!localStorage.getItem(DB_KEYS.TEMPLATES)) localStorage.setItem(DB_KEYS.TEMPLATES, '[]');
};

initMockData();

const getDB = <T>(key: string): T[] => JSON.parse(localStorage.getItem(key) || '[]');
const saveDB = (key: string, data: any) => localStorage.setItem(key, JSON.stringify(data));

const sleep = (ms = 200) => new Promise(resolve => setTimeout(resolve, ms));

// 生成 8 位纯数字 ID
const generateNumericID = (length = 8) => {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += Math.floor(Math.random() * 10).toString();
  }
  // 确保第一位不为0
  if (result[0] === '0') result = '1' + result.substring(1);
  return result;
};

export const api = {
  login: async (data: Partial<User>): Promise<User> => {
    await sleep();
    const users = getDB<any>(DB_KEYS.USERS);
    const user = users.find(u => u.username === data.username && u.password === data.password);
    if (!user) throw new Error('用户名或密码错误');
    const { password, ...safeUser } = user;
    return safeUser as User;
  },

  register: async (data: Partial<User>): Promise<{ success: boolean }> => {
    await sleep();
    const users = getDB<any>(DB_KEYS.USERS);
    if (users.find(u => u.username === data.username)) throw new Error('用户名已存在');
    users.push(data);
    saveDB(DB_KEYS.USERS, users);
    return { success: true };
  },
  
  activities: {
    list: async (username?: string): Promise<Activity[]> => {
      const list = getDB<Activity>(DB_KEYS.ACTIVITIES);
      if (!username) return list;
      return list.filter(a => a.owner === username || (a.collaborators && a.collaborators.includes(username)));
    },
    join: async (id: string, username: string) => {
      const list = getDB<Activity>(DB_KEYS.ACTIVITIES);
      const idx = list.findIndex(a => a.id === id);
      if (idx === -1) throw new Error('未找到该活动 ID');
      if (!list[idx].collaborators) list[idx].collaborators = [];
      if (!list[idx].collaborators.includes(username)) {
        list[idx].collaborators.push(username);
        saveDB(DB_KEYS.ACTIVITIES, list);
      }
      return { success: true, activity: list[idx] };
    },
    create: async (data: Partial<Activity>): Promise<{ success: boolean, activity: Activity }> => {
      const list = getDB<Activity>(DB_KEYS.ACTIVITIES);
      const newAct = { ...data, id: generateNumericID(8), isActive: true, collaborators: [] } as Activity;
      list.push(newAct);
      saveDB(DB_KEYS.ACTIVITIES, list);
      return { success: true, activity: newAct };
    },
    update: async (id: string, data: Partial<Activity>) => {
      const list = getDB<Activity>(DB_KEYS.ACTIVITIES);
      const idx = list.findIndex(a => a.id === id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...data };
        saveDB(DB_KEYS.ACTIVITIES, list);
      }
      return { success: true };
    },
    delete: async (id: string) => {
      // 1. 删除活动本身
      let list = getDB<Activity>(DB_KEYS.ACTIVITIES);
      list = list.filter(a => a.id !== id);
      saveDB(DB_KEYS.ACTIVITIES, list);

      // 2. 级联删除关联的项目 (Cascading Delete Projects)
      let projects = getDB<Project>(DB_KEYS.PROJECTS);
      projects = projects.filter(p => p.activityId !== id);
      saveDB(DB_KEYS.PROJECTS, projects);

      // 3. 级联删除关联的战队 (Cascading Delete Teams)
      let teams = getDB<Team>(DB_KEYS.TEAMS);
      teams = teams.filter(t => t.activityId !== id);
      saveDB(DB_KEYS.TEAMS, teams);

      // 4. 级联删除关联的成绩记录 (Cascading Delete Records)
      let records = getDB<Record>(DB_KEYS.RECORDS);
      records = records.filter(r => r.activityId !== id);
      saveDB(DB_KEYS.RECORDS, records);

      return { success: true };
    }
  },

  projects: {
    list: async (activityId: string): Promise<Project[]> => {
      return getDB<Project>(DB_KEYS.PROJECTS).filter(p => p.activityId === activityId);
    },
    listGlobal: async (): Promise<any[]> => {
      return getDB<any>(DB_KEYS.GLOBAL_PROJECTS);
    },
    addToGlobal: async (data: any) => {
      const list = getDB<any>(DB_KEYS.GLOBAL_PROJECTS);
      if (list.some(p => p.name === data.name)) return { success: false, message: '已存在同名项目' };
      list.push(data);
      saveDB(DB_KEYS.GLOBAL_PROJECTS, list);
      return { success: true };
    },
    add: async (data: Partial<Project>) => {
      const list = getDB<Project>(DB_KEYS.PROJECTS);
      list.push({ ...data, id: generateNumericID(8) } as Project);
      saveDB(DB_KEYS.PROJECTS, list);
      return { success: true };
    },
    update: async (id: string, data: Partial<Project>) => {
      const list = getDB<Project>(DB_KEYS.PROJECTS);
      const idx = list.findIndex(p => p.id === id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...data };
        saveDB(DB_KEYS.PROJECTS, list);
      }
      return { success: true };
    },
    delete: async (id: string) => {
      // 删除项目的同时，也建议删除该项目下的成绩记录，保持数据整洁
      let records = getDB<Record>(DB_KEYS.RECORDS);
      records = records.filter(r => r.projectId !== id);
      saveDB(DB_KEYS.RECORDS, records);

      let list = getDB<Project>(DB_KEYS.PROJECTS);
      list = list.filter(p => p.id !== id);
      saveDB(DB_KEYS.PROJECTS, list);
      return { success: true };
    },
  },

  templates: {
    list: async (owner: string): Promise<Template[]> => {
      return getDB<Template>(DB_KEYS.TEMPLATES).filter(t => t.owner === owner || t.owner === 'system');
    },
    add: async (data: Partial<Template>) => {
      const list = getDB<Template>(DB_KEYS.TEMPLATES);
      const newTpl = { ...data, id: generateNumericID(6) } as Template;
      list.push(newTpl);
      saveDB(DB_KEYS.TEMPLATES, list);
      return { success: true, template: newTpl };
    },
    delete: async (id: string) => {
      let list = getDB<Template>(DB_KEYS.TEMPLATES);
      list = list.filter(t => t.id !== id);
      saveDB(DB_KEYS.TEMPLATES, list);
      return { success: true };
    }
  },

  teams: {
    list: async (activityId: string): Promise<Team[]> => {
      return getDB<Team>(DB_KEYS.TEAMS).filter(t => t.activityId === activityId);
    },
    add: async (data: Partial<Team>) => {
      const list = getDB<Team>(DB_KEYS.TEAMS);
      list.push({ ...data, id: `t_${Date.now()}` } as Team);
      saveDB(DB_KEYS.TEAMS, list);
      return { success: true };
    },
    update: async (id: string, data: Partial<Team>) => {
      const list = getDB<Team>(DB_KEYS.TEAMS);
      const idx = list.findIndex(t => t.id === id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...data };
        saveDB(DB_KEYS.TEAMS, list);
      }
      return { success: true };
    },
    delete: async (id: string) => {
      // 删除战队同时删除该战队的成绩
      let records = getDB<Record>(DB_KEYS.RECORDS);
      records = records.filter(r => r.teamId !== id);
      saveDB(DB_KEYS.RECORDS, records);

      let list = getDB<Team>(DB_KEYS.TEAMS);
      list = list.filter(t => t.id !== id);
      saveDB(DB_KEYS.TEAMS, list);
      return { success: true };
    },
  },

  records: {
    list: async (activityId: string): Promise<Record[]> => {
      return getDB<Record>(DB_KEYS.RECORDS).filter(r => r.activityId === activityId);
    },
    add: async (data: Partial<Record>) => {
      const list = getDB<Record>(DB_KEYS.RECORDS);
      list.push({ ...data, id: `r_${Date.now()}` } as Record);
      saveDB(DB_KEYS.RECORDS, list);
      return { success: true };
    },
    update: async (id: string, data: Partial<Record>) => {
      const list = getDB<Record>(DB_KEYS.RECORDS);
      const idx = list.findIndex(r => r.id === id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...data };
        saveDB(DB_KEYS.RECORDS, list);
      }
      return { success: true };
    },
    delete: async (id: string) => {
      let list = getDB<Record>(DB_KEYS.RECORDS);
      list = list.filter(r => r.id !== id);
      saveDB(DB_KEYS.RECORDS, list);
      return { success: true };
    },
  }
};