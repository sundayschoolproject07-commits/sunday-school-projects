import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { StorageService } from '../services/storage';
import { Student, Standard, Medium, Gender, School, Location, BloodGroup } from '../types';
import { ArrowLeft, Save, Camera, User, Loader2, Phone, ShieldCheck, MapPin, AlertCircle, Calendar, Heart } from 'lucide-react';

const StudentProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [schools, setSchools] = useState<School[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [formData, setFormData] = useState<Student>({
    id: '',
    admissionNo: '',
    name: '',
    photo: '',
    dob: '',
    gender: Gender.Male,
    bloodGroup: BloodGroup.OPos,
    standard: Standard.KG1,
    medium: Medium.English,
    admissionDate: new Date().toISOString().split('T')[0],
    schoolId: '',
    locationId: '',
    address: '',
    mobile1: '',
    mobile2: '',
    academicYear: new Date().getFullYear().toString(),
    father: { name: '', phone: '' },
    mother: { name: '', phone: '' }
  });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [allStudents, allSchools, allLocations] = await Promise.all([
          StorageService.getStudents(),
          StorageService.getSchools(),
          StorageService.getLocations()
        ]);
        
        setSchools(allSchools);
        setLocations(allLocations);

        if (id && id !== 'new') {
          const student = allStudents.find(s => s.id === id);
          if (student) setFormData(student);
        }
      } catch (err) {
        console.error("Failed to load profile data:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.admissionNo.trim()) newErrors.admissionNo = "Admission No is required";
    if (!formData.name.trim()) newErrors.name = "Full Name is required";
    if (!formData.schoolId) newErrors.schoolId = "School is required";
    if (!formData.locationId) newErrors.locationId = "Location is required";
    if (!formData.gender) newErrors.gender = "Gender is required";
    if (!formData.medium) newErrors.medium = "Medium is required";
    if (!formData.standard) newErrors.standard = "Standard is required";
    if (!formData.mobile1.trim()) newErrors.mobile1 = "Primary Mobile is required";
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name.includes('.')) {
        const [parent, child] = name.split('.');
        setFormData(prev => ({
            ...prev,
            [parent]: {
                ...prev[parent as keyof Student] as any,
                [child]: value
            }
        }));
    } else {
        setFormData(prev => ({ ...prev, [name]: value }));
    }
    // Clear error for field
    if (errors[name]) {
        setErrors(prev => {
            const next = { ...prev };
            delete next[name];
            return next;
        });
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        if (file.size > 800 * 1024) { 
            alert("File size too large. Please upload an image smaller than 800KB.");
            return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
             if (typeof reader.result === 'string') {
                 setFormData(prev => ({ ...prev, photo: reader.result as string }));
             }
        };
        reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) {
        console.warn("Validation failed:", errors);
        return;
    }

    setSaving(true);
    try {
      await StorageService.saveStudent(formData);
      alert("Student profile saved successfully!");
      navigate('/students');
    } catch (err: any) {
      console.error("Save Operation Failed:", err);
      alert(`Failed to save student: ${err.message || 'Unknown database error'}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[400px]">
      <Loader2 className="animate-spin text-primary-500 mb-4" size={48} />
      <p className="text-gray-500 font-medium">Loading student registry...</p>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <form onSubmit={handleSubmit}>
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button 
              type="button"
              onClick={() => navigate('/students')}
              className="p-2.5 hover:bg-gray-200 rounded-full text-gray-500 transition-colors bg-white shadow-sm"
            >
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              {id && id !== 'new' ? 'Edit Student Profile' : 'New Student Profile'}
            </h1>
          </div>
          <button 
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-8 py-3 text-sm font-bold text-white bg-primary-600 rounded-xl hover:bg-primary-700 shadow-lg shadow-primary-500/20 disabled:opacity-50 transition-all active:scale-95"
          >
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} 
              {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>

        {Object.keys(errors).length > 0 && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-center gap-3 animate-in slide-in-from-top-2 duration-300">
                <AlertCircle size={20} />
                <p className="text-sm font-bold">Please correct the highlighted fields before saving.</p>
            </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Photo Column */}
          <div className="lg:col-span-4 space-y-6">
               <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 flex flex-col items-center">
                  <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-6 self-start">Identification</h3>
                  <div className="relative group mb-6">
                      <div className="w-48 h-48 rounded-3xl border-4 border-white overflow-hidden bg-gray-50 flex items-center justify-center shadow-xl ring-1 ring-gray-100">
                          {formData.photo ? (
                              <img src={formData.photo} alt="Profile" className="w-full h-full object-cover" />
                          ) : (
                              <User size={80} className="text-gray-200" />
                          )}
                      </div>
                      <label className="absolute -bottom-3 -right-3 bg-primary-500 text-white p-3.5 rounded-2xl cursor-pointer hover:bg-primary-600 shadow-xl transition-all hover:scale-110 active:scale-95">
                          <Camera size={20} />
                          <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                      </label>
                  </div>
                  <div className="w-full space-y-4">
                     <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Admission No *</label>
                          <input 
                            required 
                            name="admissionNo" 
                            value={formData.admissionNo} 
                            onChange={handleChange} 
                            className={`w-full bg-gray-50 border ${errors.admissionNo ? 'border-red-500' : 'border-gray-200'} rounded-xl px-4 py-3 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all`} 
                            placeholder="e.g. A-1234" 
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Admission Date</label>
                          <input 
                            type="date"
                            name="admissionDate" 
                            value={formData.admissionDate} 
                            onChange={handleChange} 
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all" 
                          />
                      </div>
                  </div>
               </div>

               <div className="bg-primary-600 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
                  <ShieldCheck size={120} className="absolute -right-8 -bottom-8 opacity-10" />
                  <h4 className="text-lg font-bold mb-2">Registry Note</h4>
                  <p className="text-primary-100 text-sm leading-relaxed opacity-80">
                      Accurate personal and academic details are essential for tracking Sunday School progress and effective communication.
                  </p>
               </div>
          </div>

          {/* Form Column */}
          <div className="lg:col-span-8 space-y-8">
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 md:p-10">
                  <div className="flex items-center gap-3 mb-8 border-b border-gray-50 pb-6">
                     <div className="w-10 h-10 bg-primary-50 text-primary-600 rounded-xl flex items-center justify-center">
                        <User size={20} />
                     </div>
                     <h2 className="text-xl font-black text-gray-900 tracking-tight">Personal Information</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                      <div className="md:col-span-2">
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Full Name *</label>
                          <input 
                            required 
                            name="name" 
                            value={formData.name} 
                            onChange={handleChange} 
                            className={`w-full bg-gray-50 border ${errors.name ? 'border-red-500' : 'border-gray-200'} rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all`} 
                            placeholder="Enter student's full name" 
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Gender *</label>
                          <select name="gender" value={formData.gender} onChange={handleChange} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all cursor-pointer">
                              {Object.values(Gender).map(g => <option key={g} value={g}>{g}</option>)}
                          </select>
                      </div>
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Blood Group</label>
                          <select name="bloodGroup" value={formData.bloodGroup} onChange={handleChange} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all cursor-pointer">
                              {Object.values(BloodGroup).map(bg => <option key={bg} value={bg}>{bg}</option>)}
                          </select>
                      </div>
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Date of Birth</label>
                          <input type="date" name="dob" value={formData.dob} onChange={handleChange} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all" />
                      </div>
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Medium of Instruction *</label>
                          <select name="medium" value={formData.medium} onChange={handleChange} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all cursor-pointer">
                              {Object.values(Medium).map(m => <option key={m} value={m}>{m}</option>)}
                          </select>
                      </div>
                  </div>

                  <div className="flex items-center gap-3 mb-8 border-b border-gray-50 pb-6">
                     <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
                        <MapPin size={20} />
                     </div>
                     <h2 className="text-xl font-black text-gray-900 tracking-tight">Academic & Location</h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">School *</label>
                          <select 
                            required 
                            name="schoolId" 
                            value={formData.schoolId} 
                            onChange={handleChange} 
                            className={`w-full bg-gray-50 border ${errors.schoolId ? 'border-red-500' : 'border-gray-200'} rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all cursor-pointer`}
                          >
                              <option value="">Select School</option>
                              {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                          </select>
                      </div>
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Standard / Class *</label>
                          <select name="standard" value={formData.standard} onChange={handleChange} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all cursor-pointer">
                              {Object.values(Standard).map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                      </div>
                      <div className="md:col-span-2">
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Residential Location *</label>
                          <select 
                            required 
                            name="locationId" 
                            value={formData.locationId} 
                            onChange={handleChange} 
                            className={`w-full bg-gray-50 border ${errors.locationId ? 'border-red-500' : 'border-gray-200'} rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all cursor-pointer`}
                          >
                              <option value="">Select Location</option>
                              {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                          </select>
                      </div>
                      <div className="md:col-span-2">
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Permanent Address</label>
                          <textarea name="address" rows={3} value={formData.address} onChange={handleChange} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all" placeholder="Enter complete home address..." />
                      </div>
                  </div>

                  <div className="flex items-center gap-3 mb-8 border-b border-gray-50 pb-6">
                     <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                        <Phone size={20} />
                     </div>
                     <h2 className="text-xl font-black text-gray-900 tracking-tight">Parental & Contact</h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Father's Name</label>
                          <input name="father.name" value={formData.father.name} onChange={handleChange} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all" placeholder="Father's name" />
                      </div>
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Father's Phone</label>
                          <input name="father.phone" value={formData.father.phone} onChange={handleChange} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all" placeholder="Contact number" />
                      </div>
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Mother's Name</label>
                          <input name="mother.name" value={formData.mother.name} onChange={handleChange} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all" placeholder="Mother's name" />
                      </div>
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Mother's Phone</label>
                          <input name="mother.phone" value={formData.mother.phone} onChange={handleChange} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all" placeholder="Contact number" />
                      </div>
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Primary Mobile (Student) *</label>
                          <input required name="mobile1" value={formData.mobile1} onChange={handleChange} className={`w-full bg-gray-50 border ${errors.mobile1 ? 'border-red-500' : 'border-gray-200'} rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all`} placeholder="Main contact number" />
                      </div>
                      <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Secondary Mobile</label>
                          <input name="mobile2" value={formData.mobile2} onChange={handleChange} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-primary-500 focus:bg-white outline-none transition-all" placeholder="Alternative contact" />
                      </div>
                  </div>
              </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default StudentProfile;