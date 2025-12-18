
import React, { useState, useEffect, useMemo } from 'react';
import { StorageService } from '../services/storage';
import { Student, Teacher, Standard, AttendanceRecord, School, Location } from '../types';
import { Save, Filter, History, Clock, Download, Eye, X, CheckCircle2, Loader2 } from 'lucide-react';

const AttendancePage: React.FC = () => {
  const [viewMode, setViewMode] = useState<'daily' | 'history'>('daily');
  const [activeTab, setActiveTab] = useState<'Student' | 'Teacher'>('Student');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [historyStart, setHistoryStart] = useState(new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0]);
  const [historyEnd, setHistoryEnd] = useState(new Date().toISOString().split('T')[0]);
  const [allAttendance, setAllAttendance] = useState<AttendanceRecord[]>([]);
  const [viewRecord, setViewRecord] = useState<any | null>(null);

  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  
  const [selectedSchool, setSelectedSchool] = useState<string>('');
  const [selectedStandard, setSelectedStandard] = useState<string>('');
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  
  const [attendanceStatus, setAttendanceStatus] = useState<Record<string, boolean>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [s, t, a, sch, loc] = await Promise.all([
          StorageService.getStudents(),
          StorageService.getTeachers(),
          StorageService.getAttendance(),
          StorageService.getSchools(),
          StorageService.getLocations()
        ]);
        setStudents(s);
        setTeachers(t);
        setAllAttendance(a);
        setSchools(sch);
        setLocations(loc);

        const initialStatus: Record<string, boolean> = {};
        const population = activeTab === 'Student' ? s : t;
        const existingForDate = a.filter(r => r.date === date && r.type === activeTab);

        population.forEach(item => {
            const record = existingForDate.find(r => r.targetId === item.id);
            initialStatus[item.id] = record ? record.status === 'Present' : true;
        });
        setAttendanceStatus(initialStatus);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [date, activeTab]);

  const list = useMemo(() => {
    if (viewMode === 'history') return [];
    const baseList = activeTab === 'Student' ? students : teachers;
    return baseList.filter(item => {
        if (selectedSchool && item.schoolId !== selectedSchool) return false;
        if (selectedLocation && item.locationId !== selectedLocation) return false;
        if (activeTab === 'Student' && selectedStandard && (item as Student).standard !== selectedStandard) return false;
        return true;
    });
  }, [viewMode, activeTab, students, teachers, selectedSchool, selectedLocation, selectedStandard]);

  const historyData = useMemo(() => {
    if (viewMode !== 'history') return [];
    return allAttendance.filter(record => {
        if (record.date < historyStart || record.date > historyEnd) return false;
        if (record.type !== activeTab) return false;
        const target = activeTab === 'Student' ? students.find(s => s.id === record.targetId) : teachers.find(t => t.id === record.targetId);
        if (!target) return false;
        if (selectedSchool && target.schoolId !== selectedSchool) return false;
        if (selectedLocation && target.locationId !== selectedLocation) return false;
        if (activeTab === 'Student' && selectedStandard && (target as Student).standard !== selectedStandard) return false;
        return true;
    }).map(record => {
        const target = activeTab === 'Student' ? students.find(s => s.id === record.targetId) : teachers.find(t => t.id === record.targetId);
        const school = schools.find(s => s.id === target?.schoolId);
        const loc = locations.find(l => l.id === target?.locationId);
        return {
            ...record,
            targetName: target?.name || 'Unknown',
            targetStandard: activeTab === 'Student' ? (target as Student)?.standard : (target as Teacher)?.standard,
            locationName: loc?.name || '-',
            schoolName: school?.name || '-'
        };
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [allAttendance, viewMode, activeTab, historyStart, historyEnd, selectedSchool, selectedLocation, selectedStandard, students, teachers, schools, locations]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const population = activeTab === 'Student' ? students : teachers;
      const records: AttendanceRecord[] = population.map(item => ({
          id: Math.random().toString(36).substring(2, 9),
          date: date,
          type: activeTab,
          targetId: item.id,
          status: ((attendanceStatus[item.id] ?? true) ? 'Present' : 'Absent') as 'Present' | 'Absent',
          schoolId: item.schoolId,
          locationId: item.locationId
      }));

      await StorageService.saveAttendanceBatch(records);
      const a = await StorageService.getAttendance();
      setAllAttendance(a);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err) {
      alert("Failed to save attendance");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading && allAttendance.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="animate-spin text-primary-500 mb-4" size={48} />
        <p className="text-gray-500 font-medium tracking-wide">Syncing records...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Attendance Management</h1>
          <p className="text-gray-500 mt-1">Track and manage attendance records</p>
        </div>
        <div className="bg-gray-100 p-1 rounded-lg flex items-center shadow-inner">
            <button onClick={() => setViewMode('daily')} className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-bold transition-all ${viewMode === 'daily' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}><Clock size={16} /> Daily Entry</button>
            <button onClick={() => setViewMode('history')} className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-bold transition-all ${viewMode === 'history' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}><History size={16} /> History Log</button>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col lg:flex-row justify-between items-center gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto">
              {viewMode === 'daily' ? (
                <div className="relative w-full sm:w-auto">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider absolute -top-2.5 left-2 bg-white px-1">Date</span>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-white border border-gray-300 rounded-xl px-3 py-2.5 text-sm font-bold text-gray-900 w-full sm:w-48 shadow-sm focus:ring-2 focus:ring-primary-500 outline-none" />
                </div>
              ) : (
                <>
                  <div className="relative w-full sm:w-auto">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider absolute -top-2.5 left-2 bg-white px-1">From</span>
                    <input type="date" value={historyStart} onChange={(e) => setHistoryStart(e.target.value)} className="bg-white border border-gray-300 rounded-xl px-3 py-2.5 text-sm font-bold text-gray-900 w-full sm:w-40 shadow-sm focus:ring-2 focus:ring-primary-500 outline-none" />
                  </div>
                  <div className="relative w-full sm:w-auto">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider absolute -top-2.5 left-2 bg-white px-1">To</span>
                    <input type="date" value={historyEnd} onChange={(e) => setHistoryEnd(e.target.value)} className="bg-white border border-gray-300 rounded-xl px-3 py-2.5 text-sm font-bold text-gray-900 w-full sm:w-40 shadow-sm focus:ring-2 focus:ring-primary-500 outline-none" />
                  </div>
                </>
              )}
          </div>
          <div className="w-full lg:w-auto">
            {viewMode === 'daily' ? (
              <button 
                onClick={handleSave} 
                disabled={isSaving}
                className={`flex items-center justify-center gap-2 px-8 py-2.5 rounded-xl font-bold text-sm w-full transition-all ${showSuccess ? 'bg-green-600 text-white' : 'bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-200'} disabled:opacity-50`}
              >
                {isSaving ? <Loader2 size={18} className="animate-spin" /> : showSuccess ? <CheckCircle2 size={18} /> : <Save size={18} />}
                {isSaving ? 'Saving...' : showSuccess ? 'Saved Successfully!' : 'Save & Finalize'}
              </button>
            ) : (
              <button onClick={() => {}} className="flex items-center justify-center gap-2 px-8 py-2.5 bg-white border border-gray-200 text-gray-900 rounded-xl hover:bg-gray-50 text-sm font-bold shadow-sm w-full"><Download size={18} /> Export All</button>
            )}
          </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
        <div className="flex border-b border-gray-200">
          <button onClick={() => setActiveTab('Student')} className={`flex-1 py-4 text-sm font-bold transition-all ${activeTab === 'Student' ? 'bg-primary-50 text-primary-700 border-b-2 border-primary-500' : 'text-gray-500 hover:text-gray-700'}`}>Student Attendance</button>
          <button onClick={() => setActiveTab('Teacher')} className={`flex-1 py-4 text-sm font-bold transition-all ${activeTab === 'Teacher' ? 'bg-primary-50 text-primary-700 border-b-2 border-primary-500' : 'text-gray-500 hover:text-gray-700'}`}>Teacher Attendance</button>
        </div>

        <div className="p-4 bg-gray-50 border-b border-gray-200 flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2 text-gray-600 font-bold text-sm uppercase tracking-wider"><Filter size={18} className="text-primary-500" /> Filters:</div>
            <select className="bg-white border border-gray-300 rounded-xl px-4 py-2 text-sm font-bold text-gray-900 shadow-sm focus:ring-2 focus:ring-primary-500 outline-none hover:border-gray-400 transition-colors" value={selectedSchool} onChange={(e) => setSelectedSchool(e.target.value)}>
                <option value="">All Schools</option>
                {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select className="bg-white border border-gray-300 rounded-xl px-4 py-2 text-sm font-bold text-gray-900 shadow-sm focus:ring-2 focus:ring-primary-500 outline-none hover:border-gray-400 transition-colors" value={selectedLocation} onChange={(e) => setSelectedLocation(e.target.value)}>
                <option value="">All Locations</option>
                {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            {activeTab === 'Student' && (
              <select className="bg-white border border-gray-300 rounded-xl px-4 py-2 text-sm font-bold text-gray-900 shadow-sm focus:ring-2 focus:ring-primary-500 outline-none hover:border-gray-400 transition-colors" value={selectedStandard} onChange={(e) => setSelectedStandard(e.target.value)}>
                  <option value="">All Standards</option>
                  {Object.values(Standard).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            )}
        </div>

        <div className="flex-1 overflow-x-auto">
            {viewMode === 'daily' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-6">
                    {list.map(item => (
                        <div 
                          key={item.id} 
                          onClick={() => setAttendanceStatus(prev => ({ ...prev, [item.id]: !prev[item.id] }))} 
                          className={`cursor-pointer flex items-center justify-between p-4 rounded-xl border transition-all shadow-sm ${attendanceStatus[item.id] ? 'bg-white border-gray-200 hover:border-primary-400' : 'bg-red-50 border-red-200 hover:border-red-400'}`}
                        >
                            <div>
                              <h3 className={`font-bold ${attendanceStatus[item.id] ? 'text-gray-900' : 'text-red-700'}`}>{item.name}</h3>
                              <div className="text-xs text-gray-500 mt-1 font-medium">
                                {locations.find(l => l.id === item.locationId)?.name || 'Unknown Location'}
                              </div>
                            </div>
                            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${attendanceStatus[item.id] ? 'bg-green-500 border-green-500 shadow-inner' : 'bg-white border-gray-300'}`}>
                              {attendanceStatus[item.id] && <div className="w-2 h-2 rounded-full bg-white"></div>}
                            </div>
                        </div>
                    ))}
                    {list.length === 0 && (
                      <div className="col-span-full py-20 text-center text-gray-400 font-medium">No members found matching your filters.</div>
                    )}
                </div>
            ) : (
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Date</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">School</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Standard</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Location</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                        {historyData.map(record => (
                            <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium">{record.date}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">{record.targetName}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{record.schoolName}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-medium">{record.targetStandard || '-'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{record.locationName}</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full ${record.status === 'Present' ? 'bg-green-100 text-green-700' : 'bg-red-50 text-red-700'}`}>{record.status}</span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <div className="flex justify-end gap-2">
                                        <button onClick={() => setViewRecord(record)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><Eye size={18} /></button>
                                        <button onClick={() => {}} className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"><Download size={18} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
      </div>
    </div>
  );
};

export default AttendancePage;
