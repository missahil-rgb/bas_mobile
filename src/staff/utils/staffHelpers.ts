export interface EnhancedFmsTask {
  id: string;
  stepTempId?: string;
  name?: string;
  status?: string;
  plannedDate?: string;
  createdAt?: string;
  instance?: {
    template?: {
      name?: string;
      steps?: Array<{
        tempId: string;
        order?: number;
        what?: string;
        name?: string;
      }>;
    };
    headerData?: Record<string, any>;
  };
  uiTitle?: string;
  uiSubtitle?: string;
  [key: string]: any;
}

export interface TaskStats {
  fms: number;
  delegation: number;
  checklist: number;
  help: number;
  grievance: number;
}

export const maskIp = (ip: string) => {
  if (!ip) return '';
  const parts = ip.split('.');
  if (parts.length === 4) {
    return `${parts[0]}.***.***.${parts[3]}`;
  }
  return ip.replace(/.(?=.{4})/g, '*');
};

export const normalizeEvent = (event: any) => {
  const rawDate =
    event.startTime ||
    event.startDate ||
    event.date ||
    event.start?.dateTime ||
    (typeof event.start === 'string' ? event.start : null) ||
    event.created_at;

  const parsedDate = rawDate ? new Date(rawDate) : null;
  const title = event.title || event.name || event.subject || 'Untitled Event';

  let category = event.type || event.category || 'GENERAL';
  const lowerTitle = title.toLowerCase();

  if (lowerTitle.includes('meeting') || lowerTitle.includes('call')) {
    category = 'MEETING';
  } else if (lowerTitle.includes('holiday') || lowerTitle.includes('off')) {
    category = 'HOLIDAY';
  } else if (lowerTitle.includes('deadline') || lowerTitle.includes('submit')) {
    category = 'WORK';
  }

  return {
    ...event,
    parsedDate,
    title,
    category: category.toUpperCase(),
  };
};
