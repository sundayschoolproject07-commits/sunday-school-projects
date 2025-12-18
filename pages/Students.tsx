import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  X, Search, Eye, Edit2, Filter, Plus, Download, 
  Upload, Users, School as SchoolIcon, Building2, 
  Baby, User, Loader2, AlertCircle, CheckCircle, Info,
  MapPin, Phone, Heart, Calendar
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Papa from 'papaparse';
import { StorageService } from '../services/storage';
import { Student, Standard, Medium, Gender, School, Location } from '../types';
import StatCard from '../components/StatCard';

interface ImportError {
  row: number;
  name: string;
  reason: string;
}

interface ImportSummary {
  successCount: number;
  failures: ImportError[];
}

const Students: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [students, setStudents] = useState<Student[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedStandard, setSelectedStandard] = useState('');
  const [selectedMedium, setSelectedMedium] = useState('');
  const [selectedGender, setSelectedGender] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [studentData, schoolData, locationData] = await Promise.all([
        StorageService.getStudents(),
        StorageService.getSchools(),
        StorageService.getLocations()
      ]);
      setStudents(studentData);
      setSchools(schoolData);
      setLocations(locationData);
    } catch (err) {
      console.error("Failed to load students data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const stats = useMemo(() => {
    const total = students.length;
    const boys = students.filter(s => s.gender === Gender.Male).length;
    const girls = students.filter(s => s.gender === Gender.Female).length;
    const english = students.filter(s => s.medium === Medium.English).length;
    const local = students.filter(s => s.medium === Medium.Local).length;
    return { total, boys, girls, english, local };
  }, [students]);

  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        if (!student.name.toLowerCase().includes(term) && !student.admissionNo.toLowerCase().includes(term)) return false;
      }
      if (selectedSchool && student.schoolId !== selectedSchool) return false;
      if (selectedLocation && student.locationId !== selectedLocation) return false;
      if (selectedStandard && student.standard !== selectedStandard) return false;
      if (selectedMedium && student.medium !== selectedMedium) return false;
      if (selectedGender && student.gender !== selectedGender) return false;
      return true;
    });
  }, [students, searchTerm, selectedSchool, selectedLocation, selectedStandard, selectedMedium, selectedGender]);

  const handleExport = () => {
    const headers = ['admission_no', 'name', 'standard', 'medium', 'school', 'location', 'gender'];
    const rows = filteredStudents.map(s => {
      const schoolName = schools.find(sch => sch.id === s.schoolId)?.name || '';
      const locationName = locations.find(loc => loc.id === s.locationId)?.name || '';
      const genderLabel = s.gender === Gender.Male ? 'Boys' : 'Girls';
      return [
        s.admissionNo, 
        s.name, 
        s.standard, 
        s.medium, 
        schoolName,
        locationName,
        genderLabel
      ];
    });
    
    const csvContent = Papa.unparse({ fields: headers, data: rows });
    const encodedUri = encodeURI("data:text/csv;charset=utf-8," + csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `students_template.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const validateAndImport = async (file: File) => {
    setIsImporting(true);
    setImportSummary(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const rows = results.data as any[];
        const failures: ImportError[] = [];
        const toInsert: Omit<Student, 'id'>[] = [];
        
        const requiredHeaders = ['admission_no', 'name', 'standard', 'medium', 'school', 'location', 'gender'];
        const actualHeaders = results.meta.fields || [];
        
        const missingHeaders = requiredHeaders.filter(h => !actualHeaders.includes(h));
        if (missingHeaders.length > 0) {
          setIsImporting(false);
          alert(`Invalid CSV format. Missing headers: ${missingHeaders.join(', ')}`);
          return;
        }

        const existingStudents = await StorageService.getStudents();
        const existingAdmissionNos = new Set(existingStudents.map(s => s.admissionNo?.toString().trim() || ''));
        const schoolLookup = new Map<string, string>(schools.map(s => [s.name.trim().toLowerCase(), s.id]));
        const locationLookup = new Map<string, string>(locations.map(l => [l.name.trim().toLowerCase(), l.id]));
        const standardValues = Object.values(Standard) as string[];

        rows.forEach((row: any, index) => {
          const rowNum = index + 2; 
          const rawAdmNo = String(row.admission_no || '').trim();
          const name = String(row.name || '').trim();
          const std = String(row.standard || '').trim();
          const med = String(row.medium || '').trim();
          const schName = String(row.school || '').trim();
          const locName = String(row.location || '').trim();
          const gen = String(row.gender || '').trim();

          if (!rawAdmNo || !name || !std || !med || !schName || !locName || !gen) {
            failures.push({ row: rowNum, name: name || 'Unknown', reason: 'Missing required field(s)' });
            return;
          }

          if (existingAdmissionNos.has(rawAdmNo)) {
            failures.push({ row: rowNum, name, reason: `Admission No "${rawAdmNo}" already exists` });
            return;
          }

          if (!standardValues.includes(std)) {
            failures.push({ row: rowNum, name, reason: `Invalid standard "${std}"` });
            return;
          }

          if (med !== 'English' && med !== 'Local') {
            failures.push({ row: rowNum, name, reason: `Invalid medium "${med}". Use English or Local` });
            return;
          }

          const sId = schoolLookup.get(schName.toLowerCase());
          if (!sId) {
            failures.push({ row: rowNum, name, reason: `School "${schName}" not found` });
            return;
          }

          const lId = locationLookup.get(locName.toLowerCase());
          if (!lId) {
            failures.push({ row: rowNum, name, reason: `Location "${locName}" not found` });
            return;
          }

          let genderVal: Gender;
          if (gen === 'Boys' || gen === 'Male') genderVal = Gender.Male;
          else if (gen === 'Girls' || gen === 'Female') genderVal = Gender.Female;
          else {
            failures.push({ row: rowNum, name, reason: `Invalid gender "${gen}". Use Boys or Girls` });
            return;
          }

          toInsert.push({
            admissionNo: rawAdmNo,
            name: name,
            standard: std as Standard,
            medium: med as Medium,
            gender: genderVal,
            schoolId: sId,
            locationId: lId,
            admissionDate: new Date().toISOString().split('T')[0],
            address: '',
            mobile1: '',
            academicYear: new Date().getFullYear().toString(),
            father: { name: '', phone: '' },
            mother: { name: '', phone: '' },
            dob: ''
          });

          existingAdmissionNos.add(rawAdmNo);
        });

        if (failures.length > 0) {
          setImportSummary({ successCount: 0, failures });
          setIsImporting(false);
        } else if (toInsert.length > 0) {
          try {
            await StorageService.importStudents(toInsert);
            await loadAllData(); 
            setImportSummary({ successCount: toInsert.length, failures: [] });
          } catch (dbErr: any) {
            alert(`Database Import Failed: ${dbErr.message}`);
          } finally {
            setIsImporting(false);
          }
        } else {
          setIsImporting(false);
          alert("CSV is empty or contains no valid data rows.");
        }
      }
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.csv')) {
      alert("Please select a CSV file.");
      return;
    }
    validateAndImport(file);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="animate-spin text-primary-500 mb-4" size={48} />
        <p className="text-gray-500 font-medium">Loading Student Registry...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept=".csv" 
        className="hidden" 
      />
      
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <p className="text-gray-500">Manage and audit student profiles</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
             <button 
              onClick={() => fileInputRef.current?.click()} 
              disabled={isImporting}
              className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:text-primary-600 transition-all disabled:opacity-50 shadow-sm"
            >
                {isImporting ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} 
                {isImporting ? 'Importing...' : 'Bulk Import'}
            </button>
             <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:text-primary-600 transition-all shadow-sm">
                <Download size={16} /> Template
            </button>
            <button onClick={() => navigate('/students/new')} className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-lg shadow-primary-500/20 transition-all active:scale-95">
                <Plus size={16} /> Add Student
            </button>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 space-y-4">
        <div className="flex items-center gap-2 mb-2 text-gray-600 font-bold text-sm uppercase tracking-wider">
            <Filter size={18} className="text-primary-500" /> Filter View
            {(searchTerm || selectedSchool || selectedLocation || selectedStandard || selectedMedium || selectedGender) && (
                <button onClick={() => { setSearchTerm(''); setSelectedSchool(''); setSelectedLocation(''); setSelectedStandard(''); setSelectedMedium(''); setSelectedGender(''); }} className="text-xs text-primary-600 hover:text-primary-800 ml-auto font-bold underline">
                    Clear All
                </button>
            )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-1">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input 
                      type="text" 
                      placeholder="Admission ID or Name" 
                      className="bg-white border border-gray-300 rounded-xl px-3 py-2.5 text-gray-900 font-medium placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 w-full pl-9 text-sm transition-all shadow-sm" 
                      value={searchTerm} 
                      onChange={(e) => setSearchTerm(e.target.value)} 
                    />
                </div>
            </div>
            <select 
              className="bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 outline-none w-full shadow-sm hover:border-primary-400 transition-colors cursor-pointer" 
              value={selectedSchool} 
              onChange={(e) => setSelectedSchool(e.target.value)}
            >
                <option value="">All Schools</option>
                {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select 
              className="bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 outline-none w-full shadow-sm hover:border-primary-400 transition-colors cursor-pointer" 
              value={selectedLocation} 
              onChange={(e) => setSelectedLocation(e.target.value)}
            >
                <option value="">All Locations</option>
                {locations.map(loc => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
            </select>
            <select 
              className="bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 outline-none w-full shadow-sm hover:border-primary-400 transition-colors cursor-pointer" 
              value={selectedStandard} 
              onChange={(e) => setSelectedStandard(e.target.value)}
            >
                <option value="">All Standards</option>
                {Object.values(Standard).map(std => <option key={std} value={std}>{std}</option>)}
            </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard title="Total Registry" value={stats.total} icon={Users} color="primary" />
        <StatCard title="English Track" value={stats.english} icon={SchoolIcon} color="secondary" />
        <StatCard title="Local Track" value={stats.local} icon={Building2} color="amber" />
        <StatCard title="Boys / Girls" value={`${stats.boys} / ${stats.girls}`} icon={Baby} color="green" />
      </div>

      <div className="bg-white rounded-xl shadow-sm p-0 overflow-hidden border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 font-bold text-gray-700 uppercase tracking-tight text-xs">Admission No</th>
                <th className="px-6 py-4 font-bold text-gray-700 uppercase tracking-tight text-xs">Name</th>
                <th className="px-6 py-4 font-bold text-gray-700 uppercase tracking-tight text-xs">Standard</th>
                <th className="px-6 py-4 font-bold text-gray-700 uppercase tracking-tight text-xs">Medium</th>
                <th className="px-6 py-4 font-bold text-gray-700 uppercase tracking-tight text-xs">Location</th>
                <th className="px-6 py-4 font-bold text-gray-700 uppercase tracking-tight text-xs text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredStudents.length > 0 ? filteredStudents.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-black text-primary-700">{student.admissionNo}</td>
                  <td className="px-6 py-4 font-bold text-gray-900">{student.name}</td>
                  <td className="px-6 py-4 text-xs font-bold uppercase text-gray-500">{student.standard}</td>
                  <td className="px-6 py-4 font-medium">{student.medium}</td>
                  <td className="px-6 py-4 text-gray-500 font-medium">
                    {locations.find(l => l.id === student.locationId)?.name || '-'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setSelectedStudent(student)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"><Eye size={18} /></button>
                        <button onClick={() => navigate(`/students/${student.id}`)} className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"><Edit2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={6} className="px-6 py-20 text-center text-gray-400 font-medium italic">No students found matching your criteria.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Result Summary Modal */}
      {importSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-secondary-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 border border-gray-100">
            <div className={`px-6 py-4 border-b flex justify-between items-center ${importSummary.failures.length > 0 ? 'bg-amber-50' : 'bg-emerald-50'}`}>
              <h3 className="font-bold text-gray-900 flex items-center gap-2 text-lg">
                {importSummary.failures.length > 0 ? <AlertCircle className="text-amber-600" /> : <CheckCircle className="text-emerald-600" />}
                Import Operation Result
              </h3>
              <button onClick={() => setImportSummary(null)} className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-500">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 space-y-5 max-h-[65vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-emerald-50 p-5 rounded-2xl border border-emerald-100 shadow-sm">
                  <p className="text-xs font-black text-emerald-600 uppercase tracking-widest mb-1">Success</p>
                  <p className="text-3xl font-black text-emerald-700">{importSummary.successCount}</p>
                </div>
                <div className={`p-5 rounded-2xl border shadow-sm ${importSummary.failures.length > 0 ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100'}`}>
                  <p className="text-xs font-black uppercase tracking-widest mb-1 text-gray-500">Failed / Errors</p>
                  <p className={`text-3xl font-black ${importSummary.failures.length > 0 ? 'text-red-700' : 'text-gray-400'}`}>
                    {importSummary.failures.length}
                  </p>
                </div>
              </div>

              {importSummary.failures.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-gray-800 flex items-center gap-2 border-b border-gray-100 pb-2">
                    <Info size={16} className="text-primary-500" /> Validation Details (Batch Rejected)
                  </h4>
                  <div className="space-y-2">
                    {importSummary.failures.map((err, idx) => (
                      <div key={idx} className="text-xs p-4 bg-red-50/50 text-red-800 rounded-xl border border-red-100 flex justify-between items-start gap-4 transition-all hover:bg-red-50">
                        <div className="flex-1">
                          <span className="font-black block mb-1">Row {err.row}: {err.name}</span>
                          <span className="opacity-80 font-medium">{err.reason}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-5 bg-gray-50 border-t flex justify-end">
              <button 
                onClick={() => setImportSummary(null)}
                className="px-8 py-3 bg-secondary-800 text-white rounded-xl font-bold hover:bg-secondary-900 transition-all shadow-lg active:scale-95"
              >
                Close Summary
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-secondary-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-gray-100 animate-in zoom-in-95 duration-200">
            <div className="px-8 py-10 border-b border-gray-50 flex justify-between items-start bg-gray-50/50 relative">
                <div className="flex flex-col items-center w-full mt-2">
                    <div className="w-32 h-32 rounded-3xl border-4 border-white shadow-xl overflow-hidden bg-white flex items-center justify-center mb-6 ring-1 ring-gray-100">
                        {selectedStudent.photo ? <img src={selectedStudent.photo} alt={selectedStudent.name} className="w-full h-full object-cover" /> : <User size={64} className="text-gray-100" />}
                    </div>
                    <h3 className="text-3xl font-black text-gray-900 tracking-tight">{selectedStudent.name}</h3>
                    <div className="flex items-center gap-2 mt-3">
                       <p className="text-xs font-black text-primary-600 bg-primary-50 px-3 py-1.5 rounded-xl uppercase tracking-widest">{selectedStudent.admissionNo}</p>
                       <p className="text-xs font-black text-amber-600 bg-amber-50 px-3 py-1.5 rounded-xl uppercase tracking-widest">{selectedStudent.standard}</p>
                    </div>
                </div>
                <button onClick={() => setSelectedStudent(null)} className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-900 hover:bg-gray-200 transition-all"><X size={24} /></button>
            </div>
            
            <div className="p-10 overflow-y-auto max-h-[55vh] space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    <div className="space-y-6">
                        <div className="flex items-center gap-2 border-b border-gray-50 pb-2 mb-4">
                           <Phone size={16} className="text-emerald-500" />
                           <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Family Contacts</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-sm">
                            <div className="col-span-1">
                                <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wider block">Primary</span>
                                <span className="font-bold text-emerald-700">{selectedStudent.mobile1}</span>
                            </div>
                            <div className="col-span-1 text-right">
                                <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wider block">Secondary</span>
                                <span className="font-bold text-gray-700">{selectedStudent.mobile2 || '-'}</span>
                            </div>
                            
                            <div className="flex flex-col gap-0.5 col-span-1 mt-2">
                                <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wider">Father</span>
                                <span className="font-bold text-gray-900 text-xs">{selectedStudent.father?.name || '-'} ({selectedStudent.father?.phone || '-'})</span>
                            </div>
                            <div className="flex flex-col gap-0.5 col-span-1 text-right mt-2">
                                <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wider">Mother</span>
                                <span className="font-bold text-gray-900 text-xs">{selectedStudent.mother?.name || '-'} ({selectedStudent.mother?.phone || '-'})</span>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="flex items-center gap-2 border-b border-gray-50 pb-2 mb-4">
                           <Heart size={16} className="text-red-500" />
                           <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Personal Details</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-sm">
                            <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wider self-center">Birth Date</span>
                            <span className="font-bold text-gray-800">{selectedStudent.dob || '-'}</span>
                            <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wider self-center">Blood Group</span>
                            <span className="font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-lg w-fit">{selectedStudent.bloodGroup || 'Unknown'}</span>
                        </div>
                   </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                   <div className="space-y-6">
                        <div className="flex items-center gap-2 border-b border-gray-50 pb-2 mb-4">
                           <Calendar size={16} className="text-primary-500" />
                           <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Admission Info</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-sm">
                            <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wider self-center">Joined Date</span>
                            <span className="font-bold text-gray-800">{selectedStudent.admissionDate || '-'}</span>
                            <span className="text-gray-400 font-bold uppercase text-[9px] tracking-wider self-center">Academic Year</span>
                            <span className="font-bold text-gray-800">{selectedStudent.academicYear}</span>
                        </div>
                   </div>
                   <div className="space-y-6">
                        <div className="bg-gray-50 p-6 rounded-2xl space-y-4">
                            <div className="flex items-center gap-2 mb-2">
                               <MapPin size={16} className="text-primary-500" />
                               <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Residential Address</h4>
                            </div>
                            <p className="text-sm font-bold text-gray-700 leading-relaxed whitespace-pre-wrap">
                               {selectedStudent.address || 'No address provided.'}
                            </p>
                        </div>
                   </div>
                </div>
            </div>

            <div className="px-10 py-6 bg-gray-50 border-t flex justify-end gap-3">
                <button onClick={() => setSelectedStudent(null)} className="px-6 py-3 text-sm font-bold text-gray-500 bg-white border border-gray-200 rounded-xl hover:bg-gray-100 transition-all">Close</button>
                <button onClick={() => navigate(`/students/${selectedStudent.id}`)} className="px-8 py-3 text-sm font-bold text-white bg-primary-600 rounded-xl hover:bg-primary-700 shadow-xl shadow-primary-500/20 active:scale-95 transition-all">Edit Record</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Students;