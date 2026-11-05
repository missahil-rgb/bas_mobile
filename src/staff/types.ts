export interface StaffTask {
  id: string;
  title: string;
  type: 'checklist' | 'fms' | 'delegation';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueTime: string;
  completed: boolean;
  department?: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  clockIn: string;
  clockOut?: string;
  status: 'present' | 'late' | 'half_day' | 'absent';
  workingHours?: string;
}

export interface StaffCalendarEvent {
  id: string;
  title: string;
  time: string;
  type: 'meeting' | 'appointment' | 'deadline' | 'holiday';
  attendees?: string[];
  location?: string;
}
