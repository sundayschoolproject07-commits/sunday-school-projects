
import React, { useState, useEffect, useMemo } from 'react';
import { StorageService } from '../services/storage';
import { Student, Standard, ExamTerm, School, Location, ExamResult } from '../types';
import { Save, Filter, Loader2 } from 'lucide-react';

const AcademicsPage: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [selectedSchool, setSelectedSchool] = useState<string>('');
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [selectedStandard, setSelectedStandard] = useState<string>('');
  const [selectedTerm, setSelectedTerm] = useState<ExamTerm>(ExamTerm.Term1);
  const [academicYear] = useState('2024-2025');

  const [marksData, setMarksData] = useState<Record<string, { marks: string; attendance: string }>>({});

  useEffect(() => {
    const load = async () => {
      try {
        const [s, e, sch, loc] = await Promise.all([
          StorageService.getStudents(),
          StorageService.getExams(),
          StorageService.getSchools(),
          StorageService.getLocations()
        ]);
        setStudents(s);
        setExamResults(e);
        setSchools(sch);
        setLocations(loc);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    const currentData: Record<string, { marks: string; attendance: string }> = {};
    const relevantResults = examResults.filter(
        r => r.term === selectedTerm && r.academicYear === academicYear
    );
    relevantResults.forEach(result => {
        currentData[result.studentId] = {
            marks: result.marks?.toString() || '',
            attendance: result.attendancePercentage?.toString() || ''
        };
    });
    setMarksData(currentData);
  }, [examResults, selectedTerm, academicYear]);

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
        if (selectedSchool && s.schoolId !== selectedSchool) return false;
        if (selectedLocation && s.locationId !== selectedLocation) return false;
        if (selectedStandard && s.standard !== selectedStandard) return false;
        return true;
    });
  }, [students, selectedSchool, selectedLocation, selectedStandard]);

  const handleInputChange = (studentId: string, field: 'marks' | 'attendance', value: string) => {
    setMarksData(prev => ({
        ...prev,
        [studentId]: {
            ...(prev[studentId] || { marks: '', attendance: '' }),
            [field]: value
        }
    }));
  };

  const handleSave = async () => {
    if (!selectedStandard) return;
    setIsSaving(true);
    try {
        const resultsToSave: ExamResult[] = [];
        // Fix: Explicitly cast entries to avoid 'unknown' type errors when accessing 'marks' and 'attendance'
        (Object.entries(marksData) as [string, { marks: string; attendance: string }][]).forEach(([studentId, data]) => {
            const numericMarks = data.marks === '' ? 0 : parseFloat(data.marks);
            const numericAttendance = data.attendance === '' ? 0 : parseFloat(data.attendance);
            if (!isNaN(numericMarks)) {
                resultsToSave.push({
                    id: Math.random().toString(36).substring(2, 9),
                    studentId,
                    term: selectedTerm,
                    academicYear,
                    marks: numericMarks,
                    attendancePercentage: isNaN(numericAttendance) ? 0 : numericAttendance
                });
            }
        });
        await StorageService.saveExamResults(resultsToSave);
        const e = await StorageService.getExams();
        setExamResults(e);
        alert("Results synced with Supabase");
    } catch (err) {
      alert("Failed to save exam results.");
    } finally {
        setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="animate-spin text-primary-500 mb-4" size={48} />
        <p className="text-gray-500">Connecting to Sunday School Academics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
            <h1 className="text-2xl font-bold text-gray-900">Academic Entry</h1>
            <p className="text-gray-500 text-sm">Enter marks and attendance for the current term</p>
        </div>
        <button 
            onClick={handleSave}
            disabled={!selectedStandard || isSaving}
            className={`flex items-center gap-2 px-8 py-2.5 text-sm font-bold text-white rounded-xl shadow-lg transition-all
                ${(!selectedStandard || isSaving) 
                    ? 'bg-gray-400 cursor-not-allowed' 
                    : 'bg-primary-600 hover:bg-primary-700 shadow-primary-200'}`}
        >
            {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            {isSaving ? 'Saving...' : 'Save All Results'}
        </button>
      </div>

      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2 mb-2 text-gray-600 font-bold text-sm uppercase tracking-wider">
            <Filter size={18} className="text-primary-500" /> Filter Criteria
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-400 uppercase ml-1">School</label>
                <select 
                    className="bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-900 shadow-sm focus:ring-2 focus:ring-primary-500 outline-none w-full hover:border-gray-400 transition-colors cursor-pointer"
                    value={selectedSchool}
                    onChange={(e) => setSelectedSchool(e.target.value)}
                >
                    <option value="">All Schools</option>
                    {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
            </div>
            <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-400 uppercase ml-1">Location</label>
                <select 
                    className="bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-900 shadow-sm focus:ring-2 focus:ring-primary-500 outline-none w-full hover:border-gray-400 transition-colors cursor-pointer"
                    value={selectedLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                >
                    <option value="">All Locations</option>
                    {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
            </div>
            <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-400 uppercase ml-1">Standard</label>
                <select 
                    className="bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-900 shadow-sm focus:ring-2 focus:ring-primary-500 outline-none w-full hover:border-gray-400 transition-colors cursor-pointer"
                    value={selectedStandard}
                    onChange={(e) => setSelectedStandard(e.target.value)}
                >
                    <option value="">-- Select Standard --</option>
                    {Object.values(Standard).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
            </div>
            <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-400 uppercase ml-1">Term</label>
                 <select 
                    className="bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-900 shadow-sm focus:ring-2 focus:ring-primary-500 outline-none w-full hover:border-gray-400 transition-colors cursor-pointer"
                    value={selectedTerm}
                    onChange={(e) => setSelectedTerm(e.target.value as ExamTerm)}
                >
                    {Object.values(ExamTerm).map(t => <option key={t} value={t}>{t}</option>)}
                </select>
            </div>
        </div>
      </div>

      {selectedStandard ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                            <th className="px-6 py-4 font-bold text-gray-700 uppercase tracking-tight">Admission No</th>
                            <th className="px-6 py-4 font-bold text-gray-700 uppercase tracking-tight">Name</th>
                            <th className="px-6 py-4 font-bold text-gray-700 uppercase tracking-tight">Location</th>
                            <th className="px-6 py-4 font-bold text-gray-700 uppercase tracking-tight w-32">Marks</th>
                            <th className="px-6 py-4 font-bold text-gray-700 uppercase tracking-tight w-32">Attendance %</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {filteredStudents.map(student => (
                            <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4 text-gray-500 font-medium">{student.admissionNo}</td>
                                <td className="px-6 py-4 font-bold text-gray-900">{student.name}</td>
                                <td className="px-6 py-4 text-gray-600 font-medium">
                                  {locations.find(l => l.id === student.locationId)?.name || '-'}
                                </td>
                                <td className="px-6 py-3">
                                    <input 
                                        type="number" 
                                        min="0" max="100" step="0.5"
                                        className="bg-white border border-gray-300 rounded-lg px-2 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500 w-full text-center font-bold shadow-sm"
                                        placeholder="-"
                                        value={marksData[student.id]?.marks ?? ''} 
                                        onChange={(e) => handleInputChange(student.id, 'marks', e.target.value)}
                                    />
                                </td>
                                <td className="px-6 py-3">
                                    <input 
                                        type="number" 
                                        min="0" max="100"
                                        className="bg-white border border-gray-300 rounded-lg px-2 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500 w-full text-center font-bold shadow-sm"
                                        placeholder="-"
                                        value={marksData[student.id]?.attendance ?? ''}
                                        onChange={(e) => handleInputChange(student.id, 'attendance', e.target.value)}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
      ) : (
          <div className="flex flex-col items-center justify-center p-16 bg-white rounded-xl border-2 border-dashed border-gray-200 text-gray-400 font-bold">
              <p>Please select a Standard to start academic record entry.</p>
          </div>
      )}
    </div>
  );
};

export default AcademicsPage;
