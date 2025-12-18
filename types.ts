
export enum Standard {
  KG1 = 'KG1',
  KG2 = 'KG2',
  STD_1 = 'Std 1',
  STD_2 = 'Std 2',
  STD_3 = 'Std 3',
  STD_4 = 'Std 4',
  STD_5 = 'Std 5',
  STD_6 = 'Std 6',
  STD_7 = 'Std 7',
  STD_8 = 'Std 8',
  STD_9 = 'Std 9',
  STD_10 = 'Std 10',
  STD_11 = 'Std 11',
  STD_12 = 'Std 12'
}

export enum BloodGroup {
  APos = 'A+',
  ANeg = 'A-',
  BPos = 'B+',
  BNeg = 'B-',
  OPos = 'O+',
  ONeg = 'O-',
  ABPos = 'AB+',
  ABNeg = 'AB-'
}

export interface School {
  id: string;
  name: string;
  created_at?: string;
}

export interface Location {
  id: string;
  name: string;
  created_at?: string;
}

export enum Medium {
  English = 'English',
  Local = 'Local'
}

export enum Gender {
  Male = 'Male',
  Female = 'Female'
}

export enum ExamTerm {
  Term1 = 'Term 1',
  Quarterly = 'Quarterly',
  Term2 = 'Term 2',
  HalfYearly = 'Half Yearly',
  Model = 'Model Exam',
  Annual = 'Annual'
}

export interface ParentDetails {
  name: string;
  occupation?: string;
  phone?: string;
}

export interface Student {
  id: string;
  admissionNo: string;
  name: string;
  photo?: string;
  dob: string;
  gender: Gender;
  bloodGroup?: BloodGroup;
  standard: Standard;
  medium: Medium;
  admissionDate: string;
  schoolId?: string;
  locationId?: string;
  address: string;
  mobile1: string;
  mobile2?: string;
  academicYear: string;
  father: ParentDetails;
  mother: ParentDetails;
}

export interface Teacher {
  id: string;
  name: string;
  age: number;
  medium: Medium;
  schoolId?: string;
  locationId?: string;
  mobile: string;
  address: string;
  standard?: Standard;
  duties: string[];
}

export interface AttendanceRecord {
  id: string;
  date: string;
  type: 'Student' | 'Teacher';
  targetId: string;
  status: 'Present' | 'Absent';
  schoolId?: string;
  locationId?: string;
}

export interface ExamResult {
  id: string;
  studentId: string;
  term: ExamTerm;
  academicYear: string;
  marks: number;
  attendancePercentage: number;
}

export interface DutyRecord {
  id: string;
  teacherId: string;
  date: string;
  dutyName: string;
  completed: boolean;
}

export const DUTY_TYPES = [
  'Class Teacher',
  'Opening Prayer',
  'Worship Leading',
  'Bible Reading',
  'Message / Sermon',
  'Offertory Prayer',
  'Closing Prayer',
  'Activity Helper',
  'Class Supervision',
  'Exam Duty',
  'Attendance'
];