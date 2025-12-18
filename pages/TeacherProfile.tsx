
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { StorageService } from '../services/storage';
import { Teacher, Standard, School, Location, Medium } from '../types';
import { Plus, Trash2, Edit2, Download, Upload, Eye, X, Loader2 } from 'lucide-react';

const TeacherProfile: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSchool, setSelectedSchool] = useState<string>('');
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentTeacher, setCurrentTeacher] = useState<Partial<Teacher>>({});
  const [viewTeacher, setViewTeacher] = useState<Teacher | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [teacherData, schoolData, locationData] = await Promise.all([
          StorageService.getTeachers(),
          StorageService.getSchools(),
          StorageService.getLocations()
        ]);
        setTeachers(teacherData);
        setSchools(schoolData);
        setLocations(locationData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filteredTeachers = useMemo(() => {
    return teachers.filter(t => {
        if (selectedSchool && t.schoolId !== selectedSchool) return false;
        if (selectedLocation && t.locationId !== selectedLocation) return false;
        return true;
    });
  }, [teachers, selectedSchool, selectedLocation]);

  const handleEdit = (teacher: Teacher) => {
    setCurrentTeacher({ ...teacher, duties: teacher.duties || [] });
    setIsModalOpen(true);
  };

  const handleNew = () => {
    setCurrentTeacher({ 
        name: '', 
        age: 25, 
        medium: Medium.English, 
        schoolId: schools[0]?.id || '',
        locationId: locations[0]?.id || '', 
        address: '', 
        mobile: '', 
        duties: [] 
    });
    setIsModalOpen(true);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentTeacher.name) {
        try {
          await StorageService.saveTeacher(currentTeacher as Teacher);
          const data = await StorageService.getTeachers();
          setTeachers(data);
          setIsModalOpen(false);
        } catch (err) {
          alert("Failed to save teacher.");
        }
    }
  };

  const handleExport = () => {
    const headers = ['Name', 'Age', 'Class', 'Medium', 'School', 'Location', 'Mobile', 'Address', 'Duties'];
    const rows = filteredTeachers.map(t => {
      const sch = schools.find(s => s.id === t.schoolId)?.name || '';
      const loc = locations.find(l => l.id === t.locationId)?.name || '';
      return [
        t.name, 
        t.age, 
        t.standard || '', 
        t.medium, 
        sch,
        loc, 
        t.mobile, 
        t.address.replace(/,/g, ';'), 
        (t.duties || []).join('|')
      ];
    });
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `teachers_list.csv`);
    link.click();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="animate-spin text-primary-500 mb-4" size={48} />
        <p className="text-gray-500">Syncing teachers...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <input type="file" ref={fileInputRef} accept=".csv" className="hidden" />
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div><h1 className="text-2xl font-bold text-gray-900">Teachers</h1><p className="text-gray-500 text-sm">Manage Sunday school faculty</p></div>
        <div className="flex gap-2">
            <button onClick={handleExport} className="p-2 border rounded-lg bg-white hover:bg-gray-50"><Download size={18} /></button>
            <button onClick={handleNew} className="px-4 py-2 bg-primary-600 text-white rounded-lg font-medium text-sm hover:bg-primary-700 shadow-sm">Add Teacher</button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-wrap gap-4">
          <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm" value={selectedSchool} onChange={e => setSelectedSchool(e.target.value)}>
              <option value="">All Schools</option>
              {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm" value={selectedLocation} onChange={e => setSelectedLocation(e.target.value)}>
              <option value="">All Locations</option>
              {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b">
                <tr>
                    <th className="px-6 py-4 font-bold text-gray-500 uppercase tracking-wider text-xs">Name</th>
                    <th className="px-6 py-4 font-bold text-gray-500 uppercase tracking-wider text-xs">Class</th>
                    <th className="px-6 py-4 font-bold text-gray-500 uppercase tracking-wider text-xs">Location</th>
                    <th className="px-6 py-4 font-bold text-gray-500 uppercase tracking-wider text-xs">Mobile</th>
                    <th className="px-6 py-4 font-bold text-gray-500 uppercase tracking-wider text-xs text-right">Actions</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {filteredTeachers.map(teacher => (
                    <tr key={teacher.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 font-bold text-gray-900">{teacher.name}</td>
                        <td className="px-6 py-4 text-gray-600 font-medium">{teacher.standard || '-'} ({teacher.medium})</td>
                        <td className="px-6 py-4 text-gray-500">
                          {locations.find(l => l.id === teacher.locationId)?.name || '-'}
                        </td>
                        <td className="px-6 py-4 text-gray-500 font-medium">{teacher.mobile}</td>
                        <td className="px-6 py-4 text-right flex justify-end gap-2">
                            <button onClick={() => setViewTeacher(teacher)} className="p-1.5 text-gray-400 hover:text-blue-600"><Eye size={16} /></button>
                            <button onClick={() => handleEdit(teacher)} className="p-1.5 text-gray-400 hover:text-primary-600"><Edit2 size={16} /></button>
                            <button onClick={async () => { if(confirm('Delete?')) { await StorageService.deleteTeacher(teacher.id); const data = await StorageService.getTeachers(); setTeachers(data); } }} className="p-1.5 text-gray-400 hover:text-red-600"><Trash2 size={16} /></button>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
             <div className="bg-white rounded-xl shadow-lg w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
                <form onSubmit={handleProfileSubmit} className="p-6 space-y-4">
                    <h3 className="font-bold text-lg text-gray-900">{currentTeacher.id ? 'Edit Teacher' : 'Add Teacher'}</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <label className="block text-xs font-bold text-gray-400 uppercase">Name</label>
                          <input required className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none" value={currentTeacher.name} onChange={e => setCurrentTeacher({...currentTeacher, name: e.target.value})} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-400 uppercase">School</label>
                          <select required className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none" value={currentTeacher.schoolId} onChange={e => setCurrentTeacher({...currentTeacher, schoolId: e.target.value})}>
                            <option value="">Select School</option>
                            {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-400 uppercase">Location</label>
                          <select required className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none" value={currentTeacher.locationId} onChange={e => setCurrentTeacher({...currentTeacher, locationId: e.target.value})}>
                            <option value="">Select Location</option>
                            {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-400 uppercase">Mobile</label>
                          <input required className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none" value={currentTeacher.mobile} onChange={e => setCurrentTeacher({...currentTeacher, mobile: e.target.value})} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-400 uppercase">Standard</label>
                          <select className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 outline-none" value={currentTeacher.standard} onChange={e => setCurrentTeacher({...currentTeacher, standard: e.target.value as Standard})}>
                            <option value="">None</option>
                            {Object.values(Standard).map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-4"><button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium border rounded-lg hover:bg-gray-50">Cancel</button><button type="submit" className="px-4 py-2 text-sm font-medium bg-primary-600 text-white rounded-lg hover:bg-primary-700 shadow-sm">Save</button></div>
                </form>
             </div>
        </div>
      )}
    </div>
  );
};

export default TeacherProfile;
