import { supabase } from '../lib/supabase';
import { Student, Teacher, AttendanceRecord, ExamResult, DutyRecord, School, Location } from '../types';

/**
 * Enhanced error formatter to extract readable messages from Supabase/PostgREST error objects.
 * Prevents the [object Object] issue by stringifying objects and checking for standard properties.
 */
const formatError = (error: any): string => {
  if (error === null || error === undefined) return 'Unknown error';
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  
  if (typeof error === 'object') {
    const parts = [];
    if (error.message) parts.push(error.message);
    if (error.details && error.details !== 'null' && error.details !== '') parts.push(`Details: ${error.details}`);
    if (error.hint && error.hint !== 'null' && error.hint !== '') parts.push(`Hint: ${error.hint}`);
    if (error.code) parts.push(`(Code: ${error.code})`);

    if (parts.length > 0) return parts.join(' | ');

    try {
      return JSON.stringify(error);
    } catch (e) {
      return `Error in keys: ${Object.keys(error).join(', ')}`;
    }
  }
  
  return String(error);
};

/**
 * Robust error handler for Supabase operations.
 */
const handleError = (error: any, operation: string): never => {
  const errorMsg = formatError(error);
  console.error(`Supabase error during ${operation}:`, error);
  
  // Specific check for missing table or column (PGRST204)
  const isSchemaError = 
    error?.code === 'PGRST204' || 
    error?.code === 'PGRST205' || 
    error?.code === '42P01' || 
    errorMsg.includes('schema cache') || 
    errorMsg.includes('column') ||
    errorMsg.includes('relation');

  if (isSchemaError) {
    throw new Error(`Database Schema Mismatch: The database is missing required tables or columns. Please run the init_db.sql script in your Supabase SQL Editor. Error details: ${errorMsg}`);
  }
  
  throw new Error(errorMsg);
};

