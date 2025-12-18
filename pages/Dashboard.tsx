import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, UserCheck, School as SchoolIcon, Building2, UserCog, 
  ChevronDown, UserPlus, Filter, Search, GraduationCap, 
  Trash2, Loader2, Sparkles, PlusCircle, Plus, X, AlertCircle, RefreshCcw
} from 'lucide-react';
import { StorageService } from '../services/storage';
import { Student, Teacher, Medium, AttendanceRecord, School, Location } from '../types';
import StatCard from '../components/StatCard';

const AttendanceBox: React.FC<{ title: string; present: number; total: number }> = ({ title, present, total }) => {
  return (
    <div className="bg-white rounded-lg border border-gray-200 px-4 py-2 flex flex-col justify-center min-w-[160px] shadow-sm">
      <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">{title}</span>
      <div className="flex items-baseline gap-1 mt-1">
        <span className="text-2xl font-bold text-primary-600">{present}</span>
        <span className="text-sm text-gray-400 font-medium">/ {total}</span>
      </div>
    </div>
  );
};

interface MetaModalProps {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string) => Promise<void>;
}

const MetaModal: React.FC<MetaModalProps> = ({ title, isOpen, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      await onSave(name.trim());
      setName('');
      onClose();
    } catch (err: any) {
      alert(err.message || "Failed to save");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-secondary-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h3 className="font-bold text-gray-900 text-lg tracking-tight">{title}</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-200 rounded-full transition-colors text-gray-500">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">Name</label>
            <input 
              autoFocus
              className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all font-medium placeholder-gray-400 shadow-sm" 
              placeholder="Enter name..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button 
              type="button" 
              onClick={onClose} 
              className="flex-1 px-4 py-3 border border-gray-200 rounded-xl font-bold text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading}
              className="flex-1 px-4 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-500/30 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : null}
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const Dashboard: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedSchool, setSelectedSchool] = useState<string>('');
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [showActions, setShowActions] = useState(false);
  
  const [modalType, setModalType] = useState<'school' | 'location' | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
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
      setAttendanceRecords(a);
      setSchools(sch);
      setLocations(loc);
    } catch (err: any) {
      console.error("Dashboard data load failed:", err);
      setError(err.message || "An unexpected error occurred while connecting to the database.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
        if (selectedSchool && s.schoolId !== selectedSchool) return false;
        if (selectedLocation && s.locationId !== selectedLocation) return false;
        return true;
    });
  }, [students, selectedSchool, selectedLocation]);

  const filteredTeachersCount = useMemo(() => {
    return teachers.filter(t => {
      if (selectedSchool && t.schoolId !== selectedSchool) return false;
      if (selectedLocation && t.locationId !== selectedLocation) return false;
      return true;
    }).length;
  }, [teachers, selectedSchool, selectedLocation]);

  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = useMemo(() => 
    (attendanceRecords || []).filter(a => a.date === today && a.type === 'Student'), 
    [attendanceRecords, today]
  );

  const stats = useMemo(() => {
    const presentCount = (filteredStudents || []).filter(s => 
      todayAttendance.some(a => a.targetId === s.id && a.status === 'Present')
    ).length;
    
    const englishCount = (filteredStudents || []).filter(s => s.medium === Medium.English).length;
    const localCount = (filteredStudents || []).filter(s => s.medium === Medium.Local).length;

    return {
      present: presentCount,
      total: filteredStudents.length,
      teachers: filteredTeachersCount,
      english: englishCount,
      local: localCount
    };
  }, [filteredStudents, todayAttendance, filteredTeachersCount]);

  const handleResetDatabase = async () => {
    if (confirm("Clear ALL data including Schools and Locations?")) {
        setLoading(true);
        await StorageService.clearAllData();
        window.location.reload();
    }
    setShowActions(false);
  };

  const handleAddSchool = async (name: string) => {
    const newSchool = await StorageService.saveSchool(name);
    setSchools(prev => [...prev, newSchool].sort((a,b) => a.name.localeCompare(b.name)));
  };

  const handleAddLocation = async (name: string) => {
    const newLoc = await StorageService.saveLocation(name);
    setLocations(prev => [...prev, newLoc].sort((a,b) => a.name.localeCompare(b.name)));
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="animate-spin text-primary-500 mb-4" size={48} />
        <p className="text-gray-500 font-medium tracking-wide">Connecting to Sunday School Cloud...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto p-8 mt-12 bg-white rounded-3xl border border-red-100 shadow-xl shadow-red-500/5 animate-in slide-in-from-bottom-4 duration-500">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mb-6">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-2xl font-black text-gray-900 mb-4">Database Initialization Required</h2>
        <div className="bg-red-50/50 p-5 rounded-2xl border border-red-100 mb-8">
          <p className="text-red-700 text-sm font-medium leading-relaxed">
            {error}
          </p>
        </div>
        
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-gray-800 uppercase tracking-widest">How to resolve:</h3>
          <ol className="list-decimal list-inside text-sm text-gray-600 space-y-2 ml-1">
            <li>Open your <span className="font-bold text-primary-600">Supabase Dashboard</span>.</li>
            <li>Go to the <span className="font-bold text-primary-600">SQL Editor</span> tab.</li>
            <li>Copy the contents of the <code className="bg-gray-100 px-1.5 py-0.5 rounded font-mono text-xs">init_db.sql</code> file.</li>
            <li>Paste and click <span className="font-bold">Run</span>.</li>
          </ol>
        </div>

        <button 
          onClick={loadData}
          className="mt-10 w-full flex items-center justify-center gap-2 px-8 py-4 bg-primary-600 text-white rounded-2xl font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-500/30 active:scale-95"
        >
          <RefreshCcw size={20} />
          Retry Connection
        </button>
      </div>
    );
  }

  const isDatabaseEmpty = students.length === 0 && teachers.length === 0 && schools.length === 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Dashboard</h1>
          <p className="text-gray-500 mt-1">Cloud-synced Sunday School management.</p>
        </div>
        
        <div className="flex items-center gap-4">
             <div className="hidden sm:flex gap-2">
                <button 
                  onClick={() => setModalType('school')}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:text-primary-600 transition-all shadow-sm"
                >
                  <Plus size={14} /> SCHOOL
                </button>
                <button 
                  onClick={() => setModalType('location')}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:text-primary-600 transition-all shadow-sm"
                >
                  <Plus size={14} /> LOCATION
                </button>
             </div>

             {!isDatabaseEmpty && (
                <AttendanceBox 
                    title="STUDENTS PRESENT" 
                    present={stats.present} 
                    total={stats.total} 
                />
             )}
             
             <div className="relative">
               <button 
                onClick={() => setShowActions(!showActions)} 
                className="flex items-center gap-2 px-5 py-3 text-sm font-bold text-white bg-primary-600 rounded-xl shadow-lg shadow-primary-500/20 hover:bg-primary-700 transition-all active:scale-95"
               >
                Actions <ChevronDown size={18} />
               </button>
               {showActions && (
                 <>
                    <div className="fixed inset-0 z-30" onClick={() => setShowActions(false)}></div>
                    <div className="absolute right-0 mt-3 w-64 bg-white rounded-2xl shadow-2xl border border-gray-100 py-3 z-40 origin-top-right animate-in fade-in zoom-in-95 duration-200">
                      <div className="px-4 py-2 text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50 mb-1">Quick Tasks</div>
                      <Link to="/students/new" className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition-colors">
                        <UserPlus size={18} className="text-primary-500" /> Add Student
                      </Link>
                      <Link to="/attendance" className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition-colors">
                        <UserCheck size={18} className="text-primary-500" /> Mark Attendance
                      </Link>
                      <button onClick={() => { setModalType('school'); setShowActions(false); }} className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition-colors">
                        <PlusCircle size={18} className="text-primary-500" /> Add School
                      </button>
                      <div className="border-t border-gray-100 mt-2 pt-2">
                        <button 
                            onClick={handleResetDatabase} 
                            className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors font-medium"
                        >
                            <Trash2 size={18} className="text-red-500" /> Reset Cloud Data
                        </button>
                      </div>
                    </div>
                 </>
               )}
             </div>
        </div>
      </div>

      {isDatabaseEmpty ? (
        <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-12 text-center space-y-6">
            <div className="w-20 h-20 bg-primary-50 text-primary-500 rounded-full flex items-center justify-center mx-auto">
                <Sparkles size={40} />
            </div>
            <div className="max-w-md mx-auto">
                <h2 className="text-2xl font-bold text-gray-900">Your Database is Empty</h2>
                <p className="text-gray-500 mt-2">Start by defining your schools and locations, then add your students.</p>
            </div>
            <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
                <button onClick={() => setModalType('school')} className="flex items-center justify-center gap-2 px-8 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-500/30">
                    <PlusCircle size={20} /> Add School
                </button>
                <button onClick={() => setModalType('location')} className="flex items-center justify-center gap-2 px-8 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-all">
                    <Building2 size={20} /> Add Location
                </button>
            </div>
        </div>
      ) : (
        <>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2 text-gray-600 font-bold text-sm uppercase tracking-wider">
                    <Filter size={18} className="text-primary-500" /> Quick Filters:
                </div>
                <div className="flex-1 flex flex-wrap gap-4">
                    <select 
                        className="bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 outline-none min-w-[200px] shadow-sm cursor-pointer hover:border-primary-400 transition-colors"
                        value={selectedSchool}
                        onChange={(e) => setSelectedSchool(e.target.value)}
                    >
                        <option value="">All Schools</option>
                        {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <select 
                        className="bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 outline-none min-w-[200px] shadow-sm cursor-pointer hover:border-primary-400 transition-colors"
                        value={selectedLocation}
                        onChange={(e) => setSelectedLocation(e.target.value)}
                    >
                        <option value="">All Locations</option>
                        {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                    </select>
                </div>
                {(selectedSchool || selectedLocation) && (
                  <button 
                    onClick={() => { setSelectedSchool(''); setSelectedLocation(''); }}
                    className="text-xs font-bold text-primary-600 hover:text-primary-700 hover:underline"
                  >
                    Reset Filters
                  </button>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                <StatCard title="Total Students" value={stats.total} icon={Users} color="primary" />
                <StatCard title="English Medium" value={stats.english} icon={GraduationCap} color="secondary" />
                <StatCard title="Local Medium" value={stats.local} icon={Building2} color="amber" />
                <StatCard title="Active Teachers" value={stats.teachers} icon={UserCog} color="green" />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/20">
                        <h3 className="font-bold text-gray-800 flex items-center gap-2">
                            <UserCheck className="text-primary-600" size={20} />
                            Today's Attendance Snapshot
                        </h3>
                        <Link to="/attendance" className="text-xs font-bold text-primary-600 hover:text-primary-700 hover:underline uppercase tracking-widest">History</Link>
                    </div>
                    <div className="p-6">
                        {stats.total > 0 ? (
                            <div className="space-y-4">
                                <div className="flex justify-between items-end mb-2">
                                    <span className="text-sm font-bold text-gray-500 uppercase tracking-widest">Participation</span>
                                    <span className="text-2xl font-black text-gray-900">{stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0}%</span>
                                </div>
                                <div className="w-full bg-gray-100 h-4 rounded-full overflow-hidden shadow-inner">
                                    <div 
                                        className="bg-primary-500 h-full rounded-full transition-all duration-1000 shadow-sm shadow-primary-500/50"
                                        style={{ width: `${stats.total > 0 ? (stats.present / stats.total) * 100 : 0}%` }}
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4 mt-6">
                                    <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 text-emerald-700">
                                        <p className="text-xs font-bold uppercase tracking-widest mb-1 opacity-70">Present</p>
                                        <p className="text-3xl font-black">{stats.present}</p>
                                    </div>
                                    <div className="bg-red-50 p-4 rounded-2xl border border-red-100 text-red-700">
                                        <p className="text-xs font-bold uppercase tracking-widest mb-1 opacity-70">Absent</p>
                                        <p className="text-3xl font-black">{stats.total - stats.present}</p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="py-12 text-center text-gray-400">
                                <Search size={48} className="mb-4 opacity-20 mx-auto" />
                                <p>No matching data found.</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="bg-secondary-900 rounded-3xl p-8 text-white flex flex-col justify-between shadow-xl relative overflow-hidden group">
                    <div className="absolute -right-12 -top-12 w-48 h-48 bg-primary-500/10 rounded-full blur-3xl group-hover:bg-primary-500/20 transition-all duration-700" />
                    <div className="relative z-10">
                        <h3 className="text-xl font-bold mb-2">Quick Summary</h3>
                        <p className="text-secondary-300 text-sm leading-relaxed mb-6">
                            Data reflected for: 
                            <span className="text-primary-300 block font-bold mt-1 text-base">
                                {selectedSchool ? schools.find(s => s.id === selectedSchool)?.name : "All Schools"} • {selectedLocation ? locations.find(l => l.id === selectedLocation)?.name : "All Locations"}
                            </span>
                        </p>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between border-b border-white/10 pb-3">
                                <span className="text-secondary-400 text-xs font-bold uppercase tracking-widest">Total Schools</span>
                                <span className="font-bold text-lg">{schools.length}</span>
                            </div>
                            <div className="flex items-center justify-between border-b border-white/10 pb-3">
                                <span className="text-secondary-400 text-xs font-bold uppercase tracking-widest">Locations</span>
                                <span className="font-bold text-lg">{locations.length}</span>
                            </div>
                        </div>
                    </div>
                    <Link to="/students" className="mt-8 bg-white text-secondary-900 px-6 py-4 rounded-xl font-bold text-sm text-center hover:bg-primary-50 transition-all shadow-lg active:scale-95">
                        Manage Full List
                    </Link>
                </div>
            </div>
        </>
      )}

      {/* Meta Modals */}
      <MetaModal 
        title="Add New School"
        isOpen={modalType === 'school'}
        onClose={() => setModalType(null)}
        onSave={handleAddSchool}
      />
      <MetaModal 
        title="Add New Location"
        isOpen={modalType === 'location'}
        onClose={() => setModalType(null)}
        onSave={handleAddLocation}
      />
    </div>
  );
};

export default Dashboard;