export const StorageService = {
  // Metadata Management
  getSchools: async (): Promise<School[]> => {
    const { data, error } = await supabase.from('schools').select('*').order('name');
    if (error) return handleError(error, 'fetching schools');
    return data || [];
  },
  saveSchool: async (name: string): Promise<School> => {
    const { data, error } = await supabase.from('schools').insert([{ name }]).select().single();
    if (error) return handleError(error, 'saving school');
    return data;
  },
  getLocations: async (): Promise<Location[]> => {
    const { data, error } = await supabase.from('locations').select('*').order('name');
    if (error) return handleError(error, 'fetching locations');
    return data || [];
  },
  saveLocation: async (name: string): Promise<Location> => {
    const { data, error } = await supabase.from('locations').insert([{ name }]).select().single();
    if (error) return handleError(error, 'saving location');
    return data;
  },

  // Students
  getStudents: async (): Promise<Student[]> => {
    const { data, error } = await supabase.from('students').select('*').order('name');
    if (error) return handleError(error, 'fetching students');
    return (data || []).map(s => ({
      id: s.id,
      admissionNo: s.admission_no,
      name: s.name,
      photo: s.photo,
      dob: s.date_of_birth || '', 
      gender: s.gender,
      bloodGroup: s.blood_group,
      standard: s.standard,
      medium: s.medium,
      admissionDate: s.admission_date,
      schoolId: s.school_id,
      locationId: s.location_id,
      address: s.address,
      mobile1: s.mobile1,
      mobile2: s.mobile2,
      academicYear: s.academic_year,
      father: s.father || { name: '', phone: '' },
      mother: s.mother || { name: '', phone: '' }
    }));
  },

  saveStudent: async (student: Student): Promise<void> => {
    const payload: any = { 
      admission_no: student.admissionNo,
      name: student.name,
      photo: student.photo,
      date_of_birth: student.dob || null, 
      gender: student.gender,
      blood_group: student.bloodGroup,
      standard: student.standard,
      medium: student.medium,
      admission_date: student.admissionDate || new Date().toISOString().split('T')[0],
      school_id: student.schoolId || null,
      location_id: student.locationId || null,
      address: student.address,
      mobile1: student.mobile1,
      mobile2: student.mobile2,
      academic_year: student.academicYear,
      father: student.father,
      mother: student.mother
    };

    // If it's an existing UUID, include it. If 'new' or empty, let DB generate it.
    if (student.id && student.id.length > 20 && student.id !== 'new') {
      payload.id = student.id;
    }
    
    const { error } = await supabase.from('students').upsert(payload);
    if (error) return handleError(error, 'saving student');
  },

  deleteStudent: async (id: string): Promise<void> => {
    const { error } = await supabase.from('students').delete().eq('id', id);
    if (error) return handleError(error, 'deleting student');
  },

  importStudents: async (students: Omit<Student, 'id'>[]): Promise<void> => {
    const payloads = students.map(s => ({
      admission_no: s.admissionNo,
      name: s.name,
      photo: s.photo,
      date_of_birth: s.dob || null,
      gender: s.gender,
      blood_group: s.bloodGroup,
      school_id: s.schoolId || null,
      location_id: s.locationId || null,
      standard: s.standard,
      medium: s.medium,
      admission_date: s.admissionDate || new Date().toISOString().split('T')[0],
      address: s.address || '',
      mobile1: s.mobile1 || '',
      mobile2: s.mobile2,
      academic_year: s.academicYear,
      father: s.father,
      mother: s.mother
    }));
    
    const { error } = await supabase.from('students').insert(payloads);
    if (error) return handleError(error, 'importing students');
  },

  // Teachers
  getTeachers: async (): Promise<Teacher[]> => {
    const { data, error } = await supabase.from('teachers').select('*').order('name');
    if (error) return handleError(error, 'fetching teachers');
    return (data || []).map(t => ({
      id: t.id,
      name: t.name,
      age: t.age,
      medium: t.medium,
      schoolId: t.school_id,
      locationId: t.location_id,
      mobile: t.mobile,
      address: t.address,
      standard: t.standard,
      duties: t.duties || []
    }));
  },

  saveTeacher: async (teacher: Teacher): Promise<void> => {
    const payload: any = { 
      name: teacher.name,
      age: teacher.age,
      medium: teacher.medium,
      school_id: teacher.schoolId || null,
      location_id: teacher.locationId || null,
      mobile: teacher.mobile,
      address: teacher.address,
      standard: teacher.standard,
      duties: teacher.duties
    };

    if (teacher.id && teacher.id.length > 20 && teacher.id !== 'new') {
      payload.id = teacher.id;
    }

    const { error } = await supabase.from('teachers').upsert(payload);
    if (error) return handleError(error, 'saving teacher');
  },

  deleteTeacher: async (id: string): Promise<void> => {
    const { error } = await supabase.from('teachers').delete().eq('id', id);
    if (error) return handleError(error, 'deleting teacher');
  },

  // Attendance
  getAttendance: async (): Promise<AttendanceRecord[]> => {
    const { data, error } = await supabase.from('attendance').select('*');
    if (error) return handleError(error, 'fetching attendance');
    return (data || []).map(a => ({
      id: a.id,
      date: a.date,
      type: a.type,
      targetId: a.target_id,
      status: a.status,
      schoolId: a.school_id,
      locationId: a.location_id
    }));
  },

  saveAttendanceBatch: async (records: AttendanceRecord[]): Promise<void> => {
    const cleanRecords = records.map(r => ({
      date: r.date,
      type: r.type,
      target_id: r.targetId,
      status: r.status,
      school_id: r.schoolId || null,
      location_id: r.locationId || null
    }));
    const { error } = await supabase.from('attendance').upsert(cleanRecords);
    if (error) return handleError(error, 'saving attendance');
  },

  // Exams
  getExams: async (): Promise<ExamResult[]> => {
    const { data, error } = await supabase.from('exams').select('*');
    if (error) return handleError(error, 'fetching exams');
    return (data || []).map(e => ({
      id: e.id,
      studentId: e.student_id,
      term: e.term,
      academicYear: e.academic_year,
      marks: e.marks,
      attendancePercentage: e.attendance_percentage
    }));
  },

  saveExamResults: async (results: ExamResult[]): Promise<void> => {
    const cleanResults = results.map(r => ({
      student_id: r.studentId,
      term: r.term,
      academic_year: r.academicYear,
      marks: r.marks,
      attendance_percentage: r.attendancePercentage
    }));
    const { error } = await supabase.from('exams').upsert(cleanResults);
    if (error) return handleError(error, 'saving exam results');
  },

  getDuties: async (): Promise<DutyRecord[]> => {
    const { data, error } = await supabase.from('duties').select('*');
    if (error) return handleError(error, 'fetching duties');
    return (data || []).map(d => ({
      id: d.id,
      teacherId: d.teacher_id,
      date: d.date,
      dutyName: d.duty_name,
      completed: d.completed
    }));
  },

  saveDuties: async (duties: DutyRecord[]): Promise<void> => {
    const cleanDuties = duties.map(d => ({
      teacher_id: d.teacherId,
      date: d.date,
      duty_name: d.dutyName,
      completed: d.completed
    }));
    const { error } = await supabase.from('duties').upsert(cleanDuties);
    if (error) return handleError(error, 'saving duties');
  },

  clearAllData: async (): Promise<void> => {
    try {
      await Promise.all([
        supabase.from('attendance').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('exams').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('duties').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('students').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('teachers').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('schools').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('locations').delete().neq('id', '00000000-0000-0000-0000-000000000000')
      ]);
    } catch (err: any) {
      console.warn("Could not clear some tables. They might not exist yet.");
    }
  }
};